import {rgb} from '../album.js';
import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {compass} from './atrium-inlays.js';
import {metalwork,gilt,bronze,lit,ivory,marine} from './atrium-metalwork.js';

// Open half-span at a given station, clipping the fascia to the room-side
// slab. Both ends of the bridge have to fit even on the tapered upper levels.
function halfSpan(poly,x){
 let extent=0;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if(a[0]===b[0]||(x-a[0])*(x-b[0])>0)continue;
  extent=Math.max(extent,Math.abs(a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])));
 }
 return extent;
}
const range=(polygon,k)=>[Math.min(...polygon.map(p=>p[k])),Math.max(...polygon.map(p=>p[k]))];
export function crossings(layout){
 const out=[];
 for(const landing of layout.circulation.towers){
  const d=layout.decks[landing.deck-1];
  if(landing.deck<7||!d.atrium?.outline)continue;
  const [nose]=range(landing.polygon,0),[left,right]=range(landing.polygon,1);
  const wings=[];
  for(const part of layout.circulation.bridges.filter(p=>p.deck===landing.deck)){
   const [a,b]=range(part.polygon,0),[u,v]=range(part.polygon,1);
   const s=Math.sign(u+v),start=Math.min(Math.abs(u),Math.abs(v));
   const stop=Math.min(Math.max(Math.abs(u),Math.abs(v)),halfSpan(d.atrium.outline,a),halfSpan(d.atrium.outline,b));
   if(stop-start>.64)wings.push({a,b,s,start,stop});
  }
  if(!wings.length)continue;
  const back=Math.min(...wings.map(w=>w.a));
  if(back-nose<1.1||halfSpan(d.atrium.outline,nose)<right+.05)continue;
  out.push({deck:landing.deck,y:d.y,nose,back,left,right,wings});
 }
 return out;
}

// The enamel panel ends well ahead of the first lift opening. Its long
// dimension is across the promenade. Nothing spans the lift or stair shafts.
function chart(){
 const c=walkCanvas();c.width=2048;c.height=640;
 const g=c.getContext('2d'),h=g.createLinearGradient(0,0,0,c.height);
 for(const [t,k] of [[0,'#091925'],[.21,'#0c2130'],[.52,'#1a3948'],[1,'#081521']])h.addColorStop(t,k);
 g.fillStyle=h;g.fillRect(0,0,c.width,c.height);
 const edge=g.createLinearGradient(0,0,c.width,0);
 for(const [u,v] of [[0,'#dc9c52'],[.25,'#f5d289'],[.47,'#ffe5a4'],[.74,'#c5823c'],[1,'#f2bb68']])edge.addColorStop(u,v);
 g.strokeStyle=edge;
 for(const [m,w] of [[14,8],[31,2.5],[47,1.5]]){
  g.lineWidth=w;g.beginPath();g.roundRect(m,m,2048-2*m,640-2*m,50-m*.5);g.stroke();
 }
 for(const s of [-1,1]){
  g.save();g.translate(1024,320);g.scale(s,1);
  for(const j of [-1,1]){
   g.lineWidth=2;g.beginPath();g.moveTo(227,j*69);g.lineTo(772,j*69);g.lineTo(838,j*136);g.lineTo(928,j*136);g.stroke();
  }
  g.fillStyle=edge;g.fillRect(246,-3,702,6);
  for(const x of [416,728]){
   g.fillStyle='#ffeab5';g.beginPath();g.moveTo(x-15,0);g.lineTo(x,-14);g.lineTo(x+15,0);g.lineTo(x,14);g.fill();
  }
  for(const dy of [-177,0,177]){
   const radiance=g.createRadialGradient(843,dy,2,843,dy,89);
   radiance.addColorStop(0,'#fff1c5');radiance.addColorStop(.15,'#ffd5899f');radiance.addColorStop(.55,'#f4b8671e');radiance.addColorStop(1,'#f4b86700');
   g.fillStyle=radiance;g.fillRect(750,dy-90,189,180);
  }
  g.restore();
 }
 const rose=compass();g.drawImage(rose.image,755,51,538,538);rose.dispose();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}

