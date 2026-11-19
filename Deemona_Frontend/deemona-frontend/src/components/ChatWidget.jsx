// components/ChatWidget.jsx — Deemona AI shopping assistant (floating chat)
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Addresses, AI, Auth } from '../api/index.js';
import { normAddr, PAYMENT_METHODS, placeAndPay, payForOrder } from '../lib/checkoutFlow.js';
import { LANGS, localeFor, getSavedLang, saveLang } from '../lib/languages.js';

const BASE = import.meta.env.VITE_API_URL || '/api';
const STORE_KEY = 'deemona_chat_v1';

const SUGGESTIONS = [
  'Phone under ₹20,000 with a good camera',
  'Compare two laptops for a student',
  'Gift ideas under ₹1,000',
  'मेरे लिए अच्छे रनिंग शूज़ सुझाओ',
];
const SUGGESTIONS_IN = ['Show my cart', 'Where is my order?', 'Phone under ₹20,000 with a good camera'];
const SUGGESTIONS_OUT = ['Sign me in', ...SUGGESTIONS.slice(0, 3)];

const WELCOME = {
  role: 'assistant',
  text: "Hi! I'm the Deemona Assistant. Tell me what you're looking for — in English, Hindi or your own language, by typing or by tapping the mic — and I'll find and compare products, add them to your cart, sign you in and check you out.",
};

const newId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const firstName = u => u?.firstName || u?.firstname || u?.FirstName || (u?.email ? String(u.email).split('@')[0] : '');

const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');

// Shows **bold** as bold text; everything else stays plain (no HTML is injected).
const renderText = text => String(text || '').split(/(\*\*[^*\n]+\*\*)/g).map((part, i) =>
  /^\*\*[^*\n]+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part.replace(/^#{1,6}\s+/gm, '')
);

// Plain text for the speech synthesizer: strip markdown bold/heading marks.
const speakableText = text => String(text || '').replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/^#{1,6}\s+/gm, '');

const loadSaved = () => {
  try { const s = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null'); return Array.isArray(s) && s.length ? s : [WELCOME]; }
  catch { return [WELCOME]; }
};

const SpeechRecognitionAPI = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
const speechSynthesisAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;

// Reads a Server-Sent Events stream from fetch and calls onEvent(name, data).
async function readSSE(res, onEvent) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf('\n\n')) !== -1) {
      const chunk = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      let event = 'message', data = '';
      for (const line of chunk.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      try { onEvent(event, data ? JSON.parse(data) : {}); } catch { /* ignore bad chunk */ }
    }
  }
}

// Sign-in form shown inside the chat. The password is typed here, goes straight to the sign-in API, and is never
// part of a chat message, so it is never sent to the AI provider or saved in the chat history.
function SignInCard({ msg, signedIn, onSignedIn }) {
  const { loginCustomer } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [need2fa, setNeed2fa] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (msg.done || signedIn) {
    return <div className="dcw-note ok">✓ {msg.who ? `Signed in as ${msg.who}` : 'You are signed in'}</div>;
  }

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErr('');
    try {
      const r = await loginCustomer(email.trim(), password, need2fa ? code.trim() : undefined);
      if (r?.requires2FA) { setNeed2fa(true); setBusy(false); return; }
      setPassword('');
      onSignedIn(r?.customer || {});
    } catch (ex) {
      setErr((typeof ex === 'string' ? ex : ex?.error || ex?.message) || 'Could not sign in. Please try again.');
      setBusy(false);
    }
  };

  return (
    <form className="dcw-form" onSubmit={submit} autoComplete="on">
      <div className="dcw-form-title">Sign in to Deemona</div>
      <input type="email" name="email" autoComplete="username" placeholder="Email" value={email}
        onChange={e => setEmail(e.target.value)} required disabled={busy || need2fa} />
      <input type="password" name="password" autoComplete="current-password" placeholder="Password" value={password}
        onChange={e => setPassword(e.target.value)} required disabled={busy || need2fa} />
      {need2fa && (
        <input inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code from your authenticator app"
          value={code} onChange={e => setCode(e.target.value)} required autoFocus disabled={busy} />
      )}
      {err && <div className="dcw-form-err" role="alert">{err}</div>}
      <button type="submit" className="dcw-primary" disabled={busy || !email || !password || (need2fa && !code)}>
        {busy ? 'Signing in…' : need2fa ? 'Verify and sign in' : 'Sign in'}
      </button>
      <div className="dcw-form-foot">New here? <Link to="/auth">Create an account</Link></div>
      <div className="dcw-form-foot">Your password goes straight to Deemona. It is never shared with the assistant.</div>
    </form>
  );
}

