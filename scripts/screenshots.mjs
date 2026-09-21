/**
 * Erzeugt die Bilder der README neu.
 *
 * Bewusst ohne Browser-Abhängigkeit im Projekt: das Skript startet das
 * vorhandene Chrome headless und steuert es über das DevTools-Protokoll
 * (Architecture.md, A15). Voraussetzung ist ein laufender Server:
 *
 *   npm run build && npm run preview
 *   npm run screenshots
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.SCREENSHOT_URL ?? 'http://localhost:3000/';
const PORT = 9333;
const OUT = 'docs/bilder';
const BROWSERS = ['google-chrome', 'chromium', 'chromium-browser', 'google-chrome-stable'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Chrome {
  constructor(process, profile, ws) {
    this.process = process;
    this.profile = profile;
    this.ws = ws;
    this.id = 0;
    this.waiting = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      const waiter = this.waiting.get(message.id);
      if (!waiter) return;
      this.waiting.delete(message.id);
      if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
      else waiter.resolve(message.result);
    };
  }

  static async launch() {
    const profile = mkdtempSync(join(tmpdir(), 'foldercraft-shots-'));
    let child = null;
    for (const binary of BROWSERS) {
      child = spawn(binary, [
        '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
        '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb',
      ], { stdio: 'ignore' });
      const started = await new Promise((resolve) => {
        child.once('error', () => resolve(false));
        setTimeout(() => resolve(true), 300);
      });
      if (started) break;
      child = null;
    }
    if (!child) throw new Error(`Kein Chrome gefunden (${BROWSERS.join(', ')}).`);

    const target = await waitFor(async () => {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(BASE)}`, { method: 'PUT' });
      return response.json();
    });
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    const chrome = new Chrome(child, profile, socket);
    await chrome.send('Page.enable');
    await chrome.send('Runtime.enable');
    return chrome;
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.waiting.set(id, { resolve, reject }));
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'Fehler im Seitenkontext');
    return result.result.value;
  }

  async view({ width = 1280, height = 860, dark = false, mobile = false }) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile });
    await this.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }],
    });
  }

  /**
   * Ganze Seite, mit `selector` nur dieses Element, mit `viewport: true` nur
   * das Sichtfeld — Letzteres für die Telefonbilder, sonst landet die
   * angeheftete Navigationsleiste mitten im Bild.
   */
  async shot(name, selector = null, { viewport = false } = {}) {
    await sleep(400);
    let clip;
    if (selector) {
      const box = await this.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 };
      })()`);
      if (!box) throw new Error(`Element nicht gefunden: ${selector}`);
      clip = box;
    }
    const { data } = await this.send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: !viewport, ...(clip ? { clip } : {}),
    });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
    console.log(`  ${OUT}/${name}.png`);
  }

  async close() {
    this.ws.close();
    this.process.kill();
    // Chrome räumt sein Profil noch auf, während wir es löschen — ein
    // übriggebliebenes Verzeichnis in /tmp ist kein Grund zu scheitern.
    await sleep(300);
    try { rmSync(this.profile, { recursive: true, force: true }); } catch { /* egal */ }
  }
}

async function waitFor(fn, tries = 40) {
  let last;
  for (let i = 0; i < tries; i += 1) {
    try { return await fn(); } catch (err) { last = err; await sleep(150); }
  }
  throw last;
}

async function reachable(url) {
  try { return (await fetch(url)).ok; } catch { return false; }
}

if (!(await reachable(BASE))) {
  console.error(`${BASE} antwortet nicht — erst "npm run build && npm run preview" starten.`);
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const chrome = await Chrome.launch();
console.log('Bilder:');

try {
  await chrome.view({});
  await chrome.evaluate('localStorage.clear()');
  await chrome.send('Page.navigate', { url: BASE });
  await sleep(1200);
  await chrome.shot('01-start');

  // Beispieldaten laden — alle Bilder zeigen denselben Bestand
  await chrome.evaluate('document.querySelectorAll(".welcome-option")[2].click()');
  await sleep(900);
  await chrome.shot('02-ordner');

  await chrome.evaluate('document.querySelectorAll(".folder-card .button")[0].click()');
  await sleep(400);
  await chrome.shot('03-editor', '.editor-card');
  await chrome.evaluate('document.querySelector(".editor-card .card-foot .button").click()');
  await sleep(300);

  await chrome.evaluate('[...document.querySelectorAll(".selection .button")].find(b => b.textContent === "Alle").click()');
  await sleep(300);
  await chrome.evaluate('location.hash = "#/drucken/ruecken"');
  await sleep(700);
  await chrome.shot('04-ruecken', '.sheet');

  await chrome.evaluate('location.hash = "#/drucken/inhalt"');
  await sleep(700);
  await chrome.shot('05-inhalt', '.sheet');

  await chrome.evaluate('location.hash = "#/einstellungen"');
  await sleep(600);
  await chrome.shot('06-einstellungen');

  await chrome.evaluate('location.hash = "#/daten"');
  await sleep(600);
  await chrome.shot('07-daten');

  await chrome.evaluate('location.hash = "#/ordner"');
  await chrome.view({ dark: true });
  await sleep(600);
  await chrome.shot('08-ordner-dunkel');

  await chrome.view({ width: 390, height: 844, mobile: true });
  await sleep(600);
  await chrome.shot('09-mobil-ordner', null, { viewport: true });

  await chrome.evaluate('location.hash = "#/daten"');
  await sleep(500);
  await chrome.shot('10-mobil-daten', null, { viewport: true });
} finally {
  await chrome.close();
}
