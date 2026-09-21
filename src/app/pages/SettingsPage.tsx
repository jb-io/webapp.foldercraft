/**
 * Einstellungen: Farben, Ordner- und Registertypen sowie die Maße des
 * Drucks. Alles davon steckt im Dokument und wird mit exportiert — die
 * Papiervorlage wandert also mit auf den nächsten Rechner (A5).
 *
 * Geändert wird auf einem Entwurf und erst mit „Speichern" übernommen:
 * Maße sind Fließtext, und ein halb getipptes „18" darf die Druckvorschau
 * nicht zwischendurch auf 18 mm stellen.
 */
import { useEffect, useState } from 'react';

import { DEFAULT_CONFIG, normalizeConfig } from '../../core/model.ts';
import type { AppConfig, ContentsConfig, SpineConfig } from '../../core/types.ts';
import { useStore } from '../state/StateProvider.tsx';
import { IconPlus, IconTrash } from '../components/Icons.tsx';

const SPINE_LABELS: Record<keyof SpineConfig, string> = {
  height: 'Höhe des Schilds',
  indexHeight: 'Höhe des Kennungsfelds',
  indexFontSize: 'Schriftgröße Kennung',
  titleFontSize: 'Schriftgröße Titel',
  cutMarkSize: 'Länge der Schnittmarken',
};

const CONTENTS_LABELS: Record<keyof ContentsConfig, string> = {
  leftMargin: 'Linker Rand',
  titleWidth: 'Breite des Titelstreifens',
  titleFontSize: 'Schriftgröße Titel',
  indexBoxWidth: 'Breite des Kennungsfelds',
  indexBoxHeight: 'Höhe des Kennungsfelds',
  indexFontSize: 'Schriftgröße Kennung',
  chapterFontSize: 'Schriftgröße Rubriken',
  chapterNumberWidth: 'Breite der Nummernspalte',
};

