with open(r"C:\Deemona\Deemona_Backend\deemona-backend\middleware\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix isTokenDenylisted - rows is [[actualRows], fields] so need rows[0]
code = code.replace(
    """async function isTokenDenylisted(jti) {
  if (!jti) return false;
  const [rows] = await pool.execute(
    'SELECT 1 FROM TokenDenylist WHERE JTI=? AND ExpiresAt > NOW()',
    [jti]
  );
  return rows.length > 0;
}""",
    """async function isTokenDenylisted(jti) {
  if (!jti) return false;
  try {
    const [rows] = await pool.execute(
      'SELECT 1 FROM TokenDenylist WHERE JTI=? AND ExpiresAt > NOW()',
      [jti]
    );
    const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
    return actualRows.length > 0;
  } catch { return false; }
}"""
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\middleware\auth.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "actualRows" in code else "Pattern not found!")
