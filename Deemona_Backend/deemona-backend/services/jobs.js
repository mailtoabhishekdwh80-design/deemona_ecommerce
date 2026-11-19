// services/jobs.js — Scheduled Cron Jobs (PostgreSQL)
//
// This file was originally written for MySQL and never fully ported when the
// database moved to PostgreSQL — it used `?` placeholders, MySQL-only date
// functions (DATE_SUB/MONTH/DAY/YEAR/CURDATE/DATEDIFF/IFNULL) and a MySQL-style
// multi-table UPDATE...JOIN, none of which Postgres understands. Job 1 (every
// 5 minutes) was the one visibly failing in the logs; jobs 2-7 run only once a
// day so the same class of bug likely went unnoticed there too. Every query
// below has been rewritten to valid PostgreSQL syntax.
//
// Table/column names are kept as the original lowercase-folded identifiers
// (e.g. OrderID → orderid) since Postgres folds unquoted identifiers to
// lowercase automatically, matching the rest of the schema. If a job below
// logs a "relation ... does not exist" or "column ... does not exist" error
// after this fix, that means the table/column itself hasn't been created yet
// in this database (a schema gap, not a syntax bug) — note which job and
// bring that back for a follow-up fix.
'use strict';
const cron = require('node-cron');
const { query, isTrue } = require('./sql');
const email = require('./email');
const monitor = require('./monitor');

// ── 1. Auto-cancel unpaid orders after 30 min ───────────────────
cron.schedule('*/5 * * * *', async () => {
  try {
    const rows = await query(
      `SELECT o.orderid, o.customerid, o.totalamount, c.email, c.firstname
       FROM orders o
       INNER JOIN customers c ON c.customerid = o.customerid
       INNER JOIN payments p ON p.orderid = o.orderid
       WHERE o.status = 'pending' AND p.paymentmethod != 'cod'
         AND p.paymentstatus = 'pending' AND o.orderdate < NOW() - INTERVAL '30 minutes'`
    );
    for (const order of rows) {
      await query("UPDATE orders SET status='cancelled', updatedat=NOW() WHERE orderid=$1", [order.orderid]);
      await query(
        `INSERT INTO orderstatushistory (orderid, fromstatus, tostatus, changedby, note, changedat)
         VALUES ($1,'pending','cancelled','system','Auto-cancelled: payment timeout',NOW())`,
        [order.orderid]
      );
      // Restore stock
      const items = await query('SELECT productid, quantity FROM orderitems WHERE orderid=$1', [order.orderid]);
      for (const item of items) {
        await query('UPDATE products SET stockquantity = stockquantity + $1 WHERE productid=$2', [item.quantity, item.productid]);
      }
      email.sendOrderCancelled(
        { OrderID: order.orderid, TotalAmount: order.totalamount },
        { Email: order.email, FirstName: order.firstname },
        'Payment timeout'
      ).catch(() => {});
    }
    if (rows.length > 0) console.log(`[CRON] Auto-cancelled ${rows.length} unpaid orders`);
    monitor.jobDone('auto-cancel');
  } catch (e) { console.error('[CRON] auto-cancel error:', e.message); monitor.jobDone('auto-cancel', e); }
});

// ── 2. Abandoned cart emails (6h) ────────────────────────────────
cron.schedule('0 */6 * * *', async () => {
  try {
    const rows = await query(
      `SELECT c.cartid, c.customerid, cu.email, cu.firstname, COUNT(ci.cartitemid) AS itemcount
       FROM carts c
       INNER JOIN customers cu ON cu.customerid = c.customerid
       INNER JOIN cartitems ci ON ci.cartid = c.cartid
       WHERE c.updatedat < NOW() - INTERVAL '6 hours' AND c.abandonedemailsent IS NULL
       GROUP BY c.cartid, c.customerid, cu.email, cu.firstname
       HAVING COUNT(ci.cartitemid) > 0`
    );
    for (const cart of rows) {
      await email.sendAbandonedCart({ Email: cart.email, FirstName: cart.firstname }, []).catch(() => {});
      await query('UPDATE carts SET abandonedemailsent = NOW() WHERE cartid = $1', [cart.cartid]);
    }
    if (rows.length > 0) console.log(`[CRON] Sent ${rows.length} abandoned cart emails`);
    monitor.jobDone('abandoned cart');
  } catch (e) { console.error('[CRON] abandoned cart error:', e.message); monitor.jobDone('abandoned cart', e); }
});

// ── 3. Low stock alerts (8AM daily) ──────────────────────────────
cron.schedule('0 8 * * *', async () => {
  try {
    const rows = await query(
      `SELECT p.productid, p.name, p.sku, p.stockquantity, p.reorderlevel, c.categoryname
       FROM products p LEFT JOIN categories c ON c.categoryid = p.categoryid
       WHERE ${isTrue('p.isactive')} AND p.stockquantity <= p.reorderlevel
       ORDER BY p.stockquantity ASC`
    );
    if (rows.length > 0) {
      await email.sendLowStockAlert(rows).catch(() => {});
      console.log(`[CRON] Low stock alert: ${rows.length} products`);
    }
    monitor.jobDone('low stock');
  } catch (e) { console.error('[CRON] low stock error:', e.message); monitor.jobDone('low stock', e); }
});

