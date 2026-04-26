import subprocess
db_url = 'postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona'
sql = """UPDATE AdminUsers SET 
  PasswordHash='$2a$12$Il1e4BV/x7SUgzP7n7Mxe.LYPGc6jD.OPZSMVM6HwHjBvPVkTxPaS',
  IsActive=TRUE,
  FailedAttempts=0,
  LockedUntil=NULL
  WHERE Email='admin@deemona.com';
SELECT adminid, email, isactive, failedattempts FROM AdminUsers;"""
result = subprocess.run(['docker','run','--rm','-i','postgres:16-alpine','psql',db_url,'-c',sql], capture_output=True, text=True)
print(result.stdout)
print(result.stderr[:200] if result.stderr else '')
