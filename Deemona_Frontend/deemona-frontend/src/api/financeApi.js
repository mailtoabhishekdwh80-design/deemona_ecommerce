// api/financeApi.js — admin client for the GMV / commission / shipping / margin reports (/api/finance/*)
// Goes through the app's shared client so an expired admin token refreshes automatically.
import sharedApi from './index.js';

const un = p => p.then(r => r?.data ?? r).catch(e => {
  throw Object.assign(new Error(e?.error || e?.message || 'Request failed'), { status: e?.status });
});
const clean = p => Object.fromEntries(Object.entries(p || {}).filter(([, v]) => v !== '' && v != null));

export const financeApi = {
  summary:    p => un(sharedApi.get('/finance/summary',     { params: clean(p) })),
  daily:      p => un(sharedApi.get('/finance/daily',       { params: clean(p) })),
  bySeller:   p => un(sharedApi.get('/finance/by-seller',   { params: clean(p) })),
  byCategory: p => un(sharedApi.get('/finance/by-category', { params: clean(p) })),
  missingShippingCosts: p => un(sharedApi.get('/finance/shipping-costs', { params: clean(p) })),
  setShippingCost: (orderId, cost, carrier) => un(sharedApi.put(`/finance/shipping-costs/${orderId}`, { cost, carrier: carrier || undefined })),
  // The shared client returns the response body, which for responseType "blob" is the file itself.
  csv: (p, groupBy) => sharedApi.get('/finance/export.csv', { params: { ...clean(p), groupBy }, responseType: 'blob' }),
};
