/**
 * Einziger Ort, an dem der Zustand lebt.
 *
 * Das Dokument bleibt exakt das Format aus `src/core` (Architecture.md, A3).
 * Die Auswahl für den Druck gehört bewusst **nicht** ins Dokument: sie ist
 * eine Absicht von jetzt, kein Bestand (A10).
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { clearState, hasStoredState, loadState, saveState } from '../../core/storage.ts';
import { duplicateFolder, emptyState } from '../../core/model.ts';
import { sortFolders } from '../../core/sorting.ts';
import type { AppConfig, Folder, FolderCraftDoc } from '../../core/types.ts';

/** Was eine Änderung am Dokument tut — immer auf einer Kopie. */
export type Mutate = (draft: FolderCraftDoc) => void;

export interface Store {
  doc: FolderCraftDoc;
  /** Ordner in Regalreihenfolge (nach Kennung). */
  folders: Folder[];
  config: AppConfig;
  /** ids der für den Druck ausgewählten Ordner. */
  selected: Set<string>;
  /** die ausgewählten Ordner in Regalreihenfolge. */
  selectedFolders: Folder[];
  /** true, solange noch nie eine Ablage bestand */
  askStart: boolean;
  update: (mutate: Mutate) => void;
  replace: (next: FolderCraftDoc) => void;
  reset: () => void;
  saveFolder: (folder: Folder) => void;
  removeFolder: (id: string) => void;
  duplicate: (id: string) => void;
  saveConfig: (config: AppConfig) => void;
  toggleSelected: (id: string) => void;
  select: (ids: string[]) => void;
}

const StateContext = createContext<Store | null>(null);

export function StateProvider({ children }: { children: ReactNode }) {
  const [doc, setDoc] = useState(() => loadState());
  // „noch nie benutzt" ist etwas anderes als „bewusst leer" (A8)
  const [askStart, setAskStart] = useState(() => !hasStoredState());
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  /** Ändern über eine Kopie: React braucht eine neue Referenz zum Neuzeichnen. */
  const update = useCallback((mutate: Mutate) => {
    setDoc((previous) => {
      const next = structuredClone(previous);
      mutate(next);
      next.folders = sortFolders(next.folders);
      saveState(next);
      return next;
    });
  }, []);

  const replace = useCallback((next: FolderCraftDoc) => {
    saveState(next);
    setDoc(next);
    setSelected(new Set());
    setAskStart(false);
  }, []);

  /** Zurücksetzen speichert bewusst nichts — der Startdialog fragt erneut. */
  const reset = useCallback(() => {
    clearState();
    setDoc(emptyState());
    setSelected(new Set());
    setAskStart(true);
  }, []);

  const saveFolder = useCallback((folder: Folder) => {
    update((draft) => {
      const at = draft.folders.findIndex((f) => f.id === folder.id);
      if (at >= 0) draft.folders[at] = folder;
      else draft.folders.push(folder);
    });
  }, [update]);

  const removeFolder = useCallback((id: string) => {
    update((draft) => { draft.folders = draft.folders.filter((f) => f.id !== id); });
    setSelected((previous) => {
      if (!previous.has(id)) return previous;
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
  }, [update]);

  const duplicate = useCallback((id: string) => {
    update((draft) => {
      const original = draft.folders.find((f) => f.id === id);
      if (original) draft.folders.push(duplicateFolder(original, draft.folders));
    });
  }, [update]);

  const saveConfig = useCallback((config: AppConfig) => {
    // Ordner verweisen über Label bzw. Name auf die Einstellungen; `update`
    // sortiert, `normalizeState` räumt spätestens beim nächsten Laden auf.
    update((draft) => { draft.config = config; });
  }, [update]);

  const toggleSelected = useCallback((id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const select = useCallback((ids: string[]) => setSelected(new Set(ids)), []);

  const folders = doc.folders;
  const config = doc.config;
  const selectedFolders = useMemo(
    () => folders.filter((f) => selected.has(f.id)),
    [folders, selected],
  );

  const value = useMemo<Store>(() => ({
    doc, folders, config, selected, selectedFolders, askStart,
    update, replace, reset, saveFolder, removeFolder, duplicate, saveConfig, toggleSelected, select,
  }), [doc, folders, config, selected, selectedFolders, askStart,
    update, replace, reset, saveFolder, removeFolder, duplicate, saveConfig, toggleSelected, select]);

  return <StateContext.Provider value={value}>{children}</StateContext.Provider>;
}

export function useStore(): Store {
  const value = useContext(StateContext);
  if (!value) throw new Error('useStore außerhalb des StateProvider benutzt');
  return value;
}
