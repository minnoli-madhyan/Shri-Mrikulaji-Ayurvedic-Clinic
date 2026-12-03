// supabase/functions/appointment-reminders/index.ts
//
// Triggered every hour by pg_cron (see supabase/migrations/20261202_whatsapp_hardening.sql).
// Sends smac_ap_reminder once to each confirmed appointment starting in the next 1–24.5 hours.

import { serve }        from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WHATSAPP_TOKEN       = Deno.env.get("WHATSAPP_TOKEN")!;
const PHONE_NUMBER_ID      = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID")!;
const WA_API_URL           = `https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`;

const corsHeaders = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function normalizePhone(phone: string): string {
  let p = String(phone).replace(/[\s\-+]/g, "");
  if (p.startsWith("0")) p = p.slice(1);
  if (!p.startsWith("91")) p = "91" + p;
  return p;
}

// Reminder window: every confirmed appointment that starts between MIN_AHEAD and
// MAX_AHEAD from now gets ONE reminder (reminder_sent flag). With an hourly cron
// this means "about a day before", and late confirmations still get one.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MIN_AHEAD_MS  = 60 * 60 * 1000;             // not later than 1 h before
const MAX_AHEAD_MS  = 24.5 * 60 * 60 * 1000;      // not earlier than ~24 h before

/** IST calendar date (YYYY-MM-DD) for `ms` UTC epoch millis. */
function istDate(ms: number): string {
  const d = new Date(ms + IST_OFFSET_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** UTC epoch millis of an IST date + "hh:mm AM" slot, or NaN. */
function apptStartMs(date: string, slot: string): number {
  const mins = parseTimeSlot(slot ?? "");
  if (mins < 0) return NaN;
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d, 0, mins) - IST_OFFSET_MS;
}

function parseTimeSlot(slot: string): number {
  const match = slot.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return -1;

  let hours    = parseInt(match[1]);
  const mins   = parseInt(match[2]);
  const period = match[3].toUpperCase();

  if (period === "AM" && hours === 12) hours = 0;
  if (period === "PM" && hours !== 12) hours += 12;

  return hours * 60 + mins;
}

async function sendReminder(appt: {
  id:            string;
  patient_phone: string;
  patient_name:  string;
  doctor_name:   string;
  time_slot:     string;
  date:          string;
}): Promise<{ ok: boolean; error?: string }> {

  const to = normalizePhone(appt.patient_phone);

  const body = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name:     "smac_ap_reminder",
      language: { code: "en" },
      components: [{
        type: "body",
        parameters: [
          { type: "text", text: appt.patient_name || "Patient" },
          { type: "text", text: appt.doctor_name  || "Doctor"  },
          { type: "text", text: appt.date         || ""        },
          { type: "text", text: appt.time_slot    || ""        },
        ],
      }],
    },
  };

  try {
    const res = await fetch(WA_API_URL, {
      method:  "POST",
      headers: {
        "Authorization": `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type":  "application/json",
      },
      body: JSON.stringify(body),
    });

    const result = await res.json();

    if (!res.ok) {
      const errMsg = result?.error?.message ?? JSON.stringify(result);
      console.error(`[appointment-reminders] FAILED appt=${appt.id} to=${to}: ${errMsg}`);
      return { ok: false, error: errMsg };
    }

    const msgId = result?.messages?.[0]?.id ?? "—";
    console.log(`[appointment-reminders] OK appt=${appt.id} to=${to} msgId=${msgId}`);
    return { ok: true };

  } catch (err: any) {
    console.error(`[appointment-reminders] Network error appt=${appt.id}: ${err.message}`);
    return { ok: false, error: err.message };
  }
}

// ── Main handler ──────────────────────────────────────────────────────────────
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  // verify_jwt is on, so the platform has already checked the token's signature.
  // Only the service-role key (what pg_cron sends) may trigger reminders; the public anon key must not.
  const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  let role: string | undefined;
  try {
    const b64 = bearer.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    role = JSON.parse(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))).role;
  } catch { /* not a JWT */ }
  if (role !== "service_role") {
    return new Response("Forbidden", { status: 403 });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  const now = Date.now();
  const dates = [istDate(now), istDate(now + 24 * 3600_000), istDate(now + 48 * 3600_000)];

  console.log(`[appointment-reminders] Checking confirmed appointments on ${dates.join(", ")} starting in 1–24.5 h`);

  const { data: appointments, error: fetchError } = await supabase
    .from("appointments")
    .select("id, patient_phone, patient_name, doctor_name, time_slot, date")
    .eq("status",        "confirmed")
    .eq("reminder_sent", false)
    .in("date",          dates);

  if (fetchError) {
    console.error("[appointment-reminders] DB fetch error:", fetchError.message);
    return new Response(
      JSON.stringify({ error: fetchError.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const inWindow = (appointments ?? []).filter(appt => {
    const start = apptStartMs(appt.date, appt.time_slot);
    if (Number.isNaN(start)) {
      console.warn(`[appointment-reminders] appt=${appt.id} unrecognized time_slot="${appt.time_slot}" — skipping`);
      return false;
    }
    const ahead = start - now;
    return ahead >= MIN_AHEAD_MS && ahead <= MAX_AHEAD_MS;
  });

  if (inWindow.length === 0) {
    console.log(`[appointment-reminders] No appointments in window — nothing to send`);
    return new Response(
      JSON.stringify({ sent: 0, skipped: 0, failed: 0 }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  console.log(`[appointment-reminders] Found ${inWindow.length} appointment(s) in window`);

  let sent = 0, failed = 0, skipped = 0;

  for (const appt of inWindow) {
    if (!appt.patient_phone) {
      console.warn(`[appointment-reminders] appt=${appt.id} has no phone — skipping`);
      skipped++;
      continue;
    }

    const { ok } = await sendReminder(appt);

    if (ok) {
      const { error: updateError } = await supabase
        .from("appointments")
        .update({
          reminder_sent:    true,
          reminder_sent_at: new Date().toISOString(),
        })
        .eq("id", appt.id);

      if (updateError) {
        console.warn(`[appointment-reminders] Could not mark reminder_sent for appt=${appt.id}: ${updateError.message}`);
      }
      sent++;
    } else {
      failed++;
    }
  }

  const summary = { sent, failed, skipped, total: inWindow.length, targetDate };
  console.log("[appointment-reminders] Done:", JSON.stringify(summary));

  return new Response(
    JSON.stringify(summary),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});