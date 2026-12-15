'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AIAssistant from '../components/AIAssistant.js';
import Phase5Workspace from '../components/Phase5Workspace.js';
import GrowthCenter from '../components/GrowthCenter.js';
const API = '/api/v1';
const RESOURCE_TYPES = ['task', 'goal', 'project', 'event', 'habit', 'note', 'memory', 'document', 'learning', 'career', 'wellness', 'finance'];
const STATUSES = ['planned', 'in_progress', 'completed', 'paused', 'cancelled'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const EMPTY_STATS = { total: 0, planned: 0, inProgress: 0, completed: 0, overdue: 0 };
const NAV_GROUPS = [
  { title: 'Workspace', items: [
    { label: 'Overview', icon: 'grid' }, { label: 'My Day', icon: 'sun' }, { label: 'Tasks', icon: 'check-square', type: 'task' },
    { label: 'Goals', icon: 'target', type: 'goal' }, { label: 'Projects', icon: 'layers', type: 'project' },
    { label: 'Calendar', icon: 'calendar', type: 'event' }, { label: 'Habits', icon: 'repeat', type: 'habit' }, { label: 'Life Domains', icon: 'layers' }, { label: 'Growth Center', icon: 'target' }
  ] },
  { title: 'Intelligence', items: [
    { label: 'LifeGraph', icon: 'network' }, { label: 'LifeTwin', icon: 'orbit' }, { label: 'LifePilot', icon: 'compass' },
    { label: 'LifeRadar', icon: 'radar' }, { label: 'AI Assistant', icon: 'sparkles' }
  ] }
];
const blankForm = { type: 'task', title: '', description: '', status: 'planned', priority: 'medium', dueDate: '' };
const iconPaths = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>,
  'check-square': <><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7.5 12 3 3 6-6"/></>,
  target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  repeat: <><path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></>,
  network: <><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="m10.7 7.2-4.4 8.5m7-8.5 4.4 8.5M7.5 18h9"/></>,
  orbit: <><circle cx="12" cy="12" r="2.5"/><ellipse cx="12" cy="12" rx="9" ry="4.5" transform="rotate(-35 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4.5" transform="rotate(35 12 12)"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2 5.2-2.4Z"/></>,
  radar: <><path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7a5 5 0 1 0 5 5"/><path d="M12 12 20 4m-4 0h4v4"/></>,
  sparkles: <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15ZM5 2l.7 1.8L7.5 4.5l-1.8.7L5 7l-.7-1.8-1.8-.7 1.8-.7L5 2Z"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l-.8 5Z"/></>,
  trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
  filter: <><path d="M4 5h16M7 12h10m-7 7h4"/><circle cx="7" cy="5" r="1"/><circle cx="16" cy="12" r="1"/><circle cx="10" cy="19" r="1"/></>,
  chevronLeft: <path d="m15 18-6-6 6-6"/>,
  chevronRight: <path d="m9 18 6-6-6-6"/>,
  zap: <path d="m13 2-3 9h7l-6 11 2-9H6l7-11Z"/>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  send: <><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></>,
  arrowUp: <path d="m18 15-6-6-6 6"/>,
  moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/>,
  sunSmall: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.4 1.4m11.34 11.34 1.4 1.4M2 12h2m16 0h2M4.93 19.07l1.4-1.4m11.34-11.34 1.4-1.4"/></>,
  folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>
};

function Icon({ name, size = 18, className = '' }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name] || iconPaths.sparkles}</svg>;
}

function formatDate(value, options = { month: 'short', day: 'numeric' }) {
  if (!value) return 'No date set';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'No date set' : date.toLocaleDateString(undefined, options);
}
function isSameDay(a, b) {
  const x = new Date(a); const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}
function startOfDay(value = new Date()) { const date = new Date(value); date.setHours(0, 0, 0, 0); return date; }
function statusLabel(status = 'planned') { return status.replace('_', ' '); }
function initials(name = 'LifeOS') { return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }

