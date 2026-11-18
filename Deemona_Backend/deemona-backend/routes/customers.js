// routes/customers.js — admin customer management + a customer's own profile/orders/reviews (PostgreSQL).
// Rows come back as plain objects with lowercase keys; COUNTs are cast to int so the JSON has numbers.
'use strict';
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { body, param } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, selfOrAdmin, toInt } = require('../middleware');
const one = async (sql, params) => (await query(sql, params))[0];

// GET /api/customers
router.get('/', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { search, status, tier, city, sortBy='registered', sortDir='desc' } = req.query;
  const where = ['1=1']; const params = [];

  if (search) { where.push('(c.FirstName ILIKE ? OR c.LastName ILIKE ? OR c.Email ILIKE ? OR c.PhoneNumber ILIKE ?)'); const q=`%${search}%`; params.push(q,q,q,q); }
  if (status) { where.push('c.AccountStatus=?'); params.push(status); }
  if (tier)   { where.push('c.LoyaltyTier=?');   params.push(tier); }
  if (city)   { where.push('c.City ILIKE ?');      params.push(`%${city}%`); }

  const sortMap = { registered:'c.RegistrationDate', name:'c.FirstName', points:'c.LoyaltyPoints', lastlogin:'c.LastLogin', email:'c.Email' };
  const orderBy = `${sortMap[sortBy]||'c.RegistrationDate'} ${sortDir==='asc'?'ASC':'DESC'}`;

  // Total count
  const total = (await one(`SELECT COUNT(*)::int AS total FROM Customers c WHERE ${where.join(' AND ')}`, params)).total;

  const rows = await query(
    `SELECT c.CustomerID,c.FirstName,c.LastName,c.Email,c.PhoneNumber,
            c.City,c.State,c.LoyaltyPoints,c.LoyaltyTier,c.AccountStatus,c.RegistrationDate,c.LastLogin,
            COUNT(DISTINCT o.OrderID)::int AS OrderCount,
            COALESCE(SUM(o.TotalAmount),0) AS LifetimeValue
     FROM Customers c
     LEFT JOIN Orders o ON o.CustomerID=c.CustomerID AND o.Status NOT IN ('cancelled','refunded')
     WHERE ${where.join(' AND ')}
     GROUP BY c.CustomerID ORDER BY ${orderBy}
     LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params
  );
  ok(res, { customers:rows, pagination:{ total, page, limit, pages:Math.ceil(total/limit) } });
}));

// GET /api/customers/:id
router.get('/:id', authenticate, selfOrAdmin('id'), [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const id = toInt(req.params.id);
    const [profile, stats, recent, wish] = await Promise.all([
      one(`SELECT CustomerID,FirstName,LastName,Email,PhoneNumber,Address,City,State,PostalCode,Country,
                  LoyaltyPoints,LoyaltyTier,RegistrationDate,LastLogin,AccountStatus
             FROM Customers WHERE CustomerID=?`, [id]),
      one(`SELECT COUNT(*)::int AS TotalOrders, COALESCE(SUM(TotalAmount),0) AS LifetimeValue,
                  ROUND(COALESCE(AVG(TotalAmount),0),2) AS AvgOrderValue,
                  COUNT(*) FILTER (WHERE Status='delivered')::int AS Delivered,
                  COUNT(*) FILTER (WHERE Status='cancelled')::int AS Cancelled
             FROM Orders WHERE CustomerID=?`, [id]),
      query('SELECT OrderID,OrderDate,TotalAmount,Status FROM Orders WHERE CustomerID=? ORDER BY OrderDate DESC LIMIT 5', [id]),
      one(`SELECT COUNT(wi.*)::int AS Cnt FROM Wishlists w INNER JOIN WishlistItems wi ON wi.WishlistID=w.WishlistID WHERE w.CustomerID=?`, [id]),
    ]);
    if (!profile) return fail(res, 'Customer not found', 404);
    ok(res, { ...profile, stats, recentOrders:recent, wishlistCount:wish.cnt });
  })
);

// POST /api/customers
router.post('/', authenticate, adminOnly,
  [body('firstName').notEmpty(), body('lastName').notEmpty(), body('email').isEmail().normalizeEmail()], validate,
  wrap(async (req,res) => {
    const { firstName, lastName, email, phone, address, city, state, postalCode, accountStatus='active' } = req.body;
    if (await one('SELECT 1 FROM Customers WHERE Email=?', [email])) return fail(res, 'Email already registered', 409);
    const hash = await bcrypt.hash('TempPass'+Date.now(), 12);
    const created = await one(
      'INSERT INTO Customers(FirstName,LastName,Email,PhoneNumber,Address,City,State,PostalCode,AccountStatus,PasswordHash) VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING CustomerID',
      [firstName,lastName,email,phone||null,address||null,city||null,state||null,postalCode||null,accountStatus,hash]
    );
    ok(res, { customerID:created.customerid, message:'Customer created.' }, 201);
  })
);

// PUT /api/customers/:id
router.put('/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { firstName, lastName, phone, address, city, state, postalCode, loyaltyPoints } = req.body;
    await query(
      `UPDATE Customers SET
         FirstName     = COALESCE(?,FirstName), LastName   = COALESCE(?,LastName),
         PhoneNumber   = COALESCE(?,PhoneNumber), Address  = COALESCE(?,Address),
         City          = COALESCE(?,City), State            = COALESCE(?,State),
         PostalCode    = COALESCE(?,PostalCode),
         LoyaltyPoints = COALESCE(?,LoyaltyPoints), UpdatedAt = NOW()
       WHERE CustomerID=?`,
      [firstName||null,lastName||null,phone||null,address||null,city||null,state||null,postalCode||null,loyaltyPoints!=null?parseInt(loyaltyPoints):null,toInt(req.params.id)]
    );
    ok(res, { message:'Customer updated' });
  })
);

// PATCH /api/customers/:id/status
router.patch('/:id/status', authenticate, adminOnly,
  [param('id').isInt(), body('status').isIn(['active','inactive','suspended','deleted'])], validate,
  wrap(async (req,res) => {
    await query('UPDATE Customers SET AccountStatus=?,UpdatedAt=NOW() WHERE CustomerID=?', [req.body.status, toInt(req.params.id)]);
    ok(res, { message:`Status updated to '${req.body.status}'` });
  })
);

// PATCH /api/customers/:id/loyalty
router.patch('/:id/loyalty', authenticate, adminOnly,
  [param('id').isInt(), body('adjustment').isInt(), body('reason').notEmpty()], validate,
  wrap(async (req,res) => {
    const { adjustment, reason } = req.body;
    const id = toInt(req.params.id);
    const row = await one('SELECT LoyaltyPoints FROM Customers WHERE CustomerID=?', [id]);
    if (!row) return fail(res, 'Customer not found', 404);
    const prev = Number(row.loyaltypoints) || 0;
    const newPts = Math.max(0, prev + Number(adjustment));
    await query('UPDATE Customers SET LoyaltyPoints=?,UpdatedAt=NOW() WHERE CustomerID=?', [newPts, id]);
    await query('INSERT INTO LoyaltyAdjustments(CustomerID,Adjustment,Reason,AdjustedBy,AdjustedAt) VALUES(?,?,?,?,NOW())', [id, Number(adjustment), reason, String(req.user.id)]);
    ok(res, { previousPoints:prev, newPoints:newPts, adjustment:Number(adjustment) });
  })
);

// DELETE /api/customers/:id
router.delete('/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    await query("UPDATE Customers SET AccountStatus='deleted',UpdatedAt=NOW() WHERE CustomerID=?", [toInt(req.params.id)]);
    ok(res, { message:'Customer account deactivated' });
  })
);

// GET /api/customers/:id/orders
router.get('/:id/orders', authenticate, selfOrAdmin('id'), [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { page, limit, offset } = paginate(req.query);
    const id = toInt(req.params.id);
    const countRow = await one('SELECT COUNT(*)::int AS total FROM Orders WHERE CustomerID=?', [id]);
    const rows = await query(
      `SELECT o.OrderID,o.OrderDate,o.TotalAmount,o.Status,o.PaymentMethod,o.PaymentStatus,o.CouponCode,
              COUNT(oi.OrderItemID)::int AS ItemCount
       FROM Orders o LEFT JOIN OrderItems oi ON oi.OrderID=o.OrderID
       WHERE o.CustomerID=? GROUP BY o.OrderID ORDER BY o.OrderDate DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
      [id]
    );
    ok(res, { orders:rows, pagination:{ total:countRow.total, page, limit, pages:Math.ceil(countRow.total/limit) } });
  })
);

// GET /api/customers/:id/reviews
router.get('/:id/reviews', authenticate, selfOrAdmin('id'), [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const rows = await query(
      `SELECT r.*, p.Name AS ProductName
         FROM Reviews r INNER JOIN Products p ON p.ProductID=r.ProductID
        WHERE r.CustomerID=? ORDER BY r.CreatedAt DESC`, [toInt(req.params.id)]
    );
    ok(res, rows);
  })
);

module.exports = router;
