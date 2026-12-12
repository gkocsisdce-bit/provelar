'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { CATEGORY_MAP } from '@/lib/constants';

type Band = 'none' | 'few' | 'ok';
type Group = { categories: string[]; band: Band };

type Props = {
  categories: string[];
  remoteAccepted: string;
  geoScope: string;
  geoCounties: string[];
  geoCities: string;
  maxDistanceKm: string;
  officeLocation: string;
  /** Csak figyelmeztetés kell (a területi lépésnél); a végén a „rendben” állapotot is mutatjuk. */
  showOk?: boolean;
};

function whereText(p: Props): string {
  if (p.remoteAccepted === 'online' || p.geoScope === 'NATIONAL') return 'A megadott feltételekkel';
  if (p.geoScope === 'DISTANCE' && p.maxDistanceKm) return `A megadott ${p.maxDistanceKm} km-es körzetben`;
  if (p.geoScope === 'COUNTY') return 'A kiválasztott megyékben';
  if (p.geoScope === 'CITY') return 'A megadott településeken';
  return 'A megadott körzetben';
}

const groupLabel = (g: Group) => g.categories.map((c) => CATEGORY_MAP[c] ?? c).join(' + ');

/**
 * Élő jelzés beküldés előtt: ha a kérés a megadott körzetben kevés vagy egyetlen szakértőhöz sem jutna el,
 * figyelmeztet, és javasolja a körzet bővítését vagy az online együttműködést.
 */
export function MatchPreviewBox(props: Props) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { categories, remoteAccepted, geoScope, geoCounties, geoCities, maxDistanceKm, officeLocation } = props;

  // Távolságnál a kiindulópont nélkül nem számolható; addig nem mutatunk semmit.
  const computable =
    categories.length > 0 &&
    remoteAccepted !== '' &&
    !(remoteAccepted === 'in_person' && geoScope === 'DISTANCE' && (!maxDistanceKm || !officeLocation)) &&
    !(remoteAccepted === 'in_person' && geoScope === 'COUNTY' && geoCounties.length === 0) &&
    !(remoteAccepted === 'in_person' && geoScope === 'CITY' && !geoCities.trim());

  const key = JSON.stringify({ categories, remoteAccepted, geoScope, geoCounties, geoCities, maxDistanceKm, officeLocation });

  useEffect(() => {
    if (!computable) {
      setGroups(null);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch('/api/match-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: key,
        });
        if (r.ok) setGroups((await r.json()).groups);
      } catch {
        /* az előnézet nem kritikus */
      }
    }, 500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [key, computable]);

  if (!groups || !groups.length) return null;
  const where = whereText(props);
  const multi = groups.length > 1;
  const weak = groups.filter((g) => g.band !== 'ok');
  const remedy =
    remoteAccepted === 'online' || geoScope === 'NATIONAL'
      ? 'Kérését így is beküldheti; a szakértői hálózat folyamatosan bővül.'
      : 'Ha bővíti a körzetet, vagy az online együttműködést is elfogadja, több ajánlatot kaphat.';

  if (!weak.length) {
    if (!props.showOk) return null;
    return (
      <div className="flex gap-2 rounded border border-emerald-600/30 bg-emerald-50 p-3 text-sm text-emerald-900" role="status">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>{where} több szolgáltató is elérhető, kérése több szakértőhöz eljut.</p>
      </div>
    );
  }

  const none = weak.some((g) => g.band === 'none');
  return (
    <div
      className={`flex gap-2 rounded border p-3 text-sm ${none ? 'border-destructive/40 bg-destructive/5' : 'border-amber-500/40 bg-amber-50 text-amber-950'}`}
      role="status"
      aria-live="polite"
    >
      {none ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden /> : <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
      <div className="space-y-1">
        {weak.map((g) => (
          <p key={g.categories.join('+')}>
            {multi && <strong>{groupLabel(g)}: </strong>}
            {g.band === 'none'
              ? `${where} jelenleg nincs elérhető szolgáltató, így erre a kérésre most nem érkezne ajánlat.`
              : `${where} jelenleg kevés szolgáltató érhető el, ezért ajánlatok beérkezését nem tudjuk garantálni.`}
          </p>
        ))}
        <p>{remedy}</p>
        {none && <p className="text-muted-foreground">Ha így, változtatás nélkül küldi be, nagy valószínűséggel nem érkezik ajánlat a megadott határidőig.</p>}
      </div>
    </div>
  );
}
