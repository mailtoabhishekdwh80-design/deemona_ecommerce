// services/shopTools.js — Store actions the AI assistant can perform.
// Every product fact the assistant states comes from these queries, so it
// cannot invent products, prices or stock.
'use strict';
const { query, isTrue, hasSpecs } = require('./sql');
const { trustOf, hasStatus } = require('./specTrust');
const pool = { query: async (sql, params) => ({ rows: await query(sql, params) }) };

const num = v => (v == null ? null : Number(v));

const firstImage = raw => {
  try {
    const a = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
    return (Array.isArray(a) && a[0]) || null;
  } catch {
    return typeof raw === 'string' && raw.startsWith('http') ? raw : null;
  }
};

const shape = (r, long = false) => ({
  id: r.productid,
  name: r.name,
  brand: r.brand || null,
  category: r.categoryname || null,
  price: num(r.price),
  mrp: num(r.mrp),
  rating: num(r.averagerating),
  reviews: num(r.reviewscount),
  inStock: Number(r.stockquantity) > 0,
  image: firstImage(r.imageurls),
  description: r.description ? String(r.description).slice(0, long ? 1200 : 240) : null,
  ...specInfo(r, long),
  ...(long ? { weight: r.weight || null, dimensions: r.dimensions || null, tags: r.tags || null } : {}),
});

// Specs the assistant may state as fact: verified ones, or ones found in the product's own text.
// Values that could not be confirmed are withheld (names only) so they are never repeated as facts.
function specInfo(r, long) {
  let specs = r.specs;
  if (typeof specs === 'string') { try { specs = JSON.parse(specs); } catch { specs = null; } }
  if (!specs || typeof specs !== 'object' || !Object.keys(specs).length) return { specTrust: 'none' };
  const trust = trustOf({ ...r, specs });
  const bad = new Set(trust.ungrounded);
  const ok = Object.fromEntries(Object.entries(specs).filter(([k]) => !bad.has(k)));
  const pick = long ? ok : Object.fromEntries(Object.entries(ok).slice(0, 6));
  return {
    specTrust: trust.level,                               // verified | stated | check
    specs: pick,
    ...(bad.size ? { unconfirmedSpecs: [...bad] } : {}),
  };
}

const PRODUCT_COLS = `p.productid, p.name, p.brand, p.price, p.mrp, p.averagerating, p.reviewscount,
  p.stockquantity, p.imageurls, p.description, c.categoryname`;
// Spec columns exist only after migrations phase2 / phase9d; ask for them only when present.
async function specCols() {
  return ((await hasSpecs()) ? ', p.specs' : '') + ((await hasSpecs()) && (await hasStatus()) ? ', p.specsstatus' : '');
}

const SORTS = {
  relevance:  `${isTrue('p.isfeatured')} DESC, p.averagerating DESC NULLS LAST`,
  price_asc:  'p.price ASC',
  price_desc: 'p.price DESC',
  rating:     'p.averagerating DESC NULLS LAST, p.reviewscount DESC NULLS LAST',
};

