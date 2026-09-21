import test from 'node:test';
import assert from 'node:assert/strict';

import { compareIndex, sortFolders, splitIndex } from '../src/core/sorting.ts';
import { createFolder, DEFAULT_CONFIG } from '../src/core/model.ts';

test('splitIndex trennt Buchstaben und Zahl', () => {
  assert.deepEqual(splitIndex('A10'), { letters: 'A', number: 10 });
  assert.deepEqual(splitIndex('b'), { letters: 'B', number: Number.NaN });
});

test('compareIndex sortiert die Zahl numerisch, nicht alphabetisch', () => {
  assert.ok(compareIndex('A2', 'A10') < 0);
  assert.ok(compareIndex('A10', 'B1') < 0);
  assert.equal(compareIndex('A1', 'A1'), 0);
});

test('compareIndex stellt Kennungen ohne Zahl vor die mit Zahl und Leeres ans Ende', () => {
  assert.ok(compareIndex('A', 'A1') < 0);
  assert.ok(compareIndex('', 'A1') > 0);
  assert.ok(compareIndex('A1', '') < 0);
  assert.equal(compareIndex('', ''), 0);
});

test('sortFolders lässt die Eingabe unberührt und entscheidet bei Gleichstand über den Titel', () => {
  const input = [
    createFolder(DEFAULT_CONFIG, { index: 'A10', title: 'zehn' }),
    createFolder(DEFAULT_CONFIG, { index: 'A1', title: 'Wohnung' }),
    createFolder(DEFAULT_CONFIG, { index: 'A1', title: 'Arbeit' }),
  ];
  const sorted = sortFolders(input);
  assert.deepEqual(sorted.map((f) => f.title), ['Arbeit', 'Wohnung', 'zehn']);
  assert.equal(input[0].title, 'zehn');
});
