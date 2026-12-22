/* Service Worker von foldercraft — der Bau erzeugt daraus dist/sw.js (A18).
 *
 * - Legt beim ersten Besuch die komplette App ab; danach startet sie ohne Netz.
 * - `assets/` trägt Prüfsummen im Dateinamen und kommt immer aus der Ablage.
 *   Alles andere kommt zuerst aus dem Netz, damit eine neue Fassung sofort
 *   ankommt; ohne Netz oder nach WARTEZEIT springt die Ablage ein.
 * - Fasst nur Ablagen mit dem eigenen Präfix an: den Ursprung
 *   (jb-io.github.io) teilen sich mehrere Projekte.
 */
const PRAEFIX = 'foldercraft-';
const ABLAGE = `${PRAEFIX}__VERSION__`;
const DATEIEN = __DATEIEN__;
const WARTEZEIT = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const ablage = await caches.open(ABLAGE);
    // Am HTTP-Cache vorbei, sonst mischen sich alte und neue Dateien.
    await ablage.addAll(DATEIEN.map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const namen = await caches.keys();
    await Promise.all(namen.filter((n) => n.startsWith(PRAEFIX) && n !== ABLAGE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function antworte(request, pfad) {
  const ablage = await caches.open(ABLAGE);
  const schluessel = request.mode === 'navigate' ? './' : request;
  const kopie = await ablage.match(schluessel, { ignoreSearch: true, ignoreVary: true });
  if (!kopie) return fetch(request);
  if (pfad.startsWith('assets/')) return kopie;

  const netz = fetch(request).then((antwort) => (antwort.ok ? antwort : kopie), () => kopie);
  const frist = new Promise((fertig) => { setTimeout(fertig, WARTEZEIT, kopie); });
  return Promise.race([netz, frist]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const bereich = self.registration.scope;
  if (request.method !== 'GET' || !request.url.startsWith(bereich)) return;
  event.respondWith(antworte(request, request.url.slice(bereich.length)));
});
