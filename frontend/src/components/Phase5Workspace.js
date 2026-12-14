'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';

const DOMAINS = [
  { id: 'finance', label: 'Finance', icon: '◈', subtitle: 'Income, expenses and budgets', fields: [
    { key: 'direction', label: 'Type', type: 'select', options: ['expense', 'income'], required: true },
    { key: 'amount', label: 'Amount', type: 'number', required: true },
    { key: 'currency', label: 'Currency', type: 'select', options: ['PKR', 'USD'], required: true },
    { key: 'category', label: 'Category', type: 'text', required: true },
    { key: 'occurredAt', label: 'Date', type: 'date' },
    { key: 'recurring', label: 'Recurring', type: 'checkbox' }
  ]},
  { id: 'education', label: 'Education', icon: '▤', subtitle: 'Courses and learning progress', fields: [
    { key: 'institution', label: 'Institution / platform', type: 'text' },
    { key: 'progress', label: 'Progress (%)', type: 'number' },
    { key: 'hoursPerWeek', label: 'Hours per week', type: 'number' },
    { key: 'targetDate', label: 'Target date', type: 'date' },
    { key: 'resourceUrl', label: 'Learning resource URL', type: 'url' }
  ]},
  { id: 'career', label: 'Career', icon: '▣', subtitle: 'Skills, goals and applications', fields: [
    { key: 'recordType', label: 'Record type', type: 'select', options: ['goal', 'skill', 'application', 'milestone'] },
    { key: 'company', label: 'Company', type: 'text' },
    { key: 'role', label: 'Role / skill', type: 'text' },
    { key: 'stage', label: 'Stage', type: 'select', options: ['research', 'applied', 'interview', 'offer', 'rejected', 'in_progress', 'completed'] },
    { key: 'skillLevel', label: 'Skill level', type: 'select', options: ['', 'beginner', 'intermediate', 'advanced', 'expert'] }
  ]},
  { id: 'wellness', label: 'Wellness', icon: '♡', subtitle: 'Personal routines and wellbeing logs', fields: [
    { key: 'metric', label: 'Metric', type: 'select', options: ['activity', 'sleep', 'water', 'mood', 'routine', 'other'], required: true },
    { key: 'value', label: 'Value', type: 'number' },
    { key: 'unit', label: 'Unit', type: 'text' },
    { key: 'recordedAt', label: 'Recorded date', type: 'date' }
  ]},
  { id: 'family', label: 'Family & Relationships', icon: '⌂', subtitle: 'People, milestones and reminders', fields: [
    { key: 'relationship', label: 'Relationship', type: 'text', required: true },
    { key: 'eventDate', label: 'Birthday / event date', type: 'date' },
    { key: 'reminderDate', label: 'Reminder date', type: 'date' },
    { key: 'contactEmail', label: 'Contact email', type: 'email' }
  ]},
  { id: 'documents', label: 'Documents', icon: '▧', subtitle: 'Private PDF, DOCX and TXT files', fields: [] },
  { id: 'knowledge', label: 'Knowledge', icon: '⌘', subtitle: 'Notes, references and useful knowledge', fields: [
    { key: 'category', label: 'Category', type: 'text', required: true },
    { key: 'tags', label: 'Tags (comma separated)', type: 'text' },
    { key: 'sourceUrl', label: 'Source URL', type: 'url' }
  ]},
  { id: 'journal', label: 'Personal Journal', icon: '✎', subtitle: 'Private reflections and daily entries', fields: [
    { key: 'mood', label: 'Mood', type: 'select', options: ['', 'great', 'good', 'okay', 'low', 'stressed'] },
    { key: 'entryDate', label: 'Entry date', type: 'date' },
    { key: 'tags', label: 'Tags (comma separated)', type: 'text' },
    { key: 'isPrivate', label: 'Private entry', type: 'checkbox' }
  ]}
];
const EMPTY = { title: '', description: '', status: 'planned', dueDate: '', metadata: {} };

function toIso(value) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}


const DOMAIN_SUMMARIES = [
  { id: 'finance', label: 'Finance', icon: '◈', description: 'Income, spending and financial records' },
  { id: 'education', label: 'Education', icon: '▤', description: 'Courses, learning and progress' },
  { id: 'career', label: 'Career', icon: '▣', description: 'Skills, applications and milestones' },
  { id: 'wellness', label: 'Wellness', icon: '♡', description: 'Personal routines and wellbeing logs' },
  { id: 'family', label: 'Family & Relationships', icon: '⌂', description: 'People, important dates and reminders' },
  { id: 'documents', label: 'Documents', icon: '▧', description: 'Private files and records' },
  { id: 'knowledge', label: 'Knowledge', icon: '⌘', description: 'Notes, references and useful knowledge' },
  { id: 'journal', label: 'Personal Journal', icon: '✎', description: 'Private reflections and daily entries' }
];

