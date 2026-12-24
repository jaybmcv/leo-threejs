import * as T from 'three';
import {paint as p} from '../album.js';
import plan from '../plan/desktop-passage-data.json' with {type:'json'};
import {albumKit} from './album-kit.js';
import {enamel,line,carousel} from './liner-type.js';
import {walkCanvas} from './canvas.js';

// At the entrance +X is on the left. On the way out the numbering reverses.
function arrow(c,x,y,d,s,ink){
 c.save();c.translate(x,y);c.scale(d*s,s);
 c.fillStyle=ink;c.beginPath();
 for(const [u,v] of [[-45,-9],[6,-9],[-12,-30],[9,-30],[42,0],[9,30],[-12,30],[6,9],[-45,9]])c.lineTo(u,v);
 c.closePath();c.fill();c.restore();
}
function concourse(c){
 // An unbroken belt with an empty return run behind the belt numbers.
 enamel(c,2048,226);
 c.fillStyle=p.current;c.fillRect(380,30,1288,166);
 c.fillStyle=p.teal;c.fillRect(382,182,1284,9);
 c.strokeStyle=p.ink;c.lineWidth=6;
 for(let x=410;x<=1644;x+=54){
  c.fillStyle=p.flight;c.beginPath();c.arc(x,158,14,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle=p.ink;c.fillRect(x-3,155,6,6);
 }
 for(const [x,n,d] of [[242,'04',-1],[1806,'03',1]]){
  arrow(c,x+d*164,113,d,1.07,p.teal);
  line(c,n,x,118,207,159,{display:true});
 }
 // A strapped carry-on and the paper stub caught under its handle.
 c.fillStyle=p.paper;c.beginPath();c.roundRect(483,31,91,40,13);c.fill();
 c.fillStyle=p.current;c.fillRect(493,42,71,20);
 c.fillStyle=p.ochre;c.beginPath();c.roundRect(418,53,222,87,14);c.fill();
 c.fillStyle=p.ink;
 for(const x of [451,593]){c.fillRect(x,53,14,87);c.fillRect(x-5,95,24,17)}
 c.save();c.translate(562,35);c.rotate(-.32);
 c.fillStyle=p.paper;c.fillRect(-12,0,33,59);c.fillStyle=p.ink;c.fillRect(1,6,6,6);c.restore();
 line(c,'Baggage reclaim',1140,74,906,101,{display:true,track:-.012});
}
function exitStub(c,left){
 const side=left?1:-1;
 enamel(c,980,196);
 const x=left?156:824;
 line(c,left?'01':'02',x,103,201,158,{display:true,ink:p.teal});
 c.fillStyle=p.teal;c.fillRect(x+side*137,35,5,126);
 line(c,'EXIT',x+side*404,102,343,122,{display:true});
 arrow(c,x+side*700,98,side,1.59,p.paper);
}

// Follow the original two straight runs and semicircular drums. The
// inset foot seals the skirt without squaring the walkable corners.
function plinth(kit,x,z,door,back){
 const s=new T.Shape();
 s.moveTo(-2.8,-3.24);s.lineTo(2.8,-3.24);
 s.absarc(2.8,0,3.24,-Math.PI/2,Math.PI/2,false);s.lineTo(-2.8,3.24);
 s.absarc(-2.8,0,3.24,Math.PI/2,Math.PI*1.5,false);
 const q=s.getPoints(14),v=[],ix=[];
 for(let i=0;i<q.length;i++){
  v.push(q[i].x,.023,q[i].y,q[i].x,.121,q[i].y);
  const a=i*2;if(i)ix.push(a-2,a-1,a,a,a-1,a+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setIndex(ix);g.computeVertexNormals();
 kit.add(g,x,0,z,'ink','flat');
 // The metal returns go through the bulkhead. Their inside shadow
 // stops there, even where the passenger passage has been widened.
 const landing=z-.48,outline=q.map(v=>new T.Vector2(v.x,
  landing-T.MathUtils.clamp(landing-v.y,door-.095,back+.095)));
 const cast=new T.ShapeGeometry(new T.Shape(outline)).rotateX(-Math.PI/2);
 kit.add(cast,x+.09,.036,landing,'lavender','cast');
}

// The passage refit moves both walls towards the fixed carousels.
// The door and the opposite wall move by different amounts. Put the
// enamel and its folded lip above the existing handrail.
function wallFaces(group,refitted){
 const {b,cut}=plan.rooms.find(r=>r.id==='d02-baggage-5');
 return [b[2]-group.position.z+(refitted?cut[2]:0)+.138,
         b[3]-group.position.z-(refitted?cut[3]:0)-.138];
}

export function carouselSigns(group,refitted){
 const faces=group.children.filter(o=>o.material?.map?.image?.getContext);
 const rims=group.children.find(o=>o.name==='Baggage_fittings'&&o.material.metalness===.7);
 const lamps=group.children.find(o=>o.name==='Baggage_fittings'&&o.material.isMeshBasicMaterial&&!o.material.map);
 if(faces.length!==8||!rims||rims.geometry.index||!lamps)return;
 const page=walkCanvas();page.width=page.height=1536;
 const c=page.getContext('2d');
 c.fillStyle='#fff';c.fillRect(0,0,1536,1536);c.scale(.75,.75);
 const map=new T.CanvasTexture(page);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const kit=albumKit(0,map);
 const plate=(x,y,w,h,draw)=>{
  c.save();c.translate(x,y);draw(c);c.restore();
  return [x-4,y-4,w+8,h+8];
 };
 const [door,back]=wallFaces(group,refitted);
 const head=plate(0,4,2048,226,concourse);
 kit.label(head,0,2.087,back,17.7,1.954,Math.PI);
 for(const x of [-1,1]){
  const exit=plate(x<0?12:1056,258,980,196,g=>exitStub(g,x<0));
  kit.label(exit,x*6.51,2,door,7.9,1.58,0);
 }
 kit.box(0,2.087,back+.065,17.76,2.006,.11,'weft',0,'flat');
 for(const x of [-1,1])kit.box(x*6.51,2,door-.065,7.96,1.64,.11,'weft',0,'flat');
 for(let i=0;i<4;i++){
  const pair=faces.slice(i*2,i*2+2);
  // The two numbers stand 96 mm either side of the belt centre.
  const x=pair[0].position.x,z=(pair[0].position.z+pair[1].position.z)/2;
  const number=plate(8+960*(i%2),492+320*(i>>1),896,280,g=>{
   g.scale(1.75,1.75);carousel(g,i+1);
  });
  for(const face of pair){
   kit.label(number,x,face.position.y,face.position.z,3.16,.88,face.rotation.y);
  }
  plinth(kit,x,z,door,back);
 }
 // The steel cuffs sit directly on the navy frame. Trade only their
 // enclosed underside triangles for the dark toe and its shadow.
 const g=rims.geometry,{position:v,normal:n}=g.attributes,ix=[];
 for(let j=0;j<v.count;j+=3){
  if(n.getY(j)<-.999&&Math.abs(v.getY(j)-.65)<.0001)continue;
  ix.push(j,j+1,j+2);
 }
 g.setIndex(ix);
 for(const o of faces)o.geometry.dispose();
 for(const m of new Set(faces.map(o=>o.material))){m.map.dispose();m.dispose()}
 // Share the new enamel draw with the old belt lamps, in place.
 const rail=lamps.geometry;
 if(!rail.index)rail.setIndex(Array.from({length:rail.attributes.position.count},(_,i)=>i));
 kit.add(rail,0,0,0,'frost','flat');
 lamps.material.dispose();
 const signs=kit.finish();signs.name='Baggage return numbers';
 // Let the opaque liner and the belt shells establish depth before
 // drawing their enamel. Splitting the static batches at a service
 // passage kept hidden draws alive several decks away.
 signs.renderOrder=1;
 // The non-flight sheet and its shadow only set colour. Neither
 // modifies projected vertices or discards fragments. Keep both
 // eligible for the existing room occlusion test.
 signs.traverse(o=>{o.material.onBeforeCompile.keepsGeometry=true});
 group.remove(...faces,lamps);group.add(signs);
}
