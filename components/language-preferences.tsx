'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { LANGUAGE_OPTIONS } from '@/lib/languages';
import { useT } from '@/components/i18n-provider';

// Szolgáltatói beállítás: milyen nyelveken fogad kérést, és fogad-e más országból érkező kérést.
// A regisztrációban és a profilszerkesztőben is ezt használjuk.
export function LanguagePreferences({
  languages,
  acceptsForeignRequests,
  onChange,
}: {
  languages: string[];
  acceptsForeignRequests: boolean;
  onChange: (v: { languages: string[]; acceptsForeignRequests: boolean }) => void;
}) {
  const t = useT();
  const toggle = (code: string, on: boolean) => {
    const next = on ? Array.from(new Set([...languages, code])) : languages.filter((l) => l !== code);
    onChange({ languages: next, acceptsForeignRequests });
  };
  return (
    <div className="space-y-4">
      <div>
        <Label>{t('languages.title')} *</Label>
        <p className="text-xs text-muted-foreground mt-1">{t('languages.help')}</p>
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LANGUAGE_OPTIONS.map((o) => (
            <label key={o.code} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={languages.includes(o.code)} onCheckedChange={(v) => toggle(o.code, !!v)} />
              {o.label}
            </label>
          ))}
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm cursor-pointer">
        <Checkbox
          className="mt-0.5"
          checked={acceptsForeignRequests}
          onCheckedChange={(v) => onChange({ languages, acceptsForeignRequests: !!v })}
        />
        <span>
          {t('languages.foreign')}
          <span className="block text-xs text-muted-foreground">{t('languages.foreignHelp')}</span>
        </span>
      </label>
    </div>
  );
}
