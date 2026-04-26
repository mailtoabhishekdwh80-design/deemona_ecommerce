import subprocess
db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"
sql = "UPDATE customers SET email='abhishek240575@gmail.com' WHERE customerid=5; SELECT email FROM customers WHERE customerid=5;"
result = subprocess.run(["docker","run","--rm","-i","postgres:16-alpine","psql",db_url,"-c",sql], capture_output=True, text=True)
print(result.stdout)
