with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add termsAccepted state
code = code.replace(
    "const [forgotSent, setForgotSent] = useState(false);",
    "const [forgotSent, setForgotSent] = useState(false);\n  const [termsAccepted, setTermsAccepted] = useState(false);\n  const [marketingConsent, setMarketingConsent] = useState(false);"
)

# Add terms checkbox before Create Account button in register form
code = code.replace(
    "                <button type=\"submit\" disabled={loading} style={{ ...btnStyle, opacity: loading ? 0.7 : 1 }}>\n                  {loading ? 'Creating account…' : 'Create Account'}\n                </button>",
    """                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                    <input type="checkbox" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)}
                      style={{ marginTop: 3, accentColor: '#FF9900', width: 15, height: 15, flexShrink: 0 }}/>
                    <span style={{ fontSize: 12, color: '#333', lineHeight: 1.6 }}>
                      I agree to the{' '}
                      <a href="/legal/terms" target="_blank" style={{ color: '#1B3A6B', fontWeight: 600 }}>Terms & Conditions</a>,{' '}
                      <a href="/legal/privacy" target="_blank" style={{ color: '#1B3A6B', fontWeight: 600 }}>Privacy Policy</a>, and{' '}
                      <a href="/legal/aup" target="_blank" style={{ color: '#1B3A6B', fontWeight: 600 }}>Acceptable Use Policy</a>.
                      I confirm I am 18 years or older. *
                    </span>
                  </label>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                    <input type="checkbox" checked={marketingConsent} onChange={e => setMarketingConsent(e.target.checked)}
                      style={{ marginTop: 3, accentColor: '#FF9900', width: 15, height: 15, flexShrink: 0 }}/>
                    <span style={{ fontSize: 12, color: '#666', lineHeight: 1.6 }}>
                      I agree to receive promotional emails and offers from Deemona (optional).
                    </span>
                  </label>
                </div>
                <button type="submit" disabled={loading || !termsAccepted}
                  style={{ ...btnStyle, opacity: (loading || !termsAccepted) ? 0.6 : 1, cursor: !termsAccepted ? 'not-allowed' : 'pointer' }}>
                  {loading ? 'Creating account…' : 'Create Account'}
                </button>"""
)

# Add passive notice below Sign In button on login form
code = code.replace(
    "                <button type=\"submit\" disabled={loading} style={{ ...btnStyle, opacity: loading ? 0.7 : 1 }}>\n                  {loading ? 'Signing in…' : 'Sign In'}\n                </button>",
    """                <button type="submit" disabled={loading} style={{ ...btnStyle, opacity: loading ? 0.7 : 1 }}>
                  {loading ? 'Signing in…' : 'Sign In'}
                </button>
                <p style={{ fontSize: 11, color: '#999', textAlign: 'center', marginTop: 12, lineHeight: 1.7 }}>
                  By signing in, you agree to Deemona\'s{' '}
                  <a href="/legal/terms" target="_blank" style={{ color: '#007185' }}>Terms & Conditions</a>,{' '}
                  <a href="/legal/privacy" target="_blank" style={{ color: '#007185' }}>Privacy Policy</a>, and{' '}
                  <a href="/legal/aup" target="_blank" style={{ color: '#007185' }}>Acceptable Use Policy</a>.
                </p>"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Auth.jsx updated!")
