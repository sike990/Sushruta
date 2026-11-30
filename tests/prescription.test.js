import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePrescription, renderItem } from '../server/engine/prescription.js';

test('parses the standard dictation example', () => {
  const [item] = parsePrescription('Tab Paracetamol 650, twice daily after food, five days.');
  assert.equal(item.medicine, 'Paracetamol');
  assert.equal(item.dose, '650');
  assert.equal(item.frequency, 2);
  assert.equal(item.timing, 'after_food');
  assert.equal(item.days, 5);
  assert.equal(item.known, true);
});

test('parses several medicines and shorthand', () => {
  const items = parsePrescription('Azithromycin 500 mg once daily before food for 3 days, next Cetirizine 10 mg at night for 1 week');
  assert.equal(items.length, 2);
  assert.equal(items[0].dose, '500 mg');
  assert.equal(items[0].timing, 'before_food');
  assert.equal(items[1].frequency, 1);
  assert.equal(items[1].days, 7);
});

test('1-0-1 pattern and misheard names', () => {
  const [item] = parsePrescription('paracetemol 500 1-0-1 for 5 days');
  assert.equal(item.medicine, 'Paracetamol');
  assert.equal(item.frequency, 2);
  assert.equal(item.corrected, true);
});

test('unknown medicine is flagged', () => {
  const [item] = parsePrescription('Zylotrex 20 once daily');
  assert.equal(item.known, false);
});

test('renders for the patient in Hindi and Tamil', () => {
  const [item] = parsePrescription('Paracetamol 650 twice daily after food five days');
  assert.equal(renderItem(item, 'hi'), 'Paracetamol 650, दिन में दो बार, खाने के बाद, 5 दिन तक');
  assert.equal(renderItem(item, 'ta'), 'Paracetamol 650, ஒரு நாளைக்கு 2 முறை, சாப்பிட்ட பிறகு, 5 நாட்கள்');
});

test('commas separate medicines only when a new medicine starts', () => {
  const items = parsePrescription('Paracetamol 650, twice daily, after food, 5 days, Cetirizine 10 mg at night for 3 days');
  assert.equal(items.length, 2);
  assert.equal(items[0].days, 5);
  assert.equal(items[1].medicine, 'Cetirizine');
  assert.equal(items[1].frequency, 1);
});

test('Hinglish dictation', () => {
  const [item] = parsePrescription('Dolo 650 din mein teen baar khane ke baad paanch din');
  assert.equal(item.medicine, 'Dolo');
  assert.equal(item.dose, '650');
  assert.equal(item.frequency, 3);
  assert.equal(item.timing, 'after_food');
  assert.equal(item.days, 5);
  const [b] = parsePrescription('Pantoprazole 40 subah khali pet 2 hafte');
  assert.equal(b.timing, 'before_food');
  assert.equal(b.days, 14);
});

test('full stops between medicines', () => {
  const items = parsePrescription('Tab. Azithromycin 500 once daily for 3 days. Tab. Paracetamol 650 SOS.');
  assert.equal(items.length, 2);
  assert.equal(items[1].sos, true);
});
