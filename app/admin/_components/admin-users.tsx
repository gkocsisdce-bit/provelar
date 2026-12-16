'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, RefreshCw, Search } from 'lucide-react';
import { CATEGORY_MAP } from '@/lib/constants';
import { effectiveSubscriptionStatus } from '@/lib/subscription';

type AdminUser = {
  id: string;
  name: string;
  companyName: string | null;
  email: string;
  phone: string | null;
  role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
  status: string;
  emailVerified: boolean;
  professionalStatus: string | null;
  categories: string[];
  subscription: { status: string; endDate: string; trialEnd: string | null; graceEndDate: string | null; trialMonths: number | null; trialStartedAt: string | null } | null;
  isFounder: boolean;
  referralMonths: number;
  invites?: { sent: number; opened: number; opens: number; registered: number; approved: number } | null;
  referred: boolean;
  founderCounty: string | null;
  requestCount: number;
  createdAt: string;
  lastSeenAt: string | null;
};

const ROLE_LABEL: Record<string, string> = { CLIENT: 'Ügyfél', PROFESSIONAL: 'Szolgáltató', ADMIN: 'Admin' };
const PRO_STATUS_LABEL: Record<string, string> = {
  PENDING_EMAIL: 'E-mail megerősítésre vár',
  PENDING_VALIDATION: 'Jóváhagyásra vár',
  VALIDATED: 'Jóváhagyva',
  REJECTED: 'Elutasítva',
  SUSPENDED: 'Felfüggesztve',
};

