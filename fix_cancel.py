with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\commerce.js", "r", encoding="utf-8") as f:
    code = f.read()

old_cancel = """router.patch('/orders/:id/cancel', authenticate, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { reason } = req.body;
    const orderId = toInt(req.params.id);
    const conn = await pool.getConnection();
    await conn.beginTransaction();

    try {
      const [orderRows] = await conn.execute(
        "SELECT status, totalamount FROM orders WHERE orderid=? AND customerid=? AND status IN('pending','confirmed')",
        [orderId, req.user.id]
      );

      if (!orderRows || !orderRows[0] || orderRows[0].length === 0) {
        await conn.rollback();
        conn.release();
        return fail(res, 'Order cannot be cancelled', 400);
      }

      const order = orderRows[0][0];

      await conn.execute(
        "UPDATE orders SET status='cancelled', notes=CONCAT(COALESCE(notes,''),' | Cancelled: ',?) WHERE orderid=?",
        [reason || 'Customer request', orderId]
      );

      await conn.execute(
        "UPDATE orderitems SET fulfillmentstatus='cancelled' WHERE orderid=?",
        [orderId]
      );

      const [itemRows] = await conn.execute(
        'SELECT productid, quantity FROM orderitems WHERE orderid=?',
        [orderId]
      );

      const items = (itemRows && itemRows[0]) ? itemRows[0] : [];
      for (const item of items) {
        await conn.execute(
          'UPDATE products SET stockquantity = stockquantity + ? WHERE productid=?',
          [item.quantity, item.productid]
        );
      }

      await conn.execute(
        "INSERT INTO orderstatushistory(orderid, fromstatus, tostatus, changedby, note, changedat) VALUES(?, ?, ?, 'cust",
        [orderId, order.status, 'cancelled', reason || 'Customer request']
      );

      await conn.commit();
      ok(res, { message: 'Order cancelled and stock restored' });

    } catch(e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  })
);"""

new_cancel = """router.patch('/orders/:id/cancel', authenticate, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { reason } = req.body;
    const orderId = toInt(req.params.id);

    // Check order exists and is cancellable
    const [orderRows] = await pool.execute(
      "SELECT status, totalamount FROM orders WHERE orderid=? AND customerid=? AND status IN('pending','confirmed')",
      [orderId, req.user.id]
    );

    if (!orderRows.length) return fail(res, 'Order cannot be cancelled', 400);
    const order = orderRows[0];

    // Cancel order
    await pool.execute(
      "UPDATE orders SET status='cancelled', notes=COALESCE(notes,'')||' | Cancelled: '||? WHERE orderid=?",
      [reason || 'Customer request', orderId]
    );

    // Cancel items
    await pool.execute(
      "UPDATE orderitems SET fulfillmentstatus='cancelled' WHERE orderid=?",
      [orderId]
    );

    // Restore stock
    const [itemRows] = await pool.execute(
      'SELECT productid, quantity FROM orderitems WHERE orderid=?',
      [orderId]
    );
    for (const item of itemRows) {
      await pool.execute(
        'UPDATE products SET stockquantity = stockquantity + ? WHERE productid=?',
        [item.quantity, item.productid]
      );
    }

    // Log history
    await pool.execute(
      "INSERT INTO orderstatushistory(orderid, fromstatus, tostatus, changedby, note, changedat) VALUES(?,?,?,'customer',?,NOW())",
      [orderId, order.status, 'cancelled', reason || 'Customer request']
    );

    ok(res, { message: 'Order cancelled and stock restored' });
  })
);"""

if old_cancel in code:
    code = code.replace(old_cancel, new_cancel)
    print("Fixed!")
else:
    print("Pattern not found - trying partial match")
    # Find and replace lines 455-514
    lines = code.split("\n")
    start = None
    for i, l in enumerate(lines):
        if "router.patch('/orders/:id/cancel'" in l:
            start = i
            break
    if start:
        print(f"Found at line {start+1}")
        # Find end
        end = start
        brace_count = 0
        for i in range(start, len(lines)):
            brace_count += lines[i].count("{") - lines[i].count("}")
            if i > start and brace_count <= 0:
                end = i
                break
        print(f"Ends at line {end+1}")
        lines[start:end+1] = new_cancel.split("\n")
        code = "\n".join(lines)
        print("Fixed via line replacement!")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\commerce.js", "w", encoding="utf-8") as f:
    f.write(code)
