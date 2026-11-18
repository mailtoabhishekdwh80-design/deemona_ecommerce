// pages/seller/SellerPortal.jsx — seller-facing screens
//   /seller/register  /seller/login  /seller (dashboard)  /seller/kyc
//   /seller/products  /seller/orders /seller/earnings
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Link, NavLink, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { sellerApi, SELLER_TOKEN_KEY, openBlob } from '../../api/sellerApi.js';
import ImageUploadButton from '../../components/ImageUploadButton.jsx';
import { Categories } from '../../api/index.js';

// ── tiny seller session (separate from the shopper/admin AuthContext) ──
const SellerCtx = createContext(null);
const useSeller = () => useContext(SellerCtx);

function SellerProvider({ children }) {
  const [seller, setSeller] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem(SELLER_TOKEN_KEY));
  const load = useCallback(async () => {
    if (!localStorage.getItem(SELLER_TOKEN_KEY)) { setSeller(null); setLoading(false); return; }
    try { setSeller(await sellerApi.me()); }
    catch { localStorage.removeItem(SELLER_TOKEN_KEY); setSeller(null); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const login = async (email, password) => {
    const d = await sellerApi.login({ email, password });
    localStorage.setItem(SELLER_TOKEN_KEY, d.token);
    setSeller(d.seller);
  };
  const logout = () => { localStorage.removeItem(SELLER_TOKEN_KEY); setSeller(null); };
  return <SellerCtx.Provider value={{ seller, loading, login, logout, reload: load }}>{children}</SellerCtx.Provider>;
}

// ── small UI helpers (reuse the site's .btn/.input/.card classes) ──
const wrap = { maxWidth: 1000, margin: '0 auto', padding: '24px 16px' };
const Field = ({ label, children, hint }) => (
  <label style={{ display: 'block', marginBottom: 12 }}>
    <span className="input-label">{label}</span>{children}
    {hint && <span style={{ fontSize: 12, color: 'var(--text3)' }}>{hint}</span>}
  </label>
);
const Msg = ({ err, ok }) => (err || ok) ? (
  <div style={{ padding: '8px 12px', borderRadius: 4, margin: '8px 0', fontSize: 13,
    background: err ? 'var(--red-l)' : 'var(--green-l)', color: err ? 'var(--red)' : 'var(--green)' }}>{err || ok}</div>) : null;
const Pill = ({ text, tone }) => {
  const c = { good: ['#e6f4ea', '#137333'], warn: ['#fef7e0', '#b06000'], bad: ['#fce8e6', '#c5221f'], neutral: ['#eef1f5', '#566'] }[tone || 'neutral'];
  return <span style={{ background: c[0], color: c[1], padding: '2px 8px', borderRadius: 10, fontSize: 12, fontWeight: 600 }}>{text}</span>;
};
const toneFor = s => ({ active: 'good', approved: 'good', paid: 'good', available: 'good', settled: 'good',
  pending: 'warn', under_review: 'warn', draft: 'neutral', submitted: 'warn', unrated: 'warn',
  rejected: 'bad', suspended: 'bad', reversed: 'bad', cancelled: 'bad', requested: 'warn', disputed: 'warn', rejected_final: 'bad', received: 'good', refunded: 'good' }[s] || 'neutral');
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN') : '';
const Table = ({ cols, rows, empty = 'Nothing here yet.' }) => rows?.length ? (
  <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
    <thead><tr>{cols.map(c => <th key={c.h} style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '2px solid var(--border)', whiteSpace: 'nowrap' }}>{c.h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{cols.map(c => <td key={c.h} style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>{c.v(r)}</td>)}</tr>)}</tbody>
  </table></div>) : <p style={{ color: 'var(--text3)' }}>{empty}</p>;

// ── screens ──────────────────────────────────────────────────
function AuthForm({ mode }) {
  const { login } = useSeller(); const nav = useNavigate();
  const [f, setF] = useState({ businessName: '', contactName: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    try {
      if (mode === 'register') {
        await sellerApi.register({ businessName: f.businessName, contactName: f.contactName, email: f.email, phone: f.phone || undefined, password: f.password });
        await login(f.email, f.password); nav('/seller/kyc');
      } else { await login(f.email, f.password); nav('/seller'); }
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const reg = mode === 'register';
  return (
    <div style={{ ...wrap, maxWidth: 440 }}><div className="card" style={{ padding: 24 }}>
      <h2 style={{ marginBottom: 4 }}>{reg ? 'Sell on Deemona' : 'Seller sign in'}</h2>
      <p style={{ color: 'var(--text3)', marginBottom: 16, fontSize: 13 }}>{reg ? 'Create your seller account, then submit KYC documents for review.' : 'Welcome back.'}</p>
      <form onSubmit={submit}>
        {reg && <><Field label="Business name"><input className="input" required value={f.businessName} onChange={set('businessName')} /></Field>
          <Field label="Contact person"><input className="input" required value={f.contactName} onChange={set('contactName')} /></Field>
          <Field label="Phone (optional)"><input className="input" value={f.phone} onChange={set('phone')} /></Field></>}
        <Field label="Email"><input className="input" type="email" required value={f.email} onChange={set('email')} /></Field>
        <Field label="Password" hint={reg ? 'At least 10 characters.' : ''}><input className="input" type="password" required minLength={reg ? 10 : 1} value={f.password} onChange={set('password')} /></Field>
        <Msg err={err} ok={ok} />
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>{busy ? 'Please wait…' : reg ? 'Create account' : 'Sign in'}</button>
      </form>
      <p style={{ marginTop: 14, fontSize: 13 }}>{reg ? <>Already a seller? <Link to="/seller/login">Sign in</Link></> : <>New here? <Link to="/seller/register">Register as a seller</Link></>}</p>
    </div></div>
  );
}

const STATUS_HELP = {
  pending: 'Submit your KYC documents (PAN, bank proof, and GST certificate or business registration) to start review.',
  under_review: 'Your documents are with our team. You can add products once you are approved.',
  active: 'You are approved and can list products.',
};

function Layout() {
  const { seller, loading, logout } = useSeller(); const nav = useNavigate();
  if (loading) return <div style={wrap}>Loading…</div>;
  if (!seller) return <Navigate to="/seller/login" replace />;
  const link = ({ isActive }) => ({ padding: '8px 12px', fontWeight: isActive ? 700 : 500, borderBottom: isActive ? '2px solid var(--teal)' : '2px solid transparent', color: 'var(--text)' });
  return (
    <div style={wrap}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <div><h2 style={{ margin: 0 }}>{seller.businessname}</h2>
          <span style={{ fontSize: 13 }}>Account: <Pill text={seller.status.replace('_', ' ')} tone={toneFor(seller.status)} /></span></div>
        <button className="btn btn-outline btn-sm" onClick={() => { logout(); nav('/seller/login'); }}>Sign out</button>
      </div>
      {seller.status !== 'active' && <Msg ok={STATUS_HELP[seller.status]} />}
      <nav style={{ display: 'flex', gap: 4, flexWrap: 'wrap', borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
        <NavLink end to="/seller" style={link}>Dashboard</NavLink><NavLink to="/seller/kyc" style={link}>KYC</NavLink>
        <NavLink to="/seller/products" style={link}>Products</NavLink><NavLink to="/seller/orders" style={link}>Orders</NavLink>
        <NavLink to="/seller/returns" style={link}>Returns</NavLink><NavLink to="/seller/earnings" style={link}>Earnings</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}

function Dashboard() {
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { sellerApi.dashboard().then(setD).catch(x => setErr(x.message)); }, []);
  if (err) return <Msg err={err} />; if (!d) return <p>Loading…</p>;
  const sum = k => (d.earnings || []).filter(e => e.status !== 'reversed').reduce((s, e) => s + Number(e[k] || 0), 0);
  const by = st => (d.earnings || []).find(e => e.status === st);
  const Stat = ({ t, v }) => <div className="card" style={{ padding: 16, flex: '1 1 180px' }}><div style={{ color: 'var(--text3)', fontSize: 12 }}>{t}</div><div style={{ fontSize: 22, fontWeight: 700 }}>{v}</div></div>;
  return (<>
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <Stat t="Sales (excl. reversed)" v={inr(sum('gross'))} /><Stat t="Commission" v={inr(sum('commission'))} />
      <Stat t="Your earnings" v={inr(sum('net'))} /><Stat t="Ready to pay out" v={inr(by('available')?.net)} />
    </div>
    <h3 style={{ margin: '20px 0 8px' }}>Your listings</h3>
    <Table cols={[{ h: 'Status', v: r => <Pill text={r.approvalstatus} tone={toneFor(r.approvalstatus)} /> }, { h: 'Count', v: r => r.n }]} rows={d.listings} empty="No listings yet." />
    {by('unrated') && <Msg err="Some earnings are awaiting a commission rate and will be finalised by Deemona." />}
  </>);
}

function Kyc() {
  const { seller, reload } = useSeller();
  const [docs, setDocs] = useState([]); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const [doc, setDoc] = useState({ docType: 'pan', file: null }); const [uploading, setUploading] = useState(false); const [docKey, setDocKey] = useState(0);
  const [p, setP] = useState({ gstNumber: '', panNumber: '', address: '', city: '', state: '', pincode: '', beneficiaryName: '', ifsc: '', bankAccountLast4: '' });
  const load = () => sellerApi.kycList().then(setDocs).catch(x => setErr(x.message));
  useEffect(() => { load(); }, []);
  const addDoc = async e => { e.preventDefault(); setErr(''); setOk('');
    if (!doc.file) return setErr('Please choose a file');
    setUploading(true);
    try { await sellerApi.kycUpload(doc.docType, doc.file); setDoc({ ...doc, file: null }); setDocKey(k => k + 1); setOk('Document uploaded.'); load(); reload(); }
    catch (x) { setErr(x.message); } finally { setUploading(false); } };
  const save = async e => { e.preventDefault(); setErr(''); setOk('');
    try { const body = Object.fromEntries(Object.entries(p).filter(([, v]) => v)); await sellerApi.saveProfile(body); setOk('Profile saved.'); reload(); } catch (x) { setErr(x.message); } };
  const set = k => e => setP({ ...p, [k]: e.target.value });
  return (<>
    <Msg err={err} ok={ok} />
    <div className="card" style={{ padding: 18, marginBottom: 16 }}>
      <h3>Business &amp; payout details</h3>
      <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '0 14px' }}>
        <Field label="PAN"><input className="input" value={p.panNumber} onChange={set('panNumber')} placeholder={seller.pannumber || ''} /></Field>
        <Field label="GSTIN"><input className="input" value={p.gstNumber} onChange={set('gstNumber')} placeholder={seller.gstnumber || ''} /></Field>
        <Field label="Address"><input className="input" value={p.address} onChange={set('address')} /></Field>
        <Field label="City"><input className="input" value={p.city} onChange={set('city')} /></Field>
        <Field label="State"><input className="input" value={p.state} onChange={set('state')} /></Field>
        <Field label="Pincode"><input className="input" value={p.pincode} onChange={set('pincode')} /></Field>
        <Field label="Account holder name"><input className="input" value={p.beneficiaryName} onChange={set('beneficiaryName')} /></Field>
        <Field label="IFSC"><input className="input" value={p.ifsc} onChange={set('ifsc')} /></Field>
        <Field label="Bank account — last 4 digits" hint="We never store your full account number here."><input className="input" maxLength={4} value={p.bankAccountLast4} onChange={set('bankAccountLast4')} /></Field>
        <div style={{ gridColumn: '1/-1' }}><button className="btn btn-dark">Save details</button></div>
      </form>
    </div>
    <div className="card" style={{ padding: 18 }}>
      <h3>KYC documents</h3>
      <p style={{ fontSize: 13, color: 'var(--text3)', margin: '4px 0 12px' }}>Required: PAN, bank proof, and a GST certificate <i>or</i> business registration. Upload a clear photo or PDF (JPEG, PNG, WebP or PDF, up to 5 MB). Files are stored encrypted and only our verification team can open them.</p>
      <form onSubmit={addDoc} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
        <select className="input" style={{ width: 220 }} value={doc.docType} onChange={e => setDoc({ ...doc, docType: e.target.value })}>
          {['pan', 'gst_certificate', 'business_registration', 'bank_proof', 'address_proof', 'brand_authorization'].map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <input className="input" style={{ flex: 1, minWidth: 220 }} type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => setDoc({ ...doc, file: e.target.files?.[0] || null })} key={docKey} />
        <button className="btn btn-primary" disabled={uploading || !doc.file}>{uploading ? 'Uploading…' : 'Upload'}</button>
      </form>
      <Table rows={docs} cols={[{ h: 'Type', v: r => r.doctype.replace(/_/g, ' ') }, { h: 'Status', v: r => <Pill text={r.status} tone={toneFor(r.status)} /> },
        { h: 'Reviewer note', v: r => r.reviewnote || '' }, { h: 'Submitted', v: r => fmtDate(r.createdat) },
        { h: '', v: r => r.hasfile ? <button type="button" className="btn btn-outline btn-sm" onClick={() => sellerApi.kycFile(r.docid).then(openBlob).catch(x => setErr(x.message))}>View</button> : '' }]} empty="No documents submitted." />
    </div>
  </>);
}

const blank = { name: '', sku: '', brand: '', categoryId: '', price: '', mrp: '', stockQuantity: 0, description: '', imageUrls: '' };
function Products() {
  const { seller } = useSeller();
  const [rows, setRows] = useState([]); const [cats, setCats] = useState([]); const [f, setF] = useState(blank); const [editing, setEditing] = useState(null);
  const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const load = () => sellerApi.products().then(setRows).catch(x => setErr(x.message));
  useEffect(() => { load();
    Categories.list().then(r => { const d = r?.data ?? r; const a = Array.isArray(d?.[0]) ? d[0] : (Array.isArray(d) ? d : d?.categories || []);
      setCats(a.map(c => ({ id: c.categoryid ?? c.CategoryID, name: c.categoryname ?? c.CategoryName })).filter(c => c.id)); }).catch(() => {}); }, []);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const body = () => ({ name: f.name, sku: f.sku || undefined, brand: f.brand || undefined, categoryId: f.categoryId ? Number(f.categoryId) : undefined,
    price: Number(f.price), mrp: f.mrp ? Number(f.mrp) : undefined, stockQuantity: Number(f.stockQuantity) || 0, description: f.description || undefined,
    imageUrls: f.imageUrls.split(/[\n,]+/).map(s => s.trim()).filter(Boolean) });
  const save = async e => { e.preventDefault(); setErr(''); setOk('');
    try { editing ? await sellerApi.updateProduct(editing, body()) : await sellerApi.createProduct(body()); setF(blank); setEditing(null); setOk('Saved as draft. Submit it for review when ready.'); load(); }
    catch (x) { setErr(x.message); } };
  const act = async (fn, msg) => { setErr(''); setOk(''); try { await fn(); setOk(msg); load(); } catch (x) { setErr(x.message); } };
  const edit = r => { setEditing(r.sellerproductid); setF({ name: r.name, sku: r.sku || '', brand: r.brand || '', categoryId: r.categoryid || '', price: r.price, mrp: r.mrp || '',
    stockQuantity: r.stockquantity, description: r.description || '', imageUrls: (JSON.parse(r.imageurls || '[]')).join('\n') }); window.scrollTo(0, 0); };
  if (seller.status !== 'active') return <Msg err="Products can be added once your account is approved." />;
  return (<>
    <Msg err={err} ok={ok} />
    <div className="card" style={{ padding: 18, marginBottom: 16 }}>
      <h3>{editing ? 'Edit listing' : 'Add a product'}</h3>
      <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '0 14px' }}>
        <Field label="Product name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
        <Field label="Category"><select className="input" required value={f.categoryId} onChange={set('categoryId')}><option value="">Select…</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Your SKU"><input className="input" value={f.sku} onChange={set('sku')} /></Field>
        <Field label="Brand"><input className="input" value={f.brand} onChange={set('brand')} /></Field>
        <Field label="Selling price (₹)"><input className="input" type="number" min="0.01" step="0.01" required value={f.price} onChange={set('price')} /></Field>
        <Field label="MRP (₹)"><input className="input" type="number" min="0.01" step="0.01" value={f.mrp} onChange={set('mrp')} /></Field>
        <Field label="Stock"><input className="input" type="number" min="0" value={f.stockQuantity} onChange={set('stockQuantity')} /></Field>
        <div style={{ gridColumn: '1/-1' }}><Field label="Description"><textarea className="input" rows={3} value={f.description} onChange={set('description')} /></Field></div>
        <div style={{ gridColumn: '1/-1' }}><Field label="Product photos" hint="Upload a photo, or paste image links (one per line)."><textarea className="input" rows={2} value={f.imageUrls} onChange={set('imageUrls')} /></Field>
          <ImageUploadButton upload={sellerApi.productImage} onUploaded={url => setF(x => ({ ...x, imageUrls: x.imageUrls ? x.imageUrls + '\n' + url : url }))} label="Upload a photo" /></div>
        <div style={{ gridColumn: '1/-1', display: 'flex', gap: 8 }}><button className="btn btn-dark">{editing ? 'Save changes' : 'Save draft'}</button>
          {editing && <button type="button" className="btn btn-outline" onClick={() => { setEditing(null); setF(blank); }}>Cancel</button>}</div>
      </form>
      <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>Prices are fixed once a listing is approved; only stock can change afterwards.</p>
    </div>
    <Table rows={rows} cols={[{ h: 'Product', v: r => r.name }, { h: 'Price', v: r => inr(r.price) }, { h: 'Stock', v: r => r.stockquantity },
      { h: 'Status', v: r => <><Pill text={r.approvalstatus} tone={toneFor(r.approvalstatus)} />{r.rejectionreason && <div style={{ color: 'var(--red)', fontSize: 12 }}>{r.rejectionreason}</div>}</> },
      { h: '', v: r => <span style={{ display: 'flex', gap: 6 }}>
        {['draft', 'rejected'].includes(r.approvalstatus) && <><button className="btn btn-outline btn-sm" onClick={() => edit(r)}>Edit</button>
          <button className="btn btn-teal btn-sm" onClick={() => act(() => sellerApi.submitProduct(r.sellerproductid), 'Submitted for review.')}>Submit</button></>}
        {r.approvalstatus === 'approved' && <button className="btn btn-outline btn-sm" onClick={() => { const v = window.prompt('New stock quantity', r.stockquantity); if (v !== null && v !== '') act(() => sellerApi.setStock(r.sellerproductid, Number(v)), 'Stock updated.'); }}>Update stock</button>}
      </span> }]} empty="No products yet." />
  </>);
}

function Orders() {
  const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { sellerApi.orders().then(setRows).catch(x => setErr(x.message)); }, []);
  if (err) return <Msg err={err} />; if (!rows) return <p>Loading…</p>;
  return (<><p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 8 }}>Shipping and delivery are handled by Deemona. Customer details are not shown to sellers.</p>
    <Table rows={rows} cols={[{ h: 'Order', v: r => '#' + r.orderid }, { h: 'Product', v: r => r.name }, { h: 'Qty', v: r => r.quantity }, { h: 'Amount', v: r => inr(r.unitprice * r.quantity) },
      { h: 'Order status', v: r => <Pill text={r.orderstatus} tone={toneFor(r.orderstatus)} /> }, { h: 'Date', v: r => fmtDate(r.orderdate) }]} empty="No orders yet." /></>);
}

