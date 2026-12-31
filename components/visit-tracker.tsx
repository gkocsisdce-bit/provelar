'use client';

import { useEffect } from 'react';
import { SOURCE_KEY, sourceFrom } from '@/lib/traffic-source';

// Fires a single anonymous visit ping per browser session.
export function VisitTracker() {
  useEffect(() => {
    // Forrás: az első külső érkezéskor rögzítjük, belső navigáció nem írja felül.
    try {
      const s = sourceFrom(document.referrer, window.location.search, window.location.hostname);
      if (s && !sessionStorage.getItem(SOURCE_KEY)) sessionStorage.setItem(SOURCE_KEY, s);
    } catch { /* tároló nem elérhető */ }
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
