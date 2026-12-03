// React glue for cloud.js: draft sync for logged-in users and the "my reports" list.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { deleteCloudDraft, deleteCloudReport, listMyCloudReports, loadCloudDraft, pickNewerDraft, saveCloudDraft } from './cloud'
import { deleteReport, loadDraft, saveDraft } from './storage'

const DRAFT_DEBOUNCE_MS = 1000

const logError = (what, error) => {
  if (error) console.warn(`[prakriti] ${what}:`, error.message)
}

/**
 * Keeps the local draft and the logged-in user's cloud draft in step.
 *  - On login / page open: the newer of the two wins. A newer cloud draft is written to
 *    localStorage and handed to `onAdopt(draft)`; a newer local one is pushed up.
 *  - `queue(draft)` uploads after ~1 s of quiet (fire-and-forget, errors only logged).
 *  - `clear()` drops anything queued and deletes the cloud draft.
 * Guests: everything is a no-op (localStorage only).
 * @param {(draft:object)=>void} [onAdopt]
 */
export function useCloudDraft(onAdopt) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const onAdoptRef = useRef(onAdopt)
  const userRef = useRef(userId)
  const timer = useRef(0)
  const pending = useRef(null)
  const chain = useRef(Promise.resolve()) // cloud draft calls run one after another (no save landing after a delete)

  useEffect(() => {
    onAdoptRef.current = onAdopt
    userRef.current = userId
  })

  const enqueue = useCallback((fn) => {
    chain.current = chain.current.then(fn).catch(() => {})
    return chain.current
  }, [])

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    const d = pending.current
    const uid = userRef.current
    pending.current = null
    if (!d || !uid) return
    enqueue(() => saveCloudDraft(d, { userId: uid }).then((r) => logError('cloud draft save', r.error)))
  }, [enqueue])

  // Login (or page open while logged in): reconcile.
  useEffect(() => {
    if (!userId) return undefined
    let cancelled = false
    enqueue(async () => {
      const { data: cloud, error } = await loadCloudDraft({ userId })
      if (cancelled) return
      if (error) {
        logError('cloud draft load', error)
        return
      }
      const local = loadDraft()
      const pick = pickNewerDraft(local, cloud)
      if (pick === 'cloud') {
        saveDraft(cloud.step, cloud.input, new Date(cloud.updatedAt), cloud.screen)
        onAdoptRef.current?.(loadDraft() ?? cloud)
      } else if (pick === 'local') {
        const r = await saveCloudDraft(local, { userId })
        logError('cloud draft push', r.error)
      }
    })
    return () => {
      cancelled = true
    }
  }, [userId, enqueue])

  // Leaving the page: send what is still waiting.
  useEffect(() => () => flush(), [flush])

  const queue = useCallback(
    (draft) => {
      if (!userRef.current || !draft) return
      pending.current = draft
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, DRAFT_DEBOUNCE_MS)
    },
    [flush],
  )

  const clear = useCallback(() => {
    clearTimeout(timer.current)
    pending.current = null
    const uid = userRef.current
    if (!uid) return Promise.resolve()
    return enqueue(() => deleteCloudDraft({ userId: uid }).then((r) => logError('cloud draft delete', r.error)))
  }, [enqueue])

  return { queue, clear, flush, loggedIn: !!userId }
}

/**
 * The logged-in user's cloud reports.
 * @returns {{reports:object[], loading:boolean, error:object|null, remove:(id:string)=>Promise<{error}>, reload:()=>void, loggedIn:boolean}}
 */
export function useMyCloudReports() {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [state, setState] = useState({ key: null, reports: [], error: null })
  const [nonce, setNonce] = useState(0)
  const key = userId ? `${userId}:${nonce}` : null

  useEffect(() => {
    if (!userId) return undefined
    let off = false
    const k = `${userId}:${nonce}`
    listMyCloudReports({ userId }).then(({ data, error }) => {
      if (!off) setState({ key: k, reports: data ?? [], error })
    })
    return () => {
      off = true
    }
  }, [userId, nonce])

  const remove = useCallback(async (id) => {
    const res = await deleteCloudReport(id)
    if (!res.error) {
      deleteReport(id) // also the copy on this device
      setState((s) => ({ ...s, reports: s.reports.filter((r) => r.id !== id) }))
    }
    return res
  }, [])

  const reload = useCallback(() => setNonce((n) => n + 1), [])

  const ready = key !== null && state.key === key
  // Keep showing the last list while reloading.
  const shown = state.key && userId && state.key.startsWith(`${userId}:`)
  return {
    reports: shown ? state.reports : [],
    loading: !!userId && !ready && !shown,
    error: shown ? state.error : null,
    remove,
    reload,
    loggedIn: !!userId,
  }
}
