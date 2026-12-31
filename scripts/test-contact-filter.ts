// Elérhetőség-szűrő: amit tiltani kell, és amit nem (2026-12-31). Futtatás: npx tsx --test scripts/test-contact-filter.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contactInfoKind as k } from '../lib/contact-filter';

const BLOCK: [string, string][] = [
  ['Írjon: kovacs.anna@gmail.com', 'email'], ['kovacs.anna (at) gmail (dot) com', 'email'], ['kovacs [at] iroda [dot] hu', 'email'],
  ['+36 30 123 4567', 'phone'], ['06-30/123-4567', 'phone'], ['06301234567', 'phone'], ['+36301234567', 'phone'],
  ['30 123 4567', 'phone'], ['06 1 234 5678', 'phone'], ['70/123-4567', 'phone'], ['06 62 123 456', 'phone'],
  ['www.kovacsiroda.hu', 'url'], ['https://kovacs-iroda.hu/kapcsolat', 'url'], ['kovacs-iroda.hu', 'url'],
];
const ALLOW = [
  'Díj: 450 000 Ft nettó', '1 250 000 Ft + áfa', '120 000 HUF', '150 000 000 forint ügyérték', 'Ügyérték: 150 000 000',
  'Az ügyérték kb. 25 000 000, a díj ennek 1%-a', '100 200 300 400 számlát kezelünk', 'Határidő: 2026.12.31.', '2026. 12. 31. 16:00',
  'A 2000. évi C. törvény 14. §-a szerint', 'Adószám: 12345678-2-13', 'Cégjegyzékszám: 01-09-123456', 'Bankszámla: 11773016-01234567',
  'Kft., Bt., Zrt. ügyfeleknek is', '3-5 munkanap, 2-3 egyeztetés', '450.000 Ft', '10 000 - 20 000 Ft', 'ÁFA 27%, 5% és 18%', 'ISO 9001:2015',
];
test('elérhetőséget kiszűri', () => { for (const [t, kind] of BLOCK) assert.equal(k(t), kind, t); });
test('ártatlan szöveget átenged', () => { for (const t of ALLOW) assert.equal(k(t), null, t); });
