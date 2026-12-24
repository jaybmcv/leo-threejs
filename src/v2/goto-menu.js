import layout from '../plan/selected-layout.js';
import {groupPlaces} from './wayfinding-data.js';
import {favourites} from './ship-favourites.js';

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const BLOCKED='That landing is blocked right now. Choose another place or use the lifts.';

function ensureStyle(){
 if(document.getElementById('v2-goto-style'))return;
 const style=el('style');style.id='v2-goto-style';
 style.textContent=`
#places .goto-search{box-sizing:border-box;width:100%;padding:12px;margin:8px 0 14px;font:inherit;color:var(--text,#eee);background:#10212a;border:1px solid #53636a;border-radius:6px}
#places details{margin:8px 0;border-top:1px solid #53636a}
#places summary{padding:14px 0;cursor:pointer;font-weight:600}
#places details button{width:100%}
#places .goto-section{font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:#2fd6c5;margin:14px 0 4px}
#places .goto-status{font-size:13px;min-height:1.5em}
#places .goto-favourites h3,#ship-directory .goto-favourites h3{
 font:700 11px/1.45 var(--label,monospace);text-transform:uppercase;letter-spacing:.13em;color:var(--metal,#2fd6c5);margin:0 0 5px
}
.goto-shortcuts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,152px),1fr));gap:0 12px}
#places .goto-shortcuts{gap:4px 8px}
.goto-shortcuts button:last-child:nth-child(odd){grid-column:1/-1}
#places .stops .goto-shortcuts button,#ship-directory .goto-shortcuts button{
 display:flex;align-items:center;gap:6px;text-align:left;background:none;color:inherit;font:600 13px/1.24 var(--text-face,sans-serif);
 border:0;border-top:1px solid var(--hair,#53636a);border-radius:0;min-height:44px;padding:6px 4px;cursor:pointer
}
#places .goto-shortcuts span,#ship-directory .goto-shortcuts span{font:inherit;color:inherit;letter-spacing:normal;opacity:1}
#places .goto-shortcuts small,#ship-directory .goto-shortcuts small{display:block;letter-spacing:0;text-transform:none;font:500 11px/1.25 var(--text-face,sans-serif)}
#places .goto-shortcuts i,#ship-directory .goto-shortcuts i{
 font:600 11px/1.2 var(--label,monospace);color:var(--metal,#2fd6c5);margin-left:auto;white-space:nowrap
}
#places .goto-shortcuts button:is(:hover,:focus-visible),#ship-directory .goto-shortcuts button:is(:hover,:focus-visible){
 background:var(--metal,#2fd6c5);color:var(--paper,#10212a)
}
#places .goto-shortcuts button:is(:hover,:focus-visible) i,#ship-directory .goto-shortcuts button:is(:hover,:focus-visible) i{color:inherit}
#ship-directory .goto-favourites{margin:9px 0}
#ship-directory .at-body:has(.goto-favourites) .at-tabs{margin-top:0}
@media (max-height:790px) {
 body[data-hud-ready][data-hud-edition] #ship-directory[data-paper] .goto-favourites + .at-poster{
  --inset:9px;height:clamp(105px,calc(100dvh - 615px),155px);background-size:61% auto
 }
 body[data-hud-ready][data-hud-edition] #ship-directory[data-paper] .goto-favourites + .at-poster strong{font-size:20px;margin-top:2px}
 body[data-hud-ready][data-hud-edition] #ship-directory[data-paper] .goto-favourites + .at-poster .at-arrow{height:22px;width:78px;font-size:15px}
}
@media (max-width:850px) and (max-height:550px) and (pointer:fine) {
 body[data-hud-ready] #ship-directory:has(.goto-favourites){max-height:calc(100dvh - 24px)}
}
@media (max-width:1100px) and (max-height:550px) {
 body:has(#places:not([hidden])) #minimap-button{visibility:hidden}
}
@media (min-width:710px) and (max-height:550px) {
 #places .card{width:min(800px,calc(100vw - 48px));padding:14px}
 #places .goto-search{margin-block:0 3px}
 #places .goto-shortcuts{grid-template-columns:repeat(4,minmax(0,1fr))}
 #places .goto-shortcuts button:last-child:nth-child(odd){grid-column:span 2}
}
@media (max-width:850px) and (min-width:710px) and (pointer:fine) {
 #ship-directory .goto-shortcuts{grid-template-columns:repeat(4,minmax(0,1fr))}
 #ship-directory .goto-shortcuts button:last-child{grid-column:span 2}
}
@media (max-height:480px) {
 #ship-directory .goto-favourites{margin-block:4px}
 body[data-hud-ready][data-hud-edition] #ship-directory[data-paper] .goto-favourites + .at-poster{--inset:6px;height:94px}
 body[data-hud-ready][data-hud-edition] #ship-directory[data-paper] .goto-favourites + .at-poster strong{font-size:18px}
}
#ship-directory .goto-favourites:has(+ [data-arcade][hidden]){display:none}
#ship-directory .goto-favourites [role=status]:empty{display:none}
`;
 document.head.append(style);
}

