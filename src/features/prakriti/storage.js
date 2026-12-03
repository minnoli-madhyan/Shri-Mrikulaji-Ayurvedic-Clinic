// Prakriti Check — local-only storage (spec: "Storage").
// pn_draft_v1   { step, input, updatedAt, screen? }  (screen = exact quiz screen id to resume on)
// pn_reports_v1 array of reports, newest first, max 20.
// Every localStorage access is guarded: private mode / quota errors never throw to the UI.

export const DRAFT_KEY = 'pn_draft_v1'
export const REPORTS_KEY = 'pn_reports_v1'
export const MAX_REPORTS = 20
export const EXPORT_FILENAME = 'prakriti-reports.json'

function store() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function readJson(key) {
  const ls = store()
  if (!ls) return null
  try {
    const raw = ls.getItem(key)
    return raw == null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function writeJson(key, value) {
  const ls = store()
  if (!ls) return false
  try {
    ls.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function removeKey(key) {
  const ls = store()
  if (!ls) return false
  try {
    ls.removeItem(key)
    return true
  } catch {
    return false
  }
}

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v)

/** Minimal shape check for a saved / imported report. */
export function isValidReport(r) {
  return (
    isObject(r) &&
    r.version === 1 &&
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    typeof r.createdAt === 'string' &&
    !Number.isNaN(Date.parse(r.createdAt)) &&
    isObject(r.input) &&
    isObject(r.body) &&
    isObject(r.prakriti) &&
    isObject(r.prakriti.pct) &&
    typeof r.prakriti.type === 'string' &&
    isObject(r.vikriti) &&
    isObject(r.vikriti.counts) &&
    isObject(r.dhatu) &&
    typeof r.agni === 'string' &&
    typeof r.sharira === 'string' &&
    isObject(r.safety) &&
    Array.isArray(r.safety.redFlags) &&
    isObject(r.plan) &&
    isObject(r.plan.ahara) &&
    Array.isArray(r.plan.vihara) &&
    Array.isArray(r.plan.dinacharya) &&
    Array.isArray(r.plan.notes)
  )
}

const byNewest = (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)

// ── Reports ──

/** @returns {any[]} newest first */
export function listReports() {
  const data = readJson(REPORTS_KEY)
  return Array.isArray(data) ? data.filter(isValidReport) : []
}

export function getReport(id) {
  return listReports().find((r) => r.id === id) ?? null
}

/** Adds (or replaces by id) a report. Returns true when written. */
export function saveReport(report) {
  if (!isValidReport(report)) return false
  const rest = listReports().filter((r) => r.id !== report.id)
  const next = [report, ...rest].sort(byNewest).slice(0, MAX_REPORTS)
  return writeJson(REPORTS_KEY, next)
}

export function deleteReport(id) {
  return writeJson(
    REPORTS_KEY,
    listReports().filter((r) => r.id !== id),
  )
}

export function deleteAll() {
  return removeKey(REPORTS_KEY)
}

// ── Draft ──

/** @returns {{step:number, input:any, updatedAt:string, screen?:string}|null} */
export function loadDraft() {
  const d = readJson(DRAFT_KEY)
  if (!isObject(d) || !isObject(d.input)) return null
  const step = Number.isInteger(d.step) && d.step >= 1 && d.step <= 4 ? d.step : 1
  const out = { step, input: d.input, updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : '' }
  if (typeof d.screen === 'string' && d.screen.length > 0 && d.screen.length < 40) out.screen = d.screen
  return out
}

/**
 * @param {number} step   section 1–4 (About you, Prakriti, Vikriti, Finish)
 * @param {any} input
 * @param {Date} [now]
 * @param {string} [screen] exact quiz screen id
 */
export function saveDraft(step, input, now = new Date(), screen) {
  const d = { step, input, updatedAt: now.toISOString() }
  if (screen) d.screen = screen
  return writeJson(DRAFT_KEY, d)
}

export function clearDraft() {
  return removeKey(DRAFT_KEY)
}

// ── Export / import ──

/** JSON text of all saved reports (pretty-printed). */
export function exportReports() {
  return JSON.stringify({ app: 'prakriti-check', version: 1, exportedAt: new Date().toISOString(), reports: listReports() }, null, 2)
}

/** Blob for a download link. */
export function exportReportsBlob() {
  return new Blob([exportReports()], { type: 'application/json' })
}

/**
 * Import reports from exported JSON text. Accepts the export wrapper or a bare array.
 * Invalid entries and ids already saved are skipped. Throws on unreadable files.
 * @param {string} text
 * @returns {{added:number, skipped:number}}
 */
export function importReports(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON')
  }
  let list
  if (Array.isArray(data)) list = data
  else if (isObject(data) && data.version === 1 && Array.isArray(data.reports)) list = data.reports
  else throw new Error('Not a Prakriti Check export')

  const existing = listReports()
  const ids = new Set(existing.map((r) => r.id))
  const toAdd = []
  let skipped = 0
  for (const r of list) {
    if (!isValidReport(r) || ids.has(r.id)) {
      skipped++
      continue
    }
    ids.add(r.id)
    toAdd.push(r)
  }
  if (toAdd.length > 0) {
    const merged = [...existing, ...toAdd].sort(byNewest)
    const kept = merged.slice(0, MAX_REPORTS)
    const dropped = toAdd.filter((r) => !kept.includes(r)).length
    if (!writeJson(REPORTS_KEY, kept)) throw new Error('Storage unavailable')
    return { added: toAdd.length - dropped, skipped: skipped + dropped }
  }
  return { added: 0, skipped }
}
