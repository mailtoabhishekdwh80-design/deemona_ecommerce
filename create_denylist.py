import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"
sql = """
CREATE TABLE IF NOT EXISTS TokenDenylist (
  id        SERIAL PRIMARY KEY,
  JTI       VARCHAR(255) UNIQUE NOT NULL,
  ExpiresAt TIMESTAMP NOT NULL,
  CreatedAt TIMESTAMP DEFAULT NOW()
);
SELECT 'TokenDenylist created!' AS result;
"""
result = subprocess.run(["docker","run","--rm","-i","postgres:17-alpine","psql",db_url,"-c",sql], capture_output=True, text=True)
print(result.stdout)
print(result.stderr[:200] if result.stderr else "")
