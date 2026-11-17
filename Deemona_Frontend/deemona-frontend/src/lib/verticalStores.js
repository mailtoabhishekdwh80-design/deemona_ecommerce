// src/lib/verticalStores.js
// Config-driven curation for Deemona's branded vertical landing pages.
// Each "collection" maps to an existing catalogue category (+ optional
// keyword) — no new product data, just a themed view into what already exists.

export const VERTICAL_STORES = {
  'lab-kits': {
    slug: 'lab-kits',
    brand: 'Deemona Lab Kits',
    tagline: 'Everything engineering & science students need to build, study and experiment.',
    theme: { from: '#1e3a8a', to: '#4338ca', accent: '#6366f1' },
    collections: [
      { title: 'Laptops & Computers', category: 'Laptops & Computers', limit: 8 },
      { title: 'Electronics & Components', category: 'Electronics', limit: 8 },
      { title: 'Computer Accessories', category: 'Computer Accessories', limit: 8 },
      { title: 'Tools & Hardware', category: 'Tools & Hardware', limit: 8 },
      { title: 'Office & Stationery', category: 'Office & Stationery', limit: 8 },
      { title: 'Study Books', category: 'Books', limit: 8 },
    ],
  },
  pawbook: {
    slug: 'pawbook',
    brand: 'PawBook',
    tagline: 'Everything your furry friend needs, curated by PawBook.',
    theme: { from: '#b45309', to: '#15803d', accent: '#f59e0b' },
    thinNotice: "We're growing our pet collection — new products are added regularly. Check back soon for more!",
    collections: [
      { title: 'Pet Supplies', category: 'Pet Supplies', limit: 12 },
    ],
  },
  rasoi: {
    slug: 'rasoi',
    brand: 'Rasoi',
    tagline: 'Everything for your kitchen — appliances, groceries and healthy eating, by Rasoi.',
    theme: { from: '#991b1b', to: '#b45309', accent: '#ea580c' },
    collections: [
      { title: 'Kitchen Essentials', category: 'Kitchen', limit: 8 },
      { title: 'Kitchen Appliances', category: 'Home Appliances', q: 'kitchen', limit: 8 },
      { title: 'Groceries', category: 'Groceries', limit: 8 },
      { title: 'Ready to Eat', category: 'Ready to Eat', limit: 8 },
      { title: 'Organic & Natural', category: 'Organic & Natural', limit: 8 },
    ],
  },
};
