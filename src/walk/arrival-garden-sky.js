import {paint,rgb} from '../album.js';
import {roomKeys,gardenWell} from './light-sources.js';
export const gardenNight={value:0};
import * as T from 'three';

// Both maps are made once. Wrapped lattice edges let the clouds move without
// resetting and let the cambium follow a closed ring around each fork.
function lattice(seed){
 const table=Float32Array.from({length:65536},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
 return (x,y,w,h)=>{
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  const l=i&(w-1),r=(i+1)&(w-1),t=(j&(h-1))*256,k=((j+1)&(h-1))*256;
  return (table[t+l]*(1-a)+table[t+r]*a)*(1-b)+(table[k+l]*(1-a)+table[k+r]*a)*b;
 };
}

function map(size,fill){
 const data=new Uint8ClampedArray(size*size*4);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++)fill(data,4*(j*size+i),i/size,j/size);
 const t=new T.DataTexture(new Uint8Array(data.buffer),size,size);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}

let cloudMap;
function makeCloudMap(){
 const sample=lattice(421);
 return map(512,(p,i,x,y)=>{
  let mist=0,tufts=0,weight=.46;
  for(let n=4;n<=256;n*=2){
   const f=sample(x*n,y*n,n,n)-.5;
   mist+=weight*f;tufts+=weight*(.25-Math.abs(f));weight*=.61;
  }
  p[i]=128+390*mist;p[i+1]=128+530*tufts;p[i+2]=0;p[i+3]=255;
 });
}

// Laminated channels in the real oval above the climbable tree. Four
// chords meet the 64 subdivisions in the timber trellis. Sizes here are
// in metres on the panel. Keep a broad open sightline through the middle.
const gardenGlazing=`
 vec3 growGlass(vec3 field,vec2 p,vec2 aperture){
  float radius=length(aperture);
  float rim=1.-radius;
  float aa=max(.0001,fwidth(rim));
  vec2 px=max(vec2(.0001),fwidth(p));
  // Gasket, light-catching lip and the broad pale underside.
  vec3 enamel=mix(${rgb('key')},${rgb('sky')},smoothstep(.012-aa,.012+aa,rim));
  enamel=mix(enamel,${rgb('frost')},smoothstep(.028-aa,.028+aa,rim));
  enamel=mix(enamel,${rgb('ink')},smoothstep(.052-aa,.052+aa,rim));
  // Two pairs of chordal glazing bars. The central lock runs with
  // the long span. A wider shoe meets each side of the aperture.
  float x=abs(p.x),z=abs(p.y);
  float u=min(abs(x-${gardenWell.mullions[1]}),abs(x-${gardenWell.mullions[0]}));
  // Folded side of the channel. Let the lit face occupy the centre
  // even when the whole visible width drops below two pixels.
  float joint=min((u-${gardenWell.sash})/px.x,(z-${gardenWell.spine})/px.y);
  float lip=min((u-.074)/px.x,(z-.072)/px.y);
  float foot=min((u-.177)/px.x,(z-.20)/px.y);
  float shoe=max(foot,(rim-.117)/aa);
  float clasp=max((u-.20)/px.x,(z-.21)/px.y);
  float cap=min(shoe,clasp);
  vec3 bar=mix(${rgb('lavender')},${rgb('sky')},smoothstep(-.5,.5,lip));
  bar=mix(bar,${rgb('ink')},.83*smoothstep(-1.32,-.42,joint));
  bar=mix(bar,${rgb('ocean')},1.-smoothstep(-.5,.5,cap));
  // Turn button over each splice. The rivet disappears as a unit.
  float dotRadius=length(vec2(u,z));
  float aaPin=max(px.x,px.y);
  float fade=1.-smoothstep(.039,.119,aaPin);
  bar=mix(bar,${rgb('ink')},fade*(1.-smoothstep(.117-aaPin,.117+aaPin,dotRadius)));
  bar=mix(bar,${rgb('teal')},fade*(1.-smoothstep(.084-aaPin,.084+aaPin,dotRadius)));
  bar=mix(bar,${rgb('chalk')},fade*(1.-smoothstep(.04-aaPin,.04+aaPin,dotRadius)));
  // The inner rim covers the ends of the channels.
  field=mix(field,bar,1.-smoothstep(-.5,.5,min(joint,cap)));
  field=mix(field,enamel,1.-smoothstep(.065-aa,.065+aa,rim));
  return field;
 }
`;

