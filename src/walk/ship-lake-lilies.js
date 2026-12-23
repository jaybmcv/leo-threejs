import {rgb} from '../album.js';
import * as T from 'three';
// The prepared notched discs carry circular UVs. Radius is one at
// every outside vertex, zero at the hub. Interpolate that scalar
// rather than measuring a circle that doesn't follow the cut edge.
export const padVary='varying vec3 vPad;\n';
export const padInk=`vec3 lily(bool young,float slope){
  float edge=1.-vPad.x;
  float notch=abs(vPad.z)-slope*vPad.y;
  float rib=vPad.z+.14*vPad.y;
  vec3 marks=vec3(edge,notch,rib);
  vec3 u=dFdx(marks),v=dFdy(marks);
  vec3 px=sqrt(max(vec3(.0000001),u*u+v*v));
  vec3 bowl=young?${rgb('shoot')}:${rgb('leaf')};
  float low=vPad.z+.11*vPad.y+.17;
  bowl=mix(${rgb('pine')},bowl,smoothstep(-px.y,px.y,low));
  float vein=clamp(.92-abs(rib)/px.z,0.,1.)*(1.-smoothstep(.38,.8,vPad.x));
  float nib=clamp(1.65-min(edge/px.x,notch/px.y),0.,1.);
  float coverage=1.-smoothstep(.135,.53,px.x);
  return mix(bowl,${rgb('ink')},max(vein,nib)*coverage);
}
`;

// Native lake-a-natural-edge stands have nine to thirteen folded
// straps followed by two to four seed stems. Measure the actual
// spread and heights here before the private garden index is packed.
// No companion geometry is touched and an incomplete group stays put.
const stands=new WeakMap();
const base=new T.Color(0x386c33),mid=new T.Color(0x4c873d);
const stem=new T.Color(0x5d7a3a),seed=new T.Color(0x6b4226);
const fresh=new T.Color(0x67a64a);
export function broadRushes(o,y,isolatedIndex,beds=[],report={}){
 const {index,attributes:{position:p,color:c}}=o.geometry;
 if(!index||!p||!c)return 0;
 const found=[],ix=index.array;
 function painted(i,t){
  const k=ix[i];
  return Math.abs(c.getX(k)-t.r)+Math.abs(c.getY(k)-t.g)+Math.abs(c.getZ(k)-t.b)<.001;
 }
 const foot=y-.16;
 const leaf=i=>i+36<=ix.length&&Math.abs(p.getY(ix[i+1])-foot)<.001&&
  painted(i,base)&&painted(i+1,mid)&&painted(i+6,mid);
 let dest;
 // addPlantingBeds puts five two-fold blades on the same crown,
 // .2 m above the bed. Its lower tier has no seed stems. Match
 // the whole fan to a planted shelf before trading a single blade.
 const low=(i,x,z,h)=>{
  const k=ix[i+1];
  return Math.abs(p.getY(k)-h)<.001&&Math.abs(p.getX(k)-x)<.001&&
   Math.abs(p.getZ(k)-z)<.001&&painted(i,base)&&painted(i+1,fresh)&&painted(i+6,fresh);
 };
 const keel=y+.125;
 let fans=0;
 for(let i=0;i+120<=ix.length;i+=3){
  const k=ix[i+1];
  if(Math.abs(p.getY(k)-keel)<.001&&painted(i,base)&&painted(i+1,fresh)){
   const x=p.getX(k),z=p.getZ(k);
   if(!beds.some(({at,size})=>Math.abs(at[0]-x)<size[0]*.5+.08&&
    Math.abs(at[2]-z)<size[2]*.31&&Math.abs(at[1]-size[1]*.5+.2-keel)<.001))continue;
   let j=i,high=0;
   for(;j<i+120&&low(j,x,z,keel);j+=24)high=Math.max(high,p.getY(ix[j+16])-y);
   if(j!==i+120||high<.27||high>1.34)continue;
   found.push([x,y-.018,z,high+.018,5]);
   dest??=isolatedIndex(o);
   for(let t=i;t<j;t+=3)dest[t+1]=dest[t+2]=dest[t];
   fans++;
   i=j-3;
   continue;
  }
  if(i+540>ix.length||!leaf(i))continue;
  let j=i,x=0,z=0,n=0;
  while(leaf(j)&&n<14){
   const k=ix[j+1];
   x+=p.getX(k);z+=p.getZ(k);n++;j+=36;
  }
  if(n<9||n>13)continue;
  x/=n;z/=n;
  if(x<2||x>122||z> -5.8||z< -64)continue;
  let spikes=0,high=0,ok=true;
  while(j+108<=ix.length&&painted(j,stem)&&painted(j+36,seed)){
   const k=ix[j];
   if(Math.hypot(x-p.getX(k),z-p.getZ(k))>.34)ok=false;
   high=Math.max(high,p.getY(ix[j+36])-foot+.055);
   j+=108;spikes++;
  }
  if(!ok||spikes<2||spikes>4||high<.6||high>2.6)continue;
  found.push([x,foot,z,high,n]);
  dest??=isolatedIndex(o);
  for(let t=i;t<j;t+=3)dest[t+1]=dest[t+2]=dest[t];
  i=j-3;
 }
 if(found.length)stands.set(o,found);
 report.reedFans=(report.reedFans||0)+fans;
 return found.length-fans;
}

