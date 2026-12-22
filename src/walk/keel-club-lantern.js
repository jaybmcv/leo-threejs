// Keel Club. The light runs above the port service line. A flush
// return near each core leaves the lift and both stair openings clear.
// The existing rib stations on the hull take the weight of the trough.
// Use the club's own unlit, two-sided sky draw for all the folds.
import * as T from 'three';
import {paint,rgb,inkScale} from '../album.js';

// One louvre setting for the full run, downwards, forward and to starboard.
// The crown of the 5.6 m palm reaches 2.85 m inboard on the
// 3.2 m landing. The full crown, trunk and foot meet there.
export const KEEL_KEY=Object.freeze({z:-6.4,dx:.904,dz:.509});
// Cross frames take every third pair of the existing side ribs, with
// the next full frame beyond the forward core.
export const spans=Object.freeze([-150,-114,-78,-42,-6,30,66,102,150,186]);

const tone=(first,second,mix)=>new T.Color(paint[first]).lerp(new T.Color(paint[second]),mix);
const stock=tone('warmPool','sunleaf',.45),dusk=tone('vellum','warmPool',.32);
const blue=tone('shade','ocean',.42),amber=tone('ochre','clay',.31);

// The auxiliary court light is carried outside the pair of tennis
// hangers. Leave the direction boards and the centre light clear.
export const sidelight=Object.freeze({
 x:-130.25,end:-114.,base:5.964,z:-7.45,slope:-.5115,half:2.62,
 bands:[-127.63,-121.2]
});
function courtLink(y,sheet,ceiling){
 const {x,end,base,z,slope,half,bands}=sidelight;
 const edge=(a,b,d=0)=>[a,y+base+d,z+slope*(a-x)+b];
 const A=x+.166,B=end-.166,w=half+.166;
 const face=(l,r,b,c,h,t,k)=>sheet(edge(l,b,h),edge(r,b,h),edge(l,c,t),edge(r,c,t),k);
 const cap=(l,a,b,c,d,k)=>sheet(edge(l,a,c),edge(l,b,c),edge(l,a,d),edge(l,b,d),k);
 // Fold two drop straps into the top of the housing, one directly
 // under the cross member, the other beside the lift opening.
 for(const u of [x+.83,end-.23]){
  const r=.104,h=ceiling-y-base-(u>end-.5?.62:.01);
  for(let k=0;k<4;k++){
   const a=k===0||k===3?-r:r,b=k<2?-r:r;
   const p=k===0||k===1?r:-r,q=k===1||k===2?r:-r;
   sheet(edge(u+a,b,.36),edge(u+p,q,.36),edge(u+a,b,h),edge(u+p,q,h),'ocean');
  }
 }
 face(A,B,-half,half,0,0,'opal');
 for(const s of [-1,1]){
  face(x,end,s*half,s*w,-.01,-.062,'key');
  face(x,end,s*w,s*w,-.062,.305,'ocean');
  face(x,end,s*w,s*w,.305,.38,'ochre');
 }
 face(x,end,-w,w,.38,.38,'watchBlue');
 for(const u of [x,end]){
  cap(u,-w,w,-.062,.38,'key');
  face(u===x?x:B,u===x?A:end,-w,w,-.062,0,'key');
 }
 for(const a of bands){
  face(a-.179,a+.179,-w,w,-.072,-.072,'ocean');
  for(const s of [-1,1]){
   cap(a+s*.179,-w,w,-.072,0,'key');
   face(a-.179,a+.179,s*w,s*(w+.02),-.072,.321,'ochre');
  }
 }
}

