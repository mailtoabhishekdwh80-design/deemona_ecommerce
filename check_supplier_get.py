with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find GET /suppliers/all and check the response format
for i, line in enumerate(lines):
    if "router.get('/suppliers/all'" in line:
        for j in range(i, min(i+30, len(lines))):
            print(f"{j+1}: {lines[j].rstrip()[:100]}")
        break
