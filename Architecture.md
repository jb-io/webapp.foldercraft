# Architektur — webapp.foldercraft

Stand: 2026-12-22 · React + TypeScript auf framework-freiem Kern

Diese Datei hält die tragenden Entscheidungen fest und wird bei jeder
Architekturänderung mit aktualisiert. Abgelöste Entscheidungen werden als
solche markiert, nicht gelöscht — die Begründung von damals erklärt, warum es
heute anders aussieht.

## 1. Zielbild

FolderCraft verwaltet Aktenordner und druckt dafür zwei Dinge maßgenau aus:
**Rückenschilder** (Kennung, Titel, Farbe, Breite passend zum Ordnermodell)
und **Inhaltsverzeichnisse** (eine Zeile je Register). Beides soll ohne
Nacharbeit in den Ordner passen — deshalb sind Maße Teil der Daten und nicht
im Quelltext versteckt.

Nicht-Ziel: Dokumentenverwaltung, Volltextsuche, Mehrbenutzerbetrieb,
Etikettenbögen fremder Hersteller mit eigenem Raster.

## 2. Entscheidungen

| # | Entscheidung | Begründung | Konsequenz |
|---|---|---|---|
| A1 | **Vite + React + TypeScript, Navigation über Hash-Routen** (`#/ordner`, `#/einstellungen`, `#/daten`, `#/drucken/…`) | Hash-Routen brauchen keine Server-Konfiguration — die App läuft unter jedem Unterpfad und von der Platte | `vite.config.ts` setzt `base: './'`; die Veröffentlichung auf GitHub Pages braucht keine Sonderbehandlung (A16) |
| A2 | **Keine UI- oder Icon-Bibliothek**: eigenes CSS mit Variablen, alle Symbole als Inline-SVG | Der Ausgangspunkt war ein Figma-Make-Export mit shadcn/ui, MUI, Recharts, Tailwind und rund 50 Radix-Paketen — **keines davon** wurde vom Anwendungscode benutzt. Ein Druckwerkzeug braucht Millimeter, keine Designsprache | Laufzeitabhängigkeiten: `react`, `react-dom`, `react-router-dom`. Gestaltung an einer Stelle (`src/app/styles.css`), Symbole in `components/Icons.tsx` |
| A3 | **`src/core` ist pur** — keine DOM-, Node- oder Framework-Abhängigkeit | Seitenaufteilung, Migration und Sortierung sind der wertvolle Teil und sollen einen Wechsel der Oberfläche überleben | `src/app` darf `core` importieren, nie umgekehrt; die Tests laden `core` ohne Bundler (A15) |
| A4 | **Persistenz in `localStorage`** + JSON-Import/-Export | Kein Server-State, kein Setup, keine Anmeldung; Export hält die Daten portabel und sicherbar | Daten hängen am Browserprofil — Sicherung ist Nutzeraufgabe, die Datenseite sagt das ausdrücklich |
| A5 | **Die Einstellungen liegen im Dokument**, nicht in einer zweiten Ablage: Farben, Ordnertypen, Registertypen und alle Druckmaße | Wer seine Ordner weitergibt oder auf einen anderen Rechner zieht, braucht die Papiervorlage mit — ohne sie drucken dieselben Daten anders | Ein Export enthält alles; `Folder` verweist über `folderType`/`registerType` auf Bezeichnungen aus der Konfiguration statt auf Maße |
| A6 | **`normalizeState()` ist der einzige Eingang für fremde Daten** (Ablage, Datei, Beispieldaten) | Drei Importwege mit je eigener Prüfung driften auseinander; hier ist die Eingabe `unknown`, und erst am Ende steht fest, dass ein Dokument vorliegt | Lehnt neuere Schemaversionen ab, migriert Version 0 (Figma-Prototyp: `width`, `chapterCount`) auf Version 1, füllt Defaults, bringt Kennungen ins Format und die Rubrikenliste auf die Registerzahl |
| A7 | **Beispieldaten liegen als JSON im Auslieferungsformat** (`public/data/dummy-data.json`), nicht als Code | Sie laufen damit durch exakt dieselbe Prüfung wie eine fremde Datei — der Importpfad wird bei jedem Start mitgetestet — und lassen sich ohne Werkzeug bearbeiten | Das Laden ist asynchron (`fetch`); eine Quelle für Startdialog und „Beispieldaten laden" auf der Datenseite. `test/dummyData.test.ts` hält sie fest |
| A8 | **Startdialog beim ersten Aufruf** mit drei Wegen: eigene JSON-Datei, leer beginnen, Beispieldaten. Er erscheint nach „Alles zurücksetzen" erneut | Eine leere App erklärt sich nicht von selbst. „Noch nie benutzt" (`hasStoredState()`) ist etwas anderes als „bewusst leer" — nur Ersteres fragt | `reset()` löscht die Ablage und speichert bewusst **nichts** zurück |
| A9 | **Seitenaufteilung ist reine Rechnung in Millimetern** (`core/layout.ts`): Rückenschilder werden gepackt, solange die nächste Breite samt Abstand auf die Seite passt | Der Prototyp setzte drei Schilder pro Seite, egal welcher Breite — bei schmalen Ordnern verschenkt das die halbe Seite, bei breiten wird es zu eng. Als reine Funktion ist die Packung testbar, als JSX wäre sie es nicht | `parseLength()` versteht mm/cm/in/pt/px; ein Schild, das allein schon breiter ist als die Seite, bekommt trotzdem eine eigene Seite statt einer Endlosschleife |
| A10 | **Die Druckauswahl gehört nicht ins Dokument**, sie lebt nur im `StateProvider` | Ausgewählt ist eine Absicht von jetzt, kein Bestand; gespeichert würde sie beim nächsten Start ungewollt mitdrucken | Ein Reload leert die Auswahl — beabsichtigt. Gelöschte Ordner werden aus ihr entfernt |
| A11 | **Die Druckvorschau *ist* die Druckseite**, keine zweite Fassung: dieselben `.sheet`-Flächen in A4-Millimetern, `@media print` blendet nur die Leiste aus | Zwei Fassungen laufen auseinander, und der Fehler fällt erst auf dem Papier auf. Die Vorschau bekommt deshalb kein eigenes Gerüst und keine Navigation | Bögen sind auch im dunklen Modus weiß — Papier ist kein Bestandteil des Erscheinungsbilds; `print-color-adjust: exact`, weil die Farbflächen hier die Information sind |
| A12 | **Schriftfarbe auf Farbflächen wird gerechnet** (`core/colors.ts`), nicht gesetzt | Der Anwender wählt die Farbe frei; weißes „A1" auf gelbem Grund ist unlesbar. Die Schwelle liegt bewusst über dem rechnerischen Gleichstand, weil nur sehr große fette Schrift so beschriftet wird (3:1 genügt) — so bleibt Weiß auf kräftigem Rot wie auf gekauften Etiketten | Bildschirm und Druck benutzen dieselbe Funktion, damit die Vorschau nicht lügt |
| A13 | **Ein Layout, zwei Ausprägungen**: unter 900 px eine Spalte mit Navigationsleiste unten (Daumenzone), darüber feste Seitenleiste links | Dieselbe Navigation an beiden Stellen wäre auf einem der beiden Geräte falsch | Eine Bruchstelle in `styles.css`; die Ordnerliste ist ein Auto-Fill-Raster und braucht keine eigene |
| A14 | **Ordner sortieren sich selbst nach Kennung** — Buchstabenteil alphabetisch, Zahlenteil numerisch („A2" vor „A10") | Eine Kennung *ist* die Ordnung im Regal; ein zusätzliches Sortierfeld wäre eine zweite Wahrheit daneben | `sortFolders()` läuft in `normalizeState` und in jedem `update`; leere Kennungen wandern ans Ende |
| A15 | **Testsuite ohne Bundler**: `node --test` führt die `.ts`-Dateien direkt aus (Type-Stripping ab Node 22.18). Die Oberfläche wird über das DevTools-Protokoll gegen das vorhandene Chrome geprüft | Ein zweiter Werkzeugstapel nur für Tests wäre Aufwand ohne Gegenwert; so prüft die Suite exakt die Dateien, die auch ausgeliefert werden. Für die Oberfläche hätte ein E2E-Framework mehr Abhängigkeiten als die App selbst (A2) | Verlangt rein löschbare Syntax (`erasableSyntaxOnly`), Importe mit echter Endung (`./foo.ts`) und Typimporte als `import type`. `scripts/screenshots.mjs` erzeugt die Bilder der README auf demselben Weg |
| A16 | **Veröffentlichung über GitHub Actions auf GitHub Pages**, Typprüfung und Tests laufen vorher | Ein roter Lauf soll nichts veröffentlichen; die Seite ist die Anleitung zum Ausprobieren | `.github/workflows/pages.yml` bei jedem Push nach `master`; die Site steht einmalig in den Repository-Einstellungen auf „GitHub Actions" |
| A17 | **Eine Rubrik ist ein String mit bis zu drei Zeilen**, getrennt durch `\n` (`CHAPTER_MAX_LINES`, `normalizeChapter`); **das gedruckte Raster bleibt fest** | Eine Liste je Rubrik brächte eine Migration, aber keine neue Fähigkeit. Bestehende Dokumente sind unverändert gültig, deshalb bleibt es bei Schema 1. Die Zeilenhöhe muss zur Trennscheibe passen, darum darf Text sie nicht verändern | Überzählige Zeilen rücken in die dritte, statt verloren zu gehen. Bei `.contents-row` schneidet `overflow: hidden` ab, was nicht passt: drei Zeilen passen mit den Vorgabemaßen auf das 12er-Raster, sehr lange Zeilen oder eine größere Schrift können abgeschnitten werden |
| A18 | **Offline-Betrieb über einen eigenen Service Worker** (`src/sw/sw-vorlage.js`); `vite.config.ts` setzt beim Bau Dateiliste und Version ein | Die Daten liegen ohnehin im Browser — nur das Laden der Seite brauchte noch Netz. Rund 60 Zeilen statt Workbox samt Plugin | `assets/` kommt aus der Ablage, alles andere zuerst aus dem Netz (höchstens 3 s): neue Fassungen erscheinen beim nächsten Laden, ganz ohne Aktualisierungshinweis. Nur Ablagen mit dem Präfix `foldercraft-` anfassen, den Ursprung teilen sich mehrere Projekte. Nur im Build aktiv, braucht HTTPS oder `localhost` |

