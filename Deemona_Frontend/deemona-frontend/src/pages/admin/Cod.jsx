// pages/admin/Cod.jsx — cash-on-delivery reconciliation: what the couriers hold, what they have paid us, what does not add up.
import React, { useCallback, useEffect, useState } from 'react';
import { codApi } from '../../api/opsApi.js';
import { openBlob } from '../../api/sellerApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const day = d => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '';
const Btn = ({ children, onClick, disabled, kind }) => { const col = kind === 'danger' ? C.red : kind === 'primary' ? C.blue : C.text;
  return <button disabled={disabled} onClick={onClick} style={{ background: kind ? col + '26' : 'transparent', color: col, border: `1px solid ${kind ? col : C.border}`, borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>; };
const input = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', color: C.text, fontSize: 13, boxSizing: 'border-box', fontFamily: 'inherit' };
const Stat = ({ label, value, sub, color }) => <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '14px 16px', flex: '1 1 190px' }}>
  <div style={{ color: C.muted, fontSize: 12 }}>{label}</div><div style={{ fontSize: 22, fontWeight: 700, color: color || C.text, marginTop: 2 }}>{value}</div>{sub && <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{sub}</div>}</div>;

const REASONS = [['courier_deduction', 'Courier deducted a charge'], ['weight_discrepancy', 'Weight discrepancy'], ['lost_or_damaged_in_transit', 'Lost or damaged in transit'], ['fee_difference', 'Fee difference'], ['rounding', 'Rounding'], ['courier_overpaid', 'Courier paid too much'], ['duplicate_payment', 'Duplicate payment'], ['other', 'Other (explain in the note)']];
const EVIDENCE_OVER = 500;   // the server enforces the real limit; this only decides when to show "required"

// Records WHY a courier payout differs from what was expected. Small differences are settled at once; large ones wait for a second finance admin.
function ResolveModal({ pay, onClose, onDone }) {
  const { add: toast } = useToast();
  const [reason, setReason] = useState(''); const [note, setNote] = useState(''); const [file, setFile] = useState(null); const [busy, setBusy] = useState(false);
  const diff = Math.abs(Number(pay.variance));
  const needEvidence = diff > EVIDENCE_OVER;
  const minNote = reason === 'other' ? 20 : 10;
  const ok = reason && note.trim().length >= minNote && (!needEvidence || file);
  const submit = async () => {
    setBusy(true);
    try {
      let evidenceFileId;
      if (file) evidenceFileId = (await codApi.uploadEvidence(file)).fileId;
      const r = await codApi.resolve(pay.remittanceid, { reasonCode: reason, note: note.trim(), evidenceFileId });
      toast(r?.message || 'Saved', 'success'); onDone();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, width: 460, maxWidth: '100%', color: C.text }}>
        <div style={{ fontWeight: 700, fontSize: 16 }}>Resolve payout {pay.reference}</div>
        <div style={{ color: C.muted, fontSize: 13, margin: '4px 0 14px' }}>{pay.carrier} paid {inr(pay.amountreceived)} against {inr(pay.expectedamount)} expected: <b style={{ color: C.red }}>{Number(pay.variance) < 0 ? 'short by' : 'over by'} {inr(diff)}</b>. This is written off as the reason below and recorded in the audit log.</div>
        <label style={{ fontSize: 12, color: C.muted }}>Reason</label>
        <select style={{ ...input, width: '100%', marginBottom: 10 }} value={reason} onChange={e => setReason(e.target.value)}><option value="">Choose a reason…</option>{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <label style={{ fontSize: 12, color: C.muted }}>What happened (at least {minNote} characters)</label>
        <textarea style={{ ...input, width: '100%', minHeight: 70, marginBottom: 10 }} value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Courier statement line 14 shows a weight penalty" />
        <label style={{ fontSize: 12, color: C.muted }}>Evidence (statement or screenshot){needEvidence ? <b style={{ color: C.amber }}> · required for differences over {inr(EVIDENCE_OVER)}</b> : ' · optional'}</label>
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => setFile(e.target.files?.[0] || null)} style={{ ...input, width: '100%', marginBottom: 12 }} />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><Btn onClick={onClose} disabled={busy}>Cancel</Btn><Btn kind="primary" disabled={!ok || busy} onClick={submit}>{busy ? 'Saving…' : 'Resolve'}</Btn></div>
      </div>
    </div>
  );
}

