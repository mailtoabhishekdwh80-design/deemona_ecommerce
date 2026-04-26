with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\api\index.js", "r", encoding="utf-8") as f:
    code = f.read()

# Add Auth API methods if not present
if "forgotPassword" not in code:
    code = code.replace(
        "export const Auth = {",
        """export const Auth = {
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword:  (token, password) => api.post(`/auth/reset-password/${token}`, { password }),"""
    )
    with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\api\index.js", "w", encoding="utf-8") as f:
        f.write(code)
    print("API updated!")
else:
    print("Already has forgotPassword!")
