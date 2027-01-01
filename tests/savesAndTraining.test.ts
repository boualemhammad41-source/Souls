import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installMockLocalStorage } from './helpers/mockStorage.ts';
import { defaultSave, syncNarrativeMigration } from '../src/game/narrative/narrative.ts';
import {
  SAVE_SLOT_COUNT,
  createFreshSlotSave,
  readSlotSave,
  writeSlotSave,
  deleteSlotSave,
  hydrateSave,
  summarizeSave,
  listSaveSlots,
  getMostRecentSlot,
  formatPlaytime,
} from '../src/game/narrative/saveSlots.ts';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../src/game/narrative/flowData.ts';
import {
  TRAINING_DRILLS,
  REMATCH_BOSSES,
  TRAINING_MAIN_BOSSES,
  GAUNTLETS,
  ensureTraining,
  isBossUnlockedForRematch,
  isMainBossTrainingAvailable,
  isGauntletUnlocked,
  formatArenaTime,
  gradeForTime,
} from '../src/game/combat/training.ts';
import { MAIN_BOSSES } from '../src/game/enemies/mainBosses.ts';

describe('Save Slots, Migration & Settings', () => {
  let storageMock: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageMock = installMockLocalStorage();
  });

  afterEach(() => {
    storageMock.restore();
  });

  it('creates, writes, reads, lists, and deletes save slots cleanly', () => {
    assert.equal(SAVE_SLOT_COUNT, 3);
    assert.equal(getMostRecentSlot(), null);

    const sv = createFreshSlotSave(1);
    sv.coin = 777;
    sv.boss = true;
    sv.endingReached = 'dragon_severance';
    sv.choices = { ...sv.choices, main_end: 'dragon_severance' };
    writeSlotSave(1, sv);

    const loaded = readSlotSave(1);
    assert.ok(loaded);
    assert.equal(loaded.coin, 777);
    assert.equal(loaded.endingReached, 'dragon_severance');

    const summary = summarizeSave(1, loaded);
    assert.equal(summary.exists, true);
    assert.equal(summary.bossDefeated, true);
    assert.equal(summary.ending, 'dragon_severance');

    assert.equal(listSaveSlots().length, 3);
    assert.equal(getMostRecentSlot(), 1);

    deleteSlotSave(1);
    assert.equal(readSlotSave(1), null);
    assert.equal(formatPlaytime(3661), '1س 01د');
  });

  it('hydrates corrupted JSON safely and migrates legacy saves to v9 without data loss', () => {
    const recovered = hydrateSave('{bad json');
    assert.equal(recovered.v, 9);
    assert.ok(Array.isArray(recovered.seenCutscenes));

    const oldSave = defaultSave();
    oldSave.v = 3;
    oldSave.coin = 420;
    oldSave.seen = ['gate', 'village', 'temple'];
    oldSave.choices = { main_end: 'seal_light' };
    delete (oldSave as unknown as Record<string, unknown>).seenCutscenes;
    delete (oldSave as unknown as Record<string, unknown>).endingReached;

    syncNarrativeMigration(oldSave);
    assert.equal(oldSave.v, 9);
    assert.equal(oldSave.coin, 420);
    assert.ok(oldSave.seen.includes('aokiba_hamlet'));
    assert.ok(oldSave.seen.includes('kasumi_shrine'));
    assert.equal(oldSave.endingReached, 'seal_light');
    assert.ok(oldSave.lore.includes('lore_ending_light'));
    assert.ok(Array.isArray(oldSave.seenCutscenes));
  });

  it('persists and clamps game settings', () => {
    assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);
    saveSettings({ ...DEFAULT_SETTINGS, quality: 2, volume: 45, btnSize: 70 });
    const loaded = loadSettings();
    assert.equal(loaded.quality, 2);
    assert.equal(loaded.volume, 45);
    assert.equal(loaded.btnSize, 70);
  });
});

describe('Dojo Training, Rematches & Gauntlets', () => {
  it('defines drills, boss rematches, and gauntlets with valid grading and unlock logic', () => {
    assert.ok(TRAINING_DRILLS.length >= 6);
    assert.ok(REMATCH_BOSSES.length >= 3);
    assert.ok(GAUNTLETS.length >= 1);

    const sv = defaultSave();
    const tr = ensureTraining(sv);
    assert.ok(Array.isArray(tr.completedDrills));

    assert.equal(isBossUnlockedForRematch(sv, 'boss'), false);
    sv.boss = true;
    assert.equal(isBossUnlockedForRematch(sv, 'boss'), true);

    assert.equal(typeof isGauntletUnlocked(sv, GAUNTLETS[0]), 'boolean');
    assert.equal(formatArenaTime(65.4), '01:05.4');
    assert.equal(gradeForTime(15, 25), 'S');
    assert.equal(gradeForTime(25, 25), 'A');
    assert.equal(gradeForTime(45, 25), 'B');
  });

  it('exposes ONLY the 10 Main Bosses in TRAINING_MAIN_BOSSES, all immediately available without changing story unlock flags', () => {
    assert.equal(TRAINING_MAIN_BOSSES.length, 10);
    assert.deepEqual(
      TRAINING_MAIN_BOSSES.map((b) => b.id),
      MAIN_BOSSES.map((mb) => mb.id)
    );

    const fresh = defaultSave();
    for (const b of TRAINING_MAIN_BOSSES) {
      assert.equal(isMainBossTrainingAvailable(b.id), true, `Main Boss ${b.id} must be available for training`);
      // Story defeat flags remain untouched on a fresh save
      assert.equal(isBossUnlockedForRematch(fresh, b.id), false);
    }

    // Mini-bosses and legacy captains must NOT appear in TRAINING_MAIN_BOSSES
    for (const nonMain of ['cap', 'mnk', 'mb_gate', 'mb_bamboo', 'mb_east', 'mb_temple', 'mb_north', 'pb_aokiba_ghost']) {
      assert.equal(isMainBossTrainingAvailable(nonMain), false, `Non-main boss ${nonMain} must not be in TRAINING_MAIN_BOSSES`);
    }
  });
});
