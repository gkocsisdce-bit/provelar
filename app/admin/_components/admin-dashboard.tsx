'use client';

import { AdminSources } from './admin-sources';
import { AdminFormFunnel } from './admin-form-funnel';
import { AdminMetrics } from './admin-metrics';
import { AdminDeliveryCaps } from './admin-delivery-caps';
import { AdminReferral } from './admin-referral';
import { shortHuf, teamSizeLabel } from '@/lib/profile-options';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Users, FileText, ShieldCheck, AlertTriangle, CheckCircle, XCircle, Clock, Activity, Eye, Send, BarChart3, MessageSquare, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const PROF_STATUS: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
  PENDING_EMAIL: { label: 'E-mail-cím megerősítésére vár', variant: 'outline' },
  PENDING_VALIDATION: { label: 'Jóváhagyásra vár', variant: 'secondary' },
  VALIDATED: { label: 'Jóváhagyva', variant: 'default' },
  REJECTED: { label: 'Elutasítva', variant: 'destructive' },
  SUSPENDED: { label: 'Felfüggesztve', variant: 'destructive' },
};
import { FadeIn } from '@/components/ui/animate';
import { AdminUsers } from './admin-users';
import { AdminLaunch } from './admin-launch';
import { AdminContactStats } from './admin-contact-stats';
import { AdminOfferAccess } from './admin-offer-access';
import { toast } from 'sonner';
import { CATEGORY_MAP } from '@/lib/constants';
import { SafeDate } from '@/components/safe-format';
import { findCredentialType } from '@/lib/credentials';
import { languageLabel } from '@/lib/languages';

