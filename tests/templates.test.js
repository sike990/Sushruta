import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, PLANS } from '../server/engine/i18n.js';

const placeholders = (s) => (String(s).match(/\{\w+\}/g) ?? []).sort();

function flatten(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v)
    ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v]]));
}

test('every language has every English key, with the same placeholders', () => {
  const en = Object.fromEntries(flatten(TEMPLATES.en));
  for (const [lang, tpl] of Object.entries(TEMPLATES)) {
    const mine = Object.fromEntries(flatten(tpl));
    for (const [key, value] of Object.entries(en)) {
      if (key.startsWith('prescription.times_')) continue; // optional special wording
      assert.ok(key in mine, `${lang}.json is missing "${key}"`);
      assert.deepEqual(placeholders(mine[key]), placeholders(value), `${lang}.json "${key}" placeholders changed`);
    }
  }
});

test('every follow-up in a plan has a question and a label', () => {
  for (const plan of Object.values(PLANS)) {
    for (const id of plan.related) {
      assert.ok(TEMPLATES.en.symptom_questions[id], `question for ${id}`);
      assert.ok(TEMPLATES.en.symptom_labels[id], `label for ${id}`);
    }
  }
});
