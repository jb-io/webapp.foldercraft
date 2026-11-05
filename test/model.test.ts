import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_CONFIG, SCHEMA_VERSION, copyTitleFor, createFolder, duplicateFolder, limitChapterLines, normalizeChapter,
  emptyState, nextFreeIndex, normalizeConfig, normalizeIndex, normalizeState,
  registerCountOf,
} from '../src/core/model.ts';

test('emptyState ist gültig und trägt die aktuelle Schemaversion', () => {
  const state = emptyState();
  assert.equal(state.version, SCHEMA_VERSION);
  assert.deepEqual(state.folders, []);
  assert.equal(state.config.colors.length, DEFAULT_CONFIG.colors.length);
  // Kopie, keine geteilte Referenz — sonst verändert ein leeres Dokument die Vorgabe
  state.config.colors.pop();
  assert.equal(DEFAULT_CONFIG.colors.length, emptyState().config.colors.length);
});

test('normalizeState lehnt Unsinn und neuere Schemata ab', () => {
  assert.throws(() => normalizeState(null), /gültiges Dokument/);
  assert.throws(() => normalizeState({ version: 1 }), /folders/);
  assert.throws(() => normalizeState({ version: SCHEMA_VERSION + 1, folders: [] }), /neueren Fassung/);
});

test('normalizeState migriert das Format des Figma-Prototyps', () => {
  const legacy = {
    folders: [{
      id: 'f1',
      index: 'a1',
      color: '#EF4444',
      title: 'Steuern',
      width: 'Falken 9984030, A4 8cm',
      chapterCount: 12,
      chapters: ['Bescheide'],
    }],
  };
  const state = normalizeState(legacy);
  assert.equal(state.version, SCHEMA_VERSION);
  const folder = state.folders[0];
  assert.equal(folder.index, 'A1');
  assert.equal(folder.color, '#ef4444');
  assert.equal(folder.folderType, 'Falken 9984030, A4 8cm');
  assert.equal(folder.registerType, 'Pagna 32007-20, 12-teilig, A4+');
  // Rubrikenliste folgt dem Registertyp: eine gefüllt, elf leer
  assert.equal(folder.chapters.length, 12);
  assert.equal(folder.chapters[0], 'Bescheide');
  assert.equal(folder.chapters[11], '');
});

test('normalizeState schneidet überzählige Rubriken ab und repariert Felder', () => {
  const state = normalizeState({
    version: 1,
    folders: [{
      index: 'b-12!',
      title: 'Wohnung',
      color: 'blau',
      registerType: 'Pagna 32006-20, 10-teilig, A4+',
      chapters: Array.from({ length: 20 }, (_, i) => `R${i + 1}`),
    }],
  });
  const folder = state.folders[0];
  assert.equal(folder.index, 'B12');
  assert.equal(folder.color, DEFAULT_CONFIG.colors[0].value, 'unlesbare Farbe fällt auf die erste Farbe zurück');
  assert.equal(folder.chapters.length, 10);
  assert.equal(folder.chapters[9], 'R10');
  assert.ok(folder.id.length > 0, 'fehlende id wird vergeben');
});

test('normalizeState sortiert die Ordner nach Kennung', () => {
  const state = normalizeState({
    version: 1,
    folders: [{ index: 'A10', title: 'zehn' }, { index: 'A2', title: 'zwei' }, { index: 'A1', title: 'eins' }],
  });
  assert.deepEqual(state.folders.map((f) => f.index), ['A1', 'A2', 'A10']);
});

test('normalizeConfig füllt fehlende Abschnitte und prüft Längenangaben', () => {
  const config = normalizeConfig({ spine: { height: '200mm', indexFontSize: 'riesig' } });
  assert.equal(config.spine.height, '200mm');
  assert.equal(config.spine.indexFontSize, DEFAULT_CONFIG.spine.indexFontSize, 'ungültige Länge wird verworfen');
  assert.equal(config.contents.titleWidth, DEFAULT_CONFIG.contents.titleWidth);
  assert.equal(config.registerTypes.length, DEFAULT_CONFIG.registerTypes.length);
});

test('createFolder legt so viele Rubriken an, wie das Register hat', () => {
  const folder = createFolder(DEFAULT_CONFIG, { registerType: 'Pagna 32007-20, 12-teilig, A4+' });
  assert.equal(folder.chapters.length, 12);
  assert.equal(registerCountOf(folder.registerType, DEFAULT_CONFIG), 12);
  assert.equal(registerCountOf('gibt es nicht', DEFAULT_CONFIG), 10, 'unbekanntes Register ⇒ erster Typ');
});

test('duplicateFolder macht Titel und Kennung eindeutig', () => {
  const original = createFolder(DEFAULT_CONFIG, { index: 'A1', title: 'Steuern' });
  const copy = duplicateFolder(original, [original]);
  assert.notEqual(copy.id, original.id);
  assert.equal(copy.title, 'Steuern (Kopie)');
  assert.equal(copy.index, 'A2');

  const second = duplicateFolder(original, [original, copy]);
  assert.equal(second.title, 'Steuern (Kopie 2)');
  assert.equal(second.index, 'A3', 'A2 ist inzwischen belegt');

  // Kopie der Kopie stapelt das Suffix nicht
  assert.equal(copyTitleFor('Steuern (Kopie)', [original, copy]), 'Steuern (Kopie 2)');
  // Die Vorlage bleibt unberührt
  assert.equal(original.title, 'Steuern');
});

test('nextFreeIndex zählt hoch und gibt bei drei Zeichen auf', () => {
  assert.equal(nextFreeIndex('A1', []), 'A2');
  assert.equal(nextFreeIndex('A1', [{ index: 'A2' }, { index: 'A3' }]), 'A4');
  assert.equal(nextFreeIndex('B', []), 'B2');
  assert.equal(nextFreeIndex('12', []), '13');
  assert.equal(nextFreeIndex('ABC', []), '', 'kein Platz mehr in drei Zeichen');
});

test('normalizeIndex erzwingt das Format', () => {
  assert.equal(normalizeIndex(' a-1 '), 'A1');
  assert.equal(normalizeIndex('abcd'), 'ABC');
  assert.equal(normalizeIndex(undefined), '');
});

test('normalizeChapter behält bis zu drei Zeilen und räumt Leerraum auf', () => {
  assert.equal(normalizeChapter('  Belege \r\n Werbungskosten\n'), 'Belege\nWerbungskosten');
  assert.equal(normalizeChapter('Eins\n\nDrei'), 'Eins\n\nDrei');
  assert.equal(normalizeChapter(42), '');
});

test('normalizeChapter rückt überzählige Zeilen in die dritte', () => {
  assert.equal(normalizeChapter('A\nB\nC\nD\n\nE'), 'A\nB\nC D E');
  assert.equal(normalizeChapter('\n\n\nA\nB\nC\n\n'), 'A\nB\nC', 'Leerzeilen außen zählen nicht');
});

test('limitChapterLines lässt einen frisch getippten Zeilenumbruch stehen', () => {
  assert.equal(limitChapterLines('A\n'), 'A\n');
  assert.equal(limitChapterLines('A\nB\n'), 'A\nB\n');
  assert.equal(limitChapterLines('A\nB\nC\nD'), 'A\nB\nC D');
});

test('normalizeState begrenzt mehrzeilige Rubriken beim Import', () => {
  const state = normalizeState({ version: 1, folders: [{ chapters: ['A\nB\nC\nD', 'E\nF'] }] });
  assert.equal(state.folders[0].chapters[0], 'A\nB\nC D');
  assert.equal(state.folders[0].chapters[1], 'E\nF');
});
