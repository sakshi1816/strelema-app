import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';

const fmt = (n) => Number(n).toLocaleString('en-IN');

function Kpi({ label, value, tone = '' }) {
  return <div className={`card kpi ${tone}`}><div className="v">{value}</div><div className="l">{label}</div></div>;
}

export default function Dashboard() {
  const { overview, overviewError, analytics, analyticsError, reload } = useApp();
  const [selectedId, setSelectedId] = useState(null);
  const [sortKey, setSortKey] = useState('name');

  const wards = useMemo(() => {
    const list = [...(analytics?.wards || [])];
    const cmp = {
      name: (a, b) => a.name.localeCompare(b.name),
      outreach: (a, b) => b.outreachPercent - a.outreachPercent,
      pending: (a, b) => b.pending - a.pending,
      grievances: (a, b) => b.grievances - a.grievances,
    }[sortKey];
    return list.sort(cmp);
  }, [analytics, sortKey]);

  const error = overviewError || analyticsError;
  if (error) {
    return (
      <div className="alert error" role="alert">
        {error} <button className="btn ghost" onClick={reload}>Retry</button>
      </div>
    );
  }
  if (!overview || !analytics) {
    return <div className="kpis">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" />)}</div>;
  }

  const { profile, totals } = overview;
  const gs = analytics.grievanceStatus;
  const selected = wards.find((w) => w.id === selectedId) || null;
  const color = { Positive: 'var(--green)', Neutral: '#8b97b1', Negative: 'var(--red)' };

  return (
    <>
      <section className="card profile" aria-label="Constituency profile">
        <div>
          <h1>{profile.leaderName}</h1>
          <p className="muted">MLA, {profile.constituency} Constituency, {profile.city}, {profile.state}</p>
        </div>
        <dl>
          <div><dt>Constituency</dt><dd>{profile.constituency}</dd></div>
          <div><dt>Total voters</dt><dd>{fmt(totals.voters)}</dd></div>
          <div><dt>Booths</dt><dd>{fmt(totals.booths)}</dd></div>
          <div><dt>Wards</dt><dd>{totals.wards}</dd></div>
        </dl>
      </section>

      <section className="kpis" aria-label="Key figures">
        <Kpi label="Voter outreach" value={`${analytics.outreach.percent}%`} tone="blue" />
        <Kpi label="Grievances resolved" value={`${gs.resolved} of ${gs.total}`} tone="green" />
        <Kpi label="Pending" value={gs.pending} tone="red" />
        <Kpi label="In progress" value={gs.inProgress} tone="gold" />
        <Kpi label="Positive sentiment" value={`${analytics.sentiment.find((s) => s.label === 'Positive')?.percent ?? 0}%`} />
      </section>

      <div className="grid2">
        <section className="card" aria-label="Ward breakdown">
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>Ward breakdown</h2>
            <label style={{ margin: 0 }}>Sort by{' '}
              <select style={{ width: 'auto' }} value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
                <option value="name">Ward name</option>
                <option value="outreach">Outreach %</option>
                <option value="pending">Most pending</option>
                <option value="grievances">Most grievances</option>
              </select>
            </label>
          </div>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Ward</th><th className="num">Voters</th><th className="num">Booths</th><th>Outreach</th><th className="num">Open</th><th className="num">Resolved</th></tr></thead>
              <tbody>
                {wards.map((w) => (
                  <tr key={w.id} className={`clickable ${selectedId === w.id ? 'sel' : ''}`} tabIndex={0}
                    onClick={() => setSelectedId(selectedId === w.id ? null : w.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSelectedId(selectedId === w.id ? null : w.id))}
                    aria-selected={selectedId === w.id}>
                    <td><strong>{w.name}</strong></td>
                    <td className="num">{fmt(w.totalVoters)}</td>
                    <td className="num">{w.boothCount}</td>
                    <td><div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}><div className="bar" style={{ flex: 1 }}><i style={{ width: `${w.outreachPercent}%` }} /></div><span>{w.outreachPercent}%</span></div></td>
                    <td className="num">{w.pending + w.inProgress}</td>
                    <td className="num">{w.resolved}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">Select a ward to see its grievance mix.</p>
        </section>

        <aside style={{ display: 'grid', gap: 16 }}>
          <section className="card" aria-live="polite">
            <h2>{selected ? selected.name : 'Top issue by ward'}</h2>
            {selected ? (
              selected.issues.length ? (
                <ul className="issues">{selected.issues.map((i) => <li key={i.category}><span>{i.category}</span><strong>{i.count}</strong></li>)}</ul>
              ) : <p className="muted">No grievances logged in this ward yet.</p>
            ) : (
              <ul className="issues">
                {analytics.topWardIssues.map((t) => <li key={t.ward}><span>{t.ward}<br /><small className="muted">{t.category}</small></span><strong>{t.count}</strong></li>)}
              </ul>
            )}
          </section>
          <section className="card">
            <h2>Citizen sentiment</h2>
            <div className="stack" role="img" aria-label={analytics.sentiment.map((s) => `${s.label} ${s.percent}%`).join(', ')}>
              {analytics.sentiment.map((s) => <i key={s.label} style={{ width: `${s.percent}%`, background: color[s.label] }} />)}
            </div>
            <div className="legend">{analytics.sentiment.map((s) => <span key={s.label}><i className={`dot ${s.label}`} />{s.label} {s.percent}%</span>)}</div>
          </section>
        </aside>
      </div>
    </>
  );
}
