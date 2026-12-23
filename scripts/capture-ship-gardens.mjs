import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {ANGLE,PLAYWRIGHT_FROM} from './chrome-setup.mjs';
const [url,destination,cameraFile,isolatedBuild]=process.argv.slice(2);if(!url||!destination||!cameraFile)throw Error('Expected debug walk URL, destination, and shared camera manifest');
const shots=(JSON.parse(await fs.readFile(cameraFile,'utf8'))).filter(r=>r.n===18&&r.key==='room'||r.n===9&&r.key==='cabin'||r.n===15&&r.key==='main'||r.n===17&&r.key==='main');
shots.push({n:15,key:'fig',at:[205.5,16.35,-2],yaw:70,pitch:14},{n:0,key:'palm',at:[46,-47.5,-56],yaw:32,pitch:8},{n:6,key:'lake',at:[-3,-19.64,-6.5],yaw:110,pitch:13},{n:6,key:'roof',at:[1,-19.65,3],yaw:3,pitch:75},{n:18,key:'upper-roof',at:[129.1,28.36,-16],yaw:274,pitch:32},{n:17,key:'garden4',at:[-59.5,24.36,28],yaw:11,pitch:14},{n:17,key:'blossom',at:[105.5,24.36,29],yaw:20,pitch:7},{n:6,key:'winter',at:[9,-19.64,5],yaw:45,pitch:27});
await fs.mkdir(destination,{recursive:true});const browser=await createRequire(PLAYWRIGHT_FROM)('playwright').chromium.launch({channel:'chrome',headless:true,args:[...ANGLE,'--ignore-gpu-blocklist','--enable-webgl']});
try{
 const ctx=await browser.newContext({viewport:{width:1050,height:642}});await ctx.routeWebSocket('**/*',s=>s.close());
 if(isolatedBuild){const names=new Set(await fs.readdir(isolatedBuild));await ctx.route('**/*',async route=>{const u=new URL(route.request().url()),file=u.pathname.slice(1);if(!names.has(file)||!file.match(/\.(html|js|json)$/))return route.continue();return route.fulfill({path:path.join(isolatedBuild,file),contentType:file.endsWith('.html')?'text/html':file.endsWith('.js')?'text/javascript':'application/json'});});}
 const pg=await ctx.newPage(),errors=[];pg.on('pageerror',e=>{errors.push(e.message);console.log('PAGE',e.message);});pg.on('console',m=>{if(/shader error|VALIDATE_STATUS/i.test(m.text())){errors.push(m.text());console.log(m.text());}});
 pg.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});
 await pg.addInitScript(()=>{window._gardenScenes=[];window.__THREE_DEVTOOLS__={dispatchEvent(e){if(e.type==='observe'&&e.detail.isScene)_gardenScenes.push(e.detail);}};});
 await pg.goto(url+'&time=day');await Promise.race([pg.locator('#who-board').waitFor({state:'visible',timeout:180000}),pg.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:180000})]);if(await pg.locator('#who-board').isVisible())await pg.locator('#who-board').click();await pg.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:190000});
 const skip=pg.getByRole('button',{name:'Skip tour',exact:true});if(await skip.isVisible())await skip.click();else await pg.keyboard.press('Escape');
 const selected=process.env.LEO_GARDEN_SHOTS?.split(',');const poses={};for(const r of shots.filter(r=>!selected||selected.includes(r.key))){
  await pg.evaluate(r=>{__walk.follow.mode=r.key==='room'||r.key==='cabin'?'third':'first';__walk.teleport(...r.at,r.yaw*Math.PI/180,r.pitch*Math.PI/180);},r);await pg.waitForTimeout(700);
  const key=r.n+'-'+r.key;
  poses[key]=await pg.evaluate(async ({n,key})=>{
   const {T,scene,camera,renderer}=__walk,garden=scene.userData.shipGardenFinish;
   const rays=[];if(n===18&&key==='room'){
    const objects=[];for(const s of _gardenScenes)s.traverseVisible(o=>{
     if(o.isMesh&&o.geometry?.attributes?.position?.count&&!o.isBatchedMesh&&(/garden|canop|shrub|plant|fern|foliage/i.test(o.name)))objects.push(o);});
    const ray=new T.Raycaster();for(const [px,py] of [[108,451],[120,220],[177,430],[305,435]]){
     ray.setFromCamera(new T.Vector2(px/1050*2-1,1-py/642*2),camera);
     const hits=ray.intersectObjects(objects,false).slice(0,5).map(x=>[x.object.name,x.object.parent?.name,x.instanceId,+x.distance.toFixed(2),x.point.toArray().map(v=>+v.toFixed(2))]);rays.push({px,py,hits});
    }
   }
   return {at:__walk.controller.position.toArray(),camera:camera.position.toArray(),frames:renderer.info.render.frame,finish:!!garden,rays};
  },r);
  await pg.screenshot({path:path.join(destination,key+'.jpg'),quality:89});
  console.log(key,JSON.stringify(poses[key]).slice(0,1900));
 }
 const report=await pg.evaluate(()=>__walk.scene.userData.shipGardenFinish?.report);
 await fs.writeFile(path.join(destination,'walk-proof.json'),JSON.stringify({url,isolatedBuild,poses,report,errors},null,2));if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
