import subprocess, os

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

missing = ["admins","adminsessions","purchaseorders","purchaseorderitems","stockadjustments"]

os.makedirs(r"C:\Deemona\exports", exist_ok=True)

for table in missing:
    result = subprocess.run(
        ["docker","run","--rm","-i","postgres:17-alpine","psql",db_url,"-c", f"\\COPY {table} TO STDOUT CSV HEADER"],
        capture_output=True, text=True
    )
    if result.returncode == 0:
        with open(f"C:\\Deemona\\exports\\{table}.csv", "w", encoding="utf-8") as f:
            f.write(result.stdout)
        print(f"Exported {table}: {len(result.stdout.splitlines())} rows")
    else:
        print(f"Failed {table}: {result.stderr[:100]}")

print("Done!")