const REASONS = { damaged: 'Arrived damaged', wrong_item: 'Wrong item', not_as_described: 'Not as described', not_received: 'Not received', changed_mind: 'Changed mind', other: 'Other' };

function Returns() {
  const [rows, setRows] = useState(null); const [err, setErr] = useState(''); const [text, setText] = useState({}); const [ok, setOk] = useState('');
  const load = () => sellerApi.returns().then(setRows).catch(x => setErr(x.message));
  useEffect(() => { load(); }, []);
  const send = async id => {
    setErr(''); setOk('');
    try { await sellerApi.returnMessage(id, text[id].trim()); setText(t => ({ ...t, [id]: '' })); setOk('Comment sent.'); await load(); } catch (x) { setErr(x.message); }
  };
  if (!rows) return err ? <Msg err={err} /> : <p>Loading…</p>;
  return (<>
    <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 8 }}>Returns on your items. Deemona reviews and decides; you can add a comment (for example, how the item was packed). Customer details are not shown.</p>
    <Msg err={err} ok={ok} />
    {!rows.length && <p style={{ color: 'var(--text3)' }}>No returns on your items.</p>}
    {rows.map(r => (
      <div key={r.returnid} className="card" style={{ padding: 14, marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <b>Return #{r.returnid} · Order #{r.orderid}</b><Pill text={r.status.replace('_', ' ')} tone={toneFor(r.status)} />
        </div>
        <div style={{ fontSize: 13, margin: '6px 0' }}>{REASONS[r.reason]} · {r.items.map(i => `${i.name} × ${i.quantity} (${inr(i.amount)})`).join(', ')}</div>
        {r.description && <div style={{ fontSize: 13, color: 'var(--text3)', whiteSpace: 'pre-wrap' }}>“{r.description}”</div>}
        {r.events.filter(e => e.message).map((e, i) => <div key={i} style={{ fontSize: 12, marginTop: 6 }}><b>{e.actortype}</b> · {fmtDate(e.createdat)}: <span style={{ whiteSpace: 'pre-wrap' }}>{e.message}</span></div>)}
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input className="input" style={{ flex: 1 }} placeholder="Add a comment" maxLength={2000} value={text[r.returnid] || ''} onChange={e => setText(t => ({ ...t, [r.returnid]: e.target.value }))} />
          <button className="btn btn-outline btn-sm" disabled={!(text[r.returnid] || '').trim()} onClick={() => send(r.returnid)}>Send</button>
        </div>
      </div>))}
  </>);
}

