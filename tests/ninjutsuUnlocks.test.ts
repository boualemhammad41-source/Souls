import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, syncNarrativeMigration } from '../src/game/narrative/narrative.ts';
import { hydrateSave } from '../src/game/narrative/saveSlots.ts';
import {
  NINJUTSU_ARTS,
  NINJUTSU_MAP,
  BLOODSMOKE_RAD,
  BLOODSMOKE_DUR,
  PUPPETEER_DUR,
  BESTOWAL_DUR,
  BESTOWAL_DMG_MUL,
  BESTOWAL_LIFESTEAL,
  activeNinjutsu,
  hasNinjutsu,
  spentNinjutsuPoints,
} from '../src/game/skills/ninjutsu.ts';
import {
  NINJUTSU_IDS,
  BLOODSMOKE_REQUIRED_DEATHBLOWS,
  NINJUTSU_UNLOCK_SPECS,
  NinjutsuUnlockManager,
  isNinjutsuUnlocked,
  getUnlockedNinjutsu,
  getLockedNinjutsu,
  getNinjutsuUIStatus,
  canUnlockNinjutsu,
  unlockNinjutsu,
  equipNinjutsu,
  sanitizeEquippedNinjutsu,
  recordNinjutsuDeathblow,
  claimBossNinjutsuReward,
  checkSecretNinjutsuProgress,
  ensureNinjutsuUnlocks,
} from '../src/game/skills/ninjutsuUnlocks.ts';

