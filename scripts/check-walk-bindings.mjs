import assert from 'node:assert/strict';
import {createWalkBindings,DEFAULT_BINDINGS,BINDINGS_KEY,walkBindings} from '../src/walk/bindings.js';
import {WalkInput} from '../src/walk/input.js';
import {installKeyCodeFallback} from '../src/walk/key-code.js';
import fs from 'node:fs';

const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},bindings=createWalkBindings(storage);
assert.equal(bindings.set('ping','KeyQ').ok,true);
assert.equal(createWalkBindings(storage).get('ping'),'KeyQ','custom binding survives reload');
assert.equal(bindings.set('emotes','KeyQ').conflict,'ping');
assert.equal(bindings.get('emotes'),'KeyB','conflicts preserve the original binding');
for(const code of ['KeyW','KeyE','Space','Enter','Escape','ArrowUp','ShiftLeft','Tab','F5','F12','BrowserBack','Mouse0'])assert.equal(bindings.set('ping',code).ok,false,code+' stays reserved');
assert.equal(bindings.set('emote:0',null).ok,true);assert.equal(bindings.set('ping','Digit1').ok,true);
assert.equal(bindings.reset().saved,true);assert.deepEqual(JSON.parse(data.get(BINDINGS_KEY)),DEFAULT_BINDINGS);
data.set(BINDINGS_KEY,'broken');assert.equal(createWalkBindings(storage).get('ping'),'KeyP');
data.set(BINDINGS_KEY,JSON.stringify({...DEFAULT_BINDINGS,ping:'KeyW'}));assert.equal(createWalkBindings(storage).get('ping'),'KeyP','reserved saved input is rejected');
data.set(BINDINGS_KEY,JSON.stringify({...DEFAULT_BINDINGS,ping:'KeyB'}));assert.equal(createWalkBindings(storage).get('ping'),'KeyP','saved duplicates are rejected');
const unavailable=createWalkBindings({getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}});
assert.deepEqual(unavailable.set('ping','Mouse4'),{ok:true,saved:false});assert.equal(unavailable.action('Mouse4'),'ping');

const target=()=>({listeners:new Map(),addEventListener(type,fn){const list=this.listeners.get(type)||[];list.push(fn);this.listeners.set(type,list);},setPointerCapture(){},emit(type,props={}){const e={code:'',pointerType:'mouse',button:0,target:{closest:()=>false},prevented:false,preventDefault(){this.prevented=true;},...props};for(const fn of this.listeners.get(type)||[])fn(e);return e;}});
const windowEvents=target(),documentEvents=target(),surface=target(),actions=[];
globalThis.addEventListener=windowEvents.addEventListener.bind(windowEvents);globalThis.document={pointerLockElement:null,addEventListener:documentEvents.addEventListener.bind(documentEvents)};
const input=new WalkInput(surface,{onAction:(...args)=>actions.push(args)}),key=code=>windowEvents.emit('keydown',{code});
key('KeyB');key('Digit1');key('Digit0');key('KeyP');
assert.deepEqual(actions.splice(0),[['emotes'],['emote',0],['emote',9],['ping']]);
key('KeyI');assert.deepEqual(actions.splice(0),[['backpack']]);
walkBindings.set('backpack','KeyJ');key('KeyI');assert.equal(actions.length,0);key('KeyJ');assert.deepEqual(actions.splice(0),[['backpack']]);
walkBindings.set('emotes','KeyQ');walkBindings.set('ping','Mouse4');walkBindings.set('emote:0','Mouse2');
key('KeyB');key('KeyP');assert.equal(actions.length,0,'old bindings stop firing');
key('KeyQ');assert.deepEqual(actions.splice(0),[['emotes']]);
for(const modifiers of [{ctrlKey:true},{metaKey:true},{altKey:true},{repeat:true},{target:{closest:()=>true}}])windowEvents.emit('keydown',{code:'KeyQ',...modifiers});
assert.equal(actions.length,0,'typing, shortcuts and repeats never dispatch a binding');
key('KeyW');assert.equal(input.read().y,1);windowEvents.emit('keyup',{code:'KeyW'});assert.equal(input.read().y,0);
assert.equal(surface.emit('pointerdown',{button:4}).prevented,true);assert.deepEqual(actions.splice(0),[['ping']]);
assert.equal(surface.emit('auxclick',{button:4}).prevented,true,'back/forward mouse default is consumed');
surface.emit('pointerdown',{button:2});assert.deepEqual(actions.splice(0),[['emote',0]]);
assert.equal(surface.emit('contextmenu',{button:2}).prevented,true);
surface.emit('pointerdown',{button:4,ctrlKey:true});assert.equal(actions.length,0,'modified mouse button is not a binding');
surface.emit('pointerdown',{pointerType:'touch',button:4,pointerId:1,clientX:1,clientY:1});assert.equal(actions.length,0,'touch never becomes a mouse binding');
input.enabled=false;key('KeyQ');surface.emit('pointerdown',{button:2});
assert.deepEqual(actions.splice(0),[['sheet','KeyQ'],['sheet','Mouse2']],'open sheets receive binding tokens without firing game actions');
walkBindings.reset();input.enabled=true;key('KeyB');assert.deepEqual(actions.splice(0),[['emotes']]);

