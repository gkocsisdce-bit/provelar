'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileText, Send, Clock, AlertCircle, CheckCircle, ShieldCheck, Search, Briefcase, Plus, Eye, MessageSquare, Pencil, XCircle, RefreshCw } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { FadeIn, Stagger, StaggerItem } from '@/components/ui/animate';
import Link from 'next/link';
import { toast } from 'sonner';
import { CATEGORY_MAP, feeUnit, FEE_LABELS, LICENSE_TYPES } from '@/lib/constants';
import { SafeDate } from '@/components/safe-format';
import { ProfileEditor } from './profile-editor';
import { RequestDetails } from '@/components/request-details';

const REQ_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Piszkozat',
  ACTIVE: 'Aktív',
  EXPIRED: 'Lejárt',
  EXTENDED: 'Meghosszabbítva',
  CLOSED: 'Lezárt',
};

const PROF_STATUS_LABELS: Record<string, string> = {
  PENDING_EMAIL: 'Email megerősítés szükséges',
  PENDING_VALIDATION: 'Elbírálás alatt',
  VALIDATED: 'Jóváhagyva',
  REJECTED: 'Elutasítva',
  SUSPENDED: 'Felfüggesztve',
};

const LICENSE_LABELS: Record<string, string> = Object.fromEntries(
  LICENSE_TYPES.map((lt) => [lt.value, lt.label])
);

// Saját (elküldött) ajánlat állapot-címkéi a szolgáltató szemszögéből.
const MY_OFFER_STATUS: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive'; hint: string }> = {
  SENT: { label: 'Elküldve', variant: 'secondary', hint: 'Az ügyfél még nem nyitotta meg az ajánlatát.' },
  READ: { label: 'Ügyfél megnyitotta', variant: 'default', hint: 'Az ügyfél elolvasta az ajánlatát, döntésre vár.' },
  ACCEPTED: { label: 'Elfogadva', variant: 'default', hint: 'Gratulálunk! Az ügyfél az Ön ajánlatát választotta.' },
  DECLINED: { label: 'Nem választották', variant: 'outline', hint: 'Az ügyfél másik ajánlatot választott, vagy lezárta a keresést.' },
};

// Az ügyfél megnevezése a szolgáltatói nézetben: név csak elfogadott ajánlat után, addig a típusa.
function clientLabel(req: any): string {
  if (req?.user?.name) return req.user.name;
  return req?.entityType === 'ORG' ? 'Vállalkozás' : req?.entityType === 'INDIVIDUAL' ? 'Magánszemély' : 'Ügyfél';
}

