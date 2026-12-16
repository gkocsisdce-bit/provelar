'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Copy, Mail, Send } from 'lucide-react';
import { toast } from 'sonner';
import { INVITE_SUBJECT, invitePlainText, mailtoHref } from '@/lib/referral-invite-text';

type Invite = { id: string; token: string; channel: string; email: string | null; displayName: string; createdAt: string; opened: boolean; registered: boolean; bonusUntil: string };
type Data = {
  available: boolean;
  link?: string;
  approved?: number;
  monthsEarned?: number;
  maxMonths?: number;
  isFounder?: boolean;
  baseMonths?: number;
  displayName?: string;
  invites?: Invite[];
  stats?: { sent: number; opened: number; linkOpens: number; registered: number; approved: number };
  bonusDays?: number;
  dailyLimit?: number;
};

const fmt = (d: string) => new Date(d).toLocaleDateString('hu-HU');

// Szolgáltatói vezérlőpult: meghívó küldése (a portálról vagy a saját levelezőből), meghívó link, eredmények.
export function ReferralCard() {
  const [d, setD] = useState<Data | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch('/api/professional/referral', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((x: Data | null) => {
        setD(x);
        if (x?.displayName) setName((n) => n || x.displayName!);
      })
      .catch(() => setD(null));
  useEffect(() => { load(); }, []);
  if (!d?.available || !d.link) return null;

  const max = d.maxMonths ?? 12;
  const earned = d.monthsEarned ?? 0;
  const days = d.bonusDays ?? 14;

  const send = async (channel: 'portal' | 'mailto') => {
    if (channel === 'portal' && !email.trim()) { toast.error('Kérjük, adja meg kollégája e-mail-címét.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/professional/referral/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, email, displayName: name, message }),
      });
      const x = await r.json().catch(() => null);
      if (!r.ok) { toast.error(x?.error || 'Nem sikerült. Kérjük, próbálja újra.'); return; }
      if (channel === 'mailto' && x?.mailto) window.location.href = x.mailto;
      else toast.success('A meghívót elküldtük.');
      setEmail('');
      setMessage('');
      load();
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(d.link!);
      toast.success('A meghívó link a vágólapra került.');
    } catch {
      toast.error('Nem sikerült másolni; jelölje ki és másolja kézzel.');
    }
  };

  const reminderHref = (i: Invite) =>
    mailtoHref(i.email ?? '', INVITE_SUBJECT, invitePlainText(i.displayName, `${d.link}&m=${i.token}`));

  const s = d.stats;

  return (
    <Card className="mb-6">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Ajánlja kollégáinak</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p>
          Minden jóváhagyott ajánlásáért <strong>+1 díjmentes hónapot</strong> írunk jóvá Önnek, összesen legfeljebb {max}-t. Ha kollégája a
          meghívótól számított {days} napon belül regisztrál, a jóváhagyás után <strong>ő is +1 díjmentes hónapot</strong> kap. Díjmentes hónap:
          egy olyan hónap, amelyben egyébként fizetne, de egyik szakterületéért sem számítunk fel díjat.
        </p>

        <div className="space-y-3 rounded border p-3">
          <div>
            <Label htmlFor="inv-email">Kollégája e-mail-címe</Label>
            <Input id="inv-email" type="email" value={email} onChange={(e: any) => setEmail(e.target.value)} placeholder="kollega@pelda.hu" className="mt-1" autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="inv-name">Így jelenik meg az ajánlásban</Label>
            <Input id="inv-name" value={name} onChange={(e: any) => setName(e.target.value)} className="mt-1" maxLength={80} />
          </div>
          <div>
            <Label htmlFor="inv-msg">Személyes üzenet <span className="font-normal text-muted-foreground">(nem kötelező)</span></Label>
            <Textarea id="inv-msg" value={message} onChange={(e: any) => setMessage(e.target.value)} rows={3} maxLength={600} className="mt-1"
              placeholder="pl. Szia, én is itt vagyok, érdemes megnézni." />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => send('portal')} disabled={busy}><Send className="mr-1 h-4 w-4" />Meghívó küldése</Button>
            <Button size="sm" variant="outline" onClick={() => send('mailto')} disabled={busy}><Mail className="mr-1 h-4 w-4" />Megnyitás a saját levelezőmben</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            A portálról küldött levél az Ön nevében megy ki, a válasz Önhöz érkezik. Kollégájának egyetlen levelet küldünk; e-mail-címét
            csak az ajánlás nyomon követésére, {days} napig őrizzük. Naponta legfeljebb {d.dailyLimit ?? 10} meghívót küldhet a portálról.
          </p>
        </div>

        <div>
          <p className="mb-1 text-muted-foreground">Vagy ossza meg a meghívó linkjét, ahol szeretné:</p>
          <div className="flex flex-wrap gap-2">
            <Input readOnly value={d.link} className="min-w-[240px] flex-1 font-mono text-xs" onFocus={(e: any) => e.target.select()} aria-label="Meghívó link" />
            <Button size="sm" variant="outline" onClick={copy}><Copy className="mr-1 h-4 w-4" />Másolás</Button>
          </div>
        </div>

        {s && (
          <p className="text-muted-foreground">
            Eddig: {s.sent} meghívó, {s.linkOpens} linkmegnyitás, {s.registered} regisztráció, {s.approved} jóváhagyott ajánlás; {earned} díjmentes hónap jóváírva
            {earned < max ? `, további ${max - earned} érhető el.` : `: elérte a ${max}-t. Köszönjük!`}
          </p>
        )}

        {!!d.invites?.length && (
          <div>
            <p className="mb-1 font-medium">Meghívói</p>
            <ul className="divide-y rounded border">
              {d.invites.slice(0, 10).map((i) => {
                const active = !i.registered && i.email && new Date(i.bonusUntil) > new Date();
                return (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                    <span>
                      {i.email ?? (i.channel === 'mailto' ? 'saját levelezőből' : 'meghívott')}
                      <span className="text-muted-foreground"> · {fmt(i.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="text-muted-foreground">{i.registered ? 'Regisztrált' : i.opened ? 'Megnyitotta' : 'Még nem nyitotta meg'}</span>
                      {active && <a className="underline" href={reminderHref(i)}>Emlékeztető</a>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
