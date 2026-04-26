import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"
hashed = "$2a$12$kN4cUUJL/pet2JBvVozQnelC2uzBoySx4xvQsBpUmMAVSR/jtYBha"

sql = """
CREATE TABLE IF NOT EXISTS admins (
  adminid             SERIAL PRIMARY KEY,
  email               VARCHAR(255) UNIQUE NOT NULL,
  passwordhash        TEXT NOT NULL,
  firstname           VARCHAR(100),
  lastname            VARCHAR(100),
  role                VARCHAR(50) DEFAULT 'admin',
  isactive            BOOLEAN DEFAULT TRUE,
  twofasecret         TEXT,
  twofaenabled        BOOLEAN DEFAULT FALSE,
  failedloginattempts INT DEFAULT 0,
  lockeduntil         TIMESTAMP,
  lastloginat         TIMESTAMP,
  createdat           TIMESTAMP DEFAULT NOW(),
  updatedat           TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS adminactivitylog (
  logid      SERIAL PRIMARY KEY,
  adminid    INT REFERENCES admins(adminid),
  action     VARCHAR(255),
  details    TEXT,
  ipaddress  VARCHAR(50),
  createdat  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS adminsessions (
  sessionid    SERIAL PRIMARY KEY,
  adminid      INT REFERENCES admins(adminid),
  refreshtoken TEXT,
  ipaddress    VARCHAR(50),
  useragent    TEXT,
  expiresat    TIMESTAMP,
  createdat    TIMESTAMP DEFAULT NOW()
);

INSERT INTO admins (email, passwordhash, firstname, lastname, role, isactive, failedloginattempts)
VALUES ('admin@deemona.com', '""" + hashed + """', 'Deemona', 'Admin', 'superadmin', TRUE, 0)
ON CONFLICT (email) DO UPDATE SET
  passwordhash = EXCLUDED.passwordhash,
  isactive = TRUE,
  failedloginattempts = 0,
  lockeduntil = NULL;

SELECT adminid, email, role, isactive, failedloginattempts FROM admins;
"""

result = subprocess.run(
    ["docker","run","--rm","-i","postgres:16-alpine","psql",db_url,"-c",sql],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr[:300] if result.stderr else "")
