// api/sellerApi.js — client for the seller marketplace endpoints (/api/sellers/*)
//
// Two clients on purpose:
//   sellerApi  — uses the SELLER token (localStorage "seller_token"). Seller
//                tokens are signed with a different secret from customer/admin
//                tokens, so they are kept in their own storage key and never
//                sent to non-seller endpoints.
//   adminSellerApi — goes through the app's shared client (admin "access_token" with auto-refresh).
import axios from 'axios';
import sharedApi from './index.js';   // admin calls reuse the app's client so expired admin tokens auto-refresh

const BASE = import.meta.env.VITE_API_URL || '/api';
export const SELLER_TOKEN_KEY = 'seller_token';

function make(tokenKey) {
  const inst = axios.create({ baseURL: `${BASE}/sellers`, timeout: 30000, headers: { 'Content-Type': 'application/json' } });
  inst.interceptors.request.use(cfg => {
    const t = localStorage.getItem(tokenKey);
    if (t) cfg.headers.Authorization = `Bearer ${t}`;
    return cfg;
  });
  inst.interceptors.response.use(
    res => res.data?.data ?? res.data,
    err => {
      const status = err.response?.status;
      const e = new Error(
        status === 404 && !err.response?.data?.error?.includes('not found')
          ? 'The seller programme is not open yet.'
          : err.response?.data?.error || err.message || 'Request failed');
      e.status = status;
      return Promise.reject(e);
    }
  );
  return inst;
}

const s = make(SELLER_TOKEN_KEY);
// Admin: shared client (handles token refresh); unwrap { success, data } and normalise errors.
const un = p => p.then(r => r?.data ?? r).catch(e => { throw Object.assign(new Error(e?.error || e?.message || 'Request failed'), { status: e?.status }); });
const a = {
  get:  (u, c) => un(sharedApi.get('/sellers' + u, c)),
  post: (u, b, c) => un(sharedApi.post('/sellers' + u, b, c)),
};

export const sellerApi = {
  register:  body => s.post('/register', body),
  login:     body => s.post('/login', body),
  me:        ()   => s.get('/me'),
  saveProfile: body => s.put('/me/profile', body),
  kycList:   ()   => s.get('/me/kyc'),
  kycAdd:    body => s.post('/me/kyc', body),
  // KYC document as a file (stored encrypted, private)
  kycUpload: (docType, file) => { const f = new FormData(); f.append('docType', docType); f.append('file', file);
    return s.post('/me/kyc/upload', f, { headers: { 'Content-Type': 'multipart/form-data' } }); },
  kycFile:   docId => s.get(`/me/kyc/${docId}/file`, { responseType: 'blob' }),
  productImage: file => { const f = new FormData(); f.append('file', file);
    return s.post('/me/product-image', f, { headers: { 'Content-Type': 'multipart/form-data' } }); },
  products:  ()   => s.get('/me/products', { params: { limit: 100 } }),
  createProduct: body => s.post('/me/products', body),
  updateProduct: (id, body) => s.put(`/me/products/${id}`, body),
  submitProduct: id => s.post(`/me/products/${id}/submit`),
  setStock:  (id, stockQuantity) => s.patch(`/me/products/${id}/stock`, { stockQuantity }),
  orders:    ()   => s.get('/me/orders', { params: { limit: 100 } }),
  ledger:    ()   => s.get('/me/ledger', { params: { limit: 100 } }),
  settlements: () => s.get('/me/settlements'),
  dashboard: ()   => s.get('/me/dashboard'),
  returns:   ()   => s.get('/me/returns'),
  returnMessage: (id, message) => s.post(`/me/returns/${id}/messages`, { message }),
};

export const adminSellerApi = {
  sellers:   status => a.get('/admin/sellers', { params: { status: status || undefined, limit: 100 } }),
  seller:    id => a.get(`/admin/sellers/${id}`),
  performance: id => a.get(`/admin/sellers/${id}/performance`),
  // Opens a KYC file with the admin's login (a plain link cannot carry it). Returns a blob.
  kycFile:   docId => sharedApi.get(`/sellers/admin/kyc/${docId}/file`, { responseType: 'blob' }),
  reviewDoc: (id, docId, decision, note) => a.post(`/admin/sellers/${id}/kyc/${docId}`, { decision, note }),
  setStatus: (id, status, reason) => a.post(`/admin/sellers/${id}/status`, { status, reason }),
  listings:  status => a.get('/admin/products', { params: { status, limit: 100 } }),
  approveListing: id => a.post(`/admin/products/${id}/approve`),
  rejectListing:  (id, reason) => a.post(`/admin/products/${id}/reject`, { reason }),
  rules:     () => a.get('/admin/commission-rules'),
  addRule:   body => a.post('/admin/commission-rules', body),
  removeRule: id => a.delete(`/admin/commission-rules/${id}`),
  effectiveRate: params => a.get('/admin/commission-rules/effective', { params }),
  accrue:    () => a.post('/admin/ledger/accrue'),
  settlements: () => a.get('/admin/settlements'),
  createSettlement: body => a.post('/admin/settlements', body),
  approveSettlement: id => a.post(`/admin/settlements/${id}/approve`),
  markPaid:  (id, payoutReference) => a.post(`/admin/settlements/${id}/mark-paid`, { payoutReference }),
  cancelSettlement: id => a.post(`/admin/settlements/${id}/cancel`),
};

// Show a downloaded file (a Blob) in a new tab, then free it.
export function openBlob(blob) {
  const url = URL.createObjectURL(blob);
  const w = window.open(url, '_blank', 'noopener');
  if (!w) { const a = document.createElement('a'); a.href = url; a.download = 'document'; a.click(); }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
