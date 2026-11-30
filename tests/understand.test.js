import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalAnswer, UNCLEAR } from '../server/engine/understand.js';
import { newState, answer, expecting } from '../server/engine/intake.js';

const verdict = (v) => ({ relevant: true, red_flags: [], no_problem: false, complaint_categories: [], yes_no: null,
  duration_value: null, duration_unit: null, age: null, severity: null, ...v });

test('irrelevant answers are asked again, even if they contain a number', () => {
  assert.equal(canonicalAnswer('duration', verdict({ relevant: false }), 'माइकल जैक्सन 3 दिन से सो रहा है'), UNCLEAR);
  const s = newState('hi');
  answer(s, 'खांसी है'); // now asking duration
  assert.equal(expecting(s), 'duration');
  const r = answer(s, UNCLEAR);
  assert.equal(r.kind, 'question'); // rephrased, nothing saved
  assert.equal(s.slots.duration, null);
});

test('the patient\'s own words are kept when the rules can read them', () => {
  assert.equal(canonicalAnswer('yesno', verdict({ yes_no: 'yes' }), 'ज़्यादा नहीं'), 'ज़्यादा नहीं');
});

test('AI fills in what the rules missed', () => {
  assert.equal(canonicalAnswer('complaint', verdict({ complaint_categories: ['stomach'], duration_value: 2, duration_unit: 'day' }), 'gas ban rahi hai do din se'), 'stomach pain for 2 days');
  assert.equal(canonicalAnswer('yesno', verdict({ yes_no: 'no' }), 'aisa kuch mehsoos nahi hota'), 'aisa kuch mehsoos nahi hota'); // rules read "nahi" already
  assert.equal(canonicalAnswer('severity', verdict({ severity: 'severe' }), 'sahan nahi hota'), 'severe');
});

test('AI red flags are added on top of the rules', () => {
  const s = newState('en');
  const r = answer(s, 'stomach pain for 2 days', undefined, { extraRedFlags: ['fainting'] });
  assert.equal(r.kind, 'urgent');
});
