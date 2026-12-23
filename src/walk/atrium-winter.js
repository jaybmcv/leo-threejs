import * as T from 'three';
import {rgb} from '../album.js';
import {registerKey,roomKeys} from './light-sources.js';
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

// The green channel is a small upright section through the fir. At the
// shallow angle of a skater a few branch tips and larger lamps survive.
function reflectedFir(g){
 g.save();g.translate(RINK.x0+6,RINK.z0);
 g.fillStyle='#006200';g.fillRect(-.64,.03,1.28,1.64);
 for(const [y,w,sign] of [[12,3.2,1],[9.5,3.56,-1],[7.75,4,1],[5.85,4.35,-1],[4.1,4.67,1],[2.6,4.95,-1],[1.2,5.2,1]]){
  g.save();g.translate(0,y);g.scale(w*sign,1);
  g.fillStyle='#006500';g.beginPath();
  g.moveTo(-.43,3.14);g.lineTo(-.93,.54);g.lineTo(-.79,.57);g.lineTo(-1,.07);
  g.lineTo(-.34,-.18);g.lineTo(-.42,.16);g.lineTo(.48,-.09);g.lineTo(.37,.25);
  g.lineTo(.97,.1);g.lineTo(.83,.81);g.lineTo(1,.63);g.lineTo(.48,3.14);
  g.fill();g.fillStyle='#004800';g.beginPath();
  g.moveTo(-.76,.25);g.lineTo(-.62,.91);g.lineTo(.42,.38);g.fill();
  g.restore();
  for(const [k,h,r] of [[-.89,.46,.17],[-.6,.55,.09],[-.29,.43,.25],[.11,.27,.12],[.56,.76,.24],[.81,.75,.09]]){
   g.fillStyle=r<.15?'#00fd00':'#00c100';
   g.beginPath();g.ellipse(sign*k*w,y+h,r,r*.86,0,0,Math.PI*2);g.fill();
  }
 }
 g.restore();
}

// One map the size of the skating surface. Blue carries the swept footprints
// of the boards and evergreen. Red holds the longer blade cuts.
export function skatingSheet(group,tree){
 const c=walkCanvas(),scale=32;
 c.width=(RINK.x1-RINK.x0)*scale;c.height=(RINK.z1-RINK.z0)*scale;
 const g=c.getContext('2d'),[dx,dz]=roomKeys.promenade.ray;
 g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);
 g.setTransform(scale,0,0,scale,-RINK.x0*scale,-RINK.z0*scale);
 reflectedFir(g);
 g.globalCompositeOperation='lighter';
 function cast(o,x=0,z=0){
  const p=o?.geometry.attributes.position;
  if(!p)return;
  // Positive projected faces only. One nonzero fill per piece gives a
  // solid print with no darker overlaps and no internal triangle edges.
  g.beginPath();
  for(let i=0;i<p.count;i+=3){
   const a=p.getY(i)-RINK.iceRise,b=p.getY(i+1)-RINK.iceRise,c=p.getY(i+2)-RINK.iceRise;
   const X=p.getX(i)+a*dx,Y=p.getZ(i)+a*dz;
   const U=p.getX(i+1)+b*dx,V=p.getZ(i+1)+b*dz;
   const S=p.getX(i+2)+c*dx,T=p.getZ(i+2)+c*dz;
   if((U-X)*(T-Y)<=(V-Y)*(S-X))continue;
   g.moveTo(x+X,z+Y);g.lineTo(x+U,z+V);g.lineTo(x+S,z+T);g.closePath();
  }
  g.fillStyle='#0000ff';g.fill();
 }
 cast(group.getObjectByName('Winter_rink_frame'));
 cast(group.getObjectByName('Winter_rink_gate_posts'));
 cast(tree.getObjectByName('Winter_tree_trunk'),RINK.x,RINK.z);
 cast(tree.getObjectByName('Winter_tree_foliage'),RINK.x,RINK.z);
 // Tracks push off through the only opening in the boards, part around
 // the trunk and tighten at the two ends. Leave space between the cuts.
 const skate=(x,z,a,b,u,v,end,tip,thin=false)=>{
  g.beginPath();g.moveTo(x,z);g.bezierCurveTo(a,b,u,v,end,tip);
  g.lineWidth=thin ? .031 : .047;
  g.strokeStyle=thin?'#920000':'#ec0000';g.stroke();
 };
 skate(-9.85,20.32,-4,20,1.5,15,7,14.7);
 skate(-8.43,20.12,-5,19.84,-.3,16.27,3.2,15.4,true);
 skate(-6.2,20.64,-3.26,21.17,-2,25.6,8.5,24.6);
 skate(-6.03,20.48,-1.15,22.57,1.4,25.82,7.6,24.7,true);
 skate(11,19.7,18.44,16,19,12.6,30,13.8);
 skate(15.2,17.36,20.09,13.59,24.7,12.13,32.4,14.08,true);
 skate(19,22.55,22,30.66,35.2,26.78,36,24.6);
 skate(21.54,26,24,27.55,29.04,28,34.2,25.93,true);
 skate(34.4,21.73,44.3,19.6,53,18.4,57.32,22.4);
 skate(58,23.8,52.3,16.3,47,20,39.7,20.44,true);
 skate(46,12.34,59.8,13.4,64.66,27,45,28);
 skate(49.87,13.35,57.3,14.35,58.6,18,57,21.43,true);
 skate(59,23.12,57.25,26.61,50,26.91,37.44,27.35);
 const map=new T.CanvasTexture(c);
 map.flipY=false;map.anisotropy=4;
 return map;
}

