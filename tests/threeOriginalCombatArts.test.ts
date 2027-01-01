import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, syncNarrativeMigration } from '../src/game/narrative/narrative.ts';
import { hydrateSave } from '../src/game/narrative/saveSlots.ts';
import {
  COMBAT_ARTS,
  COMBAT_ART_MAP,
  ART_MOVES,
  artLevel,
  artUpgradeNeed,
  spentArtPoints,
} from '../src/game/skills/combatArts.ts';
import {
  ALL_COMBAT_ART_IDS,
  COMBAT_ART_UNLOCK_SPECS,
  isCombatArtUnlocked,
  unlockCombatArtViaSkillTree,
  claimBossCombatArtReward,
  getCombatArtUIStatus,
} from '../src/game/skills/combatArtsUnlocks.ts';
import {
  DRAGON_FANG_MAX_RANGE,
  DRAGON_FANG_MIN_BODY_RADIUS,
  canStartCombatArtEmblemCheck,
  validateDragonFangStart,
  canWrapBehindTarget,
  computeWrapDestination,
  stepDragonFangWrap,
  type DragonFangTargetInfo,
} from '../src/game/skills/combatArtsMechanics.ts';

function makeFoe(overrides: Partial<DragonFangTargetInfo> = {}): DragonFangTargetInfo {
  return {
    x: 0,
    y: 0,
    z: 4,
    rotY: Math.PI, // facing -Z (toward player at 0,0,0)
    scale: 1,
    dead: false,
    ally: false,
    type: 'ashigaru',
    ...overrides,
  };
}

