/**
 * Die Ordnerliste: Bestand pflegen und auswählen, was gedruckt wird.
 * Auswahl und Druck liegen bewusst auf derselben Seite — gedruckt wird
 * immer eine Teilmenge dessen, was man gerade vor sich hat.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { readableOn } from '../../core/colors.ts';
import { createFolder, folderTypeOf, registerCountOf } from '../../core/model.ts';
import type { Folder } from '../../core/types.ts';
import { useStore } from '../state/StateProvider.tsx';
import FolderEditor from '../components/FolderEditor.tsx';
import {
  IconContents, IconCopy, IconEdit, IconPlus, IconSpine, IconTrash,
} from '../components/Icons.tsx';

export default function FoldersPage() {
  const {
    folders, config, selected, selectedFolders,
    saveFolder, removeFolder, duplicate, toggleSelected, select,
  } = useStore();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<{ folder: Folder; isNew: boolean } | null>(null);

  const newFolder = () => setEditing({ folder: createFolder(config), isNew: true });

  const invert = () => select(folders.filter((f) => !selected.has(f.id)).map((f) => f.id));

  const store = (folder: Folder) => {
    saveFolder(folder);
    setEditing(null);
  };

  return (
    <main className="page">
      <div className="toolbar">
        <button type="button" className="button primary" onClick={newFolder}>
          <IconPlus /> Neuer Ordner
        </button>
        <span className="spacer" />
        <div className="selection">
          <span className="small muted">{selected.size} von {folders.length} ausgewählt</span>
          <button type="button" className="button small" onClick={() => select(folders.map((f) => f.id))}>Alle</button>
          <button type="button" className="button small" onClick={() => select([])}>Keine</button>
          <button type="button" className="button small" onClick={invert}>Umkehren</button>
        </div>
      </div>

      <div className="toolbar print-actions">
        <button
          type="button"
          className="button"
          disabled={selectedFolders.length === 0}
          onClick={() => navigate('/drucken/ruecken')}
        >
          <IconSpine /> Rückenschilder drucken
        </button>
        <button
          type="button"
          className="button"
          disabled={selectedFolders.length === 0}
          onClick={() => navigate('/drucken/inhalt')}
        >
          <IconContents /> Inhaltsverzeichnisse drucken
        </button>
      </div>

      {folders.length === 0 ? (
        <p className="empty">
          Noch keine Ordner. Lege den ersten an — oder lade unter <em>Daten</em> die Beispieldaten.
        </p>
      ) : (
        <ul className="folder-grid">
          {folders.map((folder) => {
            const type = folderTypeOf(folder, config);
            const count = registerCountOf(folder.registerType, config);
            const filled = folder.chapters.filter((c) => c.trim()).length;
            const isSelected = selected.has(folder.id);
            return (
              <li key={folder.id} className={`folder-card${isSelected ? ' selected' : ''}`}>
                <label className="folder-head">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelected(folder.id)}
                    aria-label={`${folder.title} für den Druck auswählen`}
                  />
                  <span className="folder-index" style={{ background: folder.color }}>
                    <span style={{ color: readableOn(folder.color) }}>{folder.index || '—'}</span>
                  </span>
                  <span className="folder-title">
                    <strong>{folder.title || 'Ohne Titel'}</strong>
                    <span className="tiny muted">
                      {type.label} · {type.widthLabel} · {filled}/{count} Rubriken
                    </span>
                  </span>
                </label>

                <div className="folder-actions">
                  <button
                    type="button"
                    className="button small"
                    onClick={() => setEditing({ folder, isNew: false })}
                  >
                    <IconEdit /> Bearbeiten
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => duplicate(folder.id)}
                    title="Duplizieren"
                    aria-label={`${folder.title} duplizieren`}
                  >
                    <IconCopy />
                  </button>
                  <button
                    type="button"
                    className="icon-button danger"
                    onClick={() => {
                      if (confirm(`„${folder.title || 'Ohne Titel'}" wirklich löschen?`)) removeFolder(folder.id);
                    }}
                    title="Löschen"
                    aria-label={`${folder.title} löschen`}
                  >
                    <IconTrash />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <FolderEditor
          folder={editing.folder}
          config={config}
          isNew={editing.isNew}
          onSave={store}
          onCancel={() => setEditing(null)}
        />
      )}
    </main>
  );
}

