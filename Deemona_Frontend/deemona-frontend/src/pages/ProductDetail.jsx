import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Products } from '../api/index.js';
import { useCart } from '../context/CartContext.jsx';

const fmt = n => Number(n).toLocaleString('en-IN');

const getImages = (p) => {
  try {
    const arr = typeof p.ImageURLs === 'string' ? JSON.parse(p.ImageURLs) : p.ImageURLs;
    return Array.isArray(arr) && arr.length ? arr : [];
  } catch { return []; }
};

const StarRating = ({ rating = 0, count = 0 }) => {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ display: 'flex', gap: 1 }}>
        {[1,2,3,4,5].map(i => (
          <span key={i} style={{ color: i <= full ? '#FF9900' : (i === full+1 && half) ? '#FF9900' : '#ddd', fontSize: 18 }}>
            {i <= full ? '★' : (i === full+1 && half) ? '⭐' : '☆'}
          </span>
        ))}
      </div>
      {count > 0 && <span style={{ fontSize: 13, color: '#007185', cursor: 'pointer' }}>{count.toLocaleString('en-IN')} ratings</span>}
    </div>
  );
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mainImg, setMainImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [buyNow, setBuyNow] = useState(false);
  const [pincode, setPincode] = useState('');
  const [tab, setTab] = useState('description');
  const [wishlisted, setWishlisted] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setLoading(true);
    Products.get(id).then(d => {
      const p = d.data?.data?.product || d.data?.data || d.data;
      setProduct(p);
      if (p?.CategoryName) {
        Products.list({ category: p.CategoryName, limit: 6 })
          .then(r => setRelated((r.data?.products || []).filter(x => x.ProductID != id)));
      }
    }).catch(() => navigate('/shop'))
    .finally(() => setLoading(false));
  }, [id]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const handleAddCart = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) { navigate('/auth'); return; }
    setAdding(true);
    try { await addItem(product.ProductID, qty); showToast('Added to cart!'); }
    catch (e) { showToast('Please login to add to cart'); navigate('/auth'); }
    finally { setAdding(false); }
  };

  const handleBuyNow = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) { navigate('/auth'); return; }
    setBuyNow(true);
    try { await addItem(product.ProductID, qty); navigate('/cart'); }
    catch { showToast('Please login to buy'); navigate('/auth'); }
    finally { setBuyNow(false); }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div style={{ fontSize: 16, color: '#565959' }}>Loading product...</div>
    </div>
  );

  if (!product) return null;

  const images = getImages(product);
  const discount = product.MRP > product.Price ? Math.round((product.MRP - product.Price) / product.MRP * 100) : 0;
  const inStock = product.StockQuantity > 0;
  const savings = product.MRP > product.Price ? product.MRP - product.Price : 0;

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', top: 80, right: 20, background: '#007600', color: '#fff', padding: '12px 20px', borderRadius: 8, zIndex: 9999, fontSize: 14, fontWeight: 600, boxShadow: '0 4px 12px rgba(0,0,0,.2)' }}>
          ✓ {toast}
        </div>
      )}

      {/* Breadcrumb */}
      <div style={{ background: '#fff', borderBottom: '1px solid #eee', padding: '10px 0' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 16px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#007185', flexWrap: 'wrap' }}>
          <Link to="/" style={{ color: '#007185', textDecoration: 'none' }}>Home</Link>
          <span style={{ color: '#565959' }}>›</span>
          <Link to="/shop" style={{ color: '#007185', textDecoration: 'none' }}>Shop</Link>
          {product.CategoryName && <>
            <span style={{ color: '#565959' }}>›</span>
            <Link to={`/shop/${encodeURIComponent(product.CategoryName)}`} style={{ color: '#007185', textDecoration: 'none' }}>{product.CategoryName}</Link>
          </>}
          <span style={{ color: '#565959' }}>›</span>
          <span style={{ color: '#0F1111', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.Name}</span>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '20px 16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 320px', gap: 24, alignItems: 'start' }}>

          {/* ── Left: Images ── */}
          <div style={{ position: 'sticky', top: 80 }}>
            {/* Main Image */}
            <div style={{ border: '1px solid #ddd', borderRadius: 8, overflow: 'hidden', marginBottom: 12, background: '#f7f8f8', display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
              {images[mainImg]
                ? <img src={images[mainImg]} alt={product.Name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', padding: 16 }} onError={e => e.target.style.display='none'}/>
                : <div style={{ fontSize: 80 }}>📦</div>
              }
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                {images.map((img, i) => (
                  <div key={i} onClick={() => setMainImg(i)} style={{ width: 56, height: 56, border: `2px solid ${mainImg === i ? '#FF9900' : '#ddd'}`, borderRadius: 4, overflow: 'hidden', cursor: 'pointer', background: '#f7f8f8' }}>
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={e => e.target.style.display='none'}/>
                  </div>
                ))}
              </div>
            )}

            {/* Wishlist */}
            <button onClick={() => { setWishlisted(w => !w); showToast(wishlisted ? 'Removed from wishlist' : 'Added to wishlist!'); }}
              style={{ width: '100%', marginTop: 16, padding: '10px', background: '#fff', border: '1px solid #ddd', borderRadius: 20, cursor: 'pointer', fontSize: 13, color: wishlisted ? '#B12704' : '#0F1111', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              {wishlisted ? '♥' : '♡'} {wishlisted ? 'Wishlisted' : 'Add to Wishlist'}
            </button>
          </div>

          {/* ── Middle: Product Info ── */}
          <div>
            {/* Brand */}
            {product.Brand && <div style={{ fontSize: 13, color: '#007185', marginBottom: 4 }}>Brand: <strong>{product.Brand}</strong></div>}

            {/* Title */}
            <h1 style={{ fontSize: 22, fontWeight: 400, color: '#0F1111', lineHeight: 1.4, marginBottom: 8 }}>{product.Name}</h1>

            {/* Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid #eee' }}>
              <StarRating rating={product.AverageRating || 4.2} count={product.ReviewsCount || 0}/>
              {product.ReviewsCount > 0 && <span style={{ fontSize: 13, color: '#007185' }}>See all reviews</span>}
            </div>

            {/* Price */}
            <div style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid #eee' }}>
              {discount > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 13, color: '#565959' }}>M.R.P.:</span>
                  <span style={{ fontSize: 13, color: '#565959', textDecoration: 'line-through' }}>Rs.{fmt(product.MRP)}</span>
                  <span style={{ fontSize: 13, color: '#CC0C39', fontWeight: 700 }}>-{discount}%</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 13, color: '#0F1111' }}>Deal Price:</span>
                <span style={{ fontSize: 32, fontWeight: 400, color: '#0F1111' }}>Rs.</span>
                <span style={{ fontSize: 32, fontWeight: 400, color: '#0F1111' }}>{fmt(product.Price)}</span>
              </div>
              {savings > 0 && <div style={{ fontSize: 13, color: '#007600', marginTop: 4 }}>You Save: Rs.{fmt(savings)} ({discount}%)</div>}
              <div style={{ fontSize: 12, color: '#565959', marginTop: 4 }}>Inclusive of all taxes</div>
            </div>

            {/* Key Features */}
            <div style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid #eee' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#0F1111', marginBottom: 8 }}>About this item</div>
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {product.Description && product.Description.split(',').slice(0, 5).map((f, i) => (
                  <li key={i} style={{ fontSize: 14, color: '#0F1111', marginBottom: 4, lineHeight: 1.5 }}>{f.trim()}</li>
                ))}
                {product.Brand && <li style={{ fontSize: 14, color: '#0F1111', marginBottom: 4 }}>Brand: {product.Brand}</li>}
                {product.SKU && <li style={{ fontSize: 14, color: '#0F1111', marginBottom: 4 }}>SKU: {product.SKU}</li>}
                {product.Tags && <li style={{ fontSize: 14, color: '#0F1111', marginBottom: 4 }}>Tags: {product.Tags}</li>}
              </ul>
            </div>

            {/* Product Details Table */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0F1111', marginBottom: 10 }}>Product Information</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                {[
                  ['Brand', product.Brand],
                  ['Category', product.CategoryName],
                  ['SKU / Model', product.SKU],
                  ['Availability', inStock ? `In Stock (${product.StockQuantity} units)` : 'Out of Stock'],
                  ['Weight', product.Weight ? `${product.Weight} kg` : null],
                ].filter(([,v]) => v).map(([k, v], i) => (
                  <tr key={k} style={{ background: i % 2 ? '#f7f8f8' : '#fff' }}>
                    <td style={{ padding: '8px 12px', fontWeight: 600, color: '#0F1111', width: '40%', borderBottom: '1px solid #eee' }}>{k}</td>
                    <td style={{ padding: '8px 12px', color: '#0F1111', borderBottom: '1px solid #eee' }}>{v}</td>
                  </tr>
                ))}
              </table>
            </div>

            {/* Tabs */}
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', gap: 0, borderBottom: '2px solid #eee' }}>
                {['description', 'reviews'].map(t => (
                  <button key={t} onClick={() => setTab(t)} style={{ padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 700, color: tab === t ? '#FF9900' : '#565959', borderBottom: tab === t ? '2px solid #FF9900' : '2px solid transparent', marginBottom: -2, textTransform: 'capitalize' }}>{t}</button>
                ))}
              </div>
              <div style={{ padding: '16px 0', fontSize: 14, color: '#0F1111', lineHeight: 1.8 }}>
                {tab === 'description'
                  ? <p>{product.Description || 'No description available for this product.'}</p>
                  : <div style={{ color: '#565959', textAlign: 'center', padding: 24 }}>No reviews yet. Be the first to review this product!</div>
                }
              </div>
            </div>
          </div>

          {/* ── Right: Buy Box ── */}
          <div style={{ position: 'sticky', top: 80 }}>
            <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 20 }}>
              {/* Price */}
              <div style={{ fontSize: 28, fontWeight: 400, color: '#0F1111', marginBottom: 8 }}>Rs.{fmt(product.Price)}</div>
              {savings > 0 && <div style={{ fontSize: 13, color: '#CC0C39', fontWeight: 700, marginBottom: 8 }}>Save Rs.{fmt(savings)} ({discount}%)</div>}

              {/* Delivery */}
              <div style={{ fontSize: 13, color: '#0F1111', marginBottom: 4 }}>
                <strong style={{ color: '#007600' }}>FREE Delivery</strong> on orders above Rs.499
              </div>
              <div style={{ fontSize: 13, color: '#0F1111', marginBottom: 12 }}>
                Or fastest delivery <strong>Tomorrow</strong>
              </div>

              {/* Pincode Check */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                <input value={pincode} onChange={e => setPincode(e.target.value)} placeholder="Enter pincode"
                  style={{ flex: 1, padding: '6px 10px', border: '1px solid #888', borderRadius: 4, fontSize: 13, outline: 'none' }}/>
                <button onClick={() => { if(pincode.length === 6) { alert("Delivery available to " + pincode + "! Expected in 2-4 days."); } else { alert("Please enter a valid 6-digit pincode"); } }} style={{ padding: '6px 12px', background: 'none', border: '1px solid #ddd', borderRadius: 4, cursor: 'pointer', fontSize: 13, color: '#007185', fontWeight: 600 }}>Check</button>
              </div>

              {/* Stock */}
              <div style={{ fontSize: 18, fontWeight: 400, color: inStock ? '#007600' : '#CC0C39', marginBottom: 12 }}>
                {inStock ? 'In stock' : 'Currently unavailable'}
              </div>

              {/* Sold by */}
              <div style={{ fontSize: 13, color: '#565959', marginBottom: 12 }}>
                Sold by: <span style={{ color: '#007185' }}>Deemona Store</span><br/>
                Ships from: <span style={{ color: '#0F1111' }}>Deemona</span>
              </div>

              {/* Quantity */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#0F1111', display: 'block', marginBottom: 4 }}>Quantity:</label>
                <select value={qty} onChange={e => setQty(Number(e.target.value))}
                  style={{ padding: '6px 12px', border: '1px solid #888', borderRadius: 4, fontSize: 13, background: '#f0f2f2', cursor: 'pointer', width: '100%' }}>
                  {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>

              {/* Buttons */}
              <button onClick={handleAddCart} disabled={!inStock || adding}
                style={{ width: '100%', padding: '12px', background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', borderRadius: 20, cursor: inStock ? 'pointer' : 'not-allowed', fontSize: 14, fontWeight: 500, color: '#111', marginBottom: 8, opacity: inStock ? 1 : 0.6 }}>
                {adding ? 'Adding...' : 'Add to Cart'}
              </button>

              <button onClick={handleBuyNow} disabled={!inStock || buyNow}
                style={{ width: '100%', padding: '12px', background: 'linear-gradient(to bottom,#f9a825,#e47911)', border: '1px solid #c45500', borderRadius: 20, cursor: inStock ? 'pointer' : 'not-allowed', fontSize: 14, fontWeight: 500, color: '#111', marginBottom: 16, opacity: inStock ? 1 : 0.6 }}>
                {buyNow ? 'Processing...' : 'Buy Now'}
              </button>

              {/* Security */}
              <div style={{ fontSize: 12, color: '#565959', textAlign: 'center', paddingTop: 12, borderTop: '1px solid #eee' }}>
                🔒 Secure transaction<br/>
                <span style={{ color: '#007185' }}>Return policy</span> | <span style={{ color: '#007185' }}>Seller profile</span>
              </div>
            </div>

            {/* Offers Box */}
            <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 16, marginTop: 12 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#0F1111', marginBottom: 10 }}>🏷️ Available Offers</div>
              {[
                { title: 'Bank Offer', desc: '10% off with DEEMONA10 coupon' },
                { title: 'Partner Offer', desc: 'Get GST invoice & save up to 18%' },
                { title: 'Free Delivery', desc: 'On orders above Rs.499' },
              ].map(o => (
                <div key={o.title} style={{ marginBottom: 8, fontSize: 13 }}>
                  <span style={{ fontWeight: 600, color: '#0F1111' }}>{o.title}: </span>
                  <span style={{ color: '#565959' }}>{o.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Related Products ── */}
        {related.length > 0 && (
          <div style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid #eee' }}>
            <h2 style={{ fontSize: 21, fontWeight: 700, color: '#0F1111', marginBottom: 16 }}>Similar items you might like</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 16 }}>
              {related.slice(0,6).map(p => {
                const imgs = getImages(p);
                const d = p.MRP > p.Price ? Math.round((p.MRP - p.Price) / p.MRP * 100) : 0;
                return (
                  <Link key={p.ProductID} to={`/product/${p.ProductID}`} style={{ textDecoration: 'none' }}>
                    <div style={{ border: '1px solid #eee', borderRadius: 8, overflow: 'hidden', transition: 'box-shadow .2s' }}
                      onMouseEnter={e => e.currentTarget.style.boxShadow='0 4px 16px rgba(0,0,0,.1)'}
                      onMouseLeave={e => e.currentTarget.style.boxShadow='none'}>
                      <div style={{ height: 160, background: '#f7f8f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
                        {imgs[0] ? <img src={imgs[0]} alt={p.Name} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} onError={e => e.target.style.display='none'}/> : <span style={{ fontSize: 36 }}>📦</span>}
                      </div>
                      <div style={{ padding: '10px 12px' }}>
                        <div style={{ fontSize: 13, color: '#0F1111', lineHeight: 1.3, marginBottom: 4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{p.Name}</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                          <span style={{ fontSize: 15, fontWeight: 700, color: '#0F1111' }}>Rs.{fmt(p.Price)}</span>
                          {d > 0 && <span style={{ fontSize: 11, color: '#CC0C39', fontWeight: 600 }}>{d}% off</span>}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
