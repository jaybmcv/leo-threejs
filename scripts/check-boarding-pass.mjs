// Page-only check of the interface shared with the retained phone walk.
// Run from the checkout root with node scripts/check-boarding-pass.mjs.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {withWalkHud} from './walk-hud-assets.mjs';
import {DECKS} from '../src/plan/layout-inputs-v1.js';
import {drawSection, issueTicket, firstStep} from '../src/walk/hud/boarding-chart.js';

import {offerBoarding} from '../src/walk/hud/boarding-entry.js';
import {boardingProgress,completedShare,walksHallFirst} from '../src/v2/boarding-progress.js';

// A printed name is a text node, never a second copy of the form or an
// HTML fragment. Listening for the guest's choice cannot cancel it.
const form = new EventTarget(), label = {};
const name = {value:'  <b>One</b>  ', placeholder:'Voyager'};
const stub = {querySelector: () => label, setAttribute() {}};
const receipt = {style:{},getBoundingClientRect:() => ({height:384})};
const controls = {'who-guest':form, 'name-input':name, loading:{
  dataset:{},scrollHeight:384,clientHeight:360,
  querySelector:k=>k==='.boarding-book'?receipt:stub
}};
issueTicket({getElementById:id=>controls[id]});
assert.ok(form.dispatchEvent(new Event('submit',{cancelable:true})));
assert.equal(label.textContent, '<b>One</b>');
assert.equal(receipt.style.minHeight,undefined,'an early choice must still let the booklet resize');
controls.loading.dataset.progress='100';
name.value=' ';
assert.ok(form.dispatchEvent(new Event('submit',{cancelable:true})));
assert.equal(label.textContent, 'Voyager');
assert.equal(receipt.style.minHeight,'384px','a shorter receipt cannot reset scrollTop at entry');

// The first strides belong to the room that actually loaded. The old
// early hall, opt-in and returning paths already have their own prompts.
for (const mode of ['visit','arrival','return']) {
  const place = {textContent:'Deck 16 · Voyage library'}, label = {};
  const cue = {hidden:true, querySelector:() => label};
  const cover = {
    querySelector:() => cue, after:child => assert.equal(child, cue),
    hasAttribute:key => key === 'data-returning' && mode === 'return'
  };
  const body = {dataset:{}};
  let onChange, closed = false;
  globalThis.MutationObserver = class {
    constructor(fn) { onChange = fn; }
    observe(target) { assert.equal(target, body); }
    disconnect() { closed = true; }
  };
  firstStep({body, getElementById:id => ({loading:cover, where:place})[id]});
  assert.ok(cue.hidden && !closed);
  body.dataset[mode === 'arrival' ? 'arrival' : 'ready'] = '1';
  onChange();
  assert.ok(closed);
  assert.equal(cue.hidden, mode !== 'visit');
  if (!cue.hidden) assert.equal(label.textContent, place.textContent);
  delete globalThis.MutationObserver;
}

// The visible opening is bounded by a 47-unit stroke. The four sides of
// the reveal must sit under it. The chamfers hide the remaining corners.
const art = await readFile('src/walk/hud/boarding-hall.svg', 'utf8');
const lipPath = art.match(/<path d="([^"]+)" stroke="var\(--ink\)" stroke-width="47"/)[1];
const points = lipPath.match(/\d+/g).map(Number);
const [left,top,right,bottom] = [points[0],points[3],points[5],points[9]];
const outer = (await readFile('src/walk/hud/boarding.css','utf8'))
  .match(/\.boarding-passage \.boarding-hall\s*\{[^}]*clip-path:polygon\(([^)]+)\)/)[1]
  .split(',').map(pair=>pair.split(' ').map((p,i)=>parseFloat(p)*(i?458:920)/100));
const safe = [left+17,top+17,right-17,bottom-17];
assert.equal(outer.length,8);
for(const x of [safe[0],safe[2]])for(const y of [safe[1],safe[3]]){
  for(const [i,[u,v]] of outer.entries()){
    const [a,b] = outer[(i+1)%outer.length];
    assert.ok(((a-u)*(y-v)-(b-v)*(x-u))/Math.hypot(a-u,b-v)>5,'corner must stay under the chamfer');
  }
}

