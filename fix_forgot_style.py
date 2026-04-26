with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Replace forgot password section to exactly match login styling
old_forgot = """          {/* FORGOT PASSWORD MODE */}
          {tab === 'forgot' && (
            <>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Forgot Password?</h2>
              <p style={{ fontSize: 13, color: '#565959', marginBottom: 20 }}>Enter your registered email and we'll send you a reset link.</p>
              {forgotSent ? (
                <div style={{ textAlign: 'center', padding: 20 }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>📧</div>
                  <h3 style={{ color: '#007600', marginBottom: 8 }}>Email Sent!</h3>
                  <p style={{ fontSize: 13, color: '#565959', marginBottom: 16 }}>Check your inbox at <strong>{form.email}</strong> for the reset link. It expires in 1 hour.</p>
                  <button style={linkStyle} onClick={() => setTab('login')}>Back to Sign In</button>
                </div>
              ) : (
                <form onSubmit={handleForgot}>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Email Address</label>
                    <input type="email" value={form.email} onChange={update('email')} placeholder="Enter your registered email" required style={inputStyle}/>
                  </div>
                  <button type="submit" disabled={loading} style={btnStyle}>{loading ? 'Sending…' : 'Send Reset Link'}</button>
                  <div style={{ textAlign: 'center', marginTop: 16 }}>
                    <button style={linkStyle} onClick={() => setTab('login')}>Back to Sign In</button>
                  </div>
                </form>
              )}
            </>
          )}"""

new_forgot = """          {/* FORGOT PASSWORD MODE */}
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
                      Remember your password? <button style={linkStyle} onClick={() => setTab('login')}>Sign In</button>
                    </div>
                  </form>
                </>
              )}
            </>
          )}"""

code = code.replace(old_forgot, new_forgot)

# Also fix reset password to match
old_reset = """          {/* RESET PASSWORD MODE */}
          {tab === 'reset' && (
            <>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Set New Password</h2>
              <p style={{ fontSize: 13, color: '#565959', marginBottom: 20 }}>Enter your new password below.</p>
              <form onSubmit={handleReset}>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>New Password</label>
                  <input type="password" value={form.password} onChange={update('password')} placeholder="Min 8 characters" required style={inputStyle}/>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Confirm Password</label>
                  <input type="password" value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="Confirm new password" required style={inputStyle}/>
                </div>
                <button type="submit" disabled={loading} style={btnStyle}>{loading ? 'Resetting…' : 'Reset Password'}</button>
              </form>
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button style={linkStyle} onClick={() => navigate('/auth')}>Back to Sign In</button>
              </div>
            </>
          )}"""

new_reset = """          {/* RESET PASSWORD MODE */}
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
                  Remember your password? <button style={linkStyle} onClick={() => navigate('/auth')}>Sign In</button>
                </div>
              </form>
            </>
          )}"""

code = code.replace(old_reset, new_reset)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "Remember your password?" in code else "Pattern not found!")
