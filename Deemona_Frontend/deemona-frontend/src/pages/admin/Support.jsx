// pages/admin/Support.jsx — customer complaints raised through Deemona AI. Read, reply (customer is emailed), add private notes, close.
import React, { useCallback, useEffect, useState } from 'react';
import { supportApi } from '../../api/opsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const card = { color: C.text, background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '14px 16px' };
const PRI = { urgent: [C.red, 'URGENT'], high: [C.amber, 'High'], normal: [C.muted, 'Normal'] };
const STATUS_LABEL = { open: 'Open', in_progress: 'In progress', waiting_customer: 'Waiting for customer', resolved: 'Resolved', closed: 'Closed' };
const URGENT_LABEL = { safety: 'Safety risk', fraud: 'Suspected fraud', unauthorized_payment: 'Unauthorised payment', account_compromise: 'Account hacked', money_not_received: 'Money taken, no order', harassment: 'Harassment', legal: 'Legal / police' };
const when = d => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '–';
const Chip = ({ c, children }) => <span style={{ color: c, border: `1px solid ${c}66`, background: c + '1f', padding: '2px 9px', borderRadius: 10, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>;
const btn = (primary, disabled) => ({ background: primary ? C.blue : 'transparent', color: primary ? '#fff' : C.text, border: `1px solid ${primary ? C.blue : C.border}`, borderRadius: 8, padding: '7px 13px', fontSize: 13, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 });
const AUTHOR = { customer: ['Customer', C.blue], admin: ['Deemona team', C.green], ai: ['Deemona AI', C.muted], system: ['System', C.muted] };

function Thread({ id, onChanged, close }) {
  const { add: toast } = useToast();
  const [d, setD] = useState(null); const [text, setText] = useState(''); const [internal, setInternal] = useState(false); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setD(await supportApi.get(id)); } catch (e) { toast(e.message, 'error'); } }, [id]);
  useEffect(() => { setD(null); load(); }, [load]);
  if (!d) return <div style={{ ...card, color: C.muted }}>Loading…</div>;
  const t = d.ticket;
  const send = async () => {
    if (!text.trim() || busy) return; setBusy(true);
    try { const r = await supportApi.reply(id, text.trim(), internal); toast(r.message, r.emailed === false && !internal ? 'error' : 'success'); setText(''); await load(); onChanged(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const patch = async body => { try { await supportApi.update(id, body); await load(); onChanged(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16, color: C.text }}>{t.ref} · {t.subject}</div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
            {t.customerName ? `${t.customerName} · ` : ''}{t.contactEmail || 'no email'}{t.verified ? '' : ' (guest, not verified)'} · {t.category.replace('_', ' ')} · raised {when(t.createdAt)}
            {t.orderId ? ` · order #${t.orderId}` : ''}
          </div>
        </div>
        <button style={btn()} onClick={close}>Close ✕</button>
      </div>
      <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip c={PRI[t.priority][0]}>{PRI[t.priority][1]}</Chip>
        {t.urgentReason && <Chip c={C.red}>{URGENT_LABEL[t.urgentReason] || t.urgentReason}</Chip>}
        {t.source === 'ai_auto' && <Chip c={C.amber}>Auto-flagged: please confirm</Chip>}
        <select aria-label="Status" value={t.status} onChange={e => patch({ status: e.target.value })} style={{ background: C.input, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 8px' }}>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Priority" value={t.priority} onChange={e => patch({ priority: e.target.value })} style={{ background: C.input, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 8px' }}>
          {Object.keys(PRI).map(k => <option key={k} value={k}>{PRI[k][1]}</option>)}
        </select>
      </div>
      {d.order && <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>Order #{d.order.orderid}: {d.order.status}, payment {d.order.paymentstatus} ({d.order.paymentmethod}), ₹{Number(d.order.totalamount).toLocaleString('en-IN')}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto', margin: '8px 0' }}>
        {d.messages.map(m => {
          const [name, col] = AUTHOR[m.author] || ['', C.muted];
          return <div key={m.id} style={{ background: m.internal ? '#2a2540' : C.input, border: `1px solid ${C.border}`, borderRadius: 10, padding: '8px 11px' }}>
            <div style={{ fontSize: 12, color: col, fontWeight: 700 }}>{name}{m.internal ? ' · private note' : ''} <span style={{ color: C.muted, fontWeight: 400 }}>· {when(m.at)}</span></div>
            <div style={{ fontSize: 13.5, whiteSpace: 'pre-wrap', marginTop: 3, color: C.text }}>{m.body}</div>
          </div>;
        })}
      </div>
      <textarea aria-label="Reply" value={text} onChange={e => setText(e.target.value)} rows={3} maxLength={4000} placeholder={internal ? 'Private note (the customer will not see it)' : 'Reply to the customer (they will be emailed)'}
        style={{ width: '100%', boxSizing: 'border-box', background: C.input, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 9, fontSize: 14 }} />
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8 }}>
        <button style={btn(true, busy || !text.trim())} disabled={busy || !text.trim()} onClick={send}>{internal ? 'Save note' : 'Send reply'}</button>
        <label style={{ fontSize: 13, color: C.muted }}><input type="checkbox" checked={internal} onChange={e => setInternal(e.target.checked)} /> Private note only</label>
      </div>
    </div>
  );
}

export default function Support() {
  const { add: toast } = useToast();
  const [data, setData] = useState(null); const [status, setStatus] = useState('active'); const [priority, setPriority] = useState(''); const [q, setQ] = useState(''); const [sel, setSel] = useState(null);
  const load = useCallback(async () => { try { setData(await supportApi.list({ status, priority: priority || undefined, q: q || undefined })); } catch (e) { toast(e.message, 'error'); } }, [status, priority, q]);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const c = data?.counts;
  const sel_ = { background: C.input, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 9px' };
  return (
    <div style={{ color: C.text }}>
      <h1 style={{ fontSize: 22, margin: '0 0 4px', color: C.text }}>Customer support</h1>
      <div style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Complaints and urgent reports raised through Deemona AI. We promise customers a first reply within 48 hours.</div>
      {c && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        {[['Active', c.active, C.text], ['Urgent', c.urgent, c.urgent ? C.red : C.text], ['Over 48 h, no reply', c.overdue, c.overdue ? C.amber : C.text], ['Resolved', c.resolved, C.green]].map(([l, v, col]) =>
          <div key={l} style={{ ...card, flex: '1 1 140px' }}><div style={{ fontSize: 12, color: C.muted }}>{l}</div><div style={{ fontSize: 22, fontWeight: 700, color: col }}>{v}</div></div>)}
      </div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <select aria-label="Filter by status" style={sel_} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="active">Active</option><option value="all">All</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Filter by priority" style={sel_} value={priority} onChange={e => setPriority(e.target.value)}>
          <option value="">Any priority</option><option value="urgent">Urgent</option><option value="high">High</option><option value="normal">Normal</option>
        </select>
        <input aria-label="Search tickets" style={{ ...sel_, flex: '1 1 200px' }} placeholder="Search reference, email or text" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: sel ? 'minmax(260px,1fr) minmax(320px,1.4fr)' : '1fr', gap: 14, alignItems: 'start' }}>
        <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
          {!data ? <div style={{ padding: 16, color: C.muted }}>Loading…</div> : data.tickets.length === 0 ? <div style={{ padding: 16, color: C.muted }}>No tickets here.</div> :
            data.tickets.map(t => (
              <button key={t.id} onClick={() => setSel(t.id)} style={{ display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer', background: sel === t.id ? '#232c47' : 'transparent', color: C.text, border: 0, borderBottom: `1px solid ${C.border}`, padding: '11px 14px' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong>{t.ref}</strong><Chip c={PRI[t.priority][0]}>{PRI[t.priority][1]}</Chip>
                  <span style={{ fontSize: 12, color: C.muted }}>{STATUS_LABEL[t.status]}{t.teamReplied ? ' · replied' : ''}</span>
                </div>
                <div style={{ fontSize: 14, marginTop: 3 }}>{t.subject}</div>
                <div style={{ fontSize: 12, color: C.muted }}>{t.contactEmail || '–'} · {when(t.createdAt)}</div>
              </button>))}
        </div>
        {sel && <Thread id={sel} onChanged={load} close={() => setSel(null)} />}
      </div>
    </div>
  );
}
