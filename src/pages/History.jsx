// src/pages/History.jsx
//  - Real data from Supabase via useMyAppointments() and useOrders()
//  - Theme D2: PageHeader top, bordered paper cards with a status chip
//  - Proper cancel appointment (if >12h before) saved to DB
//  - Cancel order (if Processing) saved to DB
//  - Search across both tabs
//  - Stats row at top
//  - Login gate for unauthenticated users
//  - No entrance animations (content is visible immediately on slow phones)
//  - Third tab: the user's Prakriti Check reports saved in their account (View / Delete)

import React, { useMemo, useState } from 'react';
import {
  Search, X, Calendar, Clock, Package,
  CheckCircle, XCircle, AlertCircle, Loader2, Plus,
  ShoppingBag, ArrowRight, Ban
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useMyAppointments } from '../hooks/useAppointments';
import { useMyOrders } from '../hooks/useProducts';
import { supabase } from '../lib/supabase';
import PageHeader from '../components/PageHeader';
import AuthModal from '../components/AuthModal';
import CloudReportList from '../features/prakriti/components/CloudReportList';
import { useMyCloudReports } from '../features/prakriti/useCloud';

// ── Status configs (D2 chips: solid fills / ink outlines; red only for cancelled) ──
const apptStatus = {
  pending:   { label: 'Pending',   chip: 'bg-haldi-light text-ink border-ink',             icon: AlertCircle },
  confirmed: { label: 'Confirmed', chip: 'bg-white text-emerald-800 border-emerald-700',   icon: CheckCircle },
  completed: { label: 'Completed', chip: 'bg-emerald-700 text-white border-emerald-700',   icon: CheckCircle },
  cancelled: { label: 'Cancelled', chip: 'bg-red-50 text-red-700 border-red-700',          icon: XCircle },
};

const orderStatus = {
  pending:    { label: 'Pending',    chip: 'bg-haldi-light text-ink border-ink' },
  processing: { label: 'Processing', chip: 'bg-white text-emerald-800 border-emerald-700' },
  delivered:  { label: 'Delivered',  chip: 'bg-emerald-700 text-white border-emerald-700' },
  cancelled:  { label: 'Cancelled',  chip: 'bg-red-50 text-red-700 border-red-700' },
};

const chipBase = 'inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1 rounded-md border-2 shrink-0';
const cancelBtn = 'mt-4 inline-flex items-center gap-2 min-h-[44px] text-sm font-bold text-red-700 border-2 border-red-700 px-4 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50';

// ── Can cancel appointment? (>12h before slot) ────────────────
const canCancelAppt = (appt) => {
  if (!['pending', 'confirmed'].includes(appt.status)) return false;
  if (!appt.date || !appt.time_slot) return false;
  try {
    const dt = new Date(`${appt.date}T${convertTo24h(appt.time_slot)}`);
    return (dt - new Date()) / 36e5 >= 12;
  } catch { return true; }
};

const convertTo24h = (slot) => {
  if (!slot) return '00:00';
  const m = slot.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return '00:00';
  let h = parseInt(m[1]);
  const min = m[2];
  const period = m[3].toUpperCase();
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${h.toString().padStart(2,'0')}:${min}`;
};

// ── Appointment Card ──────────────────────────────────────────
const AppointmentCard = ({ appt, onCancel }) => {
  const cfg = apptStatus[appt.status] ?? apptStatus.pending;
  const Icon = cfg.icon;
  const cancellable = canCancelAppt(appt);
  const [cancelling, setCancelling] = useState(false);
  const online = appt.consult_type === 'online';

  const handleCancel = async () => {
    setCancelling(true);
    await onCancel(appt.id);
    setCancelling(false);
  };

  return (
    <li className="d2-card p-4 sm:p-5 flex items-start gap-4">
      {/* Icon */}
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${online ? 'bg-haldi text-ink' : 'bg-emerald-700 text-white'}`}>
        <Calendar size={20} aria-hidden="true" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <p className="font-bold text-ink text-lg leading-tight">{appt.doctor_name || 'Doctor'}</p>
            <p className="d2-muted text-base mt-0.5">{appt.service || 'General Consultation'}</p>
          </div>
          <span className={`${chipBase} ${cfg.chip}`}>
            <Icon size={14} strokeWidth={2.5} aria-hidden="true" />
            {cfg.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3">
          <span className="text-sm text-ink flex items-center gap-1.5">
            <Calendar size={14} className="text-emerald-700" aria-hidden="true" /> {appt.date}
          </span>
          <span className="text-sm text-ink flex items-center gap-1.5">
            <Clock size={14} className="text-emerald-700" aria-hidden="true" /> {appt.time_slot}
          </span>
          {appt.consult_type && (
            <span className="text-sm font-bold px-2.5 py-0.5 rounded-md border-2 border-ink/20 bg-white text-ink capitalize">
              {appt.consult_type}
            </span>
          )}
        </div>

        {appt.notes && (
          <p className="text-sm d2-muted mt-2 leading-relaxed line-clamp-2">"{appt.notes}"</p>
        )}

        {cancellable && (
          <button onClick={handleCancel} disabled={cancelling} className={cancelBtn}>
            {cancelling ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Ban size={14} aria-hidden="true" />}
            {cancelling ? 'Cancelling...' : 'Cancel Appointment'}
          </button>
        )}
      </div>
    </li>
  );
};