// Everything that happened to a payout's write-off: who asked, who approved, evidence.
function HistoryModal({ pay, onClose }) {
  const { add: toast } = useToast();
  const [d, setD] = useState(null);
  useEffect(() => { codApi.adjustments(pay.remittanceid).then(setD).catch(e => toast(e.message, 'error')); }, []);
  const viewEvidence = async id => { try { openBlob(await codApi.evidence(id)); } catch { toast('Could not open the file', 'error'); } };
  return (
    <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, width: 560, maxWidth: '100%', maxHeight: '85vh', overflowY: 'auto', color: C.text }}>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 10 }}>Write-off history · {pay.reference}</div>
        {!d ? <div style={{ color: C.muted }}>Loading…</div> : !d.adjustments.length ? <div style={{ color: C.muted }}>No write-off has been requested for this payout.</div> :
          d.adjustments.map(a => <div key={a.adjustmentid} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: 12, marginBottom: 10 }}>
            <div style={{ fontWeight: 600 }}>{inr(a.amount)} {a.kind} · {a.reasoncode.replace(/_/g, ' ')} · <span style={{ color: a.status === 'approved' ? C.green : a.status === 'rejected' ? C.red : C.amber }}>{a.status.replace('_', ' ')}</span>{a.selfapproved ? <span style={{ color: C.amber }}> · self-approved (only finance admin)</span> : ''}</div>
            <div style={{ color: C.muted, fontSize: 13, margin: '4px 0' }}>{a.note}</div>
            {a.evidencefileid && <Btn onClick={() => viewEvidence(a.evidencefileid)}>View evidence{a.evidencename ? ` (${a.evidencename})` : ''}</Btn>}
            <div style={{ marginTop: 8, fontSize: 12, color: C.muted }}>{(a.events || []).map(ev => <div key={ev.eventid}>{day(ev.occurredat || ev.createdat)} · {ev.event.replace('_', ' ')} · {ev.actoremail || `admin ${ev.actorid}`}{ev.note ? ` — ${ev.note}` : ''}</div>)}</div>
          </div>)}
        <div style={{ textAlign: 'right' }}><Btn onClick={onClose}>Close</Btn></div>
      </div>
    </div>
  );
}

