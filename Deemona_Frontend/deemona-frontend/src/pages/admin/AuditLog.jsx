// pages/admin/AuditLog.jsx — read-only history of every money-related change: who did what, when, how much, before and after.
import React, { useCallback, useEffect, useState } from 'react';
import { auditApi } from '../../api/opsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5' };
const inr = n => n == null ? '' : '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const when = d => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const input = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', color: C.text, fontSize: 13, boxSizing: 'border-box', fontFamily: 'inherit' };
const Btn = ({ children, onClick, disabled }) => <button disabled={disabled} onClick={onClick} style={{ background: 'transparent', color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>;

export default function AdminAuditLog() {
  const { add: toast } = useToast();
  const [f, setF] = useState({ action: '', entityType: '', entityId: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    try {
      const p = { page, limit: 25 }; Object.entries(f).forEach(([k, v]) => { if (v) p[k] = v; });
      setD(await auditApi.list(p));
    } catch (e) { toast(e.message, 'error'); }
  }, [f, page]);
  useEffect(() => { load(); }, [load]);
  const set = k => e => { setPage(1); setF({ ...f, [k]: e.target.value }); };
  const th = h => <th key={h} style={{ textAlign: 'left', padding: '10px 8px', color: C.muted, fontWeight: 600, fontSize: 12 }}>{h}</th>;
  const td = (v, i) => <td key={i} style={{ padding: '9px 8px', borderBottom: `1px solid ${C.border}`, verticalAlign: 'top' }}>{v}</td>;
  const pg = d?.pagination;

  return (
    <div className="page-enter" style={{ color: C.text }}>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>Audit log</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '2px 0 14px' }}>Every refund, payout, write-off, commission and settlement change. Entries cannot be edited or deleted.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <select style={input} value={f.action} onChange={set('action')} aria-label="Action"><option value="">All actions</option>{(d?.actions || []).map(a => <option key={a}>{a}</option>)}</select>
        <input style={{ ...input, width: 130 }} placeholder="Record type" value={f.entityType} onChange={set('entityType')} />
        <input style={{ ...input, width: 100 }} placeholder="Record id" value={f.entityId} onChange={set('entityId')} />
        <input style={input} type="date" value={f.from} onChange={set('from')} aria-label="From" />
        <input style={input} type="date" value={f.to} onChange={set('to')} aria-label="To" />
      </div>
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '8px 16px' }}>
        {!d ? <div style={{ padding: 16, color: C.muted }}>Loading…</div> : !d.entries.length ? <div style={{ padding: 16, color: C.muted }}>No entries match.</div> :
          <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}><thead><tr>{['When', 'Who', 'Action', 'Record', 'Amount', 'Note', ''].map(th)}</tr></thead>
            <tbody>{d.entries.map(e => <React.Fragment key={e.auditid}><tr>{[when(e.occurredat), <span>{e.actoremail || e.actortype}<div style={{ color: C.muted, fontSize: 11 }}>{e.actorrole || ''}{e.ip ? ` · ${e.ip}` : ''}</div></span>, e.action, `${e.entitytype} ${e.entityid || ''}`, inr(e.amount), <span style={{ color: C.muted }}>{e.note || ''}</span>,
              (e.beforevalue || e.aftervalue) ? <Btn onClick={() => setOpen(open === e.auditid ? null : e.auditid)}>{open === e.auditid ? 'Hide' : 'Details'}</Btn> : ''].map(td)}</tr>
              {open === e.auditid && <tr><td colSpan={7} style={{ padding: 10, background: C.input, fontFamily: 'monospace', fontSize: 12 }}>
                {e.beforevalue && <div><b>Before:</b> {JSON.stringify(e.beforevalue)}</div>}{e.aftervalue && <div><b>After:</b> {JSON.stringify(e.aftervalue)}</div>}</td></tr>}</React.Fragment>)}</tbody></table></div>}
      </div>
      {pg && pg.pages > 1 && <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}><Btn disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn><span style={{ color: C.muted, fontSize: 12 }}>Page {pg.page} of {pg.pages} · {pg.total} entries</span><Btn disabled={page >= pg.pages} onClick={() => setPage(page + 1)}>Next</Btn></div>}
    </div>
  );
}
