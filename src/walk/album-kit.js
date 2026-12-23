import {castTone} from './cast-tone.js';
import stops from './album-stops.json' with {type:'json'};
import {placeServiceCollisions} from './ship-fixture-service.js';
import * as T from 'three';
import {paint,rgb,inkScale} from '../album.js';
import {bevelBox} from './ship-fixture-geometry.js';

export const instrumentTime={value:0};

// Each face is a fitted strip in local XY with its front normal at +Z.
// All layout and triangulation is done by scripts/bake-album-type.mjs.
export function typeFace({xy,width,triangles},w,h){
 const g=new T.BufferGeometry(),p=new Float32Array(xy.length*1.5);
 for(let i=0,k=0;i<xy.length;i+=2,k+=3){
  p[k]=xy[i]*w/width;
  p[k+1]=xy[i+1]*h/1000;
 }
 g.setAttribute('position',new T.BufferAttribute(p,3));
 g.setIndex(triangles);
 g.computeVertexNormals();
 return g;
}

// One indexed draw per visibility region. Face colours and chosen seam
// coordinates are baked once. UV ink is continuous across each quad's
// diagonal and clipped by ordinary geometry in every walk depth mode.
export function albumKit(origin,map){
 const flight=map?.name==='Bridge flight instruments';
 // The bottom of the flight sheet carries a printed receipt right
 // up to column 2033. Use the unused guard at the lower right so no
 // trace of a label colours the rest of the enamel.
 const white=flight?[.997,.002]:[.992,.007];
 const casts=[];
 const positions=[],colours=[],seams=[],indices=[],atlas=[];
 const coloursByName=Object.fromEntries(Object.entries(paint).map(([k,v])=>[k,new T.Color(v)]));
 const sides={paper:'lavender',chalk:'porcelain',porcelain:'sky',orange:'shade',
  lit:'orange',teal:'ocean',ocean:'key',sky:'shade',lavender:'violet',shade:'key'};
 const penGLSL=`
 varying vec2 vSeam;
 varying float vRange;
 uniform float inkScale;
 void keyline(inout vec3 c){
  vec2 pixels=max(vec2(.00001),sqrt(dFdx(vSeam)*dFdx(vSeam)+dFdy(vSeam)*dFdy(vSeam)));
  vec2 dist=(.5-abs(vSeam-.5))/pixels;
  // A short face can still be an intentional groove or a key cap.
  // Let the face assignment below decide where a seam belongs.
  float a=clamp(.5+0.8*(inkScale-min(dist.x,dist.y)),0.,1.);
  // The enamel is still linear here. Compensate a partially
  // covered pixel for the conversion to display colour.
  a*=1.+0.89*(1.-a);
  c=mix(c,${rgb('key')},a*(1.-smoothstep(5.,32.,vRange)));
 }`;
 function add(g,x,y,z,swatch,ink=false,rotation=null,plate=null){
  if(rotation)g.applyQuaternion(rotation);
  const {position:p,normal:n,uv}=g.attributes,start=positions.length/3;
  for(let i=0;i<p.count;i++){
   positions.push(x+p.getX(i),origin+y+p.getY(i),z+p.getZ(i));
   const side=n.getY(i)<-.55||n.getZ(i)>.56||n.getX(i)>.78;
   const tone=side&&ink!=='flat'?sides[swatch]||swatch:swatch;
   if(plate){
    const [u,v,w,h]=plate;
    atlas.push((u+4+(w-8)*uv.getX(i))/2048,1-(v+4+(h-8)*(1-uv.getY(i)))/(flight?2560:2048));
    colours.push(1,1,1);
   }else{
    atlas.push(white[0],white[1]);
    colours.push(...coloursByName[tone].toArray());
   }
   // Thin service covers have one ruled front. Their folded
   // returns meet the backing without a second pair of lines.
   if(ink==='cover'&&Math.abs(n.getX(i))<.99)seams.push(.5,.5);
   else if(ink==='index')seams.push(-1,.5);
   else if(ink==='flat')seams.push(.5,.5);
   else if(ink&&ink!=='cast'&&uv)seams.push(uv.getX(i),uv.getY(i));
   // bevelBox writes the six broad faces first. Ink those borders once,
   // leaving the bevels and corner triangles clear.
   else if(ink&&ink!=='cast'&&i<24)seams.push(Number(i%4===1||i%4===2),Number(i%4>1));
   else seams.push(.5,.5);
  }
  const batch=ink==='cast'?casts:indices;
  for(const i of g.index.array)batch.push(start+i);
  g.dispose();
 }
 function label(plate,x,y,z,w,h,yaw=-Math.PI/2,roll=0,tilt=0){
  const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ'));
  add(new T.PlaneGeometry(w,h),x,y,z,null,true,q,plate);
 }
 function box(x,y,z,w,h,d,colour,r=0,ink=false,rotation=null){
  add(r?bevelBox(w,h,d,r):new T.BoxGeometry(w,h,d),x,y,z,colour,ink,rotation);
 }
 function pipe(a,b,r,colour){
  const d=new T.Vector3(...b).sub(new T.Vector3(...a));
  add(new T.CylinderGeometry(r,r,d.length(),12),...(a.map((p,i)=>(p+b[i])*.5)),colour,false,
   new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
 }
 function finish(){
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',positions,3],['color',colours,3],['seam',seams,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setAttribute('uv',new T.Float32BufferAttribute(atlas,2));
  g.setIndex(indices);g.computeBoundingSphere();
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
  mat.customProgramCacheKey=()=>flight?'album-flight':'album';
  mat.onBeforeCompile=s=>{
   s.uniforms.inkScale=inkScale;
   s.uniforms.instrumentTime=instrumentTime;
   s.vertexShader='attribute vec2 seam; varying vec2 vSeam; varying float vRange;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nvSeam=seam.x<0.?vec2(.5):seam;vRange=length(mvPosition.xyz);');
   if(flight)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    if(seam.x<0.)transformed.z+=clamp(cameraPosition.z,-4.81,4.81);`);
   // The heading tape on both flight plates shares a slow sweep. No
   // texture uploads, scene traversal or animation loop per console.
   s.fragmentShader='uniform float instrumentTime;\n'+penGLSL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 chart=vec2(vMapUv.x,1.-vMapUv.y)*vec2(2048.,2560.);
    float row=mod(chart.y,488.);
    if(${flight?'true':'false'}&&chart.y<968.&&row>98.&&row<129.&&chart.x>470.&&chart.x<890.){
     float dx=abs(chart.x-(660.+139.*sin(instrumentTime*.42)));
     diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('lit')},1.-smoothstep(6.,10.,dx));
    }
    keyline(diffuseColor.rgb);`);
  };
  const o=new T.Mesh(g,mat);
  o.userData={noCollide:true,renderOnly:true};
  if(casts.length){
   // MIN takes the darker channel of the actual receiver and the ink.
   // A second overlapping caster leaves the result unchanged. Share
   // positions with the enamel draw and keep existing board strokes.
   const sheet=new T.BufferGeometry();
   sheet.setAttribute('position',g.attributes.position);
   sheet.setIndex(casts);
   const shadow=new T.Mesh(sheet,new T.MeshBasicMaterial({
    color:paint.lavender,fog:false,toneMapped:false,transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendEquation:T.MinEquation
   }));
   shadow.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 landing;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n landing=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 landing;\n'+castTone+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=receiverTone(landing);');
   };
   shadow.name='Furniture silhouettes';shadow.material.name='Album_floor_cast';
   shadow.renderOrder=-2;shadow.userData={...o.userData};
   o.add(shadow);
  }
  return o;
 }
 // A group of fittings can be set on the same sloping carrier without
 // splitting the batch or changing its UVs. Applies once, before finish.
 function beginSection(){
  const first=positions.length;
  return matrix=>{
   const p=new T.Vector3();
   for(let i=first;i<positions.length;i+=3)
    p.fromArray(positions,i).applyMatrix4(matrix).toArray(positions,i);
  };
 }
 return {add,box,pipe,finish,label,beginSection};
}

