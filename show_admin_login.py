with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find admin login query
for i, l in enumerate(lines):
    if "admin/login" in l.lower() or ("AdminUsers" in l and "SELECT" in l):
        for j in range(i, min(i+20, len(lines))):
            print(f"{j+1}: {lines[j].rstrip()}")
        print("---")
        break
