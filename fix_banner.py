with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix banner to use full background image
old_banner = """        <div style={{ background: b.bg, minHeight: 360, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .6s' }}>
          <div style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: '40px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: b.accent, letterSpacing: '.2em', textTransform: 'uppercase', marginBottom: 10, fontFamily: 'monospace' }}>{b.tag}</div>
              <h1 style={{ fontSize: 'clamp(26px,4vw,48px)', fontWeight: 800, color: '#fff', lineHeight: 1.1, marginBottom: 14 }}>{b.title}</h1>
              <p style={{ fontSize: 16, color: 'rgba(255,255,255,.8)', marginBottom: 24 }}>{b.sub}</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => navigate(`/shop/${b.cat}`)} style={{ padding: '12px 28px', background: b.accent, color: '#111', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>{b.cta}</button>
                <button onClick={() => navigate('/shop')} style={{ padding: '12px 24px', background: 'rgba(255,255,255,.1)', color: '#fff', border: '2px solid rgba(255,255,255,.4)', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>All Products</button>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 260, height: 260, borderRadius: 12, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.4)' }}>
                <img src={b.img} alt={b.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.style.display='none'}/>
              </div>
            </div>
          </div>
        </div>"""

new_banner = """        <div style={{ 
          minHeight: 400, 
          display: 'flex', alignItems: 'center',
          backgroundImage: `url(${b.img})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          position: 'relative',
        }}>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(0,0,0,.75) 0%, rgba(0,0,0,.4) 60%, rgba(0,0,0,.1) 100%)' }}/>
          <div style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: '60px 40px', position: 'relative', zIndex: 1 }}>
            <div style={{ maxWidth: 560 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: b.accent, letterSpacing: '.2em', textTransform: 'uppercase', marginBottom: 10, fontFamily: 'monospace' }}>{b.tag}</div>
              <h1 style={{ fontSize: 'clamp(28px,4vw,52px)', fontWeight: 800, color: '#fff', lineHeight: 1.1, marginBottom: 14, textShadow: '0 2px 8px rgba(0,0,0,.5)' }}>{b.title}</h1>
              <p style={{ fontSize: 16, color: 'rgba(255,255,255,.9)', marginBottom: 28, textShadow: '0 1px 4px rgba(0,0,0,.5)' }}>{b.sub}</p>
              <div style={{ display: 'flex', gap: 12 }}>
                <button onClick={() => navigate(`/shop/${b.cat}`)} style={{ padding: '13px 32px', background: b.accent, color: '#111', border: 'none', borderRadius: 6, fontSize: 15, fontWeight: 800, cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,.3)' }}>{b.cta}</button>
                <button onClick={() => navigate('/shop')} style={{ padding: '13px 28px', background: 'rgba(255,255,255,.15)', color: '#fff', border: '2px solid rgba(255,255,255,.6)', borderRadius: 6, fontSize: 15, fontWeight: 600, cursor: 'pointer', backdropFilter: 'blur(4px)' }}>All Products</button>
              </div>
            </div>
          </div>
        </div>"""

code = code.replace(old_banner, new_banner)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if old_banner not in code else "Pattern not found!")
