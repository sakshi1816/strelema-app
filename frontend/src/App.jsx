import { useState } from 'react';
import { useApp } from './context/AppContext';
import Dashboard from './components/Dashboard';
import GrievanceTable from './components/GrievanceTable';
import GrievanceForm from './components/GrievanceForm';
import LoginModal from './components/LoginModal';
import Toasts from './components/Toasts';

export default function App() {
  const { auth, logout, setLoginOpen } = useApp();
  const [tab, setTab] = useState('dashboard');
  const tabs = [['dashboard', 'Dashboard & reports'], ['grievances', 'Grievances']];

  return (
    <>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <div><strong>The Strelema</strong><small>Constituency operations</small></div>
          </div>
          <div className="sidebar-nav">
            <p className="sidebar-label">WORKSPACE</p>
            <nav className="tabs" aria-label="Sections">
              {tabs.map(([id, label]) => (
                <button key={id} className={tab === id ? 'tab active' : 'tab'} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
              ))}
            </nav>
          </div>
        </aside>
        <div className="app-main">
          <header className="topbar">
            <div className="topbar-heading">
              <span className="eyebrow">STRELEMA · OPERATIONS</span>
              <h1>{tab === 'dashboard' ? 'Dashboard & reports' : 'Grievances'}</h1>
            </div>
            <div className="auth">
              {auth ? (
                <>
                  <span className="who">{auth.user.name} <em>({auth.user.role})</em></span>
                  <button className="btn ghost" onClick={logout}>Sign out</button>
                </>
              ) : <button className="btn gold" onClick={() => setLoginOpen(true)}>Sign in</button>}
            </div>
          </header>
          <main className="page">
            {tab === 'dashboard' ? <Dashboard /> : (
              <div className="split"><GrievanceTable /><GrievanceForm /></div>
            )}
          </main>
        </div>
      </div>
      <LoginModal />
      <Toasts />
    </>
  );
}