// ── Tool definitions (provider-neutral JSON Schema) ───────────────────────
const TOOLS = [
  {
    name: 'search_products',
    description: 'Search the Deemona catalogue. Use short product keywords in query (e.g. "smartphone", "running shoes", "air fryer"), not full sentences. Use min_price/max_price for budgets in rupees. Always set category when the request clearly belongs to one, so unrelated items are excluded: phones → "Mobiles", laptops → "Laptops & Computers", TVs → "TVs & Home Entertainment", headphones/speakers → "Audio", cameras → "Photography", smartwatches → "Watches & Wearables", shoes → "Footwear". Call list_categories if unsure. For a category-only search, query can be empty.',
    parameters: {
      type: 'object',
      properties: {
        query:     { type: 'string', description: 'Product keywords' },
        category:  { type: 'string', description: 'Category name, e.g. Mobiles, Laptops & Computers, Footwear' },
        min_price: { type: 'number' },
        max_price: { type: 'number' },
        sort:      { type: 'string', enum: ['relevance', 'price_asc', 'price_desc', 'rating'] },
        limit:     { type: 'integer', minimum: 1, maximum: 10 },
        include_out_of_stock: { type: 'boolean', description: 'Default false: only products currently in stock are returned. Set true only if the customer asks about unavailable items.' },
      },
    },
  },
  {
    name: 'get_reviews',
    description: 'Read what customers say about one product: rating split and the most helpful approved reviews. Use before recommending a product or when asked about quality, durability or problems. Reviews are customer opinions, not facts about the product.',
    parameters: {
      type: 'object',
      properties: { product_id: { type: 'integer' } },
      required: ['product_id'],
    },
  },
  {
    name: 'get_products',
    description: 'Get full details of up to 4 products by id, including structured specs when available. Use before comparing products or answering detailed questions.',
    parameters: {
      type: 'object',
      properties: { product_ids: { type: 'array', items: { type: 'integer' }, maxItems: 4 } },
      required: ['product_ids'],
    },
  },
  {
    name: 'list_categories',
    description: 'List the store categories that have products.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'show_products',
    description: 'Display products to the customer as clickable cards. Call this with the ids of the products you recommend (max 6).',
    parameters: {
      type: 'object',
      properties: { product_ids: { type: 'array', items: { type: 'integer' }, maxItems: 6 } },
      required: ['product_ids'],
    },
  },
  {
    name: 'view_cart',
    description: "Show what is in the signed-in customer's cart.",
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'add_to_cart',
    description: 'Add a product to the signed-in customer\'s cart. Only when the customer clearly asks to add it.',
    parameters: {
      type: 'object',
      properties: {
        product_id: { type: 'integer' },
        quantity:   { type: 'integer', minimum: 1, maximum: 10 },
      },
      required: ['product_id'],
    },
  },
];

// ── Implementations ───────────────────────────────────────────────────────
// Shoppers and listings use different words for the same thing ("fridge" / "refrigerator"), and plurals.
const SYNONYMS = [
  ['fridge', 'refrigerator', 'refrigerators', 'refrigeration'], ['tv', 'television', 'televisions'],
  ['phone', 'smartphone', 'mobile', 'mobiles'], ['laptop', 'notebook'], ['earphones', 'earbuds', 'headphones'],
  ['ac', 'air conditioner', 'air conditioning'], ['washer', 'washing machine'], ['cooler', 'air cooler'],
];
function variantsOf(word) {
  const w = word.replace(/[^a-z0-9]/g, '');
  const stem = w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w;
  const set = new Set([w, stem]);
  for (const group of SYNONYMS) if (group.includes(w) || group.includes(stem)) group.forEach(g => set.add(g));
  return [...set].filter(Boolean);
}

