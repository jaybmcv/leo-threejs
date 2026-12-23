// MCT Repairs played in Chrome: its layout at six window sizes, mouse, keyboard and dragging. The rules, the jobs and the
// drop boxes' places are checked in plain Node by scripts/check-mct-repair-rules.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {build} from 'esbuild';
import {ANGLE_IF_ASKED,PLAYWRIGHT_FROM} from './chrome-setup.mjs';
import {PUZZLES} from '../src/walk/mct-repair/catalog.js';
import {VIEWS} from '../src/walk/mct-repair/rules.js';

// Measure the real panel, including the longest twelve-part tasks and installed marks.
const {chromium}=createRequire(PLAYWRIGHT_FROM)('playwright');
const fixtureBundle=async contents=>(await build({stdin:{contents,resolveDir:resolve('src/walk/mct-repair')},bundle:true,write:false,format:'iife',globalName:'repairCheck',platform:'browser'})).outputFiles[0].text;
const bundle=await fixtureBundle("export {createMctRepair} from './game.js';");
const fonts=await Promise.all([['Archivo','archivo'],['Sora','sora'],['JetBrains Mono','jetbrains']].map(async([name,file])=>`@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${(await fs.readFile(`src/brand/${file}.woff2`)).toString('base64')}) format('woff2');font-weight:100 900}`));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu-sandbox',...ANGLE_IF_ASKED]});
async function setup(page,script,errors){
 page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<!doctype html><html><body></body></html>');
 await page.addStyleTag({content:fonts.join('\n')});
 await page.evaluate(()=>Promise.all(['14px Archivo','700 22px Sora','12px "JetBrains Mono"'].map(font=>document.fonts.load(font))));
 await page.addScriptTag({content:script});
 await page.evaluate(()=>{globalThis.repair=repairCheck.createMctRepair();});
}
async function captureRear(page,phase,proofDir){
 for(const [width,height] of [[1280,720],[2560,1311]]){
  await page.setViewportSize({width,height});
  await page.evaluate(async()=>{
   const primary=document.querySelector('[data-primary]'),random=Math.random;
   let seed=402;
   const startRound=(draws=0)=>{
    Math.random=()=>{
     if(draws>0){draws--;return 23/24;}
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;
    };
    try{primary.click();}finally{Math.random=random;}
   };
   repair.open(3);startRound(3);
   for(const p of repair.state.needed){
    document.querySelector(`[data-view="${p.view}"]`).click();document.querySelector(`[data-part="${p.id}"]`).click();document.querySelector('[data-cart]').click();
   }
   await new Promise(resolve=>setTimeout(resolve,350));
   startRound();
   document.querySelector('[data-view="rear"]').click();
  });
  assert.equal(await page.locator('[data-round]').textContent(),'Round 2/3');
  assert.equal(await page.locator('[data-name]').textContent(),'Cargo Securing');
  await page.screenshot({path:`${proofDir}/${phase}-rear-${width}x${height}.png`});
  await page.keyboard.press('Escape');
 }
}
async function clickPart(page,id){
 const part=page.locator(`[data-part="${id}"]`);
 const {x,y}=await part.evaluate(el=>{
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest'});
  const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
 });
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.mouse.up();
 assert.equal(await part.getAttribute('aria-pressed'),'true',`Mouse selects ${id}`);
}
try{
 const page=await browser.newPage(),errors=[];await setup(page,bundle,errors);
 for(let bay=1;bay<=4;bay++){
  assert.equal(await page.evaluate(bay=>{
   repair.open(bay);const label=document.querySelector('[data-vehicle]').textContent;repair.close();return label;
  },bay),`MCT-0${bay} Assembly`);
 }
 const seen=new Set(),maxParts=Math.max(...PUZZLES.map(p=>p.parts.length));assert.equal(maxParts,12);
 const viewports=[[2560,1311],[1700,870],[1280,720],[390,844],[844,390],[360,540]];
 for(const [width,height] of viewports){
  await page.setViewportSize({width,height});
  const desktopProof=width===1280||width===2560;
  // Twelve evenly spaced draws cover all 12/8/6 choices across the three rounds.
  for(let sample=0;sample<12;sample++){
   const shrink=width===360&&height===540&&sample===0;
   const wheelOffset=await page.evaluate(({sample,shrink})=>{
    const root=document.querySelector('.mct-repair');
    if(shrink){root.style.width='1280px';root.style.height='720px';}
    repair.open(3);const random=Math.random;Math.random=()=>(sample+.5)/12;
    try{document.querySelector('.mct-repair [data-primary]').click();}finally{Math.random=random;}
    if(!shrink)return null;
    // Measure the wheel before the observer can repack the resized assembly.
    root.style.removeProperty('width');root.style.removeProperty('height');
    const target=root.querySelector('[data-mount="wheel"]').getBoundingClientRect();
    const wheel=root.querySelector('[data-cart]>svg circle[cx="101"][cy="151"][r="30"]').getBoundingClientRect();
    return Math.hypot(target.x+target.width/2-wheel.x-wheel.width/2,target.y+target.height/2-wheel.y-wheel.height/2);
   },{sample,shrink});
   if(shrink)assert(wheelOffset<1,`Wheel target stays centered during desktop-to-phone resize (${wheelOffset}px)`);
   for(let round=0;round<3;round++){
    const measure=(allViews=false)=>page.evaluate(({allViews,desktopProof})=>{
     const root=document.querySelector('.mct-repair'),list=root.querySelector('[data-required]'),panel=list.closest('[data-assembly]'),aside=list.parentElement;
     root.scrollTop=0;
     const bounds=e=>e.getBoundingClientRect(),inside=(r,b)=>r.left>=b.left-.5&&r.right<=b.right+.5&&r.top>=b.top-.5&&r.bottom<=b.bottom+.5;
     const view={left:0,top:0,right:innerWidth,bottom:innerHeight},rows=[...list.children],problems=[];
     if(list.scrollHeight>list.clientHeight+1||list.scrollWidth>list.clientWidth+1)problems.push('List content overflows');
     if(['auto','scroll','hidden','clip'].includes(getComputedStyle(list).overflowY))problems.push('List clips or scrolls');
     if(rows.length!==repair.state.needed.length)problems.push('Missing required row');
     const initial=repair.state.view;
     for(const v of allViews?[...panel.querySelectorAll('[data-view]')].map(b=>b.dataset.view):[initial]){
      if(v!==repair.state.view)panel.querySelector(`[data-view="${v}"]`).click();
      const cart=panel.querySelector('[data-cart]'),drawing=cart.querySelector('svg'),targets=bounds(cart.querySelector('[data-hotspots]'));
      const box=drawing.viewBox.baseVal,project=drawing.getScreenCTM();
      const a=new DOMPoint(box.x,box.y).matrixTransform(project),b=new DOMPoint(box.x+box.width,box.y+box.height).matrixTransform(project);
      if([targets.left-a.x,targets.top-a.y,targets.right-b.x,targets.bottom-b.y].some(n=>Math.abs(n)>1))problems.push(`${v}: Targets do not follow the scaled MCT drawing`);
      const mounts=[...cart.querySelectorAll('[data-mount]')],required=repair.state.needed.filter(p=>p.view===v),rects=mounts.map(bounds);
      if(mounts.map(e=>e.dataset.mount).sort().join()!==required.map(p=>p.id).sort().join())problems.push(`${v}: Wrong set of drop boxes`);
      for(const [i,r] of rects.entries()){
       const mount=mounts[i],id=mount.dataset.mount,icon=mount.querySelector('svg'),status=mount.querySelector('[data-fit]');
       if(!inside(r,bounds(cart))||!inside(r,bounds(panel)))problems.push(`${v}: ${id} outside the assembly panel`);
       if(!icon||!inside(bounds(icon),r)||bounds(icon).width<r.width*.7)problems.push(`${v}: ${id} icon clipped or too small`);
       if(repair.state.placed.includes(id)&&(!status||status.textContent!=='OK'||!inside(bounds(status),r)))problems.push(`${v}: Missing installed mark for ${id}`);
       if(rects.slice(i+1).some(q=>r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top))problems.push(`${v}: ${id} overlaps another drop box`);
       if(desktopProof){
        const piece=root.querySelector(`[data-pile] [data-part="${id}"]`);
        if(r.width<46||(piece&&bounds(piece).width>r.width*1.25))problems.push(`${v}: ${id} is out of scale with the pile`);
       }
      }
     }
     if(initial!==repair.state.view)panel.querySelector(`[data-view="${initial}"]`).click();
     if(desktopProof&&(!inside(bounds(panel),view)||!inside(bounds(root.querySelector('[data-bench]')),view)))problems.push('Assembly or pile is outside the window');
     for(const row of rows){
      const r=bounds(row),text=row.querySelector('span'),icon=row.querySelector('svg'),range=document.createRange();range.selectNodeContents(text);
      if(![list,aside,panel].every(p=>inside(r,bounds(p)))||!inside(r,view))problems.push('Row outside list, panel or window: '+row.textContent);
      if(!inside(range.getBoundingClientRect(),r)||!inside(bounds(icon),r))problems.push('Clipped name or icon: '+text.textContent);
      if(parseFloat(getComputedStyle(text).fontSize)<(desktopProof?14:11)||bounds(icon).width<(desktopProof?34:24))problems.push('Unreadable row: '+text.textContent);
      if(row.classList.contains('done')&&(row.lastElementChild.textContent!=='OK'||!inside(bounds(row.lastElementChild),r)))problems.push('Missing installed mark');
     }
     return {problems,count:rows.length,name:root.querySelector('[data-name]').textContent,ids:repair.state.needed.map(p=>p.id).join(',')};
    },{allViews,desktopProof});
    const before=await measure(true);seen.add(before.ids);assert.deepEqual(before.problems,[],`${width}x${height}, round ${round+1}, ${before.name}`);
    if(desktopProof&&sample===11&&round===1){
     await page.locator('[data-view="rear"]').click();
     const row=page.locator('[data-required-part="fusebox"]'),mount=page.locator('[data-mount="fusebox"]');
     const triangle=await page.locator('[data-mount="triangle"]').boundingBox(),fusebox=await mount.boundingBox();
     assert(triangle.x+triangle.width<fusebox.x&&Math.abs(triangle.y-fusebox.y)<1,'Overlapping mounts have one horizontal row');
     assert.equal(await page.locator('[data-leader="triangle"] line,[data-leader="fusebox"] line').count(),2,'Each displaced target has a leader');
     await page.mouse.move(1,1);await row.hover();
     assert.notEqual(await mount.getAttribute('data-linked'),null,'Hovering a row highlights its target');
     await page.mouse.move(1,1);await mount.hover();
     assert.notEqual(await row.getAttribute('data-linked'),null,'Hovering a target highlights its row');
     // A row from another view shows that view's box while hovered or focused; only a click changes the install view.
     const topRow=page.locator('[data-required-part="anchor"]'),topMount=page.locator('[data-mount="anchor"]');
     const previewsTop=async how=>{
      assert.equal(await topMount.count(),1,`${how} the Top row shows its box`);
      const cartBox=await page.locator('[data-cart]').boundingBox(),box=await topMount.boundingBox();
      assert(box.x>=cartBox.x&&box.x+box.width<=cartBox.x+cartBox.width&&box.y>=cartBox.y&&box.y+box.height<=cartBox.y+cartBox.height,`${how} the Top row puts its box inside the MCT panel`);
      assert.notEqual(await topMount.getAttribute('data-linked'),null,`${how} the Top row highlights its box`);
      assert.equal(await mount.count(),0,`${how} the Top row shows the Top drawing`);
      assert.notEqual(await page.locator('[data-view="top"]').getAttribute('data-preview'),null,`${how} the Top row marks the Top view button`);
      assert.equal(await page.locator('[data-view="rear"]').getAttribute('aria-pressed'),'true',`${how} the Top row keeps Rear selected`);
      assert.equal(await page.evaluate(()=>repair.state.view),'rear',`${how} the Top row leaves the install view on Rear`);
     };
     const backToRear=async how=>{
      assert.equal(await topMount.count(),0,how);assert.equal(await mount.count(),1,how);
      assert.equal(await page.locator('[data-view][data-preview]').count(),0,how);
     };
     await page.mouse.move(1,1);await topRow.hover();await previewsTop('Hovering');
     await page.mouse.move(1,1);await backToRear('Leaving the Top row shows Rear again');
     await topRow.focus();await previewsTop('Focusing');
     await page.locator('[data-view="rear"]').focus();await backToRear('Moving focus off the Top row shows Rear again');
     await page.locator('[data-required-part="anchor"]').click();
     assert.equal(await page.evaluate(()=>repair.state.view),'top','Selecting another view’s row shows its target');
     assert.notEqual(await page.locator('[data-mount="anchor"]').getAttribute('data-linked'),null);
    }
    const [first,second]=await page.evaluate(()=>repair.state.needed);
    await page.locator(`[data-view="${first.view}"]`).click();
    await clickPart(page,first.id);
    await page.locator('[data-cart]').click();
    const after=await measure();assert.deepEqual(after.problems,[],`${width}x${height}, installed mark, ${after.name}`);
    assert.equal(await page.locator('[data-required] .done').count(),1);
    assert.deepEqual(await page.evaluate(()=>repair.state.placed),[first.id],'Mouse selection installs the first part');
    await page.locator(`[data-view="${second.view}"]`).click();
    await page.locator(`[data-part="${second.id}"]`).focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-cart]').click();
    assert.deepEqual(await page.evaluate(()=>repair.state.placed),[first.id,second.id],'Keyboard selection installs the second part');
    if(desktopProof&&sample===11&&round===1){
     // Passing over another view's row on the way to the MCT must not change where a selected part installs.
     const third=(await page.evaluate(()=>repair.state.needed))[2],topRow=page.locator('[data-required-part="anchor"]');
     assert.equal(third.view,'rear');
     await page.locator('[data-view="rear"]').click();await clickPart(page,third.id);
     await page.mouse.move(1,1);await topRow.hover();
     assert.equal(await page.locator('[data-mount="anchor"]').count(),1,'The Top row previews Top with a Rear part selected');
     const cartBox=await page.locator('[data-cart]').boundingBox();
     await page.mouse.move(cartBox.x+cartBox.width*.5,cartBox.y+cartBox.height*.5,{steps:12});
     assert.equal(await page.locator(`[data-mount="${third.id}"]`).count(),1,'Reaching the MCT shows the selected Rear view again');
     await page.mouse.down();await page.mouse.up();
     assert.deepEqual(await page.evaluate(()=>[repair.state.view,repair.state.placed]),['rear',[first.id,second.id,third.id]],'A Rear part installs after the pointer crossed the Top row');
    }
    await page.evaluate(()=>{
     for(const p of repair.state.needed.filter(p=>!repair.state.placed.includes(p.id))){document.querySelector(`[data-view="${p.view}"]`).click();document.querySelector(`[data-part="${p.id}"]`).click();document.querySelector('[data-cart]').click();}
    });
    await page.waitForFunction(()=>!document.querySelector('.mct-repair [data-screen]').hidden);
    assert.equal(await page.evaluate(()=>repair.state.phase),round===2?'complete':'clear');
    if(round<2)await page.locator('.mct-repair [data-primary]').click();
   }
   await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>repair.isOpen),false);
  }
 }
 await page.setViewportSize({width:1280,height:720});
 const startSeededRound=()=>page.evaluate(()=>{
  repair.open(3);const random=Math.random;let seed=402;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  try{document.querySelector('[data-primary]').click();}finally{Math.random=random;}
 });
 await startSeededRound();
 const grab=await page.evaluate(()=>{
  const items=[...document.querySelectorAll('[data-part]')],point=el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};};
  const bench=document.querySelector('[data-pile]').getBoundingClientRect();
  for(const [i,el] of items.entries()){
   const p=point(el);
   if(document.elementFromPoint(p.x,p.y)!==el)continue;
   const neighbors=items.map((e,index)=>({...point(e),index})).filter(q=>{
    const d=Math.hypot(q.x-p.x,q.y-p.y);
    return d>=18&&d<=52&&q.x>bench.left+65&&q.x<bench.right-65&&q.y>bench.top+65&&q.y<bench.bottom-65;
   });
   if(neighbors.length)return {i,p,neighbors};
  }
 });
 assert(grab,'The test pile has a visible item with a nearby neighbor');
 await page.mouse.move(grab.p.x,grab.p.y);
 await page.mouse.down();
 await page.waitForFunction(({i,p,neighbors})=>{
  const items=[...document.querySelectorAll('[data-part]')],center=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};
  const [x,y]=center(items[i]);
  return items[i].getAttribute('aria-pressed')==='true'&&Math.hypot(x-p.x,y-p.y)<2&&neighbors.some(({index,x,y})=>{
   const [nx,ny]=center(items[index]);return Math.hypot(nx-p.x,ny-p.y)>Math.hypot(x-p.x,y-p.y)+3;
  });
 },grab,{timeout:2000});
 const movedTo=grab.p.x+(grab.p.x<640?32:-32);
 await page.mouse.move(movedTo,grab.p.y,{steps:4});
 await page.waitForFunction(({i,x,y})=>{
  const r=document.querySelectorAll('[data-part]')[i].getBoundingClientRect();
  return Math.hypot(r.x+r.width/2-x,r.y+r.height/2-y)<3;
 },{i:grab.i,x:movedTo,y:grab.p.y},{timeout:2000});
 await page.mouse.up();
 assert.equal(await page.locator('[data-part]').count(),40,'The resize check covers the whole first-round pile');
 await page.setViewportSize({width:360,height:540});
 await page.waitForFunction(()=>{
  const bench=document.querySelector('[data-bench]').getBoundingClientRect();
  return bench.bottom<=innerHeight&&[...document.querySelectorAll('[data-part]')].every(el=>{
   const r=el.querySelector('svg').getBoundingClientRect();
   return el.getBoundingClientRect().width>=52&&r.left>=bench.left&&r.right<=bench.right&&r.top>=bench.top&&r.bottom<=bench.bottom;
  });
 },null,{timeout:2000});
 await page.keyboard.press('Escape');
 // Drag installation gets a fresh round, so the resize check above keeps the full pile.
 await page.setViewportSize({width:1280,height:720});
 await startSeededRound();
 const needed=await page.evaluate(()=>repair.state.needed[0]);
 await page.locator(`[data-view="${needed.view}"]`).click();
 const part=page.locator(`[data-part="${needed.id}"]`),target=page.locator(`[data-mount="${needed.id}"]`);
 await part.focus();
 const centerOf=async el=>{const r=await el.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
 const from=await centerOf(part),to=await centerOf(target);
 await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:8});await page.mouse.up();
 assert.equal(await part.count(),0,'Dragging to the drop box installs the selected part');
 assert.equal(await target.locator('[data-fit]').textContent(),'OK');
 // A cart action installs into the view on screen, even while the pointer rests on another view's row.
 const next=(await page.evaluate(()=>repair.state.needed))[1],otherView=VIEWS.find(v=>v!==next.view);
 await page.locator(`[data-view="${otherView}"]`).click();
 await clickPart(page,next.id);
 await page.mouse.move(1,1);await page.locator(`[data-required-part="${next.id}"]`).hover();
 assert.equal(await page.locator(`[data-mount="${next.id}"]`).count(),1,'Hovering a row previews the selected part’s view');
 await page.locator('[data-cart]').focus();await page.keyboard.press('Enter');
 assert.deepEqual(await page.evaluate(()=>[repair.state.view,repair.state.placed]),[next.view,[needed.id,next.id]],'The cart installs into the view on screen');
 // A mouse press on a box that a focused row revealed installs there, although the press takes focus off the row.
 const [,,third,fourth]=await page.evaluate(()=>repair.state.needed);
 await page.locator(`[data-view="${VIEWS.find(v=>v!==third.view)}"]`).click();
 await clickPart(page,third.id);
 await page.locator(`[data-required-part="${third.id}"]`).focus();
 const revealed=page.locator(`[data-mount="${third.id}"]`);
 assert.equal(await revealed.count(),1,'Focusing a row previews the selected part’s view');
 const box=await centerOf(revealed);await page.mouse.click(box.x,box.y);
 assert.deepEqual(await page.evaluate(()=>[repair.state.view,repair.state.placed]),[third.view,[needed.id,next.id,third.id]],'Clicking a box revealed by focus installs the part there');
 // A view chosen after clicking a row stays on screen when the pointer leaves that still-focused row.
 const chosen=VIEWS.find(v=>v!==fourth.view);
 await page.locator(`[data-required-part="${fourth.id}"]`).click();
 assert.equal(await page.evaluate(()=>repair.state.view),fourth.view);
 await page.keyboard.press(`Digit${VIEWS.indexOf(chosen)+1}`);
 await page.mouse.move(1,1);
 assert.equal(await page.locator('[data-view][data-preview]').count(),0,'Leaving a focused row does not bring back its view after a key chose another');
 assert.deepEqual(await page.evaluate(()=>[repair.state.view,[...document.querySelectorAll('.mct-repair [data-mount]')].map(e=>e.dataset.mount).sort()]),[chosen,(await page.evaluate(()=>repair.state.needed)).filter(p=>p.view===chosen).map(p=>p.id).sort()],'The cart keeps the view chosen by key');
 await page.keyboard.press('Escape');
 assert.equal(seen.size,PUZZLES.length,'Every catalogue task was measured');assert.deepEqual(errors,[]);
 console.log(`PASS MCT repair layout: readable lists and separated targets in every view of all ${seen.size} tasks, up to ${maxParts} parts, at ${viewports.map(v=>v.join('x')).join(', ')}. Mouse, keyboard and drag installation passed.`);
 console.log('PASS MCT floating bench: a held item follows the pointer, its neighbors move away, and resizing keeps all pieces on the workbench.');
 const proofDir='output/mct-repair-proof';await fs.mkdir(proofDir,{recursive:true});
 await captureRear(page,'after',proofDir);
 // Compare with the original overlay when its source is available in this checkout.
 const original=spawnSync('git',['show','8a857e5cb1d60324be01fa2a5fdab72070bfd7d3:src/walk/mct-repair/game.js'],{encoding:'utf8',windowsHide:true});
 if(original.status===0){
  const before=await browser.newPage();await setup(before,await fixtureBundle(original.stdout),errors);await captureRear(before,'before',proofDir);
 }else console.log('Baseline overlay is missing from Git history. Saved current captures.');
 assert.deepEqual(errors,[]);
 console.log(`Saved Service 3 Round 2 Rear screenshots to ${proofDir}.`);
}finally{await browser.close();}
