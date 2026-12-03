import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isValidIndianMobile } from '../lib/validation';
import DistanceToClinic from '../components/DistanceToClinic';
import { CLINIC_PHONE, whatsappLink } from '../lib/contact';
import {
  MapPin, Phone, Mail, Clock, Send, MessageCircle,
  ExternalLink, ShieldCheck, CheckCircle, User, MessageSquare, Loader, AlertCircle,
  Video, Building2, Instagram, Facebook, Linkedin
} from 'lucide-react';
import { useSendMessage } from '../hooks/useContact';
import PageHeader from '../components/PageHeader';
import AnswerBox from '../components/AnswerBox';

/* ─── Validation (uses translated error messages from caller) ─── */
const validateField = (key, value, t) => {
  switch (key) {
    case 'name':
      if (!value.trim()) return t('contactPage.validation.nameRequired');
      if (value.trim().length < 3) return t('contactPage.validation.nameMinLength');
      return '';
    case 'phone':
      if (!value.trim()) return t('contactPage.validation.phoneRequired');
      if (!isValidIndianMobile(value)) return t('contactPage.validation.phoneInvalid');
      return '';
    case 'email':
      if (!value.trim()) return t('contactPage.validation.emailRequired');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t('contactPage.validation.emailInvalid');
      return '';
    case 'message':
      if (!value.trim()) return t('contactPage.validation.messageRequired');
      if (value.trim().length < 10) return t('contactPage.validation.messageTooShort');
      return '';
    default:
      return '';
  }
};

const mapEmbedUrl = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d7502599.970988133!2d70.41648399142899!3d23.338283789104402!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3974edce11457ca1%3A0xa0274c10a3c57f7a!2sShree%20Mrikula%20Ji%20Ayurvedic%20clinic!5e0!3m2!1sen!2sin!4v1779197134244!5m2!1sen!2sin";