async function searchProducts(a = {}) {
  const cols = await specCols();
  const run = async (matchAll, useWords = true) => {
    const params = [];
    const add = v => { params.push(v); return `$${params.length}`; };
    const where = [isTrue('p.isactive'), isTrue('p.showpublicly')];

    const words = useWords ? String(a.query || '').toLowerCase().split(/\s+/).filter(w => w.length > 1).slice(0, 5) : [];
    const nameMatches = [];
    const wordConds = words.map(w => {
      const likes = variantsOf(w).map(v => add(`%${v}%`));
      nameMatches.push(`(${likes.map(ph => `p.name ILIKE ${ph}`).join(' OR ')})`);
      return `(${likes.map(ph => `(p.name ILIKE ${ph} OR p.brand ILIKE ${ph} OR p.tags::text ILIKE ${ph}
               OR c.categoryname ILIKE ${ph} OR p.description ILIKE ${ph})`).join(' OR ')})`;
    });
    if (wordConds.length) where.push(`(${wordConds.join(matchAll ? ' AND ' : ' OR ')})`);
    if (a.category)          where.push(`c.categoryname ILIKE ${add(`%${a.category}%`)}`);
    if (a.min_price != null) where.push(`p.price >= ${add(Number(a.min_price))}`);
    if (a.max_price != null) where.push(`p.price <= ${add(Number(a.max_price))}`);
    if (!a.include_out_of_stock) where.push('p.stockquantity > 0');

    const limit = Math.min(Math.max(parseInt(a.limit, 10) || 6, 1), 10);
    // Products whose name matches a keyword rank above description-only matches.
    const nameBoost = nameMatches.length ? `(${nameMatches.join(' OR ')}) DESC, ` : '';
    const { rows } = await pool.query(
      `SELECT ${PRODUCT_COLS}${cols}
       FROM products p LEFT JOIN categories c ON c.categoryid = p.categoryid
       WHERE ${where.join(' AND ')}
       ORDER BY ${nameBoost}${SORTS[a.sort] || SORTS.relevance}
       LIMIT ${limit}`,
      params
    );
    return { rows, multiWord: words.length > 1 };
  };

  let { rows, multiWord } = await run(true);
  let note;
  if (!rows.length && multiWord) ({ rows } = await run(false));   // loosen: any keyword
  if (!rows.length && a.query && a.category) {                    // keywords too narrow: whole category
    ({ rows } = await run(true, false));
    if (rows.length) note = `No exact keyword match; showing ${a.category} products in range instead.`;
  }
  return { count: rows.length, ...(note ? { note } : {}), products: rows.map(r => shape(r)) };
}

async function getProducts(ids) {
  const list = (Array.isArray(ids) ? ids : []).map(Number).filter(Number.isInteger).slice(0, 6);
  if (!list.length) return [];
  const { rows } = await pool.query(
    `SELECT ${PRODUCT_COLS}, p.weight, p.dimensions, p.tags${await specCols()}
     FROM products p LEFT JOIN categories c ON c.categoryid = p.categoryid
     WHERE p.productid = ANY($1::int[]) AND ${isTrue('p.isactive')}`,
    [list]
  );
  return rows;
}

async function getReviews(productId) {
  const id = Number(productId);
  if (!Number.isInteger(id)) return { error: 'Invalid product' };
  const { rows: [p] } = await pool.query(`SELECT name, averagerating, reviewscount FROM products WHERE productid = $1 AND ${isTrue('isactive')}`, [id]);
  if (!p) return { error: 'Product not found' };
  const { rows: dist } = await pool.query(
    `SELECT rating, COUNT(*)::int AS n FROM reviews WHERE productid = $1 AND COALESCE(moderationstatus,'approved') = 'approved' GROUP BY rating ORDER BY rating DESC`, [id]);
  const { rows: top } = await pool.query(
    `SELECT rating, comment, COALESCE(verifiedpurchase,false) AS verified FROM reviews
      WHERE productid = $1 AND COALESCE(moderationstatus,'approved') = 'approved' AND comment IS NOT NULL AND length(trim(comment)) > 0
      ORDER BY COALESCE(helpfulvotes,0) DESC, reviewdate DESC NULLS LAST LIMIT 5`, [id]);
  return {
    product: p.name, averageRating: num(p.averagerating), totalReviews: num(p.reviewscount),
    ratingSplit: Object.fromEntries(dist.map(d => [`${d.rating}_star`, d.n])),
    topReviews: top.map(r => ({ rating: r.rating, verifiedPurchase: r.verified, text: String(r.comment).slice(0, 220) })),
    ...(top.length ? {} : { note: 'No written reviews yet.' }),
  };
}

async function listCategories() {
  const { rows } = await pool.query(
    `SELECT c.categoryname, COUNT(p.productid)::int AS products
     FROM categories c JOIN products p ON p.categoryid = c.categoryid AND ${isTrue('p.isactive')} AND ${isTrue('p.showpublicly')}
     GROUP BY c.categoryname ORDER BY c.categoryname`
  );
  return rows.map(r => ({ name: r.categoryname, products: r.products }));
}