export default function Home() {
  const tokenRef = useRef('');
  const refreshPromiseRef = useRef(null);
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [mode, setMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationRead, setNotificationRead] = useState([]);
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [active, setActive] = useState('Overview');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => startOfDay());
  const [lightMode, setLightMode] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const setAccessToken = useCallback((value) => {
    tokenRef.current = value || '';
    if (typeof window !== 'undefined') {
      if (value) localStorage.setItem('lifeos_token', value);
      else localStorage.removeItem('lifeos_token');
    }
  }, []);

  const refreshAccessToken = useCallback(async () => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;
    const refreshTask = (async () => {
      const response = await fetch(`${API}/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.token) throw new Error(data.error || 'Your session has expired. Please sign in again.');
      setAccessToken(data.token);
      return data.token;
    })();
    refreshPromiseRef.current = refreshTask;
    try { return await refreshTask; } finally { refreshPromiseRef.current = null; }
  }, [setAccessToken]);

  const request = useCallback(async (path, options = {}) => {
    const makeRequest = () => fetch(API + path, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(tokenRef.current ? { Authorization: `Bearer ${tokenRef.current}` } : {}),
        ...options.headers
      }
    });
    let response = await makeRequest();
    const authPath = path.split('?')[0];
    const refreshable = !['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout', '/auth/login/verify-otp', '/auth/login/resend-otp'].includes(authPath);
    if (response.status === 401 && refreshable) {
      await refreshAccessToken();
      response = await makeRequest();
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }, [refreshAccessToken]);

  const load = useCallback(async () => {
    if (!tokenRef.current) return;
    setLoading(true);
    try {
      const [list, summary] = await Promise.all([request('/resources?limit=100'), request('/resources/stats')]);
      setItems(list.items || []);
      setStats(summary.stats || EMPTY_STATS);
      setError('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [request]);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const saved = localStorage.getItem('lifeos_token');
        if (saved) tokenRef.current = saved;
        else await refreshAccessToken();
        const data = await request('/auth/me');
        if (!cancelled) setUser(data.user);
      } catch {
        if (!cancelled) { setAccessToken(''); setUser(null); }
      } finally { if (!cancelled) setBooting(false); }
    }
    restoreSession();
    return () => { cancelled = true; };
  }, [request, refreshAccessToken, setAccessToken]);

  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(timer); }, []);

  const filteredItems = useMemo(() => items.filter(item => {
    const search = query.trim().toLowerCase();
    const matchesQuery = !search || `${item.title || ''} ${item.description || ''} ${item.type || ''}`.toLowerCase().includes(search);
    const matchesStatus = !statusFilter || item.status === statusFilter;
    const matchesPriority = !priorityFilter || item.priority === priorityFilter;
    return matchesQuery && matchesStatus && matchesPriority;
  }), [items, query, statusFilter, priorityFilter]);

  const byType = useMemo(() => {
    const grouped = Object.fromEntries(RESOURCE_TYPES.map(type => [type, []]));
    items.forEach(item => { if (grouped[item.type]) grouped[item.type].push(item); });
    return grouped;
  }, [items]);

  const derived = useMemo(() => {
    const today = startOfDay(now);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const weekEnd = new Date(today); weekEnd.setDate(weekEnd.getDate() + 7);
    const activeItems = items.filter(item => !['completed', 'cancelled'].includes(item.status));
    const overdue = activeItems.filter(item => item.dueDate && startOfDay(item.dueDate) < today);
    const dueToday = activeItems.filter(item => item.dueDate && isSameDay(item.dueDate, today));
    const dueSoon = activeItems.filter(item => item.dueDate && startOfDay(item.dueDate) >= today && startOfDay(item.dueDate) < weekEnd);
    const highPriority = activeItems.filter(item => ['urgent', 'high'].includes(item.priority));
    const completed = items.filter(item => item.status === 'completed');
    const nextUp = [...activeItems].sort((a, b) => {
      const rank = p => ({ urgent: 0, high: 1, medium: 2, low: 3 }[p] ?? 4);
      if (rank(a.priority) !== rank(b.priority)) return rank(a.priority) - rank(b.priority);
      if (!a.dueDate) return 1; if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
    const week = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(today); day.setDate(today.getDate() + index);
      return { date: day, count: items.filter(item => item.dueDate && isSameDay(item.dueDate, day)).length };
    });
    return { today, tomorrow, weekEnd, activeItems, overdue, dueToday, dueSoon, highPriority, completed, nextUp, week };
  }, [items, now]);

  const notificationItems = useMemo(() => {
    const today = startOfDay(now);
    const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return items
      .filter(item => !['completed', 'cancelled'].includes(item.status))
      .map(item => {
        const due = item.dueDate ? new Date(item.dueDate) : null;
        let kind = '';
        let message = '';
        if (due && startOfDay(due) < today) {
          kind = 'overdue'; message = 'This item is overdue.';
        } else if (due && isSameDay(due, today)) {
          kind = 'today'; message = 'Due today.';
        } else if (due && due <= weekAhead) {
          kind = 'upcoming'; message = `Due ${due.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`;
        } else if (['urgent', 'high'].includes(item.priority)) {
          kind = 'priority'; message = `${capitalize(item.priority)} priority needs attention.`;
        }
        if (!kind) return null;
        return {
          id: `${kind}-${item._id}`,
          resourceId: item._id,
          title: item.title,
          kind,
          message,
          priority: item.priority,
          section: item.type === 'goal' ? 'Goals' : item.type === 'project' ? 'Projects' : item.type === 'event' ? 'Calendar' : 'Tasks',
          dueTime: due ? due.getTime() : 0
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const rank = { overdue: 0, today: 1, priority: 2, upcoming: 3 };
        return (rank[a.kind] - rank[b.kind]) || (a.dueTime - b.dueTime);
      })
      .slice(0, 12);
  }, [items, now]);

  useEffect(() => {
    if (!user || typeof window === 'undefined') return;
    try {
      const stored = JSON.parse(localStorage.getItem(`lifeos_notifications_read_${user.id}`) || '[]');
      setNotificationRead(Array.isArray(stored) ? stored : []);
    } catch {
      setNotificationRead([]);
    }
  }, [user]);

  useEffect(() => {
    if (!user || typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
    const urgentItems = notificationItems.filter(item => ['overdue', 'today'].includes(item.kind));
    urgentItems.forEach(item => {
      const dayKey = new Date().toISOString().slice(0, 10);
      const storageKey = `lifeos_browser_notice_${user.id}_${item.resourceId}_${dayKey}`;
      if (localStorage.getItem(storageKey)) return;
      try {
        const notice = new Notification(item.kind === 'overdue' ? 'LIFEOS reminder: overdue' : 'LIFEOS reminder: due today', {
          body: `${item.title} — ${item.message}`,
          tag: storageKey
        });
        notice.onclick = () => {
          window.focus();
          setActive(item.section);
          notice.close();
        };
        localStorage.setItem(storageKey, '1');
      } catch { /* Browser notifications are optional; in-app reminders remain available. */ }
    });
  }, [user, notificationItems]);

  const unreadNotificationCount = notificationItems.filter(item => !notificationRead.includes(item.id)).length;

  function markAllNotificationsRead() {
    const ids = notificationItems.map(item => item.id);
    const next = [...new Set([...notificationRead, ...ids])];
    setNotificationRead(next);
    if (user && typeof window !== 'undefined') localStorage.setItem(`lifeos_notifications_read_${user.id}`, JSON.stringify(next));
  }

  async function enableBrowserNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setError('This browser does not support desktop notifications.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotificationOpen(false);
      setError('');
      setNow(new Date());
    } else {
      setError('Browser notifications are blocked. You can enable them in your browser site settings.');
    }
  }

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const data = await request(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(authForm) });
      if (mode === 'login' && data.otpRequired) {
        setOtpStep(true);
        setOtpCode('');
        setOtpMessage(data.message || 'A verification code has been sent to your email.');
        return;
      }
      setAccessToken(data.token); setUser(data.user); setAuthForm({ name: '', email: '', password: '' });
      setOtpStep(false); setOtpCode(''); setOtpMessage('');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function verifyLoginOtp(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const data = await request('/auth/login/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: authForm.email, otp: otpCode })
      });
      setAccessToken(data.token);
      setUser(data.user);
      setAuthForm({ name: '', email: '', password: '' });
      setOtpStep(false); setOtpCode(''); setOtpMessage('');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function resendLoginOtp() {
    setBusy(true); setError('');
    try {
      const data = await request('/auth/login/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email: authForm.email, password: authForm.password })
      });
      setOtpMessage(data.message || 'A new verification code has been sent.');
      setOtpCode('');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  function startCreate(type) {
    const navType = NAV_GROUPS.flatMap(group => group.items).find(item => item.label === active)?.type;
    setEditingId(null); setForm({ ...blankForm, type: type || navType || (active === 'Calendar' ? 'event' : 'task') });
    setShowForm(true); setError('');
  }
  function startEdit(item) {
    setEditingId(item._id);
    setForm({ type: item.type, title: item.title, description: item.description || '', status: item.status || 'planned', priority: item.priority || 'medium', dueDate: item.dueDate ? new Date(item.dueDate).toISOString().slice(0, 16) : '' });
    setShowForm(true); setError('');
  }
  async function saveItem(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const payload = { ...form, dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null };
      await request(editingId ? `/resources/${editingId}` : '/resources', { method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      setShowForm(false); setEditingId(null); setForm(blankForm); await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function updateStatus(id, status) {
    try { await request(`/resources/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load(); }
    catch (e) { setError(e.message); }
  }
  async function removeItem(id) {
    if (!window.confirm('Delete this item permanently?')) return;
    try { await request(`/resources/${id}`, { method: 'DELETE' }); await load(); }
    catch (e) { setError(e.message); }
  }
  async function logout() {
    try { await request('/auth/logout', { method: 'POST' }); } catch { /* local sign-out still proceeds */ }
    setAccessToken(''); setUser(null); setItems([]); setStats(EMPTY_STATS); setShowForm(false);
  }

  function navigate(label) {
    setActive(label); setStatusFilter(''); setPriorityFilter(''); setQuery(''); setMobileMenuOpen(false);
  }

  if (booting) return <main className="auth-screen"><div className="auth-glow auth-glow-a"/><div className="auth-card glass-card"><div className="brand-lockup"><span className="brand-mark"><Icon name="orbit" size={22}/></span><span>LIFE<span className="brand-accent">OS</span></span></div><div className="loading-orbit"/><p className="muted">Restoring your secure workspace...</p></div></main>;

  if (!user) return <main className="auth-screen"><div className="auth-glow auth-glow-a"/><div className="auth-glow auth-glow-b"/><div className="auth-layout"><section className="auth-story"><div className="brand-lockup"><span className="brand-mark"><Icon name="orbit" size={22}/></span><span>LIFE<span className="brand-accent">OS</span></span></div><div className="auth-story-copy"><span className="eyebrow-pill"><span className="pulse-dot"/> PERSONAL LIFE INTELLIGENCE</span><h1>Your life,<br/><span>in sync.</span></h1><p>One calm, intelligent space to turn your intentions into meaningful progress.</p></div><div className="auth-orb-scene"><div className="auth-orb-core"/><div className="auth-orbit orbit-one"/><div className="auth-orbit orbit-two"/><div className="auth-orbit orbit-three"/><span className="orb-caption orb-caption-one">Focus</span><span className="orb-caption orb-caption-two">Growth</span><span className="orb-caption orb-caption-three">Clarity</span></div><div className="auth-story-foot">THINK CLEARLY · LIVE INTENTIONALLY</div></section><section className="auth-card glass-card"><div className="auth-mobile-brand brand-lockup"><span className="brand-mark"><Icon name="orbit" size={22}/></span><span>LIFE<span className="brand-accent">OS</span></span></div><span className="section-kicker">{otpStep ? 'TWO-STEP VERIFICATION' : 'YOUR PERSONAL WORKSPACE'}</span><h2>{otpStep ? 'Verify your sign-in' : mode === 'login' ? 'Welcome back' : 'Create your space'}</h2><p className="muted">{otpStep ? `Enter the six-digit code sent to ${authForm.email}.` : mode === 'login' ? 'Sign in to pick up where you left off.' : 'Start building a more intentional everyday.'}</p>{otpStep ? <form className="auth-form otp-form" onSubmit={verifyLoginOtp}><label>6-digit verification code<input autoComplete="one-time-code" inputMode="numeric" type="text" pattern="[0-9]{6}" maxLength="6" placeholder="000000" required value={otpCode} onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}/></label>{otpMessage && <p className="otp-message">{otpMessage}</p>}<button className="button-primary auth-submit" disabled={busy || otpCode.length !== 6}>{busy ? 'Verifying...' : 'Verify and continue'} <Icon name="shield" size={17}/></button><button className="button-secondary auth-submit" type="button" disabled={busy} onClick={resendLoginOtp}>Resend verification code</button><button className="text-button otp-back" type="button" onClick={() => { setOtpStep(false); setOtpCode(''); setError(''); setOtpMessage(''); }}>Back to sign in</button></form> : <form className="auth-form" onSubmit={submitAuth}>{mode === 'register' && <label>Full name<input autoComplete="name" placeholder="Your name" required minLength="2" value={authForm.name} onChange={e => setAuthForm({ ...authForm, name: e.target.value })}/></label>}<label>Email address<input autoComplete="email" type="email" placeholder="you@example.com" required value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })}/></label><label>Password<input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type="password" placeholder="At least 8 characters" minLength="8" required value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })}/></label><button className="button-primary auth-submit" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Continue securely' : 'Create account'} <Icon name="arrow" size={17}/></button></form>}{error && <div className="inline-error" role="alert">{error}</div>}{!otpStep && <p className="auth-switch">{mode === 'login' ? 'New to LifeOS?' : 'Already have an account?'} <button className="text-button" type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setOtpStep(false); setError(''); setOtpCode(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>}<div className="auth-security"><Icon name="shield" size={15}/> Your personal data is protected in your configured MongoDB Atlas database.</div></section></div></main>;

  const activeNav = NAV_GROUPS.flatMap(group => group.items).find(item => item.label === active);
  const activeType = activeNav?.type;
  const title = active === 'Overview' ? 'Your life, in focus.' : active === 'My Day' ? 'Make today count.' : active;
  const subtitle = active === 'Overview' ? 'A clear view of what matters, all in one place.' : active === 'My Day' ? 'A little clarity for the day ahead.' : getSubtitle(active);
  const pageItems = activeType ? filteredItems.filter(item => item.type === activeType) : filteredItems;
  const completion = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  return <main className={`app-shell ${lightMode ? 'theme-light' : ''}`}>
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/><div className="ambient ambient-three"/>
    <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand-row"><div className="brand-lockup"><span className="brand-mark"><Icon name="orbit" size={21}/></span><span>LIFE<span className="brand-accent">OS</span></span></div><span className="brand-version">15</span><button className="mobile-close icon-button" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}><Icon name="close"/></button></div>
      <div className="sidebar-scroll">
        {NAV_GROUPS.map(group => <div className="nav-group" key={group.title}><p className="nav-group-label">{group.title}</p><nav>{group.items.map(item => <button key={item.label} className={`nav-item ${active === item.label ? 'active' : ''}`} onClick={() => navigate(item.label)}><Icon name={item.icon} size={18}/><span>{item.label}</span>{item.label === 'AI Assistant' && <span className="nav-spark">✦</span>}</button>)}</nav></div>)}
      </div>
      <div className="sidebar-bottom"><div className="side-plan-card"><div className="side-plan-icon"><Icon name="sparkles" size={16}/></div><div><b>Your space is growing</b><small>{items.length} saved workspace items</small></div><span className="side-plan-glow"/></div><div className="profile-row"><div className="avatar-gradient">{initials(user.name)}</div><div className="profile-meta"><b>{user.name}</b><small>{user.email}</small></div><button className="profile-more icon-button" aria-label="Sign out" title="Sign out" onClick={logout}><Icon name="more"/></button></div></div>
    </aside>

    <section className="main-area">
      <header className="topbar"><div className="topbar-leading"><button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMobileMenuOpen(true)}><Icon name="menu"/></button><div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={13}/><b>{active}</b></div></div><div className="topbar-actions"><div className="live-date"><span className="live-dot"/>{now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</div><button className="icon-button theme-toggle" onClick={() => setLightMode(value => !value)} aria-label="Toggle appearance" title="Toggle appearance"><Icon name={lightMode ? 'moon' : 'sunSmall'} size={18}/></button><div className="notification-wrap"><button className="icon-button notification-button" aria-label="Workspace notifications" aria-expanded={notificationOpen} onClick={() => setNotificationOpen(value => !value)}><Icon name="bell" size={18}/>{unreadNotificationCount > 0 && <i/>}</button>{notificationOpen && <div className="notification-panel glass-card" role="dialog" aria-label="Personal reminders"><div className="notification-panel-head"><div><b>Reminders</b><small>{unreadNotificationCount} unread · based on your workspace</small></div><button className="text-button" type="button" onClick={markAllNotificationsRead}>Mark all read</button></div><div className="notification-list">{notificationItems.length ? notificationItems.map(item => <button type="button" className={`notification-item notification-${item.kind}`} key={item.id} onClick={() => { const next = [...new Set([...notificationRead, item.id])]; setNotificationRead(next); if (user && typeof window !== 'undefined') localStorage.setItem(`lifeos_notifications_read_${user.id}`, JSON.stringify(next)); setNotificationOpen(false); navigate(item.section); }}><span className="notification-item-dot"/><span><b>{item.title}</b><small>{item.message}</small></span>{!notificationRead.includes(item.id) && <i/>}</button>) : <div className="notification-empty"><Icon name="bell" size={22}/><b>You're all caught up</b><small>Reminders appear here when your items need attention.</small></div>}</div><div className="notification-panel-foot"><button type="button" className="button-secondary" onClick={enableBrowserNotifications}>{typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted' ? 'Desktop alerts enabled' : 'Enable desktop alerts'}</button><button type="button" className="text-link" onClick={() => { setNotificationOpen(false); navigate('LifeRadar'); }}>Open LifeRadar</button></div></div>}</div><div className="top-avatar">{initials(user.name)}</div></div></header>

      <div className="page-content">
        <div className="page-heading"><div><div className="eyebrow-line"><span className="eyebrow-dot"/> PERSONAL LIFE INTELLIGENCE</div><h1>{title}</h1><p>{subtitle}</p></div>{!['Growth Center', 'Life Domains'].includes(active) && <div className="heading-actions"><button className="button-primary create-button" onClick={() => startCreate()}><Icon name="plus" size={17}/> Create new</button></div>}</div>
        {error && <div className="error-banner"><span><Icon name="zap" size={16}/>{error}</span><button onClick={() => setError('')} aria-label="Dismiss"><Icon name="close" size={15}/></button></div>}
        {loading && <div className="loading-line"><span/> Syncing your workspace...</div>}

        {active === 'Overview' && <OverviewView stats={stats} completion={completion} items={items} byType={byType} derived={derived} onNavigate={navigate} onCreate={startCreate} onEdit={startEdit} onStatus={updateStatus} onViewAll={navigate}/>} 
        {active === 'My Day' && <MyDayView derived={derived} items={items} onStatus={updateStatus} onEdit={startEdit} onCreate={startCreate} onNavigate={navigate}/>}
        {active === 'Tasks' && <TasksView items={pageItems} query={query} setQuery={setQuery} statusFilter={statusFilter} setStatusFilter={setStatusFilter} priorityFilter={priorityFilter} setPriorityFilter={setPriorityFilter} onCreate={startCreate} onEdit={startEdit} onStatus={updateStatus} onDelete={removeItem} onClear={() => { setQuery(''); setStatusFilter(''); setPriorityFilter(''); }}/>}
        {active === 'Goals' && <CollectionView title="Goals" icon="target" description="Keep the outcomes that matter visible and moving." items={pageItems} loading={loading} onCreate={startCreate} onEdit={startEdit} onStatus={updateStatus} onDelete={removeItem} emptyTitle="Give your next chapter a direction" emptyText="Create a goal and make your progress visible."/>}
        {active === 'Projects' && <ProjectsView items={pageItems} onCreate={startCreate} onEdit={startEdit} onStatus={updateStatus} onDelete={removeItem}/>}
        {active === 'Calendar' && <CalendarView items={items} month={calendarMonth} setMonth={setCalendarMonth} selectedDate={selectedDate} setSelectedDate={setSelectedDate} onCreate={startCreate} onEdit={startEdit}/>}
        {active === 'Habits' && <CollectionView title="Habits" icon="repeat" description="Build consistency through small actions that compound." items={pageItems} loading={loading} onCreate={startCreate} onEdit={startEdit} onStatus={updateStatus} onDelete={removeItem} emptyTitle="Start with one small habit" emptyText="Create a habit you can return to, day after day."/>}
        {active === 'LifeGraph' && <LifeGraphView items={items} byType={byType} onNavigate={navigate} request={request} onCreate={startCreate}/>}
        {active === 'LifeTwin' && <LifeTwinView items={items} byType={byType} stats={stats} completion={completion}/>}
        {active === 'LifePilot' && <LifePilotView derived={derived} onStatus={updateStatus} onEdit={startEdit} onCreate={startCreate}/>}
        {active === 'LifeRadar' && <LifeRadarView derived={derived} onEdit={startEdit} onStatus={updateStatus} onNavigate={navigate}/>}
        {active === 'AI Assistant' && <AIAssistant request={request}/>}

        {active === 'Life Domains' && <Phase5Workspace request={request}/>}
        {active === 'Growth Center' && <GrowthCenter request={request}/>}
        <footer className="app-footer"><span>✦ LIFEOS <b>15</b></span><span>Approval-first personal intelligence <i/> MongoDB Atlas</span><span>Built for intentional living</span></footer>
      </div>
    </section>

    {showForm && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false); }}><section className="resource-modal glass-card" role="dialog" aria-modal="true" aria-labelledby="resource-modal-title"><div className="modal-topline"><span className="section-kicker">WORKSPACE ITEM</span><button className="icon-button" type="button" aria-label="Close" onClick={() => setShowForm(false)}><Icon name="close"/></button></div><h2 id="resource-modal-title">{editingId ? 'Refine your plan' : 'Create something meaningful'}</h2><p className="muted">Give this item enough detail to make the next step clear.</p><form onSubmit={saveItem} className="resource-form"><div className="form-row"><label>Type<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{RESOURCE_TYPES.map(type => <option key={type} value={type}>{capitalize(type)}</option>)}</select></label><label>Priority<select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{PRIORITIES.map(priority => <option key={priority} value={priority}>{capitalize(priority)}</option>)}</select></label></div><label>Title<input required maxLength="180" placeholder="What would you like to move forward?" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><label>Description<textarea rows="4" maxLength="5000" placeholder="Add context, details or a useful next step..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label><div className="form-row"><label>Status<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(status => <option key={status} value={status}>{capitalize(statusLabel(status))}</option>)}</select></label><label>Due date<input type="datetime-local" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })}/></label></div>{error && <div className="inline-error">{error}</div>}<div className="modal-actions"><button type="button" className="button-quiet" onClick={() => setShowForm(false)}>Cancel</button><button className="button-primary" disabled={busy}>{busy ? 'Saving...' : editingId ? 'Save changes' : 'Create item'} <Icon name="arrow" size={16}/></button></div></form></section></div>}
  </main>;
}

