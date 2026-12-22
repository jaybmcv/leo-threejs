import {rgb} from '../album.js';
import {lightFigure} from './figure-light.js';
import * as T from 'three';
import {clubReturn} from './cast-tone.js';
import {registerKey} from './light-sources.js';
import {KEEL_KEY} from './keel-club-lantern.js';

// A single print, in place of the lamp discs. Cast the silhouette of
// each assembly from its own generator. Only the two walking levels
// receive it. Clip at the banks so it cannot continue over open water.
export function rakeKeel(keel,river,bank,inside,front,outer,lagoon){
 const {dx,dz}=KEEL_KEY,{floor,terrace}=keel,points=[];
 const [left,right,side]=lagoon;
 const clear=.046;
 for(const [name,y] of [['keel',floor],['keelUpper',terrace]]){
  registerKey(name,y,[keel.aft,keel.bow,-78,78],[dx,dz],'port opal over the Keel Club',
   y===floor?['bridge','fence','board','parasol','rail','palm','bench','planter','rack','cafe']:['column','tread','trellis','deckchair','cafe'],clear);
 }
 const aim=(x,z,h=0)=>[x+dx*h,z+dz*h];
 // Cut rather than clamping. A clamped frond can turn into a second
 // line along the bank at the low viewpoint of a rider.
 function cut(poly,boundary){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],m=boundary(...a),n=boundary(...b);
   if(m>=0)out.push(a);
   if((m<0)!==(n<0)){
    const f=m/(m-n);
    out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);
   }
  }
  return out;
 }
 const field=(y,x,z)=>{
  const limits=[],s=Math.sign(z);
  if(y===terrace){
   limits.push((a,b)=>s*b-front(a),(a,b)=>outer(a,y)-s*b);
  }else if(Math.abs(z)>bank(x)-.05){
   limits.push((a,b)=>s*b-bank(a)-(a< -143?.15:.025),(a,b)=>front(a)-s*b);
  }else{
   if(Math.abs(z)>27)limits.push((a,b)=>inside(a)-s*b-.026);
   if(x>=left&&x<=right&&Math.abs(z)>=side)limits.push((a,b)=>s*b-side);
   if(x<left&&x>left-7)limits.push(a=>left-a);
   if(x>right&&x<right+7)limits.push(a=>a-right);
   if(x>river.bow-river.width-8)limits.push(a=>river.bow-river.width-a-.018);
   if(x<river.aft+river.width+8)limits.push(a=>a-river.aft-river.width-.018);
  }
  function face(...q){
   for(const edge of limits)q=cut(q,edge);
   for(let i=2;i<q.length;i++){
    for(const [a,b] of [q[0],q[i-1],q[i]]){
     points.push(a,y+clear,b);
    }
   }
  }
  function rod(a,b,width){
   const axis=b[0]-a[0],cross=b[1]-a[1],n=.5*width/(Math.hypot(axis,cross)||1);
   const corner=(p,t)=>[p[0]+t*n*cross,p[1]-t*n*axis];
   face(corner(a,-1),corner(a,1),corner(b,1),corner(b,-1));
  }
  function disc(cx,cz,r,height,n){
   face(...Array.from({length:n},(_,i)=>aim(cx+r*Math.cos(i*6.283185/n),cz+r*Math.sin(i*6.283185/n),height)));
  }
  const pole=(h,w)=>rod([x,z],aim(x,z,h),w);
  return {face,rod,disc,pole};
 };
 return {
  umbrella(x,y,z){
   const f=field(y,x,z);f.disc(x,z,1.5,2.225,10);f.pole(2.225,.091);
  },
  tub(x,y,z,yaw){
   const {disc,face}=field(y,x,z);
   disc(x,z,.352,.16,8);disc(x,z,.346,.475,8);
   const side=(a,r,h)=>aim(x+r*Math.sin(a+yaw),z+r*Math.cos(a+yaw),h);
   for(let i=0;i<6;i++){
    const a=Math.PI-1.95+i*.65,b=a+.65;
    face(side(a,.351,.37),side(b,.351,.37),side(b,.389,.975),side(a,.389,.975));
   }
  },
  table(x,y,z){
   const {pole,disc}=field(y,x,z);
   disc(x,z,.16,.07,7);pole(.746,.157);disc(x,z,.46,.744,10);
  },
  stool(x,y,z){
   const f=field(y,x,z);
   f.disc(x,z,.157,.054,8);
   f.pole(.604,.105);
   f.rod(aim(x-.167,z,.22),aim(x+.167,z,.22),.05);
   for(let i=0;i<6;i++){
    const point=t=>aim(x+.165*Math.cos(t),z+.165*Math.sin(t),.22);
    f.rod(point(i*Math.PI/6),point((i+1)*Math.PI/6),.042);
   }
   f.disc(x,z,.204,.642,12);f.disc(x,z,.195,.718,12);
  },
  seat(x,y,z,l,w,h){
   const {face}=field(y,x,z);
   // The two sides in the lee and the seat top make one silhouette.
   face([x-l,z-w],[x+l,z-w],aim(x+l,z-w,h),aim(x+l,z+w,h),aim(x-l,z+w,h),[x-l,z+w]);
  },
  plant(x,y,z,r){
   const f=field(y,x,z);f.pole(.66,r*1.58);f.disc(x,z,r,.71,7);
  },
  palm(x,y,z,h,turn){
   const f=field(y,x,z);
   f.pole(h,.36);
   for(let k=0;k<9;k++){
    const a=k*2*Math.PI/9-turn,c=Math.cos(a),s=Math.sin(a);
    const leaf=(d,w,r)=>aim(x+c*d+w*s,z+s*d-w*c,h+r);
    f.face(leaf(0,0,0),leaf(1.16,.35,-.07),leaf(2.6,0,-1.1),leaf(1.16,-.3,-.07));
   }
  },
  courtNet(x,z,b){
   const {face,rod}=field(floor,x,z);
   for(const p of [z,b])rod([x,p],aim(x,p,1.07),.162);
   rod(aim(x,z,.918),aim(x,b,.918),.116);
   face(aim(x,z,.12),aim(x,z+1.26,.12),aim(x,z+1.26,.88),aim(x,z,.88));
  },
  fence(x,z,a,b,n){
   const f=field(floor,x,Math.abs(b)>Math.abs(z)?b:z);
   // Opaque kick, stanchions and a single continuous cap. The net
   // itself lets the light through. No grid of hairline shadows.
   f.face([x,z],[a,b],aim(a,b,1),aim(x,z,1));
   f.rod(aim(x,z,4.52),aim(a,b,4.52),.161);
   for(let i=0;i<=n;i++){
    const u=x+(a-x)*i/n,v=z+(b-z)*i/n;
    f.rod(aim(u,v,1),aim(u,v,4.52),.165);
   }
  },
  dock(x,y,z){
   const {face,rod}=field(y,x,z);
   // Keep the crown of each spare distinct at the leading edge.
   // The rail is open between the tubes and the upper plate.
   face([x-1.4,z-.72],[x+1.4,z-.72],aim(x+1.4,z-.72,.38),aim(x+1.4,z+.72,.38),aim(x-1.4,z+.72,.38),[x-1.4,z+.72]);
   for(let k=-2;k<=2;k++){
    const u=x+k*.5;
    const rim=[[-.68,.41],[-.75,1],[-.54,1.54],[0,1.75],[.54,1.54],[.75,1],[.68,.41]];
    const left=rim.map(([v,h])=>aim(u-.17,z+v,h));
    const right=rim.map(([v,h])=>aim(u+.17,z+v,h));
    for(let j=1;j<left.length;j++)face(left[j-1],left[j],right[j],right[j-1]);
    face(...right);
   }
   for(const e of [-1,1]){
    const u=x+1.346*e;
    rod([u,z],aim(u,z,2.59),.107);
    face(aim(u,z-.422,2.106),aim(u,z+.422,2.106),aim(u,z+.422,2.958),aim(u,z-.422,2.958));
   }
   face(aim(x-1.37,z,2.16),aim(x+1.37,z,2.16),aim(x+1.37,z,2.94),aim(x-1.37,z,2.94));
  },
  hoop(x,d){
   const base=x-.35*d,{rod,face,disc}=field(floor,base,0);
   if(d>0)disc(base,-.284,.147,.124,10);
   // Project the stock, including its boot and shoulder. Sweep
   // the square across both dimensions to keep the join solid.
   const column=(origin,u,v,h,k)=>{
    face([origin-u,-v],[origin+u,-v],aim(origin+u,-v,k),aim(origin+u,v,k),aim(origin-u,v,k),[origin-u,v]);
    if(h)disc(origin,0,u,h,8);
   };
   column(base,.157,.164,.065,.187);
   column(base,.142,.144,0,1.31);
   column(base,.12,.12,0,3.95);
   rod(aim(base,0,3.45),aim(x+d,0,3.45),.23);
   face(aim(x+d,-.946,3.99),aim(x+d,.946,3.99),aim(x+d,.946,2.84),aim(x+d,-.946,2.84));
   // Return lip and ring cast alongside the backboard.
   rod(aim(x+d,0,3.065),aim(x+1.57*d,0,3.065),.168);
   disc(x+1.575*d,0,.235,3.05,10);
  },
  rail(x,a,curve,s,n){
   // Rails on a bend have to follow the bank both before and
   // after projection. A chord between bridges crosses open water.
   if(curve===bank?s<0:curve===inside?s>0:s<0)return;
   let old;
   for(let i=0;i<=n;i++){
    const p=x+(a-x)*i/n,q=s*curve(p),tip=aim(p,q,1.08);
    const {rod}=field(floor,p,q);
    if(old)rod(old,tip,.086);
    rod([p,q],tip,.073);
    old=tip;
   }
  },
  tower(x,z,{steps,inner,outer,height}){
   const {face,rod}=field(terrace,x,z);
   const polar=(t,r,h)=>aim(x+Math.cos(t)*r,z+Math.sin(t)*r,h);
   for(let i=0;i<steps;i++){
    const t=2*Math.PI/steps,h=(i+1)*height/steps;
    face(polar(t*i,inner,h),polar(t*i,outer,h),polar(t*(i+1),outer,h),polar(t*(i+1),inner,h));
   }
   rod([x,z],aim(x,z,height),2);
  },
  awning(a,b,z0,z1,h){
   const f=field(terrace,a,z1);
   for(const x of [a,b])for(const z of [z0,z1])
    f.rod([x,z],aim(x,z,h),.17);
   for(const z of [z0,z1])
    f.rod(aim(a,z,h),aim(b,z,h),.31);
   for(const x of [a,b])
    f.rod(aim(x,z0,h),aim(x,z1,h),.28);
  },
  finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   const m=new T.MeshBasicMaterial({name:'Keel_club_print',toneMapped:false,
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    blending:T.CustomBlending,blendEquation:T.MinEquation,blendEquationAlpha:T.AddEquation,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
   m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vMat;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n vMat=position;');
    sh.fragmentShader=clubReturn+'varying vec3 vMat;\n'+sh.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\n diffuseColor.rgb=keelDye(vMat);');
   };
   m.customProgramCacheKey=()=>'keel-floor-cast';
   const o=new T.Mesh(g,m);o.name=m.name;o.renderOrder=-2;o.userData.noCollide=true;
   return o;
  }
 };
}

