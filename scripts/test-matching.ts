// Párosítási szabályok automatikus tesztjei (Gábor, 2026-12-14). Futtatás: npx tsx --test scripts/test-matching.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reachOf, distanceKm } from '@/lib/geo';
import { ineligibilityReason, isEligible, matchingCategories } from '@/lib/eligibility';
import { geoFromBody } from '@/lib/request-geo';
import { monthKey, priceNetFor } from '@/lib/pricing';
import { localCountiesOf, countiesCoveredBy } from '@/lib/launch-geo';

const prof = (over: any = {}) => ({
  country: 'HU', languages: ['hu'], acceptsForeignRequests: false, clientSegments: [], lawyerSubAreas: [],
  acceptsOnline: true, inPersonRadiusKm: 30, city: 'Csomád',
  categories: [{ category: 'TAX_ADVISOR', acceptingRequests: true }],
  ...over,
});
const req = (over: any = {}) => ({ categories: ['TAX_ADVISOR'], targetCountry: 'HU', originMarket: 'HU', language: 'hu', ...over });
const inPerson = (city: string, maxKm: string | number) =>
  req(geoFromBody({ remoteAccepted: 'in_person', officeLocation: city, maxDistanceKm: String(maxKm) }));

test('Ajka, személyes, 20 km → a csomádi szolgáltató NEM kapja meg (Gábor esete)', () => {
  const d = distanceKm('Ajka', 'Csomád')!;
  assert.ok(d > 130, `Ajka–Csomád légvonalban ${d} km`);
  assert.equal(isEligible(inPerson('Ajka', 20), prof()), false);
  assert.equal(isEligible(inPerson('Ajka', 20), prof({ inPersonRadiusKm: 999 })), false, 'a szolgáltató nagy körzete sem írja felül az ügyfél 20 km-ét');
});

test('Ajka, személyes, 20 km → a devecseri (kb. 9 km) szolgáltató megkapja', () => {
  const r = reachOf(inPerson('Ajka', 20), prof({ city: 'Devecser' }));
  assert.equal(r.ok, true);
  assert.equal(r.mode, 'in_person');
  assert.ok(r.distanceKm! < 20);
});

test('Személyes: a szolgáltató körzete is korlát (ügyfél 50 km, szolgáltató 10 km, távolság ~27 km)', () => {
  assert.ok(distanceKm('Ajka', 'Veszprém')! > 20);
  assert.equal(isEligible(inPerson('Ajka', 50), prof({ city: 'Veszprém', inPersonRadiusKm: 10 })), false);
  assert.equal(isEligible(inPerson('Ajka', 50), prof({ city: 'Veszprém', inPersonRadiusKm: 30 })), true);
});

test('Személyes, „nem számít” → csak a szolgáltató körzete dönt', () => {
  assert.equal(isEligible(inPerson('Ajka', 'ANY'), prof({ city: 'Veszprém', inPersonRadiusKm: 30 })), true);
  assert.equal(isEligible(inPerson('Ajka', 'ANY'), prof({ inPersonRadiusKm: 100 })), false, 'Csomád >130 km');
  assert.equal(isEligible(inPerson('Ajka', 'ANY'), prof({ inPersonRadiusKm: 999 })), true);
});

test('Személyes munkát nem vállaló szolgáltató (0 km) személyes kérést nem kap', () => {
  assert.equal(isEligible(inPerson('Gödöllő', 50), prof({ inPersonRadiusKm: 0 })), false);
});

test('Ismeretlen település: nem küldünk (sem az ügyfél, sem a szolgáltató oldalán)', () => {
  assert.equal(isEligible(inPerson('Nincsilyenfalva', 50), prof()), false);
  assert.equal(isEligible(inPerson('Gödöllő', 50), prof({ city: 'Nincsilyenfalva' })), false);
  assert.equal(isEligible(inPerson('Gödöllő', 50), prof({ city: null })), false);
});

test('Megyehatár nem számít: a közeli, de más megyei szolgáltató megkapja', () => {
  // Csomád (Pest) – Vác (Pest) és Csomád – Hatvan (Heves): csak a km dönt.
  const d = distanceKm('Csomád', 'Hatvan')!;
  assert.equal(isEligible(inPerson('Hatvan', 50), prof()), d <= 30);
  assert.equal(isEligible(inPerson('Hatvan', 50), prof({ inPersonRadiusKm: 50 })), d <= 50);
});