// ── Order Card ────────────────────────────────────────────────
const OrderCard = ({ order, onCancel }) => {
  const cfg = orderStatus[order.status] ?? orderStatus.pending;
  const cancellable = order.status === 'processing' || order.status === 'pending';
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    setCancelling(true);
    await onCancel(order.id);
    setCancelling(false);
  };

  const itemCount = Array.isArray(order.items) ? order.items.length : 0;
  const itemNames = Array.isArray(order.items)
    ? order.items.map(i => i.name).join(', ')
    : 'Products';

  return (
    <li className="d2-card p-4 sm:p-5 flex items-start gap-4">
      <div className="w-11 h-11 rounded-lg bg-haldi text-ink flex items-center justify-center shrink-0">
        <Package size={20} aria-hidden="true" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <p className="font-bold text-ink text-lg leading-tight">
              {itemCount > 0 ? `${itemCount} item${itemCount > 1 ? 's' : ''}` : 'Order'}
            </p>
            <p className="d2-muted text-sm font-mono mt-0.5">#{order.id.slice(0, 8).toUpperCase()}</p>
            <p className="d2-muted text-base mt-0.5 line-clamp-1">{itemNames}</p>
          </div>
          <span className={`${chipBase} ${cfg.chip}`}>
            {cfg.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3">
          <span className="text-sm text-ink flex items-center gap-1.5">
            <Calendar size={14} className="text-emerald-700" aria-hidden="true" />
            {order.created_at ? new Date(order.created_at).toLocaleDateString('en-IN') : '—'}
          </span>
          {order.total && (
            <span className="font-display text-xl text-ink">
              ₹{order.total}
            </span>
          )}
        </div>

        {/* Item list */}
        {Array.isArray(order.items) && order.items.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {order.items.map((item, i) => (
              <span key={i} className="text-sm bg-white border-2 border-ink/15 text-ink font-medium px-2.5 py-0.5 rounded-md">
                {item.name} ×{item.qty}
              </span>
            ))}
          </div>
        )}

        {cancellable && (
          <button onClick={handleCancel} disabled={cancelling} className={cancelBtn}>
            {cancelling ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Ban size={14} aria-hidden="true" />}
            {cancelling ? 'Cancelling...' : 'Cancel Order'}
          </button>
        )}
      </div>
    </li>
  );
};

// ── Empty state ───────────────────────────────────────────────
const Empty = ({ tab }) => (
  <div className="py-12 px-5 rounded-xl border-2 border-dashed border-ink/40 bg-white flex flex-col items-start gap-3">
    <div className="w-14 h-14 bg-haldi-light border-2 border-ink rounded-lg flex items-center justify-center">
      {tab === 'appointments'
        ? <Calendar size={26} className="text-ink" aria-hidden="true" />
        : <ShoppingBag size={26} className="text-ink" aria-hidden="true" />
      }
    </div>
    <p className="text-ink text-xl font-bold">
      {tab === 'appointments' ? 'No appointments yet' : 'No orders yet'}
    </p>
    <p className="d2-muted text-base">
      {tab === 'appointments'
        ? 'Book a consultation with one of our vaidyas.'
        : 'See the Ayurvedic medicines and products we offer.'}
    </p>
    <Link
      to={tab === 'appointments' ? '/appointment' : '/products'}
      className="d2-btn-dark mt-1"
    >
      {tab === 'appointments' ? <><Plus size={16} aria-hidden="true" /> Book Now</> : <><ShoppingBag size={16} aria-hidden="true" /> Shop Now</>}
    </Link>
  </div>
);

