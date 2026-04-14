import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

# Category-accurate image map for remaining products
CAT_IMAGES = {
    "Mobiles": "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500",
    "Computers": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500",
    "Electronics": "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=500",
    "Audio": "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500",
    "Cameras": "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=500",
    "TVs": "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=500",
    "Gaming": "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=500",
    "Smart Home": "https://images.unsplash.com/photo-1543512214-318c7553f230?w=500",
    "Mobile Accessories": "https://images.unsplash.com/photo-1609081219090-a6d81d3085bf?w=500",
    "Computer Accessories": "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500",
    "Clothing": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=500",
    "Footwear": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
    "Watches": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
    "Bags & Luggage": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
    "Jewellery": "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500",
    "Beauty": "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=500",
    "Personal Care": "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500",
    "Books": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500",
    "Groceries": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=500",
    "Kitchen": "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=500",
    "Home Decor": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500",
    "Home Appliances": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500",
    "Furniture": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500",
    "Gym Accessories": "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=500",
    "Sports": "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=500",
    "Health & Wellness": "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=500",
    "Vitamins & Supplements": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500",
    "Medicines & Health": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500",
    "Medicines": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500",
    "Baby Products": "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=500",
    "Baby Care & Maternity": "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=500",
    "Toys & Games": "https://images.unsplash.com/photo-1558060370-d644485927b5?w=500",
    "Pet Supplies": "https://images.unsplash.com/photo-1548767797-d8c844163c4a?w=500",
    "Garden": "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=500",
    "Musical Instruments": "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=500",
    "Stationery": "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=500",
    "Office Supplies": "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=500",
    "Automotive": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=500",
    "Travel Accessories": "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?w=500",
    "Photography": "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=500",
    "Yoga & Meditation": "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=500",
    "Ready to Eat": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500",
    "Organic & Natural": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=500",
    "Daily Essentials": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=500",
    "Tools & Home Improvement": "https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=500",
    "Accessible Living": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500",
    "Identity & Expression": "https://images.unsplash.com/photo-1559181567-c3190e787a5b?w=500",
}

# Build SQL to update all non-unsplash products by category
updates = []
for cat, url in CAT_IMAGES.items():
    safe_cat = cat.replace("'", "''")
    img = f'["{url}"]'
    updates.append(f"UPDATE products SET imageurls = '{img}' FROM categories WHERE products.categoryid = categories.categoryid AND categories.categoryname = '{safe_cat}' AND products.imageurls NOT LIKE '%unsplash%';")

sql = "\n".join(updates)
sql += "\nSELECT COUNT(*) AS unsplash_total FROM products WHERE imageurls LIKE '%unsplash%';"

with open(r"C:\Deemona\update_cat_images.sql", "w", encoding="utf-8") as f:
    f.write(sql)

print(f"Generated {len(updates)} category updates")