// The paper stays put and the frame uncovers live pixels. Exercise both
// normal completion and cancellation. Neither can leave the HUD masked.
for (const mode of ['enter', 'cancel', 'reduced', 'return', 'offscreen', 'empty', 'unsupported', 'noCut', 'noFrames', 'primed', 'resized', 'changeMotion', 'failed',
  'shortWindow', 'classicBar', 'wideBook', 'shrink', 'refit', 'clipped', 'low', 'right', 'left']) {
  const through = new Set(), props = new Map(), label = {}, shots = [];
  const short = mode === 'shortWindow' || mode === 'classicBar';
  const width = short ? 920 : 844, height = short ? 360 : 390;
  const content = mode === 'classicBar' ? width-15 : width;
  let reads = 0, opening, finish, metalWindow, repaint, progress;
  const pin = {};
  const lip = {nextSibling:pin};
  const surround = {
    animate,style:{setProperty(k,v){this[k]=v;}},
    append(node){assert.equal(node,lip);metalWindow=node;},
    remove(){assert.equal(metalWindow,undefined);}
  };
  function animate(frames,timing) {
    const item = {
      frames, timing,
      effect:{getComputedTiming:()=>({progress})},
      finished:{then(ok,fail) {finish = mode === 'cancel' ? fail : ok;}},
      pause() {this.paused = true;},
      play() {this.running = true;},
      cancel() {this.stopped = true;}
    };
    shots.push(item);
    return item;
  }
  const hall = {
    animate, style:{},
    parentNode:{append(node) {assert.equal(node,hall);opening=undefined;}},
    cloneNode(deep){assert.equal(deep,false); return surround;},
    insertBefore(node,before){assert.equal(node,lip);assert.equal(before,pin);metalWindow=undefined;},
    querySelector:k => k === '.boarding-lip' ? lip : k === '.boarding-scene' && {animate},
    viewBox:{baseVal:{width:920,height:458}},
    getBoundingClientRect() {
      reads++;
      const x = mode === 'right' ? 372 : mode === 'left' ? -14 : 11;
      const y = mode === 'offscreen' ? -320 : mode === 'clipped' ? -1 : mode === 'low' ? 162 : 10;
      return {x, y, width:486, height:mode === 'empty' ? 0 : 229};
    }
  };
  const book = {animate, style:{}, getBoundingClientRect:() => ({x:8,y:5,width:828,height:380})};
  const portal = {
    style:{setProperty:(k,v) => props.set(k,v)},
    append(node,frame) { assert.equal(node,hall); assert.equal(frame,surround); assert.equal(opening,undefined); opening = node; }
  };
  const cue = {hidden:true, querySelector:() => label, setAttribute:k => through.add('cue-' + k)};
  const flags = {setAttribute:k => through.add(k), removeAttribute:k => through.delete(k)};
  const cover = {
    ...flags, style:{}, animate:mode === 'unsupported' ? null : animate,
    offsetWidth:width, clientWidth:content, scrollWidth:['wideBook','right','left'].includes(mode)?902:content,
    clientHeight:height, scrollHeight:short?384:['clipped','low'].includes(mode)?469:height,
    querySelector:k => ({'.boarding-passage':portal,'.boarding-book':book,'.boarding-hall':hall,'.boarding-step':cue})[k],
    hasAttribute:k => k==='data-returning' ? mode==='return' : k==='data-failed' ? failed : ['data-hatch','data-landing'].includes(k),
    after(node) {assert.ok(node === cue || node === portal);},
    append(node) {assert.equal(node,portal);}
  };
  const early = ['primed','resized','changeMotion','failed','shrink','refit'].includes(mode);
  let resize, ticket, start, latch, watches = 0, reduced = mode === 'reduced', failed = false;
  const body = {...flags,dataset:{ready:early?'0':'1'}};
  globalThis.MutationObserver = class {
    constructor(fn) { this.fn = fn; }
    observe(node) { if(node===body) start=this.fn; else latch=this.fn; }
    disconnect() {}
  };
  const browser = early ? {
    setTimeout(fn) {ticket=fn;return 1;},
    clearTimeout(){ticket=null;},
    ResizeObserver:class {
      constructor(fn){resize=fn;}
      observe(node){assert.ok(node===cover||node===book);watches++;}
      disconnect(){watches=0;}
    }
  } : {};
  firstStep({
    body,
    defaultView:{
      ...browser, innerWidth:width, innerHeight:height,
      CSS:{supports:()=>mode!=='noCut'}, matchMedia:() => ({matches:reduced}),
      requestAnimationFrame:mode === 'noFrames' ? null : fn => {
        assert.equal(repaint,undefined);
        repaint=fn;
        return 0;
      },
      cancelAnimationFrame(id){assert.equal(id,0);repaint=undefined;}
    },
    getElementById:k => k === 'loading' ? cover : null
  });
  if(early){
    assert.equal(reads,0,'no layout during the progress notification');
    ticket();assert.equal(watches,2);resize();
    assert.deepEqual([...through],['data-mounted']);
    assert.ok(cue.hidden);
    assert.equal(reads,1);
    assert.equal(shots.length,2);
    assert.equal(repaint,undefined,'a staged hatch runs no frame loop');
    assert.ok(shots.every(a=>a.paused&&!a.running));
    if(mode==='resized'){
      resize();
      assert.equal(reads,2);assert.ok(shots.splice(0,2).every(a=>a.stopped));
    }
    if(mode==='shrink'||mode==='refit'){
      cover.scrollHeight+=224;
      resize();
      assert.equal(through.size,0,'the drawing is no longer fixed');
      assert.equal(opening,undefined,'it is back in the book');
      assert.equal(cover.style.mask,'');
      assert.ok(shots.splice(0,2).every(a=>a.stopped));
      if(mode==='refit'){
        cover.clientHeight=cover.scrollHeight;
        resize();
        assert.equal(opening,hall);
      }
    }
    if(mode==='failed'){failed=true;latch();}
    if(mode==='changeMotion')reduced=true;
    if(!failed){body.dataset.ready='1';start();}
    assert.equal(watches,0);
    assert.equal(reads,['resized','refit','shrink'].includes(mode)?2:1,'take a new measurement only after the old one was released');
    if(reduced||failed){
      assert.equal(through.size,0);assert.equal(opening,undefined);
      assert.ok(shots.every(a=>a.stopped&&!a.running));
      assert.equal(cover.style.mask,'');
      delete globalThis.MutationObserver;
      continue;
    }
  }
  delete globalThis.MutationObserver;
  if(!early)assert.equal(reads, ['return','reduced','unsupported','noCut','noFrames'].includes(mode) ? 0 : 1);
  if (!early&&!['enter','cancel','shortWindow','classicBar','wideBook'].includes(mode)) {
    assert.equal(opening,undefined);
    assert.equal(through.size,0);
    assert.equal(shots.length,0);
    continue;
  }
  assert.equal(opening,hall);
  assert.deepEqual([...through],['data-mounted','data-through','data-crossing','cue-data-through']);
  assert.ok(shots.every(a=>a.paused && a.running));
  assert.equal(cover.style.scrollbarGutter, mode === 'classicBar' ? 'stable' : undefined);
  assert.equal(metalWindow,lip);
  assert.equal(surround.style.transformOrigin,'center');
  assert.deepEqual(['x','y','width','height'].map(k => props.get('--boarding-' + k)),
    ['24px','10px','460px','229px']);
  assert.equal(cover.style.maskComposite,'exclude');
  assert.equal(cover.style.maskRepeat,'no-repeat');
  const [sheet,drawing] = shots;
  assert.equal(shots.length,2);
  // Neither edge can be a separately running compositor animation.
  assert.deepEqual(drawing.frames.opacity,[1,0]);
  assert.equal(drawing.timing.duration,sheet.timing.delay);
  assert.equal(drawing.timing.easing,'steps(1,end)');
  assert.ok(sheet.timing.delay >= 740 && sheet.timing.duration <= 1000);
  const scale = 1 / +surround.style.transform.match(/scale\((.+)\)/)[1];
  const cx0 = width/2, cy0 = height/2;
  const initialX = 254, initialY = 124.5;
  const prop = name => parseFloat(surround.style['--boarding-' + name]);
  assert.ok(Math.abs(prop('width')-460*scale)<.01);
  assert.ok(Math.abs(prop('height')-229*scale)<.01);
  assert.ok(Math.abs(prop('x')+230*scale-cx0)<.01);
  assert.ok(Math.abs(prop('y')+114.5*scale-cy0)<.01);
  assert.ok(scale*460>width && scale*229>height);
  const cut = () => {
    const pair = s => s.split(',')[1].split(' ').map(parseFloat);
    const [x,y] = pair(cover.style.maskPosition), [w,h] = pair(cover.style.maskSize);
    return [x,y,x+w,y+h];
  };
  assert.deepEqual(cut(),safe.map((u,i)=>(i%2?10:24)+u/2));
  const frames = sheet.frames;
  assert.ok(frames.every(f => !('transform' in f)));
  assert.equal(frames[0].opacity,1);
  assert.equal(frames.at(-1).opacity,0);
  assert.ok(frames.some(f=>f.opacity>0 && f.opacity<1),'the last margin retires gradually');
  assert.ok(frames.every((b,i)=>i===0 || (b.offset>frames[i-1].offset &&
    b.offset<=1 && b.opacity<=frames[i-1].opacity)), 'no piece of the ticket comes back');
  // First paint, dropped frames and the final exposed edge. Cancelling
  // partway through leaves no callback that can mask the view again.
  const steps = [null,0,.004,.15,.27,.69,.69,.95,1];
  if (mode === 'cancel') steps.length = 5;
  for (progress of steps) {
    const paint=repaint;
    repaint=undefined;
    paint();
    const path = cut();
    const t = progress ?? 0;
    const [,tx,ty,r] = surround.style.transform.match(/^translate\(([^,]+)px,([^)]+)px\) scale\((.+)\)$/);
    const k = +r*scale;
    const x = cx0+Number(tx), y = cy0+Number(ty);
    assert.ok(Math.abs(x-(initialX+t*(cx0-initialX)))<1e-6);
    assert.ok(Math.abs(y-(initialY+t*(cy0-initialY)))<1e-6);
    assert.ok(Math.abs(k-(1+t*(scale-1)))<1e-6);
    for(const [j,u] of safe.entries()){
      const expected = j%2 ? y+(u-229)*k/2 : x+(u-460)*k/2;
      assert.ok(Math.abs(path[j]-expected)<1e-6);
    }
  }
  assert.equal(!!repaint,mode === 'cancel');
  finish();
  assert.equal(repaint,undefined);
  assert.ok(!cover.style.scrollbarGutter);
  assert.equal(metalWindow,undefined);
  assert.ok(shots.every(a=>a.stopped));
  assert.equal(cover.style.mask,'');
  assert.deepEqual([...through],['cue-data-through']);
}

