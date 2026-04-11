with open(r"C:\Deemona\postgres_schema.sql", "r", encoding="utf-8") as f:
    schema = f.read()

missing = """
-- Admin Activity Log
CREATE TABLE IF NOT EXISTS AdminActivityLog (
  LogID       SERIAL PRIMARY KEY,
  AdminID     INT REFERENCES AdminUsers(AdminID),
  Action      VARCHAR(100),
  Entity      VARCHAR(100),
  EntityID    INT,
  Details     TEXT,
  IPAddress   VARCHAR(50),
  UserAgent   TEXT,
  Metadata    TEXT,
  Note        TEXT,
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

-- Refresh Tokens
CREATE TABLE IF NOT EXISTS RefreshTokens (
  TokenID     SERIAL PRIMARY KEY,
  UserID      INT NOT NULL,
  UserType    VARCHAR(20) NOT NULL,
  TokenHash   VARCHAR(255) NOT NULL UNIQUE,
  ExpiresAt   TIMESTAMP NOT NULL,
  IsRevoked   BOOLEAN DEFAULT FALSE,
  IPAddress   VARCHAR(50),
  UserAgent   TEXT,
  DeviceInfo  TEXT,
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

-- Stock Adjustments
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
"""

# Add before the final SELECT
schema = schema.replace(
    "SELECT 'PostgreSQL schema created successfully!'",
    missing + "\nSELECT 'PostgreSQL schema created successfully!'"
)

with open(r"C:\Deemona\postgres_schema.sql", "w", encoding="utf-8") as f:
    f.write(schema)

# Also update backend copy
import shutil
shutil.copy(r"C:\Deemona\postgres_schema.sql",
            r"C:\Deemona\Deemona_Backend\deemona-backend\postgres_schema.sql")
print("Schema updated!")
