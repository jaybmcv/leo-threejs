// Per-pixel A/B switches and their line in the Stats readout (src/walk/pixel-switches.js), and where the Res button sits.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {deskAntialias,heldRes,pixelLine} from '../src/walk/pixel-switches.js';

let passed=0;const pass=name=>{passed++;console.log('PASS '+name);};
const q=s=>new URLSearchParams(s),RES=['High','Med','Low'];

assert.equal(deskAntialias(q(''),true),true);assert.equal(deskAntialias(q(''),false),false);assert.equal(deskAntialias(q('fps=1'),true),true);
assert.equal(deskAntialias(undefined,false),false);pass('without ?deskaa= multisampling is what the Detail level chose');
assert.equal(deskAntialias(q('deskaa=0'),true),false);assert.equal(deskAntialias(q('deskaa=1'),false),true);
assert.equal(deskAntialias(q('deskaa=0'),false),false);assert.equal(deskAntialias(q('deskaa=1'),true),true);pass('?deskaa=0 and ?deskaa=1 set it whatever the Detail level chose');
for(const bad of ['deskaa=','deskaa=off','deskaa=2','deskaa=true','phoneaa=0']){assert.equal(deskAntialias(q(bad),true),true,bad);assert.equal(deskAntialias(q(bad),false),false,bad);}
pass('anything else, and the phone switch, leave it alone');

assert.equal(heldRes(q('res=high'),RES),'High');assert.equal(heldRes(q('res=med'),RES),'Med');assert.equal(heldRes(q('res=low'),RES),'Low');
assert.equal(heldRes(q('res=LOW'),RES),'Low');assert.equal(heldRes(q('fps=1&res=Med&deskaa=0'),RES),'Med');assert.equal(heldRes(q('res=medium'),RES),'Med');
pass('?res=high, med (or medium) and low name the Res button\'s levels, in any case');
for(const bad of ['','res=','res=0.5','res=ultra','res=lowest','resolution=low'])assert.equal(heldRes(q(bad),RES),null,bad);
assert.equal(heldRes(undefined,RES),null);pass('no level asked, or one the button does not have, holds nothing');
// What the walk does with it: a held level is where the saved one would be, so the walk starts there and never steps down.
const start=(query,saved)=>{const level=heldRes(q(query),RES)??saved;return {res:Math.max(0,RES.indexOf(level)),chosen:level!==null};};
assert.deepEqual(start('res=low',null),{res:2,chosen:true});assert.deepEqual(start('res=high','Low'),{res:0,chosen:true});
assert.deepEqual(start('','Med'),{res:1,chosen:true});assert.deepEqual(start('',null),{res:0,chosen:false});assert.deepEqual(start('res=ultra',null),{res:0,chosen:false});
pass('a held level beats the saved one and counts as chosen, so slow frames never step it down');

assert.equal(pixelLine({samples:4,logDepth:true}),'msaa ×4   log depth');assert.equal(pixelLine({samples:8,logDepth:false}),'msaa ×8   linear depth');
assert.equal(pixelLine({samples:0,logDepth:true}),'msaa off   log depth');assert.equal(pixelLine({samples:1,logDepth:false}),'msaa off   linear depth');
assert.equal(pixelLine({samples:null,logDepth:false}),'msaa off   linear depth');assert.equal(pixelLine(),'msaa off   linear depth');
assert.equal(pixelLine({samples:4,logDepth:false,reversed:'float'}),'msaa ×4   reversed float depth');assert.equal(pixelLine({samples:0,logDepth:false,reversed:'canvas'}),'msaa off   reversed 24-bit depth');assert.equal(pixelLine({samples:0,logDepth:false,reversed:'canvas',depthBits:16}),'msaa off   reversed 16-bit depth');assert.equal(pixelLine({samples:0,logDepth:true,reversed:false}),'msaa off   log depth');
pass('the Stats line says the samples the context really got and which depth it draws with');

