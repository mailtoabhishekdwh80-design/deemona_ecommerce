import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Products, Categories } from '../api/index.js';
import './Home.css';

// Helper functions - FIXED for PostgreSQL lowercase fields
const getImg = (p) => {
  try {
    // Handle both imageurls (PostgreSQL) and ImageURLs (legacy)
    const urlField = p.imageurls || p.ImageURLs;
    const arr = typeof urlField === 'string' ? JSON.parse(urlField) : urlField;
    return Array.isArray(arr) && arr[0] ? arr[0] : '';
  } catch { return ''; }
};

const fmt = (n) => Number(n).toLocaleString('en-IN');

// FIXED: Use lowercase field names
const disc = (p) => {
  const mrp = Number(p.mrp || p.MRP || 0);
  const price = Number(p.price || p.Price || 0);
  return mrp > price ? Math.round((mrp - price) / mrp * 100) : 0;
};

// Hero banners
const BANNERS = [
  {
    title: 'Mega Deal Days',
    subtitle: 'Sun on. Savings on Live Now',
    ctaText: 'Shop Now',
    bgImage: 'url(https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg?w=1920)',
  },
  {
    title: 'Get bulk discounts + 10%',
    subtitle: 'Welcome cashback',
    ctaText: 'Register now',
    bgImage: 'url(https://images.pexels.com/photos/1080696/pexels-photo-1080696.jpeg?w=1920)',
  },
  {
    title: 'Always Ready For Summers',
    subtitle: 'Up to 55% off',
    ctaText: 'Explore Deals',
    bgImage: 'url(https://images.pexels.com/photos/3184183/pexels-photo-3184183.jpeg?w=1920)',
  }
];

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentBanner, setCurrentBanner] = useState(0);

  useEffect(() => {
    loadProducts();
    const interval = setInterval(() => {
      setCurrentBanner(prev => (prev + 1) % BANNERS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadProducts = async () => {
    try {
      const response = await Products.list();
      console.log('RAW API Response:', response.data);
      
      // FIXED: Handle double-nested array from PostgreSQL
      let productData = response.data.products || [];
      console.log('Before flatten:', productData);
      
      // Flatten if double-nested array: [[{...}]] -> [{...}]
      if (Array.isArray(productData) && Array.isArray(productData[0])) {
        productData = productData[0];
        console.log('After flatten:', productData);
      }
      
      // Debug: Log first product to check data structure
      if (productData.length > 0) {
        console.log('Sample product data:', productData[0]);
        console.log('Product fields:', Object.keys(productData[0]));
      } else {
        console.log('NO PRODUCTS LOADED!');
      }
      
      setProducts(productData);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoading(false);
    }
  };

  // Split products into different sections
  const featuredProducts = products.filter(p => disc(p) >= 15).slice(0, 16);
  const pickUpProducts = products.slice(0, 24);
  const dealsProducts = products.filter(p => disc(p) > 0).slice(0, 20);
  const buyAgainProducts = products.slice(6, 26);
  const keepShoppingProducts = products.slice(3, 23);
  const exploreProducts = products.slice(10, 30);
  const relatedProducts = products.slice(15, 35);

  return (
    <div className="amazon-home">
      {/* Hero Banner - NO OVERLAY PRODUCTS */}
      <div className="hero-section">
        <div 
          className="hero-banner"
          style={{ 
            backgroundImage: BANNERS[currentBanner].bgImage,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="hero-content">
            <h1 className="hero-title">{BANNERS[currentBanner].title}</h1>
            <p className="hero-subtitle">{BANNERS[currentBanner].subtitle}</p>
            <Link to="/shop" className="hero-cta">{BANNERS[currentBanner].ctaText}</Link>
          </div>
          <div className="hero-indicators">
            {BANNERS.map((_, idx) => (
              <button key={idx} className={`indicator ${idx === currentBanner ? 'active' : ''}`} onClick={() => setCurrentBanner(idx)} />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content - GROUPED SECTIONS */}
      <div className="content-wrapper">
        
        {/* Four Column Grid - White Cards with 2x2 Products */}
        <div className="four-column-grid">
          <WhiteCardSection
            title="Deals related to items you've saved"
            products={dealsProducts.slice(0, 4)}
            linkText="See more deals"
            linkUrl="/shop"
          />
          <WhiteCardSection
            title="Keep shopping for"
            products={keepShoppingProducts.slice(0, 4)}
            linkText="View your browsing history"
            linkUrl="/shop"
          />
          <WhiteCardSection
            title="Continue shopping for"
            products={dealsProducts.slice(4, 8)}
            linkText="See more"
            linkUrl="/shop"
          />
          <WhiteCardSection
            title="Buy again"
            products={buyAgainProducts.slice(0, 4)}
            linkText="More in Buy Again"
            linkUrl="/shop"
          />
        </div>

        {/* Customer's Most Loved - Horizontal Scroll */}
        <HorizontalSection
          title="Customer's most loved picks for you"
          products={featuredProducts}
          linkText="See more deals"
          linkUrl="/shop"
        />

        {/* Deals Related - Horizontal Scroll */}
        <HorizontalSection
          title="Deals related to items you've viewed"
          products={dealsProducts}
          linkText="View your browsing history"
          linkUrl="/shop"
        />

        {/* Appliances Section */}
        <section className="white-card-section full-width">
          <h2 className="section-title">Appliances for your home | Up to 55% off</h2>
          <div className="category-grid-4">
            <CategoryTile title="Air conditioners" image="https://images.pexels.com/photos/1599791/pexels-photo-1599791.jpeg?w=300" link="/shop?category=Air Conditioners" />
            <CategoryTile title="Refrigerators" image="https://images.pexels.com/photos/2343468/pexels-photo-2343468.jpeg?w=300" link="/shop?category=Refrigerators" />
            <CategoryTile title="Microwaves" image="https://images.pexels.com/photos/3964736/pexels-photo-3964736.jpeg?w=300" link="/shop?category=Microwaves" />
            <CategoryTile title="Washing machines" image="https://images.pexels.com/photos/5591581/pexels-photo-5591581.jpeg?w=300" link="/shop?category=Washing Machines" />
          </div>
          <Link to="/shop?category=Home Appliances" className="see-more-link">See more</Link>
        </section>

        {/* Keep Shopping For - Horizontal Scroll */}
        <HorizontalSection
          title="Keep shopping for"
          products={keepShoppingProducts}
          linkText="View your browsing history"
          linkUrl="/shop"
        />

        {/* Pick Up Where You Left Off - Horizontal Scroll */}
        <HorizontalSection
          title="Pick up where you left off"
          products={pickUpProducts}
          linkText="See more"
          linkUrl="/shop"
        />

        {/* Four Column Grid - Another Set */}
        <div className="four-column-grid">
          <WhiteCardSection
            title="Top picks for you"
            products={featuredProducts.slice(0, 4)}
            linkText="See more"
            linkUrl="/shop"
          />
          <WhiteCardSection
            title="Related to items you've viewed"
            products={relatedProducts.slice(0, 4)}
            linkText="See more"
            linkUrl="/shop"
          />
          <WhiteCardSection
            title="Explore more"
            products={exploreProducts.slice(0, 4)}
            linkText="See more"
            linkUrl="/shop"
          />
          <CategoryCard
            title="Get bulk discounts + 10%"
            subtitle="Welcome cashback with Deemona Business"
            ctaText="Register now"
            link="/shop"
          />
        </div>

        {/* Explore More - Horizontal Scroll */}
        <HorizontalSection
          title="Explore more"
          products={exploreProducts}
          linkText="See more"
          linkUrl="/shop"
        />

        {/* Headphones Section */}
        <section className="white-card-section full-width">
          <h2 className="section-title">Up to 40% off | Headphones and earbuds</h2>
          <div className="category-grid-4">
            <CategoryTile title="Headphones" image="https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?w=300" link="/shop?category=Audio" />
            <CategoryTile title="Earbuds" image="https://images.pexels.com/photos/3825517/pexels-photo-3825517.jpeg?w=300" link="/shop?category=Audio" />
            <CategoryTile title="Speakers" image="https://images.pexels.com/photos/1279365/pexels-photo-1279365.jpeg?w=300" link="/shop?category=Audio" />
            <CategoryTile title="Soundbars" image="https://images.pexels.com/photos/6894388/pexels-photo-6894388.jpeg?w=300" link="/shop?category=Audio" />
          </div>
          <Link to="/shop?category=Audio" className="see-more-link">See all offers</Link>
        </section>

      </div>
    </div>
  );
};

// Horizontal Scrolling Section
const HorizontalSection = ({ title, products, linkText, linkUrl }) => {
  const scrollRef = useRef(null);
  const scroll = (direction) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: direction === 'left' ? -280 : 280, behavior: 'smooth' });
    }
  };

  return (
    <section className="horizontal-section">
      <h2 className="section-title">{title}</h2>
      <div className="horizontal-scroll-wrapper">
        <button className="scroll-arrow left" onClick={() => scroll('left')}>‹</button>
        <div className="horizontal-scroll-container" ref={scrollRef}>
          {products.map(product => <AmazonProductCard key={product.productid || product.ProductID} product={product} />)}
        </div>
        <button className="scroll-arrow right" onClick={() => scroll('right')}>›</button>
      </div>
      <Link to={linkUrl} className="see-more-link">{linkText}</Link>
    </section>
  );
};

// White Card Section (for 4-column grid)
const WhiteCardSection = ({ title, products, linkText, linkUrl }) => {
  return (
    <section className="white-card-section">
      <h2 className="section-title">{title}</h2>
      <div className="product-grid-2x2">
        {products.map(product => <CompactCard key={product.productid || product.ProductID} product={product} />)}
      </div>
      <Link to={linkUrl} className="see-more-link">{linkText}</Link>
    </section>
  );
};

// Category Card (for promotional cards)
const CategoryCard = ({ title, subtitle, ctaText, link }) => {
  return (
    <section className="white-card-section category-promo">
      <h2 className="section-title">{title}</h2>
      <p className="promo-subtitle">{subtitle}</p>
      <Link to={link} className="promo-cta">{ctaText}</Link>
    </section>
  );
};

// Amazon Product Card - FIXED for lowercase fields
const AmazonProductCard = ({ product }) => {
  const img = getImg(product);
  const discount = disc(product);
  // Handle both lowercase and uppercase field names
  const productName = product.name || product.Name || product.ProductName || 'Product';
  const productId = product.productid || product.ProductID;
  const price = product.price || product.Price;
  const mrp = product.mrp || product.MRP;
  
  return (
    <Link to={`/product/${productId}`} className="amazon-product-card">
      <div className="product-image-wrapper">
        {discount > 0 && <span className="discount-tag">-{discount}%</span>}
        <img src={img || 'https://via.placeholder.com/300x300/CCCCCC/666666?text=Product'} alt={productName} />
      </div>
      <div className="product-details">
        <p className="product-name">{productName.length > 60 ? productName.substring(0, 60) + '...' : productName}</p>
        <div className="product-price-row">
          <span className="price-symbol">₹</span>
          <span className="price-amount">{fmt(price)}</span>
        </div>
        {mrp > price && (
          <p className="product-mrp">M.R.P: <span className="strike">₹{fmt(mrp)}</span></p>
        )}
      </div>
    </Link>
  );
};

// Compact Card (for 2x2 grids) - FIXED for lowercase fields
const CompactCard = ({ product }) => {
  const img = getImg(product);
  const discount = disc(product);
  const productName = product.name || product.Name || product.ProductName || 'Product';
  const productId = product.productid || product.ProductID;
  
  return (
    <Link to={`/product/${productId}`} className="compact-card">
      <div className="compact-image">
        {discount > 0 && <span className="compact-discount">-{discount}%</span>}
        <img src={img || 'https://via.placeholder.com/200x200/CCCCCC/666666?text=Product'} alt={productName} />
      </div>
      <p className="compact-title">{productName.length > 40 ? productName.substring(0, 40) + '...' : productName}</p>
    </Link>
  );
};

// Category Tile
const CategoryTile = ({ title, image, link }) => {
  return (
    <Link to={link} className="category-tile">
      <img src={image} alt={title} />
      <p className="category-name">{title}</p>
    </Link>
  );
};

export default Home;
