import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';
import {fixtureUV} from './ship-fixture-atlas.js';

// The lounge group uses the prepared seat and table frames. All positions
// are in metres, +Z along the seated passenger's gaze.
const lamps=new WeakMap();
export function observatoryTableMaterial(base){
 if(lamps.has(base))return lamps.get(base);
 const m=base.clone();m.name='Observatory / opal lamp and woven wool';
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 loungePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloungePoint=position;');
  s.fragmentShader='varying vec3 loungePoint;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 vec3 p=loungePoint;
 if(p.y<-.58){
  vec2 v=(p.xz+vec2(0.,.984))/vec2(1.89,1.97);
  float outer=length(v),aa=max(.0005,length(fwidth(v))*.44);
  vec2 a=mat2(.75,.661,-.661,.75)*v,b=mat2(.84,-.543,.543,.84)*v;
  float stroke=min(abs(outer-.95)-.005,abs(outer-.919)-.002);
  stroke=min(stroke,.365*abs(length(a*vec2(1.175,2.74))-1.)-.0023);
  stroke=min(stroke,.342*abs(length(b*vec2(1.24,2.93))-1.)-.0023);
  stroke=min(stroke,min(length(a-vec2(.851,0.)),length(b-vec2(-.806,0.)))-.019);
  diffuseColor.rgb=mix(vec3(.49,.338,.18),diffuseColor.rgb,smoothstep(-aa,aa,stroke));
 }else{
  float k=length(p.xz-vec2(-.385,.052));
  if(p.y>.437&&k<.158)totalEmissiveRadiance+=vec3(1.32,.854,.394);
  if(p.y>.03&&p.y<.18)totalEmissiveRadiance+=vec3(.164,.069,.018)*exp(-k*k*8.);
  if(p.y>.034&&p.y<.043){
   float plant=distance(p.xz,vec2(.368,.031));
   diffuseColor.rgb*=1.-.70*exp(-52.*plant*plant)-.24*exp(-16.*dot(p.xz,p.xz));
  }
 }`);
 };
 m.onBeforeCompile.desktopRigid=true;
 m.customProgramCacheKey=()=>'Leo observatory wool 1';lamps.set(base,m);return m;
}
export function overlookFitting(dst,part,blue,group){
 const cloth=group==='dining'?({'Ocean Liner':'clay','White Refit':'sage','Flight Test':'ocean','Observatory':'midnight'})[blue]:group==='overlook'?'midnight':group==='reading'?'clay':blue==='Ocean Liner'?'juniper':'sage';
 const box=(a,b,c,x,y,z,skin,r=0)=>appendBox(dst,[a,b,c],[x,y,z],blue,skin,null,r);
 const put=(geo,skin)=>{
  geo.computeBoundingBox();appendRange(dst,geo,0,geo.index.count,blue,skin,geo.boundingBox);geo.dispose();
 };
 function turn(x,z,sections,n=24,scale=1){
  // bottom to top, outer contour, shade rolled in toward the stem
  const g=new T.LatheGeometry(sections.map(([y,r])=>new T.Vector2(r,y)),n);
  g.scale(1,1,scale);g.translate(x,0,z);g.computeBoundingBox();
  for(let i=1;i<sections.length;i++)for(let j=0;j<n;j++)
   appendRange(dst,g,((sections.length-1)*j+i-1)*6,6,blue,sections[i][2]==='midnight'?cloth:sections[i][2],g.boundingBox);
  g.dispose();
 }
 if(part==='seat'){
  turn(0,0,[[-.08,0],[-.08,.248,'graphite'],[-.063,.308,'oak'],[-.046,.316,'brass'],[-.032,.312,'oak'],[-.018,.314,'midnight'],[.045,.316,'midnight'],[.052,.315,'brass'],[.073,.288,'midnight'],[.08,.202,'midnight'],[.08,0,'midnight']],28,.96);
 }else if(part==='pedestal'){
  turn(0,0,[[-.2,0],[-.2,.162,'graphite'],[-.184,.162,'aluminium'],[-.17,.123,'brass'],[-.156,.068,'stainless'],[-.127,.044,'stainless'],[.144,.044,'stainless'],[.164,.066,'brass'],[.192,.14,'aluminium'],[.21,.14,'graphite'],[.21,0,'graphite']]);
 }else if(part==='back'){
  // A swept plywood shell with curled ends. Curved rows share normals at
  // the chamfer. The interior is channelled separately from the timber.
  const plan=[[-.006,.316,'oak'],[.01,.343,'oak'],[.838,.364,'walnut'],[.866,.361,'brass'],[.875,.35,'walnut'],[.874,.337,'midnight'],[.97,.333,'midnight'],[1,.31,'midnight'],[.95,.28,'midnight'],[.14,.266,'midnight'],[.05,.28,'midnight'],[-.006,.316,'walnut']];
  const n=group==='dining'?28:56,m=plan.length;
  const point=(i,j)=>{
   const a=(i/n-.5)*3.6,s=Math.abs(2*i/n-1),[t,r]=plan[j];
   const h=.465-.239*s**2.4-.051*s**18;
   const radius=r+(j===8||j===9?.01*Math.cos(i*Math.PI/2):0);
   return [radius*Math.sin(a),-.284+h*t,.30-radius*Math.cos(a)];
  };
  const p=[],ix=[];
  for(let j=0;j<m;j++){
   for(let i=0;i<=n;i++){
    p.push(...point(i,j));
    if(j&&i){const k=j*(n+1)+i;ix.push(k-n-2,k,k-n-1,k-n-2,k-1,k);}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();
  for(let j=1;j<m;j++)appendRange(dst,g,(j-1)*n*6,n*6,blue,plan[j][2]==='midnight'?cloth:plan[j][2],g.boundingBox);
  g.dispose();
  for(const i of [0,n]){
   const pts=plan.slice(0,-1).map((_,j)=>point(i,j)),cap=[];
   for(let j=1;j<pts.length-1;j++)cap.push(0,j,j+1);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.setIndex(i?cap:cap.reverse());g.computeVertexNormals();put(g,cloth);
   const s=i?1:-1;
   put(new T.CylinderGeometry(.024,.024,.012,14).rotateZ(Math.PI/2).translate(.349*s,-.18,.238),'brass');
  }
 }else if(part==='book'){
  // Two slim books with an illustrated jacket. Leave a margin for the light.
  for(const [j,skin] of ['midnight','clay'].entries()){
   const y=-.033+.035*j;
   box(.282,.033,.204,.041-j*.021,y,-.026,skin,.005);
   box(.266,.024,.20,.042-j*.021,y,-.031,'down');
   box(.011,.031,.20,-.098-j*.021,y,-.026,skin,.002);
  }
  box(.251,.005,.16,.019,.02,-.026,'nocturne');
 }else if(part==='table'){
  turn(0,0,[[-.594,0],[-.594,.295,'graphite'],[-.564,.289,'stainless'],[-.532,.195,'walnut'],[-.477,.162,'walnut'],[-.12,.133,'walnut'],[-.048,.245,'walnut'],[-.043,.532,'graphite'],[-.035,.61,'walnut'],[.011,.624,'walnut'],[.02,.623,'brass'],[.036,.604,'walnut'],[.04,0,'walnut']],36,.796);
  const x=-.385,z=.052;
  turn(x,z,[[.04,0],[.04,.099,'graphite'],[.064,.096,'brass'],[.077,.056,'brass'],[.086,.014,'brass'],[.407,.014,'brass'],[.423,.057,'brass'],[.425,.145,'lamp'],[.438,.151,'brass'],[.49,.145,'opal'],[.545,.111,'opal'],[.574,.071,'opal'],[.59,.004,'opal'],[.59,0,'brass']]);
  turn(.368,.031,[[.04,0],[.04,.067,'brass'],[.076,.086,'brass'],[.19,.098,'creamCloth'],[.20,.1,'brass'],[.202,0,'walnut']],14);
  const leaves=[],idx=[];
  for(let j=0;j<27;j++){
   const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a),s=(j%5)/4,r=.074+s*.112,h=.294-.17*s;
   const n=leaves.length/3;
   for(const [u,v,l] of [[.023,0,-.012],[r*.51,-.032,h*.73],[r*.52,.001,h*.94],[r*.51,.032,h*.73],[r,0,h*(1.08-.62*s)]]){
    leaves.push(.368+u*dx-v*dz,.20+l,.031+u*dz+v*dx);
   }
   for(const t of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]])idx.push(...t.map(e=>e+n));
  }
  for(let j=0;j<2;j++){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(leaves,3));g.setIndex(j?idx.slice().reverse():idx);g.computeVertexNormals();put(g,j?'cropOuter':'cropHeart');
  }
  if(group==='waiting'){
   const first=dst.p.length;
   overlookFitting(dst,'book',blue,group);
   for(let i=first+1;i<dst.p.length;i+=3)dst.p[i]+=.09;
  }
  if(group!=='overlook')return;
  // The native floor face is 6 mm above its datum. Each woven oval spans
  // its table and two seats and stays inside the authored 4.5 x 4.7 island.
  const start=dst.p.length/3;
  for(let j=-1;j<64;j++){
   const u=j<0?0:Math.cos(j*Math.PI/32),v=j<0?0:Math.sin(j*Math.PI/32);
   dst.p.push(u*1.89,-.584,-.984+v*1.97);dst.n.push(0,1,0);
   dst.uv.push(...fixtureUV(blue,'orrery',u*.5+.5,.5-v*.5));
   if(j>=0)dst.ix.push(start,start+(j+1)%64+1,start+j+1);
  }
 }
}
