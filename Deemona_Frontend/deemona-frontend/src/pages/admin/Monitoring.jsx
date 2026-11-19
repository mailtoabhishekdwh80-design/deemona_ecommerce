// pages/admin/Monitoring.jsx — is everything working right now? Read-only except "Check now" and "Send test alarm".
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { monitorApi } from '../../api/opsApi.js';
import { useToast } from '../../context/ToastContext.jsx';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const SEV = { critical: [C.red, 'Critical'], warn: [C.amber, 'Needs a look'], info: [C.blue, 'FYI'], ok: [C.green, 'OK'] };
const card = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '14px 16px' };
const th = { textAlign: 'left', padding: '9px 8px', color: C.muted, fontWeight: 600, fontSize: 12 };
const td = { padding: '9px 8px', borderBottom: `1px solid ${C.border}`, fontSize: 13, verticalAlign: 'top' };
const when = d => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '–';
const ago = d => { if (!d) return 'never'; const m = Math.round((Date.now() - new Date(d).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const dur = s => s < 3600 ? `${Math.round(s / 60)} min` : s < 172800 ? `${Math.round(s / 3600)} h` : `${Math.round(s / 86400)} days`;
const Chip = ({ sev, children }) => <span style={{ color: SEV[sev][0], border: `1px solid ${SEV[sev][0]}66`, background: SEV[sev][0] + '1f', padding: '2px 9px', borderRadius: 10, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{children || SEV[sev][1]}</span>;
const Tile = ({ label, value, sub, color }) => <div style={{ ...card, flex: '1 1 150px' }}><div style={{ fontSize: 12, color: C.muted }}>{label}</div><div style={{ fontSize: 22, fontWeight: 700, color: color || C.text, marginTop: 2 }}>{value}</div>{sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{sub}</div>}</div>;
const H = ({ children, note }) => <div style={{ margin: '24px 0 8px' }}><div style={{ fontWeight: 700, fontSize: 15 }}>{children}</div>{note && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{note}</div>}</div>;
const Btn = ({ children, onClick, disabled }) => <button disabled={disabled} onClick={onClick} style={{ background: 'transparent', color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 13px', fontSize: 13, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>;

function Traffic({ rows }) {
  const max = Math.max(1, ...rows.map(r => r.n));
  return (
    <div role="img" aria-label="Requests per minute, last 30 minutes" style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 80 }}>
      {rows.map(r => <div key={r.minute} title={`${new Date(r.minute).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}: ${r.n} requests, ${r.errors} server errors`} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <div style={{ height: `${(r.n / max) * 100}%`, minHeight: r.n ? 2 : 0, background: r.errors ? C.red : C.blue, borderRadius: '3px 3px 0 0' }} />
      </div>)}
    </div>
  );
}

export default function Monitoring() {
  const { add: toast } = useToast(); const nav = useNavigate();
  const [d, setD] = useState(null); const [probe, setProbe] = useState(null); const [busy, setBusy] = useState('');
  const load = useCallback(async () => { try { setD(await monitorApi.overview()); } catch (e) { toast(e.message, 'error'); } }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const runProbe = async () => { setBusy('probe'); try { setProbe(await monitorApi.probe()); } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); } };
  const testAlert = async () => { setBusy('alert'); try { const r = await monitorApi.testAlert(); toast(`Test alarm sent to ${r.sentTo}`, 'success'); } catch (e) { toast(e.message || 'The server did not answer. Try again in a minute.', 'error'); } finally { setBusy(''); } };

  if (!d) return <div style={{ color: C.muted }}>Loading…</div>;
  const [sc, st] = SEV[d.status];
  const banner = { ok: 'All clear. Nothing needs your attention right now.', warn: 'Some things need a look.', critical: 'Something needs attention now.' }[d.status];
  const r = d.requests;
  return (
    <div className="page-enter" style={{ color: C.text }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>Monitor</h1>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: C.muted }}>Updated {when(d.generatedAt)} · refreshes every minute</span>
        <Btn onClick={load}>Refresh</Btn>
      </div>
      <div role="status" style={{ ...card, marginTop: 14, borderColor: sc + '88', background: sc + '14', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ width: 12, height: 12, borderRadius: 6, background: sc, flex: '0 0 auto' }} />
        <div><div style={{ fontWeight: 700, color: sc }}>{st === 'OK' ? 'Healthy' : st}</div><div style={{ fontSize: 13 }}>{banner}</div></div>
      </div>

      <H note="Each row is something to look at. Critical ones are also emailed to SECURITY_ALERT_EMAIL.">Alarms</H>
      <div style={card}>
        {!d.alarms.length ? <div style={{ color: C.muted, fontSize: 13 }}>No alarms.</div> : d.alarms.map(a => (
          <div key={a.key} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: `1px solid ${C.border}`, alignItems: 'flex-start' }}>
            <Chip sev={a.severity} />
            <div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 600 }}>{a.title}{a.count > 1 ? ` (${a.count})` : ''}</div><div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{a.detail}</div></div>
            {a.link && <Btn onClick={() => nav(a.link)}>Open</Btn>}
          </div>))}
      </div>

      <H note="Asks the database and the payment gateways right now. Takes a few seconds.">Live checks</H>
      <div style={{ ...card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <Btn onClick={runProbe} disabled={busy === 'probe'}>{busy === 'probe' ? 'Checking… (up to 20 seconds)' : 'Check now'}</Btn>
        {probe && Object.entries({ database: 'Database', razorpay: 'Razorpay', stripe: 'Stripe', email: 'Email' }).map(([k, label]) => { const p = probe[k];
          const sev = p.ok === null ? 'info' : p.ok ? 'ok' : 'critical';
          return <span key={k} title={p.error || p.note || ''} style={{ fontSize: 13, display: 'inline-flex', gap: 6, alignItems: 'center' }}><Chip sev={sev}>{p.ok === null ? 'not set up' : p.ok ? 'working' : 'failing'}</Chip>{label}{p.ms !== undefined && p.ok ? <span style={{ color: C.muted }}>{p.ms} ms</span> : null}{p.error && <span style={{ color: C.red }}>{p.error}</span>}</span>; })}
        {!probe && <span style={{ fontSize: 13, color: C.muted }}>Not run yet.</span>}
      </div>

      <H note={`Counted since the server last started (${when(r.since)}); a deploy resets these numbers.`}>Website traffic (last hour)</H>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Tile label="Requests" value={r.total} sub="all API calls" />
        <Tile label="Server errors" value={r.serverErrors} sub={`${r.errorRatePct}% of requests`} color={r.serverErrors ? C.red : undefined} />
        <Tile label="Typical speed" value={r.p50Ms === null ? '–' : r.p50Ms + ' ms'} sub={r.p95Ms === null ? '' : `slowest 5%: ${r.p95Ms} ms`} />
        <Tile label="Server running for" value={dur(d.server.uptimeSeconds)} sub={`${d.server.memoryMb} MB memory · Node ${d.server.nodeVersion}`} />
      </div>
      <div style={{ ...card, marginTop: 10 }}><div style={{ fontSize: 12, color: C.muted, marginBottom: 6 }}>Requests per minute, last 30 minutes (red = server errors)</div><Traffic rows={r.perMinute} /></div>
      {!!r.slowest.length && <div style={{ ...card, marginTop: 10, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Slowest pages (average)', 'Calls', 'Average', 'Worst'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>{r.slowest.map(s => <tr key={s.route}><td style={td}><code>{s.route}</code></td><td style={td}>{s.n}</td><td style={td}>{s.avgMs} ms</td><td style={td}>{s.maxMs} ms</td></tr>)}</tbody></table></div>}

      <H note={`${d.errors.lastHour} in the last hour, ${d.errors.last24h} in the last 24 hours. Kept for 90 days.`}>Recent server errors</H>
      <div style={{ ...card, overflowX: 'auto' }}>
        {!d.errors.recent.length ? <div style={{ color: C.muted, fontSize: 13 }}>No server errors recorded.</div> :
          <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['When', 'Where', 'Status', 'Message'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{d.errors.recent.map((e, i) => <tr key={i}><td style={td}>{when(e.occurredat)}</td><td style={td}><code>{e.method} {e.route}</code></td><td style={td}>{e.status}</td><td style={{ ...td, color: C.muted }}>{e.message}</td></tr>)}</tbody></table>}
      </div>

      <H note="Messages the payment gateways send us (refund updates, late payments). Last 24 hours.">Payment webhooks</H>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Tile label="Handled" value={d.webhooks.last24h.processed} color={C.green} />
        <Tile label="Failed while handling" value={d.webhooks.last24h.failed} color={d.webhooks.last24h.failed ? C.red : undefined} />
        <Tile label="Rejected (bad signature)" value={d.webhooks.last24h.rejected} color={d.webhooks.last24h.rejected ? C.amber : undefined} />
        <Tile label="Last received" value={['razorpay', 'stripe'].map(g => `${g[0].toUpperCase() + g.slice(1)}: ${ago(d.webhooks.lastReceived[g])}`).join(' · ')} />
      </div>
      {!!d.webhooks.recentProblems.length && <div style={{ ...card, marginTop: 10, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['When', 'Gateway', 'Event', 'Result', 'Why'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>{d.webhooks.recentProblems.map((w, i) => <tr key={i}><td style={td}>{when(w.receivedat)}</td><td style={td}>{w.gateway}</td><td style={td}>{w.eventtype || '–'}</td><td style={td}><Chip sev={w.status === 'failed' ? 'critical' : 'warn'}>{w.status}</Chip></td><td style={{ ...td, color: C.muted }}>{w.error}</td></tr>)}</tbody></table></div>}

      <H note="Background tasks that run on a timer (cancel unpaid orders, send emails, and so on).">Scheduled jobs</H>
      <div style={{ ...card, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Job', 'Runs', 'Last run', 'Status'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>{d.jobs.map(j => <tr key={j.name}><td style={td}>{j.name}</td><td style={td}>{j.runs}{j.failures ? <span style={{ color: C.amber }}> ({j.failures} failed)</span> : ''}</td><td style={td}>{ago(j.lastRunAt)}</td>
            <td style={td}>{j.state === 'ok' ? <Chip sev="ok">on time</Chip> : j.state === 'failing' ? <><Chip sev="critical">failing</Chip> <span style={{ color: C.muted, fontSize: 12 }}>{j.lastError}</span></> : j.state === 'late' ? <Chip sev="warn">overdue</Chip> : <span style={{ color: C.muted }}>no run recorded yet</span>}</td></tr>)}</tbody></table>
      </div>

      <H note="Whether the server is configured correctly. Values are never shown here.">Setup checks</H>
      <div style={card}>
        {d.setup.map(s => <div key={s.key} style={{ display: 'flex', gap: 12, padding: '7px 0', borderBottom: `1px solid ${C.border}`, alignItems: 'center' }}><Chip sev={s.severity}>{s.ok ? 'OK' : SEV[s.severity][1]}</Chip><span style={{ fontSize: 13, color: s.ok ? C.muted : C.text }}>{s.message}</span></div>)}
        <div style={{ marginTop: 12 }}><Btn onClick={testAlert} disabled={busy === 'alert'}>{busy === 'alert' ? 'Sending… (can take up to 20 seconds)' : 'Send a test alarm email'}</Btn></div>
      </div>
    </div>
  );
}