## 3. Aufbau

```
index.html            Einstiegspunkt (Vite)
vite.config.ts        Basis "./", Port 3000
tsconfig.json         strikt; erasableSyntaxOnly + .ts-Importe wegen A15
src/core/             pure Logik — Browser und Tests, ohne React
  types.ts            fachliche Typen: Folder, AppConfig, FolderCraftDoc
  model.ts            Schema, Defaults, createFolder/duplicateFolder, normalizeState()
  sorting.ts          Reihenfolge nach Kennung (A14)
  layout.ts           Seitenaufteilung in Millimetern, chaptersOf() (A9)
  colors.ts           readableOn(): lesbare Schrift auf Farbfläche (A12)
  storage.ts          localStorage + JSON-Import/-Export
src/app/              React-Oberfläche
  main.tsx            HashRouter + StateProvider
  App.tsx             Gerüst, Navigation, Routen, Verweis auf GitHub
  styles.css          Gestaltungsgrundlage: Variablen, Layout, Bausteine, Druck
  state/              StateProvider: Dokument, Auswahl, Änderungswege
  pages/              je Route eine Seite: Ordner, Einstellungen, Daten, Druck
  components/         WelcomeDialog, FolderEditor, Icons
  print/              SpineSheet, ContentsSheet — die gedruckten Bögen
src/sw/               sw-vorlage.js — Service Worker für den Offline-Betrieb (A18)
public/data/          dummy-data.json — Beispieldaten im Import/Export-Format
scripts/              screenshots.mjs erzeugt die Bilder der README (A15)
test/                 node:test gegen src/core (führt .ts direkt aus)
docs/bilder/          Abbildungen der README
```