async function viewCart(userId) {
  const { rows } = await pool.query(
    `SELECT ci.productid, ci.quantity, p.name, p.price
     FROM cartitems ci
     JOIN carts c    ON c.cartid = ci.cartid
     JOIN products p ON p.productid = ci.productid
     WHERE c.customerid = $1`,
    [userId]
  );
  const items = rows.map(r => ({ id: r.productid, name: r.name, quantity: r.quantity, price: num(r.price) }));
  return { items, total: items.reduce((s, i) => s + i.price * i.quantity, 0) };
}

async function addToCart(userId, productId, quantity = 1) {
  const qty = Math.min(Math.max(parseInt(quantity, 10) || 1, 1), 10);
  const { rows: [prod] } = await pool.query(
    `SELECT productid, name, price, stockquantity FROM products WHERE productid = $1 AND ${isTrue('isactive')}`,
    [Number(productId)]
  );
  if (!prod) return { ok: false, error: 'Product not found or unavailable' };

  let { rows: [cart] } = await pool.query('SELECT cartid FROM carts WHERE customerid = $1', [userId]);
  if (!cart) ({ rows: [cart] } = await pool.query('INSERT INTO carts (customerid) VALUES ($1) RETURNING cartid', [userId]));

  const { rows: [existing] } = await pool.query(
    'SELECT cartitemid, quantity FROM cartitems WHERE cartid = $1 AND productid = $2',
    [cart.cartid, prod.productid]
  );
  const newQty = (existing ? Number(existing.quantity) : 0) + qty;
  if (newQty > Number(prod.stockquantity)) {
    return { ok: false, error: `Only ${prod.stockquantity} in stock` };
  }
  if (existing) {
    await pool.query('UPDATE cartitems SET quantity = $1 WHERE cartitemid = $2', [newQty, existing.cartitemid]);
  } else {
    await pool.query(
      'INSERT INTO cartitems (cartid, productid, quantity, price) VALUES ($1, $2, $3, $4)',
      [cart.cartid, prod.productid, qty, prod.price]
    );
  }
  pool.query(
    "INSERT INTO product_events (productid, customerid, eventtype) VALUES ($1, $2, 'cart')",
    [prod.productid, userId]
  ).catch(() => {});   // recommendations only; ignore if Phase 2 table is missing
  return { ok: true, product: prod.name, quantityInCart: newQty };
}

// ── Runner used by the assistant: returns a JSON string for the model ─────
function createToolRunner({ userId }) {
  const state = { shown: [], cartChanged: false };

  async function run(name, input = {}) {
    try {
      switch (name) {
        case 'search_products':
          return JSON.stringify(await searchProducts(input));
        case 'get_products':
          return JSON.stringify((await getProducts(input.product_ids)).map(r => shape(r, true)));
        case 'get_reviews':
          return JSON.stringify(await getReviews(input.product_id));
        case 'list_categories':
          return JSON.stringify(await listCategories());
        case 'show_products': {
          const rows = await getProducts(input.product_ids);
          state.shown = rows.map(r => shape(r));
          return JSON.stringify({ shown: state.shown.map(p => p.id) });
        }
        case 'view_cart':
          if (!userId) return JSON.stringify({ error: 'Customer is not signed in' });
          return JSON.stringify(await viewCart(userId));
        case 'add_to_cart': {
          if (!userId) return JSON.stringify({ error: 'Customer is not signed in' });
          const r = await addToCart(userId, input.product_id, input.quantity);
          if (r.ok) state.cartChanged = true;
          return JSON.stringify(r);
        }
        default:
          return JSON.stringify({ error: `Unknown tool ${name}` });
      }
    } catch (e) {
      console.error(`[AI tool] ${name} failed:`, e.message);
      return JSON.stringify({ error: 'This action failed. Tell the customer to try again.' });
    }
  }

  return { run, state };
}

module.exports = { TOOLS, createToolRunner };
