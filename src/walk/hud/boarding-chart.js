// The tear-off is local to this page. The live connection still belongs
// to the walk. Never mirror the connected identity or a Discord redirect.
export function issueTicket(doc) {
  const cover = doc.getElementById('loading');
  const stub = cover?.querySelector('.boarding-stub');
  if (!stub) return;
  doc.getElementById('who-guest')?.addEventListener('submit', () => {
    // When a tall form becomes its smaller receipt, the browser can
    // clamp scrollTop and bring a clipped drawing back into view.
    // Keep the book in place through a press at Ready.
    if (cover.dataset?.progress === '100' && cover.scrollHeight > cover.clientHeight) {
      const book = cover.querySelector('.boarding-book');
      book.style.minHeight = book.getBoundingClientRect().height + 'px';
    }
    const name = doc.getElementById('name-input');
    stub.querySelector('bdi').textContent = name.value.trim() || name.placeholder;
    stub.setAttribute('data-issued', '');
  }, {capture:true, passive:true});
}

// The pass is stationary paper with a cut through it. Grow the cut
// and the original metal rim together. The live walk stays at its real
// scale, including when the player moves or turns during entry.
function fitHatch(doc, cover, cue, entering = false) {
  const view = doc.defaultView;
  if (!view || !cover.hasAttribute('data-landing') || !cover.hasAttribute('data-hatch') ||
      view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hall = cover.querySelector('.boarding-hall');
  const portal = cover.querySelector('.boarding-passage');
  const book = cover.querySelector('.boarding-book');
  const scene = hall?.querySelector('.boarding-scene');
  const lip = hall?.querySelector('.boarding-lip');
  if (!scene || !lip || !portal || !book || !cover.animate || !hall.animate ||
      !view.requestAnimationFrame || !view.cancelAnimationFrame ||
      !view.CSS?.supports('mask-composite','exclude')) return;
  // Leave the drawing in the book while it can still scroll. At entry
  // the page is locked. We can cut around the actual visible drawing
  // even if a tip or the bottom of the receipt is below the fold.
  const tall = cover.scrollHeight > cover.clientHeight;
  if (!entering && (tall || cover.scrollWidth > cover.clientWidth)) return;
  // xMidYMid meet can leave a margin around the ink on short screens.
  const rect = hall.getBoundingClientRect();
  const frame = hall.viewBox.baseVal;
  const fit = Math.min(rect.width / frame.width, rect.height / frame.height);
  if (!(fit > 0 && Number.isFinite(fit))) return;
  const width = frame.width * fit, height = frame.height * fit;
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  const W = view.innerWidth, H = view.innerHeight;
  const left = x - width / 2, top = y - height / 2;
  if (left < 0 || top < 0 || left + width > cover.clientWidth || top + height > cover.clientHeight) return;
  const paper = book.getBoundingClientRect();
  const dx = W / 2 - x, dy = H / 2 - y;
  const scale = Math.max(W / width, H / height, 1) * 1.38;

  // The opening is a rectangle covered at its corners by the lip of
  // boarding-hall.svg. Cut the paper 17 units inside the 47-unit stroke.
  function cut(cx,cy,k) {
    cover.style.maskPosition = '0 0,' + (cx-429*k) + 'px ' + (cy-196*k) + 'px';
    cover.style.maskSize = '100% 100%,' + 858*k + 'px ' + 379*k + 'px';
  }
  cover.style.maskImage = 'linear-gradient(#000,#000),linear-gradient(#000,#000)';
  cover.style.maskRepeat = 'no-repeat';
  cover.style.maskComposite = 'exclude';
  // A classic scrollbar already took a gutter out of the book. Keep
  // that gutter when scrolling stops. An overlay (or hidden) scrollbar
  // took no space, so reserving a new gutter would shift the receipt.
  const keepGutter = tall && cover.offsetWidth > cover.clientWidth;
  if (keepGutter) cover.style.scrollbarGutter = 'stable';
  portal.style.setProperty('--boarding-x', left + 'px');
  portal.style.setProperty('--boarding-y', top + 'px');
  portal.style.setProperty('--boarding-width', width + 'px');
  portal.style.setProperty('--boarding-height', height + 'px');
  // Rasterise just the few paths of the pressure door at their final
  // size. The trees, printed signs and clock never need to grow. Keep
  // the original parts so an interrupted opening can return to the book.
  const home = hall.parentNode, pin = lip.nextSibling;
  const surround = hall.cloneNode(false);
  surround.style.setProperty('--boarding-x', (W - width*scale)/2 + 'px');
  surround.style.setProperty('--boarding-y', (H - height*scale)/2 + 'px');
  surround.style.setProperty('--boarding-width', width*scale + 'px');
  surround.style.setProperty('--boarding-height', height*scale + 'px');
  surround.style.transformOrigin = 'center';
  surround.append(lip);
  portal.append(hall,surround);
  cover.after(portal);
  cover.setAttribute('data-mounted', '');

  // Fade only the very last margin. No transform on the paper, even
  // while the aperture grows from a corner of a wide pass.
  const margin = Array.from({length:65}, (_,i) => {
    const t = i / 64, k = 1 + t*(scale-1);
    // When the rim overtakes the last edge of the book, a clipped
    // dog-ear can remain in the corner. Let just the outer margin
    // disappear into the ink behind it, never into the live picture.
    const X = x + dx*t - paper.x, Y = y + dy*t - paper.y;
    const edge = Math.max(
      Math.max(X, paper.width-X) - width*k/2,
      Math.max(Y, paper.height-Y) - height*k/2
    );
    const opacity = Math.min(1,Math.max(0,edge/54));
    return {offset:t, opacity};
  });
  const timing = {delay:740, duration:860, easing:'cubic-bezier(.44,.02,.2,1)', fill:'both'};
  const opening = book.animate(margin,timing);
  const animations = [
    opening,
    scene.animate({opacity:[1,0]}, {duration:timing.delay, easing:'steps(1,end)', fill:'both'})
  ];

  // A transform animation can run ahead of a clip on a busy frame.
  // Sample the ticket's eased time once and submit BOTH edges in the
  // same paint. When the main thread stops, the whole hatch holds.
  let entered = false, closed = false, next, last;
  function align(t) {
    if (t === last) return;
    last = t;
    const k = 1 + t*(scale-1);
    cut(x+dx*t, y+dy*t, fit*k);
    surround.style.transform = 'translate(' + dx*(t-1) + 'px,' + dy*(t-1) + 'px) scale(' + k/scale + ')';
  }
  function advance() {
    if (closed) return;
    const t = opening.effect.getComputedTiming().progress;
    if (t != null) align(t);
    if (t !== 1) next = view.requestAnimationFrame(advance);
  }
  surround.style.willChange = 'transform';
  align(0);
  function landed() {
    if (closed) return;
    closed = true;
    if (next != null) view.cancelAnimationFrame(next);
    doc.body.removeAttribute('data-crossing');
    cover.removeAttribute('data-through');
    cover.removeAttribute('data-mounted');
    for (const animation of animations) animation.cancel();
    cover.style.mask = '';
    if (keepGutter) cover.style.scrollbarGutter = '';
    hall.insertBefore(lip,pin);
    surround.remove();
    if (!entered) home?.append(hall);
    cover.append(portal);
  }
  opening.finished.then(landed,landed);
  // Pause at the first keyframe, with the drawing in the opening and
  // every part in its final layer. No running timeline while waiting.
  for (const animation of animations) animation.pause();
  return {
    open() {
      if (closed) return;
      entered = true;
      cover.setAttribute('data-through', '');
      doc.body.setAttribute('data-crossing', '');
      cue.setAttribute('data-through', '');
      for (const animation of animations) animation.play();
      next = view.requestAnimationFrame(advance);
    },
    cancel:landed
  };
}

// Let the lip settle, then use a layout notification to take the two
// measurements. Receiving a ticket or changing the size of the window
// can move the book. Never keep a cut measured at an old position.
function stageHatch(doc, cover, cue) {
  const view = doc.defaultView;
  let staged, resize, timer, watch;
  function release() {
    staged?.cancel();
    staged = null;
  }
  function check() {
    if (cover.hasAttribute('data-short') || cover.hasAttribute('data-failed') || cover.hasAttribute('data-returning')) {
      release();
      stop();
    } else if (cover.hasAttribute('data-hatch') && !timer && !resize) {
      timer = view.setTimeout(() => {
        resize = new view.ResizeObserver(() => {
          release();
          staged = fitHatch(doc,cover,cue);
        });
        resize.observe(cover);
        resize.observe(cover.querySelector('.boarding-book'));
      },400);
    }
  }
  function stop() {
    watch?.disconnect();
    resize?.disconnect();
    if (timer) view.clearTimeout(timer);
  }
  if (view?.ResizeObserver && !cover.hasAttribute('data-short')) {
    watch = new MutationObserver(check);
    watch.observe(cover, {attributes:true, attributeFilter:['data-hatch','data-short','data-failed','data-returning']});
    check();
  }
  return function finish(open) {
    stop();
    if (!open || view?.matchMedia('(prefers-reduced-motion: reduce)').matches) release();
    else (staged || fitHatch(doc,cover,cue,true))?.open();
  };
}

// The retained phone shows a different entrance. Keep the cutaway
// until the seal lands, then lift the entire ticket in one short fade.
function boardPhone(doc, cover, cue) {
  if (!cover.animate || doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cover.setAttribute('data-through', '');
  doc.body.setAttribute('data-crossing', '');
  cue.setAttribute('data-through', 'phone');
  // Give the hall half a second in the clear before the tour and the
  // controls appear. Cancelling the fade releases both immediately.
  const fade = cover.animate({opacity:[1,0]}, {delay:510, duration:250, endDelay:500, fill:'both'});
  function clear() {
    doc.body.removeAttribute('data-crossing');
    cover.removeAttribute('data-through');
    fade.cancel();
  }
  fade.finished.then(clear,clear);
}

// Carry the first instruction through the pressure door. Some HUDs wait
// for the map before showing the place plaque. Until then use the
// walk's actual starting point (which could be a shared link).
export function firstStep(doc) {
  const cover = doc.getElementById('loading');
  const cue = cover?.querySelector('.boarding-step');
  if (!cue) return;
  cover.after(cue);
  const phone = !!doc.defaultView?.LEO_WALK_PHONE;
  if (phone) cover.setAttribute('data-handset','');
  const finish = phone ? open => { if (open) boardPhone(doc,cover,cue); } : stageHatch(doc,cover,cue);
  const seen = new MutationObserver(enter);
  function enter() {
    const {arrival, ready} = doc.body.dataset;
    if (ready !== '1' && arrival !== '1') return;
    seen.disconnect();
    if (arrival === '1') return finish(false);
    if (cover.hasAttribute('data-returning')) {
      finish(false);
      // On a handset the invitation sits over the hall. Give the
      // arrival one clear beat without delaying the stick or the map.
      // Start once at entry so reopening the tour is immediate.
      if (phone && !doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const invitation = doc.getElementById('arrival-tour');
        if (invitation) {
          invitation.style.visibility = 'hidden';
          doc.defaultView.setTimeout(() => { invitation.style.visibility = ''; }, 360);
        }
      }
      return;
    }
    const caption = cover.querySelector('#boarding-task');
    if (caption && cover.hasAttribute('data-short')) {
      caption.textContent = 'Welcome aboard';
      cover.setAttribute('data-at-gate','');
    }
    finish(true);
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

// The short client reports two milestones but no byte counts. Show the
// completed ship at the second stop. Only desktop has the illustrated
// hall that matches the live view through its opening.
function shortApproach(cover) {
  const line = cover.querySelector('#loading-text');
  if (!line) return;
  cover.setAttribute('data-short', '');
  const caption = cover.querySelector('#boarding-task');
  const finalStage = new MutationObserver(checkGate);
  function checkGate() {
    if (cover.hasAttribute('data-through')) {
      finalStage.disconnect();
      return;
    }
    if (caption) caption.textContent = travelWords(line.textContent);
    const waiting = line.textContent === 'Ready when you are';
    if (!waiting && !line.textContent.startsWith('Preparing first view')) return;
    if (!cover.hasAttribute('data-returning') && !cover.hasAttribute('data-handset')) cover.setAttribute('data-landing', '');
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
