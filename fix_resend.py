with open(r"C:\Deemona\Deemona_Backend\deemona-backend\services\email.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix Resend v3 response format - returns { data, error } not direct response
code = code.replace(
    """    const data = await resend.emails.send({
      from: FROM,
      to: [to],
      subject,
      html,
    });
    console.log('[EMAIL] Sent successfully! ID:', data.id);
    return data;""",
    """    const { data, error } = await resend.emails.send({
      from: FROM,
      to: [to],
      subject,
      html,
    });
    if (error) {
      console.error('[EMAIL ERROR] Resend error:', JSON.stringify(error));
      throw new Error(error.message || 'Resend failed');
    }
    console.log('[EMAIL] Sent successfully! ID:', data?.id);
    return data;"""
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\services\email.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
