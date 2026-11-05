/**
 * Datenmodell, Defaults und die Eingangsprüfung für fremde Daten. Das
 * gesamte Dokument wird genau so in localStorage abgelegt und als JSON
 * exportiert/importiert.
 */
import { sortFolders } from './sorting.ts';
import type {
  AppConfig, ColorConfig, Folder, FolderCraftDoc, FolderTypeConfig, RegisterTypeConfig,
} from './types.ts';

export const SCHEMA_VERSION = 1;
/** Ablageort in localStorage (nicht die Schemaversion — die steht im Dokument). */
export const STORAGE_KEY = 'webapp.foldercraft.v1';
/** Frühere Ablage des Figma-Prototyps; wird beim Laden übernommen. */
export const LEGACY_STORAGE_KEYS = ['appData'];

/** Kurzkennung auf dem Rücken: bis zu drei Zeichen, Großbuchstaben und Ziffern. */
export const INDEX_FORMAT = {
  maxLength: 3,
  pattern: /^[A-Z0-9]{1,3}$/,
  description: 'bis 3 Zeichen: Buchstaben und Zahlen',
};

/** So viele Zeilen darf eine Rubrik haben (Architecture.md, A17). */
export const CHAPTER_MAX_LINES = 3;

/**
 * Auslieferungsvorgaben: Farben aus dem Handel gebräuchlicher Ordnerrücken,
 * zwei Falken-Ordnerbreiten und zwei Pagna-Register. Der Anwender ändert das
 * in den Einstellungen; die Vorgabe soll nur einen brauchbaren ersten Druck
 * ermöglichen.
 */
