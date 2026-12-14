'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CLIENT_SEGMENTS,
  INDUSTRIES,
  MAX_FOCUS,
  MAX_INDUSTRIES,
  TEAM_SIZES,
  focusOptionsFor,
  insuranceRequired,
  type ProfileExtras,
} from '@/lib/profile-options';

// Névtelen szakmai profil és szakmai felelősségbiztosítás – regisztráció és profilszerkesztő közös eleme.
// Az ügyfél ezeket a kapcsolatfelvétel előtt is látja (a kötvényszám kivételével), név nélkül.

function Chips({
  options,
  selected,
  max,
  onChange,
}: {
  options: string[];
  selected: string[];
  max: number;
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o);
        const disabled = !on && selected.length >= max;
        return (
          <button
            key={o}
            type="button"
            disabled={disabled}
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((x) => x !== o) : [...selected, o])}
            className={`rounded-sm border px-3 py-2 text-sm transition-colors ${
              on ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card hover:border-primary'
            } ${disabled ? 'opacity-40' : ''}`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function ProfessionalProfileFields({
  value,
  onChange,
  categories,
}: {
  value: ProfileExtras;
  onChange: (v: ProfileExtras) => void;
  categories: string[];
}) {
  const set = (patch: Partial<ProfileExtras>) => onChange({ ...value, ...patch });
  const required = insuranceRequired(categories);
  const showInsurance = required || value.hasInsurance;
  const focusOptions = focusOptionsFor(categories);

  return (
    <div className="space-y-6">
      <p className="rounded border bg-muted/40 p-3 text-sm text-muted-foreground">
        Az ügyfél ezeket az adatokat a neve és elérhetősége nélkül, az ajánlata mellett látja – ez alapján dönti el, kivel lép kapcsolatba.
        Minél pontosabb, annál könnyebb Önt választani. Kis szakmai közegben a részletes leírásból kikövetkeztethető lehet a kiléte; hogy mit ad meg, az az Ön döntése.
      </p>

      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        <div>
          <Label htmlFor="years">Hány éve dolgozik a szakmában? *</Label>
          <Input
            id="years"
            inputMode="numeric"
            value={value.yearsInPractice}
            onChange={(e) => set({ yearsInPractice: e.target.value.replace(/\D/g, '').slice(0, 2) })}
            placeholder="pl. 12"
          />
        </div>
        <div>
          <Label>Csapat mérete *</Label>
          <Select value={value.teamSize} onValueChange={(v) => set({ teamSize: v })}>
            <SelectTrigger><SelectValue placeholder="Válasszon…" /></SelectTrigger>
            <SelectContent>
              {TEAM_SIZES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Fókuszterületek * <span className="font-normal text-muted-foreground">(legfeljebb {MAX_FOCUS})</span></Label>
        {focusOptions.length > 0 ? (
          <Chips options={focusOptions} selected={value.focusAreas} max={MAX_FOCUS} onChange={(v) => set({ focusAreas: v })} />
        ) : (
          <p className="text-sm text-muted-foreground">Előbb válassza ki a szakterületeit.</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>Jellemző ügyfélkör *</Label>
        <p className="text-xs text-muted-foreground">
          Csak a bejelölt ügyfélkörből kap megkeresést, ha az ügyfél adataiból ez egyértelmű. Például ha a mikrovállalkozásokat nem jelöli be,
          egyéni vállalkozói és kis cégek kéréseit nem kapja meg.
        </p>
        <div className="grid grid-cols-1 gap-1 min-[420px]:grid-cols-2">
          {CLIENT_SEGMENTS.map((c) => (
            <div key={c.value} className="flex items-center gap-2">
              <Checkbox
                id={`seg-${c.value}`}
                checked={value.clientSegments.includes(c.value)}
                onCheckedChange={(on) =>
                  set({ clientSegments: on ? [...value.clientSegments, c.value] : value.clientSegments.filter((x) => x !== c.value) })
                }
              />
              <Label htmlFor={`seg-${c.value}`} className="font-normal">{c.label}</Label>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Iparágak, ahol sokat dolgozik <span className="font-normal text-muted-foreground">(nem kötelező, legfeljebb {MAX_INDUSTRIES})</span></Label>
        <Chips options={INDUSTRIES} selected={value.industries} max={MAX_INDUSTRIES} onChange={(v) => set({ industries: v })} />
      </div>

      <div>
        <Label htmlFor="intro">Rövid bemutatkozás</Label>
        <Textarea
          id="intro"
          rows={4}
          maxLength={1200}
          value={value.introText}
          onChange={(e) => set({ introText: e.target.value })}
          placeholder="Szakmai háttér, erősségek, jellemző megbízások…"
        />
        <p className="mt-1 text-xs text-muted-foreground">
          A kapcsolatfelvétel előtt is látszik, ezért elérhetőséget (e-mail, telefon, webcím) nem tartalmazhat. Ha névtelen akar maradni, a nevét se írja bele.
        </p>
      </div>

      <div className="space-y-3 rounded border p-4">
        <p className="font-semibold">Szakmai felelősségbiztosítás {required && '*'}</p>
        {required ? (
          <p className="text-sm text-muted-foreground">A könyvvizsgálói és az ügyvédi tevékenységhez jogszabály írja elő, ezért kötelező megadni.</p>
        ) : (
          <div className="flex items-center gap-2">
            <Checkbox id="has-ins" checked={value.hasInsurance} onCheckedChange={(on) => set({ hasInsurance: !!on })} />
            <Label htmlFor="has-ins" className="font-normal">Van szakmai felelősségbiztosításom</Label>
          </div>
        )}
        {showInsurance && (
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
            <div>
              <Label htmlFor="insurer">Biztosító *</Label>
              <Input id="insurer" value={value.insurer} onChange={(e) => set({ insurer: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="policy">Kötvényszám *</Label>
              <Input id="policy" value={value.policyNumber} onChange={(e) => set({ policyNumber: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="per">Összeghatár káreseményenként (Ft) *</Label>
              <Input id="per" inputMode="numeric" value={value.coveragePerClaim} onChange={(e) => set({ coveragePerClaim: e.target.value.replace(/\D/g, '') })} placeholder="pl. 50000000" />
            </div>
            <div>
              <Label htmlFor="ann">Összeghatár évente (Ft) *</Label>
              <Input id="ann" inputMode="numeric" value={value.coverageAnnual} onChange={(e) => set({ coverageAnnual: e.target.value.replace(/\D/g, '') })} placeholder="pl. 100000000" />
            </div>
            <div>
              <Label htmlFor="exp">Lejárat *</Label>
              <Input id="exp" type="date" value={value.insuranceExpiry} onChange={(e) => set({ insuranceExpiry: e.target.value })} />
            </div>
            <p className="text-xs text-muted-foreground min-[420px]:col-span-2">
              Az ügyfél csak azt látja, hogy van biztosítása és mekkora összeghatárral; a kötvényszámot nem. A lejárat előtt emlékeztetőt küldünk.
              {required && ' Lejárt kötvénnyel könyvvizsgálói és ügyvédi igényre nem adható ajánlat.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
