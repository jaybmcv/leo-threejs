import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {paint as p,rgb} from '../album.js';
import plan from '../plan/desktop-passage-data.json' with {type:'json'};
import {albumKit} from './album-kit.js';
import {enamel,line,carousel} from './liner-type.js';
import {walkCanvas} from './canvas.js';
import {roomKeys,registerKey} from './light-sources.js';
registerKey('reclaim',-35.7,[-84.42,-37.29,5.1,35.76],[.09,-.48],
 'split opals over the fork and pickup slots',['carousel','drive guard'],.037);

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

// The working side has the drive and belt speed, the passenger side
// the number and the emerging packs. One guard still has its taped
// maintenance slip next to the upper screw.
function driveCover(c,n){
 const paint=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const disc=(x,y,r,k)=>{c.beginPath();c.fillStyle=k;c.arc(x,y,r,0,Math.PI*2);c.fill()};
 paint(0,0,928,322,p.ink);
 paint(5,5,918,312,p.flight);
 paint(10,10,908,18,p.paper);paint(10,296,908,15,p.lavender);
 paint(23,28,264,268,p.ink);paint(23,28,8,268,p.teal);
 line(c,'BELT',155,90,174,37,{track:.26,ink:p.mint});
 line(c,'0'+n,155,206,193,158,{display:true});
 line(c,'Drive guard',501,89,341,68,{display:true,ink:p.ink});
 if(n!==4)line(c,'0.36 m/s',783,89,166,38,{ink:p.ocean});
 paint(334,141,510,4,p.ocean);
 c.lineWidth=9;c.strokeStyle=p.ink;
 c.beginPath();c.roundRect(381,181,403,74,37);c.stroke();
 for(const [x,r] of [[419,29],[743,27]]){
  disc(x,219,r,p.paper);disc(x,219,15,p.ocean);disc(x,219,7,p.paper);
 }
 if(n===4)line(c,'0.36 m/s',580,222,186,38,{ink:p.ink});
 else arrow(c,603,217,1,.78,p.ink);
 for(const x of [53,882])for(const y of [52,271]){
  disc(x,y,12,p.ink);disc(x,y,9,p.sky);paint(x-6,y-2,12,4,p.ink);
 }
 if(n===4){
  c.save();c.translate(871,34);c.rotate(-.077);
  paint(-179,10,187,112,p.lavender);paint(-179,0,187,112,p.citron);
  c.lineWidth=4;c.strokeStyle=p.ink;c.beginPath();
  c.moveTo(-154,49);c.lineTo(-142,59);c.lineTo(-127,31);c.stroke();
  line(c,'Idler 2',-72,45,92,27,{ink:p.ink});
  c.beginPath();c.ellipse(-98,81,14,20,.41,0,Math.PI*2);
  c.moveTo(-59,64);c.lineTo(-72,100);c.moveTo(-44,65);
  c.lineTo(-63,81);c.lineTo(-46,100);c.stroke();
  paint(-114,-4,72,18,p.paper);c.restore();
 }
}
function brush(c){
 c.fillStyle=p.key;c.fillRect(0,0,992,220);
 for(let i=0;i<16;i++){
  const end=[172,158,182,177,168][i%5],x=i*62;
  c.fillStyle=p.ink;c.fillRect(x,0,55,end);
  c.fillStyle=p.weft;c.fillRect(x,2,4,end-3);
  c.fillStyle=p.current;c.fillRect(x+7,32,42,5);
 }
}
function drive(kit,plate,n,x,curtain){
 const d=n<=2?-1:1,yaw=d<0?Math.PI:0;
 // The 3.60 m steel housing already has a solid stop right down to
 // the floor. Follow that stop where the room wall cut moved in.
 kit.box(x,.087,d*16.22,3.54,.127,1.039,'ink');
 kit.box(x,.43,d*16.218,3.576,.57,1.04,'ocean',0,true);
 for(const u of [-1,1]){
  if(d<0)kit.box(x+1.746*u,1.371,-16.272,.106,1.43,.78,'ocean',0,true);
  else kit.box(x+1.746*u,1.898,15,.106,.394,3.27,'ocean',0,true);
 }
 const tag=plate(15+1001*((n-1)%2),1112+354*Number(n>2),928,322,g=>driveCover(g,n));
 kit.label(tag,x,1.41,d*16.766,3.39,1.174,yaw);
 const pull=new T.PlaneGeometry(2.76,.175).rotateY(yaw);
 kit.add(pull,x,.436,d*16.753,'ink','flat');
 for(const u of [-1,1]){
  kit.box(x+1.56*u,.45,d*16.746,.18,.272,.018,'ink');
  kit.box(x+1.56*u,.46,d*16.763,.083,.188,.022,n===2&&u<0?'orange':'teal',0,true);
 }
 const shoe=new T.PlaneGeometry(3.62,1.03).rotateX(-Math.PI/2);
 const [dx,dz]=roomKeys.reclaim.ray;
 kit.add(shoe,x+dx,.037,d*16.23+dz,'lavender','cast');
 if(d<0)return;

 // The corridor wall crosses the rear straight of each loop. A
 // pack should enter at the end of the brush, never emerge halfway
 // through a blank wall. Seat a covered return on the two fixed rims
 // until the outside of the drum has turned back into the room.
 for(const side of [-1,1])returnBend(kit,x,side,curtain);
}
function returnBend(kit,x,side,curtain){
 const angle=1,run=5;
 const point=(r,y,t)=>[side*(t<0?0:2.8+r*Math.sin(t)),y,t<0?r:r*Math.cos(t)];
 function facing(a,b,swatch,out=true,start=-1){
  const coords=[],index=[];
  for(let i=start;i<=run;i++){
   const t=i*angle/run,j=coords.length/3;
   coords.push(...point(...a,t),...point(...b,t));
   if(i===start)continue;
   if((side>0)===out)index.push(j-2,j,j+1,j-2,j+1,j-1);
   else index.push(j-2,j+1,j,j-2,j-1,j+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(index);g.computeVertexNormals();
  kit.add(g,x,0,12.5,swatch,'flat');
 }
 for(const [r,outer] of [[1.79,false],[3.20,true]]){
  if(outer){
   // Look into a moving belt at hand height from the service side.
   // The dark back closes off the partition behind the passing cases.
   facing([r,.825],[r,.929],'ocean');
   facing([r,1.415],[r,1.573],'ocean');
   facing([r,.929],[r,1.415],'ocean',true,2);
   kit.add(new T.PlaneGeometry(4.825,.895),x+side*2.4125,1.222,14.947,'key','flat');
  }else facing([r,.825],[r,1.573],'ocean',false);
  facing([r,1.573],[r,1.608],'teal',outer);
  facing([r,1.608],[r,1.711],'sky',outer);
 }
 facing([3.20,1.711],[1.79,1.711],'paper');
 const [u,,v]=point(2.495,0,angle),yaw=side*(Math.PI/2+angle);
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 kit.box(x+u,1.645,12.5+v,1.482,.169,.134,'paper',0,true,q);
 kit.label(curtain,x+u,1.195,12.5+v,1.407,.761,yaw);
}

function ticket(c,n){
 enamel(c,410,188);
 const d=n===2?-1:1;
 line(c,'0'+n,205-d*73,101,206,156,{display:true});
 arrow(c,205+d*108,96,d,1.46,p.teal);
 c.fillStyle=p.paper;c.fillRect(204+d*35,19,4,150);
}

// Use the narrow scrap beyond the two floor tickets. Viewed from
// either end, the hand grip sits between paired banks of louvres.
const serviceStrip=[1978,1810,34,207];
function ballast(c){
 const [x,y,w,h]=serviceStrip;
 c.save();c.translate(x+4,y+4);
 const fill=(tone,u,v,a,b)=>{c.fillStyle=p[tone];c.fillRect(u,v,a,b);};
 fill('key',0,0,w-8,h-8);
 fill('sky',2,2,22,195);
 for(const side of [-1,1]){
  c.save();c.translate(13,99.5);c.scale(1,side);
  fill('ocean',-11,18,22,70);
  for(let v=21;v<86;v+=11){
   fill('key',-7,v,14,6);
   fill('flight',-7,v+6,14,2);
  }
  fill('key',-2,91,4,4);
  c.restore();
 }
 fill('ink',2,84,22,31);fill('teal',5,88,16,23);
 fill('key',10,93,6,13);
 c.restore();
}

// The splitter follows station 18 in deck-two-fields. Its offset keeps
// the amber strip clear between the two wings. Each optical cut makes
// exactly two faces, one luminous underside and one landing on deck.
export function beltLights(kit){
 const [dx,dz]=roomKeys.reclaim.ray;
 function shine(x,y,z,cut,sx,sz,throwX=x+dx){
  const face=(w,h)=>new T.ShapeGeometry(new T.Shape(cut.map(([i,j])=>new T.Vector2(i*w,j*h))));
  kit.add(face(1,1).rotateX(Math.PI/2),x,y,z,'opal','flat');
  kit.add(face(sx,-sz).rotateX(-Math.PI/2),throwX,.031,z+dz,'sunleaf','flat');
 }
 function ballastCover(x,z,w,h,d,y){
  kit.box(x,y,z,w,h,d,'flight',0,true);
  for(const end of [-1,1]){
   // Keep the vent below the ceiling reveal and above the rail.
   kit.label(serviceStrip,x,3.193,z+end*(d*.5+.006),.19,1.73,end>0?0:Math.PI,Math.PI/2);
  }
 }
 const row=j=>-52.5175106-6.55+(j-3)*4.65-21;
 const u=-141+18.5*4.285+62,scale=2.91;
 const centre=u-(u+dx)/scale;
 for(const station of [19,21]){
  const z=row(station);
  ballastCover(u,z,2.46,.318,1.28,3.21);
  kit.box(u,3.032,z,4.06,.12,1.17,'ocean',0,true);
  for(const d of [-1,1]){
   const x=u+1.872*d;
   kit.box(x,3.15,z,.16,.21,.65,'sky');
   kit.box(x,3.057,z,.23,.18,1.23,'paper',0,true);
   const strip=l=>l.map(([i,j])=>[i*d,j]);
   // A straight throat and a half-round lens share the full chord.
   // The deck gets the same unbroken profile without a second arrow.
   const wing=strip([[.344,-.45],[1.24,-.45],[1.24,.45],[.344,.45]]);
   const tip=strip(Array.from({length:21},(_,k)=>{
    const a=k*Math.PI/20;
    return [1.24+.45*Math.sin(a),-.45*Math.cos(a)];
   }));
   for(const shape of [wing,tip])shine(centre,2.956,z,shape,scale,scale,0);
  }
 }
 // The long slots hang over the hand-over lips of 03 and 04.
 for(const d of [-1,1]){
  const x=u+d*4.285*3,z=row(22);
  for(const arm of [-4.285,4.285])ballastCover(x+arm,z,2.16,.34,1.087,3.194);
  kit.box(x,2.989,z,11.24,.126,1.22,'ocean',0,true);
  const slot=[[.14,-.502],[5.06,-.502],[5.43,-.12],[5.43,.112],[5.06,.502],[.14,.502]];
  for(const side of [-1,1])shine(x,2.907,z,slot.map(([i,j])=>[i*side,j]),1.21,3.248);
 }
}

// The pack shells, catches, grips and circuit come from baggage.js.
// Thread a stub over the existing grip. Both digits come from the
// unused outer margin of the enamel sheet, so even while the belts
// are running the stubs share the packs' one draw and pose update.
function claimChecks(group,c,map){
 const bags=group.getObjectByName('Baggage_suit_packs');
 if(bags?.count!==32||bags.geometry.index)return;
 const edge=1874;
 c.fillStyle=p.paper;c.fillRect(edge,471,168,633);
 c.fillStyle=p.key;c.fillRect(edge+4,475,160,156);
 c.fillStyle=p.paper;c.fillRect(edge+9,480,150,146);
 c.fillStyle=p.teal;c.fillRect(edge+9,480,150,18);
 line(c,'CLAIM',edge+84,525,134,37,{ink:p.key,display:true});
 for(let i=0;i<10;i++){
  const x=edge+43+82*(i%2),y=690+91*(i>>1);
  line(c,String(i),x,y,64,83,{ink:p.key,display:true});
 }
 const g=bags.geometry,{position,normal,color}=g.attributes;
 const xyz=Array.from(position.array),swatches=Array.from(color.array),uv=[];
 for(let i=0;i<position.count;i++){
  uv.push(.992,.007);
  // One cut under the lid, with the case's own blue, orange, brass
  // and green. Keep the shape of every corner moulding.
  const k=normal.getY(i)>.75?1:normal.getX(i)>.7 ? .49 : .69;
  for(let q=3*i;q<3*i+3;q++)swatches[q]*=k;
 }
 function panel(x0,y0,z0,x1,y1,z1,u,v,w,h,id=0){
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   xyz.push(a?x1:x0,b?y1:y0,b?z1:z0);swatches.push(1,1,1);
   uv.push((u+w*a)/2048-id,1-(v+h*(1-b))/2048);
  }
 }
 // The tag loops over the handle, exposing the grip on either side.
 panel(-.118,.314,.521,-.054,.314,.452,edge+10,481,148,15);
 panel(-.118,.246,.521,-.054,.314,.521,edge+10,481,148,15);
 panel(-.18,.032,.519,.008,.25,.519,edge+2,473,164,160);
 for(let digit=1;digit<=2;digit++){
  const x=digit===1?-.17:-.086;
  panel(x,.045,.521,x+.084,.143,.521,edge+5,646,76,87,digit);
 }
 // The rim is at .83 m. Print a compact foot between the case and
 // the moving ribs (.819 m), carried by the same instance. This is
 // a dark ink return on navy rubber, so no part can glow lavender.
 const foot=new T.Color(p.key).multiplyScalar(.43);
 for(const [s,t] of [[-1,1],[1,1],[1,-1],[-1,1],[1,-1],[-1,-1]]){
  xyz.push(.606*s,-.006,.417*t+.034);
  swatches.push(foot.r,foot.g,foot.b);uv.push(.992,.007);
 }
 const pack=new T.BufferGeometry();
 pack.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 pack.setAttribute('color',new T.Float32BufferAttribute(swatches,3));
 pack.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 // The walk submits the travelling cases even outside this room.
 // Pay for the tag on the case itself. A bracket base or rib back
 // buried inside the 1.14 × .46 × .70 shell cannot show from any
 // side. Stay clear of the 45 mm fillets on both adjoining axes.
 const solid=i=>{
  const x=Math.abs(position.getX(i)),y=Math.abs(position.getY(i)-.25),z=Math.abs(position.getZ(i));
  return y<.184&&((x<.569&&z<.304)||(x<.524&&z<.349));
 };
 const keep=[];
 for(let i=0;i<xyz.length/3;i+=3){
  if(i<position.count&&solid(i)&&solid(i+1)&&solid(i+2))continue;
  keep.push(i,i+1,i+2);
 }
 pack.setIndex(keep);
 const mat=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
 mat.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   if(uv.x>1.){
    vMapUv=vec2(.992,.007);
    if(gl_InstanceID%16==4)vColor.rgb=${rgb('teal')};
   }else if(uv.x<0.){
    float id=float(gl_InstanceID+1);
    bool units=uv.x<-1.;
    float d=units?mod(id,10.):floor(id/10.);
    vMapUv+=vec2(units?2.:1.,0.)+vec2(mod(d,2.)*82.,-floor(d*.5)*91.)/2048.;
   }`);
 };
 mat.onBeforeCompile.keepsGeometry=true;
 g.dispose();bags.geometry=pack;bags.material.dispose();bags.material=mat;
}

// Preserve the two-tone steel and the blue skirt, including the
// shutter, slot and axle geometry inside each number board. Join
// the rigid pieces after the sealed bottoms are out. The rubber mat
// stays in the terminal's vertex-colour batch along with the door
// leaves. The slats still travel on their own, clear of the cargo.
function printMetal(group,signs,rim,base){
 const bags=group.getObjectByName('Baggage_suit_packs'),slats=group.getObjectByName('Baggage_moving_slats');
 if(!bags?.material.map||!slats||![rim,base].every(o=>o?.geometry.index))return;
 const steel=new T.Color(p.flight),edge=new T.Color(p.sky),lo=new T.Color(p.shade);
 const blue=new T.Color(p.ocean),deep=new T.Color(p.key);
 // One set of fixed faces under the enamel. Keep the caster child
 // on its own positions and indices from before this join.
 const pieces=[signs.geometry];
 for(const o of [rim,base,slats]){
  const g=o.geometry,{normal:n,uv}=g.attributes;
  const attr=new T.Float32BufferAttribute(new Float32Array(n.count*3),3);
  for(let i=0;i<n.count;i++){
   const up=n.getY(i)>.7,side=n.getX(i)>.63||n.getY(i)<-.5;
   let dye;
   if(o===rim)dye=up?steel:side?lo:edge;
   if(o===base)dye=up?edge:side?deep:blue;
   if(o===slats)dye=up?lo:deep;
   attr.setXYZ(i,dye.r,dye.g,dye.b);
   // One teal slat leads each case by four places. The original
   // slat matrices already keep time with the luggage, so both
   // moving meshes can read from the same sheet and program.
   uv.setXY(i,o===slats&&up?2:.992,.007);
  }
  // The paint already records every face direction. Keep the moving
  // streams in pack order. Even an unread normal would pick a second
  // program for both states of the arrival lamps.
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g.setAttribute('color',attr);
  g.setAttribute('uv',uv);
  if(o===slats)continue;
  g.setAttribute('seam',new T.Float32BufferAttribute(new Float32Array(n.count*2).fill(.5),2));
  pieces.push(g);
 }
 const shell=mergeGeometries(pieces);
 if(!shell)throw Error('Mismatched baggage casework');
 for(const o of [rim,base,slats])o.material.dispose();
 for(const g of pieces)g.dispose();
 signs.geometry=shell;
 slats.material=bags.material;
 group.remove(rim,base);
 // An instantaneous instance bound could lose a pack on the bend.
 // Enclose all four complete tracks including the two end drums.
 // The furthest axle is at (15.25 + 2.8, ±12.5), rim radius 3.25.
 for(const o of [bags,slats]){
  o.boundingSphere=new T.Sphere(new T.Vector3(0,1.1,0),25.5);
  o.frustumCulled=true;
 }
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
  v.push(q[i].x,-.003,q[i].y,q[i].x,.121,q[i].y);
  const a=i*2;if(i)ix.push(a-2,a-1,a,a,a-1,a+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setIndex(ix);g.computeVertexNormals();
 kit.add(g,x,0,z,'ink','flat');
 // The metal returns go through the bulkhead. Their inside shadow
 // stops there, even where the passenger passage has been widened.
 const [dx,dz]=roomKeys.reclaim.ray;
 const landing=z+dz,outline=q.map(v=>new T.Vector2(v.x,
  landing-T.MathUtils.clamp(landing-v.y,door-.095,back+.095)));
 const cast=new T.ShapeGeometry(new T.Shape(outline)).rotateX(-Math.PI/2);
 kit.add(cast,x+dx,.036,landing,'lavender','cast');
}

// The passage refit moves both walls towards the fixed carousels.
// The door and the opposite wall move by different amounts. Put the
// enamel and its folded lip above the existing handrail.
function wallFaces(group,refitted){
 const {b,cut}=plan.rooms.find(r=>r.id==='d02-baggage-5');
 return [b[2]-group.position.z+(refitted?cut[2]:0)+.138,
         b[3]-group.position.z-(refitted?cut[3]:0)-.138];
}

// The floor and both sides of each closed rim hide these undersides.
// Leave all visible edges, the rails and the moving slats alone.
function enclosedBase(g,y,y2=y){
 if(!g||g.index)return;
 const {position:v,normal:n}=g.attributes,ix=[];
 for(let j=0;j<v.count;j+=3){
  if(n.getY(j)<-.999&&(Math.abs(v.getY(j)-y)<.0001||Math.abs(v.getY(j)-y2)<.0001))continue;
  ix.push(j,j+1,j+2);
 }
 g.setIndex(ix);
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
 claimChecks(group,c,map);
 const plate=(x,y,w,h,draw)=>{
  c.save();c.translate(x,y);draw(c);c.restore();
  return [x-4,y-4,w+8,h+8];
 };
 const [door,back]=wallFaces(group,refitted);
 const curtain=refitted&&plate(16,1810,992,220,brush);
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
  if(refitted)drive(kit,plate,i+1,x,curtain);
 }
 ballast(c);
 beltLights(kit);
 // The pair nearest the doors is behind the arriving passenger's
 // shoulder. Read both from the brass strip before crossing it.
 for(const d of [-1,1]){
  const plaque=plate(1054+440*Number(d>0),1828,410,188,c=>ticket(c,d>0?2:1));
  kit.label(plaque,2.73*d,.033,-10.285,2.83,1.33,Math.PI,0,-Math.PI/2);
 }
 enclosedBase(rims.geometry,.65,.74);
 const tread=group.children.find(o=>o.name==='Baggage_fittings'&&o.material.vertexColors);
 enclosedBase(tread?.geometry,.75);
 const skirt=group.children.find(o=>o.name==='Baggage_fittings'&&o.material.metalness===.3);
 enclosedBase(skirt?.geometry,.12);
 for(const o of faces)o.geometry.dispose();
 for(const m of new Set(faces.map(o=>o.material))){m.map.dispose();m.dispose()}
 // Share the new enamel draw with the old belt lamps, in place.
 const rail=lamps.geometry;
 if(!rail.index)rail.setIndex(Array.from({length:rail.attributes.position.count},(_,i)=>i));
 kit.add(rail,0,0,0,'frost','flat');
 lamps.material.dispose();
 const signs=kit.finish();signs.name='Baggage return numbers';
 printMetal(group,signs,rims,skirt);
 // Draw the casework after the liner. Splitting it at a service
 // passage kept hidden draws alive several decks away.
 signs.renderOrder=1;
 // The non-flight sheet and its shadow only set colour. Neither
 // modifies projected vertices or discards fragments. Keep both
 // eligible for the existing room occlusion test.
 signs.traverse(o=>{o.material.onBeforeCompile.keepsGeometry=true});
 group.remove(...faces,lamps);group.add(signs);
}
