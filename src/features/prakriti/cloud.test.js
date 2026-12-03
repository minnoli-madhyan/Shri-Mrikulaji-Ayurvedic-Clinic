import { describe, it, expect, beforeEach, vi } from 'vitest'

// ── Mock Supabase client: records every builder call, resolves with a queued result ──
const mock = vi.hoisted(() => {
  const state = { calls: [], results: [], session: { user: { id: '11111111-1111-4111-8111-111111111111' } } }
  const next = () => state.results.shift() ?? { data: null, error: null }
  const builder = (table) => {
    const entry = { table, ops: [] }
    state.calls.push(entry)
    const b = {}
    for (const op of ['select', 'insert', 'upsert', 'delete', 'eq', 'order', 'limit', 'maybeSingle']) {
      b[op] = (...args) => {
        entry.ops.push([op, ...args])
        return b
      }
    }
    b.then = (res, rej) => Promise.resolve(next()).then(res, rej)
    return b
  }
  const client = {
    from: (t) => builder(t),
    rpc: (fn, args) => {
      state.calls.push({ rpc: fn, args })
      return Promise.resolve(next())
    },
    auth: { getSession: async () => ({ data: { session: state.session } }) },
  }
  return { state, client }
})

vi.mock('../../lib/supabase', () => ({ supabase: mock.client }))

import {
  saveReportToCloud,
  listMyCloudReports,
  getCloudReport,
  getReportPatient,
  deleteCloudReport,
  adminListReports,
  listReportsForPatient,
  saveCloudDraft,
  loadCloudDraft,
  deleteCloudDraft,
  pickNewerDraft,
  friendlyCloudError,
  newReportId,
  isUuid,
  reportRow,
} from './cloud.js'
import { runAssessment } from './engine/index.js'

const UID = '11111111-1111-4111-8111-111111111111'
const RID = '22222222-2222-4222-8222-222222222222'

const INPUT = {
  profileName: '  Papa  ',
  age: 40,
  sex: 'male',
  heightCm: 170,
  weightKg: 70,
  waistCm: null,
  activity: 'moderate',
  goal: 'maintain',
  diet: 'veg',
  pregnantOrBreastfeeding: false,
  conditions: ['diabetes'],
  prakritiAnswers: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`q${i + 1}`, 'P'])),
  vikritiAnswers: { v1: 'P', v2: 'P', v3: 'P', v4: '0', v5: '0', v6: '0' },
}

const makeReport = () => runAssessment(INPUT, { id: RID, now: new Date('2026-12-03T10:00:00Z') })

beforeEach(() => {
  mock.state.calls = []
  mock.state.results = []
  mock.state.session = { user: { id: UID } }
})

describe('saveReportToCloud', () => {
  it('inserts summary columns + full report with consent time and the session user', async () => {
    const report = makeReport()
    const now = new Date('2026-12-03T10:01:00Z')
    const { error } = await saveReportToCloud(report, { consent: true, now })
    expect(error).toBeNull()
    expect(mock.state.calls).toHaveLength(1)
    const { table, ops } = mock.state.calls[0]
    expect(table).toBe('prakriti_reports')
    expect(ops[0][0]).toBe('insert')
    const row = ops[0][1]
    expect(row).toMatchObject({
      id: RID,
      user_id: UID,
      consent_at: '2026-12-03T10:01:00.000Z',
      profile_name: 'Papa',
      prakriti_type: report.prakriti.type,
      bmi: report.body.bmi,
    })
    expect(row.red_flags).toEqual(report.safety.redFlags)
    expect(row.red_flags).toContain('condition:diabetes')
    expect(row.report).toBe(report)
    expect(['V', 'P', 'K', null]).toContain(row.vikriti_primary)
  })

  it('refuses without consent, without login, or with a non-UUID id (no request sent)', async () => {
    expect((await saveReportToCloud(makeReport(), { consent: false })).error.code).toBe('consent')
    expect((await saveReportToCloud({ ...makeReport(), id: 'abc' }, { consent: true })).error.code).toBe('invalid')
    mock.state.session = null
    expect((await saveReportToCloud(makeReport(), { consent: true })).error.code).toBe('notLoggedIn')
    expect(mock.state.calls).toHaveLength(0)
  })

  it('maps a missing table to notSetUp and treats a duplicate id as saved', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mock.state.results.push({ data: null, error: { code: 'PGRST205', message: "Could not find the table 'public.prakriti_reports' in the schema cache" } })
    const r1 = await saveReportToCloud(makeReport(), { consent: true })
    expect(r1.error.code).toBe('notSetUp')
    expect(r1.error.message).toMatch(/aren't set up on the server/)
    mock.state.results.push({ data: null, error: { code: '23505', message: 'duplicate key value' } })
    expect((await saveReportToCloud(makeReport(), { consent: true })).error).toBeNull()
    spy.mockRestore()
  })

  it('never throws when the client throws (network)', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const orig = mock.client.from
    mock.client.from = () => {
      throw new TypeError('Failed to fetch')
    }
    const { error } = await saveReportToCloud(makeReport(), { consent: true })
    expect(error.code).toBe('network')
    mock.client.from = orig
    spy.mockRestore()
  })
})

