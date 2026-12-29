import {buildInTurns} from '../v2/yield-to-page.js';
import {inkScale,rgb} from '../album.js';
import {roomKeys} from './light-sources.js';
import * as T from 'three';
import {ATRIUM_WATERFALL as A} from '../plan/atrium-v2.js';

const lip=[1.3,2.6,3.8,4.9,5.9,6.9],front=[1.3,.7,.1,-.5,-1.1,-1.6],half=[2.1,1.8,1.5,1.25,1,.8];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function inCascade(x,z){
 const a=x-A.x,b=z-A.z,side=a*Math.cos(A.yaw)-b*Math.sin(A.yaw),f=a*Math.sin(A.yaw)+b*Math.cos(A.yaw);
 return Math.abs(side)<5.55&&f>-4.50&&f<3.70;
}

// A central spillway is cut into a diagonal bedding plane. The eastern shoulder
// runs beside three lips at once. A separate low tongue crosses the left bank.
// Masses are clipped by oblique joint planes before the exposed surface is meshed.
const blocks=[
 // x,y,z         radii              yaw, bedding slope, lean
 [ .04,.04,-.55,  4.89,1.55,3.15,    .02,-.14,.03],
 [-2.66,.91,-.82, 2.17,1.49,2.32,   -.37,-.29,.18],
 [-3.14,.64,.98,  1.57,.94,1.16,     .58,-.18,-.13],
 [-2.31,2.30,-1.42,1.63,1.61,1.70,  -.23,-.32,-.12],
 [-1.38,3.86,-2.42,1.46,1.74,1.58,   .17,-.28,.13],
 [-.79,5.37,-2.86,1.27,1.02,1.26,  -.39,-.37,-.16],
 [ .43,5.83,-2.78,1.64,1.10,1.11,    .21,-.31,.08],
 [2.02,3.42,-1.57,1.50,2.04,1.80,   -.38,-.29,.23],
 [2.95,2.43,-.50, 1.34,2.32,1.50,    .18,-.34,-.10],
 [3.59,1.35,.42,  1.28,1.63,1.13,   -.31,-.19,-.14],
 [2.45,.35,1.63,  1.46,.78,1.10,     .43,-.22,.14],
 [3.79,.71,1.02,  1.09,.61,.95,     -.61,-.38,-.12],
 [-3.55,.18,1.75, 1.04,.72,.69,       .64,-.22,.14],
 [-3.26,2.16,.04, 1.28,.50,.88,      -.23,-.38,.01],
 [2.60,3.45,-.02, 1.22,.42,.78,      -.34,-.30,.18],
 [1.55,5.17,-1.85,1.19,.52,.96,      -.47,-.33,.08]
].map(([x,y,z,w,h,d,r,s,l],i)=>({x,y,z,w,h,d,c:Math.cos(r),s:Math.sin(r),slope:s,lean:l,idx:i,
    scale:Math.min(w,h,d),p:(i*1.434)%6.283}));
