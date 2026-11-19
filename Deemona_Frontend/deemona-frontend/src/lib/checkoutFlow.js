// lib/checkoutFlow.js — placing an order and paying for it. Used by the Checkout page and by the Deemona AI checkout card,
// so both behave the same way.
import { Orders, Payments } from '../api/index.js';

// Saved addresses can arrive double-wrapped and with lowercase DB column names; normalise to one shape.
export const normAddr = (a) => ({
  ...a,
  fullName:     a.fullName     ?? a.fullname     ?? '',
  phone:        a.phone        ?? a.phonenumber  ?? '',
  addressLine1: a.addressLine1 ?? a.addressline1 ?? a.line1 ?? '',
  city:         a.city         ?? '',
  state:        a.state        ?? '',
  postalCode:   a.postalCode   ?? a.postalcode   ?? a.pinCode ?? a.pincode ?? '',
  country:      a.country      ?? 'India',
});

// `value` is exactly what the order API accepts (it rejects anything else with a 422).
export const PAYMENT_METHODS = [
  { value: 'upi',         label: 'UPI',                                  desc: 'Pay with UPI apps like PhonePe, GPay, Paytm', icon: '📱', badges: ['PhonePe', 'Google Pay', 'Paytm', 'BHIM UPI'] },
  { value: 'credit_card', label: 'Credit or debit card',                 desc: 'Visa, Mastercard, Rupay and more',           icon: '💳', badges: ['Visa', 'Mastercard', 'Rupay', 'American Express'] },
  { value: 'net_banking', label: 'Net Banking',                          desc: 'All Indian banks',                           icon: '🏦', badges: [] },
  { value: 'cod',         label: 'Cash on Delivery/Pay on Delivery',     desc: 'Pay in cash or UPI when you receive',        icon: '💵', badges: [] },
];

export const loadRazorpay = () => new Promise(resolve => {
  if (window.Razorpay) { resolve(true); return; }
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = () => resolve(true);
  s.onerror = () => resolve(false);
  document.body.appendChild(s);
});

// Opens the Razorpay window for an order that already exists. Resolves with one of:
//   { kind: 'paid' }                      payment verified, order confirmed
//   { kind: 'verify_failed', error }      the customer paid but we could not confirm it yet
//   { kind: 'cancelled' }                 the customer closed the window without paying
//   { kind: 'gateway_unavailable' }       the payment window could not load
// `onPaymentFailed(reason)` is called when a card is declined; the window stays open so they can try again.
export async function payForOrder(orderID, { onPaymentFailed } = {}) {
  const payRes = await Payments.initiate({ orderID, gateway: 'razorpay' });
  const payData = payRes.data;
  const loaded = await loadRazorpay();
  if (!loaded) return { kind: 'gateway_unavailable', orderID };

  return new Promise(resolve => {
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
          resolve({ kind: 'paid', orderID });
        } catch (e) {
          resolve({ kind: 'verify_failed', orderID, error: e?.error || 'Payment verification failed' });
        }
      },
      modal: { ondismiss: () => resolve({ kind: 'cancelled', orderID }) },
    });
    rzp.on('payment.failed', e => onPaymentFailed?.(e.error?.description || 'Unknown error'));
    rzp.open();
  });
}

// Places the order, then pays unless it is Cash on Delivery. Throws the API error if the order cannot be placed.
// Resolves like payForOrder, plus { kind: 'cod' } for Cash on Delivery.
export async function placeAndPay({ items, shippingAddress, payMethod, onPaymentFailed }) {
  const orderRes = await Orders.place({
    items: items.map(i => ({ productID: i.productID, quantity: i.quantity })),
    shippingAddress,
    paymentMethod: payMethod,
    shippingOption: 'standard',
  });
  const orderID = orderRes.data.orderID;
  const info = { orderID, total: orderRes.data.totalAmount };
  if (payMethod === 'cod') return { kind: 'cod', ...info };
  return { ...(await payForOrder(orderID, { onPaymentFailed })), ...info };
}