// Never open a window onto a different entrance in the retained client.
// The live camera and the motion preference belong to the visitor.
for (const mode of ['first','cancel','reduced','return','return-reduced','return-no-guide','noAPI']) {
  const returning = mode.startsWith('return');
  const invitation = {style:{visibility:''}, hidden:true};
  let showGuide;
  const flags = new Set(['data-short']), caption = {}, cue = {
    querySelector:() => ({}),setAttribute(k,v){this.pass=v;}
  };
  if (returning) flags.add('data-returning');
  const attrs = {
    setAttribute:k => flags.add(k),removeAttribute:k => flags.delete(k),hasAttribute:k => flags.has(k)
  };
  let end, stopped=false;
  const cover = {
    ...attrs, after(child){assert.equal(child,cue);},
    querySelector:k => ({'.boarding-step':cue,'#boarding-task':caption})[k],
    animate:mode==='noAPI'?null:(frames,timing)=>{
      assert.deepEqual(frames,{opacity:[1,0]});
      assert.deepEqual(timing,{delay:510, duration:250, endDelay:500, fill:'both'});
      return {finished:{then(ok,cancel){end=mode==='cancel'?cancel:ok;}},cancel(){stopped=true;}};
    }
  };
  globalThis.MutationObserver=class {observe(){} disconnect(){}};
  firstStep({
    body:{...attrs,dataset:{ready:'1'}},
    defaultView:{
      LEO_WALK_PHONE:true,matchMedia:()=>({matches:mode.endsWith('reduced')}),
      setTimeout(f,ms){ assert.equal(ms,360); showGuide=f; }
    },
    getElementById:id=>id==='loading'?cover:id==='arrival-tour' && mode!=='return-no-guide'?invitation:null
  });
  delete globalThis.MutationObserver;
  assert.ok(flags.has('data-handset'));
  if (mode==='return') {
    assert.equal(invitation.style.visibility,'hidden');
    assert.equal(invitation.hidden,true);
    invitation.hidden=false; // The guide opens the offer on its own HUD tick.
    showGuide();
    assert.equal(invitation.hidden,false);
  } else assert.equal(showGuide,undefined);
  assert.equal(invitation.style.visibility,'');
  if (!returning) {
    assert.equal(caption.textContent,'Welcome aboard');
    assert.ok(flags.has('data-at-gate'),'a tick replaces the spinner');
  }
  if (['first','cancel'].includes(mode)) {
    assert.equal(cue.pass,'phone');
    assert.ok(flags.has('data-crossing'));
    end();
    assert.ok(stopped);
  } else assert.equal(end,undefined);
  assert.ok(!flags.has('data-through')&&!flags.has('data-crossing'));
}

