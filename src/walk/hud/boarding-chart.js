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

// Carry the first instruction over the opening doors. Some HUDs wait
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
    cue.querySelector('b').textContent = doc.getElementById('where')?.textContent || '';
    cue.hidden = false;
  }
  seen.observe(doc.body, {attributes:true, attributeFilter:['data-ready','data-arrival']});
  enter();
}

// Each course lands at a real checkpoint. Equal 5% intervals used to
// skip names (placing the ship goes from 28 to 35) and leave one name
// up through all of the picture uploads. A cached load can cross
// multiple stops together. Never queue reveals that could delay entry.
const deckStops = [
  5, 10, 16, 19, 20, 28, 35, 39, 49, 52,
  55, 61, 66, 75, 83, 84, 85, 87, 90, 100
];
// The retained client reports these two real milestones but no byte counts.
// Never invent a percentage. Its short version goes straight from the
// finished ship to the open hatch when the last status arrives.
function shortApproach(cover) {
  const line = cover.querySelector('#loading-text');
  if (!line) return;
  const finalStage = new MutationObserver(checkGate);
  function checkGate() {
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
  const flight = cover.querySelector('.boarding-transit');
  const readout = cover.querySelector('.boarding-pilot strong');
  let shown = 0, flown = -1;
  function mark() {
    const progress = fixed ? 100 : Number(cover.dataset.progress || 0);
    if (!Number.isFinite(progress) || progress <= flown || progress > 100) return;
    flown = progress;
    if (!fixed) {
      flight.style.setProperty('--pass-travel', -progress + '%');
      readout.textContent = progress + '%';
      // The hall is the next chapter. Keep one ship in the document so
      // that no painted rows disappear during the move.
      if (progress >= 61 && !cover.hasAttribute('data-returning') && !cover.hasAttribute('data-landing')) {
        cover.setAttribute('data-landing', '');
        // The hall now carries its own place label. Keep the ship's
        // name in view, without overwriting a live boarding status.
        const hall = cover.querySelector('#boarding-hall');
        const destination = cover.querySelector('.boarding-kicker b');
        if (hall && !cover.hasAttribute('data-boarding')) hall.textContent = 'Mars Cats Voyage';
        if (destination) destination.textContent = 'LEO';
      }
      if (progress >= 89 && !cover.hasAttribute('data-hatch')) {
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
