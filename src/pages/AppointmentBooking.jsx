// src/pages/AppointmentBooking.jsx
// Bilingual (English + Hindi) implementation using react-i18next
// All static strings replaced with t("key") — booking logic unchanged

import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Calendar, Clock, User, Phone, Mail,
  ChevronRight, CheckCircle, ArrowLeft, AlertCircle,
  MapPin, Video,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useBookAppointment } from '../hooks/useAppointments';
import { useDoctors } from '../hooks/useDoctors';
import AuthModal from '../components/AuthModal';
import PageHeader from '../components/PageHeader';
import AnswerBox from '../components/AnswerBox';
import { supabase } from '../lib/supabase';
import { peekBookingNote, clearBookingNote } from '../features/prakriti/bookingNote';
import { isValidIndianMobile, isValidPersonName } from '../lib/validation';
import { doctorPhoto, doctorSrcSet } from '../lib/doctorPhoto';

/* ─────────────────────────────────────────────────────────────
   Language-aware doctor name helper
   The doctor name stored in form.doctor and the DB is always
   the English name (used for URL params and DB queries).
   For display-only purposes we derive the Hindi name from the
   doctors list when the language is 'hi'.
────────────────────────────────────────────────────────────── */
const useDisplayDoctorName = (englishName, doctors) => {
  const { i18n } = useTranslation();
  if (!englishName || !doctors?.length) return englishName;
  if (i18n.language !== 'hi') return englishName;
  const doc = doctors.find(d => d.name === englishName);
  return (doc?.name_hi) || englishName;
};

/* ─────────────────────────────────────────────────────────────
   Slot helpers — unchanged from original
────────────────────────────────────────────────────────────── */
const buildSlots = (startH, startM, endH, endM) => {
  const slots = [];
  let h = startH, m = startM;
  while (h < endH || (h === endH && m < endM)) {
    const period  = h < 12 ? 'AM' : 'PM';
    const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
    const displayM = m.toString().padStart(2, '0');
    slots.push(`${displayH}:${displayM} ${period}`);
    m += 15;
    if (m >= 60) { m -= 60; h += 1; }
  }
  return slots;
};

const PHYSICAL_MORNING_SLOTS = buildSlots(8, 0, 14, 0);
const PHYSICAL_EVENING_SLOTS = buildSlots(16, 0, 18, 0);
const PHYSICAL_SLOTS         = [...PHYSICAL_MORNING_SLOTS, ...PHYSICAL_EVENING_SLOTS];
const ONLINE_SLOTS           = buildSlots(18, 0, 20, 0);

