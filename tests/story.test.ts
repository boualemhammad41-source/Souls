import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultSave,
  PROGRESSION_KEYS,
  CHESTS,
  STORY_ITEMS,
  LORE_ENTRIES,
  REGION_GOALS,
  QUESTS,
  NPCS,
  getRegionProgress,
  checkRegionCompletions,
  unlockLore,
  addWorldEvent,
} from '../src/game/narrative/narrative.ts';
import {
  ENDINGS,
  CUTSCENES,
  KINGDOM_FACTIONS,
  REGION_LORE_ROLES,
  SECRET_ENDING_SEALS_REQ,
  SECRET_ENDING_TABLETS,
  checkSecretEndingProgress,
} from '../src/game/narrative/storyData.ts';
import { STORY_INTRO_SCENES } from '../src/game/narrative/flowData.ts';
import { KAGETSURO_REGIONS } from '../src/game/world/worldRegions.ts';
import { REGIONAL_SEAL_KEYS } from '../src/game/enemies/mainBosses.ts';

describe('Story, Lore, Cutscenes & Multiple Endings', () => {
  it('defines unified Kagetsuro intro scenes and 3 distinct endings', () => {
    assert.equal(STORY_INTRO_SCENES.length, 4);
    for (const sc of STORY_INTRO_SCENES) {
      assert.ok(sc.id && sc.chapter && sc.title && sc.body);
    }

    const endingIds = Object.keys(ENDINGS);
    assert.deepEqual(endingIds.sort(), ['dragon_severance', 'seal_light', 'shadow_lord']);
    const loreIds = new Set(LORE_ENTRIES.map((l) => l.id));
    for (const end of Object.values(ENDINGS)) {
      assert.ok(end.stamp && end.title && end.subtitle && end.summary && end.rewardLine);
      assert.ok(end.epilogue.length >= 2, `Ending ${end.id} must include epilogue beats`);
      assert.ok(loreIds.has(end.loreId), `Ending ${end.id} references missing loreId ${end.loreId}`);
    }
  });

  it('defines skippable cutscenes, factions, and story roles for all 10 regions', () => {
    assert.ok(Object.keys(CUTSCENES).length >= 4);
    for (const cs of Object.values(CUTSCENES)) {
      assert.ok(cs.slides.length >= 2, `Cutscene ${cs.id} must have >=2 slides`);
      for (const sl of cs.slides) {
        assert.ok(sl.chapter && sl.title && sl.body);
      }
    }
    assert.equal(KINGDOM_FACTIONS.length, 3);
    for (const reg of KAGETSURO_REGIONS) {
      assert.ok(REGION_LORE_ROLES[reg.id]?.length > 10, `Missing story role for ${reg.id}`);
    }
  });

  it('evaluates secret true ending requirements accurately across every state', () => {
    const sv = defaultSave();
    let prog = checkSecretEndingProgress(sv);
    assert.equal(prog.unlocked, false);
    assert.equal(prog.sealsReq, SECRET_ENDING_SEALS_REQ);
    assert.ok(prog.missingLabels.length >= 4);

    // Partial: boss defeated + 3 seals (enough for gate, not enough for true ending)
    sv.boss = true;
    sv.keys = REGIONAL_SEAL_KEYS.slice(0, 3);
    prog = checkSecretEndingProgress(sv);
    assert.equal(prog.unlocked, false);
    assert.equal(prog.seals, 3);

    // Add remaining seals, purify Kasumi bell, and collect all 3 Truth Tablets
    sv.keys = REGIONAL_SEAL_KEYS.slice(0, SECRET_ENDING_SEALS_REQ);
    sv.bellPurify = true;
    sv.storyItems = SECRET_ENDING_TABLETS.map((t) => t.id);
    prog = checkSecretEndingProgress(sv);
    assert.equal(prog.unlocked, true);
    assert.equal(prog.missingLabels.length, 0);
  });

  it('contains unique lore entries, story items, chests, and valid progression keys', () => {
    const loreIds = LORE_ENTRIES.map((l) => l.id);
    assert.equal(new Set(loreIds).size, loreIds.length, 'Duplicate lore entry IDs detected');
    const loreSet = new Set(loreIds);

    const itemIds = STORY_ITEMS.map((s) => s.id);
    assert.equal(new Set(itemIds).size, itemIds.length, 'Duplicate story item IDs detected');
    for (const it of STORY_ITEMS) {
      assert.ok(loreSet.has(it.loreId), `Story item ${it.id} references missing lore ${it.loreId}`);
    }

    const chestIds = CHESTS.map((c) => c.id);
    assert.equal(new Set(chestIds).size, chestIds.length, 'Duplicate chest IDs detected');
    const regionIds = new Set(KAGETSURO_REGIONS.map((r) => r.id));
    for (const ch of CHESTS) {
      assert.ok(regionIds.has(ch.regionId), `Chest ${ch.id} has unknown region ${ch.regionId}`);
      assert.ok(ch.loot.length > 0);
    }

    for (const sealKey of REGIONAL_SEAL_KEYS) {
      assert.ok(PROGRESSION_KEYS[sealKey], `Missing progression key definition for ${sealKey}`);
    }
  });

  it('tracks lore unlocks and world events without duplicates', () => {
    const sv = defaultSave();
    assert.equal(unlockLore(sv, 'lore_kingdom_history'), true);
    assert.equal(unlockLore(sv, 'lore_kingdom_history'), false);
    assert.equal(sv.lore.length, 1);

    assert.equal(addWorldEvent(sv, 'ev_1', 'اختبار', 'تفاصيل'), true);
    assert.equal(addWorldEvent(sv, 'ev_1', 'اختبار', 'تفاصيل'), false);
    assert.equal(sv.events.length, 1);
  });
});

