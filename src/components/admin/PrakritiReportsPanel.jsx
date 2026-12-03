// Admin dashboard → "Prakriti Reports": every saved Prakriti Check report with the
// patient's name / phone / e-mail (RPC admin_list_prakriti_reports, staff only).
// Table on desktop, cards on phones. Search by name / phone / e-mail. Admin can delete.
import React, { useEffect, useState } from 'react';
import { Search, Trash2, ExternalLink, AlertTriangle, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { adminListReports, deleteCloudReport } from '../../features/prakriti/cloud';

const PAGE_SIZE = 25;

const TYPE_LABEL = {
  vata: 'Vata', pitta: 'Pitta', kapha: 'Kapha',
  'vata-pitta': 'Vata-Pitta', 'pitta-kapha': 'Pitta-Kapha', 'vata-kapha': 'Vata-Kapha', tridosha: 'Tridosha',
};
const DOSHA_LABEL = { V: 'Vata', P: 'Pitta', K: 'Kapha' };

const fmtDate = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const reportUrl = (id) => `/prakriti/report/${encodeURIComponent(id)}`;

const RedFlagBadge = ({ flags }) => (Array.isArray(flags) && flags.length > 0 ? (
  <span title={flags.join(', ')}
    className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
    <AlertTriangle size={11} /> {flags.length} red flag{flags.length > 1 ? 's' : ''}
  </span>
) : (
  <span className="text-xs text-slate-400">—</span>
));

/**
 * @param {{ isAdmin:boolean, onChanged?:()=>void }} props  onChanged: after a delete (to refresh counts)
 */
const PrakritiReportsPanel = ({ isAdmin, onChanged }) => {
  const [search, setSearch]     = useState('');
  const [query, setQuery]       = useState('');   // debounced search
  const [page, setPage]         = useState(0);
  const [nonce, setNonce]       = useState(0);
  const [result, setResult]     = useState({ key: null, rows: [], total: 0, error: null });
  const [confirm, setConfirm]   = useState(null); // row to delete
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Debounce typing → query (and back to the first page)
  useEffect(() => {
    const id = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 350);
    return () => clearTimeout(id);
  }, [search]);

  const key = `${query}|${page}|${nonce}`;
  useEffect(() => {
    let off = false;
    adminListReports({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, search: query }).then(({ data, total, error }) => {
      if (!off) setResult({ key: `${query}|${page}|${nonce}`, rows: data, total, error });
    });
    return () => { off = true; };
  }, [query, page, nonce]);

  const loading = result.key !== key;
  const { rows, total, error } = result;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleDelete = async () => {
    if (!confirm) return;
    setDeleting(true);
    setDeleteError('');
    const { error: err } = await deleteCloudReport(confirm.id);
    setDeleting(false);
    if (err) { setDeleteError(err.message); return; }
    setConfirm(null);
    setNonce(n => n + 1);
    onChanged?.();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Prakriti Reports</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {total} report{total === 1 ? '' : 's'} saved by patients (with their consent) · newest first
        </p>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex gap-3 items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by patient name, phone or email..."
            aria-label="Search Prakriti reports"
            className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg w-full outline-none focus:ring-2 focus:ring-emerald-400" />
        </div>
        {search && <button onClick={() => setSearch('')} className="text-xs text-red-500 font-semibold hover:underline">Clear</button>}
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm font-semibold flex gap-2 items-start">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>{error.message}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-slate-400 flex items-center justify-center gap-2">
          <Loader2 size={18} className="animate-spin" /> Loading reports...
        </div>
      ) : !error && rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-10 text-center text-slate-400 text-sm">
          {query ? `No reports matching "${query}"` : 'No Prakriti reports yet'}
        </div>
      ) : rows.length > 0 && (
        <>
          {/* Phones: cards */}
          <ul className="md:hidden space-y-3">
            {rows.map(r => (
              <li key={r.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">{r.full_name || r.profile_name || 'Unnamed'}</p>
                    <p className="text-xs text-slate-500">{fmtDate(r.created_at)}</p>
                  </div>
                  <RedFlagBadge flags={r.red_flags} />
                </div>
                <p className="text-sm text-slate-600 break-words">
                  {r.phone || '—'} · {r.email || '—'}
                </p>
                <p className="text-sm text-slate-700">
                  <span className="font-semibold">{TYPE_LABEL[r.prakriti_type] || '—'}</span>
                  {' · '}{r.vikriti_primary ? `${DOSHA_LABEL[r.vikriti_primary]} high` : 'Balanced'}
                  {' · '}BMI {r.bmi ?? '—'}
                </p>
                <div className="flex gap-2 pt-1">
                  <a href={reportUrl(r.id)} target="_blank" rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-bold bg-emerald-700 text-white rounded-lg py-2 hover:bg-emerald-800">
                    <ExternalLink size={14} /> View report
                  </a>
                  {isAdmin && (
                    <button onClick={() => { setConfirm(r); setDeleteError(''); }}
                      className="px-3 rounded-lg border border-red-200 text-red-600 hover:bg-red-50" aria-label="Delete report">
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3">Date</th>
                    <th className="text-left px-4 py-3">Patient</th>
                    <th className="text-left px-4 py-3">Contact</th>
                    <th className="text-left px-4 py-3">Prakriti</th>
                    <th className="text-left px-4 py-3">Imbalance</th>
                    <th className="text-left px-4 py-3">BMI</th>
                    <th className="text-left px-4 py-3">Safety</th>
                    <th className="text-right px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {rows.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{r.full_name || '—'}</p>
                        {r.profile_name && r.profile_name !== r.full_name && (
                          <p className="text-xs text-slate-500">Report name: {r.profile_name}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <p>{r.phone || '—'}</p>
                        <p className="text-xs text-slate-500 break-all">{r.email || '—'}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-800">{TYPE_LABEL[r.prakriti_type] || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{r.vikriti_primary ? DOSHA_LABEL[r.vikriti_primary] : 'Balanced'}</td>
                      <td className="px-4 py-3 text-slate-600">{r.bmi ?? '—'}</td>
                      <td className="px-4 py-3"><RedFlagBadge flags={r.red_flags} /></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <a href={reportUrl(r.id)} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 border border-emerald-200 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50">
                            <ExternalLink size={13} /> View report
                          </a>
                          {isAdmin && (
                            <button onClick={() => { setConfirm(r); setDeleteError(''); }} title="Delete report"
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-between text-sm text-slate-600">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40">
                <ChevronLeft size={15} /> Newer
              </button>
              <span>Page {page + 1} of {pages}</span>
              <button disabled={page + 1 >= pages} onClick={() => setPage(p => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40">
                Older <ChevronRight size={15} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Delete confirm (same pattern as the other dashboard modals) */}
      {confirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} className="text-red-600" />
            </div>
            <h3 className="font-bold text-slate-800 text-lg mb-2">Delete Prakriti report?</h3>
            <p className="text-slate-500 text-sm mb-2">
              {confirm.full_name || confirm.profile_name || 'This patient'} · {fmtDate(confirm.created_at)}
            </p>
            <p className="text-slate-500 text-sm mb-6">The report is removed from the patient's account too. This cannot be undone.</p>
            {deleteError && <p className="text-red-600 text-sm font-semibold mb-4">{deleteError}</p>}
            <div className="flex gap-3">
              <button onClick={() => setConfirm(null)} disabled={deleting}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 disabled:opacity-60">
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrakritiReportsPanel;
