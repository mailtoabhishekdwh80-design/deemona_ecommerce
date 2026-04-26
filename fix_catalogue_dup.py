with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Remove lines 49-51 (the incorrectly placed fix) - index 48,49,50
del lines[48:51]

# Fix line 42 - replace [[countRow]] with proper PostgreSQL handling
lines[41] = lines[41].replace(
    "const [[countRow]] = await pool.execute('SELECT COUNT(*) AS total FROM Products p WHERE p.CategoryID=? AND p.IsActive=",
    "const [countRows2] = await pool.execute('SELECT COUNT(*) AS total FROM products p WHERE p.categoryid=? AND p.isactive="
)

# Fix the ok() line to use proper row extraction
for i, l in enumerate(lines):
    if "ok(res, { products:actualRows" in l and i < 60:
        lines[i] = """  const cr2 = Array.isArray(countRows2[0]) ? countRows2[0][0] : countRows2[0];
  const total2 = parseInt(cr2?.total || 0);
  const actualRows2 = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, { products:actualRows2, pagination:{ total:total2, page, limit, pages:Math.ceil(total2/limit) } });
"""
        break

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.writelines(lines)

# Verify
with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    lines2 = f.readlines()
for i in range(38, 58):
    print(f"{i+1}: {lines2[i].rstrip()[:120]}")
