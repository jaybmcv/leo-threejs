// The gallery faces follow the edges of the *open volume* rather than a scaled
// copy of the ship. Each section carries an origin and the local inward mitre.
// A single indexed sweep gives us a continuous, radiused return around each bay.
import * as T from 'three';
import {rgb,inkScale} from '../album.js';
import {markGalleryEnds,landingLetters,wingInk} from './atrium-landings.js';
import {avenueLamp,avenueJoint} from './light-sources.js';
import {addClock,clockShader,clockSite} from './atrium-clock.js';
import {meridian} from './atrium-frieze.js';
import {ATRIUM_TERRACES} from '../plan/atrium-v2.js';

const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const unit=(a,b)=>{const l=span(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
const lerp=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));

// Decimate the half-metre survey stations only on straight / near-straight runs.
function corners(points){
 const p=[...points,points[0]],out=[];
 function visit(i,j){
  const a=p[i],b=p[j],u=unit(a,b),l=span(a,b);let k=i,m=.088;
  for(let h=i+1;h<j;h++){
   const x=p[h][0]-a[0],z=p[h][1]-a[1],t=Math.max(0,Math.min(l,x*u[0]+z*u[1]));
   const d=Math.hypot(x-u[0]*t,z-u[1]*t);if(d>m){k=h;m=d;}
  }
  if(k===i)out.push(a);else{visit(i,k);visit(k,j);}
 }
 visit(0,p.length-1);return out;
}

export function gallerySpine(outline){
 const ring=corners(outline),n=ring.length,loop=[];
 let area=0;
 for(let i=0;i<n;i++){
  const a=ring[i],b=ring[(i+1)%n];area+=a[0]*b[1]-a[1]*b[0];
 }
 const s=Math.sign(area);
 for(let i=0;i<n;i++){
  const a=ring[(i+n-1)%n],p=ring[i],b=ring[(i+1)%n],u=unit(a,p),v=unit(p,b);
  const dot=u[0]*v[0]+u[1]*v[1],k=s/Math.max(.5,1+dot);
  const middle=[p[0],p[1],-k*(u[1]+v[1]),k*(u[0]+v[0])];
  if(dot>.80||Math.min(span(a,p),span(p,b))<.96){loop.push(middle);continue;}
  // Blend the mitres along a quadratic arc. A projecting corner must still
  // conceal the original slab. A recessed corner has room for a wider curve.
  const turn=s*(u[0]*v[1]-u[1]*v[0]),cut=Math.min(turn>0?2.1:1.08,.43*span(a,p),.43*span(p,b));
  const left=[p[0]-u[0]*cut,p[1]-u[1]*cut,-s*u[1],s*u[0]];
  const right=[p[0]+v[0]*cut,p[1]+v[1]*cut,-s*v[1],s*v[0]];
  // Keep six steps on the projecting corners, where the underlying
  // plate can show. A short inside bend needs one less interval.
  const steps=cut<.75?2:cut<=1.08?5:6;
  for(let j=0;j<=steps;j++){
   const t=j/steps;
   loop.push(lerp(lerp(left,middle,t),lerp(middle,right,t),t));
  }
 }
 return loop;
}

// The cornice keeps both mounting flanges and the full projection. A single
// roll replaces the stack of thin folds below the cap. UV.y measures stock
// down its face and under the return. It is monotone even across the opal.
const section=[
 [-.10,-.025,0xffe9b4,.0],[.37,-.025,0xffe9b4,.02],[.487,-.068,0xffe9b4,.06],
 [.525,-.125,0xffe9b4,.12],[.525,-.321,0xe6cca4,.32],[.405,-.44,0xffd485,.48],
 [.225,-.44,0xffedd3,.66],[-.18,-.414,0xf2d4aa,1.04],[-.18,-.342,0xf2d4aa,1.11]
];

function stops(d,layout){
 return [...layout.circulation.towers,...layout.circulation.bridges,...ATRIUM_TERRACES].filter(b=>b.deck===d.number).map(b=>{
  const x=b.polygon.map(p=>p[0]),z=b.polygon.map(p=>p[1]);
  return [Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)];
 });
}

