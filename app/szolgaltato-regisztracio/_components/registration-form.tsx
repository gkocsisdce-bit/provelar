'use client';
import { readStoredSource } from '@/lib/traffic-source';
import { FOUNDER_PRICE_YEARS } from '@/lib/pricing';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { credentialsSignIn } from '@/lib/client-signin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { FadeIn } from '@/components/ui/animate';
import { ChevronLeft, ChevronRight, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { NewPasswordFields } from '@/components/password-fields';
import { passwordOk } from '@/lib/password-policy';
import { CATEGORIES, CATEGORY_MAP, LICENSE_TYPES, getUncoveredCategories } from '@/lib/constants';
import POSTAL_CODES from '@/lib/hu-postal-codes.json';
import { CityAutocomplete, isValidCity } from '@/components/city-autocomplete';
import { ProviderReachFields } from '@/components/provider-reach-fields';
import { LanguagePreferences } from '@/components/language-preferences';
import { ProfessionalProfileFields } from '@/components/professional-profile-fields';
import { countyLabel } from '@/lib/county-label';
import { EMPTY_EXTRAS, profileExtrasError, type ProfileExtras } from '@/lib/profile-options';


const LOGO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const LOGO_MIN_PX = 400; // minimum szélesség és magasság

// Névelő számnév előtt: „az 5”, de „a 3”, „a 15”.
const article = (n: number) => (/^(1|5\d?|5\d\d)$/.test(String(n)) ? 'az' : 'a');

const CAT_SINGULAR: Record<string, string> = { ACCOUNTANT: 'könyvelő', TAX_ADVISOR: 'adószakember', AUDITOR: 'könyvvizsgáló', LAWYER: 'ügyvéd' };

// Alapítói helyek: általános magyarázat és a székhely megyéjére, a kiválasztott szakterületekre szabott sorok.
function FounderSlotsInfo({
  city,
  categories,
  data,
  onData,
}: {
  city: string;
  categories: string[];
  data: { county: string | null; regionLabel?: string | null; slots: { cat: string; goal: number; remaining: number; earlyRemaining?: number }[] } | null;
  onData: (d: { county: string | null; regionLabel?: string | null; slots: { cat: string; goal: number; remaining: number; earlyRemaining?: number }[] } | null) => void;
}) {
  const key = `${city}|${[...categories].sort().join(',')}`;
  useEffect(() => {
    if (!city || !categories.length) return onData(null);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/founder-slots?city=${encodeURIComponent(city)}&cats=${categories.join(',')}`);
        if (r.ok) onData(await r.json());
      } catch {
        /* nem kritikus */
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const place = data?.regionLabel ?? (data?.county ? countyLabel(data.county) : null);
  return (
    <div className="rounded-lg border border-gold/50 bg-gold/10 p-3 text-sm">
      <p>
        <strong>Alapítói kedvezmény:</strong> országosan 152 alapítói hely van, régiónként (Budapest, Pest megye, Nyugat, Dél, Kelet) és
        szakterületenként elosztva; a székhely régiója számít. Az alapítók 3 hónapig, a többiek 1 hónapig használják díj nélkül a portált (ez az időszak csak az első
        ajánlatkéréssel indul), és az alapítók ezután {FOUNDER_PRICE_YEARS} évig kedvezményes alapítói díjat fizetnek. Az alapítók után
        ugyanennyi korai csatlakozó az első díjköteles hónaptól 6 hónapig szintén alapítói díjat fizet.
      </p>
      {place && data?.slots.length ? (
        <ul className="mt-2 space-y-1">
          {data.slots.map((s) => (
            <li key={s.cat}>
              {place}, {CAT_SINGULAR[s.cat]}:{' '}
              {s.remaining > 0 ? (
                <strong>az első {s.goal} {CAT_SINGULAR[s.cat]} alapító, még {s.remaining} hely szabad.</strong>
              ) : (
                (s.earlyRemaining ?? 0) > 0 ? (
                  <>{article(s.goal)} {s.goal} alapítói hely már elkelt, de <strong>még {s.earlyRemaining} korai csatlakozói hely szabad</strong>: 1 hónap díjmentes időszak, utána 6 hónapig alapítói díj.</>
                ) : (
                  <>Az alapítói és a korai csatlakozói helyek elkeltek. Önnek 1 hónap díjmentes használatot biztosítunk, amely csak az első ajánlatkéréssel indul.</>
                )
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ProfessionalRegistrationForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const totalSteps = 6;
  // Névtelen szakmai profil és felelősségbiztosítás (4. lépés).
  const [extras, setExtras] = useState<ProfileExtras>(EMPTY_EXTRAS);
  const [passwordConfirm, setPasswordConfirm] = useState('');
  // Ajánlás: a meghívó link kódja (30 napig megjegyezve) vagy a kolléga e-mail-címe. A link megnyitását egyszer jelezzük,
  // és a fogadóoldalon kiírjuk az ajánlót és a kétoldalú jutalom határidejét (14 nap a meghívótól / az első megnyitástól).
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralInvite, setReferralInvite] = useState<string | null>(null);
  const [referralClickedAt, setReferralClickedAt] = useState<number | null>(null);
  const [referrerInfo, setReferrerInfo] = useState<{ displayName: string; deadline: string } | null>(null);
  const [referralEmail, setReferralEmail] = useState('');
  useEffect(() => {
    const KEY = 'provelar_ajanlo';
    try {
      const qs = new URLSearchParams(window.location.search);
      const fromUrl = qs.get('ajanlo');
      const m = (qs.get('m') || '').replace(/[^a-f0-9]/g, '').slice(0, 64) || null;
      const prev = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (fromUrl && /^[A-Za-z0-9]{4,12}$/.test(fromUrl)) {
        const code = fromUrl.toUpperCase();
        const same = prev?.code === code && (prev?.m ?? null) === m;
        localStorage.setItem(KEY, JSON.stringify({
          code, m, ts: same && prev?.ts ? prev.ts : Date.now(), opened: same ? !!prev?.opened : false, exp: Date.now() + 30 * 864e5,
        }));
      }
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved?.code && saved.exp > Date.now()) {
        setReferralCode(saved.code);
        setReferralInvite(saved.m ?? null);
        setReferralClickedAt(saved.ts ?? null);
        fetch('/api/referral/open', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: saved.code, m: saved.m ?? null, count: !saved.opened }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((x) => {
            if (x?.displayName) {
              const deadline = x.deadline ?? new Date((saved.ts ?? Date.now()) + 14 * 864e5).toISOString();
              setReferrerInfo({ displayName: x.displayName, deadline });
            }
          })
          .catch(() => {});
        if (!saved.opened) localStorage.setItem(KEY, JSON.stringify({ ...saved, opened: true }));
      } else localStorage.removeItem(KEY);
    } catch {
      /* böngészőtár nem elérhető */
    }
  }, []);
  // Alapítói helyek a székhely megyéjében, a kiválasztott szakterületekre.
  const [founderSlots, setFounderSlots] = useState<{ county: string | null; slots: { cat: string; goal: number; remaining: number }[] } | null>(null);

  const [form, setForm] = useState({
    name: '',
    companyName: '',
    taxNumber: '',
    zipCode: '',
    city: '',
    streetName: '',
    houseNumber: '',
    building: '',
    staircase: '',
    floor: '',
    email: '',
    phone: '',
    password: '',
    categories: [] as string[],
    // „Ezekre várok ajánlatkérést” (null = minden kiválasztott szakterület) és elérés.
    acceptingCategories: null as string[] | null,
    acceptsOnline: true,
    inPersonRadiusKm: 30,
    servicesDescription: '',
    groupLicenses: {} as Record<string, { licenseType: string; licenseNumber: string; responsiblePerson: string }>,
    declaration: false,
    introText: '',
    website: '',
    languages: ['hu'] as string[],
    acceptsForeignRequests: false,
    logoFile: null as File | null,
    pdfFile: null as File | null,
  });

  const update = (field: string, value: any) => setForm((p) => ({ ...p, [field]: value }));

  // Irányítószám -> város automatikus kitöltés
  const onZipChange = (value: string) => {
    const zip = value.replace(/\D/g, '').slice(0, 4);
    setForm((p) => {
      const next: any = { ...p, zipCode: zip };
      if (zip.length === 4) {
        const cityName = (POSTAL_CODES as Record<string, string>)[zip];
        if (cityName) next.city = cityName;
      }
      return next;
    });
  };

  const toggleCategory = (cat: string) => {
    setForm((p) => ({
      ...p,
      categories: p.categories.includes(cat)
        ? p.categories.filter((c) => c !== cat)
        : [...p.categories, cat],
      // Új szakterületre alapból kér ajánlatkérést.
      acceptingCategories: p.acceptingCategories && !p.categories.includes(cat) ? [...p.acceptingCategories, cat] : p.acceptingCategories,
    }));
  };

  const acceptingCats = form.acceptingCategories ?? form.categories;

  // Szakterületi blokkok a 3. lépéshez. A könyvvizsgálói (MKVK) jogosultság
  // egyszerre lefedi a könyvelést, adótanácsadást és könyvvizsgálatot, ezért ezek
  // AUDITOR kiválasztásakor egyetlen „Könyvvizsgáló” blokkba vonhatók össze.
  const LICENSE_GROUPS = (categories: string[]) => {
    const groups: { key: string; title: string; categories: string[] }[] = [];
    if (categories.includes('AUDITOR')) {
      const covered = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR'].filter((c) => categories.includes(c));
      groups.push({ key: 'AUDITOR', title: 'Könyvvizsgáló', categories: covered });
    } else {
      if (categories.includes('ACCOUNTANT')) groups.push({ key: 'ACCOUNTANT', title: 'Könyvelő', categories: ['ACCOUNTANT'] });
      if (categories.includes('TAX_ADVISOR')) groups.push({ key: 'TAX_ADVISOR', title: 'Adószakember', categories: ['TAX_ADVISOR'] });
    }
    if (categories.includes('LAWYER')) groups.push({ key: 'LAWYER', title: 'Ügyvéd', categories: ['LAWYER'] });
    return groups;
  };

  const updateGroupLicense = (key: string, field: string, value: any) => {
    setForm((p) => ({
      ...p,
      groupLicenses: {
        ...p.groupLicenses,
        [key]: { ...(p.groupLicenses[key] || { licenseType: '', licenseNumber: '', responsiblePerson: '' }), [field]: value },
      },
    }));
  };

  // Egy blokkhoz választható engedélytípusok a blokk fő szakterülete alapján.
  // A könyvvizsgáló (AUDITOR) blokkban így csak az MKVK-tagság marad opcióként.
  const licenseTypesForGroup = (groupKey: string) =>
    LICENSE_TYPES.filter((lt) => lt.categories.includes(groupKey));

  const licensesForCoverage = () => {
    const groups = LICENSE_GROUPS(form.categories);
    const primaryPerson = groups.length ? (form.groupLicenses[groups[0].key]?.responsiblePerson || '') : '';
    return groups.map((g, idx) => {
      const gl = form.groupLicenses[g.key] || { licenseType: '', licenseNumber: '', responsiblePerson: '' };
      return {
        licenseType: gl.licenseType || '',
        licenseNumber: gl.licenseNumber || '',
        responsiblePerson: (idx > 0 && (gl as any).samePerson) ? primaryPerson : (gl.responsiblePerson || ''),
      };
    });
  };

  // Ha egy blokkhoz csak egyetlen engedélytípus választható (pl. Könyvvizsgáló → MKVK),
  // automatikusan kiválasztjuk, hiszen nem lehet más.
  useEffect(() => {
    LICENSE_GROUPS(form.categories).forEach((g) => {
      const opts = licenseTypesForGroup(g.key);
      if (opts.length === 1 && !form.groupLicenses[g.key]?.licenseType) {
        updateGroupLicense(g.key, 'licenseType', opts[0].value);
      }
    });
  }, [form.categories]);

  // ÁFA-státusz levezetése az adószám 9. számjegyéből (áfa-kód)
  const deriveVatPayer = (taxNumber: string): boolean => {
    const digits = taxNumber.replace(/\D/g, '');
    if (digits.length < 9) return false;
    const vatCode = digits.charAt(8);
    // 2,3,4,5 = általános / különleges / csoportos áfa-alany; 1 = alanyi adómentes
    return ['2', '3', '4', '5'].includes(vatCode);
  };

  const validateLogo = (file: File | null) => {
    if (!file) {
      update('logoFile', null);
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('A logó csak JPG vagy PNG formátumú lehet.');
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      toast.error('A logó mérete legfeljebb 5 MB lehet.');
      return;
    }
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.width < LOGO_MIN_PX || img.height < LOGO_MIN_PX) {
        toast.error(`A logó felbontása legalább ${LOGO_MIN_PX}×${LOGO_MIN_PX} képpont legyen.`);
        return;
      }
      update('logoFile', file);
      toast.success('Logó rendben, feltöltésre kész.');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error('A képfájlt nem sikerült beolvasni.');
    };
    img.src = url;
  };

  const uploadFile = async (file: File, isPublic: boolean) => {
    const res = await fetch('/api/upload/presigned', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName: file.name, contentType: file.type, size: file.size, isPublic }),
    });
    const { uploadUrl, cloud_storage_path } = await res.json();
    const put = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
    if (!put.ok) throw new Error((await put.json().catch(() => ({})))?.error || 'A feltöltés nem sikerült');
    return cloud_storage_path;
  };

  // Lépésenkénti validáció a "Következő" gombhoz
  const canNext = (): boolean => {
    if (step === 1) {
      if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password.trim()) {
        toast.error('Kérjük, töltse ki a név, email, telefon és jelszó mezőket.');
        return false;
      }
      if (!passwordOk(form.password)) {
        toast.error('A jelszó még nem felel meg minden szabálynak (a pirossal jelölteknek).');
        return false;
      }
      if (passwordConfirm !== form.password) {
        toast.error('A két jelszó nem egyezik.');
        return false;
      }
      if (!form.zipCode.trim() || !form.city.trim() || !form.streetName.trim() || !form.houseNumber.trim()) {
        toast.error('Kérjük, adja meg a székhely irányítószámát, városát, közterületét és házszámát.');
        return false;
      }
      if (!isValidCity(form.city)) {
        toast.error('Kérjük, válasszon valós magyar települést a Város mezőben (a listából).');
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (form.categories.length === 0) {
        toast.error('Kérjük, válasszon legalább egy szakterületet.');
        return false;
      }
      if (!form.acceptsOnline && form.inPersonRadiusKm === 0) {
        toast.error('Kérjük, jelölje meg, hogy online vagy személyesen (vagy mindkét módon) vállal munkát.');
        return false;
      }
      return true;
    }
    if (step === 3) {
      const uncovered = getUncoveredCategories(form.categories, licensesForCoverage());
      if (uncovered.length > 0) {
        const names = uncovered.map((c) => CATEGORY_MAP[c] || c).join(', ');
        toast.error(`Minden szakterülethez meg kell adni a felelős személyt, az engedély típusát és a nyilvántartási számot. Hiányzik: ${names}`);
        return false;
      }
      return true;
    }
    if (step === 4) {
      const err = profileExtrasError(extras, form.categories);
      if (err) {
        toast.error(err);
        return false;
      }
      return true;
    }
    return true;
  };

  const goNext = () => {
    if (canNext()) setStep(step + 1);
  };

  const handleSubmit = async () => {
    if (!form.declaration) {
      toast.error('Kérjük, fogadja el a nyilatkozatot');
      return;
    }
    const extrasErr = profileExtrasError(extras, form.categories);
    if (extrasErr) {
      toast.error(extrasErr);
      setStep(4);
      return;
    }
    // Végső lefedettség-ellenőrzés
    const uncovered = getUncoveredCategories(form.categories, licensesForCoverage());
    if (uncovered.length > 0) {
      const names = uncovered.map((c) => CATEGORY_MAP[c] || c).join(', ');
      toast.error(`Hiányzó engedély/felelős személy: ${names}`);
      setStep(3);
      return;
    }
    setLoading(true);
    try {
      const signupRes = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
          role: 'PROFESSIONAL',
          source: readStoredSource(),
        }),
      });
      const signupData = await signupRes.json();
      if (!signupRes.ok) {
        toast.error(signupData?.error || 'Hiba a regisztráció során');
        setLoading(false);
        return;
      }

      await credentialsSignIn(form.email, form.password);

      let logoPath = '';
      let pdfPath = '';
      // Sikertelen feltöltés nem akasztja meg a regisztrációt: a fájl később a profilban pótolható.
      if (form.logoFile) {
        try { logoPath = await uploadFile(form.logoFile, true); }
        catch (e: any) { toast.error(`A logó feltöltése nem sikerült (${e?.message}). Később a profiljában pótolhatja.`); }
      }
      if (form.pdfFile) {
        try { pdfPath = await uploadFile(form.pdfFile, false); }
        catch (e: any) { toast.error(`A PDF feltöltése nem sikerült (${e?.message}). Később a profiljában pótolhatja.`); }
      }

      // Székhely összeállítása a strukturált mezőkből (visszafelé kompatibilis megjelenítéshez)
      const headquarters = [
        [form.zipCode, form.city].filter(Boolean).join(' '),
        [form.streetName, form.houseNumber].filter(Boolean).join(' '),
        form.building && `${form.building} ép.`,
        form.staircase && `${form.staircase} lh.`,
        form.floor && `${form.floor} em.`,
      ].filter(Boolean).join(', ');

      const profRes = await fetch('/api/professional/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: form.companyName,
          taxNumber: form.taxNumber,
          headquarters,
          zipCode: form.zipCode,
          city: form.city,
          streetName: form.streetName,
          houseNumber: form.houseNumber,
          building: form.building,
          staircase: form.staircase,
          floor: form.floor,
          categories: form.categories,
          acceptingCategories: acceptingCats.filter((c) => form.categories.includes(c)),
          acceptsOnline: form.acceptsOnline,
          inPersonRadiusKm: form.inPersonRadiusKm,
          servicesDescription: form.servicesDescription,
          responsiblePerson: licensesForCoverage().find((l) => l.responsiblePerson)?.responsiblePerson || '',
          licenses: licensesForCoverage().filter((l) => l.licenseType && l.licenseNumber),
          isVatPayer: deriveVatPayer(form.taxNumber),
          declaration: form.declaration,
          ...extras,
          website: form.website,
          languages: form.languages,
          acceptsForeignRequests: form.acceptsForeignRequests,
          logoPath,
          pdfPath,
          referralCode: referralCode ?? undefined,
          referralInvite: referralInvite ?? undefined,
          referralClickedAt: referralClickedAt ?? undefined,
          referralEmail: referralCode ? undefined : referralEmail.trim() || undefined,
        }),
      });

      if (!profRes.ok) {
        toast.error('Hiba a profil mentése során');
      } else {
        toast.success('Sikeres regisztráció! Kérjük, erősítse meg az e-mail-címét.');
        router.replace(`/email-megerosites?email=${encodeURIComponent(form.email)}`);
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setLoading(false);
    }
  };

  const progress = Math.round((step / totalSteps) * 100);

  return (
    <Card className="shadow-[var(--shadow-lg)]">
      <CardHeader>
        {step === 1 && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark-bold.svg" alt="" aria-hidden="true" className="mx-auto mb-3 h-16 w-auto" />
          </>
        )}
        <CardTitle className="font-display text-xl">Szolgáltatói regisztráció</CardTitle>
        {step === 1 && referrerInfo && (
          <div className="mt-3 rounded border border-[#C0923E]/40 bg-[#C0923E]/10 p-3 text-sm">
            <p><strong>Ajánló: {referrerInfo.displayName}</strong></p>
            <p className="mt-1">Az alapítói helyek száma régiónként és szakterületenként korlátozott; a szabad helyeket a székhely és a szakterület megadása után mutatjuk.</p>
          </div>
        )}
        {step === 1 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Adatai nem kerülnek nyilvános névsorba: név nélküli profilját is csak az az ügyfél látja, akinek ajánlatot ad.
            Kapcsolatfelvételi adatait csak akkor kapja meg az ügyfél, ha Ön ajánlatot ad, és az ügyfél Önnel veszi fel a kapcsolatot (egy ajánlatkérésnél legfeljebb három ajánlattevővel).
          </p>
        )}
        {step === 1 && (
          <ul className="mx-auto mt-3 max-w-md space-y-1 text-left text-sm text-muted-foreground">
            <li>• <strong className="text-foreground">Valódi esély minden ajánlattal:</strong> egy ajánlatkérést legfeljebb 12, a kéréshez illeszkedő szolgáltató kap meg, nem több száz.</li>
            <li>• <strong className="text-foreground">Közvetlen szerződés:</strong> az ügyfél Önnel szerződik, nincs jutalék, nincs felár.</li>
            <li>• <strong className="text-foreground">Csak akkor fizet, ha ajánlatkérést kap</strong> – és csak arra a szakterületére.</li>
          </ul>
        )}
        <div className="mt-3">
          <div className="flex justify-between text-sm text-muted-foreground mb-1">
            <span>{step}. lépés / {totalSteps}</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </CardHeader>
      <CardContent>
        <FadeIn key={step}>
          {step === 1 && (
            <div className="space-y-4">
              <Label className="text-base font-semibold">Alapadatok</Label>
              <div><Label htmlFor="reg-f1">Név / Cégnév *</Label><Input id="reg-f1" value={form.name} onChange={(e: any) => update('name', e.target.value)} required /></div>
              <div>
                <Label htmlFor="reg-f2">Adószám</Label>
                <Input id="reg-f2" value={form.taxNumber} onChange={(e: any) => update('taxNumber', e.target.value)} placeholder="pl. 12345678-2-42" />
                <p className="text-xs text-muted-foreground mt-1">
                  Az adószám alapján az ÁFA-státuszt automatikusan megállapítjuk, külön nem kell megadnia.
                </p>
              </div>

              <div className="rounded-lg border p-3 space-y-3">
                <Label className="text-sm font-semibold">Székhely</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label htmlFor="reg-f3">Irányítószám *</Label>
                    <Input id="reg-f3" value={form.zipCode} onChange={(e: any) => onZipChange(e.target.value)} inputMode="numeric" maxLength={4} placeholder="1011" />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="reg-city">Város *</Label>
                    <CityAutocomplete
                      id="reg-city"
                      value={form.city}
                      onChange={(v) => update('city', v)}
                      placeholder="Irányítószám alapján kitöltődik, vagy gépelje be"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <Label htmlFor="reg-f4">Közterület neve *</Label>
                    <Input id="reg-f4" value={form.streetName} onChange={(e: any) => update('streetName', e.target.value)} placeholder="pl. Fő utca" />
                  </div>
                  <div>
                    <Label htmlFor="reg-f5">Házszám *</Label>
                    <Input id="reg-f5" value={form.houseNumber} onChange={(e: any) => update('houseNumber', e.target.value)} placeholder="pl. 12/A" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div><Label htmlFor="reg-f6">Épület</Label><Input id="reg-f6" value={form.building} onChange={(e: any) => update('building', e.target.value)} /></div>
                  <div><Label htmlFor="reg-f7">Lépcsőház</Label><Input id="reg-f7" value={form.staircase} onChange={(e: any) => update('staircase', e.target.value)} /></div>
                  <div><Label htmlFor="reg-f8">Emelet</Label><Input id="reg-f8" value={form.floor} onChange={(e: any) => update('floor', e.target.value)} /></div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><Label htmlFor="reg-f9">E-mail-cím *</Label><Input id="reg-f9" type="email" value={form.email} onChange={(e: any) => update('email', e.target.value)} required /></div>
                <div><Label htmlFor="reg-f10">Telefon *</Label><Input id="reg-f10" value={form.phone} onChange={(e: any) => update('phone', e.target.value)} required /></div>
              </div>
              <NewPasswordFields
                password={form.password}
                confirm={passwordConfirm}
                onPassword={(v) => update('password', v)}
                onConfirm={setPasswordConfirm}
                idPrefix="reg"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <Label className="text-base font-semibold">Szakterületek és elérés</Label>
              <FounderSlotsInfo city={form.city} categories={form.categories} data={founderSlots} onData={setFounderSlots} />
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
                {CATEGORIES.map((cat) => (
                  <label
                    key={cat.id}
                    htmlFor={`reg-cat-${cat.id}`}
                    className={`block p-3 rounded-lg border-2 cursor-pointer transition-all ${
                      form.categories.includes(cat.id) ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Checkbox id={`reg-cat-${cat.id}`} checked={form.categories.includes(cat.id)} onCheckedChange={() => toggleCategory(cat.id)} />
                      <span className="font-medium text-sm">{cat.label}</span>
                    </span>
                  </label>
                ))}
              </div>

              <ProviderReachFields
                categories={form.categories}
                acceptingCategories={acceptingCats.filter((c) => form.categories.includes(c))}
                onAcceptingChange={(cats) => update('acceptingCategories', cats)}
                acceptsOnline={form.acceptsOnline}
                onAcceptsOnlineChange={(v) => update('acceptsOnline', v)}
                inPersonRadiusKm={form.inPersonRadiusKm}
                onRadiusChange={(v) => update('inPersonRadiusKm', v)}
                city={form.city}
                showPrices
              />
              <div><Label htmlFor="reg-f11">Nyújtott szolgáltatások leírása</Label><Textarea id="reg-f11" value={form.servicesDescription} onChange={(e: any) => update('servicesDescription', e.target.value)} rows={3} /></div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <Label className="text-base font-semibold">Engedélyek és jogosultságok</Label>
              <p className="text-xs text-muted-foreground">
                Minden kiválasztott szakterülethez adja meg a felelős személyt, az engedély típusát és a nyilvántartási számot.
              </p>
              {(() => {
                const groups = LICENSE_GROUPS(form.categories);
                const primaryPerson = groups.length ? (form.groupLicenses[groups[0].key]?.responsiblePerson || '') : '';
                return groups.map((g, idx) => {
                  const gl = form.groupLicenses[g.key] || { licenseType: '', licenseNumber: '', responsiblePerson: '' };
                  const sameChecked = idx > 0 && !!(gl as any).samePerson;
                  return (
                    <div key={g.key} className="p-3 bg-muted/50 rounded-lg space-y-3">
                      <span className="text-sm font-bold">{g.title}</span>
                      {g.categories.length > 1 && (
                        <p className="text-xs text-muted-foreground">
                          Ez a jogosultság egyszerre lefedi a következő területeket: {g.categories.map((c) => CATEGORY_MAP[c] || c).join(', ')}.
                        </p>
                      )}
                      {idx > 0 && (
                        <div className="flex items-center space-x-2">
                          <Checkbox id={`same-${g.key}`} checked={sameChecked} onCheckedChange={(v: any) => updateGroupLicense(g.key, 'samePerson', !!v)} />
                          <Label htmlFor={`same-${g.key}`} className="text-sm cursor-pointer">A felelős személy ugyanaz, mint az elsődleges felelős személy</Label>
                        </div>
                      )}
                      {sameChecked ? (
                        <div>
                          <Label htmlFor={`lic-person-${g.key}`}>Tevékenységi engedéllyel rendelkező felelős személy neve *</Label>
                          <Input id={`lic-person-${g.key}`} value={primaryPerson} disabled className="text-muted-foreground" />
                        </div>
                      ) : (
                        <div>
                          <Label htmlFor={`lic-person-${g.key}`}>Tevékenységi engedéllyel rendelkező felelős személy neve *</Label>
                          <Input id={`lic-person-${g.key}`} value={gl.responsiblePerson} onChange={(e: any) => updateGroupLicense(g.key, 'responsiblePerson', e.target.value)} />
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor={`lic-type-${g.key}`}>Engedély típusa *</Label>
                          <Select value={gl.licenseType} onValueChange={(v: string) => updateGroupLicense(g.key, 'licenseType', v)}>
                            <SelectTrigger id={`lic-type-${g.key}`}><SelectValue placeholder="Válasszon..." /></SelectTrigger>
                            <SelectContent>
                              {licenseTypesForGroup(g.key).map((lt) => (<SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor={`lic-num-${g.key}`}>{(() => { const h = licenseTypesForGroup(g.key).find((lt) => lt.value === gl.licenseType)?.numberHint ?? 'nyilvántartási szám'; return h.charAt(0).toUpperCase() + h.slice(1); })()} *</Label>
                          <Input id={`lic-num-${g.key}`} value={gl.licenseNumber} onChange={(e: any) => updateGroupLicense(g.key, 'licenseNumber', e.target.value)} />
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <Label className="text-base font-semibold">Szakmai profil</Label>
              <ProfessionalProfileFields value={extras} onChange={setExtras} categories={form.categories} />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <Label className="text-base font-semibold">Nyilatkozat</Label>
              <div className="flex items-start space-x-3 p-4 bg-muted/50 rounded-lg">
                <Checkbox checked={form.declaration} onCheckedChange={(v: any) => update('declaration', !!v)} id="declaration" />
                <Label htmlFor="declaration" className="text-sm leading-relaxed cursor-pointer">
                  Kijelentem, hogy a megadott adatok a valóságnak megfelelnek. Tudomásul veszem, hogy valótlan adat esetén a fiókomat
                  törlik, és a valótlan adat miatt okozott kárért teljes körűen felelek.
                  Elfogadom az <a href="/aszf" target="_blank" rel="noopener noreferrer" className="text-primary underline">ÁSZF</a>-et,
                  és megismertem az <a href="/adatvedelem" target="_blank" rel="noopener noreferrer" className="text-primary underline">adatvédelmi tájékoztatót</a>.
                  Tudomásul veszem, hogy az ajánlatkérőt a választása előtt a portálon kívül nem kereshetem meg (akkor sem, ha megosztotta
                  az adószámát); kérdéseimet a portál üzenetküldőjében teszem fel. A szabály megszegése a portálról való kizárással jár.
                </Label>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <Label className="text-base font-semibold">Nyelvek és dokumentumok</Label>
              <LanguagePreferences
                languages={form.languages}
                acceptsForeignRequests={form.acceptsForeignRequests}
                onChange={(v) => setForm((p) => ({ ...p, ...v }))}
              />
              <div>
                <Label htmlFor="reg-referral">Ajánló kolléga (opcionális)</Label>
                {referralCode ? (
                  <p className="mt-1 text-sm text-muted-foreground">{referrerInfo ? `Ajánló: ${referrerInfo.displayName}. ` : 'Meghívó linkkel érkezett. '}Az ajánlást rögzítjük.</p>
                ) : (
                  <>
                    <Input id="reg-referral" type="email" value={referralEmail} onChange={(e: any) => setReferralEmail(e.target.value)} placeholder="kolléga e-mail-címe" autoComplete="off" />
                    <p className="text-xs text-muted-foreground mt-1">Ha egy kolléga ajánlotta a portált, adja meg az e-mail-címét: az Ön jóváhagyása után kollégája kedvezményt kap.</p>
                  </>
                )}
              </div>
              <div>
                <Label htmlFor="reg-f12">Weboldal (opcionális)</Label>
                <Input id="reg-f12" value={form.website} onChange={(e: any) => update('website', e.target.value)} placeholder="pl. https://sajatcegem.hu" />
                <p className="text-xs text-muted-foreground mt-1">Az ajánlatot kapó ügyfél a profiljáról ide tud átkattintani.</p>
              </div>
              <div>
                <Label htmlFor="reg-logo">Logó feltöltés (opcionális)</Label>
                <div className="mt-1">
                  <Input id="reg-logo" type="file" accept="image/jpeg,image/png" onChange={(e: any) => validateLogo(e.target.files?.[0] ?? null)} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Elfogadott formátum: JPG vagy PNG. Maximális méret: 5 MB. Minimális felbontás: {LOGO_MIN_PX}×{LOGO_MIN_PX} képpont.
                </p>
              </div>
              <div>
                <Label htmlFor="reg-pdf">Bemutatkozó PDF feltöltés (opcionális)</Label>
                <div className="mt-1">
                  <Input id="reg-pdf" type="file" accept="application/pdf" onChange={(e: any) => update('pdfFile', e.target.files?.[0] ?? null)} />
                </div>
              </div>
            </div>
          )}
        </FadeIn>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between [&_button]:w-full sm:[&_button]:w-auto">
          {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)}><ChevronLeft className="mr-1 h-4 w-4" /> Előző</Button>}
          <div className="sm:ml-auto">
            {step < totalSteps ? (
              <Button onClick={goNext}>Következő <ChevronRight className="ml-1 h-4 w-4" /></Button>
            ) : (
              <Button onClick={handleSubmit} disabled={loading || !form.declaration} loading={loading}>
                <UserPlus className="mr-1 h-4 w-4" /> Regisztráció
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
