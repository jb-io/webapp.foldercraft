/**
 * Druckvorschau. Was hier am Bildschirm steht, steht auch auf dem Papier:
 * dieselbe Seite in Millimetern, nur mit Schatten und einer Leiste
 * darüber, die beim Drucken verschwindet (Architecture.md, A11).
 */
import { Navigate, useNavigate, useParams } from 'react-router-dom';

import type { PrintMode } from '../../core/types.ts';
import { useStore } from '../state/StateProvider.tsx';
import { IconClose, IconPrinter } from '../components/Icons.tsx';
import SpineSheet from '../print/SpineSheet.tsx';
import ContentsSheet from '../print/ContentsSheet.tsx';

const TITLES: Record<PrintMode, string> = {
  ruecken: 'Rückenschilder',
  inhalt: 'Inhaltsverzeichnisse',
};

export default function PrintPage() {
  const { modus } = useParams();
  const { config, selectedFolders } = useStore();
  const navigate = useNavigate();

  if (modus !== 'ruecken' && modus !== 'inhalt') return <Navigate to="/ordner" replace />;
  const mode: PrintMode = modus;

  return (
    <div className="print-view">
      <header className="print-bar no-print">
        <h1 className="small">
          Druckvorschau: {TITLES[mode]}
          <span className="muted"> · {selectedFolders.length} Ordner</span>
        </h1>
        <span className="spacer" />
        <button type="button" className="button primary" onClick={() => window.print()} disabled={selectedFolders.length === 0}>
          <IconPrinter /> Drucken
        </button>
        <button type="button" className="button" onClick={() => navigate('/ordner')}>
          <IconClose /> Schließen
        </button>
      </header>

      {selectedFolders.length === 0 ? (
        <p className="empty no-print">
          Nichts ausgewählt. Wähle in der Ordnerliste aus, was gedruckt werden soll.
        </p>
      ) : mode === 'ruecken' ? (
        <SpineSheet folders={selectedFolders} config={config} />
      ) : (
        <ContentsSheet folders={selectedFolders} config={config} />
      )}
    </div>
  );
}
