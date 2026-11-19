// services/audit.js — one append-only record of every money-affecting action.
//
// record(who, { action, entityType, entityId, amount, before, after, note, run })
//   who  : an Express request (the signed-in admin is read from it), or { actorType: 'system'|'gateway', ... }
//   run  : optional transaction runner (sql, params) => rows. Pass it from inside a transaction so the audit row
//          commits or rolls back together with the change it describes.
// Outside a transaction a failure is logged and swallowed (an audit hiccup must not undo a payment that already
// happened); inside a transaction a failure propagates, so the change and its record always travel together.
// The table refuses UPDATE and DELETE (see migration phase9m), so history cannot be edited from the app.
'use strict';
const { query } = require('./sql');

const json = v => (v === undefined || v === null) ? null : JSON.stringify(v);

function actorOf(who) {
  if (who && who.user) {               // an Express request
    const u = who.user;
    const type = ['admin', 'super_admin', 'manager', 'support'].includes(u.role) ? 'admin' : (u.role === 'seller' ? 'seller' : 'customer');
    return { type, id: Number.isInteger(+u.id) ? +u.id : null, role: u.role || null, email: u.email || null, ip: who.ip || null };
  }
  return { type: who?.actorType || 'system', id: who?.actorId ?? null, role: who?.actorRole || null, email: who?.actorEmail || null, ip: who?.ip || null };
}

async function record(who, e) {
  const a = actorOf(who);
  const sql = `INSERT INTO financial_audit_log(actortype, actorid, actorrole, actoremail, action, entitytype, entityid, amount, beforevalue, aftervalue, note, ip)
               VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12)`;
  const params = [a.type, a.id, a.role, a.email, e.action, e.entityType, e.entityId == null ? null : String(e.entityId),
                  e.amount == null ? null : Math.round(Number(e.amount) * 100) / 100, json(e.before), json(e.after), e.note || null, a.ip ? String(a.ip).slice(0, 64) : null];
  if (e.run) return e.run(sql, params);        // inside a transaction: let errors propagate
  try { await query(sql, params); }
  catch (err) { console.error('[audit] could not write audit record', e.action, err.message); }
}

module.exports = { record };