function capitalize(value = '') { return value.charAt(0).toUpperCase() + value.slice(1); }
function getSubtitle(active) {
  return ({ Tasks: 'Make the next action obvious, then keep moving.', Goals: 'Connect the everyday to the outcomes you care about.', Projects: 'Bring the moving pieces of your work into one view.', Calendar: 'See what is coming and make room for what matters.', Habits: 'Small, repeatable actions create meaningful change.', LifeGraph: 'A living map of the work and intentions in your workspace.', LifeTwin: 'A grounded snapshot of the areas you are actively tracking.', LifePilot: 'A practical next-step queue based on your current plans.', LifeRadar: 'Spot time-sensitive items before they become surprises.', 'AI Assistant': 'Think things through, explore options and propose actions.', 'Growth Center': 'Build skills, pursue learning and move opportunities forward.', 'Life Domains': 'Manage important areas of your life in one private workspace.' })[active] || 'Your personal life intelligence workspace.';
}

function StatCard({ label, value, delta, icon, tone = 'violet', note }) {
  return <article className={`stat-card stat-${tone}`}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon name={icon} size={17}/></span></div><div className="stat-value">{value ?? 0}</div><div className="stat-foot"><span>{note || 'Across your workspace'}</span>{delta && <b>{delta}</b>}</div><span className="stat-orb"/></article>;
}

