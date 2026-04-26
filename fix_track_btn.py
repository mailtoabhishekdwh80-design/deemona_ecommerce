with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.css", "r", encoding="utf-8") as f:
    css = f.read()

# Fix primary button to match Amazon exactly
css = css.replace(
    ".op-bp{width:100%;height:31px;padding:0 12px;border-radius:8px;font-size:13px;cursor:pointer;background:#FFD814;border:1px solid #FCD200;color:#0F1111}",
    ".op-bp{width:100%;height:31px;padding:0 12px;border-radius:8px;font-size:13px;cursor:pointer;background:linear-gradient(to bottom,#f7dfa5,#f0c14b);border:1px solid #a88734;color:#111;font-weight:400;box-shadow:0 1px 0 rgba(255,255,255,.4) inset}"
)
css = css.replace(
    ".op-bp:hover{background:#F7CA00}",
    ".op-bp:hover{background:linear-gradient(to bottom,#f5d87a,#eeb933)}"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.css", "w", encoding="utf-8") as f:
    f.write(css)
print("CSS fixed!")
