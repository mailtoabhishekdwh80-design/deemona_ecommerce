import React, { useEffect, useState } from 'react';

// Interactive 3D view of a product (a .glb file). Google's <model-viewer> is loaded only when this component first
// appears, so shoppers who never open the 3D view download nothing extra.
export default function Model3DViewer({ src, name }) {
  const [state, setState] = useState('loading');   // loading | ready | error

  useEffect(() => {
    let live = true;
    import('@google/model-viewer').then(() => { if (live) setState('ready'); }).catch(() => { if (live) setState('error'); });
    return () => { live = false; };
  }, []);

  if (state === 'error') return <div style={{ color: 'var(--muted)', fontSize: 14, padding: 24, textAlign: 'center' }}>The 3D view could not be loaded. Please use the photos.</div>;
  if (state === 'loading') return <div style={{ color: 'var(--muted)', fontSize: 14 }}>Loading 3D view…</div>;

  return (
    <model-viewer
      src={src}
      alt={`3D model of ${name || 'product'}`}
      camera-controls=""
      auto-rotate=""
      touch-action="pan-y"
      shadow-intensity="1"
      environment-image="neutral"
      ar=""
      ar-modes="scene-viewer webxr"
      onError={() => setState('error')}
      style={{ width: '100%', height: '100%', minHeight: 320, background: 'transparent', '--poster-color': 'transparent' }}
    />
  );
}
