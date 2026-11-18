// components/ImageUploadButton.jsx — pick a photo, shrink it in the browser, upload it, hand back the URL.
import React, { useRef, useState } from 'react';
import { shrinkImage } from '../api/opsApi.js';

export default function ImageUploadButton({ upload, onUploaded, label = 'Upload a photo' }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async e => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setErr(''); setBusy(true);
    try { const small = await shrinkImage(file); const r = await upload(small); onUploaded(r.url); }
    catch (x) { setErr(x.message || 'Upload failed'); }
    finally { setBusy(false); }
  };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} style={{ display: 'none' }} />
      <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => ref.current?.click()}>{busy ? 'Uploading…' : label}</button>
      {err && <span style={{ color: '#c5221f', fontSize: 12 }}>{err}</span>}
    </span>
  );
}
