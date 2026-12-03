import React from 'react';
import { useTranslation } from 'react-i18next';
import { Phone, RotateCw } from 'lucide-react';
import { CLINIC_PHONE } from '../lib/contact';

/**
 * Friendly message for when data could not be loaded (theme D2).
 * The technical error goes to the console, never to the visitor.
 * `dark` is kept for callers that place it on a dark band.
 */
const LoadError = ({ error, onRetry, dark = false, className = '' }) => {
  const { t } = useTranslation();
  if (error) console.error('[LoadError]', error);

  return (
    <div
      role="alert"
      className={`max-w-xl rounded-xl border-2 p-6 ${
        dark ? 'border-white/40 bg-white/10 text-white' : 'border-ink bg-paper text-ink'
      } ${className}`}
    >
      <p className="font-bold text-lg mb-1">{t('common.loadErrorTitle')}</p>
      <p className={`mb-5 ${dark ? 'text-emerald-100' : 'd2-muted'}`}>{t('common.loadErrorText')}</p>
      <div className="flex flex-wrap gap-3">
        {onRetry && (
          <button type="button" onClick={onRetry} className={dark ? 'd2-btn border-2 border-white/60 text-white hover:bg-white/10' : 'd2-btn-outline'}>
            <RotateCw size={16} aria-hidden="true" /> {t('common.retry')}
          </button>
        )}
        <a href={`tel:${CLINIC_PHONE}`} className="d2-btn-haldi">
          <Phone size={16} aria-hidden="true" /> {t('common.callClinic')}
        </a>
      </div>
    </div>
  );
};

export default LoadError;
