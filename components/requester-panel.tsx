'use client';

import { OfferReport } from '@/components/offer-report';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { FileText, Clock, CheckCircle, ShieldCheck, MapPin, Globe, MessageSquare, UserRound, Users, ArrowDownUp } from 'lucide-react';
import { CATEGORY_MAP, feeUnit } from '@/lib/constants';
import { SafeDate } from '@/components/safe-format';
import { MessageThread } from '@/components/message-thread';
import { OfferContent, ProviderProfileSummary } from '@/components/offer-view';
import { OfferCompare } from '@/components/offer-compare';

// Az igénylő nézete (ügyfél, vagy kereső szolgáltató): igények, névtelen ajánlatok semleges
// sorrendben, kapcsolatfelvétel (igényenként összesen 3 ingyenes), megbízás (csak kapcsolatfelvétel
// után), lezárás, kérdés-válasz, az igény kiegészítése. A szabályok a szerveren vannak
// (lib/workflow.ts); ez csak a felület.

const OFFER_BADGE: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  SENT: { label: 'Új', variant: 'default' },
  READ: { label: 'Megnyitva', variant: 'outline' },
  CONTACTED: { label: 'Kapcsolatban', variant: 'secondary' },
  RELEASED: { label: 'Elengedve', variant: 'outline' },
  ACCEPTED: { label: 'Megbízva', variant: 'default' },
  DECLINED: { label: 'Nem választott', variant: 'outline' },
};

const CLOSE_TEXT: Record<string, string> = {
  AWARDED: 'Lezárva – megbízással',
  NO_SELECTION: 'Lezárva – választás nélkül',
  AUTO_TIMEOUT: 'Lezárva – a döntési idő lejárt',
};

function money(n: number | null | undefined) {
  return (n ?? 0).toLocaleString('hu-HU');
}

function PriceLine({ o }: { o: any }) {
  const unit = feeUnit(o?.feeType, o?.currency);
  if (o?.priceAccounting != null && o?.priceTaxAdvisor != null) {
    return (
      <div className="text-sm">
        <div>Könyvelés: <strong>{money(o.priceAccounting)} {unit}</strong></div>
        <div>Adótanácsadás: <strong>{money(o.priceTaxAdvisor)} {unit}</strong></div>
        <div className="text-muted-foreground">Összesen nettó: {money(o.priceNet)} {unit}</div>
      </div>
    );
  }
  return <div className="text-sm"><strong>{money(o?.priceNet)} {unit}</strong> <span className="text-muted-foreground">nettó</span></div>;
}

function providerTitle(p: any): string {
  if (p?.revealed) return p.companyName || p.name || p.alias;
  return p?.alias ?? 'Ajánlattevő';
}

