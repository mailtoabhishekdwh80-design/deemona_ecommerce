import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Orders as OrdersAPI } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/Spinner.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add: toast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancel] = useState(false);

  useEffect(() => {
    OrdersAPI.get(id)
      .then(d => setOrder(d.data))
      .catch(() => navigate('/orders'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    setCancel(true);
    try {
      await OrdersAPI.cancel(id);
      toast('Order cancelled successfully', 'success');
      const d = await OrdersAPI.get(id);
      setOrder(d.data);
    } catch (e) { toast(e?.error || 'Cannot cancel order', 'error'); }
    finally { setCancel(false); }
  };

  if (loading) return <Spinner full />;
  if (!order) return null;

  const { items = [], payment, shipping } = order;
  const STATUS_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const stepIdx = STATUS_STEPS.indexOf(order.Status?.toLowerCase());
  const isCancelled = ['cancelled', 'returned', 'refunded'].includes(order.Status?.toLowerCase());

  const statusColor = {
    pending: '#FF9900',
    confirmed: '#007600',
    processing: '#007185',
    shipped: '#0066c0',
    delivered: '#007600',
    cancelled: '#B12704',
  }[order.Status?.toLowerCase()] || '#555';

  const fmt = v => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
  const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

  const addr = (() => {
    try {
      const raw = order.ShippingAddress || order.shippingaddress || '{}';
      const parsed = JSON.parse(typeof raw === 'string' ? raw.replace(/^"|"$/g, '').replace(/\\"/g, '"') : JSON.stringify(raw));
      return parsed;
    } catch { return {}; }
  })();

  const s = {
    page: { background: '#f0f2f2', minHeight: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
    container: { maxWidth: 1100, margin: '0 auto', padding: '24px 16px' },
    card: { background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 24, marginBottom: 16 },
    h2: { fontSize: 18, fontWeight: 700, color: '#0F1111', margin: '0 0 16px' },
    h3: { fontSize: 15, fontWeight: 700, color: '#0F1111', margin: '0 0 12px' },
    muted: { color: '#565959', fontSize: 13 },
    badge: (color) => ({ display: 'inline-block', background: color + '15', color, border: `1px solid ${color}40`, borderRadius: 4, padding: '2px 10px', fontSize: 12, fontWeight: 700, textTransform: 'capitalize' }),
    btn: { padding: '8px 16px', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: '1px solid #888' },
    btnPrimary: { background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', color: '#111' },
    btnDanger: { background: '#fff', border: '1px solid #dc3545', color: '#dc3545' },
    btnOutline: { background: '#fff', border: '1px solid #0066c0', color: '#0066c0' },
    row: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
    divider: { borderTop: '1px solid #eee', margin: '12px 0' },
  };

  return (
    <div style={s.page}>
      <div style={s.container}>

        {/* Breadcrumb */}
        <div style={{ fontSize: 13, color: '#0066c0', marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>Home</span>
          <span style={{ color: '#555' }}>›</span>
          <span style={{ cursor: 'pointer' }} onClick={() => navigate('/orders')}>Your Orders</span>
          <span style={{ color: '#555' }}>›</span>
          <span style={{ color: '#555' }}>Order #{order.OrderID || id}</span>
        </div>

        {/* Page Title */}
        <div style={{ ...s.row, marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0F1111', margin: 0 }}>Order Details</h1>
            <p style={{ fontSize: 13, color: '#565959', margin: '4px 0 0' }}>
              Order #{order.OrderID || id} &nbsp;·&nbsp; Placed on {fmtDate(order.OrderDate || order.orderdate)}
            </p>
          </div>
          <span style={s.badge(statusColor)}>{order.Status || 'pending'}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>
          <div>

            {/* Order Progress */}
            {!isCancelled && (
              <div style={s.card}>
                <h2 style={s.h2}>
                  {stepIdx >= 4 ? '✅ Delivered' : `📦 ${order.Status === 'shipped' ? 'Out for Delivery' : 'Order ' + (order.Status || 'Processing')}`}
                </h2>
                {order.estimateddeliverydate && (
                  <p style={{ fontSize: 20, fontWeight: 700, color: '#007600', margin: '0 0 20px' }}>
                    {stepIdx >= 4 ? 'Delivered ' : 'Arriving '}{fmtDate(order.estimateddeliverydate)}
                  </p>
                )}
                {/* Progress Bar */}
                <div style={{ position: 'relative', marginTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
                    {STATUS_STEPS.map((s_, i) => (
                      <div key={s_} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%',
                          background: i <= stepIdx ? '#FF9900' : '#ddd',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 14, color: i <= stepIdx ? '#fff' : '#999', fontWeight: 700,
                          boxShadow: i === stepIdx ? '0 0 0 4px #FF990030' : 'none',
                          transition: 'all 0.3s'
                        }}>
                          {i < stepIdx ? '✓' : i === stepIdx ? '●' : i + 1}
                        </div>
                        <span style={{ fontSize: 11, fontWeight: i <= stepIdx ? 700 : 400, color: i <= stepIdx ? '#FF9900' : '#999', textAlign: 'center', textTransform: 'capitalize' }}>
                          {s_}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div style={{ position: 'absolute', top: 16, left: '10%', right: '10%', height: 3, background: '#ddd', zIndex: 0, borderRadius: 2 }}>
                    <div style={{ height: '100%', background: '#FF9900', width: `${Math.max(0, stepIdx / (STATUS_STEPS.length - 1)) * 100}%`, borderRadius: 2, transition: 'width 0.5s' }} />
                  </div>
                </div>

                {shipping?.TrackingNumber && (
                  <div style={{ marginTop: 20, padding: '12px 16px', background: '#f0f8ff', borderRadius: 6, border: '1px solid #bee3f8' }}>
                    <span style={{ fontSize: 13, color: '#0066c0' }}>
                      📦 Tracking: <strong>{shipping.TrackingNumber}</strong>
                      {shipping.Carrier && ` · ${shipping.Carrier}`}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Items Ordered */}
            <div style={s.card}>
              <h2 style={s.h2}>Items Ordered</h2>
              {items.length === 0 && (
                <p style={s.muted}>No item details available.</p>
              )}
              {items.map((item, idx) => {
                const imgUrl = (() => {
                  try { const a = JSON.parse(item.ImageURLs || item.imageurls || '[]'); return a[0]; } catch { return null; }
                })();
                return (
                  <div key={item.OrderItemID || item.ProductID || idx} style={{
                    display: 'flex', gap: 16, padding: '16px 0',
                    borderBottom: idx < items.length - 1 ? '1px solid #eee' : 'none'
                  }}>
                    {/* Product Image */}
                    <div style={{ width: 100, height: 100, flexShrink: 0, border: '1px solid #ddd', borderRadius: 6, overflow: 'hidden', background: '#f8f8f8' }}>
                      {imgUrl ? (
                        <img src={imgUrl} alt={item.Name || item.ProductName} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={e => e.target.src = 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=200'} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>📦</div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div style={{ flex: 1 }}>
                      <Link to={`/product/${item.ProductID}`} style={{ fontSize: 15, fontWeight: 600, color: '#0066c0', textDecoration: 'none', display: 'block', marginBottom: 4 }}>
                        {item.Name || item.ProductName || 'Product'}
                      </Link>
                      {item.Brand && <p style={{ ...s.muted, margin: '0 0 4px' }}>Brand: {item.Brand}</p>}
                      <p style={{ ...s.muted, margin: '0 0 8px' }}>Qty: {item.Quantity}</p>
                      <p style={{ fontSize: 15, fontWeight: 700, color: '#0F1111', margin: 0 }}>
                        ₹{fmt(item.Quantity * item.UnitPrice)}
                        <span style={{ fontSize: 12, color: '#565959', fontWeight: 400, marginLeft: 6 }}>(₹{fmt(item.UnitPrice)} each)</span>
                      </p>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
                      {order.Status === 'delivered' && (
                        <Link to={`/product/${item.ProductID}`} style={{ ...s.btn, ...s.btnOutline, textDecoration: 'none', textAlign: 'center', fontSize: 12 }}>
                          Write a Review
                        </Link>
                      )}
                      <button style={{ ...s.btn, ...s.btnOutline, fontSize: 12 }} onClick={() => navigate(`/product/${item.ProductID}`)}>
                        Buy Again
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Shipping Address */}
            {Object.keys(addr).length > 0 && (
              <div style={s.card}>
                <h2 style={s.h2}>Shipping Address</h2>
                <div style={{ fontSize: 14, color: '#0F1111', lineHeight: 1.8 }}>
                  <strong>{addr.fullName}</strong><br />
                  {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
                  {addr.city}, {addr.state} — {addr.pinCode}<br />
                  {addr.country || 'India'}<br />
                  <span style={s.muted}>📞 {addr.phone}</span>
                </div>
              </div>
            )}

            {/* Shipping Info */}
            {shipping && (
              <div style={s.card}>
                <h2 style={s.h2}>Shipment Details</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 14 }}>
                  {[
                    ['Carrier', shipping.Carrier],
                    ['Status', shipping.ShippingStatus],
                    ['Tracking #', shipping.TrackingNumber],
                    ['Est. Delivery', fmtDate(shipping.EstimatedDeliveryDate)],
                  ].map(([k, v]) => v && (
                    <div key={k}>
                      <span style={s.muted}>{k}:</span>{' '}
                      <strong style={{ color: '#0F1111' }}>{v}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Right Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Order Summary */}
            <div style={s.card}>
              <h3 style={s.h3}>Order Summary</h3>
              {[
                ['Order ID', `#${order.OrderID || id}`],
                ['Date', fmtDate(order.OrderDate || order.orderdate)],
                ['Payment', order.PaymentMethod || order.paymentmethod || '—'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                  <span style={s.muted}>{k}</span>
                  <span style={{ fontWeight: 500, color: '#0F1111', textTransform: 'capitalize' }}>{v}</span>
                </div>
              ))}
              <div style={s.divider} />
              {[
                ['Subtotal', `₹${fmt(order.SubTotal || order.subtotal)}`],
                ['Shipping', Number(order.ShippingAmount || order.shippingamount) === 0 ? '🆓 Free' : `₹${fmt(order.ShippingAmount || order.shippingamount)}`],
                ['Tax (GST)', `₹${fmt(order.TaxAmount || order.taxamount)}`],
                ...(Number(order.DiscountAmount || order.discountamount) > 0 ? [['Discount', `-₹${fmt(order.DiscountAmount || order.discountamount)}`]] : []),
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                  <span style={s.muted}>{k}</span>
                  <span style={{ color: k === 'Discount' ? '#007600' : '#0F1111' }}>{v}</span>
                </div>
              ))}
              <div style={s.divider} />
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 16, fontWeight: 700 }}>
                <span>Order Total</span>
                <span style={{ color: '#B12704' }}>₹{fmt(order.TotalAmount || order.totalamount)}</span>
              </div>
            </div>

            {/* Actions */}
            <div style={s.card}>
              <h3 style={s.h3}>Order Actions</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {['pending', 'confirmed'].includes(order.Status?.toLowerCase()) && (
                  <button onClick={handleCancel} disabled={cancelling}
                    style={{ ...s.btn, ...s.btnDanger, width: '100%' }}>
                    {cancelling ? 'Cancelling…' : '✕ Cancel Order'}
                  </button>
                )}
                {order.Status?.toLowerCase() === 'delivered' && (
                  <button style={{ ...s.btn, ...s.btnOutline, width: '100%' }}>
                    ↩ Return Items
                  </button>
                )}
                {shipping?.TrackingNumber && (
                  <button style={{ ...s.btn, ...s.btnPrimary, width: '100%' }}>
                    📦 Track Package
                  </button>
                )}
                <button onClick={() => navigate('/orders')} style={{ ...s.btn, width: '100%', background: '#fff' }}>
                  ← Back to Orders
                </button>
              </div>
            </div>

            {/* Help */}
            <div style={s.card}>
              <h3 style={s.h3}>Need Help?</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {['Contact Support', 'Report a Problem', 'Return Policy'].map(item => (
                  <div key={item} style={{ fontSize: 13, color: '#0066c0', cursor: 'pointer', padding: '4px 0' }}>
                    › {item}
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
