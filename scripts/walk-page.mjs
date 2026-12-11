import {roomAsset,roomSource,publishRooms} from './walk-desktop-rooms.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {build} from './native-bundle.mjs';
import {planWalk} from './walk-plan.mjs';
import {v2} from './layout-selector.mjs';
import {v2Plugin} from './v2-plugin.mjs';
import {PAINTINGS} from '../src/walk/paintings.js';
import {COMICS} from '../src/walk/comics.js';
import {MUDWATER_ART} from '../src/walk/mudwater.js';
import {LONGBOARD_ART} from '../src/walk/longboard.js';
import {shipLog} from './ship-log.mjs';
import {withWalkHud} from './walk-hud-assets.mjs';
import {loadMedia} from './ship-log-media.mjs';

// Writes the "Walk around Leo" page (walk.html) and its content-hashed script next to the viewer. The partition plan
// (src/walk/partitions.js) is worked out here, from the same ship the page builds, and bundled as data, so visitors
// don't spend seconds rasterizing deck plans. Cosmo comes from the viewer's own hashed cosmo script; his emote clips
// are a hashed file of their own, fetched the first time one plays.
// LEO_LIVE_URL, when set, is the Leo live server the page joins (wss://.../live; server/leo-live.mjs); without it the walk
// is solo. The walk's paintings (src/walk/paintings.js) and comic pages (src/walk/comics.js) are hashed files of their own,
// fetched when a walker comes near or opens the book.
const WALK_SCRIPT=/^walk(-emotes|-crowd|-map|-hat|-art-[a-z0-9-]+|-reel|-atrium-pvs|-owner-bake)?\.[0-9a-f]{10}\.(js|json|png|glb|jpg|mp4)$/;
const WALK_LOGO=/^hydro-nip-main-logo\.[0-9a-f]{10}\.jpg$/;
const hashed=(stem,ext,data)=>`${stem}.${createHash('sha256').update(data).digest('hex').slice(0,10)}.${ext}`;
export async function writeWalkPage(out,{cosmo,manifest,debug=false,layoutOverride=null,walkOverride=null,sourceRef=null,sourceAdapters=undefined,profileMap=false,authoringWalk=false,preparedWalk=false,logMedia=undefined}){
 for(const name of await fs.readdir(out))if(roomAsset.test(name)||WALK_SCRIPT.test(name)||WALK_LOGO.test(name)||v2&&/^layout\.[0-9a-f]{16}\.\d+\.bin$/.test(name))await fs.rm(path.join(out,name));
 const logo=await fs.readFile('src/walk/assets/hydro-nip-main-logo.jpg'),logoName=hashed('hydro-nip-main-logo','jpg',logo);
 await fs.writeFile(path.join(out,logoName),logo);
 const emotes=await fs.readFile('src/walk/assets/cosmo-emotes.json'),emoteName=hashed('walk-emotes','json',emotes);
 await fs.writeFile(path.join(out,emoteName),emotes);
 // The crowd's loops recorded from the rig (scripts/bake-crowd-motion.mjs, src/walk/crowd-tier.js), fetched the first
 // time there is anyone beyond the nearest visitors.
 const crowd=await fs.readFile('src/walk/assets/crowd-motion.json'),crowdName=hashed('walk-crowd','json',crowd);
 await fs.writeFile(path.join(out,crowdName),crowd);
 // The captain's hat that testers wear (src/walk/hat.js, src/vendor/captain-hat), fetched the first time one is wanted.
 const hat=await fs.readFile('src/vendor/captain-hat/captains-hat.glb'),hatName=hashed('walk-hat','glb',hat);
 await fs.writeFile(path.join(out,hatName),hat);
 const finishAssets={};
 if(v2&&preparedWalk)for(const [key,stem,ext] of [['plates','ship-guide-panels','webp'],['zones','ship-guide-zones','png'],['apertures','ship-guide-apertures','json'],['prints','ship-panorama','webp'],['play','ship-playroom','webp'],['marine','ship-marine','webp'],['jasmine','ship-atrium-jasmine','webp'],['blooms','ship-atrium-blooms','webp'],['arbor','ship-atrium-arbor','webp'],['meadow','ship-atrium-meadow','webp'],['fir','ship-atrium-fir','webp']]){
  const bytes=await fs.readFile('src/brand/'+stem+'.'+ext),name=hashed(stem,ext,bytes);await fs.writeFile(path.join(out,name),bytes);finishAssets[key]=name;}
 const art=finishAssets.prints?{'ship-panorama.webp':finishAssets.prints,'ship-playroom.webp':finishAssets.play,'ship-marine.webp':finishAssets.marine,'ship-atrium-jasmine.webp':finishAssets.jasmine,'ship-atrium-blooms.webp':finishAssets.blooms,'ship-atrium-arbor.webp':finishAssets.arbor,'ship-atrium-meadow.webp':finishAssets.meadow,'ship-atrium-fir.webp':finishAssets.fir}:{};
 for(const file of [...PAINTINGS.map(p=>p.file),...COMICS.flatMap(c=>c.pages),...MUDWATER_ART,...LONGBOARD_ART]){const data=await fs.readFile('src/walk/art/'+file),name=hashed('walk-art-'+path.parse(file).name,path.extname(file).slice(1),data);await fs.writeFile(path.join(out,name),data);art[file]=name;}
 // The theatre screen's muted film loop (src/walk/theatre.js), fetched when a walker comes near.
 const reel=await fs.readFile('src/walk/art/theatre-loop.mp4'),reelName=hashed('walk-reel','mp4',reel);
 await fs.writeFile(path.join(out,reelName),reel);
 const walk=walkOverride||(v2?{plan:JSON.parse(await fs.readFile('output/leo-interior-v02/walk-plan.json','utf8')),map:await fs.readFile('output/leo-interior-v02/walk-map.png')}:await planWalk()),plan=JSON.stringify(walk.plan),mapName=hashed('walk-map','png',walk.map);
 await fs.writeFile(path.join(out,mapName),walk.map);
 // The ship log boards' list of changes (src/walk/changes-board.js), from git: scripts/ship-log.mjs.
 const suppliedMedia=logMedia||(v2?await(await import('./v2-ship-log-media.mjs')).v2ShipLogMedia():undefined);
 const {media,from}=suppliedMedia||loadMedia(),log=shipLog(process.cwd(),media);
 console.log(`ship log: ${log.length} changes, ${log.filter(e=>e.shots).length} with before-and-after pictures (from ${from})`);
 const data={'walk-partitions':plan,'walk-changes':JSON.stringify(log)};
 // The atrium PVS (scripts/walk-atrium-pvs.mjs), only where it was baked from this walk's colliders and atrium
 // (scripts/atrium-pvs-source.mjs); without it the sight rays answer as before.
 const pvs=v2&&preparedWalk?await(await import('./atrium-pvs-source.mjs')).publishedPvs({layoutText:layoutOverride?JSON.stringify(layoutOverride):await fs.readFile('output/leo-interior-v02/layout.json','utf8'),expectedSha256:manifest['walk-prepared']?.sha256}):null;
 const pvsName=pvs?.text?hashed('walk-atrium-pvs','json',pvs.text):'';
 if(pvsName)await fs.writeFile(path.join(out,pvsName),pvs.text);
 if(pvs)console.log('atrium PVS: '+(pvsName||'none, '+pvs.reason));
 const partitions={name:'walk-data',setup(b){b.onResolve({filter:/^walk-(partitions|changes)$/},a=>({path:a.path,namespace:'walk'}));b.onLoad({filter:/.*/,namespace:'walk'},a=>({contents:data[a.path],loader:'json'}));}};
 const result=await build({...profileMap?{sourcemap:'external',outfile:'walk.js'}:{},entryPoints:[sourceRef?'src/walk/main.js':authoringWalk?'src/walk/main.authoring.js':preparedWalk?'src/walk/main.public.js':'src/walk/main.js'],bundle:true,minify:true,format:'esm',write:false,target:'es2022',legalComments:'eof',define:{__SHIP_APERTURES__:JSON.stringify(finishAssets.apertures||''),__SHIP_PLATES__:JSON.stringify(finishAssets.plates||''),__SHIP_ZONES__:JSON.stringify(finishAssets.zones||''),__PREPARED_META__:JSON.stringify(manifest['walk-prepared']?.metadataFile||'world.json.gz'),__PREPARED_URL__:JSON.stringify((debug?'/base/':'./')+(manifest['walk-prepared']?.directory||'prepared-walk/')),__COSMO_SCRIPT__:JSON.stringify(cosmo),__HYDRO_NIP_MAIN_LOGO__:JSON.stringify(logoName),__EMOTES_URL__:JSON.stringify(emoteName),__CROWD_URL__:JSON.stringify(crowdName),__MAP_URL__:JSON.stringify(mapName),__HAT_URL__:JSON.stringify(hatName),__ART_URLS__:JSON.stringify(art),__REEL_URL__:JSON.stringify(reelName),__LIVE_URL__:JSON.stringify(process.env.LEO_LIVE_URL||''),__CREAMERY_URL__:JSON.stringify(process.env.LEO_CREAMERY_URL||'https://creamery.marscatsvoyage.com'),__ATRIUM_PVS_URL__:JSON.stringify(pvsName),__ATRIUM_PVS_KEY__:JSON.stringify(pvs?.key||''),__WALK_DEBUG__:String(debug)},plugins:[partitions,...(v2?[v2Plugin(layoutOverride||JSON.parse(await fs.readFile('output/leo-interior-v02/layout.json','utf8')),{sourceRef,preparedWalk,authoringWalk,...(sourceAdapters?{sourceAdapters}:{}),dataDirectory:out})]:[])]});
 const code=(result.outputFiles.find(f=>f.path.endsWith('.js'))||result.outputFiles[0]).text;
 if(code.includes('createDLCat('))throw new Error('The walk script must load Cosmo from its own file');
 if(!debug&&(code.includes('__walk')||code.includes('anchorTest')))throw new Error('The walk debug hook must not ship');
 const name=hashed('walk','js',code);if(profileMap){await fs.mkdir('output/phase3b/startup/maps',{recursive:true});await fs.writeFile('output/phase3b/startup/maps/'+name+'.map',result.outputFiles.find(f=>f.path.endsWith('.map')).contents);}await fs.writeFile(path.join(out,name),code);
 // The owner bake's file for this script (src/v2/owner-hiding.js): empty until scripts/walk-owner-bake.mjs fills it.
 if(v2&&preparedWalk){const {emptyOwnerBake,ownerBakeFile}=await import('../src/v2/owner-hiding.js');await fs.writeFile(path.join(out,ownerBakeFile(name)),JSON.stringify(emptyOwnerBake(name)));}
 let roomIndex=null;
 if(v2&&preparedWalk&&!debug&&!layoutOverride&&!walkOverride&&!sourceRef&&!authoringWalk&&!sourceAdapters){
  const source=await roomSource(manifest['walk-prepared']?.sha256,plan,await fs.readFile('output/leo-interior-v02/layout.json'));
  roomIndex=await publishRooms(out,name,source);
 }
 let html=(await fs.readFile('src/walk/walk.html','utf8')).replace('<script>/* BUNDLE */</script>',()=>`<script>LEO_WALK_BOOT("${name}")</script>`);
 if(v2&&preparedWalk)html=html.replace('This can take a few minutes: the whole ship is built on this device, using a few GB of memory. Keep this tab open, and if your browser says the page isn’t responding, choose Wait. Closing other tabs helps.','Loading the prepared ship and setting up the walk on this device. This can take longer on a slower connection or device. Keep this tab open; closing other tabs may help if memory is low.');
 if(html.includes('/* BUNDLE */'))throw new Error('walk.html lost its bundle placeholder');
 html=html.replace('<body>',()=>`<body><script>window.LEO_PUBLIC_ASSETS=${JSON.stringify(manifest)};${roomIndex?'window.LEO_DESKTOP_ROOMS='+JSON.stringify(roomIndex)+';':''}</script>`);
 const page=v2 ? await withWalkHud(html,out) : html;
 await fs.writeFile(path.join(out,'walk.html'),page);
 // The same walk for Otherside to load, Hub included: no Discord, no login (src/walk/net/otherside.js). It is walk.html as
 // published, marked before anything else runs; scripts/check-fast-release-v2.mjs holds the two pages to that.
 if(!page.includes('<head><script>'))throw new Error('walk.html lost its opening script');
 await fs.writeFile(path.join(out,'walkotherside.html'),page.replace('<head><script>',()=>'<head><script>window.LEO_OTHERSIDE=true;</script><script>'));
 return {walk:name,emotes:emoteName,map:mapName,atriumPvs:pvsName||null,bytes:code.length,...(v2?{corpus:{from,mediaSha256:createHash('sha256').update(JSON.stringify(media)).digest('hex'),mediaPRs:Object.keys(media).length,entries:log.length,queries:log.reduce((n,e)=>n+(e.go?1:0)+(e.shots||[]).filter(s=>s.at).length,0),provenance:suppliedMedia?.provenance||null}}:{})};
}
