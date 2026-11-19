import React, { useEffect, useState, useCallback } from 'react';
import { Orders as OrdersAPI, Admin } from '../../api/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import Spinner from '../../components/Spinner.jsx';
import ShipmentTimeline from '../../components/ShipmentTimeline.jsx';
import { trackingApi } from '../../api/opsApi.js';

const STATUSES = ['pending','confirmed','processing','shipped','delivered','cancelled'];
const STATUS_COLORS = {
  pending: { bg: '#fef9c3', color: '#854d0e' }, confirmed: { bg: '#dbeafe', color: '#1e40af' },
  processing: { bg: '#ede9fe', color: '#5b21b6' }, shipped: { bg: '#cffafe', color: '#155e75' },
  delivered: { bg: '#d1fae5', color: '#065f46' }, cancelled: { bg: '#fee2e2', color: '#991b1b' },
};


// Shows what the next order number will be and lets an admin pull it back after test orders were deleted.
// It can only move to just above the highest existing order, never onto a number that is in use.
function OrderNumbering({ toast }) {
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => Admin.orderCounter().then(d => setSt(d.data)).catch(() => setSt(null));
  useEffect(() => { load(); }, []);
  if (!st) return null;
  const reset = async () => {
    if (!window.confirm(`The next order will be #${st.safeResetTo} instead of #${st.nextOrderId}. Existing orders are not touched. Continue?`)) return;
    setBusy(true);
    try { const d = await Admin.resetOrderCounter(); toast(d.data?.message || 'Done', 'success'); await load(); }
    catch (e) { toast(e?.error || 'Reset failed', 'error'); }
    finally { setBusy(false); }
  };
  return (
    <div style={{ marginTop: 20, padding: '14px 18px', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--white)', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', fontSize: 13 }}>
      <div><b>Order numbering</b><div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2 }}>
        Next order will be <b>#{st.nextOrderId}</b>. Highest existing order: {st.highestOrderId ? `#${st.highestOrderId}` : 'none'} ({st.orderCount} total).</div></div>
      {st.needsReset
        ? <button onClick={reset} disabled={busy} className="btn btn-outline btn-sm">{busy ? 'Resetting…' : `Reset next number to #${st.safeResetTo}`}</button>
        : <span style={{ color: 'var(--muted)', fontSize: 12 }}>No gaps to close.</span>}
    </div>
  );
}

