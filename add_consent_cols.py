import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = """
ALTER TABLE Customers ADD COLUMN IF NOT EXISTS TermsAcceptedAt TIMESTAMP;
ALTER TABLE Customers ADD COLUMN IF NOT EXISTS TermsVersion VARCHAR(20) DEFAULT '1.0';
ALTER TABLE Customers ADD COLUMN IF NOT EXISTS MarketingConsent BOOLEAN DEFAULT FALSE;
ALTER TABLE Customers ADD COLUMN IF NOT EXISTS ConsentIP VARCHAR(50);
CREATE TABLE IF NOT EXISTS ConsentAuditLog (
  LogID SERIAL PRIMARY KEY,
  CustomerID INT NOT NULL REFERENCES Customers(CustomerID),
  TermsVersion VARCHAR(20) NOT NULL,
  ConsentType VARCHAR(50) NOT NULL,
  AcceptedAt TIMESTAMP DEFAULT NOW(),
  IPAddress VARCHAR(50),
  UserAgent TEXT,
  ConsentText TEXT
);
SELECT 'Done!' AS result;
"""

result = subprocess.run(
    ["docker","run","--rm","-i","postgres:16-alpine","psql",db_url,"-c",sql],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr[:200] if result.stderr else "")
