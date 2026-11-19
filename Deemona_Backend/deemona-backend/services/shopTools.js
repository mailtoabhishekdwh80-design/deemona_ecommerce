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

// Payment methods the checkout card offers (the same four as the Checkout page).
const PAY_METHODS = ['upi', 'credit_card', 'net_banking', 'cod'];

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
  {
    name: 'update_cart_item',
    description: 'Set the exact quantity of a product that is already in the signed-in customer\'s cart. Only when the customer asks to change a quantity.',
    parameters: {
      type: 'object',
      properties: {
        product_id: { type: 'integer' },
        quantity:   { type: 'integer', minimum: 1, maximum: 10 },
      },
      required: ['product_id', 'quantity'],
    },
  },
  {
    name: 'remove_from_cart',
    description: 'Remove a product from the signed-in customer\'s cart. Only when the customer asks to remove it.',
    parameters: {
      type: 'object',
      properties: { product_id: { type: 'integer' } },
      required: ['product_id'],
    },
  },
  {
    name: 'get_addresses',
    description: "List the signed-in customer's saved delivery addresses (the phone number is partly hidden).",
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'show_signin',
    description: 'Show the sign-in form inside the chat. Call it when the customer wants to sign in or log in, or when an action needs a signed-in customer. The customer types their email and password into the form, never into the chat: never ask for a password, one-time code or email address in your reply.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'sign_out',
    description: 'Sign the customer out of Deemona. Only when the customer clearly asks to sign out or log out.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'start_checkout',
    description: 'Open the checkout card in the chat for the signed-in customer. The card shows the cart, delivery address, payment method and total, and the customer taps "Place order" themselves: you cannot place an order or take payment. Optionally pre-select a saved address (address_id from get_addresses) and a payment method the customer asked for.',
    parameters: {
      type: 'object',
      properties: {
        address_id:     { type: 'integer', description: 'A saved address id from get_addresses' },
        payment_method: { type: 'string', enum: PAY_METHODS, description: 'upi, credit_card, net_banking or cod' },
      },
    },
  },
  {
    name: 'my_orders',
    description: "List the signed-in customer's most recent orders with their status. Read-only.",
    parameters: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: 10 } } },
  },
  {
    name: 'track_order',
    description: "Get the status, payment status and shipment tracking of one of the signed-in customer's orders. Read-only.",
    parameters: {
      type: 'object',
      properties: { order_id: { type: 'integer' } },
      required: ['order_id'],
    },
  },
];

const support = require('./supportTools');
TOOLS.push(...support.TOOLS);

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

async function cartRow(userId, productId) {
  const { rows: [r] } = await pool.query(
    `SELECT ci.cartitemid, ci.quantity, p.productid, p.name, p.stockquantity
     FROM cartitems ci JOIN carts c ON c.cartid = ci.cartid JOIN products p ON p.productid = ci.productid
     WHERE c.customerid = $1 AND ci.productid = $2`,
    [userId, Number(productId)]
  );
  return r;
}

async function updateCartItem(userId, productId, quantity) {
  const qty = Math.min(Math.max(parseInt(quantity, 10) || 0, 1), 10);
  const row = await cartRow(userId, productId);
  if (!row) return { ok: false, error: 'That product is not in the cart' };
  if (qty > Number(row.stockquantity)) return { ok: false, error: `Only ${row.stockquantity} in stock` };
  await pool.query('UPDATE cartitems SET quantity = $1 WHERE cartitemid = $2', [qty, row.cartitemid]);
  return { ok: true, product: row.name, quantityInCart: qty };
}

async function removeFromCart(userId, productId) {
  const row = await cartRow(userId, productId);
  if (!row) return { ok: false, error: 'That product is not in the cart' };
  await pool.query('DELETE FROM cartitems WHERE cartitemid = $1', [row.cartitemid]);
  return { ok: true, removed: row.name };
}

const maskPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.length > 4 ? `${'•'.repeat(d.length - 4)}${d.slice(-4)}` : null; };

async function getAddresses(userId) {
  const { rows } = await pool.query(
    'SELECT addressid, fullname, phone, line1, line2, city, state, pincode, isdefault FROM customeraddresses WHERE customerid = $1 ORDER BY isdefault DESC, createdat DESC LIMIT 10',
    [userId]
  );
  return rows.map(a => ({
    id: a.addressid, name: a.fullname, phone: maskPhone(a.phone),
    address: [a.line1, a.line2].filter(Boolean).join(', '), city: a.city, state: a.state, pinCode: a.pincode,
    isDefault: Boolean(a.isdefault),
  }));
}