// Timeline of one order plus a form to add an in-between step (in transit, out for delivery, failed attempt, note).
function TrackPanel({ orderId, onClose, onChanged, toast }) {
  const [stage, setStage] = useState('in_transit');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(0);
  const add = async () => {
    setBusy(true);
    try {
      await trackingApi.add(orderId, { stage, location: location.trim() || null, note: note.trim() || null, visible: !internal });
      toast('Step added', 'success'); setLocation(''); setNote(''); setKey(k => k + 1); onChanged && onChanged();
    } catch (e) { toast(e?.error || e?.message || 'Could not add the step', 'error'); }
    finally { setBusy(false); }
  };
  const inp = { fontSize: 13, padding: '7px 9px', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--white)', color: 'var(--ink)', width: '100%', boxSizing: 'border-box' };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 420, maxWidth: '100%', background: 'var(--white)', color: 'var(--ink)', padding: 20, overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Order #{orderId} shipment</h3>
          <button onClick={onClose} className="btn btn-outline btn-sm">Close</button>
        </div>
        <ShipmentTimeline orderId={orderId} admin refreshKey={key} />
        <div style={{ borderTop: '1px solid var(--border)', marginTop: 12, paddingTop: 12, display: 'grid', gap: 8 }}>
          <b style={{ fontSize: 13 }}>Add a step</b>
          <select value={stage} onChange={e => setStage(e.target.value)} style={inp}>
            <option value="in_transit">In transit</option>
            <option value="out_for_delivery">Out for delivery</option>
            <option value="attempt_failed">Delivery attempt failed</option>
            <option value="note">Note only</option>
          </select>
          <input value={location} onChange={e => setLocation(e.target.value)} placeholder="Place (for example Pune hub)" maxLength={150} style={inp} />
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="What happened" maxLength={500} rows={2} style={inp} />
          <label style={{ fontSize: 12 }}><input type="checkbox" checked={internal} onChange={e => setInternal(e.target.checked)} /> Internal only (customer will not see it)</label>
          <button onClick={add} disabled={busy} className="btn btn-primary btn-sm">{busy ? 'Adding…' : 'Add step'}</button>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>Steps can be added while the order is marked shipped. "Delivered" is set from the status menu.</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminOrders() {
  const { add: toast } = useToast();
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('all');
  const [page,    setPage]    = useState(1);
  const [total,   setTotal]   = useState(0);
  const [updating,setUpdating]= useState(null);
  const [trackFor, setTrackFor] = useState(null);
  const LIMIT = 25;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await OrdersAPI.adminList({
        page, limit: LIMIT,
        ...(filter !== 'all' && { status: filter }),
      });
      setOrders(d.data?.orders || []);
      setTotal(d.data?.pagination?.total || 0);
    } catch { toast('Failed to load orders', 'error'); }
    finally { setLoading(false); }
  }, [page, filter]);

  useEffect(() => { setPage(1); }, [filter]);
  useEffect(() => { load(); }, [load]);

  const updateStatus = async (orderId, status) => {
    const body = { status };
    if (status === 'shipped') {
      const tn = window.prompt('Courier tracking number (leave blank if you do not have it yet):');
      if (tn === null) return;
      if (tn.trim()) {
        body.trackingNumber = tn.trim();
        const cr = window.prompt('Courier name (for example Delhivery, DTDC, Blue Dart):');
        if (cr === null) return;
        if (cr.trim()) body.carrier = cr.trim();
      }
    }
    if (status === 'delivered') {
      const rb = window.prompt('Who received the parcel? (name, and relation if not the customer). Leave blank if unknown:');
      if (rb === null) return;
      if (rb.trim()) body.receivedBy = rb.trim();
    }
    setUpdating(orderId);
    try {
      await OrdersAPI.adminUpdate(orderId, body);
      toast(`Order #${orderId} → ${status}`, 'success');
      load();
    } catch (e) { toast(e?.error || 'Update failed', 'error'); }
    finally { setUpdating(null); }
  };

  return (
    <div className="page-enter">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700 }}>Orders</h1>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{total.toLocaleString('en-IN')} total orders</p>
      </div>

      {/* Status filter tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, overflowX: 'auto', paddingBottom: 4 }}>
        {['all', ...STATUSES].map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: '7px 16px', borderRadius: 100, fontSize: 12, fontWeight: 600,
            border: filter === s ? 'none' : '1px solid var(--border)',
            background: filter === s ? (STATUS_COLORS[s]?.bg || 'var(--navy)') : 'var(--white)',
            color: filter === s ? (STATUS_COLORS[s]?.color || 'var(--white)') : 'var(--muted)',
            cursor: 'pointer', whiteSpace: 'nowrap', textTransform: 'capitalize',
          }}>{s === 'all' ? `All (${total})` : s}</button>
        ))}
      </div>

      {loading ? <Spinner full /> : (
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
              <thead>
                <tr style={{ background: 'var(--cream)' }}>
                  {['Order #', 'Customer', 'Items', 'Amount', 'Payment', 'Status', 'Date', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '12px 16px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--muted)', textAlign: 'left', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: 'var(--muted)' }}>No orders found</td></tr>
                ) : orders.map((o, i) => {
                  const sc = STATUS_COLORS[o.status] || { bg: '#f3f4f6', color: '#6b7280' };
                  return (
                    <tr key={o.orderid} style={{ borderBottom: '1px solid var(--border)', background: i % 2 ? 'var(--cream)' : 'var(--white)' }}>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--gold)', fontSize: 14 }}>#{o.orderid}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{o.customername || (o.firstname + ' ' + o.lastname)}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{o.email}</div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--sub)' }}>{o.itemcount || '—'}</td>
                      <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 700 }}>₹{o.totalamount?.toLocaleString('en-IN')}</td>
                      <td style={{ padding: '12px 16px', fontSize: 12 }}>
                        <span style={{ textTransform: 'capitalize', color: 'var(--sub)' }}>{o.paymentmethod?.replace(/_/g, ' ')}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ padding: '3px 10px', borderRadius: 100, fontSize: 11, fontWeight: 700, background: sc.bg, color: sc.color, textTransform: 'capitalize' }}>{o.status}</span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                        {new Date(o.orderdate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <select
                          value={o.status}
                          onChange={e => updateStatus(o.orderid, e.target.value)}
                          disabled={updating === o.orderid || ['delivered','cancelled'].includes(o.status)}
                          style={{ fontSize: 12, padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--white)', cursor: 'pointer', color: 'var(--ink)' }}
                        >
                          {STATUSES.map(s => <option key={s} value={s} style={{ textTransform: 'capitalize' }}>{s}</option>)}
                        </select>
                        <button onClick={() => setTrackFor(o.orderid)} className="btn btn-outline btn-sm" style={{ marginLeft: 8 }}>Track</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {Math.ceil(total / LIMIT) > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '16px', borderTop: '1px solid var(--border)' }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn btn-outline btn-sm">← Prev</button>
              <span style={{ padding: '8px 16px', fontSize: 13, color: 'var(--muted)' }}>Page {page} of {Math.ceil(total / LIMIT)}</span>
              <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / LIMIT)} className="btn btn-outline btn-sm">Next →</button>
            </div>
          )}
        </div>
      )}
      {trackFor && <TrackPanel orderId={trackFor} onClose={() => setTrackFor(null)} onChanged={load} toast={toast} />}
      <OrderNumbering toast={toast} />
    </div>
  );
}
