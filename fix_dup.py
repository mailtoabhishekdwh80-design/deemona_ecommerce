with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Remove duplicate line 39
del lines[38]

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.writelines(lines)

# Verify
for i in range(27, 48):
    print(f"{i+1}: {lines[i].rstrip()[:120]}")
