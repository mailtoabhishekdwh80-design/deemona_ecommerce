

-- ═══════════════════════════════════════════════════════════
-- MEGA SEED PART 1: New Categories + Mobile Accessories
-- ═══════════════════════════════════════════════════════════

INSERT INTO Categories (CategoryName, Description) VALUES
('Mobile Accessories',   'Cases, chargers, cables and mobile accessories'),
('Computer Accessories', 'Webcams, USB hubs, cooling pads and peripherals'),
('Gaming',               'Consoles, controllers, gaming gear and accessories'),
('Smart Home',           'Smart bulbs, speakers, security and automation'),
('Organic & Natural',    'Organic food, natural beauty and eco products'),
('Vitamins & Supplements','Vitamins, minerals and health supplements'),
('Travel Accessories',   'Luggage, travel pillows, adapters and organizers'),
('Photography',          'Camera bags, tripods, lighting and accessories'),
('Yoga & Meditation',    'Yoga mats, blocks, meditation and mindfulness'),
('Ready to Eat',         'Instant food, snacks, ready meals and beverages') ON CONFLICT (SKU) DO NOTHING;














































-- ═══════════════════════════════════════════════════════════
-- MOBILE ACCESSORIES (25 products)
-- ═══════════════════════════════════════════════════════════
INSERT INTO Products (Name,Description,SKU,Brand,CategoryID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,IsFeatured,IsActive,ShowPublicly,Tags,ImageURLs) VALUES
('Spigen iPhone 15 Case Ultra Hybrid','Military grade protection, clear back, wireless charging compatible','MACC-001','Spigen',41,999,1299,599,200,40,TRUE,TRUE,TRUE,'spigen,iphone case,clear,protection','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Anker 65W GaN Charger','3-port, USB-C PD, ultra compact, fast charging','MACC-002','Anker',41,2999,3499,1799,150,30,TRUE,TRUE,TRUE,'anker,charger,gan,fast charging','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Belkin USB-C to Lightning Cable 1m','MFi certified, braided, fast charging','MACC-003','Belkin',41,1499,1799,899,200,40,FALSE,TRUE,TRUE,'belkin,usb-c,lightning,cable','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('boAt Rugged v3 Cable Micro USB','Tangle-free, nylon braided, 1.5m','MACC-004','boAt',41,299,399,149,500,100,FALSE,TRUE,TRUE,'boat,cable,micro usb,braided','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Samsung 25W Super Fast Charger','USB-C, adaptive fast charging, compact','MACC-005','Samsung',41,1299,1499,799,200,40,FALSE,TRUE,TRUE,'samsung,charger,25w,fast charging','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Mophie Powerstation 10000mAh','USB-C PD 18W, dual output, slim','MACC-006','Mophie',41,3999,4999,2399,100,20,TRUE,TRUE,TRUE,'mophie,power bank,10000mah,usb-c','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('MI 20000mAh Power Bank 3i','18W fast charge, dual USB, LED indicator','MACC-007','Xiaomi',41,1499,1999,899,200,40,FALSE,TRUE,TRUE,'mi,power bank,20000mah,fast charge','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('RhinoShield Samsung S24 Case','ShockSpread technology, 3.5m drop protection','MACC-008','RhinoShield',41,2499,2999,1499,100,20,FALSE,TRUE,TRUE,'rhinoshield,samsung case,shockproof,protection','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Portronics Mport 7C USB Hub','7-in-1, USB-C, HDMI 4K, SD card, 100W PD','MACC-009','Portronics',41,1999,2499,1199,100,20,FALSE,TRUE,TRUE,'portronics,usb hub,7in1,hdmi','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Tempered Glass Samsung A55 5G','9H hardness, anti fingerprint, edge to edge','MACC-010','Spigen',41,299,399,149,500,100,FALSE,TRUE,TRUE,'tempered glass,screen protector,9h,samsung','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Apple MagSafe Charger 15W','Magnetic wireless, 1m cable, fast charge','MACC-011','Apple',41,3900,4200,2999,80,15,TRUE,TRUE,TRUE,'apple,magsafe,wireless,charger','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Nillkin Car Phone Mount','Gravity holder, CD slot, 360 rotation','MACC-012','Nillkin',41,799,999,399,200,40,FALSE,TRUE,TRUE,'car mount,phone holder,gravity,360','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Otterbox Commuter iPhone 15','Dual layer protection, pocket friendly','MACC-013','Otterbox',41,3499,3999,2099,80,15,FALSE,TRUE,TRUE,'otterbox,iphone,commuter,dual layer','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Hoco Wireless Charging Pad 15W','Qi certified, LED indicator, slim 7mm','MACC-014','Hoco',41,799,999,399,200,40,FALSE,TRUE,TRUE,'wireless charging,qi,15w,slim','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('boAt Dual Port Car Charger 36W','Quick charge 3.0, dual USB, LED','MACC-015','boAt',41,599,799,299,300,60,FALSE,TRUE,TRUE,'boat,car charger,36w,quick charge','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Fibbr Ultra HDMI 2.1 Cable 2m','8K 60Hz, 48Gbps, fiber optic core','MACC-016','Fibbr',41,1999,2499,1199,100,20,FALSE,TRUE,TRUE,'hdmi,8k,fiber optic,cable','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Ringke Fusion OnePlus 12 Case','Crystal clear, raised bezels, drop proof','MACC-017','Ringke',41,799,999,399,150,30,FALSE,TRUE,TRUE,'ringke,oneplus case,crystal clear,fusion','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Anker PowerCore Slim 10000','PD 20W, slim 9mm, dual port, lightweight','MACC-018','Anker',41,2499,2999,1499,120,25,FALSE,TRUE,TRUE,'anker,power bank,slim,10000mah','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('ESR Magnetic Phone Stand','MagSafe compatible, desktop, 360 rotate','MACC-019','ESR',41,1299,1599,799,100,20,FALSE,TRUE,TRUE,'esr,phone stand,magsafe,magnetic','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Baseus Type-C Cable 100W 2m','5A fast charge, data transfer, braided','MACC-020','Baseus',41,499,699,249,300,60,FALSE,TRUE,TRUE,'baseus,type-c,100w,fast charge','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Popsockets PopGrip Phone Grip','Swappable top, expandable stand, all phones','MACC-021','Popsockets',41,499,699,249,300,60,FALSE,TRUE,TRUE,'popsockets,grip,stand,phone','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Spigen Screen Protector iPhone 15 Pro','EZ FIT, 2 pack, 9H, oleophobic coating','MACC-022','Spigen',41,799,999,399,200,40,FALSE,TRUE,TRUE,'spigen,screen protector,iphone,ez fit','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Ugreen 6-in-1 USB-C Hub','4K HDMI, USB 3.0, SD/TF, 100W PD','MACC-023','Ugreen',41,2499,2999,1499,100,20,FALSE,TRUE,TRUE,'ugreen,usb-c hub,6in1,4k hdmi','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),
('Stuffcool 3-in-1 Charging Cable','Lightning, Type-C, Micro USB, 1.2m','MACC-024','Stuffcool',41,699,899,349,200,40,FALSE,TRUE,TRUE,'stuffcool,3in1,cable,multi charger','["https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?w=500"]'),
('Rock Space Wireless Earphone Holder','Magnetic charging case organizer','MACC-025','Rock Space',41,399,499,199,200,40,FALSE,TRUE,TRUE,'earphone holder,magnetic,organizer,case','["https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?w=500"]'),

-- ═══════════════════════════════════════════════════════════
-- COMPUTER ACCESSORIES (20 products)
-- ═══════════════════════════════════════════════════════════
('Logitech C920 HD Webcam','1080p 30fps, stereo mic, autofocus, plug n play','CACC-001','Logitech',42,7999,9999,5599,80,15,TRUE,TRUE,TRUE,'logitech,webcam,1080p,c920','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Anker USB-C 7-in-1 Hub','4K HDMI, 3xUSB 3.0, SD, 100W PD, Ethernet','CACC-002','Anker',42,3499,4499,2099,100,20,TRUE,TRUE,TRUE,'anker,hub,7in1,usb-c','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Cooler Master Hyper 212 CPU Cooler','Universal socket, 120mm fan, 4 heatpipes','CACC-003','Cooler Master',42,3499,3999,2099,60,12,FALSE,TRUE,TRUE,'cooler master,cpu cooler,120mm,hyper 212','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Corsair K70 RGB MK.2 Keyboard','Cherry MX Red, per-key RGB, aluminum frame','CACC-004','Corsair',42,12999,14999,9099,40,8,TRUE,TRUE,TRUE,'corsair,mechanical keyboard,rgb,cherry mx','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Razer DeathAdder V3 Mouse','30K DPI, 59g lightweight, optical sensor','CACC-005','Razer',42,6999,7999,4899,60,12,TRUE,TRUE,TRUE,'razer,gaming mouse,deathadder,optical','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('TP-Link AX3000 WiFi 6 Router','Dual band, 4 antennas, Beamforming, MU-MIMO','CACC-006','TP-Link',42,8999,10999,6299,50,10,FALSE,TRUE,TRUE,'tp-link,wifi 6,router,ax3000','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Seagate Backup Plus 2TB HDD','USB 3.0, portable, compatible Mac & PC','CACC-007','Seagate',42,4999,5999,3499,80,15,FALSE,TRUE,TRUE,'seagate,2tb,external hdd,portable','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Kingston 32GB USB 3.2 Pen Drive','200 MB/s read, DataTraveler, metal','CACC-008','Kingston',42,999,1299,599,200,40,FALSE,TRUE,TRUE,'kingston,pen drive,32gb,usb 3.2','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Elgato Key Light Air','1400 lumen, app control, content creator','CACC-009','Elgato',42,14999,17999,10499,30,6,TRUE,TRUE,TRUE,'elgato,key light,streaming,creator','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Blue Yeti USB Microphone','Cardioid condenser, plug n play, studio quality','CACC-010','Blue',42,10999,12999,7699,40,8,TRUE,TRUE,TRUE,'blue yeti,microphone,usb,studio','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Logitech MX Keys Keyboard','Wireless, backlit, multi-device, USB-C','CACC-011','Logitech',42,9999,11999,6999,60,12,FALSE,TRUE,TRUE,'logitech,mx keys,wireless keyboard,backlit','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Dell 27 4K USB-C Hub Monitor','IPS, HDR, 60Hz, USB-C 90W, height adjust','CACC-012','Dell',42,49999,54999,34999,15,3,FALSE,TRUE,TRUE,'dell,monitor,4k,usb-c','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Targus Vertical Laptop Stand','Aluminum, adjustable, fits 12-17 inch','CACC-013','Targus',42,1999,2499,1199,100,20,FALSE,TRUE,TRUE,'targus,laptop stand,vertical,aluminum','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Corsair 64GB DDR5 RAM Kit','6000MHz, RGB, dual channel, Intel XMP','CACC-014','Corsair',42,18999,21999,13299,25,5,FALSE,TRUE,TRUE,'corsair,ddr5,ram,rgb','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('SteelSeries QcK Gaming Mouse Pad','900x300mm, XL, cloth, non-slip base','CACC-015','SteelSeries',42,1499,1999,899,100,20,FALSE,TRUE,TRUE,'steelseries,mouse pad,xl,gaming','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Belkin Wired USB-C Headset','On-ear, noise cancelling mic, in-line controls','CACC-016','Belkin',42,2999,3499,1799,80,15,FALSE,TRUE,TRUE,'belkin,headset,usb-c,noise cancelling','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Ugreen USB 3.0 4-Port Hub','5Gbps, LED indicator, compact, plug n play','CACC-017','Ugreen',42,899,1199,449,200,40,FALSE,TRUE,TRUE,'ugreen,usb hub,4 port,5gbps','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Elgato Stream Deck MK.2','15 LCD keys, customizable, USB, streaming','CACC-018','Elgato',42,14999,17999,10499,20,4,FALSE,TRUE,TRUE,'elgato,stream deck,streaming,lcd keys','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),
('Havit Laptop Cooling Pad','5 fans, RGB, adjustable height, USB','CACC-019','Havit',42,1299,1699,799,150,30,FALSE,TRUE,TRUE,'havit,cooling pad,laptop,rgb','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('WD 1TB My Passport SSD','540 MB/s, USB-C, password protection','CACC-020','WD',42,8999,10999,6299,60,12,FALSE,TRUE,TRUE,'wd,ssd,1tb,portable','["https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?w=500"]'),

-- ═══════════════════════════════════════════════════════════
-- GAMING (25 products)
-- ═══════════════════════════════════════════════════════════
('Sony PlayStation 5 Console','4K gaming, SSD, DualSense controller, disc edition','GAM-001','Sony',31,54990,59990,44990,10,2,TRUE,TRUE,TRUE,'ps5,playstation,sony,gaming console','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Xbox Series X Console','4K 120fps, 1TB NVMe, Game Pass ready','GAM-002','Microsoft',31,52990,55990,42990,10,2,TRUE,TRUE,TRUE,'xbox,series x,microsoft,4k gaming','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Nintendo Switch OLED','7 inch OLED, 64GB, tabletop/handheld/TV modes','GAM-003','Nintendo',31,34999,36999,27999,15,3,TRUE,TRUE,TRUE,'nintendo switch,oled,handheld,gaming','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Sony DualSense Controller','Haptic feedback, adaptive triggers, USB-C','GAM-004','Sony',31,6490,6990,4590,50,10,FALSE,TRUE,TRUE,'dualsense,ps5,controller,haptic','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Xbox Wireless Controller','Bluetooth, textured grip, 40hr battery','GAM-005','Microsoft',31,5990,6490,4190,50,10,FALSE,TRUE,TRUE,'xbox controller,wireless,bluetooth,grip','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('HyperX Cloud Alpha Gaming Headset','Dual chamber drivers, detachable mic, 300 ohm','GAM-006','HyperX',31,7999,9999,5599,60,12,TRUE,TRUE,TRUE,'hyperx,gaming headset,cloud alpha,mic','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]'),
('Razer BlackWidow V4 Keyboard','Mechanical, Green switches, RGB, media keys','GAM-007','Razer',31,12999,14999,9099,40,8,FALSE,TRUE,TRUE,'razer,blackwidow,gaming keyboard,rgb','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('ASUS ROG Strix Gaming Chair','Lumbar support, 4D armrests, PU leather','GAM-008','ASUS',31,24999,29999,17499,15,3,TRUE,TRUE,TRUE,'asus rog,gaming chair,lumbar,4d armrest','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Corsair HS80 RGB Wireless Headset','50mm drivers, Dolby 7.1, 65hr battery','GAM-009','Corsair',31,10999,12999,7699,40,8,FALSE,TRUE,TRUE,'corsair,wireless headset,rgb,dolby','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]'),
('SteelSeries Arctis Nova Pro','Premium flagship, ANC, hot-swap battery','GAM-010','SteelSeries',31,21999,24999,15399,20,4,FALSE,TRUE,TRUE,'steelseries,arctis nova,anc,gaming','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Logitech G502 X Plus Mouse','89g, HERO 25K sensor, RGB, wireless','GAM-011','Logitech',31,11999,13999,8399,50,10,FALSE,TRUE,TRUE,'logitech,g502,gaming mouse,hero sensor','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('BenQ MOBIUZ 27 Gaming Monitor','IPS, 165Hz, 1ms, FreeSync, HDRi','GAM-012','BenQ',31,29999,34999,20999,15,3,TRUE,TRUE,TRUE,'benq,gaming monitor,165hz,freesync','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('ASUS ROG Strix 32 4K Monitor','OLED, 240Hz, 0.03ms, G-Sync, HDR1000','GAM-013','ASUS',31,89999,99999,62999,5,TRUE,TRUE,TRUE,1,'asus rog,4k monitor,oled,240hz','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Corsair Vengeance 5000D Tower','Mid ATX, 3 fans, tempered glass, black','GAM-014','Corsair',31,11999,13999,8399,20,4,FALSE,TRUE,TRUE,'corsair,pc case,mid tower,tempered glass','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('MSI RTX 4070 Super GPU','12GB GDDR6X, 4K gaming, ray tracing','GAM-015','MSI',31,69999,79999,48999,5,TRUE,TRUE,TRUE,1,'msi,rtx 4070,graphics card,gaming','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Thrustmaster T300RS GT Wheel','Force feedback, 270-1080°, PS5 compatible','GAM-016','Thrustmaster',31,29999,34999,20999,10,2,FALSE,TRUE,TRUE,'thrustmaster,steering wheel,force feedback,gt','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('PlayStation VR2 Headset','4K HDR, eye tracking, haptic feedback, PS5','GAM-017','Sony',31,44990,49990,34990,8,2,TRUE,TRUE,TRUE,'psvr2,vr headset,playstation,4k','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Turtle Beach Stealth 700 Gen 2','PS5/PC, Bluetooth, 20hr, superhuman hearing','GAM-018','Turtle Beach',31,9999,11999,6999,30,6,FALSE,TRUE,TRUE,'turtle beach,gaming headset,bluetooth,wireless','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]'),
('Elgato 4K60 Pro MK.2 Capture Card','4K 60fps HDR, PCIe, low latency, streaming','GAM-019','Elgato',31,19999,23999,13999,15,3,FALSE,TRUE,TRUE,'elgato,capture card,4k,streaming','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('Razer Kraken V3 HyperSense Headset','THX 7.1, haptic feedback, USB, RGB','GAM-020','Razer',31,12999,14999,9099,25,5,FALSE,TRUE,TRUE,'razer,kraken,haptic,gaming headset','["https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=500"]'),
('Corsair MM700 RGB Mouse Pad','900x360mm, 3-zone RGB, USB pass-through','GAM-021','Corsair',31,4999,5999,3499,50,10,FALSE,TRUE,TRUE,'corsair,rgb mouse pad,xl,gaming','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('PS5 DualSense Edge Controller','Pro controller, back buttons, swappable sticks','GAM-022','Sony',31,18990,19990,13990,15,3,FALSE,TRUE,TRUE,'dualsense edge,ps5 pro,controller,back buttons','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),
('AMD Ryzen 9 7950X Processor','16 core, 32 thread, 5.7GHz, AM5','GAM-023','AMD',31,59999,64999,41999,8,2,FALSE,TRUE,TRUE,'amd,ryzen 9,cpu,am5','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('Intel Core i9-14900K Processor','24 core, 6.0GHz, LGA1700, gaming beast','GAM-024','Intel',31,49999,54999,34999,8,2,FALSE,TRUE,TRUE,'intel,i9,14th gen,gaming cpu','["https://images.pexels.com/photos/812264/pexels-photo-812264.jpeg?w=500"]'),
('NZXT Kraken Elite 360 AIO','360mm radiator, LCD display, AM5/LGA1700','GAM-025','NZXT',31,19999,22999,13999,12,3,FALSE,TRUE,TRUE,'nzxt,kraken,aio,liquid cooling','["https://images.pexels.com/photos/1716861/pexels-photo-1716861.jpeg?w=500"]'),

-- ═══════════════════════════════════════════════════════════
-- SMART HOME (20 products)
-- ═══════════════════════════════════════════════════════════
('Amazon Echo Dot 5th Gen','Alexa, improved audio, eero mesh Wi-Fi','SHO-001','Amazon',32,4499,5499,3149,100,20,TRUE,TRUE,TRUE,'echo dot,alexa,smart speaker,amazon','["https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?w=500"]'),
('Amazon Echo Show 8 2nd Gen','8 inch HD display, stereo sound, Alexa','SHO-002','Amazon',32,9999,11999,6999,50,10,TRUE,TRUE,TRUE,'echo show,alexa,display,smart home','["https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?w=500"]'),
('Philips Hue White & Color Starter Kit','3 bulbs + bridge, 16M colors, voice control','SHO-003','Philips',32,8999,10999,6299,40,8,TRUE,TRUE,TRUE,'philips hue,smart bulb,color,voice control','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('TP-Link Tapo Smart Plug 4 Pack','Energy monitoring, voice control, schedule','SHO-004','TP-Link',32,2499,2999,1499,100,20,FALSE,TRUE,TRUE,'tp-link,smart plug,tapo,energy monitor','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Eufy Security 2K Indoor Camera','Pan & tilt, 2K, motion tracking, HomeKit','SHO-005','Eufy',32,3999,4999,2799,60,12,TRUE,TRUE,TRUE,'eufy,security camera,2k,indoor','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Ring Video Doorbell 4','1080p HD, color video, night vision, Alexa','SHO-006','Ring',32,9999,11999,6999,30,6,TRUE,TRUE,TRUE,'ring,video doorbell,1080p,alexa','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Xiaomi Smart Air Purifier 4 Pro','HEPA H13, 60m², app control, OLED display','SHO-007','Xiaomi',32,19999,22999,13999,25,5,TRUE,TRUE,TRUE,'xiaomi,air purifier,hepa,smart','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Dyson V15 Detect Vacuum','Laser dust detection, HEPA, 60 min runtime','SHO-008','Dyson',32,64990,69990,45490,8,2,TRUE,TRUE,TRUE,'dyson,vacuum cleaner,v15,cordless','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('iRobot Roomba j7+','Self-emptying, object avoidance, mapping','SHO-009','iRobot',32,59999,69999,41999,5,TRUE,TRUE,TRUE,1,'irobot,roomba,robot vacuum,self empty','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Google Nest Thermostat','Smart learning, energy saving, WiFi, 3rd gen','SHO-010','Google',32,11999,13999,8399,20,4,FALSE,TRUE,TRUE,'google nest,thermostat,smart,energy saving','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('TP-Link Deco XE75 Mesh WiFi','AXE5400, 3-pack, covers 650sqm, WiFi 6E','SHO-011','TP-Link',32,24999,29999,17499,15,3,FALSE,TRUE,TRUE,'tp-link,mesh wifi,deco,wifi 6e','["https://images.pexels.com/photos/1201996/pexels-photo-1201996.jpeg?w=500"]'),
('Philips Hue Play Light Bar 2 Pack','Entertainment sync, gradient, HDMI sync box','SHO-012','Philips',32,9999,11999,6999,25,5,FALSE,TRUE,TRUE,'philips hue,play bar,entertainment,sync','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Govee LED Strip Lights 10m','RGBIC, app control, music sync, Alexa/Google','SHO-013','Govee',32,1999,2499,1199,150,30,FALSE,TRUE,TRUE,'govee,led strip,rgb,music sync','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Arlo Pro 4 Outdoor Camera','2K HDR, color night vision, no hub needed','SHO-014','Arlo',32,19999,23999,13999,20,4,FALSE,TRUE,TRUE,'arlo,outdoor camera,2k,night vision','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Amazon Smart Plug','WiFi, Alexa, schedule, energy monitoring','SHO-015','Amazon',32,1999,2499,1199,200,40,FALSE,TRUE,TRUE,'amazon,smart plug,alexa,wifi','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Mi Robot Vacuum Mop 2 Ultra','LiDAR, self-cleaning, 5500Pa, mapping','SHO-016','Xiaomi',32,34999,39999,24499,10,2,TRUE,TRUE,TRUE,'xiaomi,robot vacuum,lidar,mop','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Wipro Smart LED Bulb B22 9W','16M colors, app control, voice, 810 lumen','SHO-017','Wipro',32,699,899,349,300,60,FALSE,TRUE,TRUE,'wipro,smart bulb,b22,16m colors','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Syska Smart Ceiling Fan Regulator','WiFi, Alexa, speed control, app','SHO-018','Syska',32,1299,1699,799,100,20,FALSE,TRUE,TRUE,'syska,smart fan,ceiling fan,wifi','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Qubo Smart Door Lock','Fingerprint, PIN, key, app, auto lock','SHO-019','Qubo',32,14999,17999,10499,20,4,FALSE,TRUE,TRUE,'qubo,smart lock,fingerprint,door lock','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]'),
('Oakter Smart Power Strip','4 outlets + 4 USB, voice control, surge','SHO-020','Oakter',32,2499,2999,1499,80,15,FALSE,TRUE,TRUE,'oakter,smart strip,voice control,surge','["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=500"]') ON CONFLICT (SKU) DO NOTHING;


