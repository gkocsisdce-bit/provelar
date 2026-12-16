'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { User, LogOut, LayoutDashboard, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { BRAND_NAME } from '@/lib/brand';

export function Header() {
  const pathname = usePathname();
  // A logó a főoldalra visz; ha már a főoldalon vagyunk, az oldal tetejére görget (különben a kattintásnak nincs látható hatása).
  const onLogoClick = (e: React.MouseEvent) => {
    if (pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  };
  // Kijelentkezés után a böngésző maga navigál a főoldalra (relatív cím), így a proxy mögött
  // futó szerver belső címe (localhost:3000) nem kerülhet az átirányításba.
  const logout = async () => {
    await signOut({ redirect: false });
    window.location.assign('/');
  };
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Desktopon nagyobb logó; görgetéskor visszaméreteződik.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    // Hiszterézis: a fejléc 40 px felett megy össze, és csak 8 px alatt nő vissza. Egyetlen küszöbnél
    // a méretváltozás (16 px) visszalöki a görgetést a küszöb alá, és a fejléc vibrál (Gábor, 2026-12-15).
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 8 : y > 40));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const role = (session?.user as any)?.role;

  return (
    <header className="section-dark sticky top-0 z-50 w-full border-b border-white/10">
      <div className={`mx-auto flex max-w-[1200px] items-center justify-between px-4 transition-[height] duration-200 h-16 ${scrolled ? 'md:h-16' : 'md:h-20'}`}>
        <Link href="/" onClick={onLogoClick} className="flex items-center gap-2.5" aria-label={BRAND_NAME}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark-light-bold.svg" alt="" aria-hidden="true" className={`w-auto transition-[height] duration-200 h-10 ${scrolled ? 'md:h-10' : 'md:h-12'}`} />
          <span className={`font-display font-semibold text-[#F4F5EF] transition-[font-size] duration-200 text-lg ${scrolled ? 'md:text-lg' : 'md:text-xl'}`}>{BRAND_NAME}</span>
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
