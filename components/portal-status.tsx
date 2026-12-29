/**
 * A portál állapotjelzője (gauge) ügyfeleknek és szolgáltatóknak: hol tart a megyénkénti indulás.
 * Egyetlen csík: az első szakasz a szolgáltatói regisztráció (nyitva van, ezért mindig tele),
 * a többi azoknak a megyéknek az arányában töltődik, ahol legalább egy szakterület nyitva van
 * (Gábor, 2026-12-15). A vége az országos lefedettség. Ha minden megyében nyitott valami, nem jelenik meg.
 */
const REG_SHARE = 30; // az első szakasz szélessége (%)

export function PortalStatus({ openCount, allCount, className = '' }: { openCount: number; allCount: number; className?: string }) {
  if (allCount <= 0 || openCount >= allCount) return null;
  const fill = REG_SHARE + ((100 - REG_SHARE) * openCount) / allCount;
  const title = openCount === 0 ? 'Hamarosan indulunk!' : `Elindultunk: ${openCount} megyében már kérhetnek ajánlatot`;

  return (
    <section className={`rounded border border-border bg-card p-3 text-sm sm:p-5 ${className}`} aria-labelledby="portal-status-title">
      <h2 id="portal-status-title" className="font-display text-base font-semibold sm:text-lg">{title}</h2>
      <div
        className="relative mt-2 h-2.5 overflow-hidden sm:mt-3 sm:h-3 rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={allCount}
        aria-valuenow={openCount}
        aria-valuetext={`${openCount} / ${allCount} megyében kérhetnek ajánlatot`}
      >
        <div className="absolute inset-y-0 left-0 rounded-full bg-gold transition-[width] duration-700" style={{ width: `${fill}%` }} />
        {/* A regisztrációs szakasz vége */}
        <span aria-hidden className="absolute inset-y-0 w-0.5 bg-card" style={{ left: `${REG_SHARE}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground sm:hidden">{openCount} / {allCount} megye nyitva</p>
      <div className="mt-2 hidden grid-cols-3 gap-2 text-xs text-muted-foreground sm:grid">
        <span>Szolgáltatói regisztráció</span>
        <span className="text-center">Regionális indulás · {openCount} / {allCount} megye nyitva</span>
        <span className="text-right">Országos lefedettség</span>
      </div>
    </section>
  );
}
