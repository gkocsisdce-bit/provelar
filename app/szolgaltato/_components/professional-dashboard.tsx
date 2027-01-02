'use client';

import { OfferPreview } from '@/components/offer-preview';
import { useEffect, useState, type ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent } from '@/components/ui/tabs';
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
import { WhyReceived, FeeBeforeOffer } from '@/components/why-received';
import { priceText } from '@/lib/pricing';
import { RequestDetails } from '@/components/request-details';
import { RequesterPanel } from '@/components/requester-panel';
import { MessageThread } from '@/components/message-thread';
import { OfferContent } from '@/components/offer-view';
import { OfferSupport } from '@/components/offer-support';
import { extrasFromDb, profileExtrasError } from '@/lib/profile-options';
import { EMPTY_OFFER_FIELDS, MIN_OFFER_TOTAL, OFFER_FIELD_LABELS, offerFieldsError, offerTotalLength, type OfferFields } from '@/lib/offer-fields';

const REQ_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Piszkozat',
  ACTIVE: 'Aktív',
  EXPIRED: 'Lejárt',
  EXTENDED: 'Meghosszabbítva',
  CLOSED: 'Lezárt',
};

const PROF_STATUS_LABELS: Record<string, string> = {
  PENDING_EMAIL: 'E-mail-cím megerősítése szükséges',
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
  SENT: { label: 'Elküldve', variant: 'secondary', hint: 'Elküldve. Amíg az ügyfél nem nyitja meg, módosíthatja.' },
  READ: { label: 'Ügyfél megnyitotta', variant: 'default', hint: 'Az ügyfél megnyitotta, már nem módosítható. Ha egyeztetne Önnel, kapcsolatfelvételt kezdeményez.' },
  CONTACTED: { label: 'Szűkebb körben', variant: 'default', hint: 'Bekerült a szűkebb körbe: az ügyfél ajánlatkérésenként legfeljebb 3 ajánlattevővel léphet kapcsolatba, és Önt választotta közéjük. Kicserélték az elérhetőségeket; a döntést még nem hozta meg.' },
  RELEASED: { label: 'Nem folytatja', variant: 'outline', hint: 'Az ügyfél a kapcsolatfelvétel után nem folytatja Önnel az egyeztetést.' },
  ACCEPTED: { label: 'Megbízást kapott', variant: 'default', hint: 'Gratulálunk! Az ügyfél Önt bízta meg.' },
  DECLINED: { label: 'Lezárva', variant: 'outline', hint: 'Az ajánlatkérés lezárult: az ügyfél mást választott, vagy a portálon nem jelölt meg választást.' },
};

// Az ügyfél megnevezése a szolgáltatói nézetben: név csak kapcsolatfelvétel/megbízás után, addig a típusa.
function clientLabel(req: any): string {
  if (req?.client?.name) return req.client.name;
  return req?.entityType === 'ORG' ? 'Vállalkozás' : req?.entityType === 'INDIVIDUAL' ? 'Magánszemély' : 'Ügyfél';
}

