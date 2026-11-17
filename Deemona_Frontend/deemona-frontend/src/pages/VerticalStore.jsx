import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Products } from '../api/index.js';
import ProductCard from '../components/ProductCard.jsx';
import Spinner from '../components/Spinner.jsx';
import { VERTICAL_STORES } from '../lib/verticalStores.js';
import './VerticalStore.css';

// Products.list() already comes back through the axios interceptor as the
// raw response body ({ success, data }). We've seen /api/categories return
// data as a double-nested array, so defend against the same shape here
// rather than assume /api/products is single-nested.
async function fetchCollection({ category, q, limit = 12 }) {
  try {
    const res = await Products.list({ category, q, limit });
    const list = res?.data;
    if (Array.isArray(list)) return list;
    if (Array.isArray(list?.[0])) return list[0];
    return [];
  } catch (err) {
    console.error('[VerticalStore] failed to load collection', category, q, err);
    return [];
  }
}

function viewAllHref(category, q) {
  const base = `/shop/${encodeURIComponent(category)}`;
  return q ? `${base}?q=${encodeURIComponent(q)}` : base;
}

export default function VerticalStore({ slug: slugProp }) {
  const params = useParams();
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
                  <ProductCard key={p.ProductID} {...p} />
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
