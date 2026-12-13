'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { User, LogOut, LayoutDashboard, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { BRAND_NAME } from '@/lib/brand';
import { useT } from '@/components/i18n-provider';

export function Header() {
  const t = useT();
  // Kijelentkezés után a böngésző maga navigál a főoldalra (relatív cím), így a proxy mögött
  // futó szerver belső címe (localhost:3000) nem kerülhet az átirányításba.
  const logout = async () => {
    await signOut({ redirect: false });
    window.location.assign('/');
  };
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const role = (session?.user as any)?.role;

  return (
    <header className="section-dark sticky top-0 z-50 w-full border-b border-white/10">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark-light.svg" alt="" aria-hidden="true" className="h-10 w-auto" />
          <span className="flex flex-col leading-tight">
            <span className="font-display text-lg font-semibold text-[#F4F5EF]">{BRAND_NAME}</span>
            <span className="hidden sm:block text-xs text-[#F4F5EF]/65">{t('brand.tagline')}</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-3">
          {!session ? (
            <>
              <Link href="/bejelentkezes">
                <Button size="sm" variant="gold">Bejelentkezés</Button>
              </Link>
            </>
          ) : (
            <>
              <Link href={role === 'PROFESSIONAL' ? '/szolgaltato' : role === 'ADMIN' ? '/admin' : '/ugyfel'}>
                <Button variant="ghost" size="sm" className="text-[#F4F5EF] hover:bg-white/10 hover:text-[#F4F5EF]">
                  <LayoutDashboard className="mr-1 h-4 w-4" /> Vezérlőpult
                </Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline-light" size="sm">
                    <User className="mr-1 h-4 w-4" /> {session?.user?.name ?? 'Fiók'}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => logout()}>
                    <LogOut className="mr-2 h-4 w-4" /> Kijelentkezés
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </nav>

        {/* Mobile menu button */}
        <button type="button" className="md:hidden -mr-2 p-3 text-[#F4F5EF]" aria-label={mobileOpen ? 'Menü bezárása' : 'Menü'} aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 px-4 py-3 space-y-2">
          {!session ? (
            <>
              <Link href="/bejelentkezes" className="block" onClick={() => setMobileOpen(false)}>
                <Button variant="gold" className="w-full">Bejelentkezés</Button>
              </Link>
            </>
          ) : (
            <>
              <Link href={role === 'PROFESSIONAL' ? '/szolgaltato' : role === 'ADMIN' ? '/admin' : '/ugyfel'} className="block" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" className="w-full justify-start text-[#F4F5EF] hover:bg-white/10 hover:text-[#F4F5EF]">Vezérlőpult</Button>
              </Link>
              <Button variant="ghost" className="w-full justify-start text-[#F4F5EF] hover:bg-white/10 hover:text-[#F4F5EF]" onClick={() => { setMobileOpen(false); logout(); }}>
                <LogOut className="mr-2 h-4 w-4" /> Kijelentkezés
              </Button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
