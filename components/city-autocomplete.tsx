'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Check, MapPin, AlertCircle } from 'lucide-react';
import CITIES from '@/lib/hu-cities.json';
import { cn } from '@/lib/utils';

// Ékezet- és kisbetű-érzéketlen normalizálás a kereséshez
export function normalizeCity(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const CITY_LIST = CITIES as string[];
const CITY_NORM_SET = new Set(CITY_LIST.map(normalizeCity));

/** true, ha a megadott szöveg pontosan egy valós magyar településnév (ékezet-érzéketlenül). */
export function isValidCity(value: string): boolean {
  if (!value) return false;
  return CITY_NORM_SET.has(normalizeCity(value));
}

interface CityAutocompleteProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Akkor fut le, amikor a felhasználó a listából választ (kattintás / Enter). */
  onSelect?: (city: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  /** Ha true, hibajelzést mutat, amikor a mező nem üres és nem valós településnév. */
  showInvalid?: boolean;
}

export function CityAutocomplete({
  id,
  value,
  onChange,
  onSelect,
  placeholder = 'Kezdje el gépelni a település nevét…',
  className,
  disabled,
  showInvalid = true,
}: CityAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [touched, setTouched] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const query = normalizeCity(value);
  const suggestions = useMemo(() => {
    if (!query) return [];
    const starts: string[] = [];
    const contains: string[] = [];
    for (const c of CITY_LIST) {
      const n = normalizeCity(c);
      if (n === query) continue; // pontos találatnál nincs mit ajánlani
      if (n.startsWith(query)) starts.push(c);
      else if (n.includes(query)) contains.push(c);
      if (starts.length >= 8) break;
    }
    return [...starts, ...contains].slice(0, 8);
  }, [query]);

  const exactMatch = isValidCity(value);
  const invalid = showInvalid && touched && !open && value.trim().length > 0 && !exactMatch;

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function select(city: string) {
    if (onSelect) {
      onSelect(city);
    } else {
      onChange(city);
    }
    setOpen(false);
    setTouched(true);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      select(suggestions[highlight] ?? suggestions[0]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          value={value}
          disabled={disabled}
          autoComplete="off"
          placeholder={placeholder}
          className={cn(
            'pl-9 pr-9',
            invalid && 'border-destructive focus-visible:ring-destructive',
            exactMatch && value.trim().length > 0 && 'border-green-500',
            className,
          )}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setHighlight(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTouched(true)}
          onKeyDown={onKeyDown}
        />
        {exactMatch && value.trim().length > 0 && (
          <Check className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-green-600" />
        )}
        {invalid && (
          <AlertCircle className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-destructive" />
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-popover py-1 shadow-md">
          {suggestions.map((city, i) => (
            <li key={city}>
              <button
                type="button"
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-2 text-left text-sm',
                  i === highlight ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60',
                )}
                onMouseEnter={() => setHighlight(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  select(city);
                }}
              >
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                {city}
              </button>
            </li>
          ))}
        </ul>
      )}

      {invalid && (
        <p className="mt-1 text-xs text-destructive">
          Kérjük, válasszon a listából egy valós magyar települést.
        </p>
      )}
    </div>
  );
}
