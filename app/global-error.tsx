'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Súlyos alkalmazáshiba:', error);
  }, [error]);

  return (
    <html lang="hu">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#f8fafc', color: '#0f172a' }}>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ maxWidth: '28rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem' }}>⚠️</div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.5rem' }}>Hiba történt</h1>
            <p style={{ marginTop: '0.75rem', color: '#64748b' }}>
              Váratlan hiba lépett fel. Kérjük, töltse újra az oldalt.
            </p>
            <button
              onClick={() => reset()}
              style={{ marginTop: '1.5rem', padding: '0.625rem 1.25rem', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: '0.5rem', fontSize: '1rem', cursor: 'pointer' }}
            >
              Újrapróbálom
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
