// components/ReturnsPanel.jsx — customer-facing returns on the order page:
// request a return, follow its status, message the team, cancel, or escalate a rejection.
import React, { useCallback, useEffect, useState } from 'react';
import { returnsApi, RETURN_REASONS, RETURN_STATUS } from '../api/returnsApi.js';
import { useToast } from '../context/ToastContext.jsx';

const TONE = { good: ['#e6f4ea', '#137333'], warn: ['#fef7e0', '#b06000'], bad: ['#fce8e6', '#c5221f'], neutral: ['#eef1f5', '#566'] };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const when = d => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const WHO = { customer: 'You', admin: 'Deemona', seller: 'Seller', system: 'Deemona' };

const box = { background: '#fff', border: '1px solid #D5D9D9', borderRadius: 8, padding: 20, marginBottom: 12 };
const h2 = { fontSize: 17, fontWeight: 700, color: '#0F1111', margin: '0 0 14px', paddingBottom: 10, borderBottom: '1px solid #eee' };
const btn = (primary) => ({ padding: '7px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
  background: primary ? 'linear-gradient(to bottom,#f7dfa5,#f0c14b)' : '#fff', border: primary ? '1px solid #a88734' : '1px solid #D5D9D9', color: primary ? '#111' : '#0F1111' });
const field = { width: '100%', padding: '8px 10px', border: '1px solid #bbb', borderRadius: 6, fontSize: 14, boxSizing: 'border-box', fontFamily: 'inherit' };

export const StatusPill = ({ status }) => {
  const s = RETURN_STATUS[status] || { label: status, tone: 'neutral' }; const c = TONE[s.tone];
  return <span style={{ background: c[0], color: c[1], padding: '2px 10px', borderRadius: 10, fontSize: 12, fontWeight: 700 }}>{s.label}</span>;
};

function Thread({ events }) {
  return (
    <div style={{ borderLeft: '2px solid #eee', margin: '10px 0 0 4px', paddingLeft: 14 }}>
      {events.map(e => (
        <div key={e.eventid} style={{ marginBottom: 10, fontSize: 13 }}>
          <div style={{ color: '#565959', fontSize: 12 }}>
            <b>{WHO[e.actortype]}</b> · {when(e.createdat)}{e.kind === 'status' && <> · <StatusPill status={e.status} /></>}
          </div>
          {e.message && <div style={{ color: '#0F1111', marginTop: 2, whiteSpace: 'pre-wrap' }}>{e.message}</div>}
        </div>
      ))}
    </div>
  );
}

