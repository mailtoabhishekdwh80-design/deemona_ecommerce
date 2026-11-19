// A slim cart strip fixed to the right edge on wide screens: subtotal, a Go to Cart button and each item. Shows only for a signed-in customer with items.
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const firstImage = item => {
  try { const a = typeof item.ImageURLs === 'string' ? JSON.parse(item.ImageURLs) : item.ImageURLs; return (Array.isArray(a) && a[0]) || item.ImageURL || ''; }
  catch { return item.ImageURL || ''; }
};
const inr = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function MiniCartRail() {
  const { isAuthed } = useAuth();
  const { items, updateItem, removeItem } = useCart();
  const navigate = useNavigate();
  if (!isAuthed) return null;
  const list = items || [];
  const subtotal = list.reduce((s, i) => s + Number(i.Price) * Number(i.Quantity), 0);
  const btn = { width: 26, height: 26, border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 16, fontWeight: 700, color: '#0F1111' };
  return (
    <aside className="mcr" aria-label="Your cart">
      <div className="mcr-head">
        <div style={{ fontSize: 13 }}>Subtotal</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#B12704' }}>{inr(subtotal)}</div>
        <div style={{ fontSize: 11, lineHeight: 1.3, marginTop: 2, color: '#0F1111' }}>
          {subtotal >= 499 ? <><b style={{ color: '#007600' }}>FREE delivery</b> on this order</> : 'FREE delivery on orders of ₹499 or more'}
        </div>
        <button type="button" className="mcr-go" onClick={() => navigate('/cart')}>Go to Cart</button>
      </div>
      <div className="mcr-list">
        {list.length === 0 && <div style={{ padding: '14px 8px', fontSize: 12, color: '#565959', textAlign: 'center', lineHeight: 1.4 }}>Your cart is empty. Items you add will show here.</div>}
        {list.map(it => (
          <div key={it.CartItemID} className="mcr-item">
            <button type="button" onClick={() => navigate(`/product/${it.ProductID}`)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} aria-label={it.Name}>
              {firstImage(it) ? <img src={firstImage(it)} alt={it.Name || ''} style={{ width: 72, height: 72, objectFit: 'contain' }} /> : <div style={{ width: 72, height: 72 }} />}
            </button>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{inr(it.Price)}</div>
            <div className="mcr-qty">
              {Number(it.Quantity) <= 1
                ? <button type="button" style={btn} onClick={() => removeItem(it.CartItemID)} aria-label="Remove from cart">🗑</button>
                : <button type="button" style={btn} onClick={() => updateItem(it.CartItemID, Number(it.Quantity) - 1)} aria-label="One less">−</button>}
              <span style={{ fontSize: 13, fontWeight: 700, minWidth: 16, textAlign: 'center' }}>{it.Quantity}</span>
              <button type="button" style={btn} onClick={() => updateItem(it.CartItemID, Number(it.Quantity) + 1)} aria-label="One more">+</button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
