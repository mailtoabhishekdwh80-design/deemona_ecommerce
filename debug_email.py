with open(r"C:\Deemona\Deemona_Backend\deemona-backend\services\email.js", "r", encoding="utf-8") as f:
    code = f.read()

# Add debug logging
code = code.replace(
    "const send = async ({ to, subject, html }) => {",
    """const send = async ({ to, subject, html }) => {
  console.log('[EMAIL DEBUG] SMTP_USER:', process.env.SMTP_USER ? 'SET' : 'NOT SET');
  console.log('[EMAIL DEBUG] NODE_ENV:', process.env.NODE_ENV);
  console.log('[EMAIL DEBUG] Sending to:', to);"""
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\services\email.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
