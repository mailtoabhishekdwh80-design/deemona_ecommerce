import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = """
ALTER TABLE RefreshTokens ADD COLUMN IF NOT EXISTS IPAddress VARCHAR(50);
ALTER TABLE RefreshTokens ADD COLUMN IF NOT EXISTS UserAgent TEXT;
ALTER TABLE RefreshTokens ADD COLUMN IF NOT EXISTS DeviceInfo TEXT;
ALTER TABLE AdminActivityLog ADD COLUMN IF NOT EXISTS IPAddress VARCHAR(50);
ALTER TABLE AdminActivityLog ADD COLUMN IF NOT EXISTS UserAgent TEXT;
ALTER TABLE AdminActivityLog ADD COLUMN IF NOT EXISTS Metadata TEXT;
ALTER TABLE AdminActivityLog ADD COLUMN IF NOT EXISTS Note TEXT;
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS CouponCode VARCHAR(50);
ALTER TABLE Orders ADD COLUMN IF NOT EXISTS CouponDiscount NUMERIC(12,2) DEFAULT 0;
SELECT 'All columns added!' AS result;
"""

result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c", sql],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr)
