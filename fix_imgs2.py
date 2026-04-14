import subprocess

db_url = "postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona"

sql = """
-- Fix Dyson - should be vacuum cleaner image not TV
UPDATE products SET imageurls = '["https://images.pexels.com/photos/4107278/pexels-photo-4107278.jpeg?w=500"]'
WHERE name LIKE '%Dyson%';

-- Fix GoPro - action camera image
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3498403/pexels-photo-3498403.jpeg?w=500"]'
WHERE name LIKE '%GoPro%';

-- Fix iRobot - robot vacuum
UPDATE products SET imageurls = '["https://images.pexels.com/photos/4107278/pexels-photo-4107278.jpeg?w=500"]'
WHERE name LIKE '%iRobot%' OR name LIKE '%Roomba%';

-- Fix Kindle - ereader
UPDATE products SET imageurls = '["https://images.pexels.com/photos/3762800/pexels-photo-3762800.jpeg?w=500"]'
WHERE name LIKE '%Kindle%';

-- Check duplicates
SELECT name, COUNT(*) FROM products WHERE name LIKE '%GoPro%' GROUP BY name;
"""

result = subprocess.run(
    ["docker", "run", "--rm", "-i", "postgres:16-alpine", "psql", db_url, "-c", sql],
    capture_output=True, text=True
)
print(result.stdout)
