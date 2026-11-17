// pages/Checkout.jsx - Amazon.in Style Checkout
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Orders, Payments, Addresses } from '../api/index.js';

// Saved addresses can arrive double-wrapped and with lowercase DB column names; normalise to one shape.
const normAddr = (a) => ({
  ...a,
  fullName:     a.fullName     ?? a.fullname     ?? '',
  phone:        a.phone        ?? a.phonenumber  ?? '',
  addressLine1: a.addressLine1 ?? a.addressline1 ?? a.line1 ?? '',
  city:         a.city         ?? '',
  state:        a.state        ?? '',
  postalCode:   a.postalCode   ?? a.postalcode   ?? a.pinCode ?? a.pincode ?? '',
  country:      a.country      ?? 'India',
});

export default function Checkout() {
  const navigate = useNavigate();
  const { items, summary, clearCart } = useCart();
  const total = summary?.total || 0;
  const { user } = useAuth();
  const { add: toast } = useToast();
  
  const [addresses, setAddresses] = useState([]);
  const [selAddr, setSelAddr] = useState(null);
  const [payMethod, setPayMethod] = useState('upi');
  const [placing, setPlacing] = useState(false);
  const [newAddr, setNewAddr] = useState(false);
  const [addr, setAddr] = useState({ fullName: '', phone: '', line1: '', city: '', state: '', pinCode: '', country: 'India' });

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    const fetchAddr = async () => {
      try {
        const res = await Addresses.list();
        const raw = res.data?.data || res.data || [];
        const list = (Array.isArray(raw[0]) ? raw[0] : raw).map(normAddr);
        setAddresses(list);
        if (list.length > 0) setSelAddr(list[0]); else setNewAddr(true);
      } catch (e) {
        console.error('Address loading failed:', e);
        setNewAddr(true);
      }
    };
    fetchAddr();
  }, [user, navigate]);

  const loadRazorpay = () => new Promise(resolve => {
    if (window.Razorpay) { resolve(true); return; }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

  const placeOrder = async () => {
    if (!selAddr && !(addr.fullName && addr.phone && addr.line1 && addr.city && addr.state && addr.pinCode)) { toast('Please fill in your delivery address', 'error'); return; }
    if (items.length === 0) { toast('Your cart is empty', 'error'); return; }
    setPlacing(true);
    try {
      const shippingAddress = selAddr
        ? { ...selAddr, pinCode: selAddr.postalCode }
        : { fullName: addr.fullName, phone: addr.phone, addressLine1: addr.line1, city: addr.city, state: addr.state, postalCode: addr.pinCode, pinCode: addr.pinCode, country: addr.country };
      
      const orderRes = await Orders.place({
        items: items.map(i => ({ productID: i.ProductID, quantity: i.Quantity })),
        shippingAddress,
        paymentMethod: payMethod,
        shippingOption: 'standard',
      });
      const orderID = orderRes.data.orderID;

      if (payMethod === 'cod') {
        clearCart();
        toast('Order placed! Pay on delivery.', 'success');
        navigate(`/orders/${orderID}`);
        return;
      }

      const payRes = await Payments.initiate({ orderID, gateway: 'razorpay' });
      const payData = payRes.data;
      const loaded = await loadRazorpay();
      if (!loaded) { toast('Payment gateway unavailable. Try again.', 'error'); setPlacing(false); return; }
      
      const rzp = new window.Razorpay({
        key: payData.keyID || import.meta.env.VITE_RAZORPAY_KEY_ID,
        order_id: payData.gatewayOrderID,
        theme: { color: '#f0c14b' },
        handler: async response => {
          try {
            await Payments.verify({
              orderID,
              gateway: 'razorpay',
              gatewayOrderID: response.razorpay_order_id,
              gatewayPaymentID: response.razorpay_payment_id,
              signature: response.razorpay_signature,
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

  const PAYMENT_METHODS = [
    { 
      value: 'upi', 
      label: 'UPI', 
      desc: 'Pay with UPI apps like PhonePe, GPay, Paytm',
      icon: '📱',
      badges: ['PhonePe', 'Google Pay', 'Paytm', 'BHIM UPI']
    },
    { 
      value: 'credit_card', 
      label: 'Credit or debit card', 
      desc: 'Visa, Mastercard, Rupay and more',
      icon: '💳',
      badges: ['Visa', 'Mastercard', 'Rupay', 'American Express']
    },
    { 
      value: 'netbanking', 
      label: 'Net Banking', 
      desc: 'All Indian banks',
      icon: '🏦',
      badges: []
    },
    { 
      value: 'cod', 
      label: 'Cash on Delivery/Pay on Delivery', 
      desc: 'Pay in cash or UPI when you receive',
      icon: '💵',
      badges: []
    }
  ];

  return (
    <div style={{ backgroundColor: '#f0f2f2', minHeight: '100vh', paddingBottom: 40 }}>
      {/* Header Strip */}
      <div style={{ backgroundColor: '#f0f2f2', padding: '14px 16px', borderBottom: '1px solid #ddd' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div onClick={() => navigate('/')} style={{ fontSize: 28, fontWeight: 'bold', color: '#111', cursor: 'pointer' }}>
            deemona<span style={{ color: '#ff9900' }}>.in</span>
          </div>
          <div style={{ fontSize: 13, color: '#565959', marginTop: 4 }}>Checkout</div>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '20px 16px' }}>
        
        {/* Delivery Address Section */}
        <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 24, marginBottom: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#c45500', marginBottom: 16 }}>1. Delivery address</h2>
          {selAddr && (
            <div style={{ padding: 16, border: '1px solid #ddd', borderRadius: 4, backgroundColor: '#f0f2f2' }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{selAddr.fullName}</div>
              <div style={{ fontSize: 13, color: '#565959' }}>
                {selAddr.addressLine1}, {selAddr.city}, {selAddr.state} {selAddr.postalCode}
              </div>
              <div style={{ fontSize: 13, color: '#565959', marginTop: 4 }}>Phone: {selAddr.phone}</div>
            </div>
          )}
          {!selAddr && newAddr && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[['fullName','Full name'],['phone','Phone'],['line1','Address line'],['city','City'],['state','State'],['pinCode','PIN code']].map(([k, label]) => (
                <input key={k} placeholder={label} value={addr[k]}
                  onChange={e => setAddr({ ...addr, [k]: e.target.value })}
                  style={{ padding: 10, border: '1px solid #bbb', borderRadius: 4, fontSize: 14, gridColumn: k === 'line1' ? '1 / span 2' : undefined }} />
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
          {/* Left Column - Payment Methods */}
          <div>
            <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#c45500', marginBottom: 16 }}>2. Payment method</h2>
              
              <div style={{ border: '1px solid #ddd', borderRadius: 4 }}>
                {PAYMENT_METHODS.map((m, idx) => (
                  <label 
                    key={m.value} 
                    style={{ 
                      display: 'block', 
                      padding: 14, 
                      borderBottom: idx < PAYMENT_METHODS.length - 1 ? '1px solid #ddd' : 'none',
                      cursor: 'pointer',
                      backgroundColor: payMethod === m.value ? '#f0f2f2' : '#fff'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <input 
                        type="radio" 
                        name="payment" 
                        value={m.value} 
                        checked={payMethod === m.value} 
                        onChange={() => setPayMethod(m.value)}
                        style={{ marginTop: 2, accentColor: '#f0c14b', width: 16, height: 16 }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 20 }}>{m.icon}</span>
                          <span style={{ fontSize: 14, fontWeight: 700 }}>{m.label}</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#565959', marginBottom: 8 }}>{m.desc}</div>
                        {m.badges.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {m.badges.map((badge, i) => (
                              <span key={i} style={{
                                fontSize: 11,
                                padding: '3px 8px',
                                backgroundColor: '#f0f2f2',
                                border: '1px solid #ddd',
                                borderRadius: 3,
                                color: '#111'
                              }}>
                                {badge}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div>
            <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 20, position: 'sticky', top: 20 }}>
              {/* Use this payment method button */}
              <button 
                onClick={placeOrder}
                disabled={placing}
                style={{
                  width: '100%',
                  padding: 11,
                  background: placing ? '#e7e9ec' : 'linear-gradient(to bottom, #f7dfa5, #f0c14b)',
                  border: '1px solid',
                  borderColor: placing ? '#adb1b8' : '#a88734 #9c7e31 #846a29',
                  borderRadius: 3,
                  color: '#111',
                  fontSize: 13,
                  cursor: placing ? 'not-allowed' : 'pointer',
                  marginBottom: 16,
                  fontWeight: '400',
                  boxShadow: placing ? 'none' : '0 1px 0 rgba(255,255,255,.4) inset'
                }}
              >
                {placing ? 'Processing...' : 'Use this payment method'}
              </button>

              <div style={{ borderTop: '1px solid #e7e7e7', paddingTop: 16 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Order Summary</h3>
                
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                    <span>Items:</span>
                    <span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                    <span>Delivery:</span>
                    <span style={{ color: '#007600', fontWeight: 600 }}>FREE</span>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid #e7e7e7', paddingTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: '#b12704' }}>
                    <span>Order Total:</span>
                    <span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Items Preview */}
              <div style={{ borderTop: '1px solid #e7e7e7', marginTop: 16, paddingTop: 16 }}>
                {items.slice(0, 3).map(item => (
                  <div key={item.ProductID} style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                    <img 
                      src={item.ImageURLs ? JSON.parse(item.ImageURLs)[0] : 'https://via.placeholder.com/60'} 
                      style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 4, border: '1px solid #ddd' }}
                      alt={item.Name}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, marginBottom: 4 }}>{item.Name}</div>
                      <div style={{ fontSize: 12, color: '#565959' }}>Qty: {item.Quantity}</div>
                    </div>
                  </div>
                ))}
                {items.length > 3 && (
                  <div style={{ fontSize: 12, color: '#007185', cursor: 'pointer', marginTop: 8 }}>
                    +{items.length - 3} more items
                  </div>
                )}
              </div>

              {/* Security Note */}
              <div style={{ fontSize: 11, color: '#565959', marginTop: 16, textAlign: 'center', lineHeight: 1.4 }}>
                <div style={{ marginBottom: 4 }}>🔒 Your transaction is secure</div>
                We protect your payment information using encryption
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}




