// pages/admin/Reconciliation.jsx — where the books and reality may disagree: refunds and the order → payment → payout chain.
// Every table is an exception list. A row means "look at this"; opening the page changes nothing.
import React, { useCallback, useEffect, useState } from 'react';
import { reconApi } from '../../api/opsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const day = d => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '';
const input = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 10px', color: C.text, fontSize: 13, fontFamily: 'inherit' };
const Btn = ({ children, onClick, disabled, kind }) => { const col = kind === 'primary' ? C.blue : C.text;
  return <button disabled={disabled} onClick={onClick} style={{ background: kind ? col + '26' : 'transparent', color: col, border: `1px solid ${kind ? col : C.border}`, borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>; };
const Stat = ({ label, value, sub, color }) => <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '12px 16px', flex: '1 1 170px' }}>
  <div style={{ color: C.muted, fontSize: 12 }}>{label}</div><div style={{ fontSize: 20, fontWeight: 700, color: color || C.text, marginTop: 2 }}>{value}</div>{sub && <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{sub}</div>}</div>;

// What each exception list means and what to do about it, in plain words.
const INFO = {
  unconfirmed: ['Sent, but the gateway never confirmed', 'The request timed out, so the refund may or may not have gone through. Do not send it again. Press "Check with gateway".'],
  stuck: ['Still processing after a long time', 'The gateway has not finished these. Press "Check with gateway"; if it stays stuck, contact gateway support with the refund id.'],
  failed_recent: ['Failed in the last 30 days', 'The customer did not get this money. If it was for a return, send the refund again or pay the customer another way.'],
  external: ['Refunds made outside this system', 'Someone refunded from the gateway dashboard. Make sure each one has a matching return or order note.'],
  manual_on_online_payment: ['Return refunded by hand on an online payment', 'The refund was paid outside the gateway for an order that was paid online. Check the same money was not also refunded through the gateway.'],
  over_refunded: ['Refunded more than was paid', 'This should never happen. Open the payment and the gateway dashboard and find the extra refund.'],
  total_mismatch: ['Payment total differs from its refunds', 'The payment record and its refund rows disagree. Ask for it to be recalculated.'],
  paid_cancelled_no_refund: ['Paid online, order cancelled, no refund sent', 'The customer paid and has not been given the money back. Refund these.'],
  shipped_not_paid: ['Shipped but payment not completed', 'The order left the warehouse without a completed online payment. Check the payment before delivering or collect another way.'],
  amount_mismatch: ['Amount paid differs from the order total', 'Check the order and the payment: a price, coupon or shipping change after payment is the usual cause.'],
  cod_cash_unconfirmed: ['COD delivered, cash not confirmed', 'Delivered but nobody has recorded the cash. Open COD and confirm collection or mark not collected.'],
  cod_not_remitted: ['Courier holds cash for too long', 'The courier collected cash and has not paid it over. Chase the courier.'],
  cod_disputed: ['Courier payout does not match', 'Open COD → Courier payouts and resolve the difference.'],
  seller_paid_then_returned: ['Seller paid, then the item was returned', 'Recover this amount from the seller in the next settlement.'],
  seller_not_accrued: ['Delivered seller items with no earnings recorded', 'Run "Accrue earnings" in Sellers so the seller is credited.'],
};
const LABEL = { orderid: 'Order', returnid: 'Return', paymentid: 'Payment', refundid: 'Refund', amount: 'Amount', paid: 'Paid', refunded: 'Refunded', recorded: 'Recorded', actual: 'Actual', ordertotal: 'Order total',
  gatewayrefundid: 'Gateway refund', failurereason: 'Reason', requestedat: 'Requested', updatedat: 'Updated', orderdate: 'Order date', deliveredon: 'Delivered', collectedon: 'Collected', refundedat: 'Refunded on', refundreference: 'Reference',
  paymentmethod: 'Method', paymentstatus: 'Payment status', sellerid: 'Seller', orderitemid: 'Item', entryid: 'Entry', settlementid: 'Settlement', remittanceid: 'Payout' };
const HIDE = new Set(['key', 'source']);
const money = new Set(['amount', 'paid', 'refunded', 'recorded', 'actual', 'ordertotal']);
const fmt = (k, v) => v == null || v === '' ? '' : money.has(k) ? inr(v) : /(at|on|date)$/.test(k) ? day(v) : ['orderid', 'returnid'].includes(k) ? `#${v}` : String(v);

