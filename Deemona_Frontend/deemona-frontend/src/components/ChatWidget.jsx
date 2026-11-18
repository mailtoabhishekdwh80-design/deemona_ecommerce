// components/ChatWidget.jsx — Deemona AI shopping assistant (floating chat)
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { LANGS, localeFor, getSavedLang, saveLang } from '../lib/languages.js';

const BASE = import.meta.env.VITE_API_URL || '/api';
const STORE_KEY = 'deemona_chat_v1';

const SUGGESTIONS = [
  'Phone under ₹20,000 with a good camera',
  'Compare two laptops for a student',
  'Gift ideas under ₹1,000',
  'मेरे लिए अच्छे रनिंग शूज़ सुझाओ',
];

const WELCOME = {
  role: 'assistant',
  text: "Hi! I'm the Deemona Assistant. Tell me what you're looking for — in English, Hindi or your own language, by typing or by tapping the mic — and I'll find, compare and add products to your cart.",
};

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

  const send = async (textArg) => {
    const text = (textArg ?? input).trim();
    if (!text || busy) return;
    setInput('');
    const next = [...messages, { role: 'user', text }];
    setMessages(next);
    setBusy(true);
    setStatus('Thinking…');

    const history = next.filter(m => m !== WELCOME).slice(-10).map(m => ({ role: m.role, content: m.text }));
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
          setMessages(m => [...m, { role: 'assistant', text: data.text, products: data.products || [], cartChanged: Boolean(data.cartChanged) }]);
          if (data.cartChanged) cart?.fetchCart?.();
        }
        if (event === 'error') {
          got = true;
          setMessages(m => [...m, { role: 'assistant', text: data.message, error: true }]);
        }
      });
      if (!got) throw new Error('The connection dropped. Please try again.');
    } catch (e) {
      setMessages(m => [...m, { role: 'assistant', text: e.message || 'Something went wrong.', error: true }]);
    } finally {
      setBusy(false);
      setStatus('');
    }
  };

  const reset = () => { setMessages([WELCOME]); setInput(''); };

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
              <div className="dcw-sub">Find · Compare · Add to cart</div>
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
                {m.cartChanged && (
                  <Link className="dcw-compare" to="/checkout" onClick={() => window.innerWidth <= 480 && setOpen(false)}>
                    Go to checkout →
                  </Link>
                )}
              </div>
            ))}

            {messages.length === 1 && !busy && (
              <div className="dcw-suggest">
                {SUGGESTIONS.map(s => <button key={s} onClick={() => send(s)}>{s}</button>)}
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
