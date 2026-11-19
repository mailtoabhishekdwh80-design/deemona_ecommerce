import React, { useState } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Auth as AuthAPI } from '../api/index.js';

export default function Auth({ mode }) {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login, register } = useAuth();
  const { add: toast } = useToast();
  const from = location.state?.from?.pathname || '/';

  const [tab,       setTab]     = useState(mode === 'reset' ? 'reset' : 'login');
  const [loading,   setLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', phone: '', confirmPassword: '' });

  const { token } = useParams();
  const update = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState('');
  const handleLogin = async e => {
    e.preventDefault(); setLoading(true);
    try {
      const r = await login(form.email, form.password, needCode ? code.trim() : undefined);
      if (r?.requires2FA) { setNeedCode(true); setCode(''); toast('Enter the 6-digit code from your authenticator app', 'info'); return; }
      if (r?.twoFactorSetupRequired) { toast('Set up two-factor sign-in to continue', 'info'); navigate('/admin/security', { replace: true }); return; }
      toast('Welcome back!', 'success');
      navigate(from, { replace: true });
    } catch (err) { toast(err?.error || 'Sign in failed', 'error'); if (needCode) setCode(''); }
    finally { setLoading(false); }
  };

  const handleRegister = async e => {
    e.preventDefault(); setLoading(true);
    try {
      await register({ firstName: form.firstName, lastName: form.lastName, email: form.email, password: form.password, phone: form.phone });
      toast('Account created! Welcome to Deemona', 'success');
      navigate(from, { replace: true });
    } catch (err) { toast(err?.error || 'Registration failed', 'error'); }
    finally { setLoading(false); }
  };

  const handleForgot = async e => {
    e.preventDefault(); setLoading(true);
    try {
      await AuthAPI.forgotPassword({ email: form.email });
      setForgotSent(true);
      toast('Reset link sent! Check your email.', 'success');
    } catch (err) { toast(err?.error || 'Failed to send reset link', 'error'); }
    finally { setLoading(false); }
  };

  const handleReset = async e => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { toast('Passwords do not match', 'error'); return; }
    setLoading(true);
    try {
      await AuthAPI.resetPassword(token, { password: form.password });
      toast('Password reset successfully! Please sign in.', 'success');
      navigate('/auth');
    } catch (err) { toast(err?.error || 'Reset failed. Link may have expired.', 'error'); }
    finally { setLoading(false); }
  };

  const inputStyle = { width: '100%', padding: '10px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box', outline: 'none' };
  const btnStyle = { width: '100%', padding: '11px', background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', borderRadius: 6, fontSize: 15, fontWeight: 700, cursor: 'pointer', color: '#111' };
  const linkStyle = { color: '#007185', cursor: 'pointer', fontSize: 13, textDecoration: 'underline', background: 'none', border: 'none', padding: 0 };

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 16px', background: '#f5f5f5' }}>
      <div style={{ width: '100%', maxWidth: 400 }}>

        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#1B3A6B' }}>Deemona</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 24 }}>

          {/* RESET PASSWORD MODE */}
          {tab === 'reset' && (
            <>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Set New Password</h2>
              <p style={{ fontSize: 13, color: '#565959', marginBottom: 20, lineHeight: 1.5 }}>Enter and confirm your new password below.</p>
              <form onSubmit={handleReset}>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>New Password</label>
                  <input type="password" value={form.password} onChange={update('password')} placeholder="Min 8 characters" required style={inputStyle}/>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Confirm Password</label>
                  <input type="password" value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="Confirm new password" required style={inputStyle}/>
                </div>
                <button type="submit" disabled={loading} style={{ ...btnStyle, opacity: loading ? 0.7 : 1 }}>{loading ? 'Resetting…' : 'Reset Password'}</button>
                <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: '#565959' }}>
                  Remember your password? <button style={{ background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', borderRadius: 4, padding: '4px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#111' }} onClick={() => navigate('/auth')}>Sign In</button>
                </div>
              </form>
            </>
          )}

          {/* FORGOT PASSWORD MODE */}
          {tab === 'forgot' && (
            <>
              {forgotSent ? (
                <>
                  <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Check Your Email</h2>
                  <div style={{ textAlign: 'center', padding: '8px 0 16px' }}>
                    <div style={{ fontSize: 52, marginBottom: 12 }}>📧</div>
                    <p style={{ fontSize: 14, color: '#565959', marginBottom: 8, lineHeight: 1.6 }}>
                      A password reset link has been sent to
                    </p>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#1B3A6B', marginBottom: 8 }}>{form.email}</p>
                    <p style={{ fontSize: 13, color: '#565959', marginBottom: 20, lineHeight: 1.6 }}>
                      The link expires in 1 hour. Please check your spam folder if you don't see it.
                    </p>
                    <button style={linkStyle} onClick={() => { setTab('login'); setForgotSent(false); }}>← Back to Sign In</button>
                  </div>
                </>
              ) : (
                <>
                  <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Forgot Password?</h2>
                  <p style={{ fontSize: 13, color: '#565959', marginBottom: 20, lineHeight: 1.5 }}>Enter your registered email address and we'll send you a link to reset your password.</p>
                  <form onSubmit={handleForgot}>
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Email Address</label>
                      <input type="email" value={form.email} onChange={update('email')} placeholder="Enter your registered email" required style={inputStyle}/>
                    </div>
                    <button type="submit" disabled={loading} style={{ ...btnStyle, opacity: loading ? 0.7 : 1 }}>{loading ? 'Sending…' : 'Send Reset Link'}</button>
                    <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: '#565959' }}>
                      Remember your password? <button style={{ background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', borderRadius: 4, padding: '4px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#111' }} onClick={() => setTab('login')}>Sign In</button>
                    </div>
                  </form>
                </>
              )}
            </>
          )}

          {/* LOGIN MODE */}
          {tab === 'login' && (
            <>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Sign In</h2>
              <form onSubmit={handleLogin}>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Email</label>
                  <input type="email" value={form.email} onChange={update('email')} placeholder="Enter email" required style={inputStyle}/>
                </div>
                <div style={{ marginBottom: 8 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Password</label>
                  <input type="password" value={form.password} onChange={update('password')} placeholder="Enter password" required style={inputStyle}/>
                </div>
                {needCode && (
                  <div style={{ marginBottom: 8 }}>
                    <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Authenticator code</label>
                    <input value={code} onChange={e => setCode(e.target.value)} placeholder="6-digit code or backup code" autoFocus autoComplete="one-time-code" inputMode="text" required style={inputStyle}/>
                    <div style={{ fontSize: 12, color: '#565959', marginTop: 4 }}>Lost your phone? Use one of your backup codes instead.</div>
                  </div>
                )}
                <div style={{ textAlign: 'right', marginBottom: 16 }}>
                  <button type="button" style={linkStyle} onClick={() => setTab('forgot')}>Forgot password?</button>
                </div>
                <button type="submit" disabled={loading} style={btnStyle}>{loading ? 'Signing in…' : 'Sign In'}</button>
              </form>
              <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: '#565959' }}>
                New to Deemona? <button style={linkStyle} onClick={() => setTab('register')}>Create account</button>
              </div>
            </>
          )}

          {/* REGISTER MODE */}
          {tab === 'register' && (
            <>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Create Account</h2>
              <form onSubmit={handleRegister}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>First Name</label>
                    <input type="text" value={form.firstName} onChange={update('firstName')} placeholder="First name" required style={inputStyle}/>
                  </div>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Last Name</label>
                    <input type="text" value={form.lastName} onChange={update('lastName')} placeholder="Last name" required style={inputStyle}/>
                  </div>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Email</label>
                  <input type="email" value={form.email} onChange={update('email')} placeholder="Enter email" required style={inputStyle}/>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Phone (optional)</label>
                  <input type="tel" value={form.phone} onChange={update('phone')} placeholder="Phone number" style={inputStyle}/>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Password</label>
                  <input type="password" value={form.password} onChange={update('password')} placeholder="Min 8 chars, 1 uppercase, 1 number" required style={inputStyle}/>
                </div>
                <button type="submit" disabled={loading} style={btnStyle}>{loading ? 'Creating…' : 'Create Account'}</button>
              </form>
              <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: '#565959' }}>
                Already have an account? <button style={linkStyle} onClick={() => setTab('login')}>Sign In</button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
