// supabase/functions/send-whatsapp/index.ts
import { serve }        from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const WHATSAPP_TOKEN  = Deno.env.get("WHATSAPP_TOKEN")!;
const PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID")!;
const BASE_URL        = `https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`;

const SUPABASE_URL      = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ADMIN_PHONE       = Deno.env.get("ADMIN_WHATSAPP")!;          // e.g. 919876543210
const ALLOWED_ORIGINS   = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://shrimac.com,https://www.shrimac.com,http://localhost:5173")
  .split(",").map((o) => o.trim());

// Who may trigger which message.
//   public — anyone (guest booking / checkout); recipient is forced to ADMIN_PHONE
//   user   — any signed-in user
//   staff  — signed-in admin or doctor only
// Admin alerts never trust client text: the server rebuilds them from the real
// appointment / order row (see resolveAdminAlert) and sends at most one per row.
const POLICY: Record<string, "public" | "user" | "staff"> = {
  admin_appt_alert:         "public",
  admin_order_alert:        "user",
  order_confirmation:       "staff",
  appointment_confirmation: "staff",
  appointment_reminder:     "staff",
  order_tracking:           "staff",
};
const ADMIN_ONLY_RECIPIENT = new Set(["admin_appt_alert", "admin_order_alert"]);

// Best-effort per-IP rate limit (in-memory; resets when the function cold-starts).
const hits = new Map<string, number[]>();
function rateLimited(key: string, max = 10, windowMs = 60_000): boolean {
  const now  = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}

function corsFor(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin":  ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}
let corsHeaders: Record<string, string> = corsFor(new Request("https://x"));

// ── Structured error helper ───────────────────────────────────────────────────
function errorResponse(code: string, message: string, status: number) {
  console.error(`[send-whatsapp] ${code}: ${message}`);
  return new Response(
    JSON.stringify({ error: { code, message } }),
    { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}

// ── Build WhatsApp API body per template ──────────────────────────────────────
function buildBody(
  type: string,
  to:   string,
  data: Record<string, string>,
): { body: object } | { validationError: string } {

  const text = (val: string | undefined, fallback = "") =>
    ({ type: "text", text: (val ?? fallback).trim() || fallback });

  switch (type) {

    case "appointment_confirmation":
      // smac_ap_confirm — triggered when admin/doctor sets status → "confirmed"
      if (!data.patientName || !data.doctorName || !data.date || !data.time) {
        return { validationError: "appointment_confirmation requires patientName, doctorName, date, time" };
      }
      return {
        body: {
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name:     "smac_ap_confirm",
            language: { code: "en" },
            components: [{
              type: "body",
              parameters: [
                text(data.patientName),
                text(data.doctorName),
                text(data.date),
                text(data.time),
                text(data.consultType, "Physical"),
              ],
            }],
          },
        },
      };

    case "appointment_reminder":
      // smac_ap_reminder — triggered 24 hours before appointment by the cron function
      if (!data.patientName || !data.doctorName || !data.time) {
        return { validationError: "appointment_reminder requires patientName, doctorName, time" };
      }
      return {
        body: {
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name:     "smac_ap_reminder",
            language: { code: "en" },
            components: [{
              type: "body",
              parameters: [
                text(data.patientName),  // {{1}}
                text(data.doctorName),   // {{2}}
                text(data.date),         // {{3}} ← added
                text(data.time),         // {{4}}
              ],
            }],
          },
        },
      };

    case "order_confirmation":
      if (!data.patientName || !data.orderId || !data.total) {
        return { validationError: "order_confirmation requires patientName, orderId, total" };
      }
      return {
        body: {
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name:     "smac_order_confirm",
            language: { code: "en" },
            components: [{
              type: "body",
              parameters: [
                text(data.patientName),
                text(data.orderId),
                text(data.total),
              ],
            }],
          },
        },
      };

    case "order_tracking":
      if (!data.orderId || !data.status) {
        return { validationError: "order_tracking requires orderId, status" };
      }
      return {
        body: {
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name:     "smac_order_update",
            language: { code: "en" },
            components: [{
              type: "body",
              parameters: [
                text(data.orderId),
                text(data.status),
              ],
            }],
          },
        },
      };

    case "admin_order_alert":
      if (!data.customerName || !data.phone || !data.orderId || !data.items || !data.total) {
        return { validationError: "admin_order_alert requires customerName, phone, orderId, items, total" };
      }
      return {
        body: {
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name:     "smac_admin_order_alert",
            language: { code: "en" },
            components: [{
              type: "body",
              parameters: [
                text(data.customerName),
                text(data.phone),
                text(data.orderId),
                text(data.items),
                text(data.total),
              ],
            }],
          },
        },
      };

    case "admin_appt_alert":
      if (!data.patientName || !data.phone || !data.doctorName || !data.dateTime) {
        return { validationError: "admin_appt_alert requires patientName, phone, doctorName, dateTime" };
      }
      return {
        body: {
          messaging_product: "whatsapp", to, type: "template",
          template: {
            name:     "smac_admin_appt_alert",
            language: { code: "en" },
            components: [{
              type: "body",
              parameters: [
                text(data.patientName),
                text(data.phone),
                text(data.doctorName),
                text(data.dateTime),
              ],
            }],
          },
        },
      };

    default:
      return { validationError: `Unknown message type: "${type}"` };
  }
}

