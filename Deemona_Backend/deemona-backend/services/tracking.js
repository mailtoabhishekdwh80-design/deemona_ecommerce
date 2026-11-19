// services/tracking.js — the shipment timeline: what happened to a parcel, when, and where.
// Entries come from admin status changes (automatic) and admin notes (manual). A courier integration later writes
// the same rows with source 'courier'. Nothing here moves money or stock; it records and reports.
'use strict';
const { query } = require('./sql');
const one = async (sql, p) => (await query(sql, p))[0];
const clip = (s, n) => String(s == null ? '' : s).replace(/\u0000/g, '').trim().slice(0, n) || null;

const STAGES = ['confirmed', 'packed', 'handed_to_courier', 'in_transit', 'out_for_delivery', 'attempt_failed', 'delivered', 'returned', 'note'];
const LABEL = {
  confirmed: 'Order confirmed', packed: 'Packed', handed_to_courier: 'Handed to courier', in_transit: 'In transit',
  out_for_delivery: 'Out for delivery', attempt_failed: 'Delivery attempt failed', delivered: 'Delivered', returned: 'Returned to us', note: 'Update',
};
// Order status → the stage it implies (only these order changes write a timeline entry on their own).
const FROM_ORDER_STATUS = { confirmed: 'confirmed', processing: 'packed', shipped: 'handed_to_courier', delivered: 'delivered', returned: 'returned' };

async function addEvent(orderId, { stage, location, note, visible = true, source = 'admin', actorId = null, receivedBy = null, at = null }) {
  if (!STAGES.includes(stage)) throw Object.assign(new Error('Unknown stage'), { status: 422 });
  const row = await one(`INSERT INTO shipment_events(orderid, stage, location, note, visible, source, actorid, receivedby, eventat)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,COALESCE($9::timestamp, NOW())) RETURNING *`,
    [orderId, stage, clip(location, 150), clip(note, 500), visible, source, Number.isInteger(+actorId) ? +actorId : null, clip(receivedBy, 120), at]);
  // Keep the shipping row in step so older screens and reports still agree.
  if (stage === 'handed_to_courier') await query("UPDATE shipping SET shippingstatus='shipped', shippedat=COALESCE(shippedat,NOW()), updatedat=NOW() WHERE orderid=$1", [orderId]);
  else if (stage === 'in_transit' || stage === 'out_for_delivery') await query("UPDATE shipping SET shippingstatus='in_transit', updatedat=NOW() WHERE orderid=$1", [orderId]);
  else if (stage === 'attempt_failed') await query("UPDATE shipping SET deliveryattempts=COALESCE(deliveryattempts,0)+1, updatedat=NOW() WHERE orderid=$1", [orderId]);
  else if (stage === 'delivered') await query("UPDATE shipping SET shippingstatus='delivered', actualdeliverydate=CURRENT_DATE, updatedat=NOW() WHERE orderid=$1", [orderId]);
  else if (stage === 'returned') await query("UPDATE shipping SET shippingstatus='returned', updatedat=NOW() WHERE orderid=$1", [orderId]);
  return row;
}

// Called when an admin changes an order's status. Never throws into the caller: a timeline hiccup must not undo the status change.
async function onOrderStatus(orderId, status, { actorId = null, note = null, receivedBy = null } = {}) {
  const stage = FROM_ORDER_STATUS[status];
  if (!stage) return null;
  try {
    const dup = await one("SELECT 1 AS x FROM shipment_events WHERE orderid=$1 AND stage=$2 AND source='system' AND createdat > NOW() - INTERVAL '2 minutes'", [orderId, stage]);
    if (dup) return null;
    const ev = await addEvent(orderId, { stage, source: 'system', actorId, note, receivedBy });
    if (stage === 'handed_to_courier' || stage === 'delivered') notifyCustomer(orderId, stage).catch(e => console.error('[TRACKING] customer email failed:', e.message));
    return ev;
  } catch (e) { console.error('[TRACKING] could not record timeline entry:', e.message); return null; }
}

async function notifyCustomer(orderId, stage) {
  const r = await one(`SELECT o.orderid, c.firstname, c.email, s.trackingnumber FROM orders o JOIN customers c ON c.customerid=o.customerid
      LEFT JOIN shipping s ON s.orderid=o.orderid WHERE o.orderid=$1`, [orderId]);
  if (!r || !r.email) return;
  const email = require('./email');
  const order = { OrderID: r.orderid }, customer = { Email: r.email, FirstName: r.firstname };
  if (stage === 'handed_to_courier') await email.sendShipmentDispatched(order, customer, { TrackingNumber: r.trackingnumber || 'will be added soon' });
  else if (stage === 'delivered') await email.sendDeliveryConfirmation(order, customer);
}

