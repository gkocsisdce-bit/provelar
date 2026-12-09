'use client';

import { useEffect } from 'react';

// Fires a single anonymous visit ping per browser session.
export function VisitTracker() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem('sk_visit_tracked')) return;
      sessionStorage.setItem('sk_visit_tracked', '1');
      fetch('/api/track/visit', { method: 'POST', keepalive: true }).catch(() => {});
    } catch {
      // sessionStorage unavailable (private mode) — ping once anyway.
      fetch('/api/track/visit', { method: 'POST', keepalive: true }).catch(() => {});
    }
  }, []);
  return null;
}
