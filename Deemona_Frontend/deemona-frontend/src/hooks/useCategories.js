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

// Used only if the API returns nothing. These are the exact database names
// (checked against the categories table on 28 Oct 2026), so links still work.
const FALLBACK = [
  'Electronics', 'Mobiles', 'Laptops & Computers', 'TVs & Home Entertainment',
  'Audio', 'Photography', 'Watches & Wearables', 'Clothing', 'Footwear',
  'Books', 'Home Decor', 'Home Appliances', 'Kitchen', 'Gym Accessories',
  'Sports', 'Health & Wellness', 'Beauty', 'Gaming', 'Smart Home',
  'Mobile Accessories', 'Computer Accessories', 'Travel Accessories',
  'Vitamins & Supplements', 'Ready to Eat', 'Organic & Natural',
  'Yoga & Meditation', 'Groceries', 'Baby & Maternity', 'Office & Stationery',
  'Bags & Luggage', 'Automotive', 'Garden & Outdoor', 'Jewellery',
  'Musical Instruments', 'Pet Supplies', 'Tools & Hardware', 'Toys & Games',
].map((name, i) => ({ id: `fallback-${i}`, name, count: null }));

let cache = null;      // shared across components, fetched once per page load
let inFlight = null;

const toRows = d => {
  let rows = d?.data ?? d;
  if (rows && !Array.isArray(rows) && Array.isArray(rows.categories)) rows = rows.categories;
  if (Array.isArray(rows) && Array.isArray(rows[0])) rows = rows[0];   // [rows, fields]
  return Array.isArray(rows) ? rows : [];
};

const sortCats = list => [...list].sort((a, b) => {
  const ia = PREFERRED_ORDER.indexOf(a.name);
  const ib = PREFERRED_ORDER.indexOf(b.name);
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  return a.name.localeCompare(b.name);
});

const normalise = rows => sortCats(rows
  .map(c => {
    const raw = c.productcount ?? c.ProductCount ?? c.product_count;
    return {
      id:    c.categoryid ?? c.CategoryID ?? c.id,
      name:  c.categoryname ?? c.CategoryName ?? c.name,
      count: raw == null ? null : Number(raw),      // null = API didn't say
    };
  })
  // Hide a category only when the API explicitly reports 0 products.
  .filter(c => c.name && c.count !== 0));

export function loadCategories() {
  if (cache) return Promise.resolve(cache);
  if (!inFlight) {
    inFlight = Categories.list()
      .then(d => {
        const list = normalise(toRows(d));
        cache = list.length ? list : FALLBACK;
        return cache;
      })
      .catch(() => { inFlight = null; return FALLBACK; });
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
