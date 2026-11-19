// routes/commerce.js  — Cart + Orders + Shipping (PostgreSQL - FOR UPDATE FIX)
'use strict';
const router = require('express').Router();
const { body, param } = require('express-validator');
const pool   = require('../config/db');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');
const refunds = require('../services/refunds');

// ══ ORDER CANCELLATION (shared by the customer and admin routes) ═══════════
// One transaction: lock the order, check it may still be cancelled, mark it and its open lines cancelled,
// give the stock back (only for orders that had not shipped yet), and write the status history.
// Locking the order row makes a double click or two admins cancelling at once release the stock only once.
const PRE_SHIPMENT = ['pending', 'confirmed', 'processing', 'on_hold'];
async function cancelOrder({ orderId, customerId = null, allowed, actor, note }) {
  const conn = await pool.getConnection();
  const c = conn.getClient();
  const run = async (sql, params = []) => (await c.query(sql, params)).rows;
  try {
    await c.query('BEGIN');
    await c.query("SET LOCAL lock_timeout = '8s'");
    const [o] = await run(`SELECT status FROM orders WHERE orderid=$1 ${customerId ? 'AND customerid=$2' : ''} FOR UPDATE`, customerId ? [orderId, customerId] : [orderId]);
    if (!o) { await c.query('ROLLBACK'); return { error: 'Order not found', code: 404 }; }
    if (o.status === 'cancelled') { await c.query('ROLLBACK'); return { already: true }; }
    if (!allowed.includes(o.status)) { await c.query('ROLLBACK'); return { error: `An order that is ${o.status} cannot be cancelled here`, code: 409, status: o.status }; }

    const restock = PRE_SHIPMENT.includes(o.status);
    const lines = await run(`SELECT productid, quantity FROM orderitems WHERE orderid=$1 AND COALESCE(fulfillmentstatus,'') NOT IN ('cancelled','returned') FOR UPDATE`, [orderId]);
    await run(`UPDATE orders SET status='cancelled', updatedat=NOW(), notes=COALESCE(notes,'')||' | Cancelled: '||$2 WHERE orderid=$1`, [orderId, note || 'No reason given']);
    await run(`UPDATE orderitems SET fulfillmentstatus='cancelled' WHERE orderid=$1 AND COALESCE(fulfillmentstatus,'') NOT IN ('cancelled','returned')`, [orderId]);
    if (restock) for (const l of lines) await run('UPDATE products SET stockquantity = stockquantity + $1 WHERE productid=$2', [l.quantity, l.productid]);
    const units = lines.reduce((n, l) => n + l.quantity, 0);
    await run(`INSERT INTO orderstatushistory(orderid,fromstatus,tostatus,changedby,note,changedat) VALUES($1,$2,'cancelled',$3,$4,NOW())`,
      [orderId, o.status, actor, `${note || 'No reason given'}${restock ? ` (stock restored: ${units} unit${units === 1 ? '' : 's'})` : ' (stock NOT restored: the order had already shipped)'}`]);
    await c.query('COMMIT');
    return { cancelled: true, restocked: restock, units, from: o.status };
  } catch (e) {
    try { await c.query('ROLLBACK'); } catch { /* connection already gone */ }
    throw e;
  } finally { conn.release(); }
}

// ══ CART ════════════════════════════════════════════════════

router.get('/cart', authenticate, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    `SELECT ci.cartitemid, ci.productid, ci.quantity, 
            p.name AS productname, p.price, p.mrp, p.stockquantity,
            p.brand, p.imageurls, c.cartid
     FROM cartitems ci
     INNER JOIN carts c ON c.cartid=ci.cartid
     INNER JOIN products p ON p.productid=ci.productid
     WHERE c.customerid=? AND p.isactive=true ORDER BY ci.addedat DESC`,
    [req.user.id]
  );
  const items = (rows && rows[0]) ? rows[0] : [];
  const subtotal = items.reduce((s,i) => s + parseFloat(i.price)*i.quantity, 0);
  const shipping = subtotal >= 499 ? 0 : 49;
  ok(res, { 
    items: items.map(i => ({
      CartItemID: i.cartitemid,
      ProductID: i.productid,
      Quantity: i.quantity,
      ProductName: i.productname,
      Price: parseFloat(i.price),
      MRP: parseFloat(i.mrp),
      StockQuantity: i.stockquantity,
      Brand: i.brand,
      ImageURLs: i.imageurls,
      CartID: i.cartid
    })),
    summary:{ 
      subtotal: Math.round(subtotal*100)/100, 
      shipping, 
      total: Math.round((subtotal+shipping)*100)/100, 
      count: items.reduce((s,i)=>s+i.quantity,0) 
    } 
  });
}));

