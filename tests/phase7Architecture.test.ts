import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mountGame } from '../src/game/engine';
import { escapeHtml } from '../src/game/core/engineHelpers';
import { createExplorationController } from '../src/game/world/explorationController';
import { createPlayerDefenseController } from '../src/game/combat/playerDefenseController';
import { COMBAT_ART_MAP } from '../src/game/skills/combatArts';
import { MAIN_BOSSES } from '../src/game/enemies/mainBosses';
import { TAKESHI_ID } from '../src/game/enemies/bosses/takeshiAI';
import { defaultSave } from '../src/game/narrative/narrative';
import { createHudController } from '../src/game/ui/hudController';

const EXPECTED_DOMAIN_FILES: Record<string, string[]> = {
  '.': ['engine.ts'],
  core: [
    'audioController.ts',
    'engineHelpers.ts',
    'frameLoopController.ts',
    'fullscreen.ts',
    'inputController.ts',
    'tickController.ts',
    'vfxController.ts',
  ],
  world: [
    'exploration.ts',
    'explorationController.ts',
    'mapAndNpcs.ts',
    'mapMarkers.ts',
    'world.ts',
    'worldRegions.ts',
  ],
  combat: [
    'arenaController.ts',
    'combat.ts',
    'combatActionsController.ts',
    'combatIntegrity.ts',
    'playerDefenseController.ts',
    'specialHazards.ts',
    'statusController.ts',
    'statusEffects.ts',
    'training.ts',
    'umbrellaController.ts',
  ],
  skills: [
    'combatArts.ts',
    'combatArtsMechanics.ts',
    'combatArtsUnlocks.ts',
    'economy.ts',
    'emblems.ts',
    'ninjutsu.ts',
    'ninjutsuUnlocks.ts',
    'passiveSkillsUnlocks.ts',
    'prosthetics.ts',
    'prostheticUnlocks.ts',
  ],
  enemies: [
    'foeUpdateController.ts',
    'mainBosses.ts',
    'miniBosses.ts',
    'postBossEncounters.ts',
    'stealthAndAI.ts',
  ],
  'enemies/bosses': [
    'bossCombatAI.ts',
    'goroAI.ts',
    'hayateAI.ts',
    'homuraAI.ts',
    'kageAI.ts',
    'kaienAI.ts',
    'kuroganeAI.ts',
    'oboroAI.ts',
    'shinobuAI.ts',
    'suigetsuAI.ts',
    'takeshiAI.ts',
  ],
  narrative: [
    'flowData.ts',
    'narrative.ts',
    'saveSlots.ts',
    'storyData.ts',
  ],
  ui: [
    'dojoUI.ts',
    'hudController.ts',
    'modalController.ts',
    'uiModals.ts',
    'upgradePanels.ts',
  ],
};

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...collectTsFiles(abs));
    else if (/\.(ts|tsx)$/.test(ent.name)) out.push(abs);
  }
  return out;
}

describe('Phase 7 Architecture: Domain Folder Organization', () => {
  const rootDir = path.resolve(import.meta.dirname, '..');
  const gameDir = path.join(rootDir, 'src/game');

  it('organizes all 59 game modules into their exact domain folders with only engine.ts at src/game root', () => {
    const expectedAll = new Set<string>();
    for (const [folder, files] of Object.entries(EXPECTED_DOMAIN_FILES)) {
      const targetDir = path.join(gameDir, folder);
      assert.ok(fs.existsSync(targetDir), `Missing domain directory: ${folder}`);
      const actualFiles = fs
        .readdirSync(targetDir, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.ts'))
        .map((e) => e.name)
        .sort();
      assert.deepEqual(actualFiles, [...files].sort(), `Unexpected file list in src/game/${folder}`);
      for (const f of files) {
        expectedAll.add(path.posix.normalize(path.posix.join(folder, f)));
      }
    }

    const allDiscovered = collectTsFiles(gameDir)
      .map((abs) => path.relative(gameDir, abs).split(path.sep).join('/'))
      .sort();
    assert.deepEqual(allDiscovered, [...expectedAll].sort());
    assert.equal(allDiscovered.length, 59);
  });

  it('contains zero unresolved relative imports across src/ and tests/', () => {
    const targets = [
      ...collectTsFiles(path.join(rootDir, 'src')),
      ...collectTsFiles(path.join(rootDir, 'tests')),
    ];

    const unresolved: string[] = [];
    for (const file of targets) {
      const src = fs.readFileSync(file, 'utf8');
      const importMatches = src.matchAll(/(?:from|import\s*\()\s*['"](\.[^'"]+)['"]/g);
      for (const m of importMatches) {
        const spec = m[1];
        const base = path.resolve(path.dirname(file), spec);
        const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')];
        if (!candidates.some((c) => fs.existsSync(c))) {
          unresolved.push(`${path.relative(rootDir, file)} -> ${spec}`);
        }
      }
    }
    assert.deepEqual(unresolved, []);
  });

  it('exports core orchestrator and domain modules cleanly from their new locations', () => {
    assert.equal(typeof mountGame, 'function');
    assert.equal(escapeHtml('<k>'), '&lt;k&gt;');
    assert.equal(typeof createExplorationController, 'function');
    assert.equal(typeof createPlayerDefenseController, 'function');
    assert.ok(COMBAT_ART_MAP.ichimonji);
    assert.ok(MAIN_BOSSES.length >= 10);
    assert.equal(TAKESHI_ID, 'mboss_aokiba');
    assert.ok(Array.isArray(defaultSave().lv));
    assert.equal(defaultSave().boss, false);
    assert.equal(typeof createHudController, 'function');
  });
});