export const DEFAULT_CONFIG: AppConfig = {
  colors: [
    { name: 'Rot', value: '#ef4444' },
    { name: 'Blau', value: '#3b82f6' },
    { name: 'Brombeere', value: '#8b008b' },
    { name: 'Flieder', value: '#c084fc' },
    { name: 'Gelb', value: '#eab308' },
    { name: 'Grau', value: '#6b7280' },
    { name: 'Grün', value: '#22c55e' },
    { name: 'Hellblau', value: '#7dd3fc' },
    { name: 'Hellgrün', value: '#86efac' },
    { name: 'Lachs', value: '#fda4af' },
    { name: 'Neongrün', value: '#39ff14' },
    { name: 'Orange', value: '#f97316' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Schwarz', value: '#000000' },
    { name: 'Türkis', value: '#14b8a6' },
    { name: 'Weiß', value: '#ffffff' },
  ],
  folderTypes: [
    { label: 'Falken 9984162, A4 5cm', width: '27mm', widthLabel: '2,7cm' },
    { label: 'Falken 9984030, A4 8cm', width: '52mm', widthLabel: '5,2cm' },
  ],
  registerTypes: [
    { name: 'Pagna 32006-20, 10-teilig, A4+', count: 10 },
    { name: 'Pagna 32007-20, 12-teilig, A4+', count: 12 },
  ],
  spine: {
    height: '185mm',
    indexHeight: '30mm',
    indexFontSize: '40pt',
    titleFontSize: '28pt',
    cutMarkSize: '10mm',
  },
  contents: {
    leftMargin: '0mm',
    titleWidth: '40mm',
    titleFontSize: '24pt',
    indexBoxWidth: '40mm',
    indexBoxHeight: '30mm',
    indexFontSize: '28pt',
    chapterFontSize: '16pt',
    chapterNumberWidth: '15mm',
  },
};

export function createId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

/** Leeres, gültiges Dokument. */
export function emptyState(): FolderCraftDoc {
  return {
    version: SCHEMA_VERSION,
    folders: [],
    config: structuredClone(DEFAULT_CONFIG),
  };
}

/** Wie viele Register hat dieser Registertyp? Unbekannt ⇒ der erste Typ. */
export function registerCountOf(registerType: string, config: AppConfig): number {
  const found = config.registerTypes.find((t) => t.name === registerType);
  return found?.count ?? config.registerTypes[0]?.count ?? 10;
}

/** Rückenbreite eines Ordners als CSS-Länge. Unbekannt ⇒ der erste Typ. */
export function folderTypeOf(folder: Folder, config: AppConfig): FolderTypeConfig {
  const found = config.folderTypes.find((t) => t.label === folder.folderType);
  return found ?? config.folderTypes[0] ?? { label: folder.folderType, width: '27mm', widthLabel: '2,7cm' };
}

/** Neuer Ordner mit den ersten Einträgen der Einstellungen als Vorgabe. */
export function createFolder(config: AppConfig, partial: Partial<Folder> = {}): Folder {
  const registerType = partial.registerType ?? config.registerTypes[0]?.name ?? '';
  const count = registerCountOf(registerType, config);
  return {
    id: createId('fld'),
    index: '',
    title: '',
    color: config.colors[0]?.value ?? '#3b82f6',
    folderType: config.folderTypes[0]?.label ?? '',
    registerType,
    chapters: Array.from({ length: count }, () => ''),
    ...partial,
  };
}

/**
 * Kopie eines Ordners mit neuer id — die Vorlage bleibt unberührt.
 *
 * Titel und Kennung werden eindeutig gemacht: zwei gleich beschriftete
 * Rücken sind weder in der Liste noch im Regal auseinanderzuhalten.
 *
 * @param existing alle vorhandenen Ordner (für die Eindeutigkeit)
 */
export function duplicateFolder(folder: Folder, existing: Folder[] = []): Folder {
  return {
    ...structuredClone(folder),
    id: createId('fld'),
    index: nextFreeIndex(folder.index, existing),
    title: copyTitleFor(folder.title, existing),
  };
}

/** "Steuern" -> "Steuern (Kopie)" -> "Steuern (Kopie 2)" -> … */
export function copyTitleFor(title: string, existing: { title: string }[] = []): string {
  const taken = new Set(existing.map((f) => f.title));
  // „X (Kopie 2)" erneut kopiert ergibt „X (Kopie 3)", nicht „… (Kopie) (Kopie)"
  const stem = String(title ?? '').replace(/ \(Kopie(?: \d+)?\)$/, '');
  for (let n = 1; ; n += 1) {
    const candidate = n === 1 ? `${stem} (Kopie)` : `${stem} (Kopie ${n})`;
    if (!taken.has(candidate)) return candidate;
  }
}

/**
 * Nächste freie Kennung zu einer Vorlage: „A1" -> „A2", „B" -> „B2", „12" ->
 * „13". Passt nichts mehr in drei Zeichen, bleibt das Feld leer — dann trägt
 * der Anwender selbst etwas ein, statt eine Dublette zu bekommen.
 */
export function nextFreeIndex(index: string, existing: { index: string }[] = []): string {
  const taken = new Set(existing.map((f) => f.index));
  const match = /^([A-Z]*)(\d*)$/.exec(String(index ?? '').toUpperCase());
  const stem = match?.[1] ?? '';
  const start = match?.[2] ? Number(match[2]) : 1;
  for (let n = start + 1; n < start + 1000; n += 1) {
    const candidate = `${stem}${n}`;
    if (candidate.length <= INDEX_FORMAT.maxLength && !taken.has(candidate)) return candidate;
  }
  return '';
}

/** Kennung auf das erlaubte Format bringen (Eingabe wie Import). */
export function normalizeIndex(value: unknown): string {
  return String(value ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, INDEX_FORMAT.maxLength);
}

/**
 * Bringt eine Rubrik auf höchstens `CHAPTER_MAX_LINES` Zeilen. Überzählige
 * Zeilen rücken in die letzte erlaubte — eingefügter Text geht so nicht
 * verloren. Läuft auch während der Eingabe und lässt Leerraum deshalb stehen:
 * ein gerade getippter Zeilenumbruch muss die nächste Eingabe überleben.
 */
export function limitChapterLines(value: string): string {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length <= CHAPTER_MAX_LINES) return lines.join('\n');
  const rest = lines.slice(CHAPTER_MAX_LINES - 1).map((line) => line.trim()).filter(Boolean).join(' ');
  return [...lines.slice(0, CHAPTER_MAX_LINES - 1), rest].join('\n');
}

/** Rubrik auf ihre gespeicherte Form bringen (Eingabe wie Import). */
export function normalizeChapter(value: unknown): string {
  return limitChapterLines(str(value).trim()).split('\n').map((line) => line.trim()).join('\n');
}

/**
 * Prüft ein importiertes Dokument und füllt fehlende Felder auf.
 *
 * **Einziger Eingang für fremde Daten** — localStorage, Dateiimport und
 * Beispieldaten laufen alle hier durch (Architecture.md, A6). Die Eingabe ist
 * `unknown`; erst am Ende steht fest, dass ein `FolderCraftDoc` vorliegt.
 * Neuere Schemaversionen werden abgelehnt, ältere migriert.
 */
