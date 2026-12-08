import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const executable = process.argv[2];
if (!executable) throw new Error('Indiquez le chemin de Chrome ou de Chromium.');
const tempRoot = await realpath(tmpdir());
const profile = await realpath(await mkdtemp(join(tempRoot, 'atelier-fichiers-')));
assert.equal(dirname(profile), tempRoot);
const chrome = spawn(executable, ['--headless', '--disable-background-networking',
  '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'],
{ stdio: 'ignore', windowsHide: true });
const closed = new Promise((resolve, reject) => {
  chrome.once('close', resolve);
  chrome.once('error', reject);
});

try {
  let port;
  for (let attempt = 0; attempt < 100 && !port; attempt++) {
    await delay(50);
    try {
      port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  assert.ok(port, 'Le port de débogage de Chromium doit être disponible.');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  const socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const errors = [];
  const externalRequests = [];
  const pending = new Map();
  let sequence = 0;
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if (message.method === 'Network.requestWillBeSent' && /^https?:/.test(message.params.request.url)) {
      externalRequests.push(message.params.request.url);
    }
    const callback = pending.get(message.id);
    if (callback) {
      pending.delete(message.id);
      if (message.error) callback.reject(new Error(JSON.stringify(message.error)));
      else callback.resolve(message.result);
    }
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async function run(expression) {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (response.exceptionDetails) throw new Error(JSON.stringify(response.exceptionDetails));
    return response.result.value;
  }

  async function ready() {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await run('!!document.querySelector(".hero")')) return;
      await delay(30);
    }
    throw new Error('Accueil introuvable.');
  }

  const click = selector => run('document.querySelector(' + JSON.stringify(selector) + ').click()');
  async function activate(selector) {
    await run('document.querySelector(' + JSON.stringify(selector) + ').focus()');
    const key = { key: ' ', code: 'Space', windowsVirtualKeyCode: 32 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', text: ' ', ...key });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
  }
  const status = () => run('document.querySelector(".feedback").textContent');
  const center = selector => run(
    '((r) => ({x: r.left + r.width / 2, y: r.top + r.height / 2}))(document.querySelector(' +
    JSON.stringify(selector) + ').getBoundingClientRect())'
  );
  async function drag(from, to, { touch = false, offset = 0 } = {}) {
    const origin = await center(from);
    const destination = typeof to === 'string' ? await center(to) : to;
    const midpoint = { x: (origin.x + destination.x) / 2 + offset, y: (origin.y + destination.y) / 2 };
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [origin] });
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [midpoint] });
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [destination] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      return;
    }
    const mouse = (type, point, extra = {}) => send('Input.dispatchMouseEvent', { type, ...point, ...extra });
    await mouse('mouseMoved', origin);
    await mouse('mousePressed', origin, { button: 'left', buttons: 1, clickCount: 1 });
    await mouse('mouseMoved', midpoint, { buttons: 1 });
    await mouse('mouseMoved', destination, { buttons: 1 });
    await mouse('mouseReleased', destination, { button: 'left', clickCount: 1 });
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.emulateNetworkConditions', {
    offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
  });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1200, height: 900, deviceScaleFactor: 1, mobile: false
  });
  await send('Page.navigate', { url: new URL('../atelier-fichiers.html', import.meta.url).href });
  await ready();
  await click('.hero-action');
  await click('.demo-actions .primary');
  await click('.demo-actions .secondary');
  assert.match(await run('document.querySelector(".demo-explanation").textContent'), /découvrir/);

  await click('.nav-step:nth-of-type(3)');
  await click('.tile:nth-child(2)');
  await click('.verify');
  assert.match(await status(), /icônes en forme de dossier/);
  await click('.tile:nth-child(2)');
  await click('.tile:nth-child(1)');
  await click('.tile:nth-child(3)');
  await click('.verify');
  assert.match(await status(), /Tu as repéré/);

  await click('.exercise-actions .primary');
  const sport = await center('[data-item="sport"]');
  await drag('[data-item="sport"]', { x: sport.x + 3, y: sport.y + 2 });
  assert.equal(await run('document.querySelector("[data-item=sport]").getAttribute("aria-pressed")'), 'true');
  await drag('[data-item="sport"]', { x: 4, y: 120 });
  assert.match(await status(), /resté à sa place/);
  await drag('[data-item="sport"]', '[data-target="file"]');
  assert.match(await status(), /Essaie la zone Dossiers/);
  await drag('[data-item="sport"]', '[data-target="folder"]');
  assert.equal(await run('document.querySelector("[data-item=sport]").disabled'), true);
  await drag('[data-item="volcan"]', '[data-target="file"]', { touch: true });
  assert.equal(await run('document.querySelector("[data-item=volcan]").disabled'), true);
  await activate('[data-item="ecole"]');
  await activate('[data-target="folder"]');
  await activate('[data-item="velo"]');
  await activate('[data-target="file"]');
  assert.match(await status(), /Tout est trié/);
  await click('.exercise-actions .primary');

  await drag('[data-from="armoire"]', '[data-to="file"]');
  assert.match(await status(), /Armoire → Fichier/);
  await activate('[data-from="classeur"]');
  await activate('[data-to="folder"]');
  await activate('[data-from="feuille"]');
  await activate('[data-to="file"]');
  await activate('.verify');
  assert.match(await status(), /La feuille correspond/);
  await drag('[data-from="armoire"]', '[data-to="computer"]');
  await activate('.verify');
  assert.match(await status(), /l’armoire contient le classeur/);
  await click('.exercise-actions .primary');

  await click('[aria-controls="branche-documents"]');
  await click('[aria-controls="branche-nature"]');
  await click('#branche-nature li:first-child button');
  assert.match(await status(), /Tu as retrouvé/);
  assert.match(await run('document.querySelector(".path").textContent'), /Documents → Nature → Photo du chêne/);
  await click('.exercise-actions .primary');

  await activate('.tiles .tile:nth-child(1)');
  await activate('.verify');
  assert.match(await status(), /réponse qui propose les deux/);
  await activate('.tiles .tile:nth-child(3)');
  await activate('.verify');
  assert.match(await status(), /à la fois un fichier/);
  await click('.exercise-actions .primary');

  await drag('[data-item="scene"]', '[data-target="ferme"]');
  assert.match(await status(), /pense au projet/);
  for (const [item, project] of [
    ['bergerie', 'ferme'], ['repliques', 'spectacle'], ['tracteur', 'ferme'],
    ['scene', 'spectacle'], ['fermier', 'ferme'], ['ouverture', 'spectacle']
  ]) {
    await activate('[data-item=' + item + ']');
    await activate('[data-target=' + project + ']');
  }
  assert.match(await status(), /Les deux projets sont prêts/);
  await click('.exercise-actions .primary');

  for (const id of ['documents', 'journal', 'archives', 'ancien']) {
    await click('[aria-controls=branche-' + id + ']');
  }
  await click('#branche-ancien button');
  assert.match(await status(), /ne correspond pas/);
  for (const id of ['actuel', 'photos', 'articles']) await click('[aria-controls=branche-' + id + ']');
  await click('#branche-photos li:first-child button');
  assert.match(await status(), /Interview du bibliothécaire/);
  await click('#branche-articles li:first-child button');
  assert.match(await status(), /numéro archivé/);
  await click('#branche-ancien button');
  assert.match(await status(), /même nom/);
  assert.match(await run('document.querySelector(".objective").textContent'), /3 fichiers retrouvés/);
  await click('.exercise-actions .primary');
  assert.match(await run('document.querySelector(".progress").textContent'), /7 sur 7/);
  await click('#trainer-button');
  await click('#trainer input');
  await send('Page.reload');
  await ready();
  assert.match(await run('document.querySelector(".progress").textContent'), /7 sur 7/);
  await click('#trainer-button');
  await run('window.confirm = () => true');
  await click('#trainer-content button:last-child');
  assert.match(await run('document.querySelector(".progress").textContent'), /0 sur 7/);
  await click('#trainer-content button:nth-last-child(2)');
  assert.ok(await run('document.querySelector("[data-item=voyage]") !== null'));
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 1, mobile: true
  });
  assert.ok(await run('document.documentElement.scrollWidth <= window.innerWidth'));
  await click('#home-button');
  assert.ok(await run('document.documentElement.scrollWidth <= window.innerWidth'));
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  console.log('Chrome hors ligne : démonstration, 7 activités, souris, tactile, clavier, sauvegarde, mode formateur et largeur mobile.');
  socket.close();
} finally {
  if (!chrome.killed) chrome.kill();
  await closed;
  await rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
}