router.post('/cart', authenticate,
  [body('productID').isInt(), body('quantity').isInt({min:1})], validate,
  wrap(async (req,res) => {
    const { productID, quantity } = req.body;
    
    const [prodRows] = await pool.execute(
      'SELECT productid, stockquantity, price FROM products WHERE productid=? AND isactive=true', 
      [productID]
    );
    
    if (!prodRows || !prodRows[0] || prodRows[0].length === 0) {
      return fail(res, 'Product not found or inactive', 404);
    }
    
    const prod = prodRows[0][0];
    
    if (prod.stockquantity < quantity) {
      return fail(res, `Only ${prod.stockquantity} in stock`, 400);
    }

    const [cartRows] = await pool.execute(
      'SELECT cartid FROM carts WHERE customerid=?', 
      [req.user.id]
    );
    
    let cartID;
    
    if (!cartRows || cartRows.length === 0 || !cartRows[0] || cartRows[0].length === 0) {
      await pool.execute('INSERT INTO carts(customerid) VALUES(?)', [req.user.id]);
      const [newCartRows] = await pool.execute(
        'SELECT MAX(cartid) as cartid FROM carts WHERE customerid=?',
        [req.user.id]
      );
      cartID = newCartRows[0][0].cartid;
    } else {
      cartID = cartRows[0][0].cartid;
    }

    const [existingRows] = await pool.execute(
      'SELECT cartitemid, quantity FROM cartitems WHERE cartid=? AND productid=?', 
      [cartID, productID]
    );
    
    if (existingRows && existingRows[0] && existingRows[0].length > 0) {
      const existing = existingRows[0][0];
      const newQty = existing.quantity + quantity;
      
      if (newQty > prod.stockquantity) {
        return fail(res, `Only ${prod.stockquantity} in stock`, 400);
      }
      
      await pool.execute(
        'UPDATE cartitems SET quantity=? WHERE cartitemid=?', 
        [newQty, existing.cartitemid]
      );
    } else {
      await pool.execute(
        'INSERT INTO cartitems(cartid, productid, quantity, price) VALUES(?, ?, ?, ?)', 
        [cartID, productID, quantity, prod.price]
      );
    }
    
    await pool.execute('UPDATE carts SET updatedat=NOW() WHERE cartid=?', [cartID]);
    
    ok(res, { message: 'Item added to cart' });
  })
);

router.put('/cart/:itemId', authenticate, [param('itemId').isInt(), body('quantity').isInt({min:0})], validate,
  wrap(async (req,res) => {
    const { quantity } = req.body;
    const itemId = toInt(req.params.itemId);
    
    if (quantity === 0) {
      await pool.execute(
        'DELETE FROM cartitems WHERE cartitemid=? AND cartid=(SELECT cartid FROM carts WHERE customerid=?)', 
        [itemId, req.user.id]
      );
      return ok(res, { message:'Item removed' });
    }
    
    const [ciRows] = await pool.execute(
      'SELECT ci.cartitemid, ci.productid FROM cartitems ci INNER JOIN carts c ON c.cartid=ci.cartid WHERE ci.cartitemid=? AND c.customerid=?',
      [itemId, req.user.id]
    );
    
    if (!ciRows || !ciRows[0] || ciRows[0].length === 0) {
      return fail(res, 'Cart item not found', 404);
    }
    
    const cartItem = ciRows[0][0];
    
    const [prodRows] = await pool.execute(
      'SELECT stockquantity FROM products WHERE productid=?', 
      [cartItem.productid]
    );
    
    const product = prodRows[0][0];
    
    if (quantity > product.stockquantity) {
      return fail(res, 'Exceeds available stock', 400);
    }
    
    await pool.execute(
      'UPDATE cartitems SET quantity=? WHERE cartitemid=?', 
      [quantity, itemId]
    );
    
    ok(res, { message:'Quantity updated' });
  })
);

