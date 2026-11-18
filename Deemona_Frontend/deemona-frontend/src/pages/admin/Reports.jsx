// pages/admin/Reports.jsx — GMV, commission, shipping cost and contribution-margin reporting
// Reads /api/finance/*. Figures are tracked separately (GMV · commission · shipping charged vs cost · discounts)
// and combined into contribution margin; the definitions are shown on the page and come from the API.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { financeApi as api } from '../../api/financeApi.js';

// Palette: dark admin surface. Blue / orange / red are the validated dark categorical steps (contrast >= 3:1 on the card).
const C = { bg: '#0f172a', card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', grid: 'rgba(255,255,255,0.08)',
  text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', orange: '#d95926', red: '#e66767', gold: '#fab219' };
const inr = n => (n < 0 ? '−' : '') + '₹' + Math.abs(Number(n || 0)).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const compact = n => { const a = Math.abs(n); const s = a >= 1e7 ? (a / 1e7).toFixed(1) + 'Cr' : a >= 1e5 ? (a / 1e5).toFixed(1) + 'L' : a >= 1e4 ? (a / 1e3).toFixed(0) + 'K' : a.toLocaleString('en-IN'); return (n < 0 ? '−' : '') + '₹' + s; };
const dayLabel = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const ist = (offsetDays = 0) => { const d = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + offsetDays); return d.toISOString().slice(0, 10); };
const PRESETS = [
  { label: 'Last 7 days',  get: () => ({ from: ist(-6),  to: ist() }) },
  { label: 'Last 30 days', get: () => ({ from: ist(-29), to: ist() }) },
  { label: 'Last 90 days', get: () => ({ from: ist(-89), to: ist() }) },
  { label: 'This month',   get: () => ({ from: ist().slice(0, 8) + '01', to: ist() }) },
];

const Card = ({ title, sub, children, right }) => (
  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '16px 20px', marginBottom: 16 }}>
    {(title || right) && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
      <div><div style={{ fontWeight: 700 }}>{title}</div>{sub && <div style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{sub}</div>}</div>{right}</div>}
    {children}</div>);
