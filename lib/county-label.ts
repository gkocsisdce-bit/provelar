/** A megye neve mondatba illesztve: „Baranya megye”, de „Budapest” (főváros, nem megye). */
export function countyLabel(county: string): string {
  return county === 'Budapest' ? 'Budapest' : `${county} megye`;
}
