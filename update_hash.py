import subprocess

hash_val = "$2a$12$GhdWUnO14dzxSonNgruWie.DfdgZaj9XNdW3QUmzS9i9h/CIyLs2."
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = f"UPDATE adminusers SET passwordhash = '{hash_val}', failedattempts = 0, lockeduntil = NULL WHERE email = 'admin@deemona.com'; SELECT email, passwordhash FROM adminusers;"

result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c", sql],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr)