export default function AdminCod() {
  const { add: toast } = useToast();
  const [tab, setTab] = useState('awaiting');
  const [sum, setSum] = useState(null); const [data, setData] = useState(null); const [pays, setPays] = useState(null);
  const [picked, setPicked] = useState({}); const [busy, setBusy] = useState(false);
  const [resolving, setResolving] = useState(null); const [history, setHistory] = useState(null);
  const decide = async (p, approve) => {
    let note = '';
    if (!approve) { note = window.prompt('Why is this write-off rejected? (at least 5 characters)') || ''; if (note.trim().length < 5) return; }
    act(() => approve ? codApi.approve(p.adjid, '') : codApi.reject(p.adjid, note.trim()), approve ? 'Approved' : 'Rejected');
  };
  const [pay, setPay] = useState({ carrier: '', reference: '', amountReceived: '', fee: '', receivedOn: '', note: '' });

  const load = useCallback(async () => {
    try {
      setSum(await codApi.summary()); setPicked({});
      if (tab === 'payouts') setPays(await codApi.remittances()); else setData(await codApi.orders(tab));
    } catch (e) { toast(e.message, 'error'); }
  }, [tab]);
  useEffect(() => { setData(null); load(); }, [load]);

  const act = async (fn, ok) => { setBusy(true); try { const r = await fn(); toast(r?.message || ok, 'success'); await load(); return r; } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); } };
  const collect = o => { const v = window.prompt(`Cash collected for order #${o.orderid} (order total ${inr(o.expectedamount)}):`, String(o.expectedamount)); if (v === null) return; const n = parseFloat(v); if (!(n >= 0)) return toast('Enter a valid amount', 'error'); act(() => codApi.collected(o.orderid, { amount: n }), 'Recorded'); };
  const refuse = o => { const n = window.prompt(`What happened to order #${o.orderid}? (e.g. customer refused at the door)`); if (n && n.trim()) act(() => codApi.notCollected(o.orderid, n.trim()), 'Recorded as not collected'); };
  const ids = Object.keys(picked).filter(k => picked[k]).map(Number);
  const pickedSum = (data?.orders || []).filter(o => picked[o.orderid]).reduce((s, o) => s + Number(o.collectedamount), 0);
  const submitPay = async () => {
    const fee = parseFloat(pay.fee || 0), recv = parseFloat(pay.amountReceived);
    const r = await act(() => codApi.remit({ carrier: pay.carrier.trim(), reference: pay.reference.trim(), amountReceived: recv, fee, receivedOn: pay.receivedOn || undefined, note: pay.note || undefined, orderIds: ids }), 'Payout recorded');
    if (r) setPay({ carrier: '', reference: '', amountReceived: '', fee: '', receivedOn: '', note: '' });
  };

  const tabs = [['awaiting', 'Delivered, cash not confirmed'], ['collected', 'With courier'], ['disputed', 'Disputed'], ['remitted', 'Paid to us'], ['not_collected', 'Not collected'], ['payouts', 'Courier payouts']];
  const th = h => <th key={h} style={{ textAlign: 'left', padding: '10px 8px', color: C.muted, fontWeight: 600, fontSize: 12 }}>{h}</th>;
  const td = (v, i) => <td key={i} style={{ padding: '10px 8px', borderBottom: `1px solid ${C.border}` }}>{v}</td>;

  return (
    <div className="page-enter" style={{ color: C.text }}>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>COD reconciliation</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '2px 0 16px' }}>Track cash the couriers collect from customers and the payouts they send you. Nothing is paid from here; it records what you confirm.</p>
      {sum && <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
        <Stat label="Still owed to you" value={inr(sum.totalOutstanding)} sub="not confirmed + with couriers + disputed" color={sum.totalOutstanding > 0 ? C.amber : C.green} />
        <Stat label="Delivered, cash not confirmed" value={`${sum.awaitingCollection.orders} · ${inr(sum.awaitingCollection.amount)}`} sub={sum.awaitingCollection.orders ? `oldest ${sum.awaitingCollection.oldestDays} days` : ''} />
        <Stat label="With couriers" value={`${sum.withCourier.orders} · ${inr(sum.withCourier.amount)}`} sub={sum.withCourier.overdueOrders ? `${sum.withCourier.overdueOrders} overdue (over ${sum.withCourier.overdueAfterDays} days)` : 'none overdue'} color={sum.withCourier.overdueOrders ? C.red : undefined} />
        {sum.pendingApprovals?.count > 0 && <Stat label="Write-offs awaiting approval" value={`${sum.pendingApprovals.count} · ${inr(sum.pendingApprovals.amount)}`} sub="open Courier payouts to approve" color={C.amber} />}
        <Stat label="Disputed" value={`${sum.disputed.orders} · ${inr(sum.disputed.amount)}`} color={sum.disputed.orders ? C.red : undefined} />
        <Stat label="Paid to you" value={inr(sum.remitted.amount)} sub={`${sum.remitted.orders} orders` + (sum.remitted.writtenOff > 0 ? ` · ${inr(sum.remitted.writtenOff)} written off` : '')} color={C.green} />
      </div>}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} style={{ padding: '7px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: tab === k ? C.blue + '33' : 'transparent', color: tab === k ? C.blue : C.text, border: `1px solid ${tab === k ? C.blue : C.border}` }}>{l}</button>)}
      </div>

      {tab === 'collected' && ids.length > 0 && <div style={{ background: C.card, border: `1px solid ${C.blue}66`, borderRadius: 12, padding: 14, marginBottom: 14 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Record a courier payout for {ids.length} order{ids.length > 1 ? 's' : ''} ({inr(pickedSum)} collected)</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...input, width: 140 }} placeholder="Courier" value={pay.carrier} onChange={e => setPay({ ...pay, carrier: e.target.value })} />
          <input style={{ ...input, width: 190 }} placeholder="Payout reference (UTR)" value={pay.reference} onChange={e => setPay({ ...pay, reference: e.target.value })} />
          <input style={{ ...input, width: 150 }} type="number" min="0" step="0.01" placeholder="Amount received" value={pay.amountReceived} onChange={e => setPay({ ...pay, amountReceived: e.target.value })} />
          <input style={{ ...input, width: 120 }} type="number" min="0" step="0.01" placeholder="Courier fee" value={pay.fee} onChange={e => setPay({ ...pay, fee: e.target.value })} />
          <input style={{ ...input, width: 150 }} type="date" value={pay.receivedOn} onChange={e => setPay({ ...pay, receivedOn: e.target.value })} aria-label="Received on" />
          <Btn kind="primary" disabled={busy || !pay.carrier.trim() || !pay.reference.trim() || pay.amountReceived === ''} onClick={submitPay}>Check &amp; record</Btn>
        </div>
        <div style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>Expected: {inr(pickedSum)} − fee {inr(pay.fee || 0)} = <b style={{ color: C.text }}>{inr(pickedSum - parseFloat(pay.fee || 0))}</b>. If the amount received differs, the orders are marked disputed.</div>
      </div>}

      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '8px 16px' }}>
        {tab === 'payouts' ? (!pays ? <div style={{ padding: 16, color: C.muted }}>Loading…</div> : !pays.remittances.length ? <div style={{ padding: 16, color: C.muted }}>No payouts recorded yet.</div> :
          <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}><thead><tr>{['Received', 'Courier', 'Reference', 'Orders', 'Expected', 'Received', 'Difference', 'Status', ''].map(th)}</tr></thead>
            <tbody>{pays.remittances.map(p => <tr key={p.remittanceid}>{[day(p.receivedon), p.carrier, p.reference, p.ordercount, inr(p.expectedamount), inr(p.amountreceived),
              <span style={{ color: Number(p.variance) === 0 ? C.muted : C.red }}>{Number(p.variance) === 0 ? '—' : inr(p.variance)}</span>,
              <span style={{ color: p.status === 'mismatch' ? C.red : C.green }}>{p.status}</span>,
              <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                {p.status === 'mismatch' && p.adjstatus === 'pending_approval'
                  ? <>{<span style={{ color: C.amber, fontSize: 12 }}>Waiting for approval</span>}
                      {p.canapprove ? <><Btn kind="primary" disabled={busy} onClick={() => decide(p, true)}>Approve</Btn><Btn kind="danger" disabled={busy} onClick={() => decide(p, false)}>Reject</Btn></> : <span style={{ color: C.muted, fontSize: 12 }}>another finance admin must approve</span>}</>
                  : p.status === 'mismatch' ? <Btn disabled={busy} onClick={() => setResolving(p)}>Resolve</Btn> : ''}
                {p.adjid ? <Btn onClick={() => setHistory(p)}>History</Btn> : ''}
              </span>].map(td)}</tr>)}</tbody></table></div>)
        : !data ? <div style={{ padding: 16, color: C.muted }}>Loading…</div> : !data.orders.length ? <div style={{ padding: 16, color: C.muted }}>Nothing here.</div> : (
          <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr>{(tab === 'awaiting' ? ['Order', 'Customer', 'Courier', 'Delivered', 'Days', 'Amount', ''] : tab === 'collected' ? ['', 'Order', 'Customer', 'Courier', 'Collected on', 'Days', 'Collected', 'Order total'] : ['Order', 'Customer', 'Courier', 'Collected', 'Payout', 'Note']).map(th)}</tr></thead>
            <tbody>{data.orders.map(o => <tr key={o.orderid}>{(tab === 'awaiting'
              ? [`#${o.orderid}`, `${o.firstname} ${o.lastname}`, o.carrier || '—', day(o.deliveredon), o.days, inr(o.expectedamount),
                 <span style={{ display: 'flex', gap: 6 }}><Btn kind="primary" disabled={busy} onClick={() => collect(o)}>Cash collected</Btn><Btn disabled={busy} onClick={() => refuse(o)}>Not collected</Btn></span>]
              : tab === 'collected'
              ? [<input type="checkbox" checked={!!picked[o.orderid]} onChange={e => setPicked({ ...picked, [o.orderid]: e.target.checked })} aria-label={`Select order ${o.orderid}`} />, `#${o.orderid}`, `${o.firstname} ${o.lastname}`, o.carrier || '—', day(o.collectedon), <span style={{ color: o.days > 10 ? C.red : undefined }}>{o.days}</span>, inr(o.collectedamount),
                 <span style={{ color: Number(o.collectedamount) !== Number(o.expectedamount) ? C.amber : C.muted }}>{inr(o.expectedamount)}</span>]
              : [`#${o.orderid}`, `${o.firstname} ${o.lastname}`, o.carrier || '—', inr(o.collectedamount), o.remittancereference ? `${o.remittancecarrier} · ${o.remittancereference}` : '—', o.note || ''])
              .map(td)}</tr>)}</tbody></table></div>)}
      </div>
      {resolving && <ResolveModal pay={resolving} onClose={() => setResolving(null)} onDone={() => { setResolving(null); load(); }} />}
      {history && <HistoryModal pay={history} onClose={() => setHistory(null)} />}
      {tab === 'not_collected' && <p style={{ color: C.muted, fontSize: 12, marginTop: 10 }}>For these orders no cash exists. Cancel the order or handle the returned parcel from Orders / Returns.</p>}
    </div>
  );
}
