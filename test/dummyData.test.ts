/**
 * Die Beispieldaten liegen als Datei im Auslieferungsformat vor (A7) und
 * laufen beim Laden durch dieselbe Prüfung wie eine fremde Datei. Dieser Test
 * hält sie dort fest: was hier durchfällt, fällt beim Anwender beim Start
 * durch.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { importJson } from '../src/core/storage.ts';
import { CHAPTER_MAX_LINES, registerCountOf } from '../src/core/model.ts';

const state = importJson(readFileSync(new URL('../public/data/dummy-data.json', import.meta.url), 'utf8'));

test('Beispieldaten sind importierbar und vollständig', () => {
  assert.equal(state.folders.length, 6);
  for (const folder of state.folders) {
    assert.match(folder.index, /^[A-Z0-9]{1,3}$/, `Kennung von ${folder.title}`);
    assert.ok(folder.title.length > 0, 'jeder Ordner hat einen Titel');
    assert.match(folder.color, /^#[0-9a-f]{6}$/, `Farbe von ${folder.title}`);
  }
});

test('Beispieldaten zeigen jeden Ordner- und jeden Registertyp mindestens einmal', () => {
  const folderTypes = new Set(state.folders.map((f) => f.folderType));
  const registerTypes = new Set(state.folders.map((f) => f.registerType));
  for (const type of state.config.folderTypes) assert.ok(folderTypes.has(type.label), type.label);
  for (const type of state.config.registerTypes) assert.ok(registerTypes.has(type.name), type.name);
});

test('Beispieldaten haben keine leere Rubrik und keine doppelte Kennung', () => {
  const indices = new Set<string>();
  for (const folder of state.folders) {
    assert.equal(indices.has(folder.index), false, `Kennung ${folder.index} doppelt`);
    indices.add(folder.index);
    assert.equal(folder.chapters.length, registerCountOf(folder.registerType, state.config));
    for (const [i, chapter] of folder.chapters.entries()) {
      assert.ok(chapter.trim().length > 0, `${folder.title}, Rubrik ${i + 1} ist leer`);
    }
  }
});

test('Beispieldaten zeigen mehrzeilige Rubriken bis zur Höchstzahl', () => {
  const lineCounts = state.folders.flatMap((f) => f.chapters).map((c) => c.split('\n').length);
  assert.equal(Math.max(...lineCounts), CHAPTER_MAX_LINES);
});