**Abhängigkeitsrichtung: `src/app` → `src/core`, nie umgekehrt.**

## 4. Datenmodell

Ein einziges Dokument ist gleichzeitig Zustand, localStorage-Inhalt und
Exportformat — `FolderCraftDoc` in `src/core/types.ts`:

```ts
{ version: 1, folders: Folder[], config: AppConfig }
```

Ein `Folder` trägt `index` (Kennung, bis drei Zeichen A–Z0–9), `title`,
`color`, die Verweise `folderType` und `registerType` sowie `chapters` — die
Rubrikenbeschriftungen. **Die Länge von `chapters` folgt immer dem
Registertyp**; `normalizeState` füllt auf und schneidet ab, damit das
gedruckte Raster zur Trennscheibe im Ordner passt. Eine einzelne Rubrik hat
bis zu drei Zeilen, getrennt durch `\n` (A17).

`AppConfig` enthält `colors`, `folderTypes` (Bezeichnung + gedruckte Breite),
`registerTypes` (Bezeichnung + Anzahl) und die beiden Maßsätze `spine` und
`contents`. Maße sind CSS-Längen mit Einheit (`"185mm"`, `"40pt"`); beim
Normalisieren fällt heraus, was nicht wie eine Länge aussieht — die Vorgabe
greift dann weiter.

### Verweise statt Werte

`folder.folderType` ist das Label eines Ordnertyps, nicht dessen Breite.
Wird ein Typ in den Einstellungen umbenannt oder gelöscht, laufen die
Verweise ins Leere; `folderTypeOf()` und `registerCountOf()` fallen dann auf
den **ersten** Typ zurück. Bewusst so: ein stiller Rückfall druckt eine
falsche Breite, ein harter Fehler druckt gar nichts — und der Rückfall ist
in der Liste sofort sichtbar.

