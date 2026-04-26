with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find and replace the INSERT statement (around line 389-394)
for i in range(len(lines)):
    if "INSERT INTO Suppliers" in lines[i]:
        # Replace the entire INSERT block
        lines[i] = "      INSERT INTO suppliers\n"
        lines[i+1] = "        (name, email, phone, address, city, country, isactive)\n"
        lines[i+2] = "      VALUES (?,?,?,?,?,?,?)\n"
        # Fix the parameters array (line i+3)
        lines[i+3] = "    `, [companyName, contactEmail||null, contactPhone||null, address||null, city||null, country, true]);\n"
        print(f"Fixed INSERT at line {i+1}")
        break

# Fix GET /suppliers/all
for i in range(len(lines)):
    if "SELECT * FROM Suppliers WHERE IsActive=true" in lines[i]:
        lines[i] = lines[i].replace(
            "SELECT * FROM Suppliers WHERE IsActive=true",
            "SELECT supplierid, name AS companyname, email AS contactemail, city, phone FROM suppliers WHERE isactive=true"
        )
        print(f"Fixed GET all at line {i+1}")
        break

# Fix GET /suppliers/:id
for i in range(len(lines)):
    if "SELECT * FROM Suppliers WHERE SupplierID=?" in lines[i]:
        lines[i] = lines[i].replace(
            "SELECT * FROM Suppliers WHERE SupplierID=? AND IsActive=true",
            "SELECT supplierid, name AS companyname, email AS contactemail, city, phone FROM suppliers WHERE supplierid=? AND isactive=true"
        )
        print(f"Fixed GET by ID at line {i+1}")
        break

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Done!")