function ProgressRing({ value = 0, label = 'Complete' }) {
  const radius = 39; const circumference = 2 * Math.PI * radius; const offset = circumference - (Math.max(0, Math.min(100, value)) / 100) * circumference;
  return <div className="progress-ring-wrap"><svg viewBox="0 0 100 100" className="progress-ring"><circle className="ring-track" cx="50" cy="50" r={radius}/><circle className="ring-value" cx="50" cy="50" r={radius} strokeDasharray={circumference} strokeDashoffset={offset}/></svg><div className="ring-center"><b>{value}%</b><small>{label}</small></div></div>;
}

function OverviewView({ stats, completion, items, byType, derived, onNavigate, onCreate, onEdit, onStatus, onViewAll }) {
  const recent = [...items].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)).slice(0, 5);
  const maxCount = Math.max(1, ...derived.week.map(day => day.count));
  const typeTiles = [ ['Tasks', 'task', 'check-square'], ['Goals', 'goal', 'target'], ['Projects', 'project', 'layers'], ['Habits', 'habit', 'repeat'] ];
  return <div className="view-stack">
    <section className="welcome-hero glass-card"><div className="hero-content"><div className="hero-greeting"><span className="hero-pill"><span className="pulse-dot"/> YOUR PERSONAL COMMAND CENTER</span><span className="hero-date">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span></div><h2>Make space for<br/><span>what matters.</span></h2><p>Your day is a collection of small decisions. Start with the one that moves you forward.</p><div className="hero-actions"><button className="button-primary" onClick={() => onNavigate('My Day')}>Explore my day <Icon name="arrow" size={16}/></button><button className="button-glass" onClick={() => onCreate('task')}><Icon name="plus" size={16}/> Capture a task</button></div></div><div className="hero-visual" aria-hidden="true"><div className="hero-halo halo-a"/><div className="hero-halo halo-b"/><div className="hero-core"><div className="hero-core-inner"><Icon name="orbit" size={43}/></div></div><div className="hero-planet planet-a"/><div className="hero-planet planet-b"/><div className="hero-planet planet-c"/><div className="hero-orbit orbit-a"/><div className="hero-orbit orbit-b"/><div className="hero-orbit orbit-c"/><span className="hero-float-label label-focus">Focus <b>{derived.activeItems.length} active</b></span><span className="hero-float-label label-flow">Momentum <b>{completion}% complete</b></span></div><div className="hero-bottom-note"><span><Icon name="shield" size={14}/> Your data stays yours</span><span>Built around your priorities <b>✦</b></span></div></section>

    <section className="stats-grid"><StatCard label="Workspace items" value={stats.total} icon="layers" tone="violet" note="Everything you are tracking"/><StatCard label="In progress" value={stats.inProgress} icon="zap" tone="blue" note="Moving forward right now"/><StatCard label="Completed" value={stats.completed} icon="check" tone="mint" note="Progress made visible"/><StatCard label="Needs attention" value={stats.overdue} icon="clock" tone="rose" note="Past due and still open"/></section>

    <div className="overview-grid"><section className="glass-card panel-card weekly-card"><div className="panel-heading"><div><span className="section-kicker">YOUR MOMENTUM</span><h3>Next 7 days</h3><p>Items with a date on your calendar</p></div><span className="heading-icon"><Icon name="calendar"/></span></div><div className="weekly-chart"><div className="chart-y-labels"><span>High</span><span>Mid</span><span>Low</span><span>0</span></div><div className="chart-columns">{derived.week.map((day, index) => <div className="chart-column" key={day.date.toISOString()}><div className="bar-track"><div className={`bar-fill ${index === 0 ? 'bar-highlight' : ''}`} style={{ height: `${Math.max(day.count ? 12 : 4, (day.count / maxCount) * 100)}%` }}><span>{day.count || ''}</span></div></div><small>{day.date.toLocaleDateString(undefined, { weekday: 'short' })}</small></div>)}</div></div><div className="chart-legend"><span><i/> Scheduled items</span><span>{derived.dueSoon.length} due this week</span></div></section>
      <section className="glass-card panel-card completion-card"><div className="panel-heading"><div><span className="section-kicker">PROGRESS SNAPSHOT</span><h3>Keep your rhythm</h3><p>A simple view of completed work</p></div><span className="heading-icon mint"><Icon name="target"/></span></div><div className="completion-content"><ProgressRing value={completion}/><div className="completion-metrics"><div><b>{stats.completed}</b><span>Completed</span></div><div><b>{stats.inProgress}</b><span>In motion</span></div><div><b>{stats.planned}</b><span>Planned</span></div></div></div><div className="completion-foot"><span className="pulse-dot"/> Progress is built one step at a time.</div></section></div>

    <section className="workspace-shortcuts"><div className="section-row"><div><span className="section-kicker">YOUR WORKSPACE</span><h3>Jump back in</h3></div><button className="text-link" onClick={() => onNavigate('Tasks')}>Explore workspace <Icon name="arrow" size={15}/></button></div><div className="shortcut-grid">{typeTiles.map(([label, type, icon]) => <button className={`shortcut-card shortcut-${type}`} key={type} onClick={() => onNavigate(label)}><span className="shortcut-icon"><Icon name={icon} size={19}/></span><span><b>{label}</b><small>{byType[type]?.length || 0} items tracked</small></span><Icon name="arrow" className="shortcut-arrow" size={16}/></button>)}</div></section>

    <div className="overview-grid lower-grid"><section className="glass-card panel-card recent-card"><div className="panel-heading"><div><span className="section-kicker">RECENT ACTIVITY</span><h3>Your latest updates</h3><p>The most recently changed items in your space</p></div><button className="text-link" onClick={() => onViewAll('Tasks')}>View all <Icon name="arrow" size={14}/></button></div>{recent.length ? <div className="recent-list">{recent.map(item => <article className="recent-item" key={item._id}><span className={`recent-type type-${item.type}`}><Icon name={typeIcon(item.type)} size={16}/></span><div className="recent-copy"><b>{item.title}</b><small>{capitalize(item.type)} <i/> {item.dueDate ? `Due ${formatDate(item.dueDate)}` : 'No due date'}</small></div><StatusPill status={item.status}/><button className="icon-button mini-action" aria-label={`Edit ${item.title}`} onClick={() => onEdit(item)}><Icon name="edit" size={15}/></button></article>)}</div> : <EmptyState title="Your workspace starts here" text="Create your first task, goal or project to see your activity take shape." action="Create an item" onAction={() => onCreate('task')}/>}</section>
      <section className="glass-card panel-card focus-card"><div className="panel-heading"><div><span className="section-kicker">A GOOD NEXT STEP</span><h3>Bring your focus back</h3><p>Based on open and time-sensitive items</p></div><span className="heading-icon amber"><Icon name="sparkles"/></span></div>{derived.nextUp.length ? <div className="focus-list">{derived.nextUp.slice(0, 3).map((item, index) => <article className="focus-item" key={item._id}><span className="focus-number">0{index + 1}</span><div><b>{item.title}</b><small>{capitalize(item.type)} · {item.dueDate ? formatDate(item.dueDate) : 'No deadline'}</small></div><span className={`priority-dot priority-${item.priority || 'medium'}`}/></article>)}</div> : <div className="focus-empty"><span className="focus-check"><Icon name="check" size={24}/></span><b>Nothing urgent on your plate.</b><p>Create a new intention when you are ready.</p></div>}<button className="focus-footer" onClick={() => onNavigate('LifePilot')}>Open LifePilot <Icon name="arrow" size={15}/></button></section></div>
  </div>;
}

