// Store each residual bound once. Millimetre-scale outward rounding permits
// additional normal draws and can never make a visibility certificate stronger.
const Q=512;
export function packRoomData(d){
 const dict=new Map(),boxes=[],encode=bb=>bb.map(b=>{const v=b.map((x,i)=>i<3?Math.floor(x*Q):Math.ceil(x*Q)),k=v.join('/');let n=dict.get(k);if(n===undefined){dict.set(k,n=boxes.length);boxes.push(v);}return n;}),entries=d.entries.map(e=>e.length<4?e:[e[0],e[1],null,encode(e[3]),...(e[4]?[e[4].map(([cs,b])=>[cs,encode(b)])]:[])]);
 return {...d,packedBounds:1,boxTable:boxes,entries};
}
export function readRoomData(d){if(!d||d.packedBounds===undefined)return d;
 if(d.packedBounds!==1||!Array.isArray(d.boxTable)||d.boxTable.length>1000000||!Array.isArray(d.entries)||d.entries.length>1000000)return null;
 const boxes=[];for(const b of d.boxTable){if(!Array.isArray(b)||b.length!==6||!b.every(Number.isSafeInteger)||b.some(x=>Math.abs(x)>32000000)||b[0]>b[3]||b[1]>b[4]||b[2]>b[5])return null;boxes.push(b.map(x=>x/Q));}
 const decode=ids=>Array.isArray(ids)&&ids.length<=32&&!ids.some(n=>!Number.isSafeInteger(n)||n<0||n>=boxes.length)?ids.map(i=>boxes[i]):null;
 const entries=[];for(const e of d.entries){if(!Array.isArray(e))return null;if(e.length<4){entries.push(e);continue;}
  const b=decode(e[3]);if(e[2]!==null||!b||e.length>5||e.length===4&&!b.length)return null;const next=[e[0],e[1],null,b];
  if(e.length===5){if(!Array.isArray(e[4])||e[4].length>8||!e[4].length)return null;const groups=[];for(const q of e[4]){if(!Array.isArray(q)||q.length!==2)return null;const a=decode(q[1]);if(!a?.length)return null;groups.push([q[0],a]);}next.push(groups);}entries.push(next);}
 const {packedBounds,boxTable,...rest}=d;return {...rest,entries};
}
