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
  { id: 'emb_aokiba', x: -16, y: 0, z: 138, qty: 3, label: 'تميمة قرية أوكيبا' },
  { id: 'emb_mizunari', x: 18, y: 0, z: 42, qty: 3, label: 'تميمة براري ميزوناري' },
  { id: 'emb_tetsumori', x: 138, y: 0, z: 54, qty: 3, label: 'تميمة حصن تيتسوموري' },
  { id: 'emb_kasumi', x: 96, y: 3.0, z: -38, qty: 3, label: 'تميمة معبد كاسومي' },
  { id: 'emb_namikage', x: -158, y: 0, z: 96, qty: 3, label: 'تميمة ساحل ناميكاغي' },
  { id: 'emb_takehara', x: -78, y: 0, z: 52, qty: 3, label: 'تميمة وادي تاكيهارا' },
  { id: 'emb_takehara_uw', x: -84, y: -2.5, z: 68, qty: 3, label: 'تميمة نهر تاكيهارا المغمورة' },
  { id: 'emb_kagaribi', x: -58, y: 0, z: -26, qty: 3, label: 'تميمة حي كاغاريبي' },
  { id: 'emb_yukitsume', x: 108, y: 7.0, z: -156, qty: 4, label: 'تميمة قمم يوكيتسومي' },
  { id: 'emb_kokuen', x: -24, y: -3.0, z: -142, qty: 4, label: 'تميمة أعماق كوكوين' },
  { id: 'emb_tsukishiro_plaza', x: 14, y: 0, z: -222, qty: 4, label: 'تميمة أسواق تسوكيشيرو' },
  { id: 'emb_tsukishiro_keep', x: -16, y: 3.6, z: -266, qty: 4, label: 'تميمة القصر الإمبراطوري' },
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
