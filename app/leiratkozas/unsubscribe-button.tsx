'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

// Gombnyomásra iratkozik le (a levelezőprogramok linkellenőrzése így nem iratkoztatja le véletlenül).
export function UnsubscribeButton({ token }: { token: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const go = async () => {
    setState('busy');
    try {
      const r = await fetch('/api/waitlist/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ t: token }),
      });
      setState(r.ok ? 'done' : 'error');
    } catch {
      setState('error');
    }
  };
  if (state === 'done') {
    return <p className="text-sm">Leiratkozott. E-mail-címét töröltük a listáról, több értesítést nem küldünk.</p>;
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Ha nem kér értesítést az indulásról, kattintson a gombra. E-mail-címét töröljük a listáról.</p>
      <Button onClick={go} disabled={state === 'busy'} className="w-full">Leiratkozom</Button>
      {state === 'error' && <p className="text-sm text-destructive">Nem sikerült. Kérjük, próbálja újra.</p>}
    </div>
  );
}
