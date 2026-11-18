// pages/admin/Specs.jsx — check product specifications before customers rely on them.
// AI-extracted specs start unverified. Fix anything wrong, then Verify: Compare then shows them as "Verified by Deemona".
import React, { useCallback, useEffect, useState } from 'react';
import { specsApi, TRUST } from '../../api/specsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const input = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 10px', color: C.text, fontSize: 13, boxSizing: 'border-box', fontFamily: 'inherit' };
const Btn = ({ children, onClick, disabled, kind }) => {
  const col = kind === 'danger' ? C.red : kind === 'primary' ? C.green : C.text;
  return <button disabled={disabled} onClick={onClick} style={{ background: kind === 'primary' ? C.green + '33' : 'transparent', color: col, border: `1px solid ${kind ? col : C.border}`,
    borderRadius: 8, padding: '7px 13px', fontSize: 13, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>;
};
export const TrustPill = ({ level }) => {
  const t = TRUST[level] || TRUST.none;
  return <span style={{ color: t.color, border: `1px solid ${t.color}66`, background: t.color + '1f', padding: '2px 9px', borderRadius: 10, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{t.label}</span>;
};

function Editor({ id, onClose, onChanged }) {
  const { add: toast } = useToast();
  const [p, setP] = useState(null);
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setP(null);
    specsApi.one(id).then(x => { setP(x); setRows(Object.entries(x.specs || {}).map(([k, v]) => [k, String(v)])); }).catch(e => toast(e.message, 'error'));
  }, [id]);

  const set = (i, j, v) => setRows(rs => rs.map((r, n) => n === i ? (j === 0 ? [v, r[1]] : [r[0], v]) : r));
  const save = async () => {
    setBusy(true);
    try { await specsApi.save(id, Object.fromEntries(rows.filter(([k, v]) => k.trim() && v.trim()))); toast('Saved and verified', 'success'); onChanged(); onClose(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const unverify = async () => {
    setBusy(true);
    try { await specsApi.unverify(id); toast('Marked unverified', 'success'); onChanged(); onClose(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  const bad = new Set(p?.trust?.ungrounded || []);
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', zIndex: 9999, display: 'flex', justifyContent: 'flex-end' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(560px,100%)', background: C.card, borderLeft: `1px solid ${C.border}`, height: '100%', overflowY: 'auto', padding: 20, color: C.text }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <b style={{ fontSize: 17 }}>{p ? p.name : 'Loading…'}</b>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.muted, fontSize: 20, cursor: 'pointer' }}>✕</button>
        </div>
        {p && <>
          <div style={{ color: C.muted, fontSize: 13, marginBottom: 10 }}>{[p.brand, p.categoryname].filter(Boolean).join(' · ')} · <TrustPill level={p.trust.level} /></div>
          <div style={{ fontSize: 12, color: C.muted, textTransform: 'uppercase', margin: '14px 0 4px' }}>Product description (the source)</div>
          <div style={{ fontSize: 13, whiteSpace: 'pre-wrap', maxHeight: 180, overflowY: 'auto', background: C.input, borderRadius: 8, padding: 10 }}>{p.description || 'No description.'}</div>
          <div style={{ fontSize: 12, color: C.muted, textTransform: 'uppercase', margin: '16px 0 6px' }}>Specifications</div>
          {bad.size > 0 && <div style={{ color: C.amber, fontSize: 12, marginBottom: 8 }}>Highlighted rows were not found in the name or description. Check them against the manufacturer.</div>}
          {rows.map((r, i) => (
            <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
              <input value={r[0]} onChange={e => set(i, 0, e.target.value)} placeholder="Name" style={{ ...input, width: '38%', borderColor: bad.has(r[0]) ? C.amber : C.border }} />
              <input value={r[1]} onChange={e => set(i, 1, e.target.value)} placeholder="Value" style={{ ...input, flex: 1, borderColor: bad.has(r[0]) ? C.amber : C.border }} />
              <button onClick={() => setRows(rs => rs.filter((_, n) => n !== i))} aria-label="Remove row" style={{ background: 'none', border: 'none', color: C.red, cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>))}
          <Btn onClick={() => setRows(rs => [...rs, ['', '']])}>+ Add row</Btn>
          <div style={{ display: 'flex', gap: 8, marginTop: 20, flexWrap: 'wrap' }}>
            <Btn kind="primary" disabled={busy || !rows.some(r => r[0].trim() && r[1].trim())} onClick={save}>Save &amp; verify</Btn>
            {p.specsstatus === 'verified' && <Btn disabled={busy} onClick={unverify}>Mark unverified</Btn>}
          </div>
        </>}
      </div>
    </div>
  );
}

// Verify every unverified product whose specs all match its own listing text. Preview first, then confirm.
function BulkVerify({ onClose, onDone }) {
  const { add: toast } = useToast();
  const [cat, setCat] = useState('');
  const [minSpecs, setMinSpecs] = useState(1);
  const [pv, setPv] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let off = false; setPv(null);
    specsApi.bulkVerify({ dryRun: true, category: cat || undefined, minSpecs }).then(d => { if (!off) setPv(d); }).catch(e => toast(e.message, 'error'));
    return () => { off = true; }; }, [cat, minSpecs]);
  const apply = async () => {
    setBusy(true);
    try { const d = await specsApi.bulkVerify({ dryRun: false, category: cat || undefined, minSpecs }); toast(`${d.verified} ${d.verified === 1 ? 'product' : 'products'} verified`, 'success'); onDone(); onClose(); }
    catch (e) { toast(e.message, 'error'); setBusy(false); }
  };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 22, width: 520, maxWidth: '100%', color: C.text }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Verify all well-grounded specs</h2>
        <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.55 }}>This verifies products whose <b>every</b> spec value is written in the product's own name or description. It confirms the specs match your listing — <b>not</b> that the listing itself is correct. Customers will then see "Verified by Deemona".</p>
        {!pv ? <div style={{ color: C.muted, padding: '12px 0' }}>Checking…</div> : (<>
          <div style={{ margin: '10px 0' }}>
            <label style={{ fontSize: 12, color: C.muted }}>Category </label>
            <select value={cat} onChange={e => setCat(e.target.value)} style={{ ...input, marginLeft: 6 }}>
              <option value="">All categories</option>
              {pv.byCategory.map(b => <option key={b.name} value={b.name}>{b.name} ({b.count})</option>)}
            </select>
          </div>
          <div style={{ margin: '10px 0' }}>
            <label style={{ fontSize: 12, color: C.muted }}>Minimum specs per product </label>
            <select value={minSpecs} onChange={e => setMinSpecs(Number(e.target.value))} style={{ ...input, marginLeft: 6 }}>
              <option value={1}>1 or more</option>
              <option value={2}>2 or more</option>
              <option value={3}>3 or more</option>
            </select>
          </div>
          <div style={{ fontSize: 15, margin: '8px 0' }}><b style={{ color: C.green }}>{pv.eligible}</b> {pv.eligible === 1 ? 'product' : 'products'} will be verified</div>
          {pv.sample.length > 0 && <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>For example: {pv.sample.join(' · ')}</div>}
          <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.6 }}>Left alone: {pv.needsChecking} with unconfirmed values (review these by hand), {pv.tooFewSpecs} with fewer than {pv.minSpecs} specs.</div>
        </>)}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn kind="primary" disabled={busy || !pv || !pv.eligible} onClick={apply}>{busy ? 'Verifying…' : `Verify ${pv?.eligible || 0} ${pv?.eligible === 1 ? 'product' : 'products'}`}</Btn>
        </div>
      </div>
    </div>
  );
}

