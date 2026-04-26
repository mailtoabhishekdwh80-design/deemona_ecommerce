home_jsx = """import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Products } from '../api/index.js';
import './Home.css';

const getImg = (p) => {
  try {
    const u = p.imageurls || p.ImageURLs;
    const a = typeof u === 'string' ? JSON.parse(u) : u;
    return Array.isArray(a) && a[0] ? a[0] : '';
  } catch { return ''; }
};
const fmt = (n) => Number(n || 0).toLocaleString('en-IN');
const disc = (p) => {
  const m = Number(p.mrp || p.MRP || 0);
  const pr = Number(p.price || p.Price || 0);
  return m > pr ? Math.round((m - pr) / m * 100) : 0;
};
const getName = (p) => p.name || p.Name || p.ProductName || 'Product';
const getId = (p) => p.productid || p.ProductID;
const stars = () => {
  const r = (Math.random() * 1.5 + 3.5).toFixed(1);
  const full = Math.floor(r);
  return '★'.repeat(full) + (r - full >= 0.5 ? '½' : '') + ' ' + r;
};

const BANNERS = [
  { tag: 'MEGA DEAL DAYS', title: 'Savings Are Live', sub: 'Up to 70% off on top brands', cta: 'Shop Now', link: '/shop', bg: 'https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg?w=1920' },
  { tag: 'NEW ARRIVALS', title: 'Always Ready\\nFor Summers', sub: 'Up to 55% off on seasonal favourites', cta: 'Explore Deals', link: '/shop', bg: 'https://images.pexels.com/photos/3184183/pexels-photo-3184183.jpeg?w=1920' },
  { tag: 'DEEMONA BUSINESS', title: 'Get Bulk Discounts\\n+ 10% Cashback', sub: 'Welcome offer for new business accounts', cta: 'Register Now', link: '/auth', bg: 'https://images.pexels.com/photos/1080696/pexels-photo-1080696.jpeg?w=1920' },
];

const CATS = [
  { name: 'Mobiles', img: 'https://images.pexels.com/photos/607812/pexels-photo-607812.jpeg?w=100', link: '/shop?category=Mobiles' },
  { name: 'Electronics', img: 'https://images.pexels.com/photos/1779487/pexels-photo-1779487.jpeg?w=100', link: '/shop?category=Electronics' },
  { name: 'Fashion', img: 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg?w=100', link: '/shop?category=Fashion' },
  { name: 'Home', img: 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=100', link: '/shop?category=Home' },
  { name: 'Books', img: 'https://images.pexels.com/photos/1370295/pexels-photo-1370295.jpeg?w=100', link: '/shop?category=Books' },
  { name: 'Sports', img: 'https://images.pexels.com/photos/1552106/pexels-photo-1552106.jpeg?w=100', link: '/shop?category=Sports' },
  { name: 'Beauty', img: 'https://images.pexels.com/photos/3373736/pexels-photo-3373736.jpeg?w=100', link: '/shop?category=Beauty' },
  { name: 'Toys', img: 'https://images.pexels.com/photos/163036/mario-luigi-yoshi-nintendo-163036.jpeg?w=100', link: '/shop?category=Toys' },
  { name: 'Grocery', img: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=100', link: '/shop?category=Grocery' },
  { name: 'Appliances', img: 'https://images.pexels.com/photos/1599791/pexels-photo-1599791.jpeg?w=100', link: '/shop?category=Appliances' },
  { name: 'Automotive', img: 'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?w=100', link: '/shop?category=Automotive' },
  { name: 'Furniture', img: 'https://images.pexels.com/photos/1350789/pexels-photo-1350789.jpeg?w=100', link: '/shop?category=Furniture' },
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    Products.list().then(res => {
      let data = res?.data?.products || res?.products || [];
      if (Array.isArray(data[0])) data = data[0];
      setProducts(data);
    }).catch(() => {}).finally(() => setLoading(false));

    const t = setInterval(() => setBanner(b => (b + 1) % BANNERS.length), 5000);
    return () => clearInterval(t);
  }, []);

  const discounted = products.filter(p => disc(p) >= 10);
  const featured   = products.filter(p => disc(p) >= 15).slice(0, 20);
  const deals      = discounted.slice(0, 10);
  const section1   = products.slice(0, 4);
  const section2   = products.slice(4, 8);
  const section3   = products.slice(8, 12);
  const section4   = products.slice(12, 16);
  const hscroll1   = products.slice(0, 20);
  const hscroll2   = products.slice(20, 40);
  const hscroll3   = products.slice(5, 25);

  return (
    <div className="amz-home">

      {/* HERO BANNER */}
      <div className="amz-hero">
        {BANNERS.map((b, i) => (
          <div key={i} className={'amz-hero-slide' + (i === banner ? ' active' : '')}
            style={{ backgroundImage: 'url(' + b.bg + ')' }}>
            <div className="amz-hero-gradient" />
          </div>
        ))}
        <div className="amz-hero-content">
          <span className="amz-hero-tag">{BANNERS[banner].tag}</span>
          <h1 className="amz-hero-title">{BANNERS[banner].title}</h1>
          <p className="amz-hero-sub">{BANNERS[banner].sub}</p>
          <Link to={BANNERS[banner].link} className="amz-hero-cta">{BANNERS[banner].cta}</Link>
        </div>
        <button className="amz-hero-arrow left" onClick={() => setBanner(b => (b - 1 + BANNERS.length) % BANNERS.length)}>&#8249;</button>
        <button className="amz-hero-arrow right" onClick={() => setBanner(b => (b + 1) % BANNERS.length)}>&#8250;</button>
        <div className="amz-hero-dots">
          {BANNERS.map((_, i) => (
            <button key={i} className={'amz-hero-dot' + (i === banner ? ' active' : '')} onClick={() => setBanner(i)} />
          ))}
        </div>
      </div>

      <div className="amz-body">

        {/* CATEGORY SHORTCUTS */}
        <div className="amz-cats">
          {CATS.map(c => (
            <Link key={c.name} to={c.link} className="amz-cat-chip">
              <img src={c.img} alt={c.name} onError={e => e.target.src='https://via.placeholder.com/48'} />
              <span>{c.name}</span>
            </Link>
          ))}
        </div>

        {/* 4 COLUMN CARDS ROW 1 */}
        <div className="amz-grid4">
          <CardSection title="Deals related to items you've saved" products={section1} link="/shop" linkText="See all deals" />
          <CardSection title="Keep shopping for" products={section2} link="/shop" linkText="View browsing history" />
          <CardSection title="Top picks for you" products={section3} link="/shop" linkText="See more" />
          <div className="amz-promo-card">
            <div>
              <h3>Get bulk discounts + 10%</h3>
              <p>Welcome cashback with Deemona Business for your organisation</p>
            </div>
            <Link to="/auth" className="amz-promo-btn">Register now &#8250;</Link>
          </div>
        </div>

        {/* DEALS OF THE DAY */}
        {deals.length > 0 && (
          <div className="amz-deals-banner">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:14 }}>
              <div>
                <div className="amz-deals-title">Deals of the Day</div>
                <div className="amz-deals-sub">Ends in 08:42:15 &#9201;</div>
              </div>
              <Link to="/shop" className="amz-see-more" style={{ fontSize:14 }}>See all deals &#8250;</Link>
            </div>
            <div className="amz-deals-grid">
              {deals.map(p => (
                <Link key={getId(p)} to={'/product/' + getId(p)} className="amz-deal-item">
                  <div className="amz-deal-img-wrap">
                    <img src={getImg(p)} alt={getName(p)} className="amz-deal-img"
                      onError={e => e.target.src='https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=300'} />
                    {disc(p) > 0 && <div className="amz-deal-badge">Up to {disc(p)}% off</div>}
                  </div>
                  <p className="amz-deal-name">{getName(p)}</p>
                  <p className="amz-deal-price">&#8377;{fmt(p.price || p.Price)}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* HORIZONTAL SCROLL 1 */}
        <HScroll title="Customer's most loved picks" products={hscroll1} link="/shop" linkText="See all" />

        {/* 4 COLUMN CARDS ROW 2 */}
        <div className="amz-grid4">
          <CardSection title="Continue shopping for" products={section4} link="/shop" linkText="See more" />
          <CardSection title="Related to items viewed" products={section1} link="/shop" linkText="See more" />
          <div className="amz-cat-section" style={{ padding:18, background:'#fff', borderRadius:8, gridColumn:'span 2' }}>
            <h2 className="amz-card-title">Appliances for your home | Up to 55% off</h2>
            <div className="amz-cat-tiles">
              {[
                { title:'Air conditioners', img:'https://images.pexels.com/photos/1599791/pexels-photo-1599791.jpeg?w=300', link:'/shop?category=Appliances' },
                { title:'Refrigerators', img:'https://images.pexels.com/photos/2343468/pexels-photo-2343468.jpeg?w=300', link:'/shop?category=Appliances' },
                { title:'Washing machines', img:'https://images.pexels.com/photos/5591581/pexels-photo-5591581.jpeg?w=300', link:'/shop?category=Appliances' },
                { title:'Microwaves', img:'https://images.pexels.com/photos/3964736/pexels-photo-3964736.jpeg?w=300', link:'/shop?category=Appliances' },
              ].map(c => (
                <Link key={c.title} to={c.link} className="amz-cat-tile">
                  <img src={c.img} alt={c.title} onError={e => e.target.src='https://via.placeholder.com/200'} />
                  <p>{c.title}</p>
                </Link>
              ))}
            </div>
            <Link to="/shop?category=Appliances" className="amz-see-more">See more</Link>
          </div>
        </div>

        {/* HORIZONTAL SCROLL 2 */}
        <HScroll title="Deals related to items you've viewed" products={hscroll2} link="/shop" linkText="View history" />

        {/* AUDIO SECTION */}
        <div className="amz-cat-section">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:14 }}>
            <h2 className="amz-card-title" style={{ margin:0 }}>Up to 40% off | Headphones &amp; earbuds</h2>
            <Link to="/shop?category=Audio" className="amz-see-more" style={{ fontSize:14 }}>See all offers &#8250;</Link>
          </div>
          <div className="amz-cat-tiles">
            {[
              { title:'Headphones', img:'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=300', link:'/shop?category=Audio' },
              { title:'Earbuds', img:'https://images.pexels.com/photos/3825517/pexels-photo-3825517.jpeg?w=300', link:'/shop?category=Audio' },
              { title:'Bluetooth Speakers', img:'https://images.pexels.com/photos/1279365/pexels-photo-1279365.jpeg?w=300', link:'/shop?category=Audio' },
              { title:'Soundbars', img:'https://images.pexels.com/photos/6894388/pexels-photo-6894388.jpeg?w=300', link:'/shop?category=Audio' },
            ].map(c => (
              <Link key={c.title} to={c.link} className="amz-cat-tile">
                <img src={c.img} alt={c.title} onError={e => e.target.src='https://via.placeholder.com/200'} />
                <p>{c.title}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* HORIZONTAL SCROLL 3 */}
        <HScroll title="Pick up where you left off" products={hscroll3} link="/shop" linkText="See more" />

        {/* 4 COLUMN CARDS ROW 3 */}
        <div className="amz-grid4">
          <CardSection title="Buy again" products={section2} link="/orders" linkText="More in Buy Again" />
          <CardSection title="Explore more" products={section3} link="/shop" linkText="See more" />
          <CardSection title="Inspired by your wishlist" products={section4} link="/shop" linkText="See more" />
          <div className="amz-promo-card" style={{ background:'linear-gradient(135deg, #7B1FA2, #AB47BC)' }}>
            <div>
              <h3>Deemona Prime</h3>
              <p>Free delivery, exclusive deals, and much more. Start your 30-day free trial today!</p>
            </div>
            <Link to="/auth" className="amz-promo-btn">Try Prime Free &#8250;</Link>
          </div>
        </div>

        {/* FEATURED PRODUCTS - Full width scroll */}
        {featured.length > 0 && <HScroll title="Recommended for you" products={featured} link="/shop" linkText="See all recommendations" />}

      </div>

      {/* BACK TO TOP */}
      <div className="amz-back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        Back to top
      </div>
      <div className="amz-footer-strip">
        <Link to="/legal/terms">Conditions of Use</Link>
        <Link to="/legal/privacy">Privacy Notice</Link>
        <Link to="/legal/aup">Acceptable Use</Link>
        <span style={{ opacity:0.6 }}>&#169; 2026 Deemona Commerce Private Limited</span>
      </div>

    </div>
  );
}

/* ── CARD SECTION (2x2 grid) ── */
function CardSection({ title, products, link, linkText }) {
  return (
    <div className="amz-card">
      <h2 className="amz-card-title">{title}</h2>
      <div className="amz-card-grid">
        {products.slice(0, 4).map(p => (
          <Link key={getId(p)} to={'/product/' + getId(p)} className="amz-card-item">
            <img src={getImg(p)} alt={getName(p)}
              onError={e => e.target.src='https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=200'} />
            <span>{getName(p).substring(0, 35)}{getName(p).length > 35 ? '...' : ''}</span>
          </Link>
        ))}
      </div>
      <Link to={link} className="amz-see-more">{linkText} &#8250;</Link>
    </div>
  );
}

/* ── HORIZONTAL SCROLL SECTION ── */
function HScroll({ title, products, link, linkText }) {
  const ref = useRef(null);
  const scroll = d => ref.current?.scrollBy({ left: d * 320, behavior: 'smooth' });
  return (
    <div className="amz-hscroll-section">
      <div className="amz-hscroll-header">
        <h2 className="amz-hscroll-title">{title}</h2>
        <Link to={link} className="amz-see-more" style={{ fontSize:14 }}>{linkText} &#8250;</Link>
      </div>
      <div className="amz-hscroll-wrap">
        <button className="amz-scroll-btn left" onClick={() => scroll(-1)}>&#8249;</button>
        <div className="amz-hscroll-track" ref={ref}>
          {products.map(p => (
            <Link key={getId(p)} to={'/product/' + getId(p)} className="amz-prod-card">
              <div className="amz-prod-img-wrap">
                {disc(p) > 0 && <span className="amz-prod-badge">-{disc(p)}%</span>}
                <img src={getImg(p)} alt={getName(p)} className="amz-prod-img"
                  onError={e => e.target.src='https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=300'} />
              </div>
              <div className="amz-stars">&#9733;&#9733;&#9733;&#9733;&#9734;</div>
              <p className="amz-prod-name">{getName(p)}</p>
              <p className="amz-prod-price">&#8377;{fmt(p.price || p.Price)}</p>
              {disc(p) > 0 && <p className="amz-prod-disc">{disc(p)}% off</p>}
              {(p.mrp || p.MRP) > (p.price || p.Price) && (
                <p className="amz-prod-mrp">M.R.P: &#8377;{fmt(p.mrp || p.MRP)}</p>
              )}
            </Link>
          ))}
        </div>
        <button className="amz-scroll-btn right" onClick={() => scroll(1)}>&#8250;</button>
      </div>
    </div>
  );
}
"""
with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.write(home_jsx)
print("Home.jsx written! Lines:", len(home_jsx.splitlines()))