router.delete('/cart/:itemId', authenticate, [param('itemId').isInt()], validate,
  wrap(async (req,res) => {
    await pool.execute(
      'DELETE FROM cartitems WHERE cartitemid=? AND cartid=(SELECT cartid FROM carts WHERE customerid=?)', 
      [toInt(req.params.itemId), req.user.id]
    );
    ok(res, { message:'Item removed' });
  })
);

router.delete('/cart', authenticate, wrap(async (req,res) => {
  await pool.execute(
    'DELETE FROM cartitems WHERE cartid IN (SELECT cartid FROM carts WHERE customerid=?)', 
    [req.user.id]
  );
  ok(res, { message:'Cart cleared' });
}));

router.post('/cart/validate', authenticate, wrap(async (req,res) => {
  const [itemRows] = await pool.execute(
    `SELECT ci.cartitemid, ci.productid, ci.quantity, 
            p.stockquantity, p.isactive, p.name
     FROM cartitems ci INNER JOIN carts c ON c.cartid=ci.cartid 
     INNER JOIN products p ON p.productid=ci.productid
     WHERE c.customerid=?`, 
    [req.user.id]
  );
  
  const items = (itemRows && itemRows[0]) ? itemRows[0] : [];
  const issues = items.filter(i => !i.isactive || i.quantity > i.stockquantity)
    .map(i => ({ 
      productID: i.productid, 
      name: i.name, 
      issue: !i.isactive ? 'Product no longer available' : `Only ${i.stockquantity} left in stock` 
    }));
    
  ok(res, { valid: issues.length === 0, issues });
}));

// ══ ORDERS ══════════════════════════════════════════════════

router.get('/orders', authenticate, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { status } = req.query;
  const where = ['o.customerid=?']; 
  const params = [req.user.id];
  
  if (status) { 
    where.push('o.status=?'); 
    params.push(status); 
  }
  
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM orders o WHERE ${where.join(' AND ')}`, 
    params
  );
  
  const [rows] = await pool.execute(
    `SELECT o.orderid, o.customerid, o.orderdate, o.status, o.totalamount, o.paymentmethod, 
            o.shippingaddress, o.billingaddress, o.subtotal, o.taxamount, o.shippingamount, 
            o.discountamount, o.couponcode, o.notes,
            COUNT(oi.orderitemid) AS itemcount,
            (SELECT p.imageurls FROM orderitems oi2 JOIN products p ON p.productid=oi2.productid WHERE oi2.orderid=o.orderid LIMIT 1) AS firstimageurls,
            (SELECT p.name FROM orderitems oi2 JOIN products p ON p.productid=oi2.productid WHERE oi2.orderid=o.orderid LIMIT 1) AS firstproductname
     FROM orders o LEFT JOIN orderitems oi ON oi.orderid=o.orderid
     WHERE ${where.join(' AND ')} 
     GROUP BY o.orderid, o.customerid, o.orderdate, o.status, o.totalamount, o.paymentmethod,
              o.shippingaddress, o.billingaddress, o.subtotal, o.taxamount, o.shippingamount,
              o.discountamount, o.couponcode, o.notes
     ORDER BY o.orderdate DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  
  ok(res, { 
    orders: (rows && rows[0]) ? rows[0] : [], 
    pagination: { 
      total: (countRows && countRows[0] && countRows[0][0]) ? countRows[0][0].total : 0, 
      page, 
      limit, 
      pages: Math.ceil(((countRows && countRows[0] && countRows[0][0]) ? countRows[0][0].total : 0) / limit) 
    } 
  });
}));