const generateDates = () => {
  const dates = []; const today = new Date();
  for (let i = 1; i <= 20; i++) {
    const d = new Date(today); d.setDate(today.getDate() + i);
    dates.push({
      value:   `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      dayName: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      day:     d.getDate(),
      month:   d.toLocaleDateString('en-IN', { month: 'short' }),
    });
  }
  return dates.slice(0, 9);
};

/* ─────────────────────────────────────────────────────────────
   Validation — returns translated error messages
────────────────────────────────────────────────────────────── */
const makeValidateField = (t) => (key, value) => {
  switch (key) {
    case 'name':
      return !value.trim()                          ? t('appointmentPage.validation.nameRequired')
           : value.trim().length < 3               ? t('appointmentPage.validation.nameMinLength')
           : !isValidPersonName(value)             ? t('appointmentPage.validation.nameLettersOnly')
           : '';
    case 'phone':
      return !value.trim()                          ? t('appointmentPage.validation.phoneRequired')
           : !isValidIndianMobile(value)
                                                    ? t('appointmentPage.validation.phoneInvalid')
           : '';
    case 'email':
      return !value.trim()                          ? t('appointmentPage.validation.emailRequired')
           : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
                                                    ? t('appointmentPage.validation.emailInvalid')
           : '';
    case 'age': {
      const a = parseInt(value, 10);
      return !value          ? t('appointmentPage.validation.ageRequired')
           : isNaN(a) || a < 1 ? t('appointmentPage.validation.ageMin')
           : a > 120          ? t('appointmentPage.validation.ageMax')
           : '';
    }
    case 'notes':
      return !value.trim()             ? t('appointmentPage.validation.notesRequired')
           : value.trim().length < 5  ? t('appointmentPage.validation.notesTooShort')
           : '';
    default: return '';
  }
};

/* ─────────────────────────────────────────────────────────────
   D2 selectable tile classes
────────────────────────────────────────────────────────────── */
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haldi focus-visible:ring-offset-2 focus-visible:ring-offset-paper';
// Soft select: ink border + turmeric-light fill
const tileSoft = (sel) => `border-2 rounded-xl transition-colors ${FOCUS} ${
  sel ? 'border-ink bg-haldi-light text-ink' : 'border-ink/20 bg-white text-ink hover:border-ink'
}`;
// Strong select: solid ink fill
const tileSolid = (sel) => `border-2 rounded-xl transition-colors ${FOCUS} ${
  sel ? 'border-ink bg-ink text-white' : 'border-ink/20 bg-white text-ink hover:border-ink'
}`;
const SECTION_H3 = 'font-bold text-ink text-lg mb-3 flex items-center gap-2';
const errorText = (msg) => msg && (
  <p className="text-red-600 text-sm mt-1.5 flex items-center gap-1"><AlertCircle size={13} aria-hidden="true" />{msg}</p>
);

/* ─────────────────────────────────────────────────────────────
   SlotGrid — unchanged layout, translated tooltip
────────────────────────────────────────────────────────────── */
const SlotGrid = ({ slots, selected, onSelect, bookedSlots = [], bookedLabel }) => (
  <div
    className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 gap-2"
    aria-label="time-slot-grid"
  >
    {slots.map(slot => {
      const sel    = selected === slot;
      const booked = bookedSlots.includes(slot);
      return (
        <button
          key={slot}
          type="button"
          disabled={booked}
          onClick={() => !booked && onSelect(slot)}
          title={booked ? bookedLabel : slot}
          aria-pressed={sel}
          aria-disabled={booked}
          className={`min-h-[44px] py-2 px-1 text-sm font-bold text-center ${
            booked
              ? `border-2 border-dashed rounded-xl border-ink/15 bg-paper text-ink/35 line-through cursor-not-allowed ${FOCUS}`
              : tileSolid(sel)
          }`}
        >
          {slot}
        </button>
      );
    })}
  </div>
);

// Turn a database error into a message a patient can act on
const bookingErrorKey = (message = '') => {
  const m = String(message).toLowerCase();
  if (m.includes('uniq_active_appointment_slot') || m.includes('duplicate key')) return 'bookingErrors.slotTaken';
  if (m.includes('too many')) return 'bookingErrors.tooMany';
  if (m.includes('invalid phone')) return 'bookingErrors.invalidPhone';
  return 'bookingErrors.generic';
};

/* ─────────────────────────────────────────────────────────────
   AppointmentBooking
────────────────────────────────────────────────────────────── */
const AppointmentBooking = () => {
  const { t }                  = useTranslation();
  const validateField          = makeValidateField(t);

  const [searchParams]         = useSearchParams();
  const prefillDoctor          = searchParams.get('doctor') || '';
  // From the home page's 'What is troubling you?' picker (?concern=...): becomes the first line of the notes
  const prefillConcern         = (searchParams.get('concern') || '').slice(0, 60).replace(/[<>]/g, '');

  const { user, profile }      = useAuth();
  const { book, loading: bookingLoading, error: bookingError } = useBookAppointment();
  const { doctors }            = useDoctors();

  const [step, setStep]        = useState(1);
  const [consultType, setConsultType] = useState('');
  // notes: pre-filled once from a Prakriti Check report ("Book with a Vaidya"), if one was handed over
  const [form, setForm]        = useState(() => ({
    date: '', slot: '', name: '', phone: '', email: '',
    age: '', gender: '', doctor: prefillDoctor, notes: peekBookingNote() || (prefillConcern ? `Concern: ${prefillConcern}` : ''),
  }));
  const [errors, setErrors]        = useState({});
  const [submitted, setSubmitted]  = useState(false);
  const [authOpen, setAuthOpen]    = useState(false);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [prefillDismissed, setPrefillDismissed] = useState(false);

  // Step labels derived from translations
  const STEPS = [
    t('appointmentPage.steps.step1'),
    t('appointmentPage.steps.step2'),
    t('appointmentPage.steps.step3'),
  ];

  // Display name for prefilled doctor (Hindi-aware)
  const displayPrefillName = useDisplayDoctorName(
    prefillDoctor ? decodeURIComponent(prefillDoctor) : '',
    doctors,
  );

  // The Prakriti Check note is read once: drop it so a later visit starts empty
  useEffect(() => { clearBookingNote(); }, []);

  // Prefill form from logged-in user
  useEffect(() => {
    if (user) {
      setForm(f => ({
        ...f,
        email: f.email || user.email      || '',
        phone: f.phone || profile?.phone  || '',
      }));
    }
  }, [user, profile]);

  // Fetch booked slots
  useEffect(() => {
    const fetchBooked = async () => {
      if (!form.date || !form.doctor) { setBookedSlots([]); return; }
      const [
        { data: apptData,    error: apptError    },
        { data: blockedData, error: blockedError },
      ] = await Promise.all([
        // RPC returns only taken slots — appointments themselves are not publicly readable
        supabase.rpc('get_booked_slots', { p_doctor: form.doctor, p_date: form.date }),
        supabase.from('blocked_slots').select('time_slot')
          .eq('date', form.date).eq('doctor_name', form.doctor),
      ]);
      if (apptError || blockedError) {
        console.error('Fetch error:', apptError || blockedError);
      }
      const booked  = apptData    ? apptData.map(r => r.time_slot)    : [];
      const blocked = blockedData ? blockedData.map(r => r.time_slot) : [];
      const allSlots = [...booked, ...blocked];
      const filteredSlots = allSlots.filter(slot => {
        if (consultType === 'physical') return PHYSICAL_SLOTS.includes(slot);
        if (consultType === 'online')   return ONLINE_SLOTS.includes(slot);
        return false;
      });
      setBookedSlots(filteredSlots);
    };
    fetchBooked();
  }, [form.date, form.doctor, consultType]);

  const initialDates  = useMemo(() => generateDates(), []);
  const displayDates  = useMemo(() => {
    if (!form.date) return initialDates;
    const isAlreadyInList = initialDates.some(d => d.value === form.date);
    if (isAlreadyInList) return initialDates;
    const d = new Date(form.date);
    const customDate = {
      value:   form.date,
      dayName: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      day:     d.getDate(),
      month:   d.toLocaleDateString('en-IN', { month: 'short' }),
    };
    const newDates = [...initialDates];
    newDates[newDates.length - 1] = customDate;
    return newDates;
  }, [form.date, initialDates]);

  const dateInputRef = useRef(null);

  const update = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (errors[k]) setErrors(e => { const n = { ...e }; delete n[k]; return n; });
  };

  const handleConsultType = (type) => {
    setConsultType(type);
    update('slot', '');
  };

  const canStep1 = form.date && form.slot && consultType && form.doctor;

  const validateStep2 = () => {
    const e = {};
    ['name', 'phone', 'email', 'age', 'notes'].forEach(k => {
      const err = validateField(k, form[k]); if (err) e[k] = err;
    });
    if (!form.gender) e.gender = t('appointmentPage.validation.genderRequired');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const goNext = () => {
    if (step === 1 && !canStep1) return;
    if (step === 2 && !validateStep2()) return;
    setStep(s => s + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const goBack = () => { setStep(s => s - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const handleConfirm = async () => {
    const result = await book({ ...form, consultType });
    if (!result.error) setSubmitted(true);
  };

  const resetForm = () => {
    setSubmitted(false);
    setStep(1);
    setConsultType('');
    setForm({ date: '', slot: '', name: '', phone: '', email: '', age: '', gender: '', doctor: prefillDoctor, notes: '' });
    setErrors({});
  };

  // ── Gender options (translated) ──
  const genderOptions = [
    { key: 'male',   label: t('appointmentPage.step2.genderOptions.male')   },
    { key: 'female', label: t('appointmentPage.step2.genderOptions.female') },
    { key: 'other',  label: t('appointmentPage.step2.genderOptions.other')  },
  ];
  // We store the English key in form.gender for DB consistency
  // but display translated label in UI
  const genderDisplayLabel = (storedVal) => {
    const match = genderOptions.find(g => g.key === storedVal?.toLowerCase());
    return match ? match.label : storedVal;
  };

  /* ── Success Screen ── */
  if (submitted) {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <section
          className="d2-x pt-28 md:pt-40 pb-16 md:pb-24"
          aria-label={t('appointmentPage.aria.successRegion')}
        >
          <div className="d2-card p-6 md:p-10 max-w-xl mx-auto">
            <div className="w-16 h-16 bg-emerald-700 text-white rounded-xl flex items-center justify-center mb-5">
              <CheckCircle size={36} aria-hidden="true" />
            </div>
            <h2 className="text-ink text-3xl md:text-4xl leading-tight mb-2">
              {t('appointmentPage.success.heading')}
            </h2>
            <p className="d2-muted text-lg mb-6">
              {t('appointmentPage.success.subtext')}
            </p>
            <dl className="bg-white border-2 border-ink/15 rounded-xl px-4 md:px-5 divide-y divide-ink/10 mb-7">
              {[
                { label: t('appointmentPage.success.summary.patient'), value: form.name },
                {
                  label: t('appointmentPage.success.summary.type'),
                  value: consultType === 'physical'
                    ? t('appointmentPage.success.summary.physical')
                    : t('appointmentPage.success.summary.online'),
                },
                { label: t('appointmentPage.success.summary.date'),  value: form.date  },
                { label: t('appointmentPage.success.summary.time'),  value: form.slot  },
                { label: t('appointmentPage.success.summary.phone'), value: form.phone },
                { label: t('appointmentPage.success.summary.email'), value: form.email },
              ].map(r => (
                <div key={r.label} className="flex justify-between gap-4 py-3 text-base">
                  <dt className="d2-muted">{r.label}</dt>
                  <dd className="font-bold text-ink text-right break-all">{r.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="d2-btn-outline flex-1"
              >
                {t('appointmentPage.success.bookAnother')}
              </button>
              <Link
                to={
                  profile?.role === 'admin'  ? '/admin-dashboard'  :
                  profile?.role === 'doctor' ? '/doctor-dashboard' :
                  '/history'
                }
                className="d2-btn-dark flex-1"
              >
                {profile?.role === 'patient' || !profile?.role
                  ? t('appointmentPage.success.viewBookings')
                  : t('appointmentPage.success.dashboard')}
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  /* ── Main Booking Flow ── */
  return (
    <div className="min-h-screen bg-paper text-ink">

      {/* Page header */}
      <header aria-label={t('appointmentPage.aria.heroRegion')}>
        <PageHeader narrow
          badge={<><Calendar size={14} aria-hidden="true" /> {t('appointmentPage.hero.badge')}</>}
          title={t('appointmentPage.hero.title')}
          subtitle={t('appointmentPage.hero.subtitle')}
        >
          {/* Optional login hint — booking works without an account */}
          {!user && (
            <p className="text-ink text-base">
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="font-bold underline underline-offset-4 decoration-2 decoration-haldi hover:decoration-ink min-h-[44px] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haldi"
                aria-label={t('appointmentPage.hero.loginLink')}
              >
                {t('appointmentPage.hero.loginLink')}
              </button>
              {' '}{t('appointmentPage.hero.loginRequired')}
            </p>
          )}
          {prefillDoctor && !prefillDismissed && (
            <p className="self-start bg-haldi-light border-2 border-ink rounded-lg px-3.5 py-2 text-ink text-base">
              {t('appointmentPage.hero.prefillLabel')} <strong>{displayPrefillName}</strong>
            </p>
          )}
        </PageHeader>
        <AnswerBox prefix="appointmentPage" />
      </header>

      {/* Steps Bar — sits just under the fixed site header */}
      <div
        className="bg-paper border-b-2 border-ink sticky top-[68px] md:top-[70px] z-40"
        aria-label={t('appointmentPage.aria.stepsBar')}
      >
        <ol className="d2-x py-3 flex items-center lg:justify-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STEPS.map((label, i) => {
            const s = i + 1; const active = s === step; const done = s < step;
            return (
              <React.Fragment key={s}>
                <li
                  aria-current={active ? 'step' : undefined}
                  className={`flex items-center gap-2 whitespace-nowrap px-3.5 py-2 rounded-lg border-2 text-sm font-bold ${
                    active ? 'bg-ink border-ink text-white'
                    : done  ? 'bg-haldi border-ink text-ink'
                    : 'bg-paper border-ink/25 text-ink/60'
                  }`}
                >
                  {done
                    ? <CheckCircle size={16} aria-hidden="true" />
                    : <span className={`w-5 h-5 rounded-full border-2 inline-flex items-center justify-center text-xs ${active ? 'border-white' : 'border-current'}`}>{s}</span>
                  }
                  {label}
                </li>
                {i < STEPS.length - 1 && <ChevronRight size={16} className="text-ink/40 shrink-0" aria-hidden="true" />}
              </React.Fragment>
            );
          })}
        </ol>
      </div>

      <main className="d2-x py-10 md:py-14">
        <div className="d2-form-col">

          {/* ═══════════════ STEP 1 ═══════════════ */}
          {step === 1 && (
            <div
              className="space-y-10"
              aria-label={t('appointmentPage.aria.step1Region')}
            >
              <div>
                <h2 className="text-ink text-3xl md:text-4xl leading-tight mb-1">
                  {t('appointmentPage.step1.heading')}
                </h2>
                <p className="d2-lead">{t('appointmentPage.step1.subtext')}</p>
              </div>

              {/* Doctor Selection */}
              <div aria-label={t('appointmentPage.aria.doctorGrid')}>
                <h3 className={SECTION_H3}>
                  <User size={18} className="text-emerald-700" aria-hidden="true" /> {t('appointmentPage.step1.doctorLabel')}{' '}
                  <span className="text-red-600 text-sm font-semibold ml-1">
                    {t('appointmentPage.step1.required')}
                  </span>
                </h3>
                {(!prefillDoctor || prefillDismissed) ? (
                  doctors.length === 0 ? (
                    <div className="d2-muted text-base bg-white rounded-xl p-4 border-2 border-dashed border-ink/20">
                      {t('appointmentPage.step1.loadingDoctors')}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {doctors.map(doc => {
                        const selected = form.doctor === doc.name;
                        return (
                          <DoctorOption
                            key={doc.id}
                            doc={doc}
                            selected={selected}
                            onSelect={() => { update('doctor', doc.name); update('slot', ''); }}
                          />
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="d2-card bg-haldi-light flex flex-wrap items-center gap-3 p-4">
                    <div className="w-11 h-11 rounded-lg bg-ink text-white flex items-center justify-center text-sm font-bold shrink-0">
                      {form.doctor.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-ink text-base">{displayPrefillName}</p>
                      <p className="text-sm text-emerald-700 font-semibold">
                        {t('appointmentPage.step1.preselectedFrom')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { update('doctor', ''); update('slot', ''); setPrefillDismissed(true); }}
                      className="ml-auto inline-flex items-center min-h-[44px] px-3 rounded-lg text-sm font-bold text-ink underline underline-offset-4 decoration-2 hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haldi"
                    >
                      {t('appointmentPage.step1.changeDoctor')}
                    </button>
                  </div>
                )}
                {!form.doctor && doctors.length > 0 && (
                  <p className="text-sm d2-muted mt-2">
                    {t('appointmentPage.step1.selectDoctorPrompt')}
                  </p>
                )}
              </div>

              {/* Date Selection */}
              {form.doctor && (
                <div aria-label={t('appointmentPage.aria.dateGrid')}>
                  <h3 className={SECTION_H3}>
                    <Calendar size={18} className="text-emerald-700" aria-hidden="true" /> {t('appointmentPage.step1.dateLabel')}
                  </h3>
                  <div className="flex gap-2.5 overflow-x-auto pb-2">
                    {displayDates.map(d => {
                      const sel = form.date === d.value;
                      return (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => { update('date', d.value); update('slot', ''); }}
                          aria-pressed={sel}
                          className={`flex flex-col items-center px-3 py-2.5 min-w-[72px] shrink-0 ${tileSolid(sel)}`}
                        >
                          <span className="text-xs font-bold uppercase tracking-wide opacity-75">{d.dayName}</span>
                          <span className="font-display text-2xl leading-tight">{d.day}</span>
                          <span className="text-xs font-semibold opacity-75">{d.month}</span>
                        </button>
                      );
                    })}
                    {/* "More dates" picker */}
                    <div className="relative min-w-[72px] shrink-0">
                      <button
                        type="button"
                        onClick={() => dateInputRef.current?.showPicker?.() || dateInputRef.current?.click()}
                        className={`w-full h-full flex flex-col items-center justify-center px-3 py-2.5 rounded-xl border-2 border-dashed border-ink/40 bg-white text-ink hover:border-ink transition-colors ${FOCUS}`}
                      >
                        <Calendar size={20} aria-hidden="true" />
                        <span className="text-xs mt-1 font-bold">{t('appointmentPage.step1.more')}</span>
                      </button>
                      <input
                        type="date"
                        ref={dateInputRef}
                        min={(() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; })()}
                        onChange={(e) => { update('date', e.target.value); update('slot', ''); }}
                        className="absolute top-0 left-0 w-full h-full opacity-0 pointer-events-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Consultation Type */}
              {form.doctor && form.date && (
                <div aria-label={t('appointmentPage.aria.consultTypeGrid')}>
                  <h3 className={SECTION_H3}>
                    <Clock size={18} className="text-emerald-700" aria-hidden="true" /> {t('appointmentPage.step1.consultTypeLabel')}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { type: 'physical', Icon: MapPin, k: 'physical' },
                      { type: 'online',   Icon: Video,  k: 'online'   },
                    ].map((opt) => {
                      const { type, k } = opt;
                      const Icon = opt.Icon;
                      const sel = consultType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleConsultType(type)}
                          aria-pressed={sel}
                          className={`p-5 text-left ${tileSoft(sel)}`}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                              sel ? 'bg-ink text-white' : 'bg-emerald-700 text-white'
                            }`}>
                              <Icon size={20} aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-ink text-lg leading-snug">
                                {t(`appointmentPage.step1.${k}.title`)}
                              </p>
                              <p className="text-sm d2-muted">
                                {t(`appointmentPage.step1.${k}.subtitle`)}
                              </p>
                            </div>
                            {sel && <CheckCircle size={22} className="text-ink ml-auto shrink-0" aria-hidden="true" />}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <span className="text-xs font-bold px-2.5 py-1 rounded-md border border-ink/30 bg-paper text-ink">
                              {t(`appointmentPage.step1.${k}.days`)}
                            </span>
                            <span className="text-xs font-bold px-2.5 py-1 rounded-md border border-ink/30 bg-paper text-ink">
                              {t(`appointmentPage.step1.${k}.hours`)}
                            </span>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-md border border-ink/15 bg-paper d2-muted">
                              {t(`appointmentPage.step1.${k}.slots`)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Physical Slots */}
              {form.doctor && form.date && consultType === 'physical' && (
                <div aria-label={t('appointmentPage.aria.slotGrid')}>
                  <h3 className={`${SECTION_H3} !mb-1`}>
                    <MapPin size={18} className="text-emerald-700" aria-hidden="true" />
                    {t('appointmentPage.step1.physicalSlots.heading')}
                  </h3>
                  <p className="text-sm d2-muted mb-3">
                    {t('appointmentPage.step1.physicalSlots.subtext')}
                  </p>
                  <SlotGrid
                    slots={PHYSICAL_SLOTS}
                    selected={form.slot}
                    onSelect={v => update('slot', v)}
                    bookedSlots={bookedSlots}
                    bookedLabel={t('appointmentPage.step1.slotBooked')}
                  />
                </div>
              )}

              {/* Online Slots */}
              {form.doctor && form.date && consultType === 'online' && (
                <div aria-label={t('appointmentPage.aria.slotGrid')}>
                  <h3 className={`${SECTION_H3} !mb-1`}>
                    <Video size={18} className="text-emerald-700" aria-hidden="true" />
                    {t('appointmentPage.step1.onlineSlots.heading')}
                  </h3>
                  <p className="text-sm d2-muted mb-3">
                    {t('appointmentPage.step1.onlineSlots.subtext')}
                  </p>
                  <SlotGrid
                    slots={ONLINE_SLOTS}
                    selected={form.slot}
                    onSelect={v => update('slot', v)}
                    bookedSlots={bookedSlots}
                    bookedLabel={t('appointmentPage.step1.slotBooked')}
                  />
                </div>
              )}

              {!form.doctor && (
                <div className="flex items-center gap-3 d2-muted bg-white rounded-xl p-4 border-2 border-dashed border-ink/20">
                  <User size={18} aria-hidden="true" /> {t('appointmentPage.step1.selectDoctorFirst')}
                </div>
              )}
            </div>
          )}

          {/* ═══════════════ STEP 2 ═══════════════ */}
          {step === 2 && (
            <div className="max-w-3xl" aria-label={t('appointmentPage.aria.step2Region')}>
              <h2 className="text-ink text-3xl md:text-4xl leading-tight mb-1">
                {t('appointmentPage.step2.heading')}
              </h2>
              <p className="d2-lead mb-7">
                {t('appointmentPage.step2.subtext')}
              </p>
              <div className="d2-card p-5 md:p-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Full Name */}
                  <div>
                    <label htmlFor="appt-name" className="d2-label">
                      {t('appointmentPage.step2.fullName')} *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700 pointer-events-none" size={17} aria-hidden="true" />
                      <input
                        id="appt-name"
                        value={form.name}
                        onChange={e => update('name', e.target.value)}
                        onBlur={e => { const err = validateField('name', e.target.value); if (err) setErrors(p => ({ ...p, name: err })); }}
                        placeholder={t('appointmentPage.step2.fullNamePlaceholder')}
                        aria-label={t('appointmentPage.step2.fullName')}
                        aria-invalid={!!errors.name}
                        className={`d2-input pl-10 ${errors.name ? 'border-red-500 bg-red-50' : ''}`}
                      />
                    </div>
                    {errorText(errors.name)}
                  </div>

                  {/* Phone */}
                  <div>
                    <label htmlFor="appt-phone" className="d2-label">
                      {t('appointmentPage.step2.phone')} *
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700 pointer-events-none" size={17} aria-hidden="true" />
                      <input
                        id="appt-phone"
                        type="tel"
                        inputMode="numeric"
                        value={form.phone}
                        onChange={e => update('phone', e.target.value)}
                        onBlur={e => { const err = validateField('phone', e.target.value); if (err) setErrors(p => ({ ...p, phone: err })); }}
                        placeholder={t('appointmentPage.step2.phonePlaceholder')}
                        maxLength={10}
                        aria-label={t('appointmentPage.step2.phone')}
                        aria-invalid={!!errors.phone}
                        className={`d2-input pl-10 ${errors.phone ? 'border-red-500 bg-red-50' : ''}`}
                      />
                    </div>
                    {errorText(errors.phone)}
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="appt-email" className="d2-label">
                      {t('appointmentPage.step2.email')} *
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700 pointer-events-none" size={17} aria-hidden="true" />
                      <input
                        id="appt-email"
                        type="email"
                        value={form.email}
                        onChange={e => update('email', e.target.value)}
                        onBlur={e => { const err = validateField('email', e.target.value); if (err) setErrors(p => ({ ...p, email: err })); }}
                        placeholder={t('appointmentPage.step2.emailPlaceholder')}
                        readOnly={!!(user?.email)}
                        aria-label={t('appointmentPage.step2.email')}
                        aria-invalid={!!errors.email}
                        className={`d2-input pl-10 ${
                          user?.email ? 'bg-paper cursor-default' : ''
                        } ${errors.email ? 'border-red-500 bg-red-50' : ''}`}
                      />
                    </div>
                    {user?.email && <p className="text-xs text-emerald-700 font-semibold mt-1">{t('appointmentPage.step2.emailAutofilled')}</p>}
                    {errorText(errors.email)}
                  </div>

                  {/* Age */}
                  <div>
                    <label htmlFor="appt-age" className="d2-label">
                      {t('appointmentPage.step2.age')} *
                    </label>
                    <input
                      id="appt-age"
                      value={form.age}
                      onChange={e => update('age', e.target.value)}
                      onBlur={e => { const err = validateField('age', e.target.value); if (err) setErrors(p => ({ ...p, age: err })); }}
                      placeholder={t('appointmentPage.step2.agePlaceholder')}
                      type="number" min="1" max="120"
                      aria-label={t('appointmentPage.step2.age')}
                      aria-invalid={!!errors.age}
                      className={`d2-input ${errors.age ? 'border-red-500 bg-red-50' : ''}`}
                    />
                    {errorText(errors.age)}
                  </div>
                </div>

                {/* Gender */}
                <div>
                  <p id="appt-gender-label" className="d2-label">
                    {t('appointmentPage.step2.gender')} *
                  </p>
                  <div className="flex gap-2.5 flex-wrap" role="group" aria-labelledby="appt-gender-label">
                    {genderOptions.map(g => (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => update('gender', g.key)}
                        aria-pressed={form.gender === g.key}
                        className={`min-h-[48px] px-6 text-base font-bold ${tileSolid(form.gender === g.key)}`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                  {errorText(errors.gender)}
                </div>

                {/* Notes */}
                <div>
                  <label htmlFor="appt-notes" className="d2-label">
                    {t('appointmentPage.step2.notes')} <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="appt-notes"
                    value={form.notes}
                    onChange={e => update('notes', e.target.value)}
                    rows={3}
                    placeholder={t('appointmentPage.step2.notesPlaceholder')}
                    aria-label={t('appointmentPage.step2.notes')}
                    aria-invalid={!!errors.notes}
                    className={`d2-input resize-none ${errors.notes ? 'border-red-500 bg-red-50' : ''}`}
                  />
                  {errorText(errors.notes)}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════ STEP 3 ═══════════════ */}
          {step === 3 && (
            <div className="max-w-3xl" aria-label={t('appointmentPage.aria.step3Region')}>
              <h2 className="text-ink text-3xl md:text-4xl leading-tight mb-1">
                {t('appointmentPage.step3.heading')}
              </h2>
              <p className="d2-lead mb-7">
                {t('appointmentPage.step3.subtext')}
              </p>

              {/* Optional login hint */}
              {!user && (
                <div className="d2-card-soft p-4 mb-5 text-ink text-base">
                  <span>
                    {t('appointmentPage.step3.loginBanner')}{' '}
                    <button
                      type="button"
                      onClick={() => setAuthOpen(true)}
                      className="font-bold underline underline-offset-4 decoration-2 decoration-haldi hover:decoration-ink rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haldi"
                    >
                      {t('appointmentPage.step3.loginLink')}
                    </button>{' '}
                    {t('appointmentPage.step3.loginBannerSuffix')}
                  </span>
                </div>
              )}

              {/* Consult type badge */}
              <div className="flex items-center gap-4 p-4 rounded-xl mb-5 border-2 border-ink bg-haldi-light">
                <div className="w-11 h-11 rounded-lg flex items-center justify-center bg-ink text-white shrink-0">
                  {consultType === 'physical' ? <MapPin size={20} aria-hidden="true" /> : <Video size={20} aria-hidden="true" />}
                </div>
                <div>
                  <p className="font-bold text-ink text-base">
                    {consultType === 'physical'
                      ? t('appointmentPage.step3.physicalLabel')
                      : t('appointmentPage.step3.onlineLabel')}
                  </p>
                  <p className="text-sm text-ink/75">
                    {consultType === 'physical'
                      ? t('appointmentPage.step3.physicalSub')
                      : t('appointmentPage.step3.onlineSub')}
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="d2-card px-5 md:px-6 py-2 mb-6">
                <dl className="divide-y divide-ink/10">
                  {[
                    { label: t('appointmentPage.step3.summary.date'),        value: form.date },
                    { label: t('appointmentPage.step3.summary.time'),        value: `${form.slot} ${t('appointmentPage.step3.summary.slotSuffix')}` },
                    { label: t('appointmentPage.step3.summary.patientName'), value: form.name },
                    { label: t('appointmentPage.step3.summary.phone'),       value: form.phone },
                    { label: t('appointmentPage.step3.summary.email'),       value: form.email },
                    {
                      label: t('appointmentPage.step3.summary.ageGender'),
                      value: t('appointmentPage.step3.summary.ageGenderValue', {
                        age:    form.age,
                        gender: genderDisplayLabel(form.gender),
                      }),
                    },
                    ...(form.doctor
                      ? [{
                          label: t('appointmentPage.step3.summary.doctor'),
                          // Show doctor name in current language
                          value: (() => {
                            const doc = doctors.find(d => d.name === form.doctor);
                            return doc?.name_hi || form.doctor;
                          })(),
                        }]
                      : []),
                  ].map(r => (
                    <div key={r.label} className="flex justify-between items-start gap-4 py-3">
                      <dt className="d2-muted text-base">{r.label}</dt>
                      <dd className="font-bold text-ink text-base text-right max-w-[60%] break-words">{r.value}</dd>
                    </div>
                  ))}
                </dl>
                {form.notes && (
                  <div className="border-t border-ink/10 py-3">
                    <span className="d2-muted text-base block mb-1">
                      {t('appointmentPage.step3.summary.notes')}
                    </span>
                    <p className="text-ink text-base bg-white border border-ink/15 p-3 rounded-lg">{form.notes}</p>
                  </div>
                )}
              </div>

              {/* Confirmation note */}
              <div className="bg-white border-2 border-ink/15 border-l-[6px] border-l-emerald-700 rounded-xl p-4 text-base text-ink">
                <strong>{t('appointmentPage.step3.note')}</strong>{' '}
                {t('appointmentPage.step3.confirmNote')}
                {consultType === 'physical' && ` ${t('appointmentPage.step3.physicalArrival')}`}
                {consultType === 'online'   && ` ${t('appointmentPage.step3.onlineLink')}`}
              </div>

              {/* Booking error */}
              {bookingError && (
                <div role="alert" className="flex items-center gap-2 bg-red-50 border-2 border-red-600 rounded-xl p-4 text-base text-red-700 mt-4">
                  <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
                  <span>{t(bookingErrorKey(bookingError))}</span>
                </div>
              )}
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:justify-between sm:items-center gap-3 mt-10 pt-6 border-t-2 border-ink">
            {step > 1
              ? (
                <button
                  type="button"
                  onClick={goBack}
                  className="d2-btn-outline w-full sm:w-auto"
                >
                  <ArrowLeft size={18} aria-hidden="true" /> {t('appointmentPage.nav.back')}
                </button>
              ) : (
                <Link
                  to="/doctors"
                  className="d2-btn-outline w-full sm:w-auto"
                >
                  <ArrowLeft size={18} aria-hidden="true" /> {t('appointmentPage.nav.backToDoctors')}
                </Link>
              )
            }
            {step < 3
              ? (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={step === 1 && !canStep1}
                  className="d2-btn-dark w-full sm:w-auto"
                >
                  {t('appointmentPage.nav.continue')} <ChevronRight size={18} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={bookingLoading}
                  className="d2-btn-dark w-full sm:w-auto"
                >
                  <CheckCircle size={18} aria-hidden="true" />
                  {bookingLoading
                    ? t('appointmentPage.nav.booking')
                    : t('appointmentPage.nav.confirmButton')}
                </button>
              )
            }
          </div>
        </div>
      </main>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   DoctorOption — extracted sub-component to safely use hooks
────────────────────────────────────────────────────────────── */
const DoctorOption = ({ doc, selected, onSelect }) => {
  const { i18n } = useTranslation();
  const isHindi  = i18n.language === 'hi';
  const displayName     = (isHindi && doc.name_hi)     ? doc.name_hi     : doc.name;
  const displaySpecialty = (isHindi && doc.specialty_hi) ? doc.specialty_hi : doc.specialty;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex items-center gap-3 p-4 text-left ${tileSoft(selected)}`}
    >
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 overflow-hidden border-2 ${
        selected ? 'bg-ink text-white border-ink' : 'bg-emerald-700 text-white border-haldi'
      }`}>
        {doctorPhoto(doc)
          ? <img src={doctorPhoto(doc)} srcSet={doctorSrcSet(doc)} sizes="96px" alt="" className="w-full h-full object-cover object-top" />
          : (doc.initials || doc.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase())}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-ink text-base truncate">{displayName}</p>
        {displaySpecialty && <p className="text-sm d2-muted truncate">{displaySpecialty}</p>}
      </div>
      {selected && <CheckCircle size={22} className="text-ink shrink-0" aria-hidden="true" />}
    </button>
  );
};

export default AppointmentBooking;