export default function Specs() {
  const { add: toast } = useToast();
  const [status, setStatus] = useState('check');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [sel, setSel] = useState(null);
  const [bulk, setBulk] = useState(false);

  const load = useCallback(async () => {
    try { setData(await specsApi.review({ status, q: q || undefined, page, limit: 25 })); } catch (e) { toast(e.message, 'error'); }
  }, [status, q, page]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, q]);

  const c = data?.counts || {};
  const tabs = [['check', 'Needs checking'], ['ai', `All unverified${c.ai ? ` (${c.ai})` : ''}`], ['verified', `Verified${c.verified ? ` (${c.verified})` : ''}`], ['none', `No specs${c.none ? ` (${c.none})` : ''}`]];

  return (
    <div className="page-enter" style={{ color: C.text }}>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>Product specs review</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '2px 0 18px' }}>AI-extracted specs can be wrong. Check them against the manufacturer, then verify. Customers see verified specs as "Verified by Deemona" on Compare.</p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
        {tabs.map(([k, l]) => <button key={k} onClick={() => setStatus(k)} style={{ padding: '7px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer',
          background: status === k ? C.blue + '33' : 'transparent', color: status === k ? C.blue : C.text, border: `1px solid ${status === k ? C.blue : C.border}` }}>{l}</button>)}
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or brand" style={{ ...input, marginLeft: 'auto', width: 220 }} />
        {c.ai > 0 && <Btn kind="primary" onClick={() => setBulk(true)}>Verify all well-grounded…</Btn>}
      </div>
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '8px 16px' }}>
        {!data ? <div style={{ padding: 16, color: C.muted }}>Loading…</div> : !data.products.length ? <div style={{ padding: 16, color: C.muted }}>Nothing here.</div> : (
          <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr>{['Product', 'Category', 'Specs', 'Status'].map(h => <th key={h} style={{ textAlign: 'left', padding: '10px 8px', color: C.muted, fontSize: 11, textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>)}</tr></thead>
            <tbody>{data.products.map(r => (
              <tr key={r.productid} onClick={() => setSel(r.productid)} style={{ cursor: 'pointer' }}>
                <td style={{ padding: '10px 8px', borderBottom: `1px solid ${C.border}` }}>{r.name}</td>
                <td style={{ padding: '10px 8px', borderBottom: `1px solid ${C.border}`, color: C.muted }}>{r.categoryname || '—'}</td>
                <td style={{ padding: '10px 8px', borderBottom: `1px solid ${C.border}` }}>{Object.keys(r.specs || {}).length}{r.trust.ungrounded.length ? <span style={{ color: C.amber }}> ({r.trust.ungrounded.length} unconfirmed)</span> : ''}</td>
                <td style={{ padding: '10px 8px', borderBottom: `1px solid ${C.border}` }}><TrustPill level={r.trust.level} /></td>
              </tr>))}</tbody></table></div>)}
        {data && data.pagination.pages > 1 && <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 0', color: C.muted, fontSize: 13 }}>
          <Btn disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Btn> Page {page} of {data.pagination.pages}
          <Btn disabled={page >= data.pagination.pages} onClick={() => setPage(p => p + 1)}>Next</Btn></div>}
      </div>
      {bulk && <BulkVerify onClose={() => setBulk(false)} onDone={load} />}
      {sel && <Editor id={sel} onClose={() => setSel(null)} onChanged={load} />}
    </div>
  );
}
