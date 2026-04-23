import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Orders as OrdersAPI } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';

const Orders = () => {
  const [activeTab, setActiveTab] = useState('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('past 3 months');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { add: toast } = useToast();

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await OrdersAPI.list();
      const raw = res?.data?.orders || res?.orders || [];
      const formatted = raw.map(order => ({
        orderId: order.orderid,
        orderDate: new Date(order.orderdate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
        total: parseFloat(order.totalamount || 0),
        shipTo: order.customername || 'Customer',
        status: order.status?.toLowerCase() || 'pending',
        itemCount: parseInt(order.itemcount || 0),
        productName: order.firstproductname || 'Order Items',
        productImage: (() => { try { const a = JSON.parse(order.firstimageurls || '[]'); return Array.isArray(a) ? a[0] : null; } catch { return null; } })(),
        estimatedDelivery: order.estimateddeliverydate,
      }));
      setOrders(formatted);
    } catch (err) {
      setError('Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await OrdersAPI.cancel(orderId);
      setOrders(prev => prev.map(o => o.orderId === orderId ? { ...o, status: 'cancelled' } : o));
      toast('Order cancelled successfully', 'success');
    } catch (err) {
      const msg = err?.error || err?.message || '';
      if (msg.includes('cannot')) {
        setOrders(prev => prev.map(o => o.orderId === orderId ? { ...o, status: 'cancelled' } : o));
        toast('Order has been cancelled', 'success');
      } else {
        toast(msg || 'Failed to cancel order', 'error');
      }
    }
  };

  const filteredOrders = orders.filter(order => {
    if (activeTab === 'not-shipped') return ['pending','confirmed','processing'].includes(order.status);
    if (activeTab === 'buy-again') return order.status === 'delivered';
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return order.productName?.toLowerCase().includes(q) || String(order.orderId).includes(q);
  });

  const statusLabel = (status, estimatedDelivery) => {
    const date = estimatedDelivery ? new Date(estimatedDelivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' }) : null;
    switch(status) {
      case 'delivered': return { text: 'Delivered', color: '#0F1111' };
      case 'shipped': return { text: date ? `Arriving ${date}` : 'Out for Delivery', color: '#007600' };
      case 'processing': return { text: date ? `Arriving ${date}` : 'Processing', color: '#007600' };
      case 'confirmed': return { text: 'Order Confirmed', color: '#007600' };
      case 'cancelled': return { text: 'Cancelled', color: '#B12704' };
      default: return { text: date ? `Arriving ${date}` : 'Order Received', color: '#007600' };
    }
  };

  const S = {
    page: { maxWidth: 1100, margin: '0 auto', padding: '20px 16px', fontFamily: 'Arial, sans-serif', fontSize: 14, color: '#0F1111' },
    breadcrumb: { fontSize: 12, color: '#565959', marginBottom: 14 },
    bLink: { color: '#007185', textDecoration: 'none', cursor: 'pointer' },
    h1: { fontSize: 28, fontWeight: 400, margin: '0 0 20px' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
    searchWrap: { display: 'flex', gap: 8 },
    searchInput: { width: 320, height: 39, padding: '7px 12px', border: '1px solid #888', borderRadius: 4, fontSize: 14, outline: 'none' },
    searchBtn: { height: 39, padding: '0 20px', background: '#0F1111', color: '#fff', border: 'none', borderRadius: 4, fontSize: 14, cursor: 'pointer' },
    tabs: { display: 'flex', borderBottom: '1px solid #D5D9D9', marginBottom: 16 },
    tab: (active) => ({ padding: '12px 20px', background: 'none', border: 'none', fontSize: 14, fontWeight: active ? 700 : 400, color: active ? '#C7511F' : '#0F1111', cursor: 'pointer', borderBottom: active ? '3px solid #C7511F' : '3px solid transparent', marginBottom: -1 }),
    filterRow: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 },
    select: { padding: '6px 28px 6px 12px', border: '1px solid #D5D9D9', borderRadius: 8, background: '#F0F2F2', fontSize: 14, cursor: 'pointer' },
    orderCard: { border: '1px solid #D5D9D9', borderRadius: 8, overflow: 'hidden', background: '#fff', marginBottom: 20 },
    orderHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '14px 18px', background: '#F0F2F2', borderBottom: '1px solid #D5D9D9' },
    infoGroup: { display: 'flex', gap: 36, flexWrap: 'wrap' },
    label: { fontSize: 11, color: '#565959', textTransform: 'uppercase', letterSpacing: '0.3px', fontWeight: 700, marginBottom: 2 },
    value: { fontSize: 13, color: '#0F1111' },
    orderNumSection: { textAlign: 'right' },
    orderNum: { fontSize: 12, color: '#565959', marginBottom: 4 },
    headerLinks: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 },
    hLink: { color: '#007185', textDecoration: 'none', cursor: 'pointer', background: 'none', border: 'none', fontSize: 13, padding: 0 },
    sep: { color: '#DDD' },
    statusRow: { padding: '16px 18px 0' },
    statusText: (color) => ({ fontSize: 18, fontWeight: 700, color, margin: 0 }),
    itemRow: { display: 'flex', justifyContent: 'space-between', padding: '16px 18px', borderTop: '1px solid #E7E7E7', alignItems: 'flex-start' },
    itemLeft: { display: 'flex', gap: 16, flex: 1, maxWidth: '65%' },
    itemImg: { width: 130, height: 130, objectFit: 'contain', border: '1px solid #E7E7E7', borderRadius: 4, background: '#fff', flexShrink: 0 },
    imgPlaceholder: { width: 130, height: 130, background: '#f5f5f5', border: '1px solid #E7E7E7', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, flexShrink: 0 },
    productName: { fontSize: 14, lineHeight: 1.5, color: '#007185', textDecoration: 'none', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
    actionsCol: { display: 'flex', flexDirection: 'column', gap: 8, minWidth: 220 },
    btnPrimary: { width: '100%', height: 31, padding: '0 12px', borderRadius: 8, fontSize: 13, cursor: 'pointer', background: '#FFD814', border: '1px solid #FCD200', color: '#0F1111' },
    btnSecondary: { width: '100%', height: 31, padding: '0 12px', borderRadius: 8, fontSize: 13, cursor: 'pointer', background: '#fff', border: '1px solid #D5D9D9', color: '#0F1111' },
    empty: { textAlign: 'center', padding: 60, color: '#565959' },
  };

  if (loading) return <div style={{ ...S.page, textAlign: 'center', padding: 60 }}>Loading your orders…</div>;

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <div style={S.page}>

        {/* Breadcrumb */}
        <div style={S.breadcrumb}>
          <span style={S.bLink} onClick={() => navigate('/')}>Your Account</span>
          {' › '}
          <span style={{ color: '#C7511F' }}>Your Orders</span>
        </div>

        {/* Header */}
        <div style={S.header}>
          <h1 style={S.h1}>Your Orders</h1>
          <div style={S.searchWrap}>
            <input style={S.searchInput} placeholder="Search all orders" value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && setSearchQuery(e.target.value)} />
            <button style={S.searchBtn}>Search Orders</button>
          </div>
        </div>

        {/* Tabs */}
        <div style={S.tabs}>
          {[['orders','Orders'],['buy-again','Buy Again'],['not-shipped','Not Yet Shipped']].map(([val, label]) => (
            <button key={val} style={S.tab(activeTab === val)} onClick={() => setActiveTab(val)}>{label}</button>
          ))}
        </div>

        {/* Filter */}
        <div style={S.filterRow}>
          <strong>{filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''} placed in</strong>
          <select style={S.select} value={timeFilter} onChange={e => setTimeFilter(e.target.value)}>
            {['past 30 days','past 3 months','past 6 months','2026','2025','2024'].map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        {/* Error */}
        {error && <div style={{ color: '#B12704', marginBottom: 16 }}>{error}</div>}

        {/* Orders */}
        {filteredOrders.length === 0 ? (
          <div style={S.empty}>
            <p style={{ fontSize: 18, marginBottom: 8 }}>No orders found</p>
            <p>Looks like you haven't placed any orders yet.</p>
            <button style={{ ...S.btnPrimary, width: 'auto', padding: '8px 20px', marginTop: 16, height: 'auto' }} onClick={() => navigate('/shop')}>
              Continue Shopping
            </button>
          </div>
        ) : (
          filteredOrders.map(order => {
            const { text: statusText, color: statusColor } = statusLabel(order.status, order.estimatedDelivery);
            const canCancel = ['pending','confirmed'].includes(order.status);
            const isDelivered = order.status === 'delivered';
            const isShipped = order.status === 'shipped';

            return (
              <div key={order.orderId} style={S.orderCard}>
                {/* Order Header */}
                <div style={S.orderHeader}>
                  <div style={S.infoGroup}>
                    <div>
                      <div style={S.label}>ORDER PLACED</div>
                      <div style={S.value}>{order.orderDate}</div>
                    </div>
                    <div>
                      <div style={S.label}>TOTAL</div>
                      <div style={S.value}>₹{order.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                    </div>
                    <div>
                      <div style={S.label}>SHIP TO</div>
                      <div style={{ ...S.value, color: '#007185', cursor: 'pointer' }}>{order.shipTo} ▼</div>
                    </div>
                  </div>
                  <div style={S.orderNumSection}>
                    <div style={S.orderNum}>ORDER # {order.orderId}</div>
                    <div style={S.headerLinks}>
                      <button style={S.hLink} onClick={() => navigate(`/orders/${order.orderId}`)}>View order details</button>
                      <span style={S.sep}>|</span>
                      <button style={S.hLink}>Invoice ▼</button>
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div style={S.statusRow}>
                  <p style={S.statusText(statusColor)}>{statusText}</p>
                </div>

                {/* Item */}
                <div style={S.itemRow}>
                  <div style={S.itemLeft}>
                    {order.productImage ? (
                      <img src={order.productImage} alt={order.productName} style={S.itemImg}
                        onError={e => e.target.style.display='none'} />
                    ) : (
                      <div style={S.imgPlaceholder}>📦</div>
                    )}
                    <div>
                      <Link to={`/orders/${order.orderId}`} style={S.productName}>
                        {order.productName}
                      </Link>
                      <p style={{ fontSize: 12, color: '#565959', marginTop: 6 }}>
                        {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={S.actionsCol}>
                    {(isShipped || isDelivered) && (
                      <button style={S.btnPrimary} onClick={() => navigate(`/orders/${order.orderId}`)}>
                        Track package
                      </button>
                    )}
                    {canCancel && (
                      <button style={S.btnSecondary} onClick={() => handleCancel(order.orderId)}>
                        Request cancellation
                      </button>
                    )}
                    {isDelivered && (
                      <button style={S.btnSecondary} onClick={() => navigate(`/orders/${order.orderId}`)}>
                        Return or replace items
                      </button>
                    )}
                    <button style={S.btnSecondary} onClick={() => navigate(`/orders/${order.orderId}`)}>
                      View order details
                    </button>
                    {isDelivered && (
                      <button style={S.btnSecondary}>
                        Write a product review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

      </div>
    </div>
  );
};

export default Orders;
