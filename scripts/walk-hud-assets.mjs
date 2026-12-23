import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {paint, fonts} from '../src/album.js';

const source = new URL('../src/walk/hud/', import.meta.url);
const generated = /^walk-hud(?:-arcade-(?:concourse|flight|orbit)|-arrival-stamp)?\.[a-f0-9]{10}\.(?:webp|css|js)$/;

// The HUD's colours and typefaces are the world's: every --leo-<name> the stylesheet reads is written out from
// src/album.js, so the phone's kept client has them too. A name the album does not know stops the build.
export function hudTokens(css) {
  const values = {...paint, title: fonts.title, body: fonts.body, label: fonts.label};
  const names = [...new Set([...css.matchAll(/var\(--leo-([a-zA-Z]+)/g)].map(m => m[1]))].sort();
  const unknown = names.filter(name => !Object.hasOwn(values, name));
  if (unknown.length) throw Error('The walk HUD reads colours src/album.js does not have: ' + unknown.join(', '));
  return ':root{' + names.map(name => '--leo-' + name + ':' + values[name]).join(';') + '}\n';
}

// Frame the actual guest, invite, recovery and memory controls at build time. The
// phone reader and the desktop reader still boot the exact same form. Leave the
// Otherside / embedded page alone. The frame bench can start with a published
// sheet, so recognise both the original page and a previous edition of the cover.
function boardingBook(html, cover, ship) {
  const start = '<div id="loading">';
  const panel = html.indexOf(start);
  const first = html.indexOf('<div id="loading-text"', panel);
  const last = html.indexOf('</form></div>', first);
  const after = html.indexOf('<!-- end boarding -->', last);
  if (panel < 0 || first < 0 || last < 0 || !html.slice(first, last).includes('id="who-guest"')) {
    throw Error('The boarding controls have changed. Check the guest, invite and recovery cards.');
  }
  const end = last + '</form></div>'.length;
  if (after < 0 && !html.startsWith('</div></div>', end)) throw Error('Unknown boarding sheet');
  const controls = html.slice(first, end);
  const book = cover.replace('<!-- HULL -->', () => ship).replace('<!-- CONTROLS -->', () => controls);
  const tail = after < 0 ? end + '</div></div>'.length : after + '<!-- end boarding -->'.length;
  return html.slice(0, panel) + start + book + '</div><!-- end boarding -->' + html.slice(tail);
}

// Publish only the standalone walk's interface. CSS points to immutable illustrations so
// the browser fetches the selected edition's artwork when its control becomes visible.
export async function withWalkHud(html, out, offerGuest = !!process.env.LEO_LIVE_URL) {
  const files = new Set();
  async function publish(stem, extension, bytes) {
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10);
    const name = stem + '.' + hash + '.' + extension;
    await fs.writeFile(path.join(out, name), bytes);
    files.add(name);
    return name;
  }
  let css = await fs.readFile(new URL('editions.css', source), 'utf8');
  const piece = file => fs.readFile(new URL(file, source), 'utf8');
  html = boardingBook(html, await piece('boarding.html'), await piece('boarding-ship.svg'));
  css += '\n' + await piece('boarding.css');
  for (const image of ['arcade-concourse', 'arcade-flight', 'arcade-orbit', 'arrival-stamp']) {
    const filename = image + '.webp';
    const asset = await publish('walk-hud-' + image, 'webp', await fs.readFile(new URL(filename, source)));
    css = css.replaceAll(filename, asset);
  }
  const style = await publish('walk-hud', 'css', hudTokens(css) + css);
  // A local, single-player build has no sign-in form to offer.
  const early = offerGuest ? await piece('boarding-entry.js') + '\nofferBoarding(window, document);\n' : '';
  const script = await publish('walk-hud', 'js', early + await piece('editions.js'));
  for (const old of await fs.readdir(out)) {
    if (generated.test(old) && !files.has(old)) await fs.unlink(path.join(out, old));
  }
  return html.replace('</head>', '<link rel="stylesheet" href="' + style + '"><script type="module" src="' + script + '"></script></head>');
}
