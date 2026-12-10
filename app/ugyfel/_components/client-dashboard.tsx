'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
import { FileText, MessageSquare, Clock, CheckCircle, Plus, Eye, Globe, MapPin } from 'lucide-react';
import { FadeIn, Stagger, StaggerItem } from '@/components/ui/animate';
import Link from 'next/link';
import { toast } from 'sonner';
import { CATEGORY_MAP, feeUnit } from '@/lib/constants';
import { SafeDate } from '@/components/safe-format';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Piszkozat',
  ACTIVE: 'Aktív',
  EXPIRED: 'Lejárt',
  EXTENDED: 'Meghosszabbítva',
  CLOSED: 'Lezárt',
};

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  ACTIVE: 'default',
  EXPIRED: 'destructive',
  EXTENDED: 'secondary',
  CLOSED: 'outline',
  DRAFT: 'outline',
};

export function ClientDashboard() {
  const [requests, setRequests] = useState<any[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [accepting, setAccepting] = useState(false);

  const loadRequests = async () => {
    try {
      const data = await fetch('/api/service-requests').then((r) => r.json());
      setRequests(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Hiba az igények betöltése során');
    }
  };

  useEffect(() => {
    loadRequests().finally(() => setLoading(false));
  }, []);

  const acceptOffer = async () => {
    if (!selectedOffer?.id) return;
    setAccepting(true);
    try {
      const res = await fetch(`/api/offers/${selectedOffer.id}/accept`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Hiba az ajánlat elfogadása során');
      } else {
        toast.success('Ajánlat elfogadva! A szolgáltatót értesítettük, az igény lezárult.');
        setSelectedOffer((prev: any) => (prev ? { ...prev, status: 'ACCEPTED' } : prev));
        setSelectedRequest((prev: any) => (prev ? { ...prev, status: 'CLOSED' } : prev));
        await loadRequests();
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setAccepting(false);
    }
  };

  // Egy beküldésből származó kérések csoportosítása (batchId szerint).
  const groups: any[][] = [];
  const byBatch: Record<string, any[]> = {};
  for (const req of requests) {
    const key = req?.batchId || `single-${req?.id}`;
    if (!byBatch[key]) {
      byBatch[key] = [];
      groups.push(byBatch[key]);
    }
    byBatch[key].push(req);
  }

  const priceCell = (offer: any) => {
    const unit = feeUnit(offer?.feeType, offer?.currency);
    if (offer?.priceAccounting != null && offer?.priceTaxAdvisor != null) {
      return (
        <div className="text-sm">
          <div>Könyvelés: {(offer.priceAccounting).toLocaleString('hu-HU')} {unit}</div>
          <div>Adótanácsadás: {(offer.priceTaxAdvisor).toLocaleString('hu-HU')} {unit}</div>
          <div className="text-muted-foreground">Összesen: {(offer?.priceNet ?? 0).toLocaleString('hu-HU')} {unit} (nettó)</div>
        </div>
      );
    }
    return <>{(offer?.priceNet ?? 0).toLocaleString('hu-HU')} {unit} (nettó)</>;
  };

  const openOffer = async (offerId: string, req: any) => {
    try {
      setSelectedRequest(req || null);
      const res = await fetch(`/api/offers/${offerId}/read`, { method: 'POST' });
      const data = await res.json();
      setSelectedOffer(data);
    } catch {
      toast.error('Hiba az ajánlat megnyitása során');
    }
  };

  const OFFER_STATUS_BADGE: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
    ACCEPTED: { label: 'Elfogadva', variant: 'default' },
    DECLINED: { label: 'Nem választott', variant: 'outline' },
  };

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

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Betöltés...</div>
        ) : requests.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium">Még nincs igénye</p>
              <p className="text-muted-foreground mb-4">Adja le első igényét szakértők megtalálásához.</p>
              <Link href="/igeny"><Button>Szakértőt keresek</Button></Link>
            </CardContent>
          </Card>
        ) : (
          <Stagger className="space-y-6" staggerDelay={0.05}>
            {groups.map((group: any[], gi: number) => (
              <StaggerItem key={group[0]?.batchId || group[0]?.id || gi}>
                {group.length > 1 && (
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Egy beküldésből származó {group.length} külön kérés – területenként önálló ajánlati listával
                  </p>
                )}
                <div className={group.length > 1 ? 'space-y-3 border-l-2 border-primary/20 pl-4' : ''}>
                {group.map((req: any) => (
                <Card key={req?.id} className="shadow-[var(--shadow-md)]">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <CardTitle className="text-lg">
                        {(req?.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(', ')}
                      </CardTitle>
                      <Badge variant={STATUS_VARIANTS[req?.status] ?? 'outline'}>
                        {STATUS_LABELS[req?.status] ?? req?.status}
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
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  {offer?.professional?.user?.name ?? 'Szolgáltató'}
                                  {OFFER_STATUS_BADGE[offer?.status] && (
                                    <Badge variant={OFFER_STATUS_BADGE[offer.status].variant}>
                                      {offer?.status === 'ACCEPTED' && <CheckCircle className="mr-1 h-3 w-3" />}
                                      {OFFER_STATUS_BADGE[offer.status].label}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {priceCell(offer)}
                              </TableCell>
                              <TableCell>
                                <Button size="sm" variant="outline" aria-label="Részletek" onClick={() => openOffer(offer?.id, req)}>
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
                ))}
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        )}

        {/* Offer detail dialog */}
        <Dialog open={!!selectedOffer} onOpenChange={() => setSelectedOffer(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Ajánlat részletei</DialogTitle>
            </DialogHeader>
            {selectedOffer && (
              <div className="space-y-4">
                {(() => {
                  const prof = selectedOffer?.professional;
                  const displayName = prof?.companyName || prof?.responsiblePerson || prof?.user?.name || 'Szolgáltató';
                  const normalizeUrl = (u?: string | null) => {
                    if (!u) return null;
                    const t = u.trim();
                    if (!t) return null;
                    return /^https?:\/\//i.test(t) ? t : `https://${t}`;
                  };
                  const websiteHref = normalizeUrl(prof?.website);
                  return (
                    <div className="rounded-lg border p-4">
                      <p className="mb-2 text-sm text-muted-foreground">Ajánlattevő</p>
                      <div className="flex items-start gap-3">
                        {prof?.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={prof.logoUrl} alt={`${displayName} logó`} className="h-14 w-14 shrink-0 rounded-md border object-contain bg-white" />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border bg-muted text-lg font-semibold text-muted-foreground">
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{displayName}</p>
                          {prof?.city && (
                            <p className="flex items-center gap-1 text-sm text-muted-foreground">
                              <MapPin className="h-3.5 w-3.5" /> {prof.city}
                            </p>
                          )}
                          {websiteHref && (
                            <a
                              href={websiteHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                            >
                              <Globe className="h-3.5 w-3.5" /> Weboldal megtekintése
                            </a>
                          )}
                        </div>
                      </div>
                      {(prof?.introText || prof?.servicesDescription) && (
                        <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                          {prof?.introText || prof?.servicesDescription}
                        </p>
                      )}
                    </div>
                  );
                })()}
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

                {/* Contact info - visible after read */}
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

                {/* Ajánlat elfogadása / állapot */}
                {selectedOffer?.status === 'ACCEPTED' ? (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-950/30">
                    <p className="flex items-center gap-2 text-sm font-medium text-emerald-800 dark:text-emerald-200">
                      <CheckCircle className="h-4 w-4" /> Ezt az ajánlatot elfogadta. Az igény lezárult.
                    </p>
                  </div>
                ) : selectedOffer?.status === 'DECLINED' ? (
                  <div className="rounded-lg border p-3">
                    <p className="text-sm text-muted-foreground">Ez az ajánlat nem lett kiválasztva (másik ajánlatot fogadott el).</p>
                  </div>
                ) : selectedRequest?.status === 'CLOSED' ? (
                  <div className="rounded-lg border p-3">
                    <p className="text-sm text-muted-foreground">Ez az igény már lezárult, egy másik ajánlat elfogadásával.</p>
                  </div>
                ) : (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button className="w-full" disabled={accepting}>
                        <CheckCircle className="mr-1 h-4 w-4" /> {accepting ? 'Elfogadás...' : 'Ajánlat elfogadása'}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Elfogadja ezt az ajánlatot?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Az elfogadással az igénye lezárul, a többi beérkezett ajánlat elutasításra kerül, és a kiválasztott szakember megkapja az elérhetőségeit. Ez a lépés nem vonható vissza.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Mégsem</AlertDialogCancel>
                        <AlertDialogAction onClick={acceptOffer}>Igen, elfogadom</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </FadeIn>
  );
}