test('Online kérés: országos, de csak annak, aki vállal online munkát', () => {
  const r = req(geoFromBody({ remoteAccepted: 'online' }));
  assert.equal(isEligible(r, prof()), true);
  assert.equal(isEligible(r, prof({ acceptsOnline: false })), false);
  assert.equal(ineligibilityReason(r, prof({ acceptsOnline: false })), 'area');
});

test('„Ezekre várok ajánlatkérést”: kikapcsolt szakterületre nem jön kérés', () => {
  const r = req(geoFromBody({ remoteAccepted: 'online' }));
  const p = prof({ categories: [{ category: 'TAX_ADVISOR', acceptingRequests: false }, { category: 'ACCOUNTANT', acceptingRequests: true }] });
  assert.equal(isEligible(r, p), false);
  assert.deepEqual(matchingCategories(req({ ...r, categories: ['ACCOUNTANT'] }), p), ['ACCOUNTANT']);
});

test('Közös könyvelés+adó kérés: mindkét szakterületre kérést kell várnia', () => {
  const r = req({ ...geoFromBody({ remoteAccepted: 'online' }), categories: ['ACCOUNTANT', 'TAX_ADVISOR'] });
  const both = prof({ categories: [{ category: 'ACCOUNTANT' }, { category: 'TAX_ADVISOR' }] });
  const oneOff = prof({ categories: [{ category: 'ACCOUNTANT' }, { category: 'TAX_ADVISOR', acceptingRequests: false }] });
  assert.deepEqual(matchingCategories(r, both).sort(), ['ACCOUNTANT', 'TAX_ADVISOR']);
  assert.equal(isEligible(r, oneOff), false);
});

test('Régi, megyés kérés: a székhely megyéje dönt, országos szolgáltató nem csúszik át', () => {
  const r = req({ remoteAccepted: 'in_person', geoScope: 'COUNTY', geoCounties: ['Veszprém'] });
  assert.equal(isEligible(r, prof()), false, 'Csomád Pest megyében van');
  assert.equal(isEligible(r, prof({ city: 'Ajka' })), true);
});

test('Díjak és hónap', () => {
  // Listaár, illetve alapítói ár a díjmentes időszak kezdetétől 2 évig (Gábor, 2026-12-16).
  assert.equal(priceNetFor('ACCOUNTANT'), 5900);
  assert.equal(priceNetFor('LAWYER'), 22900);
  const f = { isFounder: true, subscription: { trialStartedAt: new Date('2027-01-10T10:00:00Z') } };
  assert.equal(priceNetFor('ACCOUNTANT', f, new Date('2028-12-31T10:00:00Z')), 3900);
  assert.equal(priceNetFor('TAX_ADVISOR', f, new Date('2029-01-09T10:00:00Z')), 7900);
  assert.equal(priceNetFor('TAX_ADVISOR', f, new Date('2029-01-11T10:00:00Z')), 11900);
  assert.equal(priceNetFor('AUDITOR', { isFounder: true, subscription: { trialStartedAt: null } }), 12900);
  assert.equal(priceNetFor('AUDITOR', { isFounder: false, subscription: null }), 18900);
  // Korai csatlakozó: a díjmentes időszak végétől 6 hónapig alapítói ár.
  const e = { isEarly: true, subscription: { trialStartedAt: new Date('2027-01-10T10:00:00Z'), trialEnd: new Date('2027-02-10T10:00:00Z') } };
  assert.equal(priceNetFor('LAWYER', e, new Date('2027-08-09T10:00:00Z')), 14900);
  assert.equal(priceNetFor('LAWYER', e, new Date('2027-08-11T10:00:00Z')), 22900);
  // Budapesti idő szerint: dec. 31. 23:30 UTC már január.
  assert.equal(monthKey(new Date('2026-12-31T23:30:00Z')), '2027-01');
  assert.equal(monthKey(new Date('2026-12-31T22:30:00Z')), '2026-12');
});

test('Megyei létszám: a székhely megyéje; online szolgáltató máshol országosként', () => {
  assert.deepEqual(localCountiesOf({ city: 'Csomád' }), ['Pest']);
  assert.equal(countiesCoveredBy({ city: 'Csomád', acceptsOnline: true }).length, 20);
  assert.deepEqual(countiesCoveredBy({ city: 'Csomád', acceptsOnline: false }), ['Pest']);
});

