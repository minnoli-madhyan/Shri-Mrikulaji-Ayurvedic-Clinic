// Admin dashboard → "Sign-ups": everyone who created an account, newest first, with
// name / phone / e-mail and what they did on the site (bookings, orders, Prakriti reports).
// Data: RPC admin_list_users (admin only, supabase/migrations/20261204_admin_list_users.sql).
// Search, paging, quick call / WhatsApp / e-mail links and CSV export (for follow-ups).
import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Download, Phone, Mail, MessageCircle, AlertTriangle, ChevronLeft, ChevronRight, Loader2, Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const PAGE_SIZE = 50;
const RPC = 'admin_list_users';

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const digits = (p) => String(p || '').replace(/\D/g, '');
const waNumber = (p) => {
  const d = digits(p);
  if (d.length === 10) return `91${d}`;
  if (d.length === 12 && d.startsWith('91')) return d;
  return null;
};

const ROLE_STYLE = {
  admin:   'bg-purple-100 text-purple-700',
  doctor:  'bg-blue-100 text-blue-700',
  patient: 'bg-emerald-100 text-emerald-700',
};

async function listUsers({ limit, offset, search }) {
  const { data, error } = await supabase.rpc(RPC, { p_limit: limit, p_offset: offset, p_search: search || null });
  if (error) {
    const missing = /function .*admin_list_users|PGRST202|Could not find the function/i.test(error.message || '');
    return {
      data: [], total: 0,
      error: new Error(missing ? 'Sign-ups list is not set up on the server yet (run 20261204_admin_list_users.sql).' : error.message),
    };
  }
  const rows = data || [];
  return { data: rows, total: rows.length ? Number(rows[0].total_count) : 0, error: null };
}

// CSV cell: quote, double inner quotes, and neutralise spreadsheet formulas
const csvCell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