const soft=(a,b,r)=>{const h=Math.max(r-Math.abs(a-b),0);return Math.min(a,b)-h*h/(4*r);};
const maxH=7.32;
function fractures(X,Y,Z,cut){
 // Weathering picks out finite lengths of individual bedding planes. Their
 // ends pinch out at joints; adjacent shelves do not make a common contour.
 if(X>.60){
  cut(Y-(2.48-.39*(X-2.35)+.21*(Z+.7)+.10*Math.sin(2.7*X)),.23, Math.min(X-1.10,4.69-X),Z-.24+.41*Math.sin(1.4*X));
  cut(Y-(4.31-.31*(X-2.0)-.22*Z+.14*Math.sin(X*2.8)),.21,Math.min(X-.99,3.91-X),Z+.81+.25*Math.sin(X*1.62));
  cut(Y-(1.12-.18*(X-3.6)+.23*Z),.15,Math.min(X-2.32,4.85-X),Z-.66+.26*Math.sin(3.2*X));
  cut(X-(3.79-.27*Y+.27*Z),.19+.03*Math.sin(2.9*Y),Math.min(Y-.77,5.29-Y),Z+.14+.19*Y);
 }else if(X<-.6){
  cut(Y-(3.56-.35*(X+2.3)+.20*Z),.20,Math.min(-.84-X,X+3.95),Z+.51+.27*Math.sin(X*1.84));
  cut(Y-(1.68+.13*X+.24*Z),.18,Math.min(-1.45-X,X+5.1),Z-.19-.31*Math.sin(X*1.94));
  cut(X-(-3.63+.32*Y+.21*Z),.14,Math.min(Y-.25,3.50-Y),Z+.10);
 }
}
function field(X,Y,Z){
 const k1=.38*X-.31*Y+.81*Z,k2=.57*X+.26*Y-.43*Z;
 const warp=.11*Math.sin(k1*2.1+.76*Math.sin(k2*1.7))+.047*Math.sin(4.3*k2+.6*Math.cos(k1))+.034*Math.sin(X*5.3+Y*3.2-Z*2.3);
 let value=20;
 for(const b of blocks){
  const yy=Y-b.y,dx=X-b.x-b.lean*yy,dz=Z-b.z;
  if(Math.abs(dx)>b.w+b.d+.7||Math.abs(yy)>b.h+Math.abs(b.slope*b.w)+.5)continue;
  const x=(dx*b.c+dz*b.s)/b.w,z=(-dx*b.s+dz*b.c)/b.d,y=(yy-b.slope*dx-.075*dz)/b.h;
  // Broken convex faces have bevels of different lengths. The caps tilt
  // with the beds, while cross joints cut the caps at a steeper angle.
  const face=Math.max(Math.abs(x)*.94,Math.abs(z),Math.abs(y),
   Math.abs(x*.73+z*.62)*.98,Math.abs(x*.72-z*.63),x*.59+y*.59+z*.16,-x*.46+y*.62-z*.27,
   Math.abs(z*.70+y*.56+x*.15),-x*.35-y*.77+z*.29, x*.57-y*.66-z*.19);
  const v=(face-1)*b.scale+warp+.042*Math.sin(dx*2.5-dz*1.48+b.p);
  value=soft(value,v,.15);
 }
 let i=0;while(i<5&&Y>lip[i])i++;
 const wetWidth=half[i],fz=front[i],fallHeight=lip[i]-(i?lip[i-1]:0);
 const t=clamp((lip[i]-Y)/fallHeight),wetCut=.065+.235*Math.sin(Math.PI*t)**1.25*(.76+.24*Math.cos(X*3.25+i))+.055*(.5+.5*Math.sin(X*3.7-i*.94));
 // Only the ledges immediately beneath the six authored water ribbons rise
 // in discrete steps. Outside that narrow channel the shoulders stay continuous.
 const edge=Math.abs(X)-wetWidth;
 const channelFront=fz-wetCut+.035*Math.sin(4*X+.4*i);
 const spine=Math.max(edge-.13-.065*Math.sin(Y*2.2+X),Z-channelFront,-3.35-Z,Y-6.90,-.38-Y);
 value=soft(value,spine,.18);
 const e=Math.max(0,edge-.025),blend=clamp(e/.64),limit=channelFront*(1-blend)+(1.72-Y*.48)*blend+e*(.50+e*1.23)+e*.21*Math.sin(1.1*Y+2.2*X);
 if(Y>-.25)value=Math.max(value,Z-limit);
 // The spring sits in a shallow natural notch, with the eastern edge of the
 // crown protruding above and behind it.
 value=Math.max(value,Math.min(Y-6.9,1.05-Math.abs(X),Z+3.04,-1.38-Z));
 // Dark overhangs are real relief in the exposed flanks. None crosses the
 // water corridor or runs continuously across the formation.
 const reserve=Math.abs(X)-Math.max(wetWidth,(i&&Y-lip[i-1]<.34)?half[i-1]:0)-.16;
 const cut=(plane,thickness,edge,depth)=>{value=Math.max(value,Math.min(thickness-Math.abs(plane),edge,depth,reserve));};
 fractures(X,Y,Z,cut);
 const base=Math.max(-.36-Y,Y-maxH,Math.abs(X)-5.28,Z-3.36,-4.18-Z);
 return Math.max(base,value);
}

