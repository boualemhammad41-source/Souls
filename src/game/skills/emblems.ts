export const EMBLEM_UNIT_PRICE = 10;
export const EMBLEM_PACK_SIZE = 5;
export const EMBLEM_PACK_PRICE = EMBLEM_UNIT_PRICE * EMBLEM_PACK_SIZE;
export const EMBLEM_BANK_CAP = 99;
export const EMBLEM_REST_FLOOR = 6;

export interface WorldEmblemNode {
  id: string;
  x: number;
  y: number;
  z: number;
  qty: number;
  label: string;
}

// Glowing spirit emblem wisps placed across every valley region.
// Collected wisps replenish carried emblems (overflow goes to the reserve bank)
// and respawn when resting at a Sculptor's Idol.
export const WORLD_EMBLEM_NODES: readonly WorldEmblemNode[] = [
  { id: 'emb_aokiba', x: -48, y: 0, z: 414, qty: 3, label: 'تميمة قرية أوكيبا' },
  { id: 'emb_mizunari', x: 54, y: 0, z: 126, qty: 3, label: 'تميمة براري ميزوناري' },
  { id: 'emb_tetsumori', x: 414, y: 3.2, z: 162, qty: 3, label: 'تميمة حصن تيتسوموري' },
  { id: 'emb_kasumi', x: 288, y: 3.0, z: -114, qty: 3, label: 'تميمة معبد كاسومي' },
  { id: 'emb_namikage', x: -444, y: 0, z: 288, qty: 3, label: 'تميمة ساحل ناميكاغي' },
  { id: 'emb_takehara', x: -234, y: 0, z: 156, qty: 3, label: 'تميمة وادي تاكيهارا' },
  { id: 'emb_takehara_uw', x: -252, y: -2.5, z: 204, qty: 3, label: 'تميمة نهر تاكيهارا المغمورة' },
  { id: 'emb_kagaribi', x: -174, y: 0, z: -78, qty: 3, label: 'تميمة حي كاغاريبي' },
  { id: 'emb_yukitsume', x: 324, y: 7.0, z: -468, qty: 4, label: 'تميمة قمم يوكيتسومي' },
  { id: 'emb_kokuen', x: -72, y: -3.0, z: -426, qty: 4, label: 'تميمة أعماق كوكوين' },
  { id: 'emb_tsukishiro_plaza', x: 42, y: 0, z: -666, qty: 4, label: 'تميمة أسواق تسوكيشيرو' },
  { id: 'emb_tsukishiro_keep', x: -48, y: 3.6, z: -798, qty: 4, label: 'تميمة القصر الإمبراطوري' },
];

export function emblemRoom(carried: number, maxCarried: number, bank: number) {
  const carryRoom = Math.max(0, maxCarried - carried);
  const bankRoom = Math.max(0, EMBLEM_BANK_CAP - bank);
  return {
    carryRoom,
    bankRoom,
    totalRoom: carryRoom + bankRoom,
  };
}

export function canBuyEmblems(
  coin: number,
  carried: number,
  maxCarried: number,
  bank: number,
  price: number
): boolean {
  return coin >= price && emblemRoom(carried, maxCarried, bank).totalRoom > 0;
}

export function fillCarriedPlan(carried: number, maxCarried: number, coin: number) {
  const needed = Math.max(0, maxCarried - carried);
  const affordable = Math.floor(Math.max(0, coin) / EMBLEM_UNIT_PRICE);
  const qty = Math.min(needed, affordable);
  return {
    needed,
    qty,
    fullCost: needed * EMBLEM_UNIT_PRICE,
    buyCost: qty * EMBLEM_UNIT_PRICE,
    canBuy: qty > 0,
  };
}

// Deterministic Spirit Emblem drops balanced around sword-first combat
export function emblemDropForEnemy(
  type: string,
  opts: { isBoss?: boolean; isEliteOrRare?: boolean; isFirst?: boolean; killCount?: number } = {}
): number {
  if (type === 'dummy' || type === 'training') return 0;
  const count = opts.killCount || 1;
  if (opts.isBoss || type === 'boss' || type === 'oni') {
    return opts.isFirst === false ? 4 : 8;
  }
  if (
    opts.isEliteOrRare ||
    type === 'cap' ||
    type === 'mnk' ||
    type.startsWith('mb_') ||
    type.startsWith('rare_')
  ) {
    return opts.isFirst === false ? 3 : 5;
  }
  if (
    type === 'colossus_golem' ||
    type === 'terror_wraith' ||
    type === 'storm_caller' ||
    type === 'iron_dancer' ||
    type === 'armored_knight'
  ) {
    return count % 2 === 0 ? 3 : 2;
  }
  if (type === 'uw_spirit' || type === 'sam' || type === 'spear' || type === 'dual') {
    return count % 2 === 0 ? 2 : 1;
  }
  return count % 3 === 0 ? 2 : 1;
}