function StatusPill({ status = 'planned' }) { return <span className={`status-pill status-${status}`}><i/>{statusLabel(status)}</span>; }
function typeIcon(type) { return ({ task: 'check-square', goal: 'target', project: 'layers', event: 'calendar', habit: 'repeat', note: 'book', memory: 'orbit', document: 'book', learning: 'book', career: 'target', wellness: 'sun', finance: 'layers' })[type] || 'layers'; }
function EmptyState({ title, text, action, onAction }) { return <div className="empty-state"><span className="empty-icon"><Icon name="sparkles" size={22}/></span><h4>{title}</h4><p>{text}</p>{action && <button className="button-secondary" onClick={onAction}><Icon name="plus" size={15}/>{action}</button>}</div>; }

function ItemCard({ item, onEdit, onStatus, onDelete, compact = false }) {
  return <article className={`item-card ${compact ? 'item-card-compact' : ''}`}><div className={`item-card-icon type-${item.type}`}><Icon name={typeIcon(item.type)} size={17}/></div><div className="item-card-body"><div className="item-card-title-row"><b>{item.title}</b><StatusPill status={item.status}/></div><p>{item.description || 'No description added yet.'}</p><div className="item-card-meta"><span><Icon name="clock" size={13}/>{item.dueDate ? formatDate(item.dueDate, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No due date'}</span><span className={`priority-label priority-${item.priority || 'medium'}`}>{item.priority || 'medium'} priority</span></div></div><div className="item-card-actions"><select aria-label="Change status" value={item.status || 'planned'} onChange={e => onStatus(item._id, e.target.value)}>{STATUSES.map(status => <option key={status} value={status}>{capitalize(statusLabel(status))}</option>)}</select><button className="icon-button" title="Edit" aria-label="Edit" onClick={() => onEdit(item)}><Icon name="edit" size={15}/></button>{onDelete && <button className="icon-button danger-icon" title="Delete" aria-label="Delete" onClick={() => onDelete(item._id)}><Icon name="trash" size={15}/></button>}</div></article>;
}

function MyDayView({ derived, items, onStatus, onEdit, onCreate, onNavigate }) {
  const doneToday = items.filter(item => item.status === 'completed' && item.updatedAt && isSameDay(item.updatedAt, derived.today));
  const sections = [ { title: 'Past due', items: derived.overdue, tone: 'rose', empty: 'Nothing overdue. Keep that breathing room.' }, { title: 'Due today', items: derived.dueToday, tone: 'violet', empty: 'No deadlines today. Use the space intentionally.' }, { title: 'In motion', items: derived.activeItems.filter(item => item.status === 'in_progress' && !derived.dueToday.includes(item)), tone: 'blue', empty: 'Move a planned item into progress when you begin.' } ];
  return <div className="view-stack"><section className="day-hero glass-card"><div><span className="section-kicker">TODAY'S INTENTION</span><h2>One thing at a time.</h2><p>{derived.today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p></div><div className="day-hero-right"><span className="day-count">{derived.dueToday.length}</span><small>due today</small><button className="button-primary" onClick={() => onCreate('task')}><Icon name="plus" size={16}/> Add a task</button></div></section><div className="day-summary-grid"><div className="glass-card day-summary"><span className="summary-icon rose"><Icon name="clock"/></span><b>{derived.overdue.length}</b><small>Past due</small></div><div className="glass-card day-summary"><span className="summary-icon violet"><Icon name="calendar"/></span><b>{derived.dueToday.length}</b><small>Due today</small></div><div className="glass-card day-summary"><span className="summary-icon mint"><Icon name="check"/></span><b>{doneToday.length}</b><small>Completed today</small></div></div><div className="day-columns"><section className="day-focus-panel glass-card"><div className="panel-heading"><div><span className="section-kicker">YOUR PRIORITIES</span><h3>Today's flow</h3></div><span className="heading-icon"><Icon name="sun"/></span></div>{sections.map(section => <div className="day-section" key={section.title}><div className={`day-section-title ${section.tone}`}><b>{section.title}</b><span>{section.items.length}</span></div>{section.items.length ? section.items.slice(0, 8).map(item => <ItemCard key={item._id} item={item} compact onEdit={onEdit} onStatus={onStatus}/>) : <p className="day-empty">{section.empty}</p>}</div>)}</section><aside className="glass-card day-side-panel"><span className="section-kicker">A MOMENT TO RESET</span><div className="reset-orb"><Icon name="sparkles" size={26}/></div><h3>Protect your attention.</h3><p>Choose one meaningful task. Give it a little uninterrupted space, then decide what comes next.</p><div className="reset-divider"/><div className="reset-stat"><span>Upcoming this week</span><b>{derived.dueSoon.length} items</b></div><div className="reset-stat"><span>High priority</span><b>{derived.highPriority.length} items</b></div><button className="button-secondary wide-button" onClick={() => onNavigate('LifePilot')}>Plan my next step <Icon name="arrow" size={15}/></button></aside></div></div>;
}

function TasksView({ items, query, setQuery, statusFilter, setStatusFilter, priorityFilter, setPriorityFilter, onCreate, onEdit, onStatus, onDelete, onClear }) {
  const columns = [ ['planned', 'Up next'], ['in_progress', 'In progress'], ['completed', 'Completed'] ];
  const [layout, setLayout] = useState('board');
  return <div className="view-stack"><section className="glass-card task-toolbar"><div className="search-field"><Icon name="search" size={17}/><input placeholder="Search your tasks..." value={query} onChange={e => setQuery(e.target.value)}/>{query && <button className="clear-search" onClick={() => setQuery('')}><Icon name="close" size={14}/></button>}</div><div className="filter-controls"><select aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{capitalize(statusLabel(s))}</option>)}</select><select aria-label="Filter by priority" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}><option value="">All priorities</option>{PRIORITIES.map(p => <option key={p} value={p}>{capitalize(p)} priority</option>)}</select><div className="view-toggle"><button className={layout === 'board' ? 'selected' : ''} onClick={() => setLayout('board')} aria-label="Board view"><Icon name="grid" size={16}/></button><button className={layout === 'list' ? 'selected' : ''} onClick={() => setLayout('list')} aria-label="List view"><Icon name="layers" size={16}/></button></div></div></section><div className="task-overview-row"><span><b>{items.length}</b> tasks in view</span><button className="text-link" onClick={onClear}><Icon name="filter" size={14}/> Clear filters</button></div>{layout === 'board' ? <div className="task-board">{columns.map(([status, label]) => { const columnItems = items.filter(item => item.status === status); return <section className={`task-column column-${status}`} key={status}><div className="task-column-head"><span className="column-dot"/><b>{label}</b><span className="column-count">{columnItems.length}</span></div>{columnItems.length ? columnItems.map(item => <TaskBoardCard key={item._id} item={item} onEdit={onEdit} onStatus={onStatus} onDelete={onDelete}/>) : <div className="column-empty">Nothing here yet</div>}</section>; })}<section className="task-column column-other"><div className="task-column-head"><span className="column-dot"/><b>On hold</b><span className="column-count">{items.filter(item => ['paused', 'cancelled'].includes(item.status)).length}</span></div>{items.filter(item => ['paused', 'cancelled'].includes(item.status)).map(item => <TaskBoardCard key={item._id} item={item} onEdit={onEdit} onStatus={onStatus} onDelete={onDelete}/>)}</section></div> : <div className="list-panel glass-card">{items.length ? items.map(item => <ItemCard key={item._id} item={item} onEdit={onEdit} onStatus={onStatus} onDelete={onDelete}/>) : <EmptyState title="No tasks match this view" text="Try changing your filters or create a fresh task." action="Create a task" onAction={() => onCreate('task')}/>}</div>}</div>;
}

function TaskBoardCard({ item, onEdit, onStatus, onDelete }) {
  return <article className="board-card"><div className="board-card-top"><span className={`priority-label priority-${item.priority || 'medium'}`}>{item.priority || 'medium'}</span><button className="icon-button board-more" aria-label="Edit task" onClick={() => onEdit(item)}><Icon name="edit" size={14}/></button></div><b>{item.title}</b>{item.description && <p>{item.description}</p>}<div className="board-card-foot"><span><Icon name="calendar" size={12}/>{formatDate(item.dueDate)}</span><select aria-label="Update task status" value={item.status} onChange={e => onStatus(item._id, e.target.value)}>{STATUSES.map(s => <option key={s} value={s}>{capitalize(statusLabel(s))}</option>)}</select></div></article>;
}