// ── Main ──────────────────────────────────────────────────────
// The lists are only mounted once someone is logged in, keyed by their id, so a
// login (or a switch of account) on this page loads fresh data without a reload.
export default function HistoryPage() {
  const { user } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  if (!user) {
    return (
      <div className="min-h-[80vh] bg-paper">
        <PageHeader
          title="Sign In to View History"
          subtitle="Log in to see your past and upcoming appointments and your orders."
        >
          <button type="button" onClick={() => setAuthOpen(true)} className="d2-btn-dark self-start">
            Login / Register <ArrowRight size={18} aria-hidden="true" />
          </button>
        </PageHeader>
        <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
      </div>
    );
  }

  return <HistoryContent key={user.id} />;
}

function HistoryContent() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const prakriti = useMyCloudReports();
  const { appointments, loading: apptLoading, cancelAppointment } = useMyAppointments();
  const { orders, loading: orderLoading, cancelOrder } = useMyOrders();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('appointments');

  // Cancel appointment → update in Supabase
  const handleCancelAppt = async (id) => {
    const { data, error } = await supabase
      .from('appointments')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select();

    if (!error && data && data.length > 0) {
      if (cancelAppointment) cancelAppointment(id);
    } else {
      console.error('Cancel appointment failed:', error?.message ?? 'No rows updated — check RLS policy');
      alert('We could not cancel this appointment. Please try again or call the clinic.');
    }
  };

  // Cancel order → update in Supabase
  const handleCancelOrder = async (id) => {
    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select();

    if (!error && data && data.length > 0) {
      if (cancelOrder) cancelOrder(id);
    } else {
      console.error('Cancel order failed:', error?.message ?? 'No rows updated — check RLS policy');
      alert('We could not cancel this order. Please try again or call the clinic.');
    }
  };

  // Filter
  const filteredAppts = useMemo(() =>
    appointments.filter(a =>
      [a.doctor_name, a.service, a.date, a.status]
        .join(' ').toLowerCase().includes(search.toLowerCase())
    ),
  [appointments, search]);

  const filteredOrders = useMemo(() =>
    orders.filter(o => {
      const names = Array.isArray(o.items) ? o.items.map(i => i.name).join(' ') : '';
      return [names, o.status, o.created_at].join(' ').toLowerCase().includes(search.toLowerCase());
    }),
  [orders, search]);

  const filteredPrakriti = useMemo(() =>
    prakriti.reports.filter(r =>
      [r.profile_name, r.prakriti_type, r.created_at]
        .join(' ').toLowerCase().includes(search.toLowerCase())
    ),
  [prakriti.reports, search]);

  const stats = {
    upcomingAppts: appointments.filter(a => ['pending','confirmed'].includes(a.status)).length,
    completedAppts: appointments.filter(a => a.status === 'completed').length,
    totalOrders: orders.length,
  };

  const loading = apptLoading || orderLoading;


  const upcomingAppts = filteredAppts.filter(a => ['pending','confirmed'].includes(a.status));
  const pastAppts = filteredAppts.filter(a => ['completed','cancelled'].includes(a.status));

  return (
    <div className="min-h-screen bg-paper text-ink">

      {/* ── Header ── */}
      <PageHeader
        badge={`Welcome back, ${profile?.full_name?.split(' ')[0] || 'Patient'}`}
        title="Your History"
      >
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-[2px] bg-ink border-2 border-ink rounded-xl overflow-hidden max-w-xl">
          {[
            { label: 'Upcoming',  value: stats.upcomingAppts,  icon: Calendar },
            { label: 'Completed', value: stats.completedAppts, icon: CheckCircle },
            { label: 'Orders',    value: stats.totalOrders,    icon: Package },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-paper px-3 py-3 sm:px-4 flex flex-col items-start">
                <Icon size={18} className="text-emerald-700 mb-1" aria-hidden="true" />
                <p className="font-display text-3xl text-ink leading-none">{s.value}</p>
                <p className="text-sm font-bold d2-muted mt-1">{s.label}</p>
              </div>
            );
          })}
        </div>
      </PageHeader>

      <div className="d2-x d2-section">

        {/* ── Search ── */}
        <div className="relative max-w-xl mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5C564B] pointer-events-none" size={18} aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by doctor, product, date, status..."
            aria-label="Search by doctor, product, date, status..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="d2-input !pl-11 !pr-12"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-ink hover:bg-haldi-light"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* ── Tabs ── */}
        <div className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b-2 border-ink">
          {[
            { key: 'appointments', label: 'Appointments', count: filteredAppts.length },
            { key: 'orders',       label: 'Purchases',    count: filteredOrders.length },
            { key: 'prakriti',     label: t('prakriti.cloud.historyTab'), count: filteredPrakriti.length },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              aria-pressed={tab === t.key}
              className={`flex items-center gap-2 min-h-[44px] px-4 sm:px-5 rounded-full border-2 border-ink text-base font-bold transition-colors ${
                tab === t.key
                  ? 'bg-ink text-white'
                  : 'bg-transparent text-ink hover:bg-haldi-light'
              }`}
            >
              {t.label}
              <span className={`text-sm px-2 py-0.5 rounded-full font-bold ${
                tab === t.key ? 'bg-haldi text-ink' : 'bg-ink/10 text-ink'
              }`}>
                {t.count}
              </span>
            </button>
          ))}

          {/* Book new appointment CTA */}
          <Link to="/appointment" className="ml-auto d2-btn-haldi !py-2.5 !px-4 min-h-[44px]">
            <Plus size={16} aria-hidden="true" /> Book
          </Link>
        </div>

        {/* ── Content ── */}
        {loading ? (
          <div className="flex items-center py-16 d2-muted" role="status">
            <Loader2 size={28} className="animate-spin mr-3" aria-hidden="true" />
            <p className="text-base font-bold">Loading your history...</p>
          </div>
        ) : (
          <>
            {tab === 'appointments' && (
              <div>
                {filteredAppts.length === 0 ? (
                  search
                    ? <p className="d2-muted text-lg font-bold py-12">No appointments matching "{search}"</p>
                    : <Empty tab="appointments" />
                ) : (
                  <>
                    {/* Upcoming group */}
                    {upcomingAppts.length > 0 && (
                      <section className="mb-10">
                        <h2 className="d2-kicker mb-3 flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-haldi border-2 border-ink inline-block" aria-hidden="true" />
                          Upcoming
                        </h2>
                        <ul className="grid gap-4 lg:grid-cols-2">
                          {upcomingAppts.map((appt) => (
                            <AppointmentCard
                              key={appt.id} appt={appt}
                              onCancel={handleCancelAppt}
                            />
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Past group */}
                    {pastAppts.length > 0 && (
                      <section>
                        <h2 className="d2-kicker mb-3 flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-ink/30 inline-block" aria-hidden="true" />
                          Past
                        </h2>
                        <ul className="grid gap-4 lg:grid-cols-2">
                          {pastAppts.map((appt) => (
                            <AppointmentCard
                              key={appt.id} appt={appt}
                              onCancel={handleCancelAppt}
                            />
                          ))}
                        </ul>
                      </section>
                    )}
                  </>
                )}
              </div>
            )}

            {tab === 'prakriti' && (
              <div className="flex flex-col gap-5">
                <p className="d2-muted">{t('prakriti.cloud.myReportsHint')}</p>
                <CloudReportList
                  reports={filteredPrakriti}
                  loading={prakriti.loading}
                  error={prakriti.error}
                  onDelete={prakriti.remove}
                />
                <Link to="/prakriti" className="d2-btn-outline self-start">
                  {t('prakriti.cloud.startCheck')} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )}

            {tab === 'orders' && (
              <div>
                {filteredOrders.length === 0 ? (
                  search
                    ? <p className="d2-muted text-lg font-bold py-12">No orders matching "{search}"</p>
                    : <Empty tab="orders" />
                ) : (
                  <ul className="grid gap-4 lg:grid-cols-2">
                    {filteredOrders.map((order) => (
                      <OrderCard
                        key={order.id} order={order}
                        onCancel={handleCancelOrder}
                      />
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
