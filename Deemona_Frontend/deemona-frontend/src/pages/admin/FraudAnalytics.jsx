// pages/admin/FraudAnalytics.jsx — how the fraud rules are performing. Read-only.
import React, { useEffect, useState } from 'react';
import { fraudApi } from '../../api/opsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const RULES = {
  cod_high_value: 'Large cash-on-delivery order', big_order: 'Very large order', new_account: 'Brand-new account, big order',
  order_burst: 'Many orders in a short time', shared_address: 'Address shared by several accounts', failed_payments: 'Repeated failed payments',
  not_received_history: 'Earlier "not received" claims', high_return_rate: 'High return rate', cod_refused_before: 'Refused a COD order before', bulk_quantity: 'Very large quantity of one item',
};
const card = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '14px 16px' };
const Tile = ({ label, value, sub, color }) => <div style={{ ...card, flex: '1 1 150px' }}><div style={{ fontSize: 12, color: C.muted }}>{label}</div><div style={{ fontSize: 24, fontWeight: 700, color: color || C.text, marginTop: 2 }}>{value}</div>{sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{sub}</div>}</div>;
const H = ({ children, note }) => <div style={{ margin: '22px 0 8px' }}><div style={{ fontWeight: 700, fontSize: 15 }}>{children}</div>{note && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{note}</div>}</div>;
const th = { textAlign: 'left', padding: '9px 8px', color: C.muted, fontWeight: 600, fontSize: 12 };
const td = { padding: '9px 8px', borderBottom: `1px solid ${C.border}`, fontSize: 13 };
const pct = (n, d) => d ? `${(100 * n / d).toFixed(n && n / d < 0.1 ? 1 : 0)}%` : '–';
const hrs = h => h === null || h === undefined ? '–' : h < 48 ? `${h} h` : `${Math.round(h / 24)} days`;

function Trend({ rows }) {
  if (!rows.length) return <div style={{ color: C.muted, fontSize: 13 }}>No orders in this period.</div>;
  const max = Math.max(1, ...rows.map(r => r.flagged));
  return (
    <div role="img" aria-label="Flagged orders per day" style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 110, overflowX: 'auto' }}>
      {rows.map(r => <div key={r.day} title={`${r.day}: ${r.flagged} flagged, ${r.blocked} blocked, ${r.scored} orders`} style={{ flex: '1 0 10px', maxWidth: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <div style={{ height: `${(r.flagged / max) * 100}%`, minHeight: r.flagged ? 3 : 0, background: C.blue, borderRadius: '3px 3px 0 0' }} />
      </div>)}
    </div>
  );
}

