import subprocess, json

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

# Get all products
result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-t", "-c",
     "SELECT productid, name, brand, categoryname FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE p.isactive=true ORDER BY p.productid;"],
    capture_output=True, text=True
)

# Map each product to accurate Unsplash image
IMAGE_MAP = {
    # Mobiles
    "Samsung Galaxy S24 Ultra": "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500",
    "iPhone 15 Pro Max": "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=500",
    "iPhone 15": "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=500",
    "iPhone 14": "https://images.unsplash.com/photo-1664478546384-d57ffe74a78c?w=500",
    "OnePlus 12": "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500",
    "Google Pixel 8 Pro": "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500",
    "Xiaomi 14 Ultra": "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500",
    # Laptops
    "MacBook Air M3": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500",
    "MacBook Pro 14 M3 Pro": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500",
    "Dell XPS 15": "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=500",
    "HP Spectre x360": "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=500",
    "ASUS ROG Strix G16": "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=500",
    # Audio
    "Sony WH-1000XM5": "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500",
    "Apple AirPods Pro 2": "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500",
    "Bose QuietComfort 45": "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500",
    "JBL Charge 5": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500",
    # Cameras
    "Sony Alpha A7 IV": "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=500",
    "Canon EOS R6 Mark II": "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=500",
    "GoPro Hero 12 Black": "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=500",
    "DJI Mini 4 Pro": "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=500",
    "DJI Mini 4 Pro Drone": "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=500",
    # Watches
    "Apple Watch Series 9": "https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=500",
    "Samsung Galaxy Watch 6": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
    "Garmin Forerunner 55": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
    "Garmin Forerunner 265": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
    "Casio G-Shock GA-2100": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
    # TVs
    'Samsung 65" QLED 4K TV': "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=500",
    'Samsung 65 QLED 4K TV': "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=500",
    'LG OLED 55" C3': "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=500",
    'LG OLED 55 C3': "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=500",
    'Sony Bravia XR 65"': "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=500",
    # Gaming
    "Sony PlayStation 5": "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=500",
    "Sony PlayStation 5 Console": "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=500",
    "Xbox Series X": "https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=500",
    "Xbox Series X Console": "https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=500",
    "Nintendo Switch OLED": "https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=500",
    "MSI RTX 4070 Super GPU": "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=500",
    "MSI RTX 4070 Super": "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=500",
    # Footwear
    "Nike Air Force 1 Low": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
    "Nike Air Max 270": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
    "Adidas Ultraboost 23": "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500",
    "Adidas Stan Smith": "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500",
    "Converse Chuck Taylor All Star": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
    "Birkenstock Arizona Sandal": "https://images.unsplash.com/photo-1603487742131-4160ec999306?w=500",
    # Kitchen
    "Philips Air Fryer XXL": "https://images.unsplash.com/photo-1585515320310-259814833e62?w=500",
    "Instant Pot Duo 7-in-1": "https://images.unsplash.com/photo-1585515320310-259814833e62?w=500",
    "KitchenAid Stand Mixer": "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=500",
    # Clothing
    "Levi 511 Slim Jeans": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=500",
    "Nike Dri-FIT Running Tee": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500",
    "Nike Dri-FIT Running Tee Men": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500",
    # Bags
    "Samsonite Backpack 25L": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
    "American Tourister Trolley 68cm": "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?w=500",
    "American Tourister Cabin 55cm": "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?w=500",
    # Beauty
    "The Ordinary Niacinamide 10%": "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500",
    "Cetaphil Moisturizing Lotion": "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500",
    "Minimalist SPF 50 PA++++": "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=500",
    # Books
    "Atomic Habits": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500",
    "The Psychology of Money": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500",
    "Sapiens": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500",
    # Grocery
    "Aashirvaad Atta 10kg": "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=500",
    "Maggi Masala Noodles 12 Pack": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500",
    "Amul Ghee 1L": "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=500",
    # Furniture
    "Wakefit Orthopaedic Mattress Queen": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500",
    "Urban Ladder Sofa 3 Seater": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500",
    # Smart Home
    "Amazon Echo Dot 5th Gen": "https://images.unsplash.com/photo-1543512214-318c7553f230?w=500",
    "Philips Hue Starter Kit": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500",
    # Gym
    "Kore PVC 20kg Dumbbell Set": "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=500",
    "Decathlon Treadmill T540C": "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=500",
    # Baby
    "Pampers Premium Care S64": "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=500",
    "Mamy Poko Pants XL 54pc": "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=500",
}

# Build UPDATE SQL
updates = []
for name, url in IMAGE_MAP.items():
    safe_name = name.replace("'", "''")
    img_json = f'["{url}"]'
    updates.append(f"UPDATE products SET imageurls = '{img_json}' WHERE name = '{safe_name}';")

sql = "\n".join(updates)
sql += "\nSELECT COUNT(*) as updated FROM products WHERE imageurls LIKE '%unsplash%';"

# Write to file
with open(r"C:\Deemona\update_images.sql", "w", encoding="utf-8") as f:
    f.write(sql)

print(f"Generated {len(updates)} image updates")
