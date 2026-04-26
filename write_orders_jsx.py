jsx = """import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Orders as OrdersAPI } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import './Orders.css';

const Orders = () => {
  const [activeTab, setActiveTab] = useState('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('past 3 months');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { add: toast } = useToast();

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await OrdersAPI.list();
      const raw = res?.data?.orders || res?.orders || [];
      setOrders(raw.map(order => ({
        orderId: order.orderid,
        orderDate: new Date(order.orderdate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
        total: parseFloat(order.totalamount || 0),
        shipTo: order.customername || 'Customer',
        status: order.status?.toLowerCase() || 'pending',
        itemCount: parseInt(order.itemcount || 0),
        productName: order.firstproductname || 'Order Items',
        productImage: (() => { try { const a = JSON.parse(order.firstimageurls || '[]'); return Array.isArray(a) ? a[0] : null; } catch { return null; } })(),
        estimatedDelivery: order.estimateddeliverydate,
        deliveryNote: order.deliverynote || null,
      })));
    } catch { } finally { setLoading(false); }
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

  const getStatusLabel = (status, estimatedDelivery) => {
    const date = estimatedDelivery
      ? new Date(estimatedDelivery).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
      : null;
    switch (status) {
      case 'delivered':  return { text: 'Delivered', color: '#0F1111' };
      case 'shipped':    return { text: date ? 'Arriving ' + date : 'Out for Delivery', color: '#007600' };
      case 'processing': return { text: date ? 'Arriving ' + date : 'Processing', color: '#007600' };
      case 'confirmed':  return { text: 'Order Confirmed', color: '#007600' };
      case 'cancelled':  return { text: 'Cancelled', color: '#B12704' };
      default:           return { text: date ? 'Arriving ' + date : 'Order Received', color: '#007600' };
    }
  };

  const filtered = orders.filter(o => {
    if (activeTab === 'not-shipped') return ['pending','confirmed','processing'].includes(o.status);
    if (activeTab === 'buy-again')   return o.status === 'delivered';
    const q = searchQuery.toLowerCase();
    return !q || o.productName?.toLowerCase().includes(q) || String(o.orderId).includes(q);
  });

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:60, fontFamily:'Arial,sans-serif', color:'#565959' }}>
      Loading your orders...
    </div>
  );

  return (
    <div style={{ background:'#fff', minHeight:'100vh' }}>
      <div className="op">

        <div className="op-bc">
          <a onClick={() => navigate('/')}>Your Account</a>
          <span style={{ margin:'0 6px', color:'#555' }}>&rsaquo;</span>
          <span style={{ color:'#C7511F' }}>Your Orders</span>
        </div>

        <div className="op-hdr">
          <h1>Your Orders</h1>
          <div className="op-ss">
            <div className="op-sb">
              <span className="op-si">&#128269;</span>
              <input type="text" placeholder="Search all orders" value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && setSearchQuery(e.target.value)} />
            </div>
            <button className="op-sbtn">Search Orders</button>
          </div>
        </div>

        <div className="op-tabs">
          {[['orders','Orders'],['buy-again','Buy Again'],['not-shipped','Not Yet Shipped']].map(([v,l]) => (
            <button key={v} className={'op-tab' + (activeTab===v?' active':'')} onClick={() => setActiveTab(v)}>{l}</button>
          ))}
        </div>

        <div className="op-fr">
          <strong>{filtered.length} order{filtered.length!==1?'s':''} placed in</strong>
          <select value={timeFilter} onChange={e => setTimeFilter(e.target.value)}>
            {['past 30 days','past 3 months','past 6 months','2026','2025','2024'].map(v=>(
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="op-empty">
            <p style={{ fontSize:18, marginBottom:8 }}>No orders found</p>
            <p>You have not placed any orders yet.</p>
            <button className="op-bp" style={{ width:'auto', height:'auto', padding:'9px 20px', marginTop:16 }} onClick={() => navigate('/shop')}>
              Continue Shopping
            </button>
          </div>
        ) : filtered.map(order => {
          const { text: stxt, color: scol } = getStatusLabel(order.status, order.estimatedDelivery);
          const canCancel   = ['pending','confirmed'].includes(order.status);
          const isDelivered = order.status === 'delivered';
          const isShipped   = order.status === 'shipped';
          const isActive    = ['pending','confirmed','processing','shipped'].includes(order.status);

          return (
            <div key={order.orderId} className="op-card">
              <div className="op-ch">
                <div className="op-ig">
                  <div>
                    <div className="op-lbl">ORDER PLACED</div>
                    <div className="op-val">{order.orderDate}</div>
                  </div>
                  <div>
                    <div className="op-lbl">TOTAL</div>
                    <div className="op-val">&#8377;{order.total.toLocaleString('en-IN',{minimumFractionDigits:2})}</div>
                  </div>
                  <div>
                    <div className="op-lbl">SHIP TO</div>
                    <div className="op-val op-ship">{order.shipTo} <span style={{fontSize:10}}>&#9660;</span></div>
                  </div>
                </div>
                <div className="op-ns">
                  <div className="op-num">ORDER # {order.orderId}</div>
                  <div className="op-hl">
                    <button className="op-link" onClick={() => navigate('/orders/' + order.orderId)}>View order details</button>
                    <span className="op-sep">|</span>
                    <button className="op-link">Invoice <span style={{fontSize:10}}>&#9660;</span></button>
                  </div>
                </div>
              </div>

              <div className="op-st">
                <p className="op-stxt" style={{ color:scol }}>{stxt}</p>
                {isDelivered && <p className="op-dn">Package was handed to resident</p>}
              </div>

              <div className="op-ir">
                <div className="op-il">
                  {order.productImage
                    ? <img src={order.productImage} alt={order.productName} className="op-img" onError={e => { e.target.style.display='none'; }} />
                    : <div className="op-ph">&#128230;</div>
                  }
                  <div>
                    <Link to={'/orders/' + order.orderId} className="op-pn">{order.productName}</Link>
                    <p className="op-ic">{order.itemCount} {order.itemCount===1?'item':'items'}</p>
                  </div>
                </div>

                <div className="op-ac">
                  {(isShipped || isDelivered) && (
                    <button className="op-bp" onClick={() => navigate('/orders/' + order.orderId)}>Track package</button>
                  )}
                  {canCancel && (
                    <button className="op-bs" onClick={() => handleCancel(order.orderId)}>Request cancellation</button>
                  )}
                  {isDelivered && (
                    <>
                      <button className="op-bs" onClick={() => navigate('/orders/' + order.orderId)}>Return or replace items</button>
                      <button className="op-bs">Write a product review</button>
                      <button className="op-bs">Leave seller feedback</button>
                    </>
                  )}
                  <button className="op-bs" onClick={() => navigate('/orders/' + order.orderId)}>View order details</button>
                  {isActive && (
                    <button className="op-bs" onClick={() => navigate('/orders/' + order.orderId)}>View or edit order</button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

      </div>
    </div>
  );
};

export default Orders;
"""
with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(jsx)
print("JSX written! Lines:", len(jsx.splitlines()))