export function ProfessionalDashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [offerText, setOfferText] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [offerPriceAcc, setOfferPriceAcc] = useState('');
  const [offerPriceTax, setOfferPriceTax] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'offer' | 'seek'>('offer');
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [myLoaded, setMyLoaded] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedMyOffer, setSelectedMyOffer] = useState<any>(null);
  // Elutasítás utáni kommunikáció
  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitConfirm, setResubmitConfirm] = useState(false);

  const loadMessages = () => {
    fetch('/api/professional/messages')
      .then((r) => r.json())
      .then((d) => setMessages(Array.isArray(d?.messages) ? d.messages : []))
      .catch(() => {});
  };

  const loadAll = () => {
    Promise.all([
      fetch('/api/professional/profile').then((r) => r.json()),
      fetch('/api/service-requests').then((r) => r.json()),
    ])
      .then(([prof, reqs]) => {
        setProfile(prof);
        setRequests(Array.isArray(reqs) ? reqs : []);
        if (prof?.status === 'REJECTED') loadMessages();
      })
      .catch(() => toast.error('Hiba az adatok betöltése során'))
      .finally(() => setLoading(false));
  };

  const sendMessage = async () => {
    const text = messageText.trim();
    if (text.length < 3) {
      toast.error('Kérjük, írjon egy rövid üzenetet.');
      return;
    }
    setSendingMsg(true);
    try {
      const res = await fetch('/api/professional/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text }),
      });
      if (res.ok) {
        toast.success('Üzenetét elküldtük az adminnak.');
        setMessageText('');
        loadMessages();
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d?.error || 'Az üzenet küldése sikertelen.');
      }
    } catch {
      toast.error('Hiba történt.');
    } finally {
      setSendingMsg(false);
    }
  };

  const resubmitProfile = async () => {
    setResubmitting(true);
    try {
      const res = await fetch('/api/professional/resubmit', { method: 'POST' });
      if (res.ok) {
        toast.success('Profilját újraküldtük jóváhagyásra.');
        setResubmitConfirm(false);
        loadAll();
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d?.error || 'Az újraküldés sikertelen.');
      }
    } catch {
      toast.error('Hiba történt.');
    } finally {
      setResubmitting(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const isJointRequest = (req: any) =>
    (req?.categories ?? []).includes('ACCOUNTANT') && (req?.categories ?? []).includes('TAX_ADVISOR');

  const sendOffer = async () => {
    if (!selectedRequest) return;
    if ((offerText?.length ?? 0) < 200) {
      toast.error('Az ajánlat leírása legalább 200 karakter kell legyen');
      return;
    }
    const joint = isJointRequest(selectedRequest);
    if (joint) {
      if (!offerPriceAcc || parseInt(offerPriceAcc) <= 0 || !offerPriceTax || parseInt(offerPriceTax) <= 0) {
        toast.error('Kérjük, adjon meg érvényes díjat külön a könyvelésre és az adótanácsadásra');
        return;
      }
    } else if (!offerPrice || parseInt(offerPrice) <= 0) {
      toast.error('Kérjük, adjon meg érvényes díjat');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceRequestId: selectedRequest.id,
          description: offerText,
          ...(joint
            ? { priceAccounting: offerPriceAcc, priceTaxAdvisor: offerPriceTax }
            : { priceNet: offerPrice }),
          feeType: selectedRequest.feeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Hiba az ajánlat küldése során');
      } else {
        toast.success('Ajánlat sikeresen elküldve!');
        setSelectedRequest(null);
        setOfferText('');
        setOfferPrice('');
        setOfferPriceAcc('');
        setOfferPriceTax('');
        // Refresh
        const reqs = await fetch('/api/service-requests').then((r) => r.json());
        setRequests(Array.isArray(reqs) ? reqs : []);
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setSending(false);
    }
  };

  const loadMyRequests = async () => {
    try {
      const data = await fetch('/api/service-requests?mine=1').then((r) => r.json());
      setMyRequests(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Hiba a saját keresések betöltése során');
    } finally {
      setMyLoaded(true);
    }
  };

  const switchMode = (m: 'offer' | 'seek') => {
    setMode(m);
    if (m === 'seek' && !myLoaded) loadMyRequests();
  };

  const openOffer = async (offerId: string) => {
    try {
      const res = await fetch(`/api/offers/${offerId}/read`, { method: 'POST' });
      const data = await res.json();
      setSelectedOffer(data);
    } catch {
      toast.error('Hiba az ajánlat megnyitása során');
    }
  };

  if (loading) return <div className="text-center py-12 text-muted-foreground">Betöltés...</div>;

  const isActive = profile?.status === 'VALIDATED' &&
    (profile?.subscription?.status === 'ACTIVE' || profile?.subscription?.status === 'TRIAL');

  return (
    <FadeIn>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Szolgáltatói vezérlőpult</h1>
          <p className="text-muted-foreground">Kezelje profilját és ajánlatait</p>
        </div>

        {/* Mód-kapcsoló */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => switchMode('offer')}
            className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all ${
              mode === 'offer' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-background text-primary shadow-sm">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">Ajánlatot adok</p>
              <p className="text-xs text-muted-foreground">Ügyféligények és ajánlataim</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => switchMode('seek')}
            className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all ${
              mode === 'seek' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-background text-accent shadow-sm">
              <Search className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">Szolgáltatót keresek</p>
              <p className="text-xs text-muted-foreground">Saját kereséseim és a kapott ajánlatok</p>
            </div>
          </button>
        </div>

        {/* Status card */}
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-medium">{profile?.user?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Státusz: <Badge variant={profile?.status === 'VALIDATED' ? 'default' : 'secondary'}>
                      {PROF_STATUS_LABELS[profile?.status] ?? profile?.status}
                    </Badge>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {profile?.subscription && (
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Előfizetés</p>
                    <Badge variant={profile?.subscription?.status === 'ACTIVE' || profile?.subscription?.status === 'TRIAL' ? 'default' : 'destructive'}>
                      {profile?.subscription?.status === 'TRIAL' ? 'Próbaidőszak' : profile?.subscription?.status === 'ACTIVE' ? 'Aktív' : 'Lejárt'}
                    </Badge>
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={() => setEditorOpen(true)}>
                  <Pencil className="mr-1 h-4 w-4" /> Profil szerkesztése
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Engedélyek és felelős személyek */}
        {(profile?.licenses ?? []).length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" /> Engedélyeim és felelős személyek
              </CardTitle>
              <CardDescription>
                A regisztráció során megadott tevékenységi engedélyek, nyilvántartási számok és az egyes engedélyekhez megadott felelős személyek. Módosításhoz használja a „Profil szerkesztése” gombot.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {[...(profile?.licenses ?? [])]
                  .sort((a: any, b: any) => (b?.isPrimary ? 1 : 0) - (a?.isPrimary ? 1 : 0))
                  .map((lic: any) => (
                    <div key={lic?.id} className="rounded-lg border bg-muted/30 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-sm">{LICENSE_LABELS[lic?.licenseType] ?? lic?.licenseType}</p>
                        {lic?.isPrimary && <Badge variant="secondary">Elsődleges</Badge>}
                      </div>
                      <dl className="mt-2 space-y-1 text-sm">
                        <div className="flex flex-col min-[400px]:flex-row min-[400px]:gap-2">
                          <dt className="text-muted-foreground min-[400px]:min-w-[130px]">Nyilvántartási szám:</dt>
                          <dd className="font-medium">{lic?.licenseNumber || '—'}</dd>
                        </div>
                        <div className="flex flex-col min-[400px]:flex-row min-[400px]:gap-2">
                          <dt className="text-muted-foreground min-[400px]:min-w-[130px]">Felelős személy:</dt>
                          <dd className="font-medium">{lic?.responsiblePerson || '—'}</dd>
                        </div>
                      </dl>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}

        <ProfileEditor profile={profile} open={editorOpen} onOpenChange={setEditorOpen} onSaved={loadAll} />

        {/* Elutasítás kezelése: indok + teendők + kommunikáció */}
        {profile?.status === 'REJECTED' && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base text-destructive">
                <XCircle className="h-5 w-5" /> Regisztrációját egyelőre nem hagytuk jóvá
              </CardTitle>
              <CardDescription>
                Az alábbi indok alapján javíthatja a profilját, vagy ha nem ért egyet, illetve kérdése van, írjon nekünk – válaszolunk.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Indok */}
              <div>
                <p className="text-sm font-medium mb-1">Az elutasítás indoka</p>
                <div className="rounded-lg border bg-background p-3 text-sm whitespace-pre-wrap">
                  {profile?.rejectionReason?.trim()
                    ? profile.rejectionReason
                    : 'Kérjük, ellenőrizze és egészítse ki a megadott adatokat, engedélyeket és nyilvántartási számokat.'}
                </div>
              </div>

              {/* Teendők */}
              <div className="rounded-lg bg-background/70 border p-4">
                <p className="text-sm font-medium mb-2">1. Javítsa a profilját, majd küldje be újra</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditorOpen(true)}>
                    <Pencil className="mr-1 h-4 w-4" /> Profil javítása
                  </Button>
                  <Button size="sm" onClick={() => setResubmitConfirm(true)}>
                    <RefreshCw className="mr-1 h-4 w-4" /> Újraküldés jóváhagyásra
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Ha az adatain már javított, az újraküldéssel visszakerül az ellenőrzési sorba.
                </p>
              </div>

              {/* Kommunikáció */}
              <div className="rounded-lg bg-background/70 border p-4">
                <p className="text-sm font-medium mb-2 flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" /> 2. Nem ért egyet, vagy kérdése van?
                </p>
                {messages.length > 0 && (
                  <div className="space-y-2 mb-3 max-h-64 overflow-y-auto">
                    {messages.map((m: any) => (
                      <div
                        key={m?.id}
                        className={`rounded-lg p-3 text-sm ${m?.senderRole === 'ADMIN' ? 'bg-primary/10 border border-primary/20' : 'bg-muted'}`}
                      >
                        <p className="text-xs font-medium text-muted-foreground mb-1">
                          {m?.senderRole === 'ADMIN' ? 'Admin' : 'Ön'} · <SafeDate date={m?.createdAt} options={{ dateStyle: 'short', timeStyle: 'short' }} />
                        </p>
                        <p className="whitespace-pre-wrap">{m?.body}</p>
                      </div>
                    ))}
                  </div>
                )}
                <Textarea
                  placeholder="Írja le észrevételét vagy kérdését az elutasítással kapcsolatban…"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  rows={3}
                  maxLength={2000}
                />
                <div className="flex justify-end mt-2">
                  <Button size="sm" onClick={sendMessage} disabled={sendingMsg}>
                    <Send className="mr-1 h-4 w-4" /> {sendingMsg ? 'Küldés…' : 'Üzenet küldése'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <AlertDialog open={resubmitConfirm} onOpenChange={setResubmitConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Újraküldi a profilját jóváhagyásra?</AlertDialogTitle>
              <AlertDialogDescription>
                A fiókja visszakerül az admin ellenőrzési sorába „elbírálás alatt” állapotba. Értesítjük, amint újra döntöttünk. Érdemes előtte a jelzett hiányosságokat javítani.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Mégsem</AlertDialogCancel>
              <AlertDialogAction onClick={(e) => { e.preventDefault(); resubmitProfile(); }} disabled={resubmitting}>
                {resubmitting ? 'Küldés…' : 'Igen, újraküldöm'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {mode === 'offer' && !isActive && profile?.status === 'PENDING_VALIDATION' && (
          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/30">
            <CardContent className="p-6 flex items-center gap-3">
              <AlertCircle className="h-6 w-6 text-amber-600" />
              <div>
                <p className="font-medium">Fiókja elbírálás alatt</p>
                <p className="text-sm text-muted-foreground">Az admin ellenőrzi engedélyeit. Értesítjük, amint megtörtént.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === 'offer' && !isActive && profile?.status === 'VALIDATED' && (
          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/30">
            <CardContent className="p-6 flex items-center gap-3">
              <AlertCircle className="h-6 w-6 text-amber-600" />
              <div>
                <p className="font-medium">Nincs érvényes előfizetése</p>
                <p className="text-sm text-muted-foreground">
                  {profile?.subscription
                    ? 'A próbaidőszaka vagy az előfizetése lejárt, ezért jelenleg nem tud ajánlatot küldeni.'
                    : 'Fiókja jóvá van hagyva, de ajánlat küldéséhez aktív előfizetés szükséges.'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === 'offer' && (
        <Tabs defaultValue="requests">
          <TabsList>
            <TabsTrigger value="requests">Ügyféligények</TabsTrigger>
            <TabsTrigger value="offers">Ajánlataim</TabsTrigger>
          </TabsList>

          <TabsContent value="requests" className="mt-4">
            {requests.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">Nincs elérhető igény</p>
                  <p className="text-muted-foreground">Ha új igény érkezik, értesítjük emailben.</p>
                </CardContent>
              </Card>
            ) : (
              <Stagger className="space-y-4" staggerDelay={0.05}>
                {requests.map((req: any) => {
                  const myOffer = (req?.offers ?? [])[0];
                  const hasOffer = !!myOffer;
                  const deadline = req?.extendedDeadline || req?.deadline;
                  const canOffer = !hasOffer && isActive && req?.status !== 'EXPIRED' && req?.status !== 'CLOSED';
                  return (
                    <StaggerItem key={req?.id}>
                      <Card className="shadow-[var(--shadow-sm)]">
                        <CardHeader className="pb-2">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">
                              {(req?.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(', ')}
                            </CardTitle>
                            <div className="flex items-center gap-2">
                              {hasOffer && myOffer?.status === 'ACCEPTED' && (
                                <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" /> Ajánlatát elfogadták</Badge>
                              )}
                              {hasOffer && myOffer?.status === 'DECLINED' && (
                                <Badge variant="outline">Nem választották</Badge>
                              )}
                              {hasOffer && myOffer?.status !== 'ACCEPTED' && myOffer?.status !== 'DECLINED' && (
                                <Badge variant="secondary"><CheckCircle className="mr-1 h-3 w-3" /> Ajánlatot küldött</Badge>
                              )}
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {deadline ? <SafeDate date={deadline} options={{ dateStyle: 'medium' }} /> : 'Nincs határidő'}
                              </span>
                            </div>
                          </div>
                          <CardDescription className="mt-1">
                            {clientLabel(req)} &middot; {FEE_LABELS[req?.feeType] ?? req?.feeType}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          {req?.description && (
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{req.description}</p>
                          )}
                          <details className="mt-3 group">
                            <summary className="cursor-pointer text-sm font-medium text-primary hover:underline list-none flex items-center gap-1">
                              <span className="transition-transform group-open:rotate-90">▸</span> Megbízás részletei
                            </summary>
                            <div className="mt-3 rounded-lg border bg-muted/30 p-3">
                              <RequestDetails req={req} />
                            </div>
                          </details>
                          {canOffer && (
                            <Button size="sm" className="mt-3" onClick={() => setSelectedRequest(req)}>
                              <Send className="mr-1 h-3.5 w-3.5" /> Ajánlatot küldök
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    </StaggerItem>
                  );
                })}
              </Stagger>
            )}
          </TabsContent>

          <TabsContent value="offers" className="mt-4">
            {(() => {
              const myOffers = requests
                .map((req: any) => ({ req, offer: (req?.offers ?? [])[0] }))
                .filter((x: any) => !!x.offer)
                .sort((a: any, b: any) =>
                  new Date(b.offer?.createdAt ?? 0).getTime() - new Date(a.offer?.createdAt ?? 0).getTime()
                );
              const counts = myOffers.reduce((acc: Record<string, number>, x: any) => {
                const s = x.offer?.status ?? 'SENT';
                acc[s] = (acc[s] ?? 0) + 1;
                return acc;
              }, {});
              if (myOffers.length === 0) {
                return (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <Send className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                      <p className="text-lg font-medium">Még nem küldött ajánlatot</p>
                      <p className="text-muted-foreground">
                        Az „Ügyféligények” fülön találja a szakterületéhez illő megkereséseket, amelyekre ajánlatot adhat.
                      </p>
                    </CardContent>
                  </Card>
                );
              }
              return (
                <div className="space-y-4">
                  {/* Összesítő csempék */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border bg-card p-3">
                      <p className="text-2xl font-bold">{myOffers.length}</p>
                      <p className="text-xs text-muted-foreground">Összes ajánlat</p>
                    </div>
                    <div className="rounded-lg border bg-card p-3">
                      <p className="text-2xl font-bold text-emerald-600">{counts['ACCEPTED'] ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Elfogadva</p>
                    </div>
                    <div className="rounded-lg border bg-card p-3">
                      <p className="text-2xl font-bold">{(counts['SENT'] ?? 0) + (counts['READ'] ?? 0)}</p>
                      <p className="text-xs text-muted-foreground">Folyamatban</p>
                    </div>
                    <div className="rounded-lg border bg-card p-3">
                      <p className="text-2xl font-bold text-muted-foreground">{counts['DECLINED'] ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Nem választották</p>
                    </div>
                  </div>

                  <Stagger className="space-y-3" staggerDelay={0.05}>
                    {myOffers.map(({ req, offer }: any) => {
                      const st = MY_OFFER_STATUS[offer?.status] ?? MY_OFFER_STATUS.SENT;
                      const joint = offer?.priceAccounting != null && offer?.priceTaxAdvisor != null;
                      const unit = feeUnit(offer?.feeType, offer?.currency);
                      return (
                        <StaggerItem key={offer?.id}>
                          <Card className="shadow-[var(--shadow-sm)]">
                            <CardContent className="p-4">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-semibold">
                                      {(req?.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(', ')}
                                    </p>
                                    <Badge variant={st.variant}>{st.label}</Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground mt-0.5">
                                    {clientLabel(req)} &middot; Beküldve: <SafeDate date={offer?.createdAt} options={{ dateStyle: 'medium' }} />
                                  </p>
                                  <p className="text-sm mt-2">
                                    {joint ? (
                                      <span>
                                        Könyvelés: <strong>{(offer.priceAccounting).toLocaleString('hu-HU')} {unit}</strong>
                                        {' · '}Adótanácsadás: <strong>{(offer.priceTaxAdvisor).toLocaleString('hu-HU')} {unit}</strong>
                                      </span>
                                    ) : (
                                      <span>Ajánlott nettó díj: <strong>{(offer?.priceNet ?? 0).toLocaleString('hu-HU')} {unit}</strong></span>
                                    )}
                                  </p>
                                </div>
                                <Button size="sm" variant="outline" onClick={() => setSelectedMyOffer({ ...offer, request: req })}>
                                  <Eye className="mr-1 h-3.5 w-3.5" /> Részletek
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        </StaggerItem>
                      );
                    })}
                  </Stagger>
                </div>
              );
            })()}
          </TabsContent>
        </Tabs>
        )}

        {/* Szolgáltatót keresek mód */}
        {mode === 'seek' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Indítson saját keresést és kezelje a kapott ajánlatokat – ugyanúgy, mint egy ügyfél.
              </p>
              <Link href="/igeny">
                <Button><Plus className="mr-1 h-4 w-4" /> Új keresés indítása</Button>
              </Link>
            </div>

            {!myLoaded ? (
              <div className="text-center py-12 text-muted-foreground">Betöltés...</div>
            ) : myRequests.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">Még nincs saját keresése</p>
                  <p className="text-muted-foreground mb-4">Indítson keresést, hogy ajánlatokat kapjon más szakértőktől.</p>
                  <Link href="/igeny"><Button>Új keresés indítása</Button></Link>
                </CardContent>
              </Card>
            ) : (
              <Stagger className="space-y-4" staggerDelay={0.05}>
                {myRequests.map((req: any) => (
                  <StaggerItem key={req?.id}>
                    <Card className="shadow-[var(--shadow-md)]">
                      <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <CardTitle className="text-lg">
                            {(req?.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(', ')}
                          </CardTitle>
                          <Badge variant={req?.status === 'ACTIVE' ? 'default' : 'secondary'}>
                            {REQ_STATUS_LABELS[req?.status] ?? req?.status}
                          </Badge>
                        </div>
                        <div className="flex gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            Határidő: {req?.deadline ? <SafeDate date={req.deadline} options={{ dateStyle: 'medium' }} /> : 'Nincs'}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5" />
                            {(req?.offers ?? []).length} ajánlat
                          </span>
                        </div>
                      </CardHeader>
                      {(req?.offers ?? []).length > 0 && (
                        <CardContent>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Ajánlattevő</TableHead>
                                <TableHead>Nettó ár</TableHead>
                                <TableHead></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {(req?.offers ?? []).map((offer: any) => (
                                <TableRow key={offer?.id}>
                                  <TableCell className="font-medium">
                                    {offer?.professional?.user?.name ?? 'Szolgáltató'}
                                  </TableCell>
                                  <TableCell>
                                    {offer?.priceAccounting != null && offer?.priceTaxAdvisor != null ? (
                                      <div className="text-sm">
                                        <div>Könyvelés: {(offer.priceAccounting).toLocaleString('hu-HU')} {feeUnit(offer?.feeType, offer?.currency)}</div>
                                        <div>Adótanácsadás: {(offer.priceTaxAdvisor).toLocaleString('hu-HU')} {feeUnit(offer?.feeType, offer?.currency)}</div>
                                        <div className="text-muted-foreground">Összesen: {(offer?.priceNet ?? 0).toLocaleString('hu-HU')} {feeUnit(offer?.feeType, offer?.currency)} (nettó)</div>
                                      </div>
                                    ) : (
                                      <>{(offer?.priceNet ?? 0).toLocaleString('hu-HU')} {feeUnit(offer?.feeType, offer?.currency)} (nettó)</>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <Button size="sm" variant="outline" aria-label="Részletek" onClick={() => openOffer(offer?.id)}>
                                      <Eye className="h-3.5 w-3.5 min-[400px]:mr-1" /><span className="hidden min-[400px]:inline">Részletek</span>
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      )}
                    </Card>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </div>
        )}

        {/* Send offer dialog */}
        <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Ajánlat küldése</DialogTitle>
            </DialogHeader>
            {selectedRequest && (
              <div className="space-y-4">
                <div className="p-3 bg-muted/50 rounded-lg space-y-3">
                  {selectedRequest?.description && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Leírás</p>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedRequest.description}</p>
                    </div>
                  )}
                  <RequestDetails req={selectedRequest} />
                </div>
                <div>
                  <Label>Ajánlat leírása (min. 200 karakter) *</Label>
                  <Textarea
                    value={offerText}
                    onChange={(e: any) => setOfferText(e.target.value)}
                    rows={6}
                    placeholder="Részletes ajánlat..."
                  />
                  <p className="text-xs text-muted-foreground mt-1">{offerText?.length ?? 0}/200 karakter</p>
                </div>
                {isJointRequest(selectedRequest) ? (
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Közös könyvelés + adótanácsadás kérés – adjon meg két külön nettó díjat.
                    </p>
                    <div>
                      <Label>Könyvelés nettó díja ({feeUnit(selectedRequest?.feeType, selectedRequest?.currency)}) *</Label>
                      <Input
                        type="number"
                        value={offerPriceAcc}
                        onChange={(e: any) => setOfferPriceAcc(e.target.value)}
                        placeholder="pl. 45000"
                      />
                    </div>
                    <div>
                      <Label>Adótanácsadás nettó díja ({feeUnit(selectedRequest?.feeType, selectedRequest?.currency)}) *</Label>
                      <Input
                        type="number"
                        value={offerPriceTax}
                        onChange={(e: any) => setOfferPriceTax(e.target.value)}
                        placeholder="pl. 30000"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <Label>Nettó díj ({feeUnit(selectedRequest?.feeType, selectedRequest?.currency)}) *</Label>
                    <Input
                      type="number"
                      value={offerPrice}
                      onChange={(e: any) => setOfferPrice(e.target.value)}
                      placeholder="pl. 45000"
                    />
                  </div>
                )}
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-amber-800 dark:text-amber-200">
                    A megadott díjak tájékoztató jellegűek. A végleges díjat a megbízási szerződés tartalmazza.
                  </p>
                </div>
                <Button
                  className="w-full"
                  onClick={sendOffer}
                  disabled={sending || (offerText?.length ?? 0) < 200 || (isJointRequest(selectedRequest) ? (!offerPriceAcc || !offerPriceTax) : !offerPrice)}
                  loading={sending}
                >
                  <Send className="mr-1 h-4 w-4" /> Ajánlat küldése
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Kapott ajánlat részletei (seek mód) */}
        <Dialog open={!!selectedOffer} onOpenChange={() => setSelectedOffer(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Ajánlat részletei</DialogTitle>
            </DialogHeader>
            {selectedOffer && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Ajánlattevő</p>
                  <p className="font-medium">{selectedOffer?.professional?.user?.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Ajánlat</p>
                  <p className="whitespace-pre-wrap text-sm">{selectedOffer?.description}</p>
                </div>
                {selectedOffer?.priceAccounting != null && selectedOffer?.priceTaxAdvisor != null && (
                  <div className="rounded-lg border p-3 text-sm space-y-1">
                    <p className="text-muted-foreground">Területenkénti nettó díjak</p>
                    <p>Könyvelés: <strong>{(selectedOffer.priceAccounting).toLocaleString('hu-HU')} {feeUnit(selectedOffer?.feeType, selectedOffer?.currency)}</strong></p>
                    <p>Adótanácsadás: <strong>{(selectedOffer.priceTaxAdvisor).toLocaleString('hu-HU')} {feeUnit(selectedOffer?.feeType, selectedOffer?.currency)}</strong></p>
                  </div>
                )}
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Nettó ár{selectedOffer?.priceAccounting != null ? ' (összesen)' : ''}</p>
                    <p className="font-bold text-lg">{(selectedOffer?.priceNet ?? 0).toLocaleString('hu-HU')} {feeUnit(selectedOffer?.feeType, selectedOffer?.currency)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Bruttó ár</p>
                    <p className="font-bold text-lg">
                      {selectedOffer?.isVatPayer
                        ? Math.round((selectedOffer?.priceNet ?? 0) * 1.27).toLocaleString('hu-HU')
                        : (selectedOffer?.priceNet ?? 0).toLocaleString('hu-HU')
                      } {feeUnit(selectedOffer?.feeType, selectedOffer?.currency)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedOffer?.isVatPayer ? 'ÁFA-alany (27%)' : 'ÁFA-mentes'}
                    </p>
                  </div>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                  <p className="font-semibold text-sm">Elérhetőségek</p>
                  <p className="text-sm">Email: <span suppressHydrationWarning>{selectedOffer?.professional?.user?.email}</span></p>
                  {selectedOffer?.professional?.user?.phone && (
                    <p className="text-sm">Telefon: <span suppressHydrationWarning>{selectedOffer?.professional?.user?.phone}</span></p>
                  )}
                </div>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-amber-800 dark:text-amber-200">
                    A megadott díjak tájékoztató jellegűek. A végleges díjat a megbízási szerződés tartalmazza.
                  </p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Saját (elküldött) ajánlat részletei */}
        <Dialog open={!!selectedMyOffer} onOpenChange={() => setSelectedMyOffer(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Elküldött ajánlatom</DialogTitle>
            </DialogHeader>
            {selectedMyOffer && (() => {
              const st = MY_OFFER_STATUS[selectedMyOffer?.status] ?? MY_OFFER_STATUS.SENT;
              const joint = selectedMyOffer?.priceAccounting != null && selectedMyOffer?.priceTaxAdvisor != null;
              const unit = feeUnit(selectedMyOffer?.feeType, selectedMyOffer?.currency);
              const req = selectedMyOffer?.request;
              return (
                <div className="space-y-4">
                  {/* Állapot */}
                  <div className="rounded-lg border p-3">
                    <div className="flex items-center gap-2">
                      <Badge variant={st.variant}>{st.label}</Badge>
                      <span className="text-sm text-muted-foreground">
                        Beküldve: <SafeDate date={selectedMyOffer?.createdAt} options={{ dateStyle: 'medium' }} />
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">{st.hint}</p>
                  </div>

                  {/* Megkeresés */}
                  <div>
                    <p className="text-sm text-muted-foreground">Megkeresés</p>
                    <p className="font-medium">
                      {(req?.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(', ')}
                      {` · ${clientLabel(req)}`}
                    </p>
                    {req?.description && (
                      <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{req.description}</p>
                    )}
                    <div className="mt-3 rounded-lg border bg-muted/30 p-3">
                      <RequestDetails req={req} />
                    </div>
                  </div>

                  {/* Saját ajánlat szövege */}
                  <div>
                    <p className="text-sm text-muted-foreground">Az Ön ajánlata</p>
                    <p className="whitespace-pre-wrap text-sm">{selectedMyOffer?.description}</p>
                  </div>

                  {/* Díjak */}
                  {joint ? (
                    <div className="rounded-lg border p-3 text-sm space-y-1">
                      <p className="text-muted-foreground">Területenkénti nettó díjak</p>
                      <p>Könyvelés: <strong>{(selectedMyOffer.priceAccounting).toLocaleString('hu-HU')} {unit}</strong></p>
                      <p>Adótanácsadás: <strong>{(selectedMyOffer.priceTaxAdvisor).toLocaleString('hu-HU')} {unit}</strong></p>
                      <p className="text-muted-foreground">Összesen (nettó): <strong>{(selectedMyOffer?.priceNet ?? 0).toLocaleString('hu-HU')} {unit}</strong></p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm text-muted-foreground">Ajánlott nettó díj</p>
                      <p className="font-bold text-lg">{(selectedMyOffer?.priceNet ?? 0).toLocaleString('hu-HU')} {unit}</p>
                    </div>
                  )}

                  {selectedMyOffer?.status === 'ACCEPTED' && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg border border-emerald-200 dark:border-emerald-800">
                      <p className="text-sm text-emerald-800 dark:text-emerald-200">
                        Az ügyfél az Ön ajánlatát választotta. Az ügyfél elérhetőségeit emailben is megküldtük Önnek a kapcsolatfelvételhez.
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}
          </DialogContent>
        </Dialog>
      </div>
    </FadeIn>
  );
}
