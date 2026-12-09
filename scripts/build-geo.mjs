// lib/hu-geo.json előállítása a GeoNames magyar irányítószám-adatbázisából.
// Forrás: https://download.geonames.org/export/zip/HU.zip (CC BY 4.0, GeoNames)
// Használat: node scripts/build-geo.mjs <HU.txt elérési útja>
//
// A HU.txt tabulátorral tagolt: ország, irányítószám, település, megye, megyekód, ..., szélesség, hosszúság.
// Településenként az irányítószámok koordinátáinak átlagát vesszük.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) {
  console.error('Használat: node scripts/build-geo.mjs <HU.txt>');
  process.exit(1);
}

const COUNTIES = [
  'Baranya', 'Bács-Kiskun', 'Békés', 'Borsod-Abaúj-Zemplén', 'Csongrád-Csanád', 'Fejér',
  'Győr-Moson-Sopron', 'Hajdú-Bihar', 'Heves', 'Jász-Nagykun-Szolnok', 'Komárom-Esztergom',
  'Nógrád', 'Pest', 'Somogy', 'Szabolcs-Szatmár-Bereg', 'Tolna', 'Vas', 'Veszprém', 'Zala', 'Budapest',
];
const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const countyByPlain = Object.fromEntries(COUNTIES.map((c) => [plain(c), c]));
countyByPlain[plain('Csongrád')] = 'Csongrád-Csanád'; // 2020 előtti név

function mapCounty(raw) {
  const cleaned = String(raw || '').replace(/\s*(vár)?megye$/i, '').trim();
  return countyByPlain[plain(cleaned)] || null;
}

const norm = (name) => String(name).trim().toLocaleLowerCase('hu-HU').replace(/\s+/g, ' ');

const acc = new Map();
const unknownCounties = new Set();
for (const line of fs.readFileSync(src, 'utf8').split('\n')) {
  const f = line.split('\t');
  if (f.length < 11 || f[0] !== 'HU') continue;
  const place = f[2];
  const county = mapCounty(f[3]) || (/^budapest/i.test(place) ? 'Budapest' : null);
  const lat = parseFloat(f[9]);
  const lng = parseFloat(f[10]);
  if (!place || Number.isNaN(lat) || Number.isNaN(lng)) continue;
  if (!county) unknownCounties.add(f[3]);
  const key = /^budapest/i.test(place) ? 'budapest' : norm(place);
  const e = acc.get(key) || { c: county, lat: 0, lng: 0, n: 0 };
  e.lat += lat; e.lng += lng; e.n += 1;
  if (!e.c && county) e.c = county;
  acc.set(key, e);
}

const out = {};
for (const [k, e] of [...acc.entries()].sort(([a], [b]) => a.localeCompare(b, 'hu'))) {
  if (!e.c) continue;
  out[k] = { c: e.c, lat: +(e.lat / e.n).toFixed(4), lng: +(e.lng / e.n).toFixed(4) };
}
fs.writeFileSync(path.join(root, 'lib/hu-geo.json'), JSON.stringify(out));

// Ellenőrzés: a portál településlistájából hány nincs benne.
const cities = JSON.parse(fs.readFileSync(path.join(root, 'lib/hu-cities.json'), 'utf8'));
const missing = cities.filter((c) => !out[/^budapest/i.test(c) ? 'budapest' : norm(c).replace(/\s+\d+\.$/, '')]);
console.log(`Települések: ${Object.keys(out).length}. A portál listájából hiányzik: ${missing.length}.`);
if (missing.length) console.log('Hiányzók (első 30):', missing.slice(0, 30).join(', '));
if (unknownCounties.size) console.log('Fel nem ismert megyenevek:', [...unknownCounties].join(', '));
