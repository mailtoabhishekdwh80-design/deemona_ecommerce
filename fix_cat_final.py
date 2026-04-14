with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Rewrite lines 193-207 completely
new_lines = [
    "          <div style={{ position: 'relative', padding: '0 20px' }}>\n",
    "            <button onClick={() => document.getElementById('catscroll').scrollBy({left:-320,behavior:'smooth'})} style={{ position:'absolute', left:0, top:'45%', transform:'translateY(-50%)', zIndex:10, width:36, height:36, borderRadius:'50%', background:'#fff', border:'1px solid #ddd', cursor:'pointer', fontSize:20, boxShadow:'0 2px 8px rgba(0,0,0,.2)', display:'flex', alignItems:'center', justifyContent:'center', lineHeight:1 }}>&#8249;</button>\n",
    "            <div id='catscroll' style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 4, scrollbarWidth: 'none', msOverflowStyle: 'none' }}>\n",
    "              {DEAL_CATS.map(c => (\n",
    "              <Link key={c.cat} to={`/shop/${encodeURIComponent(c.cat)}`} style={{ textDecoration: 'none', flexShrink: 0, width: 160, display: 'block' }}>\n",
    "                <div style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 8, width: 160, height: 160, transition: 'transform .2s' }}\n",
    "                  onMouseEnter={e => e.currentTarget.style.transform='scale(1.04)'}\n",
    "                  onMouseLeave={e => e.currentTarget.style.transform='none'}>\n",
    "                  <img src={c.img} alt={c.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.src='https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500'}/>\n",
    "                </div>\n",
    "                <div style={{ fontSize: 13, fontWeight: 700, color: '#0F1111', lineHeight: 1.3 }}>{c.label}</div>\n",
    "                <div style={{ fontSize: 11, color: '#CC0C39', fontWeight: 600 }}>{c.sub}</div>\n",
    "              </Link>\n",
    "              ))}\n",
    "            </div>\n",
    "            <button onClick={() => document.getElementById('catscroll').scrollBy({left:320,behavior:'smooth'})} style={{ position:'absolute', right:0, top:'45%', transform:'translateY(-50%)', zIndex:10, width:36, height:36, borderRadius:'50%', background:'#fff', border:'1px solid #ddd', cursor:'pointer', fontSize:20, boxShadow:'0 2px 8px rgba(0,0,0,.2)', display:'flex', alignItems:'center', justifyContent:'center', lineHeight:1 }}>&#8250;</button>\n",
    "          </div>\n",
]

# Replace lines 193-207 (index 192-206)
lines[192:207] = new_lines

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")

# Verify
with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()
for i in range(191, 212):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
