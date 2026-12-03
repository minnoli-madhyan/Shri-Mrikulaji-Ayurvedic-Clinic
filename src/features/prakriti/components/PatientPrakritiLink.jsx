// Doctor dashboard: "Prakriti report" link(s) for an appointment's patient, when the
// patient (appointments.patient_id) has saved reports in their account. Renders nothing
// for guest bookings, when there are none, or before the migration is run.
import React, { useEffect, useState } from 'react'
import { ClipboardList, ExternalLink } from 'lucide-react'
import { listReportsForPatient } from '../cloud'

const TYPE_LABEL = {
  vata: 'Vata', pitta: 'Pitta', kapha: 'Kapha',
  'vata-pitta': 'Vata-Pitta', 'pitta-kapha': 'Pitta-Kapha', 'vata-kapha': 'Vata-Kapha', tridosha: 'Tridosha',
}

const PatientPrakritiLink = ({ patientId }) => {
  const [state, setState] = useState({ key: null, rows: [] })

  useEffect(() => {
    if (!patientId) return undefined
    let off = false
    listReportsForPatient(patientId, { limit: 3 }).then(({ data }) => {
      if (!off) setState({ key: patientId, rows: data ?? [] })
    })
    return () => {
      off = true
    }
  }, [patientId])

  const rows = state.key === patientId ? state.rows : []
  if (!patientId || rows.length === 0) return null

  return (
    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
      <p className="text-xs font-bold text-emerald-700 mb-2 flex items-center gap-1.5">
        <ClipboardList size={13} /> Prakriti report{rows.length > 1 ? 's' : ''}
      </p>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.id}>
            <a
              href={`/prakriti/report/${encodeURIComponent(r.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:underline"
            >
              <ExternalLink size={13} />
              {TYPE_LABEL[r.prakriti_type] || 'Report'} ·{' '}
              {new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default PatientPrakritiLink
