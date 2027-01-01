import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installMockLocalStorage } from './helpers/mockStorage.ts';
import {
  POST_BOSS_MINI_BOSSES,
  POST_BOSS_MAP,
  isPostBossMiniBoss,
  isMainBossDefeated,
  syncPostBossProgression,
  recordMainBossDefeated,
  isPostBossEncounterUnlocked,
  isPostBossEncounterDefeated,
  canPostBossEncounterSpawn,
  markPostBossDefeated,
  isEncounterVisibleOnMap,
  isEncounterVisibleWithFog,
} from '../src/game/enemies/postBossEncounters.ts';
import { ALL_MINI_BOSSES, MINI_BOSSES, MINI_BOSS_MAP, isMiniBoss } from '../src/game/enemies/miniBosses.ts';
import { MAIN_BOSSES, MAIN_BOSS_MAP } from '../src/game/enemies/mainBosses.ts';
import { LOOT } from '../src/game/skills/economy.ts';
import { ENEMY_RESIST, getEnemyAttackStatus } from '../src/game/combat/statusEffects.ts';
import { TY } from '../src/game/combat/combat.ts';
import { KAGETSURO_REGIONS, groundY, regionAt, waterAt } from '../src/game/world/worldRegions.ts';
import { IDOL_DEFS } from '../src/game/world/exploration.ts';
import {
  defaultSave,
  syncNarrativeMigration,
  NPCS,
  CHESTS,
  STORY_ITEMS,
  LORE_ENTRIES,
  REGION_GOALS,
} from '../src/game/narrative/narrative.ts';
import { hydrateSave, writeSlotSave, readSlotSave } from '../src/game/narrative/saveSlots.ts';

