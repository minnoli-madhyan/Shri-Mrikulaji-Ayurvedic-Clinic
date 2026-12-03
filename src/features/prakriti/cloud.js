// Prakriti Check — cloud storage (Supabase). Spec: "Storage".
//   prakriti_reports  finished reports, saved only with the patient's consent
//   prakriti_drafts   the logged-in user's unfinished answers (one row per user)
// Table / RPCs come from supabase/migrations/20261203_prakriti_reports.sql.
//
// Every function resolves to { data?, error } and never throws. `error` is
// { code, message } with a code the UI translates (prakriti.cloud.errors.<code>).
import { supabase } from '../../lib/supabase'

export const REPORTS_TABLE = 'prakriti_reports'
export const DRAFTS_TABLE = 'prakriti_drafts'
export const ADMIN_LIST_RPC = 'admin_list_prakriti_reports'
export const PATIENT_RPC = 'prakriti_report_patient'

const SUMMARY_COLUMNS = 'id, user_id, created_at, profile_name, prakriti_type, vikriti_primary, bmi, red_flags'

const MESSAGES = {
  notSetUp: "Reports aren't set up on the server yet. The clinic needs to run the Prakriti reports database update.",
  notLoggedIn: 'Please log in first.',
  consent: 'Consent is needed before the report can be saved.',
  notAllowed: 'You are not allowed to do this.',
  notFound: 'This report was not found.',
  tooLarge: 'This report is too large to save.',
  invalid: 'This report could not be read.',
  network: 'Could not reach the server. Please check your internet connection.',
  generic: 'Something went wrong. Please try again.',
}

const fail = (code) => ({ code, message: MESSAGES[code] })

/** Map a Supabase / PostgREST / fetch error to a friendly { code, message }. */
export function friendlyCloudError(error) {
  if (!error) return null
  if (error.code && MESSAGES[error.code] && error.message === MESSAGES[error.code]) return error // already mapped
  const code = String(error.code ?? '')
  const msg = String(error.message ?? error).toLowerCase()
  // Missing table / function = the migration has not been run.
  if (
    code === '42P01' ||
    code === '42883' ||
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    msg.includes('schema cache') ||
    (msg.includes('relation') && msg.includes('does not exist')) ||
    (msg.includes('function') && msg.includes('does not exist'))
  )
    return fail('notSetUp')
  if (code === '42501' || msg.includes('row-level security') || msg.includes('permission denied') || msg.includes('only clinic staff'))
    return fail('notAllowed')
  if (code === 'PGRST301' || msg.includes('jwt')) return fail('notLoggedIn')
  if (code === '23514' || code === '54000' || msg.includes('too large') || code === '413') return fail('tooLarge')
  if (code === '22P02') return fail('invalid')
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('network request failed') || msg.includes('load failed'))
    return fail('network')
  return fail('generic')
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export const isUuid = (v) => typeof v === 'string' && UUID_RE.test(v)

