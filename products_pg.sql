-- Auto-generated PostgreSQL product seed
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Samsung Galaxy S24 Ultra','200MP camera, S-Pen, 12GB RAM, 256GB','MOB-001','Samsung',9,124999,134999,89999,49,10,true,true,true,'','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('iPhone 15 Pro Max','A17 Pro chip, 48MP, Titanium, 256GB','MOB-002','Apple',9,159900,169900,119999,35,5,true,true,true,'','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('OnePlus 12','Snapdragon 8 Gen 3, 50MP, 16GB RAM','MOB-003','OnePlus',9,64999,69999,49999,60,10,true,true,true,'','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Google Pixel 8 Pro','Google AI camera, 7 years updates, 128GB','MOB-004','Google',9,84999,92999,64999,40,8,false,true,true,'','["https://images.pexels.com/photos/1201996/pexels-photo-1201996.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Xiaomi 14 Ultra','Leica camera, Snapdragon 8 Gen 3, 512GB','MOB-005','Xiaomi',9,99999,109999,74999,30,5,true,true,true,'','["https://images.pexels.com/photos/1334597/pexels-photo-1334597.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Realme GT 5 Pro','Snapdragon 8 Gen 3, 144Hz, 50MP','MOB-006','Realme',9,39999,44999,28999,80,15,false,true,true,'','["https://images.pexels.com/photos/3780681/pexels-photo-3780681.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Samsung Galaxy A55','50MP OIS, 5000mAh, 8GB RAM, IP67','MOB-008','Samsung',9,34999,38999,24999,100,20,false,true,true,'','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('iPhone 15','A16 Bionic, 48MP, Dynamic Island, 128GB','MOB-009','Apple',9,79900,84900,59999,45,8,true,true,true,'','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Redmi Note 13 Pro+','200MP, 120W charging, 12GB RAM','MOB-010','Xiaomi',9,29999,32999,19999,120,25,false,true,true,'','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('MacBook Air M3','Apple M3, 8GB, 256GB SSD, 13.6 inch','LAP-001','Apple',10,114900,119900,89999,30,5,true,true,true,'','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Dell XPS 15','Intel i9, 32GB, RTX 4060, 15.6 inch OLED','LAP-002','Dell',10,189900,199900,149999,15,3,true,true,true,'','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('HP Spectre x360','Intel i7, 16GB, 512GB, 2-in-1, 14 inch','LAP-003','HP',10,129900,139900,99999,20,4,false,true,true,'','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('ASUS ROG Strix G16','Ryzen 9, 32GB, RTX 4070, 240Hz','LAP-005','ASUS',10,164900,174900,124999,12,3,true,true,true,'','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('MacBook Pro 14 M3 Pro','M3 Pro, 18GB, 512GB, Liquid Retina XDR','LAP-007','Apple',10,199900,209900,159999,10,2,true,true,true,'','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Sony Alpha A7 IV','33MP full-frame, 4K60, IBIS, mirrorless','CAM-001','Sony',11,249990,264990,199999,8,2,true,true,true,'','["https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Canon EOS R6 Mark II','24.2MP, 4K60, IBIS, full-frame','CAM-002','Canon',11,229990,244990,184999,10,2,true,true,true,'','["https://images.pexels.com/photos/225157/pexels-photo-225157.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('GoPro Hero 12 Black','5.3K60, HyperSmooth 6.0, waterproof','CAM-004','GoPro',11,39999,44999,28999,50,10,true,true,true,'','["https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('DJI Mini 4 Pro','4K60 HDR drone, 34 min, obstacle sensing','CAM-005','DJI',11,94999,104999,74999,15,3,true,true,true,'','["https://images.pexels.com/photos/336232/pexels-photo-336232.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Sony WH-1000XM5','Industry-leading ANC, 30hr battery','AUD-001','Sony',12,26990,29990,19999,80,15,true,true,true,'','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Apple AirPods Pro 2','H2 chip, ANC, Transparency, MagSafe','AUD-002','Apple',12,24900,26900,18999,70,12,true,true,true,'','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Bose QuietComfort 45','Legendary ANC, 24hr, foldable','AUD-003','Bose',12,29900,32900,22999,45,8,false,true,true,'','["https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('JBL Charge 5','Portable speaker, IP67, 20hr, powerbank','AUD-004','JBL',12,14999,16999,9999,100,20,true,true,true,'','["https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('boAt Rockerz 450','40hr, Bluetooth 5.0, foldable','AUD-006','boAt',12,1499,2499,799,300,50,false,true,true,'','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Samsung 65" QLED 4K','QN90C, 4K, 144Hz, Neo QLED, Smart','TV-001','Samsung',13,189999,209999,149999,10,2,true,true,true,'','["https://images.pexels.com/photos/1201996/pexels-photo-1201996.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('LG 55" OLED C3','OLED evo, 4K, 120Hz, webOS, gaming','TV-002','LG',13,149999,169999,114999,12,3,true,true,true,'','["https://images.pexels.com/photos/1201996/pexels-photo-1201996.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Sony Bravia 7 55"','Mini LED, 4K, 120Hz, Google TV','TV-003','Sony',13,139999,154999,109999,8,2,false,true,true,'','["https://images.pexels.com/photos/1201996/pexels-photo-1201996.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Mi 43" 4K UHD','PatchWall, 4K, Dolby Vision, Smart','TV-004','Xiaomi',13,29999,34999,19999,50,10,false,true,true,'','["https://images.pexels.com/photos/1201996/pexels-photo-1201996.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Instant Pot Duo 7-in-1','Pressure cooker, slow cooker, 6qt','KIT-001','Instant Pot',14,8999,10999,5999,80,15,true,true,true,'','["https://images.pexels.com/photos/3184183/pexels-photo-3184183.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Philips Air Fryer XXL','7L capacity, 90% less fat, digital','KIT-002','Philips',14,12999,14999,8999,60,12,true,true,true,'','["https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('KitchenAid Stand Mixer','5.5L, 10 speeds, tilt-head, 325W','KIT-004','KitchenAid',14,54999,59999,41999,12,3,false,true,true,'','["https://images.pexels.com/photos/3184183/pexels-photo-3184183.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Prestige Cooker 5L','Aluminium, ISI mark, anti-bulge','KIT-005','Prestige',14,1599,1999,899,200,40,false,true,true,'','["https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Mamaearth Vitamin C Serum','10% Vitamin C, glow serum, 30ml','BTY-002','Mamaearth',20,599,699,299,400,80,true,true,true,'','["https://images.pexels.com/photos/2253832/pexels-photo-2253832.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('LOreal Paris Revitalift','Anti-wrinkle cream, SPF 28, 50ml','BTY-004','LOreal',20,799,999,399,200,40,false,true,true,'','["https://images.pexels.com/photos/3762879/pexels-photo-3762879.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Philips BT3231 Beard Trimmer','20 length settings, 90min, Li-ion','BTY-008','Philips',20,1299,1599,699,200,40,true,true,true,'','["https://images.pexels.com/photos/2253832/pexels-photo-2253832.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Apple Watch Series 9','GPS, 41mm, crash detection, ECG','WAT-001','Apple',25,41900,44900,32999,40,8,true,true,true,'','["https://images.pexels.com/photos/190819/pexels-photo-190819.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Samsung Galaxy Watch 6','1.5", sapphire glass, BIA sensor','WAT-002','Samsung',25,29999,32999,22999,50,10,true,true,true,'','["https://images.pexels.com/photos/277390/pexels-photo-277390.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Garmin Forerunner 265','AMOLED, running metrics, HRV status','WAT-003','Garmin',25,44999,49999,34999,20,4,false,true,true,'','["https://images.pexels.com/photos/190819/pexels-photo-190819.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Casio G-Shock GA-2100','Carbon Core, solar, 200m water resist','WAT-006','Casio',25,8999,9999,5999,60,12,false,true,true,'','["https://images.pexels.com/photos/277390/pexels-photo-277390.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('American Tourister Trolley 68cm','4 wheels, TSA lock, expandable','BAG-001','American Tourister',26,5999,7999,3499,50,10,true,true,true,'','["https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Samsonite Backpack 25L','Laptop 15.6", water resistant, USB','BAG-002','Samsonite',26,3999,4999,2299,100,20,false,true,true,'','["https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Wildcraft Backpack 45L','Hiking, waterproof, MOLLE, trekking','BAG-003','Wildcraft',26,2999,3999,1699,80,15,false,true,true,'','["https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Nike Air Max 270','Air cushioning, lifestyle sneaker','FOT-001','Nike',28,12995,14995,8999,80,15,true,true,true,'','["https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Adidas Ultraboost 23','Boost midsole, Primeknit, running','FOT-002','Adidas',28,15999,17999,11999,60,12,true,true,true,'','["https://images.pexels.com/photos/1598508/pexels-photo-1598508.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Bata Comfit Sandals','Leather, casual, comfort footbed','FOT-003','Bata',28,1299,1599,699,200,40,false,true,true,'','["https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Woodland Trekking Shoes','Waterproof, lace-up, high ankle','FOT-004','Woodland',28,3999,4999,2299,80,15,false,true,true,'','["https://images.pexels.com/photos/1598508/pexels-photo-1598508.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Crocs Classic Clog','Lightweight, slip-resistant, beach','FOT-007','Crocs',28,3499,3999,1999,150,30,false,true,true,'','["https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('The Psychology of Money','Morgan Housel, wealth mindset','BOK-011','Morgan Housel',3,299,399,149,500,100,true,true,true,'','["https://images.pexels.com/photos/256431/pexels-photo-256431.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Atomic Habits','James Clear, habit building, bestseller','BOK-012','James Clear',3,349,450,174,500,100,true,true,true,'','["https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('The Alchemist','Paulo Coelho, fiction, philosophical','BOK-013','Paulo Coelho',3,199,299,99,500,100,false,true,true,'','["https://images.pexels.com/photos/256431/pexels-photo-256431.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Sapiens','Yuval Noah Harari, human history','BOK-018','Yuval Harari',3,399,550,199,300,60,true,true,true,'','["https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Wakefit Orthopaedic Mattress','6 inch, Queen size, 10 year warranty','FUR-001','Wakefit',4,12999,17999,8999,30,5,true,true,true,'','["https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Nilkamal Plastic Chair','Heavy duty, weather resistant, stackable','FUR-002','Nilkamal',4,899,1299,499,200,40,false,true,true,'','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Urban Ladder Sofa 3 Seater','Fabric, wooden legs, comfortable, modern','FUR-004','Urban Ladder',4,24999,32999,17999,10,2,true,true,true,'','["https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('LG 7kg Washing Machine','Direct Drive, 6 motion, steam, 5 star','APP-011','LG',5,28999,32999,20299,15,3,true,true,true,'','["https://images.pexels.com/photos/5591581/pexels-photo-5591581.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Samsung 340L Refrigerator','Frost free, twin cooling plus, inverter','APP-012','Samsung',5,32999,37999,23099,10,2,true,true,true,'','["https://images.pexels.com/photos/3735218/pexels-photo-3735218.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Daikin 1.5 Ton 5 Star AC','Inverter, copper coil, PM 2.5 filter','APP-013','Daikin',5,44999,51999,31499,8,2,true,true,true,'','["https://images.pexels.com/photos/5591581/pexels-photo-5591581.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Kore PVC 20kg Dumbbell Set','Adjustable, rod + plates, home gym','GYM-009','Kore',6,1999,2499,1199,100,20,true,true,true,'','["https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Boldfit Resistance Bands 5pc','Latex, 10-50 lbs, workout, door anchor','SPT-023','Boldfit',6,599,799,299,200,40,false,true,true,'','["https://images.pexels.com/photos/1954524/pexels-photo-1954524.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('SG RSD Xtreme Cricket Bat','English willow, grade 1, full ready play','SPT-009','SG',7,4999,5999,3499,30,6,true,true,true,'','["https://images.pexels.com/photos/1661950/pexels-photo-1661950.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Yonex Astrox 99 Badminton','Rotational generator system, 4U, G5','SPT-010','Yonex',7,8999,10999,6299,20,4,true,true,true,'','["https://images.pexels.com/photos/3659681/pexels-photo-3659681.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Nike Premier League Football','FIFA approved, durable, all surface','SPT-011','Nike',7,2999,3499,1799,100,20,false,true,true,'','["https://images.pexels.com/photos/47730/the-ball-stadion-football-the-pitch-47730.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Aashirvaad Atta 10kg','Whole wheat, chakki fresh, nutritious','GRO-001','Aashirvaad',21,499,549,249,500,100,true,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Tata Tea Premium 500g','Strong CTC tea, refreshing brew','GRO-002','Tata Tea',21,249,279,119,600,120,false,true,true,'','["https://images.pexels.com/photos/1624487/pexels-photo-1624487.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Nescafe Classic 200g','Rich aroma, smooth taste, instant','GRO-003','Nescafe',21,499,549,249,400,80,false,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Amul Ghee 1L','Pure cow ghee, tin pack, traditional','GRO-007','Amul',21,599,649,299,300,60,true,true,true,'','["https://images.pexels.com/photos/1624487/pexels-photo-1624487.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Maggi Masala Noodles 12 Pack','2-minute noodles, classic masala','GRO-010','Nestle',21,199,219,89,800,150,true,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Pedigree Adult Dog Food 10kg','Complete nutrition, chicken & rice','PET-001','Pedigree',22,1899,2199,999,100,20,true,true,true,'','["https://images.pexels.com/photos/1108099/pexels-photo-1108099.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Whiskas Cat Food 1.2kg','Ocean fish flavor, 7+ vitamins','PET-002','Whiskas',22,499,599,249,200,40,false,true,true,'','["https://images.pexels.com/photos/1276553/pexels-photo-1276553.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('LEGO Technic Lamborghini','2696 pieces, 1:8 scale, collectible','TOY-001','LEGO',17,22999,24999,17999,15,3,true,true,true,'','["https://images.pexels.com/photos/1148998/pexels-photo-1148998.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Monopoly Classic Board Game','Family game, 2-8 players, ages 8+','TOY-002','Hasbro',17,799,999,399,200,40,false,true,true,'','["https://images.pexels.com/photos/776654/pexels-photo-776654.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Pampers Premium Care S64','Extra soft, 12hr protection, newborn','BAB-001','Pampers',16,999,1199,549,500,100,true,true,true,'','["https://images.pexels.com/photos/35537/child-children-girl-happy.jpg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Philips Avent Bottle 260ml','Natural, slow flow, anti-colic','BAB-004','Philips',16,799,999,399,200,40,false,true,true,'','["https://images.pexels.com/photos/35537/child-children-girl-happy.jpg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Sony PlayStation 5','4K gaming, SSD, DualSense controller','GAM-001','Sony',31,54990,59990,44990,10,2,true,true,true,'','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Xbox Series X','4K 120fps, 1TB NVMe, Game Pass ready','GAM-002','Microsoft',31,52990,55990,42990,10,2,true,true,true,'','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Nintendo Switch OLED','7 inch OLED, 64GB, tabletop/handheld','GAM-003','Nintendo',31,34999,36999,27999,15,3,true,true,true,'','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Amazon Echo Dot 5th Gen','Alexa, improved audio, eero mesh WiFi','SHO-001','Amazon',32,4499,5499,3149,100,20,true,true,true,'','["https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Philips Hue Starter Kit','3 bulbs + bridge, 16M colors, voice','SHO-003','Philips',32,8999,10999,6299,40,8,true,true,true,'','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Levis 511 Slim Jeans','Comfort stretch, 99% cotton, mid rise','CLO-013','Levis',2,2999,3999,1799,120,25,true,true,true,'','["https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Nike Dri-FIT Running Tee','Moisture wicking, breathable, sport','CLO-014','Nike',2,1499,1799,899,200,40,false,true,true,'','["https://images.pexels.com/photos/1656684/pexels-photo-1656684.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('H&M Women Floral Midi Dress','Viscose, v-neck, sleeveless, flared','CLO-016','H&M',2,1499,1799,899,100,20,true,true,true,'','["https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Manyavar Men Sherwani','Silk blend, embroidered, wedding gold','CLO-024','Manyavar',2,12999,15999,9099,20,4,true,true,true,'','["https://images.pexels.com/photos/1656684/pexels-photo-1656684.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Revital H Multivitamin 60 Caps','Daily multivitamin for men, energy','MED2-005','Revital',8,399,449,199,400,80,true,true,true,'','["https://images.pexels.com/photos/3683074/pexels-photo-3683074.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Volini Pain Relief Spray 100g','Fast acting pain relief spray','MED2-006','Ranbaxy',8,199,229,99,500,100,false,true,true,'','["https://images.pexels.com/photos/3683074/pexels-photo-3683074.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Faber-Castell Colour Pencils 48','Premium quality, vibrant, shatterproof','STA-002','Faber-Castell',30,499,649,249,200,40,true,true,true,'','["https://images.pexels.com/photos/256431/pexels-photo-256431.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Pilot G2 Gel Pen 10 Pack','0.5mm, smooth writing, black','STA-003','Pilot',30,399,499,199,300,60,false,true,true,'','["https://images.pexels.com/photos/256431/pexels-photo-256431.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Oral-B Electric Toothbrush','Pro 500, 2 modes, pressure sensor','PRC-001','Oral-B',29,1999,2499,1199,100,20,true,true,true,'','["https://images.pexels.com/photos/3762879/pexels-photo-3762879.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Dettol Hand Sanitizer 500ml','70% alcohol, kills 99.9% germs','PRC-003','Dettol',29,199,249,89,500,100,false,true,true,'','["https://images.pexels.com/photos/3762879/pexels-photo-3762879.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Ugaoo Indoor Plant Combo','Pothos, snake plant, money plant set','GAR-001','Ugaoo',24,699,999,349,100,20,true,true,true,'','["https://images.pexels.com/photos/1407322/pexels-photo-1407322.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Fiskars Garden Trowel Set','3 piece, stainless steel, ergonomic','GAR-006','Fiskars',24,999,1299,549,80,15,false,true,true,'','["https://images.pexels.com/photos/1407322/pexels-photo-1407322.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Tanishq Gold Pendant 22KT','Floral design, BIS hallmark, 1.5g','JEW-001','Tanishq',27,8999,9999,6999,20,4,true,true,true,'','["https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Voylla Silver Bracelet','92.5 sterling silver, oxidised, bohemian','JEW-003','Voylla',27,799,999,399,100,20,false,true,true,'','["https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('HP LaserJet Pro M404n','Mono laser, 38ppm, duplex, LAN','OFF-002','HP',19,24999,28999,18999,15,3,false,true,true,'','["https://images.pexels.com/photos/612815154858/pexels-photo-612815.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Classmate Notebook A4 6 Pack','180 pages, ruled, student notebook','OFF-004','Classmate',19,199,249,89,1000,200,false,true,true,'','["https://images.pexels.com/photos/256431/pexels-photo-256431.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Yamaha F310 Acoustic Guitar','Steel string, spruce top, beginners','MUS-001','Yamaha',23,8999,10999,5999,25,5,true,true,true,'','["https://images.pexels.com/photos/1407322/pexels-photo-1407322.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Casio CT-S300 Keyboard','61 keys, 48 polyphony, 400 tones','MUS-002','Casio',23,5999,6999,3799,30,6,false,true,true,'','["https://images.pexels.com/photos/164938/pexels-photo-164938.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('3M Car Care Kit','Wash, polish, wax, interior cleaner','AUT-001','3M',18,1999,2499,999,150,30,false,true,true,'','["https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Garmin DriveSmart 65 GPS','6.95", live traffic, India maps','AUT-004','Garmin',18,14999,17999,9999,20,4,false,true,true,'','["https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Oziva Protein & Herbs Women','25g protein, whey + herbs, 500g','HLW-001','Oziva',33,999,1299,599,100,20,true,true,true,'','["https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Yoga Mat 6mm Anti-Slip','TPE material, carrying strap, 183x61cm','HLW-004','Boldfit',33,599,799,299,200,40,false,true,true,'','["https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Surf Excel Easy Wash 3kg','Detergent powder, lemon fresh','DAI-001','Surf Excel',34,299,349,149,500,100,true,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Harpic Power Plus 500ml','Toilet cleaner, kills 99.9% germs','DAI-002','Harpic',34,99,119,49,800,150,false,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('HealthKart Omega 3 Fish Oil','1000mg, EPA+DHA, heart health, 60 caps','VIT-002','HealthKart',35,499,699,249,400,80,true,true,true,'','["https://images.pexels.com/photos/3683074/pexels-photo-3683074.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('HealthKart HK Vitals Biotin','10000mcg, hair growth, nails, 60 caps','VIT-012','HealthKart',35,499,699,249,300,60,true,true,true,'','["https://images.pexels.com/photos/3683074/pexels-photo-3683074.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Manduka PRO Yoga Mat 6mm','85 inch, lifetime guarantee, dense','YOG-002','Manduka',36,12999,14999,9099,20,4,true,true,true,'','["https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('American Tourister Cabin 55cm','Spinner, TSA lock, expandable, light','TRV-005','American Tourister',37,5999,7999,3999,50,10,true,true,true,'','["https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Joby GorillaPod 3K Kit','Flexible tripod + ballhead, 3kg','PHO-001','Joby',38,3999,4999,2799,80,15,true,true,true,'','["https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('MTR Ready to Eat Dal Makhani','Restaurant style, 300g, microwave','RTE-001','MTR',39,99,129,49,1000,200,true,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Yoga Bar Oats Berries 12 Pack','No refined sugar, 8g protein, gluten free','RTE-006','Yoga Bar',39,599,749,299,500,100,true,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('24 Mantra Organic Basmati 5kg','USDA certified, aged, long grain','ORG-001','24 Mantra',40,599,699,299,300,60,true,true,true,'','["https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Anker 65W GaN Charger','3-port, USB-C PD, ultra compact','MACC-002','Anker',41,2999,3499,1799,150,30,true,true,true,'','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('MI 20000mAh Power Bank 3i','18W fast charge, dual USB, LED','MACC-007','Xiaomi',41,1499,1999,899,200,40,false,true,true,'','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Logitech C920 HD Webcam','1080p 30fps, stereo mic, autofocus','CACC-001','Logitech',42,7999,9999,5599,80,15,true,true,true,'','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Blue Yeti USB Microphone','Cardioid condenser, studio quality','CACC-010','Blue',42,10999,12999,7699,40,8,true,true,true,'','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Omron Blood Pressure Monitor','Digital, upper arm, auto inflate','ACC-003','Omron',43,1999,2499,1199,80,15,true,true,true,'','["https://images.pexels.com/photos/3683074/pexels-photo-3683074.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Foldable Wheelchair Standard','Steel frame, padded seat, 18 inch','ACC-009','Karma',43,7999,9999,5499,15,3,true,true,true,'','["https://images.pexels.com/photos/3683074/pexels-photo-3683074.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Bosch GSB 13 RE Drill','550W, 13mm, keyless chuck, kit box','TOL-001','Bosch',44,2999,3499,1999,40,8,true,true,true,'','["https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Stanley Claw Hammer 500g','Forged steel, rubber grip, 13 inch','TOL-002','Stanley',44,499,649,249,100,20,false,true,true,'','["https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Mamy Poko Pants XL 54pc','Extra absorb, 12-17kg baby weight','BAB2-001','Mamy Poko',45,999,1199,549,300,60,true,true,true,'','["https://images.pexels.com/photos/35537/child-children-girl-happy.jpg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs)
VALUES ('Mothercare Maternity Pillow','C-shape, full body, pregnancy support','BAB2-003','Mothercare',45,1499,1999,899,50,10,true,true,true,'','["https://images.pexels.com/photos/35537/child-children-girl-happy.jpg?w=500"]')
ON CONFLICT (SKU) DO UPDATE SET ImageURLs=EXCLUDED.ImageURLs, Price=EXCLUDED.Price, StockQuantity=EXCLUDED.StockQuantity;