describe('Three Original Combat Arts & Progressive Upgrades', () => {
  it('registers Crescent Reaper, Heaven Splitter, and Dragon Fang alongside all 17 existing arts', () => {
    assert.equal(COMBAT_ARTS.length, 20);
    assert.equal(ALL_COMBAT_ART_IDS.length, 20);

    for (const id of ['crescent_reaper', 'heaven_splitter', 'dragon_fang'] as const) {
      const def = COMBAT_ART_MAP[id];
      assert.ok(def, `Missing CombatArtDef for ${id}`);
      assert.equal(def.cost, 2);
      assert.equal(def.maxLv, 3);
      assert.ok(def.levelDescs && def.levelDescs.length === 3);
      for (const lvDesc of def.levelDescs!) {
        assert.ok(lvDesc.trim().length > 12);
      }
      assert.ok(COMBAT_ART_UNLOCK_SPECS[id]);
    }

    // Existing arts remain intact
    for (const legacyId of ['whirlwind', 'ichimonji', 'ashina_cross', 'sakura_dance', 'spiral_cloud'] as const) {
      assert.ok(COMBAT_ART_MAP[legacyId], `Missing legacy art ${legacyId}`);
    }
  });

  it('defines distinct multi-stage MoveKeys and Posture escalation across Lv1/Lv2/Lv3', () => {
    // 1. Crescent Reaper: low -> high -> spin finisher (strongest posture)
    assert.ok(ART_MOVES.crescentLow.dm > 0 && ART_MOVES.crescentLow.po > 0);
    assert.ok(ART_MOVES.crescentHigh.po > ART_MOVES.crescentLow.po);
    assert.ok(ART_MOVES.crescentSpin.po > ART_MOVES.crescentHigh.po);
    assert.equal(ART_MOVES.crescentSpin.heavy, true);

    // 2. Heaven Splitter: air1 -> air2 -> landing vertical slam (strongest posture)
    assert.ok(ART_MOVES.heavenPlunge.po > ART_MOVES.heavenAir2.po);
    assert.ok(ART_MOVES.heavenAir2.po > ART_MOVES.heavenAir1.po);
    assert.equal(ART_MOVES.heavenPlunge.heavy, true);

    // 3. Dragon Fang: lunge+thrust1 -> zero-damage wrap move -> back thrust2 -> distinct upward ascension slash
    assert.ok(ART_MOVES.dragonFangThrust1.dm > 0);
    assert.equal(ART_MOVES.dragonFangWrapMove.dm, 0);
    assert.equal(ART_MOVES.dragonFangWrapMove.po, 0);
    assert.ok(ART_MOVES.dragonFangThrust2.dm > 0);
    assert.ok(ART_MOVES.dragonFangAscension.dm > ART_MOVES.dragonFangThrust2.dm);
    assert.ok(ART_MOVES.dragonFangAscension.po > ART_MOVES.dragonFangThrust2.po);
    assert.equal(ART_MOVES.dragonFangAscension.heavy, true);
  });

  it('supports unlocking and independent SP/Sen/Iron upgrades Lv1->Lv2->Lv3 with save persistence', () => {
    const sv = defaultSave();
    const hasSkill = (k: string) => (sv.sk || []).includes(k);

    // All three start locked
    assert.equal(isCombatArtUnlocked(sv, 'crescent_reaper'), false);
    assert.equal(isCombatArtUnlocked(sv, 'heaven_splitter'), false);
    assert.equal(isCombatArtUnlocked(sv, 'dragon_fang'), false);

    // Crescent Reaper unlocked by defeating mb_aokiba_reaper
    const reaperBoss = claimBossCombatArtReward(sv, 'mb_aokiba_reaper');
    assert.equal(reaperBoss.unlocked, true);
    assert.equal(reaperBoss.artId, 'crescent_reaper');
    assert.equal(artLevel(sv, 'crescent_reaper'), 1);

    // Heaven Splitter requires air_master + 2 SP
    assert.equal(unlockCombatArtViaSkillTree(sv, 'heaven_splitter', 5, hasSkill).ok, false);
    sv.sk = ['air_master', 'dash'];
    const heavenStatus = getCombatArtUIStatus(sv, 'heaven_splitter', hasSkill, 2);
    assert.equal(heavenStatus.state, 'available');
    assert.equal(unlockCombatArtViaSkillTree(sv, 'heaven_splitter', 2, hasSkill).ok, true);
    assert.equal(artLevel(sv, 'heaven_splitter'), 1);

    // Dragon Fang requires dash + 2 SP
    assert.equal(unlockCombatArtViaSkillTree(sv, 'dragon_fang', 2, hasSkill).ok, true);
    assert.equal(artLevel(sv, 'dragon_fang'), 1);

    // Simulate player paying upgrade costs independently up to Lv2 and Lv3
    const need1 = artUpgradeNeed('crescent_reaper', 1);
    const need2 = artUpgradeNeed('crescent_reaper', 2);
    assert.equal(need1.sp, 1);
    assert.equal(need1.sen, 150);
    assert.equal(need1.iron, 1);
    assert.equal(need2.sp, 2);
    assert.equal(need2.sen, 320);
    assert.equal(need2.iron, 2);

    sv.artsLv.crescent_reaper = 2;
    sv.artsLv.dragon_fang = 3;
    const expectedSp =
      COMBAT_ART_MAP.heaven_splitter.unlockSp +
      COMBAT_ART_MAP.dragon_fang.unlockSp +
      1 + // crescent_reaper Lv2
      1 + // dragon_fang Lv2
      2; // dragon_fang Lv3
    assert.equal(spentArtPoints(sv), expectedSp);

    // Persist cleanly through JSON serialize/hydrate/migration
    const roundTripped = hydrateSave(JSON.stringify(sv));
    syncNarrativeMigration(roundTripped);
    assert.equal(isCombatArtUnlocked(roundTripped, 'crescent_reaper'), true);
    assert.equal(isCombatArtUnlocked(roundTripped, 'heaven_splitter'), true);
    assert.equal(isCombatArtUnlocked(roundTripped, 'dragon_fang'), true);
    assert.equal(artLevel(roundTripped, 'crescent_reaper'), 2);
    assert.equal(artLevel(roundTripped, 'heaven_splitter'), 1);
    assert.equal(artLevel(roundTripped, 'dragon_fang'), 3);
  });

  it('checks Spirit Emblems before starting and prevents starting/deducting when blocked or lacking target', () => {
    const sv = defaultSave();
    sv.unlockedArts = ['crescent_reaper', 'heaven_splitter', 'dragon_fang'];
    sv.artsLv = { crescent_reaper: 2, heaven_splitter: 2, dragon_fang: 2 };

    // Insufficient Spirit Emblems -> blocked, 0 spent
    const lowSpirit = canStartCombatArtEmblemCheck({
      sv,
      def: COMBAT_ART_MAP.crescent_reaper,
      unlocked: true,
      lv: 2,
      h: 0,
      spirit: 1,
      stam: 40,
      isTraining: false,
    });
    assert.equal(lowSpirit.ok, false);
    assert.equal(lowSpirit.costToSpend, 0);

    // Dragon Fang without target -> fails precheck, does NOT spend emblems
    const noTargetPrecheck = validateDragonFangStart({ x: 0, y: 0, z: 0 }, null, () => false);
    assert.equal(noTargetPrecheck.ok, false);
    const blockedStart = canStartCombatArtEmblemCheck({
      sv,
      def: COMBAT_ART_MAP.dragon_fang,
      unlocked: true,
      lv: 2,
      h: 0,
      spirit: 10,
      stam: 40,
      isTraining: false,
      dragonFangCheck: noTargetPrecheck,
    });
    assert.equal(blockedStart.ok, false);
    assert.equal(blockedStart.costToSpend, 0);

    // Dragon Fang blocked by wall between player and target -> blocked cleanly without spending emblems
    const wallTarget = makeFoe({ x: 0, z: 6 });
    const wallPrecheck = validateDragonFangStart(
      { x: 0, y: 0, z: 0 },
      wallTarget,
      (x, z) => Math.abs(x) < 1 && z > 2.5 && z < 3.5
    );
    assert.equal(wallPrecheck.ok, false);

    // Dragon Fang out of range -> blocked cleanly
    const farTarget = makeFoe({ x: 0, z: DRAGON_FANG_MAX_RANGE + 2 });
    assert.equal(validateDragonFangStart({ x: 0, y: 0, z: 0 }, farTarget, () => false).ok, false);

    // Valid target & emblems -> allowed once with cost = 2
    const validPrecheck = validateDragonFangStart({ x: 0, y: 0, z: 0 }, makeFoe({ x: 0, z: 5 }), () => false, [-30, 30, -30, 30]);
    assert.equal(validPrecheck.ok, true);
    const ready = canStartCombatArtEmblemCheck({
      sv,
      def: COMBAT_ART_MAP.dragon_fang,
      unlocked: true,
      lv: 2,
      h: 0,
      spirit: 5,
      stam: 40,
      isTraining: false,
      dragonFangCheck: validPrecheck,
    });
    assert.equal(ready.ok, true);
    assert.equal(ready.costToSpend, 2);

    // Ground-only art rejected in air without spending
    const airRejected = canStartCombatArtEmblemCheck({
      sv,
      def: COMBAT_ART_MAP.crescent_reaper,
      unlocked: true,
      lv: 2,
      h: 1.5,
      spirit: 5,
      stam: 40,
      isTraining: false,
    });
    assert.equal(airRejected.ok, false);
    assert.equal(airRejected.costToSpend, 0);

    // Heaven Splitter works both on ground and mid-air
    const heavenAir = canStartCombatArtEmblemCheck({
      sv,
      def: COMBAT_ART_MAP.heaven_splitter,
      unlocked: true,
      lv: 3,
      h: 1.5,
      spirit: 5,
      stam: 40,
      isTraining: false,
    });
    assert.equal(heavenAir.ok, true);
    assert.equal(heavenAir.costToSpend, 2);
  });

  it('enforces Boss/Mini-Boss resistance rules on Dragon Fang wrap-around', () => {
    // Normal enemies allow wrap-around
    assert.equal(canWrapBehindTarget(makeFoe()).allowed, true);

    // Giant / oni / colossus bosses always block wrap-around
    assert.equal(canWrapBehindTarget(makeFoe({ type: 'oni', isBoss: true })).allowed, false);
    assert.equal(canWrapBehindTarget(makeFoe({ type: 'colossus_golem', isMiniBoss: true })).allowed, false);

    // Boss executing a peril attack blocks wrap
    assert.equal(canWrapBehindTarget(makeFoe({ isMainBoss: true, type: 'kage_lord', peril: 0.4 })).allowed, false);

    // Armored / Phase 2+ / upright guarding boss resists unless staggered/broken/shocked
    assert.equal(canWrapBehindTarget(makeFoe({ isMainBoss: true, type: 'raiden', armorTag: true })).allowed, false);
    assert.equal(canWrapBehindTarget(makeFoe({ isMainBoss: true, type: 'raiden', phase: 2 })).allowed, false);
    assert.equal(canWrapBehindTarget(makeFoe({ isMiniBoss: true, type: 'samurai_cpt', isGuarding: true })).allowed, false);

    // Broken or shocked boss opens up for wrap-around (unless giant oni/colossus)
    assert.equal(canWrapBehindTarget(makeFoe({ isMainBoss: true, type: 'raiden', phase: 2, broken: 1.2 })).allowed, true);
    assert.equal(canWrapBehindTarget(makeFoe({ isMiniBoss: true, type: 'samurai_cpt', isGuarding: true, shock: 0.8 })).allowed, true);
  });

  it('interpolates smooth Dragon Fang wrap-around behind enemy facing, prevents clipping, and aborts on walls or lost lock', () => {
    // Enemy at (0, 0, 5) facing -Z (rotY = PI), so its back is +Z (angle = 0 relative to enemy)
    const foe = makeFoe({ x: 0, z: 5, rotY: Math.PI });
    const playerStart = { x: 0, y: 0, z: 3.4 }; // in front of enemy (angle = PI)

    const dest = computeWrapDestination(playerStart, foe, () => false, [-20, 20, -20, 20]);
    assert.equal(dest.ok, true);
    assert.ok(dest.z > foe.z, `Expected destination behind enemy (+Z > ${foe.z}), got z=${dest.z}`);
    assert.ok(Math.hypot(dest.x - foe.x, dest.z - foe.z) >= DRAGON_FANG_MIN_BODY_RADIUS);

    // Multi-step smooth interpolation around the enemy without entering body radius
    let pos = { ...playerStart };
    let progress = 0;
    const startAngle = Math.atan2(pos.x - foe.x, pos.z - foe.z);
    const startRadius = Math.hypot(pos.x - foe.x, pos.z - foe.z);
    let steps = 0;
    while (progress < 1 && steps < 20) {
      // Simulate enemy turning slightly mid-wrap to verify dynamic destination update
      const movingFoe = { ...foe, rotY: Math.PI + 0.15 * progress };
      const res = stepDragonFangWrap({
        progress,
        dur: 0.18,
        dt: 0.04,
        startAngle,
        startRadius,
        sideSign: 1,
        playerPos: pos,
        foe: movingFoe,
        lockStillMatches: true,
        isBlocked: () => false,
        arenaBounds: [-20, 20, -20, 20],
      });
      assert.equal(res.aborted, false);
      const distFromBody = Math.hypot(res.x - movingFoe.x, res.z - movingFoe.z);
      assert.ok(
        distFromBody >= DRAGON_FANG_MIN_BODY_RADIUS - 1e-6,
        `Clipped inside enemy body radius: ${distFromBody}`
      );
      pos = { x: res.x, y: 0, z: res.z };
      progress = res.nextProgress;
      steps++;
    }
    assert.equal(progress, 1);
    assert.ok(pos.z > foe.z, 'Player finished smoothly behind enemy');

    // Aborts cleanly if wall/obstacle blocks space behind enemy
    const blockedBehind = computeWrapDestination(
      playerStart,
      foe,
      (_x, z) => z > 5.4,
      [-20, 20, -20, 20]
    );
    assert.equal(blockedBehind.ok, false);

    // Aborts cleanly if Target Lock is lost mid-wrap
    const lostLockStep = stepDragonFangWrap({
      progress: 0.35,
      dur: 0.18,
      dt: 0.04,
      startAngle,
      startRadius,
      sideSign: 1,
      playerPos: playerStart,
      foe,
      lockStillMatches: false,
      isBlocked: () => false,
    });
    assert.equal(lostLockStep.aborted, true);
    assert.equal(lostLockStep.active, false);
  });
});
