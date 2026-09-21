import test from 'node:test';
import assert from 'node:assert/strict';

import { readableOn } from '../src/core/colors.ts';

test('readableOn wählt dunkle Schrift auf hellem Grund', () => {
  assert.equal(readableOn('#ffffff'), '#1a1a1a');
  assert.equal(readableOn('#eab308'), '#1a1a1a', 'Gelb ist hell');
  assert.equal(readableOn('#39ff14'), '#1a1a1a', 'Neongrün ist hell');
  assert.equal(readableOn('#fda4af'), '#1a1a1a', 'Lachs ist hell');
});

test('readableOn wählt helle Schrift auf dunklem Grund', () => {
  assert.equal(readableOn('#000000'), '#ffffff');
  assert.equal(readableOn('#8b008b'), '#ffffff', 'Brombeere ist dunkel');
  assert.equal(readableOn('#ef4444'), '#ffffff', 'kräftiges Rot trägt weiße Schrift');
  assert.equal(readableOn('#3b82f6'), '#ffffff', 'kräftiges Blau trägt weiße Schrift');
});

test('readableOn fällt bei unlesbarer Angabe auf Weiß zurück', () => {
  assert.equal(readableOn('blau'), '#ffffff');
  assert.equal(readableOn(''), '#ffffff');
});