function intervals(a,b,boxes){
 let ranges=[[0,1]];
 for(const box of boxes){
  let lo=0,hi=1;
  for(let i=0;i<2;i++){
   const x=a[i]+a[i+2]*.25,d=b[i]+b[i+2]*.25-x,min=box[i*2],max=box[i*2+1];
   if(Math.abs(d)<1e-7){if(x<min||x>max)lo=2;continue;}
   const l=(min-x)/d,r=(max-x)/d;lo=Math.max(lo,Math.min(l,r));hi=Math.min(hi,Math.max(l,r));
  }
  if(hi<=lo)continue;
  ranges=ranges.flatMap(([l,r])=>[[l,Math.min(lo,r)],[Math.max(hi,l),r]].filter(([p,q])=>q-p>1e-6));
 }
 return ranges;
}

// Base colour is specified in sRGB. This local light model is shared by the
// roof and the galleries, so the two coves dim together as the sky changes.
function moulding(name,night,raw,site=null,lettering=null,joint=null){
 const g=new T.BufferGeometry();
 for(const [key,size] of [['position',3],['color',3],['uv',2]])g.setAttribute(key,new T.Float32BufferAttribute(raw[key],size));
 g.setIndex(raw.index);g.computeBoundingSphere();
 const m=new T.MeshBasicMaterial({name,vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const prepareClock=clockShader(m,site);
 m.onBeforeCompile=s=>{
  s.uniforms.inkScale=inkScale;
  s.uniforms.terraceNight=night;
  s.uniforms.terraceArch={value:site?1:0};
  s.uniforms.terraceJoint={value:joint||new T.Vector3(0,1,0)};
  s.vertexShader='varying vec3 vGallery; varying vec2 vTrim;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGallery=position; vTrim=uv;');
  s.fragmentShader='uniform float terraceNight,terraceArch,inkScale; uniform vec3 terraceJoint; varying vec3 vGallery; varying vec2 vTrim;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(vTrim.y < -.5){
    if(vTrim.y < -1.5 && vTrim.y > -3.5){
${wingInk}
    }
   }else if(terraceArch<.5){
    // One continuous arris all the way round a tier. Cover ink in
    // projected pixels, not metres. Thin the light strip before it
    // can separate into dots, keeping the underside one colour.
    float v=vTrim.y;
    float dw=max(.0001,length(vec2(dFdx(v),dFdy(v))));
    float reach=length(cameraPosition-vGallery);
    float farRim=smoothstep(60.,133.,reach);
    float fw=dw*max(.5,inkScale);
    float cut=(v-.245)/fw;
    vec3 face=mix(${rgb('paper')},${rgb('lavender')},smoothstep(-.5,.5,cut));
    // Up close the brass sill is part of the mounting flange.
    // Keep its warm line directly under the handhold.
    float sill=abs(v-.0078)-.0028;
    float lip=(1.-smoothstep(.005,.017,dw))*(1.-smoothstep(5.,13.,reach));
    face=mix(face,${rgb('sand')},lip*(1.-smoothstep(-.5,.5,sill/dw)));
    face=mix(face,${rgb('walnut')},lip*(1.-smoothstep(.10,.96,abs(sill)/fw)));
    float opal=1.-smoothstep(.043-.5*dw,.043+.5*dw,abs(v-.51));
    vec3 lens=mix(${rgb('chalk')},${rgb('ochre')},terraceNight*.28);
    face=mix(face,lens,opal*(1.-smoothstep(5.,19.,reach)));
    float nib=(1.-smoothstep(.105,.994,abs(cut)))*(1.-farRim);
    diffuseColor.rgb=mix(face,${rgb('ink')},nib);
   }else{
    // Keep the two folds of the extrusion legible from the gallery.
    // Seen through successive doors, the whole bow becomes one shape.
    // Its centre line recedes with it, never as a row of hot filaments.
    // From below, the bows stay broad at a much greater range. Use
    // the along-deck distance for their retirement to keep that rhythm.
    vec3 sight=cameraPosition-vGallery;
    float distanceToRail=length(sight*vec3(1.,1.-.78*terraceArch,1.));
    // Under a hoop the wide underside is visible, even from Deck 6.
    distanceToRail=max(0.,distanceToRail-1.94*terraceArch*max(0.,sight.y));
    vec3 n=normalize(cross(dFdx(vGallery),dFdy(vGallery)));
    vec3 lip=diffuseColor.r>.61?${rgb('paper')}:diffuseColor.r<.21?${rgb('ink')}:${rgb('sand')};
    vec3 fold=n.y<-.58?${rgb('lavender')}:lip;
    vec3 opal=mix(${rgb('chalk')},${rgb('ochre')},terraceNight*.62);
    float strip=smoothstep(.54,.76,vTrim.y);
    vec3 trim=mix(fold,opal,strip);
    // From the opposite side, the thin rings resolve to one folded
    // edge. Light the face turned towards the starboard slot.
    bool exposed=n.x+.264*n.z>0.;
    vec3 span=n.y<-.52||!exposed?${rgb('lavender')}:${rgb('paper')};
    // Shorter sightlines to the deck rims retain the light edge, and
    // the overhead hoops group into the colour of the light well.
    vec3 away=mix(span,mix(${rgb('sky')},${rgb('key')},terraceNight),terraceArch);
    float mass=smoothstep(8.,25.+23.*terraceArch,distanceToRail);
    diffuseColor.rgb=mix(trim,away,mass);
    // The starboard sill contains the only opal. The opposite
    // profile is capped in ceramic. Leave a pen edge on each
    // rolled nose and one honey-coloured seam on the live shoe.
    if(vTrim.y>3.5){
     float glass=smoothstep(4.57,4.88,vTrim.y);
     vec3 cover=n.y<-.52?${rgb('paper')}:${rgb('sky')};
     float lip=abs(vGallery.z)-11.58;
     float w=max(.006,fwidth(lip)*.55);
     float seat=1.-smoothstep(.088-w,.088+w,abs(lip));
     float brass=smoothstep(4.21,4.44,vTrim.y);
     vec3 shoe=mix(cover,${rgb('ink')},seat);
     diffuseColor.rgb=mix(mix(shoe,${rgb('ochre')},brass),${rgb('opal')},glass);
     if(vGallery.z>0.){
      // The splice runs diagonally across the physical lens. The
      // same width, station and skew cut the floor's light beneath.
      float s=(vGallery.z-terraceJoint.z)/.72;
      float x=vGallery.x-terraceJoint.x+${avenueJoint.skew}*s;
      float across=abs(mod(x+.5*terraceJoint.y,terraceJoint.y)-.5*terraceJoint.y);
      float cut=across-${avenueJoint.width*.5};
      float fw=max(.001,.54*fwidth(x));
      vec3 clampFace=mix(${rgb('ocean')},${rgb('key')},step(.86,abs(s)));
      float band=1.-smoothstep(-fw,fw,cut);
      diffuseColor.rgb=mix(diffuseColor.rgb,clampFace,band*glass);
     }
    }
   }
  `);
  prepareClock(s);
  // The clock and gallery have separate meshes. Their enamel uses
  // the same UV channel and sampler, with one linked program.
  if(lettering)s.uniforms.clockDial.value=lettering;
 };
 if(lettering)m.addEventListener('dispose',()=>lettering.dispose());
 m.onBeforeCompile.desktopRigid=true;
 const o=new T.Mesh(g,m);o.name=name;o.userData={noCollide:true,renderOnly:true};return o;
}

function strip(raw,profile,point,distance){
 const start=raw.position.length/3,c=new T.Color();
 for(const [r,h,hex,intensity] of profile){
  raw.position.push(...point(r,h));c.setHex(hex);raw.color.push(c.r,c.g,c.b);
  raw.uv.push(distance,intensity);
 }
 return start;
}
function link(raw,a,b,N){
 for(let k=0;k<N-1;k++)raw.index.push(a+k,a+k+1,b+k,b+k,a+k+1,b+k+1);
}
const data=()=>({position:[],color:[],uv:[],index:[]});

export function galleryEdges(layout,night,compact=false){
 const raw=data(),levels=[];
 for(const deck of layout.decks){
  if(deck.number<7||deck.number>20||!deck.atrium?.outline)continue;
  const line=gallerySpine(deck.atrium.outline),boxes=stops(deck,layout);
  let s=0,end=-1,last=-1,metres=0;
  const add=(p,dist)=>strip(raw,section,(r,h)=>[p[0]+p[2]*r,deck.y+h,p[1]+p[3]*r],dist);
  for(let i=0;i<line.length;i++){
   const a=line[i],b=line[(i+1)%line.length],length=span(a,b);
   for(const [lo,hi] of intervals(a,b,boxes)){
    const x=s+length*lo,y=s+length*hi;
    if(y-x<.00001)continue;
    const k=Math.abs(end-x)<1e-6?last:add(lerp(a,b,lo),x);
    last=add(lerp(a,b,hi),y);link(raw,k,last,section.length);metres+=y-x;end=y;
   }
   s+=length;
  }
  levels.push({deck:deck.number,metres:Math.round(metres)});
 }
 const ends=markGalleryEnds(raw,layout);
 const o=moulding('Atrium / radiused gallery coves',night,raw,null,ends.length?landingLetters(compact ? .625 : 1.25):null);
 o.userData.levels=levels;o.userData.ends=ends;return o;
}

// A shallow bow keeps the centre of the daylight panel unobstructed. The
// crown stays below the existing sky. The feet land in two continuous sills.
export function roofBows(layout,night,compact=false){
 const raw=data(),roof=layout.decks.find(d=>d.number===20),edge=roof.atrium.outline;
 const xs=edge.map(p=>p[0]),lo=Math.min(...xs),hi=Math.max(...xs),width=Math.max(...edge.map(p=>Math.abs(p[1])));
 const y=roof.y+3.57,L=hi-lo,N=Math.round(L/12.4),count=32;
 const bow=[
  [-.19,0,0xe8d5b4,0],[-.19,-.12,0xb38952,0],[-.144,-.17,0xffebd9,.16],
  [-.095,-.19,0xf2d09d,.09],[-.07,-.17,0xffdf92,1.6],[.07,-.17,0xffdf92,1.6],
  [.095,-.19,0xf2d09d,.09],[.144,-.17,0xffebd9,.16],[.19,-.12,0xb38952,0],[.19,0,0xe8d5b4,0]
 ];
 for(let i=0;i<N;i++){
  const x=lo+(i+.5)*L/N;let last;
  for(let k=0;k<=count;k++){
   const t=k*2/count-1,rise=t*t*(1.13+.45*t*t);
   const start=strip(raw,bow,(dx,h)=>[x+dx,y-rise+h*(1.+.45*t**6),width*t],t*width);
   if(k)link(raw,last,start,bow.length);last=start;
  }
 }
 const {inset,below}=avenueLamp;
 for(const sign of [-1,1]){
  const lamp=sign>0?6:4;
  const side=[[.018,.1,0x28404a,4],[.018,-1.54,0x1a3943,4],
   [inset+1.47,-below+.68,0xc39952,4],[inset+1.47,-below+.25,0x1a3943,4],
   [inset+.72,-below+.16,0xffda93,lamp],[inset-.72,-below-.16,0xffda93,lamp],
   [inset-.93,-below-.19,0x1a3943,4],[-.06,-1.62,0x865835,4]];
  const at=x=>strip(raw,side,(r,h)=>[x,y+h,sign*(width-r)],x);
  link(raw,at(lo),at(hi),side.length);
 }
 const site=clockSite(lo,hi,N,y,width,layout.decks[5].y);
 const countClock=addClock(raw,site);
 const first=lo+(avenueJoint.first+.5)*L/N,pitch=avenueJoint.step*L/N;
 const o=moulding('Atrium / champagne skylight bows',night,raw,site,null,new T.Vector3(first,pitch,width-inset));
 o.userData.opal={x:(lo+hi)*.5,z:width-inset,y:y-below,width:L,joint:{first,pitch}};
 o.userData.bows=N;o.userData.clock=site;o.userData.clockTriangles=countClock;
 // The opal housing already has its blue-black inner lining. Keep this
 // silhouette on phones, without three passes for the high gilt relief.
 if(!compact)meridian(o,night,{lo,hi,y,width,N});
 return o;
}
