import { useEffect, useState } from 'react';
import { request } from '../api';
import { useApp } from '../context/AppContext';
import { useDebounced } from './useDebounced';

const PAGE_SIZE = 8;

export default function GrievanceTable() {
  const { overview, auth, logout, setLoginOpen, notify, dataVersion, bumpData } = useApp();
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [wardId, setWardId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [state, setState] = useState({ rows: [], pagination: null, loading: true, error: '' });

  // Race-safe fetch: each run aborts the previous in-flight request, so a slow
  // earlier response can never overwrite the results of a newer search.
  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: '' }));
    const params = new URLSearchParams({ page, limit: PAGE_SIZE });
    if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
    if (wardId) params.set('wardId', wardId);
    if (status) params.set('status', status);
    request(`/api/grievances?${params}`, { signal: ctrl.signal })
      .then((res) => setState({ rows: res.data, pagination: res.pagination, loading: false, error: '' }))
      .catch((e) => { if (e.name !== 'AbortError') setState((s) => ({ ...s, loading: false, error: e.message })); });
    return () => ctrl.abort();
  }, [debouncedQ, wardId, status, page, dataVersion, retry]);

  async function changeStatus(row, next) {
    if (!auth) { setLoginOpen(true); return; }
    setBusyId(row.id);
    try {
      const res = await request(`/api/grievances/${row.id}/status`, { method: 'PATCH', body: { status: next }, token: auth.token });
      setState((s) => ({ ...s, rows: s.rows.map((r) => (r.id === row.id ? res.data : r)) }));
      notify(`Grievance #${row.id} marked ${next}`, 'success');
      bumpData();
    } catch (e) {
      if (e.status === 401) { logout(); setLoginOpen(true); notify('Your session expired. Please sign in again.', 'error'); }
      else notify(e.message, 'error');
    } finally { setBusyId(null); }
  }

  const { rows, pagination, loading, error } = state;
  const canEdit = auth && auth.user.role !== 'viewer';

  return (
    <section className="card" aria-label="Grievance tracker">
      <h2>Grievance tracker</h2>
      <div className="toolbar">
        <input type="search" placeholder="Search citizen or ward" aria-label="Search by citizen or ward" value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select aria-label="Filter by ward" value={wardId} onChange={(e) => { setWardId(e.target.value); setPage(1); }}>
          <option value="">All wards</option>
          {overview?.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {overview?.meta.statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {!canEdit && <div className="alert info">{auth ? 'Your role is view-only.' : 'Sign in as a coordinator or admin to change a status.'}</div>}
      {error && <div className="alert error" role="alert">{error} <button className="btn ghost" onClick={() => setRetry((n) => n + 1)}>Retry</button></div>}

      <div className={`tablewrap ${loading && rows.length ? 'dim' : ''}`} aria-busy={loading}>
        <table>
          <thead><tr><th>#</th><th>Citizen</th><th>Ward</th><th>Issue</th><th>Sentiment</th><th>Logged</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td className="wrap"><strong>{r.citizenName}</strong><br /><small className="muted">{r.mobile}</small></td>
                <td>{r.wardName}</td>
                <td>{r.category}</td>
                <td><i className={`dot ${r.sentiment}`} />{r.sentiment}</td>
                <td>{new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                <td>
                  <select className={`status-select ${r.status.replace(' ', '-')}`} aria-label={`Status for grievance ${r.id}`}
                    value={r.status} disabled={busyId === r.id || auth?.user.role === 'viewer'}
                    onChange={(e) => changeStatus(r, e.target.value)}>
                    {overview?.meta.statuses.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && !rows.length && <p className="muted">Loading grievances…</p>}
        {!loading && !error && !rows.length && <p className="muted">No grievances match these filters. Clear the search or filters to see all.</p>}
      </div>

      {pagination && (
        <div className="pager">
          <span className="muted">{pagination.total} grievance{pagination.total === 1 ? '' : 's'} · page {pagination.page} of {pagination.totalPages}</span>
          <div className="row">
            <button className="btn ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <button className="btn ghost" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      )}
    </section>
  );
}