// Static boxes use the walk's instance grid, with the exact same
// centres as the fittings. One query group per distinct solid.
export function fixtureStops(colliders,name,centres){
 if(!colliders||!centres.length)return;
 const {size}=stops[name];
 const g=new T.BoxGeometry(...size).toNonIndexed();
 // Match pitched panels with rigid chords. Never scale a capsule.
 const poses=centres.map(([x,y,z,pitch=0,yaw=0])=>
  new T.Matrix4().makeRotationFromEuler(new T.Euler(0,yaw,pitch,'YXZ')).setPosition(x,y+size[1]/2,z));
 const group=placeServiceCollisions(colliders,name,g.getAttribute('position').array,poses,stops,'album-');
 // Prepared pages raycast the feet against a separate ground index. Reuse
 // the obstacle group there too, as addInstances does for furniture.
 const ground=colliders.v2Ground;
 if(ground&&ground.groups!==colliders.groups)ground.groups.push(group);
 g.dispose();return group;
}

// The interior face of a printed return must write depth. Otherwise
// the contour pass outlines plants across the concourse. Submit the
// pane, muntins and reflected strips together in the enamel batch.
// Culling the original clear wall can then never lose just the ink.
// All quads share a plane with no overlap. The back is transparent.
export function lineGlass(add,room,reach=Infinity){
 const {door,polygon}=room;
 const [x,,z]=door.center;
 const across=door.outward[1]===-1;
 const [along,fixed]=across?[0,1]:[1,0];
 const center=across?x:z;
 const side=across?z:x,outer=side+.059;
 const high=across?3.30:3.24;
 function quad(left,right,low,top,tone,leftShift=0,rightShift=leftShift){
  if(right<=left)return;
  const g=new T.PlaneGeometry(right-left,top-low);
  const pos=g.attributes.position;
  // The bridge has +X as its inward normal. Turning the strip
  // exchanges the ends and reverses the direction along the glass.
  pos.setX(0,pos.getX(0)+(across?leftShift:-rightShift));
  pos.setX(1,pos.getX(1)+(across?rightShift:-leftShift));
  if(!across)g.rotateY(Math.PI/2);
  const u=(left+right)/2;
  add(g,across?u:outer,(low+top)/2,across?outer:u,tone,'flat');
 }
 function glazing(lo,hi){
  if(hi<=lo)return;
  quad(lo,hi,.012,.52,'ocean');
  quad(lo,hi,2.98,high,'ocean');
  // Reflect a pair of slits on alternate bays. Split at the edges
  // so no white stroke floats across a mullion or beyond the frame.
  const pitch=4.6;
  for(let j=Math.floor(lo/pitch);j<Math.ceil(hi/pitch);j++){
   const right=(j+1)*pitch;
   const a=Math.max(lo,j*pitch),b=Math.min(hi,right);
   const l=Math.min(b,Math.max(a,j*pitch+.042)),r=Math.max(l,Math.min(b,right-.042));
   quad(a,l,.52,2.98,'ocean');quad(r,b,.52,2.98,'ocean');
   const start=right-1.41,end=start+.432,slant=-.946;
   if(j%2!==0||l>=start+slant||r<=end){
    quad(l,r,.52,2.98,'sky');
    continue;
   }
   quad(l,r,.52,.61,'sky');quad(l,r,2.54,2.98,'sky');
   quad(l,start,.61,2.54,'sky',0,slant);
   quad(end,r,.61,2.54,'sky',slant,0);
   quad(start,start+.134,.61,2.54,'porcelain',slant);
   quad(start+.134,end-.046,.61,2.54,'sky',slant);
   quad(end-.046,end,.61,2.54,'porcelain',slant);
  }
 }
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length];
  if(Math.abs(a[fixed]-side)>.001||Math.abs(b[fixed]-side)>.001)continue;
  const l=Math.max(-reach,Math.min(a[along],b[along])+.044);
  const r=Math.min(reach,Math.max(a[along],b[along])-.044);
  glazing(l,Math.min(r,center-door.width/2));
  glazing(Math.max(l,center+door.width/2),r);
 }
}
