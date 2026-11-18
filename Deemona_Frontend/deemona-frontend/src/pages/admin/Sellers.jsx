// pages/admin/Sellers.jsx — admin management of the seller marketplace
// Tabs: Sellers (KYC review + status) · Listings (approval queue) · Commission · Payouts (ledger + settlements)
import React, { useCallback, useEffect, useState } from 'react';
import { adminSellerApi as api, openBlob } from '../../api/sellerApi.js';
import { Categories } from '../../api/index.js';

const C = { bg: '#0f172a', card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299',
  blue: '#5b8df6', green: '#34d399', gold: '#f9a825', rose: '#ff6b8a' };
const tone = s => ({ active: C.green, approved: C.green, paid: C.green, available: C.green, settled: C.green,
  pending: C.gold, under_review: C.gold, submitted: C.gold, draft: C.muted, unrated: C.gold,
  rejected: C.rose, suspended: C.rose, reversed: C.rose, cancelled: C.rose }[s] || C.muted);
const Badge = ({ t }) => <span style={{ padding: '2px 9px', borderRadius: 20, fontSize: 11, fontWeight: 700, color: tone(t), background: tone(t) + '1f', border: `1px solid ${tone(t)}40` }}>{String(t).replace('_', ' ')}</span>;
const Card = ({ title, children, right }) => (
  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '16px 20px', marginBottom: 16 }}>
    {(title || right) && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><div style={{ fontWeight: 700 }}>{title}</div>{right}</div>}{children}</div>);
