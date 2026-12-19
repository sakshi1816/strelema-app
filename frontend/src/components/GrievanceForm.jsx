import { useEffect, useState } from 'react';
import { request } from '../api';
import { useApp } from '../context/AppContext';

const DRAFT_KEY = 'strelema.grievanceDraft.v1';
const EMPTY = { citizenName: '', mobile: '', wardId: '', category: '', sentiment: '', notes: '' };
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

function readDraft() {
  try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY)); return d && d.values ? d : null; } catch { return null; }
}

function validate(v) {
  const e = {};
  if (v.citizenName.trim().length < 2) e.citizenName = 'Enter the citizen name (at least 2 characters).';
  if (!/^\d{10}$/.test(v.mobile)) e.mobile = 'Mobile number must be exactly 10 digits.';
  if (!v.wardId) e.wardId = 'Select a ward.';
  if (!v.category) e.category = 'Select an issue category.';
  if (!v.sentiment) e.sentiment = 'Select a sentiment.';
  if (v.notes.length > 500) e.notes = 'Notes can be up to 500 characters.';
  return e;
}

export default function GrievanceForm() {
  const { overview, notify, bumpData } = useApp();
  const [draft] = useState(readDraft);
  const [values, setValues] = useState({ ...EMPTY, ...(draft?.values || {}) });
  // The idempotency key lives with the draft: retrying after a failed/slow request re-sends the SAME key,
  // so the server can never create a duplicate. A new key is issued only after a successful save.
  const [requestId, setRequestId] = useState(draft?.requestId || uid());
  const [restored, setRestored] = useState(Boolean(draft));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const dirty = Object.values(values).some((x) => String(x).trim());
      if (dirty) localStorage.setItem(DRAFT_KEY, JSON.stringify({ values, requestId }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch { /* storage unavailable: drafts just won't persist */ }
  }, [values, requestId]);

  const set = (name) => (e) => {
    const value = name === 'mobile' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  function discardDraft() { setValues(EMPTY); setErrors({}); setFormError(''); setRestored(false); setRequestId(uid()); }

  async function submit(e) {
    e.preventDefault();
    if (submitting) return;
    const clientErrors = validate(values);
    setErrors(clientErrors); setFormError('');
    if (Object.keys(clientErrors).length) return;
    setSubmitting(true);
    try {
      const res = await request('/api/grievances', {
        method: 'POST',
        headers: { 'Idempotency-Key': requestId },
        body: { ...values, wardId: Number(values.wardId), client_request_id: requestId },
      });
      notify(res.replayed ? 'This grievance was already saved. No duplicate created.' : `Grievance #${res.data.id} saved`, 'success');
      discardDraft();
      bumpData();
    } catch (err) {
      if (err.details) setErrors(err.details);
      setFormError(err.status === 0 ? `${err.message} Your draft is kept, so you can retry safely.` : err.message);
    } finally { setSubmitting(false); }
  }

  const Err = ({ name }) => (errors[name] ? <p className="field-error" role="alert">{errors[name]}</p> : null);

  return (
    <form className="card" onSubmit={submit} noValidate aria-label="Add grievance">
      <h2>Add grievance</h2>
      {restored && (
        <div className="alert info">Draft restored from your last visit. <button type="button" className="btn ghost" onClick={discardDraft}>Discard draft</button></div>
      )}
      {formError && <div className="alert error" role="alert">{formError}</div>}

      <label>Citizen name<input value={values.citizenName} onChange={set('citizenName')} maxLength={80} autoComplete="off" /></label><Err name="citizenName" />
      <label>Mobile number<input value={values.mobile} onChange={set('mobile')} inputMode="numeric" placeholder="10 digits" autoComplete="off" /></label><Err name="mobile" />
      <label>Ward
        <select value={values.wardId} onChange={set('wardId')} disabled={!overview}>
          <option value="">Select ward</option>
          {overview?.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </label><Err name="wardId" />
      <label>Issue category
        <select value={values.category} onChange={set('category')} disabled={!overview}>
          <option value="">Select category</option>
          {overview?.meta.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label><Err name="category" />
      <label>Sentiment
        <select value={values.sentiment} onChange={set('sentiment')} disabled={!overview}>
          <option value="">Select sentiment</option>
          {overview?.meta.sentiments.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label><Err name="sentiment" />
      <label>Notes (optional)<textarea rows={3} value={values.notes} onChange={set('notes')} maxLength={500} /></label><Err name="notes" />

      <div className="row end">
        <button type="submit" className="btn primary" disabled={submitting || !overview}>{submitting ? 'Saving…' : 'Save grievance'}</button>
      </div>
    </form>
  );
}
