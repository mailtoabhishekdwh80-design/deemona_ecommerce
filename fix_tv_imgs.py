import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = """
-- Fix TV images with actual TV photos
UPDATE products SET imageurls = '["https://images.pexels.com/photos/5552789/pexels-photo-5552789.jpeg?w=500"]'
WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='TVs');

-- Fix Electronics category
UPDATE products SET imageurls = '["https://images.pexels.com/photos/5552789/pexels-photo-5552789.jpeg?w=500"]'
WHERE categoryid IN (SELECT categoryid FROM categories WHERE categoryname='Electronics')
AND (name LIKE '%TV%' OR name LIKE '%OLED%' OR name LIKE '%QLED%');

-- Fix specific products with better images
UPDATE products SET imageurls = '["https://images.pexels.com/photos/333984/pexels-photo-333984.jpeg?w=500"]'
WHERE name LIKE '%Dyson%' OR name LIKE '%Roomba%' OR name LIKE '%iRobot%';

UPDATE products SET imageurls = '["https://images.pexels.com/photos/3587478/pexels-photo-3587478.jpeg?w=500"]'
WHERE name LIKE '%GoPro%';

UPDATE products SET imageurls = '["https://images.pexels.com/photos/1029757/pexels-photo-1029757.jpeg?w=500"]'
WHERE name LIKE '%Kindle%';

SELECT name, LEFT(imageurls,60) FROM products 
WHERE name IN ('Samsung 65 QLED 4K TV','LG OLED 55 C3','Dyson V15 Detect Vacuum');
"""

result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c", sql],
    capture_output=True, text=True
)
print(result.stdout)