router.get('/orders/:id', authenticate, [param('id').isInt()], validate, wrap(async (req,res) => {
  const isAdmin = ['admin','super_admin','manager','support'].includes(req.user.role);
  const customerCheck = isAdmin ? '' : 'AND o.customerid=?';
  const checkParams = isAdmin ? [toInt(req.params.id)] : [toInt(req.params.id), req.user.id];
  
  const [orderRows, items, shipping, payment, history] = await Promise.all([
    pool.execute(
      `SELECT o.*, CONCAT(cu.firstname,' ',cu.lastname) AS customername, cu.email 
       FROM orders o INNER JOIN customers cu ON cu.customerid=o.customerid 
       WHERE o.orderid=? ${customerCheck}`, 
      checkParams
    ),
    pool.execute(
      `SELECT oi.*, p.name AS productname, p.brand, p.imageurls, p.sku, oi.quantity*oi.unitprice AS linetotal 
       FROM orderitems oi INNER JOIN products p ON p.productid=oi.productid 
       WHERE oi.orderid=?`, 
      [toInt(req.params.id)]
    ),
    pool.execute('SELECT * FROM shipping WHERE orderid=?', [toInt(req.params.id)]),
    pool.execute(
      'SELECT paymentid, amount, paymentmethod, paymentstatus, paymentdate, transactionreference FROM payments WHERE orderid=?', 
      [toInt(req.params.id)]
    ),
    pool.execute(
      'SELECT * FROM orderstatushistory WHERE orderid=? ORDER BY changedat ASC', 
      [toInt(req.params.id)]
    ),
  ]);
  
  if (!orderRows[0] || !orderRows[0][0] || orderRows[0][0].length === 0) {
    return fail(res, 'Order not found', 404);
  }
  
  ok(res, { 
    order: orderRows[0][0], 
    items: (items[0] && items[0][0]) ? items[0][0] : [], 
    shipping: (shipping[0] && shipping[0][0] && shipping[0][0].length > 0) ? shipping[0][0][0] : null, 
    payment: (payment[0] && payment[0][0] && payment[0][0].length > 0) ? payment[0][0][0] : null, 
    history: (history[0] && history[0][0]) ? history[0][0] : [] 
  });
}));

