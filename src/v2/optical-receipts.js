// A cached proof names each real wall it used. The caller checks those walls
// again before suppressing a submission. A failed lookup always renders more.
export function opticalReceipts(){
 let table=new WeakMap(),entries=0;
 const same=(a,b)=>a&&a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]&&a[3]===b[3]&&a[4]===b[4]&&a[5]===b[5];
 const hash=b=>{let k=17;for(let i=0;i<6;i++)k=Math.imul(k,16777619)^(b[i]*64|0);return k;};
 return {clear(){table=new WeakMap();entries=0;},
  read(o,b,e,near,far,frame){const a=table.get(o)?.get(hash(b));if(!a||!same(a.b,b)||a.near!==near||a.far!==far)return null;
   if(!a.ids&&frame-a.frame>3)return null;
   const q=a.q;return e[0]>=q[0]&&e[1]>=q[1]&&e[2]>=q[2]&&e[0]<=q[3]&&e[1]<=q[4]&&e[2]<=q[5]?a:null;},
  write(o,b,q,near,far,frame,ids){if(entries>44000){table=new WeakMap();entries=0;}let m=table.get(o);if(!m){table.set(o,m=new Map());}
   const k=hash(b);if(!m.has(k)){if(m.size>=768)m.delete(m.keys().next().value);else entries++;}m.set(k,{b:Array.from(b),q:Array.from(q),near,far,frame,ids});}
 };
}
export function translatedReceiver(b,eye,scope,out){
 for(let i=0;i<3;i++){out[i]=b[i]+(eye[i]-scope[i+3])-1e-7;out[3+i]=b[3+i]+(eye[i]-scope[i])+1e-7;}return out;
}
