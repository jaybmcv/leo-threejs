/* Copies the approved guide sources to the ship. Run with --check to detect drift. */
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const g=process.argv[2],check=process.argv.includes('--check'),out=p.resolve(__dirname,'../src/v2/liner-kit');
if(!g||g.startsWith('-'))throw Error('Usage: node scripts/sync-liner-kit.cjs <leo-finish-system directory> [--check]');
const hash=v=>crypto.createHash('sha256').update(v).digest('hex'),read=n=>fs.readFileSync(p.join(g,n)),write=(n,v)=>{let f=p.join(out,n);if(check){if(!fs.existsSync(f)||!fs.readFileSync(f).equals(Buffer.from(v)))throw Error('Kit drift: '+n);}else{fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,v);}};
const receipt={};for(const n of ['kit/finishes.mjs','kit/ceiling-standard.mjs','bridge/surface-kit.mjs','bridge/ceiling-ribs.mjs','bridge/liner-panel-kit.mjs']){const b=read(n);write(n,b);receipt[n]=hash(b)}
const source=read('bridge/bridge-ceiling.mjs').toString(),helpers=source.slice(source.indexOf('const scale='),source.indexOf('// The old survey')),tile=source.slice(source.indexOf(' function tile('),source.indexOf(' const highLimit='));
write('bridge/panel.mjs',`// Shared tile emitter extracted verbatim from the approved fittedCeiling().
// The adapter supplies its originally closed-over sinks and receipt.
import {K,section} from './surface-kit.mjs';
import {finishes} from '../kit/finishes.mjs';
const TAU=2*Math.PI,mix=(a,b,t)=>a+(b-a)*t,corners=[[0,0],[1,0],[1,1],[0,1]];
${helpers}
export function linerPanelEmitter(g,em,receipt){
 const liner=true,obs=false,F=finishes.liner,seam=0xa39a88,ink=0x897a65;
${tile}
 return tile;
}`);
receipt['bridge/bridge-ceiling.mjs']=hash(read('bridge/bridge-ceiling.mjs'));receipt.tileFunction=hash(tile);
const imgs={};for(const [k,n] of Object.entries({map:'kit-maps/liner.jpg',normalMap:'bridge/coating-normals.webp',roughnessMap:'bridge/coating-roughness.webp'})){let b=read(n);imgs[k]='data:image/'+(k==='map'?'jpeg':'webp')+';base64,'+b.toString('base64');receipt[n]=hash(b)}
write('atlas.mjs','// Original encoded bridge finish images; do not repaint. See provenance.json.\nexport const plates='+JSON.stringify(imgs)+';\n');


const garden=read('deck2/surfaces.mjs').toString();write('garden-floor.mjs',garden.slice(garden.indexOf('function circle('),garden.indexOf('export function gardenGround'))+garden.slice(garden.indexOf('export function gardenGround')).split('\n').slice(0,2).join('\n')+'\n');receipt['deck2/surfaces.mjs']=hash(garden);

const roomDeck=read('deck2/deck-two.mjs').toString(),basefit=read('deck2/basefit.mjs').toString(),bridgeFit=read('bridge/look-fittings.mjs').toString();
const flat=basefit.slice(basefit.indexOf('export function flat('),basefit.indexOf('export function strip(')),runner=roomDeck.slice(roomDeck.indexOf('function runner('),roomDeck.indexOf('function rim('));
const stripe=bridgeFit.slice(bridgeFit.indexOf('function stripe('),bridgeFit.indexOf('function arc(')),chevron=bridgeFit.split('\n').find(l=>l.includes('x-.75+k,z]')).trim().replace('for(const s of[-1,1])for(const x of[161.13,177.37,187.32]){const z=s*3.18;','{');
if(!chevron.startsWith('{for(const k'))throw Error('Bridge marking signature changed');
write('deck.mjs',"import {K} from './bridge/surface-kit.mjs';\n"+basefit.split('\n').find(s=>s.startsWith('export const C='))+'\n'+flat+'\nexport '+runner+'\n'+stripe+'\nexport function bridgeChevron(g,x,z,s){const brass=0xdfb879;'+chevron+'}\n');
for(const n of ['deck2/deck-two.mjs','deck2/basefit.mjs','bridge/look-fittings.mjs'])receipt[n]=hash(read(n));

write('provenance.json',JSON.stringify(receipt,null,2)+'\n');console.log(check?'Approved kit source and artwork match':'Approved kit refreshed');
