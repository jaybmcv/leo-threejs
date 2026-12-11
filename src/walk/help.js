import {walkBindings,bindingLabel} from './bindings.js';
import {inOtherside} from './net/otherside.js';
import {V2_FIND,V2_EXAMPLE_GO} from '../v2/help-wayfinding.js';
import {toWorld,anchoredYaw} from '../plan/rooms.js';
// Help (H, or Help in the toolbar): how to play on foot, and, for testers (feedback is on in this browser), the tester
// guide: how a report becomes a change aboard, with a real report's before and after (the concession stand, ship log
// #123 in scripts/ship-log-media.json) and a way to go and see it. A keyboard gets the keys, a touch screen its
// on-screen controls; the "with others aboard" rows show only while Leo live is there.
const MEDIA='https://raw.githubusercontent.com/jaybmcv/leo-threejs/pr-media/';
const EXAMPLE={quote:'Can you add an L-shaped concession stand here that looks super fancy like this?',
 before:'feedback-issue-81/74ffeb1/tester-view-before.jpg',after:'feedback-issue-81/74ffeb1/tester-view-after.jpg',
 go:V2_EXAMPLE_GO};

// Each row: the keys, then the touch control (null: none on that kind of screen), then what it does, and on a touch
// screen what it does there when that differs.
const PLAY=[
 {title:'Move',rows:[
  [['W','A','S','D'],'Left thumb','Walk (the arrow keys too)','Walk with the joystick'],
  [['Shift'],'Stick to its edge','Run'],
  [['Space'],'Jump','Jump: hold for height, press again in the air for a double jump'],
  [['Space'],'Jump','Glide: keep holding it as you fall from a height to ride the longboard down; steer with W A S D, Shift to dive','Glide: keep holding Jump as you fall from a height to ride the longboard down; steer with the joystick, at its edge to dive'],
  [['Alt'],'Skate','Skateboard: Alt or Skate in the toolbar steps on or off your own board on level floor. W A S D ride at running speed, Space ollies, X kickflips in the air. Only you see your board for now; others aboard see you running','Skateboard: Skate in the toolbar (More on a phone) steps on or off your own board on level floor. The joystick rides at running speed, Jump ollies, Flip kickflips in the air. Only you see your board for now; others aboard see you running'],
  [['Q'],'Hook','Grapple: Q or the right mouse button fires a line at the middle of the view; hold to swing, let go to fly. W A S D pump the swing, Shift reels in, Space lets go with a hop','Grapple: hold Hook to fire a line at the middle of the view and swing; let go to fly'],
  [['C'],'Crouch','Crouch; while running, slide'],
  [['X'],null,'Lie flat'],
  [['Drag'],'Right thumb','Click and drag to lock the pointer; press Esc to unlock. If locking is unavailable, dragging still works. Scroll to zoom','Drag to look around'],
  [['V'],'View','First or third person'],
  [['Fur'],'Fur','Choose your fur colour in the toolbar; saved on this browser and seen by others aboard'],
 ]},
 {title:'Do things',rows:[
  [['E'],'Use','Use what’s in front of you: the prompt at the bottom says what (sit, lie down, play, read, climb in)','The orange button near something to use says what it does (sit, lie down, play, read, climb in)'],
  [['E'],'Use','Lifts: call one at its door, then pick a deck inside'],
  [['B'],'Emote','Open the emote menu; Controls changes the menu and individual emote bindings','Pick an emote to play'],
 ]},
 {title:'Get around',rows:[
  [['M'],'Go to','Go to: jump straight to a named place'],
  [['N'],'Mini-map','Ship map, deck by deck (or click the mini-map)','Tap it for the ship map, deck by deck'],
  [['L'],'Log','Ship log: every change to Leo, before and after'],
  [['R'],'Respawn','Respawn in the arrival hall'],
  [['U'],'Pop out','Stuck somewhere? A Stuck? Pop out button comes up: press U or click it to land on clear floor a couple of metres away','Stuck somewhere? A Stuck? Pop out button comes up: tap it to land on clear floor a couple of metres away'],
  [['Esc'],null,'Close any panel'],
 ]},
 {title:'With others aboard',live:true,rows:[
  [['T'],'Chat',inOtherside?'Chat with everyone aboard':'Chat with everyone aboard (connect Discord if it asks)'],
  [['P'],'Ping','Ping where you stand, so others can find you'],
  [['Aboard'],'Aboard','Click the aboard count to see who is aboard, ask to join someone where they are (they accept or decline), or set the name over your head; a teal dot marks a Discord-verified name','Tap the aboard count to see who is aboard, ask to join someone where they are (they accept or decline), or set the name over your head; a teal dot marks a Discord-verified name'],
  [['Aboard'],'Aboard','Captain Says: Play Captain Says in the Aboard list joins a game of copying the captain’s moves with everyone else who joins. Do each move only when the call starts “Captain says”; the call’s button does it too','Captain Says: Play Captain Says in the Aboard list joins a game of copying the captain’s moves with everyone else who joins. Do each move only when the call starts “Captain says”; tap the call to do it'],
 ]},
];
const FIND=V2_FIND;
// The tester guide: the printed one's five steps (minus its QR code: you're already aboard), as they run since the
// feedback autopilot (2026-11-14). An AI sorts a report within minutes and decides on it: it can build it, plan it
// first, ask the tester or pass it to Jay, and never turns one down. A change is live soon after it is merged, not the
// next morning. No model is named: they change more often than this page.
const STEPS=[
 ['You send it','1 minute','Press <b>Feedback</b>, then type it or say it.'],
 ['It gets sorted','Within minutes','An AI reads it, names it and sizes it.'],
 ['It gets a decision','Minutes, or up to Jay',null],
 ['Built and reviewed','Usually hours','One AI builds it from a written brief. A different AI reviews it before it goes in.'],
 ['Live on the ship','Soon after','Press <b>L</b> in Leo to see it in the ship log.'],
];
const DECISIONS=[['build','✓','Build it'],['plan','≡','Plan it first'],['','?','Ask you for more'],['','→','Pass it to Jay']];
const TIPS=['Separate each idea clearly','Stand in-game where you want to see it','Explain what you want to see or fix'];

