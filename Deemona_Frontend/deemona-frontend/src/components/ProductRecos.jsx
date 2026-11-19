// components/ProductRecos.jsx — rails under a product page:
// "Customers also viewed/bought" and "Similar products", plus Add to compare.
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/index.js';
import { productIdFromPath } from './ActivityTracker.jsx';
import { CompareToggle, useCompare } from '../context/CompareContext.jsx';
import { pid, pname, pimg, price, mrp, inr } from '../lib/session.js';

export function Rail({ title, products }) {
  const ref = useRef(null);
  if (!products?.length) return null;
  const scroll = d => ref.current?.scrollBy({ left: d * 420, behavior: 'smooth' });
  return (
    <section className="drc-rail">
      <h2>{title}</h2>
      <button className="drc-arrow left" onClick={() => scroll(-1)} aria-label="Scroll left">‹</button>
      <div className="drc-track" ref={ref}>
        {products.map(p => (
          <Link key={pid(p)} to={`/product/${pid(p)}`} className="drc-card">
            <img src={pimg(p)} alt={pname(p)} loading="lazy" />
            <div className="drc-name">{pname(p)}</div>
            {Number(p.averagerating) > 0 && (
              <div className="drc-rating">
                <span className="drc-stars" aria-label={`${Number(p.averagerating).toFixed(1)} out of 5 stars`}>{'★'.repeat(Math.round(Number(p.averagerating)))}{'☆'.repeat(5 - Math.round(Number(p.averagerating)))}</span>
                {Number(p.reviewscount) > 0 && <span className="drc-count">{Number(p.reviewscount).toLocaleString('en-IN')}</span>}
              </div>
            )}
            <div className="drc-price">
              {mrp(p) > price(p) && <span className="drc-off">-{Math.round((mrp(p) - price(p)) / mrp(p) * 100)}%</span>}
              {inr(price(p))}
            </div>
            {mrp(p) > price(p) && <div className="drc-mrp">M.R.P.: <s>{inr(mrp(p))}</s></div>}
            <div className="drc-deliv">{price(p) >= 499 ? <><b style={{ color: '#007600' }}>FREE delivery</b> on this item</> : 'Delivery ₹49'}</div>
            <CompareToggle id={pid(p)} name={pname(p)} style={{ marginTop: 6 }} />
          </Link>
        ))}
      </div>
      <button className="drc-arrow right" onClick={() => scroll(1)} aria-label="Scroll right">›</button>
    </section>
  );
}

export default function ProductRecos() {
  const { pathname } = useLocation();
  const productId = productIdFromPath(pathname);
  const { items } = useCompare();
  const [also, setAlso] = useState([]);
  const [similar, setSimilar] = useState([]);
  const [current, setCurrent] = useState(null);

  useEffect(() => {
    setAlso([]); setSimilar([]); setCurrent(null);
    if (!productId) return;
    let alive = true;
    api.get(`/reco/also-bought/${productId}`, { params: { limit: 12 } })
      .then(d => alive && setAlso(d?.data?.products || [])).catch(() => {});
    api.get(`/reco/similar/${productId}`, { params: { limit: 12 } })
      .then(d => alive && setSimilar(d?.data?.products || [])).catch(() => {});
    api.get('/compare', { params: { ids: String(productId) } })
      .then(d => alive && setCurrent(d?.data?.products?.[0] || null)).catch(() => {});
    return () => { alive = false; };
  }, [productId]);

  if (!productId) return null;
  const alsoIds = new Set(also.map(pid));

  return (
    <div className="drc-wrap">
      <style>{CSS}</style>
      {current && (
        <div className="drc-comparebox">
          <span>Weighing up options?</span>
          <CompareToggle id={productId} name={current.name} />
          {items.length >= 2 && (
            <Link to={`/compare?ids=${items.map(i => i.id).join(',')}`} className="drc-link">
              Compare {items.length} products →
            </Link>
          )}
        </div>
      )}
      <Rail title="Customers who viewed this also viewed" products={also} />
      <Rail title="Similar products" products={similar.filter(p => !alsoIds.has(pid(p))).slice(0, 12)} />
    </div>
  );
}

const CSS = `
.drc-wrap{max-width:1500px;margin:0 auto;padding:0 16px 24px}
.drc-comparebox{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#fff;border:1px solid #e3e6e6;
  border-radius:8px;padding:10px 14px;margin:16px 0;font-size:14px}
.drc-link{color:#007185;font-weight:600;text-decoration:none}
.drc-rail{position:relative;background:#fff;border-radius:8px;padding:16px 20px;margin-bottom:16px}
.drc-rail h2{font-size:20px;font-weight:700;margin:0 0 12px;color:#0F1111}
.drc-track{display:flex;gap:14px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}
.drc-track::-webkit-scrollbar{display:none}
.drc-card{flex:0 0 190px;text-decoration:none;color:#0F1111;display:flex;flex-direction:column}
.drc-card img{width:190px;height:190px;object-fit:contain;border-radius:6px;background:#f7f7f7}
.drc-name{font-size:14px;line-height:1.35;margin-top:8px;color:#007185;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;min-height:76px}
.drc-card:hover .drc-name{color:#C7511F;text-decoration:underline}
.drc-price{font-size:20px;font-weight:400;color:#0F1111;margin-top:4px}
.drc-off{font-size:18px;color:#CC0C39;margin-right:6px}
.drc-mrp{font-size:12px;color:#565959}
.drc-deliv{font-size:12px;color:#0F1111;margin-top:4px}
.drc-stars{color:#FFA41C;letter-spacing:1px;font-size:15px}
.drc-count{color:#007185;font-size:13px;margin-left:6px}
.drc-rating{margin-top:2px}
.drc-arrow{position:absolute;top:50%;width:40px;height:64px;border:1px solid #d5d9d9;background:rgba(255,255,255,.95);
  cursor:pointer;font-size:24px;z-index:2;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.12)}
.drc-arrow.left{left:4px}.drc-arrow.right{right:4px}
@media (max-width:768px){
  .drc-arrow{display:none}
  .drc-rail{padding:12px}
  .drc-rail h2{font-size:17px}
  .drc-card{flex-basis:140px}.drc-card img{width:140px;height:140px}
}
`;
