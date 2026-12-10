'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeIn } from '@/components/ui/animate';
import { RequesterPanel } from '@/components/requester-panel';

export function ClientDashboard() {
  return (
    <FadeIn>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Ügyfél vezérlőpult</h1>
            <p className="text-muted-foreground">Kövesse igényeit és a beérkező ajánlatokat</p>
          </div>
          <Link href="/igeny">
            <Button><Plus className="mr-1 h-4 w-4" /> Új igény</Button>
          </Link>
        </div>
        <RequesterPanel endpoint="/api/service-requests" />
      </div>
    </FadeIn>
  );
}