const EMPTY_ADDR = { fullName: '', phone: '', line1: '', city: '', state: '', pinCode: '' };
const validNewAddr = a => a.fullName.trim() && a.line1.trim() && a.city.trim() && a.state.trim()
  && /^\d{6}$/.test(a.pinCode.trim()) && a.phone.replace(/\D/g, '').length >= 10;

// Checkout inside the chat. The customer reviews everything and taps the button: the assistant cannot place an order.
function CheckoutCard({ msg, onPatch, onResult, closeOnMobile }) {
  const { fetchCart } = useCart();
  const [data, setData] = useState(null);          // { items, estimate }
  const [loadErr, setLoadErr] = useState('');
  const [addresses, setAddresses] = useState(null);
  const [addrId, setAddrId] = useState(msg.addressId ?? null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_ADDR);
  const [saveNew, setSaveNew] = useState(true);
  const [pay, setPay] = useState(msg.paymentMethod || 'upi');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const result = msg.result;

  useEffect(() => {
    if (result) return undefined;
    let live = true;
    (async () => {
      try {
        const [q, a] = await Promise.all([AI.checkout(), Addresses.list().catch(() => null)]);
        if (!live) return;
        setData(q.data);
        const raw = a?.data?.data || a?.data || [];
        const list = (Array.isArray(raw[0]) ? raw[0] : raw).map(normAddr);
        setAddresses(list);
        setAddrId(id => (list.some(x => x.addressid === id || x.addressId === id) ? id : (list.find(x => x.isdefault || x.isDefault) || list[0])?.addressid ?? list[0]?.addressId ?? null));
        if (!list.length) setAdding(true);
      } catch (ex) {
        if (live) setLoadErr(ex?.error || 'Could not load your checkout. Please try again.');
      }
    })();
    return () => { live = false; };
  }, [result]);

  if (result) {
    const r = result;
    return (
      <div className={`dcw-note ${r.kind === 'cancelled' || r.kind === 'verify_failed' || r.kind === 'gateway_unavailable' ? 'warn' : 'ok'}`}>
        {r.kind === 'cod' && <>✓ Order #{r.orderID} placed. Pay ₹{Number(r.total || 0).toLocaleString('en-IN')} on delivery.</>}
        {r.kind === 'paid' && <>✓ Payment received. Order #{r.orderID} is confirmed.</>}
        {(r.kind === 'cancelled' || r.kind === 'gateway_unavailable') && <>Order #{r.orderID} is saved but not paid yet.</>}
        {r.kind === 'verify_failed' && <>We could not confirm the payment for order #{r.orderID} yet. If money left your account it will be confirmed shortly.</>}
        <div className="dcw-note-links">
          <Link to={`/orders/${r.orderID}`} onClick={closeOnMobile}>View order →</Link>
          {(r.kind === 'cancelled' || r.kind === 'gateway_unavailable') && (
            <button type="button" className="dcw-linkbtn" disabled={busy} onClick={() => run(() => payForOrder(r.orderID, { onPaymentFailed: setErr }), r)}>Pay now</button>
          )}
        </div>
        {err && <div className="dcw-form-err">{err}</div>}
      </div>
    );
  }
  if (loadErr) return <div className="dcw-note warn">{loadErr}</div>;
  if (!data || addresses === null) return <div className="dcw-note">Preparing your checkout…</div>;

  const est = data.estimate;
  const inr0 = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const chosen = addresses.find(a => (a.addressid ?? a.addressId) === addrId);
  const canPlace = !busy && (adding ? validNewAddr(form) : Boolean(chosen));

  // Runs placeAndPay-style work and turns the outcome into the card's result.
  async function run(job, prev) {
    setBusy(true); setErr('');
    try {
      const r = await job();
      const final = { ...(prev || {}), ...r };
      if (r.kind === 'cod' || r.kind === 'paid') { onPatch({ result: final }); fetchCart?.(); }
      else if (r.kind === 'cancelled' || r.kind === 'gateway_unavailable' || r.kind === 'verify_failed') onPatch({ result: final });
      onResult(final);
    } catch (ex) {
      setErr(ex?.error || ex?.message || 'Could not place the order. Please try again.');
    } finally { setBusy(false); }
  }

  const place = () => run(async () => {
    let shippingAddress;
    if (adding) {
      shippingAddress = { fullName: form.fullName.trim(), phone: form.phone.trim(), addressLine1: form.line1.trim(), city: form.city.trim(), state: form.state.trim(), postalCode: form.pinCode.trim(), pinCode: form.pinCode.trim(), country: 'India' };
      if (saveNew) { try { await Addresses.create({ fullName: shippingAddress.fullName, phone: shippingAddress.phone, line1: shippingAddress.addressLine1, city: shippingAddress.city, state: shippingAddress.state, pinCode: shippingAddress.pinCode }); } catch { /* saving is a convenience; never block the order */ } }
    } else {
      shippingAddress = { ...chosen, pinCode: chosen.postalCode };
    }
    return placeAndPay({
      items: data.items.map(i => ({ productID: i.id, quantity: i.quantity })),
      shippingAddress, payMethod: pay, onPaymentFailed: reason => setErr(`Payment failed: ${reason}`),
    });
  });

  return (
    <div className="dcw-form dcw-checkout">
      <div className="dcw-form-title">Checkout</div>

      <div className="dcw-co-items">
        {data.items.map(i => (
          <div key={i.id} className="dcw-co-line"><span>{i.name} × {i.quantity}</span><span>{inr0(i.price * i.quantity)}</span></div>
        ))}
        <div className="dcw-co-line sub"><span>Items</span><span>{inr0(est.subtotal)}</span></div>
        <div className="dcw-co-line sub"><span>GST</span><span>{inr0(est.tax)}</span></div>
        <div className="dcw-co-line sub"><span>Delivery</span><span>{est.shipping === 0 ? 'FREE' : inr0(est.shipping)}</span></div>
        <div className="dcw-co-line total"><span>Total</span><span>{inr0(est.total)}</span></div>
      </div>

      <div className="dcw-co-h">Deliver to</div>
      {!adding && addresses.map(a => {
        const id = a.addressid ?? a.addressId;
        return (
          <label key={id} className={`dcw-opt${addrId === id ? ' on' : ''}`}>
            <input type="radio" name={`addr-${msg.id}`} checked={addrId === id} onChange={() => setAddrId(id)} disabled={busy} />
            <span><strong>{a.fullName}</strong><br />{a.addressLine1}, {a.city}, {a.state} {a.postalCode}</span>
          </label>
        );
      })}
      {adding && (
        <div className="dcw-addr-form">
          {[['fullName', 'Full name'], ['phone', 'Mobile number'], ['line1', 'Address'], ['city', 'City'], ['state', 'State'], ['pinCode', '6-digit PIN code']].map(([k, label]) => (
            <input key={k} placeholder={label} value={form[k]} disabled={busy} inputMode={k === 'phone' || k === 'pinCode' ? 'numeric' : undefined}
              onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} />
          ))}
          <label className="dcw-check"><input type="checkbox" checked={saveNew} onChange={e => setSaveNew(e.target.checked)} /> Save this address</label>
        </div>
      )}
      {addresses.length > 0 && (
        <button type="button" className="dcw-linkbtn" disabled={busy} onClick={() => setAdding(v => !v)}>{adding ? '← Use a saved address' : '+ Add a new address'}</button>
      )}

      <div className="dcw-co-h">Pay with</div>
      {PAYMENT_METHODS.map(m => (
        <label key={m.value} className={`dcw-opt${pay === m.value ? ' on' : ''}`}>
          <input type="radio" name={`pay-${msg.id}`} checked={pay === m.value} onChange={() => setPay(m.value)} disabled={busy} />
          <span>{m.icon} {m.label}</span>
        </label>
      ))}

      {err && <div className="dcw-form-err" role="alert">{err}</div>}
      <button type="button" className="dcw-primary" disabled={!canPlace} onClick={place}>
        {busy ? 'Working…' : pay === 'cod' ? `Place order · ${inr0(est.total)}` : `Pay ${inr0(est.total)} and place order`}
      </button>
      <div className="dcw-form-foot">You place the order yourself. The assistant cannot place orders or take payment.</div>
    </div>
  );
}

function ProductCard({ p, onOpen }) {
  return (
    <Link to={`/product/${p.id}`} onClick={onOpen} className="dcw-card">
      <img src={p.image || 'https://via.placeholder.com/120?text=Deemona'} alt={p.name} loading="lazy" />
      <div className="dcw-card-name">{p.name}</div>
      <div className="dcw-card-price">
        {inr(p.price)}
        {p.mrp > p.price && <span className="dcw-card-mrp">{inr(p.mrp)}</span>}
      </div>
      {p.rating > 0 && <div className="dcw-card-rating">★ {Number(p.rating).toFixed(1)}</div>}
    </Link>
  );
}

export default function ChatWidget() {
  const { pathname } = useLocation();
  const cart = useCart();
  const { user, isAdmin, logout } = useAuth();
  const signedIn = Boolean(user) && !isAdmin;       // admins browse the shop as guests as far as the assistant goes
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadSaved);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [lang, setLang] = useState(getSavedLang);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const endRef = useRef(null);
  const recogRef = useRef(null);
  const messagesRef = useRef(messages);
  const sendRef = useRef(null);

  // Every change to the chat goes through here so the latest list is always available, even inside callbacks
  // created before a sign-in or a streamed reply arrived.
  const update = fn => { const next = fn(messagesRef.current); messagesRef.current = next; setMessages(next); };
  const patchMsg = (id, patch) => update(m => m.map(x => (x.id === id ? { ...x, ...patch } : x)));

  useEffect(() => {
    fetch(`${BASE}/ai/status`).then(r => r.json())
      .then(d => setEnabled(Boolean(d?.data?.enabled))).catch(() => setEnabled(false));
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-30))); } catch { /* storage unavailable */ }
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status, open]);

  // Stop any mic/speech activity if the widget closes or unmounts.
  useEffect(() => () => { recogRef.current?.stop(); window.speechSynthesis?.cancel(); }, []);

  useEffect(() => {
    window.__deemonaAi = enabled;
    if (enabled) window.dispatchEvent(new Event('deemona:ai-ready'));
    const onAsk = e => {
      const q = String(e?.detail?.text || '').trim();
      if (!q) return;
      setOpen(true);
      setTimeout(() => sendRef.current && sendRef.current(q), 80);
    };
    window.addEventListener('deemona:ask', onAsk);
    return () => window.removeEventListener('deemona:ask', onAsk);
  }, [enabled]);

  if (!enabled || pathname.startsWith('/admin')) return null;

  const changeLang = name => { setLang(name); saveLang(name); };

  const stopListening = () => { recogRef.current?.stop(); recogRef.current = null; setListening(false); };

  const startListening = () => {
    if (!SpeechRecognitionAPI || busy) return;
    window.speechSynthesis?.cancel();
    const r = new SpeechRecognitionAPI();
    r.lang = localeFor(lang);
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = e => {
      const text = e.results?.[0]?.[0]?.transcript || '';
      if (text) send(text);
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    recogRef.current = r;
    setListening(true);
    try { r.start(); } catch { setListening(false); }
  };

  const speak = (text, idx) => {
    if (!speechSynthesisAvailable) return;
    window.speechSynthesis.cancel();
    if (speakingIdx === idx) { setSpeakingIdx(null); return; }      // tap again to stop
    const u = new SpeechSynthesisUtterance(speakableText(text));
    u.lang = localeFor(lang);
    u.onend = () => setSpeakingIdx(null);
    u.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(u);
  };

  const closeOnMobile = () => { if (window.innerWidth <= 480) setOpen(false); };

  // Shows the sign-in form. `auto` = the assistant asked for it in the middle of a task, so it carries on afterwards.
  const showSignIn = auto => {
    if (signedIn || messagesRef.current.some(m => m.kind === 'signin' && !m.done)) return;
    update(m => [...m, { role: 'assistant', kind: 'signin', id: newId(), auto: Boolean(auto) }]);
  };

  const onSignedIn = (msgId, auto, customer) => {
    const who = firstName(customer) || 'you';
    patchMsg(msgId, { done: true, who });
    if (auto) send("I've signed in now. Please continue.");
    else update(m => [...m, { role: 'assistant', text: `Welcome, ${who}! What are you looking for today?` }]);
  };

  const showCheckout = (addressId = null, paymentMethod = null) => {
    if (messagesRef.current.some(m => m.kind === 'checkout' && !m.result)) return;
    update(m => [...m, { role: 'assistant', kind: 'checkout', id: newId(), addressId, paymentMethod }]);
  };

  // Signing out also clears the chat from this device: it may hold cart and order details.
  const signOutNow = async (everywhere = false) => {
    window.speechSynthesis?.cancel();
    if (everywhere) { try { await Auth.logoutAll({}); } catch {} }   // ends every session on every device
    await logout();
    const fresh = [WELCOME, { role: 'assistant', text: everywhere
      ? 'You are signed out on all devices, and this chat was cleared from this device. Please sign in again and change your password.'
      : 'You are signed out, and this chat was cleared from this device. Sign in again any time to see your cart and orders.' }];
    messagesRef.current = fresh; setMessages(fresh); setInput('');
  };

  const send = async (textArg) => {
    const text = (textArg ?? input).trim();
    if (!text || busy) return;
    setInput('');
    const next = [...messagesRef.current, { role: 'user', text }];
    messagesRef.current = next;
    setMessages(next);
    setBusy(true);
    setStatus('Thinking…');

    const history = next.filter(m => m !== WELCOME && m.text).slice(-10).map(m => ({ role: m.role, content: m.text }));
    const post = (withAuth) => {
      const token = localStorage.getItem('access_token');
      return fetch(`${BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(withAuth && token ? { Authorization: `Bearer ${token}` } : {}) },
        // Only send lang when the shopper has actively picked something other than the
        // English default — that's treated as "always reply in this language" on the
        // backend. Leaving it at English keeps the original auto-detect-from-message
        // behaviour, so typing in Hindi/Tamil/etc. without touching the dropdown still works.
        body: JSON.stringify({ messages: history, lang: lang !== 'English' ? lang : undefined }),
      });
    };

    try {
      let res = await post(true);
      if (res.status === 401) res = await post(false);       // expired login → continue as guest
      if (res.status === 429) throw new Error('You are sending messages too fast. Please wait a minute.');
      if (!res.ok || !res.body) throw new Error('The assistant is unavailable right now.');

      let got = false;
      await readSSE(res, (event, data) => {
        if (event === 'status') setStatus(data.text || 'Working…');
        if (event === 'reply') {
          got = true;
          const actions = data.actions || [];
          if (actions.some(a => a.type === 'signout_all')) {
            update(m => [...m, { role: 'assistant', text: data.text, tickets: data.tickets || [] }]);
            setTimeout(() => signOutNow(true), 2500); return;      // let the customer read the reply first
          }
          if (actions.some(a => a.type === 'signout')) { signOutNow(); return; }
          update(m => [...m, { role: 'assistant', text: data.text, products: data.products || [], cartChanged: Boolean(data.cartChanged), tickets: data.tickets || [] }]);
          if (data.cartChanged) cart?.fetchCart?.();
          if (actions.some(a => a.type === 'signin')) showSignIn(true);
          const co = actions.find(a => a.type === 'checkout');
          if (co) showCheckout(co.addressId, co.paymentMethod);
        }
        if (event === 'error') {
          got = true;
          update(m => [...m, { role: 'assistant', text: data.message, error: true }]);
        }
      });
      if (!got) throw new Error('The connection dropped. Please try again.');
    } catch (e) {
      update(m => [...m, { role: 'assistant', text: e.message || 'Something went wrong.', error: true }]);
    } finally {
      setBusy(false);
      setStatus('');
    }
  };

  sendRef.current = send;   // lets other pages open the assistant with a question

  const reset = () => { messagesRef.current = [WELCOME]; setMessages([WELCOME]); setInput(''); };

  return (
    <>
      <style>{CSS}</style>
      {!open && (
        <button className="dcw-launcher" onClick={() => setOpen(true)} aria-label="Open shopping assistant">
          <span className="dcw-launcher-icon">✦</span>
          <span className="dcw-launcher-text">Ask Deemona AI</span>
        </button>
      )}

      {open && (
        <div className="dcw-panel" role="dialog" aria-label="Deemona shopping assistant">
          <div className="dcw-head">
            <div>
              <div className="dcw-title">Deemona Assistant</div>
              <div className="dcw-sub">
                {signedIn ? <>Hi {firstName(user) || 'there'} · <button type="button" className="dcw-headlink" onClick={signOutNow}>Sign out</button></>
                  : <>Find · Cart · Checkout · <button type="button" className="dcw-headlink" onClick={() => showSignIn(false)}>Sign in</button></>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <select className="dcw-lang" value={lang} onChange={e => changeLang(e.target.value)} title="Reply language">
                {LANGS.map(l => <option key={l.name} value={l.name}>{l.name}</option>)}
              </select>
              <button className="dcw-icon" onClick={reset} title="New chat">↺</button>
              <button className="dcw-icon" onClick={() => setOpen(false)} title="Close">✕</button>
            </div>
          </div>

          <div className="dcw-body">
            {messages.map((m, i) => (
              m.kind === 'signin' ? (
                <div key={m.id || i} className="dcw-row assistant">
                  <SignInCard msg={m} signedIn={signedIn} onSignedIn={c => onSignedIn(m.id, m.auto, c)} />
                </div>
              ) : m.kind === 'checkout' ? (
                <div key={m.id || i} className="dcw-row assistant">
                  {signedIn || m.result
                    ? <CheckoutCard msg={m} closeOnMobile={closeOnMobile} onPatch={p => patchMsg(m.id, p)}
                        onResult={r => update(list => [...list, { role: 'assistant', text: r.kind === 'cod' ? `Your order #${r.orderID} is placed (Cash on Delivery).` : r.kind === 'paid' ? `Payment received. Your order #${r.orderID} is confirmed.` : r.kind === 'verify_failed' ? `Order #${r.orderID} was created but the payment could not be confirmed yet.` : `Order #${r.orderID} is saved but not paid yet.` }])} />
                    : <div className="dcw-note warn">Please sign in to check out.</div>}
                </div>
              ) : (
              <div key={i} className={`dcw-row ${m.role}`}>
                <div className={`dcw-bubble ${m.role}${m.error ? ' err' : ''}`}>
                  {m.role === 'assistant' ? renderText(m.text) : m.text}
                  {m.role === 'assistant' && !m.error && speechSynthesisAvailable && (
                    <button
                      type="button"
                      className={`dcw-speak${speakingIdx === i ? ' on' : ''}`}
                      onClick={() => speak(m.text, i)}
                      title={speakingIdx === i ? 'Stop' : 'Listen'}
                      aria-label={speakingIdx === i ? 'Stop reading reply aloud' : 'Read reply aloud'}
                    >
                      {speakingIdx === i ? '■' : '🔊'}
                    </button>
                  )}
                </div>
                {m.products?.length > 0 && (
                  <div className="dcw-cards">
                    {m.products.map(p => <ProductCard key={p.id} p={p} onOpen={() => window.innerWidth <= 480 && setOpen(false)} />)}
                  </div>
                )}
                {m.products?.length >= 2 && (
                  <Link className="dcw-compare" to={`/compare?ids=${m.products.slice(0, 4).map(p => p.id).join(',')}`}
                    onClick={() => window.innerWidth <= 480 && setOpen(false)}>
                    Compare side by side →
                  </Link>
                )}
                {m.tickets?.length > 0 && m.tickets.map(t => (
                  <div key={t.ref} className={`dcw-note ${t.priority === 'urgent' ? 'warn' : 'ok'}`}>
                    {t.priority === 'urgent' ? '⚠ Urgent report recorded' : '✓ Complaint recorded'}: <strong>{t.ref}</strong>. Ask me for its status any time.
                  </div>
                ))}
                {m.cartChanged && (
                  <div className="dcw-actions">
                    {signedIn && <button type="button" className="dcw-linkbtn" onClick={() => showCheckout()}>Check out here →</button>}
                    <Link className="dcw-compare" to="/checkout" onClick={() => window.innerWidth <= 480 && setOpen(false)}>
                      Open full checkout page →
                    </Link>
                  </div>
                )}
              </div>
              )
            ))}

            {messages.length === 1 && !busy && (
              <div className="dcw-suggest">
                {(signedIn ? SUGGESTIONS_IN : SUGGESTIONS_OUT).map(s => <button key={s} onClick={() => send(s)}>{s}</button>)}
              </div>
            )}

            {busy && <div className="dcw-status"><span className="dcw-dot" />{status}</div>}
            <div ref={endRef} />
          </div>

          <form className="dcw-input" onSubmit={e => { e.preventDefault(); send(); }}>
            {SpeechRecognitionAPI && (
              <button
                type="button"
                className={`dcw-mic${listening ? ' on' : ''}`}
                onClick={listening ? stopListening : startListening}
                disabled={busy}
                title={listening ? 'Stop listening' : 'Speak your request'}
                aria-label={listening ? 'Stop listening' : 'Speak your request'}
              >
                {listening ? '●' : '🎤'}
              </button>
            )}
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={listening ? 'Listening…' : 'Ask for a product, budget or comparison…'}
              maxLength={1000}
              disabled={busy}
            />
            <button type="submit" disabled={busy || !input.trim()}>Send</button>
          </form>
        </div>
      )}
    </>
  );
}

