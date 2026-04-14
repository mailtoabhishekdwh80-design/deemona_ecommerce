import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

# Check how many products have generic images
result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c",
     "SELECT COUNT(*) as total, COUNT(CASE WHEN imageurls LIKE '%404280%' THEN 1 END) as generic_phone FROM products WHERE isactive=true;"],
    capture_output=True, text=True
)
print(result.stdout)
