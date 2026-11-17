import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Products } from '../api/index.js';
import Spinner from '../components/Spinner.jsx';
import { VERTICAL_STORES } from '../lib/verticalStores.js';
import './VerticalStore.css';

// Field helpers mirroring Home.jsx — PostgreSQL returns lowercase column
// names; these tolerate either casing so this page works regardless of
// which route/version of the API responds.
const pid   = p => p.productid ?? p.ProductID;
const pname = p => p.name ?? p.Name ?? '';
const price = p => Number(p.price ?? p.Price ?? 0);
const mrp   = p => Number(p.mrp ?? p.MRP ?? 0);
const PLACEHOLDER = 'https://via.placeholder.com/200?text=Deemona';
const pimg = p => {
  const raw = p.imageurls ?? p.ImageURLs;
  try {
    const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
    return (Array.isArray(arr) && arr[0]) || PLACEHOLDER;
  } catch { return typeof raw === 'string' && raw.startsWith('http') ? raw : PLACEHOLDER; }
};
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');

// Same unwrap logic as Home.jsx's listOf() — the real shape is
// { success, data: { products: [...], pagination: {...} } }, with a
// defensive guard for a double-nested array (seen on /api/categories).
function listOf(res) {
  let rows = res?.data?.products ?? [];
  if (Array.isArray(rows[0])) rows = rows[0];
  return Array.isArray(rows) ? rows : [];
}

async function fetchCollection({ category, q, limit = 12 }) {
  try {
    const res = await Products.list({ category, q, limit });
    return listOf(res);
  } catch (err) {
    console.error('[VerticalStore] failed to load collection', category, q, err);
    return [];
  }
}

function viewAllHref(category, q) {
  const base = `/shop/${encodeURIComponent(category)}`;
  return q ? `${base}?q=${encodeURIComponent(q)}` : base;
}

function ProductTile({ p, navigate }) {
  const discount = mrp(p) > price(p) ? Math.round((1 - price(p) / mrp(p)) * 100) : 0;
  return (
    <div className="vstore-tile" onClick={() => navigate(`/products/${pid(p)}`)}>
      <div className="vstore-tile-imgwrap">
        <img src={pimg(p)} alt={pname(p)} loading="lazy" />
        {discount > 0 && <span className="vstore-tile-badge">-{discount}%</span>}
      </div>
      <div className="vstore-tile-name">{pname(p)}</div>
      <div className="vstore-tile-price">
        {inr(price(p))}
        {mrp(p) > price(p) && <span className="vstore-tile-mrp">{inr(mrp(p))}</span>}
      </div>
    </div>
  );
}

export default function VerticalStore({ slug: slugProp }) {
  const params = useParams();
  const navigate = useNavigate();
  const slug = slugProp || params.vertical;
  const config = VERTICAL_STORES[slug];

  const [data, setData] = useState({}); // { [collectionTitle]: products[] }
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!config) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      const results = await Promise.all(config.collections.map(fetchCollection));
      if (cancelled) return;
      const next = {};
      config.collections.forEach((c, i) => { next[c.title] = results[i]; });
      setData(next);
      setLoading(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!config) {
    return (
      <div className="vstore-missing">
        <h2>Store not found</h2>
        <p>We couldn't find that collection. <Link to="/">Back to Deemona</Link></p>
      </div>
    );
  }

  const totalProducts = Object.values(data).reduce((sum, arr) => sum + (arr?.length || 0), 0);
  const isThin = !loading && config.thinNotice && totalProducts > 0 && totalProducts <= 3;

  return (
    <div className="vstore">
      <section
        className="vstore-hero"
        style={{ background: `linear-gradient(135deg, ${config.theme.from}, ${config.theme.to})` }}
      >
        <h1>{config.brand}</h1>
        <p>{config.tagline}</p>
      </section>

      {isThin && (
        <div className="vstore-notice" style={{ borderColor: config.theme.accent }}>
          {config.thinNotice}
        </div>
      )}

      {loading ? (
        <Spinner full />
      ) : (
        config.collections.map(c => {
          const products = data[c.title] || [];
          if (!products.length) return null;
          return (
            <section className="vstore-collection" key={c.title}>
              <div className="vstore-collection-head">
                <h2>{c.title}</h2>
                <Link to={viewAllHref(c.category, c.q)} className="vstore-viewall">
                  View all &rarr;
                </Link>
              </div>
              <div className="vstore-grid">
                {products.map(p => (
                  <ProductTile key={pid(p)} p={p} navigate={navigate} />
                ))}
              </div>
            </section>
          );
        })
      )}

      {!loading && totalProducts === 0 && (
        <div className="vstore-empty">
          <p>No products here yet — check back soon, or <Link to="/shop">browse the full catalogue</Link>.</p>
        </div>
      )}
    </div>
  );
}
