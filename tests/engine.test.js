import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDuration, parseYesNo, detectRedFlags, detectCategories, parseAge } from '../server/engine/lexicon.js';
import { newState, answer } from '../server/engine/intake.js';
import { buildProfile } from '../server/engine/profile.js';

test('durations in several languages', () => {
  assert.deepEqual(parseDuration('तीन हफ्ते से खांसी है'), { value: 3, unit: 'week', days: 21 });
  assert.deepEqual(parseDuration('teen hafte se khaansi hai'), { value: 3, unit: 'week', days: 21 });
  assert.deepEqual(parseDuration('for 5 days'), { value: 5, unit: 'day', days: 5 });
  assert.deepEqual(parseDuration('இரண்டு வாரமாக இருமல்'), { value: 2, unit: 'week', days: 14 });
  assert.deepEqual(parseDuration('৫ দিন ধরে'), { value: 5, unit: 'day', days: 5 });
  assert.equal(parseDuration('kal se bukhar')?.days, 1);
  assert.equal(parseDuration('pata nahi'), null);
});

test('yes / no / dont know', () => {
  assert.equal(parseYesNo('हाँ'), 'yes');
  assert.equal(parseYesNo('nahi, do hafte'), 'no');
  assert.equal(parseYesNo('पता नहीं'), 'dontknow');
  assert.equal(parseYesNo('ஆம்'), 'yes');
  assert.equal(parseYesNo('আমার নাম রিয়া'), null);
});

test('red flags, but not blood pressure', () => {
  assert.deepEqual(detectRedFlags('सीने में दर्द है'), ['chest_pain']);
  assert.deepEqual(detectRedFlags('saans lene mein dikkat'), ['breathless']);
  assert.deepEqual(detectRedFlags('mujhe blood pressure hai'), []);
});

test('complaint categories keep spoken order', () => {
  assert.deepEqual(detectCategories('khaansi aur bukhar'), ['cough', 'fever']);
  assert.deepEqual(detectCategories('I have a toothache'), ['tooth']);
  assert.equal(parseAge('मेरी उम्र 42 साल है'), 42);
});

test('full Hindi cough intake builds a profile with a screening flag', () => {
  const s = newState('hi');
  let r = answer(s, 'तीन हफ्ते से खांसी है');
  assert.equal(r.kind, 'confirm');
  r = answer(s, 'हाँ');
  r = answer(s, 'हाँ'); // evening fever
  r = answer(s, 'हाँ'); // weight loss
  r = answer(s, 'नहीं, खून नहीं आता'); // blood in cough: denied, must not be urgent
  assert.notEqual(r.kind, 'urgent');
  r = answer(s, 'कोई नहीं'); // past illness
  r = answer(s, 'नहीं'); // medicines
  r = answer(s, 'नहीं'); // allergies
  r = answer(s, '42'); // age → confirm
  assert.equal(r.kind, 'confirm');
  r = answer(s, 'हाँ');
  assert.equal(r.kind, 'summary');
  r = answer(s, 'हाँ');
  assert.equal(r.kind, 'done');
  const p = buildProfile(s);
  assert.equal(p.duration.days, 21);
  assert.equal(p.related.weight_loss, true);
  assert.equal(p.related.blood_cough, false);
  assert.ok(p.screening.some((f) => f.includes('2 weeks')));
});

test('red flag stops the interview', () => {
  const s = newState('en');
  const r = answer(s, 'I have chest pain since morning');
  assert.equal(r.kind, 'urgent');
  assert.deepEqual(s.redFlags, ['chest_pain']);
});

test('noise asks to repeat and offers buttons after two failures', () => {
  const s = newState('hi');
  answer(s, 'खांसी है');
  assert.equal(answer(s, '').kind, 'retry');
  const r = answer(s, 'xyz', 0.2);
  assert.equal(r.kind, 'retry');
  assert.ok(r.options.length > 0);
});

test('correction in summary updates the duration', () => {
  const s = newState('en');
  answer(s, 'cough for 3 weeks'); answer(s, 'yes');
  ['no', 'no', 'no', 'none', 'no', 'no'].forEach((a) => answer(s, a));
  answer(s, '30'); answer(s, 'yes');
  const r = answer(s, 'no, 2 weeks');
  assert.equal(r.kind, 'summary');
  assert.equal(s.slots.duration.days, 14);
});

test('partial yes, strong no, implied yes', () => {
  assert.equal(parseYesNo('ज़्यादा नहीं निकल रहा है'), 'yes');
  assert.equal(parseYesNo('कभी कभी आता है'), 'yes');
  assert.equal(parseYesNo('thoda sa'), 'yes');
  assert.equal(parseYesNo('बिल्कुल नहीं'), 'no');
  assert.equal(parseYesNo('थोड़ा भी नहीं'), 'no');
  assert.equal(parseYesNo('खांसी में खून आता है'), 'yes');
  assert.equal(parseYesNo('नहीं आता'), 'no');
  assert.equal(parseYesNo('शायद'), 'dontknow');
  assert.equal(parseYesNo('not much'), 'yes');
});

test('"not much" blood is still a red flag', () => {
  const s = newState('hi');
  answer(s, 'तीन हफ्ते से खांसी है'); answer(s, 'हाँ');
  answer(s, 'नहीं'); answer(s, 'नहीं'); // evening fever, weight loss
  const r = answer(s, 'ज़्यादा नहीं निकल रहा है'); // blood in cough
  assert.equal(r.kind, 'urgent');
});

test('richer durations', () => {
  assert.equal(parseDuration('डेढ़ हफ्ते से')?.days, 11);
  assert.equal(parseDuration('2-3 दिन से')?.value, 3);
  assert.equal(parseDuration('do teen din se')?.value, 3);
  assert.equal(parseDuration('परसों से')?.days, 2);
  assert.equal(parseDuration('आज सुबह से')?.days, 1);
});

test('patient whose problem is cured is recorded as a follow-up', () => {
  const s = newState('hi');
  let r = answer(s, 'मेरी तकलीफ ठीक हो गई है');
  assert.equal(r.kind, 'question');
  assert.equal(s.phase, 'no_problem');
  r = answer(s, 'नहीं');
  assert.equal(r.kind, 'done');
  assert.equal(buildProfile(s).category, 'followup');
});

test('cured patient with a new problem continues the intake', () => {
  const s = newState('hi');
  answer(s, 'मुझे कुछ तकलीफ नहीं है');
  const r = answer(s, 'हाँ, पेट में दर्द है');
  assert.equal(s.slots.category, 'stomach');
  assert.equal(r.kind, 'question');
});

test('"ठीक हो गई, और कुछ नहीं" ends as a follow-up, not a new complaint', () => {
  const s = newState('hi');
  answer(s, 'मुझे कुछ तकलीफ नहीं है');
  const r = answer(s, 'मेरी तकलीफ ठीक हो गई है, और कुछ नहीं');
  assert.equal(r.kind, 'done');
});