function Earnings() {
  const [ledger, setL] = useState(null); const [st, setSt] = useState([]); const [err, setErr] = useState('');
  useEffect(() => { Promise.all([sellerApi.ledger(), sellerApi.settlements()]).then(([l, s]) => { setL(l); setSt(s); }).catch(x => setErr(x.message)); }, []);
  if (err) return <Msg err={err} />; if (!ledger) return <p>Loading…</p>;
  return (<>
    <h3>Payouts</h3>
    <Table rows={st} cols={[{ h: 'Period', v: r => `${fmtDate(r.periodstart)} – ${fmtDate(r.periodend)}` }, { h: 'Sales', v: r => inr(r.grossamount) }, { h: 'Commission', v: r => inr(r.commissionamount) },
      { h: 'Payout', v: r => <b>{inr(r.netamount)}</b> }, { h: 'Status', v: r => <Pill text={r.status} tone={toneFor(r.status)} /> }, { h: 'Reference', v: r => r.payoutreference || '' }]} empty="No payouts yet." />
    <h3 style={{ margin: '20px 0 8px' }}>Earnings ledger</h3>
    <Table rows={ledger} cols={[{ h: 'Order', v: r => '#' + r.orderid }, { h: 'Sale', v: r => inr(r.grossamount) }, { h: 'Rate', v: r => r.commissionrate == null ? '—' : Number(r.commissionrate) + '%' },
      { h: 'Commission', v: r => inr(r.commissionamount) }, { h: 'You earn', v: r => inr(r.sellernet) }, { h: 'Status', v: r => <Pill text={r.status} tone={toneFor(r.status)} /> }, { h: 'Date', v: r => fmtDate(r.createdat) }]} empty="No earnings yet. Earnings appear after an order is delivered." />
  </>);
}

export default function SellerPortal() {
  return (
    <SellerProvider>
      <Routes>
        <Route path="login" element={<AuthForm mode="login" />} />
        <Route path="register" element={<AuthForm mode="register" />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="kyc" element={<Kyc />} />
          <Route path="products" element={<Products />} />
          <Route path="orders" element={<Orders />} />
          <Route path="returns" element={<Returns />} />
          <Route path="earnings" element={<Earnings />} />
        </Route>
      </Routes>
    </SellerProvider>
  );
}