// Alt on its own is the skateboard's quick key (input.js): a lone tap of either Alt, acted on when it is let go.
{const press=(type,props)=>windowEvents.emit(type,props),tap=(code,props={})=>[press('keydown',{code,altKey:true,...props}),press('keyup',{code,...props})];
 const [down,up]=tap('AltLeft');
 assert.deepEqual(actions.splice(0),[['skate']],'left Alt steps on or off the skateboard');
 assert.equal(down.prevented&&up.prevented,true,'a lone Alt keeps the browser from moving focus to its menu');
 tap('AltRight');assert.deepEqual(actions.splice(0),[['skate']],'right Alt too');
 press('keydown',{code:'AltLeft',altKey:true});assert.equal(actions.length,0,'nothing until Alt is let go');
 press('keydown',{code:'AltLeft',altKey:true,repeat:true});press('keyup',{code:'AltLeft'});assert.deepEqual(actions.splice(0),[['skate']],'a held Alt is still one tap');
 // Alt with another key or a click is a shortcut (Alt+Tab, Alt+F4, Alt+D...), never a tap.
 for(const other of ['Tab','F4','KeyD','KeyQ','ArrowLeft','Space','ShiftLeft','ControlLeft','MetaLeft']){press('keydown',{code:'AltLeft',altKey:true});press('keydown',{code:other,altKey:true});press('keyup',{code:other,altKey:true});press('keyup',{code:'AltLeft'});}
 assert.equal(actions.length,0,'Alt with another key never steps on the board');
 press('keydown',{code:'AltLeft',altKey:true});press('pointerdown',{altKey:true});press('keyup',{code:'AltLeft'});assert.equal(actions.length,0,'nor Alt with a click');
 press('keydown',{code:'AltLeft',altKey:true});press('keyup',{code:'PrintScreen',altKey:true});press('keyup',{code:'AltLeft'});assert.equal(actions.length,0,'nor Alt+Print Screen, which a Windows browser sees only as a key-up');
 for(const held of [{shiftKey:true},{ctrlKey:true},{metaKey:true}])tap('AltLeft',held);
 assert.equal(actions.length,0,'nor Alt pressed with Shift, Ctrl or Cmd already down (Alt+Shift switches layouts on Windows)');
 tap('AltRight',{ctrlKey:true,key:'AltGraph'});assert.deepEqual(actions.splice(0),[['skate']],'AltGr (Ctrl with the right Alt) is a lone right Alt');
 // A key held from before Alt only repeats: still a tap, and the walk keeps walking.
 key('KeyW');press('keydown',{code:'AltLeft',altKey:true});press('keydown',{code:'KeyW',altKey:true,repeat:true});press('keyup',{code:'AltLeft'});
 assert.deepEqual(actions.splice(0),[['skate']],'a tap while walking counts');assert.equal(input.read().y,1);press('keyup',{code:'KeyW'});
 // Alt+Tab away: the key-up goes to another window, and the one that may come back later finds no tap waiting.
 press('keydown',{code:'AltLeft',altKey:true});press('blur');press('keyup',{code:'AltLeft'});
 assert.equal(actions.length,0,'losing focus with Alt down cancels the tap');
 press('keyup',{code:'AltRight'});assert.equal(actions.length,0,'a key-up with no tap waiting does nothing');
 // Typing in chat or the name field: Alt and AltGr type there, untouched.
 const [fieldDown,fieldUp]=tap('AltLeft',{target:{closest:()=>true}});
 assert.equal(actions.length,0,'Alt in a text field never steps on the board');assert.equal(fieldDown.prevented||fieldUp.prevented,false,'and keeps its default there');
 input.enabled=false;tap('AltLeft');assert.equal(actions.length,0,'with a sheet open Alt does nothing');input.enabled=true;
 // Otherside sends no `code`: key-code.js names Alt from keyCode (164 and 165 there; 18 with its location elsewhere).
 class Key{constructor(props){Object.assign(this,{target:{closest:()=>false},altKey:true,preventDefault(){this.prevented=true;}},props);}get code(){return '';}}
 assert.equal(installKeyCodeFallback(Key.prototype),true);
 const send=(type,props)=>{const e=new Key(props);for(const fn of windowEvents.listeners.get(type))fn(e);return e;};
 for(const [keyCode,location] of [[164,1],[165,2],[18,1],[18,2]]){send('keydown',{keyCode,key:'Alt',location});send('keyup',{keyCode,key:'Alt',location,altKey:false});}
 assert.deepEqual(actions.splice(0),[['skate'],['skate'],['skate'],['skate']],'Otherside: Alt with an empty code still steps on the board');
 send('keydown',{keyCode:164,key:'Alt',location:1});send('keydown',{keyCode:9,key:'Tab'});send('keyup',{keyCode:164,key:'Alt',location:1});
 assert.equal(actions.length,0,'and Alt+Tab there is still no tap');
 assert.equal(bindings.set('ping','AltLeft').error,'Left Alt is used for Skate.');assert.equal(bindings.set('ping','AltRight').ok,false);
 // Each walk page steps on the board for it, and every hint that names the board's key says Alt.
 for(const page of ['main.js','main.authoring.js','main.prepared.js','main.public.js'])assert.match(fs.readFileSync('src/walk/'+page,'utf8'),/\n skate\(\)\{skate\.toggle\(\);\},/,page+' has the skate action');
 for(const help of ['help.js','help.authoring.js'])assert.match(fs.readFileSync('src/walk/'+help,'utf8'),/\[\['Alt'\],'Skate','Skateboard: Alt or Skate in the toolbar/,help);
 assert.match(fs.readFileSync('src/walk/skate.js','utf8'),/X kickflips in the air · Alt or Skate steps off'/,'the riding card');
 assert.match(fs.readFileSync('src/walk/walk.html','utf8'),/id="skate"[^>]*title="[^"]*\(Alt\)"/,'the Skate button\'s tooltip');
 assert.match(fs.readFileSync('src/walk/hud/editions.js','utf8'),/\['skate','Skate','skate','Alt'\]/,'the dock');}
console.log('PASS walk bindings: persistence, reset, conflicts, reserved keys, modifiers, mouse, touch, open-sheet routing and the Alt skateboard tap');