export function normalizeState(input: unknown): FolderCraftDoc {
  if (input == null || typeof input !== 'object') throw new Error('Kein gültiges Dokument.');
  const raw = input as Record<string, unknown>;

  const version = typeof raw.version === 'number' ? raw.version : 0;
  if (version > SCHEMA_VERSION) {
    throw new Error(`Datei stammt aus einer neueren Fassung (Schema ${version}, unterstützt wird ${SCHEMA_VERSION}).`);
  }
  if (!Array.isArray(raw.folders)) throw new Error('Feld "folders" fehlt oder ist keine Liste.');

  const config = normalizeConfig(raw.config);
  const folders = sortFolders(raw.folders.map((folder) => normalizeFolder(folder, config)));
  return { version: SCHEMA_VERSION, folders, config };
}

/**
 * Ein einzelner Ordner. Version 0 (Figma-Prototyp) kannte statt der
 * Verweise `folderType`/`registerType` die Felder `width` (trug bereits das
 * Label) und `chapterCount`; beides wird hier übersetzt.
 */
function normalizeFolder(input: unknown, config: AppConfig): Folder {
  const raw = (input ?? {}) as Record<string, unknown>;
  const folderType = str(raw.folderType) || str(raw.width) || config.folderTypes[0]?.label || '';
  const registerType = str(raw.registerType) || registerTypeForCount(raw.chapterCount, config);
  const count = registerCountOf(registerType, config);
  const chapters = Array.isArray(raw.chapters) ? raw.chapters.map((c) => normalizeChapter(c)) : [];
  return {
    id: str(raw.id) || createId('fld'),
    index: normalizeIndex(raw.index),
    title: str(raw.title),
    color: normalizeColor(raw.color, config),
    folderType,
    registerType,
    // Die Rubrikenliste folgt immer dem Registertyp: fehlende auffüllen,
    // überzählige abschneiden — sonst druckt das Verzeichnis ins Leere.
    chapters: Array.from({ length: count }, (_, i) => chapters[i] ?? ''),
  };
}

/** Altes `chapterCount` auf den passenden Registertyp abbilden. */
function registerTypeForCount(value: unknown, config: AppConfig): string {
  const count = typeof value === 'number' ? value : NaN;
  const found = config.registerTypes.find((t) => t.count === count);
  return found?.name ?? config.registerTypes[0]?.name ?? '';
}

function normalizeColor(value: unknown, config: AppConfig): string {
  const color = str(value).trim();
  if (/^#[0-9a-fA-F]{6}$/.test(color)) return color.toLowerCase();
  return config.colors[0]?.value ?? '#3b82f6';
}

/** Einstellungen: fehlende Abschnitte kommen aus den Vorgaben. */
export function normalizeConfig(input: unknown): AppConfig {
  const raw = (input ?? {}) as Record<string, unknown>;
  const colors = list<ColorConfig>(raw.colors, (c) => ({
    name: str(c.name) || 'Farbe',
    value: /^#[0-9a-fA-F]{6}$/.test(str(c.value)) ? str(c.value).toLowerCase() : '#000000',
  }));
  const folderTypes = list<FolderTypeConfig>(raw.folderTypes, (t) => ({
    label: str(t.label) || 'Ordner',
    width: str(t.width) || '27mm',
    widthLabel: str(t.widthLabel) || str(t.width) || '2,7cm',
  }));
  const registerTypes = list<RegisterTypeConfig>(raw.registerTypes, (t) => ({
    name: str(t.name) || 'Register',
    count: Math.min(50, Math.max(1, Math.round(Number(t.count) || 10))),
  }));
  return {
    colors: colors.length ? colors : structuredClone(DEFAULT_CONFIG.colors),
    folderTypes: folderTypes.length ? folderTypes : structuredClone(DEFAULT_CONFIG.folderTypes),
    registerTypes: registerTypes.length ? registerTypes : structuredClone(DEFAULT_CONFIG.registerTypes),
    spine: { ...DEFAULT_CONFIG.spine, ...lengths(raw.spine) },
    contents: { ...DEFAULT_CONFIG.contents, ...lengths(raw.contents) },
  };
}

/** Übernimmt nur Felder, die wie eine CSS-Länge aussehen. */
function lengths(input: unknown): Record<string, string> {
  const raw = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string' && /^-?\d+(\.\d+)?(mm|cm|pt|px|in)$/.test(value.trim())) {
      out[key] = value.trim();
    }
  }
  return out;
}

function list<T>(input: unknown, map: (raw: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is Record<string, unknown> => item != null && typeof item === 'object')
    .map(map);
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
