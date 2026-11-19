import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Orders as OrdersAPI } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/Spinner.jsx';
import ReturnsPanel from '../components/ReturnsPanel.jsx';
import ShipmentTimeline from '../components/ShipmentTimeline.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add: toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancel] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);

  useEffect(() => {
    OrdersAPI.get(id)
      .then(d => setData(d.data))
      .catch(() => navigate('/orders'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    setCancel(true);
    try {
      await OrdersAPI.cancel(id);
      toast('Order cancelled successfully', 'success');
      const d = await OrdersAPI.get(id);
      setData(d.data);
    } catch (e) { toast(e?.error || 'Cannot cancel order', 'error'); }
    finally { setCancel(false); }
  };

  if (loading) return <Spinner full />;
  if (!data) return null;

  const order = Array.isArray(data.order) ? data.order[0] : data.order || {};
  const items = data.items || [];
  const shipping = data.shipping || {};
  const payment = data.payment || {};
  const history = data.history || [];

  const STATUS_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const currentStatus = order.status?.toLowerCase() || 'pending';
  const stepIdx = STATUS_STEPS.indexOf(currentStatus);
  const isCancelled = ['cancelled', 'returned', 'refunded'].includes(currentStatus);

  const fmt = v => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

  const addr = (() => {
    try {
      let raw = order.shippingaddress || '{}';
      if (typeof raw === 'string') {
        raw = raw.replace(/^"+|"+$/g, '').replace(/\\"/g, '"');
        return JSON.parse(raw);
      }
      return raw;
    } catch { return {}; }
  })();

  const statusColors = {
    pending: '#FF9900', confirmed: '#007600', processing: '#007185',
    shipped: '#0066c0', delivered: '#007600', cancelled: '#B12704'
  };
  const statusColor = statusColors[currentStatus] || '#555';

  const C = {
    page: { background: '#EAEDED', minHeight: '100vh', fontFamily: 'Arial, sans-serif', fontSize: 14 },
    wrap: { maxWidth: 1050, margin: '0 auto', padding: '16px' },
    box: { background: '#fff', border: '1px solid #D5D9D9', borderRadius: 8, padding: 20, marginBottom: 12 },
    h2: { fontSize: 17, fontWeight: 700, color: '#0F1111', margin: '0 0 14px', paddingBottom: 10, borderBottom: '1px solid #eee' },
    h3: { fontSize: 14, fontWeight: 700, color: '#0F1111', margin: '0 0 10px' },
    muted: { color: '#565959', fontSize: 13 },
    link: { color: '#0066C0', textDecoration: 'none', cursor: 'pointer' },
    btn: (bg, color, border) => ({
      width: '100%', padding: '8px 12px', borderRadius: 8, fontSize: 13,
      fontWeight: 600, cursor: 'pointer', background: bg, color, border,
      marginBottom: 8, textAlign: 'center', display: 'block'
    }),
  };

  return (
    <div style={C.page}>
      <div style={C.wrap}>

        {/* Breadcrumb */}
        <p style={{ fontSize: 13, marginBottom: 12 }}>
          <span style={C.link} onClick={() => navigate('/')}>Home</span>
          {' › '}
          <span style={C.link} onClick={() => navigate('/orders')}>Your Orders</span>
          {' › '}
          <span style={{ color: '#555' }}>Order #{order.orderid || id}</span>
        </p>

        {/* Top Header */}
        <div style={{ ...C.box, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px', color: '#0F1111' }}>
              Order Details
            </h1>
            <p style={C.muted}>
              Placed on {fmtDate(order.orderdate)} &nbsp;|&nbsp; Order #{order.orderid || id}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{
              background: statusColor + '18', color: statusColor,
              border: `1px solid ${statusColor}50`, borderRadius: 4,
              padding: '4px 14px', fontSize: 13, fontWeight: 700, textTransform: 'capitalize'
            }}>{currentStatus}</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 12 }}>
          <div>
            {/* Progress Tracker */}
            {!isCancelled && (
              <div style={C.box}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <h2 style={{ ...C.h2, border: 'none', padding: 0, margin: '0 0 4px' }}>
                      {stepIdx >= 4 ? '✅ Delivered' : currentStatus === 'shipped' ? '🚚 Out for Delivery' : '📦 Order ' + currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
                    </h2>
                    {shipping.estimateddeliverydate && (
                      <p style={{ fontSize: 18, fontWeight: 700, color: '#007600', margin: 0 }}>
                        {stepIdx >= 4 ? 'Delivered ' : 'Arriving '}{fmtDate(shipping.estimateddeliverydate)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Steps */}
                <div style={{ position: 'relative', padding: '8px 0' }}>
                  <div style={{ position: 'absolute', top: 24, left: '5%', right: '5%', height: 3, background: '#D5D9D9', borderRadius: 2, zIndex: 0 }}>
                    <div style={{ height: '100%', background: '#FF9900', borderRadius: 2, width: stepIdx >= 0 ? `${(stepIdx / (STATUS_STEPS.length - 1)) * 100}%` : '0%', transition: 'width 0.5s' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
                    {STATUS_STEPS.map((step, i) => (
                      <div key={step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flex: 1 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%',
                          background: i <= stepIdx ? '#FF9900' : '#D5D9D9',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 15, color: i <= stepIdx ? '#fff' : '#888', fontWeight: 700,
                          boxShadow: i === stepIdx ? '0 0 0 5px #FF990025' : 'none'
                        }}>
                          {i < stepIdx ? '✓' : i === stepIdx ? '◉' : '○'}
                        </div>
                        <span style={{ fontSize: 11, fontWeight: i <= stepIdx ? 700 : 400, color: i <= stepIdx ? '#FF9900' : '#888', textTransform: 'capitalize', textAlign: 'center' }}>
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {shipping.trackingnumber && (
                  <div style={{ marginTop: 16, padding: '10px 14px', background: '#EAF4FE', borderRadius: 6, border: '1px solid #BEE3F8' }}>
                    <span style={{ fontSize: 13, color: '#0066C0' }}>
                      📦 <strong>Tracking:</strong> {shipping.trackingnumber}
                      {shipping.carrier && ` · via ${shipping.carrier}`}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Shipment timeline */}
            {!isCancelled && ['shipped', 'delivered', 'returned', 'processing', 'confirmed'].includes(currentStatus) && (
              <div style={C.box}>
                <h2 style={C.h2}>Shipment updates</h2>
                <ShipmentTimeline orderId={order.orderid || id} />
              </div>
            )}

            {/* Items Ordered */}
            <div style={C.box}>
              <h2 style={C.h2}>Items Ordered ({items.length})</h2>
              {items.map((item, idx) => {
                const imgUrl = (() => {
                  try { const a = JSON.parse(item.imageurls || '[]'); return Array.isArray(a) ? a[0] : null; } catch { return null; }
                })();
                const unitPrice = Number(item.unitprice || 0);
                const lineTotal = Number(item.linetotal || unitPrice * item.quantity || 0);

                return (
                  <div key={item.orderitemid || idx} style={{
                    display: 'flex', gap: 16, padding: '16px 0',
                    borderBottom: idx < items.length - 1 ? '1px solid #F0F2F2' : 'none',
                    alignItems: 'flex-start'
                  }}>
                    {/* Image */}
                    <Link to={`/product/${item.productid}`} style={{ flexShrink: 0 }}>
                      <div style={{ width: 100, height: 100, border: '1px solid #DDD', borderRadius: 6, overflow: 'hidden', background: '#f8f8f8' }}>
                        {imgUrl ? (
                          <img src={imgUrl} alt={item.productname} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={e => { e.target.src = 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=200'; }} />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>📦</div>
                        )}
                      </div>
                    </Link>

                    {/* Details */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link to={`/product/${item.productid}`} style={{ ...C.link, fontSize: 15, fontWeight: 600, display: 'block', marginBottom: 4, lineHeight: 1.4 }}>
                        {item.productname || 'Product'}
                      </Link>
                      {item.brand && <p style={{ ...C.muted, margin: '0 0 4px' }}>by {item.brand}</p>}
                      <p style={{ ...C.muted, margin: '0 0 4px' }}>SKU: {item.sku}</p>
                      <p style={{ ...C.muted, margin: '0 0 8px' }}>Qty: <strong>{item.quantity}</strong></p>
                      <p style={{ fontSize: 16, fontWeight: 700, color: '#0F1111', margin: '0 0 4px' }}>
                        ₹{fmt(lineTotal)}
                      </p>
                      <p style={{ ...C.muted, margin: 0 }}>₹{fmt(unitPrice)} per item</p>
                      <span style={{ display: 'inline-block', marginTop: 8, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4, background: statusColors[item.fulfillmentstatus] + '15' || '#f0f0f0', color: statusColors[item.fulfillmentstatus] || '#555', textTransform: 'capitalize' }}>
                        {item.fulfillmentstatus || 'pending'}
                      </span>
                    </div>

                    {/* Item Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0, minWidth: 120 }}>
                      <button onClick={() => navigate(`/product/${item.productid}`)}
                        style={{ padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', color: '#111' }}>
                        Buy Again
                      </button>
                      {currentStatus === 'delivered' && (
                        <button onClick={() => navigate(`/product/${item.productid}`)}
                          style={{ padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: '#fff', border: '1px solid #0066C0', color: '#0066C0' }}>
                          Write Review
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <ReturnsPanel orderId={order.orderid || id} open={returnOpen} onOpenChange={setReturnOpen} />

            {/* Shipping Address */}
            {Object.keys(addr).length > 0 && (
              <div style={C.box}>
                <h2 style={C.h2}>Shipping Address</h2>
                <p style={{ fontSize: 14, color: '#0F1111', lineHeight: 1.8, margin: 0 }}>
                  <strong>{addr.fullName}</strong><br />
                  {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
                  {addr.city}, {addr.state} — {addr.pinCode}<br />
                  {addr.country || 'India'}<br />
                  <span style={C.muted}>📞 {addr.phone}</span>
                </p>
              </div>
            )}

            {/* Payment Info */}
            <div style={C.box}>
              <h2 style={C.h2}>Payment Information</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <p style={{ ...C.muted, margin: '0 0 4px' }}>Payment Method</p>
                  <p style={{ fontSize: 14, fontWeight: 600, color: '#0F1111', margin: 0, textTransform: 'capitalize' }}>{payment.paymentmethod || order.paymentmethod || '—'}</p>
                </div>
                <div>
                  <p style={{ ...C.muted, margin: '0 0 4px' }}>Payment Status</p>
                  <p style={{ fontSize: 14, fontWeight: 600, color: payment.paymentstatus === 'paid' ? '#007600' : '#FF9900', margin: 0, textTransform: 'capitalize' }}>{payment.paymentstatus || '—'}</p>
                </div>
                {payment.transactionreference && (
                  <div>
                    <p style={{ ...C.muted, margin: '0 0 4px' }}>Transaction ID</p>
                    <p style={{ fontSize: 13, color: '#0F1111', margin: 0 }}>{payment.transactionreference}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Order History */}
            {history.length > 0 && (
              <div style={C.box}>
                <h2 style={C.h2}>Order History</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {history.map((h, i) => (
                    <div key={h.historyid || i} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: i < history.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#FF9900', flexShrink: 0, marginTop: 4 }} />
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: '#0F1111', margin: '0 0 2px', textTransform: 'capitalize' }}>
                          {h.tostatus || 'Status Update'}
                        </p>
                        {h.note && <p style={{ ...C.muted, margin: '0 0 2px' }}>{h.note}</p>}
                        <p style={{ ...C.muted, margin: 0, fontSize: 12 }}>{fmtDate(h.changedat)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Right Sidebar */}
          <div>
            {/* Order Summary */}
            <div style={C.box}>
              <h3 style={C.h3}>Order Summary</h3>
              {[
                ['Order #', `#${order.orderid || id}`],
                ['Date', fmtDate(order.orderdate)],
                ['Status', <span style={{ textTransform: 'capitalize', color: statusColor, fontWeight: 700 }}>{currentStatus}</span>],
                ['Payment', <span style={{ textTransform: 'capitalize' }}>{order.paymentmethod}</span>],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, borderBottom: '1px solid #f0f0f0' }}>
                  <span style={C.muted}>{k}</span>
                  <span style={{ fontWeight: 500, color: '#0F1111' }}>{v}</span>
                </div>
              ))}
              <div style={{ marginTop: 12 }}>
                {[
                  ['Items', `₹${fmt(order.subtotal)}`],
                  ['Shipping', Number(order.shippingamount) === 0 ? '🆓 Free' : `₹${fmt(order.shippingamount)}`],
                  ['Tax (GST)', `₹${fmt(order.taxamount)}`],
                  ...(Number(order.discountamount) > 0 ? [['Discount', `-₹${fmt(order.discountamount)}`]] : []),
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 13 }}>
                    <span style={C.muted}>{k}</span>
                    <span style={{ color: k === 'Discount' ? '#007600' : '#0F1111' }}>{v}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', fontSize: 16, fontWeight: 700, borderTop: '2px solid #eee', marginTop: 6 }}>
                  <span>Order Total</span>
                  <span style={{ color: '#B12704' }}>₹{fmt(order.totalamount)}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={C.box}>
              <h3 style={C.h3}>Manage Order</h3>
              {['pending', 'confirmed'].includes(currentStatus) && (
                <button onClick={handleCancel} disabled={cancelling}
                  style={{ width: '100%', padding: '9px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: '#fff', border: '1px solid #D5D9D9', color: '#0F1111', marginBottom: 8 }}>
                  {cancelling ? 'Cancelling…' : '✕ Cancel Order'}
                </button>
              )}
              {['delivered', 'shipped'].includes(currentStatus) && (
                <button onClick={() => { setReturnOpen(true); setTimeout(() => document.getElementById('returns-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}
                  style={{ width: '100%', padding: '9px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: '#fff', border: '1px solid #D5D9D9', color: '#0F1111', marginBottom: 8 }}>
                  {currentStatus === 'shipped' ? '↩ Report not received' : '↩ Return Items'}
                </button>
              )}
              {shipping.trackingnumber && (
                <button style={{ width: '100%', padding: '9px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', color: '#111', marginBottom: 8 }}>
                  📦 Track Package
                </button>
              )}
              <button onClick={() => navigate('/orders')}
                style={{ width: '100%', padding: '9px', borderRadius: 8, fontSize: 13, cursor: 'pointer', background: '#fff', border: '1px solid #D5D9D9', color: '#0066C0' }}>
                ← Back to Your Orders
              </button>
            </div>

            {/* Need Help */}
            <div style={C.box}>
              <h3 style={C.h3}>Need Help?</h3>
              {['Contact Customer Service', 'Return Policy', 'Report a Problem', 'Leave Seller Feedback'].map(item => (
                <div key={item} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: 13, color: '#0066C0', cursor: 'pointer' }}>
                  › {item}
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
