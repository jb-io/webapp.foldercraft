# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Projektsprache ist Deutsch: Bezeichner, Kommentare, UI-Texte und Dokumentation.

## Befehle

```bash
npm run dev                                 # Vite-Entwicklungsserver, http://localhost:3000
npm run build                               # tsc --noEmit && vite build -> dist/
npm run typecheck                           # nur die Typprüfung
npm run preview                             # dist/ ausliefern (für Prüfungen im Browser)
npm test                                    # node:test, findet test/*.test.ts selbst
node --test test/layout.test.ts             # eine Datei
node --test --test-name-pattern="Rücken"    # einzelne Tests über den Namen
npm run screenshots                         # Bilder der README neu erzeugen (Server muss laufen)
```

`npm test` läuft **ohne Bundler**: Node führt die `.ts`-Dateien direkt aus und
streift die Typen ab. Daraus folgen drei Regeln für alles unter `src/core` und
`test/` (A15):

- **Relative Importe mit echter Endung**: `from './model.ts'`, nie `.js`.
- **Nur rein löschbare Syntax** — keine Enums, keine Parameter-Eigenschaften,
  keine `namespace`. `erasableSyntaxOnly` erzwingt das.
- **Typen immer als `import type`** (`verbatimModuleSyntax`), sonst sucht Node
  zur Laufzeit nach einem Export, den es nicht gibt.

Nach jeder Änderung `npm run typecheck` — `node --test` allein merkt
Typfehler nicht, es streift die Typen ja nur ab.

## Pflicht: Architecture.md

