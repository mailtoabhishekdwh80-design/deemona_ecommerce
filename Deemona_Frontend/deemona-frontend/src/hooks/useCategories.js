// hooks/useCategories.js
// Loads the real category list from the API so every menu link and homepage
// card uses the exact names stored in the database.
import { useEffect, useState } from 'react';
import { Categories } from '../api/index.js';

// Display order for the most important categories; anything else follows A-Z.
const PREFERRED_ORDER = [
  'Electronics', 'Mobiles', 'Laptops & Computers', 'TVs & Home Entertainment',
  'Audio', 'Photography', 'Watches & Wearables', 'Clothing', 'Footwear',
  'Books', 'Home Decor', 'Home Appliances', 'Kitchen', 'Gym Accessories',
  'Sports', 'Health & Wellness', 'Beauty', 'Gaming', 'Smart Home',
  'Mobile Accessories', 'Computer Accessories',
];

let cache = null;      // shared across components, fetched once per page load
let inFlight = null;

const normalise = rows => (Array.isArray(rows) ? rows : [])
  .map(c => ({
    id:    c.categoryid ?? c.CategoryID,
    name:  c.categoryname ?? c.CategoryName,
    count: Number(c.productcount ?? c.ProductCount ?? 0),
  }))
  .filter(c => c.id != null && c.name && c.count > 0)   // hide empty categories
  .sort((a, b) => {
    const ia = PREFERRED_ORDER.indexOf(a.name);
    const ib = PREFERRED_ORDER.indexOf(b.name);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    return a.name.localeCompare(b.name);
  });

export function loadCategories() {
  if (cache) return Promise.resolve(cache);
  if (!inFlight) {
    inFlight = Categories.list()
      .then(d => { cache = normalise(d?.data ?? d); return cache; })
      .catch(() => { inFlight = null; return []; });
  }
  return inFlight;
}

export default function useCategories() {
  const [categories, setCategories] = useState(cache || []);
  useEffect(() => {
    let alive = true;
    loadCategories().then(c => { if (alive) setCategories(c); });
    return () => { alive = false; };
  }, []);
  return categories;
}
