import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Products, Reviews as ReviewsAPI } from '../api/index.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Wishlist } from '../api/index.js';
import { Rail } from '../components/ProductRecos.jsx';
import Spinner from '../components/Spinner.jsx';
import MiniCartRail from '../components/MiniCartRail.jsx';
const Model3DViewer = React.lazy(() => import('../components/Model3DViewer.jsx'));

export default function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthed } = useAuth();
  const { addItem } = useCart();
  const { add: toast } = useToast();

  const [product, setProduct]   = useState(null);
  const [reviews, setReviews]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [imgIdx, setImgIdx]     = useState(0);
  const [show3d, setShow3d]     = useState(false);
  const [qty, setQty]           = useState(1);
  const [tab, setTab]           = useState('reviews');
  const [adding, setAdding]     = useState(false);
  const [zoom, setZoom]         = useState(false);
  const [full, setFull]         = useState(false);
  const [origin, setOrigin]     = useState('50% 50%');
  const [submitting, setSub]    = useState(false);
  const [newRev, setNewRev]     = useState({ Rating: 5, Comment: '' });
  const [aiOn, setAiOn]         = useState(() => Boolean(typeof window !== 'undefined' && window.__deemonaAi));
  useEffect(() => {
    const on = () => setAiOn(true);
    window.addEventListener('deemona:ai-ready', on);
    return () => window.removeEventListener('deemona:ai-ready', on);
  }, []);

  useEffect(() => {
    let off = false;
    setLoading(true); setProduct(null); setImgIdx(0); setShow3d(false); setQty(1); setTab('reviews');
    window.scrollTo?.(0, 0);
    Products.get(id)
      .then(r => { if (!off) setProduct(r?.data ?? null); })
      .catch(() => { if (!off) setProduct(null); })
      .finally(() => { if (!off) setLoading(false); });
    Products.reviews(id)
      .then(r => { if (!off) { const d = r?.data ?? []; setReviews(Array.isArray(d) ? d : []); } })
      .catch(() => { if (!off) setReviews([]); });
    return () => { off = true; };
  }, [id]);

  if (loading) return <div className="container" style={{ padding: '80px 24px', display: 'flex', justifyContent: 'center' }}><Spinner /></div>;
  if (!product) return (
    <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
      <h2 style={{ marginBottom: 12 }}>Product not found</h2>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>This product may have been removed or is no longer available.</p>
      <button className="btn btn-navy" onClick={() => navigate('/shop')}>Continue shopping</button>
    </div>
  );

  // The API returns lowercase column names; read either spelling.
  const g = k => product[k] ?? product[k.toLowerCase()];
  const Name = g('Name'), Description = g('Description'), Price = g('Price'), MRP = g('MRP'), Brand = g('Brand'),
        CategoryName = g('CategoryName'), AverageRating = g('AverageRating'), ReviewsCount = g('ReviewsCount'),
        StockQuantity = Number(g('StockQuantity')) || 0, Weight = g('Weight'), SKU = g('SKU'), related = g('related') || [];
  const rawTags = g('Tags');
  const tagList = (Array.isArray(rawTags) ? rawTags : String(rawTags || '').replace(/^\[|\]$/g, '').split(','))
    .map(t => String(t).trim().replace(/^"|"$/g, '')).filter(Boolean);

  const model3d = (() => { const m = g('Model3D'); return typeof m === 'string' && /^https:\/\//i.test(m) ? m : null; })();
  const images = (() => {
    try { const raw = g('ImageURLs'); const a = Array.isArray(raw) ? raw : JSON.parse(raw || '[]'); return Array.isArray(a) && a.length ? a : [null]; } catch(e) { return [null]; }
  })();
  const discount = MRP > Price ? Math.round((MRP - Price) / MRP * 100) : 0;
  const inStock  = StockQuantity > 0;
  const specObj = (() => { try { const v = g('Specs'); const o = typeof v === 'string' ? JSON.parse(v) : v; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } })();
  const highlights = g('SpecsStatus') === 'verified' ? Object.entries(specObj).filter(([k, v]) => k && v).slice(0, 6) : [];
  const aboutBullets = String(Description || '').split(/\r?\n|(?<=[.!?])\s+(?=[A-Z0-9])/).map(t => t.trim()).filter(t => t.length > 2).slice(0, 8);

  const handleAdd = async () => {
    if (!isAuthed) { navigate('/auth'); return; }
    setAdding(true);
    try {
      await addItem(parseInt(id), qty);
      toast(`Added to cart`, 'success');
    } catch (e) { toast(e?.error || 'Error adding to cart', 'error'); }
    finally { setAdding(false); }
  };

  const handleBuyNow = async () => {
    if (!isAuthed) { navigate('/auth'); return; }
    try { await addItem(parseInt(id), qty); navigate('/cart'); } catch {}
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: Name, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied', 'success'); }
    } catch {}
  };

  const handleWishlist = async () => {
    if (!isAuthed) { navigate('/auth'); return; }
    try { await Wishlist.add(parseInt(id)); toast('Added to wishlist', 'success'); } catch {}
  };

  const handleReview = async e => {
    e.preventDefault();
    if (!isAuthed) { navigate('/auth'); return; }
    setSub(true);
    try {
      await ReviewsAPI.create(id, newRev);
      toast('Review submitted for moderation', 'success');
      setNewRev({ Rating: 5, Comment: '' });
      const r = await Products.reviews(id);
      setReviews(r.data || []);
    } catch (e) { toast(e?.error || 'Could not submit review', 'error'); }
    finally { setSub(false); }
  };

  const stars = n => '★'.repeat(Math.min(5, Math.max(0, n))) + '☆'.repeat(5 - Math.min(5, Math.max(0, n)));

  return (
    <div className={`page-enter pd-root${isAuthed ? ' pd-has-rail' : ''}`} style={{ background: '#fff' }}>
      <MiniCartRail />
      {/* Breadcrumb */}
      <div style={{ background: 'var(--white)', borderBottom: '1px solid var(--border)', padding: '12px 0' }}>
        <div className="container" style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--muted)', flexWrap: 'wrap' }}>
          <span style={{ cursor: 'pointer', color: 'var(--gold)' }} onClick={() => navigate('/')}>Home</span>
          <span>›</span>
          <span style={{ cursor: 'pointer', color: 'var(--gold)' }} onClick={() => navigate('/shop')}>Shop</span>
          {CategoryName && <><span>›</span><span style={{ cursor: 'pointer', color: 'var(--gold)' }} onClick={() => navigate(`/shop/${CategoryName}`)}>{CategoryName}</span></>}
          <span>›</span>
          <span style={{ color: 'var(--ink)' }}>{Name?.slice(0, 40)}</span>
        </div>
      </div>

      <div className="container" style={{ padding: '24px 24px 40px' }}>
        <div className="pd-grid">

          {/* Gallery: thumbnails down the left, large image beside them */}
          <div className="pd-gallery">
            {(images.length > 1 || model3d) && (
              <div className="pd-thumbs">
                {images.map((img, i) => (
                  <button key={i} type="button" onMouseEnter={() => { setImgIdx(i); setShow3d(false); }} onClick={() => { setImgIdx(i); setShow3d(false); }} aria-label={`Image ${i + 1}`}
                    style={{ width: 56, height: 56, borderRadius: 8, padding: 2, cursor: 'pointer', overflow: 'hidden', background: '#fff', border: `2px solid ${i === imgIdx && !show3d ? '#007185' : 'var(--border)'}`, boxShadow: i === imgIdx && !show3d ? '0 0 0 2px #00718533' : 'none' }}>
                    {img ? <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }}/> : <span style={{ fontSize: 11, color: 'var(--muted)' }}>No image</span>}
                  </button>
                ))}
                {model3d && (
                  <button type="button" onClick={() => setShow3d(true)} aria-label="View in 3D" title="View in 3D"
                    style={{ width: 56, height: 56, borderRadius: 8, cursor: 'pointer', background: '#fff', fontSize: 15, fontWeight: 700, color: '#007185', border: `2px solid ${show3d ? '#007185' : 'var(--border)'}`, boxShadow: show3d ? '0 0 0 2px #00718533' : 'none' }}>
                    3D
                  </button>
                )}
              </div>
            )}
            <div className="pd-main-wrap">
              {show3d && model3d ? (
                <div className="pd-main" style={{ cursor: 'grab' }}>
                  <React.Suspense fallback={<div style={{ color: 'var(--muted)', fontSize: 14 }}>Loading 3D view…</div>}>
                    <Model3DViewer src={model3d} name={Name}/>
                  </React.Suspense>
                </div>
              ) : (
              <div className="pd-main" onMouseEnter={() => images[imgIdx] && setZoom(true)} onMouseLeave={() => setZoom(false)}
                onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
                onClick={() => images[imgIdx] && setFull(true)} style={{ cursor: images[imgIdx] ? 'zoom-in' : 'default', overflow: 'hidden' }}>
                {images[imgIdx]
                  ? <img src={images[imgIdx]} alt={Name} style={{ transform: zoom ? 'scale(1.8)' : 'none', transformOrigin: origin, transition: zoom ? 'none' : 'transform .15s' }}/>
                  : <div style={{ color: 'var(--muted)', fontSize: 14 }}>No image available</div>}
              </div>
              )}
              <div className="pd-actions">
                <button type="button" className="pd-round" onClick={handleShare} aria-label="Share" title="Share">⇪</button>
                <button type="button" className="pd-round" onClick={handleWishlist} aria-label="Add to wishlist" title="Add to wishlist">♡</button>
              </div>
              {show3d && model3d
                ? <span className="pd-fulllink" style={{ cursor: 'default' }}>Drag to rotate · scroll or pinch to zoom</span>
                : images[imgIdx] && <button type="button" className="pd-fulllink" onClick={() => setFull(true)}>Click to see full view</button>}
            </div>
          </div>

          {/* Details */}
          <div className="pd-info">
            <h1 style={{ fontSize: 'clamp(21px,2.4vw,28px)', fontWeight: 400, lineHeight: 1.3, margin: '0 0 6px', color: 'var(--ink)' }}>{Name}</h1>
            {Brand && <div style={{ fontSize: 14, marginBottom: 6 }}><span style={{ color: 'var(--muted)' }}>Brand: </span><span style={{ color: '#007185', fontWeight: 600 }}>{Brand}</span></div>}

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
              {Number(ReviewsCount) > 0 ? (<>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{Number(AverageRating).toFixed(1)}</span>
                <span style={{ color: '#FFA41C', fontSize: 17, letterSpacing: 1 }} aria-label={`${Number(AverageRating).toFixed(1)} out of 5 stars`}>{stars(Math.round(AverageRating || 0))}</span>
                <a href="#reviews" onClick={e => { e.preventDefault(); setTab('reviews'); document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }); }} style={{ fontSize: 14, color: '#007185' }}>{ReviewsCount} {Number(ReviewsCount) === 1 ? 'rating' : 'ratings'}</a>
              </>) : <span style={{ fontSize: 13, color: 'var(--muted)' }}>No ratings yet</span>}
            </div>

            <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              {discount > 0 && <span style={{ display: 'inline-block', background: '#CC0C39', color: '#fff', fontSize: 12, fontWeight: 700, padding: '3px 8px', borderRadius: 2, marginBottom: 6 }}>Limited time deal</span>}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                {discount > 0 && <span style={{ fontSize: 26, color: '#CC0C39', fontWeight: 300 }}>-{discount}%</span>}
                <span style={{ fontSize: 30, fontWeight: 500, color: 'var(--ink)' }}><sup style={{ fontSize: 15, top: '-0.6em', position: 'relative' }}>₹</sup>{Number(Price)?.toLocaleString('en-IN')}</span>
              </div>
              {discount > 0 && <div style={{ fontSize: 13, color: 'var(--muted)' }}>M.R.P.: <span style={{ textDecoration: 'line-through' }}>₹{Number(MRP)?.toLocaleString('en-IN')}</span></div>}
              <div style={{ fontSize: 13, color: 'var(--ink)', marginTop: 2 }}>Inclusive of all taxes</div>
            </div>

            <div className="pd-perks">
              {[['🚚', 'Free delivery', 'on orders of ₹499 or more'], ['↩', 'Easy returns', 'on delivered items'], ['💵', 'Pay on Delivery', 'Cash on Delivery available'], ['🔒', 'Secure payment', 'Razorpay or Stripe']].map(([ic, t, d]) => (
                <div key={t} style={{ textAlign: 'center', fontSize: 12, color: '#007185', lineHeight: 1.35 }}>
                  <div className="pd-perk-ic" aria-hidden="true">{ic}</div>
                  <div style={{ fontWeight: 600 }}>{t}</div>
                  <div style={{ color: 'var(--muted)' }}>{d}</div>
                </div>
              ))}
            </div>

            {highlights.length > 0 && (
              <div style={{ padding: '14px 0 10px', borderBottom: '1px solid var(--border)' }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px', color: 'var(--ink)' }}>Top highlights</h2>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: 14, lineHeight: 1.5 }}>
                  {highlights.map(([k, v]) => (
                    <li key={k} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                      <span style={{ color: '#007185', fontWeight: 700 }} aria-hidden="true">✓</span>
                      <span><strong>{k}:</strong> {String(v)}</span>
                    </li>
                  ))}
                </ul>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Specifications checked by Deemona</div>
              </div>
            )}

            {aiOn && (
              <div style={{ padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, marginBottom: 8, color: '#007185' }}>✦ Ask Deemona AI</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['What are the key features?', 'Is it good for everyday use?', 'How is the quality?'].map(q => (
                    <button key={q} type="button" className="pd-chip"
                      onClick={() => window.dispatchEvent(new CustomEvent('deemona:ask', { detail: { text: `About "${Name}": ${q}` } }))}>{q}</button>
                  ))}
                  <button type="button" className="pd-chip pd-chip-dark"
                    onClick={() => window.dispatchEvent(new CustomEvent('deemona:ask', { detail: { text: `I have a question about "${Name}".` } }))}>Ask something else</button>
                </div>
              </div>
            )}

            {aboutBullets.length > 0 && (
              <div style={{ paddingTop: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px', color: 'var(--ink)' }}>About this item</h2>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.55, color: 'var(--ink)' }}>
                  {aboutBullets.map((t, i) => <li key={i} style={{ marginBottom: 4 }}>{t}</li>)}
                </ul>
              </div>
            )}

            {(SKU || Weight || tagList.length > 0) && (
              <div style={{ paddingTop: 12, fontSize: 13, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 16px' }}>
                {SKU && <><span style={{ fontWeight: 700 }}>SKU</span><span>{SKU}</span></>}
                {Weight && <><span style={{ fontWeight: 700 }}>Weight</span><span>{Weight} kg</span></>}
                {CategoryName && <><span style={{ fontWeight: 700 }}>Category</span><span>{CategoryName}</span></>}
                {tagList.length > 0 && <><span style={{ fontWeight: 700 }}>Tags</span><span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{tagList.map(t => <span key={t} className="badge badge-gray">{t}</span>)}</span></>}
              </div>
            )}
          </div>

          {/* Buy box */}
          <aside className="pd-buy">
            <div style={{ fontSize: 26, fontWeight: 500, marginBottom: 6 }}><sup style={{ fontSize: 14, top: '-0.5em', position: 'relative' }}>₹</sup>{Number(Price)?.toLocaleString('en-IN')}</div>
            <div style={{ fontSize: 14, marginBottom: 10, lineHeight: 1.5 }}>
              <span style={{ color: '#007600', fontWeight: 600 }}>{Number(Price) >= 499 ? 'FREE delivery' : 'Delivery ₹49'}</span>
              <span> in 3 to 7 days. The exact date is shown at checkout.</span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 10, color: inStock ? '#007600' : '#B12704' }}>
              {inStock ? (StockQuantity <= 5 ? `Only ${StockQuantity} left in stock` : 'In stock') : 'Currently unavailable'}
            </div>

            {inStock && (
              <label style={{ display: 'block', fontSize: 14, marginBottom: 12 }}>
                <span style={{ marginRight: 8 }}>Quantity:</span>
                <select value={qty} onChange={e => setQty(parseInt(e.target.value))} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #D5D9D9', background: '#F0F2F2', fontSize: 14, cursor: 'pointer', boxShadow: '0 2px 5px rgba(213,217,217,.5)' }}>
                  {Array.from({ length: Math.min(StockQuantity, 10) }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            )}

            <button onClick={handleAdd} disabled={!inStock || adding} style={{ width: '100%', padding: '10px 16px', marginBottom: 8, borderRadius: 100, border: '1px solid #FCD200', background: '#FFD814', color: '#0F1111', fontSize: 14, cursor: inStock ? 'pointer' : 'not-allowed', opacity: inStock ? 1 : .5 }}>
              {adding ? 'Adding…' : 'Add to Cart'}
            </button>
            <button onClick={handleBuyNow} disabled={!inStock} style={{ width: '100%', padding: '10px 16px', marginBottom: 12, borderRadius: 100, border: '1px solid #FF8F00', background: '#FFA41C', color: '#0F1111', fontSize: 14, cursor: inStock ? 'pointer' : 'not-allowed', opacity: inStock ? 1 : .5 }}>
              Buy Now
            </button>

            <div style={{ fontSize: 12, color: 'var(--muted)', display: 'grid', gridTemplateColumns: '88px 1fr', gap: '4px 8px', marginBottom: 12 }}>
              <span>Sold by</span><span style={{ color: '#007185' }}>Deemona</span>
              <span>Payment</span><span style={{ color: '#007185' }}>Secure transaction</span>
            </div>
            <button onClick={handleWishlist} style={{ width: '100%', padding: '7px 16px', borderRadius: 8, border: '1px solid #D5D9D9', background: '#fff', color: '#0F1111', fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 5px rgba(213,217,217,.5)' }}>
              ♡ Add to Wishlist
            </button>
          </aside>
        </div>

        <div id="reviews" />
        {/*  Tabs: Description / Reviews  */}
        <div style={{ borderBottom: '2px solid var(--border)', display: 'flex', gap: 0, marginBottom: 32 }}>
          {[['reviews', `Customer reviews (${reviews.length})`]].map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} style={{ padding: '12px 24px', fontSize: 14, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', borderBottom: tab === key ? '2px solid var(--gold)' : '2px solid transparent', color: tab === key ? 'var(--gold)' : 'var(--sub)', marginBottom: -2, transition: 'all .15s' }}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'desc' && (
          <div style={{ maxWidth: 720, lineHeight: 1.8, color: 'var(--sub)', fontSize: 15 }}>
            {Description || 'No description available for this product.'}
          </div>
        )}

        {tab === 'reviews' && (
          <div style={{ maxWidth: 720 }}>
            {/* Review summary with star breakdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 32, marginBottom: 32, padding: 24, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 44, fontWeight: 400 }}>{Number(ReviewsCount) > 0 ? Number(AverageRating).toFixed(1) : '—'}</div>
                <div style={{ color: '#FFA41C', fontSize: 20 }}>{stars(Math.round(AverageRating || 0))}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>{ReviewsCount} {Number(ReviewsCount) === 1 ? 'rating' : 'ratings'}</div>
              </div>
              {reviews.length > 0 && (
                <div style={{ flex: 1, minWidth: 240, display: 'grid', gap: 6 }}>
                  {[5, 4, 3, 2, 1].map(n => {
                    const c = reviews.filter(r => Math.round(Number(r.rating ?? r.Rating)) === n).length;
                    const pct = Math.round((c / reviews.length) * 100);
                    return (
                      <div key={n} style={{ display: 'grid', gridTemplateColumns: '48px 1fr 40px', alignItems: 'center', gap: 10, fontSize: 14 }}>
                        <span style={{ color: '#007185' }}>{n} star</span>
                        <span style={{ height: 18, background: '#E7E7E7', borderRadius: 4, overflow: 'hidden', border: '1px solid #D5D9D9' }}>
                          <span style={{ display: 'block', height: '100%', width: `${pct}%`, background: '#FFA41C' }} />
                        </span>
                        <span style={{ color: '#007185' }}>{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reviews list */}
            {reviews.slice(0, 10).map(r0 => { const r = { ReviewID: r0.reviewid ?? r0.ReviewID, CustomerName: r0.customername ?? r0.CustomerName ?? r0.FirstName, Rating: r0.rating ?? r0.Rating,
                ReviewDate: r0.reviewdate ?? r0.ReviewDate ?? r0.createdat ?? r0.CreatedAt, Comment: r0.comment ?? r0.Comment ?? r0.body }; return (
              <div key={r.ReviewID} style={{ padding: '20px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--navy)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700 }}>{(r.CustomerName || r.FirstName || 'A')[0]}</div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{r.CustomerName || r.FirstName}</div>
                      <div style={{ color: 'var(--gold)', fontSize: 13 }}>{stars(r.Rating)}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date(r.ReviewDate || r.CreatedAt).toLocaleDateString('en-IN')}</div>
                </div>
                <p style={{ fontSize: 14, color: 'var(--sub)', lineHeight: 1.6 }}>{r.Comment}</p>
              </div>
            ); })}

            {/* Write review */}
            <div style={{ marginTop: 32, padding: 24, background: 'var(--cream)', borderRadius: 12 }}>
              <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Write a Review</h4>
              <form onSubmit={handleReview} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="input-label">Rating</label>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[1,2,3,4,5].map(n => (
                      <button key={n} type="button" onClick={() => setNewRev(r => ({ ...r, Rating: n }))} style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', color: n <= newRev.Rating ? 'var(--gold)' : 'var(--dim)', transition: 'transform .1s' }}
                        onMouseEnter={e => e.currentTarget.style.transform='scale(1.2)'}
                        onMouseLeave={e => e.currentTarget.style.transform='scale(1)'}
                      >★</button>
                    ))}
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">Your Review</label>
                  <textarea value={newRev.Comment} onChange={e => setNewRev(r => ({ ...r, Comment: e.target.value }))} className="input" rows={4} placeholder="Share your experience with this product" required style={{ resize: 'vertical' }}/>
                </div>
                <button type="submit" disabled={submitting} className="btn btn-navy" style={{ alignSelf: 'flex-start' }}>
                  {submitting ? 'Submitting' : 'Submit Review'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Related products: same sliding rail as the ones below */}
        {related?.length > 0 && <div style={{ marginTop: 40 }}><Rail title="Products related to this item" products={related} /></div>}
      </div>
      {full && images[imgIdx] && (
        <div onClick={() => setFull(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.85)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, cursor: 'zoom-out' }}>
          <button type="button" onClick={() => setFull(false)} aria-label="Close" style={{ position: 'absolute', top: 16, right: 20, fontSize: 32, color: '#fff', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
          <img src={images[imgIdx]} alt={Name} style={{ maxWidth: '95vw', maxHeight: '92vh', objectFit: 'contain', background: '#fff', borderRadius: 4 }}/>
        </div>
      )}
      <style>{`
.pd-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) 280px;gap:28px;margin-bottom:40px;align-items:start}
.pd-gallery{display:flex;gap:12px;position:sticky;top:12px}
.pd-thumbs{display:flex;flex-direction:column;gap:8px}
.pd-main{flex:1;min-height:420px;height:min(560px,68vh);display:flex;align-items:center;justify-content:center;background:#fff}
.pd-main img{width:100%;height:100%;object-fit:contain}
.pd-main-wrap{flex:1;position:relative;display:flex;flex-direction:column}
.pd-actions{position:absolute;top:8px;right:8px;display:flex;gap:10px;z-index:2}
.pd-round{width:40px;height:40px;border-radius:50%;border:1px solid #D5D9D9;background:#fff;font-size:20px;cursor:pointer;box-shadow:0 2px 5px rgba(0,0,0,.12)}
.pd-round:hover{background:#F7FAFA}
.pd-fulllink{align-self:center;margin-top:10px;background:none;border:none;color:#007185;font-size:14px;cursor:pointer}
.pd-fulllink:hover{color:#C7511F;text-decoration:underline}
.pd-root,.pd-root button,.pd-root select,.pd-root input,.pd-root textarea{font-family:Arial,Helvetica,sans-serif}
.pd-root{font-size:14px}
.pd-perks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:14px 0;border-bottom:1px solid var(--border)}
.pd-perk-ic{width:44px;height:44px;border-radius:50%;background:#F0F2F2;display:flex;align-items:center;justify-content:center;font-size:20px;margin:0 auto 4px}
.pd-chip{padding:8px 14px;border-radius:100px;border:none;background:#D7EBFB;color:#0F1111;font-size:14px;cursor:pointer}
.pd-chip:hover{background:#c3e0f7}
.pd-chip-dark{background:#0066C0;color:#fff}
.pd-chip-dark:hover{background:#005299}
.mcr{position:fixed;top:96px;right:0;bottom:0;width:112px;background:#fff;border-left:1px solid #D5D9D9;z-index:20;display:none;flex-direction:column;align-items:center;overflow:hidden}
.mcr-head{padding:10px 6px;text-align:center;border-bottom:1px solid #D5D9D9;width:100%}
.mcr-go{margin-top:6px;width:100%;padding:5px 4px;border-radius:100px;border:1px solid #D5D9D9;background:#fff;font-size:12px;cursor:pointer}
.mcr-go:hover{background:#F7FAFA}
.mcr-list{overflow-y:auto;width:100%;flex:1}
.mcr-item{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 6px;border-bottom:1px solid #E7E7E7}
.mcr-qty{display:flex;align-items:center;border:2px solid #FFD814;border-radius:100px;padding:0 2px}
@media(min-width:1024px){.mcr{display:flex}.pd-has-rail{padding-right:112px}}
.pd-buy{border:1px solid #D5D9D9;border-radius:8px;padding:16px;background:#fff;position:sticky;top:12px}
@media(max-width:1100px){.pd-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pd-buy{grid-column:1/-1;position:static}}
@media(max-width:720px){.pd-perks{grid-template-columns:repeat(2,1fr)}.pd-grid{grid-template-columns:1fr}.pd-gallery{position:static;flex-direction:column-reverse}.pd-thumbs{flex-direction:row;flex-wrap:wrap}.pd-main{min-height:280px;height:320px}}
`}</style>
    </div>
  );
}