let texture;
export function limestoneTexture(){
 if(texture)return texture;
 const B=128,pixels=new Uint8Array(B*B*4),hash=(x,y)=>{let a=Math.imul(x+53,1242473)^Math.imul(y+71,741457);a=Math.imul(a^(a>>>16),1597334677);return ((a^(a>>>15))>>>0)/4294967296;};
 const smooth=t=>t*t*(3-2*t),noise=(u,v,n)=>{let x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);const h=(x,y)=>hash((x%n+n)%n,(y%n+n)%n);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;};
 for(let y=0;y<B;y++)for(let x=0;x<B;x++){
  const u=x/B,v=y/B,n=noise(u,v,7),grit=hash(x,y),silt=noise(u,v,21),calcite=Math.max(0,1-Math.abs(Math.sin(Math.PI*2*(3*v+u)+2.0*noise(u,v,3)+.43*Math.sin(u*Math.PI*4)))*15);
  const pits=clamp((noise(u,v,39)-.66)*4)*(.45+grit*.55),base=199+29*(n-.5)+24*(silt-.5)+(grit-.5)*10-38*pits+18*calcite,i=(y*B+x)*4;
  pixels[i]=base+4;pixels[i+1]=base+2;pixels[i+2]=base-2;pixels[i+3]=255;
 }
 texture=new T.DataTexture(pixels,B,B);texture.name='Cascade / limestone grain and weather pits';texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}
