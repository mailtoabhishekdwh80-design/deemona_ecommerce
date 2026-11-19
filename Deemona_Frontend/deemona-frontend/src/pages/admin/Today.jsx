// pages/admin/Today.jsx — "Needs you": everything waiting for a decision, with the facts and a suggestion. Nothing here acts on its own.
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { todayApi } from '../../api/opsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const card = { color: C.text, background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '14px 16px' };
const Chip = ({ c, children }) => <span style={{ color: c, border: `1px solid ${c}66`, background: c + '1f', padding: '2px 9px', borderRadius: 10, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>;
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const btn = { background: 'transparent', color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 13px', fontSize: 13, fontWeight: 600, cursor: 'pointer' };

function Section({ title, total, link, note, children, nav }) {
  return (
    <section style={{ ...card, marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 16 }}>{title} <span style={{ color: total ? C.amber : C.green, marginLeft: 6 }}>{total ? total : 'All clear'}</span></div>
        {link && total > 0 && <button style={btn} onClick={() => nav(link)}>Open →</button>}
      </div>
      {note && <div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>{note}</div>}
      {children}
    </section>
  );
}
function Item({ title, sub, suggestion, flags, good }) {
  return (
    <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 10, paddingTop: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>{title}</strong>{suggestion && <Chip c={good ? C.green : C.amber}>{suggestion}</Chip>}
      </div>
      <div style={{ color: C.muted, fontSize: 13, marginTop: 2 }}>{sub}</div>
      {flags?.length > 0 && <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>{flags.map(f => <li key={f}>{f}</li>)}</ul>}
    </div>
  );
}

export default function Today() {
  const { add: toast } = useToast(); const nav = useNavigate();
  const [d, setD] = useState(null); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setD(await todayApi.get()); } catch (e) { toast(e.message, 'error'); } }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const digest = async () => { setBusy(true); try { const r = await todayApi.sendDigest(); toast(r.message || 'Summary sent', 'success'); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); } };
  if (!d) return <div style={{ color: C.muted }}>Loading…</div>;
  const { returns, fraud, sellers, orders, refunds, support } = d;
  const shipments = d.shipments || { total: 0, items: [] };
  return (
    <div style={{ color: C.text }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, margin: '0 0 4px', color: C.text }}>Needs you</h1>
          <div style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>
            {d.needsYou === 0 ? 'Nothing is waiting for a decision.' : `${d.needsYou} ${d.needsYou === 1 ? 'thing is' : 'things are'} waiting for a decision.`} The system checks refunds, closes quiet tickets and emails you a summary each morning. Approvals stay with you.
          </div>
        </div>
        <button style={btn} disabled={busy} onClick={digest}>{busy ? 'Sending…' : 'Email me this summary now'}</button>
      </div>

      <Section title="Support" total={support.total} link={support.link} nav={nav}
        note={support.total ? `${support.total} ${support.total === 1 ? 'complaint' : 'complaints'} not answered yet${support.urgent ? `, ${support.urgent} urgent` : ''}. ${support.active} active in all.` : `${support.active} active tickets, all answered.`} />

      <Section title="Returns to decide" total={returns.total} link="/admin/returns" nav={nav} note="Oldest first. Disputed rejections come first.">
        {returns.items.map(r => <Item key={r.id} title={`Return #${r.id} · order #${r.orderId} · ${r.customer}`} sub={`${r.reason.replace('_', ' ')} · ${inr(r.value)} · waiting ${r.waitingDays} d`} suggestion={r.suggestion} good={r.suggestion === 'Looks routine'} flags={r.flags} />)}
      </Section>

      <Section title="Risky orders to review before shipping" total={fraud.total} link="/admin/fraud" nav={nav}>
        {fraud.items.map(r => <Item key={r.orderId} title={`Order #${r.orderId} · ${r.customer}`} sub={`${inr(r.value)} · ${r.method} · risk score ${r.score}`} suggestion={r.suggestion} flags={r.flags} />)}
      </Section>

      <Section title="Sellers waiting for approval" total={sellers.total} link="/admin/sellers" nav={nav} note="KYC is never approved automatically.">
        {sellers.items.map(s => <Item key={s.id} title={s.name} sub={`${s.status.replace('_', ' ')} · waiting ${s.waitingDays} d`} suggestion={s.suggestion} good={!s.flags.length} flags={s.flags} />)}
      </Section>

      <Section title="Refunds needing action" total={refunds.total} link={refunds.link} nav={nav}
        note={`${refunds.pending} refunds are in progress (checked automatically every 30 minutes). ${refunds.failed} failed in the last 7 days. ${refunds.cancelledNotRefunded} cancelled paid orders have no refund.`} />

      <Section title="Shipped parcels needing attention" total={shipments.total} link={shipments.link || '/admin/orders'} nav={nav} note="Failed attempts first, then late parcels, then ones with no update.">
        {shipments.items.map(r => <Item key={r.orderId} title={`Order #${r.orderId} · ${r.customer}`} sub={`${r.detail} · ${inr(r.value)} · ${r.method}${r.carrier ? ' · ' + r.carrier : ''}`} suggestion="Check with the courier, then add a step on the order's Track panel." flags={[]} />)}
      </Section>

      <Section title="Orders ready to ship" total={orders.total} link={orders.link} nav={nav}
        note={orders.total ? `${orders.late} waiting more than 2 days. Orders held for fraud review are not counted here.` : 'Nothing waiting to ship.'} />
    </div>
  );
}
