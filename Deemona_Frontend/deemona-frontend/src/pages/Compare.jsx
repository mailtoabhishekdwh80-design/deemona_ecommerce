// pages/Compare.jsx — side-by-side comparison of up to 4 products, with AI verdict.
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/index.js';
import { useCompare } from '../context/CompareContext.jsx';
import { pid, pname, pimg, price, mrp, inr } from '../lib/session.js';

const LANGS = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Marathi'];

export default function Compare() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { items, remove: removeFromTray, clear } = useCompare();

  const ids = useMemo(() => {
    const fromUrl = (params.get('ids') || '').split(',').map(Number).filter(Number.isInteger).filter(n => n > 0);
    return (fromUrl.length ? fromUrl : items.map(i => i.id)).slice(0, 4);
  }, [params, items]);

  const [data, setData] = useState({ products: [], specKeys: [] });
  const [loading, setLoading] = useState(true);
  const [aiOn, setAiOn] = useState(false);
  const [verdict, setVerdict] = useState('');
  const [verdictErr, setVerdictErr] = useState('');
  const [thinking, setThinking] = useState(false);
  const [lang, setLang] = useState('English');

  useEffect(() => {
    api.get('/ai/status').then(d => setAiOn(Boolean(d?.data?.enabled))).catch(() => {});
  }, []);

  useEffect(() => {
    setVerdict(''); setVerdictErr('');
    if (!ids.length) { setData({ products: [], specKeys: [] }); setLoading(false); return; }
    setLoading(true);
    api.get('/compare', { params: { ids: ids.join(',') } })
      .then(d => setData(d?.data || { products: [], specKeys: [] }))
      .catch(() => setData({ products: [], specKeys: [] }))
      .finally(() => setLoading(false));
  }, [ids.join(',')]);

  const products = data.products;
  const minPrice = Math.min(...products.map(price));
  const maxRating = Math.max(...products.map(p => Number(p.averagerating) || 0));

  const remove = id => {
    removeFromTray(id);
    const rest = ids.filter(x => x !== id);
    navigate(rest.length ? `/compare?ids=${rest.join(',')}` : '/compare', { replace: true });
  };

  const askAI = async () => {
    setThinking(true); setVerdict(''); setVerdictErr('');
    try {
      const d = await api.post('/compare/verdict', { ids, lang });
      setVerdict(d?.data?.verdict || '');
    } catch (e) {
      setVerdictErr(e?.error || 'Could not get a verdict right now.');
    } finally { setThinking(false); }
  };

  const rows = [
    { label: 'Price', render: p => (
      <span className={price(p) === minPrice && products.length > 1 ? 'dcp-best' : ''}>
        {inr(price(p))}{price(p) === minPrice && products.length > 1 && <em> Lowest</em>}
      </span>) },
    { label: 'M.R.P.', render: p => mrp(p) > price(p)
      ? <span><s>{inr(mrp(p))}</s> <b className="dcp-off">{Math.round((1 - price(p) / mrp(p)) * 100)}% off</b></span> : '—' },
    { label: 'Rating', render: p => Number(p.averagerating) > 0
      ? <span className={Number(p.averagerating) === maxRating && products.length > 1 ? 'dcp-best' : ''}>
          ★ {Number(p.averagerating).toFixed(1)} <small>({p.reviewscount || 0})</small></span> : '—' },
    { label: 'Brand', render: p => p.brand || '—' },
    { label: 'Category', render: p => p.categoryname || '—' },
    { label: 'Availability', render: p => Number(p.stockquantity) > 0
      ? <span style={{ color: '#007600' }}>In stock</span> : <span style={{ color: '#B12704' }}>Out of stock</span> },
    { label: 'Spec accuracy', render: p => {
      const t = p.trust || {};
      const tone = { verified: ['#007600', '✓ Verified by Deemona'], stated: ['#565959', 'From the product listing'], check: ['#B12704', 'Some details not confirmed'] }[t.level];
      return tone ? <span style={{ color: tone[0], fontSize: 12, fontWeight: 600 }}>{tone[1]}</span> : '—';
    } },
    ...data.specKeys.map(k => ({ label: k, render: p => {
      const v = p.specs?.[k]; if (!v) return '—';
      return p.trust?.ungrounded?.includes(k) ? <span title="Not confirmed. Please check with the seller or manufacturer.">{v} <em style={{ color: '#B12704', fontStyle: 'normal', fontSize: 11 }}>(unconfirmed)</em></span> : v;
    } })),
    { label: 'Weight', render: p => p.weight ? `${p.weight} kg` : '—', optional: true },
    { label: 'Dimensions', render: p => p.dimensions || '—', optional: true },
  ].filter(r => !r.optional || products.some(p => r.label === 'Weight' ? p.weight : p.dimensions));

  return (
    <div className="dcp-page">
      <style>{CSS}</style>
      <div className="dcp-head">
        <h1>Compare products</h1>
        {products.length > 0 && <button className="dcp-textbtn" onClick={() => { clear(); navigate('/compare'); }}>Clear all</button>}
      </div>

      {loading ? <div className="dcp-empty">Loading…</div> : products.length < 2 ? (
        <div className="dcp-empty">
          <p>Pick at least 2 products to compare.</p>
          <p className="dcp-sub">Use <b>+ Compare</b> on a product page, or ask the Deemona Assistant to compare products for you.</p>
          {products.length === 1 && <p>Selected: <b>{pname(products[0])}</b></p>}
          <Link to="/shop" className="dcp-btn">Browse products</Link>
        </div>
      ) : (
        <>
          {aiOn && (
            <div className="dcp-ai">
              <div className="dcp-ai-row">
                <b>✦ AI verdict</b>
                <span className="dcp-sub">Which one suits whom, based only on the details below.</span>
                <select value={lang} onChange={e => setLang(e.target.value)} aria-label="Verdict language">
                  {LANGS.map(l => <option key={l}>{l}</option>)}
                </select>
                <button className="dcp-btn" onClick={askAI} disabled={thinking}>{thinking ? 'Comparing…' : verdict ? 'Ask again' : 'Get verdict'}</button>
              </div>
              {verdict && <div className="dcp-verdict">{verdict}</div>}
              {verdictErr && <div className="dcp-err">{verdictErr}</div>}
            </div>
          )}

          <div className="dcp-scroll">
            <table className="dcp-table" style={{ minWidth: 160 + products.length * 200 }}>
              <thead>
                <tr>
                  <th className="dcp-label" />
                  {products.map(p => (
                    <th key={pid(p)}>
                      <button className="dcp-remove" onClick={() => remove(pid(p))} aria-label={`Remove ${pname(p)}`}>✕</button>
                      <Link to={`/product/${pid(p)}`} className="dcp-prod">
                        <img src={pimg(p)} alt={pname(p)} />
                        <span>{pname(p)}</span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.label}>
                    <th className="dcp-label">{r.label}</th>
                    {products.map(p => <td key={pid(p)}>{r.render(p)}</td>)}
                  </tr>
                ))}
                <tr>
                  <th className="dcp-label" />
                  {products.map(p => (
                    <td key={pid(p)}><Link to={`/product/${pid(p)}`} className="dcp-btn">View &amp; buy</Link></td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          {data.specKeys.length === 0 && (
            <p className="dcp-sub" style={{ marginTop: 10 }}>Detailed specifications aren't available for these products yet.</p>
          )}
        </>
      )}
    </div>
  );
}

const CSS = `
.dcp-page{max-width:1300px;margin:0 auto;padding:24px 16px;background:#EAEDED;min-height:70vh}
.dcp-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.dcp-head h1{font-size:26px;font-weight:700;margin:0;color:#0F1111}
.dcp-textbtn{border:none;background:none;color:#007185;cursor:pointer;font-size:14px}
.dcp-empty{background:#fff;border-radius:8px;padding:40px 20px;text-align:center;font-size:15px}
.dcp-sub{color:#565959;font-size:13px}
.dcp-btn{display:inline-block;padding:8px 16px;border-radius:8px;font-weight:700;font-size:13px;color:#111;text-decoration:none;
  cursor:pointer;background:linear-gradient(to bottom,#f7dfa5,#f0c14b);border:1px solid #a88734}
.dcp-btn:disabled{opacity:.6;cursor:default}
.dcp-ai{background:#fff;border-radius:8px;padding:14px 16px;margin-bottom:14px;border-left:4px solid #f0c14b}
.dcp-ai-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dcp-ai select{padding:6px 8px;border:1px solid #d5d9d9;border-radius:6px;font-size:13px}
.dcp-verdict{margin-top:12px;white-space:pre-wrap;line-height:1.55;font-size:14px;color:#0F1111}
.dcp-err{margin-top:10px;color:#B12704;font-size:13px}
.dcp-scroll{overflow-x:auto;background:#fff;border-radius:8px}
.dcp-table{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed}
.dcp-table th,.dcp-table td{padding:12px 14px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}
.dcp-table thead th{position:relative;vertical-align:bottom}
.dcp-label{width:160px;color:#565959;font-weight:600;background:#fafafa;position:sticky;left:0;z-index:1}
.dcp-prod{display:flex;flex-direction:column;gap:8px;color:#0F1111;text-decoration:none;font-weight:600}
.dcp-prod img{width:100%;max-width:180px;aspect-ratio:1;object-fit:cover;border-radius:6px;background:#f7f7f7}
.dcp-remove{position:absolute;top:8px;right:8px;border:1px solid #d5d9d9;background:#fff;border-radius:50%;
  width:26px;height:26px;cursor:pointer;font-size:11px}
.dcp-best{color:#007600;font-weight:700}
.dcp-best em{font-style:normal;font-size:11px;background:#e6f4e6;padding:1px 6px;border-radius:8px;margin-left:4px}
.dcp-off{color:#CC0C39;font-size:12px}
@media (max-width:640px){
  .dcp-head h1{font-size:21px}
  .dcp-label{width:110px}
  .dcp-table th,.dcp-table td{padding:10px;font-size:13px}
}
`;