export function Phase5Dashboard({ request, onOpen }) {
  const [summary, setSummary] = useState({});
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.all(DOMAIN_SUMMARIES.map(async (domain) => {
        const data = await request(`/phase5/${domain.id}?limit=100`);
        return { domain: domain.id, items: data.items || [], total: data.pagination?.total ?? (data.items || []).length };
      }));
      setSummary(Object.fromEntries(results.map(({ domain, total }) => [domain, total])));
      setRecent(results.flatMap(({ domain, items }) => items.map((item) => ({ ...item, domain })))
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
        .slice(0, 5));
    } catch (err) {
      setError(err.message || 'Unable to load your life-domain overview.');
    } finally { setLoading(false); }
  }, [request]);

  useEffect(() => { refresh(); }, [refresh]);
  const total = Object.values(summary).reduce((sum, value) => sum + value, 0);
  return <section className="p5-dashboard-panel">
    <div className="p5-dashboard-heading">
      <div><span className="section-kicker">LIFEOS · ALL LIFE DOMAINS</span><h3>Your life, across eight domains</h3><p>One connected view of the personal areas you choose to track.</p></div>
      <div className="p5-dashboard-tools"><span className="p5-dashboard-total">{loading ? 'Syncing…' : `${total} records`}</span><button type="button" className="p5-dashboard-refresh" onClick={refresh} disabled={loading}>Refresh</button></div>
    </div>
    {error && <p className="p5-dashboard-error" role="status">{error} <button type="button" onClick={refresh}>Try again</button></p>}
    <div className="p5-dashboard-grid">
      {DOMAIN_SUMMARIES.map((domain) => <button type="button" key={domain.id} className="p5-dashboard-card" onClick={() => onOpen(domain.id)}>
        <span className={`p5-dashboard-icon p5-icon-${domain.id}`}>{domain.icon}</span>
        <span className="p5-dashboard-card-copy"><b>{domain.label}</b><small>{domain.description}</small></span>
        <strong>{loading ? '—' : (summary[domain.id] || 0)}</strong>
      </button>)}
    </div>
    <div className="p5-dashboard-footer">
      <div><b>Recent life-domain activity</b><span>{recent.length ? 'Latest records saved across your domains' : 'Your latest entries will appear here.'}</span></div>
      {recent.length > 0 && <div className="p5-dashboard-recent">{recent.slice(0, 3).map((item) => <button type="button" key={`${item.domain}-${item._id}`} onClick={() => onOpen(item.domain)}><span>{DOMAIN_SUMMARIES.find((d) => d.id === item.domain)?.label || item.domain}</span><b>{item.title}</b></button>)}</div>}
      <button type="button" className="p5-dashboard-open" onClick={() => onOpen('finance')}>Open Phase 5 workspace →</button>
    </div>
  </section>;
}

