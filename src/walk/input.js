// Keyboard, mouse and touch for walking, with Voyager's Reach's keys: WASD or the arrows move (relative to the camera),
// Shift runs, Space jumps (hold for height, again in the air), C crouches (a slide when running), X goes prone, B opens
// the emotes (1-0 play them), E uses what is in front of you (a seat, a bed, a lift), V or F swaps first and third
// person, Q or the right mouse button fires the grapple hook (held to swing), M is Go to, N the ship map, L the ship log, H help, P pings where you are for others aboard, T chats with them and R respawns in the arrival hall. Alt on its own steps on or off the skateboard. Dragging looks around; on touch screens the left thumb steers a joystick and
// the right one looks.
// Controls can change the emote and ping defaults.
import {walkBindings} from './bindings.js';
const KEYS={forward:['KeyW','ArrowUp'],back:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight']};

export class WalkInput{
 constructor(surface,{joystick,stick,lockHint,onAction}={}){
  this.surface=surface;this.down=new Set();this.look={x:0,y:0};this.stickVec={x:0,y:0};this.jumpQueued=false;this.jumpHeld=false;this.runLatched=false;this.zoom=0;
  // The grapple hook: a press waiting to be read, and the mouse's or the touch button's hold (Q is read from `down`).
  this.hookQueued=false;this.hookMouse=false;this.hookHeld=false;
  this.onAction=onAction||(()=>{});this.enabled=true;
  let drag=null,locked=false,requesting=false,cancelOnArrival=false;
  this.releasePointer=()=>{if(requesting)cancelOnArrival=true;if(document.pointerLockElement===surface)document.exitPointerLock?.();};
  const pointerLockChange=()=>{
   const active=document.pointerLockElement===surface;
   requesting=false;
   if(active&&(cancelOnArrival||!this.enabled)){cancelOnArrival=false;document.exitPointerLock?.();return;}
   if(!active)cancelOnArrival=false;
   if(active===locked)return;
   locked=active;
   if(active)drag=null;
   if(lockHint)lockHint.hidden=!active;
  };
  document.addEventListener('pointerlockchange',pointerLockChange);
  document.addEventListener('pointerlockerror',()=>{requesting=false;cancelOnArrival=false;});
  const requestPointer=()=>{
   if(locked||document.pointerLockElement===surface||requesting||typeof surface.requestPointerLock!=='function')return;
   requesting=true;
   try{surface.requestPointerLock()?.catch?.(()=>{requesting=false;cancelOnArrival=false;});}
   catch{requesting=false;cancelOnArrival=false;}
  };
  // Alt is the skateboard's quick key (skate.js), the same as Skate in the toolbar: a lone tap steps on or off when it
  // is let go. Any other key or a click while it is down (Alt+Tab, Alt+F4, AltGr typing, Alt-drag), or the window losing
  // focus, cancels the tap, and so does Shift, Ctrl or Cmd held with it (Windows switches keyboard layouts on Alt+Shift);
  // a key-up that arrives with no tap waiting (back from Alt+Tab) does nothing. Outside text fields its default is
  // stopped, so a Windows browser doesn't move focus to its menu. Either Alt works; in Otherside, where `code` arrives
  // empty, key-code.js names it from keyCode. These listen first, so a press another listener stops still cancels.
  const isAlt=code=>code==='AltLeft'||code==='AltRight',typing=e=>!!e.target?.closest?.('input,select,textarea');
  let altTap=false;
  addEventListener('keydown',e=>{
   if(!isAlt(e.code)){if(!e.repeat)altTap=false;return;}
   if(typing(e)){altTap=false;return;}
   e.preventDefault();
   // AltGr comes as Ctrl with the right Alt; it is still a lone right Alt.
   if(!e.repeat)altTap=!e.shiftKey&&!e.metaKey&&(!e.ctrlKey||e.key==='AltGraph');
  },true);
  addEventListener('keyup',e=>{
   // Windows browsers see Print Screen only as a key-up (Alt+Print Screen copies the window).
   if(!isAlt(e.code)){if(e.code==='PrintScreen')altTap=false;return;}
   const tap=altTap;altTap=false;
   if(typing(e))return;
   e.preventDefault();
   if(tap&&this.enabled)this.onAction('skate');
  },true);
  addEventListener('pointerdown',()=>{altTap=false;},true);
  addEventListener('blur',()=>{altTap=false;});
  addEventListener('keydown',e=>{
   if(e.code!=='Escape'||(document.pointerLockElement!==surface&&!requesting))return;
   if(!e.repeat&&!e.defaultPrevented&&this.escapePointer?.())this.onAction('escape');
   e.preventDefault();e.stopImmediatePropagation();this.releasePointer();
  },true);
  addEventListener('keydown',e=>{
   // A held Escape must not become a second action after a panel closes.
   if(e.code==='Escape'){if(!e.repeat&&!e.defaultPrevented)this.onAction('escape');return;}
   // The browser's own shortcuts (Ctrl+C, Cmd+N...) are not game keys.
   if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,select,textarea'))return;
   // With a sheet open, its own keys still answer (B closes the emotes, 1-0 pick one...).
   if(!this.enabled){if(!e.repeat)this.onAction('sheet',e.code);return;}
   // A held key repeats; only movement keys may (they are read as held), never an action.
   if(e.repeat){if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();return;}
   if(this.bound(e.code)){e.preventDefault();return;}
   if(e.code==='Space'){this.jumpQueued=true;e.preventDefault();}
   else if(e.code==='KeyQ')this.hookQueued=true;
   else if(e.code==='KeyE'||e.code==='Enter')this.onAction('use');
   else if(e.code==='KeyV'||e.code==='KeyF')this.onAction('view');
   else if(e.code==='KeyM')this.onAction('places');
   else if(e.code==='KeyN')this.onAction('map');
   else if(e.code==='KeyC')this.onAction('crouch');
   else if(e.code==='KeyX')this.onAction('prone');
   else if(e.code==='KeyR')this.onAction('respawn');
   else if(e.code==='KeyL')this.onAction('log');
   else if(e.code==='KeyH')this.onAction('help');
   // F3 is the usual key for a game's stats; a Mac keeps F3 for itself, so ` too.
   else if(e.code==='F3'||e.code==='Backquote'){e.preventDefault();this.onAction('stats');}
   // Chat: the T must not land in the field it opens.
   else if(e.code==='KeyT'){e.preventDefault();this.onAction('chat');}
   if(e.code.startsWith('Arrow'))e.preventDefault();
   this.down.add(e.code);
  });
  addEventListener('keyup',e=>this.down.delete(e.code));
  addEventListener('blur',()=>{this.down.clear();this.hookMouse=false;});
  // Look: drag with any pointer on the scene (or move with the pointer locked).
  surface.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&this.bound('Mouse'+e.button)){e.preventDefault();drag=null;return;}
   if(!this.enabled)return;
   // The right button is the grapple hook (below), not a drag.
   if(e.pointerType==='mouse'&&e.button===2)return;
   if(e.pointerType==='touch'&&joystick&&e.clientX<innerWidth*.45)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY};surface.setPointerCapture(e.pointerId);
   if(e.pointerType==='mouse'&&e.button===0)requestPointer();
  });
  surface.addEventListener('pointermove',e=>{
   if(!this.enabled){drag=null;return;}
   if(document.pointerLockElement===surface){this.look.x+=e.movementX*.0022;this.look.y+=e.movementY*.0022;return;}
   if(!drag||drag.id!==e.pointerId)return;
   const k=e.pointerType==='touch'?.0055:.0042;this.look.x+=(e.clientX-drag.x)*k;this.look.y+=(e.clientY-drag.y)*k;drag.x=e.clientX;drag.y=e.clientY;
  });
  const end=e=>{if(drag&&drag.id===e.pointerId)drag=null;};
  surface.addEventListener('pointerup',end);surface.addEventListener('pointercancel',end);
  // Only a remapped scene button consumes its context menu or browser navigation; unremapped, the right button holds
  // the grapple hook (mouse events, since a second button pressed during a drag sends no pointerdown).
  const hookButton=e=>e.button===2&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!walkBindings.action('Mouse2');
  for(const type of ['mousedown','mouseup','auxclick','contextmenu'])surface.addEventListener(type,e=>{
   if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&walkBindings.action('Mouse'+e.button))e.preventDefault();
   else if(hookButton(e)){e.preventDefault();if(type==='mousedown'&&this.enabled){this.hookQueued=true;this.hookMouse=true;}}
  });
  addEventListener('mouseup',e=>{if(e.button===2)this.hookMouse=false;});
  surface.addEventListener('wheel',e=>{this.zoom+=Math.sign(e.deltaY);e.preventDefault();},{passive:false});
  if(joystick&&stick)this.bindJoystick(joystick,stick);
 }
 get enabled(){return this._enabled;}
 set enabled(value){this._enabled=!!value;if(!this._enabled)this.releasePointer?.();}
 bound(code){
  const action=walkBindings.action(code);if(!action)return false;
  if(!this.enabled)this.onAction('sheet',code);
  else if(action.startsWith('emote:'))this.onAction('emote',+action.slice(6));
  else this.onAction(action);
  return true;
 }
 bindJoystick(base,stick){
  let id=null,cx=0,cy=0;const radius=()=>base.clientWidth/2;
  const move=e=>{
   const r=radius();let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy);if(d>r){dx*=r/d;dy*=r/d;}
   stick.style.transform=`translate(${dx}px,${dy}px)`;this.stickVec={x:dx/r,y:-dy/r};
   // Pushing the stick to its rim runs.
   this.stickRun=d>r*.92;
  };
  base.addEventListener('pointerdown',e=>{id=e.pointerId;const b=base.getBoundingClientRect();cx=b.left+b.width/2;cy=b.top+b.height/2;base.setPointerCapture(id);move(e);e.preventDefault();});
  base.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e);});
  const end=e=>{if(e.pointerId!==id)return;id=null;this.stickVec={x:0,y:0};this.stickRun=false;stick.style.transform='';};
  base.addEventListener('pointerup',end);base.addEventListener('pointercancel',end);
 }
 key(name){return KEYS[name].some(k=>this.down.has(k));}
 // {x: strafe right, y: forward} in [-1,1], plus run and a queued jump (consumed), and the grapple's press (consumed)
 // and hold.
 read(){
  let x=(this.key('right')?1:0)-(this.key('left')?1:0)+this.stickVec.x,y=(this.key('forward')?1:0)-(this.key('back')?1:0)+this.stickVec.y;
  const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}
  const run=this.down.has('ShiftLeft')||this.down.has('ShiftRight')||this.runLatched||this.stickRun;
  const jump=this.jumpQueued,held=this.down.has('Space')||this.jumpHeld;this.jumpQueued=false;
  const look={...this.look};this.look.x=0;this.look.y=0;const zoom=this.zoom;this.zoom=0;
  const hook=this.hookQueued&&this.enabled,hookHeld=this.enabled&&(this.down.has('KeyQ')||this.hookMouse||this.hookHeld);this.hookQueued=false;
  return {x,y,run,jump,held,look,zoom,hook,hookHeld};
 }
}
