import {alignDesktopFrontages} from './desktop-frontage-lines.js';
// 2.65 m native panels, plus space for the wall skins and trim.
export const BAY=2.65, CLEAR=2*BAY, AXES=CLEAR+.28;
const locked=/d02-arrival|mudwater|d16-arena|d16-voyage-forum|d20-bridge|hydro-nip|aquarium|lifeboats-|d01-cargo-1$|d16-theater/;
const mm=n=>Math.round(n*1000)/1000;
export function passagePlan(layout){
 const specs=[],pairs=[],lines=[];
 for(const r of [...layout.rooms,...layout.fixedRooms||[]]){
  if(!r.polygon?.length||r.aggregate||r.openPlan||Math.abs(r.yaw||0)>.001)continue;
  const pts=r.polygon,xs=pts.map(v=>v[0]),zs=pts.map(v=>v[1]),b=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  const edges=[0,1,2,3].map(i=>pts.some((p,j)=>{let n=pts[(j+1)%pts.length],a=i<2?0:1;return Math.abs(p[a]-b[i])<.015&&Math.abs(n[a]-b[i])<.015&&Math.abs(n[1-a]-p[1-a])>2.2}));
  const allowed=edges.map((e,i)=>!!e&&!locked.test(r.id)&&!r.fixed&&(!r.assembly||/^garden-/.test(r.assembly))&&(!r.outer||i<2||r.side&&i===(r.side>0?2:3))&&(r.height<=4.1||/^garden-/.test(r.assembly||'')));
  specs.push({id:r.id,d:r.deck,b,allowed,cut:[0,0,0,0]});
 }
 for(let j=0;j<specs.length;j++)for(let k=j+1;k<specs.length;k++){
  const A=specs[j],B=specs[k];if(A.d!==B.d)continue;
  for(const q of [0,2]){const t=2-q;let a=A,b=B;if(a.b[q]>b.b[q])[a,b]=[B,A];
   const gap=b.b[q]-a.b[q+1],over=Math.min(a.b[t+1],b.b[t+1])-Math.max(a.b[t],b.b[t]);
   if(gap>=.70&&gap<AXES&&over>2.6){const da=q+1,db=q,n=+a.allowed[da]+ +b.allowed[db],needed=AXES-gap;
    if(n){const vals=[[a,da],[b,db]],caps=vals.map(([v,i])=>v.allowed[i]?Math.max(0,v.b[q+1]-v.b[q]-4.15-v.cut[i^1]):0),give=caps.map(c=>Math.min(needed/n,c));let remaining=needed-give[0]-give[1];for(let h=0;h<2;h++){const more=Math.min(remaining,caps[h]-give[h]);give[h]+=more;remaining-=more;}for(let h=0;h<2;h++){const [v,i]=vals[h];v.cut[i]=Math.max(v.cut[i],give[h]);}}
    pairs.push({a:a.id,b:b.id,deck:a.d,axis:q===0?'x':'z',before:mm(gap),f:[da,db]});}
   if(gap>=-.02&&gap<8.5)for(const i of [t,t+1]){const delta=a.b[i]-b.b[i];if(Math.abs(delta)>.06&&Math.abs(delta)<=.55){const m=i%2===0?(delta>0?b:a):(delta>0?a:b);if(m.allowed[i]){m.cut[i]=Math.max(m.cut[i],Math.abs(delta));lines.push([a.id,b.id,i]);}}}
  }
 }
 for(const s of specs){if(/^neighborhood-[0-9]+-(laundry|parcels)$/.test(s.id)){const delta=s.id.endsWith('-laundry')?-(AXES-2):(AXES-2);s.shiftZ=delta;s.cut[2]+=delta;s.cut[3]-=delta;}}
 // At each residential wing root the furnished housekeeping room forms both
 // a section of the ring wall and the entrance to the wing aisle. Match the
 // setback of the adjacent cabin entrances, keeping its opposite walls fixed.
 for(const s of specs)if(/^d(?:[6-9]|1[0-5])-housekeeping-/.test(s.id)){const inset=(AXES-2.6)/2;s.cut[1]=Math.max(s.cut[1],inset);const j=(s.b[2]+s.b[3])<0?2:3;s.cut[j]=Math.max(s.cut[j],inset);}
 // The locked round door projects 46 cm into the clubhouse passage.
 const club=specs.find(r=>r.id==='commons-1');if(club)club.cut[1]+=.36;
 // Preserve the fixed lounge glass and marble alcove beside the vault. Recess
 // the opposite garden frontage so its projection also has a two-panel aisle.
 const opposite=specs.find(r=>r.id==='commons-3');if(opposite)opposite.cut[0]+=1.40;
 const frontage=alignDesktopFrontages(layout,specs); for(const q of frontage.lines)lines.push([q.id,q.why,q.i]);
 const by=new Map(specs.map(x=>[x.id,x]));for(const p of pairs)p.after=mm(p.before+by.get(p.a).cut[p.f[0]]+by.get(p.b).cut[p.f[1]]);
 return {rooms:specs.filter(x=>x.cut.some(v=>v>.001)||x.id==='d01-new-7'),pairs,lines,frontage};
}
// Preserve the room centre and attached doorway hardware. Only the perimeter strip compresses.
export function passageAxis(n,lo,hi,a,b){
 const nearLo=n-lo,nearHi=hi-n;
 if(nearLo<nearHi&&a>0){const len=Math.min((hi-lo)*.49,Math.max(2.7,a+1.6));return n+a*Math.min(1,Math.max(0,1-Math.max(0,nearLo-.16)/len));}
 if(b>0){const len=Math.min((hi-lo)*.49,Math.max(2.7,b+1.6));return n-b*Math.min(1,Math.max(0,1-Math.max(0,nearHi-.16)/len));}return n;
}