`Architecture.md` hält alle Architekturentscheidungen als nummerierte Liste
(A1, A2, …) mit Begründung und Konsequenz fest und **muss bei jeder
Architekturänderung im selben Schritt aktualisiert werden**. Abgelöste
Entscheidungen werden markiert, nicht gelöscht. Mehrere Stellen im Code
verweisen darauf („siehe Architecture.md, A9").

## Aufbau

```
src/core/      pure Logik: kein DOM, kein React, kein JSX
src/core/types.ts  die fachlichen Typen — einzige Quelle, hier zuerst nachsehen
src/app/       React-Oberfläche (Vite, Hash-Routing), .tsx
src/app/print/ die gedruckten Bögen — dieselben Flächen wie die Vorschau
src/sw/        Service Worker (Offline-Betrieb, A18), wird beim Bau zu dist/sw.js
public/data/   dummy-data.json — Beispieldaten im Import/Export-Format
test/          node:test, deckt ausschließlich src/core ab
```

**Abhängigkeitsrichtung: `src/app` → `src/core`, nie umgekehrt.** Der Kern ist
bewusst framework-frei; er hat den Umbau vom Figma-Make-Export auf diese
Struktur getragen und soll den nächsten Wechsel wieder tragen.

**Keine UI- oder Icon-Bibliothek (A2).** Laufzeitabhängigkeiten sind `react`,
`react-dom` und `react-router-dom` — mehr nicht. Gestaltung gehört nach
`src/app/styles.css`, Symbole als Inline-SVG nach `components/Icons.tsx`. Der
Vorgänger schleppte shadcn/ui, MUI, Recharts, Tailwind und ~50 Radix-Pakete
mit, von denen der Anwendungscode kein einziges benutzte.

## Datenmodell

Ein einziges Dokument ist gleichzeitig Zustand, localStorage-Inhalt und
Exportformat — `FolderCraftDoc` in `src/core/types.ts`:
`{ version, folders, config }`.

- **`normalizeState()` in `model.ts` ist der einzige Eingang für fremde Daten.**
  Die Eingabe ist `unknown` — erst am Ende steht fest, dass ein Dokument vorliegt.
  Es lehnt neuere Schemaversionen ab, füllt Defaults, bringt Kennungen ins
  Format, sortiert und migriert ältere Schemata. Jeder neue Importweg muss hier
  durch.
- Schemaänderung ⇒ `SCHEMA_VERSION` erhöhen **und** Migrationsschritt in
  `normalizeState` ergänzen; `loadState()` schreibt migrierte Dokumente sofort
  zurück. Ein geänderter Ablageort kommt in `LEGACY_STORAGE_KEYS`.
- **Die Einstellungen liegen im Dokument** (A5): Farben, Ordnertypen,
  Registertypen und alle Druckmaße wandern mit dem Export mit.
- **`folder.chapters` folgt immer dem Registertyp.** Auffüllen und Abschneiden
  passiert in `normalizeState` und im Editor — nicht beim Drucken.
- **Eine Rubrik hat bis zu drei Zeilen**, getrennt durch `\n` (A17). Die
  Druckzeile wächst dadurch nicht: ihre Höhe gehört der Trennscheibe.
- **Verweise statt Werte**: `folderType`/`registerType` zeigen auf
  Bezeichnungen in der Konfiguration. Unbekannt ⇒ stiller Rückfall auf den
  ersten Typ (`folderTypeOf`, `registerCountOf`).

## Druck

`core/layout.ts` rechnet, `app/print/` setzt. Die Seitenaufteilung ist eine
reine Funktion: `paginateSpines()` packt Rückenschilder auf A4, solange die
nächste Breite samt Abstand hinpasst (A9); `parseLength()` versteht
mm/cm/in/pt/px. Neue Druckarten bekommen ihre Rechnung dort, nicht im JSX.

**Die Vorschau ist die Druckseite (A11)** — dieselben `.sheet`-Flächen,
`@media print` blendet nur die Leiste aus. Zwei Fassungen laufen auseinander,
und der Fehler fällt erst auf Papier auf. Bögen bleiben auch im dunklen Modus
weiß, und `print-color-adjust: exact` muss stehen bleiben: die Farbflächen
sind hier die Information.

Schriftfarbe auf Farbflächen nie festschreiben — `readableOn()` aus
`core/colors.ts` benutzen (A12), sonst steht Weiß auf Gelb.

## Oberfläche

Vier Routen: `#/ordner`, `#/einstellungen`, `#/daten`, `#/drucken/:modus`
(`ruecken` | `inhalt`). Eine Bruchstelle im Layout: 900 px (Seitenleiste statt
Navigationsleiste unten).

Zustand ausschließlich in `src/app/state/StateProvider.tsx` (Typ `Store`):
`update(mutate)` arbeitet auf einer Kopie, sortiert und speichert;
daneben `replace`, `reset`, `saveFolder`, `removeFolder`, `duplicate`,
`saveConfig` und die Auswahl. **Die Druckauswahl gehört nicht ins Dokument**
(A10) — sie ist eine Absicht von jetzt, kein Bestand.

Ordnereditor und Einstellungen arbeiten auf einem Entwurf und speichern erst
auf Knopfdruck: ein halb getipptes Maß darf die Vorschau nicht zwischendurch
verstellen.

## Beispieldaten

`public/data/dummy-data.json` ist bewusst Datei statt Code (A7) und wird von
`test/dummyData.test.ts` mitgeprüft: sechs Ordner, jeder Ordner- und
Registertyp mindestens einmal, keine leere Rubrik, keine doppelte Kennung.
Alle Abbildungen der README zeigen diesen Bestand.

## Veröffentlichung

Jeder Push nach `master` baut und veröffentlicht über
`.github/workflows/pages.yml` nach <https://jb-io.github.io/webapp.foldercraft/>.
Typprüfung und Tests laufen vor dem Bau — ein roter Lauf veröffentlicht nichts.
Die Seite läuft unter einem Unterpfad, weil `vite.config.ts` `base: './'` setzt
und die Navigation über Hash-Routen geht; beides nicht ohne Not ändern.

## Offline-Betrieb

Nach dem ersten Besuch läuft die Seite ohne Netz (A18). Der Bau trägt alle
Dateien aus `dist/` selbst in `sw.js` ein — neue Dateien unter `public/`
brauchen keinen Handgriff. **Nichts zur Laufzeit von fremden Servern laden**,
das fehlt offline. Prüfen: `npm run build && npm run preview`, Seite einmal
öffnen, Server beenden, neu laden.

## Prüfen von Oberflächenänderungen

`node:test` deckt nur `src/core` ab. Für die Oberfläche gibt es kein
E2E-Framework im Projekt; geprüft wird per headless Chrome über das
DevTools-Protokoll: `npm run build && npm run preview`, dann Chrome mit
`--headless=new --remote-debugging-port=9222 --user-data-dir=<tmp>` starten und
über `Runtime.evaluate` / `Input.dispatch*Event` steuern. Für Fokus- und
Klickverhalten **echte `Input`-Ereignisse** verwenden — `dispatchEvent` aus dem
Seitenkontext umgeht genau die Fehler, um die es dabei geht. Mobil und Desktop
über `Emulation.setDeviceMetricsOverride` prüfen, den dunklen Modus über
`Emulation.setEmulatedMedia`. `scripts/screenshots.mjs` macht das vor.

Nach Änderungen an der Oberfläche `npm run screenshots` mitlaufen lassen, sonst
zeigt die Anleitung einen Stand, den es nicht mehr gibt.
