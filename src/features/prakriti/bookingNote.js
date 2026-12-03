// Report → appointment hand-off. Kept tiny so the booking page does not pull in Prakriti content.

/** sessionStorage key written by the report, read once (then removed) by /appointment. */
export const BOOKING_NOTE_KEY = 'smac_booking_note'

/** appointments.notes limit (char_length <= 2000, supabase/migrations/20261028_security_hardening.sql). */
export const BOOKING_NOTE_MAX = 2000

/** Read the pending note without removing it (safe to call during render). */
export function peekBookingNote() {
  try {
    const v = globalThis.sessionStorage?.getItem(BOOKING_NOTE_KEY)
    return typeof v === 'string' ? v.slice(0, BOOKING_NOTE_MAX) : ''
  } catch {
    return ''
  }
}

export function clearBookingNote() {
  try {
    globalThis.sessionStorage?.removeItem(BOOKING_NOTE_KEY)
  } catch {
    /* ignore */
  }
}
