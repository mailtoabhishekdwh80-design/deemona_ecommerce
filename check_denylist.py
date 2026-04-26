import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"
sql = "SELECT * FROM tokendenylist ORDER BY createdat DESC LIMIT 5;"
result = subprocess.run(["docker","run","--rm","-i","postgres:17-alpine","psql",db_url,"-c",sql], capture_output=True, text=True)
print(result.stdout)