// POST /api/orders — FIXED FOR UPDATE ERROR
router.post('/orders', authenticate,
  [body('items').isArray({min:1}), body('items.*.productID').isInt(), body('items.*.quantity').isInt({min:1}),
   body('shippingAddress').notEmpty(), body('paymentMethod').isIn(['upi','credit_card','debit_card','net_banking','wallet','cod','emi','gift_card'])], validate,
  wrap(async (req,res) => {
    const { items, shippingAddress, billingAddress, paymentMethod, couponCode, pointsToRedeem=0, shippingOption='standard' } = req.body;

    const conn = await pool.getConnection();
    try { await conn.beginTransaction(); }
    catch (e) { conn.release(); throw e; }
    
    try {
      // Fail fast (with a logged error) instead of hanging if a row lock is held by a stuck transaction
      await conn.execute("SET LOCAL lock_timeout = '8s'");
      await conn.execute("SET LOCAL statement_timeout = '20s'");
      let subTotal = 0;
      const enriched = [];
      const GST_RATES = { 'Books':0, 'Food & Grocery':0.05 };

      for (const item of items) {
        // FIXED: Removed FOR UPDATE from LEFT JOIN query
        const [pRows] = await conn.execute(
          `SELECT p.productid, p.name, p.price, p.mrp, p.stockquantity, c.categoryname
           FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid
           WHERE p.productid=? AND p.isactive=true`,
          [item.productID]
        );
        
        // Lock the product row separately
        await conn.execute('SELECT * FROM products WHERE productid=? FOR UPDATE', [item.productID]);
        
        if (!pRows || !pRows[0] || pRows[0].length === 0) {
          throw new Error(`Product ${item.productID} not found or inactive`);
        }
        
        const p = pRows[0][0];
        if (p.stockquantity < item.quantity) {
          throw new Error(`Insufficient stock for "${p.name}" — only ${p.stockquantity} available`);
        }
        
        const gstRate = GST_RATES[p.categoryname] ?? 0.18;
        enriched.push({ ...p, quantity: item.quantity, gstRate });
        subTotal += parseFloat(p.price) * item.quantity;
      }

      let discountAmt = 0, discountID = null;
      if (couponCode) {
        const [cpRows] = await conn.execute(
          `SELECT * FROM discounts WHERE code=? AND activestatus=1 AND NOW() BETWEEN startdate AND enddate
           AND (usagelimit IS NULL OR usagecount < usagelimit)`,
          [couponCode.toUpperCase()]
        );
        
        if (!cpRows || !cpRows[0] || cpRows[0].length === 0) {
          throw new Error(`Coupon '${couponCode}' is invalid or expired`);
        }
        
        const cp = cpRows[0][0];
        if (subTotal < cp.minordervalue) {
          throw new Error(`Coupon requires minimum order ₹${cp.minordervalue}`);
        }
        
        discountID = cp.discountid;
        discountAmt = cp.discounttype === 'percentage'
          ? Math.min(Math.round(subTotal * cp.discountpercentage / 100), cp.maxdiscountamount || Infinity)
          : (cp.discountamount || 0);
        discountAmt = Math.min(discountAmt, subTotal * 0.5);
      }

      let pointsDiscount = 0, pointsDeducted = 0;
      if (pointsToRedeem > 0) {
        const [ptsRows] = await conn.execute(
          'SELECT loyaltypoints FROM customers WHERE customerid=?', 
          [req.user.id]
        );
        const pts = (ptsRows && ptsRows[0] && ptsRows[0][0]) ? ptsRows[0][0] : null;
        const available = pts?.loyaltypoints || 0;
        const maxByOrder = Math.floor(subTotal * 0.2 / 0.1);
        pointsDeducted = Math.min(pointsToRedeem, available, maxByOrder);
        pointsDiscount = Math.round(pointsDeducted * 0.1 * 100) / 100;
      }

      const shippingCosts = { standard: subTotal >= 499 ? 0 : 49, express: 99, same_day: 199 };
      const shippingAmt = shippingCosts[shippingOption] ?? 49;   // ?? not ||: standard delivery is 0 on orders of ₹499 or more, and 0 is a real value
      const taxAmt = Math.round(enriched.reduce((s, i) => s + (parseFloat(i.price) * i.quantity * i.gstRate), 0) * 100) / 100;
      const total = Math.max(0, subTotal + taxAmt + shippingAmt - discountAmt - pointsDiscount);

      const addr = typeof shippingAddress === 'string' ? JSON.parse(shippingAddress) : shippingAddress;
      const METRO = ['mumbai','delhi','bangalore','bengaluru','hyderabad','chennai','kolkata','pune'];
      const isMetro = METRO.some(m => (addr.city || '').toLowerCase().includes(m));
      const isRemote = String(addr.pinCode || '').startsWith('8') || String(addr.pinCode || '').startsWith('9');
      const delivDays = isRemote ? 7 : isMetro ? 3 : 5;
      const delivDate = new Date(); 
      delivDate.setDate(delivDate.getDate() + delivDays);
      if (delivDate.getDay() === 0) delivDate.setDate(delivDate.getDate() + 1);

      const [orderResult] = await conn.execute(
        `INSERT INTO orders(customerid, subtotal, taxamount, shippingamount, discountamount, totalamount,
                            paymentmethod, shippingaddress, billingaddress, couponcode)
         VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING orderid`,
        [req.user.id, subTotal, taxAmt, shippingAmt, discountAmt + pointsDiscount, total, paymentMethod,
         JSON.stringify(shippingAddress), JSON.stringify(billingAddress || shippingAddress),
         couponCode?.toUpperCase() || null]
      );
      
      const orderID = orderResult[0][0].orderid;

      for (const item of enriched) {
        await conn.execute(
          'INSERT INTO orderitems(orderid, productid, quantity, unitprice, mrp) VALUES(?, ?, ?, ?, ?)', 
          [orderID, item.productid, item.quantity, item.price, item.mrp]
        );
        await conn.execute(
          'UPDATE products SET stockquantity = stockquantity - ? WHERE productid=?', 
          [item.quantity, item.productid]
        );
      }

      await conn.execute(
        "INSERT INTO shipping(orderid, shippingstatus, estimateddeliverydate) VALUES(?, 'pending', ?)", 
        [orderID, delivDate]
      );
      
      await conn.execute(
        "INSERT INTO payments(orderid, amount, paymentmethod, paymentstatus) VALUES(?, ?, ?, 'pending')", 
        [orderID, total, paymentMethod]
      );

      const pointsEarned = Math.floor(total / 100);
      await conn.execute(
        'UPDATE customers SET loyaltypoints = loyaltypoints + ? WHERE customerid=?', 
        [pointsEarned - pointsDeducted, req.user.id]
      );

      if (discountID) {
        await conn.execute(
          'UPDATE discounts SET usagecount = usagecount + 1 WHERE discountid=?', 
          [discountID]
        );
      }
      
      await conn.execute(
        'DELETE FROM cartitems WHERE cartid IN (SELECT cartid FROM carts WHERE customerid=?)', 
        [req.user.id]
      );
      
      await conn.execute(
        "INSERT INTO orderstatushistory(orderid, fromstatus, tostatus, changedby, note, changedat) VALUES(?, NULL, 'pending', 'system', 'Order placed', NOW())", 
        [orderID]
      );

      await conn.commit();

      // Risk scoring runs after the order is safely saved and can never fail or slow the checkout.
      require('../services/fraud').assessOrder(orderID).catch(err => console.error('[fraud] scoring failed for order', orderID, err.message));

      ok(res, { 
        orderID, 
        totalAmount: total, 
        subTotal, 
        taxAmount: taxAmt, 
        shippingAmount: shippingAmt, 
        discountAmount: discountAmt, 
        pointsDiscount, 
        pointsEarned, 
        estimatedDelivery: delivDate, 
        message: 'Order placed successfully!' 
      }, 201);
      
    } catch(e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  })
);

router.patch('/orders/:id/cancel', authenticate, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const r = await cancelOrder({ orderId: toInt(req.params.id), customerId: req.user.id, allowed: ['pending', 'confirmed'], actor: 'customer', note: req.body.reason || 'Customer request' });
    if (r.error) {
      // Say WHY, so the customer knows what to do next (the old message was the same for every reason).
      const why = {
        shipped:    'This order has already shipped, so it can no longer be cancelled. When it arrives you can request a return.',
        delivered:  'This order has been delivered, so it cannot be cancelled. You can request a return instead.',
        processing: 'This order is already being packed, so it can no longer be cancelled here. Please contact support if you need a change.',
        on_hold:    'This order is under review, so it cannot be cancelled right now. Please contact support.',
        returned:   'This order has already been returned.',
        refunded:   'This order has already been refunded.',
      };
      if (r.code === 404) return fail(res, 'We could not find that order on your account.', 404);
      return fail(res, why[r.status] || 'This order can no longer be cancelled.', r.code === 409 ? 409 : 400);
    }
    // A prepaid order cancelled before shipping gets its money sent back automatically.
    const refund = (!r.already && r.restocked) ? await refunds.refundCancelledOrder(toInt(req.params.id), { actorType: 'customer', actorId: req.user.id, label: 'cancelled by the customer' }) : { status: 'none' };
    const msg = r.already ? 'Order was already cancelled'
      : refund.status === 'started' ? `Order cancelled. Your refund${refund.amount ? ` of ₹${refund.amount}` : ''} has been started and usually reaches your original payment method within 5 to 7 working days.`
      : refund.status === 'failed' ? 'Order cancelled. We could not start your refund automatically; our team has been alerted and will refund you shortly.'
      : 'Order cancelled and stock restored';
    ok(res, { message: msg, refund: { status: refund.status, amount: refund.amount || null } });
  })
);

