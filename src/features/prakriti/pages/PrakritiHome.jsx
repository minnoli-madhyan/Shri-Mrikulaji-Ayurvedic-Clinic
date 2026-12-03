// /prakriti — intro, start / resume, saved reports, export / import.
// Logged in: "My saved reports" from the account (cloud) + older device-only reports;
// the unfinished draft is the newer of this device's and the account's.
import React, { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Clock, Download, FileText, Lock, Trash2, Upload, Info } from 'lucide-react'
import PageHeader from '../../../components/PageHeader'
import AuthModal from '../../../components/AuthModal'
import CloudReportList from '../components/CloudReportList'
import SaveProgressHint from '../components/SaveProgressHint'
import { useCloudDraft, useMyCloudReports } from '../useCloud'
import {
  clearDraft,
  deleteAll,
  deleteReport,
  exportReportsBlob,
  importReports,
  listReports,
  loadDraft,
  EXPORT_FILENAME,
} from '../storage'
import { formatDate, langOf } from '../uiHelpers'

const TOTAL_STEPS = 4
const WHAT_YOU_GET = ['prakriti', 'vikriti', 'body', 'plan']

const PrakritiHome = () => {
  const { t, i18n } = useTranslation()
  const lang = langOf(i18n)
  const navigate = useNavigate()
  const fileRef = useRef(null)

  const [draft, setDraft] = useState(() => loadDraft())
  const [reports, setReports] = useState(() => listReports())
  const [status, setStatus] = useState(null) // {kind:'ok'|'error', text}
  const [authOpen, setAuthOpen] = useState(false)

  // A newer draft in the account replaces the one shown here.
  const cloudDraft = useCloudDraft((d) => setDraft(d))
  const cloud = useMyCloudReports()

  // Reports already in the account are listed there, not twice.
  const cloudIds = useMemo(() => new Set(cloud.reports.map((r) => r.id)), [cloud.reports])
  const deviceReports = cloud.loggedIn ? reports.filter((r) => !cloudIds.has(r.id)) : reports


  const refresh = () => setReports(listReports())

  const startFresh = () => {
    if (draft && !window.confirm(t('prakriti.home.confirmStartFresh'))) return
    clearDraft()
    cloudDraft.clear()
    setDraft(null)
    navigate('/prakriti/assess')
  }

  const onDelete = (id) => {
    if (!window.confirm(t('prakriti.home.confirmDelete'))) return
    deleteReport(id)
    refresh()
  }

  const onDeleteAll = () => {
    if (!window.confirm(t('prakriti.home.confirmDeleteAll'))) return
    deleteAll()
    refresh()
    setStatus(null)
  }

  const onExport = () => {
    const url = URL.createObjectURL(exportReportsBlob())
    const a = document.createElement('a')
    a.href = url
    a.download = EXPORT_FILENAME
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const onImportFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const { added, skipped } = importReports(text)
      const parts = [t('prakriti.home.importSuccess', { count: added })]
      if (skipped > 0) parts.push(t('prakriti.home.importSkipped', { count: skipped }))
      setStatus({ kind: 'ok', text: parts.join(' ') })
      refresh()
    } catch {
      setStatus({ kind: 'error', text: t('prakriti.home.importError') })
    }
  }

  const typeName = (r) => t(`prakriti.report.prakritiTypes.${r.prakriti.type}.name`)

  return (
    <div className="bg-paper text-ink">
      <PageHeader badge={t('prakriti.home.badge')} title={t('prakriti.home.title')} subtitle={t('prakriti.home.subtitle')}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-base font-semibold text-ink">
          <span className="inline-flex items-center gap-2">
            <Clock size={18} aria-hidden="true" className="text-emerald-700" />
            {t('prakriti.home.time')}
          </span>
          <span className="inline-flex items-center gap-2">
            <Lock size={18} aria-hidden="true" className="text-emerald-700" />
            {t('prakriti.home.privacy')}
          </span>
        </div>

        <SaveProgressHint onLogin={() => setAuthOpen(true)} />

        {draft ? (
          <div className="flex flex-col gap-3 mt-1">
            <p className="d2-muted">{t('prakriti.home.resumeHint')}</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/prakriti/assess" className="d2-btn-dark">
                {t('prakriti.home.resume', { step: draft.step, total: TOTAL_STEPS })}
              </Link>
              <button type="button" onClick={startFresh} className="d2-btn-outline">
                {t('prakriti.home.startFresh')}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-1">
            <button type="button" onClick={startFresh} className="d2-btn-dark">
              {t('prakriti.home.start')}
            </button>
          </div>
        )}
      </PageHeader>

      <section className="d2-x d2-section grid gap-6 lg:grid-cols-2">
        <div className="d2-card p-5 md:p-7">
          <h2 className="d2-h2 !text-3xl mb-4">{t('prakriti.home.whatYouGetTitle')}</h2>
          <ul className="flex flex-col gap-3">
            {WHAT_YOU_GET.map((k) => (
              <li key={k} className="flex gap-3 text-lg text-ink leading-snug">
                <CheckCircle2 size={22} aria-hidden="true" className="text-emerald-700 shrink-0 mt-0.5" />
                {t(`prakriti.home.whatYouGet.${k}`)}
              </li>
            ))}
          </ul>
        </div>
        <div className="border-2 border-ink bg-haldi-light rounded-xl p-5 md:p-7">
          <h2 className="d2-h2 !text-3xl mb-3 flex items-center gap-2">
            <Info size={26} aria-hidden="true" className="shrink-0" />
            {t('prakriti.home.disclaimerTitle')}
          </h2>
          <p className="text-lg text-ink leading-relaxed">{t('prakriti.home.disclaimer')}</p>
        </div>
      </section>

      {cloud.loggedIn && (
        <section className="d2-x pb-10" aria-labelledby="pr-cloud-title">
          <div className="border-t-2 border-ink pt-8 md:pt-10">
            <h2 id="pr-cloud-title" className="d2-h2 mb-2">
              {t('prakriti.cloud.myReportsTitle')}
            </h2>
            <p className="d2-muted mb-5">{t('prakriti.cloud.myReportsHint')}</p>
            <CloudReportList
              reports={cloud.reports}
              loading={cloud.loading}
              error={cloud.error}
              onDelete={async (id) => {
                const res = await cloud.remove(id)
                if (!res.error) refresh()
                return res
              }}
            />
          </div>
        </section>
      )}

      <section className="d2-x pb-14 md:pb-20" aria-labelledby="pr-saved-title">
        <div className="border-t-2 border-ink pt-8 md:pt-10">
          <h2 id="pr-saved-title" className="d2-h2 mb-5">
            {cloud.loggedIn ? t('prakriti.cloud.deviceReportsTitle') : t('prakriti.home.savedReports')}
          </h2>

          {deviceReports.length === 0 ? (
            <p className="d2-muted text-lg">{cloud.loggedIn ? t('prakriti.cloud.noDeviceReports') : t('prakriti.home.noReports')}</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {deviceReports.map((r) => (
                <li key={r.id} className="d2-card-soft p-4 flex flex-wrap items-center gap-3">
                  <FileText size={22} aria-hidden="true" className="text-emerald-700 shrink-0" />
                  <div className="flex-1 min-w-[10rem]">
                    <p className="font-bold text-ink text-lg leading-snug">
                      {t('prakriti.home.reportItem', {
                        name: r.input?.profileName || typeName(r),
                        date: formatDate(r.createdAt, lang),
                      })}
                    </p>
                    {r.input?.profileName && <p className="text-sm d2-muted">{typeName(r)}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/prakriti/report/${encodeURIComponent(r.id)}`} className="d2-btn-green !px-4 !py-2.5 min-h-[44px]">
                      {t('prakriti.home.view')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(r.id)}
                      className="d2-btn-outline !px-3 !py-2.5 min-h-[44px]"
                      aria-label={`${t('prakriti.home.delete')}: ${r.input?.profileName || typeName(r)}, ${formatDate(r.createdAt, lang)}`}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                      <span className="hidden sm:inline">{t('prakriti.home.delete')}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-col gap-3">
            <p className="d2-muted">{t('prakriti.home.exportHint')}</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={onExport} disabled={reports.length === 0} className="d2-btn-outline">
                <Download size={18} aria-hidden="true" />
                {t('prakriti.home.export')}
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="d2-btn-outline">
                <Upload size={18} aria-hidden="true" />
                {t('prakriti.home.import')}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={onImportFile}
              />
              {reports.length > 0 && (
                <button type="button" onClick={onDeleteAll} className="d2-btn border-2 border-red-700 text-red-800 bg-white hover:bg-red-50">
                  <Trash2 size={18} aria-hidden="true" />
                  {t('prakriti.home.deleteAll')}
                </button>
              )}
            </div>
            <p role="status" aria-live="polite" className={`font-semibold ${status?.kind === 'error' ? 'text-red-700' : 'text-emerald-800'}`}>
              {status?.text ?? ''}
            </p>
          </div>
        </div>
      </section>
      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}

export default PrakritiHome