export default function SettingsPage() {
  const { config, saveConfig } = useStore();
  const [draft, setDraft] = useState<AppConfig>(() => structuredClone(config));
  const [saved, setSaved] = useState(false);

  useEffect(() => { setDraft(structuredClone(config)); }, [config]);

  const change = (mutate: (next: AppConfig) => void) => {
    setDraft((previous) => {
      const next = structuredClone(previous);
      mutate(next);
      return next;
    });
    setSaved(false);
  };

  const store = () => {
    // Durch dieselbe Prüfung wie ein Import: unsinnige Maße fallen heraus
    saveConfig(normalizeConfig(draft));
    setSaved(true);
  };

  return (
    <main className="page">
      <section className="card">
        <div className="card-head">
          <h2>Farben</h2>
          <button
            type="button"
            className="button small"
            onClick={() => change((next) => next.colors.push({ name: 'Neue Farbe', value: '#000000' }))}
          >
            <IconPlus /> Farbe
          </button>
        </div>
        <div className="card-body rows">
          {draft.colors.map((color, i) => (
            <div key={i} className="row">
              <input
                className="grow"
                value={color.name}
                onChange={(e) => change((next) => { next.colors[i].name = e.target.value; })}
                placeholder="Bezeichnung"
                aria-label="Farbname"
              />
              <input
                type="color"
                className="color-input"
                value={color.value}
                onChange={(e) => change((next) => { next.colors[i].value = e.target.value; })}
                aria-label={`Farbwert ${color.name}`}
              />
              <input
                className="mono short"
                value={color.value}
                onChange={(e) => change((next) => { next.colors[i].value = e.target.value; })}
                aria-label={`Farbwert ${color.name} als Text`}
              />
              <button
                type="button"
                className="icon-button danger"
                onClick={() => change((next) => { next.colors.splice(i, 1); })}
                aria-label={`${color.name} löschen`}
              >
                <IconTrash />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Ordnertypen</h2>
          <button
            type="button"
            className="button small"
            onClick={() => change((next) => next.folderTypes.push({ label: 'Neuer Typ', width: '30mm', widthLabel: '3,0cm' }))}
          >
            <IconPlus /> Ordnertyp
          </button>
        </div>
        <div className="card-body rows">
          <p className="tiny muted">
            Die Breite ist die gedruckte Breite des Rückenschilds, die Bezeichnung daneben
            steht nur in der Liste.
          </p>
          {draft.folderTypes.map((type, i) => (
            <div key={i} className="row">
              <input
                className="grow"
                value={type.label}
                onChange={(e) => change((next) => { next.folderTypes[i].label = e.target.value; })}
                placeholder="Bezeichnung"
                aria-label="Bezeichnung"
              />
              <input
                className="short"
                value={type.width}
                onChange={(e) => change((next) => { next.folderTypes[i].width = e.target.value; })}
                placeholder="27mm"
                aria-label="Breite"
              />
              <input
                className="short"
                value={type.widthLabel}
                onChange={(e) => change((next) => { next.folderTypes[i].widthLabel = e.target.value; })}
                placeholder="2,7cm"
                aria-label="Breite als Text"
              />
              <button
                type="button"
                className="icon-button danger"
                onClick={() => change((next) => { next.folderTypes.splice(i, 1); })}
                aria-label={`${type.label} löschen`}
              >
                <IconTrash />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Registertypen</h2>
          <button
            type="button"
            className="button small"
            onClick={() => change((next) => next.registerTypes.push({ name: 'Neues Register', count: 10 }))}
          >
            <IconPlus /> Registertyp
          </button>
        </div>
        <div className="card-body rows">
          <p className="tiny muted">
            Die Anzahl bestimmt, wie viele Rubriken ein Ordner dieses Registers hat.
          </p>
          {draft.registerTypes.map((type, i) => (
            <div key={i} className="row">
              <input
                className="grow"
                value={type.name}
                onChange={(e) => change((next) => { next.registerTypes[i].name = e.target.value; })}
                placeholder="Bezeichnung"
                aria-label="Bezeichnung"
              />
              <input
                type="number"
                className="short"
                min={1}
                max={50}
                value={type.count}
                onChange={(e) => change((next) => { next.registerTypes[i].count = Number(e.target.value); })}
                aria-label="Anzahl Register"
              />
              <button
                type="button"
                className="icon-button danger"
                onClick={() => change((next) => { next.registerTypes.splice(i, 1); })}
                aria-label={`${type.name} löschen`}
              >
                <IconTrash />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h2>Maße Rückenschild</h2></div>
        <div className="card-body rows">
          {(Object.keys(SPINE_LABELS) as (keyof SpineConfig)[]).map((key) => (
            <label key={key} className="row">
              <span className="grow">{SPINE_LABELS[key]}</span>
              <input
                className="short mono"
                value={draft.spine[key]}
                onChange={(e) => change((next) => { next.spine[key] = e.target.value; })}
                placeholder={DEFAULT_CONFIG.spine[key]}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h2>Maße Inhaltsverzeichnis</h2></div>
        <div className="card-body rows">
          {(Object.keys(CONTENTS_LABELS) as (keyof ContentsConfig)[]).map((key) => (
            <label key={key} className="row">
              <span className="grow">{CONTENTS_LABELS[key]}</span>
              <input
                className="short mono"
                value={draft.contents[key]}
                onChange={(e) => change((next) => { next.contents[key] = e.target.value; })}
                placeholder={DEFAULT_CONFIG.contents[key]}
              />
            </label>
          ))}
        </div>
      </section>

      <div className="toolbar sticky-foot">
        <span className="small muted">
          {saved ? 'Gespeichert.' : 'Maße mit Einheit angeben (mm, cm, pt). Ungültiges wird verworfen.'}
        </span>
        <span className="spacer" />
        <button type="button" className="button" onClick={() => setDraft(structuredClone(config))}>
          Verwerfen
        </button>
        <button type="button" className="button primary" onClick={store}>Speichern</button>
      </div>
    </main>
  );
}
