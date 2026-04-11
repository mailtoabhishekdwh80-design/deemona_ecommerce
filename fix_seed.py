with open(r"C:\Deemona\seed_empty_cats.sql", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(",'FUR-001',Wakefit',15,", ",'FUR-001','Wakefit',15,")

with open(r"C:\Deemona\seed_empty_cats.sql", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