describe('Quests, NPCs & Region Milestones', () => {
  it('defines all 10 quests with working goal() resolvers', () => {
    const sv = defaultSave();
    const expectedQuests = [
      'main',
      'ruins',
      'moon_bell',
      'giant_hunt',
      'spy_network',
      'blade',
      'gate',
      'sovereign_seals',
      'dragon_truth',
      'citadel_oath',
    ];
    for (const qid of expectedQuests) {
      const q = QUESTS[qid];
      assert.ok(q, `Missing quest: ${qid}`);
      assert.ok(q.stages.length >= 2, `Quest ${qid} needs >=2 stages`);
      const [text, x, z] = q.goal(sv);
      assert.ok(typeof text === 'string' && text.length > 0);
      assert.ok(Number.isFinite(x) && Number.isFinite(z));
    }

    // Verify dynamic goal transition after Shogun Kage falls
    sv.boss = true;
    const [afterBossText, , , isTurnIn] = QUESTS.main.goal(sv);
    assert.ok(afterBossText.includes('إنشين'));
    assert.equal(isTurnIn, true);

    // Verify dragon_truth dynamically points to the missing covenant tablet
    sv.storyItems = [];
    assert.deepEqual(QUESTS.dragon_truth.goal(sv).slice(1, 3), [-42, -168]);
    sv.storyItems = ['kage_altar_tablet'];
    assert.deepEqual(QUESTS.dragon_truth.goal(sv).slice(1, 3), [-182, 74]);
    sv.storyItems = ['kage_altar_tablet', 'sunken_edict'];
    assert.deepEqual(QUESTS.dragon_truth.goal(sv).slice(1, 3), [136, -148]);
    sv.storyItems = ['kage_altar_tablet', 'tsune_blueprint'];
    assert.deepEqual(QUESTS.dragon_truth.goal(sv).slice(1, 3), [-182, 74]);
    sv.storyItems = ['kage_altar_tablet', 'sunken_edict', 'tsune_blueprint'];
    assert.deepEqual(QUESTS.dragon_truth.goal(sv).slice(1, 3), [96, -48]);

    const sunken = STORY_ITEMS.find((s) => s.id === 'sunken_edict')!;
    assert.equal(sunken.y, 0.8);
  });

  it('defines 12 NPCs with reactive ending/choice lines where assigned', () => {
    assert.equal(NPCS.length, 12);
    const ids = new Set(NPCS.map((n) => n.id));
    assert.equal(ids.size, 12);
    const enshin = NPCS.find((n) => n.id === 'enshin')!;
    assert.ok(enshin.endingLines?.seal_light);
    assert.ok(enshin.endingLines?.shadow_lord);
    assert.ok(enshin.endingLines?.dragon_severance);
    const ayame = NPCS.find((n) => n.id === 'ayame')!;
    assert.equal(ayame.y, 3.0);
    for (const npc of NPCS) {
      assert.ok(npc.n && npc.role && npc.story && npc.hi);
      assert.ok(npc.world.length > 0 && npc.foe.length > 0);
      if (npc.q) assert.ok(QUESTS[npc.q], `NPC ${npc.id} references unknown quest ${npc.q}`);
    }
  });

  it('computes region milestone progress and grants rewards on 100% completion', () => {
    assert.equal(REGION_GOALS.length, 10);
    const sv = defaultSave();
    const aokiba = REGION_GOALS.find((g) => g.id === 'aokiba_hamlet')!;
    assert.equal(getRegionProgress(sv, aokiba).complete, false);

    sv.seen = [aokiba.id];
    sv.shr = [...aokiba.shrines];
    sv.claimed = [...aokiba.bosses];
    sv.chests = [...aokiba.chests];
    sv.got = [...aokiba.items];
    sv.storyItems = [...aokiba.storyItems];

    const prog = getRegionProgress(sv, aokiba);
    assert.equal(prog.complete, true);
    assert.equal(prog.done, prog.total);

    const gained: Record<string, number> = {};
    const done = checkRegionCompletions(sv, (id, n) => {
      gained[id] = (gained[id] || 0) + n;
    });
    assert.ok(done.some((d) => d.id === 'aokiba_hamlet'));
    assert.ok(sv.coin >= 150);
    assert.ok(sv.iron >= 2);
    assert.equal(gained.sake, 1);

    // Calling again should not double-award
    const doneAgain = checkRegionCompletions(sv, () => {});
    assert.equal(doneAgain.length, 0);
  });
});
