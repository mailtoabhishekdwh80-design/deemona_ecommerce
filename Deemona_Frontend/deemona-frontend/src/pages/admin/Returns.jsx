// pages/admin/Returns.jsx — review return requests and disputes, approve / reject, mark received, record the refund.
// Reads /api/returns/admin/*. Refunds are RECORDED here; the money is paid through the original payment channel.
import React, { useCallback, useEffect, useState } from 'react';
import { returnsApi, RETURN_REASONS, RETURN_STATUS } from '../../api/returnsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299',
  blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const when = d => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const TONE = { good: C.green, warn: C.amber, bad: C.red, neutral: C.muted };
const WHO = { customer: 'Customer', admin: 'Admin', seller: 'Seller', system: 'System' };

const Pill = ({ status }) => {
  const s = RETURN_STATUS[status] || { label: status, tone: 'neutral' };
  return <span style={{ color: TONE[s.tone], border: `1px solid ${TONE[s.tone]}66`, background: TONE[s.tone] + '1f', padding: '2px 9px', borderRadius: 10, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{s.label}</span>;
};
const Btn = ({ children, onClick, disabled, kind }) => {
  const col = kind === 'danger' ? C.red : kind === 'primary' ? C.blue : C.text;
  return <button disabled={disabled} onClick={onClick} style={{ background: kind === 'primary' ? C.blue + '33' : 'transparent', color: col, border: `1px solid ${kind ? col : C.border}`,
    borderRadius: 8, padding: '7px 13px', fontSize: 13, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>;
};
const input = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', color: C.text, fontSize: 13, width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' };

function Detail({ id, onClose, onChanged }) {
  const { add: toast } = useToast();
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const [viaGw, setViaGw] = useState(true);
  const [restock, setRestock] = useState(true);
  const [msg, setMsg] = useState('');
  const [pk, setPk] = useState({ date: '', slot: '', carrier: '', tracking: '', address: '' });

  const load = useCallback(async () => {
    const x = await returnsApi.adminDetail(id).catch(e => { toast(e.message, 'error'); return null; });
    if (x) { setD(x); setAmount(String(x.money?.suggested ?? '')); }
  }, [id]);
  useEffect(() => { setD(null); setNote(''); setRef(''); setMsg(''); load(); }, [load]);

  const run = async (fn, ok) => {
    setBusy(true);
    try { const r = await fn(); toast(ok, 'success'); setNote(''); await load(); onChanged(); return r; }
    catch (e) { toast(e.message, 'error'); }
    finally { setBusy(false); }
  };

  if (!d) return <Shell onClose={onClose}><div style={{ color: C.muted }}>Loading…</div></Shell>;
  const decidable = ['requested', 'disputed'].includes(d.status);
  const m = d.money || {};

  return (
    <Shell onClose={onClose} title={`Return #${d.returnid} · Order #${d.orderid}`} right={<Pill status={d.status} />}>
      <div style={{ color: C.muted, fontSize: 13, marginBottom: 12 }}>
        {d.firstname} {d.lastname} · {d.email}{d.phonenumber ? ` · ${d.phonenumber}` : ''} · {d.paymentmethod?.toUpperCase()} · requested {when(d.createdat)}
      </div>
      <div style={{ marginBottom: 12 }}><b>{RETURN_REASONS[d.reason]}</b>{d.description && <div style={{ color: C.text, marginTop: 4, whiteSpace: 'pre-wrap' }}>{d.description}</div>}</div>

      <Section title="Items">
        {d.items.map(i => <div key={i.orderitemid} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 0' }}>
          <span>{i.name} × {i.quantity} <span style={{ color: C.muted }}>· sold by {i.seller}</span></span><span>{inr(i.itemamount)}</span></div>)}
        <div style={{ color: C.muted, fontSize: 12, marginTop: 6, lineHeight: 1.6 }}>
          Items {inr(m.items)} + GST {inr(m.tax)} − discount {inr(m.discount)} = <b style={{ color: C.text }}>{inr(m.suggested)}</b> suggested refund.
          You may lower it, or add up to the order's shipping charge ({inr(m.shipping)}); the maximum is {inr(m.max)}.
        </div>
      </Section>

      <Section title="Timeline">
        {d.events.map(e => <div key={e.eventid} style={{ marginBottom: 8, fontSize: 13 }}>
          <div style={{ color: C.muted, fontSize: 12 }}><b style={{ color: C.text }}>{WHO[e.actortype]}</b> · {when(e.createdat)}{e.kind === 'status' && <> · <Pill status={e.status} /></>}</div>
          {e.message && <div style={{ whiteSpace: 'pre-wrap', marginTop: 2 }}>{e.message}</div>}
        </div>)}
        {d.status !== 'cancelled' && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input style={input} placeholder="Message (visible to the customer and the seller)" value={msg} onChange={e => setMsg(e.target.value)} maxLength={2000} />
          <Btn disabled={busy || !msg.trim()} onClick={async () => { await run(() => returnsApi.adminMessage(d.returnid, msg.trim()), 'Message sent'); setMsg(''); }}>Send</Btn>
        </div>}
      </Section>

      {decidable && <Section title={d.status === 'disputed' ? 'Customer escalated: make the final decision' : 'Decision'}>
        <textarea rows={2} style={input} placeholder="Note to the customer (required when rejecting)" value={note} onChange={e => setNote(e.target.value)} maxLength={2000} />
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Btn kind="primary" disabled={busy} onClick={() => run(() => returnsApi.decide(d.returnid, 'approve', note.trim()), 'Approved')}>Approve return</Btn>
          <Btn kind="danger" disabled={busy || !note.trim()} onClick={() => window.confirm(d.status === 'disputed' ? 'This rejection is final. Continue?' : 'Reject this request?') && run(() => returnsApi.decide(d.returnid, 'reject', note.trim()), 'Rejected')}>
            {d.status === 'disputed' ? 'Reject (final)' : 'Reject'}</Btn>
        </div>
      </Section>}

      {d.status === 'approved' && <Section title="Pickup">
        {d.pickupstatus && d.pickupstatus !== 'none' && <div style={{ fontSize: 13, marginBottom: 10, lineHeight: 1.6 }}>
          <b style={{ color: d.pickupstatus === 'picked_up' ? C.green : d.pickupstatus === 'failed' ? C.red : C.amber }}>{{ scheduled: 'Scheduled', picked_up: 'Picked up', failed: 'Last attempt failed', cancelled: 'Cancelled' }[d.pickupstatus]}</b>
          {d.pickupdate && <> · {new Date(d.pickupdate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}{d.pickupslot ? ` (${d.pickupslot})` : ''}</>}
          {d.pickupcarrier && <> · {d.pickupcarrier}</>}{d.pickuptracking && <> · tracking {d.pickuptracking}</>}
          {d.pickupattempts > 0 && <> · {d.pickupattempts} failed attempt{d.pickupattempts > 1 ? 's' : ''}</>}
          {d.pickupaddress && <div style={{ color: C.muted }}>From: {d.pickupaddress}</div>}
          {d.pickupattempts >= 3 && d.pickupstatus === 'failed' && <div style={{ color: C.amber }}>Several attempts failed. Consider asking the customer to send the item themselves.</div>}
        </div>}
        {d.pickupstatus === 'scheduled' && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <Btn kind="primary" disabled={busy} onClick={() => run(() => returnsApi.pickupStatus(d.returnid, 'picked_up'), 'Marked as picked up')}>Picked up</Btn>
          <Btn disabled={busy} onClick={() => { const n = window.prompt('Why did the pickup fail?'); if (n && n.trim()) run(() => returnsApi.pickupStatus(d.returnid, 'failed', n.trim()), 'Attempt recorded'); }}>Attempt failed</Btn>
          <Btn kind="danger" disabled={busy} onClick={() => window.confirm('Cancel this pickup?') && run(() => returnsApi.pickupStatus(d.returnid, 'cancelled', 'Cancelled by admin'), 'Pickup cancelled')}>Cancel pickup</Btn>
        </div>}
        {d.pickupstatus !== 'picked_up' && <>
          <div style={{ color: C.muted, fontSize: 12, marginBottom: 8 }}>Book the pickup with your courier first, then record it here. The customer sees the date and tracking number.</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input style={{ ...input, width: 150 }} type="date" min={new Date().toISOString().slice(0, 10)} value={pk.date} onChange={e => setPk({ ...pk, date: e.target.value })} aria-label="Pickup date" />
            <input style={{ ...input, width: 130 }} placeholder="Slot (10am–1pm)" value={pk.slot} onChange={e => setPk({ ...pk, slot: e.target.value })} maxLength={40} />
            <input style={{ ...input, width: 140 }} placeholder="Courier" value={pk.carrier} onChange={e => setPk({ ...pk, carrier: e.target.value })} maxLength={100} />
            <input style={{ ...input, width: 150 }} placeholder="Tracking no." value={pk.tracking} onChange={e => setPk({ ...pk, tracking: e.target.value })} maxLength={100} />
          </div>
          <input style={{ ...input, marginTop: 8 }} placeholder="Pickup address (leave empty to use the order's address)" value={pk.address} onChange={e => setPk({ ...pk, address: e.target.value })} maxLength={500} />
          <div style={{ marginTop: 8 }}><Btn kind="primary" disabled={busy || !pk.date} onClick={() => run(() => returnsApi.schedulePickup(d.returnid, { date: pk.date, slot: pk.slot || undefined, carrier: pk.carrier || undefined, tracking: pk.tracking || undefined, address: pk.address || undefined }), d.pickupstatus === 'scheduled' ? 'Pickup rescheduled' : 'Pickup scheduled')}>
            {d.pickupstatus === 'scheduled' ? 'Reschedule pickup' : 'Schedule pickup'}</Btn></div>
        </>}
      </Section>}

      {(d.status === 'approved' || (d.status === 'refunded' && !d.events.some(e => e.status === 'received'))) && <Section title="Goods back with us?">
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, fontSize: 13 }}>
          <input type="checkbox" checked={restock} onChange={e => setRestock(e.target.checked)} /> Put the items back in stock (tick only if they are resellable)</label>
        <Btn disabled={busy} onClick={() => run(() => returnsApi.receive(d.returnid, restock), restock ? 'Received and restocked' : 'Received')}>Mark as received</Btn>
        <span style={{ color: C.muted, fontSize: 12, marginLeft: 10 }}>Optional: you can also refund straight away, e.g. for items not received.</span>
      </Section>}

      {['approved', 'received'].includes(d.status) && <Section title={d.paidonline ? 'Refund the customer' : 'Record the refund'}>
        {d.paidonline && <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 8 }}>
          <input type="checkbox" checked={viaGw} onChange={e => setViaGw(e.target.checked)} /> Send the money back through the payment gateway (recommended)</label>}
        <div style={{ color: C.muted, fontSize: 12, marginBottom: 8 }}>{d.paidonline && viaGw
          ? 'The refund goes to the customer\'s original payment method now. It usually reaches them in 3 to 5 working days. Safe to press once; pressing again will not pay twice.'
          : 'Pay the customer through the original payment channel first (UPI / bank / gateway dashboard), then record it here. Nothing is paid out by this button.'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...input, width: 140 }} type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} aria-label="Refund amount" />
          {!(d.paidonline && viaGw) && <input style={{ ...input, flex: 1, minWidth: 180 }} placeholder="Refund reference (UPI / bank / gateway ID)" value={ref} onChange={e => setRef(e.target.value)} maxLength={100} />}
          <Btn kind="primary" disabled={busy || (!(d.paidonline && viaGw) && !ref.trim()) || amount === '' || !(Number(amount) > 0 || !(d.paidonline && viaGw))}
            onClick={() => window.confirm(d.paidonline && viaGw ? `Send ${inr(amount)} back to the customer through the payment gateway? This cannot be undone. It also marks the items as returned and reverses the seller's earnings for them.` : `Record a refund of ${inr(amount)}? This marks the items as returned and reverses the seller's earnings for them.`) &&
            run(async () => { const r = await returnsApi.refund(d.returnid, Number(amount), ref.trim(), undefined, d.paidonline && viaGw); if (r?.clawback?.length) toast('Seller was already paid for these items. See the timeline for the amount to recover.', 'error'); return r; }, d.paidonline && viaGw ? 'Refund sent' : 'Refund recorded')}>{d.paidonline && viaGw ? 'Send refund' : 'Record refund'}</Btn>
        </div>
      </Section>}

      {d.status === 'refunded' && <div style={{ color: C.green, fontSize: 13 }}>Refunded {inr(d.refundamount)} · ref {d.refundreference} · {when(d.refundedat)}</div>}
    </Shell>
  );
}