// The Loop is an opaque sheet. Reuse the lowest submerged turn of
// the mould for the ring's waterline. Keep both top halves and the
// crossings of the surface exactly as moulded, even at peak bob.
export function floatingRing(rubber,sections,around){
 const g=new T.TorusGeometry(.55,rubber,sections,around).rotateX(Math.PI/2);
 const {position,normal,uv}=g.attributes,idx=g.index.array,keep=[];
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i],b=idx[i+1],c=idx[i+2];
  if(Math.max(position.getY(a),position.getY(b),position.getY(c))>-.13)keep.push(a,b,c);
 }
 // Course 2 is below the sheet on both moulds.
 const rim=(around+1)*2,hub=rim+around;
 function wet(i,x,z){
  position.setXYZ(i,x,-.07,z);
  uv.setXY(i,x,3+z);
  normal.setXYZ(i,0,1,0);
 }
 wet(hub,0,0);
 for(let i=0;i<around;i++){
  const a=i*Math.PI*2/around;
  wet(rim+i,.842*Math.cos(a),.842*Math.sin(a));
  keep.push(hub,rim+(i+1)%around,rim+i);
 }
 g.setIndex(keep);
 return g;
}

// The same four ivory gores as the rings in the dock racks. Use the
// moulded tube's own wrap, including the smaller instanced drifters.
// The valve sits on top, above the continuous vulcanised lap.
export function tubeFinish(material,water){
 // Project the seated rig onto the upper curve, in the frame of
 // the rider. Heights are relative to the inflated lip. The hands
 // touch that lip and the head leans back over the far side.
 const rider=material.name==='Keel_club_tube';
 const cast=rider?`
  vec2 p=vOnRubber.xy,ray=vOnRubber.zw;
  vec2 head=p-vec2(0.,-.445)-ray*.426;
  float skull=length(head)-.27;
  float tips=length(vec2(abs(head.x)-.165,head.y+.21))-.099;
  vec2 shoulder=p-vec2(0.,-.266)-ray*.185;
  vec2 elbow=mix(shoulder,p-vec2(0.,-.085)-ray*.025,smoothstep(.14,.54,abs(p.x)));
  float arm=length(vec2(max(0.,abs(elbow.x)-.529),elbow.y))-.103;
  float bib=length(shoulder*vec2(1.,.61))-.227;
  vec2 feet=p-ray*.036;
  float boots=length(vec2(abs(feet.x)-.12,feet.y-.46)*vec2(1.,.52))-.099;
  float edge=min(min(skull,tips),min(arm,min(bib,boots)));
  float w=max(.0001,.57*fwidth(edge));
  if(vRing.y<1.5)exposed=min(exposed,smoothstep(-w,w,edge));
 `:'';
 function stamp(shader){
  const varying='varying vec2 vRing;\n'+(rider?'varying vec4 vOnRubber;\n':'');
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
   `#include <begin_vertex>
   vRing=uv;
   ${rider?`mat2 seat=mat2(modelMatrix[0].xz,modelMatrix[2].xz);
   vec2 throwAt=transpose(seat)*vec2(${KEEL_KEY.dx},${KEEL_KEY.dz});
   vOnRubber=vec4(position.xz+throwAt*(position.y-.24),throwAt);`:''}
   if(uv.y>1.5){
    // A low swell to leeward. Spinning drifters turn inside their
    // own wakes, while the contact stays on the sheet.
    vec2 arm=position.xz;
    vec2 lee=vec2(${KEEL_KEY.dx},${KEEL_KEY.dz})*.052;
    #ifdef USE_INSTANCING
     mat2 turn=mat2(instanceMatrix[0].xz,instanceMatrix[2].xz);
     arm=turn*arm;
     transformed.xz+=transpose(turn)*lee;
     transformed.y=${(water+.009).toFixed(3)}-instanceMatrix[3].y;
    #else
     arm=seat*arm;
     transformed.xz+=transpose(seat)*lee;
    #endif
    vRing=arm+lee+vec2(0.,3.);
   }`);
  shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(vRing.y>1.5){
    vec2 p=vRing-vec2(0.,3.);
    float r=length(p),aa=max(.001,fwidth(r)*.55);
    float cut=dot(p,vec2(-${KEEL_KEY.dz},${KEEL_KEY.dx}));
    float aft=dot(p,vec2(${KEEL_KEY.dx},${KEEL_KEY.dz}));
    float band=abs(r-(.803+.038*aft));
    float a=max(band-.016,abs(cut-.185)-.31);
    float b=max(abs(r-.865)-.012,abs(cut-.36)-.14);
    float c=max(band-.023,abs(cut+.522)-.16);
    float crest=min(min(max(a,-aft),max(b,-aft)),c);
    float lip=1.-smoothstep(-aa,aa,crest);
    vec3 inShade=mix(${rgb('ocean')},${rgb('pine')},.44);
    diffuseColor.rgb=mix(inShade,${rgb('opal')},lip*(1.-smoothstep(.012,.052,aa)));
   }else{
    vec2 px=max(fwidth(vRing),vec2(.00001));
    float pulse=abs(fract(vRing.x*4.-.125+.5)-.5)-.125;
    float width=px.x*4.;
    float nearPen=1.-smoothstep(5.,15.,vViewPosition.z);
    float band=1.-smoothstep(-.5*width,.5*width,pulse);
    band=mix(band,.25,smoothstep(.15,.52,width));
    vec3 stock=mix(diffuseColor.rgb,${rgb('paper')},band);
    float edge=clamp(1.03-abs(pulse)/width,0.,1.)*(1.-smoothstep(.05,.13,width));
    float lap=clamp(1.1-abs(vRing.y-.959)/px.y,0.,1.)*(1.-smoothstep(.013,.045,px.y));
    float keyline=max(lap,edge);
    vec2 at=vec2((vRing.x-.411)*3.47,(vRing.y-.76)*1.45);
    float radius=length(at);
    float aa=max(.0001,fwidth(radius));
    float seam=max(1.-smoothstep(.022-aa*.5,.022+aa*.5,radius),
      1.-smoothstep(.04,1.05,abs(radius-.046)/aa));
    keyline=max(keyline,seam*(1.-smoothstep(.006,.021,aa)));
    diffuseColor.rgb=mix(stock,${rgb('ink')},nearPen*keyline);
   }`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+cast);
 }
 stamp.keepsGeometry=false;
 material.onBeforeCompile=stamp;
 material.customProgramCacheKey=()=>rider?'ring:seat':'ring:drift';
 lightFigure(material);
 return material;
}
