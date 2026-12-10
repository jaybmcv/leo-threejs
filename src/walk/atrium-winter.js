import * as T from 'three';
import {RINK,rinkOutline} from '../v2/winter-rink-layout.js';
import {WINTER_WALKWAY} from './winter-rink.js';
import {seed} from './arrival-botany.js';
import {walkCanvas} from './canvas.js';
import {foliageAtlas} from './atrium-borders.js';
import {flowers} from './atrium-jasmine.js';
import {metalwork,gilt,lit,bronze,teak,marine} from './atrium-metalwork.js';

// Use the contours already authored into each LOD. Alternate the rings to
// break up the cone's silhouette without changing its collision volume.
function needles(group,mat){
 const cone=group.getObjectByName('Winter_tree_foliage');
 if(!cone||!mat)return 0;
 const r=seed(8616),branches=flowers(),at=new T.Matrix4(),rot=new T.Matrix4();
 const p=cone.geometry.attributes.position,tiers=[];
 // The outer lip of each original skirt is its local maximum radius.
 // Collapse duplicate triangle vertices into quarter-metre sections.
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),z=p.getZ(j),y=p.getY(j),dist=Math.hypot(x,z);
  if(y<.3||dist<.3)continue;
  const k=Math.round(y*4),v=tiers[k];
  if(!v||v.d<dist)tiers[k]={d:dist,y};
 }
 let sprays=0;
 const tone=[0xa5d2b1,0xcee7ac,0xa5c29c,0xdadba0,0xbad6be];
 for(let i=0;i<23;i++){
  const y=1.42+i*.89;
  let radius=.0;
  for(let j=Math.round(4*y)-4;j<=Math.round(4*y)+4;j++){
   if(tiers[j])radius=Math.max(radius,tiers[j].d-.27*Math.abs(tiers[j].y-y));
  }
  radius=Math.min(radius,5.26-.139*y-.0039*y*y);
  if(radius<.17)continue;
  const pitch=Math.min(1,radius*.8),n=Math.max(5,Math.ceil(5.1*radius));
  for(let j=0;j<n;j++){
   const a=2*Math.PI*(j+r()*.35)/n+i*1.739,turn=r()*.36-.18;
   const length=(1.02+.59*r())*(.53+.47*pitch);
   const out=radius+(.58*r()-.24)*pitch;
   at.makeRotationY(a+Math.PI).multiply(rot.makeRotationX(.36+r()*.295));
   at.setPosition(Math.sin(a)*(out-.61*length),y+.68*length+.4*r(),Math.cos(a)*(out-.61*length));
   branches.spray(at,(j+i)%4,0,0,0,(1.81+r()*.99)*(.48+.52*pitch),length,
    .26*r()-.13,turn,r()<.5,tone[Math.floor(r()*tone.length)]);
   sprays++;
  }
 }
 const mesh=branches.build('Atrium / Nordmann fir sprays',mat);
 if(mesh){group.add(mesh);cone.scale.set(.833,1,.833);cone.material.color.setHex(0x90a892);}
 return sprays;
}

