'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

const EMPTY = { title: '', description: '', kind: 'skill', status: 'planned', progress: 0, priority: 'medium', targetDate: '', sourceUrl: '', tags: '' };
const KINDS = [
  { id: 'skill', label: 'Skills', note: 'Capabilities you want to build', icon: '✳' },
  { id: 'learning', label: 'Learning plans', note: 'Courses, study paths and practice', icon: '◫' },
  { id: 'opportunity', label: 'Opportunities', note: 'Roles, projects and possibilities', icon: '↗' }
];
const dateValue = value => value ? new Date(value).toISOString().slice(0, 10) : '';

export default function GrowthCenter({ request }) {
  const [kind, setKind] = useState('skill');
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ kind, limit: '100' });
      if (query.trim()) params.set('q', query.trim());
      const result = await request(`/growth?${params.toString()}`);
      setItems(result.items || []);
    } catch (err) { setError(err.message || 'Growth records could not be loaded.'); setItems([]); }
    finally { setLoading(false); }
  }, [kind, query, request]);
  useEffect(() => { load(); }, [load]);

  const totals = useMemo(() => ({ total: items.length, active: items.filter(x => x.status === 'in_progress').length, completed: items.filter(x => x.status === 'completed').length, average: items.length ? Math.round(items.reduce((n, x) => n + (x.progress || 0), 0) / items.length) : 0 }), [items]);
  function create() { setForm({ ...EMPTY, kind }); setEditing(null); setShowForm(true); setError(''); setNotice(''); }
  function edit(item) { setForm({ title: item.title, description: item.description || '', kind: item.kind, status: item.status, progress: item.progress || 0, priority: item.priority || 'medium', targetDate: dateValue(item.targetDate), sourceUrl: item.sourceUrl || '', tags: (item.tags || []).join(', ') }); setEditing(item._id); setShowForm(true); setError(''); }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const payload = { ...form, progress: Number(form.progress), targetDate: form.targetDate ? new Date(`${form.targetDate}T12:00:00`).toISOString() : null, tags: form.tags.split(',').map(x => x.trim()).filter(Boolean) };
    try {
      await request(editing ? `/growth/${editing}` : '/growth', { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      setShowForm(false); setNotice(editing ? 'Growth record updated.' : 'Growth record created.'); await load();
    } catch (err) { setError(err.message || 'Could not save this record.'); }
    finally { setBusy(false); }
  }
  async function remove(item) {
    if (!window.confirm(`Delete “${item.title}” permanently?`)) return;
    setBusy(true); setError('');
    try { await request(`/growth/${item._id}`, { method: 'DELETE' }); setNotice('Record deleted.'); await load(); }
    catch (err) { setError(err.message || 'Could not delete this record.'); }
    finally { setBusy(false); }
  }

  return <section className="growth-workspace">
    <div className="growth-hero"><div><span className="growth-kicker">LIFEOS · PHASE 6</span><h2>Turn potential into progress.</h2><p>Build valuable skills, follow focused learning plans and keep meaningful opportunities moving.</p></div><div className="growth-orb" aria-hidden="true"><span>G</span></div></div>
    <div className="growth-stats"><article><span>Records in this view</span><strong>{totals.total}</strong></article><article><span>In progress</span><strong>{totals.active}</strong></article><article><span>Completed</span><strong>{totals.completed}</strong></article><article><span>Average progress</span><strong>{totals.average}%</strong></article></div>
    <div className="growth-tabs" role="tablist" aria-label="Growth categories">{KINDS.map(x => <button type="button" role="tab" aria-selected={kind === x.id} className={kind === x.id ? 'active' : ''} key={x.id} onClick={() => { setKind(x.id); setShowForm(false); setError(''); setNotice(''); }}><span>{x.icon}</span><b>{x.label}</b><small>{x.note}</small></button>)}</div>
    <div className="growth-toolbar"><div><h3>{KINDS.find(x => x.id === kind)?.label}</h3><p>Private to your LifeOS account.</p></div><div><input aria-label="Search growth records" placeholder="Search records…" value={query} onChange={e => setQuery(e.target.value)}/><button type="button" className="growth-primary" onClick={create}>＋ Add record</button></div></div>
    {error && <div className="growth-alert error" role="alert">{error}<button type="button" onClick={() => setError('')}>Dismiss</button></div>}{notice && <div className="growth-alert success" role="status">{notice}<button type="button" onClick={() => setNotice('')}>Dismiss</button></div>}
    {showForm && <form className="growth-form" onSubmit={save}><div className="growth-form-head"><h4>{editing ? 'Update growth record' : 'Create growth record'}</h4><button type="button" onClick={() => setShowForm(false)}>Close</button></div><label>Title<input required maxLength="180" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Improve public speaking"/></label><label>Description<textarea rows="3" maxLength="5000" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Why it matters and the next practical step…"/></label><div className="growth-fields"><label>Category<select value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })}>{KINDS.map(x => <option value={x.id} key={x.id}>{x.label}</option>)}</select></label><label>Status<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{['planned','in_progress','completed','paused'].map(x => <option value={x} key={x}>{x.replace('_',' ')}</option>)}</select></label><label>Progress · {form.progress}%<input type="range" min="0" max="100" step="5" value={form.progress} onChange={e => setForm({ ...form, progress: Number(e.target.value) })}/></label><label>Priority<select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{['low','medium','high'].map(x => <option key={x}>{x}</option>)}</select></label><label>Target date<input type="date" value={form.targetDate} onChange={e => setForm({ ...form, targetDate: e.target.value })}/></label><label>Reference URL<input type="url" maxLength="1000" value={form.sourceUrl} onChange={e => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://…"/></label></div><label>Tags <span className="growth-hint">(comma separated)</span><input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} placeholder="communication, leadership"/></label><div className="growth-form-actions"><button type="button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="growth-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create record'}</button></div></form>}
    <div className="growth-list">{loading ? <div className="growth-empty">Loading your growth workspace…</div> : items.length === 0 ? <div className="growth-empty"><strong>Your next step starts here.</strong><span>No {KINDS.find(x => x.id === kind)?.label.toLowerCase()} yet. Add one to make progress visible.</span><button type="button" className="growth-primary" onClick={create}>＋ Create first record</button></div> : items.map(item => <article className="growth-card" key={item._id}><div className="growth-card-main"><div className="growth-card-title"><h4>{item.title}</h4><span className={`growth-status status-${item.status}`}>{item.status.replace('_',' ')}</span></div>{item.description && <p>{item.description}</p>}<div className="growth-progress"><span style={{ width: `${item.progress || 0}%` }}/></div><div className="growth-meta"><span>{item.progress || 0}% complete</span><span>{item.priority} priority</span>{item.targetDate && <span>Target {new Date(item.targetDate).toLocaleDateString()}</span>}</div>{item.tags?.length > 0 && <div className="growth-tags">{item.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}</div><div className="growth-card-actions"><button type="button" onClick={() => edit(item)}>Edit</button><button type="button" disabled={busy} onClick={() => remove(item)}>Delete</button></div></article>)}</div>
    <p className="growth-footnote">Approval-first · User-owned records · No external accounts or automatic applications are connected.</p>
  </section>;
}
