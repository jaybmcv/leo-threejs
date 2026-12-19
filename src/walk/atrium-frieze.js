import {rgb} from '../album.js';
import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {compass} from './atrium-inlays.js';
import {metalwork,gilt,bronze,lit,marine} from './atrium-metalwork.js';

// Two low golden fans meet at each arch shoe. Two compasses fit between
// adjacent arches. Work at native proportions to keep the rose circular.
function panel(){
 const c=walkCanvas();c.width=2048;c.height=512;
 const g=c.getContext('2d'),bg=g.createLinearGradient(0,0,0,512);
 for(const [x,v] of [[0,'#06121e'],[.29,'#163949'],[.68,'#10303d'],[1,'#06141e']])bg.addColorStop(x,v);
 g.fillStyle=bg;g.fillRect(0,0,2048,512);
 const metal=g.createLinearGradient(0,0,0,512);
 for(const [x,v] of [[0,'#ab7439'],[.27,'#ffdc91'],[.52,'#cd8937'],[.85,'#f4c16a'],[1,'#926339']])metal.addColorStop(x,v);
 g.strokeStyle=metal;g.fillStyle=metal;
 const line=(w,x0,y0,x1,y1)=>{
  g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
 };
 for(const [v,w] of [[36,15],[63,4],[85,3],[437,5],[464,12],[482,2]])line(w,0,v,2048,v);
 function star(x,y,r){
  g.save();g.translate(x,y);g.beginPath();
  for(let k=0;k<8;k++){const a=k*Math.PI*.25,s=k%2?.19:1;g.lineTo(r*Math.sin(a)*s,r*Math.cos(a)*s*1.38);}
  g.closePath();g.fillStyle='#ffdf91';g.fill();g.restore();
 }
 const rose=compass();
 for(const sign of [-1,1]){
  g.save();g.translate(1024,0);g.scale(sign,1);
  for(let i=0;i<3;i++){
   const x=630+32*i;
   g.lineWidth=i===1?3:5;
   g.beginPath();g.moveTo(170,239+i*18);
   g.bezierCurveTo(371,239+i*18,544,270+i*17,x,435);g.stroke();
   g.beginPath();g.moveTo(x,435);g.bezierCurveTo(727+i*9,247+i*19,854,180+i*21,1032,180+i*21);g.stroke();
  }
  star(511,208,29);star(773,153,13);
  g.restore();
 }
 g.drawImage(rose.image,834,71,380,380);rose.dispose();
 star(1024,76,15);star(1024,444,15);
 const t=new T.CanvasTexture(c);t.name='Atrium / meridian enamel';t.wrapS=T.RepeatWrapping;
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}

export function meridian(root,night,{lo,hi,y,width,N}){
 const m=new T.MeshBasicMaterial({name:'Atrium / gold leaf',map:panel(),side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.skylightNight=night;
  s.vertexShader='varying vec3 enamelW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nenamelW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='uniform float skylightNight;varying vec3 enamelW;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // Keep the original compass roses sharp on the upper promenade.
   // The repeated medallions disappear as a band before aliasing.
   float farSide=smoothstep(24.,66.,distance(cameraPosition,enamelW));
   vec3 base=mix(${rgb('ocean')},${rgb('key')},skylightNight);
   float gilt=smoothstep(.10,.35,diffuseColor.r);
   diffuseColor.rgb=mix(base,${rgb('oak')},gilt*(1.-farSide));`);
 };
 const L=hi-lo,g=new T.PlaneGeometry(L,1.61),u=g.attributes.uv;
 for(let j=0;j<u.count;j++)u.setX(j,u.getX(j)*2*N);
 const b=metalwork(night,true);
 for(const sign of [-1,1]){
  const o=new T.Mesh(g,m);o.position.set((lo+hi)*.5,y-.705,sign*(width-.024));
  o.name='Atrium / celestial compass band';o.userData={noCollide:true,renderOnly:true};root.add(o);
  b.frame((lo+hi)*.5,y,sign*(width-.042),L,.062,[[0,-.047,gilt],[0,-.018,lit],[0,.006,bronze],[0,.025]]);
  for(let i=0;i<N;i++){
   const x=lo+(i+.5)*L/N;
   b.frame(x,y,sign*(width-.091),.44,.195,[[.051,-1.62,bronze],[.025,-1.35,gilt],
    [.025,-1.28,bronze],[-.006,-1.19,gilt],[-.006,-.242,gilt],[-.034,-.174,bronze],[-.034,-.122]]);
   b.frame(x,y,sign*(width-.191),.242,.046,[[0,-1.50,marine],[0,-.255,gilt],[-.02,-.19]]);
   for(const s of [-1,1])b.frame(x+.065*s,y,sign*(width-.215),.043,.021,[[0,-1.53,lit],[0,-.38,gilt],[0,-.32]]);
  }
 }
 b.finish(root,'Atrium / arch shoes');
}
