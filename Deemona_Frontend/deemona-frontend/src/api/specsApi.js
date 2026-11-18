// api/specsApi.js — admin client for product spec review (/api/specs/*)
import sharedApi from './index.js';

const un = p => p.then(r => r?.data ?? r).catch(e => {
  throw Object.assign(new Error(e?.error || e?.message || 'Request failed'), { status: e?.status });
});

export const TRUST = {
  verified: { label: 'Verified',            color: '#3fb97f' },
  stated:   { label: 'From listing',        color: '#3987e5' },
  check:    { label: 'Needs checking',      color: '#fab219' },
  none:     { label: 'No specs',            color: '#7a8299' },
};

export const specsApi = {
  review:   params     => un(sharedApi.get('/specs/review', { params })),
  one:      id         => un(sharedApi.get(`/specs/${id}`)),
  save:     (id, specs) => un(sharedApi.put(`/specs/${id}`, { specs })),
  verify:   id         => un(sharedApi.post(`/specs/${id}/verify`)),
  unverify: id         => un(sharedApi.post(`/specs/${id}/unverify`)),
  bulkVerify: body     => un(sharedApi.post('/specs/bulk-verify', body)),
};