// A few bent blades and the ripe upper stem, in the existing bank
// draw. Keep their actual cross section from the upper decks.
export function drawRushes(o,b){
 for(const [x,y,z,h,n] of stands.get(o)||[]){
  const spin=x*3.37+z*2.08;
  const low=n===5;
  const row=low?3:3+n%3;
  for(let j=0;j<row;j++){
   const a=j*2.4+spin,c=Math.cos(a),s=Math.sin(a);
   const fall=(low?.32:.36)+(low?.139:.2)*Math.sin(j+spin);
   const high=h*(low?.85+.15*Math.sin(j*3.1+spin):.57+.19*Math.cos(a*3.6));
   const tone=[j&1?0x80b875:0x478771,11];
   const flank=(r,v,w)=>[x+c*r-s*w,y+v*high,z+s*r+c*w];
   const width=.093+.026*Math.cos(a+spin*.51);
   const point=flank(fall,1,.014);
   b.quad(flank(.02,0,-.058),flank(.02,0,.058),flank(.43*fall,.68,-width),flank(.43*fall,.68,width),tone,0,1,0,.68);
   b.quad(flank(.43*fall,.68,-width),flank(.43*fall,.68,width),point,point,tone,0,1,.68,1);
  }
  if(low)continue;
  const hilt=(height,r,a)=>[x+.066*height+Math.cos(a)*r,y+h*height,z+Math.sin(a)*r];
  const third=2*Math.PI/3;
  for(let j=0;j<3;j++){
   const a=spin+j*third,l=a+third;
   b.quad(hilt(0,.051,a),hilt(0,.051,l),hilt(.82,.041,a),hilt(.82,.041,l),[0x478771,11],0,1,0,.82);
   b.quad(hilt(.78,.074,a),hilt(.78,.074,l),hilt(1,.061,a),hilt(1,.061,l),[0xb07245,11],0,1,0,1);
  }
 }
}

