import test from 'node:test';
import assert from 'node:assert/strict';

import {
  A4_PORTRAIT, chaptersOf, paginateContents, paginateSpines, parseLength, spineWidth,
} from '../src/core/layout.ts';
import { DEFAULT_CONFIG, createFolder } from '../src/core/model.ts';

const SCHMAL = 'Falken 9984162, A4 5cm'; // 27 mm
const BREIT = 'Falken 9984030, A4 8cm';  // 52 mm

function folder(folderType: string, index = 'A1') {
  return createFolder(DEFAULT_CONFIG, { folderType, index, title: index });
}

test('parseLength rechnet alle CSS-Einheiten in Millimeter um', () => {
  assert.equal(parseLength('27mm'), 27);
  assert.equal(parseLength('2.7cm'), 27);
  assert.equal(parseLength('2,7cm'), 27);
  assert.equal(parseLength('1in'), 25.4);
  assert.ok(Math.abs(parseLength('72pt') - 25.4) < 1e-9);
  assert.ok(Math.abs(parseLength('96px') - 25.4) < 1e-9);
  assert.equal(parseLength('30'), 30, 'ohne Einheit gilt Millimeter');
});

test('parseLength ergibt 0 statt NaN', () => {
  assert.equal(parseLength('breit'), 0);
  assert.equal(parseLength(undefined), 0);
  assert.equal(parseLength(''), 0);
});

test('spineWidth fällt bei unbekanntem Ordnertyp auf den ersten zurück', () => {
  assert.equal(spineWidth(folder(BREIT), DEFAULT_CONFIG), 52);
  assert.equal(spineWidth(folder('gibt es nicht'), DEFAULT_CONFIG), 27);
});

test('paginateSpines packt so viele Rücken auf eine Seite, wie hineinpassen', () => {
  // 190 mm nutzbar, 27 mm je Rücken, 8 mm Abstand ⇒ 5 Stück (163 mm), 6 wären 198 mm
  const pages = paginateSpines(Array.from({ length: 7 }, () => folder(SCHMAL)), DEFAULT_CONFIG);
  assert.deepEqual(pages.map((p) => p.length), [5, 2]);
});

test('paginateSpines mischt Breiten und verliert keinen Ordner', () => {
  const folders = [folder(BREIT), folder(BREIT), folder(BREIT), folder(SCHMAL)];
  const pages = paginateSpines(folders, DEFAULT_CONFIG);
  // 52+8+52+8+52 = 172 mm passt, mit dem schmalen wären es 207 mm
  assert.deepEqual(pages.map((p) => p.length), [3, 1]);
  assert.equal(pages.flat().length, folders.length);
});

test('paginateSpines gibt einem übergroßen Rücken trotzdem eine Seite', () => {
  const config = { ...DEFAULT_CONFIG, folderTypes: [{ label: 'Riese', width: '400mm', widthLabel: '40cm' }] };
  const pages = paginateSpines([folder('Riese'), folder('Riese')], config);
  assert.deepEqual(pages.map((p) => p.length), [1, 1]);
});

test('paginateSpines liefert für nichts auch keine Seite', () => {
  assert.deepEqual(paginateSpines([], DEFAULT_CONFIG), []);
  assert.equal(A4_PORTRAIT.width - 2 * A4_PORTRAIT.margin, 190);
});

test('paginateContents gibt jedem Ordner eine eigene Seite', () => {
  const folders = [folder(SCHMAL, 'A1'), folder(BREIT, 'A2')];
  assert.deepEqual(paginateContents(folders).map((p) => p.length), [1, 1]);
});

test('chaptersOf nummeriert und füllt bis zur Registerzahl auf', () => {
  const f = createFolder(DEFAULT_CONFIG, { registerType: 'Pagna 32007-20, 12-teilig, A4+' });
  f.chapters = ['Bescheide'];
  const rows = chaptersOf(f, DEFAULT_CONFIG);
  assert.equal(rows.length, 12);
  assert.deepEqual(rows[0], { number: 1, text: 'Bescheide' });
  assert.deepEqual(rows[11], { number: 12, text: '' });
});