// Price estimate shown on the checkout card. It mirrors POST /orders in routes/commerce.js (18% GST, 5% on Food & Grocery,
// 0% on Books; standard delivery free from ₹499, else ₹49). A test places a real order and compares, so drift is caught.
const GST_RATES = { 'Books': 0, 'Food & Grocery': 0.05 };
const round2 = n => Math.round(n * 100) / 100;
function quote(lines) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const tax = round2(lines.reduce((s, l) => s + l.price * l.quantity * (GST_RATES[l.category] ?? 0.18), 0));
  const shipping = subtotal >= 499 ? 0 : 49;
  return { subtotal: round2(subtotal), tax, shipping, total: round2(subtotal + tax + shipping) };
}

async function startCheckout(userId, { address_id, payment_method } = {}) {
  const { rows } = await pool.query(
    `SELECT ci.productid, ci.quantity, p.name, p.price, p.stockquantity, c2.categoryname
     FROM cartitems ci JOIN carts c ON c.cartid = ci.cartid
     JOIN products p ON p.productid = ci.productid AND ${isTrue('p.isactive')}
     LEFT JOIN categories c2 ON c2.categoryid = p.categoryid
     WHERE c.customerid = $1 ORDER BY ci.cartitemid`,
    [userId]
  );
  if (!rows.length) return { ok: false, error: 'The cart is empty. Add a product first.' };
  const problems = rows.filter(r => Number(r.quantity) > Number(r.stockquantity))
    .map(r => `${r.name}: only ${r.stockquantity} in stock (cart has ${r.quantity})`);
  if (problems.length) return { ok: false, error: 'Some items are not available in the quantity in the cart.', problems };

  const lines = rows.map(r => ({ id: r.productid, name: r.name, quantity: Number(r.quantity), price: num(r.price), category: r.categoryname }));
  const addresses = await getAddresses(userId);
  let addr = null;
  if (address_id != null) {
    addr = addresses.find(a => a.id === Number(address_id));
    if (!addr) return { ok: false, error: 'That address is not one of the customer\'s saved addresses' };
  } else addr = addresses.find(a => a.isDefault) || addresses[0] || null;
  const pay = PAY_METHODS.includes(payment_method) ? payment_method : null;
  return {
    ok: true,
    items: lines.map(l => ({ id: l.id, name: l.name, quantity: l.quantity, price: l.price })),
    estimate: quote(lines),
    deliveryAddress: addr,
    savedAddresses: addresses.length,
    paymentMethod: pay,
    note: 'The checkout card is now open. The customer chooses or confirms the address and payment method on it and taps "Place order". You cannot place the order.',
    _action: { type: 'checkout', addressId: addr ? addr.id : null, paymentMethod: pay },
  };
}

async function myOrders(userId, limit = 5) {
  const n = Math.min(Math.max(parseInt(limit, 10) || 5, 1), 10);
  const { rows } = await pool.query(
    `SELECT o.orderid, o.status, o.paymentstatus, o.totalamount, o.orderdate, o.paymentmethod,
            (SELECT COUNT(*)::int FROM orderitems WHERE orderid = o.orderid) AS items,
            (SELECT p.name FROM orderitems oi JOIN products p ON p.productid = oi.productid WHERE oi.orderid = o.orderid ORDER BY oi.orderitemid LIMIT 1) AS firstitem
     FROM orders o WHERE o.customerid = $1 ORDER BY o.orderid DESC LIMIT ${n}`,
    [userId]
  );
  return {
    orders: rows.map(o => ({
      id: o.orderid, status: o.status, paymentStatus: o.paymentstatus, total: num(o.totalamount),
      placedOn: o.orderdate ? new Date(o.orderdate).toISOString().slice(0, 10) : null,
      items: o.items, firstItem: o.firstitem,
    })),
    ...(rows.length ? {} : { note: 'No orders yet.' }),
  };
}

