import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('only explicit exclusions survive reload and newly ready sources default to selected', async t => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true } });
  t.after(() => vite.close());
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key),
  } });
  t.after(() => { delete globalThis.localStorage; });
  const { isSourceSelected, changeSelection } = await vite.ssrLoadModule('/src/lib/resource-selection.ts');
  const mail = { id: 'mail', type: 'mail', processingStatus: 'processed' };
  const pending = { ...mail, id: 'new', processingStatus: 'processing' };
  const resources = [mail, { type: 'pdf', id: 'doc' }, pending];
  assert.deepEqual(resources.map(r => isSourceSelected('alpha', r)), [true, true, false]);
  changeSelection('alpha', resources, false, 'mail');
  const reloaded = await vite.ssrLoadModule('/src/lib/resource-selection.ts?reload');
  assert.equal(reloaded.isSourceSelected('alpha', mail), false);
  assert.equal(reloaded.isSourceSelected('beta', mail), true);
  assert.equal(reloaded.isSourceSelected('alpha', { ...mail, id: 'new' }), true);
  reloaded.changeSelection('alpha', resources, false);
  assert.equal(reloaded.isSourceSelected('alpha', resources[1]), false);
  reloaded.changeSelection('alpha', resources, true);
  assert.equal(reloaded.isSourceSelected('alpha', mail), true);
});