const Section = ({ title, children }) => (
  <div style={{ borderTop: `1px solid ${C.border}`, padding: '12px 0' }}>
    <div style={{ color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: .6, fontWeight: 700, marginBottom: 8 }}>{title}</div>{children}</div>);

const Shell = ({ title, right, onClose, children }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', zIndex: 9999, display: 'flex', justifyContent: 'flex-end' }} onClick={onClose}>
    <div onClick={e => e.stopPropagation()} style={{ background: '#141b2d', width: 'min(620px,100%)', height: '100%', overflowY: 'auto', padding: 22, borderLeft: `1px solid ${C.border}`, color: C.text }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <div style={{ fontSize: 18, fontWeight: 800 }}>{title}</div><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{right}<Btn onClick={onClose}>Close</Btn></div></div>
      {children}
    </div>
  </div>);

export default function AdminReturns() {
  const { add: toast } = useToast();
  const [status, setStatus] = useState('open');
  const [data, setData] = useState(null);
  const [sel, setSel] = useState(null);

  const load = useCallback(async () => {
    try { setData(await returnsApi.adminList(status)); } catch (e) { toast(e.message, 'error'); }
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const counts = data?.counts || {};
  const open = (counts.requested || 0) + (counts.disputed || 0);
  const tabs = [['open', `Needs review${open ? ` (${open})` : ''}`], ['approved', 'Approved'], ['received', 'Received'], ['refunded', 'Refunded'], ['rejected', 'Rejected'], ['rejected_final', 'Rejected (final)'], ['cancelled', 'Cancelled'], ['all', 'All']];

  return (
    <div className="page-enter" style={{ color: C.text }}>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>Returns &amp; disputes</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '2px 0 18px' }}>Approve or reject return requests, handle escalations, and record refunds.</p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {tabs.map(([k, l]) => <button key={k} onClick={() => setStatus(k)} style={{ padding: '7px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer',
          background: status === k ? C.blue + '33' : 'transparent', color: status === k ? C.blue : C.text, border: `1px solid ${status === k ? C.blue : C.border}` }}>{l}</button>)}
      </div>
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '8px 16px' }}>
        {!data ? <div style={{ padding: 16, color: C.muted }}>Loading…</div> : !data.rows.length ? <div style={{ padding: 16, color: C.muted }}>Nothing here.</div> : (
          <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr>{['Return', 'Order', 'Customer', 'Reason', 'Items', 'Sold by', 'Value', 'Status', 'Requested'].map(h => <th key={h} style={{ textAlign: 'left', padding: '10px 8px', color: C.muted, fontSize: 11, textTransform: 'uppercase', borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap' }}>{h}</th>)}</tr></thead>
            <tbody>{data.rows.map(r => (
              <tr key={r.returnid} onClick={() => setSel(r.returnid)} style={{ cursor: 'pointer' }}>
                {[`#${r.returnid}`, `#${r.orderid}`, `${r.firstname} ${r.lastname}`, RETURN_REASONS[r.reason], r.itemcount, r.sellers, inr(r.itemtotal), <Pill status={r.status} />, when(r.createdat)]
                  .map((v, i) => <td key={i} style={{ padding: '10px 8px', borderBottom: `1px solid ${C.border}`, whiteSpace: i === 4 || i === 6 ? 'nowrap' : undefined }}>{v}</td>)}
              </tr>))}</tbody></table></div>)}
      </div>
      {sel && <Detail id={sel} onClose={() => setSel(null)} onChanged={load} />}
    </div>
  );
}
