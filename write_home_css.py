home_css = """/* ============================================================
   DEEMONA HOME - AMAZON QUALITY LANDING PAGE
   ============================================================ */

* { box-sizing: border-box; margin: 0; padding: 0; }

.amz-home {
  background: #EAEDED;
  min-height: 100vh;
  font-family: Arial, sans-serif;
  color: #0F1111;
}

/* ── HERO BANNER ── */
.amz-hero {
  position: relative;
  width: 100%;
  height: 420px;
  overflow: hidden;
  margin-bottom: 0;
}
.amz-hero-slide {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  opacity: 0;
  transition: opacity 0.8s ease;
}
.amz-hero-slide.active { opacity: 1; }
.amz-hero-gradient {
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0) 100%);
}
.amz-hero-content {
  position: absolute;
  left: 6%;
  top: 50%;
  transform: translateY(-50%);
  color: #fff;
  max-width: 480px;
  z-index: 2;
}
.amz-hero-tag {
  display: inline-block;
  background: #FF9900;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 2px;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-bottom: 12px;
}
.amz-hero-title {
  font-size: 42px;
  font-weight: 700;
  line-height: 1.15;
  margin-bottom: 10px;
  text-shadow: 0 2px 8px rgba(0,0,0,0.3);
}
.amz-hero-sub {
  font-size: 18px;
  font-weight: 400;
  margin-bottom: 24px;
  opacity: 0.92;
}
.amz-hero-cta {
  display: inline-block;
  padding: 12px 28px;
  background: #FF9900;
  color: #111;
  font-size: 15px;
  font-weight: 700;
  border-radius: 6px;
  text-decoration: none;
  transition: background 0.2s;
}
.amz-hero-cta:hover { background: #e88800; }
.amz-hero-dots {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 6px;
  z-index: 3;
}
.amz-hero-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: rgba(255,255,255,0.5);
  border: none;
  cursor: pointer;
  transition: background 0.2s;
  padding: 0;
}
.amz-hero-dot.active { background: #FF9900; }
.amz-hero-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0,0,0,0.35);
  color: #fff;
  border: none;
  width: 40px; height: 60px;
  font-size: 22px;
  cursor: pointer;
  z-index: 3;
  transition: background 0.2s;
}
.amz-hero-arrow:hover { background: rgba(0,0,0,0.6); }
.amz-hero-arrow.left { left: 0; border-radius: 0 4px 4px 0; }
.amz-hero-arrow.right { right: 0; border-radius: 4px 0 0 4px; }

/* ── LAYOUT ── */
.amz-body { max-width: 1500px; margin: 0 auto; padding: 16px 12px; }

/* ── CATEGORY SHORTCUTS ── */
.amz-cats {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 12px 0 8px;
  scrollbar-width: none;
  margin-bottom: 16px;
}
.amz-cats::-webkit-scrollbar { display: none; }
.amz-cat-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  background: #fff;
  border: 1px solid #D5D9D9;
  border-radius: 8px;
  padding: 10px 14px;
  cursor: pointer;
  text-decoration: none;
  transition: box-shadow 0.2s, border-color 0.2s;
  min-width: 90px;
}
.amz-cat-chip:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.12); border-color: #FF9900; }
.amz-cat-chip img { width: 48px; height: 48px; object-fit: cover; border-radius: 50%; }
.amz-cat-chip span { font-size: 11px; font-weight: 600; color: #0F1111; text-align: center; line-height: 1.3; }

/* ── SECTION CARDS ── */
.amz-grid4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}
.amz-card {
  background: #fff;
  border-radius: 8px;
  padding: 18px;
  overflow: hidden;
}
.amz-card-title {
  font-size: 18px;
  font-weight: 700;
  color: #0F1111;
  margin-bottom: 14px;
  line-height: 1.3;
}
.amz-card-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}
.amz-card-item {
  text-decoration: none;
  display: block;
}
.amz-card-item img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 4px;
  margin-bottom: 4px;
}
.amz-card-item span {
  font-size: 12px;
  color: #0F1111;
  line-height: 1.3;
  display: block;
}
.amz-card-item:hover span { color: #C7511F; text-decoration: underline; }
.amz-see-more {
  display: block;
  font-size: 13px;
  color: #007185;
  text-decoration: none;
  margin-top: 4px;
}
.amz-see-more:hover { color: #C7511F; text-decoration: underline; }

/* ── PROMO CARD ── */
.amz-promo-card {
  background: linear-gradient(135deg, #1B3A6B, #2d5a9e);
  border-radius: 8px;
  padding: 24px 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 260px;
}
.amz-promo-card h3 { font-size: 18px; font-weight: 700; color: #fff; margin-bottom: 8px; }
.amz-promo-card p { font-size: 13px; color: rgba(255,255,255,0.8); margin-bottom: 20px; line-height: 1.5; }
.amz-promo-btn {
  display: inline-block;
  padding: 10px 20px;
  background: #FF9900;
  color: #111;
  font-size: 13px;
  font-weight: 700;
  border-radius: 6px;
  text-decoration: none;
  width: fit-content;
}
.amz-promo-btn:hover { background: #e88800; }

/* ── HORIZONTAL SCROLL SECTION ── */
.amz-hscroll-section {
  background: #fff;
  border-radius: 8px;
  padding: 18px;
  margin-bottom: 12px;
  overflow: hidden;
}
.amz-hscroll-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.amz-hscroll-title { font-size: 20px; font-weight: 700; color: #0F1111; }
.amz-hscroll-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.amz-hscroll-track {
  display: flex;
  gap: 0;
  overflow-x: auto;
  scroll-behavior: smooth;
  scrollbar-width: none;
  flex: 1;
}
.amz-hscroll-track::-webkit-scrollbar { display: none; }
.amz-scroll-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  background: rgba(255,255,255,0.95);
  border: 1px solid #D5D9D9;
  border-radius: 50%;
  width: 36px; height: 36px;
  font-size: 18px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  display: flex; align-items: center; justify-content: center;
  transition: all 0.2s;
}
.amz-scroll-btn:hover { background: #f0f0f0; box-shadow: 0 4px 12px rgba(0,0,0,0.2); }
.amz-scroll-btn.left { left: -18px; }
.amz-scroll-btn.right { right: -18px; }

/* ── PRODUCT CARD ── */
.amz-prod-card {
  flex-shrink: 0;
  width: 180px;
  padding: 12px 8px;
  text-decoration: none;
  display: block;
  border-right: 1px solid #f0f0f0;
  transition: background 0.2s;
}
.amz-prod-card:hover { background: #fafafa; }
.amz-prod-card:last-child { border-right: none; }
.amz-prod-img-wrap {
  width: 100%;
  height: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
  position: relative;
}
.amz-prod-img { width: 100%; height: 100%; object-fit: contain; }
.amz-prod-badge {
  position: absolute;
  top: 4px; left: 4px;
  background: #CC0C39;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 2px;
}
.amz-prod-name {
  font-size: 13px;
  color: #0F1111;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 4px;
}
.amz-prod-card:hover .amz-prod-name { color: #C7511F; }
.amz-prod-price { font-size: 14px; font-weight: 700; color: #B12704; }
.amz-prod-mrp { font-size: 11px; color: #565959; text-decoration: line-through; }
.amz-prod-disc { font-size: 11px; color: #007600; font-weight: 600; }
.amz-stars { font-size: 11px; color: #FF9900; margin-bottom: 2px; }

/* ── DEALS BANNER ── */
.amz-deals-banner {
  background: #fff;
  border-radius: 8px;
  padding: 18px;
  margin-bottom: 12px;
}
.amz-deals-title { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
.amz-deals-sub { font-size: 13px; color: #CC0C39; font-weight: 600; margin-bottom: 14px; }
.amz-deals-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
}
.amz-deal-item {
  text-decoration: none;
  display: block;
}
.amz-deal-img-wrap {
  position: relative;
  width: 100%;
  padding-bottom: 100%;
  overflow: hidden;
  border-radius: 4px;
  background: #f5f5f5;
  margin-bottom: 8px;
}
.amz-deal-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.amz-deal-badge {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  background: #CC0C39;
  color: #fff;
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  padding: 4px;
}
.amz-deal-name { font-size: 12px; color: #0F1111; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.amz-deal-item:hover .amz-deal-name { color: #C7511F; }
.amz-deal-price { font-size: 13px; font-weight: 700; color: #B12704; margin-top: 4px; }

/* ── CATEGORY TILES ── */
.amz-cat-section {
  background: #fff;
  border-radius: 8px;
  padding: 18px;
  margin-bottom: 12px;
}
.amz-cat-tiles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}
.amz-cat-tile {
  text-decoration: none;
  display: block;
}
.amz-cat-tile img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 6px;
  margin-bottom: 6px;
  transition: transform 0.2s;
}
.amz-cat-tile:hover img { transform: scale(1.03); }
.amz-cat-tile p { font-size: 13px; font-weight: 600; color: #0F1111; text-align: center; }
.amz-cat-tile:hover p { color: #C7511F; }

/* ── FOOTER STRIP ── */
.amz-back-top {
  background: #37475A;
  color: #fff;
  text-align: center;
  padding: 14px;
  font-size: 13px;
  cursor: pointer;
  margin-top: 24px;
}
.amz-back-top:hover { background: #485769; }
.amz-footer-strip {
  background: #232F3E;
  color: #fff;
  text-align: center;
  padding: 20px;
  font-size: 12px;
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
}
.amz-footer-strip a { color: #fff; text-decoration: none; opacity: 0.8; }
.amz-footer-strip a:hover { opacity: 1; text-decoration: underline; }

/* ── RESPONSIVE ── */
@media (max-width: 1200px) {
  .amz-deals-grid { grid-template-columns: repeat(4, 1fr); }
}
@media (max-width: 900px) {
  .amz-grid4 { grid-template-columns: repeat(2, 1fr); }
  .amz-deals-grid { grid-template-columns: repeat(3, 1fr); }
  .amz-cat-tiles { grid-template-columns: repeat(2, 1fr); }
  .amz-hero-title { font-size: 28px; }
}
@media (max-width: 600px) {
  .amz-grid4 { grid-template-columns: 1fr 1fr; }
  .amz-deals-grid { grid-template-columns: repeat(2, 1fr); }
  .amz-hero { height: 260px; }
  .amz-hero-title { font-size: 22px; }
  .amz-prod-card { width: 140px; }
}
"""
with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.css", "w", encoding="utf-8") as f:
    f.write(home_css)
print("Home.css written! Lines:", len(home_css.splitlines()))
