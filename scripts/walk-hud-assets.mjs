import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DECKS} from '../src/plan/layout-inputs-v1.js';
import {paint, fonts} from '../src/album.js';

const source = new URL('../src/walk/hud/', import.meta.url);
const generated = /^walk-hud(?:-arcade-(?:concourse|flight|orbit)|-arrival-stamp|-mars)?\.[a-f0-9]{10}\.(?:webp|css|js)$/;

// The HUD's colours and typefaces are the world's: every --leo-<name> the stylesheet or inline art reads is written out from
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
  // Publish the actual deck names as part of the illustration. No layout
  // fetch or game code is needed for the first page.
  const section = ship.replace(/data-floor="(\d+)"/g, (row, number) => {
    const name = DECKS[Number(number) - 1].name;
    return row + ' data-label="' + name.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;') + '"';
  });
  const book = cover.replace('<!-- HULL -->', () => section).replace('<!-- CONTROLS -->', () => controls);
  const tail = after < 0 ? end + '</div></div>'.length : after + '<!-- end boarding -->'.length;
  return html.slice(0, panel) + start + book + '</div><!-- end boarding -->' + html.slice(tail);
}

// The lift and kinetic globe share one drawing. Pull the canvas
// painter out of the same file as the main-thread fallback. Nothing
// in the worker needs Three, the sky shader or the hull build.
async function liftPainter() {
  const js = await fs.readFile(new URL('../src/mars.js', import.meta.url), 'utf8');
  const start = js.indexOf('function seeded(');
  const end = js.indexOf('const t=new T.CanvasTexture(settled(c));');
  if (start < 0 || end < start || !js.slice(start, end).includes('function surfaceTexture()')) {
    throw Error('Check the Mars surface painter used by the lift worker');
  }
  return `const document = { createElement: () => new OffscreenCanvas(1,1) };
${js.slice(start, end)}
 return c.getContext('2d').getImageData(0,0,w,h);
}
const image=surfaceTexture();
postMessage({width:image.width,height:image.height,data:image.data},[image.data.buffer]);`;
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
  const cover = (await piece('boarding.html'))
    .replace('<!-- ATRIUM -->', await piece('boarding-atrium.svg'))
    .replace('<!-- BRIDGE -->', await piece('boarding-bridge.svg'))
    .replace('<!-- ARRIVAL -->', await piece('boarding-hall.svg'));
  const ship = await piece('boarding-ship.svg');
  html = boardingBook(html, cover, ship);
  css += '\n' + await piece('boarding.css');
  for (const image of ['arcade-concourse', 'arcade-flight', 'arcade-orbit']) {
    const filename = image + '.webp';
    const asset = await publish('walk-hud-' + image, 'webp', await fs.readFile(new URL(filename, source)));
    css = css.replaceAll(filename, asset);
  }
  const style = await publish('walk-hud', 'css', hudTokens(css + cover + ship) + css);
  // A local, single-player build has no sign-in form to offer.
  const early = offerGuest ? await piece('boarding-entry.js') + '\nofferBoarding(window, document);\n' : '';
  const art = offerGuest ? await publish('walk-hud-mars', 'js', await liftPainter()) : '';
  const painter = art ? 'window.LEO_LIFT_PAINTER=' + JSON.stringify(art) + ';\n' : '';
  const chart = await piece('boarding-chart.js') + '\n' +
    "issueTicket(document);\nfirstStep(document);\ndrawSection(document.getElementById('loading'), !!window.LEO_WALK_PHONE || !window.LEO_PUBLIC_ASSETS?.['walk-prepared']);\n";
  const stamp = await publish('walk-hud-arrival-stamp', 'webp', await fs.readFile(new URL('arrival-stamp.webp', source)));
  const editions = (await piece('editions.js')).replace('arrival-stamp.webp', stamp);
  const script = await publish('walk-hud', 'js', early + painter + chart + editions);
  for (const old of await fs.readdir(out)) {
    if (generated.test(old) && !files.has(old)) await fs.unlink(path.join(out, old));
  }
  return html.replace('</head>', '<link rel="stylesheet" href="' + style + '"><script type="module" src="' + script + '"></script></head>');
}
