with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find the category section and wrap with ScrollRow component
# Line 192-205 is the category section
# Replace with ScrollRow wrapper

lines[192] = "          <div style={{ position: 'relative' }}>\n"
lines[193] = "            <button onClick={() => document.getElementById('catscroll').scrollBy({left:-320,behavior:'smooth'})} style={{ position:'absolute', left:-14, top:'40%', transform:'translateY(-50%)', zIndex:10, width:32, height:32, borderRadius:'50%', background:'#fff', border:'1px solid #ddd', cursor:'pointer', fontSize:18, boxShadow:'0 2px 8px rgba(0,0,0,.2)', display:'flex', alignItems:'center', justifyContent:'center' }}>‹</button>\n"
lines[194] = "            <div id='catscroll' style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 4, scrollbarWidth: 'none', msOverflowStyle: 'none' }}>\n"

# Find closing div of catscroll (line 205) and add closing elements
lines[204] = "            </div>\n"
lines[205] = "            <button onClick={() => document.getElementById('catscroll').scrollBy({left:320,behavior:'smooth'})} style={{ position:'absolute', right:-14, top:'40%', transform:'translateY(-50%)', zIndex:10, width:32, height:32, borderRadius:'50%', background:'#fff', border:'1px solid #ddd', cursor:'pointer', fontSize:18, boxShadow:'0 2px 8px rgba(0,0,0,.2)', display:'flex', alignItems:'center', justifyContent:'center' }}>›</button>\n"
lines.insert(206, "          </div>\n")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