function CollectionView({ title, icon, description, items, loading, onCreate, onEdit, onStatus, onDelete, emptyTitle, emptyText }) {
  const [view, setView] = useState('all');
  const visible = view === 'all' ? items : items.filter(item => item.status === view);
  return <div className="view-stack"><section className="collection-hero glass-card"><div className="collection-hero-icon"><Icon name={icon} size={25}/></div><div><span className="section-kicker">YOUR {title.toUpperCase()}</span><h2>{title === 'Goals' ? 'Make your direction visible.' : 'Consistency over intensity.'}</h2><p>{description}</p></div><div className="collection-hero-count"><b>{items.length}</b><small>tracked</small></div></section><div className="collection-controls"><div className="segmented-control"><button className={view === 'all' ? 'active' : ''} onClick={() => setView('all')}>All items</button><button className={view === 'planned' ? 'active' : ''} onClick={() => setView('planned')}>Planned</button><button className={view === 'in_progress' ? 'active' : ''} onClick={() => setView('in_progress')}>In progress</button><button className={view === 'completed' ? 'active' : ''} onClick={() => setView('completed')}>Completed</button></div><button className="button-primary" onClick={() => onCreate()}><Icon name="plus" size={16}/> Add {title.slice(0, -1).toLowerCase()}</button></div>{loading ? <div className="glass-card loading-card">Loading your {title.toLowerCase()}...</div> : visible.length ? <div className="collection-grid">{visible.map(item => <article className="collection-card glass-card" key={item._id}><div className="collection-card-head"><span className={`collection-type type-${item.type}`}><Icon name={icon} size={18}/></span><span className={`priority-label priority-${item.priority || 'medium'}`}>{item.priority || 'medium'}</span></div><h3>{item.title}</h3><p>{item.description || 'A meaningful outcome, one step at a time.'}</p><div className="collection-card-bottom"><span><Icon name="calendar" size={13}/>{formatDate(item.dueDate)}</span><StatusPill status={item.status}/></div><div className="collection-card-actions"><select value={item.status} aria-label="Change status" onChange={e => onStatus(item._id, e.target.value)}>{STATUSES.map(s => <option key={s} value={s}>{capitalize(statusLabel(s))}</option>)}</select><button className="icon-button" aria-label="Edit" onClick={() => onEdit(item)}><Icon name="edit" size={15}/></button><button className="icon-button danger-icon" aria-label="Delete" onClick={() => onDelete(item._id)}><Icon name="trash" size={15}/></button></div></article>)}</div> : <div className="glass-card"><EmptyState title={emptyTitle} text={emptyText} action={`Add ${title.slice(0, -1).toLowerCase()}`} onAction={() => onCreate()}/></div>}</div>;
}

function ProjectsView({ items, onCreate, onEdit, onStatus, onDelete }) {
  const active = items.filter(item => !['completed', 'cancelled'].includes(item.status));
  const completed = items.filter(item => item.status === 'completed');
  return <div className="view-stack"><section className="projects-hero glass-card"><div><span className="section-kicker">PROJECT STUDIO</span><h2>Turn ideas into outcomes.</h2><p>Keep active work visible and give every project a clear next step.</p><div className="project-hero-stats"><span><b>{active.length}</b> active projects</span><span><b>{completed.length}</b> completed</span></div></div><div className="project-abstract"><div className="abstract-ring ring-p1"/><div className="abstract-ring ring-p2"/><div className="abstract-core"><Icon name="layers" size={28}/></div><span className="abstract-node node-a"/><span className="abstract-node node-b"/><span className="abstract-node node-c"/></div></section><div className="section-row"><div><span className="section-kicker">PROJECT PORTFOLIO</span><h3>Your projects</h3></div><button className="button-primary" onClick={() => onCreate('project')}><Icon name="plus" size={16}/> New project</button></div>{items.length ? <div className="collection-grid project-grid">{items.map(item => <article className="project-card glass-card" key={item._id}><div className="project-card-accent"/><div className="project-card-head"><span className="project-symbol"><Icon name="folder" size={19}/></span><button className="icon-button" onClick={() => onEdit(item)} aria-label="Edit project"><Icon name="edit" size={15}/></button></div><h3>{item.title}</h3><p>{item.description || 'Add a short description to capture the intended outcome.'}</p><div className="project-progress-label"><span>Current state</span><StatusPill status={item.status}/></div><div className="project-card-foot"><span><Icon name="calendar" size={13}/>{formatDate(item.dueDate)}</span><select aria-label="Update project status" value={item.status} onChange={e => onStatus(item._id, e.target.value)}>{STATUSES.map(s => <option key={s} value={s}>{capitalize(statusLabel(s))}</option>)}</select><button className="icon-button danger-icon" onClick={() => onDelete(item._id)} aria-label="Delete project"><Icon name="trash" size={14}/></button></div></article>)}</div> : <div className="glass-card"><EmptyState title="Your next project starts with an idea" text="Create a project to gather the work that moves a bigger outcome forward." action="Create a project" onAction={() => onCreate('project')}/></div>}</div>;
}

function CalendarView({ items, month, setMonth, selectedDate, setSelectedDate, onCreate, onEdit }) {
  const year = month.getFullYear(); const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1); const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, index) => { const day = index - offset + 1; return day > 0 && day <= daysInMonth ? new Date(year, monthIndex, day) : null; });
  const selectedItems = items.filter(item => item.dueDate && isSameDay(item.dueDate, selectedDate)).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  const monthItems = items.filter(item => item.dueDate && new Date(item.dueDate).getFullYear() === year && new Date(item.dueDate).getMonth() === monthIndex);
  function shiftMonth(delta) { const next = new Date(year, monthIndex + delta, 1); setMonth(next); setSelectedDate(startOfDay(next)); }
  return <div className="view-stack"><section className="calendar-toolbar glass-card"><div><span className="section-kicker">YOUR TIME, IN VIEW</span><h2>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><p>{monthItems.length} scheduled items this month</p></div><div className="calendar-nav"><button className="icon-button" onClick={() => shiftMonth(-1)} aria-label="Previous month"><Icon name="chevronLeft"/></button><button className="button-quiet" onClick={() => { const today = new Date(); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(startOfDay()); }}>Today</button><button className="icon-button" onClick={() => shiftMonth(1)} aria-label="Next month"><Icon name="chevronRight"/></button></div></section><div className="calendar-layout"><section className="calendar-grid-panel glass-card"><div className="calendar-grid-head">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day}>{day}</span>)}</div><div className="calendar-grid">{cells.map((date, index) => { const dayItems = date ? monthItems.filter(item => isSameDay(item.dueDate, date)) : []; return <button key={date ? date.toISOString() : `empty-${index}`} disabled={!date} className={`calendar-day ${date && isSameDay(date, selectedDate) ? 'selected' : ''} ${date && isSameDay(date, new Date()) ? 'today' : ''} ${!date ? 'outside' : ''}`} onClick={() => date && setSelectedDate(startOfDay(date))}>{date && <><span className="calendar-day-number">{date.getDate()}</span><span className="calendar-day-dots">{dayItems.slice(0, 3).map((item, i) => <i key={item._id} className={`dot-${item.type} dot-${i}`}/>)}</span>{dayItems.length > 0 && <small>{dayItems.length} {dayItems.length === 1 ? 'item' : 'items'}</small>}</>}</button>; })}</div><div className="calendar-legend"><span><i className="dot-task"/> Task</span><span><i className="dot-event"/> Event</span><span><i className="dot-goal"/> Goal</span><span><i className="dot-project"/> Project</span></div></section><aside className="day-agenda glass-card"><div className="agenda-head"><div><span className="section-kicker">DAY AGENDA</span><h3>{selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</h3></div><button className="icon-button" onClick={() => onCreate('event')} aria-label="Add event"><Icon name="plus"/></button></div>{selectedItems.length ? <div className="agenda-list">{selectedItems.map(item => <button className="agenda-item" key={item._id} onClick={() => onEdit(item)}><span className={`agenda-icon type-${item.type}`}><Icon name={typeIcon(item.type)} size={15}/></span><span><b>{item.title}</b><small>{capitalize(item.type)} · {capitalize(statusLabel(item.status))}</small></span><Icon name="chevron" size={14}/></button>)}</div> : <div className="agenda-empty"><span className="agenda-empty-icon"><Icon name="calendar" size={20}/></span><b>A little room to breathe</b><p>No items scheduled for this day.</p><button className="text-link" onClick={() => onCreate('event')}>Add to this day <Icon name="arrow" size={14}/></button></div>}<div className="agenda-foot"><span>{monthItems.length} items in this month</span><span className="pulse-dot"/></div></aside></div></div>;
}

