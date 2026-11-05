/**
 * Ordner anlegen und ändern. Ein Formular als Dialog: anders als bei einer
 * Buchungsliste gehören Kennung, Farbe, Ordnertyp, Register und bis zu zwölf
 * Rubriken zusammen — sie werden am Stück gepflegt und am Stück gespeichert.
 */
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';

import {
  CHAPTER_MAX_LINES, INDEX_FORMAT, limitChapterLines, normalizeChapter, normalizeIndex, registerCountOf,
} from '../../core/model.ts';
import type { AppConfig, Folder } from '../../core/types.ts';
import { IconClose } from './Icons.tsx';

interface Props {
  folder: Folder;
  config: AppConfig;
  /** true, wenn der Ordner neu ist — nur für die Überschrift. */
  isNew: boolean;
  onSave: (folder: Folder) => void;
  onCancel: () => void;
}

export default function FolderEditor({ folder, config, isNew, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<Folder>(() => structuredClone(folder));

  // Ein anderer Ordner in derselben geöffneten Maske: Entwurf neu aufsetzen.
  useEffect(() => { setDraft(structuredClone(folder)); }, [folder]);

  const count = useMemo(() => registerCountOf(draft.registerType, config), [draft.registerType, config]);

  /**
   * Registerwechsel behält die vorhandenen Beschriftungen und schneidet nur
   * ab, was nicht mehr auf ein Register passt.
   */
  const setRegisterType = (name: string) => {
    const next = registerCountOf(name, config);
    setDraft((previous) => ({
      ...previous,
      registerType: name,
      chapters: Array.from({ length: next }, (_, i) => previous.chapters[i] ?? ''),
    }));
  };

  const setChapter = (at: number, text: string) => {
    setDraft((previous) => {
      const chapters = [...previous.chapters];
      chapters[at] = limitChapterLines(text);
      return { ...previous, chapters };
    });
  };

  /**
   * Enter in der letzten erlaubten Zeile tut nichts. Ohne diese Sperre griffe
   * erst `limitChapterLines` — und der Cursor spränge ans Textende.
   */
  const blockExtraLine = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter') return;
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    const replacesBreak = value.slice(selectionStart, selectionEnd).includes('\n');
    if (!replacesBreak && value.split('\n').length >= CHAPTER_MAX_LINES) event.preventDefault();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({
      ...draft,
      index: normalizeIndex(draft.index),
      title: draft.title.trim(),
      chapters: Array.from({ length: count }, (_, i) => normalizeChapter(draft.chapters[i])),
    });
  };

  return (
    <div className="modal-center" role="dialog" aria-modal="true" aria-label={isNew ? 'Neuer Ordner' : 'Ordner bearbeiten'}>
      <div className="card editor-card">
        <div className="card-head">
          <h2>{isNew ? 'Neuer Ordner' : 'Ordner bearbeiten'}</h2>
          <button type="button" className="icon-button" onClick={onCancel} aria-label="Schließen">
            <IconClose />
          </button>
        </div>

        <form className="card-body" onSubmit={submit}>
          <div className="field-row">
            <label className="field">
              <span>Kennung <span className="tiny muted">({INDEX_FORMAT.description})</span></span>
              <input
                value={draft.index}
                onChange={(e) => setDraft({ ...draft, index: normalizeIndex(e.target.value) })}
                maxLength={INDEX_FORMAT.maxLength}
                className="index-input"
                required
              />
            </label>
            <label className="field grow">
              <span>Titel</span>
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                required
              />
            </label>
          </div>

          <fieldset className="field">
            <legend>Farbe</legend>
            <div className="swatches">
              {config.colors.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  className={`swatch${draft.color === color.value ? ' selected' : ''}`}
                  style={{ background: color.value }}
                  onClick={() => setDraft({ ...draft, color: color.value })}
                  title={color.name}
                  aria-label={color.name}
                  aria-pressed={draft.color === color.value}
                />
              ))}
            </div>
          </fieldset>

          <div className="field-row">
            <label className="field grow">
              <span>Ordnertyp</span>
              <select value={draft.folderType} onChange={(e) => setDraft({ ...draft, folderType: e.target.value })}>
                {config.folderTypes.map((type) => (
                  <option key={type.label} value={type.label}>{type.label} ({type.widthLabel})</option>
                ))}
              </select>
            </label>
            <label className="field grow">
              <span>Register</span>
              <select value={draft.registerType} onChange={(e) => setRegisterType(e.target.value)}>
                {config.registerTypes.map((type) => (
                  <option key={type.name} value={type.name}>{type.name}</option>
                ))}
              </select>
            </label>
          </div>

          <fieldset className="field">
            <legend>Rubriken <span className="tiny muted">({count} Register, je bis zu {CHAPTER_MAX_LINES} Zeilen)</span></legend>
            <div className="chapters">
              {Array.from({ length: count }, (_, i) => (
                <label key={i} className="chapter">
                  <span className="chapter-number">{i + 1}</span>
                  <textarea
                    value={draft.chapters[i] ?? ''}
                    onChange={(e) => setChapter(i, e.target.value)}
                    onKeyDown={blockExtraLine}
                    rows={(draft.chapters[i] ?? '').split('\n').length}
                    placeholder={`Rubrik ${i + 1}`}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <div className="card-foot">
            <button type="button" className="button" onClick={onCancel}>Abbrechen</button>
            <button type="submit" className="button primary">Speichern</button>
          </div>
        </form>
      </div>
    </div>
  );
}
