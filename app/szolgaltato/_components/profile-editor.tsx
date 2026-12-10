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
import { CATEGORIES, CATEGORY_MAP, HUNGARIAN_COUNTIES, LICENSE_TYPES, getUncoveredCategories } from '@/lib/constants';
import { CityAutocomplete, isValidCity, normalizeCity } from '@/components/city-autocomplete';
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
    operatingArea: 'NATIONAL',
    operatingCounties: [] as string[],
    operatingCities: '',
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

  // Működési terület – városok (validált) chip-lista.
  const [opCityDraft, setOpCityDraft] = useState('');
  const opCityList = form.operatingCities ? form.operatingCities.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
  const addOpCity = (c: string) => {
    const city = c.trim();
    if (!isValidCity(city)) return;
    if (opCityList.some((x: string) => normalizeCity(x) === normalizeCity(city))) { setOpCityDraft(''); return; }
    update('operatingCities', [...opCityList, city].join(', '));
    setOpCityDraft('');
  };
  const removeOpCity = (c: string) => update('operatingCities', opCityList.filter((x: string) => x !== c).join(', '));

  // Szakterületi blokkok (azonos logika a regisztrációval).
  const LICENSE_GROUPS = (categories: string[]) => {
    const groups: { key: string; title: string; categories: string[] }[] = [];
    if (categories.includes('AUDITOR')) {
      const covered = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR'].filter((c) => categories.includes(c));
      groups.push({ key: 'AUDITOR', title: 'Könyvvizsgáló', categories: covered });
    } else {
      if (categories.includes('ACCOUNTANT')) groups.push({ key: 'ACCOUNTANT', title: 'Könyvelő', categories: ['ACCOUNTANT'] });
      if (categories.includes('TAX_ADVISOR')) groups.push({ key: 'TAX_ADVISOR', title: 'Adózási szakértő', categories: ['TAX_ADVISOR'] });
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
      operatingArea: profile.operatingArea || 'NATIONAL',
      operatingCounties: profile.operatingCounties ?? [],
      operatingCities: (profile.operatingCities ?? []).join(', '),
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
    }));
  };

  const toggleCounty = (county: string) => {
    setForm((p) => ({
      ...p,
      operatingCounties: p.operatingCounties.includes(county) ? p.operatingCounties.filter((c) => c !== county) : [...p.operatingCounties, county],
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
          operatingArea: form.operatingArea,
          operatingCounties: form.operatingCounties,
          operatingCities: form.operatingCities ? form.operatingCities.split(',').map((c) => c.trim()).filter(Boolean) : [],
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
            <div><Label>Cégnév</Label><Input value={form.companyName} onChange={(e: any) => update('companyName', e.target.value)} /></div>
            <div>
              <Label>Adószám</Label>
              <Input value={form.taxNumber} onChange={(e: any) => update('taxNumber', e.target.value)} placeholder="pl. 12345678-2-42" />
              <p className="text-xs text-muted-foreground mt-1">Az adószám alapján az ÁFA-státuszt automatikusan megállapítjuk.</p>
            </div>
          </div>

          {/* Székhely */}
          <div className="rounded-lg border p-3 space-y-3">
            <Label className="text-sm font-semibold">Székhely</Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label>Irányítószám</Label><Input value={form.zipCode} onChange={(e: any) => onZipChange(e.target.value)} inputMode="numeric" maxLength={4} /></div>
              <div className="sm:col-span-2"><Label>Város</Label><CityAutocomplete value={form.city} onChange={(v) => update('city', v)} placeholder="Irányítószám alapján kitöltődik, vagy gépelje be" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2"><Label>Közterület neve</Label><Input value={form.streetName} onChange={(e: any) => update('streetName', e.target.value)} /></div>
              <div><Label>Házszám</Label><Input value={form.houseNumber} onChange={(e: any) => update('houseNumber', e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label>Épület</Label><Input value={form.building} onChange={(e: any) => update('building', e.target.value)} /></div>
              <div><Label>Lépcsőház</Label><Input value={form.staircase} onChange={(e: any) => update('staircase', e.target.value)} /></div>
              <div><Label>Emelet</Label><Input value={form.floor} onChange={(e: any) => update('floor', e.target.value)} /></div>
            </div>
          </div>

          {/* Szakterületek */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Szakterületek</Label>
            <p className="text-xs text-muted-foreground">A kijelölt szakterületek alapján kap megkereséseket. Bármikor módosíthatja.</p>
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
                      <Label>Tevékenységi engedéllyel rendelkező felelős személy neve *</Label>
                      <Input value={sameChecked ? primaryPerson : gl.responsiblePerson} disabled={sameChecked} className={sameChecked ? 'text-muted-foreground' : ''} onChange={(e: any) => updateGroupLicense(g.key, 'responsiblePerson', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label>Engedély típusa</Label>
                        <Select value={gl.licenseType} onValueChange={(v: string) => updateGroupLicense(g.key, 'licenseType', v)}>
                          <SelectTrigger><SelectValue placeholder="Válasszon..." /></SelectTrigger>
                          <SelectContent>
                            {licenseTypesForGroup(g.key).map((lt) => (<SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Nyilvántartási szám</Label>
                        <Input value={gl.licenseNumber} onChange={(e: any) => updateGroupLicense(g.key, 'licenseNumber', e.target.value)} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Működési terület */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Működési terület</Label>
            <RadioGroup value={form.operatingArea} onValueChange={(v: string) => update('operatingArea', v)} className="space-y-2">
              <div className="flex items-center space-x-2"><RadioGroupItem value="NATIONAL" id="pe-op-national" /><Label htmlFor="pe-op-national">Országos</Label></div>
              <div className="flex items-center space-x-2"><RadioGroupItem value="COUNTY" id="pe-op-county" /><Label htmlFor="pe-op-county">Megyék</Label></div>
              <div className="flex items-center space-x-2"><RadioGroupItem value="CITY" id="pe-op-city" /><Label htmlFor="pe-op-city">Városok</Label></div>
            </RadioGroup>
            {form.operatingArea === 'COUNTY' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HUNGARIAN_COUNTIES.map((c) => (
                  <div key={c} className={`p-2 rounded border text-sm cursor-pointer ${form.operatingCounties.includes(c) ? 'border-primary bg-primary/5 font-medium' : 'border-border'}`} onClick={() => toggleCounty(c)}>{c}</div>
                ))}
              </div>
            )}
            {form.operatingArea === 'CITY' && (
              <div className="space-y-2">
                <Label>Városok</Label>
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <CityAutocomplete value={opCityDraft} onChange={setOpCityDraft} onSelect={addOpCity} placeholder="pl. Budapest – kezdje gépelni, majd válasszon" />
                  </div>
                  <Button type="button" variant="outline" onClick={() => addOpCity(opCityDraft)} disabled={!isValidCity(opCityDraft)}>Hozzáad</Button>
                </div>
                <p className="text-xs text-muted-foreground">Csak valós magyar településnevek adhatók meg – több várost is felvehet.</p>
                {opCityList.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {opCityList.map((c: string) => (
                      <span key={c} className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-3 py-1 text-sm">
                        {c}
                        <button type="button" onClick={() => removeOpCity(c)} className="ml-0.5 hover:text-destructive" aria-label={`${c} eltávolítása`}>×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Névtelen szakmai profil és felelősségbiztosítás */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Szakmai profil</Label>
            <ProfessionalProfileFields value={extras} onChange={setExtras} categories={form.categories} />
          </div>

          {/* Bemutatkozás */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Bemutatkozás és logó</Label>
            <div><Label>Nyújtott szolgáltatások leírása</Label><Textarea value={form.servicesDescription} onChange={(e: any) => update('servicesDescription', e.target.value)} rows={3} /></div>
            <div><Label>Weboldal (opcionális)</Label><Input value={form.website} onChange={(e: any) => update('website', e.target.value)} placeholder="pl. https://sajatcegem.hu" /></div>
            <LanguagePreferences
              languages={form.languages}
              acceptsForeignRequests={form.acceptsForeignRequests}
              onChange={(v) => setForm((p: any) => ({ ...p, ...v }))}
            />
            <div>
              <Label>Logó cseréje (opcionális)</Label>
              <Input type="file" accept="image/jpeg,image/png" onChange={(e: any) => validateLogo(e.target.files?.[0] ?? null)} />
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