// ── Admin alerts: rebuild from the database, one alert per row ────────────────
const ALERT_WINDOW_MS = 15 * 60_000;   // only rows created in the last 15 minutes
const last10 = (p: string) => String(p ?? "").replace(/\D/g, "").slice(-10);

type AlertResult =
  | { data: Record<string, string>; markTable: "appointments" | "orders"; markId: string }
  | { skip: string }
  | { error: string; status: number };

async function resolveAdminAlert(
  type: string,
  input: Record<string, string>,
  userId: string | null,
): Promise<AlertResult> {
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE);
  const since = new Date(Date.now() - ALERT_WINDOW_MS).toISOString();

  if (type === "admin_appt_alert") {
    const phone10 = last10(input.phone);
    if (phone10.length !== 10) return { error: "admin_appt_alert requires phone", status: 400 };
    const { data: rows, error } = await admin
      .from("appointments")
      .select("id, patient_name, patient_phone, doctor_name, date, time_slot, created_at, admin_alerted_at, status")
      .eq("status", "pending")
      .is("admin_alerted_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) return { error: error.message, status: 500 };
    const row = (rows ?? []).find((r) => last10(r.patient_phone) === phone10);
    if (!row) return { skip: "no new pending appointment for this phone" };
    return {
      markTable: "appointments",
      markId: row.id,
      data: {
        patientName: row.patient_name,
        phone: row.patient_phone,
        doctorName: row.doctor_name,
        dateTime: `${row.date}, ${row.time_slot}`,
      },
    };
  }

  if (type === "admin_order_alert") {
    if (!userId) return { error: "Sign in to use this endpoint", status: 401 };
    if (!input.orderId) return { error: "admin_order_alert requires orderId", status: 400 };
    const { data: order, error } = await admin
      .from("orders")
      .select("id, user_id, items, total, delivery_address, created_at, admin_alerted_at")
      .eq("id", input.orderId)
      .maybeSingle();
    if (error) return { error: error.message, status: 500 };
    if (!order || order.user_id !== userId) return { error: "Order not found", status: 404 };
    if (order.admin_alerted_at) return { skip: "already alerted" };
    if (new Date(order.created_at).getTime() < Date.now() - ALERT_WINDOW_MS) return { skip: "order too old" };

    let addr: Record<string, string> = {};
    try { addr = JSON.parse(order.delivery_address ?? "{}"); } catch { /* plain text address */ }
    const items = Array.isArray(order.items) ? order.items : [];
    const first = items[0];
    const summary = first
      ? `${first.name} ×${first.qty}${items.length > 1 ? ` + ${items.length - 1} more` : ""}`
      : "—";
    return {
      markTable: "orders",
      markId: order.id,
      data: {
        customerName: addr.full_name || "Customer",
        phone: addr.mobile || "—",
        orderId: "#" + String(order.id).slice(0, 8).toUpperCase(),
        items: summary,
        total: "₹" + Number(order.total || 0).toLocaleString("en-IN"),
      },
    };
  }

  return { error: `Not an admin alert: ${type}`, status: 400 };
}

