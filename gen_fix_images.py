import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

# Use Pexels URLs which allow direct hotlinking
sql = """
-- Mobiles
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]' WHERE name IN ('iPhone 15 Pro Max','iPhone 15','iPhone 14');
UPDATE products SET imageurls = '["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]' WHERE name LIKE '%Samsung Galaxy%' AND name LIKE '%S2%';
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3780681/pexels-photo-3780681.jpeg?w=500"]' WHERE name IN ('OnePlus 12','Google Pixel 8 Pro','Xiaomi 14 Ultra','Redmi Note 13 Pro+');

-- Laptops
UPDATE products SET imageurls = '["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]' WHERE name LIKE '%MacBook%';
UPDATE products SET imageurls = '["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]' WHERE name IN ('Dell XPS 15','HP Spectre x360','ASUS ROG Strix G16');

-- Audio
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]' WHERE name IN ('Sony WH-1000XM5','Bose QuietComfort 45','Apple AirPods Pro 2','Samsung Galaxy Buds FE');
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?w=500"]' WHERE name IN ('JBL Charge 5','Bose SoundLink Flex','Harman Kardon Aura Studio 4','Sonos Era 100 Speaker');

-- Watches
UPDATE products SET imageurls = '["https://images.pexels.com/photos/190819/pexels-photo-190819.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Watches');

-- Footwear
UPDATE products SET imageurls = '["https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?w=500"]' WHERE name LIKE '%Nike%' AND categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Footwear');
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1598508/pexels-photo-1598508.jpeg?w=500"]' WHERE name LIKE '%Adidas%' AND categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Footwear');

-- Clothing
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg?w=500"]' WHERE name LIKE '%Jeans%' OR name LIKE '%Chinos%' OR name LIKE '%Shirt%';
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1656684/pexels-photo-1656684.jpeg?w=500"]' WHERE name LIKE '%Dress%' OR name LIKE '%Kurti%' OR name LIKE '%Blazer%';

-- Books
UPDATE products SET imageurls = '["https://images.pexels.com/photos/256431/pexels-photo-256431.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Books');

-- Kitchen
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Kitchen');

-- Beauty
UPDATE products SET imageurls = '["https://images.pexels.com/photos/2253832/pexels-photo-2253832.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Beauty');

-- Gaming
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Gaming');

-- Smart Home
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Smart Home');

-- Gym & Sports
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname IN ('Gym Accessories','Health & Wellness','Yoga & Meditation'));
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1661950/pexels-photo-1661950.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Sports');

-- Groceries & Food
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname IN ('Groceries','Ready to Eat','Daily Essentials','Organic & Natural'));

-- Medicines & Health
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3683074/pexels-photo-3683074.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname IN ('Medicines','Medicines & Health','Vitamins & Supplements','Accessible Living'));

-- Baby
UPDATE products SET imageurls = '["https://images.pexels.com/photos/35537/child-children-girl-happy.jpg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname IN ('Baby Products','Baby Care & Maternity'));

-- Tools
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Tools & Home Improvement');

-- Travel
UPDATE products SET imageurls = '["https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Travel Accessories');

-- Photography
UPDATE products SET imageurls = '["https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Photography');

-- Automotive
UPDATE products SET imageurls = '["https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Automotive');

-- Furniture & Home Decor
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname IN ('Furniture','Home Decor'));

-- Home Appliances
UPDATE products SET imageurls = '["https://images.pexels.com/photos/5591581/pexels-photo-5591581.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Home Appliances');

-- Pet Supplies
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1108099/pexels-photo-1108099.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Pet Supplies');

-- Toys
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1148998/pexels-photo-1148998.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Toys & Games');

-- Mobile Accessories
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Mobile Accessories');

-- Computer Accessories
UPDATE products SET imageurls = '["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Computer Accessories');

-- Stationery & Office
UPDATE products SET imageurls = '["https://images.pexels.com/photos/256431/pexels-photo-256431.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname IN ('Stationery','Office Supplies'));

-- Musical Instruments
UPDATE products SET imageurls = '["https://images.pexels.com/photos/164938/pexels-photo-164938.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Musical Instruments');

-- Garden
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1407322/pexels-photo-1407322.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Garden');

-- Jewellery
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Jewellery');

-- Bags
UPDATE products SET imageurls = '["https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Bags & Luggage');

-- Personal Care
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3762879/pexels-photo-3762879.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Personal Care');

-- Identity & Expression
UPDATE products SET imageurls = '["https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?w=500"]' WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Identity & Expression');

SELECT COUNT(*) as total FROM products WHERE isactive=true;
"""

with open(r"C:\Deemona\fix_all_images_pg.sql", "w", encoding="utf-8") as f:
    f.write(sql)
print("SQL generated!")
