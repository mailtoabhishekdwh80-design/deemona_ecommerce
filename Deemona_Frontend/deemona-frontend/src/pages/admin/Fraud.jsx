// pages/admin/Fraud.jsx — review orders the risk rules flagged. Nothing is blocked automatically; you decide.
import React, { useCallback, useEffect, useState } from 'react';
import { fraudApi } from '../../api/opsApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import FraudAnalytics from './FraudAnalytics.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const when = d => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const LEVEL = { high: C.red, medium: C.amber, low: C.green };
const Badge = ({ level, score }) => <span style={{ color: LEVEL[level], border: `1px solid ${LEVEL[level]}66`, background: LEVEL[level] + '1f', padding: '2px 9px', borderRadius: 10, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{level} · {score}</span>;
const Btn = ({ children, onClick, disabled, kind }) => { const col = kind === 'danger' ? C.red : kind === 'primary' ? C.green : C.text;
  return <button disabled={disabled} onClick={onClick} style={{ background: kind ? col + '26' : 'transparent', color: col, border: `1px solid ${kind ? col : C.border}`, borderRadius: 8, padding: '7px 13px', fontSize: 13, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>; };
const input = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', color: C.text, fontSize: 13, width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' };

function Detail({ id, onClose, onChanged }) {
  const { add: toast } = useToast();
  const [d, setD] = useState(null); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { fraudApi.detail(id).then(setD).catch(e => toast(e.message, 'error')); }, [id]);
  const decide = async decision => {
    if (decision === 'block' && !window.confirm('Block this order? It will be cancelled and the stock put back. This cannot be undone.')) return;
    setBusy(true);
    try { const r = await fraudApi.review(id, decision, note.trim()); toast(r.warning || (decision === 'clear' ? 'Cleared' : 'Order blocked and cancelled'), r.warning ? 'error' : 'success'); onChanged(); onClose(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }} onClick={onClose}>
      <div style={{ width: 'min(560px,100%)', background: '#0f1422', borderLeft: `1px solid ${C.border}`, padding: 22, overflowY: 'auto', color: C.text }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, fontSize: 20 }}>Order #{id}</h2><button onClick={onClose} style={{ background: 'none', border: 'none', color: C.muted, fontSize: 22, cursor: 'pointer' }} aria-label="Close">×</button></div>
        {!d ? <div style={{ color: C.muted, marginTop: 16 }}>Loading…</div> : <>
          <div style={{ margin: '10px 0' }}><Badge level={d.level} score={d.score} /> <span style={{ color: C.muted, fontSize: 13, marginLeft: 8 }}>{inr(d.totalamount)} · {String(d.paymentmethod || '').toUpperCase()} · order is {d.orderstatus}</span></div>
          <div style={{ fontWeight: 700, margin: '14px 0 6px' }}>Why it was flagged</div>
          {d.reasons.length ? d.reasons.map((r, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '6px 0', borderBottom: `1px solid ${C.border}`, fontSize: 13 }}><span>{r.detail}</span><b style={{ color: C.amber }}>+{r.points}</b></div>) : <div style={{ color: C.muted, fontSize: 13 }}>No rules fired.</div>}
          {d.shippingaddress && <><div style={{ fontWeight: 700, margin: '14px 0 6px' }}>Ships to</div><div style={{ fontSize: 13, color: C.muted, whiteSpace: 'pre-line', lineHeight: 1.6 }}>{formatShipTo(d.shippingaddress)}</div></>}
          <div style={{ fontWeight: 700, margin: '14px 0 6px' }}>This customer's other orders</div>
          {d.history.length ? d.history.map(h => <div key={h.orderid} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', color: C.muted }}><span>#{h.orderid} · {when(h.orderdate)} · {String(h.paymentmethod || '').toUpperCase()}</span><span>{inr(h.totalamount)} · {h.status}</span></div>) : <div style={{ color: C.muted, fontSize: 13 }}>First order.</div>}
          {d.reviewstatus === 'pending' ? <div style={{ marginTop: 18 }}>
            <textarea rows={2} style={input} placeholder="Note (required to block, e.g. 'phone check failed')" value={note} onChange={e => setNote(e.target.value)} maxLength={1000} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><Btn kind="primary" disabled={busy} onClick={() => decide('clear')}>Looks fine — clear</Btn><Btn kind="danger" disabled={busy || !note.trim()} onClick={() => decide('block')}>Block &amp; cancel order</Btn></div>
          </div> : <div style={{ marginTop: 18, color: C.muted, fontSize: 13 }}>{d.reviewstatus === 'none' ? 'Low risk, no review needed.' : `Already ${d.reviewstatus}${d.reviewnote ? `: ${d.reviewnote}` : ''}.`}</div>}
        </>}
      </div>
    </div>
  );
}

// Shipping address is stored either as JSON or as a flat "key:value,key:value" string.
function formatShipTo(raw) {
  if (!raw) return '';
  let o = raw;
  if (typeof raw === 'string') {
    try { o = JSON.parse(raw); } catch {
      o = {};
      raw.replace(/[{}"]/g, '').split(/,(?=\s*[A-Za-z0-9_]+:)/).forEach(part => {
        const i = part.indexOf(':');
        if (i > 0) o[part.slice(0, i).trim()] = part.slice(i + 1).trim();
      });
      if (!Object.keys(o).length) return raw;
    }
  }
  if (typeof o !== 'object' || !o) return String(raw);
  const g = (...k) => { for (const x of k) if (o[x]) return String(o[x]); return ''; };
  const pin = g('postalCode', 'pinCode', 'pincode', 'zip');
  return [
    g('fullName', 'name'),
    g('addressLine1', 'line1', 'address'),
    g('addressLine2', 'line2'),
    [g('city'), g('state')].filter(Boolean).join(', ') + (pin ? ' - ' + pin : ''),
    g('country'),
    g('phone') && 'Phone: ' + g('phone'),
  ].filter(Boolean).join('\n');
}

export default function AdminFraud() {
  const { add: toast } = useToast();
  const [status, setStatus] = useState('pending'); const [level, setLevel] = useState('');
  const [data, setData] = useState(null); const [sel, setSel] = useState(null);
  const load = useCallback(async () => { if (status === 'analytics') return; try { setData(await fraudApi.queue(status, level)); } catch (e) { toast(e.message, 'error'); } }, [status, level]);
  useEffect(() => { load(); }, [load]);
  const counts = data?.counts || {};
  const tabs = [['pending', `Needs review${counts.pending ? ` (${counts.pending})` : ''}`], ['cleared', 'Cleared'], ['blocked', 'Blocked'], ['all', 'All'], ['analytics', 'Analytics']];
  return (
    <div className="page-enter" style={{ color: C.text }}>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>Fraud review</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '2px 0 18px' }}>Orders that tripped the risk rules. Nothing is held or cancelled automatically — you decide.</p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16, alignItems: 'center' }}>
        {tabs.map(([k, l]) => <button key={k} onClick={() => setStatus(k)} style={{ padding: '7px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: status === k ? C.blue + '33' : 'transparent', color: status === k ? C.blue : C.text, border: `1px solid ${status === k ? C.blue : C.border}` }}>{l}</button>)}
        {status !== 'analytics' && <select value={level} onChange={e => setLevel(e.target.value)} style={{ ...input, width: 140, marginLeft: 'auto' }} aria-label="Risk level"><option value="">Any level</option><option value="high">High only</option><option value="medium">Medium only</option></select>}
      </div>
      {status === 'analytics' ? <FraudAnalytics /> : <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '8px 16px' }}>
        {!data ? <div style={{ padding: 16, color: C.muted }}>Loading…</div> : !data.orders.length ? <div style={{ padding: 16, color: C.muted }}>Nothing here. {status === 'pending' ? 'No orders are waiting for review.' : ''}</div> : (
          <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr>{['Order', 'Customer', 'Value', 'Pay', 'Risk', 'Top reasons', 'Placed'].map(h => <th key={h} style={{ textAlign: 'left', padding: '10px 8px', color: C.muted, fontWeight: 600, fontSize: 12 }}>{h}</th>)}</tr></thead>
            <tbody>{data.orders.map(r => <tr key={r.orderid} onClick={() => setSel(r.orderid)} style={{ cursor: 'pointer' }}>
              {[`#${r.orderid}`, `${r.firstname} ${r.lastname}`, inr(r.totalamount), String(r.paymentmethod || '').toUpperCase(), <Badge level={r.level} score={r.score} />, r.reasons.slice(0, 2).map(x => x.code.replace(/_/g, ' ')).join(', '), when(r.orderdate)]
                .map((v, i) => <td key={i} style={{ padding: '10px 8px', borderBottom: `1px solid ${C.border}`, whiteSpace: i === 2 ? 'nowrap' : undefined }}>{v}</td>)}</tr>)}</tbody></table></div>)}
      </div>}
      {sel && <Detail id={sel} onClose={() => setSel(null)} onChanged={load} />}
    </div>
  );
}