const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;};

// sheet: the #help-sheet dialog. touch(): show the on-screen controls (asked at each opening). tester(): the tester
// guide is there. live(): Leo live is there. onLog(), onFeedback(): open those (Help closes first). onGo(search): go to a
// spot link's spot.
export function createHelp(sheet,{touch=()=>false,tester=()=>false,live=()=>false,onLog=()=>{},onFeedback=()=>{},onHub=null,onGo=()=>{}}={}){
 const tabs=sheet.querySelector('.help-tabs'),pages={play:sheet.querySelector('[data-page="play"]'),ideas:sheet.querySelector('[data-page="ideas"]')};
 let sections=[];
 function buildPlay(touch){
  sections=[];pages.play.textContent='';
  const grid=el('div',{className:'help-grid'});
  for(const s of PLAY){
   const rows=s.rows.filter(r=>touch?r[1]:r[0]).map(([keys,control,text,touchText])=>el('div',{className:'help-row'},
    el('span',{className:'help-keys'},...(touch?[el('i',{textContent:control})]:keys.map(k=>el('kbd',{textContent:k==='B'?bindingLabel(walkBindings.get('emotes')):k==='P'?bindingLabel(walkBindings.get('ping')):k})))),
    el('span',{textContent:touch&&touchText||text})));
   const box=el('section',{},el('h3',{textContent:s.title}),...rows);if(s.live)sections.push(box);grid.append(box);
  }
  pages.play.append(grid,el('h3',{className:'help-find-title',textContent:'Things to find'}),
   el('ul',{className:'help-find'},...FIND.map(([name,where])=>el('li',{},el('b',{textContent:name}),el('span',{textContent:where})))),
   ...touch?[]:[el('p',{className:'help-small',textContent:'H opens this again any time. Settings, then Controls, remaps emotes and ping.'})]);
 }

 // The tester guide, built the first time it is shown (its pictures load then too).
 let built=false;
 function buildGuide(){
  built=true;
  const steps=el('ol',{className:'guide-steps'},...STEPS.map(([title,when,text],i)=>{
   const body=text?el('p',{innerHTML:text}):el('div',{className:'guide-decisions'},...DECISIONS.map(([kind,icon,label])=>el('span',{className:kind},el('i',{textContent:icon}),label)));
   return el('li',{className:i===STEPS.length-1?'live':''},el('span',{className:'n',textContent:String(i+1).padStart(2,'0')}),
    el('div',{className:'guide-step'},el('header',{},el('h4',{textContent:title}),el('span',{className:'when',textContent:when})),body));
  }));
  const log=el('button',{type:'button',className:'guide-link',textContent:'Open the ship log'});log.onclick=onLog;
  const hub=el('a',{className:'guide-link',href:'hub.html',target:'_blank',rel:'noopener',textContent:'Follow your ideas'});if(onHub)hub.addEventListener('click',e=>{e.preventDefault();onHub();});
  const see=el('button',{type:'button',className:'guide-link',textContent:'See it aboard'});see.onclick=()=>onGo(EXAMPLE.go);
  const shot=(kind,path,alt)=>el('figure',{className:kind},el('img',{src:MEDIA+path,alt,loading:'lazy',decoding:'async'}),el('figcaption',{textContent:kind}));
  const send=el('button',{type:'button',className:'guide-send',textContent:'Send feedback'});send.onclick=onFeedback;
  pages.ideas.append(
   el('div',{className:'eyebrow guide-eyebrow'},el('span',{textContent:'Tester guide'}),el('span',{textContent:'Feedback → ship'})),
   el('h3',{className:'guide-title'},'From your idea to ',el('em',{textContent:'the ship'})),
   el('p',{className:'guide-lead',textContent:'An AI reads every report, and a clear idea gets built without waiting for a person. Jay decides the rest.'}),
   steps,el('div',{className:'guide-after'},el('span',{textContent:'Not showing yet? Refresh the page.'}),log,hub),
   el('div',{className:'eyebrow guide-eyebrow'},el('span',{textContent:'Writing a good report'})),
   el('h3',{className:'guide-title small',textContent:'Plain words work'}),
   el('p',{className:'guide-lead',textContent:'Write it like you’d text a friend, and add a picture. This report was built in the earlier layout. Its pictures are historical; See it aboard visits the current concession stand:'}),
   el('div',{className:'guide-quote'},el('blockquote',{textContent:EXAMPLE.quote}),
    el('div',{className:'guide-shots'},shot('before',EXAMPLE.before,'The Deck 16 theatre corner before: bare walls and floor'),shot('after',EXAMPLE.after,'The same corner after: a gold-fronted L-shaped concession stand with a lit menu')),
    el('div',{className:'guide-built'},el('span',{textContent:'✓ Built from one sentence and one picture'}),see)),
   el('ol',{className:'guide-tips'},...TIPS.map((t,i)=>el('li',{},el('b',{textContent:String(i+1)}),t))),
   el('div',{className:'guide-cta'},el('div',{},el('div',{className:'eyebrow',textContent:'Have an idea?'}),el('h4',{textContent:'Press Feedback, then type it or say it'})),send));
 }
 let page='play';
 function show(name){
  page=name;if(name==='ideas'&&!built)buildGuide();
  for(const [n,p] of Object.entries(pages))p.hidden=n!==name;
  for(const b of tabs.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===name));
  sheet.querySelector('.card').scrollTop=0;
 }
 for(const b of tabs.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>show(b.dataset.tab));
 return {
  // Opens on the page last shown (the guide only while this browser is a tester's).
  open(){
   const t=tester(),k=touch();buildPlay(k);tabs.hidden=!t;for(const s of sections)s.hidden=!live();
   // Focus on the card, so the arrow and page keys scroll it.
   show(t?page:'play');sheet.hidden=false;sheet.querySelector('.card').focus({preventScroll:true});
  },
 };
}
