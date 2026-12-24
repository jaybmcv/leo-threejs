// The tear-off is local to this page. The live connection still belongs
// to the walk. Never mirror the connected identity or a Discord redirect.
export function issueTicket(doc) {
  const cover = doc.getElementById('loading');
  const stub = cover?.querySelector('.boarding-stub');
  if (!stub) return;
  doc.getElementById('who-guest')?.addEventListener('submit', () => {
    const name = doc.getElementById('name-input');
    stub.querySelector('bdi').textContent = name.value.trim() || name.placeholder;
    stub.setAttribute('data-issued', '');
  }, {capture:true, passive:true});
}

// Reuse the actual plate, including its orange lip. Its drawing uses
// xMidYMid meet. On a short screen the ink can occupy less than the SVG
// viewport. Locate that aperture once, before the stamp, never on a frame.
function crossHatch(doc, cover, cue) {
  const view = doc.defaultView;
  if (!view || !cover.hasAttribute('data-landing') || !cover.hasAttribute('data-hatch') ||
      view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hall = cover.querySelector('.boarding-hall');
  const portal = cover.querySelector('.boarding-passage');
  if (!hall || !portal) return;
  const rect = hall.getBoundingClientRect();
  const frame = hall.viewBox.baseVal;
  const fit = Math.min(rect.width / frame.width, rect.height / frame.height);
  if (!(fit > 0 && Number.isFinite(fit))) return;
  const width = frame.width * fit, height = frame.height * fit;
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  const W = view.innerWidth, H = view.innerHeight;
  // Leave a standard fade if the hall was scrolled away by the keyboard.
  if (x < 0 || x > W || y < 0 || y > H) return;
  const style = portal.style;
  style.setProperty('--boarding-width', width + 'px');
  style.setProperty('--boarding-height', height + 'px');
  style.setProperty('--boarding-x', x + 'px');
  style.setProperty('--boarding-y', y + 'px');
  // Fill a little beyond the viewport, clearing the chamfered corners.
  style.setProperty('--boarding-scale', Math.max(W / width, H / height) * 1.38);
  portal.append(hall);
  cover.setAttribute('data-through', '');
  cue.setAttribute('data-through', '');
}

// Carry the first instruction through the pressure door. Some HUDs wait
// for the map before showing the place plaque. Until then use the
// walk's actual starting point (which could be a shared link).
export function firstStep(doc) {
  const cover = doc.getElementById('loading');
  const cue = cover?.querySelector('.boarding-step');
  if (!cue) return;
  cover.after(cue);
  const seen = new MutationObserver(enter);
  function enter() {
    const {arrival, ready} = doc.body.dataset;
    if (ready !== '1' && arrival !== '1') return;
    seen.disconnect();
    if (arrival === '1' || cover.hasAttribute('data-returning')) return;
    crossHatch(doc, cover, cue);
    cue.querySelector('b').textContent = doc.getElementById('where')?.textContent || '';
    cue.hidden = false;
  }
  seen.observe(doc.body, {attributes:true, attributeFilter:['data-ready','data-arrival']});
  enter();
}

// Each course lands at the measured share of a real checkpoint. Keep
// the keel-to-bridge order even when cached resources arrive together.
const deckStops = [
  5, 6, 8, 9, 16, 22, 26, 28, 40, 43,
  44, 48, 51, 59, 64, 70, 75, 83, 91, 100
];
// Only translate known steps for the visitor. Recovery and the retained
// client read the original text from #loading-text, including byte counts.
function travelWords(text) {
  if (text.startsWith('Loading prepared rooms…')) return 'Loading the decks';
  switch (text) {
    case 'Loading…': return 'Getting the ship ready';
    case 'Loading prepared finishes…': return 'Unpacking the interiors';
    case 'Placing prepared rooms…': return 'Fitting out the rooms';
    case 'Loading prepared collisions…': return 'Checking the walkways';
    case 'Preparing the walk · 1/4 · placing the ship…': return 'Setting up the decks';
    case 'Preparing the walk · 2/4 · placing activities…': return 'Setting up the games';
    case 'Preparing the walk · 3/4 · connecting transport and displays…': return 'Connecting the lifts';
    case 'Preparing the walk · 4/4 · setting nearby details…': return 'Placing the fittings';
    case 'Preparing first view…': return 'Opening the hatch';
    default: return '';
  }
}

// The retained client reports these two real milestones but no byte counts.
// Never invent a percentage. Its short version goes straight from the
// finished ship to the open hatch when the last status arrives.
function shortApproach(cover) {
  const line = cover.querySelector('#loading-text');
  if (!line) return;
  cover.setAttribute('data-short', '');
  const caption = cover.querySelector('#boarding-task');
  const finalStage = new MutationObserver(checkGate);
  function checkGate() {
    if (caption) caption.textContent = travelWords(line.textContent);
    const waiting = line.textContent === 'Ready when you are';
    if (!waiting && !line.textContent.startsWith('Preparing first view')) return;
    if (!cover.hasAttribute('data-returning')) cover.setAttribute('data-landing', '');
    cover.setAttribute('data-hatch', '');
    if (waiting) cover.setAttribute('data-at-gate', '');
    else {
      finalStage.disconnect();
      cover.removeAttribute('data-at-gate');
    }
  }
  finalStage.observe(line, {childList:true, characterData:true, subtree:true});
  checkGate();
}

export function drawSection(cover, fixed = false) {
  const rows = [...cover.querySelectorAll('.pass-vessel [data-floor]')];
  if (!rows.length) return;
  const number = cover.querySelector('.boarding-index b');
  const name = cover.querySelector('.boarding-index span');
  const flight = cover.querySelector('.boarding-track');
  const readout = cover.querySelector('.boarding-flight strong');
  let shown = 0, flown = -1;
  function mark() {
    const progress = fixed ? 100 : Number(cover.dataset.progress || 0);
    if (!Number.isFinite(progress) || progress <= flown || progress > 100) return;
    flown = progress;
    if (!fixed) {
      flight.style.setProperty('--pass-travel', progress + '%');
      readout.textContent = progress + '%';
      // Scene changes follow the same completed work, including
      // a cached visit which flies over several steps at once.
      if (progress >= 47 && !cover.hasAttribute('data-returning')) {
        const sight = progress < 64 ? 'lake' : 'helm';
        if (progress >= 83) {
          if (!cover.hasAttribute('data-landing')) cover.setAttribute('data-landing', '');
        } else if (cover.dataset.sight !== sight) {
          cover.setAttribute('data-sight', sight);
        }
      }
      if (progress >= 91 && !cover.hasAttribute('data-hatch')) {
        cover.setAttribute('data-hatch', '');
      }
    }
    if (shown >= rows.length || progress < deckStops[shown]) return;
    do rows[shown++].setAttribute('data-drawn', '');
    while (shown < rows.length && progress >= deckStops[shown]);
    if (!fixed) {
      number.textContent = 'Deck ' + String(shown).padStart(2, '0');
      name.textContent = rows[shown - 1].dataset.label;
    }
    if (shown === rows.length) observer?.disconnect();
  }
  const observer = fixed ? null : new MutationObserver(mark);
  observer?.observe(cover, {attributes: true, attributeFilter: ['data-progress']});
  if (!fixed) cover.setAttribute('data-section', '');
  else shortApproach(cover);
  mark();
}