## 5. Versionierung & Migration

`SCHEMA_VERSION = 1`. Eine Schemaänderung heißt: Version erhöhen **und**
Migrationsschritt in `normalizeState` ergänzen. `loadState()` schreibt
migrierte Dokumente sofort zurück. Ein geänderter Ablageort kommt in
`LEGACY_STORAGE_KEYS` — dort steht bereits `appData`, die Ablage des
Figma-Prototyps.

Version 0 → 1: `width` (trug bereits das Label) wird zu `folderType`,
`chapterCount` sucht sich den passenden Registertyp, `chapters` wird auf
dessen Länge gebracht.

## 6. Oberfläche

Vier Routen, je eine Seite in `src/app/pages/`: `#/ordner`,
`#/einstellungen`, `#/daten` und `#/drucken/:modus` (`ruecken` | `inhalt`).
Unbekannte Routen leiten auf die Ordnerliste um. Die Druckansicht rendert
ohne Gerüst (A11).

Zustand und Ableitungen liegen ausschließlich in
`src/app/state/StateProvider.tsx` (Typ `Store`): `update(mutate)` (auf einer
Kopie, sortiert, speichert), `replace(doc)`, `reset()`, dazu die
Ordnerwege `saveFolder`/`removeFolder`/`duplicate`, `saveConfig` und die
Auswahl (`toggleSelected`, `select`).

**Der Ordnereditor ist ein Formular, keine Token-Liste.** Kennung, Farbe,
Typ, Register und bis zu zwölf Rubriken gehören zusammen und werden am Stück
gepflegt; ein Editor je Angabe wäre hier mehr Klickerei, nicht weniger.
Gespeichert wird erst mit „Speichern" — dasselbe gilt für die Einstellungen,
wo ein halb getipptes Maß die Vorschau sonst zwischendurch verstellen würde.

## 7. Tests

`node --test` deckt `src/core` ab: Migration und Defaults (`model.test.ts`),
Reihenfolge (`sorting.test.ts`), Seitenaufteilung und Längenrechnung
(`layout.test.ts`), Kontrast (`colors.test.ts`) und die Beispieldaten
(`dummyData.test.ts`).

Für die Oberfläche gibt es kein E2E-Framework im Projekt (A15). Geprüft wird
per headless Chrome über das DevTools-Protokoll: `npm run build && npm run
preview`, dann Chrome mit `--headless=new --remote-debugging-port=9222
--user-data-dir=<tmp>` starten und über `Runtime.evaluate` /
`Input.dispatch*Event` steuern. Für Fokus- und Klickverhalten **echte
`Input`-Ereignisse** verwenden. Mobil und Desktop über
`Emulation.setDeviceMetricsOverride` prüfen, den dunklen Modus über
`Emulation.setEmulatedMedia`. `npm run screenshots` macht genau das und legt
die Bilder der README neu an.

## 8. Veröffentlichung

Jeder Push nach `master` baut und veröffentlicht über
`.github/workflows/pages.yml` nach <https://jb-io.github.io/webapp.foldercraft/>.
Typprüfung und Tests laufen vor dem Bau — ein roter Lauf veröffentlicht nichts.
Die Seite läuft unter einem Unterpfad, weil `vite.config.ts` `base: './'`
setzt und die Navigation über Hash-Routen geht; beides nicht ohne Not ändern.

Vor dem Push lässt sich der Lauf nachstellen: frisch klonen, `npm ci`,
`npm run typecheck`, `npm test`, `npx vite build` — und `dist/` testweise unter
einem Unterpfad ausliefern, um die Projektseite nachzubilden.

## 9. Bewusst ausgelassen

- **Keine Etikettenbögen fremder Hersteller.** Gedruckt wird auf Blankopapier
  mit Schnittmarken; ein Raster je Hersteller wäre Pflege ohne Ende.
- **Kein Bildimport, keine Logos** auf dem Rücken. Farbe, Kennung und Titel
  sind aus zwei Metern Entfernung lesbar, ein Logo nicht.
- **Kein Mehrbenutzerbetrieb, keine Anmeldung, kein Server** (A4).
- **Keine Volltextsuche.** Bei zwei Dutzend Ordnern ist die sortierte Liste
  schneller als ein Suchfeld.

## 10. Geplanter nächster Schritt

Druckmaße je Ordnertyp statt global: heute gilt ein Satz `spine`-Maße für
alle Modelle. Wer 5-cm- und 8-cm-Ordner mischt, will auf dem breiten Rücken
oft eine größere Schrift. Das wäre Version 2 des Schemas —
`FolderTypeConfig` bekäme optionale Maße, `normalizeState` den
Migrationsschritt.
