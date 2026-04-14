with open(r"C:\Deemona\Deemona_Backend\deemona-backend\config\db.js", "r", encoding="utf-8") as f:
    content = f.read()

# Find execute wrapper
start = content.find("pool.execute")
print(content[start:start+500])