// ── Request handler ───────────────────────────────────────────────────────────
serve(async (req) => {
  corsHeaders = corsFor(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("METHOD_NOT_ALLOWED", "Use POST", 405);
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) {
    return errorResponse("RATE_LIMITED", "Too many requests", 429);
  }

  // ── Parse body ────────────────────────────────────────────────────────────
  let type: string, to: string, data: Record<string, string>;
  try {
    ({ type, to, data = {} } = await req.json());
  } catch {
    return errorResponse("INVALID_JSON", "Request body is not valid JSON", 400);
  }

  // ── Required field validation ────────────────────────────────────────────
  if (!type || typeof type !== "string") {
    return errorResponse("MISSING_FIELD", "Field 'type' is required", 400);
  }
  if (!ADMIN_ONLY_RECIPIENT.has(type) && (!to || typeof to !== "string" || !/^\d{10,15}$/.test(to))) {
    return errorResponse(
      "INVALID_PHONE",
      `Field 'to' must be a numeric phone number (10-15 digits). Got: "${to}"`,
      400,
    );
  }

  // ── Authorisation ─────────────────────────────────────────────────────────
  const level = POLICY[type];
  if (!level) {
    return errorResponse("VALIDATION_ERROR", `Unknown message type: "${type}"`, 400);
  }

  let userId: string | null = null;
  if (level !== "public") {
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    });
    const { data: { user } } = await userClient.auth.getUser(jwt);
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Sign in to use this endpoint", 401);
    }
    userId = user.id;
    if (level === "staff") {
      const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE);
      const { data: prof } = await admin.from("profiles").select("role").eq("id", user.id).single();
      if (!prof || !["admin", "doctor"].includes(prof.role)) {
        return errorResponse("FORBIDDEN", "Staff only", 403);
      }
    }
    if (rateLimited(`user:${user.id}`, 30)) {
      return errorResponse("RATE_LIMITED", "Too many requests", 429);
    }
  }

  // Admin alerts always go to the clinic's own number, never a client-supplied one,
  // and their text is rebuilt from the database row (client text is ignored).
  let markAfterSend: { table: "appointments" | "orders"; id: string } | null = null;
  if (ADMIN_ONLY_RECIPIENT.has(type)) {
    to = ADMIN_PHONE;
    const resolved = await resolveAdminAlert(type, data, userId);
    if ("error" in resolved) return errorResponse("VALIDATION_ERROR", resolved.error, resolved.status);
    if ("skip" in resolved) {
      return new Response(JSON.stringify({ skipped: resolved.skip }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    data = resolved.data;
    markAfterSend = { table: resolved.markTable, id: resolved.markId };
  }

  // ── Build template body ───────────────────────────────────────────────────
  const result = buildBody(type, to, data);
  if ("validationError" in result) {
    return errorResponse("VALIDATION_ERROR", result.validationError, 400);
  }

  // ── Call WhatsApp Cloud API ───────────────────────────────────────────────
  let apiRes: Response;
  try {
    apiRes = await fetch(BASE_URL, {
      method:  "POST",
      headers: {
        "Authorization": `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type":  "application/json",
      },
      body: JSON.stringify(result.body),
    });
  } catch (networkErr: any) {
    return errorResponse("NETWORK_ERROR", `Could not reach WhatsApp API: ${networkErr.message}`, 502);
  }

  let apiResult: Record<string, unknown>;
  try {
    apiResult = await apiRes.json();
  } catch {
    return errorResponse("PARSE_ERROR", "WhatsApp API returned non-JSON response", 502);
  }

  // ── Log and return ────────────────────────────────────────────────────────
  if (!apiRes.ok) {
    // Surface the Meta error code so callers can act on it (e.g. 131026 = number not on WA)
    const metaCode    = (apiResult as any)?.error?.code      ?? "unknown";
    const metaMessage = (apiResult as any)?.error?.message   ?? JSON.stringify(apiResult);
    console.error(
      `[send-whatsapp] FAILED type=${type} to=${to} metaCode=${metaCode}: ${metaMessage}`
    );
    return new Response(JSON.stringify(apiResult), {
      status:  apiRes.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const msgId = (apiResult as any)?.messages?.[0]?.id ?? "—";
  console.log(`[send-whatsapp] OK type=${type} to=${to} msgId=${msgId}`);

  if (markAfterSend) {
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE);
    const { error: markErr } = await admin
      .from(markAfterSend.table)
      .update({ admin_alerted_at: new Date().toISOString() })
      .eq("id", markAfterSend.id);
    if (markErr) console.error(`[send-whatsapp] could not mark ${markAfterSend.table} ${markAfterSend.id}: ${markErr.message}`);
  }

  return new Response(JSON.stringify(apiResult), {
    status:  200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
