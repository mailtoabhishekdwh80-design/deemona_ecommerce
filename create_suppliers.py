import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"
sql = """
CREATE TABLE IF NOT EXISTS suppliers (
  supplierid SERIAL PRIMARY KEY,
  companyname VARCHAR(255) NOT NULL,
  contactemail VARCHAR(255),
  city VARCHAR(100),
  gstnumber VARCHAR(50),
  leadtimedays INT DEFAULT 7,
  isactive BOOLEAN DEFAULT TRUE,
  createdat TIMESTAMP DEFAULT NOW()
);
SELECT COUNT(*) FROM suppliers;
"""
result = subprocess.run(["docker","run","--rm","-i","postgres:17-alpine","psql",db_url,"-c",sql], capture_output=True, text=True)
print(result.stdout)
