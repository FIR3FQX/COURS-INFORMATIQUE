import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const read = async name => (await readFile(new URL(name, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
const sandbox = createContext({});
for (const name of ['model.js', 'data.js']) {
  runInContext('(() => {' + await read(name) + '})();', sandbox, { filename: name });
}
const { activities, VirtualFiles, shuffled } = sandbox.Atelier;
const tree = activities.find(item => item.kind === 'tree');

test('construit les chemins et liste les enfants avec leurs identifiants', () => {
  const files = new VirtualFiles(tree.entries);
  assert.equal(files.path('chene').map(item => item.id).join('/'), 'pc/documents/nature/chene');
  assert.equal(files.children('nature').length, 2);
});

test('refuse la racine, les cycles, les fichiers et les destinations inconnues', () => {
  const files = new VirtualFiles(tree.entries);
  for (const [source, target] of [
    ['pc', 'bureau'], ['nature', 'nature'], ['documents', 'nature'],
    ['chene', 'planning'], ['chene', 'inconnu'], ['inconnu', 'pc']
  ]) assert.equal(files.move(source, target), false);
  assert.equal(files.get('nature').parent, 'documents');
});

test('déplace un dossier avec ses descendants et restaure le modèle', () => {
  const files = new VirtualFiles(tree.entries);
  assert.equal(files.move('nature', 'bureau'), true);
  assert.equal(files.path('chene').map(item => item.id).join('/'), 'pc/bureau/nature/chene');
  files.reset();
  assert.equal(files.get('nature').parent, 'documents');
});

test('rejette un arbre orphelin, cyclique ou contenant des identifiants en double', () => {
  const { entries } = tree;
  assert.throws(() => new VirtualFiles([...entries, entries[0]]), /identifiants/);
  assert.throws(() => new VirtualFiles(entries.map(entry =>
    entry.id === 'nature' ? { ...entry, parent: 'absent' } : entry)), /parent/);
  assert.throws(() => new VirtualFiles(entries.map(entry =>
    entry.id === 'documents' ? { ...entry, parent: 'nature' } : entry)), /cycle/);
});

test('mélange une copie et conserve les éléments', () => {
  const input = ['a', 'b', 'c'];
  assert.equal(shuffled(input, () => 0).join(''), 'bca');
  assert.deepEqual(input, ['a', 'b', 'c']);
});

test('chaque exercice référence des réponses et destinations existantes', () => {
  assert.equal(new Set(activities.map(item => item.id)).size, activities.length);
  for (const activity of activities) {
    if (activity.correct) {
      assert.ok(activity.correct.every(id => activity.items.some(item => item.id === id)));
    }
    if (activity.kind === 'tree') {
      const files = new VirtualFiles(activity.entries);
      const ids = activity.goals?.map(goal => goal.id) ?? [activity.target];
      assert.ok(ids.length > 0);
      assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.equal(files.get(id).type, 'file');
    }
    if (activity.targets) {
      for (const items of activity.variants ?? [activity.items]) {
        assert.ok(items.every(item => activity.targets.some(target => target.id === (item.target ?? item.type))));
      }
    }
  }
});

test('la distribution est autonome et synchronisée avec les sources', async () => {
  const page = await read('page.html');
  const css = await read('style.css');
  const html = await read('../atelier-fichiers.html');
  assert.equal(html.split('<script>').length, 2);
  assert.ok(html.includes(page.split('<!-- STYLES -->')[0]));
  assert.ok(html.includes(css));
  for (const name of ['model.js', 'data.js', 'gestures.js', 'activities.js', 'app.js']) {
    assert.ok(html.includes(await read(name)), name);
  }
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["'](?!#)|@import|https?:\/\//i);
});
