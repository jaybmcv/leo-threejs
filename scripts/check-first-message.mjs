// How long a page's messages to Leo live may be (server/message-limit.mjs). A member's first message carries their signed
// pass with every verified wallet, so it is taken up to 4,096 characters; every message after it, and any other message
// said first, keeps the bounds. The hellos here are built by the page's own encodeHello, with a pass signed as The
// Creamery signs one (net/pass.js), and read by the server's own verifier. Real sockets are in check-live-spatial-v2.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {HELLO_MOST,MESSAGE_MOST,tooLong} from '../server/message-limit.mjs';
import {encodeHello} from '../src/walk/net/live.js';
import {verifyPass} from '../src/walk/net/pass.js';
import {PROTOCOL} from '../src/walk/net/wire.js';

const iss='https://creamery.marscatsvoyage.com',aud='leo.marscatsvoyage.com',pair=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);
const b64=x=>Buffer.from(x).toString('base64url');
// long: the longest names Discord allows and an animated avatar; otherwise an ordinary member.
async function hello(wallets,long=false){
 const t=Math.floor(Date.now()/1000),id=long?'1234567890123456789':'880000000000000001';
 const claims={iss,aud,sub:'discord:'+id,discord:{id,username:long?'u'.repeat(32):'marscat',global_name:long?'N'.repeat(32):'Mars Cat',avatar:(long?'a_':'')+'0123456789abcdef'.repeat(2)},
  wallets:Array.from({length:wallets},(_,i)=>'0x'+(i+1).toString(16).padStart(40,'a')),iat:t,exp:t+600,jti:'01234567-89ab-cdef-0123-456789abcdef'};
 const head=b64(JSON.stringify({alg:'EdDSA',kid:'leo-pass-2026',typ:'JWT'}))+'.'+b64(JSON.stringify(claims));
 const pass=head+'.'+b64(new Uint8Array(await crypto.subtle.sign('Ed25519',pair.privateKey,Buffer.from(head))));
 return encodeHello({m:'hello',v:PROTOCOL,layout:2,layoutIdentity:'a'.repeat(64),key:'b'.repeat(64),name:long?'N'.repeat(24):'Mars Cat',hat:long,pass,invite:long?'i'.repeat(40):undefined});
}
console.log('wallets  first message, ordinary / longest member (characters)');
for(const n of [0,1,2,3,4,8,16,32]){
 const [plain,most]=[await hello(n),await hello(n,true)];
 console.log(String(n).padStart(7),String(plain.length).padStart(7),'/',most.length,plain.length>MESSAGE_MOST?'· over the old 1,024':most.length>MESSAGE_MOST?'· the longest over the old 1,024':'');
 for(const text of [plain,most]){
  assert(!tooLong({},text),`${n} wallets: ${text.length} characters is taken as a first message`);
  assert(Buffer.byteLength(text)<=HELLO_MOST,'and fits the websocket\'s own limit, in bytes');
  const who=await verifyPass(JSON.parse(text).pass,{key:async()=>pair.publicKey,iss,aud});assert.equal(who?.wallets.length,n,'every wallet reaches the server');
 }
}
console.log('PASS members with up to 32 wallets, the most a pass is read for, get aboard');

// One long message a connection, the first; then the limit in play, which nothing resets.
{const v={},text=n=>'x'.repeat(n);assert(!tooLong(v,text(HELLO_MOST)));assert(tooLong(v,text(MESSAGE_MOST+1)));assert(!tooLong(v,text(MESSAGE_MOST)));assert(tooLong(v,text(HELLO_MOST)));
 const w={};assert(!tooLong(w,'{}'));assert(tooLong(w,text(MESSAGE_MOST+1)),'a short first message uses up the long one');assert(tooLong({},text(HELLO_MOST+1)));
 assert.equal(MESSAGE_MOST,1024);assert.equal(HELLO_MOST,4096);console.log('PASS only a connection\'s first message may pass 1,024 characters, and none may pass 4,096');}

for(const f of ['live-core','live-core.authoring','live-core.prepared','live-core.public']){const s=await fs.readFile(`server/${f}.mjs`,'utf8');
 for(const piece of ["import {HELLO_MOST,tooLong} from './message-limit.mjs';","if(binary||tooLong(v,data)){tooBig(v,data.length);v.ws.close(1009,'too big');return;}",'maxPayload:HELLO_MOST,'])assert(s.includes(piece),f+': '+piece);
 assert(!s.includes('data.length>1024'),f);}
console.log('PASS all four server copies use it');
