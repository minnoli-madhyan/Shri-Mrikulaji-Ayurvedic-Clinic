// "My saved reports" — the logged-in user's cloud reports (Prakriti home page + History page).
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, FileText, Loader2, Trash2 } from 'lucide-react'
import { formatDate, formatNumber, langOf } from '../uiHelpers'

/**
 * @param {{ reports:object[], loading:boolean, error:object|null, onDelete:(id:string)=>Promise<{error}> }} props
 */
const CloudReportList = ({ reports, loading, error, onDelete }) => {
  const { t, i18n } = useTranslation()
  const lang = langOf(i18n)
  const [busy, setBusy] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const typeName = (r) => (r.prakriti_type ? t(`prakriti.report.prakritiTypes.${r.prakriti_type}.name`) : '—')
  const imbalance = (r) =>
    r.vikriti_primary ? t('prakriti.cloud.imbalance', { dosha: t(`prakriti.report.doshas.${r.vikriti_primary}`) }) : t('prakriti.cloud.noImbalance')

  const remove = async (r) => {
    if (!window.confirm(t('prakriti.cloud.confirmDelete'))) return
    setBusy(r.id)
    setDeleteError('')
    const { error: err } = await onDelete(r.id)
    setBusy(null)
    if (err) setDeleteError(t(`prakriti.cloud.errors.${err.code}`, { defaultValue: t('prakriti.cloud.deleteFailed') }))
  }

  if (loading) {
    return (
      <p role="status" className="flex items-center gap-2 d2-muted text-lg">
        <Loader2 size={20} className="animate-spin" aria-hidden="true" />
        {t('prakriti.cloud.loading')}
      </p>
    )
  }

  if (error) {
    return (
      <p role="alert" className="flex items-start gap-2 font-semibold text-red-700">
        <AlertTriangle size={18} aria-hidden="true" className="shrink-0 mt-0.5" />
        {t(`prakriti.cloud.errors.${error.code}`, { defaultValue: t('prakriti.cloud.errors.generic') })}
      </p>
    )
  }

  if (reports.length === 0) return <p className="d2-muted text-lg">{t('prakriti.cloud.noCloudReports')}</p>

  return (
    <>
      <ul className="grid gap-3 md:grid-cols-2">
        {reports.map((r) => {
          const date = formatDate(r.created_at, lang)
          const title = r.profile_name || typeName(r)
          return (
            <li key={r.id} className="d2-card-soft p-4 flex flex-wrap items-center gap-3">
              <FileText size={22} aria-hidden="true" className="text-emerald-700 shrink-0" />
              <div className="flex-1 min-w-[10rem]">
                <p className="font-bold text-ink text-lg leading-snug">{t('prakriti.home.reportItem', { name: title, date })}</p>
                <p className="text-sm d2-muted">
                  {r.profile_name ? `${typeName(r)} · ` : ''}
                  {imbalance(r)}
                  {r.bmi != null && ` · BMI ${formatNumber(Number(r.bmi), lang)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Link to={`/prakriti/report/${encodeURIComponent(r.id)}`} className="d2-btn-green !px-4 !py-2.5 min-h-[44px]">
                  {t('prakriti.home.view')}
                </Link>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  disabled={busy === r.id}
                  className="d2-btn-outline !px-3 !py-2.5 min-h-[44px] disabled:opacity-50"
                  aria-label={`${t('prakriti.home.delete')}: ${title}, ${date}`}
                >
                  {busy === r.id ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Trash2 size={18} aria-hidden="true" />}
                  <span className="hidden sm:inline">{t('prakriti.home.delete')}</span>
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {deleteError && (
        <p role="alert" className="mt-3 font-semibold text-red-700">
          {deleteError}
        </p>
      )}
    </>
  )
}

export default CloudReportList
