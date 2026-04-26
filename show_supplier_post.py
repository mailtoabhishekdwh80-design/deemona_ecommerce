with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find the POST supplier endpoint
for i, line in enumerate(lines):
    if "router.post('/suppliers'" in line:
        # Show the entire endpoint
        for j in range(i, min(i+35, len(lines))):
            print(f"{j+1}: {lines[j].rstrip()[:120]}")
        break
