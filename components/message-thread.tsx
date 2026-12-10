'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Info } from 'lucide-react';
import { toast } from 'sonner';
import { SafeDate } from '@/components/safe-format';

// Kérdés-válasz egy igényhez, az ügyfél és egy ajánlattevő között.
// role=CLIENT: az ügyfél (vagy kereső szolgáltató) nézete, professionalId kötelező.
// role=PROVIDER: az ajánlattevő nézete a saját szálára.

type Msg = { id: string; senderRole: 'CLIENT' | 'PROVIDER'; body: string; createdAt: string };

export function MessageThread({
  requestId,
  professionalId,
  role,
  otherLabel,
  onChange,
  onSupplement,
}: {
  requestId: string;
  professionalId?: string;
  role: 'CLIENT' | 'PROVIDER';
  otherLabel: string;
  onChange?: () => void;
  /** Ügyfélnél: a válasz átvitele az igény kiegészítésébe (mindenki látja). */
  onSupplement?: (text: string) => void;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [meta, setMeta] = useState<{ canSend: boolean; waitingForClient: boolean; revealed: boolean; closed: boolean } | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const q = professionalId ? `?p=${encodeURIComponent(professionalId)}` : '';

  const load = async () => {
    try {
      const res = await fetch(`/api/service-requests/${requestId}/messages${q}`);
      const data = await res.json();
      if (!res.ok) return;
      setMessages(data.messages ?? []);
      setMeta({ canSend: data.canSend, waitingForClient: data.waitingForClient, revealed: data.revealed, closed: data.closed });
      onChange?.();
    } catch {
      /* csendben */
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId, professionalId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  const send = async () => {
    const t = text.trim();
    if (t.length < 2) return;
    setSending(true);
    try {
      const res = await fetch(`/api/service-requests/${requestId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: t, professionalId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Az üzenet nem ment el');
      } else {
        setText('');
        await load();
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setSending(false);
    }
  };

  const mine = role;
  return (
    <div className="space-y-3">
      {messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {role === 'PROVIDER'
            ? 'Ha valami nem derül ki az igényből, itt kérdezhet az ügyféltől – az ajánlat beküldése előtt is.'
            : 'Itt kérdezhet az ajánlattevőtől, vagy válaszolhat a kérdéseire.'}
        </p>
      ) : (
        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {messages.map((m) => {
            const own = m.senderRole === mine;
            return (
              <div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded px-3 py-2 text-sm ${own ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                  <p className="text-[11px] opacity-75 mb-0.5">
                    {own ? 'Ön' : otherLabel} · <SafeDate date={m.createdAt} options={{ dateStyle: 'short', timeStyle: 'short' }} />
                  </p>
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
      )}

      {meta?.closed ? (
        <p className="text-sm text-muted-foreground">Az igény lezárult, üzenet már nem küldhető.</p>
      ) : meta?.waitingForClient ? (
        <p className="rounded border p-3 text-sm text-muted-foreground">
          Az ügyfél még nem válaszolt a kérdésére. Újabb kérdést a válasza után küldhet – így az ügyfél nem kap egyszerre sok kérdést.
        </p>
      ) : meta?.canSend ? (
        <div className="space-y-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder={role === 'PROVIDER' ? 'Kérdése az ügyfélhez…' : 'Üzenete…'}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-start sm:justify-between">
            <p className="flex gap-1.5 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Ide nem csatolhat fájlt. Az iratok (pl. bevallás, szerződés, bankszámlakivonat) bizalmas adatokat tartalmaznak: ezeket
                csak annak küldje el, akivel felvették a kapcsolatot, a saját e-mailjéből vagy az általa kért módon.
                {!meta.revealed && ' Elérhetőséget (e-mail, telefon, webcím) a kapcsolatfelvétel előtt nem lehet üzenetben küldeni.'}
              </span>
            </p>
            <Button onClick={send} disabled={sending || text.trim().length < 2} className="w-full sm:w-auto shrink-0">
              <Send className="mr-1 h-4 w-4" /> Küldés
            </Button>
          </div>
          {role === 'CLIENT' && onSupplement && (
            <div className="rounded border bg-muted/40 p-3 text-xs text-muted-foreground space-y-2">
              <p>
                Ezt a választ csak a kérdező kapja meg. Ha az információ a többi ajánlattevőnek is fontos lehet, megírhatja az igény
                kiegészítéseként is: azt mindenki látja, a kérdező kiléte és kérdése nélkül.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => {
                  const lastOwn = [...messages].reverse().find((m) => m.senderRole === 'CLIENT')?.body ?? '';
                  onSupplement(text.trim() || lastOwn);
                }}
              >
                Kiegészítést írok
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