router.get('/admin/orders', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { status, customerID, from, to, paymentMethod } = req.query;
  const where = ['1=1']; 
  const params = [];
  
  if (status) { where.push('o.status=?'); params.push(status); }
  if (customerID) { where.push('o.customerid=?'); params.push(parseInt(customerID)); }
  if (from) { where.push('o.orderdate>=?'); params.push(from); }
  if (to) { where.push('o.orderdate<=?'); params.push(to); }
  if (paymentMethod) { where.push('o.paymentmethod=?'); params.push(paymentMethod); }

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM orders o WHERE ${where.join(' AND ')}`, 
    params
  );
  
  const [rows] = await pool.execute(
    `SELECT o.*, CONCAT(c.firstname,' ',c.lastname) AS customername, c.email, COUNT(oi.orderitemid) AS itemcount
     FROM orders o INNER JOIN customers c ON c.customerid=o.customerid LEFT JOIN orderitems oi ON oi.orderid=o.orderid
     WHERE ${where.join(' AND ')} GROUP BY o.orderid, c.firstname, c.lastname, c.email ORDER BY o.orderdate DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  
  ok(res, { 
    orders: (rows && rows[0]) ? rows[0] : [], 
    pagination: { 
      total: (countRows && countRows[0] && countRows[0][0]) ? countRows[0][0].total : 0, 
      page, 
      limit, 
      pages: Math.ceil(((countRows && countRows[0] && countRows[0][0]) ? countRows[0][0].total : 0) / limit) 
    } 
  });
}));