function garland(group){
 const points=group.getObjectByName('Winter_tree_lights');
 if(!points)return;
 // Reuse the existing lamp positions, with one small halo per bulb. These
 // stay at their physical size in projection rather than obscuring the star.
 const plane=new T.PlaneGeometry(1,1),b=new T.Matrix4(),t=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion();
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 bulb;
   void main(){
    bulb=uv-.5;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*length(instanceMatrix[0].xyz);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec2 bulb;
   void main(){float d=length(bulb);float glow=(1.-smoothstep(.29,.48,d))*(.64*exp(-d*9.)+.41*exp(-d*d*123.));
    gl_FragColor=vec4(1.,.71,.27,glow);}`});
 const halos=new T.InstancedMesh(plane,m,points.count);
 for(let i=0;i<points.count;i++){
  points.getMatrixAt(i,b);b.decompose(t,q,s);
  t.x*=1.045;t.z*=1.045;b.setPosition(t);points.setMatrixAt(i,b);
  halos.setMatrixAt(i,b.scale(new T.Vector3(12,12,12)));
 }
 points.instanceMatrix.needsUpdate=true;points.computeBoundingSphere();halos.computeBoundingSphere();
 halos.name='Atrium / candle halos';halos.userData={renderOnly:true,noCollide:true};group.add(halos);
 const jewels=group.getObjectByName('Winter_tree_ornaments');
 if(jewels){
  const lacquer=new T.MeshBasicMaterial({vertexColors:false,toneMapped:false});
  lacquer.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vJewel;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vJewel=normalize(normalMatrix*position);');
   shader.fragmentShader='varying vec3 vJewel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 n=normalize(vJewel);float upper=smoothstep(-.45,.77,n.y);
    float glint=max(0.,dot(n,normalize(vec3(-.47,.44,.77))));
    diffuseColor.rgb*=.38+.95*upper;
    diffuseColor.rgb+=vec3(1.,.73,.39)*(.26*pow(1.-abs(n.z),3.)+.17*exp(-40.*abs(n.y-.15)));
    diffuseColor.rgb+=vec3(1.,.98,.74)*(1.4*pow(glint,39.)+.31*pow(glint,6.));
   `);
  };
  jewels.material=lacquer;
 }
}

function scratchedIce(){
 const c=walkCanvas();c.width=c.height=1536;const g=c.getContext('2d'),r=seed(8012);
 g.fillStyle='#000';g.fillRect(0,0,1536,1536);
 for(let i=0;i<363;i++){
  const x=r()*1536,y=r()*1536,a=r()*6.283,radius=220+r()*1000,span=.075+r()*.48;
  g.strokeStyle='rgba(255,255,255,'+(.16+.56*r())+')';g.lineWidth=.51+.85*r();
  // Duplicate edge crossings so a skate mark can continue across the tile.
  for(const dx of [-1536,0,1536])for(const dy of [-1536,0,1536]){
   g.beginPath();g.arc(x+dx,y+dy,radius,a,a+span);g.stroke();
  }
 }
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;return map;
}

function glaze(group,night){
 const ice=group.getObjectByName('Winter_rink_ice');
 if(!ice)return;
 const mat=new T.MeshBasicMaterial({name:'Atrium / frosted silver',toneMapped:false});
 const frost=scratchedIce();
 mat.onBeforeCompile=s=>{
  s.uniforms.evening=night;
  s.uniforms.scratches={value:frost};
  s.uniforms.origin={value:new T.Vector2(RINK.x,RINK.z)};
  s.vertexShader='varying vec3 atIce;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n atIce=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=`varying vec3 atIce;
   uniform float evening;uniform sampler2D scratches;uniform vec2 origin;
   float iceRand(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1153,.185,.1334));v+=dot(v,v.zxy+26.11);return fract(v.y*(v.x+v.z));
   }
   float haze(vec2 p){
    vec2 u=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(iceRand(u),iceRand(u+vec2(1,0)),f.x),
     mix(iceRand(u+vec2(0,1)),iceRand(u+vec2(1)),f.x),f.y);
   }`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 ray=normalize(atIce-cameraPosition);
    vec2 p=atIce.xz-origin;
    vec3 gold=vec3(1.,.593,.208);
    float n=haze(p*3.)-.5;
    float fine=haze(p*23.4)-.5;
    float frost=.09*n+.067*fine+.18*(haze(1.3*p)-.5);
    vec2 rd=normalize(ray.xz+vec2(.00002,0.));
    float bend=n*.16+fine*.153;
    vec3 base=mix(vec3(.394,.492,.596),vec3(.055,.099,.182),evening);
    float fresnel=pow(clamp(1.+ray.y,0.,1.),3.);
    vec3 result=base*(.95+frost+.064*cos(p.y+ray.z*19.+3.*n));
    float side=10.5-abs(p.y);
    float pole=pow(.5+.5*cos(2.33*(p.x-rd.x*side/max(.18,abs(rd.y)))+2.4*bend),7.);
    float glint=(.23+.69*pole)*exp(-.345*side)+.85*exp(-5.8*side);
    result+=gold*glint*(.69+.48*fresnel);
    float imageX=p.x+rd.x*clamp(side/max(.013,abs(rd.y)),.0,38.);
    float posts=pow(.5+.5*cos(imageX*1.765+n*.79),5.);
    result+=gold*.084*posts*fresnel*exp(-.12*side);
    float u=dot(rd,-p),v=abs(dot(vec2(rd.y,-rd.x),p)+bend);
    float h=u*max(.0,-ray.y)/max(.005,length(ray.xz));
    // Reflected boughs and gold pin lights, projected from the tree rather
    // than painted on the ice. Oblique views foreshorten the same silhouette.
    float r=5.52-.208*h+.23*sin(3.68*h)+frost*2.;
    float tree=(1.-smoothstep(r-.63,r+.53,v))*smoothstep(.3,1.37,h)*(1.-smoothstep(20.,23.,h));
    float lights=pow(haze(vec2(v*3.,h*4.)+bend),9.);
    float streak=pow(haze(vec2(v*5.,h*1.4)+bend),9.);
    vec3 pine=vec3(.056,.12,.084)+gold*(lights*1.43+streak);
    result=mix(result,pine,(.22+.49*fresnel)*tree*(1.-smoothstep(4.,25.,h)));
    float ao=exp(-.172*dot(p,p));
    result*=1.-.5*ao;
    result+=gold*.27*exp(-1.4*abs(length(p)-2.17));
    float skate=texture2D(scratches,atIce.xz/12.).r+.57*texture2D(scratches,-atIce.zx/9.).r;
    diffuseColor.rgb=result+skate*mix(vec3(.36,.44,.49),vec3(.147,.163,.207),evening);
   `);
 };
 ice.material=mat;
 const old=group.getObjectByName('Winter_rink_scuffs');if(old)old.visible=false;
 const frame=group.getObjectByName('Winter_rink_frame');
 if(frame)frame.material=new T.MeshStandardMaterial({color:0xcb9a57,roughness:.26,metalness:.48,
  emissive:0x583c20,emissiveIntensity:.42});
}