function LifeGraphView({ items, byType, onNavigate, request, onCreate }) {
  const groups = [ ['Goals', 'goal', 'violet'], ['Projects', 'project', 'blue'], ['Tasks', 'task', 'mint'], ['Habits', 'habit', 'amber'] ];
  const relationOptions = [
    ['supports', 'Supports'],
    ['depends_on', 'Depends on'],
    ['belongs_to', 'Belongs to'],
    ['contributes_to', 'Contributes to'],
    ['blocks', 'Blocks'],
    ['related_to', 'Related to']
  ];
  const [graph, setGraph] = useState({ nodes: [], edges: [], meta: { totalNodes: 0, totalEdges: 0, truncated: false } });
  const [graphLoading, setGraphLoading] = useState(true);
  const [graphError, setGraphError] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [relationType, setRelationType] = useState('supports');
  const [relationNote, setRelationNote] = useState('');
  const [savingRelation, setSavingRelation] = useState(false);
  const [deletingRelationId, setDeletingRelationId] = useState('');

  const loadGraph = useCallback(async () => {
    setGraphLoading(true);
    try {
      if (typeof request !== 'function') throw new Error('LifeGraph API handler is unavailable. Refresh the page and sign in again.');
      const data = await request('/intelligence/graph');
      setGraph(data.graph || { nodes: [], edges: [], meta: { totalNodes: 0, totalEdges: 0, truncated: false } });
      setGraphError('');
    } catch (error) {
      setGraphError(error.message || 'Could not load your LifeGraph.');
    } finally {
      setGraphLoading(false);
    }
  }, [request]);

  useEffect(() => { loadGraph(); }, [loadGraph]);

  async function createRelation(event) {
    event.preventDefault();
    if (!sourceId || !targetId || sourceId === targetId) {
      setGraphError('Choose two different workspace records.');
      return;
    }
    setSavingRelation(true);
    setGraphError('');
    try {
      await request('/intelligence/relations', {
        method: 'POST',
        body: JSON.stringify({ sourceResourceId: sourceId, targetResourceId: targetId, relationType, note: relationNote })
      });
      setRelationNote('');
      await loadGraph();
    } catch (error) {
      setGraphError(error.message || 'Could not save this relationship.');
    } finally {
      setSavingRelation(false);
    }
  }

  async function deleteRelation(id) {
    setDeletingRelationId(id);
    setGraphError('');
    try {
      await request(`/intelligence/relations/${id}`, { method: 'DELETE' });
      await loadGraph();
    } catch (error) {
      setGraphError(error.message || 'Could not remove this relationship.');
    } finally {
      setDeletingRelationId('');
    }
  }

  const availableTargets = items.filter(item => item._id !== sourceId);
  return <div className="view-stack">
    <section className="graph-hero glass-card">
      <div className="graph-copy">
        <span className="section-kicker">LIFEGRAPH · CONNECTED KNOWLEDGE</span>
        <h2>See the pieces<br/><span>in relation.</span></h2>
        <p>Connect goals, projects, tasks and other records to make the structure of your workspace explicit and searchable.</p>
        <div className="graph-legend">{groups.map(([name, type, tone]) => <span key={type}><i className={`legend-${tone}`}/>{name}</span>)}</div>
      </div>
      <div className="graph-stage">
        <div className="graph-grid-lines"/>
        <svg viewBox="0 0 520 360" className="graph-lines" aria-hidden="true"><path d="M260 180 105 88M260 180 408 80M260 180 112 278M260 180 406 278M105 88 408 80M112 278 406 278"/><path d="M105 88 112 278M408 80 406 278"/></svg>
        <div className="graph-center"><span><Icon name="orbit" size={30}/></span><b>LifeOS</b><small>{graph.meta?.totalNodes ?? items.length} records</small></div>
        <button className="graph-node node-goals" onClick={() => onNavigate('Goals')}><span className="node-icon violet"><Icon name="target"/></span><b>Goals</b><small>{byType.goal?.length || 0} items</small></button>
        <button className="graph-node node-projects" onClick={() => onNavigate('Projects')}><span className="node-icon blue"><Icon name="layers"/></span><b>Projects</b><small>{byType.project?.length || 0} items</small></button>
        <button className="graph-node node-tasks" onClick={() => onNavigate('Tasks')}><span className="node-icon mint"><Icon name="check-square"/></span><b>Tasks</b><small>{byType.task?.length || 0} items</small></button>
        <button className="graph-node node-habits" onClick={() => onNavigate('Habits')}><span className="node-icon amber"><Icon name="repeat"/></span><b>Habits</b><small>{byType.habit?.length || 0} items</small></button>
      </div>
    </section>

    <div className="graph-metrics-row">
      <div className="glass-card graph-metric"><span>Saved records</span><b>{graph.meta?.totalNodes ?? items.length}</b><small>{graph.meta?.truncated ? 'Latest 200 shown in graph data' : 'All current workspace records'}</small></div>
      <div className="glass-card graph-metric"><span>Explicit relationships</span><b>{graph.meta?.totalEdges ?? graph.edges.length}</b><small>Links stored in your account</small></div>
      <div className="glass-card graph-metric"><span>Connected records</span><b>{new Set((graph.edges || []).flatMap(edge => [edge.sourceId, edge.targetId])).size}</b><small>Records participating in links</small></div>
    </div>

    <section className="glass-card graph-relationships-panel">
      <div className="panel-heading">
        <div><span className="section-kicker">BUILD YOUR LIFEGRAPH</span><h3>Create a relationship</h3><p>Choose two records and describe how they connect. Both records must belong to your workspace.</p></div>
        <span className="heading-icon"><Icon name="network"/></span>
      </div>
      <form className="graph-relation-form" onSubmit={createRelation}>
        <label>From<select value={sourceId} onChange={event => setSourceId(event.target.value)} required><option value="">Choose a record</option>{items.map(item => <option key={item._id} value={item._id}>{item.title} · {capitalize(item.type)}</option>)}</select></label>
        <label>Relationship<select value={relationType} onChange={event => setRelationType(event.target.value)}>{relationOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>To<select value={targetId} onChange={event => setTargetId(event.target.value)} required><option value="">Choose a different record</option>{availableTargets.map(item => <option key={item._id} value={item._id}>{item.title} · {capitalize(item.type)}</option>)}</select></label>
        <label className="graph-note-field">Note (optional)<input maxLength={300} placeholder="Add a little context" value={relationNote} onChange={event => setRelationNote(event.target.value)}/></label>
        <button className="button-primary graph-connect-button" disabled={savingRelation || items.length < 2 || !sourceId || !targetId || sourceId === targetId}>{savingRelation ? 'Connecting...' : 'Connect records'} <Icon name="arrow" size={15}/></button>
      </form>
      {items.length < 2 && <div className="graph-empty-hint graph-prereq">
        <p>Create at least two workspace records before connecting them.</p>
        <div className="graph-prereq-actions">
          <button type="button" className="button-secondary" onClick={() => onCreate('task')}>Create task</button>
          <button type="button" className="button-secondary" onClick={() => onCreate('goal')}>Create goal</button>
          <button type="button" className="button-secondary" onClick={() => onCreate('project')}>Create project</button>
        </div>
      </div>}
      {graphError && <div className="inline-error graph-inline-error">{graphError}</div>}
    </section>

    <section className="glass-card graph-relationships-panel">
      <div className="panel-heading">
        <div><span className="section-kicker">SAVED CONNECTIONS</span><h3>Your relationship map</h3><p>These links are explicitly saved, not inferred.</p></div>
        <span className="count-pill">{graph.edges.length} links</span>
      </div>
      {graphLoading ? <div className="graph-loading"><span className="loading-spinner"/> Loading your saved connections...</div> : graph.edges.length ? <div className="graph-relationship-list">{graph.edges.map(edge => <article className="graph-relationship-row" key={edge.id}>
        <div className="graph-record-chip"><span className={`record-type-dot type-${items.find(item => item._id === edge.sourceId)?.type || 'task'}`}/><b>{edge.sourceTitle}</b></div>
        <span className="graph-relation-label">{relationOptions.find(option => option[0] === edge.relationType)?.[1] || edge.relationType.replace('_', ' ')}</span>
        <div className="graph-record-chip"><span className={`record-type-dot type-${items.find(item => item._id === edge.targetId)?.type || 'task'}`}/><b>{edge.targetTitle}</b></div>
        {edge.note && <p className="graph-relation-note">{edge.note}</p>}
        <button className="icon-button graph-remove-button" onClick={() => deleteRelation(edge.id)} disabled={deletingRelationId === edge.id} aria-label={`Remove relationship between ${edge.sourceTitle} and ${edge.targetTitle}`} title="Remove relationship"><Icon name="trash" size={15}/></button>
      </article>)}</div> : <div className="graph-empty-state"><span className="graph-empty-orb"><Icon name="network" size={24}/></span><b>No explicit connections yet</b><p>Connect a task to a goal, a project to an outcome, or any two records that belong together.</p></div>}
      {graph.meta?.truncated && <p className="graph-context-note"><Icon name="info" size={14}/> The graph currently shows the 200 most recently updated records. Older records remain safely stored.</p>}
    </section>

    <div className="section-row"><div><span className="section-kicker">CONNECTED AREAS</span><h3>Your workspace map</h3></div><span className="count-pill">{groups.length} core areas</span></div>
    <div className="graph-area-grid">{groups.map(([name, type, tone]) => <button className="graph-area-card glass-card" key={type} onClick={() => onNavigate(name)}><span className={`area-icon ${tone}`}><Icon name={typeIcon(type)}/></span><span><b>{name}</b><small>{byType[type]?.length || 0} saved records</small></span><Icon name="arrow" size={15}/></button>)}</div>
  </div>;
}

function LifeTwinView({ items, byType, stats, completion }) {
  const domains = [ ['Goals & direction', byType.goal?.length || 0, 'target', 'violet'], ['Projects & work', byType.project?.length || 0, 'layers', 'blue'], ['Daily execution', byType.task?.length || 0, 'check-square', 'mint'], ['Habits & routines', byType.habit?.length || 0, 'repeat', 'amber'], ['Learning & growth', (byType.learning?.length || 0) + (byType.career?.length || 0), 'book', 'rose'], ['Wellbeing & life admin', (byType.wellness?.length || 0) + (byType.finance?.length || 0), 'orbit', 'cyan'] ];
  const max = Math.max(1, ...domains.map(domain => domain[1]));
  return <div className="view-stack"><section className="twin-hero glass-card"><div className="twin-copy"><span className="section-kicker">LIFETWIN · PERSONAL SNAPSHOT</span><h2>A clearer picture<br/>of <span>your current life.</span></h2><p>This snapshot reflects the information you have chosen to track in LifeOS. It is descriptive, not a judgement or an AI-generated assessment.</p><div className="twin-tags"><span><Icon name="shield" size={14}/> Your data, your control</span><span><Icon name="orbit" size={14}/> {items.length} records connected</span></div></div><div className="twin-visual"><div className="twin-aura aura-one"/><div className="twin-aura aura-two"/><div className="twin-person"><div className="twin-head"/><div className="twin-body"/><span className="twin-spark spark-a"/><span className="twin-spark spark-b"/></div><div className="twin-orbit twin-orbit-a"/><div className="twin-orbit twin-orbit-b"/></div></section><div className="twin-kpis"><div className="glass-card twin-kpi"><span>Total tracked</span><b>{stats.total}</b><small>Saved workspace records</small></div><div className="glass-card twin-kpi"><span>Completion</span><b>{completion}%</b><small>Of all tracked records</small></div><div className="glass-card twin-kpi"><span>Active areas</span><b>{domains.filter(domain => domain[1] > 0).length}</b><small>With at least one record</small></div></div><section className="glass-card domain-panel"><div className="panel-heading"><div><span className="section-kicker">DOMAIN ACTIVITY</span><h3>Where your attention is going</h3><p>Record counts by the area they belong to</p></div><span className="heading-icon"><Icon name="orbit"/></span></div><div className="domain-list">{domains.map(([label, count, icon, tone]) => <div className="domain-row" key={label}><span className={`domain-icon ${tone}`}><Icon name={icon} size={17}/></span><div className="domain-name"><b>{label}</b><div className="domain-track"><span className={`domain-fill ${tone}`} style={{ width: `${(count / max) * 100}%` }}/></div></div><strong>{count}</strong></div>)}</div><p className="data-note"><Icon name="info" size={14}/> Domain summaries are calculated from your saved workspace items. Areas without records may not be represented yet.</p></section></div>;
}

function LifePilotView({ derived, onStatus, onEdit, onCreate }) {
  const suggestions = derived.nextUp.slice(0, 5);
  return <div className="view-stack"><section className="pilot-hero glass-card"><div className="pilot-hero-copy"><span className="section-kicker">LIFEPILOT · NEXT STEP ENGINE</span><h2>Turn intention<br/>into <span>forward motion.</span></h2><p>A practical action queue based on your saved priorities, status and due dates. You remain in control of every change.</p><button className="button-primary" onClick={() => onCreate('task')}><Icon name="plus" size={16}/> Capture next action</button></div><div className="pilot-console"><span className="console-label"><i/> WORKSPACE SIGNAL</span><div className="console-orbit"><div className="console-core"><Icon name="compass" size={27}/></div><span className="console-node console-node-a"/><span className="console-node console-node-b"/><span className="console-node console-node-c"/></div><div className="console-footer"><span>Open items</span><b>{derived.activeItems.length}</b></div></div></section><div className="pilot-metrics"><div className="glass-card pilot-metric"><span className="metric-symbol rose"><Icon name="clock"/></span><b>{derived.overdue.length}</b><small>Past due</small></div><div className="glass-card pilot-metric"><span className="metric-symbol amber"><Icon name="zap"/></span><b>{derived.highPriority.length}</b><small>High priority</small></div><div className="glass-card pilot-metric"><span className="metric-symbol blue"><Icon name="calendar"/></span><b>{derived.dueSoon.length}</b><small>Due in 7 days</small></div></div><section className="glass-card pilot-queue"><div className="panel-heading"><div><span className="section-kicker">SUGGESTED FOCUS QUEUE</span><h3>Your next actionable items</h3><p>Sorted by priority, then nearest due date</p></div><span className="heading-icon amber"><Icon name="compass"/></span></div>{suggestions.length ? <div className="pilot-list">{suggestions.map((item, index) => <article className="pilot-item" key={item._id}><span className="pilot-step">{String(index + 1).padStart(2, '0')}</span><div className="pilot-item-copy"><b>{item.title}</b><small>{capitalize(item.type)} · {item.dueDate ? `Due ${formatDate(item.dueDate)}` : 'No due date'}</small><p>{item.description || 'Review this item and decide on the next concrete action.'}</p></div><span className={`priority-label priority-${item.priority || 'medium'}`}>{item.priority || 'medium'}</span><div className="pilot-item-actions"><button className="icon-button" onClick={() => onEdit(item)} aria-label="Edit item"><Icon name="edit" size={15}/></button>{item.status !== 'completed' && <button className="button-secondary" onClick={() => onStatus(item._id, 'completed')}>Complete</button>}</div></article>)}</div> : <EmptyState title="Your action queue is clear" text="Add a task or goal when you are ready to plan the next move." action="Add a task" onAction={() => onCreate('task')}/>}<div className="pilot-disclaimer"><Icon name="info" size={14}/> These suggestions are generated from existing item data and sorting rules, not from an AI prediction.</div></section></div>;
}

function LifeRadarView({ derived, onEdit, onStatus, onNavigate }) {
  const signals = [ { title: 'Past due', value: derived.overdue.length, tone: 'rose', icon: 'clock', description: 'Open items whose due date has passed', items: derived.overdue }, { title: 'Due soon', value: derived.dueSoon.length, tone: 'amber', icon: 'calendar', description: 'Items scheduled within the next 7 days', items: derived.dueSoon }, { title: 'High priority', value: derived.highPriority.length, tone: 'violet', icon: 'zap', description: 'Items marked high or urgent', items: derived.highPriority } ];
  const allSignalItems = [...new Map(signals.flatMap(signal => signal.items).map(item => [item._id, item])).values()].sort((a, b) => new Date(a.dueDate || 8640000000000000) - new Date(b.dueDate || 8640000000000000));
  return <div className="view-stack"><section className="radar-hero glass-card"><div className="radar-copy"><span className="section-kicker">LIFERADAR · EARLY SIGNALS</span><h2>Notice what needs<br/><span>your attention.</span></h2><p>A clear view of time-sensitive and high-priority records already in your workspace.</p></div><div className="radar-visual"><div className="radar-circle radar-circle-one"/><div className="radar-circle radar-circle-two"/><div className="radar-circle radar-circle-three"/><div className="radar-sweep"/><div className="radar-center"><Icon name="radar" size={27}/></div><span className="radar-blip blip-a"/><span className="radar-blip blip-b"/><span className="radar-blip blip-c"/></div></section><div className="radar-signals">{signals.map(signal => <article className={`glass-card signal-card signal-${signal.tone}`} key={signal.title}><span className="signal-icon"><Icon name={signal.icon} size={19}/></span><b>{signal.value}</b><h3>{signal.title}</h3><p>{signal.description}</p></article>)}</div><section className="glass-card radar-list-panel"><div className="panel-heading"><div><span className="section-kicker">SIGNAL DETAILS</span><h3>Items to review</h3><p>Unique items across the current signals</p></div><button className="text-link" onClick={() => onNavigate('Tasks')}>Open tasks <Icon name="arrow" size={14}/></button></div>{allSignalItems.length ? <div className="radar-items">{allSignalItems.map(item => <ItemCard key={item._id} item={item} compact onEdit={onEdit} onStatus={onStatus}/>)}</div> : <EmptyState title="All clear for now" text="No past-due, near-term or high-priority items were found in your saved workspace."/>}</section></div>;
}

