// Közös határidő-segédfüggvények. A megkeresés a lejárat napján 16:00-kor (Europe/Budapest)
// zárul: ezután nem látszik aktívnak és nem lehet rá ajánlatot tenni.

const TZ = 'Europe/Budapest';
const CUTOFF_HOUR = 16;

// Egy adott abszolút időpontra megadja, hány ms-mal tér el az adott időzóna a UTC-től.
function tzOffsetMs(date: Date, tz: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = dtf.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  let hour = parseInt(map.hour, 10);
  if (hour === 24) hour = 0; // néhány környezet 24-et ad éjfélre
  const asUTC = Date.UTC(
    parseInt(map.year, 10),
    parseInt(map.month, 10) - 1,
    parseInt(map.day, 10),
    hour,
    parseInt(map.minute, 10),
    parseInt(map.second, 10),
  );
  return asUTC - date.getTime();
}

// Egy adott időzónabeli fali időből (pl. 16:00 Budapest) abszolút UTC időpontot számol, DST-helyesen.
function zonedWallToUtc(y: number, m: number, d: number, hh: number, mm: number, tz: string): Date {
  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, 0);
  const offset = tzOffsetMs(new Date(utcGuess), tz);
  return new Date(utcGuess - offset);
}

// A megkeresés tényleges zárási időpontja: a (meghosszabbított vagy eredeti) határidő napján 16:00 Budapest szerint.
// Ha nincs határidő, null (nincs automatikus zárás).
export function getOfferCutoff(deadline: Date | null | undefined, extendedDeadline?: Date | null): Date | null {
  const base = extendedDeadline || deadline;
  if (!base) return null;
  const d = new Date(base);
  // A határidő naptári napját Budapest szerint olvassuk ki.
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return zonedWallToUtc(
    parseInt(map.year, 10),
    parseInt(map.month, 10),
    parseInt(map.day, 10),
    CUTOFF_HOUR,
    0,
    TZ,
  );
}

// Igaz, ha a megkeresés már lejárt (a 16:00-os zárás elmúlt).
export function isRequestExpired(
  deadline: Date | null | undefined,
  extendedDeadline?: Date | null,
  now: Date = new Date(),
): boolean {
  const cutoff = getOfferCutoff(deadline, extendedDeadline);
  if (!cutoff) return false;
  return now.getTime() >= cutoff.getTime();
}