const ContactUs = () => {
  const { t } = useTranslation();
  const [formState, setFormState] = useState({ name: '', phone: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors]       = useState({});
  const { send, loading, error: submitError } = useSendMessage();

  const subjects = t('contactPage.form.subjects', { returnObjects: true });
  const offlineSchedule = t('contactPage.hours.schedule', { returnObjects: true });

  const update = (k, v) => {
    setFormState(f => ({ ...f, [k]: v }));
    if (errors[k]) setErrors(e => { const n = { ...e }; delete n[k]; return n; });
  };

  const blur = (k, v) => {
    const err = validateField(k, v, t);
    if (err) setErrors(e => ({ ...e, [k]: err }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    ['name', 'phone', 'email', 'message'].forEach(k => {
      const err = validateField(k, formState[k], t);
      if (err) errs[k] = err;
    });
    if (Object.keys(errs).length) { setErrors(errs); return; }
    const result = await send(formState);
    if (!result.error) setSubmitted(true);
  };

  const firstName = formState.name.split(' ')[0];

  const fieldError = (k) => errors[k] && (
    <p id={`contact-${k}-error`} className="text-red-700 text-sm font-semibold mt-1.5 flex items-center gap-1.5" role="alert">
      <AlertCircle size={14} className="shrink-0" aria-hidden="true" />{errors[k]}
    </p>
  );
  const inputClass = (k, extra = '') =>
    `d2-input ${extra} ${errors[k] ? 'border-red-600 focus:border-red-600 focus:ring-red-200' : ''}`;
  const linkClass = 'mt-auto inline-flex items-center gap-2 min-h-[44px] font-bold text-emerald-700 underline underline-offset-4 decoration-2 hover:text-ink';
  const iconBox = 'w-11 h-11 bg-emerald-700 text-white rounded-lg flex items-center justify-center mb-3';
  const socialClass = 'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border-2 border-ink text-ink hover:bg-haldi-light transition-colors text-sm font-bold';
  const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-haldi';

  return (
    <div className="bg-paper text-ink min-h-screen">

      {/* Page header */}
      <PageHeader
        badge={t('contactPage.hero.badge')}
        title={<>{t('contactPage.hero.title')} <span className="text-emerald-700">{t('contactPage.hero.titleHighlight')}</span></>}
        subtitle={t('contactPage.hero.subtitle')}
      />
      <AnswerBox prefix="contactPage">
        <a href={`tel:${CLINIC_PHONE}`} className="d2-btn-dark"><Phone size={18} aria-hidden="true" /> {t('hero.callNow')}</a>
        <a href={whatsappLink(t('quickActions.whatsappMessage'))} target="_blank" rel="noopener noreferrer" className="d2-btn bg-[#25D366] text-ink"><MessageCircle size={18} aria-hidden="true" /> WhatsApp</a>
        <a href="mailto:shrimac.70@gmail.com" className="d2-btn-outline"><Mail size={18} aria-hidden="true" /> shrimac.70@gmail.com</a>
      </AnswerBox>

      {/* Info Cards */}
      <section className="d2-x pt-10 md:pt-14" aria-label={t('contactPage.aria.infoCards')}>
        <div className="grid md:grid-cols-3 gap-5">

          {/* Location */}
          <div className="d2-card p-6 flex flex-col gap-1">
            <div className={iconBox} aria-hidden="true"><MapPin size={22} /></div>
            <p className="d2-kicker">{t('contactPage.infoCards.location.label')}</p>
            <p className="font-bold text-ink text-lg leading-snug">{t('contactPage.infoCards.location.address')}</p>
            <p className="d2-muted">{t('contactPage.infoCards.location.state')}</p>
            <a
              href="https://share.google/2OjB5Z1Jnb85ztMvy"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('contactPage.aria.mapLink')}
              className={linkClass}
            >
              <ExternalLink size={16} aria-hidden="true" /> {t('contactPage.infoCards.location.mapLink')}
            </a>
          </div>

          {/* Call */}
          <div className="d2-card p-6 flex flex-col gap-1">
            <div className={iconBox} aria-hidden="true"><Phone size={22} /></div>
            <p className="d2-kicker">{t('contactPage.infoCards.call.label')}</p>
            <p className="font-bold text-ink text-lg">{t('contactPage.infoCards.call.phone')}</p>
            <p className="d2-muted">{t('contactPage.infoCards.call.subtitle')}</p>
            <a
              href="tel:+919759991759"
              aria-label={t('contactPage.aria.callLink')}
              className={linkClass}
            >
              <Phone size={16} aria-hidden="true" /> {t('contactPage.infoCards.call.tapCall')}
            </a>
          </div>

          {/* Email */}
          <div className="d2-card p-6 flex flex-col gap-1">
            <div className={iconBox} aria-hidden="true"><Mail size={22} /></div>
            <p className="d2-kicker">{t('contactPage.infoCards.email.label')}</p>
            <p className="font-bold text-ink text-lg break-all leading-snug">{t('contactPage.infoCards.email.address')}</p>
            <p className="d2-muted">{t('contactPage.infoCards.email.subtitle')}</p>
            <a
              href="mailto:shrimac.70@gmail.com"
              aria-label={t('contactPage.aria.emailLink')}
              className={linkClass}
            >
              <Mail size={16} aria-hidden="true" /> {t('contactPage.infoCards.email.sendEmail')}
            </a>
          </div>
        </div>
      </section>

      {/* Form + Map */}
      <section className="d2-x d2-section">
        <div className="grid lg:grid-cols-5 gap-6 lg:gap-8 items-start">

          {/* Contact Form */}
          <div className="lg:col-span-3 d2-card overflow-hidden" aria-label={t('contactPage.aria.contactForm')}>
            <div className="px-6 md:px-8 pt-6 md:pt-8 pb-5 border-b-2 border-ink flex items-start gap-3">
              <div className="w-11 h-11 bg-haldi border-2 border-ink rounded-lg flex items-center justify-center shrink-0" aria-hidden="true">
                <MessageSquare size={20} className="text-ink" />
              </div>
              <div>
                <h2 className="text-ink text-3xl leading-tight">{t('contactPage.form.heading')}</h2>
                <p className="d2-muted mt-1">{t('contactPage.form.subheading')}</p>
              </div>
            </div>

            {submitted ? (
              <div className="p-6 md:p-8 flex flex-col items-start gap-4">
                <div className="w-14 h-14 bg-emerald-700 rounded-lg flex items-center justify-center" aria-hidden="true">
                  <CheckCircle className="text-white" size={30} />
                </div>
                <h3 className="text-2xl font-bold text-ink">
                  {t('contactPage.success.heading')}
                </h3>
                <p
                  className="d2-lead max-w-xl"
                  dangerouslySetInnerHTML={{
                    // The visitor's own name goes into HTML here, so escape it first
                    __html: t('contactPage.success.message', { name: String(firstName ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]) })
                  }}
                />
                <button
                  type="button"
                  onClick={() => { setSubmitted(false); setFormState({ name: '', phone: '', email: '', subject: '', message: '' }); }}
                  className={`d2-btn-dark ${focusRing}`}
                >
                  {t('contactPage.form.sendAnother')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-5" noValidate>
                <div className="grid sm:grid-cols-2 gap-5">
                  {/* Full Name */}
                  <div>
                    <label htmlFor="contact-name" className="d2-label">
                      {t('contactPage.form.fields.fullName')} {t('contactPage.form.required')}
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700 pointer-events-none" size={18} aria-hidden="true" />
                      <input
                        id="contact-name"
                        value={formState.name}
                        onChange={e => update('name', e.target.value)}
                        onBlur={e => blur('name', e.target.value)}
                        placeholder={t('contactPage.form.fields.fullNamePlaceholder')}
                        aria-label={t('contactPage.aria.formName')}
                        aria-invalid={!!errors.name}
                        aria-describedby={errors.name ? 'contact-name-error' : undefined}
                        className={inputClass('name', 'pl-11')}
                      />
                    </div>
                    {fieldError('name')}
                  </div>

                  {/* Phone */}
                  <div>
                    <label htmlFor="contact-phone" className="d2-label">
                      {t('contactPage.form.fields.phone')} {t('contactPage.form.required')}
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700 pointer-events-none" size={18} aria-hidden="true" />
                      <input
                        id="contact-phone"
                        value={formState.phone}
                        onChange={e => update('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                        onBlur={e => blur('phone', e.target.value)}
                        placeholder={t('contactPage.form.fields.phonePlaceholder')}
                        inputMode="numeric"
                        maxLength={10}
                        aria-label={t('contactPage.aria.formPhone')}
                        aria-invalid={!!errors.phone}
                        aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                        className={inputClass('phone', 'pl-11')}
                      />
                    </div>
                    {fieldError('phone')}
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="contact-email" className="d2-label">
                    {t('contactPage.form.fields.email')} {t('contactPage.form.required')}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700 pointer-events-none" size={18} aria-hidden="true" />
                    <input
                      id="contact-email"
                      type="email"
                      value={formState.email}
                      onChange={e => update('email', e.target.value)}
                      onBlur={e => blur('email', e.target.value)}
                      placeholder={t('contactPage.form.fields.emailPlaceholder')}
                      aria-label={t('contactPage.aria.formEmail')}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      className={inputClass('email', 'pl-11')}
                    />
                  </div>
                  {fieldError('email')}
                </div>

                {/* Subject */}
                <div>
                  <label htmlFor="contact-subject" className="d2-label">
                    {t('contactPage.form.fields.subject')}
                  </label>
                  <select
                    id="contact-subject"
                    value={formState.subject}
                    onChange={e => update('subject', e.target.value)}
                    aria-label={t('contactPage.aria.formSubject')}
                    className="d2-input"
                  >
                    <option value="">{t('contactPage.form.fields.subjectPlaceholder')}</option>
                    {Array.isArray(subjects) && subjects.map((s, i) => (
                      <option key={i} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="contact-message" className="d2-label">
                    {t('contactPage.form.fields.message')} {t('contactPage.form.required')}
                  </label>
                  <textarea
                    id="contact-message"
                    value={formState.message}
                    onChange={e => update('message', e.target.value)}
                    onBlur={e => blur('message', e.target.value)}
                    rows={4}
                    placeholder={t('contactPage.form.fields.messagePlaceholder')}
                    aria-label={t('contactPage.aria.formMessage')}
                    aria-invalid={!!errors.message}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    className={inputClass('message', 'resize-y')}
                  />
                  {fieldError('message')}
                </div>

                {submitError && (
                  <div className="flex items-center gap-2 bg-red-50 border-2 border-red-700 rounded-lg p-3 text-base text-red-900" role="alert">
                    <AlertCircle size={18} className="shrink-0" aria-hidden="true" />{submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  aria-label={t('contactPage.aria.submitForm')}
                  className={`d2-btn-dark w-full sm:w-auto text-lg ${focusRing}`}
                >
                  {loading
                    ? <><Loader size={18} className="animate-spin" aria-hidden="true" /> {t('contactPage.form.sending')}</>
                    : <><Send size={18} aria-hidden="true" /> {t('contactPage.form.submitButton')}</>
                  }
                </button>
              </form>
            )}
          </div>

          {/* Right Column */}
          <div className="lg:col-span-2 flex flex-col gap-5" aria-label={t('contactPage.aria.mapSection')}>
            <DistanceToClinic />

            {/* Map */}
            <div className="d2-card overflow-hidden">
              <div className="px-5 py-2 flex flex-wrap items-center justify-between gap-x-3 border-b-2 border-ink">
                <h3 className="flex items-center gap-2 text-ink font-bold text-lg">
                  <MapPin className="text-emerald-700" size={18} aria-hidden="true" /> {t('contactPage.map.heading')}
                </h3>
                <a
                  href="https://share.google/2OjB5Z1Jnb85ztMvy"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('contactPage.aria.mapLink')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-bold text-emerald-700 underline underline-offset-4 decoration-2 hover:text-ink"
                >
                  <ExternalLink size={14} aria-hidden="true" /> {t('contactPage.map.openMaps')}
                </a>
              </div>
              <div className="h-[240px] w-full">
                <iframe
                  src={mapEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title={t('contactPage.map.iframeTitle')}
                />
              </div>
            </div>

            {/* Consultation Hours */}
            <div className="d2-card p-5 md:p-6">
              <h3 className="flex items-center gap-2 text-ink font-bold text-lg mb-4">
                <Clock className="text-emerald-700" size={18} aria-hidden="true" /> {t('contactPage.hours.heading')}
              </h3>

              {/* Offline */}
              <div className="mb-5">
                <p className="d2-kicker flex items-center gap-2 mb-1">
                  <Building2 size={15} aria-hidden="true" />
                  {t('contactPage.hours.offlineLabel')}
                </p>
                <dl>
                  {Array.isArray(offlineSchedule) && offlineSchedule.map((r, i) => (
                    <div key={i} className="flex justify-between items-center gap-3 py-2.5 border-b border-ink/15 last:border-b-0">
                      <dt className="text-ink font-semibold">{r.day}</dt>
                      <dd className="text-emerald-700 font-bold text-right">{r.time}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Online */}
              <div>
                <p className="d2-kicker flex items-center gap-2 mb-1">
                  <Video size={15} aria-hidden="true" />
                  {t('contactPage.hours.onlineLabel')}
                </p>
                <dl>
                  <div className="flex justify-between items-center gap-3 py-2.5">
                    <dt className="text-ink font-semibold">
                      {t('contactPage.hours.onlineSchedule.day')}
                    </dt>
                    <dd className="text-emerald-700 font-bold text-right">
                      {t('contactPage.hours.onlineSchedule.time')}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="tel:+919759991759"
                aria-label={t('contactPage.aria.callLink')}
                className={`d2-btn-haldi ${focusRing}`}
              >
                <Phone size={18} aria-hidden="true" /> {t('contactPage.cta.callNow')}
              </a>
              <a
                href="mailto:shrimac.70@gmail.com"
                aria-label={t('contactPage.aria.emailLink')}
                className={`d2-btn-outline ${focusRing}`}
              >
                <Mail size={18} aria-hidden="true" /> {t('contactPage.cta.emailUs')}
              </a>
            </div>

            {/* Social Media */}
            <div className="d2-card p-5">
              <p className="d2-kicker mb-3">
                {t('contactPage.social.heading', 'Follow Us')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a href="https://www.instagram.com/shrimac.70?igsh=N3p3MmIyaGdqdDBj" target="_blank" rel="noopener noreferrer"
                  aria-label="Instagram" className={socialClass}>
                  <Instagram size={17} aria-hidden="true" /> Instagram
                </a>
                <a href="https://www.facebook.com/profile.php?id=61580725830547" target="_blank" rel="noopener noreferrer"
                  aria-label="Facebook" className={socialClass}>
                  <Facebook size={17} aria-hidden="true" /> Facebook
                </a>
                <a href="https://www.linkedin.com/company/shree-mrikulaji-ayurvedicclinic/" target="_blank" rel="noopener noreferrer"
                  aria-label="LinkedIn" className={socialClass}>
                  <Linkedin size={17} aria-hidden="true" /> LinkedIn
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Banner */}
      <section className="d2-x pb-14 md:pb-20">
        <div className="d2-band p-7 md:p-10 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-14 h-14 bg-haldi rounded-lg flex items-center justify-center shrink-0" aria-hidden="true">
            <ShieldCheck className="text-ink" size={30} />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-3xl md:text-[2.4rem] leading-tight">{t('contactPage.banner.heading')}</h2>
            <p className="text-emerald-100 text-lg">{t('contactPage.banner.quote')}</p>
            <p className="text-haldi text-sm font-bold tracking-wider uppercase">{t('contactPage.banner.attribution')}</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ContactUs;
