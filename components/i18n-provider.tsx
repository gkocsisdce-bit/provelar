'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { makeT, type TFunction } from '@/lib/i18n';

// A felület nyelve (a piacból, a layout adja át). Kliens komponensekben: const t = useT();
const I18nContext = createContext<{ language: string; t: TFunction }>({ language: 'hu', t: makeT('hu') });

export function I18nProvider({ language, children }: { language: string; children: ReactNode }) {
  const value = useMemo(() => ({ language, t: makeT(language) }), [language]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): TFunction {
  return useContext(I18nContext).t;
}

export function useLanguage(): string {
  return useContext(I18nContext).language;
}