// Before the walk module can run, the published HUD may take a single
// guest choice. The very same elements transfer to the walk afterwards.
function formVisit({ search = '', hash = '', kept = {}, phone = false, warning = false, bound = false } = {}) {
  const nodes = {};
  function get(id) {
    if (!nodes[id]) nodes[id] = Object.assign(new EventTarget(), {
      hidden: true, value: '', dataset: {}, blur() {},
      hasAttribute: key => bound && key === 'data-form-bound'
    });
    return nodes[id];
  }
  get('memory').hidden = !warning;
  offerBoarding({
    LEO_PUBLIC_ASSETS: {'walk-prepared': {}}, LEO_WALK_PHONE: phone,
    location: {search, hash}, localStorage: {getItem: key => kept[key]},
    matchMedia: () => ({matches: false})
  }, {getElementById: get});
  return get;
}
for (const skip of [{search:'?invite=xyz'}, {search:'?arrival=1'}, {phone:true}, {warning:true}, {bound:true},
  {hash:'#leo-pass-error=cancelled'}, {hash:'#leo-pass=held'}, {kept:{'leo-pass':'stored'}},
  {kept:{'leo-feedback-invite':'earlier'}}]) {
  assert.ok(formVisit(skip)('who').hidden, JSON.stringify(skip));
}
for (const choice of ['guest', 'login', undefined]) {
  const get = formVisit({kept:{'leo-live-name':'Saved'}});
  assert.equal(get('who').hidden, false);
  assert.equal(get('name-input').value, 'Saved');
  get('name-input').value = 'Here';
  const press = () => get('who-guest').dispatchEvent(new Event('submit',{cancelable:true}));
  if (choice === 'login') get('who-later').dispatchEvent(new Event('click'));
  if (choice) assert.equal(press(), false);
  assert.equal(get('loading').takeBoardingChoice(), choice);
  assert.equal(get('loading').takeBoardingChoice, undefined);
  assert.equal(press(), true, 'only the walk can submit now');
  assert.equal(get('name-input').value, 'Here');
  assert.equal(get('who').hidden, !!choice);
}