function Section({ sec, onSync, busy, canSync }) {
  const [open, setOpen] = useState(false);
  const [title, help] = INFO[sec.key] || [sec.key, ''];
  if (!sec.count) return <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '10px 16px', marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}><span>{title}</span><span style={{ color: C.green, fontSize: 13 }}>None</span></div>;
  const cols = Object.keys(sec.rows[0] || {}).filter(k => !HIDE.has(k));
  return (
    <div style={{ background: C.card, border: `1px solid ${C.amber}55`, borderRadius: 12, padding: '10px 16px', marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setOpen(!open)}>
        <span style={{ fontWeight: 600 }}>{title}</span>
        <span><b style={{ color: C.amber }}>{sec.count}</b> <span style={{ color: C.muted, fontSize: 13 }}>· {inr(sec.amount)} {open ? '▲' : '▼'}</span></span>
      </div>
      <div style={{ color: C.muted, fontSize: 12, margin: '4px 0' }}>{help}</div>
      {open && <div style={{ overflowX: 'auto', marginTop: 6 }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
        <thead><tr>{cols.map(k => <th key={k} style={{ textAlign: 'left', padding: '6px 8px', color: C.muted, fontWeight: 600 }}>{LABEL[k] || k}</th>)}{canSync && <th />}</tr></thead>
        <tbody>{sec.rows.map((r, i) => <tr key={i}>{cols.map(k => <td key={k} style={{ padding: '6px 8px', borderTop: `1px solid ${C.border}` }}>{fmt(k, r[k])}</td>)}
          {canSync && <td style={{ padding: '6px 8px', borderTop: `1px solid ${C.border}` }}><Btn disabled={busy} onClick={() => onSync(r.refundid)}>Check with gateway</Btn></td>}</tr>)}</tbody></table>
        {sec.truncated && <div style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>Showing the first {sec.rows.length} of {sec.count}.</div>}</div>}
    </div>
  );
}

export default function AdminReconciliation() {
  const { add: toast } = useToast();
  const [tab, setTab] = useState('refunds');
  const [days, setDays] = useState(90);
  const [d, setD] = useState(null); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const r = tab === 'refunds' ? await reconApi.refunds() : await reconApi.orders(days); setD({ ...r, _tab: tab }); } catch (e) { toast(e.message, 'error'); }
  }, [tab, days]);
  useEffect(() => { setD(null); load(); }, [load]);
  const sync = async id => { setBusy(true); try { const r = id ? await reconApi.syncRefund(id) : await reconApi.syncAll();
      toast(id ? (r.message || `Result: ${r.result.replace(/_/g, ' ')}`) : `Checked ${r.checked} refund(s)`, 'success'); await load(); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); } };
  const f = d?.flow, s = d?.summary;

  return (
    <div className="page-enter" style={{ color: C.text }}>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>Reconciliation</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '2px 0 14px' }}>Places where the books and reality may disagree. A row is something to look at; opening this page changes nothing.</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        {[['refunds', 'Refunds'], ['orders', 'Orders and payouts']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} style={{ background: tab === k ? C.blue + '26' : 'transparent', color: tab === k ? C.blue : C.text, border: `1px solid ${tab === k ? C.blue : C.border}`, borderRadius: 20, padding: '7px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{l}</button>)}
        {tab === 'orders' && <select style={input} value={days} onChange={e => setDays(Number(e.target.value))} aria-label="Time window">{[[30, 'Last 30 days'], [90, 'Last 90 days'], [365, 'Last year']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
        {tab === 'refunds' && <Btn kind="primary" disabled={busy} onClick={() => sync()}>Check all unfinished refunds with gateway</Btn>}
      </div>
      {!d || d._tab !== tab ? <div style={{ color: C.muted }}>Loading…</div> : <>
        {tab === 'refunds' ? <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <Stat label="Refunds completed" value={`${s.processed.count} · ${inr(s.processed.amount)}`} color={C.green} />
          <Stat label="In progress" value={`${s.pending.count} · ${inr(s.pending.amount)}`} color={s.pending.count ? C.amber : undefined} />
          <Stat label="Recorded by hand" value={`${s.manual.count} · ${inr(s.manual.amount)}`} />
          <Stat label="Failed" value={`${s.failed.count} · ${inr(s.failed.amount)}`} color={s.failed.count ? C.red : undefined} />
        </div> : <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <Stat label={`Orders (last ${d.windowDays} days)`} value={`${f.orders.count} · ${inr(f.orders.value)}`} />
          <Stat label="Received online" value={inr(f.onlineReceived)} sub="completed online payments" />
          <Stat label="Refunded" value={inr(f.refunded)} />
          <Stat label="COD collected" value={inr(f.codCollected)} sub={`${inr(f.codRemitted)} paid to you`} />
          <Stat label="Still with couriers" value={inr(f.codStillWithCouriers)} color={f.codStillWithCouriers > 0 ? C.amber : C.green} />
        </div>}
        <div style={{ marginBottom: 10, fontSize: 13, color: d.needsAttention ? C.amber : C.green }}>{d.needsAttention ? `${d.needsAttention} item(s) to look at` : 'Nothing needs attention'}</div>
        {d.sections.map(sec => <Section key={sec.key} sec={sec} busy={busy} onSync={sync} canSync={['unconfirmed', 'stuck'].includes(sec.key)} />)}
        {d.notIncluded && <p style={{ color: C.muted, fontSize: 12, marginTop: 14 }}>{d.notIncluded}</p>}
      </>}
    </div>
  );
}
