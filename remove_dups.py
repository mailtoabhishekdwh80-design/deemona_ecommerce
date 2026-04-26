with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find and remove the duplicate old VALUES lines (around line 394-397)
new_lines = []
skip_until = -1
for i, line in enumerate(lines):
    if i < skip_until:
        continue
    # If we hit the duplicate VALUES line, skip it and the next 3 lines
    if i > 390 and "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)" in line:
        skip_until = i + 4  # Skip this line and next 3
        print(f"Removing duplicate at line {i+1}")
        continue
    new_lines.append(line)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "w", encoding="utf-8") as f:
    f.writelines(new_lines)
print("Removed duplicates!")
