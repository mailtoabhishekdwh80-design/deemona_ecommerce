with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Products.jsx", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(
    "    } catch { toast('Failed to load products', 'error'); }",
    "    } catch(err) { console.error('Products load error:', err); toast('Failed to load products: ' + (err?.message || err?.error || JSON.stringify(err)), 'error'); }"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Products.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
