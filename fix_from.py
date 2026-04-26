with open(r"C:\Deemona\Deemona_Backend\deemona-backend\services\email.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix FROM to use Resend test domain
code = code.replace(
    "const FROM = process.env.EMAIL_FROM || 'Deemona <onboarding@resend.dev>';",
    "const FROM = 'Deemona <onboarding@resend.dev>';"
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\services\email.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
