import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../src/game/narrative/narrative.ts';
import {
  PROSTHETIC_TOOLS,
  BASE_TOOL_FORMS,
  PROSTHETIC_FORM_MAP,
  PROSTHETIC_SKILLS,
  PROSTHETIC_FOLLOWUPS,
  getActiveToolForm,
  toolFormCost,
  spentProstheticPoints,
} from '../src/game/skills/prosthetics.ts';

describe('Prosthetic Tools System', () => {
  it('defines all 11 prosthetic tools including the 6 advanced combat tools', () => {
    assert.equal(PROSTHETIC_TOOLS.length, 11);
    assert.equal(BASE_TOOL_FORMS.length, 11);

    const namesAndIds = PROSTHETIC_TOOLS.map((t) => `${t.id}:${t.forms[0].id}`);
    const requiredSubstrings = ['hook', 'shuriken', 'axe', 'flame', 'cracker', 'umbrella', 'raven', 'abduction', 'whistle', 'sabimaru', 'spear'];
    for (const req of requiredSubstrings) {
      assert.ok(
        namesAndIds.some((s) => s.toLowerCase().includes(req)),
        `Missing prosthetic tool matching: ${req}`
      );
    }

    for (const tool of PROSTHETIC_TOOLS) {
      assert.ok(tool.name.length > 0);
      assert.ok(tool.forms.length >= 1, `Tool ${tool.id} must have >=1 form`);
      for (const f of tool.forms) {
        assert.ok(PROSTHETIC_FORM_MAP[f.id], `Form ${f.id} missing from PROSTHETIC_FORM_MAP`);
        assert.ok(f.cost >= 0);
        assert.ok(['base', 'adv1', 'adv2'].includes(f.tier));
      }
    }
  });

  it('resolves active tool forms, emblem costs, follow-ups, and prosthetic skill points', () => {
    const sv = defaultSave();
    for (let i = 0; i < PROSTHETIC_TOOLS.length; i++) {
      const form = getActiveToolForm(sv, i);
      assert.equal(form.id, BASE_TOOL_FORMS[i]);
      const cost = toolFormCost(sv, form);
      assert.ok(Number.isFinite(cost) && cost >= 0);
    }

    assert.ok(PROSTHETIC_SKILLS.length > 0);
    assert.ok(Object.keys(PROSTHETIC_FOLLOWUPS).length > 0);
    assert.equal(spentProstheticPoints(sv), 0);

    const upgradedForm = PROSTHETIC_TOOLS[0].forms.find((f) => f.unlockNeed && f.unlockNeed.sp > 0);
    assert.ok(upgradedForm, 'Expected at least one upgradeable prosthetic form');
    sv.toolForms = [...sv.toolForms, upgradedForm.id];
    assert.ok(spentProstheticPoints(sv) >= upgradedForm.unlockNeed!.sp);
  });
});