export function AdminDashboard() {
  // A levelekben lévő linkek (pl. /admin?tab=offer-access) egy adott fülre visznek.
  const [tab, setTab] = useState('pending');
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t) setTab(t);
  }, []);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedProf, setSelectedProf] = useState<any>(null);
  const [launchInput, setLaunchInput] = useState('');
  const [savingLaunch, setSavingLaunch] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const loadData = () => {
    return fetch('/api/admin/dashboard')
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        const ld = d?.analytics?.launchDate;
        if (ld) setLaunchInput(new Date(ld).toISOString().slice(0, 10));
        return d;
      })
      .catch(() => { toast.error('Hiba az adatok betöltése során'); return null; })
      .finally(() => setLoading(false));
  };

  const saveLaunchDate = async () => {
    setSavingLaunch(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ launchDate: launchInput || '' }),
      });
      if (res.ok) {
        toast.success('Indulási dátum mentve!');
        loadData();
      } else {
        toast.error('Mentés sikertelen');
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setSavingLaunch(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleValidation = async (professionalId: string, action: 'approve' | 'reject', reason?: string) => {
    try {
      const res = await fetch('/api/admin/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ professionalId, action, reason }),
      });
      if (res.ok) {
        toast.success(action === 'approve' ? 'Jóváhagyva!' : 'Elutasítva!');
        loadData();
        setSelectedProf(null);
      } else {
        toast.error('Művelet sikertelen');
      }
    } catch {
      toast.error('Hiba történt');
    }
  };

  const openReject = (prof: any) => {
    setRejectReason('');
    setRejectTarget(prof);
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    setRejecting(true);
    await handleValidation(rejectTarget.id, 'reject', rejectReason.trim());
    setRejecting(false);
    setRejectTarget(null);
  };

  const sendAdminReply = async () => {
    const body = replyText.trim();
    if (!selectedProf || body.length < 3) {
      toast.error('Az üzenet túl rövid.');
      return;
    }
    setSendingReply(true);
    try {
      const res = await fetch('/api/admin/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ professionalId: selectedProf.id, body }),
      });
      if (res.ok) {
        toast.success('Üzenet elküldve a szolgáltatónak.');
        setReplyText('');
        const d = await loadData();
        const fresh = [...(d?.pendingProfessionals ?? []), ...(d?.allProfessionals ?? [])].find((x: any) => x?.id === selectedProf.id);
        if (fresh) setSelectedProf(fresh);
      } else {
        toast.error('Az üzenet küldése sikertelen.');
      }
    } catch {
      toast.error('Hiba történt.');
    } finally {
      setSendingReply(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-muted-foreground">Betöltés...</div>;

  const stats = data?.stats ?? {};
  const pendingProfessionals = data?.pendingProfessionals ?? [];
  const riskFlags = data?.riskFlags ?? [];
  const allProfessionals = data?.allProfessionals ?? [];
  const requests = data?.requests ?? [];
  const auditLogs = data?.auditLogs ?? [];
  const analytics = data?.analytics ?? {};
  const CAT_KEYS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'];
  const hasUnread = (p: any) => (p?.validationMessages ?? []).some((m: any) => m?.senderRole === 'PROVIDER' && !m?.readByAdmin);

  return (
    <FadeIn>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold tracking-tight">Admin vezérlőpult</h1>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Szolgáltatók', value: stats?.professionals ?? 0, icon: Users, color: 'text-primary' },
            { label: 'Ügyfelek', value: stats?.clients ?? 0, icon: Users, color: 'text-emerald-600' },
            { label: 'Aktív igények', value: stats?.activeRequests ?? 0, icon: FileText, color: 'text-primary' },
            { label: 'Jóváhagyásra vár', value: stats?.pendingValidation ?? 0, icon: Clock, color: 'text-amber-600' },
          ].map((s) => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <s.icon className={`h-8 w-8 ${s.color}`} />
                  <div>
                    <p className="text-2xl font-bold">{s.value}</p>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {((stats?.emailsFailed ?? 0) > 0 || (stats?.emailsPending ?? 0) > 0) && (
          <Card className={(stats?.emailsFailed ?? 0) > 0 ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}>
            <CardContent className="p-4 text-sm">
              <strong>E-mail-küldés:</strong> {stats?.emailsPending ?? 0} levél vár újrapróbálásra
              {(stats?.emailsFailed ?? 0) > 0 && <>, {stats.emailsFailed} levél végleg sikertelen (8 próbálkozás után) – ellenőrizze a levelezési beállításokat</>}.
            </CardContent>
          </Card>
        )}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex h-auto flex-wrap gap-1">
            <TabsTrigger value="pending">Jóváhagyás ({pendingProfessionals.length})</TabsTrigger>
            <TabsTrigger value="all" className="gap-1.5">Összes szolgáltató ({allProfessionals.length}){(stats?.unreadMessages ?? 0) > 0 && <Badge variant="destructive" className="px-1.5 py-0 text-[10px] leading-4">{stats.unreadMessages}</Badge>}</TabsTrigger>
            <TabsTrigger value="users">Felhasználók</TabsTrigger>
            <TabsTrigger value="launch">Indulás</TabsTrigger>
            <TabsTrigger value="risk">Risk Flag ({riskFlags.length})</TabsTrigger>
            <TabsTrigger value="requests">Igények ({requests.length})</TabsTrigger>
            <TabsTrigger value="offer-access">Betekintés</TabsTrigger>
            <TabsTrigger value="stats">Statisztika</TabsTrigger>
            <TabsTrigger value="audit">Napló</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-4">
            {pendingProfessionals.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-muted-foreground">Nincs jóváhagyásra váró regisztráció</CardContent></Card>
            ) : (
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Név</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Kategóriák</TableHead>
                      <TableHead>Regisztráció</TableHead>
                      <TableHead>Műveletek</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingProfessionals.map((p: any) => (
                      <TableRow key={p?.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2 flex-wrap">
                            {p?.user?.name}
                            {p?.resubmittedAt && <Badge variant="outline" className="gap-1"><RefreshCw className="h-3 w-3" />Újraküldött</Badge>}
                            {hasUnread(p) && <Badge variant="destructive" className="gap-1"><MessageSquare className="h-3 w-3" />Új üzenet</Badge>}
                          </div>
                        </TableCell>
                        <TableCell><span suppressHydrationWarning>{p?.user?.email}</span></TableCell>
                        <TableCell>
                          {(p?.categories ?? []).map((c: any) => (
                            <Badge key={c?.id} variant="secondary" className="mr-1">{CATEGORY_MAP[c?.category] ?? c?.category}</Badge>
                          ))}
                        </TableCell>
                        <TableCell><SafeDate date={p?.createdAt} options={{ dateStyle: 'short' }} /></TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => setSelectedProf(p)}>
                              Részletek
                            </Button>
                            <Button size="sm" variant="default" onClick={() => handleValidation(p?.id, 'approve')}>
                              <CheckCircle className="mr-1 h-3.5 w-3.5" /> Jóváhagyás
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => openReject(p)}>
                              <XCircle className="mr-1 h-3.5 w-3.5" /> Elutasítás
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="all" className="mt-4">
            {allProfessionals.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-muted-foreground">Még nincs regisztrált szolgáltató</CardContent></Card>
            ) : (
              <Card>
                <div className="overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Név</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Kategóriák</TableHead>
                        <TableHead>Státusz</TableHead>
                        <TableHead>Regisztráció</TableHead>
                        <TableHead>Műveletek</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allProfessionals.map((p: any) => {
                        const st = PROF_STATUS[p?.status] ?? { label: p?.status, variant: 'outline' as const };
                        return (
                          <TableRow key={p?.id}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2 flex-wrap">
                                {p?.companyName || p?.user?.name}
                                {p?.resubmittedAt && <Badge variant="outline" className="gap-1"><RefreshCw className="h-3 w-3" />Újraküldött</Badge>}
                                {hasUnread(p) && <Badge variant="destructive" className="gap-1"><MessageSquare className="h-3 w-3" />Új üzenet</Badge>}
                              </div>
                            </TableCell>
                            <TableCell><span suppressHydrationWarning>{p?.user?.email}</span></TableCell>
                            <TableCell>
                              {(p?.categories ?? []).map((c: any) => (
                                <Badge key={c?.id} variant="secondary" className="mr-1">{CATEGORY_MAP[c?.category] ?? c?.category}</Badge>
                              ))}
                            </TableCell>
                            <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                            <TableCell><SafeDate date={p?.createdAt} options={{ dateStyle: 'short' }} /></TableCell>
                            <TableCell>
                              <Button size="sm" variant="outline" onClick={() => setSelectedProf(p)}>
                                <Eye className="mr-1 h-3.5 w-3.5" /> Részletek
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="users" className="mt-4">
            <AdminUsers />
          </TabsContent>

          <TabsContent value="launch" className="mt-4">
            <AdminLaunch />
          </TabsContent>

          <TabsContent value="risk" className="mt-4">
            {riskFlags.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-muted-foreground">Nincs aktív risk flag</CardContent></Card>
            ) : (
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Szolgáltató</TableHead>
                      <TableHead>Ok</TableHead>
                      <TableHead>Műveletek</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {riskFlags.map((p: any) => (
                      <TableRow key={p?.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-destructive" />
                            {p?.user?.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{p?.riskFlagReason ?? 'Ismeretlen'}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" onClick={() => setSelectedProf(p)}>Részletek</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="requests" className="mt-4">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ügyfél</TableHead>
                    <TableHead>Kategóriák</TableHead>
                    <TableHead>Státusz</TableHead>
                    <TableHead>Ajánlatok</TableHead>
                    <TableHead>Határidő</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((r: any) => (
                    <TableRow key={r?.id}>
                      <TableCell>{r?.user?.name}</TableCell>
                      <TableCell>{(r?.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(', ')}</TableCell>
                      <TableCell><Badge variant={r?.status === 'ACTIVE' ? 'default' : 'secondary'}>{r?.status}</Badge></TableCell>
                      <TableCell>{(r?.offers ?? []).length}</TableCell>
                      <TableCell>{r?.deadline ? <SafeDate date={r.deadline} options={{ dateStyle: 'short' }} /> : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="offer-access" className="mt-4">
            <AdminOfferAccess />
          </TabsContent>

          <TabsContent value="stats" className="mt-4 space-y-6">
            <AdminMetrics />
            <AdminDeliveryCaps />
            <AdminContactStats />
            <AdminFormFunnel />
            <AdminSources />
            {/* Fő számok */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <Eye className="h-8 w-8 text-gold-text" />
                    <div>
                      <p className="text-3xl font-bold">{analytics?.visitsSinceLaunch ?? 0}</p>
                      <p className="text-sm text-muted-foreground">Látogatás indulás óta</p>
                      <p className="text-xs text-muted-foreground">Összesen valaha: {analytics?.visitsTotal ?? 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-primary" />
                    <div>
                      <p className="text-3xl font-bold">{analytics?.requestsTotal ?? 0}</p>
                      <p className="text-sm text-muted-foreground">Feladott keresések összesen</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <Send className="h-8 w-8 text-emerald-600" />
                    <div>
                      <p className="text-3xl font-bold">{analytics?.offersTotal ?? 0}</p>
                      <p className="text-sm text-muted-foreground">Beérkezett ajánlatok összesen</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Témakörönkénti bontás */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base"><BarChart3 className="h-4 w-4" /> Keresések témakörönként</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {CAT_KEYS.map((k) => (
                      <div key={k} className="flex items-center justify-between border-b pb-2 last:border-0">
                        <span className="text-sm">{CATEGORY_MAP[k] ?? k}</span>
                        <span className="font-semibold">{analytics?.requestsByCategory?.[k] ?? 0}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base"><BarChart3 className="h-4 w-4" /> Ajánlatok témakörönként</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {CAT_KEYS.map((k) => (
                      <div key={k} className="flex items-center justify-between border-b pb-2 last:border-0">
                        <span className="text-sm">{CATEGORY_MAP[k] ?? k}</span>
                        <span className="font-semibold">{analytics?.offersByCategory?.[k] ?? 0}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Indulási dátum */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Indulási dátum</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  Állítsa be az indulás napját – a „Látogatás indulás óta” érték csak az ez utáni látogatásokat számolja. Üresen hagyva minden eddigi látogatás beleszámít.
                </p>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground">Indulás napja</label>
                    <Input type="date" value={launchInput} onChange={(e) => setLaunchInput(e.target.value)} className="w-48" />
                  </div>
                  <Button onClick={saveLaunchDate} disabled={savingLaunch}>{savingLaunch ? 'Mentés...' : 'Mentés'}</Button>
                  {analytics?.launchDate && (
                    <Button variant="outline" onClick={() => { setLaunchInput(''); }}>Törlés</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="audit" className="mt-4">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Időpont</TableHead>
                    <TableHead>Művelet</TableHead>
                    <TableHead>Típus</TableHead>
                    <TableHead>Részletek</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.map((log: any) => (
                    <TableRow key={log?.id}>
                      <TableCell><SafeDate date={log?.createdAt} options={{ dateStyle: 'short', timeStyle: 'short' }} /></TableCell>
                      <TableCell className="font-mono text-sm">{log?.action}</TableCell>
                      <TableCell>{log?.entityType}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{log?.details}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Professional detail dialog */}
        <Dialog open={!!selectedProf} onOpenChange={(o) => { if (!o) { setSelectedProf(null); setReplyText(''); } }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Szolgáltató részletei</DialogTitle>
            </DialogHeader>
            {selectedProf && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm break-words">
                  <div><span className="text-muted-foreground">Név:</span> <span className="font-medium">{selectedProf?.user?.name}</span></div>
                  <div><span className="text-muted-foreground">Email:</span> <span suppressHydrationWarning>{selectedProf?.user?.email}</span></div>
                  <div><span className="text-muted-foreground">Telefon:</span> <span suppressHydrationWarning>{selectedProf?.user?.phone ?? '-'}</span></div>
                  <div><span className="text-muted-foreground">Cégnév:</span> {selectedProf?.companyName ?? '-'}</div>
                  <div><span className="text-muted-foreground">Székhely:</span> {selectedProf?.headquarters ?? '-'}</div>
                  <div><span className="text-muted-foreground">ÁFA-alany:</span> {selectedProf?.isVatPayer ? 'Igen' : 'Nem'}</div>
                  <div><span className="text-muted-foreground">Gyakorlat:</span> {selectedProf?.yearsInPractice != null ? `${selectedProf.yearsInPractice} év` : '–'}</div>
                  <div><span className="text-muted-foreground">Csapat:</span> {teamSizeLabel(selectedProf?.teamSize) ?? '–'}</div>
                  <div className="sm:col-span-2"><span className="text-muted-foreground">Fókusz:</span> {(selectedProf?.focusAreas ?? []).join(', ') || '–'}</div>
                  <div className="sm:col-span-2 rounded border p-2">
                    <span className="text-muted-foreground">Felelősségbiztosítás:</span>{' '}
                    {selectedProf?.hasInsurance ? (
                      <>
                        {selectedProf.insurer} · kötvényszám: <strong>{selectedProf.policyNumber}</strong> ·{' '}
                        {shortHuf(selectedProf.coveragePerClaim)} / káresemény, {shortHuf(selectedProf.coverageAnnual)} / év · lejárat:{' '}
                        {selectedProf.insuranceExpiry ? new Date(selectedProf.insuranceExpiry).toLocaleDateString('hu-HU') : '–'}
                        {selectedProf.insuranceExpiry && new Date(selectedProf.insuranceExpiry).getTime() < Date.now() && <strong className="text-destructive"> (LEJÁRT)</strong>}
                      </>
                    ) : 'nincs megadva'}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Dokumentumok:</span>{' '}
                    {selectedProf?.pdfPath ? <a className="underline" href={`/api/files/${selectedProf.pdfPath}`} target="_blank" rel="noopener noreferrer">bemutatkozó PDF</a> : 'nincs PDF'}
                    {selectedProf?.logoPath && <> · <a className="underline" href={`/api/files/${selectedProf.logoPath}`} target="_blank" rel="noopener noreferrer">logó</a></>}
                  </div>
                  <div><span className="text-muted-foreground">Ország:</span> {selectedProf?.country ?? 'HU'}</div>
                  <div><span className="text-muted-foreground">Nyelvek:</span> {(selectedProf?.languages ?? []).map((l: string) => languageLabel(l)).join(', ') || '-'}{selectedProf?.acceptsForeignRequests ? ' · külföldi kérést is fogad' : ''}</div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Engedélyek:</p>
                  {(selectedProf?.licenses ?? []).map((lic: any) => {
                    // Ellenőrzéshez: kibocsátó szerv és nyilvántartás az ország engedélytípusai alapján.
                    const ct = findCredentialType(selectedProf?.country, lic?.licenseType);
                    return (
                      <div key={lic?.id} className="text-sm p-2 bg-muted/50 rounded mt-1 space-y-0.5">
                        <div>
                          <span className="font-medium">{ct?.label ?? lic?.licenseType}</span>: {lic?.licenseNumber}
                          {lic?.responsiblePerson && <span className="text-muted-foreground"> – {lic.responsiblePerson}</span>}
                          {lic?.isPrimary && <Badge variant="secondary" className="ml-2">Elsődleges</Badge>}
                        </div>
                        {ct && (
                          <div className="text-xs text-muted-foreground">
                            Ellenőrizendő: {ct.registerName} ({ct.issuer})
                            {ct.registerUrl && (
                              <> · <a href={ct.registerUrl} target="_blank" rel="noopener noreferrer" className="underline">nyilvántartás megnyitása</a></>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {selectedProf?.introText && (
                  <div>
                    <p className="text-sm text-muted-foreground">Bemutatkozás:</p>
                    <p className="text-sm">{selectedProf.introText}</p>
                  </div>
                )}

                {selectedProf?.status === 'REJECTED' && selectedProf?.rejectionReason && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
                    <p className="text-xs font-medium text-destructive mb-1">Korábbi elutasítás indoka</p>
                    <p className="text-sm whitespace-pre-wrap">{selectedProf.rejectionReason}</p>
                  </div>
                )}
                {selectedProf?.resubmittedAt && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <RefreshCw className="h-3 w-3" /> A szolgáltató újraküldte a profilt jóváhagyásra (<SafeDate date={selectedProf.resubmittedAt} options={{ dateStyle: 'short', timeStyle: 'short' }} />)
                  </p>
                )}

                {/* Üzenetváltás a szolgáltatóval */}
                <div className="border-t pt-3">
                  <p className="text-sm font-medium flex items-center gap-1.5 mb-2"><MessageSquare className="h-4 w-4" /> Üzenetek a szolgáltatóval</p>
                  {(selectedProf?.validationMessages ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">Még nincs üzenet. Ha a szolgáltató vitatja az elutasítást vagy kérdése van, itt tud válaszolni neki.</p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {(selectedProf.validationMessages ?? []).map((m: any) => {
                        const isAdmin = m?.senderRole === 'ADMIN';
                        return (
                          <div key={m?.id} className={`rounded-md p-2 text-sm ${isAdmin ? 'bg-primary/10 ml-6' : 'bg-muted mr-6'}`}>
                            <p className="text-[11px] font-medium text-muted-foreground mb-0.5">{isAdmin ? 'Admin (Ön)' : 'Szolgáltató'} · <SafeDate date={m?.createdAt} options={{ dateStyle: 'short', timeStyle: 'short' }} /></p>
                            <p className="whitespace-pre-wrap">{m?.body}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="mt-2 space-y-2">
                    <Textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      rows={3}
                      maxLength={2000}
                      placeholder="Válasz a szolgáltatónak – pl. mit szükséges pótolnia, vagy válasz a kérdésére..."
                    />
                    <Button size="sm" onClick={sendAdminReply} disabled={sendingReply || replyText.trim().length < 3}>
                      <Send className="mr-1 h-3.5 w-3.5" /> {sendingReply ? 'Küldés...' : 'Válasz küldése'}
                    </Button>
                  </div>
                </div>

                {selectedProf?.id && <AdminReferral professionalId={selectedProf.id} />}

                <div className="flex gap-2 pt-2">
                  <Button onClick={() => handleValidation(selectedProf?.id, 'approve')}>
                    <CheckCircle className="mr-1 h-4 w-4" /> Jóváhagyás
                  </Button>
                  <Button variant="destructive" onClick={() => openReject(selectedProf)}>
                    <XCircle className="mr-1 h-4 w-4" /> Elutasítás
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Reject reason dialog */}
        <Dialog open={!!rejectTarget} onOpenChange={(o) => { if (!o) setRejectTarget(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">Regisztráció elutasítása</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Adja meg az elutasítás / kiegészítés indoklását. Ezt az üzenetet a szolgáltató e-mailben megkapja, hogy tudja, mit szükséges pótolnia vagy javítania.
              </p>
              <Textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={5}
                placeholder="Például: A megadott kamarai nyilvántartási szám nem ellenőrizhető. Kérjük, töltse fel az érvényes engedélyét..."
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={rejecting}>Mégsem</Button>
              <Button variant="destructive" onClick={confirmReject} disabled={rejecting}>
                {rejecting ? 'Elutasítás...' : 'Elutasítás és értesítés'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </FadeIn>
  );
}