export function RequesterPanel({ endpoint, emptyCta }: { endpoint: string; emptyCta?: { href: string; label: string; text: string } }) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortByPrice, setSortByPrice] = useState<Record<string, boolean>>({});
  const [openOffer, setOpenOffer] = useState<{ offer: any; req: any } | null>(null);
  const [openThread, setOpenThread] = useState<{ req: any; professionalId: string; alias: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [suppText, setSuppText] = useState<Record<string, string>>({});
  const [suppOpen, setSuppOpen] = useState<Record<string, boolean>>({});
  const [compare, setCompare] = useState<{ req: any; offers: any[] } | null>(null);

  const openCompare = async (req: any) => {
    try {
      const res = await fetch(`/api/service-requests/${req.id}/compare`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) return toast.error(data?.error || 'Hiba az összehasonlítás megnyitásakor');
      setCompare({ req, offers: data });
      load();
    } catch {
      toast.error('Hiba az összehasonlítás megnyitásakor');
    }
  };

  // A kérdés-válaszból: a válasz átvitele az igény kiegészítésébe (átfogalmazható).
  const startSupplement = (reqId: string, text: string) => {
    setSuppText((s) => ({ ...s, [reqId]: text }));
    setSuppOpen((s) => ({ ...s, [reqId]: true }));
    setOpenOffer(null);
    setOpenThread(null);
    setTimeout(() => document.getElementById(`supp-${reqId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
  };

  const load = async () => {
    try {
      const data = await fetch(endpoint).then((r) => r.json());
      setRequests(Array.isArray(data) ? data : []);
      return Array.isArray(data) ? data : [];
    } catch {
      toast.error('Hiba az igények betöltése során');
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  const showOffer = async (offerId: string, req: any) => {
    try {
      const res = await fetch(`/api/offers/${offerId}/read`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) return toast.error(data?.error || 'Hiba az ajánlat megnyitása során');
      setOpenOffer({ offer: data, req });
    } catch {
      toast.error('Hiba az ajánlat megnyitása során');
    }
  };

  const act = async (url: string, okText: string, reopenOfferId?: string) => {
    setBusy(true);
    try {
      const res = await fetch(url, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error || 'Hiba történt');
        return false;
      }
      toast.success(okText);
      const fresh = await load();
      if (reopenOfferId && openOffer) {
        const req = fresh.find((r: any) => r.id === openOffer.req.id) ?? openOffer.req;
        await showOffer(reopenOfferId, req);
      }
      return true;
    } catch {
      toast.error('Hiba történt');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addSupplement = async (req: any) => {
    const text = (suppText[req.id] ?? '').trim();
    if (text.length < 10) return toast.error('A kiegészítés legalább 10 karakter legyen');
    setBusy(true);
    try {
      const res = await fetch(`/api/service-requests/${req.id}/supplements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data?.error || 'Hiba történt');
      toast.success('Kiegészítés elküldve – minden ajánlattevő látja');
      setSuppText((s) => ({ ...s, [req.id]: '' }));
      await load();
    } finally {
      setBusy(false);
    }
  };

  // Egy beküldésből származó kérések csoportosítása (batchId szerint).
  const groups = useMemo(() => {
    const out: any[][] = [];
    const by: Record<string, any[]> = {};
    for (const r of requests) {
      const k = r?.batchId || `single-${r?.id}`;
      if (!by[k]) {
        by[k] = [];
        out.push(by[k]);
      }
      by[k].push(r);
    }
    return out;
  }, [requests]);

  if (loading) return <div className="py-12 text-center text-muted-foreground">Betöltés...</div>;

  if (requests.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <FileText className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-lg font-medium">Még nincs igénye</p>
          <p className="mb-4 text-muted-foreground">{emptyCta?.text ?? 'Adja le első igényét szakértők megtalálásához.'}</p>
          <Link href={emptyCta?.href ?? '/igeny'}><Button>{emptyCta?.label ?? 'Szakértőt keresek'}</Button></Link>
        </CardContent>
      </Card>
    );
  }

  const o = openOffer?.offer;
  const oReq = openOffer ? requests.find((r) => r.id === openOffer.req.id) ?? openOffer.req : null;
  const reqClosed = oReq?.status === 'CLOSED';
  const contactsLeft = Math.max(0, (oReq?.contactLimit ?? 3) - (oReq?.contactsUsed ?? 0));

  return (
    <div className="space-y-6">
      {groups.map((group, gi) => (
        <div key={group[0]?.batchId || group[0]?.id || gi}>
          {group.length > 1 && (
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Egy beküldésből származó {group.length} külön kérés – területenként önálló ajánlati listával
            </p>
          )}
          <div className={group.length > 1 ? 'space-y-3 border-l-2 border-primary/20 pl-3 sm:pl-4' : ''}>
            {group.map((req: any) => {
              const closed = req.status === 'CLOSED';
              const offers = [...(req.offers ?? [])];
              if (sortByPrice[req.id]) offers.sort((a, b) => (a.priceNet ?? 0) - (b.priceNet ?? 0));
              const unreadQ = (req.questionThreads ?? []).reduce((n: number, t: any) => n + t.unread, 0);
              return (
                <Card key={req.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-lg">{(req.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(', ')}</CardTitle>
                      <Badge variant={closed ? 'outline' : 'default'}>
                        {closed ? 'Lezárva' : req.phase === 'DECISION' ? 'Döntésre vár' : 'Ajánlatokat fogad'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {closed ? (
                        <span>{CLOSE_TEXT[req.closeReason] ?? (offers.some((x: any) => x.status === 'ACCEPTED') ? CLOSE_TEXT.AWARDED : '')}</span>
                      ) : req.phase === 'DECISION' ? (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Döntési idő: {req.decisionDeadline ? <SafeDate date={req.decisionDeadline} options={{ dateStyle: 'medium' }} /> : '–'}</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Ajánlattétel: {req.offerCutoff ? <><SafeDate date={req.offerCutoff} options={{ dateStyle: 'medium' }} /> 16:00-ig</> : 'határidő nélkül'}</span>
                        </span>
                      )}
                      <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {offers.length} ajánlat</span>
                      {!closed && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> Kapcsolatfelvétel: {req.contactsUsed}/{req.contactLimit}
                        </span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {req.taxNumber && <DirectContactReport requestId={req.id} />}
                    {!closed && offers.length > 0 && (() => {
                      const left = Math.max(0, req.contactLimit - req.contactsUsed);
                      return (
                        <div className={`rounded border p-3 text-sm ${left > 0 ? 'border-primary/30 bg-primary/5' : 'bg-muted/50'}`}>
                          <p className="font-semibold">
                            {left > 0
                              ? `Ennél az igénynél ${req.contactLimit} ajánlattevővel léphet kapcsolatba ingyenesen – még ${left}.`
                              : `Mind a ${req.contactLimit} ingyenes kapcsolatfelvételt felhasználta ennél az igénynél.`}
                          </p>
                          {left > 0 && (
                            <p className="mt-1 text-muted-foreground">
                              Válogasson körültekintően: kapcsolatfelvétel előtt kérdezhet az ajánlattevőktől, és az ajánlatokat ár szerint is
                              rendezheti. Kapcsolatfelvételkor kicserélik az elérhetőségeket – megbízni csak olyan ajánlattevőt lehet, akivel kapcsolatba lépett.
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {offers.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground">
                            {sortByPrice[req.id] ? 'Ár szerint, a legalacsonyabbal kezdve' : 'Semleges sorrend (nem az érkezés szerint)'}
                          </p>
                          {offers.length > 1 && (
                            <div className="flex flex-wrap gap-1">
                              <Button size="sm" variant="ghost" onClick={() => setSortByPrice((s) => ({ ...s, [req.id]: !s[req.id] }))}>
                                <ArrowDownUp className="mr-1 h-3.5 w-3.5" /> {sortByPrice[req.id] ? 'Semleges' : 'Ár szerint'}
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => openCompare(req)}>Összehasonlítás</Button>
                            </div>
                          )}
                        </div>
                        <ul className="divide-y rounded border">
                          {offers.map((of: any) => (
                            <li key={of.id}>
                              <button
                                type="button"
                                onClick={() => showOffer(of.id, req)}
                                className="flex w-full flex-wrap items-center justify-between gap-2 p-3 text-left hover:bg-muted/50"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium break-words">{providerTitle(of.provider)}</span>
                                    {OFFER_BADGE[of.status] && <Badge variant={OFFER_BADGE[of.status].variant}>{OFFER_BADGE[of.status].label}</Badge>}
                                    {of.unreadMessages > 0 && <Badge variant="secondary">{of.unreadMessages} új üzenet</Badge>}
                                    {of.revisedAfterSupplementAt && <Badge variant="outline">A kiegészítés után módosítva</Badge>}
                                  </div>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                                    <ShieldCheck className="h-3.5 w-3.5" /> {(of.provider?.credentials ?? []).join(', ') || 'Ellenőrzött szolgáltató'}
                                    {of.provider?.city && <><span>·</span><MapPin className="h-3.5 w-3.5" /> {of.provider.city}</>}
                                  </p>
                                  <p className="mt-0.5 text-xs text-muted-foreground">
                                    {[
                                      of.provider?.yearsInPractice != null ? `${of.provider.yearsInPractice} év gyakorlat` : null,
                                      of.provider?.teamSize,
                                      (of.provider?.focusAreas ?? []).slice(0, 2).join(', ') || null,
                                      of.provider?.insurance ? 'felelősségbiztosítással' : null,
                                    ].filter(Boolean).join(' · ')}
                                  </p>
                                </div>
                                <PriceLine o={of} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(req.questionThreads ?? []).length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">
                          Kérdések ajánlattevőktől (még ajánlat nélkül){unreadQ > 0 ? ` – ${unreadQ} új` : ''}
                        </p>
                        <ul className="divide-y rounded border">
                          {req.questionThreads.map((t: any) => (
                            <li key={t.professionalId}>
                              <button
                                type="button"
                                onClick={() => setOpenThread({ req, professionalId: t.professionalId, alias: t.alias })}
                                className="flex w-full items-center justify-between gap-2 p-3 text-left text-sm hover:bg-muted/50"
                              >
                                <span>{t.alias}</span>
                                {t.unread > 0 ? <Badge variant="secondary">{t.unread} új</Badge> : <span className="text-muted-foreground">{t.count} üzenet</span>}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(req.supplements ?? []).length > 0 && (
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Kiegészítései (minden ajánlattevő látja)</p>
                        {req.supplements.map((s: any) => (
                          <p key={s.id} className="rounded bg-muted/50 p-2 text-sm whitespace-pre-wrap break-words">
                            <span className="text-xs text-muted-foreground"><SafeDate date={s.createdAt} options={{ dateStyle: 'medium' }} />: </span>
                            {s.body}
                          </p>
                        ))}
                      </div>
                    )}

                    {!closed && (
                      <details
                        id={`supp-${req.id}`}
                        className="rounded border p-3"
                        open={!!suppOpen[req.id]}
                        onToggle={(e) => {
                          const isOpen = (e.currentTarget as HTMLDetailsElement).open;
                          setSuppOpen((s) => (s[req.id] === isOpen ? s : { ...s, [req.id]: isOpen }));
                        }}
                      >
                        <summary className="cursor-pointer text-sm font-medium">Igény kiegészítése</summary>
                        <p className="mt-2 text-xs text-muted-foreground">
                          A kiegészítést minden ajánlattevő látja, a kérdező kiléte és kérdése nélkül – ezért úgy fogalmazza meg, hogy kérdés nélkül
                          is érthető legyen. A kiegészítés után minden ajánlattevő egyszer módosíthatja az ajánlatát, a már megnyitottakat is.
                        </p>
                        <Textarea
                          className="mt-2"
                          rows={3}
                          maxLength={3000}
                          value={suppText[req.id] ?? ''}
                          onChange={(e) => setSuppText((s) => ({ ...s, [req.id]: e.target.value }))}
                          placeholder="Pl. a havi bizonylatszám kb. 150 db, a cég 2019 óta működik…"
                        />
                        <Button className="mt-2 w-full sm:w-auto" size="sm" disabled={busy} onClick={() => addSupplement(req)}>Kiegészítés küldése</Button>
                      </details>
                    )}

                    {!closed && (
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        {req.phase === 'DECISION' && !req.decisionExtended && offers.length > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => act(`/api/service-requests/${req.id}/extend-decision`, 'A döntési időt 30 nappal meghosszabbítottuk')}
                          >
                            Döntési idő meghosszabbítása (+30 nap)
                          </Button>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" disabled={busy}>Lezárás választás nélkül</Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Lezárja az igényt választás nélkül?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Az igény lezárul, új ajánlat nem érkezhet, és minden ajánlattevő értesítést kap, hogy a portálon nem jelölt meg választást.
                                Ez a lépés nem vonható vissza.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Mégsem</AlertDialogCancel>
                              <AlertDialogAction onClick={() => act(`/api/service-requests/${req.id}/close`, 'Az igényt lezártuk')}>Igen, lezárom</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}

      {/* Ajánlat részletei */}
      <Dialog open={!!openOffer} onOpenChange={(v) => !v && setOpenOffer(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">{o ? providerTitle(o.provider) : 'Ajánlat'}</DialogTitle>
            <DialogDescription>
              {o?.provider?.revealed
                ? 'Kapcsolatban vannak: az elérhetőségeket kicserélték.'
                : openOffer?.req?.taxNumber
                  ? 'Az ajánlattevő neve és elérhetősége a kapcsolatfelvétel után látszik. Ön megosztotta az adószámát, így ő a vállalkozását már most azonosíthatja.'
                  : 'Az ajánlattevő neve és elérhetősége a kapcsolatfelvétel után látszik – addig Ön is névtelen marad előtte.'}
            </DialogDescription>
          </DialogHeader>
          {o && (
            <div className="space-y-4">
              <div className="rounded border p-3">
                <ProviderProfileSummary p={o.provider} />
                {o.provider?.revealed && (
                  <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                    {o.provider.companyName && <p className="font-medium">{o.provider.companyName}</p>}
                    {o.provider.name && <p className="flex items-center gap-1"><UserRound className="h-3.5 w-3.5" /> {o.provider.name}</p>}
                    {o.provider.email && <p>E-mail: <a className="text-primary underline break-all" href={`mailto:${o.provider.email}`}>{o.provider.email}</a></p>}
                    {o.provider.phone && <p>Telefon: <a className="text-primary underline" href={`tel:${o.provider.phone}`}>{o.provider.phone}</a></p>}
                    {o.provider.website && (
                      <a className="inline-flex items-center gap-1 text-primary underline break-all" target="_blank" rel="noopener noreferrer"
                        href={/^https?:\/\//i.test(o.provider.website) ? o.provider.website : `https://${o.provider.website}`}>
                        <Globe className="h-3.5 w-3.5" /> Weboldal
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 font-display text-base font-semibold">Az ajánlat</p>
                <OfferContent o={o} />
              </div>

              <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Díj</p>
                  <PriceLine o={o} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Bruttó</p>
                  <p className="font-semibold">
                    {money(o.isVatPayer ? Math.round((o.priceNet ?? 0) * 1.27) : o.priceNet)} {feeUnit(o.feeType, o.currency)}
                  </p>
                  <p className="text-xs text-muted-foreground">{o.isVatPayer ? 'ÁFA-alany (27%)' : 'ÁFA-mentes'}</p>
                </div>
              </div>
              <p className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                A megadott díjak tájékoztató jellegűek. A végleges díjat a megbízási szerződés tartalmazza.
              </p>

              <OfferReport offerId={o.id} />

              <details className="rounded border p-3" open={false}>
                <summary className="cursor-pointer text-sm font-medium">Kérdés-válasz ezzel az ajánlattevővel</summary>
                <div className="mt-3">
                  <MessageThread
                    requestId={oReq.id}
                    professionalId={o.professionalId}
                    role="CLIENT"
                    otherLabel={providerTitle(o.provider)}
                    onChange={load}
                    onSupplement={reqClosed ? undefined : (t) => startSupplement(oReq.id, t)}
                  />
                </div>
              </details>

              {/* Teendők */}
              {o.status === 'ACCEPTED' ? (
                <p className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <CheckCircle className="h-4 w-4" /> Őt bízta meg. Az igény lezárult.
                </p>
              ) : reqClosed || o.status === 'DECLINED' ? (
                <p className="rounded border p-3 text-sm text-muted-foreground">Az igény lezárult.</p>
              ) : (
                <div className="space-y-2">
                  {o.status !== 'CONTACTED' && (() => {
                    const recontact = !!o.contactedAt; // korábban elengedett: nem fogyaszt újabb kapcsolatfelvételt
                    const blocked = !recontact && contactsLeft === 0;
                    return (
                      <>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button className="w-full" variant={recontact ? 'outline' : 'default'} disabled={busy || blocked}>
                              {recontact ? 'Újra kapcsolatba lépek vele' : 'Kapcsolatfelvétel'}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{recontact ? 'Újra kapcsolatba lép vele?' : 'Kapcsolatba lép ezzel az ajánlattevővel?'}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {recontact
                                  ? 'Az elérhetőségeket korábban már kicserélték, így ez nem használ fel újabb kapcsolatfelvételt.'
                                  : `Kicserélik az elérhetőségeket: Ön megkapja az ajánlattevőét, ő pedig az Önét. Ezzel felhasznál 1-et a ${oReq.contactLimit} ingyenes kapcsolatfelvételből – utána még ${contactsLeft - 1} marad. Ez nem vonható vissza.`}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Mégsem</AlertDialogCancel>
                              <AlertDialogAction onClick={() => act(`/api/offers/${o.id}/contact`, 'Kapcsolatfelvétel kész – kicserélték az elérhetőségeket', o.id)}>
                                Igen, kapcsolatba lépek
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                        <p className="text-xs text-muted-foreground">
                          {blocked
                            ? `Ennél az igénynél mind a ${oReq.contactLimit} kapcsolatfelvételt felhasználta.`
                            : recontact
                              ? 'Korábban már kapcsolatban voltak, ezért az elérhetősége látszik. Megbízni közvetlenül is megbízhatja.'
                              : `Megbízni csak kapcsolatfelvétel után lehet. Még ${contactsLeft} ingyenes kapcsolatfelvétele van ennél az igénynél.`}
                        </p>
                      </>
                    );
                  })()}
                  {o.contactedAt && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button className="w-full" disabled={busy}><CheckCircle className="mr-1 h-4 w-4" /> Őt bízom meg</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Őt bízza meg?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Az igénye lezárul, és a többi ajánlattevő értesítést kap, hogy másik ajánlatot választott. Ez a lépés nem vonható vissza.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Mégsem</AlertDialogCancel>
                          <AlertDialogAction onClick={() => act(`/api/offers/${o.id}/accept`, 'Rögzítettük: őt bízta meg. Az igény lezárult.', o.id)}>Igen, őt bízom meg</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  {o.status === 'CONTACTED' && (
                    <>
                      <Button className="w-full" variant="ghost" disabled={busy}
                        onClick={() => act(`/api/offers/${o.id}/release`, 'Rendben – az ajánlattevőt tájékoztattuk', o.id)}>
                        Nem folytatom vele
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Ezzel udvariasan tájékoztatja az ajánlattevőt, hogy nem folytatja vele. A felhasznált kapcsolatfelvételt nem adja vissza.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <OfferCompare
        open={!!compare}
        onOpenChange={(v) => !v && setCompare(null)}
        offers={compare?.offers ?? []}
        onOpenOffer={(id) => {
          const req = compare?.req;
          setCompare(null);
          if (req) showOffer(id, req);
        }}
      />

      {/* Kérdés-válasz ajánlat nélküli ajánlattevővel */}
      <Dialog open={!!openThread} onOpenChange={(v) => !v && setOpenThread(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">{openThread?.alias}</DialogTitle>
            <DialogDescription>Kérdés-válasz egy ajánlattevővel, aki még nem küldött ajánlatot.</DialogDescription>
          </DialogHeader>
          {openThread && (
            <MessageThread
              requestId={openThread.req.id}
              professionalId={openThread.professionalId}
              role="CLIENT"
              otherLabel={openThread.alias}
              onChange={load}
              onSupplement={(t) => startSupplement(openThread.req.id, t)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Ha az ügyfél megosztotta az adószámát: jelezheti, ha egy ajánlattevő a választása előtt a portálon kívül megkereste.
function DirectContactReport({ requestId }: { requestId: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  if (done) return <p className="text-xs text-muted-foreground">Köszönjük a jelzést, kivizsgáljuk.</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-muted-foreground underline underline-offset-2 hover:text-primary">
        Egy ajánlattevő a választása előtt közvetlenül megkereste? Jelezze nekünk.
      </button>
    );
  const send = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/service-requests/${requestId}/report-contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) toast.error(d?.error || 'Hiba történt');
      else setDone(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded border p-3 space-y-2 text-sm">
      <p>Ki és hogyan kereste meg (telefon, e-mail)? A szolgáltatóknak a választás előtt csak a portál üzenetküldőjében szabad kérdezniük.</p>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} className="w-full rounded border bg-background p-2 text-sm" />
      <div className="flex gap-2">
        <button type="button" disabled={busy || note.trim().length < 5} onClick={send} className="rounded bg-primary px-3 py-1.5 text-primary-foreground disabled:opacity-50">Elküldöm</button>
        <button type="button" onClick={() => setOpen(false)} className="rounded border px-3 py-1.5">Mégse</button>
      </div>
    </div>
  );
}
