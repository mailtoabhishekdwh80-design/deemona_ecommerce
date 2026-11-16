// context/CompareContext.jsx — "Add to compare" tray (up to 4 products), kept per browser.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const KEY = 'deemona_compare';
const MAX = 4;
const CompareCtx = createContext(null);

const load = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.slice(0, MAX) : []; }
  catch { return []; }
};

export function CompareProvider({ children }) {
  const [items, setItems] = useState(load);   // [{ id, name }]

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage blocked */ }
  }, [items]);

  const has = id => items.some(i => i.id === id);
  const remove = id => setItems(list => list.filter(i => i.id !== id));
  const clear = () => setItems([]);
  const toggle = (id, name) => setItems(list => {
    if (list.some(i => i.id === id)) return list.filter(i => i.id !== id);
    if (list.length >= MAX) return [...list.slice(1), { id, name }];   // drop the oldest
    return [...list, { id, name }];
  });

  return (
    <CompareCtx.Provider value={{ items, has, toggle, remove, clear, max: MAX }}>
      {children}
    </CompareCtx.Provider>
  );
}

export const useCompare = () => useContext(CompareCtx) || {
  items: [], has: () => false, toggle: () => {}, remove: () => {}, clear: () => {}, max: MAX,
};

// Button for any product card or page. Safe inside a <Link>.
export function CompareToggle({ id, name, style }) {
  const { has, toggle } = useCompare();
  const on = has(id);
  return (
    <button
      type="button"
      onClick={e => { e.preventDefault(); e.stopPropagation(); toggle(id, name); }}
      aria-pressed={on}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 9px', fontSize: 12,
        borderRadius: 6, cursor: 'pointer', fontWeight: 600,
        border: `1px solid ${on ? '#007185' : '#d5d9d9'}`,
        background: on ? '#e7f4f5' : '#fff', color: on ? '#007185' : '#0F1111', ...style,
      }}
    >
      {on ? '✓ Comparing' : '+ Compare'}
    </button>
  );
}

// Floating tray shown when products are picked.
export function CompareBar() {
  const { items, remove, clear } = useCompare();
  const { pathname } = useLocation();
  if (!items.length || pathname.startsWith('/compare') || pathname.startsWith('/admin')) return null;
  return (
    <div className="dcmp-bar" role="region" aria-label="Products to compare">
      <style>{BAR_CSS}</style>
      <div className="dcmp-chips">
        {items.map(i => (
          <span key={i.id} className="dcmp-chip" title={i.name}>
            <span className="dcmp-name">{i.name}</span>
            <button onClick={() => remove(i.id)} aria-label={`Remove ${i.name}`}>✕</button>
          </span>
        ))}
      </div>
      <div className="dcmp-actions">
        <button className="dcmp-clear" onClick={clear}>Clear</button>
        {items.length >= 2
          ? <Link className="dcmp-go" to={`/compare?ids=${items.map(i => i.id).join(',')}`}>Compare ({items.length})</Link>
          : <span className="dcmp-hint">Add 1 more to compare</span>}
      </div>
    </div>
  );
}

const BAR_CSS = `
.dcmp-bar{position:fixed;left:20px;bottom:20px;z-index:1400;max-width:min(640px,calc(100vw - 220px));
  display:flex;align-items:center;gap:12px;padding:10px 12px;background:#fff;border:1px solid #d5d9d9;
  border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.2);font-size:13px}
.dcmp-chips{display:flex;gap:6px;overflow-x:auto;min-width:0}
.dcmp-chip{display:inline-flex;align-items:center;gap:6px;background:#f3f4f6;border-radius:14px;padding:4px 6px 4px 10px;white-space:nowrap}
.dcmp-name{max-width:120px;overflow:hidden;text-overflow:ellipsis}
.dcmp-chip button{border:none;background:none;cursor:pointer;color:#565959;font-size:11px}
.dcmp-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}
.dcmp-clear{border:none;background:none;color:#007185;cursor:pointer;font-size:12px}
.dcmp-go{padding:8px 14px;border-radius:8px;font-weight:700;color:#111;text-decoration:none;
  background:linear-gradient(to bottom,#f7dfa5,#f0c14b);border:1px solid #a88734}
.dcmp-hint{color:#565959;font-size:12px}
@media (max-width:640px){
  .dcmp-bar{left:8px;right:8px;bottom:72px;max-width:none;flex-wrap:wrap}
}
`;
