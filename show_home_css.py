with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.css", "r", encoding="utf-8") as f:
    lines = f.readlines()
print(f"Total CSS lines: {len(lines)}")
for i in range(0, 60):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
