import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {ANGLE,PLAYWRIGHT_FROM} from './chrome-setup.mjs';
const [url,destination]=process.argv.slice(2);if(!url||!destination)throw Error('Expected desktop debug walk URL and screenshot destination');
const shots=[{n:17,key:'cherry',at:[105.5,24.36,29],yaw:20,pitch:7},{n:17,key:'neighborhood',at:[-59.5,24.36,28],yaw:11,pitch:14},{n:0,key:'palm',at:[46,-47.5,-56],yaw:32,pitch:8},{n:6,key:'water',at:[38,-19.64,-7],yaw:122,pitch:-6},{n:6,key:'lawn',at:[-47,-19.64,-6],yaw:180,pitch:-5},{n:6,key:'avenue',at:[-2,-19.64,1],yaw:267,pitch:9},{n:6,key:'island',at:[44,-19.64,-35.5],yaw:0,pitch:18},{n:9,key:'atrium-far',at:[-33,-7.64,-46],yaw:45,pitch:-12},{n:2,key:'arrival-control',at:[-149,-35.65,0],yaw:30,pitch:0}];
await fs.mkdir(destination,{recursive:true});const browser=await createRequire(PLAYWRIGHT_FROM)('playwright').chromium.launch({channel:'chrome',headless:true,args:[...ANGLE,'--ignore-gpu-blocklist','--enable-webgl']});
try{
 const ctx=await browser.newContext({viewport:{width:1050,height:642}});await ctx.routeWebSocket('**/*',s=>s.close());
 const pg=await ctx.newPage(),errors=[];pg.on('pageerror',e=>{errors.push(e.message);console.log('PAGE',e.stack);});pg.on('console',m=>{if(/shader error|VALIDATE_STATUS/i.test(m.text())){errors.push(m.text());console.log(m.text());}});
 pg.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});

 await pg.goto(url+'&time=day');await Promise.race([pg.locator('#who-board').waitFor({state:'visible',timeout:180000}),pg.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:180000})]);if(await pg.locator('#who-board').isVisible())await pg.locator('#who-board').click();await pg.waitForFunction(()=>document.body.dataset.ready==='1'||document.body.innerText.includes('The walk could not finish loading'),null,{timeout:190000});if(!await pg.evaluate(()=>document.body.dataset.ready==='1'))throw Error(errors.join(' / ')||'Walk initialization failed');
 const skip=pg.getByRole('button',{name:'Skip tour',exact:true});if(await skip.isVisible())await skip.click();else await pg.keyboard.press('Escape');
 await pg.addStyleTag({content:'body *{visibility:hidden!important}#viewport>canvas{visibility:visible!important}'}); const selected=process.env.LEO_GARDEN_SHOTS?.split(',');const poses={};for(const r of shots.filter(r=>!selected||selected.includes(r.key))){
  await pg.evaluate(r=>{__walk.follow.mode=r.key==='room'||r.key==='cabin'?'third':'first';__walk.teleport(...r.at,r.yaw*Math.PI/180,r.pitch*Math.PI/180);},r);await pg.waitForTimeout(1600);
  await pg.evaluate(async()=>{const R=__walk.renderer,prev=R.renderBufferDirect,found=new Map(),f=R.info.render.frame;
   R.renderBufferDirect=function(...args){const [, ,g,m,o]=args,name=o?.name||'',mat=m?.name||'';
    if(/twig and blossom|branching bark|waterworn|garden|lake_water|pond_water|short_grass|palm/i.test(name+' '+mat)){
     const k=name+' | '+mat,old=found.get(k)||0;found.set(k,old+1);}
    return prev.apply(this,args);};
   try{await new Promise(resolve=>{const next=()=>{if(R.info.render.frame>=f+3)return resolve();requestAnimationFrame(next);};next();});}
   finally{R.renderBufferDirect=prev;}window.natureDraws=Object.fromEntries(found);
  });
  const key=r.n+'-'+r.key;
  poses[key]=await pg.evaluate(async ({n,key})=>{
   const {scene,camera,renderer}=__walk,garden=scene.userData.shipGardenFinish;
   return {at:__walk.controller.position.toArray(),camera:camera.position.toArray(),frames:renderer.info.render.frame,finish:!!garden,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,water: garden?.report?.water,framesWater:garden?.report?.waterSeconds,drawn:window.natureDraws};
  },r);
  await pg.screenshot({path:path.join(destination,key+'.jpg'),quality:89});
  if(r.key==='water'){await pg.waitForTimeout(1200);await pg.screenshot({path:path.join(destination,key+'-motion.jpg'),quality:89});}
  console.log(key,JSON.stringify(poses[key]).slice(0,1900));
 }
 const report=await pg.evaluate(()=>__walk.scene.userData.shipGardenFinish?.report);
 await fs.writeFile(path.join(destination,'walk-proof.json'),JSON.stringify({url,poses,report,errors},null,2));if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