export function ProfessionalDashboard({
  launchNotice,
  referral,
  regionOpen = true,
}: {
  /** „Így jutnak el Önhöz az első megkeresések” + az indulás állapota (szerveroldalon számolva). */
  launchNotice?: ReactNode;
  /** Kollégaajánló kártya. */
  referral?: ReactNode;
  /** Megnyílt-e már legalább egy megye a szolgáltató működési területén. */
  regionOpen?: boolean;
} = {}) {
  const [profile, setProfile] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [coverage, setCoverage] = useState<any>(null);
  const [offerFields, setOfferFields] = useState<OfferFields>(EMPTY_OFFER_FIELDS);
  const setField = (k: keyof OfferFields, v: string) => setOfferFields((f) => ({ ...f, [k]: v }));
  const [offerPrice, setOfferPrice] = useState('');
  const [offerPriceAcc, setOfferPriceAcc] = useState('');
  const [offerPriceTax, setOfferPriceTax] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  // Csempés navigáció (Gábor, 2026-12-29): Ügyféligények · Ajánlataim · Saját kereséseim · Profilom.
  const [section, setSection] = useState<'requests' | 'offers' | 'seek' | 'profile'>('requests');
  const [sectionChosen, setSectionChosen] = useState(false);
  const [mine, setMine] = useState<any[]>([]);
  const mode: 'offer' | 'seek' = section === 'seek' ? 'seek' : 'offer';
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedMyOffer, setSelectedMyOffer] = useState<any>(null);
  const [threadReq, setThreadReq] = useState<any>(null);
  // Ajánlat szerkesztése (amíg az ügyfél meg nem nyitotta): a küldési párbeszédablakot használja.
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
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

  // „Kapott megbízást?” – a szolgáltató jelzése (az ügyfél egy kattintással megerősítheti).
  const [outcomeBusy, setOutcomeBusy] = useState<string | null>(null);
  const sendOutcome = async (offerId: string, v: 'yes' | 'no') => {
    setOutcomeBusy(offerId);
    try {
      const r = await fetch(`/api/offers/${offerId}/provider-outcome`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ v }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) toast.error(d?.error || 'Nem sikerült rögzíteni.');
      else {
        toast.success(v === 'yes' ? 'Köszönjük! Az ügyfelet megkérjük, hogy erősítse meg.' : 'Köszönjük a visszajelzést.');
        loadAll();
      }
    } finally {
      setOutcomeBusy(null);
    }
  };

  const loadAll = () => {
    Promise.all([
      fetch('/api/professional/profile').then((r) => r.json()),
      fetch('/api/service-requests').then((r) => r.json()),
      fetch('/api/service-requests?mine=1').then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ])
      .then(([prof, reqs, own]) => {
        setProfile(prof);
        setRequests(Array.isArray(reqs) ? reqs : []);
        setMine(Array.isArray(own) ? own : []);
        if (prof?.status === 'VALIDATED') fetch('/api/professional/coverage').then((r) => (r.ok ? r.json() : null)).then(setCoverage).catch(() => {});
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

  // Belépéskor az a rész nyílik meg, ahol a legsürgősebb a teendő (amíg a felhasználó maga nem választ).
  useEffect(() => {
    if (loading || sectionChosen) return;
    const hasNew = requests.some((r: any) => !(r?.offers ?? [])[0] && r?.status !== 'EXPIRED' && r?.status !== 'CLOSED');
    const hasWaiting = requests.some((r: any) => ['SENT', 'READ', 'CONTACTED'].includes((r?.offers ?? [])[0]?.status));
    const hasMineNew = mine.some((r: any) => (r?.offers ?? []).some((o: any) => o?.status === 'SENT'));
    setSection(hasNew ? 'requests' : hasWaiting ? 'offers' : hasMineNew ? 'seek' : 'requests');
  }, [loading, sectionChosen, requests, mine]);

  const isJointRequest = (req: any) =>
    (req?.categories ?? []).includes('ACCOUNTANT') && (req?.categories ?? []).includes('TAX_ADVISOR');

  const startEdit = (offer: any, req: any) => {
    setEditingOfferId(offer.id);
    setOfferFields({
      scopeIncluded: offer.scopeIncluded ?? '',
      scopeExcluded: offer.scopeExcluded ?? '',
      deliverable: offer.deliverable ?? '',
      deliveryTime: offer.deliveryTime ?? '',
      priceAssumptions: offer.priceAssumptions ?? '',
      description: offer.description ?? '',
    });
    setOfferPrice(offer.priceAccounting == null ? String(offer.priceNet ?? '') : '');
    setOfferPriceAcc(offer.priceAccounting != null ? String(offer.priceAccounting) : '');
    setOfferPriceTax(offer.priceTaxAdvisor != null ? String(offer.priceTaxAdvisor) : '');
    setSelectedRequest(req);
  };

  const sendOffer = async () => {
    if (!selectedRequest) return;
    const fieldsErr = offerFieldsError(offerFields);
    if (fieldsErr) {
      toast.error(fieldsErr);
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
      const res = await fetch(editingOfferId ? `/api/offers/${editingOfferId}` : '/api/offers', {
        method: editingOfferId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceRequestId: selectedRequest.id,
          ...offerFields,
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
        toast.success(editingOfferId ? 'Ajánlat módosítva' : 'Elküldve. Amíg az ügyfél nem nyitja meg, módosíthatja.');
        setSelectedRequest(null);
        setEditingOfferId(null);
        setOfferFields(EMPTY_OFFER_FIELDS);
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


  if (loading) return <div className="text-center py-12 text-muted-foreground">Betöltés...</div>;

  const isActive = profile?.status === 'VALIDATED' &&
    (profile?.subscription?.status === 'ACTIVE' || profile?.subscription?.status === 'TRIAL');

  // Profil-teendők (a csempe számához és a Profilom részhez).
  const todos: { key: string; title: string; text: string; strong?: boolean }[] = (() => {
    const out: { key: string; title: string; text: string; strong?: boolean }[] = [];
    if (!profile) return out;
    const cats = (profile?.categories ?? []).map((c: any) => c.category);
    const missing = profileExtrasError(extrasFromDb(profile), cats);
    const exp = profile?.insuranceExpiry ? new Date(profile.insuranceExpiry) : null;
    const daysLeft = exp ? Math.ceil((exp.getTime() - Date.now()) / 86400000) : null;
    if (missing) out.push({ key: 'profile', strong: true, title: 'Töltse ki a szakmai profilját', text: `Az ügyfél név nélkül, a szakmai profilja alapján választ ajánlattevőt – enélkül nem adhat ajánlatot. ${missing}` });
    if (profile?.hasInsurance && daysLeft != null && daysLeft <= 30) out.push({ key: 'ins', strong: true, title: daysLeft <= 0 ? 'Lejárt a felelősségbiztosítása' : `${daysLeft} nap múlva lejár a felelősségbiztosítása`, text: 'Kérjük, a megújítás után frissítse a kötvény adatait.' });
    if (profile.status === 'VALIDATED' && !profile.reachConfirmedAt) {
      out.push({
        key: 'reach',
        title: 'Ellenőrizze, hogyan vállal munkát',
        text: `Online ajánlatkérést országosan ${profile.acceptsOnline !== false ? 'megkap' : 'nem kap'}; személyes ajánlatkérést ${profile.inPersonRadiusKm > 0 ? (profile.inPersonRadiusKm >= 999 ? 'az ország bármely részéből' : `a székhelyétől ${profile.inPersonRadiusKm} km-ig (légvonal)`) : 'nem kap'}. Állítsa be azt is, mely szakterületeire vár ajánlatkérést.`,
      });
    }
    if (cats.includes('LAWYER') && (profile?.lawyerSubAreas ?? []).length === 0) {
      out.push({ key: 'lawyer', title: 'Állítsa be, milyen ügyeket vállal', text: 'Most minden ügyvédi ajánlatkérést megkap. Ha megjelöli a vállalt ügytípusokat (pl. cégalapítás, munkaügyi per), csak az ezekbe eső ajánlatkérésekről értesítjük.' });
    }
    return out;
  })();

  // A csempék számai.
  const now = Date.now();
  const openNew = requests.filter((r: any) => !(r?.offers ?? [])[0] && r?.status !== 'EXPIRED' && r?.status !== 'CLOSED');
  const dueSoon = openNew.filter((r: any) => {
    const d = r?.extendedDeadline || r?.deadline;
    return d && new Date(d).getTime() - now < 24 * 3600 * 1000;
  }).length;
  const myOfferList = requests.map((r: any) => (r?.offers ?? [])[0]).filter(Boolean);
  const waiting = myOfferList.filter((o: any) => ['SENT', 'READ', 'CONTACTED'].includes(o?.status)).length;
  const won = myOfferList.filter((o: any) => o?.status === 'ACCEPTED').length;
  const mineOpen = mine.filter((r: any) => r?.status !== 'CLOSED' && r?.status !== 'EXPIRED');
  const mineNewOffers = mine.reduce((n: number, r: any) => n + (r?.offers ?? []).filter((o: any) => o?.status === 'SENT').length, 0);
  const tiles: { key: 'requests' | 'offers' | 'seek' | 'profile'; title: string; count: number; summary: string; urgent?: boolean }[] = [
    {
      key: 'requests',
      title: 'Ajánlatkérések',
      count: openNew.length,
      urgent: dueSoon > 0,
      summary: openNew.length
        ? `${openNew.length} új ajánlatkérés${dueSoon ? `, ${dueSoon} 24 órán belül lejár` : ''}`
        : requests.length ? 'Nincs megválaszolatlan ajánlatkérés' : profile && profile.status !== 'VALIDATED' ? 'Jóváhagyás után látja' : regionOpen ? 'Még nincs ajánlatkérés' : 'Régiója még nem nyílt meg',
    },
    {
      key: 'offers',
      title: 'Ajánlataim',
      count: waiting,
      summary: myOfferList.length
        ? [waiting ? `${waiting} vár az ügyfél döntésére` : null, won ? `${won} megbízás` : null].filter(Boolean).join(', ') || `${myOfferList.length} lezárt ajánlat`
        : 'Még nem küldött ajánlatot',
    },
    {
      key: 'seek',
      title: 'Saját kereséseim',
      count: mineNewOffers,
      summary: mineNewOffers ? `${mineNewOffers} új ajánlat érkezett` : mineOpen.length ? `${mineOpen.length} folyamatban lévő keresés` : 'Szakértőt keres? Indítson keresést',
    },
    {
      key: 'profile',
      title: 'Profilom',
      count: todos.length,
      urgent: todos.some((t) => t.strong),
      summary: todos.length ? `${todos.length} teendő a beállításokban` : 'Minden beállítás kész',
    },
  ];

  return (
    <FadeIn>
      <div className="space-y-6">
        {/* Fejléc: cím, mód-váltó, kompakt állapotsáv (Gábor, 2026-12-29: feladatközpontú vezérlőpult) */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Szolgáltatói vezérlőpult</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{profile?.user?.name}</span>
              <Badge variant={profile?.status === 'VALIDATED' ? 'default' : 'secondary'}>
                {PROF_STATUS_LABELS[profile?.status] ?? profile?.status}
              </Badge>
              {profile?.subscription && (
                <Badge variant={profile?.subscription?.status === 'ACTIVE' || profile?.subscription?.status === 'TRIAL' ? 'outline' : 'destructive'}>
                  {profile?.subscription?.status === 'TRIAL' ? (profile?.subscription?.trialStartedAt || profile?.subscription?.trialEnd ? 'Ingyenes időszak' : 'Ingyenes időszak: az első ajánlatkéréssel indul') : profile?.subscription?.status === 'ACTIVE' ? 'Előfizetés aktív' : 'Előfizetés lejárt'}
                </Badge>
              )}
              <button type="button" onClick={() => setEditorOpen(true)} className="-my-2 inline-flex items-center gap-1 py-2 text-primary hover:underline">
                <Pencil className="h-3.5 w-3.5" /> Profil szerkesztése
              </button>
            </div>
          </div>
        </div>

        <ProfileEditor profile={profile} open={editorOpen} onOpenChange={setEditorOpen} onSaved={loadAll} />

        {/* Csempék: mindegyiken látszik, hány és milyen teendő van alatta; kattintásra az a rész nyílik meg. */}
        <nav aria-label="Vezérlőpult részei" className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {tiles.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={section === t.key}
              onClick={() => { setSection(t.key); setSectionChosen(true); }}
              className={`flex min-h-[76px] flex-col items-start justify-between rounded-lg border p-3 text-left transition-colors ${
                section === t.key ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'bg-card hover:border-primary/40'
              }`}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold leading-tight">{t.title}</span>
                {t.count > 0 && (
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${t.urgent ? 'bg-gold text-gold-foreground' : 'bg-primary text-primary-foreground'}`}>{t.count}</span>
                )}
              </span>
              <span className={`mt-1 text-[13px] leading-snug ${t.urgent ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{t.summary}</span>
            </button>
          ))}
        </nav>

        {/* Amíg nem kapott kérést: az indulás magyarázata nyitva, és a kollégaajánló a fő teendő (régió még zárva). */}
        {mode === 'offer' && profile?.status === 'VALIDATED' && requests.length === 0 && launchNotice && (
          <LaunchSection defaultOpen>{launchNotice}</LaunchSection>
        )}
        {mode === 'offer' && profile?.status === 'VALIDATED' && requests.length === 0 && !regionOpen && referral && (
          <div className="space-y-2">
            <p className="font-semibold">Hívja meg kollégáit: minél többen csatlakoznak, annál hamarabb megnyílik a régiója.</p>
            {referral}
          </div>
        )}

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

        {(section === 'requests' || section === 'offers') && (
        <Tabs value={section} onValueChange={(v) => setSection(v as any)}>

          <TabsContent value="requests" className="mt-4">
            {requests.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  {profile && profile.status !== 'VALIDATED' ? (
                    <p className="text-muted-foreground">Az ajánlatkéréseket a fiókja jóváhagyása után látja.</p>
                  ) : (
                    <>
                      <p className="text-lg font-medium">{regionOpen ? 'Nincs elérhető ajánlatkérés' : 'Régiója még nem nyílt meg'}</p>
                      <p className="text-muted-foreground">
                        {regionOpen ? 'Ha új ajánlatkérés érkezik, e-mailben értesítjük.' : 'Amint megnyílik, e-mailben értesítjük, és itt jelennek meg az ajánlatkérések.'}
                      </p>
                    </>
                  )}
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
                            <div className="flex flex-wrap items-center gap-2">
                              {hasOffer && (
                                <Badge variant={(MY_OFFER_STATUS[myOffer?.status] ?? MY_OFFER_STATUS.SENT).variant}>
                                  {myOffer?.status === 'ACCEPTED' && <CheckCircle className="mr-1 h-3 w-3" />}
                                  {(MY_OFFER_STATUS[myOffer?.status] ?? MY_OFFER_STATUS.SENT).label}
                                </Badge>
                              )}
                              {req?.thread?.unread > 0 && <Badge variant="secondary">{req.thread.unread} új üzenet</Badge>}
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {req?.status === 'CLOSED' ? 'Lezárva' : deadline ? <span>Ajánlattétel: <SafeDate date={deadline} options={{ dateStyle: 'medium' }} /> 16:00-ig</span> : 'Nincs határidő'}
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
                          {req?.delivery && (
                            <details className="mt-2 group">
                              <summary className="cursor-pointer text-sm font-medium text-primary hover:underline list-none flex items-center gap-1">
                                <span className="transition-transform group-open:rotate-90">▸</span> Miért kaptam?
                              </summary>
                              <div className="mt-2"><WhyReceived delivery={req.delivery} onEditSettings={() => setEditorOpen(true)} /></div>
                            </details>
                          )}
                          {(req?.supplements ?? []).length > 0 && (
                            <div className="mt-3 space-y-1">
                              <p className="text-sm font-medium">Az ügyfél kiegészítései</p>
                              {req.supplements.map((sp: any) => (
                                <p key={sp.id} className="rounded bg-muted/50 p-2 text-sm whitespace-pre-wrap break-words">
                                  <span className="text-xs text-muted-foreground"><SafeDate date={sp.createdAt} options={{ dateStyle: 'medium' }} />: </span>
                                  {sp.body}
                                </p>
                              ))}
                            </div>
                          )}
                          {hasOffer && myOffer?.editUnlockedAt && req?.status !== 'CLOSED' && (
                            <div className="mt-3 flex flex-col gap-2 rounded border border-primary/30 bg-primary/5 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                              <span>Az ügyfél kiegészítette az ajánlatkérését. Ajánlatát egyszer módosíthatja.</span>
                              <Button size="sm" variant="outline" onClick={() => startEdit(myOffer, req)}>Ajánlat módosítása</Button>
                            </div>
                          )}
                          {req?.client && (
                            <div className="mt-3 rounded border p-3 text-sm">
                              <p className="font-medium">Az ügyfél elérhetősége</p>
                              <p>{req.client.name}</p>
                              {req.client.email && <p><a className="text-primary underline break-all" href={`mailto:${req.client.email}`}>{req.client.email}</a></p>}
                              {req.client.phone && <p><a className="text-primary underline" href={`tel:${req.client.phone}`}>{req.client.phone}</a></p>}
                            </div>
                          )}
                          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                            {canOffer && (
                              <Button size="sm" onClick={() => setSelectedRequest(req)}>
                                <Send className="mr-1 h-3.5 w-3.5" /> Ajánlatot küldök
                              </Button>
                            )}
                            {(req?.status !== 'CLOSED' || req?.thread?.count > 0) && (
                              <Button size="sm" variant="outline" onClick={() => setThreadReq(req)}>
                                <MessageSquare className="mr-1 h-3.5 w-3.5" />
                                {req?.thread?.count > 0 ? `Kérdés-válasz (${req.thread.count})` : 'Kérdés az ügyfélnek'}
                              </Button>
                            )}
                          </div>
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
                        Az „Ajánlatkérések” fülön találja a szakterületéhez illő ajánlatkéréseket, amelyekre ajánlatot adhat.
                      </p>
                    </CardContent>
                  </Card>
                );
              }
              return (
                <div className="space-y-4">
                  {/* Összesítő egy sorban (a felső csempékkel ne keveredjen) */}
                  <p className="text-sm text-muted-foreground">
                    Összesen <strong className="text-foreground">{myOffers.length}</strong> ajánlat ·{' '}
                    folyamatban <strong className="text-foreground">{(counts['SENT'] ?? 0) + (counts['READ'] ?? 0) + (counts['CONTACTED'] ?? 0)}</strong> ·{' '}
                    megbízás <strong className="text-emerald-700">{counts['ACCEPTED'] ?? 0}</strong> ·{' '}
                    lezárva <strong className="text-foreground">{(counts['DECLINED'] ?? 0) + (counts['RELEASED'] ?? 0)}</strong>
                  </p>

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
                                  {req?.status !== 'CLOSED' && (
                                    <p className="text-xs mt-1 text-muted-foreground">
                                      {offer?.editUnlockedAt
                                        ? 'Az ügyfél kiegészítette az ajánlatkérését. Ajánlatát egyszer módosíthatja.'
                                        : offer?.status === 'SENT' && !offer?.readAt
                                          ? 'Még módosítható: az ügyfél nem nyitotta meg.'
                                          : 'Az ügyfél megnyitotta, már nem módosítható.'}
                                    </p>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {req?.status !== 'CLOSED' && ((offer?.status === 'SENT' && !offer?.readAt) || offer?.editUnlockedAt) && (
                                    <Button size="sm" variant="outline" onClick={() => startEdit(offer, req)}>Szerkesztés</Button>
                                  )}
                                  <Button size="sm" variant="outline" onClick={() => setSelectedMyOffer({ ...offer, request: req })}>
                                    <Eye className="mr-1 h-3.5 w-3.5" /> Részletek
                                  </Button>
                                </div>
                              </div>
                              {offer?.contactedAt && offer?.status !== 'ACCEPTED' && (
                                <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
                                  {offer?.providerOutcome === 'YES' ? (
                                    <span className="text-muted-foreground">
                                      Jelezte, hogy megbízást kapott ettől az ügyféltől.
                                      {offer?.clientDisputedAt ? ' Az ügyfél ezt nem erősítette meg.' : ''}
                                    </span>
                                  ) : offer?.providerOutcome === 'NO' ? (
                                    <>
                                      <span className="text-muted-foreground">Jelezte, hogy nem kapott megbízást.</span>
                                      {req?.status !== 'CLOSED' && (
                                        <Button size="sm" variant="ghost" disabled={outcomeBusy === offer.id} onClick={() => sendOutcome(offer.id, 'yes')}>Mégis kaptam</Button>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      <span>Kapott megbízást ettől az ügyféltől?</span>
                                      <Button size="sm" variant="outline" disabled={outcomeBusy === offer.id} onClick={() => sendOutcome(offer.id, 'yes')}>Igen</Button>
                                      <Button size="sm" variant="ghost" disabled={outcomeBusy === offer.id} onClick={() => sendOutcome(offer.id, 'no')}>Nem</Button>
                                    </>
                                  )}
                                </div>
                              )}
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

        {/* Profilom: teendők, számok, engedélyek */}
        {section === 'profile' && (
          <div className="space-y-4">
            {todos.length > 0 ? (
              <div className={`rounded border p-4 text-sm ${todos.some((i) => i.strong) ? 'border-gold/60 bg-gold/10' : 'border-amber-300 bg-amber-50'}`}>
                <p className="font-semibold">{todos.length === 1 ? 'Egy teendő a pontosabb ajánlatkérésekhez' : `${todos.length} teendő a pontosabb ajánlatkérésekhez`}</p>
                <ul className="mt-2 divide-y divide-border/60">
                  {todos.map((i) => (
                    <li key={i.key} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-medium">{i.title}</p>
                        <p className="text-muted-foreground">{i.text}</p>
                      </div>
                      <Button size="sm" variant={i.strong ? 'default' : 'outline'} className="shrink-0" onClick={() => setEditorOpen(true)}>Beállítom</Button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex flex-col gap-2 rounded border bg-card p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                <p>Minden beállítás kész. Ha változik a működési köre, itt módosíthatja.</p>
                <Button size="sm" variant="outline" onClick={() => setEditorOpen(true)}><Pencil className="mr-1 h-4 w-4" /> Profil szerkesztése</Button>
              </div>
            )}
          </div>
        )}

        {/* Számok: ebben a hónapban + az elmúlt 30 nap (a bontás lenyitható) */}
        {section === 'profile' && profile?.status === 'VALIDATED' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded border bg-card p-4 text-sm">
              <p className="font-semibold">Ebben a hónapban</p>
              {(profile?.monthlyCharges ?? []).length === 0 ? (
                <p className="mt-1 text-muted-foreground">Még nem kapott ajánlatkérést, ezért ebben a hónapban nem fizet díjat.</p>
              ) : (
                <ul className="mt-1 space-y-0.5 text-muted-foreground">
                  {(profile.monthlyCharges as any[]).map((c) => (
                    <li key={c.category}>
                      {CATEGORY_MAP[c.category] ?? c.category}: kapott ajánlatkérést –{' '}
                      {c.status === 'FREE' ? (c.freeReason === 'CREDIT' ? 'jóváírt díjmentes hónap, nem fizet' : 'díjmentes időszak, nem fizet') : `${priceText(c.priceNet)}${c.freeReason === 'HALF' ? ' (50% kedvezmény ajánlásért)' : ''}${c.status === 'PAID' ? ', kifizetve' : ''}`}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-1 text-xs text-muted-foreground">Díjat szakterületenként csak abban a hónapban fizet, amelyben arra a szakterületre ajánlatkérést kapott.</p>
            </div>
            {coverage && (
              <div className="rounded border bg-card p-4 text-sm">
                <p className="font-semibold">Az elmúlt {coverage.days} napban</p>
                <p className="mt-1">
                  <strong className="text-lg">{coverage.received}</strong> ajánlatkérés jutott el Önhöz
                  <span className="text-muted-foreground">
                    {' '}· a szakterületein {coverage.nearby} ajánlatkérés érkezett (online, vagy személyes{coverage.nearKm ? ` legfeljebb ${coverage.nearKm} km-re` : ' bárhonnan'})
                  </span>
                </p>
                {(coverage.missed ?? []).length > 0 && (
                  <details className="mt-1 group">
                    <summary className="cursor-pointer list-none text-primary hover:underline">
                      <span className="inline-block transition-transform group-open:rotate-90">▸</span> Miért nem több?
                    </summary>
                    <ul className="mt-1 space-y-0.5 text-muted-foreground">
                      {coverage.missed.map((m: any) => (
                        <li key={m.reason}>{m.count} ajánlatkérés nem jutott el Önhöz: {m.label}.</li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => setEditorOpen(true)} className="mt-1 text-primary underline">Beállítások módosítása</button>
                  </details>
                )}
              </div>
            )}
          </div>
        )}

        {/* Engedélyek és felelős személyek – alapból összecsukva, hogy telefonon ne tolja le az ügyféligényeket */}
        {section === 'profile' && (profile?.licenses ?? []).length > 0 && (
          <Card>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4 sm:p-6">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-primary" /> Engedélyeim és felelős személyek
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground break-words">
                    {[...(profile?.licenses ?? [])]
                      .sort((a: any, b: any) => (b?.isPrimary ? 1 : 0) - (a?.isPrimary ? 1 : 0))
                      .map((lic: any) => LICENSE_LABELS[lic?.licenseType] ?? lic?.licenseType)
                      .join(', ')}
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 text-sm text-primary group-open:hidden">Részletek ▾</span>
                <span className="mt-0.5 hidden shrink-0 text-sm text-primary group-open:inline">Bezárás ▴</span>
              </summary>
              <CardContent className="pt-0">
                <p className="mb-3 text-sm text-muted-foreground">
                  A regisztráció során megadott tevékenységi engedélyek, nyilvántartási számok és az egyes engedélyekhez megadott felelős személyek. Módosításhoz használja a „Profil szerkesztése” gombot.
                </p>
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
            </details>
          </Card>
        )}


        {/* Ha már kap kéréseket: az indulás magyarázata és a kollégaajánló összecsukva, lent. */}
        {mode === 'offer' && requests.length > 0 && launchNotice && <LaunchSection>{launchNotice}</LaunchSection>}
        {mode === 'offer' && !(profile?.status === 'VALIDATED' && requests.length === 0 && !regionOpen) && referral && (
          <details className="group rounded border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm">
              <span>
                <span className="font-semibold">Ajánlja kollégáinak</span>
                <span className="text-muted-foreground"> – minden jóváhagyott ajánlás fél havidíjat ér</span>
              </span>
              <span className="shrink-0 text-primary group-open:hidden">Kolléga meghívása ▾</span>
              <span className="hidden shrink-0 text-primary group-open:inline">Bezárás ▴</span>
            </summary>
            <div className="px-2 pb-2">{referral}</div>
          </details>
        )}

        {/* Szolgáltatót keresek mód: ugyanaz a felület, mint az ügyfeleknek */}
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
            <RequesterPanel
              endpoint="/api/service-requests?mine=1"
              emptyCta={{ href: '/igeny', label: 'Új keresés indítása', text: 'Indítson keresést, hogy ajánlatokat kapjon más szolgáltatóktól.' }}
            />
          </div>
        )}

        {/* Send offer dialog */}
        <Dialog open={!!selectedRequest} onOpenChange={(v) => { if (!v) { setSelectedRequest(null); if (editingOfferId) { setEditingOfferId(null); setOfferFields(EMPTY_OFFER_FIELDS); setOfferPrice(''); setOfferPriceAcc(''); setOfferPriceTax(''); } } }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">{editingOfferId ? 'Ajánlat módosítása' : 'Ajánlat küldése'}</DialogTitle>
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
                {!editingOfferId && <WhyReceived delivery={selectedRequest?.delivery} onEditSettings={() => { setSelectedRequest(null); setEditorOpen(true); }} />}
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="pd-f1">Mit tartalmaz a díj? *</Label>
                    <Textarea id="pd-f1" value={offerFields.scopeIncluded} onChange={(e: any) => setField('scopeIncluded', e.target.value)} rows={4}
                      placeholder="Pl. a dokumentumok átvizsgálása, két egyeztetés, írásos összefoglaló a kockázatokról…" />
                  </div>
                  <div>
                    <Label htmlFor="pd-f2">Mit nem tartalmaz?</Label>
                    <Textarea id="pd-f2" value={offerFields.scopeExcluded} onChange={(e: any) => setField('scopeExcluded', e.target.value)} rows={2}
                      placeholder="Pl. hatósági eljárásban való képviselet, fordítás…" />
                  </div>
                  <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                    <div>
                      <Label htmlFor="pd-f3">Végeredmény *</Label>
                      <Input id="pd-f3" value={offerFields.deliverable} onChange={(e: any) => setField('deliverable', e.target.value)} placeholder="Pl. írásos szakvélemény" />
                    </div>
                    <div>
                      <Label htmlFor="pd-f4">Vállalt határidő *</Label>
                      <Input id="pd-f4" value={offerFields.deliveryTime} onChange={(e: any) => setField('deliveryTime', e.target.value)} placeholder="Pl. a megbízástól 30 nap" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="pd-f5">Az ár feltételezései</Label>
                    <Textarea id="pd-f5" value={offerFields.priceAssumptions} onChange={(e: any) => setField('priceAssumptions', e.target.value)} rows={2}
                      placeholder="Pl. legfeljebb 2 ingatlan, a dokumentumok elektronikusan rendelkezésre állnak…" />
                  </div>
                  <div>
                    <Label htmlFor="pd-f6">További megjegyzés</Label>
                    <Textarea id="pd-f6" value={offerFields.description} onChange={(e: any) => setField('description', e.target.value)} rows={3} />
                  </div>
                  <p className="text-xs text-muted-foreground">{offerTotalLength(offerFields)}/{MIN_OFFER_TOTAL} karakter összesen (legalább ennyi kell)</p>
                  <p className="text-xs text-muted-foreground">
                    Az ügyfél névtelenül látja az ajánlatát (az ellenőrzött engedélyeivel együtt). Igényenként legfeljebb 3 ajánlattevővel
                    léphet kapcsolatba: csak ők kapják meg egymás nevét és elérhetőségét – ezért az ajánlatban ne adjon meg e-mail-címet,
                    telefonszámot vagy webcímet. Amíg az ügyfél nem nyitja meg, az ajánlatot módosíthatja.
                  </p>
                </div>
                {isJointRequest(selectedRequest) ? (
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Közös könyvelés + adótanácsadás ajánlatkérés – adjon meg két külön nettó díjat.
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
                <OfferPreview
                  requestId={selectedRequest.id}
                  fields={offerFields}
                  priceNet={offerPrice}
                  priceAcc={offerPriceAcc}
                  priceTax={offerPriceTax}
                  joint={isJointRequest(selectedRequest)}
                  feeType={selectedRequest?.feeType}
                  currency={selectedRequest?.currency}
                />
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-amber-800 dark:text-amber-200">
                    A megadott díjak tájékoztató jellegűek. A végleges díjat a megbízási szerződés tartalmazza.
                  </p>
                </div>
                {!editingOfferId && <FeeBeforeOffer fee={selectedRequest?.fee} />}
                <Button
                  className="w-full"
                  onClick={sendOffer}
                  disabled={sending || offerTotalLength(offerFields) < MIN_OFFER_TOTAL || (isJointRequest(selectedRequest) ? (!offerPriceAcc || !offerPriceTax) : !offerPrice)}
                  loading={sending}
                >
                  <Send className="mr-1 h-4 w-4" /> {editingOfferId ? 'Módosítás mentése' : 'Ajánlat küldése'}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Kérdés-válasz az ügyféllel */}
        <Dialog open={!!threadReq} onOpenChange={(v) => { if (!v) { setThreadReq(null); loadAll(); } }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Kérdés-válasz az ügyféllel</DialogTitle>
            </DialogHeader>
            {threadReq && (
              <MessageThread requestId={threadReq.id} role="PROVIDER" otherLabel={clientLabel(threadReq)} />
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
                    <OfferContent o={selectedMyOffer} />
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

                  {selectedMyOffer?.id && <OfferSupport offerId={selectedMyOffer.id} />}

                  {selectedMyOffer?.status === 'ACCEPTED' && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg border border-emerald-200 dark:border-emerald-800">
                      <p className="text-sm text-emerald-800 dark:text-emerald-200">
                        Az ügyfél az Ön ajánlatát választotta. Az ügyfél elérhetőségeit e-mailben is megküldtük Önnek a kapcsolatfelvételhez.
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

// Az indulás magyarázata: amíg nem kapott kérést, nyitva; utána összecsukva. Bezárható, és ezt a böngésző megjegyzi.
const LAUNCH_CLOSED_KEY = 'provelar.launchNotice.closed';
function LaunchSection({ children, defaultOpen = false }: { children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => {
    if (!defaultOpen) return;
    try {
      if (window.localStorage.getItem(LAUNCH_CLOSED_KEY) === '1') setOpen(false);
    } catch {
      /* nincs tárhely: marad nyitva */
    }
  }, [defaultOpen]);
  const toggle = (v: boolean) => {
    setOpen(v);
    try {
      window.localStorage.setItem(LAUNCH_CLOSED_KEY, v ? '0' : '1');
    } catch {
      /* nincs tárhely */
    }
  };
  if (!open) {
    return (
      <button type="button" onClick={() => toggle(true)} className="flex w-full items-center justify-between rounded border bg-card p-4 text-left text-sm hover:bg-muted/40">
        <span className="font-semibold">Hogyan működik a portál?</span>
        <span className="text-primary">Megnyitás ▾</span>
      </button>
    );
  }
  return (
    <div>
      <div className="mb-1 flex justify-end">
        <button type="button" onClick={() => toggle(false)} className="-my-2 py-2 px-1 text-sm text-primary hover:underline">
          Bezárás ▴
        </button>
      </div>
      {children}
    </div>
  );
}