describe('Ninjutsu Progressive Acquisition & Unlock System (47C)', () => {
  it('keeps all 3 original Ninjutsu definitions, costs, and combat constants intact', () => {
    assert.deepEqual(NINJUTSU_IDS, ['bloodsmoke', 'puppeteer', 'bestowal']);
    assert.equal(NINJUTSU_ARTS.length, 3);
    assert.equal(NINJUTSU_MAP.bloodsmoke.cost, 6);
    assert.equal(NINJUTSU_MAP.puppeteer.cost, 5);
    assert.equal(NINJUTSU_MAP.bestowal.cost, 7);
    assert.equal(BLOODSMOKE_RAD, 8.5);
    assert.equal(BLOODSMOKE_DUR, 7.5);
    assert.equal(PUPPETEER_DUR, 22);
    assert.equal(BESTOWAL_DUR, 12);
    assert.equal(BESTOWAL_DMG_MUL, 1.28);
    assert.equal(BESTOWAL_LIFESTEAL, 4);

    // Distinct unlock methods across the 3 techniques
    const methods = new Set(NINJUTSU_IDS.map((id) => NINJUTSU_UNLOCK_SPECS[id].method));
    assert.deepEqual(Array.from(methods).sort(), ['boss_deathblow', 'npc_quest', 'region_secret']);
  });

  it('starts with all 3 Ninjutsu locked and blocks equipping or premature unlocking', () => {
    const sv = defaultSave();
    assert.deepEqual(getUnlockedNinjutsu(sv), []);
    assert.deepEqual(getLockedNinjutsu(sv), ['bloodsmoke', 'puppeteer', 'bestowal']);
    assert.equal(sv.ninjutsuCur, null);
    assert.equal(activeNinjutsu(sv), null);

    for (const id of NINJUTSU_IDS) {
      assert.equal(isNinjutsuUnlocked(sv, id), false);
      assert.equal(hasNinjutsu(sv, id), false);
      const eq = equipNinjutsu(sv, id);
      assert.equal(eq.ok, false);
      const ul = unlockNinjutsu(sv, id);
      assert.equal(ul.ok, false);
      assert.equal(ul.granted, false);
    }

    // Tampered equipped ninjutsu is stripped safely
    sv.ninjutsuCur = 'bestowal';
    assert.equal(sanitizeEquippedNinjutsu(sv), null);
    assert.equal(sv.ninjutsuCur, null);
  });

  it('exposes the 4 UI states and full notice details for locked Ninjutsu', () => {
    const sv = defaultSave();

    // 1. Locked
    const lockedPup = getNinjutsuUIStatus(sv, 'puppeteer');
    assert.equal(lockedPup.state, 'locked');
    assert.equal(lockedPup.canUnlock, false);
    assert.ok(lockedPup.noticeTitle.includes('سحابة') === false && lockedPup.noticeTitle.includes('تقنية الدمية'));
    assert.ok(lockedPup.noticeShortDesc.length > 0);
    assert.ok(lockedPup.noticeEffect.includes('22'));
    assert.ok(lockedPup.noticeCondition.includes('أسرار الحرس الأحمر'));
    assert.ok(lockedPup.noticeStatus.length > 0);

    // 2. In progress
    sv.q.spy_network = 1;
    const progPup = getNinjutsuUIStatus(sv, 'puppeteer');
    assert.equal(progPup.state, 'in_progress');
    assert.equal(progPup.progress.current, 1);
    assert.equal(progPup.progress.target, 4);

    // 3. Available to unlock
    sv.storyItems = ['guard_ledger'];
    sv.claimed = ['cap'];
    sv.q.spy_network = 2;
    const availPup = getNinjutsuUIStatus(sv, 'puppeteer');
    assert.equal(availPup.state, 'available');
    assert.equal(availPup.canUnlock, true);

    // 4. Unlocked
    const unlockedRes = unlockNinjutsu(sv, 'puppeteer');
    assert.equal(unlockedRes.ok, true);
    assert.equal(unlockedRes.status.state, 'unlocked');
    assert.equal(sv.ninjutsuCur, 'puppeteer');
    assert.equal(spentNinjutsuPoints(sv), 0);
  });

  it('unlocks Bloodsmoke strictly on real mb_bamboo defeat + real Deathblows without duplicates', () => {
    const sv = defaultSave();

    // Other boss defeats must never grant Bloodsmoke
    assert.equal(claimBossNinjutsuReward(sv, 'cap').unlocked, false);

    // Real Deathblows alone (before defeating mb_bamboo) move state to in_progress, not available
    for (let i = 0; i < BLOODSMOKE_REQUIRED_DEATHBLOWS; i++) {
      const dbRes = recordNinjutsuDeathblow(sv);
      assert.deepEqual(dbRes.newlyAvailable, []);
    }
    assert.equal(sv.ninjutsuDeathblows, BLOODSMOKE_REQUIRED_DEATHBLOWS);
    assert.equal(getNinjutsuUIStatus(sv, 'bloodsmoke').state, 'in_progress');
    assert.equal(isNinjutsuUnlocked(sv, 'bloodsmoke'), false);

    // Claiming mb_bamboo once deathblow requirement is met grants Bloodsmoke cleanly once
    sv.claimed = ['mb_bamboo'];
    const firstClaim = claimBossNinjutsuReward(sv, 'mb_bamboo');
    assert.equal(firstClaim.unlocked, true);
    assert.equal(isNinjutsuUnlocked(sv, 'bloodsmoke'), true);
    assert.equal(sv.ninjutsuUnlockMeta?.bloodsmoke?.sourceId, 'mb_bamboo');
    assert.equal(spentNinjutsuPoints(sv), 0);

    // Duplicate boss defeat / second claim must be idempotent
    const secondClaim = claimBossNinjutsuReward(sv, 'mb_bamboo');
    assert.equal(secondClaim.unlocked, false);
    assert.deepEqual(getUnlockedNinjutsu(sv), ['bloodsmoke']);

    // Reverse order: mb_bamboo defeated first with <3 Deathblows stays in_progress until 3rd Deathblow
    const sv2 = defaultSave();
    sv2.claimed = ['mb_bamboo'];
    const earlyBoss = claimBossNinjutsuReward(sv2, 'mb_bamboo');
    assert.equal(earlyBoss.unlocked, false);
    assert.equal(earlyBoss.inProgress, true);
    assert.equal(getNinjutsuUIStatus(sv2, 'bloodsmoke').state, 'in_progress');

    recordNinjutsuDeathblow(sv2);
    recordNinjutsuDeathblow(sv2);
    assert.equal(getNinjutsuUIStatus(sv2, 'bloodsmoke').state, 'in_progress');
    const thirdDb = recordNinjutsuDeathblow(sv2);
    assert.deepEqual(thirdDb.newlyAvailable, ['bloodsmoke']);
    assert.equal(canUnlockNinjutsu(sv2, 'bloodsmoke').ok, true);
    assert.equal(NinjutsuUnlockManager.unlock(sv2, 'bloodsmoke').ok, true);
  });

  it('unlocks Bestowal strictly after discovering kokuen_depths seals and secret crypt chest', () => {
    const sv = defaultSave();
    assert.equal(getNinjutsuUIStatus(sv, 'bestowal').state, 'locked');

    sv.seen = [...sv.seen, 'kokuen_depths'];
    sv.keys = ['seal_kokuen_east'];
    assert.equal(getNinjutsuUIStatus(sv, 'bestowal').state, 'in_progress');
    assert.deepEqual(checkSecretNinjutsuProgress(sv).available, []);

    sv.keys = ['seal_kokuen_east', 'seal_kokuen_west'];
    sv.chests = ['chest_secret_crypt'];
    assert.deepEqual(checkSecretNinjutsuProgress(sv).available, ['bestowal']);
    assert.equal(getNinjutsuUIStatus(sv, 'bestowal').state, 'available');

    const res = unlockNinjutsu(sv, 'bestowal');
    assert.equal(res.ok, true);
    assert.equal(isNinjutsuUnlocked(sv, 'bestowal'), true);
    assert.equal(sv.ninjutsuUnlockMeta?.bestowal?.method, 'region_secret');
  });

  it('supports switching equipped Ninjutsu only among unlocked techniques and persists across save/load', () => {
    const sv = defaultSave();
    sv.q.spy_network = 2;
    unlockNinjutsu(sv, 'puppeteer');
    sv.seen = [...sv.seen, 'kokuen_depths'];
    sv.keys = ['seal_kokuen_east', 'seal_kokuen_west'];
    sv.chests = ['chest_secret_crypt'];
    unlockNinjutsu(sv, 'bestowal');

    assert.equal(equipNinjutsu(sv, 'bestowal').ok, true);
    assert.equal(sv.ninjutsuCur, 'bestowal');
    assert.equal(equipNinjutsu(sv, 'bloodsmoke').ok, false);
    assert.equal(sv.ninjutsuCur, 'bestowal');

    const raw = JSON.stringify(sv);
    const loaded = hydrateSave(raw);
    assert.deepEqual(loaded.unlockedNinjutsu, ['puppeteer', 'bestowal']);
    assert.deepEqual(loaded.ninjutsu, ['puppeteer', 'bestowal']);
    assert.equal(loaded.ninjutsuCur, 'bestowal');
    assert.equal(loaded.ninjutsuUnlockMeta?.puppeteer?.method, 'npc_quest');
    assert.equal(loaded.ninjutsuUnlockMeta?.bestowal?.method, 'region_secret');
  });

  it('migrates legacy saves safely without auto-unlocking unearned Ninjutsu or resetting progress', () => {
    const legacy = {
      hp: 95,
      xp: 400,
      sk: ['par1'],
      unlockedTools: [0, 1, 2, 3],
      q: { blade: 2, gate: 1 },
      claimed: ['mb_bamboo'],
      ninjutsu: ['bloodsmoke'],
      ninjutsuCur: 'bloodsmoke',
      free: ['ninjutsu:bloodsmoke'],
    };

    const hydrated = hydrateSave(JSON.stringify(legacy));
    assert.equal(hydrated.xp, 400);
    assert.deepEqual(hydrated.sk, ['par1']);
    assert.deepEqual(hydrated.unlockedNinjutsu, ['bloodsmoke']);
    assert.deepEqual(hydrated.ninjutsu, ['bloodsmoke']);
    assert.equal(hydrated.ninjutsuCur, 'bloodsmoke');
    assert.equal(isNinjutsuUnlocked(hydrated, 'puppeteer'), false);
    assert.equal(isNinjutsuUnlocked(hydrated, 'bestowal'), false);
    assert.equal(spentNinjutsuPoints(hydrated), 0);

    // Ensure idempotent re-run via ensureNinjutsuUnlocks + syncNarrativeMigration
    syncNarrativeMigration(hydrated);
    ensureNinjutsuUnlocks(hydrated);
    assert.deepEqual(hydrated.unlockedNinjutsu, ['bloodsmoke']);
    assert.equal(isNinjutsuUnlocked(hydrated, 'puppeteer'), false);
  });
});
