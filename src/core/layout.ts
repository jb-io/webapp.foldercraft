/**
 * Seitenaufteilung für den Druck. Reine Rechnung in Millimetern, ohne DOM:
 * die Oberfläche bekommt fertige Seiten und setzt sie nur noch.
 *
 * Rückenschilder unterschiedlicher Breite werden der Reihe nach auf A4
 * gepackt, solange die nächste Breite samt Abstand noch hinpasst
 * (Architecture.md, A9). Inhaltsverzeichnisse bekommen je eine eigene Seite.
 */
import { folderTypeOf, registerCountOf } from './model.ts';
import type { AppConfig, Folder, Sheet } from './types.ts';

/** A4 hochkant mit 10 mm Rand und 8 mm Abstand zwischen zwei Rücken. */
export const A4_PORTRAIT: Sheet = { width: 210, height: 297, margin: 10, gap: 8 };

const PER_INCH: Record<string, number> = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, px: 25.4 / 96 };

/**
 * CSS-Länge in Millimeter. Unbekannte oder fehlerhafte Angaben ergeben `0` —
 * eine Seite ohne Rücken ist besser als eine mit `NaN`-Breiten.
 */
export function parseLength(value: string | undefined | null): number {
  const match = /^\s*(-?\d+(?:[.,]\d+)?)\s*(mm|cm|in|pt|px)?\s*$/.exec(String(value ?? ''));
  if (!match) return 0;
  const amount = Number(match[1].replace(',', '.'));
  const factor = PER_INCH[match[2] ?? 'mm'] ?? 1;
  return amount * factor;
}

/** Gedruckte Rückenbreite eines Ordners in Millimetern. */
export function spineWidth(folder: Folder, config: AppConfig): number {
  return parseLength(folderTypeOf(folder, config).width);
}

/**
 * Verteilt Rückenschilder auf Seiten. Ein Rücken, der allein schon breiter
 * ist als die Seite, bekommt trotzdem eine eigene Seite — sonst entstünde
 * eine Endlosschleife oder er fiele stillschweigend weg.
 */
export function paginateSpines(folders: Folder[], config: AppConfig, sheet: Sheet = A4_PORTRAIT): Folder[][] {
  const available = sheet.width - 2 * sheet.margin;
  const pages: Folder[][] = [];
  let page: Folder[] = [];
  let used = 0;

  for (const folder of folders) {
    const width = spineWidth(folder, config);
    const needed = page.length === 0 ? width : used + sheet.gap + width;
    if (page.length > 0 && needed > available) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(folder);
    used = page.length === 1 ? width : used + sheet.gap + width;
  }

  if (page.length > 0) pages.push(page);
  return pages;
}

/** Je Ordner eine Seite — das Inhaltsverzeichnis füllt A4 ganz aus. */
export function paginateContents(folders: Folder[]): Folder[][] {
  return folders.map((folder) => [folder]);
}

/**
 * Die Rubriken eines Ordners in Druckreihenfolge, immer genau so viele, wie
 * der Registertyp Reiter hat — ein leerer Reiter wird leer gedruckt, damit
 * das Raster zur Trennscheibe passt.
 */
export function chaptersOf(folder: Folder, config: AppConfig): { number: number; text: string }[] {
  const count = registerCountOf(folder.registerType, config);
  return Array.from({ length: count }, (_, i) => ({ number: i + 1, text: folder.chapters[i] ?? '' }));
}
