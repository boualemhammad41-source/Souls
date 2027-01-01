import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installMockLocalStorage } from './helpers/mockStorage.ts';
import { ALL_MINI_BOSSES, MINI_BOSSES, MINI_BOSS_MAP } from '../src/game/enemies/miniBosses.ts';
import { MAIN_BOSS_MAP } from '../src/game/enemies/mainBosses.ts';
import {
  POST_BOSS_MINI_BOSSES,
  isMainBossDefeated,
  isPostBossEncounterDefeated,
  canPostBossEncounterSpawn,
  recordMainBossDefeated,
  markPostBossDefeated,
  syncPostBossProgression,
} from '../src/game/enemies/postBossEncounters.ts';
import { LOOT } from '../src/game/skills/economy.ts';
import { ENEMY_RESIST } from '../src/game/combat/statusEffects.ts';
import { TY } from '../src/game/combat/combat.ts';
import {
  createFreshSlotSave,
  writeSlotSave,
  readSlotSave,
  deleteSlotSave,
  summarizeSave,
} from '../src/game/narrative/saveSlots.ts';

describe('Phase 4 Mini-Bosses, Save & Progression Fixes', () => {
  let storageMock: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageMock = installMockLocalStorage();
  });

  afterEach(() => {
    storageMock.restore();
  });

  it('registers all 20 base and 10 post-boss mini-bosses with unique IDs, loot, resistances, and valid weaponStyles', () => {
    assert.equal(MINI_BOSSES.length, 20);
    assert.equal(POST_BOSS_MINI_BOSSES.length, 10);
    assert.equal(ALL_MINI_BOSSES.length, 30);

    const validStyles = new Set([
      'naginata',
      'scythe',
      'kanabo',
      'greatbow',
      'cannon',
      'odachi_shield',
      'fist',
      'tessen',
      'anchor',
      'trident',
      'kusarigama',
      'tonfa',
      'flail',
      'greataxe',
      'halberd_shield',
      'tengu_odachi',
      'censer',
      'greatsword',
      'blossom_naginata',
      'dragon_odachi',
    ]);

    const seenIds = new Set<string>();
    for (const mb of ALL_MINI_BOSSES) {
      assert.equal(seenIds.has(mb.id), false, `Duplicate mini-boss ID: ${mb.id}`);
      seenIds.add(mb.id);
      assert.ok(TY[mb.id], `Missing combat entry for ${mb.id}`);
      assert.ok(LOOT[mb.id], `Missing LOOT entry for ${mb.id}`);
      assert.ok(ENEMY_RESIST[mb.id], `Missing ENEMY_RESIST entry for ${mb.id}`);
      assert.ok(validStyles.has(mb.weaponStyle), `Invalid weaponStyle for ${mb.id}: ${mb.weaponStyle}`);
    }
  });

  it('distinguishes Admiral Kaien (mboss_namikage) from Ash Pyro Kaien (mb_kagaribi_pyro) across IDs, saves, loot, and UI copy', () => {
    const mainKaien = MAIN_BOSS_MAP['mboss_namikage'];
    const miniKaien = MINI_BOSS_MAP['mb_kagaribi_pyro'];
    assert.ok(mainKaien && miniKaien);
    assert.notEqual(mainKaien.id, miniKaien.id);
    assert.notEqual(mainKaien.regionId, miniKaien.regionId);
    assert.notEqual(LOOT[mainKaien.id].sen, LOOT[miniKaien.id].sen);
    assert.equal(mainKaien.name.includes('أميرال المدّ'), true);
    assert.equal(miniKaien.name.includes('مشعل الرماد'), true);
    assert.equal(miniKaien.tactics.phase2Msg.includes('مشعل الرماد'), true);

    const sv = createFreshSlotSave(1);
    sv.claimed.push('mb_kagaribi_pyro');
    writeSlotSave(1, sv);
    const reloaded = readSlotSave(1)!;
    assert.equal(isMainBossDefeated(reloaded, 'mboss_namikage'), false, 'Defeating mini-boss Kaien must NOT mark main boss Kaien defeated');
    assert.equal(reloaded.claimed.includes('mb_kagaribi_pyro'), true);
    assert.equal(reloaded.claimed.includes('mboss_namikage'), false);
    assert.equal(canPostBossEncounterSpawn(reloaded, 'pb_namikage_siren'), false);
  });

  it('persists mini-boss defeat, prevents duplicate defeat/loot, and restores full post-boss progression on reload', () => {
    const sv = createFreshSlotSave(2);
    // Defeat base mini-boss and reload
    sv.claimed.push('mb_kasumi_bell');
    sv.coin += LOOT['mb_kasumi_bell'].sen;
    sv.iron += LOOT['mb_kasumi_bell'].iron;
    writeSlotSave(2, sv);

    const afterMiniReload = readSlotSave(2)!;
    assert.equal(afterMiniReload.claimed.includes('mb_kasumi_bell'), true);
    assert.equal(afterMiniReload.coin, LOOT['mb_kasumi_bell'].sen);
    assert.equal(summarizeSave(2, afterMiniReload).bossesCount, 1);

    // Defeat Main Boss mboss_aokiba -> unlocks pb_aokiba_ghost
    const unlocked = recordMainBossDefeated(afterMiniReload, 'mboss_aokiba');
    assert.deepEqual(unlocked.map((p) => p.id), ['pb_aokiba_ghost']);
    assert.equal(canPostBossEncounterSpawn(afterMiniReload, 'pb_aokiba_ghost'), true);
    assert.equal(canPostBossEncounterSpawn(afterMiniReload, 'pb_oni_avenger'), false);

    // Mark post-boss defeated twice -> idempotent, never duplicates
    assert.equal(markPostBossDefeated(afterMiniReload, 'pb_aokiba_ghost'), true);
    assert.equal(markPostBossDefeated(afterMiniReload, 'pb_aokiba_ghost'), false);
    assert.equal(afterMiniReload.defeatedPostBosses?.filter((id) => id === 'pb_aokiba_ghost').length, 1);
    assert.equal(afterMiniReload.claimed.filter((id) => id === 'pb_aokiba_ghost').length, 1);
    writeSlotSave(2, afterMiniReload);

    // Reload and confirm persistence + no respawn + accurate summary count
    const afterPostReload = readSlotSave(2)!;
    assert.equal(isMainBossDefeated(afterPostReload, 'mboss_aokiba'), true);
    assert.equal(isPostBossEncounterDefeated(afterPostReload, 'pb_aokiba_ghost'), true);
    assert.equal(canPostBossEncounterSpawn(afterPostReload, 'pb_aokiba_ghost'), false);
    // mb_kasumi_bell (claimed) + mboss_aokiba (defeatedMainBosses) + pb_aokiba_ghost (defeatedPostBosses + claimed) = 3
    assert.equal(summarizeSave(2, afterPostReload).bossesCount, 3);

    // Edge case: defeatedPostBosses present without claimed (after valid Main Boss defeat) syncs back into claimed
    afterPostReload.claimed = afterPostReload.claimed.filter((id) => id !== 'pb_aokiba_ghost');
    syncPostBossProgression(afterPostReload);
    assert.equal(afterPostReload.claimed.includes('pb_aokiba_ghost'), true, 'syncPostBossProgression must restore claimed flag for defeated post-bosses');

    // Wiping slot via deleteSlotSave clears storage completely
    deleteSlotSave(2);
    assert.equal(readSlotSave(2), null);
  });

  it('wires tessen war-fan visual, deleteSlotSave, pause-safe awakening banner, and damage integrity in engine/hazards', () => {
    const engineSrc = fs.readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');
    const defenseSrc = fs.readFileSync(new URL('../src/game/combat/playerDefenseController.ts', import.meta.url), 'utf8');
    const foeUpdateSrc = fs.readFileSync(new URL('../src/game/enemies/foeUpdateController.ts', import.meta.url), 'utf8');
    const hazardsSrc = fs.readFileSync(new URL('../src/game/combat/specialHazards.ts', import.meta.url), 'utf8');

    // Tessen spawns with war-fan visual while preserving identical orb physics/timing/dmg
    assert.equal(engineSrc.includes('createFoeUpdateController({'), true);
    assert.equal(
      foeUpdateSrc.includes("spawnFoeShot('orb', f, from.clone(), sv, 13, 3.4, 0, { visual: 'tessen' });"),
      true,
      'foeUpdateController.ts must pass { visual: tessen } for tessen ranged shots'
    );
    assert.equal(
      hazardsSrc.includes("opts?.visual === 'tessen'"),
      true,
      'specialHazards.ts must render a dedicated war-fan mesh for tessen shots'
    );
    assert.equal(
      hazardsSrc.includes('صدّيت مروحة الحرب وأعدتها!'),
      true,
      'specialHazards.ts must show war-fan deflect message'
    );

    // Wipe uses deleteSlotSave, bossDown uses isMainBossDefeated, reward checks isPostBossEncounterDefeated
    assert.equal(engineSrc.includes('deleteSlotSave(activeSlot);'), true);
    assert.equal(engineSrc.includes('localStorage.removeItem(`yami_slot_${activeSlot}`)'), false);
    assert.equal(engineSrc.includes('isMainBossDefeated(sv, f.u.type)'), true);
    assert.equal(engineSrc.includes('!isPostBossEncounterDefeated(sv, u.type)'), true);
    assert.equal(engineSrc.includes('laterSim(() => say(newlyUnlockedPost[0].awakeningBanner, 4.2), 1.8);'), true);

    // Shielded mini-boss frontal hit routes through applyFoeHpDamage (never direct u.hp -=)
    assert.equal(engineSrc.includes('u.hp -='), false, 'No direct u.hp -= damage bypass may exist in engine.ts');
    assert.equal(defenseSrc.includes('u.hp -='), false, 'No direct u.hp -= damage bypass may exist in playerDefenseController.ts');
    assert.equal(foeUpdateSrc.includes('u.hp -='), false, 'No direct u.hp -= damage bypass may exist in foeUpdateController.ts');
  });
});
