import {paint,rgb} from '../album.js';
import * as T from 'three';
import {parkFans} from './atrium-grass.js';
import {seed} from './arrival-botany.js';

// Cross sections are bowed and pitched so the foliage reads from balconies
// as well as at eye level. The base sinks inside the soil, never a billboard
// which rotates to follow a passing player.
export function clumps(){
 const pos=[],uv=[],col=[],indices=[];
 function tuft(kind,x,y,z,width,height,turn,slope,shade,flip=false){
  const c=Math.cos(turn),s=Math.sin(turn),k=pos.length/3;
  for(let i=0;i<3;i++){
   const t=i*.5;
   for(let j=0;j<3;j++){
    const dx=(j-1)*width*(.38+.12*Math.sin(t*2.7)),dz=(slope*t+.19*(1-Math.abs(j-1)))*width;
    const h=height*(t+.046*Math.cos(j*7.4+turn)*t);
    pos.push(x+c*dx-s*dz,y+h,z+s*dx+c*dz);
    uv.push(((kind&1)+.014+.486*(flip?2-j:j))*.5,1-((kind>>1)+.985-.97*t)*.5);
    const light=shade*(.33+.7*t);
    col.push(light*1.05,light,light*.95);
    const n=k+i*3+j;
    if(i<2&&j<2)indices.push(n,n+1,n+3,n+1,n+4,n+3);
   }
  }
 }
 function mesh(root,mat,name){
  if(!indices.length)return 0;
  const g=new T.BufferGeometry();
  for(const [key,array,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])
   g.setAttribute(key,new T.Float32BufferAttribute(array,n));
  g.setIndex(indices);g.computeBoundingSphere();
  const o=new T.Mesh(g,mat);o.name=name;o.userData={noCollide:true,renderOnly:true};root.add(o);
  return indices.length/3;
 }
 return {tuft,mesh};
}

// One scalloped silhouette per spray. Large flat returns stay legible
// through the cutout mip chain even from the upper decks.
function crownSheet(tree){
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');
 for(let i=0;i<4;i++){
  g.save();g.translate((i%2)*512+256,(i>>1)*512+486);
  const path=new Path2D();
  path.moveTo(0,0);
  if(tree){
   path.bezierCurveTo(-93,-28,-245,-10,-198,-144);
   path.quadraticCurveTo(-255,-214,-155,-265);
   path.quadraticCurveTo(-155,-384,-53,-358);
   path.quadraticCurveTo(12,-506,61,-372);
   path.quadraticCurveTo(174,-390,151,-274);
   path.quadraticCurveTo(247,-284,198,-144);
   path.quadraticCurveTo(247,-83,129,-73);
   path.quadraticCurveTo(137,-13,0,0);path.closePath();
   g.fillStyle=i===2?paint.shoot:paint.leaf;g.fill(path);g.save();g.clip(path);
   g.fillStyle=paint.pine;g.beginPath();g.moveTo(-245,-199);
   g.quadraticCurveTo(-81,-80,-86,-191);g.quadraticCurveTo(60,-109,77,-246);
   g.quadraticCurveTo(218,-242,223,-373);g.lineTo(256,0);g.lineTo(-256,0);g.fill();g.restore();
   g.lineWidth=8;g.strokeStyle=paint.ink;g.stroke(path);
  }else for(let j=-2;j<=2;j++){
   g.save();g.rotate(j*.42);g.scale(.86,1-.23*Math.abs(j));
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-163,-244,0,-456);
   g.quadraticCurveTo(127,-183,0,0);g.fillStyle=(i+j)%2?paint.leaf:paint.shoot;
   g.fill();g.lineWidth=9;g.strokeStyle=paint.ink;g.stroke();g.restore();
  }
  g.restore();
 }
 return new T.CanvasTexture(c);
}