describe('Post-Boss Mini-Boss Encounters & World Progression (10 Encounters)', () => {
  let storageMock: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageMock = installMockLocalStorage();
  });

  afterEach(() => {
    storageMock.restore();
  });

  it('defines exactly 10 unique Post-Boss Mini-Bosses across all 10 existing regions without touching core 20 Mini-Bosses', () => {
    assert.equal(MINI_BOSSES.length, 20, 'Existing 20 Mini-Bosses must remain intact');
    assert.equal(POST_BOSS_MINI_BOSSES.length, 10, 'Must add exactly 10 new Post-Boss Mini-Bosses');
    assert.equal(ALL_MINI_BOSSES.length, 30);

    const pbIds = POST_BOSS_MINI_BOSSES.map((p) => p.id);
    assert.equal(new Set(pbIds).size, 10, 'Duplicate post-boss IDs');
    const coreIds = new Set(MINI_BOSSES.map((m) => m.id));
    for (const id of pbIds) {
      assert.equal(coreIds.has(id), false, `Must not replace/collide with existing mini-boss ${id}`);
      assert.equal(isPostBossMiniBoss(id), true);
      assert.equal(isMiniBoss(id), true);
      assert.equal(MINI_BOSS_MAP[id], POST_BOSS_MAP[id]);
    }

    // All 10 existing regions covered, no new regions created, each linked to a unique Main Boss
    assert.equal(KAGETSURO_REGIONS.length, 10);
    const coveredRegions = new Set(POST_BOSS_MINI_BOSSES.map((p) => p.regionId));
    assert.equal(coveredRegions.size, 10, 'Post-Boss Mini-Bosses should span all 10 regions');

    const linkedMainBosses = new Set(POST_BOSS_MINI_BOSSES.map((p) => p.unlockAfterMainBoss));
    assert.equal(linkedMainBosses.size, 10, 'Each of the 10 Main Bosses unlocks its designated Post-Boss Mini-Boss');
    for (const mbId of linkedMainBosses) {
      assert.ok(MAIN_BOSS_MAP[mbId], `Unknown trigger Main Boss ${mbId}`);
    }

    // Region completion goals keep base 20 mini-bosses so early regions remain completable
    for (const g of REGION_GOALS) {
      for (const pb of POST_BOSS_MINI_BOSSES) {
        assert.equal(g.bosses.includes(pb.id), false, `Post-boss ${pb.id} should not block base region milestone ${g.id}`);
      }
    }
  });

  it('places every Post-Boss Mini-Boss on dry, valid ground without overlapping bosses, NPCs, chests, or idols', () => {
    const obstacles: [string, number, number][] = [
      ...MAIN_BOSSES.map((b) => [`MAIN:${b.id}`, b.x, b.z] as [string, number, number]),
      ...MINI_BOSSES.map((m) => [`MINI:${m.id}`, m.x, m.z] as [string, number, number]),
      ...NPCS.map((n) => [`NPC:${n.id}`, n.x, n.z] as [string, number, number]),
      ...CHESTS.map((c) => [`CHEST:${c.id}`, c.x, c.z] as [string, number, number]),
      ...IDOL_DEFS.map((i) => [`IDOL:${i.id}`, i.x, i.z] as [string, number, number]),
      ...STORY_ITEMS.filter((s) => s.worldPickup).map((s) => [`ITEM:${s.id}`, s.x, s.z] as [string, number, number]),
    ];

    for (const pb of POST_BOSS_MINI_BOSSES) {
      assert.equal(regionAt(pb.x, pb.z).id, pb.regionId, `${pb.id} coordinates outside ${pb.regionId}`);
      assert.equal(waterAt(pb.x, pb.z), null, `${pb.id} spawned inside water`);
      const gy = groundY(pb.x, pb.z);
      assert.ok(Math.abs(gy - pb.homeY) < 0.15, `${pb.id} homeY ${pb.homeY} mismatches groundY ${gy}`);
      assert.ok(pb.x >= pb.arena[0] && pb.x <= pb.arena[1] && pb.z >= pb.arena[2] && pb.z <= pb.arena[3]);
      assert.ok(pb.arena[1] - pb.arena[0] >= 18 && pb.arena[3] - pb.arena[2] >= 16, `${pb.id} arena too cramped`);

      for (const [label, ox, oz] of obstacles) {
        const dist = Math.hypot(pb.x - ox, pb.z - oz);
        assert.ok(dist >= 14, `${pb.id} (${pb.x},${pb.z}) overlaps ${label} (${ox},${oz}) at distance ${dist.toFixed(1)}m`);
      }
    }
  });

  it('registers combat movesets, Perilous attacks, lore, status profiles, and non-art/non-tool rewards', () => {
    const loreIds = new Set(LORE_ENTRIES.map((l) => l.id));
    for (const pb of POST_BOSS_MINI_BOSSES) {
      assert.ok(TY[pb.id], `${pb.id} missing from combat TY registry`);
      assert.ok(pb.enemy.moves.length >= 3, `${pb.id} needs >= 3 phase-1 move sequences`);
      assert.ok((pb.enemy.moves2 || []).length >= 3, `${pb.id} needs >= 3 phase-2 move sequences`);
      const allMoves = [...pb.enemy.moves.flat(), ...(pb.enemy.moves2 || []).flat()];
      assert.ok(allMoves.some((m) => !!m.peril), `${pb.id} must have Perilous Attack moves`);
      assert.ok(pb.enemy.hp >= 240 && pb.enemy.hp <= 520);
      assert.ok(pb.enemy.pm > 0.35 && pb.enemy.pm < 0.8);
      assert.ok(ENEMY_RESIST[pb.id], `${pb.id} missing status resist profile`);
      assert.ok(getEnemyAttackStatus(pb.id, 3) || getEnemyAttackStatus(pb.id), `${pb.id} missing attack status`);
      assert.ok(loreIds.has(`lore_${pb.id}`), `${pb.id} missing lore entry`);

      const loot = LOOT[pb.id];
      assert.ok(loot, `${pb.id} missing loot`);
      assert.ok(loot.sen > 0 && loot.iron > 0 && (loot.bead || 0) >= 1 && (loot.sp || 0) >= 2 && loot.uni);
      // Strict boundary: no random Combat Art or Prosthetic Tool unlocks
      assert.equal(loot.artUnlock, undefined, `${pb.id} must not grant a Combat Art`);
      assert.equal(loot.toolUnlock, undefined, `${pb.id} must not grant a Prosthetic Tool`);
    }
  });

  it('keeps all 10 Post-Boss Mini-Bosses locked at start and unlocks each strictly when its linked Main Boss falls', () => {
    const sv = defaultSave();
    syncNarrativeMigration(sv);

    // Initially none are unlocked or spawnable
    assert.deepEqual(sv.unlockedPostBosses, []);
    assert.deepEqual(sv.defeatedPostBosses, []);
    for (const pb of POST_BOSS_MINI_BOSSES) {
      assert.equal(isMainBossDefeated(sv, pb.unlockAfterMainBoss), false);
      assert.equal(isPostBossEncounterUnlocked(sv, pb.id), false);
      assert.equal(isPostBossEncounterDefeated(sv, pb.id), false);
      assert.equal(canPostBossEncounterSpawn(sv, pb.id), false);
    }

    // Defeat first Main Boss (mboss_aokiba) -> unlocks ONLY pb_aokiba_ghost
    sv.claimed.push('mboss_aokiba');
    const newly1 = recordMainBossDefeated(sv, 'mboss_aokiba');
    assert.equal(newly1.length, 1);
    assert.equal(newly1[0].id, 'pb_aokiba_ghost');
    assert.equal(canPostBossEncounterSpawn(sv, 'pb_aokiba_ghost'), true);
    assert.equal(canPostBossEncounterSpawn(sv, 'pb_oni_avenger'), false);
    assert.equal(canPostBossEncounterSpawn(sv, 'pb_tsukishiro_regent'), false);

    // Defeating oni (even out of order) unlocks ONLY pb_oni_avenger
    sv.oni = true;
    const newly2 = recordMainBossDefeated(sv, 'oni');
    assert.equal(newly2.length, 1);
    assert.equal(newly2[0].id, 'pb_oni_avenger');
    assert.equal(canPostBossEncounterSpawn(sv, 'pb_oni_avenger'), true);
    assert.equal(canPostBossEncounterSpawn(sv, 'pb_tetsumori_inquisitor'), false);

    // Defeating final boss 'boss' unlocks pb_tsukishiro_regent without disturbing earlier ones
    sv.boss = true;
    const newly3 = recordMainBossDefeated(sv, 'boss');
    assert.equal(newly3.length, 1);
    assert.equal(newly3[0].id, 'pb_tsukishiro_regent');
    assert.equal(sv.unlockedPostBosses?.length, 3);
  });

  it('persists unlocked and defeated states across save/reload and prevents duplicate spawns or corrupt premature unlocks', () => {
    // Stage 1: Main Boss defeated, Post-Boss NOT yet fought -> persist -> reload -> still spawned
    const sv = defaultSave();
    sv.claimed.push('mboss_kasumi');
    recordMainBossDefeated(sv, 'mboss_kasumi');
    writeSlotSave(1, sv);

    const loadedBeforeKill = readSlotSave(1)!;
    assert.ok(loadedBeforeKill);
    assert.equal(isMainBossDefeated(loadedBeforeKill, 'mboss_kasumi'), true);
    assert.equal(isPostBossEncounterUnlocked(loadedBeforeKill, 'pb_kasumi_apostate'), true);
    assert.equal(isPostBossEncounterDefeated(loadedBeforeKill, 'pb_kasumi_apostate'), false);
    assert.equal(canPostBossEncounterSpawn(loadedBeforeKill, 'pb_kasumi_apostate'), true);

    // Stage 2: Defeat Post-Boss Mini-Boss -> persist -> reload -> never respawns and stays defeated
    markPostBossDefeated(loadedBeforeKill, 'pb_kasumi_apostate');
    writeSlotSave(1, loadedBeforeKill);

    const loadedAfterKill = readSlotSave(1)!;
    assert.equal(isPostBossEncounterUnlocked(loadedAfterKill, 'pb_kasumi_apostate'), true);
    assert.equal(isPostBossEncounterDefeated(loadedAfterKill, 'pb_kasumi_apostate'), true);
    assert.equal(canPostBossEncounterSpawn(loadedAfterKill, 'pb_kasumi_apostate'), false);
    assert.equal(markPostBossDefeated(loadedAfterKill, 'pb_kasumi_apostate'), false, 'Must not double-mark defeat');

    // Stage 3: Corrupted / tampered save with premature post-boss unlock or claim without Main Boss defeat
    const corrupted = JSON.stringify({
      v: 9,
      claimed: ['pb_kagaribi_forgemaster'],
      unlockedPostBosses: ['pb_kagaribi_forgemaster', 'pb_yukitsume_valkyrie', 'nonexistent_id'],
      defeatedPostBosses: ['pb_kagaribi_forgemaster'],
      defeatedMainBosses: ['invalid_boss'],
    });
    const hydrated = hydrateSave(corrupted);
    assert.equal(isPostBossEncounterUnlocked(hydrated, 'pb_kagaribi_forgemaster'), false);
    assert.equal(isPostBossEncounterUnlocked(hydrated, 'pb_yukitsume_valkyrie'), false);
    assert.equal(canPostBossEncounterSpawn(hydrated, 'pb_kagaribi_forgemaster'), false);
    assert.equal(hydrated.unlockedPostBosses?.length, 0);
    assert.equal(hydrated.defeatedPostBosses?.length, 0);
    assert.equal(hydrated.claimed.includes('pb_kagaribi_forgemaster'), false);

    // Legacy save where Main Boss was recorded via `sv.boss = true` (prior to post-boss fields)
    const legacy = JSON.stringify({ v: 5, boss: true, oni: true });
    const migrated = hydrateSave(legacy);
    assert.equal(canPostBossEncounterSpawn(migrated, 'pb_tsukishiro_regent'), true);
    assert.equal(canPostBossEncounterSpawn(migrated, 'pb_oni_avenger'), true);
    assert.equal(canPostBossEncounterSpawn(migrated, 'pb_aokiba_ghost'), false);
    syncPostBossProgression(migrated);
    assert.equal(migrated.unlockedPostBosses?.length, 2);
  });

  it('respects both unlock state and Fog of War for Map and Minimap visibility', () => {
    const sv = defaultSave();
    const pb = POST_BOSS_MAP.pb_aokiba_ghost;

    const exploredSet = new Set<string>();
    const cellKey = (x: number, z: number) => `${Math.floor(x / 18)},${Math.floor(z / 18)}`;
    const seenAt = (x: number, z: number) => exploredSet.has(cellKey(x, z));

    // Even if cell is explored while Main Boss is alive -> NOT visible on map/minimap
    exploredSet.add(cellKey(pb.x, pb.z));
    assert.equal(isEncounterVisibleOnMap(sv, pb.id), false);
    assert.equal(isEncounterVisibleWithFog(sv, pb.id, pb.x, pb.z, seenAt), false);

    // After Main Boss defeated, if area is NOT explored -> still hidden by Fog of War
    exploredSet.clear();
    sv.claimed.push(pb.unlockAfterMainBoss);
    recordMainBossDefeated(sv, pb.unlockAfterMainBoss);
    assert.equal(isEncounterVisibleOnMap(sv, pb.id), true);
    assert.equal(isEncounterVisibleWithFog(sv, pb.id, pb.x, pb.z, seenAt), false);

    // Once unlocked AND explored -> visible on map & minimap
    exploredSet.add(cellKey(pb.x, pb.z));
    assert.equal(isEncounterVisibleWithFog(sv, pb.id, pb.x, pb.z, seenAt), true);
  });
});
