with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    content = f.read()

# Find the category line
start = content.find("if (category)")
print(content[start:start+200])