// A step owns its samples. The phone can give input a frame between
// successive rock sections, without changing the order of any facets.
function* surface(){
 const step=.257,ox=-5.72,oy=-.77,oz=-4.72,nx=46,ny=34,nz=34,nxy=nx*ny,vals=new Float32Array(nx*ny*nz),cells=new Int32Array(nx*ny*nz).fill(-1);
 for(let z=0,p=0;z<nz;z++){
  yield;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,p++)vals[p]=field(ox+x*step,oy+y*step,oz+z*step);
 }
 const P=[],IX=[],stride=[1,nx,nxy],offset=[0,1,nx,nx+1,nxy,nxy+1,nxy+nx,nxy+nx+1];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  if(!x&&!y)yield;
  const id=x+y*nx+z*nxy,first=vals[id]<0;
  if(offset.every(q=>(vals[id+q]<0)===first))continue;
  let sx=0,sy=0,sz=0,n=0;
  for(let c=0;c<8;c++)for(let a=0;a<3;a++){if(c&(1<<a))continue;const v=vals[id+offset[c]],w=vals[id+offset[c]+stride[a]];if((v<0)===(w<0))continue;const t=v/(v-w);sx+=(c&1)+(a===0?t:0);sy+=((c>>1)&1)+(a===1?t:0);sz+=((c>>2)&1)+(a===2?t:0);n++;}
  const X=ox+(x+sx/n)*step,Z=oz+(z+sz/n)*step;let Y=oy+(y+sy/n)*step;
  // Keep just the wetted sill at the authored elevation. The shoulders and
  // exposed broken edges retain their natural dip.
  for(let k=0;k<6;k++){const dy=Y-lip[k];if(Math.abs(dy)<.158&&Math.abs(X)<half[k]+.025&&Z>front[k]-.54&&Z<front[k]-.095)Y=lip[k]+dy*.10;}
  cells[id]=P.length/3;P.push(X,Y,Z);
 }
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
  if(x===1&&y===1)yield;
  const id=x+y*nx+z*nxy;for(let a=0;a<3;a++){const origin=vals[id]<0;if(origin===(vals[id+stride[a]]<0))continue;const u=stride[(a+1)%3],v=stride[(a+2)%3],q=[cells[id],cells[id-u],cells[id-u-v],cells[id-v]];if(q.some(k=>k<0))continue;
   const tri=(a,b,c)=>{const i=a*3,j=b*3,k=c*3,x=P[j]-P[i],y=P[j+1]-P[i+1],z=P[j+2]-P[i+2],u=P[k]-P[i],v=P[k+1]-P[i+1],w=P[k+2]-P[i+2];if((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2>1e-12)IX.push(a,b,c);};
   if(origin){tri(q[0],q[1],q[2]);tri(q[0],q[2],q[3]);}else{tri(q[0],q[2],q[1]);tri(q[0],q[3],q[2]);}}
 }
 // Slightly projecting fracture edges feed the six fixed water sheets. Each
 // returned edge is only as wide as its sheet; no new plate crosses a bank.
 for(let k=0;k<6;k++){
  const N=14,h=half[k],f=front[k],y=lip[k],start=P.length/3;
  for(let j=0;j<=N;j++){
   const u=j/N,x=(u*2-1)*h,edge=Math.max(0,(Math.abs(u-.5)-.30)/.20),broken=(.5+.5*Math.sin(x*5.2+k*2.18))*(.068+.034*Math.cos(x*2.7-k)),lipZ=f+.091+.019*Math.sin(x*3.1)-broken-edge*.095,dy=.009*Math.sin(x*6.2+k)+.004*Math.sin(x*9.1-k),back=f-.48-.075*Math.sin(x*4.5-k*1.8),depth=.13+.045*Math.sin(x*4.7+k);
   P.push(x,y+.006+dy,back, x,y+.003+dy,lipZ-.085, x,y-.027+dy,lipZ, x,y-depth,lipZ-.063, x,y-depth-.044,back);
  }
  for(let j=0;j<N;j++)for(let a=0;a<5;a++){
   const b=(a+1)%5,i=start+j*5+a,n=start+j*5+b;IX.push(i,n,i+5,n,n+5,i+5);
  }
  for(let j=1;j<4;j++){IX.push(start,start+j+1,start+j);const last=start+N*5;IX.push(last,last+j,last+j+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(IX);g.computeVertexNormals();return g;
}
// Limit the pen to two exposed bed joints on each shoulder and a
// leaning cross fault. Sample the actual cutting planes, in outcrop
// space, before the rock is swung under the six independent sheets.
// Write one signed distance and one taper per joint. Sampling the
// smooth field before triangle expansion keeps the light continuous.
function* inkStone(){
 const g=yield* surface(),p=g.attributes.position,d=new Float32Array(p.count*3),w=new Float32Array(p.count*4);
 for(let i=0;i<p.count;i++){
  if(!(i%1024))yield;
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let k=0,t=0;
  while(t<5&&y>lip[t])t++;
  // Wet returns under each sheet stay in the cool value even
  // when their upper bevels would otherwise catch the skylight.
  w[4*i+3]=Math.max(Math.abs(x)-half[t]-.06,front[t]-1.13-z);
  fractures(x,y,z,(delta,depth,extent,front)=>{
   // The thin slit on the low tongue is covered by the bank.
   if(x>.6&&k===2){k++;return;}
   const j=3*i+Math.min(k,2);
   // Draw just above the lip. Never ink the complete sawn face.
   d[j]=delta-(depth+.105)*(k>=2&&x<0?-1:1);
   // The back of the same shelf shows from the galleries. Follow
   // its inclined joint round the shoulder only as far as the rib
   // at the back. Reserve the deep slot for the spillway side.
   const ledge=k<2?Math.min(.72+y*.13+z+.42*y,Math.abs(x)-1.33):0;
   w[i*4+Math.min(k,2)]=clamp(Math.min(extent,Math.max(ledge,front+.19))*3.1);
   k++;
  });
 }
 g.setAttribute('bed',new T.BufferAttribute(d,3));
 g.setAttribute('exposed',new T.BufferAttribute(w,4));
 // Ferns sample the original surface in this exact triangle order.
 const rock=g.toNonIndexed();g.dispose();return rock;
}

function printStone(mat){
 mat.onBeforeCompile=s=>{
  s.uniforms.cragPen=inkScale;
  const fields='varying float vSun; varying vec3 vBed,vCut;\n';
  s.vertexShader=fields+'attribute vec3 bed; attribute vec4 exposed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   // The same key as the benches at the water. A ledge facing
   // away from the public walk turns into the cool stone value.
   vSun=min(dot(normal,vec3(${-roomKeys.promenade.ray[0]},1.,${-roomKeys.promenade.ray[1]})),exposed.w*3.);
   vBed=bed;
   vCut=exposed.xyz;
   #include <begin_vertex>`);
  s.fragmentShader=fields+'uniform float cragPen;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float aa=max(.001,.49*fwidth(vSun));
   vec3 bank=mix(${rgb('watchBlue')},${rgb('biscuit')},smoothstep(.37-aa,.37+aa,vSun));
   vec3 u=dFdx(vBed),v=dFdy(vBed);
   vec3 px=abs(vBed)*inversesqrt(max(vec3(.000001),u*u+v*v));
   vec3 cut=clamp(.5+.61*cragPen-px,0.,1.)*vCut;
   float fissure=max(cut.r,max(cut.g,cut.b))*(1.-smoothstep(56.,108.,1./gl_FragCoord.w));
   outgoingLight=mix(bank,${rgb('ink')},fissure);
   #include <opaque_fragment>`);
 };
 mat.onBeforeCompile.keepsGeometry=true;
 mat.customProgramCacheKey=()=>'outcrop-joints';
}
let localGeometry,printed;
function buildGeometry(){
 const s=buildInTurns(surface()),g=s.toNonIndexed();s.dispose();const p=g.attributes.position,n=g.attributes.normal,C=[],UV=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),fn=new T.Vector3(),vn=new T.Vector3(),tone=new T.Color(),dry=new T.Color(0xb4b1a3),bleach=new T.Color(0xd6d2b9),damp=new T.Color(0x798780),ash=new T.Color(0x747970),iron=new T.Color(0xb09479);
 for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);fn.crossVectors(b.sub(a),c.sub(a)).normalize();const top=Math.abs(fn.y)>.63,side=Math.abs(fn.x)>.73;
  for(let j=i;j<i+3;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j);vn.fromBufferAttribute(n,j).lerp(fn,.19).normalize();n.setXYZ(j,vn.x,vn.y,vn.z);
   let level=0;while(level<5&&y>lip[level])level++;const wet=clamp((half[level]+.45-Math.abs(x))*1.65)*clamp(1-Math.abs(z-front[level])*.69);
   const ve=.5+.5*Math.sin(1.3*x+.51*y+z*.9+1.2*Math.sin(y*.78-z*.89)),crack=clamp(-vn.y*1.2+.14);
   const bed=y+.29*x-.17*z+.17*Math.sin(1.44*x+z*.43),seam=clamp((.43+.24*Math.sin(1.31*x+.43*z))*(1-5*Math.abs(Math.sin(bed*2.08+.29*Math.sin(x*2.7))))),stain=clamp((.17+.57*ve+.20*x/5)*clamp((1-vn.y)*.65));
   tone.copy(dry).lerp(bleach,clamp(.17+.57*vn.y+.15*ve)).lerp(iron,stain*.39).lerp(ash,clamp(crack*.72+seam*.38)).lerp(damp,wet*.87).multiplyScalar(.91+.12*ve+.044*Math.sin(x*3.4-y*1.7+.7*z));C.push(tone.r,tone.g,tone.b);
   UV.push((top?x:side?z:x)*.71+(top?.08*z:.14*y),(top?z:y)*.71+(top?.08*x:.11*x));
  }}
 g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g;
}
export function* cutLimestone(){
 if(!printed)printed=yield* inkStone();
 return printed;
}
export function makeCascadeRock(y0,mat){
 const plate=mat.isMeshBasicMaterial;
 const origin=plate?buildInTurns(cutLimestone()):(localGeometry??=buildGeometry());
 const g=origin.clone().rotateY(A.yaw).translate(A.x,y0,A.z);g.computeBoundingBox();g.computeBoundingSphere();
 if(plate)printStone(mat);
 else {const grain=limestoneTexture();mat.map=grain;mat.bumpMap=grain;mat.bumpScale=.035;mat.vertexColors=true;mat.roughness=.89;mat.needsUpdate=true;}
 const mesh=new T.Mesh(g,mat);mesh.name='Atrium cascade / exposed limestone';mesh.userData.noCollide=true;return mesh;
}
