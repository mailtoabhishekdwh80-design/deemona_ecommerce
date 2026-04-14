import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = """
-- Fix Electronics/TV images
UPDATE products SET imageurls = '["https://images.pexels.com/photos/6782570/pexels-photo-6782570.jpeg?w=500"]'
WHERE name IN ('Samsung 65 QLED 4K TV','LG OLED 55 C3','Sony Bravia XR 65','Philips 55 Ambilight TV','Xiaomi Smart TV 5X 55');

-- Fix Dyson/Appliance images  
UPDATE products SET imageurls = '["https://images.pexels.com/photos/4107278/pexels-photo-4107278.jpeg?w=500"]'
WHERE name IN ('Dyson V15 Detect Vacuum','iRobot Roomba j7+');

-- Fix GoPro image
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3498403/pexels-photo-3498403.jpeg?w=500"]'
WHERE name LIKE '%GoPro%';

-- Fix DJI drone
UPDATE products SET imageurls = '["https://images.pexels.com/photos/2085831/pexels-photo-2085831.jpeg?w=500"]'
WHERE name LIKE '%DJI%';

-- Fix Kindle
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3762800/pexels-photo-3762800.jpeg?w=500"]'
WHERE name LIKE '%Kindle%';

-- Fix all remaining Electronics category with good TV image
UPDATE products SET imageurls = '["https://images.pexels.com/photos/6782570/pexels-photo-6782570.jpeg?w=500"]'
WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname IN ('Electronics','TVs'))
AND imageurls NOT LIKE '%6782570%';

SELECT name, LEFT(imageurls,60) as img FROM products 
WHERE name IN ('Samsung 65 QLED 4K TV','LG OLED 55 C3','Dyson V15 Detect Vacuum','GoPro Hero 12 Black');
"""

result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c", sql],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr[:200] if result.stderr else "")