function illuminatedPanels(root,levels,night){
 const pos=[],uv=[],idx=[];
 for(const {y,nose,back,left,right} of levels){
  const k=pos.length/3;
  for(const x of [nose+.24,back-.13])for(const z of [left+.24,right-.24]){
   pos.push(x,y-.351,z);uv.push(z<0?0:1,x<nose+.5?0:1);
  }
  idx.push(k,k+1,k+2,k+2,k+1,k+3);
 }
 const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const m=new T.MeshBasicMaterial({name:'Atrium / crossing enamel',map:chart(),side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.bridgeNight=night;
  s.vertexShader='varying vec3 chartP;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n chartP=position;');
  s.fragmentShader='uniform float bridgeNight; varying vec3 chartP;\n'+s.fragmentShader.replace('#include <color_fragment>',
   `#include <color_fragment>
   // Keep the compass drawing at the landing. A distant crossing gets
   // one blue enamel face instead of six glints per floor.
   vec3 base=mix(${rgb('ocean')},${rgb('key')},bridgeNight);
   vec3 paint=mix(base,${rgb('sand')},smoothstep(.07,.56,diffuseColor.r));
   diffuseColor.rgb=mix(paint,mix(${rgb('sky')},base,.6),smoothstep(22.,90.,distance(chartP,cameraPosition)));`);
 };
 const mesh=new T.Mesh(g,m);mesh.name='Atrium / the compass landings';mesh.userData={renderOnly:true,noCollide:true};root.add(mesh);
}

const cove=[[.01,-.008,bronze],[.056,-.023,gilt],[.084,-.066,ivory],[.086,-.176,gilt],
 [.077,-.206,bronze],[.055,-.228,gilt],[.039,-.261,lit],[.018,-.319,lit],[-.094,-.356,
  gilt],[-.242,-.358,bronze],[-.279,-.346,ivory],[-.309,-.327]];
function light(b,x,y,z){
 b.round(x,y,z,[[.118,-.326,bronze],[.104,-.37,gilt],[.084,-.384,lit],[0,-.39]],10);
}
export function skyBridges(root,layout,night,levels=crossings(layout)){
 const b=metalwork(night,true);
 if(!levels.length)return 0;
 for(const {nose,back,y,left,right,wings} of levels){
  const mid=(back+nose)/2;
  b.frame(mid,y,0,back-nose,right-left,cove);
  // Seat the chart in the frame. The laminate lap at the skirt hides
  // the prepared under-slab lamp, leaving a single luminous reveal.
  b.frame(mid,y,0,back-nose-.46,right-left-.46,[[0,-.347,marine],[-.09,-.349]]);
  for(const z of [left+1.74,right-1.74])for(const dx of [-1.27,0,1.27])light(b,mid+dx,y,z);
  for(const {a,b:far,s,start,stop} of wings){
   const l=stop-start,centre=(a+far)/2,width=far-a;
   for(const sign of [-1,1]){
    const x=sign<0?a:far;
    b.rail(cove,(z,q,h)=>[x+sign*q,y+h,z*s],[[start,0],[stop,l]]);
   }
   // Split the flight into equal coffers, without altering clear headroom.
   const count=Math.max(1,Math.round(l/3.4)),length=l/count;
   for(let j=0;j<count;j++){
    const z=s*(start+length*(j+.5));
    const w=width-.558;
    b.frame(centre,y,z,w,length,[[0,-.31,[0x84745a,0]],[-.014,-.338,[0x84745a,0]],[-.063,-.338,marine],
      [-.095,-.339,ivory],[-.19,-.331,[0xc7b78e,0]],[-.21,-.327,ivory],[-length/2,-.327]]);
    for(const side of [-1,1])light(b,centre+side*(width*.5-1.22),y,z);
   }
  }
 }
 b.finish(root,'Atrium / skybridge fascias and coffered returns');
 illuminatedPanels(root,levels,night);
 return levels.length;
}
