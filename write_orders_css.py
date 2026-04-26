css = """.op{max-width:1100px;margin:0 auto;padding:20px 16px;font-family:Arial,sans-serif;font-size:14px;color:#0F1111}
.op-bc{font-size:12px;color:#565959;margin-bottom:14px}
.op-bc a{color:#007185;text-decoration:none;cursor:pointer}
.op-bc a:hover{color:#C7511F;text-decoration:underline}
.op-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:12px}
.op-hdr h1{font-size:28px;font-weight:400;margin:0}
.op-ss{display:flex;gap:8px;align-items:center}
.op-sb{position:relative}
.op-sb input{width:340px;height:39px;padding:7px 12px 7px 38px;border:1px solid #888C8C;border-radius:4px;font-size:14px;outline:none}
.op-sb input:focus{border-color:#FF6B35;box-shadow:0 0 0 3px rgba(255,107,53,.1)}
.op-si{position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:16px;pointer-events:none}
.op-sbtn{height:39px;padding:0 24px;background:#0F1111;color:#fff;border:none;border-radius:4px;font-size:14px;cursor:pointer}
.op-sbtn:hover{background:#37475A}
.op-tabs{display:flex;border-bottom:1px solid #D5D9D9;margin-bottom:16px}
.op-tab{padding:12px 20px;background:none;border:none;border-bottom:3px solid transparent;margin-bottom:-1px;font-size:14px;font-weight:400;color:#0F1111;cursor:pointer}
.op-tab:hover{color:#C7511F}
.op-tab.active{color:#C7511F;font-weight:700;border-bottom-color:#C7511F}
.op-fr{display:flex;align-items:center;gap:8px;margin-bottom:24px;font-size:14px}
.op-fr select{padding:6px 28px 6px 12px;border:1px solid #D5D9D9;border-radius:8px;background:#F0F2F2;appearance:none;font-size:14px;cursor:pointer}
.op-card{border:1px solid #D5D9D9;border-radius:8px;overflow:hidden;background:#fff;margin-bottom:22px;animation:opFade .3s ease-out}
@keyframes opFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.op-ch{display:flex;justify-content:space-between;align-items:flex-start;padding:14px 18px;background:#F0F2F2;border-bottom:1px solid #D5D9D9}
.op-ig{display:flex;gap:40px;flex-wrap:wrap}
.op-lbl{font-size:11px;color:#565959;text-transform:uppercase;letter-spacing:.3px;font-weight:700;margin-bottom:2px}
.op-val{font-size:13px;color:#0F1111}
.op-ship{color:#007185;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.op-ship:hover{color:#C7511F;text-decoration:underline}
.op-ns{text-align:right}
.op-num{font-size:12px;color:#565959;margin-bottom:4px}
.op-hl{display:flex;align-items:center;gap:8px;font-size:13px}
.op-link{color:#007185;cursor:pointer;background:none;border:none;font-size:13px;padding:0}
.op-link:hover{color:#C7511F;text-decoration:underline}
.op-sep{color:#DDD}
.op-st{padding:16px 18px 4px}
.op-stxt{font-size:18px;font-weight:700;margin:0 0 4px}
.op-dn{font-size:13px;color:#565959;margin:2px 0 8px}
.op-ir{display:flex;justify-content:space-between;padding:16px 18px;border-top:1px solid #E7E7E7;align-items:flex-start;gap:16px}
.op-il{display:flex;gap:16px;flex:1}
.op-img{width:130px;height:130px;object-fit:contain;background:#fff;border:1px solid #E7E7E7;border-radius:4px;flex-shrink:0}
.op-ph{width:130px;height:130px;background:#F5F5F5;border:1px solid #E7E7E7;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:40px;flex-shrink:0}
.op-pn{font-size:14px;line-height:1.5;color:#007185;text-decoration:none;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.op-pn:hover{color:#C7511F;text-decoration:underline}
.op-ic{font-size:12px;color:#565959;margin-top:6px}
.op-ac{display:flex;flex-direction:column;gap:8px;min-width:240px;flex-shrink:0}
.op-bp{width:100%;height:31px;padding:0 12px;border-radius:8px;font-size:13px;cursor:pointer;background:#FFD814;border:1px solid #FCD200;color:#0F1111}
.op-bp:hover{background:#F7CA00}
.op-bs{width:100%;height:31px;padding:0 12px;border-radius:8px;font-size:13px;cursor:pointer;background:#fff;border:1px solid #D5D9D9;color:#0F1111}
.op-bs:hover{background:#F7FAFA;border-color:#A0A0A0}
.op-bp:active,.op-bs:active{transform:scale(.98)}
.op-empty{text-align:center;padding:60px 20px;color:#565959}
@media(max-width:768px){.op-ir{flex-direction:column}.op-ac{width:100%;min-width:unset}.op-sb input{width:200px}.op-ig{gap:16px}}
"""
with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.css", "w", encoding="utf-8") as f:
    f.write(css)
print("CSS written!")
