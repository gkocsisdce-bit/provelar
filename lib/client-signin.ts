'use client';

import { signIn, getSession } from 'next-auth/react';

/**
 * Bejelentkezés e-maillel és jelszóval, átirányítás nélkül.
 *
 * Az Auth.js kliens a választ abszolút címként próbálja értelmezni, a szerver viszont (a proxy miatt)
 * szándékosan relatív címet ad vissza, ezért a signIn() hibát dobhat akkor is, ha a belépés sikerült.
 * Ezért a hívás eredménye helyett a munkamenetet ellenőrizzük: be van-e lépve ez a felhasználó.
 */
export async function credentialsSignIn(email: string, password: string): Promise<boolean> {
  try {
    await signIn('credentials', { email, password, redirect: false });
  } catch {
    /* a végeredményt a munkamenet dönti el */
  }
  const session = await getSession();
  const sessionEmail = String(session?.user?.email ?? '').toLowerCase();
  return !!sessionEmail && sessionEmail === email.trim().toLowerCase();
}

/** Belépés egyszer használható belépőtokennel (jelszó nélküli ügyfelek). Igaz, ha utána van munkamenet. */
export async function tokenSignIn(token: string): Promise<boolean> {
  try {
    await signIn('magic', { token, redirect: false });
  } catch {
    /* a végeredményt a munkamenet dönti el */
  }
  const session = await getSession();
  return !!session?.user;
}
