/**
 * Reihenfolge der Ordner. Sortiert wird nach der Kennung, und zwar so, wie
 * ein Regal sortiert ist: erst der Buchstabenteil, dann der Zahlenteil
 * *numerisch* — „A2" steht vor „A10", nicht dahinter.
 */
import type { Folder } from './types.ts';

/** Zerlegt „A10" in { letters: "A", number: 10 }. */
export function splitIndex(index: string): { letters: string; number: number } {
  const value = String(index ?? '').toUpperCase();
  const letters = value.replace(/\d+/g, '');
  const digits = value.match(/\d+/)?.[0];
  return { letters, number: digits ? Number(digits) : Number.NaN };
}

/** Vergleich zweier Kennungen; leere Kennungen wandern ans Ende. */
export function compareIndex(a: string, b: string): number {
  const left = splitIndex(a);
  const right = splitIndex(b);
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  if (left.letters !== right.letters) return left.letters.localeCompare(right.letters, 'de');
  if (Number.isNaN(left.number) && Number.isNaN(right.number)) return 0;
  if (Number.isNaN(left.number)) return -1;
  if (Number.isNaN(right.number)) return 1;
  return left.number - right.number;
}

/** Sortierte Kopie — die Eingabe bleibt unberührt. */
export function sortFolders(folders: Folder[]): Folder[] {
  return [...folders].sort((a, b) => compareIndex(a.index, b.index) || a.title.localeCompare(b.title, 'de'));
}