const stars=`   // A filtered point spread keeps the constellations stationary at a grazing angle.
   float stars(vec2 p,float sparse){
    vec2 cell=floor(p);
    vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    vec3 r=fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 d=fract(p)-.18-r.xy*.64;
    float s=.013+.025*pow(r.x,5.);
    float sigma=s*s+.07*dot(fwidth(p),fwidth(p));
    return step(sparse,r.z)*s*s/sigma*exp(-.5*dot(d,d)/sigma);
   }`;
const front=`    vec2 uv=p*.080+vec2(.29,.64)-seconds*vec2(.010,.0022);
    vec2 flow=texture2D(weather,uv*.51).rg-.5;
    uv+=flow*.105;
    vec2 a=texture2D(weather,uv).rg;
    vec2 b=texture2D(weather,uv*2.43+seconds*vec2(.004,-.002)).rg;
    float f=.68*a.x+.22*a.y+.21*b.y+.09*b.x;`;
const printWeather=`    // Screen-printed weather under the crop trellis. Wind still moves
    // the cloud edge, but there is no hot spot during the night shift.
    float width=max(.001,fwidth(f));
    color=mix(${rgb('sky')},${rgb('opal')},smoothstep(.66-width,.66+width,f));
    // The night screen under this roof is a blue field with one cloud
    // value. A black cutout reads as a missing piece of foliage between
    // the two illuminated shelves. Keep the same clock and moving front.
    float veil=smoothstep(.636-width,.636+width,f);
    dusk=mix(${rgb('shade')},${rgb('watchBlue')},veil);
    dusk+=${rgb('paper')}*(1.-.75*veil)*(stars(p*2.72,.79)*2.6+stars(p*5.1,.89)*1.6);`;

// The phone pack has the ceiling above this opening but no separate
// sky mesh. Project along the sight ray onto the same ellipse, at the
// same height. Reuse the atrium clock and weather map in both views.
export const projectedWell=`
 ${stars}
 ${gardenGlazing}
 uniform sampler2D weather;
 uniform float seconds,night;
 void printWell(inout vec3 ink,vec3 pos){
  float y=${gardenWell.sky[0]}-35.7;
  if(pos.y<y-.001||pos.y>y+.16||cameraPosition.y>=y-.002)return;
  vec2 centre=vec2(${gardenWell.centre});
  vec2 span=vec2(${gardenWell.sky.slice(1)});
  vec2 p=mix(cameraPosition.xz,pos.xz,(y-cameraPosition.y)/(pos.y-cameraPosition.y))-centre;
  vec2 sky=p/span;
  if(dot(sky,sky)>1.)return;
  vec3 color,dusk;
  ${front}
  ${printWeather}
  ink=growGlass(mix(color,dusk,night),p,sky);
 }
`;