// The trunk is open at the shoulders. Its warm return lights the
// centre sheets up to the two folded gallery panels. One broad
// coaming follows the pool plan, with a large radius at either end.
// The raised light, struts and rings all share this one sky material.
export function keelSoffit(keel,[x0,x1,z]){
 const m=new T.MeshBasicMaterial({name:'Keel_club_sky',vertexColors:true,toneMapped:false,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
  s.uniforms.panelPen=inkScale;
  s.vertexShader='varying vec3 soffit;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nsoffit=position;');
  s.fragmentShader='varying vec3 soffit;uniform float panelPen;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(soffit.y>${(keel.ceiling-.005).toFixed(3)}){
    vec2 p=soffit.xz;
    vec2 d=abs(p-vec2(${((x0+x1)/2).toFixed(1)},0.))-vec2(${((x1-x0)/2-10).toFixed(1)},${(z-10).toFixed(1)});
    float rim=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-10.;
    float station=abs(mod(p.x+6.,36.)-18.);
    float run=abs(p.y-${'('+KEEL_KEY.z+')'});
    float turn=run-26.8+max(0.,station-12.)*.44;
    float gable=max(turn,min(abs(p.x)-124.,abs(p.x-171.)-23.));
    float lip=abs(p.y)-48.7;
    // Take the derivative before folding at the middle of a bay.
    // Equal steps on the two sides must not punch holes in a seam.
    vec4 q=vec4(rim,p.x,p.y,lip);
    vec4 pen=max(vec4(.0001),sqrt(dFdx(q)*dFdx(q)+dFdy(q)*dFdy(q)));
    float light=clamp(.5-gable/max(.0001,fwidth(gable)),0.,1.);
    float basin=clamp(.5-rim/pen.x,0.,1.);
    vec3 field=mix(diffuseColor.rgb,${rgb('vellum')},.61*(1.-light));
    field=mix(field,${rgb('sunleaf')},.54*basin);
    vec4 cut=abs(vec4(rim,station,run-15.2,lip))/pen;
    float groove=min(min(cut.x,cut.y),min(cut.z,cut.w));
    float seam=(1.-smoothstep(.12,1.09,groove/max(.38,panelPen)))
        *(1.-smoothstep(19.,54.,distance(soffit,cameraPosition)));
    diffuseColor.rgb=mix(field,${rgb('ink')},.78*seam);
   }
  `);
 };
 return m;
}

export function keelLantern(keel,half,skin){
 const pos=[],col=[],y=keel.ceiling,z=KEEL_KEY.z;
 const colors=new Map(Object.entries(paint).map(([k,v])=>[k,new T.Color(v)]));
 const point=(p,t)=>{pos.push(...p);(colors.get(t)??t).toArray(col,col.length);};
 const sheet=(a,b,c,d,t)=>{
  point(a,t);point(b,t);point(c,t);point(c,t);point(b,t);point(d,t);
 };
 // A paper field with a pale return over each gallery. Cut the original triangulated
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
  for(const [limit,tint] of [[-53,dusk],[51,stock]]){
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
 function section(x,f){
  return [[-width,0,'ocean'],[-width,.67,blue],[-4.46,.94,'key'],[-4.21,1.02,amber],
   [-4,1.02,'opal'],[3.89,1.02,'ochre'],
   [4.24,.93,'key'],[4.56,.86,'weft'],[width,.6,blue],[width,0]]
   .map(([a,d,t])=>[[x,y-d,z+a*f],t]);
 }
 function slats(a,b){
  for(let j=1;j<a.length;j++)sheet(a[j-1][0],b[j-1][0],a[j][0],b[j][0],a[j-1][1]);
 }
 for(const run of banks)for(let i=1;i<run.length;i++)slats(section(...run[i-1]),section(...run[i]));
 for(const run of banks)for(const edge of [run[0],run.at(-1)]){
  const end=section(...edge);
  for(let i=2;i<end.length-1;i++){
   const [x,h,v]=end[i-1][0],w=end[i][0][2];
   sheet([x,y,v],[x,y,w],end[i-1][0],end[i][0],i<4||i>5?'ocean':'ochre');
  }
 }

 // Each deep heel meets one side of the lamp. Let the soffit
 // spring up across the open water and broaden over the banks.
 // End the two halves at the lamp's return instead of laying a
 // second dark collar over all nine folds of the lit run.
 for(const x of spans){
  const main=Math.abs(x)<124||x===186;
  for(const s of [-1,1]){
   const end=s*(Math.min(half(x-.7,y-1.68),half(x+.7,y-1.68))-.34);
   const rail=main?z+s*(width-.11):x===150?z+s*3.46:z;
   const points=[[rail,main?1.47:.64],[rail+s*5.6,.83],[s*24,.46],
                 [s*36,.82],[s*46.4,1.68],[end,.51]];
   const profile=(v,d)=>[[-.46,0,blue],[-.46,d,'key'],
    [.51,d,'ocean'],[.51,0]].map(([u,h,t])=>[[x+u,y-h,v],t]);
   for(let i=1;i<points.length;i++){
    const a=profile(...points[i-1]),b=profile(...points[i]);
    for(let j=1;j<a.length;j++)sheet(a[j-1][0],b[j-1][0],a[j][0],b[j][0],a[j-1][1]);
   }
   const a=profile(...points[0]);
   sheet(a[0][0],a[1][0],a[3][0],a[2][0],'ocean');
  }
 }
 courtLink(keel.floor,sheet,y);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 return g;
}

// The opal is a continuous folded sheet, pinched at the ends.
// Project the two light lips down the same louvre vector as the
// club shadows. The transverse ribs stop at its sides. Keep the
// timber at the outer banks and the terrace floor out of this mask.
export const opalFoot=keel=>`
// The same stripe as the link above. Reverse the lamp vector at
// the height of the receiver, including its raised court finish.
// Two steel straps block the light. Keep the board joints visible.
vec2 courtLinkLight(vec3 at){
 if(at.y>${(keel.floor+.14).toFixed(2)})return vec2(0.);
 vec2 p=at.xz-vec2(${KEEL_KEY.dx},${KEEL_KEY.dz})*
  (${(keel.floor+sidelight.base).toFixed(3)}-at.y);
 float v=p.y-(${sidelight.z})-(p.x-(${sidelight.x}))*(${sidelight.slope});
 float a=min(p.x-(${sidelight.x+.166}),(${sidelight.end-.166})-p.x);
 float b=${sidelight.half}-abs(v);
 float strap=min(abs(p.x-(${sidelight.bands[0].toFixed(3)})),abs(p.x-(${sidelight.bands[1].toFixed(3)})))-.179;
 vec2 px=max(vec2(.0005),fwidth(vec2(p.x,v)));
 float pool=clamp(.5+min(a/px.x,b/px.y),0.,1.);
 float solid=clamp(.5-strap/px.x,0.,min(1.,.358/px.x));
 return vec2(pool*(1.-solid),pool*solid);
}
// Project the tennis index and its cap back against the end
// of the lit run. The bright return stays below dark line paint.
float indexShade(vec3 at){
 float drop=(at.x+114.)/${KEEL_KEY.dx};
 vec2 q=vec2(at.z+8.9-${KEEL_KEY.dz}*drop,at.y-(${(keel.floor+4.625).toFixed(3)})+drop);
 vec2 inside=(vec2(3.39,.905)-abs(q))/max(vec2(.001),fwidth(q));
 return clamp(.5+min(inside.x,inside.y),0.,1.);
}
float keelOpal(vec3 at){
 vec2 q=at.xz-vec2(0.,${KEEL_KEY.z})-vec2(${KEEL_KEY.dx},${KEEL_KEY.dz})*(${(keel.ceiling-1.01).toFixed(2)}-at.y);
 vec2 px=max(vec2(.001),fwidth(q));
 // Straight centre section with the lead-in over the court and
 // taper over the fairway. No light through either lift core.
 float range=abs(q.x-171.)-24.;
 float cap=min(abs(q.x)-124.,range);
 float f=1.-.72*clamp(1.+cap*.127,0.,1.);
 float rim=abs(q.y+.26*f)-3.65*f;
 return clamp(min(-cap/px.x,-rim/px.y)+.5,0.,1.);
}
`;