export default function FraudAnalytics() {
  const { add: toast } = useToast();
  const [days, setDays] = useState(30); const [d, setD] = useState(null);
  useEffect(() => { setD(null); fraudApi.analytics(days).then(setD).catch(e => toast(e.message, 'error')); }, [days]);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <span style={{ fontSize: 13, color: C.muted }}>How the risk rules are doing. Reading this page changes nothing.</span>
        <select aria-label="Time window" value={days} onChange={e => setDays(Number(e.target.value))} style={{ marginLeft: 'auto', background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', color: C.text, fontSize: 13 }}>
          {[7, 30, 90, 180, 365].map(n => <option key={n} value={n}>Last {n} days</option>)}
        </select>
      </div>
      {!d ? <div style={{ color: C.muted }}>Loading…</div> : <>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Tile label="Orders checked" value={d.funnel.scored} sub={`${d.funnel.low} low · ${d.funnel.medium} medium · ${d.funnel.high} high`} />
          <Tile label="Flagged for review" value={d.funnel.flagged} sub={pct(d.funnel.flagged, d.funnel.scored) + ' of orders'} color={C.amber} />
          <Tile label="Blocked" value={d.funnel.blocked} sub={d.funnel.blockRatePct === null ? 'Nothing reviewed yet' : `${d.funnel.blockRatePct}% of reviewed orders`} color={C.red} />
          <Tile label="Cleared" value={d.funnel.cleared} sub={`${d.funnel.pending} still waiting`} color={C.green} />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
          <Tile label="Order value stopped" value={inr(d.money.blocked)} sub="orders you blocked" />
          <Tile label="Waiting for a decision" value={inr(d.money.pending)} sub={`${d.queue.pendingNow} order(s) in the queue now`} color={d.queue.overOneDay ? C.amber : undefined} />
          <Tile label="Slowest wait right now" value={hrs(d.queue.oldestHours)} sub={d.queue.overOneDay ? `${d.queue.overOneDay} waiting over a day` : 'nothing waiting over a day'} color={d.queue.overOneDay ? C.amber : undefined} />
          <Tile label="Usual time to decide" value={hrs(d.queue.avgReviewHours)} sub="from order to decision" />
        </div>

        <H note="Each bar is one day. Hover a bar for the numbers.">Flagged orders per day</H>
        <div style={card}><Trend rows={d.trend} /></div>

        <H note="'Agreed' = of the flagged orders you have already decided, how many you blocked. A rule with a very low number is crying wolf; consider raising its limit.">Which rules are firing</H>
        <div style={{ ...card, overflowX: 'auto' }}>
          {!d.rules.length ? <div style={{ color: C.muted, fontSize: 13 }}>No rules have fired in this period.</div> :
            <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Rule', 'Fired', 'Blocked', 'Cleared', 'Waiting', 'Agreed'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>{d.rules.map(r => <tr key={r.code}><td style={td}>{RULES[r.code] || r.code.replace(/_/g, ' ')}</td><td style={td}>{r.fired}</td><td style={td}>{r.blocked}</td><td style={td}>{r.cleared}</td><td style={td}>{r.pending}</td>
                <td style={{ ...td, fontWeight: 700, color: r.agreedpct === null ? C.muted : r.agreedpct >= 50 ? C.green : C.amber }}>{r.agreedpct === null ? 'not enough decisions' : r.agreedpct + '%'}</td></tr>)}</tbody></table>}
        </div>

        <H note="Orders that were let through. If the cleared group goes wrong more often than the low-risk group, the rules are doing their job. If low-risk orders go wrong just as often, something is being missed.">Did the orders we let through go wrong?</H>
        <div style={{ ...card, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Group', 'Orders', 'COD refused or not collected', 'Return requested', '"Not received" claim'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{[['low', 'Low risk (not flagged)'], ['cleared', 'Flagged, then cleared by you']].map(([k, label]) => { const o = d.outcomes[k] || { orders: 0, codFailed: 0, returned: 0, notReceived: 0 };
              return <tr key={k}><td style={td}>{label}</td><td style={td}>{o.orders}</td><td style={td}>{o.codFailed} <span style={{ color: C.muted }}>({pct(o.codFailed, o.orders)})</span></td><td style={td}>{o.returned} <span style={{ color: C.muted }}>({pct(o.returned, o.orders)})</span></td><td style={td}>{o.notReceived} <span style={{ color: C.muted }}>({pct(o.notReceived, o.orders)})</span></td></tr>; })}</tbody></table>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>Recent orders have had less time to go wrong, so short windows look better than they are.</div>
        </div>

        <H note="Customers with two or more flagged orders in this period.">Repeat flagged customers</H>
        <div style={{ ...card, overflowX: 'auto' }}>
          {!d.customers.length ? <div style={{ color: C.muted, fontSize: 13 }}>None.</div> :
            <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Customer', 'Flagged orders', 'Blocked', 'Value'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>{d.customers.map(c => <tr key={c.customerid}><td style={td}>{c.firstname} {c.lastname} <span style={{ color: C.muted }}>{c.email}</span></td><td style={td}>{c.flagged}</td><td style={td}>{c.blocked}</td><td style={td}>{inr(c.value)}</td></tr>)}</tbody></table>}
        </div>
      </>}
    </div>
  );
}