function placeButton(place,go,close,status,shortcut=false){
 const b=el('button');b.type='button';
 if(shortcut){
  b.dataset.favourite=place.id;
  const label=el('span',place.name),deck=el('i',String(place.deck).padStart(2,'0'));
  if(place.shortcutNote)label.append(el('small',place.shortcutNote));
  if(place.detail.startsWith('Below'))deck.textContent='Below '+deck.textContent;
  deck.setAttribute('aria-hidden','true');
  b.setAttribute('aria-label',place.name+', '+place.detail);
  b.title=place.detail;
  b.append(label,deck);
 }else{
  b.dataset.place=place.id;
  b.append(el('b',place.name),el('span',place.detail));
 }
 b.onclick=()=>{if(go(place)!==false)close();else status.textContent=BLOCKED;};
 return b;
}

function shortcutGroup(places,go,close,status){
 const block=el('section',null,'goto-favourites'),row=el('div',null,'goto-shortcuts');
 block.setAttribute('aria-label','Favourites');
 block.append(el('h3','Favourites'),row);
 for(const p of favourites(places))row.append(placeButton(p,go,close,status,true));
 // Some embedded browsers emit no keypress after Enter. Consume
 // it once, keeping Use and Jump on the other side of this menu.
 block.addEventListener('keydown',e=>{
  if(e.key===' '){e.stopPropagation();return;}
  if(e.key!=='Enter')return;
  e.preventDefault();e.stopPropagation();
  if(!e.repeat)e.target.click();
 });
 block.hidden=!row.childElementCount;
 return block;
}

// The illustrated walk's Ship directory is a separate early script. The
// embedded page has the Go to sheet alone. Both use the same walk action.
export function installHubFavourites(places,{go,close}){
 const hub=document.getElementById('ship-directory'),poster=hub?.querySelector('[data-arcade]');
 if(!poster)return;
 ensureStyle();
 const status=el('div');status.setAttribute('role','status');
 const back=hub.querySelector('.at-x');
 const done=()=>{status.textContent='';back.click();close();};
 const block=shortcutGroup(places,go,done,status);
 block.append(status);
 // Keep all three tabs reachable above the shortcuts on short displays.
 poster.before(hub.querySelector('.at-tabs'),block);
 back.addEventListener('focus',()=>{poster.parentElement.scrollTop=0;status.textContent='';});
}

export function renderGotoMenu(list,places,{go,close,currentDeck}={}){
 ensureStyle();
 const label=el('label','Find a room or activity');label.htmlFor='v2-goto-search';
 const search=el('input',null,'goto-search');search.id='v2-goto-search';search.type='search';search.placeholder='Try food hall, spa, Deck 6…';search.autocomplete='off';
 const status=el('p',null,'goto-status');status.setAttribute('role','status');
 const groups=el('div'),shortcuts=el('div'),intro=[...list.children];
 list.prepend(label,search,shortcuts);
 list.append(status,groups);
 const normal=text=>text.toLocaleLowerCase().replaceAll('’',"'");
 const render=()=>{
  groups.replaceChildren();
  const query=normal(search.value.trim());
  for(const item of intro)item.hidden=!!query;
  const matches=places.filter(p=>!query||normal([p.name,p.detail,p.section,'deck '+p.deck].join(' ')).includes(query));
  shortcuts.replaceChildren(shortcutGroup(matches,go,close,status));
  shortcuts.hidden=shortcuts.firstChild.hidden;
  for(const group of groupPlaces(layout,matches)){
   if(query&&!group.places.length)continue;
   const d=el('details'),summary=el('summary',group.title+' ('+group.places.length+')');
   d.dataset.deck=group.id;d.open=!!query||group.deck===currentDeck;d.append(summary);
   let section='';
   for(const p of group.places){
    if(section!==p.section){section=p.section;d.append(el('p',section,'goto-section'));}
    d.append(placeButton(p,go,close,status));
   }
   groups.append(d);
  }
  status.textContent=matches.length+' '+(matches.length===1?'destination':'destinations')+(query?' found':' · choose a deck or search');
 };
 search.addEventListener('input',render);render();
 if(!matchMedia('(pointer:coarse)').matches)requestAnimationFrame(()=>search.focus({preventScroll:true}));
}