function glaze(group,tree,night){
 const ice=group.getObjectByName('Winter_rink_ice');
 if(!ice)return;
 const mat=new T.MeshBasicMaterial({name:'Atrium / frosted silver',toneMapped:false});
 const frost=skatingSheet(group,tree);
 mat.onBeforeCompile=s=>{
  s.uniforms.evening=night;
  s.uniforms.scratches={value:frost};
  s.uniforms.origin={value:new T.Vector2(RINK.x,RINK.z)};
  s.uniforms.span={value:new T.Vector2(RINK.x1-RINK.x0,RINK.z1-RINK.z0)};
  s.vertexShader='varying vec3 atIce;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n atIce=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=`varying vec3 atIce;
   uniform float evening;uniform sampler2D scratches;uniform vec2 origin,span;
   float iceEdge(float d){
    float w=max(.0001,.58*fwidth(d));
    return 1.-smoothstep(-w,w,d);
   }`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=atIce.xz-origin;
    vec3 marks=texture2D(scratches,.5+p/span).rgb;
    // A cold opaque sheet with a reflected fir and warm pin lights. A virtual upright through the
    // trunk keeps the boughs registered when circling it on skates.
    vec3 result=mix(${rgb('porcelain')},${rgb('returnFace')},evening);
    result=mix(result,${rgb('lavender')},marks.b);
    vec3 eye=atIce-cameraPosition;
    float run=max(.0001,length(eye.xz));
    vec2 line=eye.xz/run;
    float h=dot(line,p)*eye.y/run;
    float u=dot(vec2(-line.y,line.x),p);
    float mask=texture2D(scratches,vec2(6.+u,h)/span).g;
    float tree=min(1.,mask*2.54)*(1.-smoothstep(10.,15.,h));
    vec3 pine=mix(${rgb('ocean')},${rgb('ochre')},smoothstep(.4,.72,mask));
    pine=mix(pine,${rgb('chalk')},smoothstep(.76,.96,mask));
    result=mix(result,pine,tree*mix(.73,.98,smoothstep(.42,.60,mask)));
    // Reflect the single brass rail. Intersect the mirrored viewing
    // ray with its real height and clip the return at the gate.
    vec2 rail=p+eye.xz*((1.045-${RINK.iceRise})/max(.2,-eye.y));
    vec2 q=abs(rail)-.5*span+${RINK.radius.toFixed(1)};
    float edge=${RINK.radius.toFixed(1)}-length(max(q,0.))-min(0.,max(q.x,q.y));
    float board=iceEdge(max(abs(edge)-.147,min(rail.x+span.x*.5-.5,${(RINK.gate/2).toFixed(1)}-abs(rail.y))));
    result=mix(result,${rgb('warmPool')},board*.79*(1.-tree));
    diffuseColor.rgb=mix(result,${rgb('opal')},marks.r*.86);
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
 const {ray,source}=roomKeys.promenade;
 // The winter surface reaches 16 metres beyond the promenade receiver.
 // A skater crossing that boundary still follows the same light.
 registerKey('rink',y,[RINK.x0,RINK.x1,RINK.z0,RINK.z1],ray,source,
  ['Winter_rink_frame','Winter_rink_gate_posts','Winter_tree_trunk','Winter_tree_foliage'],.018);
 glaze(group,tree,night);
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