test('Címzettkorlát és sorrend: közelség, pontos illeszkedés, forgó elosztás, aktivitás', async () => {
  const { rankRecipients, capFor, parseCaps } = await import('@/lib/distribution');
  const req = { ...inPerson('Gödöllő', 'ANY'), clientSegment: 'SME' };
  const P = (id: string, city: string, segs: string[] = []) => ({ ...prof({ id, city, inPersonRadiusKm: 100, clientSegments: segs }) });
  const a = P('a', 'Gödöllő', ['SME']);     // 0 km, pontos
  const b = P('b', 'Gödöllő');              // 0 km, „mindent vállal”
  const c = P('c', 'Budapest', ['SME']);    // ~26 km, pontos
  const d = P('d', 'Gödöllő', ['SME']);     // 0 km, pontos, de nemrég kapott kérést
  const stats = new Map<string, any>([['a', { lastDeliveryAt: 1000 }], ['d', { lastDeliveryAt: 9000 }], ['b', {}], ['c', {}]]);
  const order = rankRecipients(req, [c, d, b, a], stats).map((p) => p.id);
  assert.deepEqual(order, ['a', 'd', 'b', 'c']);
  // Aktivitás csak döntetlennél: azonos szinten a magasabb ajánlatadási arány előbb.
  const e = P('e', 'Gödöllő', ['SME']);
  const f = P('f', 'Gödöllő', ['SME']);
  const st2 = new Map<string, any>([['e', { lastDeliveryAt: null, offerRate: 0.1 }], ['f', { lastDeliveryAt: null, offerRate: 0.8 }]]);
  assert.deepEqual(rankRecipients(req, [e, f], st2).map((p) => p.id), ['f', 'e']);
  // Korlát: alap 12, közös kérésnél a szigorúbb.
  assert.equal(capFor(['ACCOUNTANT'], parseCaps(null)), 12);
  assert.equal(capFor(['ACCOUNTANT', 'TAX_ADVISOR'], parseCaps('{"ACCOUNTANT":15,"TAX_ADVISOR":8}')), 8);
});

// ---- Szakmánkénti nyitás (2026-12-15) ----
import { checkCatGate, closedByMinimum, onlineCats as onlineCatsOf, openCatsIn } from '../lib/launch-cats';

test('szakmánkénti nyitás: nyitott megyében a zárt szakterület nem kérhető személyesen', () => {
  const s = { openCounties: ['Budapest'], closedCats: { Budapest: ['AUDITOR', 'LAWYER'] } };
  assert.deepEqual(openCatsIn(s, 'Budapest'), ['ACCOUNTANT', 'TAX_ADVISOR']);
  assert.deepEqual(openCatsIn(s, 'Pest'), []);
  assert.deepEqual(checkCatGate(s, 'Budapest', ['ACCOUNTANT'], false), { ok: true });
  const r = checkCatGate(s, 'Budapest', ['ACCOUNTANT', 'LAWYER'], false);
  assert.equal(r.ok, false);
  assert.ok(!r.ok && r.reason === 'cats' && r.cats.join() === 'LAWYER' && r.onlineWouldHelp === false);
  // online sem segít, ha sehol nincs nyitva
  assert.equal(checkCatGate(s, 'Budapest', ['LAWYER'], true).ok, false);
});