// From Deck 19 a tree across the market is still a hundred pixels high.
// Keep its curls while we can read them. Beyond the clock, separate
// just two masses and let the last row go to the colour of the lawn.
function groveProfile(s,season,wood=false){
 const v='varying vec4 treeReach;\n';
 s.vertexShader=v+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  float reach=length(mvPosition.xyz);
  // The third quadrant holds each upward curl, one address for
  // the whole spray. Resolve these to a single lit face before
  // the tree drops into the deep row.
  float crest=step(max(uv.x,uv.y),.5);
  // A negative blade encodes height along a small tuft. Let the
  // tip disappear first. The last few centimetres merge into the
  // turf before a screen contour can turn them into loose dots.
  float blade=color.r<0.?clamp(1.83+color.r-1.56*smoothstep(4.5,17.,reach),0.,1.):1.;
  treeReach=vec4(smoothstep(48.,114.,reach),smoothstep(102.,211.,reach),
   crest*(1.-smoothstep(86.,169.,reach)),blade);`);
 s.fragmentShader=v+s.fragmentShader.replace('#include <alphatest_fragment>',`diffuseColor.a*=treeReach.w;
  #include <alphatest_fragment>
  vec3 block=${wood?`mix(${rgb('walnut')},${rgb('cedar')},.38)`:`mix(${rgb('pine')},${rgb('leaf')},.40)`};
  ${wood?'':`block=mix(block,mix(${rgb('leaf')},${rgb('shoot')},.32),treeReach.z*.86);`}
  block*=mix(vec3(1.),vec3(.53,.55,.71),${season});
  vec3 farTree=mix(${rgb('pine')},${rgb('sky')},.27);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(block,farTree,treeReach.y),treeReach.x);`);
}

export function foliageAtlas(name,url,night){
 if(!url)return;
 const drawn=name==='Atrium / evergreen crowns'||name==='Atrium / four seasons'||name==='Atrium / spring ferns';
 const tex=drawn?crownSheet(name.endsWith('crowns')):new T.TextureLoader().load(url);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const m=new T.MeshBasicMaterial({name,map:tex,vertexColors:true,side:T.DoubleSide,alphaTest:.43,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.sunset=night;
  if(drawn)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.41,.45),sunset);');
  s.fragmentShader='uniform float sunset;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb*=mix(vec3(.99,1.,1.04),vec3(.47,.37,.276),sunset);
  `);
  if(drawn)groveProfile(s,'sunset');
 };
 m.customProgramCacheKey=()=>drawn?'quay-crowns':'seasonal-border';
 m.onBeforeCompile.orderedMultiDraw=true;
 m.onBeforeCompile.desktopRigid=true;
 return m;
}

export function lightTrees(scene,night){
 const leaves=foliageAtlas('Atrium / evergreen crowns',typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-atrium-arbor.webp'],night);
 if(!leaves)return 0;
 leaves.alphaTest=.36;
 let wood,count=0;
 for(const group of scene.children)if(group.name==='Ship garden / Atrium trees'){
  for(const mesh of group.children){
   if(mesh.name.endsWith(' canopy')){mesh.material=leaves;count++;}
   if(mesh.name.endsWith(' bark')){
    if(!wood){
     wood=mesh.material.clone();wood.name='Atrium / shaded bark';
     wood.onBeforeCompile=s=>{
      s.uniforms.groveNight=night;
      s.fragmentShader='uniform float groveNight;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       diffuseColor.rgb*=mix(vec3(.84,.64,.53),vec3(.32,.20,.15),groveNight);
      `);
      groveProfile(s,'groveNight',true);
     };
    }
    wood.onBeforeCompile.orderedMultiDraw=true;
    mesh.material=wood;
   }
   // Both hooks only tint the colour, so each part draws where its geometry says: declared to the walk's occlusion
   // (userData.occlusionBox, group-occlusion.js) rather than marked as keeping geometry, which other tests also read.
   if(mesh.material===leaves||mesh.material===wood){if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();mesh.userData.occlusionBox=mesh.geometry.boundingBox.clone();}
  }
 }
 return count;
}

export function plantBorders(root,parts,night,facade,floorY){
 const mat=foliageAtlas('Atrium / four seasons',typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-atrium-blooms.webp'],night);
 if(!mat)return 0;
 const plants=clumps(),r=seed(8473);
 for(const p of parts)if(p.part==='garden_planter'){
  const [x,y,z]=p.at,[w,h]=p.size,top=y+h*.5+.041,lobby=p.room==='atrium6-lobby';
  const variation=Math.floor(r()*3);
  for(let i=0;i<5;i++){
   const xx=x+(i-2)*w*.173,zz=z+.09*Math.cos(i*2.7);
   const k=i%2===0?2:i===3?variation:(lobby?1:0);
   const W=.7+.17*r(),H=(k===2?.39:k===3?.68:.53)+r()*.19;
   const roll=r()*.9-.45;
   for(let j=0;j<3;j++)plants.tuft(k,xx,top,zz,W,H*(j?.88:1),roll+j*2.09,.18+r()*.19,.92+r()*.28,r()<.5);
  }
 }
 root.userData.lawnFans=parkFans(facade,floorY,plants);
 return plants.mesh(root,mat,'Atrium / hostas, azaleas and hydrangeas');
}