const ORDER_STATUSES = ['pending','confirmed','processing','shipped','delivered','cancelled','returned','refunded','on_hold'];
router.patch('/admin/orders/:id/status', authenticate, adminOnly,
  [param('id').isInt(), body('status').isIn(ORDER_STATUSES).withMessage('Unknown order status')], validate,
  wrap(async (req,res) => {
    const { status, note, trackingNumber, carrier } = req.body;
    const orderId = toInt(req.params.id);

    const [orderRows] = await pool.execute('SELECT status FROM orders WHERE orderid=?', [orderId]);
    if (!orderRows || !orderRows[0] || orderRows[0].length === 0) return fail(res, 'Order not found', 404);
    const order = orderRows[0][0];

    if (order.status === 'cancelled' && status !== 'cancelled')
      return fail(res, 'A cancelled order cannot be reopened (its stock was already released). Ask the customer to place a new order.', 409);

    if (status === 'cancelled') {
      const r = await cancelOrder({ orderId, allowed: [...PRE_SHIPMENT, 'shipped'], actor: String(req.user.id), note: note || 'Cancelled by admin' });
      if (r.error) return fail(res, r.status && ['delivered', 'returned', 'refunded'].includes(r.status)
        ? `A ${r.status} order cannot be cancelled. Use Returns & disputes for refunds.` : r.error, r.code);
      const refund = (!r.already && r.restocked) ? await refunds.refundCancelledOrder(orderId, { actorType: 'admin', actorId: req.user.id, label: 'cancelled by an admin' }) : { status: 'none' };
      const refundNote = refund.status === 'started' ? ` The customer's refund of ₹${refund.amount} has been started through the payment gateway.`
        : refund.status === 'failed' ? ` The automatic refund FAILED (${refund.reason}). Refund the customer from Payments or Reconcile.` : '';
      return ok(res, { message: (r.already ? 'Order was already cancelled'
        : r.restocked ? `Order cancelled and ${r.units} unit${r.units === 1 ? '' : 's'} put back in stock`
        : 'Order cancelled. Stock was NOT restored because it had already shipped; adjust it in Inventory when the goods are back. Any money the customer paid has NOT been refunded; do that from Payments.') + refundNote,
        refund: { status: refund.status, amount: refund.amount || null } });
    }

    if (order.status === status) return ok(res, { message: `Order is already '${status}'` });

    await pool.execute('UPDATE orders SET status=? WHERE orderid=?', [status, orderId]);
    await pool.execute(
      "INSERT INTO orderstatushistory(orderid, fromstatus, tostatus, changedby, note, changedat) VALUES(?, ?, ?, ?, ?, NOW())",
      [orderId, order.status, status, String(req.user.id), note || null]
    );
    if (trackingNumber) {
      await pool.execute(
        'UPDATE shipping SET trackingnumber=?, carrier=COALESCE(?, carrier), shippingstatus=? WHERE orderid=?',
        [trackingNumber, carrier || null, status === 'shipped' ? 'shipped' : 'processing', orderId]
      );
    }
    await require('../services/tracking').onOrderStatus(orderId, status, { actorId: req.user.id, note, receivedBy: req.body.receivedBy });   // timeline entry + shipped/delivered email
    ok(res, { message: `Order status updated to '${status}'` });
  })
);

// ══ SHIPPING ════════════════════════════════════════════════

