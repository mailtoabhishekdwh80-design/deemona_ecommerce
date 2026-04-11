import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = """
CREATE TABLE IF NOT EXISTS AdminActivityLog (
  LogID       SERIAL PRIMARY KEY,
  AdminID     INT REFERENCES AdminUsers(AdminID),
  Action      VARCHAR(100),
  Entity      VARCHAR(100),
  EntityID    INT,
  Details     TEXT,
  IPAddress   VARCHAR(50),
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS RefreshTokens (
  TokenID     SERIAL PRIMARY KEY,
  UserID      INT NOT NULL,
  UserType    VARCHAR(20) NOT NULL,
  TokenHash   VARCHAR(255) NOT NULL UNIQUE,
  ExpiresAt   TIMESTAMP NOT NULL,
  IsRevoked   BOOLEAN DEFAULT FALSE,
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS StockAdjustments (
  AdjustmentID  SERIAL PRIMARY KEY,
  ProductID     INT NOT NULL REFERENCES Products(ProductID),
  OldQuantity   INT NOT NULL,
  NewQuantity   INT NOT NULL,
  Reason        VARCHAR(200),
  AdjustedBy    INT,
  PONumber      VARCHAR(100),
  AdjustedAt    TIMESTAMP DEFAULT NOW()
);

SELECT 'Tables created!' AS result;
"""

result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c", sql],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr)
