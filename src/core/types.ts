/**
 * Die fachlichen Typen — einzige Quelle. Ein einziges Dokument
 * (`FolderCraftDoc`) ist gleichzeitig Zustand, localStorage-Inhalt und
 * Export-/Importformat (Architecture.md, A4).
 */

/** Ein Ordner: Rückenschild und Inhaltsverzeichnis in einem Datensatz. */
export interface Folder {
  id: string;
  /** Kurzkennung auf dem Rücken, bis zu drei Zeichen A–Z und 0–9. */
  index: string;
  title: string;
  /** Farbe als `#rrggbb`; stammt üblicherweise aus `config.colors`. */
  color: string;
  /** Verweis auf `config.folderTypes[].label` — bestimmt die Rückenbreite. */
  folderType: string;
  /** Verweis auf `config.registerTypes[].name` — bestimmt die Rubrikenzahl. */
  registerType: string;
  /**
   * Beschriftung je Register; die Länge folgt dem Registertyp. Ein Eintrag
   * hat bis zu `CHAPTER_MAX_LINES` Zeilen, getrennt durch `\n` (A17).
   */
  chapters: string[];
}

export interface ColorConfig {
  name: string;
  value: string;
}

/** Ein Ordnermodell: `width` ist die gedruckte Rückenbreite. */
export interface FolderTypeConfig {
  label: string;
  width: string;
  widthLabel: string;
}

export interface RegisterTypeConfig {
  name: string;
  count: number;
}

/** Maße des Rückenschilds. Alle Längen als CSS-Längen mit Einheit. */
export interface SpineConfig {
  height: string;
  indexHeight: string;
  indexFontSize: string;
  titleFontSize: string;
  cutMarkSize: string;
}

/** Maße des Inhaltsverzeichnisses (A4 hochkant). */
export interface ContentsConfig {
  leftMargin: string;
  titleWidth: string;
  titleFontSize: string;
  indexBoxWidth: string;
  indexBoxHeight: string;
  indexFontSize: string;
  chapterFontSize: string;
  chapterNumberWidth: string;
}

/** Alles, was der Anwender einmalig einstellt und danach wiederverwendet. */
export interface AppConfig {
  colors: ColorConfig[];
  folderTypes: FolderTypeConfig[];
  registerTypes: RegisterTypeConfig[];
  spine: SpineConfig;
  contents: ContentsConfig;
}

export interface FolderCraftDoc {
  version: number;
  folders: Folder[];
  config: AppConfig;
}

/** Was gedruckt werden kann — zugleich das Routensegment unter `#/drucken/`. */
export type PrintMode = 'ruecken' | 'inhalt';

/** Eine bedruckte Seite: A4 hochkant, in Millimetern. */
export interface Sheet {
  width: number;
  height: number;
  margin: number;
  gap: number;
}