const CSS = `
.dcw-launcher{position:fixed;right:20px;bottom:20px;z-index:1500;display:flex;align-items:center;gap:8px;
  padding:12px 18px;border:none;border-radius:28px;cursor:pointer;color:#111;font-weight:700;font-size:14px;
  background:linear-gradient(to bottom,#f7dfa5,#f0c14b);box-shadow:0 6px 20px rgba(0,0,0,.25)}
.dcw-launcher:hover{filter:brightness(.97)}
.dcw-launcher-icon{font-size:18px}
.dcw-panel{position:fixed;right:20px;bottom:20px;z-index:1500;width:390px;height:min(620px,calc(100vh - 40px));
  display:flex;flex-direction:column;background:#fff;border-radius:12px;overflow:hidden;
  box-shadow:0 12px 40px rgba(0,0,0,.3);font-family:inherit}
.dcw-head{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:#232F3E;color:#fff}
.dcw-title{font-weight:700;font-size:15px}
.dcw-sub{font-size:11px;color:rgba(255,255,255,.7)}
.dcw-icon{background:none;border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:6px;width:30px;height:30px;cursor:pointer;font-size:14px}
.dcw-lang{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:6px;
  height:30px;font-size:11px;padding:0 4px;max-width:88px;cursor:pointer}
.dcw-lang option{color:#111}
.dcw-body{flex:1;overflow-y:auto;padding:14px;background:#F3F4F6}
.dcw-row{margin-bottom:12px;display:flex;flex-direction:column}
.dcw-row.user{align-items:flex-end}
.dcw-bubble{max-width:85%;padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word;position:relative}
.dcw-bubble.assistant{background:#fff;color:#0F1111;border:1px solid #e3e6e6;border-top-left-radius:4px;padding-right:30px}
.dcw-bubble.user{background:#232F3E;color:#fff;border-top-right-radius:4px}
.dcw-bubble.err{background:#fff4f4;border-color:#f5c2c2;color:#b12704}
.dcw-speak{position:absolute;right:6px;bottom:6px;width:20px;height:20px;line-height:20px;text-align:center;
  padding:0;border:none;background:none;cursor:pointer;font-size:12px;color:#565959;border-radius:50%}
.dcw-speak:hover{background:#f0f0f0}
.dcw-speak.on{color:#B12704}
.dcw-cards{display:flex;gap:8px;overflow-x:auto;padding:8px 0 4px;max-width:100%}
.dcw-card{flex:0 0 132px;background:#fff;border:1px solid #e3e6e6;border-radius:8px;padding:8px;text-decoration:none;color:#0F1111}
.dcw-card:hover{border-color:#f0c14b}
.dcw-card img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;background:#f7f7f7}
.dcw-card-name{font-size:12px;line-height:1.3;margin-top:6px;height:31px;overflow:hidden}
.dcw-card-price{font-size:14px;font-weight:700;color:#B12704;margin-top:4px}
.dcw-card-mrp{font-size:11px;color:#565959;text-decoration:line-through;font-weight:400;margin-left:5px}
.dcw-card-rating{font-size:11px;color:#c45500;margin-top:2px}
.dcw-compare{align-self:flex-start;margin-top:4px;font-size:13px;font-weight:600;color:#007185;text-decoration:none}
.dcw-compare:hover{text-decoration:underline}
.dcw-headlink{background:none;border:none;padding:0;color:#f0c14b;font-size:11px;font-weight:700;cursor:pointer;text-decoration:underline}
.dcw-form{background:#fff;border:1px solid #e3e6e6;border-radius:12px;border-top-left-radius:4px;padding:12px;display:flex;flex-direction:column;gap:8px;width:92%;max-width:340px}
.dcw-form-title{font-weight:700;font-size:14px;color:#0F1111}
.dcw-form input:not([type=radio]):not([type=checkbox]){padding:9px 10px;border:1px solid #888c8c;border-radius:8px;font-size:14px;outline:none;min-width:0}
.dcw-form input:focus{border-color:#e77600;box-shadow:0 0 0 3px rgba(228,121,17,.2)}
.dcw-primary{padding:10px;border:1px solid #a88734;border-radius:8px;cursor:pointer;font-weight:700;font-size:14px;background:linear-gradient(to bottom,#f7dfa5,#f0c14b);color:#111}
.dcw-primary:disabled{opacity:.5;cursor:default}
.dcw-form-err{font-size:12px;color:#b12704;background:#fff4f4;border:1px solid #f5c2c2;border-radius:6px;padding:6px 8px}
.dcw-form-foot{font-size:11px;color:#565959;line-height:1.35}
.dcw-form-foot a,.dcw-note a{color:#007185}
.dcw-note{font-size:13px;line-height:1.4;background:#fff;border:1px solid #e3e6e6;border-radius:10px;padding:9px 12px;max-width:92%;color:#0F1111}
.dcw-note.ok{background:#f0faf0;border-color:#b6e0b6;color:#0a5c0a}
.dcw-note.warn{background:#fff8e6;border-color:#f0d58a;color:#7a5200}
.dcw-note-links{display:flex;gap:14px;margin-top:6px;font-weight:600}
.dcw-linkbtn{background:none;border:none;padding:0;font-size:13px;font-weight:600;color:#007185;cursor:pointer;text-align:left}
.dcw-linkbtn:hover{text-decoration:underline}.dcw-linkbtn:disabled{opacity:.5;cursor:default}
.dcw-actions{display:flex;flex-direction:column;align-items:flex-start;gap:2px;margin-top:4px}
.dcw-checkout{max-width:360px}
.dcw-co-items{border:1px solid #e7e7e7;border-radius:8px;padding:8px;background:#fafafa}
.dcw-co-line{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:2px 0}
.dcw-co-line.sub{color:#565959;border-top:1px dashed #e0e0e0;margin-top:2px;padding-top:4px}
.dcw-co-line.sub + .dcw-co-line.sub{border-top:none;margin-top:0;padding-top:2px}
.dcw-co-line.total{font-size:14px;font-weight:700;color:#b12704;border-top:1px solid #ddd;margin-top:4px;padding-top:5px}
.dcw-co-h{font-size:12px;font-weight:700;color:#c45500;margin-top:4px}
.dcw-opt{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:1.35;padding:7px 8px;border:1px solid #ddd;border-radius:8px;cursor:pointer}
.dcw-opt.on{border-color:#e77600;background:#fffbea}
.dcw-opt input{margin-top:2px;accent-color:#e77600}
.dcw-addr-form{display:grid;grid-template-columns:1fr;gap:6px}
.dcw-check{display:flex;gap:6px;align-items:center;font-size:12px;color:#565959}
.dcw-suggest{display:flex;flex-wrap:wrap;gap:6px}
.dcw-suggest button{background:#fff;border:1px solid #d5d9d9;border-radius:16px;padding:6px 11px;font-size:12px;cursor:pointer;color:#0F1111}
.dcw-suggest button:hover{border-color:#f0c14b;background:#fffbea}
.dcw-status{display:flex;align-items:center;gap:8px;font-size:12px;color:#565959}
.dcw-dot{width:8px;height:8px;border-radius:50%;background:#f0c14b;animation:dcwPulse 1s infinite}
@keyframes dcwPulse{0%,100%{opacity:.3}50%{opacity:1}}
.dcw-input{display:flex;gap:8px;padding:10px;border-top:1px solid #e3e6e6;background:#fff}
.dcw-input input{flex:1;padding:10px 12px;border:1px solid #888c8c;border-radius:8px;font-size:14px;outline:none;min-width:0}
.dcw-input input:focus{border-color:#e77600;box-shadow:0 0 0 3px rgba(228,121,17,.2)}
.dcw-input button{padding:0 16px;border:1px solid #a88734;border-radius:8px;cursor:pointer;font-weight:700;
  background:linear-gradient(to bottom,#f7dfa5,#f0c14b);color:#111}
.dcw-input button:disabled{opacity:.5;cursor:default}
.dcw-mic{padding:0 12px;border:1px solid #888c8c;border-radius:8px;cursor:pointer;font-size:15px;background:#fff}
.dcw-mic.on{background:#fff0f0;border-color:#e02424;color:#e02424;animation:dcwPulse 1s infinite}
.dcw-mic:disabled{opacity:.5;cursor:default}
@media (max-width:480px){
  .dcw-panel{right:0;bottom:0;width:100vw;height:100dvh;border-radius:0}
  .dcw-launcher{right:12px;bottom:12px;padding:12px 14px}
  .dcw-launcher-text{display:none}
  .dcw-input input{font-size:16px}
  .dcw-lang{max-width:68px}
}
`;
