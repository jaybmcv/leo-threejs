// Exercise the same compact desktop tables the public decoder accepts.
// Small starts and callers that do not ask for turns keep the one-shot reader.
import assert from 'node:assert/strict';
import {readMetadata} from '../src/v2/prepared-codec.public.js';
const data=s=>new TextEncoder().encode(s),plain=s=>JSON.parse(s);
const root='{"version":1,',geo=i=>({name:'',type:'BufferGeometry',attributes:{position:{array:i,itemSize:3}}});
let count=0;
const turn=async()=>{count++;};
async function compare(s,large=true){
 const bytes=data(s);
 count=0;
 assert.deepEqual(await readMetadata(bytes,turn),plain(s));
 assert.equal(count>0,large);
}
await compare('{"ship":{"root":"ok"}}',false);
const filler='x'.repeat(8*1024*1024);
const one=geo(1);one.attributes.text=filler+' / Équipage • 🌔';
const body=JSON.stringify({geometries:[one,geo(2),geo(3)],materials:[{name:'a ,"ship":'}],source:{root:'01',nodes:[]},ship:{},colliders:{bands:[[3,2]],movers:[]},rest:[1,2]});
const text=root+body.slice(1);
await compare(text);
assert.ok(count>=8,'a large geometry list yields between records');
count=0;
assert.deepEqual(await readMetadata(data(text)),plain(text));
assert.equal(count,0);
// Equal-looking nested keys are not top-level boundaries. Keep duplicate
// keys, inherited names, Unicode, optional fields and pretty data intact.
await compare(root+'"nested":'+body+',"__proto__":{"keep":true},"version":2}');
await compare(JSON.stringify(plain(text),null,2));
await compare(root+'"pad":"'+filler+'","geometries":[],"rest":[]}');
await assert.rejects(readMetadata(data(text.slice(0,-1)),turn),SyntaxError);
// Cross the reader's first byte boundary just before a comma in a
// value and in the middle of a multibyte character next to a marker.
{
 const start='{"version":1,"comment":"';
 const tail='",'+JSON.stringify({geometries:[geo(2)],materials:[{label:'Montée'}],source:{root:'Hôtel'},ship:{},colliders:{bands:[]},rest:[]}).slice(1);
 for(const offset of [0,2,5,8]){
  const s=start+filler.slice(start.length+offset)+'🌔,é'+tail;
  await compare(s);
  assert.ok(count>=7,'a complete compact stream keeps its turns');
 }
 const malformed=start+filler+tail;
 await assert.rejects(readMetadata(data(malformed.slice(0,-2)),turn),SyntaxError);
 await compare(malformed.replace(',"materials"',',"extra":1,"materials"'));
}
const syntax=new SyntaxError('page turn failed');
let attempts=0;
await assert.rejects(readMetadata(data(text),async()=>{if(++attempts===3)throw syntax;}),e=>e===syntax);

const failure=Error('cancelled');
await assert.rejects(readMetadata(data(text),async()=>{throw failure}),e=>e===failure);
console.log('Desktop metadata: native parse parity, turns on large tables, no lost keys or swallowed failures.');
