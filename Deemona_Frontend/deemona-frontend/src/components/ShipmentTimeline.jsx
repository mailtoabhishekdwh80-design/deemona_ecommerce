// Shows where a parcel has been: each step with its time, place and note. Used on the customer's order page and in the admin Orders screen.
import React, { useEffect, useState } from 'react';
import { trackingApi } from '../api/opsApi.js';

const when = d => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const DOT = { delivered: '#007600', attempt_failed: '#B12704', returned: '#B12704', note: '#888' };

export default function ShipmentTimeline({ orderId, admin = false, refreshKey = 0 }) {
  const [t, setT] = useState(null);
  const [err, setErr] = useState(false);
  useEffect(() => { setErr(false); trackingApi.get(orderId).then(setT).catch(() => setErr(true)); }, [orderId, refreshKey]);
  if (err) return <p style={{ fontSize: 13, color: '#888' }}>Tracking details are not available right now.</p>;
  if (!t) return <p style={{ fontSize: 13, color: '#888' }}>Loading tracking…</p>;
  const events = [...(t.events || [])].reverse();   // newest first
  return (
    <div>
      {(t.trackingNumber || t.expectedBy) && (
        <div style={{ fontSize: 13, marginBottom: 10, color: '#0F1111', lineHeight: 1.6 }}>
          {t.trackingNumber && <div><b>Tracking number:</b> {t.trackingNumber}{t.carrier ? ` · ${t.carrier}` : ''}</div>}
          {t.courierSite && <div><a href={t.courierSite} target="_blank" rel="noopener noreferrer" style={{ color: '#0066C0' }}>Open {t.carrier}'s website to track with this number ↗</a></div>}
          {t.expectedBy && !t.deliveredOn && <div><b>Expected by:</b> {new Date(t.expectedBy).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>}
          {t.attempts > 0 && !t.deliveredOn && <div style={{ color: '#B12704' }}>{t.attempts} delivery attempt{t.attempts > 1 ? 's' : ''} could not be completed.</div>}
        </div>
      )}
      {events.length === 0
        ? <p style={{ fontSize: 13, color: '#888' }}>No shipment updates yet. We'll add each step here as your parcel moves.</p>
        : (
          <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {events.map((e, i) => (
              <li key={e.id} style={{ display: 'flex', gap: 12, paddingBottom: 12, position: 'relative' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', marginTop: 3, background: i === 0 ? (DOT[e.stage] || '#FF9900') : '#C7CBCB', flexShrink: 0 }} />
                  {i < events.length - 1 && <span style={{ width: 2, flex: 1, background: '#E3E6E6', marginTop: 2 }} />}
                </div>
                <div style={{ fontSize: 13, color: '#0F1111' }}>
                  <div style={{ fontWeight: 700 }}>{e.label}{admin && e.visible === false && <span style={{ marginLeft: 8, fontSize: 11, color: '#B12704', fontWeight: 600 }}>internal</span>}</div>
                  <div style={{ color: '#565959', fontSize: 12 }}>{when(e.at)}{e.location ? ` · ${e.location}` : ''}</div>
                  {e.note && <div style={{ marginTop: 2 }}>{e.note}</div>}
                  {e.receivedBy && <div style={{ marginTop: 2 }}>Received by {e.receivedBy}</div>}
                </div>
              </li>
            ))}
          </ol>
        )}
    </div>
  );
}
