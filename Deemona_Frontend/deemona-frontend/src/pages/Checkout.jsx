import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Orders, Payments, Addresses } from '../api/index.js';

// Payment methods with SVG logos
const PHONEPE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="36" height="20"><rect width="48" height="48" rx="8" fill="#5f259f"/><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="10" font-family="Arial" font-weight="bold">PhonePe</text></svg>`;
const GPAY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="white"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#1a73e8" font-size="11" font-family="Arial" font-weight="bold">GPay</text></svg>`;
const PAYTM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="#002970"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="11" font-family="Arial" font-weight="bold">Paytm</text></svg>`;
const UPI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="white" stroke="#eee"/><text x="50%" y="40%" dominant-baseline="middle" text-anchor="middle" fill="#ff6b00" font-size="8" font-family="Arial" font-weight="bold">Powered by</text><text x="50%" y="72%" dominant-baseline="middle" text-anchor="middle" fill="#1a1f71" font-size="12" font-family="Arial" font-weight="bold">UPI</text></svg>`;
const VISA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="#1a1f71"/><text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="16" font-family="Arial" font-weight="bold" font-style="italic">VISA</text></svg>`;
const MC_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 32" width="36" height="22"><rect width="50" height="32" rx="4" fill="white" stroke="#eee"/><circle cx="19" cy="16" r="11" fill="#EB001B"/><circle cx="31" cy="16" r="11" fill="#F79E1B"/><path d="M25 8.5a11 11 0 0 1 0 15 11 11 0 0 1 0-15z" fill="#FF5F00"/></svg>`;
const AMEX_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="#007bc1"/><text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="10" font-family="Arial" font-weight="bold">AMEX</text></svg>`;
const RUPAY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="white" stroke="#eee"/><text x="50%" y="40%" dominant-baseline="middle" text-anchor="middle" fill="#1a6634" font-size="12" font-family="Arial" font-weight="bold">RuPay</text><rect x="10" y="20" width="60" height="4" rx="2" fill="#f37021"/></svg>`;
const MAESTRO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 32" width="36" height="22"><rect width="50" height="32" rx="4" fill="white" stroke="#eee"/><circle cx="19" cy="16" r="11" fill="#003473"/><circle cx="31" cy="16" r="11" fill="#e2001a" opacity="0.85"/><text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="7" font-family="Arial" font-weight="bold">maestro</text></svg>`;
const SBI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="#2d6a9f"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="12" font-family="Arial" font-weight="bold">SBI</text></svg>`;
const HDFC_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="#004c8f"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#e31837" font-size="10" font-family="Arial" font-weight="bold">HDFC</text></svg>`;
const ICICI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="white" stroke="#eee"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#f37021" font-size="10" font-family="Arial" font-weight="bold">ICICI</text></svg>`;
const AXIS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="#800000"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="10" font-family="Arial" font-weight="bold">AXIS</text></svg>`;

const LogoBadge = ({ svg }) => (
  <span style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', background:'#f8f8f8', border:'1px solid #e0e0e0', borderRadius:5, padding:'2px 4px', margin:'0 2px' }}
    dangerouslySetInnerHTML={{ __html: svg }} />
);

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',
    logos: [PHONEPE_SVG, GPAY_SVG, PAYTM_SVG, UPI_SVG] },
  { value: 'credit_card', label: 'Credit Card', desc: 'Visa, Mastercard, Amex, RuPay',
    logos: [VISA_SVG, MC_SVG, AMEX_SVG, RUPAY_SVG] },
  { value: 'debit_card', label: 'Debit Card', desc: 'All bank debit cards accepted',
    logos: [VISA_SVG, MC_SVG, RUPAY_SVG, MAESTRO_SVG] },
  { value: 'net_banking', label: 'Net Banking', desc: 'SBI, HDFC, ICICI, Axis & 50+ banks',
    logos: [SBI_SVG, HDFC_SVG, ICICI_SVG, AXIS_SVG] },
  { value: 'cod', label: 'Cash on Delivery', desc: '+₹29 handling fee applies',
    logos: [] },
];

function loadRazorpay() {
  return new Promise(resolve => {
    if (window.Razorpay) { resolve(true); return; }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload  = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

export default function Checkout() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user }  = useAuth();
  const { items, summary, clearCart } = useCart();
  const { add: toast } = useToast();

  const [addresses, setAddresses] = useState([]);
  const [selAddr,   setSelAddr]   = useState(null);
  const [payMethod, setPayMethod] = useState('upi');
  const [placing,   setPlacing]   = useState(false);
  const [newAddr,   setNewAddr]   = useState(false);
  const [addr, setAddr] = useState({ fullName: '', phone: '', line1: '', city: '', state: '', pinCode: '', country: 'India' });

  const discount  = location.state?.discount;
  const discAmt   = discount?.discountAmount || discount?.savings || 0;
  const subtotal  = summary.subtotal || 0;
  const shipping  = subtotal >= 499 ? 0 : 49;
  const total     = Math.max(0, subtotal - discAmt) + shipping + (payMethod === 'cod' ? 29 : 0);

  useEffect(() => {
    Addresses.list().then(d => {
      const list = d.data || [];
      setAddresses(list);
      const def = list.find(a => a.IsDefault) || list[0];
      if (def) setSelAddr(def.AddressID);
      else setNewAddr(true);
    }).catch(() => setNewAddr(true));
  }, []);

  const placeOrder = async () => {
    if (!selAddr && !newAddr) { toast('Select a delivery address', 'error'); return; }
    if (items.length === 0)   { toast('Your cart is empty', 'error'); return; }

    setPlacing(true);
    try {
      const shippingAddress = selAddr
        ? (() => { const a = addresses.find(x => x.AddressID === selAddr); return JSON.stringify(a); })()
        : JSON.stringify(addr);

      // 1. Place order
      const orderRes = await Orders.place({
        items:           items.map(i => ({ productID: i.ProductID, quantity: i.Quantity })),
        shippingAddress,
        paymentMethod:   payMethod,
        ...(discount?.couponCode && { couponCode: discount.couponCode }),
        shippingOption:  'standard',
      });
      const orderData = orderRes.data;
      const orderID   = orderData.orderID;

      if (payMethod === 'cod') {
        clearCart();
        toast('Order placed! Pay on delivery.', 'success');
        navigate(`/orders/${orderID}`);
        return;
      }

      // 2. Initiate gateway payment
      const payRes    = await Payments.initiate({ orderID, gateway: 'razorpay' });
      const payData   = payRes.data;

      const loaded = await loadRazorpay();
      if (!loaded) { toast('Payment gateway unavailable. Try again.', 'error'); setPlacing(false); return; }

      // 3. Open Razorpay modal
      const rzp = new window.Razorpay({
        key:         payData.keyID || import.meta.env.VITE_RAZORPAY_KEY_ID,
        order_id:    payData.gatewayOrderID,
        amount:      Math.round(total * 100),
        currency:    'INR',
        name:        'Deemona',
        description: `Order #${orderID}`,
        prefill:     payData.prefill || { name: user?.FirstName, email: user?.Email, contact: user?.PhoneNumber },
        theme:       { color: '#c9973a' },

        handler: async response => {
          try {
            // 4. Verify signature server-side
            await Payments.verify({
              orderID,
              gateway:          'razorpay',
              gatewayOrderID:   response.razorpay_order_id,
              gatewayPaymentID: response.razorpay_payment_id,
              signature:        response.razorpay_signature,
            });
            clearCart();
            toast('Payment successful! Order confirmed.', 'success');
            navigate(`/orders/${orderID}`);
          } catch (e) {
            toast(e?.error || 'Payment verification failed', 'error');
            navigate(`/orders/${orderID}`);
          }
        },

        modal: { ondismiss: () => { setPlacing(false); toast('Payment cancelled', 'info'); } }
      });

      rzp.on('payment.failed', e => {
        toast(`Payment failed: ${e.error?.description || 'Unknown error'}`, 'error');
        setPlacing(false);
      });

      rzp.open();

    } catch (e) {
      toast(e?.error || 'Could not place order', 'error');
      setPlacing(false);
    }
  };

  return (
    <div className="page-enter">
      <div className="container" style={{ padding: '40px 24px' }}>
        <h1 style={{ fontFamily: 'var(--display)', fontSize: 36, fontWeight: 700, marginBottom: 32 }}>
          Secure <em style={{ color: 'var(--gold)', fontStyle: 'italic' }}>Checkout</em>
        </h1>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Delivery address */}
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 16 }}>Delivery Address</h3>

              {addresses.map(a => (
                <label key={a.AddressID} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
                  <input type="radio" name="addr" checked={selAddr === a.AddressID && !newAddr} onChange={() => { setSelAddr(a.AddressID); setNewAddr(false); }} style={{ accentColor: 'var(--gold)', marginTop: 3 }}/>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{a.FullName} <span className="badge badge-gray" style={{ fontSize: 10 }}>{a.AddressType}</span></div>
                    <div style={{ fontSize: 13, color: 'var(--sub)', marginTop: 2 }}>{a.Line1}{a.Line2 ? ', ' + a.Line2 : ''}, {a.City}, {a.State} — {a.PinCode}</div>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>{a.Phone}</div>
                  </div>
                </label>
              ))}

              <label style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', cursor: 'pointer' }}>
                <input type="radio" name="addr" checked={newAddr} onChange={() => { setNewAddr(true); setSelAddr(null); }} style={{ accentColor: 'var(--gold)' }}/>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--gold)' }}>+ Add New Address</span>
              </label>

              {newAddr && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                  {[['fullName','Full Name',''], ['phone','Phone Number',''], ['line1','Address Line 1',''], ['city','City',''], ['state','State',''], ['pinCode','PIN Code','']].map(([k,p]) => (
                    <div key={k} className="input-group" style={{ gridColumn: k === 'line1' ? 'span 2' : 'auto' }}>
                      <label className="input-label">{p}</label>
                      <input value={addr[k]} onChange={e => setAddr(a => ({ ...a, [k]: e.target.value }))} className="input" placeholder={p} required/>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment method */}
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 16 }}>Payment Method</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {PAYMENT_METHODS.map(m => (
                  <label key={m.value} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background .1s' }}>
                    <input type="radio" name="pay" value={m.value} checked={payMethod === m.value} onChange={() => setPayMethod(m.value)} style={{ accentColor: 'var(--gold)', width: 18, height: 18 }}/>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{m.label}</span>
                        {m.value === 'cod' && <span style={{ fontSize: 18 }}>💵</span>}
                        {m.value === 'net_banking' && <span style={{ fontSize: 18 }}>🏦</span>}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{m.desc}</div>
                      {m.logos && m.logos.length > 0 && (
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap', marginTop: 8 }}>
                          {m.logos.map((svg, i) => <LogoBadge key={i} svg={svg} />)}
                        </div>
                      )}
                      {m.value === 'cod' && (
                        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 22 }}>💵</span>
                          <span style={{ fontSize: 12, color: '#007600', fontWeight: 600 }}>Pay on delivery</span>
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Order summary */}
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, position: 'sticky', top: 100 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 16 }}>Order Summary</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginBottom: 20, maxHeight: 240, overflowY: 'auto' }}>
              {items.map(item => (
                <div key={item.CartItemID} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                  <div style={{ flex: 1, color: 'var(--ink)', fontWeight: 500 }}>{item.ProductName || item.Name}</div>
                  <div style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>×{item.Quantity} · ₹{((item.Price || item.UnitPrice) * item.Quantity)?.toLocaleString('en-IN')}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                ['Subtotal', `₹${subtotal.toLocaleString('en-IN')}`],
                ['Shipping', shipping === 0 ? '🆓 Free' : `₹${shipping}`],
                ...(discAmt > 0 ? [['Discount', `-₹${discAmt.toLocaleString('en-IN')}`]] : []),
                ...(payMethod === 'cod' ? [['COD handling', '₹29']] : []),
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--sub)' }}>{k}</span>
                  <span style={{ fontWeight: 600, color: k === 'Discount' ? 'var(--green)' : 'inherit' }}>{v}</span>
                </div>
              ))}
              <div style={{ borderTop: '2px solid var(--border)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 800 }}>
                <span>Total</span>
                <span>₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button onClick={placeOrder} disabled={placing} className="btn btn-gold btn-lg" style={{ width: '100%', justifyContent: 'center', marginTop: 20 }}>
              {placing ? 'Processing…' : payMethod === 'cod' ? 'OK Place Order (COD)' : `🔒 Pay ₹${total.toLocaleString('en-IN')}`}
            </button>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              {[UPI_SVG, VISA_SVG, MC_SVG, RUPAY_SVG].map((svg, i) => <LogoBadge key={i} svg={svg} />)}
            </div>
            <p style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginTop: 10 }}>
              🔒 Secured by Razorpay. Your payment info is never stored.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
