import * as T from 'three';
import {bucket,appendBox,appendRange,finishBucket} from './ship-fixture-geometry.js';
import {cushion} from './ship-soft-furnishings.js';

// The four seating islands are one prepared source in observation-finish.
// Replace its upholstery, tables, plinths and coloured lighting as a set.
// The lift, chandelier drops, window seats and passenger positions are retained.
export const salonSources=new Set(['Crown_finish_Lounge_red_seating','Crown_finish_Lounge_seating_frame','Crown_finish_Lounge_seating_tables','Crown_finish_Seating_glow_light']);
const look='Ocean Liner',Y=120.3,up=new T.Vector3(0,1,0);
const groups=[[-240,1],[-240,-1],[-224,1],[-224,-1]];
function rugMaterial(factory){
 const c=factory?.()||document.createElement('canvas');c.width=1536;c.height=1152;
 const g=c.getContext('2d');g.scale(300,300);g.translate(2.56,1.92);
 const outline=t=>{const x=2.56-t,z=1.92-t,j=.315-.5*t;
  g.beginPath();for(const [i,p]of [[-x+j,-z],[x-j,-z],[x,-z+j],[x,z-j],[x-j,z],[-x+j,z],[-x,z-j],[-x,-z+j]].entries())g[i?'lineTo':'moveTo'](...p);g.closePath();};
 const line=(t,width,s)=>{outline(t);g.lineWidth=width;g.strokeStyle=s;g.stroke();};
 g.fillStyle='#152338';g.fillRect(-3,-2,6,4);
 let seed=3125;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<57000;i++){g.fillStyle=i%2?'rgba(166,157,135,.077)':'rgba(0,0,0,.14)';g.fillRect(rand()*5.12-2.56,rand()*3.84-1.92,.003+rand()*.021,.003+rand()*.01);}
 const gold='#d4a05c',ivory='#ebd5a3';
 for(const [t,w,s]of [[.017,.016,gold],[.101,.024,gold],[.144,.008,ivory],[.189,.005,gold]])line(t,w,s);
 g.save();outline(.206);g.clip();g.translate(0,.36);
 for(let i=0;i<56;i++){
  g.rotate(Math.PI/28);
  const L=i%2?1.17:1.82;
  g.beginPath();g.moveTo(.294,-.011);g.lineTo(L,0);g.lineTo(.294,.011);g.fillStyle=i%2?'#9d7544':gold;g.fill();
 }
 for(const r of [.342,.389,.413]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=gold;g.lineWidth=.009;g.stroke();}
 g.restore();
 for(const x of [-1,1])for(const z of [-1,1]){
  g.save();g.scale(x,z);g.translate(2.208,1.57);g.rotate(Math.PI*1.25);
  for(let i=-4;i<=4;i++){
   g.save();g.rotate(i*.177);g.strokeStyle=gold;g.lineWidth=.009;g.beginPath();g.moveTo(.038,0);g.lineTo(.27-.02*Math.abs(i),0);g.stroke();g.restore();
  }g.restore();
 }
 for(const [x,z,w,d]of [[-1.65,.36,.755,.715],[1.65,.36,.755,.715],[0,-1.24,1.47,.73],[0,.36,.58,.58]]){
  g.save();g.translate(x,z);g.scale(w,d);
  const shade=g.createRadialGradient(0,0,.42,0,0,1);shade.addColorStop(0,'rgba(1,5,10,.93)');shade.addColorStop(1,'rgba(1,5,10,0)');g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshStandardMaterial({name:'Crown sunburst carpet',map,roughness:.98});
}
function carpet(dst){
 const x=2.56,z=1.92,j=.315,i=dst.p.length/3;
 for(const [u,v] of [[0,0],[-x+j,-z],[x-j,-z],[x,-z+j],[x,z-j],[x-j,z],[-x+j,z],[-x,z-j],[-x,-z+j]]){
  dst.p.push(u,.016,v-.36);dst.uv.push(.5+u/(2*x),.5-v/(2*z));dst.n.push(0,1,0);
 }
 for(let k=0;k<8;k++)dst.ix.push(i,i+(k+1)%8+1,i+k+1);
}
export function crownSalon({bands,mat,stats,canvasFactory}){
 let owner;
 for(const band of bands.values())if(band.children.some(o=>o.geometry?.userData?.preparedRanges?.some(r=>r.name==='Crown_finish_Lounge_red_seating'))){owner=band;break;}
 if(!owner)return;
 const dst=bucket(),rug=bucket(),lamps=bucket();
 const box=(size,at,skin,r=.005,q)=>appendBox(dst,size,at,look,skin,q,r);
 function shape(g,skin,light=false){
  g.computeBoundingBox();appendRange(light?lamps:dst,g,0,g.index?.count??g.attributes.position.count,look,skin,g.boundingBox);g.dispose();
 }
 function turned(x,z,profile,skin,light=false,n=28){
  shape(new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r,h)),n).translate(x,0,z),skin,light);
 }
 function transformed(b,x,y,z,turn,fn){
  const index=b.p.length;fn();
  const v=new T.Vector3();
  for(let k=index;k<b.p.length;k+=3){
   v.fromArray(b.p,k).applyAxisAngle(up,turn);v.x+=x;v.y+=y;v.z+=z;v.toArray(b.p,k);
   v.fromArray(b.n,k).applyAxisAngle(up,turn).toArray(b.n,k);
  }
 }
 function seat(w,sofa){
  const half=w/2;
  // Follow the swept corners all the way down to the kick instead of
  // letting a square plinth project through the curved outer back.
  function plinth(y,height,inset,skin,bevel){
   const edge=half-inset,f=-.433+inset,r=.424-inset,arc=.292-inset;
   const a=new T.Shape();a.moveTo(-edge+.036,f);a.lineTo(edge-.036,f);
   a.quadraticCurveTo(edge,f,edge,f+.036);a.lineTo(edge,r-arc);
   a.absarc(edge-arc,r-arc,arc,0,Math.PI*.5);a.lineTo(-edge+arc,r);
   a.absarc(-edge+arc,r-arc,arc,Math.PI*.5,Math.PI);a.lineTo(-edge,f+.036);
   a.quadraticCurveTo(-edge,f,-edge+.036,f);
   shape(new T.ExtrudeGeometry(a,{depth:height-bevel*2,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel,curveSegments:5}).rotateX(-Math.PI/2).translate(0,y+bevel,0),skin);
  }
  plinth(.017,.103,.089,'brass',.009);
  plinth(.069,.018,.082,'walnut',.003);
  plinth(.116,.232,.032,'claret',.019);
  // Sweep the channelled back round two radiused bends into the arms.
  const path=[],arc=.226,span=half-.075,zback=-.356;
  const add=(x,z,nx,nz,h)=>path.push({x,z,nx,nz,h});
  for(let j=0;j<=14;j++){
   const t=j/14;add(-span,.389-(.389-zback-arc)*t,-1,0,.669+.222*t**4);
  }
  for(let j=1;j<=8;j++){const a=j*Math.PI/16;add(-span+arc-arc*Math.cos(a),zback+arc-arc*Math.sin(a),-Math.cos(a),-Math.sin(a),.891+.089*Math.sin(a));}
  const count=sofa?48:12;
  for(let j=1;j<=count;j++){const t=j/count;add((span-arc)*(2*t-1),zback,0,-1,.98+.034*Math.sin(Math.PI*t));}
  for(const q of path.slice(0,22).reverse())add(-q.x,q.z,-q.nx,q.nz,q.h);
  const section=[[.067,.0],[.073,.45],[.07,.90],[.064,.975],[.039,1.],[-.019,1.],[-.036,.986],[-.047,.976],[-.064,.973],[-.085,.953],[-.117,.84],[-.128,.44],[-.098,.10],[-.089,0],[.067,0]];
  const p=[],n=path.length,ix=[];
  for(let j=0;j<section.length;j++)for(let i=0;i<n;i++){
   const {x,z,nx,nz,h}=path[i],[r,t]=section[j];
   const flute=j===10||j===11?.012*Math.cos(i*Math.PI/2):0;
   p.push(x+nx*(r+flute),.169+t*(h-.169),z+nz*(r+flute));
   const k=j*n+i;if(j&&i)ix.push(k-n-1,k-1,k,k-n-1,k,k-n);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();
  for(let j=1;j<section.length;j++)appendRange(dst,g,(j-1)*(n-1)*6,(n-1)*6,look,j===7?'brass':j>=3&&j<=6?'walnut':'claret',g.boundingBox);
  g.dispose();
  for(const sign of [-1,1]){
   box([.184,.519,.14],[sign*(span-.015),.407,.38],'claret',.021);
   box([.186,.015,.133],[sign*(span-.015),.673,.38],'brass',.006);
  }
  const seats=sofa?3:1,W=(w-.298)/seats;
  for(let j=0;j<seats;j++){
   const x=W*(j-(seats-1)/2);
   cushion(dst,look,[x,.435,.06],[W,.197,.71],'claret',0,24);
   const piping=new T.CatmullRomCurve3(Array.from({length:24},(_,i)=>{
    const a=i*Math.PI/12,round=v=>Math.sign(v)*Math.abs(v)**.48;
    return new T.Vector3(x+round(Math.cos(a))*W*.5,.446+.007*Math.cos(4*a),.06+round(Math.sin(a))*.356);
   }),true);
   shape(new T.TubeGeometry(piping,36,.0048,4,true),'brass');
  }
  if(sofa)for(const s of [-1,1])cushion(dst,look,[s*.753,.731,-.085],[.462,.216,.456],'salonSun',1.29,32);
 }
 function tea(){
  turned(0,0,[[.017,0],[.017,.285],[.048,.312],[.067,.297],[.362,.161],[.395,.253],[.412,.31],[.416,0]],'brass');
  turned(0,0,[[.398,0],[.399,.502],[.412,.563],[.462,.563],[.468,.539],[.468,0]],'walnut');
  turned(0,0,[[.462,.562],[.474,.551],[.474,.519],[.463,.515]],'brass');
  turned(0,0,[[.466,.527],[.477,.521],[.477,0]],'alabaster');
  const x=-.254,z=.026;
  turned(x,z,[[.477,0],[.477,.094],[.501,.103],[.518,.069],[.547,.034],[.702,.017],[.729,.058],[.734,0]],'brass');
  turned(x,z,[[.723,0],[.723,.151],[.755,.148],[.811,.124],[.856,.07],[.866,.021],[.866,0]],'opal',true);
  turned(x,z,[[.864,.038],[.882,.027],[.885,0]],'brass');
  box([.255,.038,.17],[.151,.497,.236],'brass');
  box([.266,.011,.185],[.151,.521,.236],'midnight');
  turned(.163,-.179,[[.477,0],[.477,.061],[.526,.091],[.615,.087],[.65,.044],[.674,.047],[.674,0]],'petrol');
  for(let j=0;j<7;j++){
   const a=j*2.4,r=.047+.024*(j%4),cx=.163+r*Math.cos(a),cz=-.179+r*Math.sin(a),cy=.795+j%3*.039;
   const stem=new T.LineCurve3(new T.Vector3(.163,.667,-.179),new T.Vector3(cx,cy,cz));
   shape(new T.TubeGeometry(stem,1,.005,5),'cropOuter');
   for(let k=0;k<5;k++)shape(new T.SphereGeometry(1,6,4).scale(.022,.011,.049).translate(0,0,.035).rotateX(-.45).rotateY(k*1.257+a).translate(cx,cy,cz),'down');
   shape(new T.SphereGeometry(.019,7,4).translate(cx,cy+.014,cz),'ochre');
  }
 }
 for(const [x,s] of groups){
  const turn=s===1?Math.PI:0;
  transformed(dst,x,Y,s*9.4,turn,()=>{
   transformed(dst,0,0,-1.6,0,()=>seat(2.30,true));
   for(const dx of [-1,1])transformed(dst,dx*1.65,0,0,-dx*Math.PI/2,()=>seat(.90,false));
   transformed(lamps,x,Y,s*9.4,turn,tea);
  });
  transformed(lamps,x,Y,s*9.4,turn,()=>shape(new T.TorusGeometry(2.1,.022,6,96).rotateX(Math.PI/2).translate(0,4.35,0),'opal',true));
  transformed(rug,x,Y,s*9.4,turn,()=>carpet(rug));
 }
 const lights=new T.MeshBasicMaterial({name:'Crown / opaline glass',color:0xffe2a4,toneMapped:false});
 for(const [b,material,name] of [[dst,mat,'Crown salon upholstery'],[lamps,lights,'Crown salon opal'],[rug,rugMaterial(canvasFactory),'Crown salon wool']]){
  const mesh=new T.Mesh(finishBucket(b),material);mesh.name=name;mesh.userData={noCollide:true,fixtureFinish:true};owner.add(mesh);
 }
 stats.crownSalons=groups.length;
}