const SignupsPanel = () => {
  const [search, setSearch] = useState('');
  const [query, setQuery]   = useState('');
  const [page, setPage]     = useState(0);
  const [result, setResult] = useState({ key: null, rows: [], total: 0, error: null, at: 0 });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 350);
    return () => clearTimeout(id);
  }, [search]);

  const key = `${query}|${page}`;
  useEffect(() => {
    let off = false;
    listUsers({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, search: query }).then((r) => {
      if (!off) setResult({ key: `${query}|${page}`, rows: r.data, total: r.total, error: r.error, at: Date.now() });
    });
    return () => { off = true; };
  }, [query, page]);

  const loading = result.key !== key;
  const { rows, total, error, at } = result;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Quick numbers for the visible page (whole list when it fits on one page)
  const stats = useMemo(() => {
    const week = rows.filter(r => at - new Date(r.created_at).getTime() < 7 * 864e5).length;
    const withPhone = rows.filter(r => digits(r.phone).length >= 10).length;
    const engaged = rows.filter(r => Number(r.appointments) + Number(r.orders) + Number(r.prakriti_reports) > 0).length;
    return { week, withPhone, engaged };
  }, [rows, at]);

  const exportCsv = async () => {
    setExporting(true);
    const { data, error: err } = await listUsers({ limit: 1000, offset: 0, search: query });
    setExporting(false);
    if (err) { alert(err.message); return; }
    const head = ['Name', 'Phone', 'Email', 'Role', 'Signed up', 'Last login', 'Email confirmed', 'Appointments', 'Orders', 'Prakriti reports'];
    const lines = data.map(r => [
      r.full_name, r.phone, r.email, r.role, fmtDate(r.created_at), fmtDate(r.last_sign_in_at),
      r.email_confirmed ? 'yes' : 'no', r.appointments, r.orders, r.prakriti_reports,
    ].map(csvCell).join(','));
    const blob = new Blob(['﻿' + [head.map(csvCell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shrimac-signups-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const Contact = ({ r }) => {
    const wa = waNumber(r.phone);
    return (
      <div className="flex gap-1.5">
        {r.phone && (
          <a href={`tel:${digits(r.phone)}`} title="Call" className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"><Phone size={15} /></a>
        )}
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" title="WhatsApp"
            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"><MessageCircle size={15} /></a>
        )}
        {r.email && (
          <a href={`mailto:${r.email}`} title="E-mail" className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"><Mail size={15} /></a>
        )}
      </div>
    );
  };

  const Activity = ({ r }) => (
    <div className="flex flex-wrap gap-1 text-[11px] font-semibold">
      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{r.appointments} booking{Number(r.appointments) === 1 ? '' : 's'}</span>
      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{r.orders} order{Number(r.orders) === 1 ? '' : 's'}</span>
      <span className="px-2 py-0.5 rounded-full bg-lime-100 text-lime-800">{r.prakriti_reports} Prakriti</span>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sign-ups</h1>
          <p className="text-slate-500 text-sm mt-0.5">Everyone who created an account · newest first</p>
        </div>
        <button onClick={exportCsv} disabled={exporting || total === 0}
          className="inline-flex items-center gap-2 text-sm font-bold bg-emerald-700 text-white px-4 py-2 rounded-lg hover:bg-emerald-800 disabled:opacity-50">
          {exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Export CSV
        </button>
      </div>

      {/* Numbers */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: query ? 'Matching accounts' : 'Total sign-ups', value: total },
          { label: 'New in last 7 days', value: stats.week, note: pages > 1 ? 'this page' : null },
          { label: 'With phone number', value: stats.withPhone, note: pages > 1 ? 'this page' : null },
          { label: 'Booked / ordered / checked', value: stats.engaged, note: pages > 1 ? 'this page' : null },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
            <p className="text-2xl font-bold text-slate-800">{loading ? '…' : s.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}{s.note ? ` (${s.note})` : ''}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex gap-3 items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, phone or email..."
            aria-label="Search sign-ups"
            className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg w-full outline-none focus:ring-2 focus:ring-emerald-400" />
        </div>
        {search && <button onClick={() => setSearch('')} className="text-xs text-red-500 font-semibold hover:underline">Clear</button>}
      </div>

      <p className="text-xs text-slate-500 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
        Use these details to help people with their bookings and care. Before sending offers or promotions,
        make sure the person has agreed to receive them (India's DPDP Act).
      </p>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm font-semibold flex gap-2 items-start">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>{error.message}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-slate-400 flex items-center justify-center gap-2">
          <Loader2 size={18} className="animate-spin" /> Loading sign-ups...
        </div>
      ) : !error && rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-10 text-center text-slate-400 text-sm">
          <Users size={32} className="mx-auto mb-2 opacity-40" />
          {query ? `No accounts matching "${query}"` : 'No sign-ups yet'}
        </div>
      ) : rows.length > 0 && (
        <>
          {/* Phones: cards */}
          <ul className="md:hidden space-y-3">
            {rows.map(r => (
              <li key={r.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">{r.full_name || 'No name'}</p>
                    <p className="text-xs text-slate-500">Joined {fmtDate(r.created_at)}</p>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full capitalize ${ROLE_STYLE[r.role] || ROLE_STYLE.patient}`}>{r.role}</span>
                </div>
                <p className="text-sm text-slate-600 break-words">{r.phone || '—'} · {r.email || '—'}</p>
                <Activity r={r} />
                <Contact r={r} />
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3">Joined</th>
                    <th className="text-left px-4 py-3">Name</th>
                    <th className="text-left px-4 py-3">Contact</th>
                    <th className="text-left px-4 py-3">Role</th>
                    <th className="text-left px-4 py-3">Activity</th>
                    <th className="text-left px-4 py-3">Last login</th>
                    <th className="text-right px-4 py-3">Reach out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {rows.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{r.full_name || '—'}</p>
                        {!r.email_confirmed && <p className="text-xs text-amber-600">E-mail not confirmed</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <p>{r.phone || '—'}</p>
                        <p className="text-xs text-slate-500 break-all">{r.email || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full capitalize ${ROLE_STYLE[r.role] || ROLE_STYLE.patient}`}>{r.role}</span>
                      </td>
                      <td className="px-4 py-3"><Activity r={r} /></td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDate(r.last_sign_in_at)}</td>
                      <td className="px-4 py-3"><div className="flex justify-end"><Contact r={r} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm">
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                className="p-2 rounded-lg border border-slate-200 disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button>
              <span className="text-slate-600">Page {page + 1} of {pages}</span>
              <button onClick={() => setPage(p => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1}
                className="p-2 rounded-lg border border-slate-200 disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SignupsPanel;