function RequestCard({ r, onChanged }) {
  const { add: toast } = useToast();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(null);   // 'message' | 'escalate'

  const load = useCallback(() => returnsApi.detail(r.returnid).then(setDetail).catch(e => toast(e.message, 'error')), [r.returnid]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const run = async (fn, okMsg) => {
    setBusy(true);
    try { await fn(); toast(okMsg, 'success'); setText(''); setMode(null); await load(); onChanged(); }
    catch (e) { toast(e.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ border: '1px solid #e3e6e6', borderRadius: 8, padding: 14, marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <b>Return #{r.returnid}</b> <StatusPill status={r.status} />
          <div style={{ fontSize: 13, color: '#565959', marginTop: 4 }}>
            {RETURN_REASONS[r.reason]} · {r.items.map(i => `${i.name} × ${i.quantity}`).join(', ')}
          </div>
          {r.status === 'approved' && r.pickupstatus === 'scheduled' && <div style={{ fontSize: 13, color: '#0b57d0', marginTop: 4 }}>
            Pickup on {new Date(r.pickupdate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}{r.pickupslot ? ` (${r.pickupslot})` : ''}{r.pickupcarrier ? ` · ${r.pickupcarrier}` : ''}{r.pickuptracking ? ` · tracking ${r.pickuptracking}` : ''}. Please keep the item packed.</div>}
          {r.status === 'approved' && r.pickupstatus === 'picked_up' && <div style={{ fontSize: 13, color: '#137333', marginTop: 4 }}>Picked up. We will refund once it reaches us.</div>}
          {r.status === 'refunded' && <div style={{ fontSize: 13, color: '#137333', marginTop: 4 }}>Refunded {inr(r.refundamount)}{r.refundreference ? ` (ref ${r.refundreference})` : ''}</div>}
          {['rejected', 'rejected_final'].includes(r.status) && r.decisionnote && <div style={{ fontSize: 13, color: '#c5221f', marginTop: 4 }}>Reason: {r.decisionnote}</div>}
        </div>
        <button style={btn(false)} onClick={() => setOpen(o => !o)}>{open ? 'Hide details' : 'View details'}</button>
      </div>

      {open && (
        <div style={{ marginTop: 12 }}>
          {!detail ? <div style={{ color: '#565959' }}>Loading…</div> : <Thread events={detail.events} />}
          {r.status === 'approved' && r.pickupstatus !== 'picked_up' && <PickupAddress r={r} onChanged={() => { load(); onChanged(); }} />}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            {r.status !== 'cancelled' && <button style={btn(false)} onClick={() => setMode(mode === 'message' ? null : 'message')}>Send a message</button>}
            {r.status === 'rejected' && <button style={btn(false)} onClick={() => setMode(mode === 'escalate' ? null : 'escalate')}>Disagree? Escalate</button>}
            {['requested', 'approved'].includes(r.status) && <button style={btn(false)} disabled={busy} onClick={() => window.confirm('Cancel this return request?') && run(() => returnsApi.cancel(r.returnid), 'Return cancelled')}>Cancel request</button>}
          </div>
          {mode && (
            <div style={{ marginTop: 10 }}>
              <textarea rows={3} style={field} value={text} onChange={e => setText(e.target.value)} maxLength={2000}
                placeholder={mode === 'escalate' ? 'Tell us why you disagree with the decision (an admin will review it again)' : 'Write your message'} />
              <button style={{ ...btn(true), marginTop: 8 }} disabled={busy || !text.trim()}
                onClick={() => run(() => mode === 'escalate' ? returnsApi.escalate(r.returnid, text.trim()) : returnsApi.message(r.returnid, text.trim()),
                  mode === 'escalate' ? 'Escalated for review' : 'Message sent')}>
                {mode === 'escalate' ? 'Escalate' : 'Send'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NewRequest({ orderId, elig, onDone, onClose }) {
  const { add: toast } = useToast();
  const lines = elig.items.filter(i => i.eligible);
  const reasons = elig.orderStatus === 'shipped' ? ['not_received'] : Object.keys(RETURN_REASONS);
  const [picked, setPicked] = useState(lines.length === 1 ? [lines[0].orderitemid] : []);
  const [reason, setReason] = useState(reasons[0]);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const toggle = id => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const total = lines.filter(l => picked.includes(l.orderitemid)).reduce((s, l) => s + l.unitprice * l.quantity, 0);

  const submit = async () => {
    setBusy(true);
    try { await returnsApi.create({ orderId: Number(orderId), reason, description: description.trim() || undefined, items: picked }); toast('Return request sent', 'success'); onDone(); }
    catch (e) { toast(e.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ border: '1px solid #f0c14b', background: '#fffdf5', borderRadius: 8, padding: 16, marginBottom: 12 }}>
      <b>Which items?</b>
      {lines.map(l => (
        <label key={l.orderitemid} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0', fontSize: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={picked.includes(l.orderitemid)} onChange={() => toggle(l.orderitemid)} />
          <span style={{ flex: 1 }}>{l.name} × {l.quantity}</span><span>{inr(l.unitprice * l.quantity)}</span>
        </label>
      ))}
      <div style={{ margin: '12px 0 4px', fontWeight: 700 }}>Why?</div>
      <select style={field} value={reason} onChange={e => setReason(e.target.value)}>
        {reasons.map(k => <option key={k} value={k}>{RETURN_REASONS[k]}</option>)}
      </select>
      <textarea rows={3} style={{ ...field, marginTop: 8 }} value={description} onChange={e => setDescription(e.target.value)} maxLength={2000}
        placeholder={reason === 'other' ? 'Please describe the problem (required)' : 'Add details (optional). If the item is damaged, say what is wrong.'} />
      <div style={{ fontSize: 12, color: '#565959', margin: '8px 0' }}>
        Return window: {elig.windowDays} days from delivery{elig.windowEnds ? ` (until ${new Date(elig.windowEnds).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})` : ''}.
        You are asking about {inr(total)} of items; the refund (including your share of GST) is confirmed after review.
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button style={btn(true)} disabled={busy || !picked.length || (reason === 'other' && !description.trim())} onClick={submit}>{busy ? 'Sending…' : 'Submit request'}</button>
        <button style={btn(false)} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// The customer can correct where the courier should collect the item, until it has been picked up.
function PickupAddress({ r, onChanged }) {
  const { add: toast } = useToast();
  const [edit, setEdit] = useState(false);
  const [addr, setAddr] = useState(r.pickupaddress || '');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try { await returnsApi.pickupAddress(r.returnid, addr.trim()); toast('Pickup address updated', 'success'); setEdit(false); onChanged(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div style={{ marginTop: 10, fontSize: 13 }}>
      <div style={{ color: '#565959' }}>Pickup address: {r.pickupaddress || 'the delivery address of the order'}{!edit && <button style={{ ...btn(false), marginLeft: 8 }} onClick={() => setEdit(true)}>Change</button>}</div>
      {edit && <div style={{ marginTop: 6 }}>
        <textarea rows={2} style={field} value={addr} onChange={e => setAddr(e.target.value)} maxLength={500} placeholder="Full address with pincode" />
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}><button style={btn(true)} disabled={busy || addr.trim().length < 10} onClick={save}>Save address</button><button style={btn(false)} onClick={() => setEdit(false)}>Cancel</button></div>
      </div>}
    </div>
  );
}

export default function ReturnsPanel({ orderId, open, onOpenChange }) {
  const [reqs, setReqs] = useState(null);
  const [elig, setElig] = useState(null);

  const load = useCallback(async () => {
    const [r, e] = await Promise.all([returnsApi.mine(orderId).catch(() => []), returnsApi.eligibility(orderId).catch(() => null)]);
    setReqs(r); setElig(e);
  }, [orderId]);
  useEffect(() => { load(); }, [load]);

  if (!reqs) return null;
  const canNew = elig?.canRequest && elig.items.some(i => i.eligible);
  if (!reqs.length && !canNew) return null;

  return (
    <div id="returns-panel" style={box}>
      <h2 style={h2}>Returns &amp; refunds</h2>
      {open && canNew && <NewRequest orderId={orderId} elig={elig} onClose={() => onOpenChange(false)} onDone={() => { onOpenChange(false); load(); }} />}
      {reqs.map(r => <RequestCard key={r.returnid} r={r} onChanged={load} />)}
      {!open && canNew && <button style={btn(true)} onClick={() => onOpenChange(true)}>↩ Request a return</button>}
      {!canNew && elig?.why && !['refunded', 'returned', 'cancelled'].includes(elig.orderStatus) && <div style={{ fontSize: 13, color: '#565959' }}>{elig.why}</div>}
    </div>
  );
}
