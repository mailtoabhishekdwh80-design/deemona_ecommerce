// api/returnsApi.js — customer and admin client for returns, refunds and disputes (/api/returns/*)
// Goes through the app's shared client so an expired token refreshes automatically.
import sharedApi from './index.js';

const un = p => p.then(r => r?.data ?? r).catch(e => {
  throw Object.assign(new Error(e?.error || e?.message || 'Request failed'), { status: e?.status });
});

export const RETURN_REASONS = {
  damaged: 'Item arrived damaged',
  wrong_item: 'Wrong item received',
  not_as_described: 'Not as described',
  not_received: 'Not received',
  changed_mind: 'Changed my mind',
  other: 'Something else',
};

export const RETURN_STATUS = {
  requested:      { label: 'Waiting for review', tone: 'warn' },
  approved:       { label: 'Approved',           tone: 'good' },
  rejected:       { label: 'Rejected',           tone: 'bad' },
  disputed:       { label: 'Escalated',          tone: 'warn' },
  rejected_final: { label: 'Rejected (final)',   tone: 'bad' },
  received:       { label: 'Item received',      tone: 'good' },
  refunded:       { label: 'Refunded',           tone: 'good' },
  cancelled:      { label: 'Cancelled',          tone: 'neutral' },
};

export const returnsApi = {
  // customer
  eligibility: orderId => un(sharedApi.get(`/returns/eligibility/${orderId}`)),
  create:      body => un(sharedApi.post('/returns', body)),
  mine:        orderId => un(sharedApi.get('/returns/mine', { params: orderId ? { orderId } : {} })),
  detail:      id => un(sharedApi.get(`/returns/mine/${id}`)),
  message:     (id, message) => un(sharedApi.post(`/returns/mine/${id}/messages`, { message })),
  cancel:      id => un(sharedApi.post(`/returns/mine/${id}/cancel`)),
  pickupAddress: (id, address) => un(sharedApi.post(`/returns/mine/${id}/pickup-address`, { address })),
  escalate:    (id, message) => un(sharedApi.post(`/returns/mine/${id}/escalate`, { message })),
  // admin
  adminList:   (status, page) => un(sharedApi.get('/returns/admin/list', { params: { status: status || 'open', page } })),
  adminDetail: id => un(sharedApi.get(`/returns/admin/${id}`)),
  decide:      (id, decision, note) => un(sharedApi.post(`/returns/admin/${id}/decision`, { decision, note })),
  receive:     (id, restock, note) => un(sharedApi.post(`/returns/admin/${id}/receive`, { restock, note })),
  refund:      (id, amount, reference, note, viaGateway) => un(sharedApi.post(`/returns/admin/${id}/refund`, { amount, reference: reference || undefined, note, viaGateway: !!viaGateway })),
  schedulePickup: (id, body) => un(sharedApi.post(`/returns/admin/${id}/pickup`, body)),
  pickupStatus:   (id, status, note) => un(sharedApi.post(`/returns/admin/${id}/pickup/status`, { status, note })),
  adminMessage:(id, message) => un(sharedApi.post(`/returns/admin/${id}/messages`, { message })),
};