describe('reportRow', () => {
  it('drops an empty name and caps it at 40 characters', () => {
    const r = makeReport()
    expect(reportRow({ ...r, input: { ...r.input, profileName: '' } }, { userId: UID, consentAt: 'x' }).profile_name).toBeNull()
    expect(reportRow({ ...r, input: { ...r.input, profileName: 'a'.repeat(60) } }, { userId: UID, consentAt: 'x' }).profile_name).toHaveLength(40)
  })
})

describe('reading and deleting reports', () => {
  it('lists only the user’s own reports, newest first', async () => {
    mock.state.results.push({ data: [{ id: RID }], error: null })
    const { data, error } = await listMyCloudReports()
    expect(error).toBeNull()
    expect(data).toEqual([{ id: RID }])
    const { ops } = mock.state.calls[0]
    expect(ops).toContainEqual(['eq', 'user_id', UID])
    expect(ops).toContainEqual(['order', 'created_at', { ascending: false }])
    expect(ops[0][0]).toBe('select')
    expect(ops[0][1]).not.toContain('report,') // summary columns only
  })

  it('gets one report by id and reports notFound for missing rows or bad ids', async () => {
    const report = makeReport()
    mock.state.results.push({ data: { id: RID, user_id: UID, created_at: 'c', report }, error: null })
    const ok = await getCloudReport(RID)
    expect(ok.data).toEqual({ report, userId: UID, createdAt: 'c' })
    expect(mock.state.calls[0].ops).toContainEqual(['eq', 'id', RID])
    mock.state.results.push({ data: null, error: null })
    expect((await getCloudReport(RID)).error.code).toBe('notFound')
    expect((await getCloudReport('nope')).error.code).toBe('notFound')
  })

  it('delete: asks for the deleted row back and flags 0 rows as notFound', async () => {
    mock.state.results.push({ data: [{ id: RID }], error: null })
    expect((await deleteCloudReport(RID)).error).toBeNull()
    const { ops } = mock.state.calls[0]
    expect(ops.map((o) => o[0])).toEqual(['delete', 'eq', 'select'])
    mock.state.results.push({ data: [], error: null })
    expect((await deleteCloudReport(RID)).error.code).toBe('notFound')
  })

  it('patient lookup and per-patient list', async () => {
    mock.state.results.push({ data: [{ full_name: 'A', phone: '9', email: 'e' }], error: null })
    expect((await getReportPatient(RID)).data).toEqual({ full_name: 'A', phone: '9', email: 'e' })
    expect(mock.state.calls[0]).toEqual({ rpc: 'prakriti_report_patient', args: { p_report_id: RID } })
    mock.state.results.push({ data: [{ id: RID }], error: null })
    expect((await listReportsForPatient(UID)).data).toEqual([{ id: RID }])
    expect(mock.state.calls[1].ops).toContainEqual(['eq', 'user_id', UID])
    expect((await listReportsForPatient(null)).data).toEqual([])
  })
})