// The courier's official website, where the customer types the tracking number. Home pages only: deep links with the number
// in them are not guaranteed to stay valid, so we never build one. Unknown carrier: no link.
const COURIER_SITES = [
  [/delhivery/i, 'https://www.delhivery.com/'],
  [/blue ?dart/i, 'https://www.bluedart.com/'],
  [/dtdc/i, 'https://www.dtdc.com/'],
  [/india ?post|speed ?post/i, 'https://www.indiapost.gov.in/'],
];
function courierSite(carrier) {
  if (!carrier) return null;
  const m = COURIER_SITES.find(([re]) => re.test(carrier));
  return m ? m[1] : null;
}

// What a customer (or admin) sees for one order.
async function timeline(orderId, { admin = false } = {}) {
  const ship = await one('SELECT shippingstatus, trackingnumber, carrier, estimateddeliverydate, actualdeliverydate, deliveryattempts FROM shipping WHERE orderid=$1', [orderId]);
  const rows = await query(`SELECT eventid, stage, location, note, visible, source, receivedby, eventat FROM shipment_events WHERE orderid=$1 ${admin ? '' : 'AND visible'} ORDER BY eventat, eventid`, [orderId]);
  return {
    status: ship?.shippingstatus || 'pending', trackingNumber: ship?.trackingnumber || null, carrier: ship?.carrier || null,
    courierSite: courierSite(ship?.carrier),
    expectedBy: ship?.estimateddeliverydate || null, deliveredOn: ship?.actualdeliverydate || null, attempts: ship?.deliveryattempts || 0,
    events: rows.map(e => ({ id: e.eventid, stage: e.stage, label: LABEL[e.stage], location: e.location, note: e.note, source: e.source,
      receivedBy: e.receivedby, at: e.eventat, ...(admin ? { visible: e.visible } : {}) })),
  };
}


// ── Parcels that need a person's attention ───────────────────────────────────────────────
// Only orders still marked shipped. Each parcel appears once, with its most urgent problem.
//   attempts  : two or more failed delivery attempts
//   late      : the expected delivery date has passed
//   ofd_stuck : "out for delivery" for more than a day and still not delivered
//   stuck     : no update of any kind for 48 hours
async function problems() {
  const rows = await query(`
    SELECT o.orderid, o.totalamount, o.paymentmethod, c.firstname, c.email,
           s.carrier, s.trackingnumber, s.estimateddeliverydate, COALESCE(s.deliveryattempts,0) AS attempts,
           COALESCE(ev.lastat, s.shippedat, s.updatedat, o.orderdate) AS lastupdate, ev.laststage
      FROM orders o JOIN customers c ON c.customerid=o.customerid LEFT JOIN shipping s ON s.orderid=o.orderid
      LEFT JOIN LATERAL (SELECT e.eventat AS lastat, e.stage AS laststage FROM shipment_events e WHERE e.orderid=o.orderid ORDER BY e.eventat DESC, e.eventid DESC LIMIT 1) ev ON true
     WHERE o.status='shipped'`);
  const out = [];
  const now = Date.now();
  for (const r of rows) {
    const idleH = (now - new Date(r.lastupdate).getTime()) / 3600000;
    let issue = null, detail = null;
    if (r.attempts >= 2) { issue = 'attempts'; detail = `${r.attempts} failed delivery attempts`; }
    else if (r.estimateddeliverydate && new Date(r.estimateddeliverydate).getTime() + 86400000 < now) {
      issue = 'late'; detail = `Expected by ${new Date(r.estimateddeliverydate).toISOString().slice(0, 10)}, not delivered`;
    } else if (r.laststage === 'out_for_delivery' && idleH > 24) { issue = 'ofd_stuck'; detail = 'Out for delivery for more than a day'; }
    else if (idleH > 48) { issue = 'stuck'; detail = `No update for ${Math.floor(idleH / 24)} days`; }
    if (issue) out.push({ orderId: r.orderid, customer: r.firstname || r.email, value: Math.round(parseFloat(r.totalamount || 0) * 100) / 100,
      method: r.paymentmethod, carrier: r.carrier, trackingNumber: r.trackingnumber, issue, detail, idleHours: Math.floor(idleH) });
  }
  const rank = { attempts: 0, late: 1, ofd_stuck: 2, stuck: 3 };
  return out.sort((a, b) => rank[a.issue] - rank[b.issue] || b.idleHours - a.idleHours);
}

module.exports = { problems, addEvent, onOrderStatus, timeline, courierSite, STAGES, LABEL };
