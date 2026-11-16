// components/ActivityTracker.jsx — records product page views for recommendations.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/index.js';
import { getSid } from '../lib/session.js';

export const productIdFromPath = pathname => {
  const m = /^\/products?\/(\d+)\/?$/.exec(pathname);
  return m ? Number(m[1]) : null;
};

export default function ActivityTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    const productId = productIdFromPath(pathname);
    if (!productId) return;
    api.post('/reco/track', { productId, event: 'view', sid: getSid() }).catch(() => {});
  }, [pathname]);
  return null;
}
