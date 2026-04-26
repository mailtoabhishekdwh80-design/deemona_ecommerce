with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\api\index.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix: on refresh token failure, DON'T clear storage or redirect - just reject
code = code.replace(
    """      } catch {
        queue.forEach(p => p.rej(new Error('session expired')));
        queue = [];
        localStorage.clear();
        window.location.href = '/auth';
      } finally {""",
    """      } catch {
        queue.forEach(p => p.rej(new Error('session expired')));
        queue = [];
        isRefreshing = false;
        return Promise.reject(err.response?.data || err);
      } finally {"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\api\index.js", "w", encoding="utf-8") as f:
    f.write(code)
print("api/index.js fixed!")