const Btn = ({ children, onClick, color = C.blue, disabled, small }) => (
  <button disabled={disabled} onClick={onClick} style={{ background: color + '22', color, border: `1px solid ${color}55`, borderRadius: 8, padding: small ? '4px 10px' : '8px 14px', fontSize: small ? 12 : 13, fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>);
const inputStyle = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', color: C.text, fontSize: 13 };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const fd = d => d ? new Date(d).toLocaleDateString('en-IN') : '';
const Table = ({ cols, rows, empty = 'Nothing here.' }) => rows?.length ? (
  <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
    <thead><tr>{cols.map(c => <th key={c.h} style={{ textAlign: 'left', padding: '8px 10px', color: C.muted, fontSize: 11, textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{c.h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{cols.map(c => <td key={c.h} style={{ padding: '9px 10px', borderBottom: `1px solid ${C.border}`, verticalAlign: 'top' }}>{c.v(r)}</td>)}</tr>)}</tbody></table></div>)
  : <div style={{ color: C.muted }}>{empty}</div>;

function useMsg() {
  const [m, setM] = useState(null);
  const node = m && <div style={{ margin: '0 0 12px', padding: '9px 12px', borderRadius: 8, fontSize: 13, background: (m.err ? C.rose : C.green) + '22', color: m.err ? C.rose : C.green }}>{m.text}</div>;
  return [node, (text, err) => setM({ text, err: !!err }), () => setM(null)];
}

// ── Sellers ──────────────────────────────────────────────────
function SellersTab() {
  const [status, setStatus] = useState(''); const [rows, setRows] = useState([]); const [sel, setSel] = useState(null); const [detail, setDetail] = useState(null); const [perf, setPerf] = useState(null);
  const [msgNode, say, clear] = useMsg();
  const load = useCallback(() => api.sellers(status).then(setRows).catch(e => say(e.message, true)), [status]);
  useEffect(() => { load(); }, [load]);
  const open = async id => { setSel(id); clear(); try { const [d, p] = await Promise.all([api.seller(id), api.performance(id)]); setDetail(d); setPerf(p); } catch (e) { say(e.message, true); } };
  const act = async (fn, ok) => { clear(); try { await fn(); load(); if (sel) await open(sel); say(ok); } catch (e) { say(e.message, true); } };
  const setSt = (id, s) => { const reason = s === 'active' ? undefined : window.prompt(`Reason for marking ${s} (shown to you only):`) ?? undefined; if (s !== 'active' && reason === undefined) return; act(() => api.setStatus(id, s, reason), `Seller ${s}.`); };
  const review = (id, d, dec) => { const note = dec === 'rejected' ? window.prompt('Why is this rejected? (seller can see this)') : ''; if (dec === 'rejected' && !note) return; act(() => api.reviewDoc(id, d, dec, note), `Document ${dec}.`); };
  return (<>
    {msgNode}
    <Card title="Sellers" right={<select style={inputStyle} value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{['pending', 'under_review', 'active', 'suspended', 'rejected'].map(s => <option key={s}>{s}</option>)}</select>}>
      <Table rows={rows} cols={[{ h: 'Business', v: r => r.businessname }, { h: 'Contact', v: r => `${r.contactname} · ${r.email}` }, { h: 'Status', v: r => <Badge t={r.status} /> }, { h: 'Joined', v: r => fd(r.createdat) },
        { h: '', v: r => <Btn small onClick={() => open(r.sellerid)}>Review</Btn> }]} empty="No sellers." />
    </Card>
    {detail && <Card title={`${detail.seller.businessname} — ${detail.seller.email}`} right={<Badge t={detail.seller.status} />}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 8, fontSize: 13, marginBottom: 14 }}>
        {[['PAN', detail.seller.pannumber], ['GSTIN', detail.seller.gstnumber], ['City', detail.seller.city], ['Pincode', detail.seller.pincode], ['Account holder', detail.seller.beneficiaryname],
          ['IFSC', detail.seller.ifsc], ['Bank a/c (last 4)', detail.seller.bankaccountlast4]].map(([k, v]) => <div key={k}><div style={{ color: C.muted, fontSize: 11 }}>{k}</div>{v || '—'}</div>)}
      </div>
      {perf && <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13, marginBottom: 14, color: C.muted }}>
        <span>Items sold <b style={{ color: C.text }}>{perf.itemssold}</b></span><span>Delivered <b style={{ color: C.text }}>{perf.delivered}</b></span>
        <span>Cancel rate <b style={{ color: C.text }}>{perf.cancelRatePct ?? '—'}{perf.cancelRatePct != null && '%'}</b></span>
        <span>Return rate <b style={{ color: C.text }}>{perf.returnRatePct ?? '—'}{perf.returnRatePct != null && '%'}</b></span></div>}
      <div style={{ fontWeight: 700, marginBottom: 6 }}>KYC documents</div>
      <Table rows={detail.kycDocuments} cols={[{ h: 'Type', v: r => r.doctype.replace(/_/g, ' ') }, { h: 'File', v: r => r.hasfile
          ? <Btn small onClick={() => api.kycFile(r.docid).then(openBlob).catch(e => alert(e?.message || e?.error || 'Could not open the document'))}>View</Btn>
          : r.docurl?.startsWith('https://') ? <a href={r.docurl} target="_blank" rel="noreferrer noopener" style={{ color: C.blue }}>Open link</a> : '' },
        { h: 'Status', v: r => <Badge t={r.status} /> }, { h: 'Note', v: r => r.reviewnote || '' },
        { h: '', v: r => <span style={{ display: 'flex', gap: 6 }}>{r.status !== 'approved' && <Btn small color={C.green} onClick={() => review(detail.seller.sellerid, r.docid, 'approved')}>Approve</Btn>}{r.status !== 'rejected' && <Btn small color={C.rose} onClick={() => review(detail.seller.sellerid, r.docid, 'rejected')}>Reject</Btn>}</span> }]} empty="No documents submitted yet." />
      <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        <Btn color={C.green} onClick={() => setSt(detail.seller.sellerid, 'active')}>Activate seller</Btn>
        <Btn color={C.gold} onClick={() => setSt(detail.seller.sellerid, 'suspended')}>Suspend (hides listings)</Btn>
        <Btn color={C.rose} onClick={() => setSt(detail.seller.sellerid, 'rejected')}>Reject seller</Btn>
      </div>
      <div style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>Activation requires approved PAN, bank proof, and a GST certificate or business registration. Status changes need an admin or super_admin account.</div>
    </Card>}
  </>);
}

// ── Listings ─────────────────────────────────────────────────
function ListingsTab() {
  const [rows, setRows] = useState([]); const [msgNode, say, clear] = useMsg();
  const load = () => api.listings('pending').then(setRows).catch(e => say(e.message, true));
  useEffect(() => { load(); }, []);
  const act = async (fn, ok) => { clear(); try { await fn(); say(ok); load(); } catch (e) { say(e.message, true); } };
  return (<>{msgNode}<Card title="Listings awaiting approval">
    <Table rows={rows} empty="Queue is empty." cols={[{ h: 'Seller', v: r => r.businessname }, { h: 'Product', v: r => <><b>{r.name}</b><div style={{ color: C.muted, fontSize: 12 }}>{r.brand} {r.sku && `· ${r.sku}`}</div></> },
      { h: 'Price / MRP', v: r => `${inr(r.price)} / ${inr(r.mrp)}` }, { h: 'Stock', v: r => r.stockquantity }, { h: 'Description', v: r => <span style={{ color: C.muted }}>{(r.description || '').slice(0, 120)}</span> },
      { h: '', v: r => <span style={{ display: 'flex', gap: 6 }}>
        <Btn small color={C.green} onClick={() => act(() => api.approveListing(r.sellerproductid), 'Approved and published to the store.')}>Approve &amp; publish</Btn>
        <Btn small color={C.rose} onClick={() => { const reason = window.prompt('Reason for rejection (the seller will see this):'); if (reason) act(() => api.rejectListing(r.sellerproductid, reason), 'Rejected.'); }}>Reject</Btn></span> }]} />
    <div style={{ color: C.muted, fontSize: 12, marginTop: 10 }}>Check the product is genuine, correctly categorised and fairly priced. Approving makes it visible to customers immediately.</div>
  </Card></>);
}

// ── Commission ───────────────────────────────────────────────
function CommissionTab() {
  const [rules, setRules] = useState([]); const [cats, setCats] = useState([]); const [sellers, setSellers] = useState([]);
  const [f, setF] = useState({ ratePercent: '', categoryId: '', sellerId: '' }); const [eff, setEff] = useState(null);
  const [msgNode, say, clear] = useMsg();
  const load = () => api.rules().then(setRules).catch(e => say(e.message, true));
  useEffect(() => {
    load();
    Categories.list().then(r => { const d = r?.data ?? r; setCats((Array.isArray(d?.[0]) ? d[0] : Array.isArray(d) ? d : []).map(c => ({ id: c.categoryid ?? c.CategoryID, name: c.categoryname ?? c.CategoryName }))); }).catch(() => {});
    api.sellers('').then(r => setSellers(Array.isArray(r) ? r : r?.sellers || [])).catch(() => {});
  }, []);
  // Show the rate that would apply to the current selection (seller rule > category rule > default).
  useEffect(() => {
    let off = false;
    api.effectiveRate({ categoryId: f.categoryId || undefined, sellerId: f.sellerId || undefined }).then(r => { if (!off) setEff(r); }).catch(() => { if (!off) setEff(null); });
    return () => { off = true; };
  }, [f.categoryId, f.sellerId, rules]);
  const catName = id => cats.find(c => String(c.id) === String(id))?.name || `Category #${id}`;
  const sellerName = id => { const s = sellers.find(x => String(x.sellerid) === String(id)); return s ? s.businessname : `Seller #${id}`; };
  const add = async e => { e.preventDefault(); clear(); try {
    await api.addRule({ ratePercent: Number(f.ratePercent), categoryId: f.categoryId ? Number(f.categoryId) : null, sellerId: f.sellerId ? Number(f.sellerId) : null });
    say('Rule saved. It applies to future ledger entries only.'); setF({ ratePercent: '', categoryId: '', sellerId: '' }); load(); } catch (x) { say(x.message, true); } };
  const remove = async r => { if (!window.confirm('Remove this rule? New earnings will use the next rule that applies.')) return; clear();
    try { await api.removeRule(r.ruleid); say('Rule removed.'); load(); } catch (x) { say(x.message, true); } };
  return (<>{msgNode}
    <Card title="Active commission rules"><Table rows={rules} empty="No rules — earnings will be recorded as 'unrated'." cols={[
      { h: 'Applies to', v: r => r.sellerid ? `${sellerName(r.sellerid)}${r.categoryid ? ` · ${catName(r.categoryid)}` : ' · all categories'}` : r.categoryid ? catName(r.categoryid) : 'Platform default (everything else)' },
      { h: 'Rate', v: r => <b>{Number(r.ratepercent)}%</b> }, { h: 'Since', v: r => fd(r.createdat) },
      { h: '', v: r => (r.sellerid || r.categoryid) ? <Btn small color={C.rose} onClick={() => remove(r)}>Remove</Btn> : <span style={{ color: C.muted, fontSize: 12 }}>change below</span> }]} />
      <div style={{ color: C.muted, fontSize: 12, marginTop: 10 }}>Order of precedence: seller-specific → category → platform default. Changes apply to future ledger entries only.</div></Card>
    <Card title="Add or change a rule">
      <form onSubmit={add} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
        <label style={{ fontSize: 12, color: C.muted, display: 'flex', flexDirection: 'column', gap: 4 }}>Rate %
          <input required type="number" min="0" max="100" step="0.01" value={f.ratePercent} onChange={e => setF({ ...f, ratePercent: e.target.value })} style={{ ...inputStyle, width: 100 }} /></label>
        <label style={{ fontSize: 12, color: C.muted, display: 'flex', flexDirection: 'column', gap: 4 }}>Category
          <select value={f.categoryId} onChange={e => setF({ ...f, categoryId: e.target.value })} style={{ ...inputStyle, width: 220 }}>
            <option value="">All categories (default)</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label style={{ fontSize: 12, color: C.muted, display: 'flex', flexDirection: 'column', gap: 4 }}>Seller
          <select value={f.sellerId} onChange={e => setF({ ...f, sellerId: e.target.value })} style={{ ...inputStyle, width: 220 }}>
            <option value="">All sellers</option>{sellers.map(x => <option key={x.sellerid} value={x.sellerid}>{x.businessname}</option>)}</select></label>
        <Btn color={C.green}>Save rule</Btn>
      </form>
      <div style={{ color: C.muted, fontSize: 12, marginTop: 10 }}>{eff ? (eff.ratePercent === null ? 'No rule applies to this selection yet.' : `Right now this selection earns ${eff.ratePercent}% commission.`) : ''}</div>
    </Card>
  </>);
}

// ── Payouts ──────────────────────────────────────────────────
function PayoutsTab() {
  const [rows, setRows] = useState([]); const [f, setF] = useState({ sellerId: '', periodStart: '', periodEnd: '' }); const [msgNode, say, clear] = useMsg(); const [accr, setAccr] = useState(null);
  const load = () => api.settlements().then(setRows).catch(e => say(e.message, true));
  useEffect(() => { load(); }, []);
  const act = async (fn, ok) => { clear(); try { const r = await fn(); say(ok); load(); return r; } catch (e) { say(e.message, true); } };
  const accrue = async () => { const r = await act(() => api.accrue(), 'Ledger updated.'); if (r) setAccr(r); };
  const create = async e => { e.preventDefault(); await act(() => api.createSettlement({ sellerId: Number(f.sellerId), periodStart: f.periodStart, periodEnd: f.periodEnd }), 'Settlement drafted.'); };
  return (<>{msgNode}
    <Card title="1 · Update seller earnings" right={<Btn color={C.blue} onClick={accrue}>Run accrual now</Btn>}>
      <div style={{ color: C.muted, fontSize: 13 }}>Posts earnings for delivered orders (after the payout hold), reverses returned or refunded ones, and flags paid-out earnings that need recovering. Safe to run repeatedly.</div>
      {accr && <div style={{ marginTop: 10, fontSize: 13 }}>New entries <b>{accr.posted}</b> · Awaiting commission rate <b>{accr.unrated}</b> · Reversed <b>{accr.reversed}</b> · Need clawback <b style={{ color: accr.settledEntriesNeedingClawback?.length ? C.rose : C.text }}>{accr.settledEntriesNeedingClawback?.length || 0}</b>
        {accr.settledEntriesNeedingClawback?.length > 0 && <div style={{ color: C.rose, marginTop: 6 }}>Already paid but the order was returned/refunded — recover manually from: {accr.settledEntriesNeedingClawback.map(c => `seller #${c.sellerid} (order #${c.orderid}, ${inr(c.sellernet)})`).join('; ')}</div>}</div>}
    </Card>
    <Card title="2 · Create a settlement for a seller">
      <form onSubmit={create} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
        <label style={{ fontSize: 11, color: C.muted }}>Seller ID<br /><input required type="number" style={{ ...inputStyle, width: 110 }} value={f.sellerId} onChange={e => setF({ ...f, sellerId: e.target.value })} /></label>
        <label style={{ fontSize: 11, color: C.muted }}>From<br /><input required type="date" style={inputStyle} value={f.periodStart} onChange={e => setF({ ...f, periodStart: e.target.value })} /></label>
        <label style={{ fontSize: 11, color: C.muted }}>To<br /><input required type="date" style={inputStyle} value={f.periodEnd} onChange={e => setF({ ...f, periodEnd: e.target.value })} /></label>
        <Btn color={C.green}>Create draft</Btn></form></Card>
    <Card title="3 · Approve and record payouts">
      <Table rows={rows} empty="No settlements yet." cols={[{ h: '#', v: r => r.settlementid }, { h: 'Seller', v: r => r.businessname }, { h: 'Period', v: r => `${fd(r.periodstart)} – ${fd(r.periodend)}` },
        { h: 'Sales', v: r => inr(r.grossamount) }, { h: 'Commission', v: r => inr(r.commissionamount) }, { h: 'Pay seller', v: r => <b>{inr(r.netamount)}</b> }, { h: 'Status', v: r => <Badge t={r.status} /> },
        { h: '', v: r => <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {r.status === 'draft' && <Btn small color={C.green} onClick={() => act(() => api.approveSettlement(r.settlementid), 'Approved.')}>Approve</Btn>}
          {r.status === 'approved' && <Btn small color={C.green} onClick={() => { const ref = window.prompt('Bank transfer / UTR reference for the payment you made:'); if (ref) act(() => api.markPaid(r.settlementid, ref), 'Marked as paid.'); }}>Mark paid</Btn>}
          {['draft', 'approved'].includes(r.status) && <Btn small color={C.rose} onClick={() => { if (window.confirm('Cancel this settlement and release its earnings?')) act(() => api.cancelSettlement(r.settlementid), 'Cancelled.'); }}>Cancel</Btn>}
          {r.payoutreference && <span style={{ color: C.muted, fontSize: 12 }}>Ref {r.payoutreference}</span>}</span> }]} />
      <div style={{ color: C.muted, fontSize: 12, marginTop: 10 }}><b>This screen does not send money.</b> Pay the seller from your bank first, then use “Mark paid” to record the reference.</div></Card></>);
}

const TABS = [['Sellers', SellersTab], ['Listings', ListingsTab], ['Commission', CommissionTab], ['Payouts', PayoutsTab]];
export default function AdminSellers() {
  const [tab, setTab] = useState(0); const Active = TABS[tab][1];
  return (
    <div style={{ padding: 24, color: C.text, background: C.bg, minHeight: '100%' }}>
      <h2 style={{ margin: '0 0 4px' }}>Sellers</h2>
      <div style={{ color: C.muted, fontSize: 13, marginBottom: 16 }}>Review sellers and listings, set commission, and record payouts.</div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {TABS.map(([n], i) => <button key={n} onClick={() => setTab(i)} style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid ${i === tab ? C.blue : C.border}`, background: i === tab ? C.blue + '22' : 'transparent', color: i === tab ? C.blue : C.muted, fontWeight: 700, cursor: 'pointer' }}>{n}</button>)}
      </div>
      <Active key={tab} />
    </div>
  );
}
