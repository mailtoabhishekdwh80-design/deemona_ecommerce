// pages/admin/Security.jsx — two-factor sign-in for the admin account: turn it on, see backup codes once, regenerate, turn off.
import React, { useCallback, useEffect, useState } from 'react';
import { Auth } from '../../api/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useNavigate } from 'react-router-dom';

const C = { card: '#1a2035', input: '#141923', border: 'rgba(255,255,255,0.09)', text: '#e8eaf0', muted: '#7a8299', blue: '#3987e5', green: '#3fb97f', amber: '#fab219', red: '#e66767' };
const input = { background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, padding: '9px 11px', color: C.text, fontSize: 14, boxSizing: 'border-box', fontFamily: 'inherit', width: '100%' };
const Btn = ({ children, onClick, disabled, kind }) => { const col = kind === 'danger' ? C.red : kind === 'primary' ? C.blue : C.text;
  return <button disabled={disabled} onClick={onClick} style={{ background: kind ? col + '26' : 'transparent', color: col, border: `1px solid ${kind ? col : C.border}`, borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1 }}>{children}</button>; };
const Card = ({ children }) => <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, marginBottom: 16, maxWidth: 560 }}>{children}</div>;

export default function AdminSecurity() {
  const { user, adoptSession } = useAuth();
  const { add: toast } = useToast();
  const navigate = useNavigate();
  const [st, setSt] = useState(null);
  const [setup, setSetup] = useState(null);           // { secret, qrCode }
  const [token, setToken] = useState('');
  const [codes, setCodes] = useState(null);           // backup codes, shown once
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState(''); const [tok2, setTok2] = useState('');
  const [mode, setMode] = useState(null);             // 'regen' | 'disable'

  const load = useCallback(async () => { try { setSt((await Auth.admin2faStatus()).data); } catch (e) { toast(e?.error || 'Could not load', 'error'); } }, []);
  useEffect(() => { load(); }, [load]);

  const run = async fn => { setBusy(true); try { return await fn(); } catch (e) { toast(e?.error || e?.message || 'Failed', 'error'); } finally { setBusy(false); } };
  const start = () => run(async () => { setSetup((await Auth.admin2faSetup()).data); setToken(''); });
  const verify = () => run(async () => {
    const d = (await Auth.admin2faVerify({ token: token.trim() })).data;
    adoptSession(d); setCodes(d.backupCodes); setSetup(null); setSaved(false); await load();
  });
  const confirmAction = () => run(async () => {
    const body = { password: pw, token: tok2.trim() };
    if (mode === 'regen') { setCodes((await Auth.admin2faCodes(body)).data.backupCodes); setSaved(false); toast('New backup codes created', 'success'); }
    else { await Auth.admin2faDisable(body); toast('Two-factor sign-in is off', 'success'); }
    setMode(null); setPw(''); setTok2(''); await load();
  });
  const copy = () => { navigator.clipboard?.writeText(codes.join('\n')); toast('Copied', 'success'); };
  const download = () => { const b = new Blob([`Deemona admin backup codes (each works once)\n\n${codes.join('\n')}\n`], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'deemona-backup-codes.txt'; a.click(); };
  const finish = () => { setCodes(null); if (user?.setupOnly === false || !user?.setupOnly) navigate('/admin'); };

  return (
    <div className="page-enter" style={{ color: C.text }}>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0 }}>Security</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '2px 0 16px' }}>Two-factor sign-in adds a 6-digit code from your phone to your password, so a stolen password alone cannot open the admin panel.</p>

      {user?.setupOnly && <Card><b style={{ color: C.amber }}>Set up two-factor sign-in to continue.</b><div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>Your role requires it. The rest of the admin panel opens as soon as you finish.</div></Card>}

      {codes && <Card>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>Save your backup codes now</div>
        <div style={{ color: C.muted, fontSize: 13, marginBottom: 10 }}>They are shown only once. Each works one time if you lose your phone. Keep them somewhere safe, such as a password manager or a printout in a locked drawer.</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontFamily: 'monospace', fontSize: 15, background: C.input, padding: 12, borderRadius: 8, marginBottom: 12 }}>{codes.map(c => <div key={c}>{c}</div>)}</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}><Btn onClick={copy}>Copy</Btn><Btn onClick={download}>Download .txt</Btn></div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 12 }}><input type="checkbox" checked={saved} onChange={e => setSaved(e.target.checked)} /> I have saved these codes</label>
        <Btn kind="primary" disabled={!saved} onClick={finish}>Continue to the admin panel</Btn>
      </Card>}

      {!codes && st && !st.enabled && !setup && <Card>
        <div style={{ fontWeight: 700 }}>Two-factor sign-in is <span style={{ color: C.red }}>off</span></div>
        <div style={{ color: C.muted, fontSize: 13, margin: '4px 0 12px' }}>You need an authenticator app such as Google Authenticator, Microsoft Authenticator or Authy.</div>
        <Btn kind="primary" disabled={busy} onClick={start}>Set it up</Btn>
      </Card>}

      {setup && <Card>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>1. Scan this code with your authenticator app</div>
        <img src={setup.qrCode} alt="Two-factor QR code" width={200} height={200} style={{ background: '#fff', padding: 8, borderRadius: 8 }} />
        <div style={{ color: C.muted, fontSize: 12, margin: '8px 0 12px' }}>Cannot scan? Enter this key by hand: <code style={{ color: C.text, userSelect: 'all' }}>{setup.secret}</code></div>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>2. Enter the 6-digit code it shows</div>
        <div style={{ display: 'flex', gap: 8 }}><input style={{ ...input, maxWidth: 160 }} inputMode="numeric" maxLength={6} value={token} onChange={e => setToken(e.target.value.replace(/\D/g, ''))} placeholder="123456" aria-label="6-digit code" />
          <Btn kind="primary" disabled={busy || token.length !== 6} onClick={verify}>Turn on</Btn></div>
      </Card>}

      {!codes && st?.enabled && <Card>
        <div style={{ fontWeight: 700 }}>Two-factor sign-in is <span style={{ color: C.green }}>on</span></div>
        <div style={{ color: C.muted, fontSize: 13, margin: '4px 0 12px' }}>Backup codes left: <b style={{ color: st.backupCodesLeft < 3 ? C.amber : C.text }}>{st.backupCodesLeft}</b>{st.required ? ' · required for your role' : ''}</div>
        {!mode && <div style={{ display: 'flex', gap: 8 }}><Btn onClick={() => setMode('regen')}>New backup codes</Btn>{!st.required && <Btn kind="danger" onClick={() => setMode('disable')}>Turn off</Btn>}</div>}
        {mode && <div>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>{mode === 'regen' ? 'Confirm with your password and a code. The old backup codes will stop working.' : 'Confirm with your password and a code to turn two-factor off.'}</div>
          <div style={{ display: 'grid', gap: 8, maxWidth: 320, marginBottom: 10 }}>
            <input style={input} type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" />
            <input style={input} placeholder="Code from your app (or a backup code)" value={tok2} onChange={e => setTok2(e.target.value)} /></div>
          <div style={{ display: 'flex', gap: 8 }}><Btn kind={mode === 'disable' ? 'danger' : 'primary'} disabled={busy || !pw || !tok2} onClick={confirmAction}>{mode === 'regen' ? 'Create new codes' : 'Turn off'}</Btn><Btn onClick={() => { setMode(null); setPw(''); setTok2(''); }}>Cancel</Btn></div>
        </div>}
      </Card>}
    </div>
  );
}