const fmtDate = (d: string | null, withTime = false) =>
  d
    ? new Date(d).toLocaleString('hu-HU', {
        timeZone: 'Europe/Budapest',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    : '';

// Regisztráció pontos ideje (másodpercre): az alapítói sorrend és a korai támogatók későbbi elismerése ezen múlik.
const fmtExact = (d: string | null) =>
  d ? new Date(d).toLocaleString('hu-HU', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';

// Előfizetés: aktívnál meddig érvényes, lejártnál mikor járt le.
function subInfo(u: AdminUser): { label: string; active: boolean; line: string } | null {
  const sub = u.subscription;
  if (!sub) return null;
  const eff = effectiveSubscriptionStatus(sub) ?? sub.status;
  const end = sub.status === 'TRIAL' ? sub.trialEnd ?? sub.endDate : sub.endDate;
  const future = (d: string | null) => !!d && new Date(d).getTime() > Date.now();
  if (eff === 'TRIAL' && !sub.trialStartedAt && !sub.trialEnd)
    return { label: 'Ingyenes időszak', active: true, line: `még nem indult (${sub.trialMonths ?? 1} hó, az első megkereséssel indul)` };
  if (eff === 'TRIAL') return { label: 'Ingyenes időszak', active: true, line: `eddig: ${fmtDate(end)}` };
  if (eff === 'ACTIVE') return { label: 'Aktív', active: true, line: `eddig: ${fmtDate(end)}` };
  if (eff === 'GRACE')
    return { label: 'Türelmi idő', active: true, line: `lejárt: ${fmtDate(end)}, hosszabbítható: ${fmtDate(sub.graceEndDate)}-ig` };
  if (eff === 'CANCELLED')
    return { label: 'Lemondva', active: false, line: future(end) ? `eddig érvényes: ${fmtDate(end)}` : `lejárt: ${fmtDate(end)}` };
  return { label: 'Lejárt', active: false, line: `lejárt: ${fmtDate(end)}` };
}

function subscriptionText(u: AdminUser): string {
  if (u.role !== 'PROFESSIONAL') return '–';
  const i = subInfo(u);
  return i ? `${i.label} (${i.line})` : 'Nincs';
}

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState<'ALL' | 'CLIENT' | 'PROFESSIONAL' | 'ADMIN'>('ALL');

  const load = async () => {
    setError('');
    try {
      const res = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Hiba');
      setUsers(data.users);
    } catch (e: any) {
      setError(e?.message || 'A lista nem tölthető be.');
    }
  };
  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      if (role !== 'ALL' && u.role !== role) return false;
      if (!term) return true;
      return [u.name, u.companyName, u.email, u.phone, ...u.categories.map((c) => CATEGORY_MAP[c] ?? c)]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [users, q, role]);

  const counts = useMemo(() => {
    const c = { ALL: 0, CLIENT: 0, PROFESSIONAL: 0, ADMIN: 0 } as Record<string, number>;
    (users ?? []).forEach((u) => {
      c.ALL++;
      c[u.role]++;
    });
    return c;
  }, [users]);

  const downloadCsv = () => {
    const head = ['Név', 'Cégnév', 'Típus', 'E-mail', 'Telefon', 'E-mail megerősítve', 'Szolgáltatói állapot', 'Előfizetés', 'Szakterületek', 'Alapító', 'Ajánlásért jóváírt hónap', 'Ajánlással érkezett', 'Meghívó (küldve/megnyitás/regisztrált/jóváhagyva)', 'Igények száma', 'Regisztráció', 'Legutóbb itt járt'];
    const rows = filtered.map((u) => [
      u.name,
      u.companyName ?? '',
      ROLE_LABEL[u.role] ?? u.role,
      u.email,
      u.phone ?? '',
      u.emailVerified ? 'igen' : 'nem',
      u.professionalStatus ? PRO_STATUS_LABEL[u.professionalStatus] ?? u.professionalStatus : '',
      subscriptionText(u),
      u.categories.map((c) => CATEGORY_MAP[c] ?? c).join(', '),
      u.isFounder ? `igen (${u.founderCounty ?? ''})` : '',
      u.role === 'PROFESSIONAL' ? String(u.referralMonths) : '',
      u.referred ? 'igen' : '',
      u.invites ? `${u.invites.sent}/${u.invites.opens}/${u.invites.registered}/${u.invites.approved}` : '',
      String(u.requestCount),
      fmtExact(u.createdAt),
      fmtDate(u.lastSeenAt, true),
    ]);
    // Pontosvesszős, BOM-os CSV: a magyar Excel így ékezethelyesen, oszlopokra bontva nyitja meg.
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = '﻿' + [head, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `provelar-felhasznalok-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e: any) => setQ(e.target.value)} placeholder="Keresés: név, cég, e-mail, szakterület" className="pl-9" aria-label="Keresés a felhasználók között" />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Szűrés típus szerint">
          {(['ALL', 'CLIENT', 'PROFESSIONAL', 'ADMIN'] as const).map((r) => (
            <Button key={r} size="sm" variant={role === r ? 'default' : 'outline'} onClick={() => setRole(r)} aria-pressed={role === r}>
              {r === 'ALL' ? 'Mind' : ROLE_LABEL[r]} ({counts[r] ?? 0})
            </Button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={load} aria-label="Lista frissítése">
          <RefreshCw className="h-4 w-4" />
        </Button>
        <Button size="sm" variant="outline" onClick={downloadCsv} disabled={!filtered.length}>
          <Download className="mr-1 h-4 w-4" /> Excel (CSV)
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Card>
        <CardContent className="p-0">
          {users === null && !error ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Betöltés…</p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Nincs találat.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Név / cégnév</TableHead>
                    <TableHead>Típus</TableHead>
                    <TableHead>Előfizetés</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Szakterületek</TableHead>
                    <TableHead className="whitespace-nowrap">Regisztráció</TableHead>
                    <TableHead className="whitespace-nowrap">Legutóbb itt járt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="min-w-[160px]">
                        <div className="font-medium">{u.companyName || u.name}</div>
                        {u.companyName && <div className="text-xs text-muted-foreground">{u.name}</div>}
                        {u.isFounder && <Badge className="mt-0.5 bg-gold font-normal text-gold-foreground hover:bg-gold">Alapító{u.founderCounty ? ` · ${u.founderCounty}` : ''}</Badge>}
                        {u.referralMonths > 0 && <div className="text-xs text-muted-foreground">Ajánlásért: +{u.referralMonths} hó</div>}
                        {u.invites && (u.invites.sent > 0 || u.invites.opens > 0 || u.invites.registered > 0) && (
                          <div className="text-xs text-muted-foreground">
                            Meghívó: {u.invites.sent} küldve · {u.invites.opens} megnyitás · {u.invites.registered} regisztrált · {u.invites.approved} jóváhagyva
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div>{ROLE_LABEL[u.role] ?? u.role}</div>
                        {u.professionalStatus && u.professionalStatus !== 'VALIDATED' && (
                          <div className="text-xs text-muted-foreground">{PRO_STATUS_LABEL[u.professionalStatus] ?? u.professionalStatus}</div>
                        )}
                        {!u.emailVerified && u.role !== 'ADMIN' && <div className="text-xs text-amber-700">E-mail nincs megerősítve</div>}
                      </TableCell>
                      <TableCell className="min-w-[160px]">
                        {u.role !== 'PROFESSIONAL' ? (
                          <span className="text-muted-foreground">–</span>
                        ) : (
                          (() => {
                            const i = subInfo(u);
                            return i ? (
                              <div>
                                <Badge variant={i.active ? 'default' : 'secondary'} className="font-normal">{i.label}</Badge>
                                <div className="mt-0.5 text-xs text-muted-foreground">{i.line}</div>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Nincs</span>
                            );
                          })()
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <a href={`mailto:${u.email}`} className="hover:underline">{u.email}</a>
                      </TableCell>
                      <TableCell className="min-w-[140px]">
                        {u.categories.length ? u.categories.map((c) => CATEGORY_MAP[c] ?? c).join(', ') : <span className="text-muted-foreground">–</span>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">{fmtExact(u.createdAt)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {u.lastSeenAt ? fmtDate(u.lastSeenAt, true) : <span className="text-muted-foreground">még nem</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        A „Legutóbb itt járt” a belépést és a belépett állapotban megnyitott oldalakat figyeli (legfeljebb 10 perces pontossággal).
        Az e funkció bevezetése előtti látogatások nem szerepelnek.
      </p>
    </div>
  );
}
