import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = """
ALTER TABLE Customers ADD COLUMN IF NOT EXISTS PasswordResetToken VARCHAR(255);
ALTER TABLE Customers ADD COLUMN IF NOT EXISTS PasswordResetExpiry TIMESTAMP;
SELECT 'Columns added!' AS result;
"""

result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c", sql],
    capture_output=True, text=True
)
print(result.stdout)
