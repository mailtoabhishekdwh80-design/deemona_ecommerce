import React from 'react';

// Promotional board for the home page: "3D Website on Demand". Pure CSS 3D (no libraries), so it costs nothing to load.
// The button opens an email to support; change CONTACT below if requests should go elsewhere.
const CONTACT = 'support@deemona.com';
const SUBJECT = '3D website request';

const css = `
.b3d{display:flex;align-items:center;gap:32px;background:linear-gradient(120deg,#0f1b2d 0%,#1d2f4a 60%,#26395a 100%);color:#fff;border-radius:6px;padding:28px 40px;margin-bottom:20px;overflow:hidden;position:relative}
.b3d-stage{width:120px;height:120px;perspective:600px;flex:none}
.b3d-cube{width:100%;height:100%;position:relative;transform-style:preserve-3d;animation:b3dspin 9s linear infinite}
.b3d-face{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;color:#0f1b2d;background:linear-gradient(135deg,#f6d776,#f0c14b);border:2px solid #fff3;box-shadow:inset 0 0 18px #0003}
.b3d-face:nth-child(1){transform:translateZ(60px)}
.b3d-face:nth-child(2){transform:rotateY(90deg) translateZ(60px)}
.b3d-face:nth-child(3){transform:rotateY(180deg) translateZ(60px)}
.b3d-face:nth-child(4){transform:rotateY(-90deg) translateZ(60px)}
.b3d-face:nth-child(5){transform:rotateX(90deg) translateZ(60px)}
.b3d-face:nth-child(6){transform:rotateX(-90deg) translateZ(60px)}
@keyframes b3dspin{from{transform:rotateX(-22deg) rotateY(0)}to{transform:rotateX(-22deg) rotateY(360deg)}}
.b3d-text{flex:1;min-width:0}
.b3d-text h2{margin:0 0 6px;font-size:30px;font-weight:800;letter-spacing:-.3px}
.b3d-text p{margin:0;font-size:15px;line-height:1.5;color:#d6deea;max-width:640px}
.b3d-btn{flex:none;display:inline-block;background:#f0c14b;color:#111;font-weight:700;font-size:15px;padding:12px 26px;border-radius:8px;text-decoration:none;box-shadow:0 2px 10px #f0c14b55}
.b3d-btn:hover{background:#f6d776}
@media(max-width:720px){.b3d{flex-direction:column;text-align:center;padding:22px 18px;gap:18px}.b3d-text h2{font-size:23px}.b3d-stage{width:96px;height:96px}.b3d-face{font-size:28px}.b3d-face:nth-child(1){transform:translateZ(48px)}.b3d-face:nth-child(2){transform:rotateY(90deg) translateZ(48px)}.b3d-face:nth-child(3){transform:rotateY(180deg) translateZ(48px)}.b3d-face:nth-child(4){transform:rotateY(-90deg) translateZ(48px)}.b3d-face:nth-child(5){transform:rotateX(90deg) translateZ(48px)}.b3d-face:nth-child(6){transform:rotateX(-90deg) translateZ(48px)}}
@media(prefers-reduced-motion:reduce){.b3d-cube{animation:none;transform:rotateX(-22deg) rotateY(35deg)}}
`;

export default function Board3D() {
  return (
    <section className="b3d" aria-label="3D website on demand">
      <style>{css}</style>
      <div className="b3d-stage" aria-hidden="true">
        <div className="b3d-cube">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="b3d-face">3D</div>)}</div>
      </div>
      <div className="b3d-text">
        <h2>3D Website on Demand</h2>
        <p>Want your business or online store to come alive in 3D? Tell us what you need and we will build it for you.</p>
      </div>
      <a className="b3d-btn" href={`mailto:${CONTACT}?subject=${encodeURIComponent(SUBJECT)}`}>Request yours</a>
    </section>
  );
}
