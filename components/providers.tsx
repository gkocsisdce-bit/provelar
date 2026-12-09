'use client';

import { SessionProvider } from 'next-auth/react';
import { ReactNode } from 'react';
import { VisitTracker } from '@/components/visit-tracker';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <VisitTracker />
      {children}
    </SessionProvider>
  );
}
