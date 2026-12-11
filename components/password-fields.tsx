'use client';

import { useState } from 'react';
import { Eye, EyeOff, Check, X, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PASSWORD_RULES } from '@/lib/password-policy';

/** Jelszómező szemecskével (megjelenítés) és Caps Lock-figyelmeztetéssel. */
export function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  withIcon = true,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  withIcon?: boolean;
  describedBy?: string;
}) {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const checkCaps = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') setCaps(e.getModifierState('CapsLock'));
  };
  return (
    <div>
      <div className="relative mt-1">
        {withIcon && <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />}
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e: any) => onChange(e.target.value)}
          onKeyDown={checkCaps}
          onKeyUp={checkCaps}
          onBlur={() => setCaps(false)}
          className={`${withIcon ? 'pl-10' : ''} pr-11`}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={describedBy}
          required
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-0 top-0 flex h-full w-11 items-center justify-center text-muted-foreground hover:text-foreground"
          aria-label={show ? 'Jelszó elrejtése' : 'Jelszó megjelenítése'}
          aria-pressed={show}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {caps && (
        <p className="mt-1 text-xs font-medium text-amber-700" role="status">
          A Caps Lock be van kapcsolva.
        </p>
      )}
    </div>
  );
}

function RuleRow({ ok, label, neutral }: { ok: boolean; label: string; neutral?: boolean }) {
  const color = neutral ? 'text-muted-foreground' : ok ? 'text-emerald-700' : 'text-destructive';
  return (
    <li className={`flex items-center gap-2 ${color}`}>
      {ok ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <X className="h-3.5 w-3.5 shrink-0" aria-hidden />}
      <span>{label}</span>
      <span className="sr-only">{ok ? ' – teljesül' : ' – még nem teljesül'}</span>
    </li>
  );
}

/** Jelszó + megerősítés, élő szabálylistával (zöld: teljesül, piros: még nem). */
export function NewPasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
  label = 'Jelszó',
  idPrefix = 'pw',
}: {
  password: string;
  confirm: string;
  onPassword: (v: string) => void;
  onConfirm: (v: string) => void;
  label?: string;
  idPrefix?: string;
}) {
  const started = password.length > 0;
  const match = confirm.length > 0 && confirm === password;
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor={`${idPrefix}-new`}>{label} *</Label>
        <PasswordInput id={`${idPrefix}-new`} value={password} onChange={onPassword} autoComplete="new-password" describedBy={`${idPrefix}-rules`} />
        <ul id={`${idPrefix}-rules`} className="mt-2 grid gap-1 text-xs sm:grid-cols-2" aria-live="polite">
          {PASSWORD_RULES.map((r) => (
            <RuleRow key={r.id} ok={r.test(password)} label={r.label} neutral={!started} />
          ))}
        </ul>
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-confirm`}>{label} még egyszer *</Label>
        <PasswordInput id={`${idPrefix}-confirm`} value={confirm} onChange={onConfirm} autoComplete="new-password" describedBy={`${idPrefix}-match`} />
        <ul id={`${idPrefix}-match`} className="mt-2 text-xs" aria-live="polite">
          <RuleRow ok={match} label="A két jelszó egyezik" neutral={confirm.length === 0} />
        </ul>
      </div>
    </div>
  );
}