let material,leaf;
function pad(){
 if(leaf)return;
 material=new T.MeshBasicMaterial({name:'Atrium / veined waterlily leaf',side:T.DoubleSide,toneMapped:false});
 material.onBeforeCompile=s=>{
  s.vertexShader=padVary+s.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\nvPad=vec3(2.*length(uv-.5),uv-.5);');
  s.fragmentShader=padVary+padInk+s.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\ndiffuseColor.rgb=lily(diffuseColor.g>.914,.18714);');
 };
 material.onBeforeCompile.keepsGeometry=true;
 material.customProgramCacheKey=()=>'lily-drifts';
 const pts=[0,.012,0],uv=[.5,.5],tris=[],steps=32;
 for(let band=0;band<3;band++)for(let i=0;i<=steps;i++){
  const t=i/steps,a=.185+t*(Math.PI*2-.37),r=[.27,.72,1][band]*(1+.017*Math.sin(7*a)+.012*Math.sin(13*a));
  const x=r*Math.cos(a),z=r*Math.sin(a);pts.push(x,.015+.030*r*r+.015*r*r*Math.sin(a*5+.4),z);const ring=[.27,.72,1][band];uv.push(.5+.5*ring*Math.cos(a),.5+.5*ring*Math.sin(a));
  if(i){const b=1+band*(steps+1)+i;if(!band)tris.push(0,b,b-1);else{const prev=b-steps-1;tris.push(prev-1,b, b-1,prev-1,prev,b);}}
 }
 leaf=new T.BufferGeometry();leaf.setAttribute('position',new T.Float32BufferAttribute(pts,3));leaf.setAttribute('uv',new T.Float32BufferAttribute(uv,2));leaf.setIndex(tris);leaf.computeVertexNormals();leaf.computeBoundingBox();leaf.computeBoundingSphere();
}
export function replaceLakeLilies(o,floorY,isolatedIndex){
 const g=o.geometry,p=g.attributes.position,c=g.attributes.color,index=g.index,n=index?.count??p.count;
 if(!c)return 0;const at=i=>index?index.getX(i):i,poses=[],a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),col=new T.Color();let dest;
 for(let i=0;i+27<=n;i+=3){
  const k0=at(i);if(Math.abs(p.getY(k0)-(floorY-.003))>.002)continue;
  let ci=-1;for(let j=0;j<3;j++){
   a.fromBufferAttribute(p,at(i+j));if([3,6,12,24].every(t=>a.distanceToSquared(b.fromBufferAttribute(p,at(i+t+j)))<.000004)){ci=j;break;}
  }
  if(ci<0||a.x<10||a.x>115||a.z<-59||a.z>-7)continue;const center=at(i+ci);
  col.fromBufferAttribute(c,center);if(col.g<col.r*1.18||col.g<col.b*1.22)continue;
  let ok=true,radius=0;
  for(let t=0;t<9;t++){
   const k=at(i+3*t+ci);if(Math.abs(p.getX(k)-a.x)+Math.abs(p.getZ(k)-a.z)>.002){ok=false;break;}
   for(let f=0;f<3;f++){if(f===ci)continue;b.fromBufferAttribute(p,at(i+t*3+f));const radi=b.distanceTo(a);if(Math.abs(a.y-b.y)>.001||radi<.30||radi>.63||(radius&&Math.abs(radius-radi)>.004)){ok=false;break;}radius=radi;}
   if(!ok)break;
  }
  if(!ok)continue;const first=dir.fromBufferAttribute(p,at(i+(ci+1)%3)).sub(a),angle=Math.atan2(first.z,first.x);dest??=isolatedIndex(o);for(let k=i;k<i+27;k+=3)dest[k+1]=dest[k+2]=dest[k];poses.push({at:a.clone(),scale:radius,angle});i+=24;
 }
 if(!poses.length)return 0;pad();const im=new T.InstancedMesh(leaf,material,poses.length),m=new T.Matrix4();for(let i=0;i<poses.length;i++){const v=poses[i],s=v.scale;im.setMatrixAt(i,m.compose(v.at,q.setFromAxisAngle(up,-v.angle),new T.Vector3(s,s,s)));im.setColorAt(i,new T.Color().setRGB(.82+Math.sin(i*.92)*.1,.91+Math.sin(i*.65)*.08,.83+Math.cos(i*1.2)*.12));}
 im.name='Atrium / waterlily drifts';im.userData.noCollide=true;im.computeBoundingSphere();o.add(im);return poses.length;
}
