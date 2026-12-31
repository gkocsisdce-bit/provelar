'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Copy, Download, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORY_MAP } from '@/lib/constants';
import { TARGET_GROUP_LABEL, type LaunchTargets, type TargetGroup, type CountyTargetStatus } from '@/lib/launch-targets';

type RegionRow = {
  region: string;
  label: string;
  counties: string[];
  open: boolean;
  partlyOpen: boolean;
  openedAt: string | null;
  local: number;
  nationalOnly: number;
  byCat: Record<string, number>;
  waiting: number;
  target: CountyTargetStatus;
  /** Nyitott régióban a zárt szakterületek; zárt régióban ami megnyitáskor zárva maradna. */
  closedCats: string[];
};
type Snapshot = {
  allOpen: boolean;
  regions: RegionRow[];
  inviteUrl: string;
  targets: LaunchTargets;
  founderSlots: number;
  waitlist: { email: string; role?: string; county: string; categories: string[]; createdAt: string; notifiedAt: string | null }[];
};

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleString('hu-HU', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

const CAT_SHORT: Record<string, string> = { ACCOUNTANT: 'Könyvelő', TAX_ADVISOR: 'Adó', AUDITOR: 'Könyvvizsg.', LAWYER: 'Ügyvéd' };

function LevelBadge({ t }: { t: CountyTargetStatus }) {
  if (t.level === 'goal') return <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Cél elérve</Badge>;
  if (t.level === 'min') return <Badge className="bg-amber-500 text-white hover:bg-amber-500">Nyitható (minimum megvan)</Badge>;
  return (
    <div>
      <Badge variant="secondary">Minimum alatt</Badge>
      <div className="mt-0.5 text-xs text-muted-foreground">Hiányzik: {t.missingForMin.join(', ')}</div>
    </div>
  );
}

function TargetsEditor({ targets, busy, onSave }: { targets: LaunchTargets; busy: boolean; onSave: (t: LaunchTargets) => void }) {
  const [draft, setDraft] = useState<LaunchTargets>(targets);
  useEffect(() => setDraft(targets), [targets]);
  const set = (g: TargetGroup, k: 'min' | 'goal', i: number, v: string) => {
    const n = Math.max(0, Math.min(999, parseInt(v || '0', 10) || 0));
    setDraft((d) => ({ ...d, [g]: { ...d[g], [k]: d[g][k].map((x, j) => (j === i ? n : x)) } }));
  };
  const groups = Object.keys(draft) as TargetGroup[];
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Regionális nyitási minimum és cél (alapítói helyek)</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          Szakterületenként: könyvelő, adótanácsadó, könyvvizsgáló, ügyvéd. A minimumtól nyitható a régió (mind a megyéje együtt); a cél
          egyben az alapítói helyek száma, és utána ugyanennyi korai csatlakozói hely következik. A könyvelőknél a minimum harmada
          betölthető online, országosan dolgozó könyvelővel. Alapítói helyek összesen: {Object.values(draft).reduce((s, r) => s + r.goal.reduce((a, b) => a + b, 0), 0)}.
        </p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Régió</TableHead>
                <TableHead>Nyitási minimum</TableHead>
                <TableHead>Cél (alapítói helyek)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((g) => (
                <TableRow key={g}>
                  <TableCell className="whitespace-nowrap font-medium">{TARGET_GROUP_LABEL[g]}</TableCell>
                  {(['min', 'goal'] as const).map((k) => (
                    <TableCell key={k}>
                      <div className="flex gap-1">
                        {draft[g][k].map((v, i) => (
                          <Input key={i} type="number" min={0} max={999} value={v} onChange={(e: any) => set(g, k, i, e.target.value)}
                            className="h-8 w-16 px-2 tabular-nums" aria-label={`${TARGET_GROUP_LABEL[g]} – ${k === 'min' ? 'minimum' : 'cél'} – ${Object.values(CAT_SHORT)[i]}`} />
                        ))}
                      </div>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Button size="sm" disabled={busy} onClick={() => onSave(draft)}>Mentés</Button>
      </CardContent>
    </Card>
  );
}

type Pending = { action: 'open' | 'openAll' | 'close'; region: string | null } | { action: 'cat'; region: string; category: string; open: boolean } | null;

const CAT_LOWER: Record<string, string> = { ACCOUNTANT: 'könyvelő', TAX_ADVISOR: 'adótanácsadó', AUDITOR: 'könyvvizsgáló', LAWYER: 'ügyvéd' };

function LawyerSubAreasNotice() {
  const [info, setInfo] = useState<{ notSet: number; toNotify: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => fetch('/api/admin/lawyer-subareas').then((r) => r.json()).then(setInfo).catch(() => {});
  useEffect(() => { load(); }, []);
  if (!info) return null;
  const send = async () => {
    if (!window.confirm(`Levelet küldünk ${info.toNotify} ügyvédnek. Mehet?`)) return;
    setBusy(true);
    const r = await fetch('/api/admin/lawyer-subareas', { method: 'POST' }).then((x) => x.json()).catch(() => null);
    setBusy(false);
    if (r?.sent != null) toast.success(`${r.sent} levél elküldve.`); else toast.error('Nem sikerült elküldeni.');
    load();
  };
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
        <div>
          <div className="font-semibold">Ügyvédek vállalt ügytípusai</div>
          <div className="text-muted-foreground">
            {info.notSet} jóváhagyott ügyvéd még nem állította be (ők minden ügyvédi kérést megkapnak). Értesítésre vár: {info.toNotify}.
          </div>
        </div>
        <Button size="sm" variant="outline" disabled={busy || info.toNotify === 0} onClick={send}>Értesítés küldése</Button>
      </CardContent>
    </Card>
  );
}

export function AdminLaunch() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await fetch('/api/admin/launch', { cache: 'no-store' });
    if (r.ok) setData(await r.json());
    else toast.error('Az indulási adatok nem tölthetők be.');
  };
  useEffect(() => {
    load();
  }, []);

  const run = async (body: any) => {
    setBusy(true);
    try {
      const r = await fetch('/api/admin/launch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) toast.error(d?.error || 'Hiba');
      else {
        setData(d);
        toast.success(d.message);
      }
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  if (!data) return <p className="p-6 text-center text-sm text-muted-foreground">Betöltés…</p>;

  const openCount = data.regions.filter((c) => c.open).length;
  const waitingTotal = data.regions.reduce((s, c) => s + c.waiting, 0);
  const pendingRows = pending ? data.regions.filter((c) => pending.action === 'openAll' || c.region === pending.region) : [];
  const pendingWaiting = pendingRows.filter((c) => !c.open).reduce((s, c) => s + c.waiting, 0);
  const pendingLabel = pendingRows[0]?.label ?? '';

  // Szakterületenként külön meghívó link (Gábor, 2026-12-15): az űrlap az adott szakterülettel előre bejelölve nyílik.
  const inviteLinks = [
    { label: 'Könyvelő', slug: 'konyvelo' },
    { label: 'Adótanácsadó', slug: 'adotanacsado' },
    { label: 'Könyvvizsgáló', slug: 'konyvvizsgalo' },
    { label: 'Ügyvéd', slug: 'ugyved' },
  ].map((x) => ({ ...x, url: `${data.inviteUrl}${data.inviteUrl.includes('?') ? '&' : '?'}szakterulet=${x.slug}` }));

  const copyInvite = async (url: string, label: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`A meghívó link (${label.toLowerCase()}) a vágólapra került.`);
    } catch {
      toast.error('Nem sikerült másolni; jelölje ki és másolja kézzel.');
    }
  };

  const downloadCsv = () => {
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ['E-mail', 'Ki', 'Megye', 'Szakterületek', 'Feliratkozott', 'Értesítve'],
      ...data.waitlist.map((w) => [w.email, w.role === 'szakember' ? 'szakember' : 'ügyfél', w.county, w.categories.map((c) => CATEGORY_MAP[c] ?? c).join(', '), fmt(w.createdAt), fmt(w.notifiedAt)]),
    ];
    const csv = '﻿' + rows.map((r) => r.map(esc).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `provelar-feliratkozok-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <LawyerSubAreasNotice />
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-sm">
            <div className="font-semibold">
              {data.allOpen ? 'Az ajánlatkérés az egész országban nyitva van.' : `Nyitott régiók: ${openCount} / ${data.regions.length}`}
            </div>
            <div className="text-muted-foreground">
              Minimum megvan: {data.regions.filter((c) => c.target.level !== 'below').length} régió · Cél elérve: {data.regions.filter((c) => c.target.level === 'goal').length} régió · Alapítói helyek: {data.founderSlots} · Értesítésre váró feliratkozók: {waitingTotal}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={load} aria-label="Frissítés"><RefreshCw className="h-4 w-4" /></Button>
            {!data.allOpen && (
              <Button size="sm" onClick={() => setPending({ action: 'openAll', region: null })}>
                Országos megnyitás
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Régió</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Regionális</TableHead>
                  <TableHead className="whitespace-nowrap">Szakterületenként (van / minimum / cél)</TableHead>
                  <TableHead className="whitespace-nowrap">Küszöb</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Csak országos</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Váró ügyfelek</TableHead>
                  <TableHead>Állapot</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.regions.map((c) => (
                  <TableRow key={c.region}>
                    <TableCell className="font-medium">
                      <div className="whitespace-nowrap">{c.label}</div>
                      {c.counties.length > 1 && <div className="max-w-[220px] text-[11px] font-normal text-muted-foreground">{c.counties.join(', ')}</div>}
                    </TableCell>
                    <TableCell className="text-right font-medium">{c.local}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs tabular-nums">
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                        {c.target.cats.map((x) => {
                          const closed = c.closedCats.includes(x.cat);
                          return (
                            <span key={x.cat} className={x.count >= x.goal ? 'text-emerald-700' : x.count >= x.min ? 'text-amber-700' : 'text-destructive'}>
                              {c.open ? (
                                <button
                                  type="button"
                                  onClick={() => setPending({ action: 'cat', region: c.region, category: x.cat, open: closed })}
                                  className={`mr-1 rounded border px-1 text-[10px] font-semibold ${closed ? 'border-muted-foreground/40 text-muted-foreground' : 'border-emerald-600 text-emerald-700'}`}
                                  title={closed ? 'Zárva – kattintson a megnyitáshoz' : 'Nyitva – kattintson a lezáráshoz'}
                                >
                                  {closed ? 'zárva' : 'nyitva'}
                                </button>
                              ) : null}
                              {CAT_SHORT[x.cat]}: <strong>{x.count}</strong> / {x.min} / {x.goal}
                            </span>
                          );
                        })}
                      </div>
                      {!c.open && c.closedCats.length > 0 && c.closedCats.length < 4 && (
                        <div className="mt-1 text-[11px] text-muted-foreground">Megnyitáskor zárva marad: {c.closedCats.map((k) => CAT_LOWER[k]).join(', ')}</div>
                      )}
                    </TableCell>
                    <TableCell className="min-w-[220px] max-w-[280px]"><LevelBadge t={c.target} /></TableCell>
                    <TableCell className="text-right text-muted-foreground">{c.nationalOnly}</TableCell>
                    <TableCell className="text-right">{c.waiting}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {c.open ? (
                        <div><Badge>Nyitva</Badge><div className="text-xs text-muted-foreground mt-0.5">{fmt(c.openedAt)}</div></div>
                      ) : (
                        <Badge variant="secondary">{c.partlyOpen ? 'Részben nyitva' : 'Zárva'}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {c.open ? (
                        <Button size="sm" variant="ghost" onClick={() => setPending({ action: 'close', region: c.region })}>Visszazárás</Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => setPending({ action: 'open', region: c.region })}>Megnyitás</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Regionális: jóváhagyott szolgáltató, akinek a székhelye a régióban van – ők kapják meg a személyes, távolság szerinti
        kéréseket is. Csak országos: országos (online) működésű, de más régióbeli székhelyű szolgáltató; ő az online kéréseket kapja meg.
        A küszöbbe a régió szolgáltatói számítanak; könyvelőnél a megengedett számig a csak országos (online) könyvelők is.
        A régió minden megyéje együtt nyílik; ha az ügyfél megyéjében nincs személyes szolgáltató, beküldés előtt választhat: a régióból vagy országosan kér ajánlatot.
        Színek: piros = minimum alatt, sárga = minimum megvan, zöld = cél elérve.
      </p>

      <TargetsEditor targets={data.targets} busy={busy} onSave={(t) => run({ action: 'setTargets', targets: t })} />

      <Card>
        <CardHeader><CardTitle className="text-base">Meghívó linkek</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Ezekkel a linkekkel zárt régióból is lehet ajánlatot kérni (például saját ügyfelek, ismerősök kontrollált teszteléséhez), és az űrlap a
            választott szakterülettel előre bejelölve nyílik. Ne tegye ki őket nyilvánosan; ha kikerültek, készítsen újat – ekkor mind a négy régi megszűnik.
          </p>
          <div className="space-y-2">
            {inviteLinks.map((l) => (
              <div key={l.slug} className="flex flex-wrap items-center gap-2">
                <span className="w-28 shrink-0 font-medium">{l.label}</span>
                <Input readOnly value={l.url} className="min-w-[240px] flex-1 font-mono text-xs" onFocus={(e: any) => e.target.select()} aria-label={`Meghívó link: ${l.label}`} />
                <Button size="sm" variant="outline" onClick={() => copyInvite(l.url, l.label)}><Copy className="mr-1 h-4 w-4" />Másolás</Button>
              </div>
            ))}
          </div>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => run({ action: 'regenerateInvite' })}>Új linkek</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base">Feliratkozók ({data.waitlist.length})</CardTitle>
          <Button size="sm" variant="outline" onClick={downloadCsv} disabled={!data.waitlist.length}><Download className="mr-1 h-4 w-4" />Excel (CSV)</Button>
        </CardHeader>
        <CardContent className="p-0">
          {data.waitlist.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Még nincs feliratkozó.</p>
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Ki</TableHead>
                    <TableHead>Megye</TableHead>
                    <TableHead>Szakterületek</TableHead>
                    <TableHead className="whitespace-nowrap">Feliratkozott</TableHead>
                    <TableHead className="whitespace-nowrap">Értesítve</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.waitlist.map((w) => (
                    <TableRow key={w.email}>
                      <TableCell className="whitespace-nowrap">{w.email}</TableCell>
                      <TableCell className="whitespace-nowrap">{w.role === 'szakember' ? 'szakember' : 'ügyfél'}</TableCell>
                      <TableCell className="whitespace-nowrap">{w.county}</TableCell>
                      <TableCell>{w.categories.map((c) => CATEGORY_MAP[c] ?? c).join(', ') || '–'}</TableCell>
                      <TableCell className="whitespace-nowrap">{fmt(w.createdAt)}</TableCell>
                      <TableCell className="whitespace-nowrap">{w.notifiedAt ? fmt(w.notifiedAt) : <span className="text-muted-foreground">még nem</span>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pending?.action === 'cat'
                ? `${pending.open ? 'Megnyitás' : 'Lezárás'}: ${pendingLabel} – ${CAT_LOWER[pending.category]}`
                : pending?.action === 'close' ? `Visszazárás: ${pendingLabel}` : pending?.action === 'openAll' ? 'Országos megnyitás' : `Megnyitás: ${pendingLabel}`}
            </DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm">
                {pending?.action === 'cat' ? (
                  pending.open ? (
                    <>
                      <p>Ebben a régióban mostantól {CAT_LOWER[pending.category]} szakterületre is lehet személyesen ajánlatot kérni.</p>
                      <p>Értesítést kapnak az itt feliratkozottak, akik ezt a szakterületet jelölték, és az érintett jóváhagyott szolgáltatók. A levelek nem vonhatók vissza.</p>
                    </>
                  ) : (
                    <p>Ebben a régióban az új ügyfelek erre a szakterületre ismét csak feliratkozhatnak (online kérés akkor mehet, ha máshol nyitva van). A már feladott kérések futnak tovább. Értesítést nem küldünk.</p>
                  )
                ) : pending?.action === 'close' ? (
                  <p>Az új ügyfelek itt ismét csak feliratkozhatnak. A már feladott kérések futnak tovább. Értesítést nem küldünk.</p>
                ) : (
                  <>
                    <p>
                      Az ügyfelek {pending?.action === 'openAll' ? 'az összes még zárt régióban, minden szakterületen' : 'a régió minden megyéjében'} azonnal kérhetnek ajánlatot.
                    </p>
                    {pending?.action === 'open' && pendingRows[0]?.closedCats.length > 0 && (
                      <p>
                        Zárva marad (minimum alatt): <strong>{pendingRows[0].closedCats.map((k) => CAT_LOWER[k]).join(', ')}</strong>. Ezeket később a táblázatban
                        egyenként megnyithatja.
                      </p>
                    )}
                    <p>
                      Értesítést kap: <strong>{pendingWaiting} feliratkozó</strong>, valamint minden jóváhagyott szolgáltató, akinek a működési
                      területét érinti a megnyitás. A levelek a következő percekben mennek ki.
                    </p>
                    <p>A levelek nem vonhatók vissza.</p>
                  </>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPending(null)}>Mégse</Button>
            <Button
              disabled={busy}
              onClick={() =>
                pending &&
                run(pending.action === 'cat'
                  ? { action: 'setCategory', region: pending.region, category: pending.category, open: pending.open }
                  : { action: pending.action, region: pending.region })
              }
            >
              {pending?.action === 'close' || (pending?.action === 'cat' && !pending.open) ? 'Lezárás' : 'Megnyitás és értesítés'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
