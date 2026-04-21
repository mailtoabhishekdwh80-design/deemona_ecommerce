// routes/commerce.js  — Cart + Orders + Shipping (PostgreSQL - ALL DOUBLE ARRAY FIXES)
'use strict';
const router = require('express').Router();
const { body, param } = require('express-validator');
const pool   = require('../config/db');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');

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
    
    // Check product - DOUBLE ARRAY FIX
    const [prodRows] = await pool.execute(
      'SELECT productid, stockquantity, price FROM products WHERE productid=? AND isactive=true', 
      [productID]
    );
    
    if (!prodRows || !prodRows[0] || prodRows[0].length === 0) {
      return fail(res, 'Product not found or inactive', 404);
    }
    
    const prod = prodRows[0][0];  // DOUBLE ARRAY ACCESS
    
    if (prod.stockquantity < quantity) {
      return fail(res, `Only ${prod.stockquantity} in stock`, 400);
    }

    // Get or create cart - DOUBLE ARRAY FIX
    const [cartRows] = await pool.execute(
      'SELECT cartid FROM carts WHERE customerid=?', 
      [req.user.id]
    );
    
    let cartID;
    
    if (!cartRows || cartRows.length === 0 || !cartRows[0] || cartRows[0].length === 0) {
      // Create new cart
      await pool.execute('INSERT INTO carts(customerid) VALUES(?)', [req.user.id]);
      
      const [newCartRows] = await pool.execute(
        'SELECT MAX(cartid) as cartid FROM carts WHERE customerid=?',
        [req.user.id]
      );
      
      cartID = newCartRows[0][0].cartid;  // DOUBLE ARRAY ACCESS
    } else {
      cartID = cartRows[0][0].cartid;  // DOUBLE ARRAY ACCESS
    }

    // Check if item exists - DOUBLE ARRAY FIX
    const [existingRows] = await pool.execute(
      'SELECT cartitemid, quantity FROM cartitems WHERE cartid=? AND productid=?', 
      [cartID, productID]
    );
    
    if (existingRows && existingRows[0] && existingRows[0].length > 0) {
      const existing = existingRows[0][0];  // DOUBLE ARRAY ACCESS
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
    
    const cartItem = ciRows[0][0];  // DOUBLE ARRAY ACCESS
    
    const [prodRows] = await pool.execute(
      'SELECT stockquantity FROM products WHERE productid=?', 
      [cartItem.productid]
    );
    
    const product = prodRows[0][0];  // DOUBLE ARRAY ACCESS
    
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
    `SELECT o.*, COUNT(oi.orderitemid) AS itemcount,
            (SELECT p.imageurls FROM orderitems oi2 JOIN products p ON p.productid=oi2.productid WHERE oi2.orderid=o.orderid LIMIT 1) AS firstimageurls,
            (SELECT p.name FROM orderitems oi2 JOIN products p ON p.productid=oi2.productid WHERE oi2.orderid=o.orderid LIMIT 1) AS firstproductname
     FROM orders o LEFT JOIN orderitems oi ON oi.orderid=o.orderid
     WHERE ${where.join(' AND ')} GROUP BY o.orderid ORDER BY o.orderdate DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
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
      'SELECT paymentid, amount, paymentmethod, paymentstatus, paymentdate, transactionreference, currency FROM payments WHERE orderid=?', 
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
    order: orderRows[0][0][0], 
    items: (items[0] && items[0][0]) ? items[0][0] : [], 
    shipping: (shipping[0] && shipping[0][0] && shipping[0][0][0]) ? shipping[0][0][0] : null, 
    payment: (payment[0] && payment[0][0] && payment[0][0][0]) ? payment[0][0][0] : null, 
    history: (history[0] && history[0][0]) ? history[0][0] : [] 
  });
}));

// POST /api/orders — Simplified for now (transaction handling needs full review)
router.post('/orders', authenticate,
  [body('items').isArray({min:1}), body('items.*.productID').isInt(), body('items.*.quantity').isInt({min:1}),
   body('shippingAddress').notEmpty(), body('paymentMethod').isIn(['upi','credit_card','debit_card','net_banking','wallet','cod','emi','gift_card'])], validate,
  wrap(async (req,res) => {
    return fail(res, 'Order placement temporarily disabled during PostgreSQL migration', 503);
  })
);

router.patch('/orders/:id/cancel', authenticate, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    return fail(res, 'Order cancellation temporarily disabled during PostgreSQL migration', 503);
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
     WHERE ${where.join(' AND ')} GROUP BY o.orderid ORDER BY o.orderdate DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  
  ok(res, { 
    orders: (rows && rows[0]) ? rows[0] : [], 
    pagination: { 
      total: (countRows && countRows[0] && countRows[0][0]) ? countRows[0][0][0].total : 0, 
      page, 
      limit, 
      pages: Math.ceil(((countRows && countRows[0] && countRows[0][0]) ? countRows[0][0][0].total : 0) / limit) 
    } 
  });
}));

router.patch('/admin/orders/:id/status', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { status, note, trackingNumber, carrier } = req.body;
    const orderId = toInt(req.params.id);
    
    const [orderRows] = await pool.execute(
      'SELECT status FROM orders WHERE orderid=?', 
      [orderId]
    );
    
    if (!orderRows || !orderRows[0] || orderRows[0].length === 0) {
      return fail(res, 'Order not found', 404);
    }
    
    const order = orderRows[0][0];  // DOUBLE ARRAY ACCESS
    
    await pool.execute(
      'UPDATE orders SET status=? WHERE orderid=?', 
      [status, orderId]
    );
    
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
      total: (countRows && countRows[0] && countRows[0][0]) ? countRows[0][0][0].total : 0, 
      page, 
      limit, 
      pages: Math.ceil(((countRows && countRows[0] && countRows[0][0]) ? countRows[0][0][0].total : 0) / limit) 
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
    
    ok(res, sRows[0][0]);  // DOUBLE ARRAY ACCESS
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

// Basic payment CRUD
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
  
  ok(res, pRows[0][0]);  // DOUBLE ARRAY ACCESS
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

module.exports = router;