export function winterCourt(scene,root,y,night){
 const tree=scene.getObjectByName('Deck6_winter_tree'),group=scene.getObjectByName('Deck6_winter_rink');
 if(!tree||!group)return 0;
 const lod=tree.children.find(o=>o.isLOD);
 if(!lod)return 0;
 const mat=foliageAtlas('Atrium / fir needles',typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-atrium-fir.webp'],night);
 const count=needles(lod.levels[0].object,mat);
 const star=tree.getObjectByName('Winter_tree_star');
 if(star){star.scale.setScalar(1.14);star.position.y+=.44;}
 garland(lod.levels[0].object);
 glaze(group,night);
 const b=metalwork(night);
 // Stay inside the physical tree foot. The same two open endpoints as
 // the physical boards leave the full-width gate clear.
 b.round(RINK.x,y,RINK.z,[[.692,.025,marine],[.69,.115,gilt],[.716,.142,lit],[.715,.167,bronze],
  [.702,.205,teak],[.71,.962,gilt],[.738,.99,lit],[.725,1.019,gilt],[.702,1.086,bronze],[.57,1.086]],40);
 const path=[[RINK.x0,RINK.z-RINK.gate/2],...rinkOutline,[RINK.x0,RINK.z+RINK.gate/2]];
 const edge=[[0,.047,bronze],[.059,.063,lit],[.059,.092,gilt],[.056,.111,bronze],[0,.128]];
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z);
  b.rail(edge,(t,r,h)=>[x+t*(u-x)-(v-z)*r/l,y+h,z+t*(v-z)+(u-x)*r/l],[[0,0],[1,l]]);
 }
 const w=WINTER_WALKWAY;
 for(const [z,sign] of [[w.lake[1],1],[w.building[0],-1]]){
  b.rail([[0,-.068,bronze],[.026,-.113,gilt],[.024,-.165,lit],[.017,-.22,bronze],[-.04,-.246]],
   (x,r,h)=>[x,y+w.rise+h,z+sign*r],[[RINK.x0,0],[w.stage[0],w.stage[0]-RINK.x0]]);
 }
 b.finish(root,'Atrium / rink toe and promenade lamps');
 return count;
}
