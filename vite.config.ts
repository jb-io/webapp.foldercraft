import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Schreibt nach dem Bau `sw.js` mit der Liste aller ausgelieferten Dateien.
 * Die Version ist eine Prüfsumme über deren Inhalt: ändert sich ein Byte,
 * holt der Browser die neue Fassung (siehe Architecture.md, A18).
 */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) throw new Error('Kein Ausgabeverzeichnis für sw.js');
      const dateien = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((d) => d.isFile() && d.name !== 'sw.js')
        .map((d) => join(d.parentPath, d.name).slice(join(dir, '/').length).replaceAll('\\', '/'))
        .sort();
      const vorlage = readFileSync(new URL('./src/sw/sw-vorlage.js', import.meta.url), 'utf8');
      const pruefsumme = createHash('sha256').update(vorlage);
      for (const datei of dateien) pruefsumme.update(datei).update(readFileSync(join(dir, datei)));
      // Die Startseite wird unter "./" abgelegt, nicht zusätzlich als index.html.
      const liste = ['./', ...dateien.filter((d) => d !== 'index.html')];
      writeFileSync(join(dir, 'sw.js'), vorlage
        .replace('__VERSION__', pruefsumme.digest('hex').slice(0, 12))
        .replace('__DATEIEN__', JSON.stringify(liste, null, 2)));
    },
  };
}

// Relative Basis, damit der Build auch aus einem Unterverzeichnis heraus läuft;
// die Navigation selbst geht ohnehin über Hash-Routen.
export default defineConfig({
  base: './',
  plugins: [react(), offline()],
  server: { port: 3000 },
  preview: { port: 3000 },
});
