import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, syncNarrativeMigration, type SaveState } from '../src/game/narrative/narrative.ts';
import { hydrateSave } from '../src/game/narrative/saveSlots.ts';
import { TREE, createEconomyHelpers } from '../src/game/skills/economy.ts';
import {
  PASSIVE_SKILL_IDS,
  PASSIVE_SKILL_SPECS,
  PassiveSkillsUnlockManager,
  getPassiveSkillUIStatus,
  canPurchasePassiveSkill,
  purchasePassiveSkill,
  getAvailableSkillBranches,
} from '../src/game/skills/passiveSkillsUnlocks.ts';

describe('Passive Skills Progressive Acquisition & Unlock System', () => {
  it('covers all 23 existing TREE passive skills without adding or deleting any skill', () => {
    const treeEntries = [...TREE.الساموراي, ...TREE.الشينوبي];
    assert.equal(treeEntries.length, 23);
    assert.equal(PASSIVE_SKILL_IDS.length, 23);

    for (const [id, name, desc, cost, req] of treeEntries) {
      assert.ok(PassiveSkillsUnlockManager.isSkillId(id), `Missing manager spec for ${id}`);
      const spec = PASSIVE_SKILL_SPECS[id];
      assert.equal(spec.name, name);
      assert.equal(spec.effectDesc, desc);
      assert.equal(spec.spCost, cost);
      assert.equal(spec.reqSkill, req);
    }
  });

  it('starts with 0 passive skills active and keeps locked skills inactive until purchased', () => {
    const sv = defaultSave();
    const eco = createEconomyHelpers(sv);

    assert.equal(sv.sk.length, 0);
    assert.equal(PassiveSkillsUnlockManager.getPurchased(sv).length, 0);
    assert.equal(PassiveSkillsUnlockManager.getLocked(sv).length, 23);
    assert.equal(eco.has('atk1'), false);
    assert.equal(eco.power0(), 1);
    assert.deepEqual(getAvailableSkillBranches(sv), ['الساموراي', 'الشينوبي']);
  });

  it('differentiates all 6 UI states cleanly and provides full lock notice metadata', () => {
    const sv = defaultSave();

    // 1. Locked: par2 before cap/mboss_aokiba and without par1
    const lockedSt = getPassiveSkillUIStatus(sv, 'par2', 5);
    assert.equal(lockedSt.state, 'locked');
    assert.ok(lockedSt.noticeCondition.includes('رايدن'));
    assert.ok(lockedSt.noticePrereq.includes('عين الصقر'));

    // 2. Requirement In Progress: rise needs Ch2 + 300 XP; give Ch2 with 150 XP -> in_progress
    sv.seen = ['aokiba_hamlet', 'takehara_basin', 'mizunari_wilds'];
    sv.xp = 150;
    const progSt = getPassiveSkillUIStatus(sv, 'rise', 5);
    assert.equal(progSt.state, 'in_progress');
    assert.ok(progSt.progress.pct > 0 && progSt.progress.pct < 100);

    // 3. Missing Prerequisite: chain_deflect gate is Ch2 (now met), missing par1
    const missingPreSt = getPassiveSkillUIStatus(sv, 'chain_deflect', 5);
    assert.equal(missingPreSt.state, 'missing_prereq');
    assert.equal(missingPreSt.gateMet, true);
    assert.equal(missingPreSt.prereqMet, false);

    // 4. Insufficient Points: atk1 has gate met and no prereq, give 0 SP -> insufficient_points
    const noSpSt = getPassiveSkillUIStatus(sv, 'atk1', 0);
    assert.equal(noSpSt.state, 'insufficient_points');
    assert.equal(noSpSt.canPurchase, false);

    // 5. Available -> 6. Purchased
    const availSt = getPassiveSkillUIStatus(sv, 'atk1', 1);
    assert.equal(availSt.state, 'available');
    assert.equal(availSt.canPurchase, true);

    const buyRes = purchasePassiveSkill(sv, 'atk1', 1);
    assert.equal(buyRes.ok, true);
    assert.equal(buyRes.status.state, 'purchased');
    assert.equal(getPassiveSkillUIStatus(sv, 'atk1', 0).state, 'purchased');
  });

  it('prevents bypassing prerequisites/gates, prevents double purchase, and preserves exact Skill Point & damage math', () => {
    const sv = defaultSave();
    sv.xp = 1500; // 10 earned SP
    const eco = createEconomyHelpers(sv);
    assert.equal(eco.points(), 10);

    // Cannot bypass atk1 or Chapter 3/seal gate for atk2
    const badAtk2 = canPurchasePassiveSkill(sv, 'atk2', eco.points());
    assert.equal(badAtk2.ok, false);

    // Buy atk1 -> consumes 1 SP and increases power0 by +15%
    assert.equal(purchasePassiveSkill(sv, 'atk1', eco.points()).ok, true);
    assert.equal(eco.points(), 9);
    assert.ok(Math.abs(eco.power0() - 1.15) < 1e-6);

    // Duplicate purchase is blocked and SP stays unchanged
    const dup = purchasePassiveSkill(sv, 'atk1', eco.points());
    assert.equal(dup.ok, false);
    assert.equal(eco.points(), 9);

    // Grant 1 regional seal -> atk2 becomes purchasable and adds +15%
    sv.keys = ['seal_aokiba'];
    assert.equal(purchasePassiveSkill(sv, 'atk2', eco.points()).ok, true);
    assert.equal(eco.points(), 6);
    assert.ok(Math.abs(eco.power0() - 1.3) < 1e-6);

    // Cannot buy shinobi_step before quiet (even in Ch2 with seals)
    assert.equal(purchasePassiveSkill(sv, 'shinobi_step', eco.points()).ok, false);
    assert.equal(purchasePassiveSkill(sv, 'quiet', eco.points()).ok, true);
    assert.equal(purchasePassiveSkill(sv, 'shinobi_step', eco.points()).ok, true);
    assert.equal(eco.points(), 3);
  });

  it('preserves existing passive skills and remaining SP across save/load and legacy save migration', () => {
    const legacy = defaultSave() as Partial<SaveState>;
    delete legacy.unlockedSkillBranches;
    delete legacy.passiveUnlockMeta;
    delete legacy.passiveGateReady;
    legacy.xp = 900; // 6 SP
    legacy.sk = ['atk1', 'par1', 'def1', 'atk1']; // includes duplicate in legacy data
    legacy.q = { gate: 2 };

    const hydrated = hydrateSave(JSON.stringify(legacy));
    syncNarrativeMigration(hydrated);
    const eco = createEconomyHelpers(hydrated);

    // Deduplicated, preserved all 3 owned skills, untouched quest state, exact remaining SP (6 XP + 1 quest - 3 spent = 4)
    assert.deepEqual(hydrated.sk, ['atk1', 'par1', 'def1']);
    assert.equal(eco.points(), 4);
    assert.equal(hydrated.q.gate, 2);
    // Unowned skills were NOT auto-granted
    assert.equal(eco.has('atk2'), false);
    assert.equal(eco.has('quiet'), false);
    assert.ok(hydrated.passiveUnlockMeta?.atk1);
    assert.ok(hydrated.unlockedSkillBranches?.includes('الساموراي'));

    // Round-trip save consistency
    const rt = hydrateSave(JSON.stringify(hydrated));
    assert.deepEqual(rt.sk, hydrated.sk);
    assert.equal(createEconomyHelpers(rt).points(), 4);
    assert.deepEqual(rt.passiveUnlockMeta?.par1?.skillId, 'par1');
  });
});