test('szakmánkénti nyitás: online kérés megy, ha a szakterület máshol nyitva van', () => {
  const s = { openCounties: ['Budapest', 'Baranya'], closedCats: { Budapest: ['LAWYER'] } };
  assert.deepEqual(onlineCatsOf(s), ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER']);
  const r = checkCatGate(s, 'Budapest', ['LAWYER'], false);
  assert.ok(!r.ok && r.reason === 'cats' && r.onlineWouldHelp === true);
  assert.equal(checkCatGate(s, 'Budapest', ['LAWYER'], true).ok, true);
  // zárt megyéből: személyesen nem, online igen
  const z = checkCatGate(s, 'Pest', ['ACCOUNTANT'], false);
  assert.ok(!z.ok && z.reason === 'county');
  assert.equal(checkCatGate(s, 'Pest', ['ACCOUNTANT'], true).ok, true);
});

test('szakmánkénti nyitás: megnyitáskor a minimum alatti szakterületek zárva maradnak', () => {
  assert.deepEqual(closedByMinimum([
    { cat: 'ACCOUNTANT', count: 9, min: 9 }, { cat: 'TAX_ADVISOR', count: 4, min: 3 },
    { cat: 'AUDITOR', count: 1, min: 3 }, { cat: 'LAWYER', count: 0, min: 6 },
  ]), ['AUDITOR', 'LAWYER']);
});

// ---- Helyi aloldalak (2026-12-15) ----
import { SEO_LOCATIONS, SEO_PROFESSIONS, allSeoPaths } from '../lib/seo-pages';
import { HUNGARIAN_COUNTIES } from '../lib/constants';

test('helyi aloldalak: minden megye lefedve, egyedi útvonalak', () => {
  for (const l of SEO_LOCATIONS) assert.ok(HUNGARIAN_COUNTIES.includes(l.county), l.county);
  assert.deepEqual([...new Set(SEO_LOCATIONS.map((l) => l.county))].sort(), [...HUNGARIAN_COUNTIES].sort());
  const paths = allSeoPaths();
  assert.equal(new Set(paths).size, paths.length);
  assert.equal(paths.length, SEO_PROFESSIONS.length * (SEO_LOCATIONS.length + 1));
});

import { LOCAL_FACTS, localSentences } from '../lib/seo-local';

test('helyi tények: minden helyszínhez van, szakmánként más mondat, nincs „vármegye”', () => {
  for (const l of SEO_LOCATIONS) {
    const f = LOCAL_FACTS[l.slug];
    assert.ok(f, `hiányzik: ${l.slug}`);
    for (const t of [f.ksh, f.nav, f.law, f.audit]) assert.ok(!/vármegy/i.test(t), `${l.slug}: ${t}`);
    for (const p of SEO_PROFESSIONS) assert.ok(localSentences(p.slug, l.slug).length > 0);
  }
  const texts = SEO_LOCATIONS.map((l) => LOCAL_FACTS[l.slug].ksh);
  assert.equal(new Set(texts).size, texts.length);
});

import { visibleArticles, publishedArticles } from '../lib/articles';

test('cikkek: minden fájl beolvasható, érvényes szakterület, egyedi cím', () => {
  const all = visibleArticles();
  const files = require('fs').readdirSync('content/cikkek').filter((f: string) => f.endsWith('.md') && !f.startsWith('_'));
  assert.equal(all.length, files.length, 'minden cikkfájl hibátlanul beolvasható');
  const profs = new Set(SEO_PROFESSIONS.map((p) => p.slug));
  for (const a of all) {
    assert.ok(profs.has(a.profession), `${a.slug}: ${a.profession}`);
    assert.ok(a.description.length > 40, a.slug);
    assert.match(a.updated, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(new Set(all.map((a) => a.title)).size, all.length);
  assert.ok(publishedArticles().every((a) => a.status === 'validalt'));
});

import { isPublicPath, waitlistTarget } from '../lib/public-pages';
import { badgeTargets, badgeHtml } from '../lib/badge';

test('nyilvános oldalak: a tartalom szabad, a portál zárt, a belépési pontok a feliratkozó oldalra visznek', () => {
  for (const p of ['/', '/cikkek', '/cikkek/kata-2027', '/konyvelo', '/konyvelo/szeged', '/ugyved/budapest', '/aszf', '/hamarosan',
    '/robots.txt', '/sitemap.xml', '/logo.svg', '/_next/static/x.js', '/api/waitlist', '/api/auth/session']) {
    assert.ok(isPublicPath(p), p);
  }
  for (const p of ['/admin', '/ugyfel', '/szolgaltato', '/igeny', '/bejelentkezes', '/api/offers', '/api/admin/launch', '/konyvelok', '/d/abc']) {
    assert.ok(!isPublicPath(p), p);
  }
  assert.equal(waitlistTarget('/igeny', 'Pest'), '/hamarosan?kinek=ugyfel&megye=Pest');
  assert.equal(waitlistTarget('/szolgaltato-regisztracio', null), '/hamarosan?kinek=szakember');
  assert.equal(waitlistTarget('/bejelentkezes', null), '/hamarosan');
  assert.equal(waitlistTarget('/admin', null), null);
});

test('jelvény: a szakterület helyi oldalára mutat, a kód biztonságos', () => {
  const t = badgeTargets(['ACCOUNTANT', 'TAX_ADVISOR'], 'Csongrád-Csanád', 'https://provelar.hu/');
  assert.deepEqual(t.map((x) => x.url), ['https://provelar.hu/adotanacsado/szeged', 'https://provelar.hu/konyvelo/szeged']);
  assert.equal(badgeTargets(['LAWYER'], null, 'https://provelar.hu')[0].url, 'https://provelar.hu/ugyved');
  assert.equal(badgeTargets([], null, 'https://provelar.hu')[0].url, 'https://provelar.hu/');
  const html = badgeHtml('https://provelar.hu/konyvelo/szeged?a="x"', 'sotet', 'https://provelar.hu');
  assert.ok(html.includes('src="https://provelar.hu/jelveny-sotet.svg"'));
  assert.ok(!html.includes('"x"'), 'idézőjel kódolva');
});

import { bonusEligible, inviteLink, invitePlainText, inviteEmailHtml, mailtoHref, cleanDisplayName } from '../lib/referral-invite-text';

test('meghívó: 14 napos jutalomhatár, link, szövegek', () => {
  const sent = new Date('2027-01-01T10:00:00Z');
  assert.ok(bonusEligible(sent, new Date('2027-01-15T09:00:00Z')));
  assert.ok(!bonusEligible(sent, new Date('2027-01-15T11:00:00Z')));
  assert.ok(!bonusEligible(null, new Date()));
  assert.equal(inviteLink('https://provelar.hu/', 'ABC123', 'ff00'), 'https://provelar.hu/szolgaltato-regisztracio?ajanlo=ABC123&m=ff00');
  assert.ok(invitePlainText('ICTEUROPA Kft.', 'https://x').includes('Ajánló: ICTEUROPA Kft.'));
  assert.ok(!inviteEmailHtml('<b>X</b>', 'https://x', '<script>').includes('<script>'));
  assert.ok(mailtoHref('a@b.hu', 'Tárgy', 'Szöveg & link').startsWith('mailto:a%40b.hu?subject='));
  assert.equal(cleanDisplayName('  Kovács   Anna '), 'Kovács Anna');
});

import { halfPrice } from '../lib/pricing';
test('félárú hónap: a díj fele, egész forintra', () => {
  assert.equal(halfPrice(4900), 2450);
  assert.equal(halfPrice(2900), 1450);
  assert.equal(halfPrice(14900), 7450);
});

test('Régiók, regionális célok és beküldés előtti elérhetőség', async () => {
  const { REGIONS, REGION_COUNTIES, regionOf } = await import('../lib/regions');
  const { HUNGARIAN_COUNTIES } = await import('../lib/constants');
  const { DEFAULT_TARGETS, totalFounderSlots, groupOf } = await import('../lib/launch-targets');
  const { countyAvailability } = await import('../lib/county-availability');
  const { geoFromBody } = await import('../lib/request-geo');
  // Minden megye pontosan egy régióban.
  const all = REGIONS.flatMap((r) => REGION_COUNTIES[r]);
  assert.equal(all.length, 20);
  assert.deepEqual([...all].sort(), [...HUNGARIAN_COUNTIES].sort());
  assert.equal(regionOf('Zala'), 'Nyugat');
  assert.equal(regionOf('Békés'), 'Del');
  assert.equal(groupOf('Nógrád'), 'Kelet');
  assert.equal(totalFounderSlots(DEFAULT_TARGETS), 152);
  // Elérhetőség: Zalában nincs ügyvéd, de a régióban (Győr) van; könyvvizsgáló a régióban sincs.
  const profs = [{ county: 'Győr-Moson-Sopron', cats: ['LAWYER'] }, { county: 'Zala', cats: ['ACCOUNTANT'] }];
  const a = countyAvailability('Zala', ['ACCOUNTANT', 'LAWYER', 'AUDITOR'], profs);
  assert.equal(a.region, 'Nyugat');
  assert.deepEqual(a.missingInCounty, ['LAWYER', 'AUDITOR']);
  assert.deepEqual(a.missingInRegion, ['AUDITOR']);
  // Régió választása: személyes, a régió megyéi, távolság nélkül.
  const g = geoFromBody({ remoteAccepted: 'in_person', geoScopeChoice: 'REGION', launchCounty: 'Zala', maxDistanceKm: '20', officeLocation: 'Keszthely' });
  assert.equal(g.geoScope, 'COUNTY');
  assert.equal(g.maxDistanceKm, null);
  assert.deepEqual(g.geoCounties, REGION_COUNTIES.Nyugat);
  const n = geoFromBody({ remoteAccepted: 'in_person', maxDistanceKm: '20', officeLocation: 'Keszthely', launchCounty: 'Zala' });
  assert.equal(n.geoScope, 'DISTANCE');
});
