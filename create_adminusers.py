import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"
hashed = "$2a$12$kN4cUUJL/pet2JBvVozQnelC2uzBoySx4xvQsBpUmMAVSR/jtYBha"

sql = """
CREATE TABLE IF NOT EXISTS AdminUsers (
  AdminID             SERIAL PRIMARY KEY,
  Email               VARCHAR(255) UNIQUE NOT NULL,
  PasswordHash        TEXT NOT NULL,
  FirstName           VARCHAR(100),
  LastName            VARCHAR(100),
  Role                VARCHAR(50) DEFAULT 'admin',
  IsActive            BOOLEAN DEFAULT TRUE,
  TwoFASecret         TEXT,
  TwoFAEnabled        BOOLEAN DEFAULT FALSE,
  FailedAttempts      INT DEFAULT 0,
  LockedUntil         TIMESTAMP,
  LastLogin           TIMESTAMP,
  CreatedAt           TIMESTAMP DEFAULT NOW(),
  UpdatedAt           TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS AdminActivityLog (
  LogID      SERIAL PRIMARY KEY,
  AdminID    INT REFERENCES AdminUsers(AdminID),
  Action     VARCHAR(255),
  Details    TEXT,
  IPAddress  VARCHAR(50),
  UserAgent  TEXT,
  CreatedAt  TIMESTAMP DEFAULT NOW()
);

INSERT INTO AdminUsers (Email, PasswordHash, FirstName, LastName, Role, IsActive, FailedAttempts)
VALUES ('admin@deemona.com', '""" + hashed + """', 'Deemona', 'Admin', 'superadmin', TRUE, 0)
ON CONFLICT (Email) DO UPDATE SET
  PasswordHash = EXCLUDED.PasswordHash,
  IsActive = TRUE,
  FailedAttempts = 0,
  LockedUntil = NULL;

SELECT AdminID, Email, Role, IsActive, FailedAttempts FROM AdminUsers;
"""

result = subprocess.run(
    ["docker","run","--rm","-i","postgres:16-alpine","psql",db_url,"-c",sql],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr[:300] if result.stderr else "")
