// Small nudge for guests: "Log in to save your progress across devices". Hidden when logged in.
import React from 'react'
import { useTranslation } from 'react-i18next'
import { CloudUpload } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'

const SaveProgressHint = ({ onLogin, className = '' }) => {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  if (loading || user) return null
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink ${className}`}>
      <CloudUpload size={16} aria-hidden="true" className="text-emerald-700 shrink-0" />
      <span>{t('prakriti.cloud.saveProgressHint')}</span>
      <button
        type="button"
        onClick={onLogin}
        className="min-h-[44px] px-1 font-bold underline underline-offset-4 decoration-2 hover:text-emerald-800"
      >
        {t('prakriti.cloud.saveProgressLink')}
      </button>
    </p>
  )
}

export default SaveProgressHint