/** A v4 UUID for a new report (the cloud table uses the report's own id as its key). */
export function newReportId() {
  const c = globalThis.crypto
  if (c?.randomUUID) return c.randomUUID()
  const b = new Uint8Array(16)
  if (c?.getRandomValues) c.getRandomValues(b)
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** The logged-in user's id (from the local session; no network call). */
async function currentUserId(userId) {
  if (userId) return userId
  try {
    const { data } = await supabase.auth.getSession()
    return data?.session?.user?.id ?? null
  } catch {
    return null
  }
}

async function run(fn) {
  try {
    return await fn()
  } catch (e) {
    console.error('[prakriti cloud]', e?.message ?? e)
    return { data: null, error: friendlyCloudError(e) }
  }
}

// ── Reports ──

/** Row for prakriti_reports from a report object (summary columns + full JSON). */
export function reportRow(report, { userId, consentAt }) {
  const name = typeof report?.input?.profileName === 'string' ? report.input.profileName.trim().slice(0, 40) : ''
  const bmi = Number(report?.body?.bmi)
  const primary = report?.vikriti?.primaryAggravated
  return {
    id: report.id,
    user_id: userId,
    consent_at: consentAt,
    profile_name: name || null,
    prakriti_type: report?.prakriti?.type ?? null,
    vikriti_primary: ['V', 'P', 'K'].includes(primary) ? primary : null,
    bmi: Number.isFinite(bmi) ? Math.round(bmi * 10) / 10 : null,
    red_flags: Array.isArray(report?.safety?.redFlags) ? report.safety.redFlags.map(String).slice(0, 20) : [],
    report,
  }
}

/**
 * Save a finished report to the patient's account.
 * @param {object} report  runAssessment() output (its id must be a UUID)
 * @param {{consent:boolean, userId?:string, now?:Date}} opts
 * @returns {Promise<{error: {code,message}|null}>}
 */
export function saveReportToCloud(report, { consent, userId, now = new Date() } = {}) {
  return run(async () => {
    if (consent !== true) return { error: fail('consent') }
    if (!report || !isUuid(report.id)) return { error: fail('invalid') }
    const uid = await currentUserId(userId)
    if (!uid) return { error: fail('notLoggedIn') }
    const row = reportRow(report, { userId: uid, consentAt: now.toISOString() })
    const { error } = await supabase.from(REPORTS_TABLE).insert(row)
    // Same id already saved (e.g. "Try again" after a lost response): treat as saved.
    if (error && String(error.code) === '23505') return { error: null }
    if (error) console.error('[prakriti cloud] save', error.code, error.message)
    return { error: friendlyCloudError(error) }
  })
}

/** The logged-in user's own reports (summary columns), newest first. */
export function listMyCloudReports({ userId, limit = 50 } = {}) {
  return run(async () => {
    const uid = await currentUserId(userId)
    if (!uid) return { data: [], error: fail('notLoggedIn') }
    const { data, error } = await supabase
      .from(REPORTS_TABLE)
      .select(SUMMARY_COLUMNS)
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(limit)
    return { data: data ?? [], error: friendlyCloudError(error) }
  })
}

/** Reports of one patient (for staff, e.g. on an appointment). Summary columns, newest first. */
export function listReportsForPatient(patientId, { limit = 3 } = {}) {
  return run(async () => {
    if (!isUuid(patientId)) return { data: [], error: null }
    const { data, error } = await supabase
      .from(REPORTS_TABLE)
      .select('id, created_at, prakriti_type')
      .eq('user_id', patientId)
      .order('created_at', { ascending: false })
      .limit(limit)
    return { data: data ?? [], error: friendlyCloudError(error) }
  })
}

/**
 * One report (owner or staff, by RLS).
 * @returns {Promise<{data: {report, userId, createdAt}|null, error}>}  data null + error notFound when missing / not visible
 */
export function getCloudReport(id) {
  return run(async () => {
    if (!isUuid(id)) return { data: null, error: fail('notFound') }
    const { data, error } = await supabase.from(REPORTS_TABLE).select('id, user_id, created_at, report').eq('id', id).maybeSingle()
    if (error) return { data: null, error: friendlyCloudError(error) }
    if (!data) return { data: null, error: fail('notFound') }
    return { data: { report: data.report, userId: data.user_id, createdAt: data.created_at }, error: null }
  })
}

/** Patient name / phone / e-mail for a report (staff only). */
export function getReportPatient(id) {
  return run(async () => {
    if (!isUuid(id)) return { data: null, error: fail('notFound') }
    const { data, error } = await supabase.rpc(PATIENT_RPC, { p_report_id: id })
    const row = Array.isArray(data) ? data[0] : data
    return { data: row ?? null, error: friendlyCloudError(error) }
  })
}

/** Delete a report (owner, or admin). error notFound when nothing was deleted (missing or not allowed). */
export function deleteCloudReport(id) {
  return run(async () => {
    if (!isUuid(id)) return { error: fail('notFound') }
    const { data, error } = await supabase.from(REPORTS_TABLE).delete().eq('id', id).select('id')
    if (error) return { error: friendlyCloudError(error) }
    if (!Array.isArray(data) || data.length === 0) return { error: fail('notFound') }
    return { error: null }
  })
}

/**
 * Staff list with patient details, newest first.
 * @returns {Promise<{data: object[], total: number, error}>}
 */
export function adminListReports({ limit = 50, offset = 0, search = '' } = {}) {
  return run(async () => {
    const q = typeof search === 'string' ? search.trim().slice(0, 100) : ''
    const { data, error } = await supabase.rpc(ADMIN_LIST_RPC, {
      p_limit: Math.min(Math.max(Math.trunc(limit) || 50, 1), 200),
      p_offset: Math.max(Math.trunc(offset) || 0, 0),
      p_search: q || null,
    })
    const rows = Array.isArray(data) ? data : []
    return { data: rows, total: rows.length ? Number(rows[0].total_count) || rows.length : 0, error: friendlyCloudError(error) }
  }).then((r) => ({ data: r.data ?? [], total: r.total ?? 0, error: r.error }))
}

/** Number of reports the caller can see (staff: all). */
export function countCloudReports() {
  return run(async () => {
    const { count, error } = await supabase.from(REPORTS_TABLE).select('id', { count: 'exact', head: true })
    return { data: count ?? 0, error: friendlyCloudError(error) }
  })
}

// ── Drafts ──

/** Which draft to use: 'local' | 'cloud' | 'same' | null (none). Newer updatedAt wins. */
export function pickNewerDraft(local, cloud) {
  const lt = local ? Date.parse(local.updatedAt) || 0 : null
  const ct = cloud ? Date.parse(cloud.updatedAt) || 0 : null
  if (lt === null && ct === null) return null
  if (ct === null) return 'local'
  if (lt === null) return 'cloud'
  if (ct > lt) return 'cloud'
  if (lt > ct) return 'local'
  return 'same'
}

/**
 * Upsert the user's draft. Same shape as storage.loadDraft(): { step, input, updatedAt, screen? }.
 */
export function saveCloudDraft(draft, { userId } = {}) {
  return run(async () => {
    if (!draft || typeof draft.input !== 'object' || draft.input === null) return { error: fail('invalid') }
    const uid = await currentUserId(userId)
    if (!uid) return { error: fail('notLoggedIn') }
    const step = Number.isInteger(draft.step) && draft.step >= 1 && draft.step <= 4 ? draft.step : null
    const updatedAt = Number.isNaN(Date.parse(draft.updatedAt)) ? new Date().toISOString() : draft.updatedAt
    const { error } = await supabase.from(DRAFTS_TABLE).upsert(
      {
        user_id: uid,
        step,
        screen: typeof draft.screen === 'string' && draft.screen.length < 40 ? draft.screen : null,
        input: draft.input,
        updated_at: updatedAt,
      },
      { onConflict: 'user_id' },
    )
    return { error: friendlyCloudError(error) }
  })
}

/** The user's draft, or data null when there is none. */
export function loadCloudDraft({ userId } = {}) {
  return run(async () => {
    const uid = await currentUserId(userId)
    if (!uid) return { data: null, error: fail('notLoggedIn') }
    const { data, error } = await supabase
      .from(DRAFTS_TABLE)
      .select('step, screen, input, updated_at')
      .eq('user_id', uid)
      .maybeSingle()
    if (error) return { data: null, error: friendlyCloudError(error) }
    if (!data || typeof data.input !== 'object' || data.input === null) return { data: null, error: null }
    const out = { step: Number.isInteger(data.step) ? data.step : 1, input: data.input, updatedAt: data.updated_at }
    if (typeof data.screen === 'string' && data.screen) out.screen = data.screen
    return { data: out, error: null }
  })
}

export function deleteCloudDraft({ userId } = {}) {
  return run(async () => {
    const uid = await currentUserId(userId)
    if (!uid) return { error: fail('notLoggedIn') }
    const { error } = await supabase.from(DRAFTS_TABLE).delete().eq('user_id', uid)
    return { error: friendlyCloudError(error) }
  })
}
