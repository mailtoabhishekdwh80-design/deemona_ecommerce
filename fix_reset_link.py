with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix - build full reset link before passing to email service
code = code.replace(
    "    EmailService.sendPasswordReset(rows[0], token).catch(console.error);",
    "    const resetLink = `${process.env.APP_URL || 'https://deemona-frontend-uee7.onrender.com'}/auth/reset-password/${token}`;\n    EmailService.sendPasswordReset(rows[0], resetLink).catch(console.error);"
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
