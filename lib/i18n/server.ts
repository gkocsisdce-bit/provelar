import { getCurrentMarket } from '@/lib/markets';
import { makeT } from './index';

/** Szerveroldali fordító az aktuális kérés piacának nyelvén. */
export async function getServerT() {
  const market = await getCurrentMarket();
  return makeT(market.language);
}
