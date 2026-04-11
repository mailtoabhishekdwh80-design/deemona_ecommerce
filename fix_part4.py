import re

DB_URL = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

# Fix part 4 - boolean issue in VALUES
# The convert script changed ,1,1,1, to TRUE but shifted columns
# Need to fix the boolean pattern - IsFeatured is boolean, ReorderLevel is int
with open(r"C:\Deemona\mega_seed_pg_part4.sql", "r", encoding="utf-8") as f:
    sql = f.read()

# Fix pattern: where TRUE appears in integer column position
# The issue is ,5,TRUE,TRUE,TRUE) should be ,5,10,TRUE,TRUE,TRUE)
# ReorderLevel got replaced by TRUE

# Fix ,INT,TRUE,TRUE,TRUE) patterns - restore ReorderLevel
# Pattern: stockquantity,reorderlevel,isfeatured,isactive,showpublicly
# ,5,TRUE,TRUE,TRUE) means stockquantity=5, reorderlevel=TRUE (wrong!)

def fix_values(match):
    vals = match.group(0)
    # Fix ,DIGIT,TRUE,TRUE,TRUE) -> ,DIGIT,5,TRUE,TRUE,TRUE) (default reorder=5)
    fixed = re.sub(r',(\d+),TRUE,TRUE,TRUE\)', r',\1,5,TRUE,TRUE,TRUE)', vals)
    return fixed

sql = re.sub(r',\d+,TRUE,TRUE,TRUE\)', fix_values, sql)

with open(r"C:\Deemona\mega_seed_pg_part4_fixed.sql", "w", encoding="utf-8") as f:
    f.write(sql)

print("Part 4 fixed!")
