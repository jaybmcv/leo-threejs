// Keel Club. The light runs above the port service line. A flush
// return near each core leaves the lift and both stair openings clear.
// The existing rib stations on the hull take the weight of the trough.
// Use the club's own unlit, two-sided sky draw for all the folds.
import * as T from 'three';
import {paint} from '../album.js';

// One louvre setting for the full run, downwards, forward and to starboard.
// The crown of the 5.6 m palm reaches 2.85 m inboard on the
// 3.2 m landing. The full crown, trunk and foot meet there.
export const KEEL_KEY=Object.freeze({z:-6.4,dx:.904,dz:.509});
// Cross frames take every third pair of the existing side ribs, with
// the next full frame beyond the forward core.
export const spans=Object.freeze([-150,-114,-78,-42,-6,30,66,102,150,186]);

const tone=(first,second,mix)=>new T.Color(paint[first]).lerp(new T.Color(paint[second]),mix);
const stock=tone('warmPool','sunleaf',.36),rose=tone('warmPool','roseClay',.24);
const dusk=tone('heather','fawn',.57);
const blue=tone('shade','ocean',.42),amber=tone('ochre','clay',.31);

export function keelLantern(keel,half,skin){
 const pos=[],col=[],y=keel.ceiling,z=KEEL_KEY.z;
 const colors=new Map(Object.entries(paint).map(([k,v])=>[k,new T.Color(v)]));
 const point=(p,t)=>{pos.push(...p);(colors.get(t)??t).toArray(col,col.length);};
 const sheet=(a,b,c,d,t)=>{
  point(a,t);point(b,t);point(c,t);point(c,t);point(b,t);point(d,t);
 };
 // The warm centre meets two aprons. Cut the original triangulated
 // panel, including its holes, only where the stock actually changes.
 const old=skin.index?skin.toNonIndexed():skin,p=old.attributes.position;
 function cut(q,limit,less){
  const v=[];
  for(let i=0;i<q.length;i++){
   const a=q[i],b=q[(i+1)%q.length],A=a[2]<limit,B=b[2]<limit;
   if(A===less)v.push(a);
   if(A!==B){
    const u=(limit-a[2])/(b[2]-a[2]);
    v.push([a[0]+(b[0]-a[0])*u,y,limit]);
   }
  }
  return v;
 }
 function panel(q,t){
  for(let i=2;i<q.length;i++){point(q[0],t);point(q[i-1],t);point(q[i],t);}
 }
 for(let i=0;i<p.count;i+=3){
  let q=[i,i+1,i+2].map(k=>[p.getX(k),y,p.getZ(k)]);
  for(const [limit,tint] of [[-53,dusk],[-27,rose],[22,stock],[51,rose]]){
   if(q.every(a=>a[2]>=limit))continue;
   if(q.every(a=>a[2]<=limit)){panel(q,tint);q=[];break;}
   panel(cut(q,limit,true),tint);
   q=cut(q,limit,false);
  }
  panel(q,dusk);
 }
 if(old!==skin)old.dispose();skin.dispose();

 // The opal is pitched in a recessed channel. The two rolled sides
 // run into a narrow closed end. The broad face is clear the full
 // length of a court. A few hoops hold it at the transverse ribs.
 const width=4.9;
 const banks=[[[-124,.28],[-122,.69],[-119,.92],[-114,1],[-78,1],[-42,1],[-6,1],
  [30,1],[66,1],[102,1],[114,1],[119,.92],[122,.69],[124,.28]],
  [[147,.28],[149,.67],[152,.92],[155,1],[186,1],[190,.92],[193,.68],[195,.28]]];
 function section(x,f,hoop){
  const u=hoop ? .38 : 0;
  return [[-width,0,'ocean'],[-width,.67,blue],[-4.46,.94,'key'],[-4.21,1.02,amber],
   [-4,1.02,'sunleaf'],[-3.52,.86,'opal'],[2.95,1.16,'chalk'],[3.89,.93,'ochre'],
   [4.24,.93,'key'],[4.56,.86,'weft'],[width,.6,blue],[width,0]]
   .map(([a,d,t])=>[[x,y-d-u,z+a*f],t]);
 }
 function slats(a,b,hoop=false){
  for(let j=1;j<a.length;j++){
   const t=hoop?(j<=3||j>=9?'ink':j===4||j===8?'clay':'ocean'):a[j-1][1];
   sheet(a[j-1][0],b[j-1][0],a[j][0],b[j][0],t);
  }
 }
 for(const run of banks)for(let i=1;i<run.length;i++)slats(section(...run[i-1]),section(...run[i]));
 for(const run of banks)for(const edge of [run[0],run.at(-1)]){
  const end=section(...edge);
  for(let i=2;i<end.length-1;i++){
   const [x,h,v]=end[i-1][0],w=end[i][0][2];
   sheet([x,y,v],[x,y,w],end[i-1][0],end[i][0],i<4||i>7?'ocean':'ochre');
  }
 }

 // The underside is a single shade return. Where a rib reaches the
 // river it deepens and turns up to the porthole wall. The outer ends
 // sit inboard of the changing hull section at their own height.
 for(const x of spans){
  const main=Math.abs(x)<124||x===186;
  if(main){
   const back=section(x-.52,1,true),lip=section(x+.44,1,true);
   slats(back,lip,true);
   // Downturned louvre. From aft, one opal below a dark comb.
   for(let j=1;j<back.length;j++){
    for(const [side,bank] of [[-1,back],[1,lip]]){
     const e=bank[j-1][0],f=bank[j][0];
     const up=([X,h,Z])=>[X-side*.14,h+.395,Z];
     sheet(up(e),up(f),e,f,j<3||j>9?'key':side>0?blue:'ochre');
    }
   }
  }
  for(const s of [-1,1]){
   const end=s*(Math.min(half(x-.7,y-1.68),half(x+.7,y-1.68))-.34);
   const rail=main?z+s*(width-.06):x===150?z+s*3.46:z;
   const points=[[rail,main ? 1.49 : .63],[rail+s*2.75,main ? 1.68 : .63],
    [rail+s*5,main ? 1.17 : .63],[s*22,.52],[s*33,.74],[s*41,1.42],
    [s*47,1.68],[s*53,1.12],[s*57,.69],[end,1.52]];
   const profile=(v,d)=>[[-.46,0,'ocean'],[-.46,d*.76,'key'],[-.43,d,'lavender'],
    [.6,d,'shade'],[.67,d*.78,'sky'],[.67,0]].map(([u,h,t])=>[[x+u,y-h,v],t]);
   for(let i=1;i<points.length;i++){
    const a=profile(...points[i-1]),b=profile(...points[i]);
    for(let j=1;j<a.length;j++)sheet(a[j-1][0],b[j-1][0],a[j][0],b[j][0],a[j-1][1]);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 return g;
}

// The opal is a continuous folded sheet, pinched at the ends.
// Project the two light lips down the same louvre vector as the
// club shadows. The collars close the sheet every 36m. Keep the
// timber at the outer banks and the terrace floor out of this mask.
export const opalFoot=keel=>`
float keelOpal(vec3 at){
 vec2 q=at.xz-vec2(0.,${KEEL_KEY.z})-vec2(${KEEL_KEY.dx},${KEEL_KEY.dz})*(${(keel.ceiling-1.01).toFixed(2)}-at.y);
 vec2 px=max(vec2(.001),fwidth(q));
 // Straight centre section with the lead-in over the court and
 // taper over the fairway. No light through either lift core.
 float range=abs(q.x-171.)-24.;
 float cap=min(abs(q.x)-124.,range);
 float f=1.-.72*clamp(1.+cap*.127,0.,1.);
 float rim=abs(q.y+.26*f)-3.65*f;
 float rib=q.x>146.?q.x-186.:mod(q.x+24.,36.)-18.;
 float bracket=abs(rib+.04)-.48;
 float slot=clamp(min(-cap/px.x,-rim/px.y)+.5,0.,1.);
 float seam=clamp(.5-bracket/px.x,0.,min(1.,.99/px.x));
 return slot*(1.-seam);
}
`;
