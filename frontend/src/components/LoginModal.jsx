import { useState } from 'react';
import { useApp } from '../context/AppContext';

export default function LoginModal() {
  const { loginOpen, setLoginOpen, login, notify } = useApp();
  const [username, setUsername] = useState('coordinator');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!loginOpen) return null;

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const user = await login(username, password);
      setPassword('');
      setLoginOpen(false);
      notify(`Signed in as ${user.name}`, 'success');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="login-title" onClick={() => setLoginOpen(false)}>
      <form className="modal" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
        <h2 id="login-title">Sign in to update grievances</h2>
        <p className="muted">Viewing is open to everyone. Coordinators and admins sign in to change a grievance status.</p>
        <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus required /></label>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="row end">
          <button type="button" className="btn ghost" onClick={() => setLoginOpen(false)}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </div>
      </form>
    </div>
  );
}
