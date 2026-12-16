import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { consumeLoginToken } from '@/lib/login-tokens';

// „Legutóbb itt járt”: belépéskor azonnal, egyébként felhasználónként legfeljebb 10 percenként írjuk az adatbázisba.
const lastSeenWrites = new Map<string, number>();
function touchLastSeen(userId: string, force: boolean) {
  const now = Date.now();
  const prev = lastSeenWrites.get(userId) ?? 0;
  if (!force && now - prev < 10 * 60 * 1000) return;
  lastSeenWrites.set(userId, now);
  prisma.user.update({ where: { id: userId }, data: { lastSeenAt: new Date(now) } }).catch(() => {});
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/bejelentkezes',
  },
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Jelszó', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = String(credentials.email).trim();
        // Kisbetűs keresés; a régi, vegyes betűs címmel regisztrált fiókok is beléphessenek.
        const user =
          (await prisma.user.findUnique({ where: { email: email.toLowerCase() } })) ??
          (await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } }));
        if (!user) return null;
        // Jelszó nélküli fióknak nincs használható jelszava (véletlen értékkel van kitöltve).
        if (user.passwordSet === false) return null;
        const isValid = await bcrypt.compare(String(credentials.password), user.password);
        if (!isValid) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status,
        } as any;
      },
    }),
    // Egyszer használható belépőlink (jelszó nélküli ügyfelek, Gábor, 2026-12-16): lib/login-tokens.
    CredentialsProvider({
      id: 'magic',
      name: 'magic',
      credentials: { token: { label: 'Token', type: 'text' } },
      async authorize(credentials) {
        const user = await consumeLoginToken(String(credentials?.token ?? ''));
        if (!user) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role, status: user.status } as any;
      },
    }),
  ],
  callbacks: {
    // Átirányítás mindig relatív címre: a szerver egy proxy mögött a belső címén (127.0.0.1:3000) fut,
    // ezért az abszolút cím rossz domainre vihetné a böngészőt. Külső címre soha nem irányítunk.
    async redirect({ url, baseUrl }: { url: string; baseUrl: string }) {
      if (url.startsWith('/') && !url.startsWith('//')) return url;
      try {
        const u = new URL(url);
        if (u.origin === new URL(baseUrl).origin) return `${u.pathname}${u.search}${u.hash}`;
      } catch {
        /* érvénytelen cím */
      }
      return '/';
    },
    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.status = user.status;
      }
      if (token.id) touchLastSeen(String(token.id), Boolean(user));
      return token;
    },
    async session({ session, token }: any) {
      if (session?.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.status = token.status as string;
      }
      return session;
    },
  },
});
