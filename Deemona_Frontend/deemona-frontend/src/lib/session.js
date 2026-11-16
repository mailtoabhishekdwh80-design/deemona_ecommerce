// lib/session.js — anonymous browser id so guests get recommendations too.
const KEY = 'deemona_sid';

export function getSid() {
  try {
    let sid = localStorage.getItem(KEY);
    if (!sid) {
      sid = (crypto.randomUUID ? crypto.randomUUID()
        : 'sid-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
      localStorage.setItem(KEY, sid);
    }
    return sid;
  } catch {
    return null;   // storage blocked: recommendations fall back to popular items
  }
}

// Product fields arrive lowercase from PostgreSQL; older code used capitals.
export const pid   = p => p.productid ?? p.ProductID ?? p.id;
export const pname = p => p.name ?? p.Name ?? '';
export const price = p => Number(p.price ?? p.Price ?? 0);
export const mrp   = p => Number(p.mrp ?? p.MRP ?? 0);
export const inr   = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const PLACEHOLDER = 'https://via.placeholder.com/200?text=Deemona';
export const pimg = p => {
  if (p.image) return p.image;
  const raw = p.imageurls ?? p.ImageURLs;
  try {
    const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
    return (Array.isArray(arr) && arr[0]) || PLACEHOLDER;
  } catch { return typeof raw === 'string' && raw.startsWith('http') ? raw : PLACEHOLDER; }
};
