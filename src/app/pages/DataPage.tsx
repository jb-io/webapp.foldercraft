/**
 * Daten sichern, einlesen und zurücksetzen. Alles liegt im Browser (A4) —
 * die exportierte Datei ist zugleich Sicherung und Weg auf ein anderes Gerät.
 */
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import { exportJson, importJson } from '../../core/storage.ts';
import { emptyState } from '../../core/model.ts';
import { useStore } from '../state/StateProvider.tsx';
import { fetchDummyState } from '../components/WelcomeDialog.tsx';
import { IconDownload, IconTrash, IconUpload } from '../components/Icons.tsx';

export default function DataPage() {
  const { doc, folders, replace, reset } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const download = () => {
    const blob = new Blob([exportJson(doc)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `foldercraft-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setError('');
    setNote('Datei heruntergeladen.');
  };

  const takeFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      replace(importJson(await file.text()));
      setError('');
      setNote(`„${file.name}" eingelesen.`);
    } catch (err) {
      setNote('');
      setError(`Datei konnte nicht gelesen werden: ${(err as Error).message}`);
    } finally {
      event.target.value = '';
    }
  };

  const takeDummy = async () => {
    try {
      replace(await fetchDummyState());
      setError('');
      setNote('Beispieldaten geladen.');
    } catch (err) {
      setNote('');
      setError(`Beispieldaten konnten nicht geladen werden: ${(err as Error).message}`);
    }
  };

  return (
    <main className="page">
      <section className="card">
        <div className="card-head"><h2>Sichern und übertragen</h2></div>
        <div className="card-body rows">
          <p className="small muted">
            Der Export enthält alles: {folders.length === 1 ? 'den Ordner' : `alle ${folders.length} Ordner`} samt
            Rubriken und die Einstellungen mit Farben, Typen und Maßen.
          </p>
          <div className="toolbar">
            <button type="button" className="button primary" onClick={download}>
              <IconDownload /> JSON exportieren
            </button>
            <button type="button" className="button" onClick={() => fileRef.current?.click()}>
              <IconUpload /> JSON importieren
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={takeFile} />
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h2>Neu anfangen</h2></div>
        <div className="card-body rows">
          <div className="toolbar">
            <button type="button" className="button" onClick={takeDummy}>Beispieldaten laden</button>
            <button
              type="button"
              className="button"
              onClick={() => { if (confirm('Alle Ordner löschen? Die Einstellungen bleiben.')) replace({ ...emptyState(), config: doc.config }); }}
            >
              Ordner leeren
            </button>
            <button
              type="button"
              className="button danger"
              onClick={() => { if (confirm('Wirklich alles zurücksetzen — Ordner und Einstellungen?')) reset(); }}
            >
              <IconTrash /> Alles zurücksetzen
            </button>
          </div>
          <p className="tiny muted">
            „Alles zurücksetzen" löscht auch die Ablage im Browser; danach fragt der Startdialog erneut.
          </p>
        </div>
      </section>

      {note && <p className="small pos">{note}</p>}
      {error && <p className="small neg">{error}</p>}

      <section className="card">
        <div className="card-head"><h2>Wo liegen die Daten?</h2></div>
        <div className="card-body">
          <p className="small muted">
            Im Speicher dieses Browsers — nichts wird hochgeladen, es gibt kein Konto und keine
            Anmeldung. Löschst du die Browserdaten oder wechselst du das Gerät, sind die Ordner weg.
            Exportiere deshalb hin und wieder eine Datei.
          </p>
        </div>
      </section>
    </main>
  );
}