describe('adminListReports', () => {
  it('calls the RPC with clamped paging and trimmed search; reads total_count', async () => {
    mock.state.results.push({ data: [{ id: RID, total_count: 73 }], error: null })
    const r = await adminListReports({ limit: 5000, offset: -4, search: '  98765 ' })
    expect(mock.state.calls[0]).toEqual({ rpc: 'admin_list_prakriti_reports', args: { p_limit: 200, p_offset: 0, p_search: '98765' } })
    expect(r).toEqual({ data: [{ id: RID, total_count: 73 }], total: 73, error: null })
  })

  it('sends null for an empty search and maps permission errors', async () => {
    mock.state.results.push({ data: null, error: { code: '42501', message: 'Only clinic staff can list Prakriti reports' } })
    const r = await adminListReports()
    expect(mock.state.calls[0].args).toEqual({ p_limit: 50, p_offset: 0, p_search: null })
    expect(r.data).toEqual([])
    expect(r.total).toBe(0)
    expect(r.error.code).toBe('notAllowed')
  })

  it('maps a missing function to notSetUp', async () => {
    mock.state.results.push({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } })
    expect((await adminListReports()).error.code).toBe('notSetUp')
  })
})

describe('drafts', () => {
  const draft = { step: 2, input: { age: '40' }, updatedAt: '2026-12-03T09:00:00.000Z', screen: 'p:q1' }

  it('upserts one row per user with the draft time', async () => {
    expect((await saveCloudDraft(draft)).error).toBeNull()
    const { table, ops } = mock.state.calls[0]
    expect(table).toBe('prakriti_drafts')
    expect(ops[0]).toEqual([
      'upsert',
      { user_id: UID, step: 2, screen: 'p:q1', input: { age: '40' }, updated_at: '2026-12-03T09:00:00.000Z' },
      { onConflict: 'user_id' },
    ])
  })

  it('loads the draft in storage.loadDraft() shape, or null', async () => {
    mock.state.results.push({ data: { step: 3, screen: 'v:v1', input: { a: 1 }, updated_at: 'T' }, error: null })
    expect((await loadCloudDraft()).data).toEqual({ step: 3, screen: 'v:v1', input: { a: 1 }, updatedAt: 'T' })
    expect(mock.state.calls[0].ops).toContainEqual(['eq', 'user_id', UID])
    mock.state.results.push({ data: null, error: null })
    expect(await loadCloudDraft()).toEqual({ data: null, error: null })
  })

  it('deletes only the user’s draft; needs a login', async () => {
    await deleteCloudDraft()
    expect(mock.state.calls[0].ops).toEqual([['delete'], ['eq', 'user_id', UID]])
    mock.state.session = null
    expect((await deleteCloudDraft()).error.code).toBe('notLoggedIn')
    expect((await saveCloudDraft(draft)).error.code).toBe('notLoggedIn')
  })

  it('pickNewerDraft: newer updatedAt wins', () => {
    const a = { updatedAt: '2026-12-03T09:00:00Z' }
    const b = { updatedAt: '2026-12-03T10:00:00Z' }
    expect(pickNewerDraft(null, null)).toBeNull()
    expect(pickNewerDraft(a, null)).toBe('local')
    expect(pickNewerDraft(null, a)).toBe('cloud')
    expect(pickNewerDraft(a, b)).toBe('cloud')
    expect(pickNewerDraft(b, a)).toBe('local')
    expect(pickNewerDraft(a, { ...a })).toBe('same')
  })
})

describe('helpers', () => {
  it('newReportId makes v4 UUIDs', () => {
    for (let i = 0; i < 20; i++) expect(isUuid(newReportId())).toBe(true)
  })

  it('friendlyCloudError maps common errors', () => {
    expect(friendlyCloudError(null)).toBeNull()
    expect(friendlyCloudError({ code: '42P01', message: 'relation "public.prakriti_reports" does not exist' }).code).toBe('notSetUp')
    expect(friendlyCloudError({ message: 'new row violates row-level security policy' }).code).toBe('notAllowed')
    expect(friendlyCloudError({ code: '23514', message: 'check constraint' }).code).toBe('tooLarge')
    expect(friendlyCloudError({ message: 'something odd' }).code).toBe('generic')
  })
})