// Only the public walk changes its default. Otherside keeps the fast
// hall except where its caller has explicitly switched it off.
for (const [value,publicHall,embedHall] of [[null,false,true],['0',false,false],['1',true,true],['',false,true]]) {
  assert.equal(walksHallFirst(false,value),publicHall);
  assert.equal(walksHallFirst(true,value),embedHall);
}
// Inspect all possible raw checkpoints, including any late download or
// skipped sub-step. The only full readout is the true entry checkpoint.
const shares=Array.from({length:101},(_,i)=>completedShare(i));
assert.ok(shares.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=100&&(!i||n>=shares[i-1])));
assert.deepEqual(shares.map((v,i)=>v===100?i:-1).filter(i=>i>=0),[100]);
assert.deepEqual([0,20,39,49,66,83,84,87,90,99].map(completedShare),[0,16,28,40,51,64,70,83,91,96]);
for(const pressed of [true,false]){
  const nodes = {loading:{dataset:{},hasAttribute:()=>false},'loading-text':{
    replaceChildren(amount,words){
      assert.equal(amount.className,'boarding-measure');
      this.textContent=amount.textContent+words;
    }
  },'boarding-hall':{textContent:'Arrival hall'}};
  const pass = boardingProgress({getElementById:id=>nodes[id],createElement:()=>({})},1000);
  pass.mark(0,'Downloading the ship');
  pass.received('part',500);
  pass.received('part',500);
  assert.equal(nodes.loading.dataset.progress,'6','a retry cannot advance the ship');
  if(pressed)pass.accept();
  pass.prepared('Placing prepared rooms…');
  pass.received('late',500);
  pass.mark(8,'Older message');
  assert.equal(nodes.loading.dataset.progress,'8','out of order downloads cannot rewind the pass');
  pass.finish();
  assert.equal(nodes.loading.dataset.progress,'100');
  assert.equal(nodes['loading-text'].textContent,pressed?'100% · Welcome aboard':'100% · Ready when you are');
  assert.equal(Object.hasOwn(nodes.loading.dataset,'boarding'),pressed);
  pass.accept();
  assert.equal(nodes['boarding-hall'].textContent,'Arrival hall');
  assert.equal(nodes['loading-text'].textContent,'100% · Welcome aboard');
}
const raw = await readFile('src/walk/walk.html', 'utf8');
const sheet = html => {
  const p = html.indexOf('<div id="loading-text"');
  const q = html.indexOf('</form></div>', p);
  assert.ok(p > 0 && q > p, 'complete loading controls');
  return html.slice(p, q + '</form></div>'.length);
};
const out = await mkdtemp(path.join(tmpdir(), 'leo-boarding-'));
try {
  const page = await withWalkHud(raw, out, false);
  assert.equal(sheet(page), sheet(raw), 'keep the guest, invite, login, failure and memory controls intact');
  const hooks = ['loading', 'loading-text', 'loading-fail', 'loading-reload', 'loading-slow', 'memory',
    'memory-try', 'memory-tour', 'phone-walk-note', 'who', 'who-ask', 'who-note', 'who-connect',
    'who-connected', 'who-forget', 'who-guest', 'who-later', 'who-skip', 'who-board', 'name-input'];
  for (const id of hooks) assert.equal(page.split('id="' + id + '"').length, 2, 'one ' + id);
  assert.ok(page.includes('class="boarding-sky"'));
  assert.match(page, /class="boarding-room boarding-atrium"/);
  assert.match(page, /class="boarding-room boarding-bridge"/);
  const chart = [...page.matchAll(/<g data-floor="(\d+)" data-label="([^"]+)">/g)];
  assert.deepEqual(chart.map(([, number, name]) => [+number, name.replaceAll('&amp;', '&')]),
    DECKS.map((deck, i) => [i + 1, deck.name]), 'section in keel-to-bridge order');
  const rows = chart.map(([, , label]) => ({
    dataset: {label}, setAttribute(name) { assert.equal(name, 'data-drawn'); this.done = true; }
  }));
  const counter = {}, legend = {}, readout = {}, target = {};
  const transit = {style:{setProperty:(key, value) => { target[key] = value; }}};
  const cover = {
    dataset: {}, hasAttribute(key) { return Object.hasOwn(this.dataset, key); },
    setAttribute(key, value) { this.dataset[key] = value; },
    querySelectorAll: () => rows,
    querySelector: selector => ({
      '.boarding-track': transit, '.boarding-flight strong': readout,
      '.boarding-index b': counter, '.boarding-index span': legend
    })[selector]
  };
  let tick, finished = false;
  globalThis.MutationObserver = class {
    constructor(update) { tick = update; }
    observe(_, options) { assert.ok(options.attributeFilter.includes('data-progress')); }
    disconnect() { finished = true; }
  };
  drawSection(cover);
  assert.ok(!rows.some(row => row.done), 'start hollow');
  let high = 0;
  for (const [progress, count] of [[5,1], [22,6], [16,6], [26,7], [28,8], [48,12], [64,15], [79,17], [83,18], [90,18], [91,19], [96,19], [100,20]]) {
    cover.dataset.progress = String(progress);
    tick();
    high = Math.max(progress, high);
    assert.equal(readout.textContent, high + '%');
    assert.equal(cover.dataset['data-sight'], high >= 64 ? 'helm' : high >= 47 ? 'lake' : undefined);
    assert.equal(cover.hasAttribute('data-landing'), high >= 83);
    assert.equal(cover.hasAttribute('data-hatch'), high >= 91);
    assert.equal(target['--pass-travel'], high + '%');
    assert.equal(rows.filter(row => row.done).length, count);
    assert.equal(legend.textContent, rows[count - 1].dataset.label);
    assert.equal(finished, count === 20);
  }
  const status = {textContent:'Fitting the walls'};
  const caption = {};
  const retained = {
    ...cover, dataset:{}, querySelector: sel => sel === '#loading-text' ? status : sel === '#boarding-task' ? caption : cover.querySelector(sel),
    removeAttribute(key) { delete this.dataset[key]; }
  };
  finished = false;
  globalThis.MutationObserver = class {
    constructor(update) { tick = update; }
    observe(el) { assert.equal(el, status); }
    disconnect() { finished = true; }
  };
  rows.forEach(row => { row.done = false; });
  retained.setAttribute('data-handset', '');
  drawSection(retained, true);
  assert.ok(!retained.hasAttribute('data-hatch') && !retained.hasAttribute('data-progress'));
  assert.ok(retained.hasAttribute('data-short'));
  assert.equal(caption.textContent, '', 'unknown messages stay visible');
  for (const [raw, words] of [
    ['Loading prepared collisions…', 'Checking the walkways'],
    ['Preparing the walk · 4/4 · setting nearby details…', 'Placing the fittings'],
    ['A connection failed', '']
  ]) {
    status.textContent = raw;
    tick();
    assert.equal(caption.textContent, words);
    assert.equal(status.textContent, raw);
  }
  status.textContent = 'Ready when you are';
  tick();
  assert.ok(retained.hasAttribute('data-at-gate') && retained.hasAttribute('data-hatch'));
  assert.ok(!retained.hasAttribute('data-landing'),'the phone keeps the ship cutaway at Ready');
  status.textContent = 'Preparing first view…';
  tick();
  assert.ok(finished && !retained.hasAttribute('data-at-gate'));
  assert.equal(caption.textContent, 'Opening the hatch');
  assert.equal(status.textContent, 'Preparing first view…');
  assert.ok(!retained.hasAttribute('data-landing'));
  retained.setAttribute('data-at-gate','');
  retained.setAttribute('data-through','');
  caption.textContent = 'Welcome aboard';
  tick();
  assert.ok(retained.hasAttribute('data-at-gate'),'late status cannot revive the spinner');
  assert.equal(caption.textContent,'Welcome aboard');
  assert.ok(!retained.hasAttribute('data-progress'));
  delete globalThis.MutationObserver;
  assert.ok(rows.every(row => row.done), 'client without numeric progress gets a complete section');
  const start = raw.lastIndexOf('window.LEO_WALK_BOOT');
  assert.ok(start >= 0 && page.endsWith(raw.slice(start)), 'unchanged startup and recovery code');

  // Frame previews rebuild the standalone HUD from a previously published page.
  const published = page.replace(/<link rel="stylesheet" href="walk-hud\.[a-f0-9]+\.css"><script type="module" src="walk-hud\.[a-f0-9]+\.js"><\/script>/, '');
  assert.ok(await withWalkHud(published, out, false) === page, 'one cover after a page rebuild');
  const script = html => readFile(path.join(out, html.match(/src="(walk-hud\.[a-f0-9]+\.js)"/)[1]), 'utf8');
  assert.doesNotMatch(await script(page), /offerBoarding/);
  const live = await script(await withWalkHud(raw, out, true));
  // Count the expanded pass, including its controls, all illustrations
  // and the real deck names. Gzip each download separately. Include the
  // whole progress reader, even though it ships minified in the walk.
  const coverAt = page.indexOf('<div id="loading">');
  const endAt = page.indexOf('<!-- end boarding -->');
  const stamp = live.match(/<img class="at-stamp at-arrival" alt="" fetchpriority="low" src="(walk-hud-arrival-stamp\.[a-f0-9]{10}\.webp)"/)?.[1];
  assert.ok(stamp);
  assert.deepEqual(await readFile(path.join(out,stamp)),await readFile('src/walk/hud/arrival-stamp.webp'));
  const editions = (await readFile('src/walk/hud/editions.js', 'utf8')).replace('arrival-stamp.webp',stamp);
  assert.ok(coverAt > 0 && endAt > coverAt && live.endsWith(editions));
  const styleName = page.match(/href="(walk-hud\.[a-f0-9]+\.css)"/)[1];
  const style = await readFile(path.join(out, styleName), 'utf8');
  assert.ok(!style.includes('arrival-stamp'),'the first frame should not request a second image');
  assert.ok(style.includes('.boarding-step[data-through="phone"] {animation-delay:1.26s}'));
  for (const [, token] of page.slice(coverAt, endAt).matchAll(/var\((--leo-[a-zA-Z]+)\)/g)) {
    assert.ok(style.includes(token + ':'), 'publish the plate colour ' + token);
  }
  const booking = [
    page.slice(coverAt, endAt),
    await readFile('src/walk/hud/boarding.css'),
    live.slice(0, -editions.length),
    await readFile('src/v2/boarding-progress.js')
  ];
  const bytes = booking.reduce((sum, part) => sum + gzipSync(part).length, 0);
  assert.ok(bytes < 60000, bytes + ' bytes of compressed boarding screen');
  console.log('PASS boarding screen and progress, ' + bytes + ' bytes gzipped');

  assert.match(live, /offerBoarding\(window, document\)/);
  const art = live.match(/LEO_LIFT_PAINTER="(walk-hud-mars\.[a-f0-9]{10}\.js)"/)?.[1];
  assert.ok(art);
  const worker = await readFile(path.join(out, art), 'utf8');
  assert.doesNotThrow(() => new Function(worker));
  assert.ok(worker.includes('new OffscreenCanvas(1,1)') && !worker.includes('new T.'));
  const original = await readFile(new URL('../src/mars.js', import.meta.url), 'utf8');
  assert.ok(worker.includes(original.slice(original.indexOf('function seeded('), original.indexOf('const t=new T.CanvasTexture(settled(c));'))));
  console.log('PASS boarding pass: one cover, unchanged controls and loader, repeatable HUD build');
} finally {
  assert.equal(path.dirname(out), path.resolve(tmpdir()));
  assert.match(path.basename(out), /^leo-boarding-[\w-]+$/);
  await rm(out, {recursive:true, force:true});
}
