import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, syncNarrativeMigration, type SaveState } from '../src/game/narrative/narrative.ts';
import { hydrateSave } from '../src/game/narrative/saveSlots.ts';
import {
  ALL_COMBAT_ART_IDS,
  COMBAT_ART_UNLOCK_SPECS,
  isCombatArtUnlocked,
  getUnlockedCombatArts,
  getLockedCombatArts,
  getCombatArtUIStatus,
  unlockCombatArtViaSkillTree,
  purchaseMerchantCombatArt,
  claimBossCombatArtReward,
  claimScrollCombatArtReward,
  completeNpcCombatArtTraining,
  sanitizeCombatArtSlots,
} from '../src/game/skills/combatArtsUnlocks.ts';
import { COMBAT_ARTS, ART_MOVES, artLevel, spentArtPoints } from '../src/game/skills/combatArts.ts';

describe('Combat Arts Progressive Acquisition & Unlock System', () => {
  it('defines progressive unlock metadata for all 20 Combat Arts across diverse sources', () => {
    assert.equal(ALL_COMBAT_ART_IDS.length, 20);
    assert.equal(COMBAT_ARTS.length, 20);
    const sources = new Set<string>();
    for (const art of COMBAT_ARTS) {
      const spec = COMBAT_ART_UNLOCK_SPECS[art.id];
      assert.ok(spec, `Missing unlock spec for ${art.id}`);
      assert.ok(spec.conditionText.length > 0);
      assert.ok(spec.rationale.length > 0);
      sources.add(spec.source);
    }
    assert.deepEqual(
      Array.from(sources).sort(),
      ['boss', 'merchant', 'npc_quest', 'scroll', 'skill_tree', 'starter']
    );
    // Preserve original combat mechanics constants intact
    assert.equal(ART_MOVES.ichimonji1.dm, 26);
    assert.equal(ART_MOVES.ichimonji1.po, 48);
    assert.equal(ART_MOVES.mortal1.dm, 44);
  });

  it('starts with only whirlwind unlocked and all 19 other Combat Arts locked', () => {
    const sv = defaultSave();
    const unlocked = getUnlockedCombatArts(sv);
    const locked = getLockedCombatArts(sv);
    assert.deepEqual(unlocked, ['whirlwind']);
    assert.equal(locked.length, 19);
    assert.equal(isCombatArtUnlocked(sv, 'whirlwind'), true);
    assert.equal(isCombatArtUnlocked(sv, 'ichimonji'), false);
    assert.equal(isCombatArtUnlocked(sv, 'mortal_draw'), false);
    assert.equal(isCombatArtUnlocked(sv, 'ashina_cross'), false);
  });

  it('exposes the 4 UI states and lock notice data with live progress tracking', () => {
    const sv = defaultSave();
    const hasSkill = (k: string) => (sv.sk || []).includes(k);

    const starterSt = getCombatArtUIStatus(sv, 'whirlwind', hasSkill, 0);
    assert.equal(starterSt.state, 'unlocked');

    const bossLockedSt = getCombatArtUIStatus(sv, 'ichimonji', hasSkill, 5);
    assert.equal(bossLockedSt.state, 'locked');
    assert.ok(bossLockedSt.noticeCondition.includes('رايدن'));

    // One seal collected -> one_mind enters in_progress (1/3)
    sv.keys = ['seal_aokiba'];
    const oneMindProg = getCombatArtUIStatus(sv, 'one_mind', hasSkill, 0);
    assert.equal(oneMindProg.state, 'in_progress');
    assert.equal(oneMindProg.progress.current, 1);
    assert.equal(oneMindProg.progress.target, 3);

    // Give par1 + 2 SP -> mist_guard becomes available
    sv.sk = ['par1'];
    const mistReady = getCombatArtUIStatus(sv, 'mist_guard', hasSkill, 2);
    assert.equal(mistReady.state, 'available');
    assert.equal(mistReady.canUnlockHere, true);
  });

  it('restricts Skill Tree unlocks to Skill Tree arts only and blocks direct boss art unlocks', () => {
    const sv = defaultSave();
    const hasSkill = (k: string) => (sv.sk || []).includes(k);

    // Boss art cannot be bought via Skill Tree
    const bossAttempt = unlockCombatArtViaSkillTree(sv, 'ichimonji', 10, hasSkill);
    assert.equal(bossAttempt.ok, false);
    assert.equal(isCombatArtUnlocked(sv, 'ichimonji'), false);

    // Skill-tree art fails without prereq skill
    const noSkill = unlockCombatArtViaSkillTree(sv, 'mist_guard', 5, hasSkill);
    assert.equal(noSkill.ok, false);

    // Skill-tree art succeeds when par1 + 2 SP met
    sv.sk = ['par1'];
    const okMist = unlockCombatArtViaSkillTree(sv, 'mist_guard', 2, hasSkill);
    assert.equal(okMist.ok, true);
    assert.equal(isCombatArtUnlocked(sv, 'mist_guard'), true);
    assert.equal(artLevel(sv, 'mist_guard'), 1);
    assert.ok(spentArtPoints(sv) >= 2);
  });

  it('handles merchant purchases, world scrolls, boss rewards, and NPC trainings idempotently', () => {
    const sv = defaultSave();
    sv.coin = 300;
    sv.artSlotTier = 2; // 3 equip slots

    // 1. Merchant (Gimpei -> nightjar_slash)
    const buy1 = purchaseMerchantCombatArt(sv, 'gimpei', 'nightjar_slash');
    assert.equal(buy1.ok, true);
    assert.equal(sv.coin, 60);
    assert.equal(isCombatArtUnlocked(sv, 'nightjar_slash'), true);
    // Double purchase prevented
    const buy2 = purchaseMerchantCombatArt(sv, 'gimpei', 'nightjar_slash');
    assert.equal(buy2.ok, false);
    assert.equal(sv.coin, 60);

    // 2. World Scroll (monk_scroll -> praying_strikes, kage_altar_tablet -> spiral_cloud)
    const sc1 = claimScrollCombatArtReward(sv, 'monk_scroll');
    assert.equal(sc1.unlocked, true);
    assert.equal(sc1.artId, 'praying_strikes');
    assert.equal(claimScrollCombatArtReward(sv, 'monk_scroll').unlocked, false);

    // 3. Boss reward (mboss_aokiba -> ashina_cross, mboss_yukitsume -> dragon_flash, mb_tsukishiro_twinblade -> sakura_dance)
    const b1 = claimBossCombatArtReward(sv, 'mboss_aokiba');
    assert.equal(b1.unlocked, true);
    assert.equal(b1.artId, 'ashina_cross');
    assert.equal(claimBossCombatArtReward(sv, 'mboss_aokiba').unlocked, false);

    // 4. NPC Training (ayame -> praying_exorcism requires moon_bell == 2 + praying_strikes)
    const ayameEarly = completeNpcCombatArtTraining(sv, 'ayame', 'praying_exorcism');
    assert.equal(ayameEarly.ok, false);
    sv.q = { ...sv.q, moon_bell: 2 };
    const ayameReady = completeNpcCombatArtTraining(sv, 'ayame', 'praying_exorcism');
    assert.equal(ayameReady.ok, true);
    assert.equal(isCombatArtUnlocked(sv, 'praying_exorcism'), true);

    // 5. NPC Training (enshin -> one_mind requires 2 seals + ashina_cross)
    sv.keys = ['seal_aokiba'];
    assert.equal(completeNpcCombatArtTraining(sv, 'enshin', 'one_mind').ok, false);
    sv.keys = ['seal_aokiba', 'seal_kasumi'];
    assert.equal(completeNpcCombatArtTraining(sv, 'enshin', 'one_mind').ok, true);
    assert.equal(isCombatArtUnlocked(sv, 'one_mind'), true);
  });

  it('sanitizes slots so locked Combat Arts can never remain equipped and preserves legacy saves safely', () => {
    const sv = defaultSave();
    sv.artSlots = ['mortal_draw', 'dragon_flash', 'whirlwind'];
    sv.artCur = 1;
    sanitizeCombatArtSlots(sv);
    assert.deepEqual(sv.artSlots, ['whirlwind']);
    assert.equal(sv.artCur, 0);

    // Legacy save with upgraded ichimonji & defeated mb_bamboo, but without unlockedArts array
    const legacy = defaultSave() as Partial<SaveState>;
    delete legacy.unlockedArts;
    delete legacy.artUnlockMeta;
    delete legacy.artPurchased;
    legacy.artsLv = { whirlwind: 1, ichimonji: 3 };
    legacy.artSlots = ['ichimonji', 'whirlwind'];
    legacy.artSlotTier = 1;
    legacy.claimed = ['mb_bamboo'];

    const hydrated = hydrateSave(JSON.stringify(legacy));
    syncNarrativeMigration(hydrated);
    assert.equal(isCombatArtUnlocked(hydrated, 'whirlwind'), true);
    assert.equal(isCombatArtUnlocked(hydrated, 'ichimonji'), true);
    assert.equal(artLevel(hydrated, 'ichimonji'), 3);
    assert.equal(isCombatArtUnlocked(hydrated, 'floating_passage'), true);
    assert.equal(isCombatArtUnlocked(hydrated, 'mortal_draw'), false);
    assert.equal(isCombatArtUnlocked(hydrated, 'dragon_flash'), false);
    assert.ok(hydrated.artSlots.includes('ichimonji'));

    // Round-trip save preservation
    const roundTripped = hydrateSave(JSON.stringify(hydrated));
    assert.deepEqual(roundTripped.unlockedArts, hydrated.unlockedArts);
    assert.equal(artLevel(roundTripped, 'ichimonji'), 3);
    assert.equal(isCombatArtUnlocked(roundTripped, 'mortal_draw'), false);
  });
});