const Btn = ({ children, onClick, active, disabled, small }) => (
  <button disabled={disabled} onClick={onClick} style={{ background: active ? C.blue + '33' : 'transparent', color: active ? C.blue : C.text, border: `1px solid ${active ? C.blue : C.border}`,
    borderRadius: 8, padding: small ? '4px 10px' : '7px 13px', fontSize: small ? 12 : 13, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>);
const inputStyle = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 10px', color: C.text, fontSize: 13, colorScheme: 'dark' };

const Kpi = ({ label, value, lines = [] }) => (
  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '14px 18px', minWidth: 0 }}>
    <div style={{ color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: .6, fontWeight: 700, overflowWrap: 'anywhere' }}>{label}</div>
    <div style={{ fontSize: 26, fontWeight: 800, margin: '4px 0 6px', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
    {lines.map((l, i) => <div key={i} style={{ color: C.muted, fontSize: 12, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{l}</div>)}
  </div>);

const Table = ({ cols, rows, empty = 'No data in this period.' }) => rows?.length ? (
  <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
    <thead><tr>{cols.map(c => <th key={c.h} style={{ textAlign: c.r ? 'right' : 'left', padding: '8px 10px', color: C.muted, fontSize: 11, textTransform: 'uppercase', borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap' }}>{c.h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{cols.map(c => <td key={c.h} style={{ padding: '8px 10px', borderBottom: `1px solid ${C.border}`, textAlign: c.r ? 'right' : 'left', fontVariantNumeric: 'tabular-nums', whiteSpace: c.r ? 'nowrap' : undefined }}>{c.v(r)}</td>)}</tr>)}</tbody></table></div>)
  : <div style={{ color: C.muted }}>{empty}</div>;

// ── Column chart: one series, one axis, 4px rounded data-end, square at the baseline; negatives hang below it ──
function Bars({ rows, value, title, color = C.blue, negColor = C.red }) {
  const [hi, setHi] = useState(null);
  const W = 900, H = 170, L = 52, R = 8, T = 10, B = 24;
  const vals = rows.map(value), max = Math.max(0, ...vals), min = Math.min(0, ...vals), span = (max - min) || 1;
  const y = v => T + ((max - v) / span) * (H - T - B), y0 = y(0);
  const slot = (W - L - R) / Math.max(rows.length, 1), bw = Math.min(24, slot * 0.7);
  const step = Math.ceil(rows.length / 8);
  const ticks = [...new Set([max, 0, min])];
  const bar = (i, v) => {
    if (Math.abs(v) < 0.005) return null;
    const x = L + i * slot + (slot - bw) / 2, yv = y(v), h = Math.abs(yv - y0), r = Math.min(4, h, bw / 2), up = v >= 0;
    const d = up ? `M${x},${y0} V${yv + r} Q${x},${yv} ${x + r},${yv} H${x + bw - r} Q${x + bw},${yv} ${x + bw},${yv + r} V${y0} Z`
                 : `M${x},${y0} V${yv - r} Q${x},${yv} ${x + r},${yv} H${x + bw - r} Q${x + bw},${yv} ${x + bw},${yv - r} V${y0} Z`;
    return <path key={i} d={d} fill={up ? color : negColor} opacity={hi == null || hi === i ? 1 : .55} />;
  };
  const empty = vals.every(v => Math.abs(v) < 0.005);
  const hv = hi != null ? rows[hi] : null;
  return (
    <div style={{ position: 'relative', marginBottom: 6 }}>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 4, fontWeight: 600 }}>{title}</div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`${title}: ${rows.length} days`} onMouseLeave={() => setHi(null)}>
        {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={C.grid} strokeWidth="1" />
          <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={C.muted}>{t === 0 ? '0' : compact(t)}</text></g>)}
        {rows.map((r, i) => bar(i, value(r)))}
        {rows.map((r, i) => i % step === 0 && <text key={r.day} x={L + i * slot + slot / 2} y={H - 6} textAnchor="middle" fontSize="11" fill={C.muted}>{dayLabel(r.day)}</text>)}
        {rows.map((r, i) => <rect key={'h' + i} x={L + i * slot} y={T} width={slot} height={H - T - B} fill="transparent" onMouseEnter={() => setHi(i)} />)}
        {empty && <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="13" fill={C.muted}>No orders in this period</text>}
      </svg>
      {hv && <div style={{ position: 'absolute', top: 18, left: `${Math.min(80, Math.max(2, ((L + (hi + .5) * slot) / W) * 100 - 8))}%`, background: '#0b1020', border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 10px', fontSize: 12, pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 2 }}>
        <div style={{ color: C.muted }}>{dayLabel(hv.day)}</div><div style={{ fontWeight: 700 }}>{inr(value(hv))}</div><div style={{ color: C.muted }}>{hv.orders} order{hv.orders === 1 ? '' : 's'}</div></div>}
    </div>);
}

// ── How contribution margin is built: signed rows with a bar each, value at the tip ──
function Build({ s }) {
  const rows = [
    { k: 'Commission (marketplace sellers)', v: s.commission.total, sign: '+' },
    { k: 'Own-stock gross profit', v: s.own_stock.gross_profit, sign: '+' },
    { k: 'Shipping charged to customers', v: s.shipping.charged, sign: '+' },
    { k: 'Shipping cost paid to couriers', v: -s.shipping.cost, sign: '−' },
    { k: 'Discounts given', v: -s.discounts, sign: '−' },
  ];
  const total = s.contribution_margin.amount;
  const max = Math.max(1, ...rows.map(r => Math.abs(r.v)), Math.abs(total));
  const Row = ({ k, v, strong, sign }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(150px,230px) 1fr', alignItems: 'center', gap: 12, padding: '5px 0', borderTop: strong ? `1px solid ${C.border}` : 'none', marginTop: strong ? 6 : 0 }}>
      <div style={{ fontSize: 13, fontWeight: strong ? 800 : 500 }}>{strong ? '= ' : sign + ' '}{k}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {Math.abs(v) >= 0.005 && <div style={{ height: 14, width: `${Math.max(1, (Math.abs(v) / max) * 100)}%`, maxWidth: 'calc(100% - 110px)', background: v < 0 ? C.orange : C.blue, borderRadius: '0 4px 4px 0', minWidth: 3 }} />}
        <span style={{ fontSize: 13, fontWeight: strong ? 800 : 600, fontVariantNumeric: 'tabular-nums' }}>{inr(v)}</span></div>
    </div>);
  return <div>{rows.map(r => <Row key={r.k} {...r} />)}<Row k="Contribution margin" v={total} strong /></div>;
}

const Note = ({ children, tone = C.gold }) => (
  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: tone + '14', border: `1px solid ${tone}40`, borderRadius: 10, padding: '8px 12px', fontSize: 13, marginBottom: 8 }}>
    <span aria-hidden style={{ color: tone, fontWeight: 800 }}>{tone === C.gold ? '⚠' : 'ℹ'}</span><span>{children}</span></div>);

// ── Shipping cost entry ──
function ShippingCosts({ period, onSaved }) {
  const [rows, setRows] = useState(null); const [vals, setVals] = useState({}); const [err, setErr] = useState(''); const [saving, setSaving] = useState(null);
  const load = useCallback(() => api.missingShippingCosts(period).then(d => setRows(d.orders)).catch(e => setErr(e.message)), [period]);
  useEffect(() => { setRows(null); load(); }, [load]);
  const save = async r => {
    const v = vals[r.orderid] || {}; const cost = parseFloat(v.cost);
    if (!(cost >= 0)) { setErr('Enter the courier cost as a number (0 or more).'); return; }
    setErr(''); setSaving(r.orderid);
    try { await api.setShippingCost(r.orderid, cost, v.carrier); await load(); onSaved(); } catch (e) { setErr(e.message); } finally { setSaving(null); }
  };
  const set = (id, k, x) => setVals(p => ({ ...p, [id]: { ...p[id], [k]: x } }));
  if (rows === null) return <div style={{ color: C.muted }}>{err || 'Loading…'}</div>;
  return (<>
    <div style={{ color: C.muted, fontSize: 13, marginBottom: 10 }}>Shipped or delivered orders with no courier cost yet. Until you enter it, the shipping cost shown in the reports is understated.</div>
    {err && <Note tone={C.red}>{err}</Note>}
    <Table rows={rows} empty="Every shipped order in this period has a courier cost. 🎉" cols={[
      { h: 'Order', v: r => '#' + r.orderid }, { h: 'Date', v: r => dayLabel(r.day) }, { h: 'Status', v: r => r.status },
      { h: 'Charged to customer', r: true, v: r => inr(r.charged) },
      { h: 'Courier', v: r => <input style={{ ...inputStyle, width: 120 }} placeholder={r.carrier || 'optional'} value={vals[r.orderid]?.carrier || ''} onChange={e => set(r.orderid, 'carrier', e.target.value)} /> },
      { h: 'Courier cost (₹)', v: r => <input style={{ ...inputStyle, width: 100 }} inputMode="decimal" placeholder="0.00" value={vals[r.orderid]?.cost || ''} onChange={e => set(r.orderid, 'cost', e.target.value)} /> },
      { h: '', v: r => <Btn small disabled={saving === r.orderid} onClick={() => save(r)}>{saving === r.orderid ? 'Saving…' : 'Save'}</Btn> }]} />
  </>);
}

export default function Reports() {
  const [period, setPeriod] = useState(PRESETS[1].get());
  const [draft, setDraft] = useState(PRESETS[1].get());
  const [sum, setSum] = useState(null); const [daily, setDaily] = useState([]); const [sellers, setSellers] = useState([]); const [cats, setCats] = useState([]);
  const [tab, setTab] = useState('daily'); const [err, setErr] = useState(''); const [loading, setLoading] = useState(true); const [dl, setDl] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try {
      const [s, d, se, ca] = await Promise.all([api.summary(period), api.daily(period), api.bySeller(period), api.byCategory(period)]);
      setSum(s); setDaily(d.days); setSellers(se.sellers); setCats(ca.categories);
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  }, [period]);
  useEffect(() => { load(); }, [load]);

  const download = async () => {
    setDl(true);
    try {
      const blob = await api.csv(period, tab === 'seller' ? 'seller' : tab === 'category' ? 'category' : 'day');
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `deemona-${tab === 'seller' ? 'by-seller' : tab === 'category' ? 'by-category' : 'daily'}-${period.from}_to_${period.to}.csv`; a.click(); URL.revokeObjectURL(url);
    } catch (e) { setErr(e.message || 'Download failed'); } finally { setDl(false); }
  };

  const tabsRef = useRef(null);
  const goShipping = () => { setTab('shipping'); setTimeout(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); };

  const alerts = useMemo(() => !sum ? [] : [
    sum.shipping.shipments_missing_cost > 0 && <Note key="s">{sum.shipping.shipments_missing_cost} shipped order{sum.shipping.shipments_missing_cost > 1 ? 's have' : ' has'} no courier cost entered, so shipping cost and margin are overstated. <button type="button" onClick={goShipping} style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: C.blue, textDecoration: 'underline', cursor: 'pointer' }}>Enter them</button>.</Note>,
    sum.own_stock.items_missing_cost_price > 0 && <Note key="c">{sum.own_stock.items_missing_cost_price} own-stock item{sum.own_stock.items_missing_cost_price > 1 ? 's have' : ' has'} no cost price on the product, so its profit counts as 100% of the sale. Add the cost price in Products.</Note>,
    sum.commission.unrated_items > 0 && <Note key="u">{sum.commission.unrated_items} marketplace item{sum.commission.unrated_items > 1 ? 's have' : ' has'} no commission rule, so commission is counted as zero. Add a rule under Sellers → Commission.</Note>,
    sum.commission.estimated_not_yet_posted > 0 && <Note key="e" tone={C.blue}>{inr(sum.commission.estimated_not_yet_posted)} of the commission is an estimate from the current rules. It posts to the seller ledger after delivery and the payout hold.</Note>,
  ].filter(Boolean), [sum]);

  return (
    <div style={{ color: C.text, maxWidth: 1200 }}>
      <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 4px' }}>Reports</h1>
      <div style={{ color: C.muted, marginBottom: 16 }}>GMV, commission, shipping and contribution margin — each tracked on its own, then combined.</div>

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {PRESETS.map(p => { const v = p.get(); const on = v.from === period.from && v.to === period.to; return <Btn key={p.label} active={on} onClick={() => { setPeriod(v); setDraft(v); }}>{p.label}</Btn>; })}
          <span style={{ width: 12 }} />
          <label style={{ color: C.muted, fontSize: 12 }}>From <input type="date" style={inputStyle} value={draft.from} max={draft.to} onChange={e => setDraft({ ...draft, from: e.target.value })} /></label>
          <label style={{ color: C.muted, fontSize: 12 }}>To <input type="date" style={inputStyle} value={draft.to} min={draft.from} onChange={e => setDraft({ ...draft, to: e.target.value })} /></label>
          <Btn onClick={() => draft.from && draft.to && setPeriod(draft)}>Apply</Btn>
          {loading && <span style={{ color: C.muted, fontSize: 12 }}>Loading…</span>}
        </div>
      </Card>

      {err && <Note tone={C.red}>{err}</Note>}
      {sum && <>
        {alerts}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12, marginBottom: 16 }}>
          <Kpi label="Net GMV" value={inr(sum.gmv.net)} lines={[`${sum.orders.net} orders · avg ${inr(sum.orders.avg_order_value)}`, `Placed ${inr(sum.gmv.placed)} · returned ${inr(sum.gmv.returned)} · cancelled ${inr(sum.gmv.cancelled)}`]} />
          <Kpi label="Commission earned" value={inr(sum.commission.total)} lines={[`${sum.commission.take_rate_pct}% of marketplace GMV (${inr(sum.gmv.net_marketplace)})`, `Own-stock sales ${inr(sum.gmv.net_own_stock)} · profit ${inr(sum.own_stock.gross_profit)}`]} />
          <Kpi label="Shipping, net" value={inr(sum.shipping.net)} lines={[`Charged ${inr(sum.shipping.charged)}`, `Courier cost ${inr(sum.shipping.cost)}`]} />
          <Kpi label="Contribution margin" value={inr(sum.contribution_margin.amount)} lines={[`${sum.contribution_margin.pct_of_net_gmv}% of net GMV`, `GST collected ${inr(sum.tax_collected)} (not income)`]} />
        </div>

        <Card title="How contribution margin is built" sub={`${dayLabel(sum.period.from)} – ${dayLabel(sum.period.to)} · ${sum.period.days} days · ${sum.period.timezone}`}><Build s={sum} /></Card>

        <Card title="Daily trend">
          <Bars rows={daily} value={r => r.net_gmv} title="Net GMV per day" />
          <div style={{ height: 10 }} />
          <Bars rows={daily} value={r => r.contribution_margin} title="Contribution margin per day (below the line = negative)" color={C.blue} />
        </Card>

        <div ref={tabsRef} style={{ scrollMarginTop: 12 }} />
        <Card right={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[['daily', 'By day'], ['seller', 'By seller'], ['category', 'By category'], ['shipping', 'Shipping costs']].map(([k, l]) => <Btn key={k} active={tab === k} onClick={() => setTab(k)}>{l}</Btn>)}
          {tab !== 'shipping' && <Btn disabled={dl} onClick={download}>{dl ? 'Preparing…' : '⬇ CSV'}</Btn>}</div>}>
          {tab === 'daily' && <Table rows={daily.filter(d => d.orders || d.gmv_placed)} cols={[
            { h: 'Day', v: r => dayLabel(r.day) }, { h: 'Orders', r: true, v: r => r.orders }, { h: 'Net GMV', r: true, v: r => inr(r.net_gmv) },
            { h: 'Commission', r: true, v: r => inr(r.commission) }, { h: 'Own-stock profit', r: true, v: r => inr(r.own_stock_gross_profit) },
            { h: 'Ship charged', r: true, v: r => inr(r.shipping_charged) }, { h: 'Ship cost', r: true, v: r => inr(r.shipping_cost) },
            { h: 'Discounts', r: true, v: r => inr(r.discounts) }, { h: 'Contribution', r: true, v: r => <b>{inr(r.contribution_margin)}</b> }]} />}
          {tab === 'seller' && <Table rows={sellers} cols={[
            { h: 'Seller', v: r => r.seller }, { h: 'Orders', r: true, v: r => r.orders }, { h: 'Units', r: true, v: r => r.units }, { h: 'Net GMV', r: true, v: r => inr(r.net_gmv) },
            { h: 'Commission', r: true, v: r => inr(r.commission) }, { h: 'Own-stock profit', r: true, v: r => inr(r.own_stock_gross_profit) },
            { h: 'Returned', r: true, v: r => inr(r.returned_gmv) }, { h: 'Return rate', r: true, v: r => r.return_rate_pct + '%' }]} />}
          {tab === 'category' && <Table rows={cats} cols={[
            { h: 'Category', v: r => r.category }, { h: 'Units', r: true, v: r => r.units }, { h: 'Net GMV', r: true, v: r => inr(r.net_gmv) },
            { h: 'Commission', r: true, v: r => inr(r.commission) }, { h: 'Own-stock profit', r: true, v: r => inr(r.own_stock_gross_profit) }, { h: 'Returned', r: true, v: r => inr(r.returned_gmv) }]} />}
          {tab === 'shipping' && <ShippingCosts period={period} onSaved={load} />}
        </Card>

        <details style={{ color: C.muted, fontSize: 13, marginBottom: 24 }}>
          <summary style={{ cursor: 'pointer', color: C.text, fontWeight: 600 }}>How these numbers are calculated</summary>
          <ul style={{ lineHeight: 1.7, paddingLeft: 20 }}>{sum.notes.map(n => <li key={n}>{n}</li>)}</ul>
        </details>
      </>}
    </div>);
}