// The walk's own lines: the checks above pass whatever the walk does with the switches, so its wiring is held here.
const walk=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8'),readout=fs.readFileSync(new URL('../src/walk/frame-readout.js',import.meta.url),'utf8');
assert.ok(walk.includes('const canvasAntialias=phone?antialiasByDetail:deskAntialias(phoneTest,antialiasByDetail);')&&walk.includes('antialias:canvasAntialias&&!reversedDepth,'),'the renderer asks ?deskaa= on a desktop only');
assert.ok(walk.includes('const mainPass=reversedDepth?createMainTarget(renderer,{samples:canvasAntialias?depthProbe.samples:0}):null;'),'with reversed depth the target of the main pass is multisampled as the canvas would have been');
assert.ok(walk.includes('const savedRes=heldRes(phoneTest,RES)??'),'a held level stands in the saved one\'s place');
assert.ok(walk.includes('resChosen=savedRes!==null')&&/function watchFrames\(ms,now\)\{\s*if\(resChosen\|\|/.test(walk),'a level in that place stops the step down');
assert.equal(walk.split('localStorage.setItem(RES_KEY').length-1,1);assert.ok(/resButton\.addEventListener\('click',\(\)=>\{[^\n]*localStorage\.setItem\(RES_KEY/.test(walk),'only a click on the Res button saves a level');
assert.ok(readout.includes('pixelLine({samples:own?main.samples:canvasSamples,logDepth:renderer.capabilities.logarithmicDepthBuffer,')&&/\n\s+pixels\(\),\r?\n\s+gpuName,/.test(readout),'the readout shows the line above the GPU name');
pass('the walk asks ?deskaa= on a desktop only, reads ?res= where the saved level is read, saves only on a click, and shows the line');
// The Res button sits in the Detail window (graphics-settings.js) wherever that window mounts: the same button, moved in
// from Settings with its id, label and click, so its saved level and step down are as before. destroy() puts it back, and
// where the window never mounts (the phone walk, the prepared build) it stays in Settings, where walk.html starts it.
{
 class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.attrs=new Map();this.listeners={};this.textContent='';}
  get isConnected(){let n=this;while(n.parentNode)n=n.parentNode;return n===root;}
  get nextSibling(){const s=this.parentNode?.children;return s?s[s.indexOf(this)+1]??null:null;}
  insertBefore(n,ref){n.remove();const i=ref?this.children.indexOf(ref):-1;this.children.splice(i<0?this.children.length:i,0,n);n.parentNode=this;return n;}
  append(...nodes){for(const n of nodes)this.insertBefore(n,null);}
  remove(){if(this.parentNode)this.parentNode.children.splice(this.parentNode.children.indexOf(this),1);this.parentNode=null;}
  setAttribute(k,v){this.attrs.set(k,String(v));}getAttribute(k){return this.attrs.get(k)??null;}
  addEventListener(type,f){(this.listeners[type]??=[]).push(f);}
  closest(){return null;}focus(){}getClientRects(){return [1];}showModal(){}close(){}
  *all(){for(const c of this.children){yield c;yield* c.all();}}
 }
 const root=new Node('html'),doc={head:new Node('head'),body:new Node('body'),activeElement:null,createElement:tag=>new Node(tag),
  getElementById:id=>[...root.all()].find(n=>n.id===id)??null,querySelector:sel=>sel[0]==='#'?doc.getElementById(sel.slice(1)):null};
 root.append(doc.head,doc.body);
 const button=(id,text)=>Object.assign(new Node('button'),{id,textContent:text}),menu=Object.assign(new Node('div'),{id:'settings-menu'});
 const resButton=button('resolution','Res Med'),label='Render resolution: lower runs smoother on slower devices',click=()=>{};
 resButton.setAttribute('aria-label',label);resButton.addEventListener('click',click);
 menu.append(button('view','View'),button('sound','Sound'),resButton,button('settings-help','Help'));doc.body.append(menu);
 Object.assign(globalThis,{document:doc,window:{addEventListener(){},removeEventListener(){}},localStorage:{getItem:()=>null,setItem(){}}});
 const {mountGraphicsSettings}=await import('../src/walk/graphics-settings.js');
 const ids=()=>menu.children.map(n=>n.id);
 globalThis.__leoPreparedBuild=true;assert.equal(mountGraphicsSettings(),null);delete globalThis.__leoPreparedBuild;
 assert.deepEqual(ids(),['view','sound','resolution','settings-help'],'no Detail window: Res stays in Settings');
 const menuWindow=mountGraphicsSettings({depth:()=>'reversed'}),dialog=doc.getElementById('graphics-settings');
 assert.deepEqual(ids(),['view','sound','settings-help','graphics'],'Res leaves Settings, Detail opens the window');
 assert.equal(doc.getElementById('resolution'),resButton,'the same button, still found by its id');
 assert.equal(resButton.textContent,'Res Med');assert.equal(resButton.getAttribute('aria-label'),label);assert.deepEqual(resButton.listeners.click,[click]);
 const sections=dialog.children.filter(n=>n.tagName==='FIELDSET'),section=sections.find(f=>f.children[0].textContent==='Resolution');
 assert.deepEqual(sections.map(f=>f.children[0].textContent),['Geometry detail','Resolution','Depth','Atrium time of day'],'a Resolution section after the Detail levels');
 assert.equal(resButton.parentNode.parentNode,section);
 assert.ok(dialog.children.every(n=>!/Res button/.test(n.textContent)),'no note sends the visitor to a Res button elsewhere');
 menuWindow.destroy();
 assert.deepEqual(ids(),['view','sound','resolution','settings-help'],'destroy() puts it back where it was');assert.equal(doc.getElementById('graphics-settings'),null);
 delete globalThis.document;delete globalThis.window;delete globalThis.localStorage;
 const html=fs.readFileSync(new URL('../src/walk/walk.html',import.meta.url),'utf8');
 assert.match(html,/<div id="settings-menu"[^>]*>(?:(?!<\/div>).)*<button id="resolution" type="button" aria-label="Render resolution: lower runs smoother on slower devices">Res High<\/button>/,'walk.html starts it in Settings');
 pass('the Res button moves into the Detail window with its id, label and click, and stays in Settings where that window never mounts');
}
console.log(`pixel switches: ${passed} checks passed`);