router.get('/shipping', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { status, carrier } = req.query;
  const where = ['1=1']; 
  const params = [];
  
  if (status) { where.push('s.shippingstatus=?'); params.push(status); }
  if (carrier) { where.push('s.carrier LIKE ?'); params.push(`%${carrier}%`); }
  
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM shipping s WHERE ${where.join(' AND ')}`, 
    params
  );
  
  const [rows] = await pool.execute(
    `SELECT s.*, o.totalamount, CONCAT(c.firstname,' ',c.lastname) AS customername
     FROM shipping s INNER JOIN orders o ON o.orderid=s.orderid INNER JOIN customers c ON c.customerid=o.customerid
     WHERE ${where.join(' AND ')} ORDER BY s.shippedat DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  
  ok(res, { 
    shipping: (rows && rows[0]) ? rows[0] : [], 
    pagination: { 
      total: (countRows && countRows[0] && countRows[0][0]) ? countRows[0][0].total : 0, 
      page, 
      limit, 
      pages: Math.ceil(((countRows && countRows[0] && countRows[0][0]) ? countRows[0][0].total : 0) / limit) 
    } 
  });
}));

router.get('/shipping/track/:orderId', authenticate, [param('orderId').isInt()], validate,
  wrap(async (req,res) => {
    const [sRows] = await pool.execute(
      'SELECT s.*, o.customerid FROM shipping s INNER JOIN orders o ON o.orderid=s.orderid WHERE s.orderid=?', 
      [toInt(req.params.orderId)]
    );
    
    if (!sRows || !sRows[0] || sRows[0].length === 0) {
      return fail(res, 'Shipping not found', 404);
    }
    
    ok(res, sRows[0][0]);
  })
);

router.patch('/admin/shipping/:id/attempt', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { note } = req.body;
    await pool.execute(
      'UPDATE shipping SET deliveryattempts=COALESCE(deliveryattempts,0)+1, deliverynotes=CONCAT(COALESCE(deliverynotes,\'\'),\' | \',?) WHERE shippingid=?', 
      [note || 'Attempted', toInt(req.params.id)]
    );
    ok(res, { message: 'Delivery attempt recorded' });
  })
);

router.get('/admin/shipping/sla-breaches', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    `SELECT s.*, o.orderdate, o.totalamount, CONCAT(c.firstname,' ',c.lastname) AS customername, 
            EXTRACT(DAY FROM (NOW()-s.estimateddeliverydate)) AS daysoverdue
     FROM shipping s INNER JOIN orders o ON o.orderid=s.orderid INNER JOIN customers c ON c.customerid=o.customerid
     WHERE s.shippingstatus NOT IN ('delivered','returned') AND s.estimateddeliverydate < NOW()
     ORDER BY daysoverdue DESC`
  );
  ok(res, (rows && rows[0]) ? rows[0] : []);
}));

router.get('/payments', authenticate, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const isAdmin = ['admin','super_admin','manager'].includes(req.user.role);
  const where = isAdmin ? '1=1' : 'p.orderid IN (SELECT orderid FROM orders WHERE customerid=?)';
  const params = isAdmin ? [limit, offset] : [req.user.id, limit, offset];
  
  const [rows] = await pool.execute(
    `SELECT p.*, o.customerid FROM payments p INNER JOIN orders o ON o.orderid=p.orderid 
     WHERE ${where} ORDER BY p.paymentdate DESC LIMIT ? OFFSET ?`, 
    params
  );
  
  ok(res, (rows && rows[0]) ? rows[0] : []);
}));

router.get('/payments/:id', authenticate, [param('id').isInt()], validate, wrap(async (req,res) => {
  const [pRows] = await pool.execute(
    'SELECT p.*, o.customerid FROM payments p INNER JOIN orders o ON o.orderid=p.orderid WHERE p.paymentid=?', 
    [toInt(req.params.id)]
  );
  
  if (!pRows || !pRows[0] || pRows[0].length === 0) {
    return fail(res, 'Payment not found', 404);
  }
  
  ok(res, pRows[0][0]);
}));

router.patch('/payments/:id/status', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { status, transactionReference } = req.body;
    await pool.execute(
      'UPDATE payments SET paymentstatus=?, transactionreference=COALESCE(?, transactionreference) WHERE paymentid=?', 
      [status, transactionReference || null, toInt(req.params.id)]
    );
    ok(res, { message: 'Payment status updated' });
  })
);

router.cancelOrder = cancelOrder;   // used by the fraud review (block = cancel)
router.PRE_SHIPMENT = PRE_SHIPMENT;
module.exports = router;
