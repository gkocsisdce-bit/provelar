'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORIES, CATEGORY_MAP, LICENSE_TYPES, getUncoveredCategories } from '@/lib/constants';
import { ProviderReachFields } from '@/components/provider-reach-fields';
import { CityAutocomplete, isValidCity } from '@/components/city-autocomplete';
import POSTAL_CODES from '@/lib/hu-postal-codes.json';
import { LanguagePreferences } from '@/components/language-preferences';
import { ProfessionalProfileFields } from '@/components/professional-profile-fields';
import { EMPTY_EXTRAS, extrasFromDb, profileExtrasError, type ProfileExtras } from '@/lib/profile-options';

const LOGO_MAX_BYTES = 5 * 1024 * 1024;
const LOGO_MIN_PX = 400;

type GroupLicense = { licenseType: string; licenseNumber: string; responsiblePerson: string; samePerson?: boolean };

export function ProfileEditor({ profile, open, onOpenChange, onSaved }: {
  profile: any;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [extras, setExtras] = useState<ProfileExtras>(EMPTY_EXTRAS);
  const [form, setForm] = useState({
    companyName: '',
    taxNumber: '',
    zipCode: '',
    city: '',
    streetName: '',
    houseNumber: '',
    building: '',
    staircase: '',
    floor: '',
    categories: [] as string[],
    acceptingCategories: [] as string[],
    acceptsOnline: true,
    inPersonRadiusKm: 30,
    servicesDescription: '',
    introText: '',
    website: '',
    languages: ['hu'] as string[],
    acceptsForeignRequests: false,
    groupLicenses: {} as Record<string, GroupLicense>,
    logoFile: null as File | null,
  });

  const update = (field: string, value: any) => setForm((p) => ({ ...p, [field]: value }));

  // Irányítószám -> város automatikus kitöltés.
  const onZipChange = (value: string) => {
    const zip = value.replace(/\D/g, '').slice(0, 4);
    setForm((p: any) => {
      const next: any = { ...p, zipCode: zip };
      if (zip.length === 4) {
        const cityName = (POSTAL_CODES as Record<string, string>)[zip];
        if (cityName) next.city = cityName;
      }
      return next;
    });
  };

  // Szakterületi blokkok (azonos logika a regisztrációval).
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

  const licenseTypesForGroup = (groupKey: string) => LICENSE_TYPES.filter((lt) => lt.categories.includes(groupKey));

  // Előtöltés a betöltött profilból (minden alkalommal, amikor megnyitjuk).
  useEffect(() => {
    if (!profile || !open) return;
    const cats: string[] = (profile.categories ?? []).map((c: any) => c.category);
    const glInit: Record<string, GroupLicense> = {};
    const groups = LICENSE_GROUPS(cats);
    const usedLicenseIds = new Set<string>();
    groups.forEach((g, idx) => {
      const opts = licenseTypesForGroup(g.key).map((o) => o.value);
      const lic = (profile.licenses ?? []).find((l: any) => !usedLicenseIds.has(l.id) && opts.includes(l.licenseType));
      if (lic) usedLicenseIds.add(lic.id);
      glInit[g.key] = {
        licenseType: lic?.licenseType || (opts.length === 1 ? opts[0] : ''),
        licenseNumber: lic?.licenseNumber || '',
        responsiblePerson: lic?.responsiblePerson || (idx === 0 ? (profile.responsiblePerson || '') : ''),
        samePerson: false,
      };
    });
    // Régebbi rekordoknál a strukturált címmezők üresek lehetnek, de a headquarters szöveg kitöltött.
    // Óvatos, legjobb szándékú bontás – a felhasználó mentés előtt a formban ellenőrizheti/javíthatja.
    let pZip = profile.zipCode || '';
    let pCity = profile.city || '';
    let pStreet = profile.streetName || '';
    let pHouse = profile.houseNumber || '';
    if (!pZip && !pCity && !pStreet && !pHouse && profile.headquarters) {
      const hq = String(profile.headquarters).trim();
      const zipMatch = hq.match(/\b(\d{4})\b/);
      if (zipMatch) pZip = zipMatch[1];
      const rest = hq.replace(/\b\d{4}\b/, '').replace(/^[,\s]+/, '');
      const parts = rest.split(',').map((s: string) => s.trim()).filter(Boolean);
      if (parts.length > 0) pCity = parts[0];
      if (parts.length > 1) {
        const streetPart = parts[1];
        const hnMatch = streetPart.match(/^(.*?)(\s+\S*\d.*)$/);
        if (hnMatch) { pStreet = hnMatch[1].trim(); pHouse = hnMatch[2].trim(); }
        else pStreet = streetPart;
      }
    }
    setForm({
      companyName: profile.companyName || profile.user?.name || '',
      taxNumber: profile.taxNumber || '',
      zipCode: pZip,
      city: pCity,
      streetName: pStreet,
      houseNumber: pHouse,
      building: profile.building || '',
      staircase: profile.staircase || '',
      floor: profile.floor || '',
      categories: cats,
      acceptingCategories: (profile.categories ?? []).filter((c: any) => c.acceptingRequests !== false).map((c: any) => c.category),
      acceptsOnline: profile.acceptsOnline !== false,
      inPersonRadiusKm: typeof profile.inPersonRadiusKm === 'number' ? profile.inPersonRadiusKm : 30,
      servicesDescription: profile.servicesDescription || '',
      introText: profile.introText || '',
      website: profile.website || '',
      languages: Array.isArray(profile.languages) && profile.languages.length ? profile.languages : ['hu'],
      acceptsForeignRequests: !!profile.acceptsForeignRequests,
      groupLicenses: glInit,
      logoFile: null,
    });
    setExtras(extrasFromDb(profile));
  }, [profile, open]);

  const toggleCategory = (cat: string) => {
    setForm((p) => ({
      ...p,
      categories: p.categories.includes(cat) ? p.categories.filter((c) => c !== cat) : [...p.categories, cat],
      acceptingCategories: p.categories.includes(cat) ? p.acceptingCategories.filter((c) => c !== cat) : [...p.acceptingCategories, cat],
    }));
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

  // Ha egy blokkhoz csak egy engedélytípus választható, automatikusan kiválasztjuk.
  useEffect(() => {
    LICENSE_GROUPS(form.categories).forEach((g) => {
      const opts = licenseTypesForGroup(g.key);
      if (opts.length === 1 && !form.groupLicenses[g.key]?.licenseType) {
        updateGroupLicense(g.key, 'licenseType', opts[0].value);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.categories]);

  const licensesForCoverage = () => {
    const groups = LICENSE_GROUPS(form.categories);
    const primaryPerson = groups.length ? (form.groupLicenses[groups[0].key]?.responsiblePerson || '') : '';
    return groups.map((g, idx) => {
      const gl = form.groupLicenses[g.key] || { licenseType: '', licenseNumber: '', responsiblePerson: '' };
      return {
        licenseType: gl.licenseType || '',
        licenseNumber: gl.licenseNumber || '',
        responsiblePerson: (idx > 0 && gl.samePerson) ? primaryPerson : (gl.responsiblePerson || ''),
      };
    });
  };

  const validateLogo = (file: File | null) => {
    if (!file) { update('logoFile', null); return; }
    if (!['image/jpeg', 'image/png'].includes(file.type)) { toast.error('A logó csak JPG vagy PNG lehet.'); return; }
    if (file.size > LOGO_MAX_BYTES) { toast.error('A logó mérete legfeljebb 5 MB lehet.'); return; }
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.width < LOGO_MIN_PX || img.height < LOGO_MIN_PX) {
        toast.error(`A logó felbontása legalább ${LOGO_MIN_PX}×${LOGO_MIN_PX} képpont legyen.`);
        return;
      }
      update('logoFile', file);
      toast.success('Logó rendben, mentéskor feltöltődik.');
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast.error('A képfájlt nem sikerült beolvasni.'); };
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

  const deriveVatPayer = (taxNumber: string): boolean => {
    const digits = (taxNumber || '').replace(/\D/g, '');
    if (digits.length < 9) return false;
    return ['2', '3', '4', '5'].includes(digits.charAt(8));
  };

  const handleSave = async () => {
    if (form.categories.length === 0) { toast.error('Válasszon legalább egy szakterületet.'); return; }
    if (!form.acceptsOnline && form.inPersonRadiusKm === 0) { toast.error('Jelölje meg, hogy online vagy személyesen (vagy mindkét módon) vállal munkát.'); return; }
    const uncovered = getUncoveredCategories(form.categories, licensesForCoverage());
    if (uncovered.length > 0) {
      const names = uncovered.map((c) => CATEGORY_MAP[c] || c).join(', ');
      toast.error(`Minden szakterülethez meg kell adni a felelős személyt, az engedély típusát és a nyilvántartási számot. Hiányzik: ${names}`);
      return;
    }
    const extrasErr = profileExtrasError(extras, form.categories);
    if (extrasErr) { toast.error(extrasErr); return; }
    setLoading(true);
    try {
      let logoPath = '';
      if (form.logoFile) logoPath = await uploadFile(form.logoFile, true);

      const headquarters = [
        [form.zipCode, form.city].filter(Boolean).join(' '),
        [form.streetName, form.houseNumber].filter(Boolean).join(' '),
        form.building && `${form.building} ép.`,
        form.staircase && `${form.staircase} lh.`,
        form.floor && `${form.floor} em.`,
      ].filter(Boolean).join(', ');

      const res = await fetch('/api/professional/profile', {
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
          acceptingCategories: form.acceptingCategories.filter((c) => form.categories.includes(c)),
          acceptsOnline: form.acceptsOnline,
          inPersonRadiusKm: form.inPersonRadiusKm,
          servicesDescription: form.servicesDescription,
          website: form.website,
          languages: form.languages,
          acceptsForeignRequests: form.acceptsForeignRequests,
          responsiblePerson: licensesForCoverage().find((l) => l.responsiblePerson)?.responsiblePerson || '',
          licenses: licensesForCoverage().filter((l) => l.licenseType && l.licenseNumber),
          isVatPayer: deriveVatPayer(form.taxNumber),
          declaration: true,
          ...extras,
          logoPath: logoPath || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error || 'Hiba a profil mentése során.');
      } else {
        const data = await res.json().catch(() => ({}));
        if (data?.revalidation) {
          toast.success('A profil mentve. Mivel a szakterületek vagy az engedélyek módosultak, a fiókja újra admin-ellenőrzésre került.');
        } else {
          toast.success('A profil sikeresen frissítve.');
        }
        onOpenChange(false);
        onSaved();
      }
    } catch {
      toast.error('Hiba történt a mentés során.');
    } finally {
      setLoading(false);
    }
  };

  const groups = LICENSE_GROUPS(form.categories);
  const primaryPerson = groups.length ? (form.groupLicenses[groups[0].key]?.responsiblePerson || '') : '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Profil szerkesztése</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {/* Alapadatok */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Alapadatok</Label>
            <div><Label htmlFor="pe-f1">Cégnév</Label><Input id="pe-f1" value={form.companyName} onChange={(e: any) => update('companyName', e.target.value)} /></div>
            <div>
              <Label htmlFor="pe-f2">Adószám</Label>
              <Input id="pe-f2" value={form.taxNumber} onChange={(e: any) => update('taxNumber', e.target.value)} placeholder="pl. 12345678-2-42" />
              <p className="text-xs text-muted-foreground mt-1">Az adószám alapján az ÁFA-státuszt automatikusan megállapítjuk.</p>
            </div>
          </div>

          {/* Székhely */}
          <div className="rounded-lg border p-3 space-y-3">
            <Label className="text-sm font-semibold">Székhely</Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label htmlFor="pe-f3">Irányítószám</Label><Input id="pe-f3" value={form.zipCode} onChange={(e: any) => onZipChange(e.target.value)} inputMode="numeric" maxLength={4} /></div>
              <div className="sm:col-span-2"><Label>Város</Label><CityAutocomplete value={form.city} onChange={(v) => update('city', v)} placeholder="Irányítószám alapján kitöltődik, vagy gépelje be" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2"><Label htmlFor="pe-f4">Közterület neve</Label><Input id="pe-f4" value={form.streetName} onChange={(e: any) => update('streetName', e.target.value)} /></div>
              <div><Label htmlFor="pe-f5">Házszám</Label><Input id="pe-f5" value={form.houseNumber} onChange={(e: any) => update('houseNumber', e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label htmlFor="pe-f6">Épület</Label><Input id="pe-f6" value={form.building} onChange={(e: any) => update('building', e.target.value)} /></div>
              <div><Label htmlFor="pe-f7">Lépcsőház</Label><Input id="pe-f7" value={form.staircase} onChange={(e: any) => update('staircase', e.target.value)} /></div>
              <div><Label htmlFor="pe-f8">Emelet</Label><Input id="pe-f8" value={form.floor} onChange={(e: any) => update('floor', e.target.value)} /></div>
            </div>
          </div>

          {/* Szakterületek */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Szakterületek</Label>
            <p className="text-xs text-muted-foreground">A kijelölt szakterületek alapján kap ajánlatkéréseket. Bármikor módosíthatja.</p>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
              {CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${form.categories.includes(cat.id) ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                  onClick={() => toggleCategory(cat.id)}
                >
                  <div className="flex items-center gap-2">
                    <Checkbox checked={form.categories.includes(cat.id)} />
                    <span className="font-medium text-sm">{cat.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Engedélyek */}
          {groups.length > 0 && (
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Engedélyek és jogosultságok</Label>
              <p className="text-xs text-muted-foreground">Minden kiválasztott szakterülethez adja meg a felelős személyt, az engedély típusát és a nyilvántartási számot.</p>
              {groups.map((g, idx) => {
                const gl = form.groupLicenses[g.key] || { licenseType: '', licenseNumber: '', responsiblePerson: '' };
                const sameChecked = idx > 0 && !!gl.samePerson;
                return (
                  <div key={g.key} className="p-3 bg-muted/50 rounded-lg space-y-3">
                    <span className="text-sm font-bold">{g.title}</span>
                    {g.categories.length > 1 && (
                      <p className="text-xs text-muted-foreground">Ez a jogosultság egyszerre lefedi: {g.categories.map((c) => CATEGORY_MAP[c] || c).join(', ')}.</p>
                    )}
                    {idx > 0 && (
                      <div className="flex items-center space-x-2">
                        <Checkbox id={`same-${g.key}`} checked={sameChecked} onCheckedChange={(v: any) => updateGroupLicense(g.key, 'samePerson', !!v)} />
                        <Label htmlFor={`same-${g.key}`} className="text-sm cursor-pointer">A felelős személy ugyanaz, mint az elsődleges felelős személy</Label>
                      </div>
                    )}
                    <div>
                      <Label htmlFor={`lic-person-${g.key}`}>Tevékenységi engedéllyel rendelkező felelős személy neve *</Label>
                      <Input id={`lic-person-${g.key}`} value={sameChecked ? primaryPerson : gl.responsiblePerson} disabled={sameChecked} className={sameChecked ? 'text-muted-foreground' : ''} onChange={(e: any) => updateGroupLicense(g.key, 'responsiblePerson', e.target.value)} />
                    </div>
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
              })}
            </div>
          )}

          {/* Ajánlatkérések és elérés */}
          <div id="eleres" className="space-y-3 scroll-mt-24">
            <ProviderReachFields
              categories={form.categories}
              acceptingCategories={form.acceptingCategories.filter((c) => form.categories.includes(c))}
              onAcceptingChange={(cats) => update('acceptingCategories', cats)}
              acceptsOnline={form.acceptsOnline}
              onAcceptsOnlineChange={(v) => update('acceptsOnline', v)}
              inPersonRadiusKm={form.inPersonRadiusKm}
              onRadiusChange={(v) => update('inPersonRadiusKm', v)}
              city={form.city}
              showPrices
              founder={(profile?.isFounder === true || profile?.isEarly === true) && profile?.founderPriceActive !== false}
            />
          </div>

          {/* Névtelen szakmai profil és felelősségbiztosítás */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Szakmai profil</Label>
            <ProfessionalProfileFields value={extras} onChange={setExtras} categories={form.categories} />
          </div>

          {/* Bemutatkozás */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Bemutatkozás és logó</Label>
            <div><Label htmlFor="pe-f9">Nyújtott szolgáltatások leírása</Label><Textarea id="pe-f9" value={form.servicesDescription} onChange={(e: any) => update('servicesDescription', e.target.value)} rows={3} /></div>
            <div><Label htmlFor="pe-f10">Weboldal (opcionális)</Label><Input id="pe-f10" value={form.website} onChange={(e: any) => update('website', e.target.value)} placeholder="pl. https://sajatcegem.hu" /></div>
            <LanguagePreferences
              languages={form.languages}
              acceptsForeignRequests={form.acceptsForeignRequests}
              onChange={(v) => setForm((p: any) => ({ ...p, ...v }))}
            />
            <div>
              <Label htmlFor="pe-f11">Logó cseréje (opcionális)</Label>
              <Input id="pe-f11" type="file" accept="image/jpeg,image/png" onChange={(e: any) => validateLogo(e.target.files?.[0] ?? null)} />
              <p className="text-xs text-muted-foreground mt-1">
                {profile?.logoPath ? 'Jelenleg van feltöltött logó. ' : ''}JPG vagy PNG, max. 5 MB, min. {LOGO_MIN_PX}×{LOGO_MIN_PX} képpont.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Mégse</Button>
          <Button onClick={handleSave} disabled={loading} loading={loading}><Save className="mr-1 h-4 w-4" /> Mentés</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
