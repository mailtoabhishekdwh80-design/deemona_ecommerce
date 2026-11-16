// services/reco.js — Personalised recommendations from views, cart adds and orders.
'use strict';
const { query, isTrue } = require('./sql');

const COLS = `p.productid, p.name, p.brand, p.price, p.mrp, p.averagerating, p.reviewscount,
  p.stockquantity, p.imageurls, c.categoryname`;
const JOIN_CAT = 'LEFT JOIN categories c ON c.categoryid = p.categoryid';
const ACTIVE = `${isTrue('p.isactive')} AND ${isTrue('p.showpublicly')}`;
const EVENTS = ['view', 'cart', 'purchase'];

const clampLimit = (n, def = 12, max = 24) => Math.min(Math.max(parseInt(n, 10) || def, 1), max);
const ids = rows => rows.map(r => r.productid);

// Record an event. Repeat views of the same product within 30 minutes are skipped.
async function track({ userId, sid, productId, event }) {
  const pid = parseInt(productId, 10);
  if (!Number.isInteger(pid) || !EVENTS.includes(event) || (!userId && !sid)) return false;
  await query(
    `INSERT INTO product_events (productid, customerid, sessionid, eventtype)
     SELECT $1::int, $2::int, $3::varchar, $4::varchar
     WHERE EXISTS (SELECT 1 FROM products WHERE productid = $1::int)
       AND ($4::varchar <> 'view' OR NOT EXISTS (
         SELECT 1 FROM product_events
         WHERE productid = $1::int AND eventtype = 'view'
           AND createdat > NOW() - INTERVAL '30 minutes'
           AND (customerid = $2::int OR sessionid = $3::varchar)))`,
    [pid, userId || null, sid || null, event]
  );
  return true;
}

// When a guest signs in, attach their anonymous history to the account.
async function claimSession({ userId, sid }) {
  if (!userId || !sid) return;
  await query(
    'UPDATE product_events SET customerid = $1::int WHERE sessionid = $2::varchar AND customerid IS NULL',
    [userId, sid]
  );
}

async function popular(limit, exclude = []) {
  return query(
    `SELECT ${COLS} FROM products p ${JOIN_CAT}
     WHERE ${ACTIVE} AND NOT (p.productid = ANY($1::int[]))
     ORDER BY COALESCE(p.viewscount, 0) DESC, p.averagerating DESC NULLS LAST, p.reviewscount DESC NULLS LAST
     LIMIT $2::int`,
    [exclude, limit]
  );
}

async function recentlyViewed({ userId, sid, limit }) {
  if (!userId && !sid) return [];
  return query(
    `SELECT ${COLS}
     FROM (SELECT productid, MAX(createdat) AS last
           FROM product_events
           WHERE eventtype = 'view' AND (customerid = $1::int OR sessionid = $2::varchar)
           GROUP BY productid) r
     JOIN products p ON p.productid = r.productid ${JOIN_CAT}
     WHERE ${ACTIVE}
     ORDER BY r.last DESC
     LIMIT $3::int`,
    [userId || null, sid || null, clampLimit(limit)]
  );
}

// Categories weighted by activity (purchase 5, cart 3, view 1), best-rated
// products interleaved across the top 5 categories; already-bought items excluded.
async function forYou({ userId, sid, limit }) {
  const n = clampLimit(limit);
  let rows = [];
  if (userId || sid) {
    rows = await query(
      `WITH me AS (
         SELECT productid, eventtype FROM product_events
         WHERE (customerid = $1::int OR sessionid = $2::varchar)
           AND createdat > NOW() - INTERVAL '60 days'
         UNION ALL
         SELECT oi.productid, 'purchase' FROM orderitems oi
         JOIN orders o ON o.orderid = oi.orderid
         WHERE o.customerid = $1::int
       ),
       w AS (
         SELECT p.categoryid,
                SUM(CASE me.eventtype WHEN 'purchase' THEN 5 WHEN 'cart' THEN 3 ELSE 1 END) AS weight
         FROM me JOIN products p ON p.productid = me.productid
         GROUP BY p.categoryid ORDER BY weight DESC LIMIT 5
       ),
       ranked AS (
         SELECT p.productid, w.weight,
                ROW_NUMBER() OVER (PARTITION BY p.categoryid
                  ORDER BY p.averagerating DESC NULLS LAST, p.reviewscount DESC NULLS LAST) AS rn
         FROM products p JOIN w ON w.categoryid = p.categoryid
         WHERE ${ACTIVE}
           AND p.productid NOT IN (SELECT productid FROM me WHERE eventtype = 'purchase')
       )
       SELECT ${COLS} FROM ranked r
       JOIN products p ON p.productid = r.productid ${JOIN_CAT}
       ORDER BY r.rn, r.weight DESC
       LIMIT $3::int`,
      [userId || null, sid || null, n]
    );
  }
  if (rows.length < n) rows = rows.concat(await popular(n - rows.length, ids(rows)));
  return rows;
}

async function similar(productId, limit) {
  const n = clampLimit(limit, 12);
  return query(
    `SELECT ${COLS}
     FROM products p ${JOIN_CAT},
          (SELECT categoryid, price FROM products WHERE productid = $1::int) t
     WHERE p.categoryid = t.categoryid AND p.productid <> $1::int AND ${ACTIVE}
     ORDER BY ABS(p.price - t.price) / NULLIF(t.price, 0) ASC NULLS LAST,
              p.averagerating DESC NULLS LAST
     LIMIT $2::int`,
    [parseInt(productId, 10), n]
  );
}

// Bought together in the same order (weight 3) or viewed in the same session (weight 1).
async function alsoBought(productId, limit) {
  const pid = parseInt(productId, 10);
  const n = clampLimit(limit, 12);
  let rows = await query(
    `WITH co AS (
       SELECT oi2.productid, COUNT(DISTINCT oi2.orderid) * 3 AS score
       FROM orderitems oi1
       JOIN orderitems oi2 ON oi2.orderid = oi1.orderid AND oi2.productid <> oi1.productid
       WHERE oi1.productid = $1::int
       GROUP BY oi2.productid
       UNION ALL
       SELECT e2.productid, COUNT(DISTINCT e2.sessionid) AS score
       FROM product_events e1
       JOIN product_events e2 ON e2.sessionid = e1.sessionid AND e2.productid <> e1.productid
       WHERE e1.productid = $1::int AND e1.sessionid IS NOT NULL
         AND e1.createdat > NOW() - INTERVAL '90 days'
       GROUP BY e2.productid
     ),
     s AS (SELECT productid, SUM(score) AS score FROM co GROUP BY productid)
     SELECT ${COLS} FROM s
     JOIN products p ON p.productid = s.productid ${JOIN_CAT}
     WHERE ${ACTIVE}
     ORDER BY s.score DESC
     LIMIT $2::int`,
    [pid, n]
  );
  if (rows.length < n) {
    const have = new Set([pid, ...ids(rows)]);
    rows = rows.concat((await similar(pid, n + 1)).filter(r => !have.has(r.productid)).slice(0, n - rows.length));
  }
  return rows;
}

module.exports = { track, claimSession, recentlyViewed, forYou, similar, alsoBought, popular };
