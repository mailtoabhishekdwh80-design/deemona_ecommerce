content = """import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Orders as OrdersAPI } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';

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
    const date = estimatedDelivery ? new Date(estimatedDelivery).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) : null;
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

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding:60, fontFamily:'Arial,sans-serif', color:'#565959' }}>Loading your orders\u2026</div>;

  return (
    <>
      <style>{\`
        .op { max-width:1100px; margin:0 auto; padding:20px 16px; font-family:Arial,sans-serif; font-size:14px; color:#0F1111; }
        .op-bc { font-size:12px; color:#565959; margin-bottom:14px; }
        .op-bc a { color:#007185; text-decoration:none; cursor:pointer; }
        .op-bc a:hover { color:#C7511F; text-decoration:underline; }
        .op-hdr { display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px; }
        .op-hdr h1 { font-size:28px; font-weight:400; margin:0; }
        .op-ss { display:flex; gap:8px; align-items:center; }
        .op-sb { position:relative; }
        .op-sb input { width:340px; height:39px; padding:7px 12px 7px 38px; border:1px solid #888C8C; border-radius:4px; font-size:14px; outline:none; }
        .op-sb input:focus { border-color:#FF6B35; box-shadow:0 0 0 3px rgba(255,107,53,.1); }
        .op-si { position:absolute; left:10px; top:50%; transform:translateY(-50%); font-size:16px; pointer-events:none; }
        .op-sbtn { height:39px; padding:0 24px; background:#0F1111; color:#fff; border:none; border-radius:4px; font-size:14px; cursor:pointer; }
        .op-sbtn:hover { background:#37475A; }
        .op-tabs { display:flex; border-bottom:1px solid #D5D9D9; margin-bottom:16px; }
        .op-tab { padding:12px 20px; background:none; border:none; border-bottom:3px solid transparent; margin-bottom:-1px; font-size:14px; font-weight:400; color:#0F1111; cursor:pointer; }
        .op-tab:hover { color:#C7511F; }
        .op-tab.active { color:#C7511F; font-weight:700; border-bottom-color:#C7511F; }
        .op-fr { display:flex; align-items:center; gap:8px; margin-bottom:24px; font-size:14px; }
        .op-fr select { padding:6px 28px 6px 12px; border:1px solid #D5D9D9; border-radius:8px; background:#F0F2F2 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M0 0l6 8 6-8z' fill='%23555'/%3E%3C/svg%3E") no-repeat right 10px center; appearance:none; font-size:14px; cursor:pointer; }
        .op-card { border:1px solid #D5D9D9; border-radius:8px; overflow:hidden; background:#fff; margin-bottom:22px; animation:opFade .3s ease-out; }
        @keyframes opFade { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        .op-ch { display:flex; justify-content:space-between; align-items:flex-start; padding:14px 18px; background:#F0F2F2; border-bottom:1px solid #D5D9D9; }
        .op-ig { display:flex; gap:40px; flex-wrap:wrap; }
        .op-lbl { font-size:11px; color:#565959; text-transform:uppercase; letter-spacing:.3px; font-weight:700; margin-bottom:2px; }
        .op-val { font-size:13px; color:#0F1111; }
        .op-ship { color:#007185; cursor:pointer; display:inline-flex; align-items:center; gap:4px; }
        .op-ship:hover { color:#C7511F; text-decoration:underline; }
        .op-ns { text-align:right; }
        .op-num { font-size:12px; color:#565959; margin-bottom:4px; }
        .op-hl { display:flex; align-items:center; gap:8px; font-size:13px; }
        .op-link { color:#007185; cursor:pointer; background:none; border:none; font-size:13px; padding:0; }
        .op-link:hover { color:#C7511F; text-decoration:underline; }
        .op-sep { color:#DDD; }
        .op-st { padding:16px 18px 4px; }
        .op-stxt { font-size:18px; font-weight:700; margin:0 0 4px; }
        .op-ir { display:flex; justify-content:space-between; padding:16px 18px; border-top:1px solid #E7E7E7; align-items:flex-start; gap:16px; }
        .op-il { display:flex; gap:16px; flex:1; }
        .op-img { width:130px; height:130px; object-fit:contain; background:#fff; border:1px solid #E7E7E7; border-radius:4px; flex-shrink:0; }
        .op-ph { width:130px; height:130px; background:#F5F5F5; border:1px solid #E7E7E7; border-radius:4px; display:flex; align-items:center; justify-content:center; font-size:40px; flex-shrink:0; }
        .op-pn { font-size:14px; line-height:1.5; color:#007185; text-decoration:none; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
        .op-pn:hover { color:#C7511F; text-decoration:underline; }
        .op-ic { font-size:12px; color:#565959; margin-top:6px; }
        .op-ac { display:flex; flex-direction:column; gap:8px; min-width:240px; flex-shrink:0; }
        .op-bp { width:100%; height:31px; padding:0 12px; border-radius:8px; font-size:13px; cursor:pointer; background:#FFD814; border:1px solid #FCD200; color:#0F1111; }
        .op-bp:hover { background:#F7CA00; }
        .op-bs { width:100%; height:31px; padding:0 12px; border-radius:8px; font-size:13px; cursor:pointer; background:#fff; border:1px solid #D5D9D9; color:#0F1111; }
        .op-bs:hover { background:#F7FAFA; border-color:#A0A0A0; }
        .op-bp:active,.op-bs:active { transform:scale(.98); }
        .op-empty { text-align:center; padding:60px 20px; color:#565959; }
        @media(max-width:768px){
          .op-ir{flex-direction:column}
          .op-ac{width:100%;min-width:unset}
          .op-sb input{width:200px}
          .op-ig{gap:16px}
        }
      \`}</style>

      <div style={{ background:'#fff', minHeight:'100vh' }}>
        <div className="op">

          <div className="op-bc">
            <a onClick={() => navigate('/')}>Your Account</a>
            <span style={{ margin:'0 6px', color:'#555' }}>&#8250;</span>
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
              <button key={v} className={\`op-tab\${activeTab===v?' active':''}\`} onClick={() => setActiveTab(v)}>{l}</button>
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
              <p>You haven't placed any orders yet.</p>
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
                    <div><div className="op-lbl">ORDER PLACED</div><div className="op-val">{order.orderDate}</div></div>
                    <div><div className="op-lbl">TOTAL</div><div className="op-val">&#8377;{order.total.toLocaleString('en-IN',{minimumFractionDigits:2})}</div></div>
                    <div><div className="op-lbl">SHIP TO</div><div className="op-val op-ship">{order.shipTo} <span style={{fontSize:10}}>&#9660;</span></div></div>
                  </div>
                  <div className="op-ns">
                    <div className="op-num">ORDER # {order.orderId}</div>
                    <div className="op-hl">
                      <button className="op-link" onClick={() => navigate(\`/orders/\${order.orderId}\`)}>View order details</button>
                      <span className="op-sep">|</span>
                      <button className="op-link">Invoice <span style={{fontSize:10}}>&#9660;</span></button>
                    </div>
                  </div>
                </div>

                <div className="op-st">
                  <p className="op-stxt" style={{ color:scol }}>{stxt}</p>
                </div>

                <div className="op-ir">
                  <div className="op-il">
                    {order.productImage
                      ? <img src={order.productImage} alt={order.productName} className="op-img" onError={e=>e.target.className='op-ph'} />
                      : <div className="op-ph">&#128230;</div>
                    }
                    <div>
                      <Link to={\`/orders/\${order.orderId}\`} className="op-pn">{order.productName}</Link>
                      <p className="op-ic">{order.itemCount} {order.itemCount===1?'item':'items'}</p>
                    </div>
                  </div>
                  <div className="op-ac">
                    {isShipped && <button className="op-bp" onClick={() => navigate(\`/orders/\${order.orderId}\`)}>Track package</button>}
                    {canCancel  && <button className="op-bs" onClick={() => handleCancel(order.orderId)}>Request cancellation</button>}
                    {isDelivered && <>
                      <button className="op-bs" onClick={() => navigate(\`/orders/\${order.orderId}\`)}>Return or replace items</button>
                      <button className="op-bs">Write a product review</button>
                      <button className="op-bs">Leave seller feedback</button>
                    </>}
                    <button className="op-bs" onClick={() => navigate(\`/orders/\${order.orderId}\`)}>View order details</button>
                    {isActive && <button className="op-bs" onClick={() => navigate(\`/orders/\${order.orderId}\`)}>View or edit order</button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default Orders;
"""

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(content)
print("Done! Lines:", len(content.splitlines()))
