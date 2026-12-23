// Page-only check of the interface shared with the retained phone walk.
// Run from the checkout root with node scripts/check-boarding-pass.mjs.
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {withWalkHud} from './walk-hud-assets.mjs';

const raw = await readFile('src/walk/walk.html', 'utf8');
const sheet = html => {
  const p = html.indexOf('<div id="loading-text"');
  const q = html.indexOf('</form></div>', p);
  assert.ok(p > 0 && q > p, 'complete loading controls');
  return html.slice(p, q + '</form></div>'.length);
};
const out = await mkdtemp(path.join(tmpdir(), 'leo-boarding-'));
try {
  const page = await withWalkHud(raw, out);
  assert.equal(sheet(page), sheet(raw), 'keep the guest, invite, login, failure and memory controls intact');
  const hooks = ['loading', 'loading-text', 'loading-fail', 'loading-reload', 'loading-slow', 'memory',
    'memory-try', 'memory-tour', 'phone-walk-note', 'who', 'who-ask', 'who-note', 'who-connect',
    'who-connected', 'who-forget', 'who-guest', 'who-later', 'who-skip', 'who-board', 'name-input'];
  for (const id of hooks) assert.equal(page.split('id="' + id + '"').length, 2, 'one ' + id);
  assert.ok(page.includes('class="boarding-sky"'));
  const start = raw.lastIndexOf('window.LEO_WALK_BOOT');
  assert.ok(start >= 0 && page.endsWith(raw.slice(start)), 'unchanged startup and recovery code');

  // Frame previews rebuild the standalone HUD from a previously published page.
  const published = page.replace(/<link rel="stylesheet" href="walk-hud\.[a-f0-9]+\.css"><script type="module" src="walk-hud\.[a-f0-9]+\.js"><\/script>/, '');
  assert.ok(await withWalkHud(published, out) === page, 'one cover after a page rebuild');
  console.log('PASS boarding pass: one cover, unchanged controls and loader, repeatable HUD build');
} finally {
  assert.equal(path.dirname(out), path.resolve(tmpdir()));
  assert.match(path.basename(out), /^leo-boarding-[\w-]+$/);
  await rm(out, {recursive:true, force:true});
}