export default function Phase5Workspace({ request, initialDomain = 'finance' }) {
  const [domainId, setDomainId] = useState(initialDomain);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const domain = useMemo(() => DOMAINS.find((item) => item.id === domainId) || DOMAINS[0], [domainId]);
  useEffect(() => { if (DOMAINS.some((item) => item.id === initialDomain)) setDomainId(initialDomain); }, [initialDomain]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (query.trim()) params.set('q', query.trim());
      const result = await request(`/phase5/${domainId}?${params.toString()}`);
      setItems(result.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load this workspace.');
      setItems([]);
    } finally { setLoading(false); }
  }, [domainId, query, request]);

  useEffect(() => { load(); }, [load]);

  function startCreate() {
    const metadata = {};
    domain.fields.forEach((field) => {
      if (field.type === 'checkbox') metadata[field.key] = field.key === 'isPrivate';
      else if (field.type === 'number') metadata[field.key] = field.key === 'progress' || field.key === 'hoursPerWeek' ? 0 : undefined;
      else if (field.type === 'select') metadata[field.key] = field.options[0] === '' ? '' : field.options[0];
      else metadata[field.key] = '';
    });
    setForm({ ...EMPTY, metadata });
    setEditing(null);
    setShowForm(true);
    setError('');
    setNotice('');
  }

  function startEdit(item) {
    const metadata = { ...(item.metadata || {}) };
    domain.fields.forEach((field) => {
      if (field.type === 'date' && metadata[field.key]) metadata[field.key] = new Date(metadata[field.key]).toISOString().slice(0, 10);
      if (field.key === 'tags' && Array.isArray(metadata.tags)) metadata.tags = metadata.tags.join(', ');
    });
    setForm({ title: item.title, description: item.description || '', status: item.status || 'planned', dueDate: item.dueDate ? new Date(item.dueDate).toISOString().slice(0, 10) : '', metadata });
    setEditing(item._id);
    setShowForm(true);
    setError('');
  }

  function updateMeta(key, value, type) {
    const parsed = type === 'number' ? (value === '' ? undefined : Number(value)) : value;
    setForm((current) => ({ ...current, metadata: { ...current.metadata, [key]: parsed } }));
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const metadata = { ...form.metadata };
      domain.fields.forEach((field) => {
        if (field.type === 'date') metadata[field.key] = toIso(metadata[field.key]);
        if (field.key === 'tags') metadata.tags = String(metadata.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean);
      });
      const payload = { title: form.title, description: form.description, status: form.status, dueDate: toIso(form.dueDate) || null, metadata };
      await request(editing ? `/phase5/${domainId}/${editing}` : `/phase5/${domainId}`, { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      setShowForm(false); setEditing(null); setNotice(editing ? 'Entry updated.' : 'Entry saved.'); await load();
    } catch (err) { setError(err.message || 'Unable to save this entry.'); }
    finally { setBusy(false); }
  }

  async function remove(item) {
    if (!window.confirm(`Delete “${item.title}” permanently?`)) return;
    setBusy(true); setError('');
    try { await request(`/phase5/${domainId}/${item._id}`, { method: 'DELETE' }); setNotice('Entry deleted.'); await load(); }
    catch (err) { setError(err.message || 'Unable to delete this entry.'); }
    finally { setBusy(false); }
  }

  async function upload(file) {
    if (!file) return;
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!allowed.includes(file.type)) { setError('Choose a PDF, DOCX or TXT file.'); return; }
    if (file.size > 8 * 1024 * 1024) { setError('Maximum document size is 8 MB.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/phase5/documents/upload?title=${encodeURIComponent(file.name)}`, { method: 'POST', body: file, headers: { 'Content-Type': file.type, 'X-File-Name': file.name } });
      setNotice(`${file.name} uploaded securely.`); await load();
    } catch (err) { setError(err.message || 'Document upload failed.'); }
    finally { setBusy(false); }
  }

  async function download(item) {
    try {
      const token = localStorage.getItem('lifeos_token') || '';
      const response = await fetch(`/api/v1/phase5/documents/${item._id}/download`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error('Document download failed.');
      const blob = await response.blob(); const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = item.fileName || item.title; anchor.click(); URL.revokeObjectURL(url);
    } catch (err) { setError(err.message); }
  }

  const financeCurrency = items.find((item) => item.metadata?.currency)?.metadata?.currency || 'PKR';
  const financeRowsInCurrency = items.filter((item) => (item.metadata?.currency || 'PKR') === financeCurrency);
  const totalFinance = domainId === 'finance' ? financeRowsInCurrency.reduce((sum, item) => sum + (Number(item.metadata?.amount) || 0) * (item.metadata?.direction === 'income' ? 1 : -1), 0) : null;

  return <section className="p5-workspace">
    <div className="p5-heading"><div><span className="p5-kicker">LIFEOS · PERSONAL LIFE MANAGEMENT</span><h2>Advanced Life Domains</h2><p>Manage important areas of your life in one private workspace.</p></div><span className="p5-secure">● User-owned data</span></div>
    <div className="p5-domain-overview">
      {DOMAINS.map((item) => <button type="button" key={item.id} className={`p5-domain-overview-card ${domainId === item.id ? 'selected' : ''}`} onClick={() => { setDomainId(item.id); setShowForm(false); setError(''); setNotice(''); }}>
        <span>{item.icon}</span><b>{item.label}</b><small>{item.subtitle}</small>
      </button>)}
    </div>
    <div className="p5-domain-tabs" role="tablist" aria-label="Life domains">
      {DOMAINS.map((item) => <button type="button" key={item.id} className={domainId === item.id ? 'active' : ''} onClick={() => { setDomainId(item.id); setShowForm(false); setError(''); setNotice(''); }}><span>{item.icon}</span>{item.label}</button>)}
    </div>
    <div className="p5-toolbar"><div><h3>{domain.label}</h3><p>{domain.subtitle}</p></div><div className="p5-actions"><input aria-label="Search entries" placeholder="Search this domain…" value={query} onChange={(event) => setQuery(event.target.value)} />{domainId === 'documents' ? <label className="p5-primary p5-upload">{busy ? 'Uploading…' : 'Upload document'}<input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" disabled={busy} onChange={(event) => { upload(event.target.files?.[0]); event.target.value = ''; }} /></label> : <button type="button" className="p5-primary" onClick={startCreate}>＋ Add entry</button>}</div></div>
    {domainId === 'finance' && <div className="p5-finance-summary"><span>Net subtotal · {financeCurrency}</span><strong>{new Intl.NumberFormat(undefined, { style: 'currency', currency: financeCurrency, maximumFractionDigits: 2 }).format(totalFinance || 0)}</strong><small>Mixed currencies are not converted. Filter or group records by currency before interpreting this total.</small></div>}
    {error && <div className="p5-alert p5-error" role="alert">{error}<button type="button" onClick={() => setError('')}>Dismiss</button></div>}
    {notice && <div className="p5-alert p5-success" role="status">{notice}<button type="button" onClick={() => setNotice('')}>Dismiss</button></div>}
    {showForm && <form className="p5-form" onSubmit={save}><div className="p5-form-title"><h4>{editing ? 'Edit entry' : `New ${domain.label} entry`}</h4><button type="button" className="p5-close" onClick={() => setShowForm(false)}>Close</button></div><label>Title<input required maxLength="180" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label><label>Description<textarea rows="3" maxLength="10000" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><div className="p5-fields">{domain.fields.map((field) => <label key={field.key}>{field.label}{field.type === 'select' ? <select required={field.required} value={form.metadata[field.key] ?? ''} onChange={(event) => updateMeta(field.key, event.target.value, field.type)}>{field.options.map((option) => <option key={option} value={option}>{option || 'Not specified'}</option>)}</select> : field.type === 'checkbox' ? <input type="checkbox" checked={Boolean(form.metadata[field.key])} onChange={(event) => updateMeta(field.key, event.target.checked, field.type)} /> : <input type={field.type} required={field.required} min={field.type === 'number' ? '0' : undefined} max={field.key === 'progress' ? '100' : undefined} step={field.type === 'number' ? 'any' : undefined} value={form.metadata[field.key] ?? ''} onChange={(event) => updateMeta(field.key, event.target.value, field.type)} />}</label>)}</div><label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{['planned', 'in_progress', 'completed', 'paused', 'cancelled'].map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}</select></label><label>Due date<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label><div className="p5-form-footer"><button type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save entry'}</button></div></form>}
    <div className="p5-list">{loading ? <div className="p5-empty">Loading your records…</div> : items.length === 0 ? <div className="p5-empty"><strong>No {domain.label.toLowerCase()} records yet</strong><span>{domainId === 'documents' ? 'Upload a PDF, DOCX or TXT file to begin.' : 'Add your first entry. Your records are private to your account.'}</span></div> : items.map((item) => <article className="p5-entry" key={item._id}><div className="p5-entry-main"><div className="p5-entry-title"><strong>{item.title}</strong><span>{item.status?.replace('_', ' ')}</span></div>{item.description && <p>{item.description}</p>}{domainId === 'documents' ? <small>{item.fileName} · {Math.ceil((item.fileSize || 0) / 1024)} KB</small> : <small>{Object.entries(item.metadata || {}).filter(([, value]) => value !== '' && value !== null && value !== undefined && typeof value !== 'object').map(([key, value]) => `${key}: ${String(value)}`).join(' · ')}</small>}<small>Saved {new Date(item.createdAt).toLocaleString()}</small></div><div className="p5-entry-actions">{domainId === 'documents' ? <button type="button" onClick={() => download(item)}>Download</button> : <button type="button" onClick={() => startEdit(item)}>Edit</button>}<button type="button" className="p5-delete" disabled={busy} onClick={() => remove(item)}>Delete</button></div></article>)}</div>
    <p className="p5-privacy-note">Private by default · No bank connections or external sharing are enabled · Wellness logs are not medical diagnoses.</p>
  </section>;
}
