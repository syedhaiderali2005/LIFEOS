'use client';
import { useCallback, useEffect, useState } from 'react';

function getErrorMessage(error) {
  if (error?.name === 'AbortError') return 'The request timed out. Your message is still in the composer; retry when ready.';
  if (error?.message === 'Failed to fetch' || error?.name === 'TypeError') {
    return 'LifeOS could not reach its API. Check that the backend is running on port 5000, then retry.';
  }
  return error?.message || 'Something went wrong. Please try again.';
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

export default function AIAssistant({ request }) {
  const [conversations, setConversations] = useState([]);
  const [conversation, setConversation] = useState(null);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadConversations = useCallback(async () => {
    const data = await request('/ai/conversations');
    setConversations(data.conversations || []);
    return data.conversations || [];
  }, [request]);

  const loadStatus = useCallback(async () => {
    const data = await request('/ai/status');
    setStatus(data);
    return data;
  }, [request]);

  const refreshAssistant = useCallback(async () => {
    setError('');
    try {
      await Promise.all([loadConversations(), loadStatus()]);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [loadConversations, loadStatus]);

  useEffect(() => {
    let alive = true;
    Promise.all([loadConversations(), loadStatus()]).catch((e) => {
      if (alive) setError(getErrorMessage(e));
    });
    return () => { alive = false; };
  }, [loadConversations, loadStatus]);

  async function openConversation(id) {
    if (!id || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await request(`/ai/conversations/${id}`);
      setConversation(data.conversation);
      setMessage('');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function newConversation() {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await request('/ai/conversations', { method: 'POST', body: JSON.stringify({}) });
      setConversation(data.conversation);
      setMessage('');
      await loadConversations();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function deleteConversation(item) {
    const id = item?._id || item?.id;
    if (!id || busy || deletingId) return;
    const title = item.title || 'this conversation';
    if (!window.confirm(`Delete "${title}" and all its messages? This cannot be undone.`)) return;

    setDeletingId(id);
    setError('');
    setNotice('');
    try {
      await request(`/ai/conversations/${id}`, { method: 'DELETE' });
      setConversations((current) => current.filter((entry) => (entry._id || entry.id) !== id));
      if ((conversation?.id || conversation?._id) === id) {
        setConversation(null);
        setMessage('');
      }
      setNotice('Conversation deleted.');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setDeletingId('');
    }
  }

  async function sendMessage(event) {
    event?.preventDefault?.();
    const content = message.trim();
    const id = conversation?.id || conversation?._id;
    if (!content || !id || busy || !status?.enabled) return;

    setBusy(true);
    setError('');
    setNotice('');
    const optimisticId = `local-${Date.now()}`;
    setConversation((current) => current ? {
      ...current,
      messages: [...(current.messages || []), { role: 'user', content, _id: optimisticId }]
    } : current);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 70000);
    try {
      const data = await request(`/ai/conversations/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content }),
        signal: controller.signal
      });
      if (!data?.conversation) throw new Error('AI returned an incomplete response. Refresh the conversation and try again.');
      setConversation(data.conversation);
      setMessage('');
      await loadConversations();
    } catch (e) {
      setConversation((current) => current ? {
        ...current,
        messages: (current.messages || []).filter((entry) => entry._id !== optimisticId)
      } : current);
      setError(getErrorMessage(e));
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }

  async function decideProposal(proposalId, decision) {
    if (!conversation || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const id = conversation.id || conversation._id;
      await request(`/ai/conversations/${id}/proposals/${proposalId}/${decision}`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      const latest = await request(`/ai/conversations/${id}`);
      setConversation(latest.conversation);
      await loadConversations();
      setNotice(decision === 'approve' ? 'Proposed action approved and added to your workspace.' : 'Proposed action rejected.');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const messages = conversation?.messages || [];
  const proposals = conversation?.proposals || [];
  const selectedId = conversation?.id || conversation?._id;
  const providerLabel = status?.provider === 'gemini' ? 'Google Gemini' : status?.provider || 'AI provider';

  return <div className="ai-workspace">
    <aside className="ai-history panel">
      <div className="ai-history-head">
        <div><h2>Conversations</h2><p className="muted">Your saved AI sessions</p></div>
        <button type="button" onClick={newConversation} disabled={busy}>＋ New</button>
      </div>
      <div className="ai-conversation-list">
        {conversations.length === 0 ? <p className="ai-empty">No conversations yet. Start a new chat.</p> : conversations.map((item) => {
          const itemId = item._id || item.id;
          return <div className={`ai-conversation-row ${selectedId === itemId ? 'selected' : ''}`} key={itemId}>
            <button type="button" className="ai-conversation-open" onClick={() => openConversation(itemId)} disabled={busy || Boolean(deletingId)}>
              <b>{item.title || 'New conversation'}</b>
              <small>{formatDate(item.updatedAt)}</small>
            </button>
            <button
              type="button"
              className="ai-delete-chat"
              aria-label={`Delete ${item.title || 'conversation'}`}
              title="Delete conversation"
              onClick={() => deleteConversation(item)}
              disabled={busy || Boolean(deletingId)}
            >{deletingId === itemId ? '…' : '×'}</button>
          </div>;
        })}
      </div>
      <div className="ai-history-foot">Chats are private to your LifeOS account.</div>
    </aside>

    <section className="ai-chat panel">
      <div className="ai-chat-head">
        <div><h2>LifeOS AI Assistant</h2><p className="muted">Think things through, explore options and propose actions.</p></div>
        <span className={`ai-status ${status?.enabled ? 'online' : 'offline'}`}>
          <span className="ai-status-dot" />
          {!status ? 'Checking configuration…' : status.enabled ? `${providerLabel} configured` : 'Provider not configured'}
        </span>
      </div>

      {error && <div className="ai-feedback error" role="alert"><span>{error}</span><button type="button" className="ai-feedback-action" onClick={() => { setError(''); if (message.trim()) sendMessage(); else refreshAssistant(); }}>Retry</button></div>}
      {notice && <div className="ai-feedback success" role="status">{notice}</div>}

      {!conversation ? <div className="ai-welcome">
        <div className="ai-orb">✦</div>
        <h3>Your personal planning assistant</h3>
        <p>Ask in English, Urdu or Roman Urdu. LifeOS can use your workspace context and suggest actions for your approval.</p>
        <button type="button" onClick={newConversation} disabled={busy}>Start a conversation</button>
      </div> : <>
        <div className="ai-messages" aria-live="polite">
          {messages.length === 0 ? <div className="ai-empty">Ask a question or describe what you want to plan.</div> : messages.map((item, index) =>
            <article className={`ai-message ${item.role}`} key={item._id || `${item.role}-${item.createdAt || index}`}>
              <small>{item.role === 'assistant' ? 'LIFEOS AI' : 'YOU'}</small>
              <p>{item.content}</p>
            </article>
          )}
          {busy && <div className="ai-thinking"><span className="ai-thinking-pulse" /> LifeOS is thinking…</div>}
        </div>

        {proposals.length > 0 && <section className="ai-proposals">
          <h3>Proposed actions</h3>
          {proposals.map((proposal) => <article className="ai-proposal" key={proposal._id}>
            <div><b>{proposal.title}</b><small>{proposal.type} · {proposal.priority} · {proposal.status}</small>{proposal.description && <p>{proposal.description}</p>}</div>
            {proposal.status === 'pending' && <div className="ai-proposal-actions">
              <button type="button" disabled={busy} onClick={() => decideProposal(proposal._id, 'approve')}>Approve</button>
              <button type="button" className="secondary" disabled={busy} onClick={() => decideProposal(proposal._id, 'reject')}>Reject</button>
            </div>}
          </article>)}
        </section>}

        <form className="ai-composer" onSubmit={sendMessage}>
          <textarea
            rows="3"
            maxLength="12000"
            placeholder="Ask LifeOS… (English / Urdu / Roman Urdu)"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                sendMessage();
              }
            }}
            disabled={busy || !status?.enabled}
            aria-label="Message LifeOS AI"
          />
          <button type="submit" disabled={busy || !status?.enabled || !message.trim()}>{busy ? 'Thinking…' : 'Send message'} <span aria-hidden="true">➤</span></button>
        </form>
        <p className="ai-composer-hint">Enter to send · Shift + Enter for a new line · AI actions always require your approval.</p>
      </>}
    </section>
  </div>;
}
