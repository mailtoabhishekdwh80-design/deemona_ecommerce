with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Add test email endpoint
test_route = """
// GET /api/auth/test-email - debug only
router.get('/test-email', wrap(async (req,res) => {
  console.log('[EMAIL TEST] SMTP_USER:', process.env.SMTP_USER);
  console.log('[EMAIL TEST] SMTP_HOST:', process.env.SMTP_HOST);
  console.log('[EMAIL TEST] NODE_ENV:', process.env.NODE_ENV);
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.SMTP_USER,
      subject: 'Deemona Test Email',
      text: 'This is a test email from Deemona!',
    });
    console.log('[EMAIL TEST] Sent successfully!');
    ok(res, { message: 'Test email sent!' });
  } catch(err) {
    console.error('[EMAIL TEST ERROR]', err.message);
    fail(res, err.message, 500);
  }
}));

"""

code = code.replace("// POST /api/auth/forgot-password", test_route + "// POST /api/auth/forgot-password")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Done!")