async function trackOrder(userId, orderId) {
  const id = Number(orderId);
  if (!Number.isInteger(id)) return { error: 'Invalid order' };
  const { rows: [o] } = await pool.query(
    `SELECT o.orderid, o.status, o.paymentstatus, o.paymentmethod, o.totalamount, o.orderdate,
            s.shippingstatus, s.trackingnumber, s.carrier, s.estimateddeliverydate, s.actualdeliverydate
     FROM orders o LEFT JOIN shipping s ON s.orderid = o.orderid
     WHERE o.orderid = $1 AND o.customerid = $2`,
    [id, userId]
  );
  if (!o) return { error: 'That order was not found on this customer\'s account' };
  const day = d => (d ? new Date(d).toISOString().slice(0, 10) : null);
  const refundRows = await pool.query(
    'SELECT amount, status, requestedat, processedat FROM refunds WHERE orderid = $1 ORDER BY refundid DESC LIMIT 5', [id]
  ).then(r => r.rows).catch(() => []);   // the refunds table exists after migration 9n
  return {
    refunds: refundRows.map(r => ({ amount: num(r.amount), status: r.status, requestedOn: day(r.requestedat), completedOn: day(r.processedat) })),
    id: o.orderid, status: o.status, paymentStatus: o.paymentstatus, paymentMethod: o.paymentmethod,
    total: num(o.totalamount), placedOn: day(o.orderdate),
    shipment: {
      status: o.shippingstatus || null, carrier: o.carrier || null, trackingNumber: o.trackingnumber || null,
      estimatedDelivery: day(o.estimateddeliverydate), deliveredOn: day(o.actualdeliverydate),
    },
  };
}

// ── Runner used by the assistant: returns a JSON string for the model ─────
function createToolRunner({ userId }) {
  // actions are things only the browser can do (show the sign-in form, sign out, open the checkout card)
  const state = { shown: [], cartChanged: false, actions: [], tickets: [] };
  const needSignIn = () => JSON.stringify({ error: 'Customer is not signed in. Call show_signin so they can sign in.' });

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
          if (!userId) return needSignIn();
          return JSON.stringify(await viewCart(userId));
        case 'add_to_cart': {
          if (!userId) return needSignIn();
          const r = await addToCart(userId, input.product_id, input.quantity);
          if (r.ok) state.cartChanged = true;
          return JSON.stringify(r);
        }
        case 'update_cart_item': {
          if (!userId) return needSignIn();
          const r = await updateCartItem(userId, input.product_id, input.quantity);
          if (r.ok) state.cartChanged = true;
          return JSON.stringify(r);
        }
        case 'remove_from_cart': {
          if (!userId) return needSignIn();
          const r = await removeFromCart(userId, input.product_id);
          if (r.ok) state.cartChanged = true;
          return JSON.stringify(r);
        }
        case 'get_addresses':
          if (!userId) return needSignIn();
          return JSON.stringify(await getAddresses(userId));
        case 'show_signin':
          if (userId) return JSON.stringify({ alreadySignedIn: true });
          if (!state.actions.some(a => a.type === 'signin')) state.actions.push({ type: 'signin' });
          return JSON.stringify({ ok: true, note: 'The sign-in form is now shown in the chat. Tell the customer to use it. When they have signed in they will message you.' });
        case 'sign_out':
          if (!userId) return JSON.stringify({ ok: true, note: 'The customer was not signed in.' });
          if (!state.actions.some(a => a.type === 'signout')) state.actions.push({ type: 'signout' });
          return JSON.stringify({ ok: true, note: 'The customer will be signed out as soon as you reply.' });
        case 'start_checkout': {
          if (!userId) return needSignIn();
          const { _action, ...r } = await startCheckout(userId, input);
          if (r.ok) state.actions.push(_action);
          return JSON.stringify(r);
        }
        case 'my_orders':
          if (!userId) return needSignIn();
          return JSON.stringify(await myOrders(userId, input.limit));
        case 'track_order':
          if (!userId) return needSignIn();
          return JSON.stringify(await trackOrder(userId, input.order_id));
        default: {
          const r = await support.run(name, input, { userId, state });
          return r !== undefined ? r : JSON.stringify({ error: `Unknown tool ${name}` });
        }
      }
    } catch (e) {
      console.error(`[AI tool] ${name} failed:`, e.message);
      return JSON.stringify({ error: 'This action failed. Tell the customer to try again.' });
    }
  }

  return { run, state };
}

// Same numbers the start_checkout tool gives the model, for the checkout card (no model involved).
const checkoutSummary = userId => startCheckout(userId);

module.exports = { TOOLS, createToolRunner, PAY_METHODS, checkoutSummary };
