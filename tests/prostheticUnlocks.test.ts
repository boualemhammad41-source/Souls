import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, syncNarrativeMigration, QUESTS, NPCS } from '../src/game/narrative/narrative';
import { PROSTHETIC_TOOLS } from '../src/game/skills/prosthetics';
import { MINI_BOSSES } from '../src/game/enemies/miniBosses';
import { hydrateSave } from '../src/game/narrative/saveSlots';
import {
  STARTING_UNLOCKED_TOOLS,
  PROSTHETIC_UNLOCK_SPECS,
  TOOL_QUEST_IDS,
  QUEST_TO_TOOL_IDX,
  UMBRELLA_TOOL_IDX,
  UMBRELLA_PRICE,
  WHISTLE_TOOL_IDX,
  WHISTLE_BOSS_ID,
  getStoryChapter,
  ensureProstheticUnlocks,
  isToolUnlocked,
  getUnlockedToolIndices,
  getToolLockNote,
  canPurchaseUmbrella,
  purchaseUmbrella,
  isToolQuestComplete,
  completeToolQuest,
  claimBossToolReward,
} from '../src/game/skills/prostheticUnlocks';

describe('Prosthetic Tools Progressive Acquisition & Unlock System', () => {
  it('distributes all 10 combat tools + core hook accurately from start', () => {
    const sv = defaultSave();
    ensureProstheticUnlocks(sv);

    assert.equal(PROSTHETIC_TOOLS.length, 11);
    assert.deepEqual(Array.from(STARTING_UNLOCKED_TOOLS), [0, 1, 3, 4]);

    // Core hook + 3 starting tools unlocked
    for (const idx of [0, 1, 3, 4]) {
      assert.equal(isToolUnlocked(sv, idx), true, `Tool ${idx} should start unlocked`);
    }
    // 7 progression tools locked at start
    for (const idx of [2, 5, 6, 7, 8, 9, 10]) {
      assert.equal(isToolUnlocked(sv, idx), false, `Tool ${idx} should start locked`);
      const note = getToolLockNote(sv, idx);
      assert.equal(note.status, 'Locked');
      assert.ok(note.name.length > 0);
      assert.ok(note.reason.length > 10);
    }

    assert.deepEqual(getUnlockedToolIndices(sv), [0, 1, 3, 4]);
  });

  it('links the 5 NPC quest tools to real existing NPCs and quests without skipping objectives', () => {
    for (const qId of TOOL_QUEST_IDS) {
      const toolIdx = QUEST_TO_TOOL_IDX[qId];
      const spec = PROSTHETIC_UNLOCK_SPECS[toolIdx];
      assert.ok(QUESTS[qId], `Missing quest definition for ${qId}`);
      assert.ok(NPCS.some((n) => n.id === spec.npcId), `NPC ${spec.npcId} must exist in NPCS`);
      assert.ok(spec.lockMessage.includes(spec.npcName!), `Lock note must name real NPC ${spec.npcName}`);
    }

    const sv = defaultSave();
    ensureProstheticUnlocks(sv);

    // Attempting to complete without objectives must fail
    assert.equal(isToolQuestComplete(sv, 'tool_axe'), false);
    const earlyFail = completeToolQuest(sv, 'tool_axe');
    assert.equal(earlyFail.ok, false);
    assert.equal(isToolUnlocked(sv, 2), false);

    // Completing actual objectives for Loaded Axe unlocks it once
    sv.seen.push('mizunari_wilds');
    sv.storyItems.push('goro_carving');
    sv.oni = true;
    assert.equal(isToolQuestComplete(sv, 'tool_axe'), true);
    const ok1 = completeToolQuest(sv, 'tool_axe');
    assert.equal(ok1.ok, true);
    assert.equal(isToolUnlocked(sv, 2), true);
    assert.equal(sv.q.tool_axe, 2);

    // Duplicate turn-in is rejected safely
    const dup = completeToolQuest(sv, 'tool_axe');
    assert.equal(dup.ok, false);
    assert.equal(dup.alreadyDone, true);
  });

  it('gates Loaded Umbrella to Chapter 3 merchant Tsune and prevents double-charging', () => {
    const sv = defaultSave();
    sv.coin = 1000;
    ensureProstheticUnlocks(sv);

    // Chapter 1: cannot purchase
    assert.equal(getStoryChapter(sv), 1);
    const ch1 = canPurchaseUmbrella(sv);
    assert.equal(ch1.ok, false);
    assert.equal(purchaseUmbrella(sv).ok, false);
    assert.equal(sv.coin, 1000);
    assert.equal(isToolUnlocked(sv, UMBRELLA_TOOL_IDX), false);

    // Chapter 2 (1 seal): still cannot purchase
    sv.keys.push('seal_aokiba');
    assert.equal(getStoryChapter(sv), 2);
    assert.equal(canPurchaseUmbrella(sv).ok, false);
    assert.equal(purchaseUmbrella(sv).ok, false);
    assert.equal(sv.coin, 1000);

    // Chapter 3 (2 seals): purchasable from Tsune once
    sv.keys.push('seal_mizunari');
    assert.equal(getStoryChapter(sv), 3);
    assert.equal(canPurchaseUmbrella(sv).ok, true);
    const bought = purchaseUmbrella(sv);
    assert.equal(bought.ok, true);
    assert.equal(sv.coin, 1000 - UMBRELLA_PRICE);
    assert.equal(isToolUnlocked(sv, UMBRELLA_TOOL_IDX), true);
    assert.equal(sv.umbrellaPurchased, true);

    // Second purchase attempt must NOT deduct coin
    const second = purchaseUmbrella(sv);
    assert.equal(second.ok, false);
    assert.equal(sv.coin, 1000 - UMBRELLA_PRICE);
  });

  it('awards Finger Whistle only after mb_kasumi_bell defeat is actually recorded', () => {
    const boss = MINI_BOSSES.find((b) => b.id === WHISTLE_BOSS_ID);
    assert.ok(boss, 'mb_kasumi_bell must exist');
    assert.equal(boss!.loot.toolUnlock, WHISTLE_TOOL_IDX);

    const sv = defaultSave();
    ensureProstheticUnlocks(sv);

    // Before defeat: must NOT grant
    assert.equal(claimBossToolReward(sv, WHISTLE_BOSS_ID).unlocked, false);
    assert.equal(isToolUnlocked(sv, WHISTLE_TOOL_IDX), false);

    // After defeat is claimed: grants exactly once
    sv.claimed.push(WHISTLE_BOSS_ID);
    const first = claimBossToolReward(sv, WHISTLE_BOSS_ID);
    assert.equal(first.unlocked, true);
    assert.equal(isToolUnlocked(sv, WHISTLE_TOOL_IDX), true);

    // Idempotent on repeat claim
    const repeat = claimBossToolReward(sv, WHISTLE_BOSS_ID);
    assert.equal(repeat.unlocked, false);
  });

  it('migrates legacy saves safely without falsely granting unowned tools', () => {
    const legacyRaw = JSON.stringify({
      v: 9,
      coin: 500,
      iron: 4,
      lv: [1, 2, 1, 1, 1, 1, 1, 1, 1, 3, 1], // only shuriken (1) and sabimaru (9) upgraded
      toolForms: [
        'hook_base',
        'shuriken_base',
        'axe_base',
        'flame_base',
        'cracker_base',
        'umbrella_base',
        'raven_base',
        'abduction_base',
        'whistle_base',
        'sabimaru_base',
        'spear_base',
        'axe_lapis', // reliable proof player owned Loaded Axe (2)
      ],
      claimed: [WHISTLE_BOSS_ID], // reliable proof player defeated Kiyoha -> Whistle (8)
      q: { ruins: 2 },
      // Notice: NO unlockedTools field in legacy save!
    });

    const migrated = hydrateSave(legacyRaw);
    assert.equal(migrated.coin, 500);
    assert.equal(migrated.q.ruins, 2);

    // Starting tools + core hook preserved
    for (const idx of [0, 1, 3, 4]) assert.equal(isToolUnlocked(migrated, idx), true);
    // Reliable ownership proof preserved: Axe (2), Whistle (8), Sabimaru (9)
    assert.equal(isToolUnlocked(migrated, 2), true);
    assert.equal(isToolUnlocked(migrated, 8), true);
    assert.equal(isToolUnlocked(migrated, 9), true);
    // Unproven tools MUST remain locked: Umbrella (5), Raven (6), Abduction (7), Spear (10)
    assert.equal(isToolUnlocked(migrated, 5), false);
    assert.equal(isToolUnlocked(migrated, 6), false);
    assert.equal(isToolUnlocked(migrated, 7), false);
    assert.equal(isToolUnlocked(migrated, 10), false);

    // Round-trip save hydration preserves exact unlocked set
    const reloaded = hydrateSave(JSON.stringify(migrated));
    assert.deepEqual(reloaded.unlockedTools, migrated.unlockedTools);
    syncNarrativeMigration(reloaded);
    assert.deepEqual(reloaded.unlockedTools, migrated.unlockedTools);
  });
});
