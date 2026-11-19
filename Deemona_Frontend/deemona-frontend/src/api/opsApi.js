// api/opsApi.js — admin clients for fraud review, COD reconciliation and image upload.
// Goes through the app's shared client so an expired admin token refreshes automatically.
import sharedApi from './index.js';

const un = p => p.then(r => r?.data ?? r).catch(e => {
  throw Object.assign(new Error(e?.error || e?.message || 'Request failed'), { status: e?.status });
});

export const fraudApi = {
  queue:   (status, level, page) => un(sharedApi.get('/fraud/admin/queue', { params: { status: status || 'pending', level: level || undefined, page } })),
  detail:  id => un(sharedApi.get(`/fraud/admin/orders/${id}`)),
  review:  (id, decision, note) => un(sharedApi.post(`/fraud/admin/orders/${id}/review`, { decision, note })),
  rescore: id => un(sharedApi.post(`/fraud/admin/orders/${id}/rescore`)),
  analytics: days => un(sharedApi.get('/fraud/admin/analytics', { params: { days } })),
};

export const codApi = {
  summary:     () => un(sharedApi.get('/cod/admin/summary')),
  orders:      (status, page) => un(sharedApi.get('/cod/admin/orders', { params: { status, page } })),
  collected:   (orderId, body) => un(sharedApi.post(`/cod/admin/orders/${orderId}/collected`, body || {})),
  notCollected:(orderId, note, carrier) => un(sharedApi.post(`/cod/admin/orders/${orderId}/not-collected`, { note, carrier })),
  remit:       body => un(sharedApi.post('/cod/admin/remittances', body)),
  remittances: page => un(sharedApi.get('/cod/admin/remittances', { params: { page } })),
  remittance:  id => un(sharedApi.get(`/cod/admin/remittances/${id}`)),
  resolve:     (id, body) => un(sharedApi.post(`/cod/admin/remittances/${id}/resolve`, body)),
  uploadEvidence: file => { const f = new FormData(); f.append('file', file); return un(sharedApi.post('/cod/admin/evidence', f, { headers: { 'Content-Type': 'multipart/form-data' } })); },
  evidence:    fileId => sharedApi.get(`/cod/admin/evidence/${fileId}`, { responseType: 'blob' }),
  adjustments: id => un(sharedApi.get(`/cod/admin/remittances/${id}/adjustments`)),
  approve:     (adjId, note) => un(sharedApi.post(`/cod/admin/adjustments/${adjId}/approve`, { note })),
  reject:      (adjId, note) => un(sharedApi.post(`/cod/admin/adjustments/${adjId}/reject`, { note })),
};

// Shrinks a photo in the browser before upload: longest side 1400px, JPEG. Keeps product images small (the server
// accepts at most 1.5 MB) and drops the camera's location/EXIF data, because a canvas re-draw carries none of it.
export async function shrinkImage(file, maxSide = 1400, quality = 0.85) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file');
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);      // white behind transparent PNGs
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', quality));
  if (!blob) throw new Error('Could not process this image');
  return new File([blob], (file.name.replace(/\.[^.]+$/, '') || 'image') + '.jpg', { type: 'image/jpeg' });
}

export const uploadApi = {
  // admin product image -> { url }
  productImage: file => { const f = new FormData(); f.append('file', file);
    return un(sharedApi.post('/files/product-image', f, { headers: { 'Content-Type': 'multipart/form-data' } })); },
};

export const auditApi = {
  list: params => un(sharedApi.get('/admin/audit-log', { params })),
};

export const reconApi = {
  refunds:      () => un(sharedApi.get('/admin/reconciliation/refunds')),
  orders:       days => un(sharedApi.get('/admin/reconciliation/orders', { params: { days } })),
  syncRefund:   id => un(sharedApi.post(`/admin/reconciliation/refunds/${id}/sync`)),
  syncAll:      () => un(sharedApi.post('/admin/reconciliation/refunds/sync')),
};

export const monitorApi = {
  overview:  () => un(sharedApi.get('/admin/monitor/overview')),
  probe:     () => un(sharedApi.post('/admin/monitor/probe', {}, { timeout: 45000 })),
  testAlert: () => un(sharedApi.post('/admin/monitor/test-alert', {}, { timeout: 45000 })),
};

export const supportApi = {
  list:   params => un(sharedApi.get('/admin/support', { params })),
  get:    id => un(sharedApi.get(`/admin/support/${id}`)),
  reply:  (id, message, internal = false) => un(sharedApi.post(`/admin/support/${id}/reply`, { message, internal })),
  update: (id, body) => un(sharedApi.patch(`/admin/support/${id}`, body)),
};

export const todayApi = {
  get:        () => un(sharedApi.get('/admin/today')),
  sendDigest: () => un(sharedApi.post('/admin/today/send-digest', {})),
};

export const trackingApi = {
  get: orderId => un(sharedApi.get(`/orders/${orderId}/tracking`)),
  add: (orderId, body) => un(sharedApi.post(`/admin/orders/${orderId}/tracking`, body)),
};
