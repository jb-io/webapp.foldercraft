import type { ComponentType, SVGProps } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { useStore } from './state/StateProvider.tsx';
import { IconData, IconFolders, IconGitHub, IconSettings } from './components/Icons.tsx';
import WelcomeDialog from './components/WelcomeDialog.tsx';

import FoldersPage from './pages/FoldersPage.tsx';
import SettingsPage from './pages/SettingsPage.tsx';
import DataPage from './pages/DataPage.tsx';
import PrintPage from './pages/PrintPage.tsx';

/** Hash-Routen: #/ordner, #/einstellungen, #/daten, #/drucken/… */
interface NavItem { to: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; }

/** Quelltext — bewusst dezent, aber auf beiden Größen erreichbar. */
export const REPO_URL = 'https://github.com/jb-io/webapp.foldercraft';

const NAV: NavItem[] = [
  { to: '/ordner', label: 'Ordner', Icon: IconFolders },
  { to: '/einstellungen', label: 'Einstellungen', Icon: IconSettings },
  { to: '/daten', label: 'Daten', Icon: IconData },
];

export default function App() {
  const { folders, askStart } = useStore();
  // Die Druckansicht füllt die Seite allein: kein Gerüst, keine Navigation —
  // was am Bildschirm steht, steht auch auf dem Papier (A11).
  const printing = useLocation().pathname.startsWith('/drucken');

  if (printing) {
    return (
      <Routes>
        <Route path="/drucken/:modus" element={<PrintPage />} />
      </Routes>
    );
  }

  return (
    <div className="shell">
      <nav className="sidebar">
        <div className="brand">FolderCraft</div>
        {NAV.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon /> {label}
          </NavLink>
        ))}
        <div className="sidebar-foot">
          <div className="tiny muted">{countLabel(folders.length)}</div>
          <a className="repo-link" href={REPO_URL} target="_blank" rel="noreferrer">
            <IconGitHub /> Quelltext auf GitHub
          </a>
        </div>
      </nav>

      <div className="main">
        <header className="topbar">
          <span className="brand">FolderCraft</span>
          <span className="spacer" />
          <span className="small muted">{countLabel(folders.length)}</span>
          <a
            className="repo-link icon-only"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            title="Quelltext auf GitHub"
            aria-label="Quelltext auf GitHub"
          >
            <IconGitHub />
          </a>
        </header>

        <Routes>
          <Route path="/ordner" element={<FoldersPage />} />
          <Route path="/einstellungen" element={<SettingsPage />} />
          <Route path="/daten" element={<DataPage />} />
          <Route path="*" element={<Navigate to="/ordner" replace />} />
        </Routes>
      </div>

      <nav className="tabbar">
        {NAV.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon /> {label}
          </NavLink>
        ))}
      </nav>

      {askStart && <WelcomeDialog />}
    </div>
  );
}

function countLabel(count: number): string {
  if (count === 0) return 'noch keine Ordner';
  return count === 1 ? '1 Ordner' : `${count} Ordner`;
}