// Both artificial skies use the same weather field. The long ship roof uses its
// own aspect ratio so that the solar disc stays round across its native panels.
export function gardenSkyMaterial(halfWidth=gardenWell.sky[1],halfDepth=gardenWell.sky[2],celestial=false){
 return new T.ShaderMaterial({
  name:'Garden / cirrus and sunlit cumulus',toneMapped:false,
  uniforms:{weather:{value:cloudMap??=makeCloudMap()},seconds:{value:0},night:celestial?{value:0}:gardenNight,span:{value:new T.Vector2(halfWidth,halfDepth)}},
  // The view through the trellis shares depth with the opaque ceiling.
  // Without the log chunks the roof paints straight over this opening.
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 sky;
   void main(){
    sky=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec2 sky;
   ${celestial?'':gardenGlazing}
   uniform sampler2D weather;
   uniform float seconds,night;
   uniform vec2 span;
${stars}
   void main(){
    // Metre coordinates keep the light circular in the elliptical aperture.
    vec2 p=sky*span;
    float haze=smoothstep(.14,1.18,length(sky));
    vec3 blue=mix(vec3(.063,.313,.69),vec3(.51,.78,.94),haze);
    vec2 d=p-vec2(-2.9,-.93);
    float sun=length(d);
${front}
    float puff=smoothstep(.565,.785,f);
    float slope=f-(.68*texture2D(weather,uv-.013*d/(sun+.1)).r+.26);
    float wisp=texture2D(weather,p*vec2(.046,.23)+.08*flow-seconds*vec2(.006,.003)).r;
    blue+=vec3(.24,.19,.12)*smoothstep(.58,.91,wisp);
    vec3 glow=vec3(1.,.84,.56)*(.54*exp(-sun*1.09)+.18*exp(-sun*.32));
    vec3 white=mix(vec3(.52,.686,.84),vec3(1.,.983,.917),clamp(.86-1.4*(f-.63)-2.1*slope,0.,1.));
    vec3 color=mix(blue+glow,white+glow*.36,puff);
    color+=vec3(1.,.94,.68)*(1.-smoothstep(.20,.255,sun))*(1.-.86*puff);
    // Preserve the original celestial dome in the atrium.
    vec3 dusk=mix(vec3(.052,.044,.13),vec3(.42,.20,.26),.36+.64*haze);
    dusk=mix(dusk,vec3(.39,.265,.37),puff*.83)+glow*.20;
    ${celestial?`
    color=mix(color,vec3(.026,.285,.72)+glow,(1.-puff)*.36);
    float dust=texture2D(weather,p*vec2(.015,.069)+.023*flow).r;
    float band=exp(-.58*abs(p.y-.95*sin(p.x*.43)-1.8*flow.y));
    dusk=mix(vec3(.0025,.006,.024),vec3(.011,.044,.103),haze);
    dusk+=vec3(.018,.056,.12)*band*pow(.25+.91*dust,2.);
    dusk+=vec3(.019,.012,.034)*puff+.12*vec3(.049,.26,.4)*wisp;
    dusk+=vec3(.69,.83,1.)*stars(p*6.2,.65)*1.7+vec3(1.,.86,.69)*stars(p*2.67,.84)*1.64;
    color+=vec3(.24,.096,.033)*(4.*night*(1.-night))*haze;
    `:`
${printWeather}
    `}
    color=mix(color,dusk,night);
    ${celestial?'':'color=growGlass(color,p,sky);'}
    #include <logdepthbuf_fragment>
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 });
}
export function installSkylight(group){
 const mat=gardenSkyMaterial();
 const [height,rx,rz]=gardenWell.sky;
 const g=new T.CircleGeometry(1,96).scale(rx,rz,1).rotateX(Math.PI/2);
 const sky=new T.Mesh(g,mat);sky.name='Garden / moving sky';sky.position.set(-4,height,0);group.add(sky);
 return mat.uniforms.seconds;
}

function bark(){
 const sample=lattice(1846);
 const t=map(512,(p,i,u,v)=>{
  // Split elongated scales with pale edges, fine fibre and irregular fissures.
  const x=u+.046*sample(u*8,v*2,8,2)+.012*sample(u*32,v*4,32,4)+.003*sample(u*128,v*32,128,32);
  const fibre=sample(x*128,v*16,128,16),fleck=sample(u*256,v*256,256,256);
  const ridge=.54*sample(x*32,v*4,32,4)+.29*sample(x*64,v*8,64,8)+.17*fibre;
  const crack=Math.max(0,1-9*Math.abs(ridge-.38)),lip=Math.max(0,1-20*Math.abs(ridge-.48));
  const c=36*(sample(x*8,v*2,8,2)-.5)+52*(ridge-.5)+23*(fibre-.5)+24*(fleck-.5)+lip*24-crack*41;
  p[i]=139+c;p[i+1]=97+c*.88;p[i+2]=63+c*.73;p[i+3]=255;
 });
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return new T.MeshBasicMaterial({name:'Garden / fissured bark',map:t,vertexColors:true,toneMapped:false});
}

// Sweep all the wood into one indexed mesh. A parallel frame carries the
// bark around the elbow of a branch, without a world-axis projection seam.
let sharedBark,figWood;
// The rising trunk turns from the clock-side key to the grow lights
// above the opening. Only the position of the terminal between the
// two values varies with the normal. A few long burrs break that
// edge on the bole. The small forks use the unmarked end of the strip.
function figFinish(){
 const cv=document.createElement('canvas');
 cv.width=128;cv.height=512;
 const c=cv.getContext('2d');
 c.fillStyle=paint.walnut;c.fillRect(0,0,128,512);
 function cut(stock,points){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,512-y);
  c.closePath();c.fillStyle=stock;c.fill();
 }
 cut(paint.cedar,[[52,0],[55,49],[60,76],[54,53],[52,102],[49,110],[55,156],[46,125],[46,166],
  [52,197],[47,212],[59,268],[54,292],[50,287],[53,301],[53,512],[128,512],[128,0]]);
 cut(paint.clay,[[75,63],[85,93],[82,83],[91,129],[85,119],[86,145],[80,123]]);
 cut(paint.clay,[[68,165],[76,203],[69,190],[73,230],[65,196],[61,199]]);
 cut(paint.clay,[[100,268],[105,312],[97,297],[94,286]]);
 cut(paint.claret,[[33,25],[41,84],[36,76],[32,106],[28,44],[36,61]]);
 cut(paint.claret,[[11,198],[15,250],[20,257],[27,283],[15,261]]);
 const t=new T.CanvasTexture(cv);
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return new T.MeshBasicMaterial({name:'Climbing fig / heartwood',map:t,vertexColors:true,toneMapped:false});
}
// Share the sweep down the aisle with the silhouette below it.
export const figLeader=[[0,.72,0,.68],[.02,1.10,.01,.50],[.062,1.77,-.025,.423],[-.063,2.92,-.06,.387],
  [-.044,3.72,.03,.36],[.065,4.32,-.034,.34],[.005,4.93,-.14,.28],[-.35,5.49,-.28,.19],
  [-.53,5.97,-.71,.138],[-.47,6.39,-1.17,.068],[-.68,6.73,-1.58,.014]];
export const figLimbs=[
  [[-.01,4.69,-.09,.226],[-.74,5.12,.12,.17],[-1.47,5.61,.36,.124],[-2.96,5.9,.37,.078],[-4.32,6.37,.04,.022]],
  [[-.19,5.31,-.26,.175],[-1.04,5.71,-.65,.14],[-1.76,5.97,-1.65,.105],[-3.18,6.34,-2.07,.052],[-4.01,6.63,-2.74,.014]],
  [[-.47,5.81,-.61,.108],[-.85,6.18,-1.39,.085],[-1.12,6.23,-2.6,.049],[-1.74,6.67,-3.39,.013]],
  [[.017,4.87,-.11,.206],[.59,5.32,-.39,.167],[1.47,5.68,-.54,.104],[2.42,6.18,-.27,.069],[3.81,6.46,-.62,.017]],
  [[.11,5.06,-.16,.143],[.55,5.9,-.63,.106],[1.34,6.33,-1.36,.073],[2.13,6.41,-2.04,.057],[2.41,6.69,-2.78,.014]],
  [[.16,5.06,-.12,.145],[.62,5.53,.42,.101],[1.27,6.07,.94,.066],[2.28,6.38,1.06,.017]],
  [[-.37,5.5,-.31,.14],[-.64,5.98,.14,.097],[-1.28,6.33,.95,.052],[-2.45,6.58,1.23,.015]]
 ];

export function growAtriumTree(group,leaves,{climbing=true}={}){
 const pos=[],uv=[],colors=[],index=[],tau=2*Math.PI;
 const [ax,az]=roomKeys.arrival.ray,[gx,gz]=roomKeys.grow.ray;
 function limb(path,steps=8,sides=7,flute=.055){
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const frames=curve.computeFrenetFrames(steps,false),length=curve.getLength(),start=pos.length/3;
  const wrap=Math.max(1,Math.round(path[0][3]*3)),phase=start*.73;
  for(let j=0;j<=steps;j++){
   const u=j/steps,p=curve.getPointAt(u),s=curve.getUtoTmapping(u)*(path.length-1),k=Math.min(path.length-2,Math.floor(s));
   const radius=T.MathUtils.lerp(path[k][3],path[k+1][3],s-k);
   const reach=T.MathUtils.smoothstep(p.y,3.6,4.6);
   const keyX=T.MathUtils.lerp(ax,gx,reach),keyZ=T.MathUtils.lerp(az,gz,reach);
   for(let i=0;i<=sides;i++){
    const a=tau*i/sides,n=frames.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[j],Math.sin(a));
    const rib=Math.sin(a*5+u*2+phase)+.48*Math.cos(a*3-u*3);
    const R=radius*(1+flute*rib);
    pos.push(p.x+n.x*R,p.y+n.y*R,p.z+n.z*R);
    if(climbing){
     const face=n.y-keyX*n.x-keyZ*n.z;
     uv.push(.5+.278*face+.07*rib,start===0?.78*u:.828+.159*u);
     colors.push(1,1,1);
    }else{
     const sun=.72+.25*n.y-.21*n.z+.095*n.x+rib*.068;
     const shade=sun*T.MathUtils.smoothstep(p.y,.52,1.56)*.44+sun*.56;
     uv.push(i/sides*wrap,u*length/2.55);
     colors.push(shade,shade,shade);
    }
    if(i<sides&&j<steps){const h=start+j*(sides+1)+i,l=h+sides+1;index.push(h,h+1,l,l,h+1,l+1)}
   }
  }
  return curve;
 }
 limb(figLeader,30,20,.083);
 for(let i=0;i<7;i++){
  const a=i*2.4,c=Math.cos(a),s=Math.sin(a);
  limb([[.25*c,1.71+.17*s,.25*s,.135],[.44*c,1.145,.41*s,.178],[.73*c,.89,.65*s,.104],[c,.776,.94*s,.023]],6,7);
 }
 // Same centres and heights as the jump pads and the gallery bridge.
 for(const [a,y] of climbing?[[Math.PI,1.25],[-Math.PI/2,2.25],[0,3.2],[Math.PI/2,4]]:[]){
  const c=Math.cos(a),s=Math.sin(a);
  limb([[.15*c,y-.82,.15*s,.149],[.54*c,y-.53,.56*s,.118],[.86*c,y-.274,.87*s,.081],[1.15*c,y-.17,1.15*s,.063]]);
 }
 if(climbing)limb([[0,2.86,.17,.123],[.03,3.44,.94,.092],[0,3.88,1.51,.057]]);
 const tuft=([x,y,z],w,n=10)=>{
  leaves.crown(x,y,z,w,n,6);
  // Fold a smaller spray back over each twig end. Otherwise looking straight
  // up reveals the transparent bases of the leaf cards as a circular hole.
  leaves.crown(x-.24*w,y-.045,z+.17*w,w*.66,5,6);
 };
 // Branch endpoints favour the long axis of the oval and leave a light well
 // above the bridge. Side forks start on the parent curve, never in mid-air.
 for(const [i,path] of figLimbs.entries()){
  const b=limb(path,12,8),end=path.at(-1);
  tuft(end,.56,14);
  for(const [j,f] of [.53,.76,.89].entries()){
   const o=b.getPointAt(f),t=b.getTangentAt(f),side=(j%2?1:-1)*(i%2?1:-1);
   const dx=t.x*.37-t.z*side*.63,dz=t.z*.37+t.x*side*.63;
   const h=Math.min(6.7,o.y+(j===0?.53:.27)+.13*Math.sin(1.7*i+j));
   const tip=[o.x+dx,h,o.z+dz,.012];
   limb([[o.x,o.y,o.z,.058],[o.x+dx*.53,h-.17,o.z+dz*.40,.038],tip],5,5);
   tuft(tip,.47+.12*leaves.r(),10);
   if(j===1){
    const fork=[o.x+t.x*.53-dx*.26,h-.14,o.z+t.z*.53-dz*.26,.008];
    limb([[o.x,o.y,o.z,.038],[(o.x+fork[0])*.5,h-.18,(o.z+fork[2])*.5,.021],fork],4,4);
    tuft(fork,.41,7);
   }else leaves.crown(o.x+.19*dx,o.y+.11,o.z+.16*dz,.39,7,6);
  }
 }
 tuft([-.68,6.73,-1.58],.48,10);
 const g=new T.BufferGeometry();g.setIndex(index);
 for(const [name,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 const stock=climbing?(figWood??=figFinish()):(sharedBark??=bark());
 const wood=new T.Mesh(g,stock);wood.name=climbing?'Garden / climbing fig':'Grove / ornamental fig';group.add(wood);
 for(const o of [wood,leaves.finish()])o.position.set(-2.5,0,2.2);
}