// ── 4. Birthday loyalty points (9AM daily) ───────────────────────
cron.schedule('0 9 * * *', async () => {
  try {
    const today = new Date();
    const m = today.getMonth() + 1;
    const d = today.getDate();
    const rows = await query(
      `SELECT customerid, firstname, email FROM customers
       WHERE accountstatus = 'active' AND dateofbirth IS NOT NULL
         AND EXTRACT(MONTH FROM dateofbirth) = $1 AND EXTRACT(DAY FROM dateofbirth) = $2
         AND (birthdaypointslastgiven IS NULL OR EXTRACT(YEAR FROM birthdaypointslastgiven) < EXTRACT(YEAR FROM NOW()))`,
      [m, d]
    );
    for (const c of rows) {
      await query(
        'UPDATE customers SET loyaltypoints = loyaltypoints + 250, birthdaypointslastgiven = CURRENT_DATE WHERE customerid = $1',
        [c.customerid]
      );
    }
    if (rows.length > 0) console.log(`[CRON] Birthday points awarded to ${rows.length} customers`);
    monitor.jobDone('birthday');
  } catch (e) { console.error('[CRON] birthday error:', e.message); monitor.jobDone('birthday', e); }
});

// ── 5. Loyalty tier sync (2AM daily) ─────────────────────────────
cron.schedule('0 2 * * *', async () => {
  try {
    const rows = await query(`
      UPDATE customers c SET loyaltytier = CASE
          WHEN s.total >= 100000 THEN 'Platinum'
          WHEN s.total >= 50000  THEN 'Gold'
          WHEN s.total >= 10000  THEN 'Silver'
          ELSE 'Bronze'
        END
      FROM (
        SELECT cu.customerid, COALESCE(SUM(o.totalamount), 0) AS total
        FROM customers cu
        LEFT JOIN orders o ON o.customerid = cu.customerid AND o.status NOT IN ('cancelled','refunded')
        GROUP BY cu.customerid
      ) s
      WHERE s.customerid = c.customerid AND c.accountstatus = 'active'
      RETURNING c.customerid
    `);
    console.log(`[CRON] Loyalty tiers synced (${rows.length} customers)`);
    monitor.jobDone('tier sync');
  } catch (e) { console.error('[CRON] tier sync error:', e.message); monitor.jobDone('tier sync', e); }
});

// ── 6. Token denylist cleanup (3AM daily) ────────────────────────
cron.schedule('0 3 * * *', async () => {
  try {
    const r1 = await query('DELETE FROM tokendenylist WHERE expiresat < NOW() RETURNING 1');
    const r2 = await query("DELETE FROM refreshtokens WHERE expiresat < NOW() OR isrevoked = true RETURNING 1");
    console.log(`[CRON] Cleaned ${r1.length} denied tokens, ${r2.length} refresh tokens`);
    monitor.jobDone('token cleanup');
  } catch (e) { console.error('[CRON] token cleanup error:', e.message); monitor.jobDone('token cleanup', e); }
});

// ── 7. SLA breach check (10AM daily) ─────────────────────────────
cron.schedule('0 10 * * *', async () => {
  try {
    const rows = await query(
      `SELECT s.shippingid, o.orderid, o.totalamount,
              CONCAT(c.firstname,' ',c.lastname) AS customername,
              (CURRENT_DATE - s.estimateddeliverydate::date) AS daysoverdue
       FROM shipping s
       INNER JOIN orders o ON o.orderid = s.orderid
       INNER JOIN customers c ON c.customerid = o.customerid
       WHERE s.shippingstatus NOT IN ('delivered','returned') AND s.estimateddeliverydate < NOW()`
    );
    if (rows.length > 0) console.log(`[CRON] SLA breaches: ${rows.length} orders overdue`);
    monitor.jobDone('SLA check');
  } catch (e) { console.error('[CRON] SLA check error:', e.message); monitor.jobDone('SLA check', e); }
});

// ── 8. Critical-alarm emails (every 15 minutes) ──────────────────
cron.schedule('*/15 * * * *', async () => {
  try { await monitor.evaluateAndAlert(); monitor.jobDone('monitor alerts'); }
  catch (e) { console.error('[CRON] monitor alerts error:', e.message); monitor.jobDone('monitor alerts', e); }
});

// ── 9. Prune old error and webhook logs (4AM daily) ──────────────
cron.schedule('0 4 * * *', async () => {
  try { await monitor.cleanup(); monitor.jobDone('monitor cleanup'); }
  catch (e) { console.error('[CRON] monitor cleanup error:', e.message); monitor.jobDone('monitor cleanup', e); }
});

const start = () => console.log('✅  Cron jobs started (12 schedules active)');
// ── 10. Check unfinished refunds with the gateway (every 30 minutes) ──
cron.schedule('*/30 * * * *', async () => {
  try { const r = await require('./adminAuto').syncRefunds(); if (r.checked) console.log('[CRON] refund sync:', JSON.stringify(r)); monitor.jobDone('refund sync'); }
  catch (e) { console.error('[CRON] refund sync error:', e.message); monitor.jobDone('refund sync', e); }
});

// ── 11. Close quiet support tickets (5AM daily) ──
cron.schedule('0 5 * * *', async () => {
  try { const r = await require('./adminAuto').closeStaleTickets(); if (r.closed || r.resolved) console.log('[CRON] ticket tidy:', JSON.stringify(r)); monitor.jobDone('ticket tidy'); }
  catch (e) { console.error('[CRON] ticket tidy error:', e.message); monitor.jobDone('ticket tidy', e); }
});

// ── 12. Morning summary email (8:30AM India time daily; the server clock is UTC, so 03:00 UTC) ──
cron.schedule('0 3 * * *', async () => {
  try { await require('./adminAuto').sendDigest(); monitor.jobDone('daily digest'); }
  catch (e) { console.error('[CRON] daily digest error:', e.message); monitor.jobDone('daily digest', e); }
});

module.exports = { start };
