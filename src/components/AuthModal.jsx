// src/components/AuthModal.jsx
// Fully i18n-enabled. All UI strings use t() from react-i18next.
// Now includes: Login · Sign Up · Forgot Password (inline view)
// Theme D2: paper panel, 2px ink border, ink-underlined tabs, d2 inputs/buttons.

import React, { useEffect, useId, useRef, useState } from 'react';
import {
  X, Mail, Lock, User, Phone, Eye, EyeOff,
  CheckCircle, Leaf, AlertCircle, ArrowLeft, KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { isValidIndianMobile } from '../lib/validation';

// ─── Reusable input ──────────────────────────────────────────────────────────
const InputField = ({
  icon: Icon, label, type = 'text', value, onChange,
  onBlur, placeholder, error, rightEl, maxLength, inputMode,
}) => {
  const id = useId();
  return (
  <div>
    <label htmlFor={id} className="d2-label">{label}</label>
    <div className="relative">
      <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700 pointer-events-none" size={17} aria-hidden="true" />
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        className={`d2-input !pl-10 ${rightEl ? '!pr-12' : ''} ${error ? '!border-red-600 !bg-red-50 focus:!ring-red-200' : ''}`}
      />
      {rightEl && (
        <div className="absolute right-0.5 top-1/2 -translate-y-1/2">{rightEl}</div>
      )}
    </div>
    {error && (
      <p className="text-red-700 text-sm font-semibold mt-1 flex items-center gap-1" role="alert">
        <AlertCircle size={14} aria-hidden="true" />{error}
      </p>
    )}
  </div>
  );
};

// ─── View enum ───────────────────────────────────────────────────────────────
const VIEW = { LOGIN: 'login', SIGNUP: 'signup', FORGOT: 'forgot', FORGOT_SENT: 'forgot_sent' };

// ─── Main component ──────────────────────────────────────────────────────────
// initialView: "login" (default) or "signup". Remount (key) to change it while open.
const AuthModal = ({ isOpen, onClose, initialView = 'login' }) => {
  const startView = initialView === 'signup' ? VIEW.SIGNUP : VIEW.LOGIN;
  const { t } = useTranslation();
  const { signIn, signUp, sendPasswordReset } = useAuth();

  const [view, setView]           = useState(startView);
  const [showPass, setShowPass]   = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [serverError, setServerError] = useState('');
  const [notice, setNotice]           = useState('');

  // Supabase returns English technical messages; show something a patient understands.
  const friendlyAuthError = (error) => {
    const m = String(error?.message || '').toLowerCase();
    if (m.includes('invalid login credentials')) return t('authExtra.invalidCredentials');
    if (m.includes('already registered') || m.includes('already exists')) return t('authExtra.alreadyRegistered');
    if (m.includes('email not confirmed')) return t('auth.validation.emailConfirmRequired');
    console.error('[auth]', error?.message);
    return t('authExtra.generic');
  };
  const [form, setForm]           = useState({
    name: '', email: '', phone: '',
    password: '', confirmPassword: '',
    resetEmail: '',
  });
  const [errors, setErrors]       = useState({});
  const closeBtnRef = useRef(null);

  // Escape closes the modal (goes through the close button so state is reset the same way)
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeBtnRef.current?.click(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  if (!isOpen) return null;

  // ── Validation ──────────────────────────────────────────────────────────
  const validateField = (key, value) => {
    switch (key) {
      case 'name':
        if (!value.trim()) return t('auth.validation.nameRequired');
        if (value.trim().length < 3) return t('auth.validation.nameMinLength');
        return '';
      case 'phone':
        if (!value.trim()) return t('auth.validation.phoneRequired');
        if (!isValidIndianMobile(value))
          return t('auth.validation.phoneInvalid');
        return '';
      case 'email':
        if (!value.trim()) return t('auth.validation.emailRequired');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
          return t('auth.validation.emailInvalid');
        return '';
      case 'password':
        if (!value) return t('auth.validation.passwordRequired');
        if (value.length < 6) return t('auth.validation.passwordMinLength');
        return '';
      case 'resetEmail':
        if (!value.trim()) return t('auth.validation.emailRequired');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
          return t('auth.validation.emailInvalid');
        return '';
      default: return '';
    }
  };

  // ── Field helpers ───────────────────────────────────────────────────────
  const update = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (errors[k]) setErrors(e => { const n = { ...e }; delete n[k]; return n; });
    if (serverError) setServerError('');
  };

  const blur = (k, v) => {
    const err = validateField(k, v);
    if (err) setErrors(e => ({ ...e, [k]: err }));
  };

  // ── Validate whole form ─────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (view === VIEW.SIGNUP) {
      const nameErr  = validateField('name',  form.name);
      const phoneErr = validateField('phone', form.phone);
      if (nameErr)  e.name  = nameErr;
      if (phoneErr) e.phone = phoneErr;
    }
    if (view !== VIEW.FORGOT) {
      const emailErr = validateField('email', form.email);
      const passErr  = validateField('password', form.password);
      if (emailErr) e.email    = emailErr;
      if (passErr)  e.password = passErr;
      if (view === VIEW.SIGNUP && form.password !== form.confirmPassword)
        e.confirmPassword = t('auth.validation.passwordMismatch');
    }
    return e;
  };

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();

    // ── Forgot password submit ──
    if (view === VIEW.FORGOT) {
      const resetEmailErr = validateField('resetEmail', form.resetEmail);
      if (resetEmailErr) { setErrors({ resetEmail: resetEmailErr }); return; }
      setLoading(true);
      setServerError('');
      const { error } = await sendPasswordReset(form.resetEmail.trim());
      setLoading(false);
      if (error) { setServerError(error.message); return; }
      setView(VIEW.FORGOT_SENT);
      return;
    }

    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    setServerError('');

    if (view === VIEW.LOGIN) {
      const { data, error } = await signIn({ email: form.email, password: form.password });
      setLoading(false);
      if (error) { setServerError(friendlyAuthError(error)); return; }
      if (!data?.session) {
        setServerError(t('auth.validation.emailConfirmRequired'));
        return;
      }
      setNotice('');
      onClose();
    } else {
      const { data, error } = await signUp({
        email: form.email, password: form.password,
        name: form.name, phone: form.phone,
      });
      setLoading(false);
      if (error) { setServerError(friendlyAuthError(error)); return; }
      if (!data?.session) {
        // Email confirmation is switched on in Supabase: the account exists but isn't logged in yet.
        setView(VIEW.LOGIN);
        setForm(f => ({ ...f, password: '', confirmPassword: '' }));
        setNotice(t('authExtra.confirmEmailSent'));
        return;
      }
      onClose();
    }
  };

  const handleClose = () => {
    setView(startView);
    setServerError('');
    setNotice('');
    setForm({ name: '', email: '', phone: '', password: '', confirmPassword: '', resetEmail: '' });
    setErrors({});
    setShowPass(false);
    setShowConfirmPass(false);
    onClose();
  };

  const switchMode = (targetView) => {
    setView(targetView);
    setErrors({});
    setServerError('');
    setForm({ name: '', email: '', phone: '', password: '', confirmPassword: '', resetEmail: '' });
    setShowPass(false);
    setShowConfirmPass(false);
  };

  // ── Password strength (signup) ──────────────────────────────────────────
  const strength      = form.password.length === 0 ? 0 : form.password.length < 6 ? 1 : form.password.length < 10 ? 2 : 3;
  const strengthLabel = ['', t('auth.passwordStrength.weak'), t('auth.passwordStrength.fair'), t('auth.passwordStrength.strong')][strength];
  const strengthColor = ['', 'bg-red-600', 'bg-haldi', 'bg-emerald-700'][strength];
  const eyeBtn = (show, setShow) => (
    <button
      type="button"
      onClick={() => setShow(!show)}
      aria-label={t('auth.password')}
      aria-pressed={show}
      className="w-11 h-11 flex items-center justify-center rounded-md text-[#5C564B] hover:text-ink"
    >
      {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
  );

  // ── Header copy ─────────────────────────────────────────────────────────
  const headerTitle = view === VIEW.FORGOT || view === VIEW.FORGOT_SENT
    ? t('auth.forgotTitle', 'Reset Password')
    : view === VIEW.LOGIN
      ? t('auth.modalTitle')
      : t('auth.modalTitleSignup');

  const headerSubtitle = view === VIEW.FORGOT
    ? t('auth.forgotSubtitle', 'Enter your email to receive a reset link')
    : view === VIEW.FORGOT_SENT
      ? t('auth.forgotSentSubtitle', 'Check your inbox')
      : view === VIEW.LOGIN
        ? t('auth.modalSubtitle')
        : t('auth.modalSubtitleSignup');

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center bg-ink/60 px-3 sm:px-4 py-4"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="bg-paper w-full max-w-md max-h-full overflow-y-auto rounded-2xl border-2 border-ink relative text-ink"
      >

        {/* ── Header ───────────────────────────────────────────────── */}
        <div className="px-5 sm:px-7 pt-6 border-b-2 border-ink relative">
          <button
            ref={closeBtnRef}
            onClick={handleClose}
            aria-label={t('auth.close')}
            className="absolute top-3 right-3 w-11 h-11 flex items-center justify-center rounded-lg border-2 border-ink text-ink hover:bg-haldi-light transition-colors"
          >
            <X size={20} aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3 mb-4 pr-12">
            <div className="w-11 h-11 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              {view === VIEW.FORGOT || view === VIEW.FORGOT_SENT
                ? <KeyRound size={20} aria-hidden="true" />
                : <Leaf size={20} aria-hidden="true" />
              }
            </div>
            <div className="min-w-0">
              <h2 id="auth-modal-title" className="text-2xl leading-tight text-ink">{headerTitle}</h2>
              <p className="d2-muted text-sm">{headerSubtitle}</p>
            </div>
          </div>

          {/* Login / Signup tabs — hidden on forgot views */}
          {view !== VIEW.FORGOT && view !== VIEW.FORGOT_SENT ? (
            <div className="flex gap-6 -mb-[2px]">
              {[VIEW.LOGIN, VIEW.SIGNUP].map(v => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => view !== v && switchMode(v)}
                  className={`min-h-[44px] px-1 text-base font-bold border-b-4 transition-colors
                    ${view === v ? 'border-ink text-ink' : 'border-transparent text-[#5C564B] hover:text-ink hover:border-ink/30'}`}
                >
                  {v === VIEW.LOGIN ? t('auth.login') : t('auth.signUp')}
                </button>
              ))}
            </div>
          ) : (
            <div className="pb-2" />
          )}
        </div>

        {/* ── Forgot-password sent confirmation ────────────────────── */}
        {view === VIEW.FORGOT_SENT && (
          <div className="px-5 sm:px-7 py-7 text-center">
            <div className="w-16 h-16 bg-emerald-700 text-white rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail size={30} aria-hidden="true" />
            </div>
            <h3 className="text-xl font-bold text-ink mb-2">
              {t('auth.forgotSentTitle', 'Reset Email Sent!')}
            </h3>
            <p className="d2-muted text-base mb-1">
              {t('auth.forgotSentMsg', 'We\'ve sent a password reset link to')}
            </p>
            <p className="text-emerald-700 font-bold text-base mb-5 break-all">
              {form.resetEmail}
            </p>
            <p className="d2-muted text-sm mb-6">
              {t('auth.forgotSentNote', 'Click the link in that email to choose a new password. The link expires in 1 hour.')}
            </p>
            <button
              onClick={() => switchMode(VIEW.LOGIN)}
              className="d2-btn-dark w-full"
            >
              {t('auth.goToLogin')}
            </button>
            <p className="d2-muted text-sm mt-4">
              {t('auth.forgotNoEmail', 'Didn\'t receive it?')}{' '}
              <button
                type="button"
                onClick={() => switchMode(VIEW.FORGOT)}
                className="min-h-[44px] text-emerald-700 font-bold underline underline-offset-2 hover:text-emerald-900"
              >
                {t('auth.forgotResend', 'Resend')}
              </button>
            </p>
          </div>
        )}

        {/* ── Forgot-password form ──────────────────────────────────── */}
        {view === VIEW.FORGOT && (
          <form onSubmit={handleSubmit} className="px-5 sm:px-7 py-5 space-y-4">
            <button
              type="button"
              onClick={() => switchMode(VIEW.LOGIN)}
              className="flex items-center gap-1.5 min-h-[44px] text-sm text-ink hover:text-emerald-800 transition-colors font-bold"
            >
              <ArrowLeft size={16} aria-hidden="true" />{t('auth.backToLogin', 'Back to Login')}
            </button>

            {serverError && (
              <div role="alert" className="bg-red-50 border-2 border-red-700 text-red-800 text-sm font-semibold rounded-lg px-4 py-3 flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                {serverError}
              </div>
            )}

            <InputField
              icon={Mail}
              label={t('auth.emailAddress')}
              type="email"
              value={form.resetEmail}
              onChange={e => update('resetEmail', e.target.value)}
              onBlur={e => blur('resetEmail', e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              error={errors.resetEmail}
            />

            <button
              type="submit"
              disabled={loading}
              className="d2-btn-dark w-full mt-1"
            >
              {loading && (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              )}
              {loading
                ? t('auth.loading')
                : t('auth.forgotSendLink', 'Send Reset Link')}
            </button>
          </form>
        )}

        {/* ── Login / Signup form ───────────────────────────────────── */}
        {(view === VIEW.LOGIN || view === VIEW.SIGNUP) && (
          <form onSubmit={handleSubmit} className="px-5 sm:px-7 py-5 space-y-4">

            {notice && (
              <div role="status" className="bg-emerald-50 border-2 border-emerald-700 text-emerald-900 text-sm font-semibold rounded-lg px-4 py-3">
                {notice}
              </div>
            )}

            {serverError && (
              <div role="alert" className="bg-red-50 border-2 border-red-700 text-red-800 text-sm font-semibold rounded-lg px-4 py-3 flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                {serverError}
              </div>
            )}

            {view === VIEW.SIGNUP && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  icon={User}
                  label={t('auth.fullName')}
                  value={form.name}
                  onChange={e => update('name', e.target.value)}
                  onBlur={e => blur('name', e.target.value)}
                  placeholder={t('auth.namePlaceholder')}
                  error={errors.name}
                />
                <div>
                  <InputField
                    icon={Phone}
                    label={t('auth.phoneNumber')}
                    value={form.phone}
                    onChange={e => { const v = e.target.value.replace(/\D/g, ''); update('phone', v.slice(0, 10)); }}
                    onBlur={e => blur('phone', e.target.value)}
                    placeholder={t('auth.phonePlaceholder')}
                    error={errors.phone}
                    maxLength={10}
                    inputMode="numeric"
                  />
                  <p className="text-sm text-emerald-700 mt-1 flex items-center gap-1">
                    {t('auth.whatsappHint')}
                  </p>
                </div>
              </div>
            )}

            <InputField
              icon={Mail}
              label={t('auth.emailAddress')}
              type="email"
              value={form.email}
              onChange={e => update('email', e.target.value)}
              onBlur={e => blur('email', e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              error={errors.email}
            />

            <InputField
              icon={Lock}
              label={t('auth.password')}
              type={showPass ? 'text' : 'password'}
              value={form.password}
              onChange={e => update('password', e.target.value)}
              onBlur={e => blur('password', e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
              error={errors.password}
              rightEl={eyeBtn(showPass, setShowPass)}
            />

            {view === VIEW.SIGNUP && form.password && (
              <div className="flex items-center gap-2">
                <div className="flex gap-1 flex-1">
                  {[1, 2, 3].map(l => (
                    <div key={l} className={`h-2 flex-1 rounded-full transition-colors ${strength >= l ? strengthColor : 'bg-ink/10'}`} />
                  ))}
                </div>
                <span className="text-sm font-bold d2-muted">{strengthLabel}</span>
              </div>
            )}

            {view === VIEW.SIGNUP && (
              <InputField
                icon={Lock}
                label={t('auth.confirmPassword')}
                type={showConfirmPass ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={e => update('confirmPassword', e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                error={errors.confirmPassword}
                rightEl={eyeBtn(showConfirmPass, setShowConfirmPass)}
              />
            )}

            {view === VIEW.LOGIN && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode(VIEW.FORGOT)}
                  className="min-h-[44px] text-sm text-emerald-700 underline underline-offset-2 hover:text-emerald-900 font-bold"
                >
                  {t('auth.forgotPassword')}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="d2-btn-dark w-full mt-1"
            >
              {loading && (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              )}
              {loading
                ? t('auth.loading')
                : view === VIEW.LOGIN
                  ? t('auth.loginButton')
                  : t('auth.signupButton')}
            </button>

            <p className="text-center d2-muted text-sm pb-1">
              {view === VIEW.LOGIN ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
              <button
                type="button"
                onClick={() => switchMode(view === VIEW.LOGIN ? VIEW.SIGNUP : VIEW.LOGIN)}
                className="min-h-[44px] font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
              >
                {view === VIEW.LOGIN ? t('auth.signUp') : t('auth.login')}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
