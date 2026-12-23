import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {metalwork,gilt,bronze,lit,marine,teak,ivory} from './atrium-metalwork.js';
import {clothRun,canvasCovers} from './atrium-awnings.js';
import {shopSign,lunchCount} from './atrium-market-signs.js';
import {marketProduce} from './atrium-provisions.js';

const wicker=[0xa7662d,5],coffee=[0x492918,0],pitch=[0x09232c,0];

// Fit the canopy fascia between the posts. The type atlas is shared across
// the entire market, including the rear faces seen from inside a stall.
function entablature(root,stalls,shop){
 const c=walkCanvas();c.width=4096;c.height=832;
 const g=c.getContext('2d'),pos=[],uv=[],indices=[];
 const W=1024,H=208;
 stalls.forEach(({x,z,y,text},i)=>{
  const u=i%4,v=Math.floor(i/4);
  g.save();g.translate(u*W,v*H);shopSign(g,text);g.restore();
  for(const side of [-1,1]){
   const n=pos.length/3;
   for(const j of [0,1])for(const k of [0,1]){
    pos.push(x+(k-.5)*side*3.616,y+2.144+.66*j,z-1.3+side*.039);
    uv.push((u+.003+.994*k)*.25,1-(v+.986-.972*j)*.25);
   }
   indices.push(n,n+1,n+2,n+1,n+3,n+2);
  }
 });
 // The board is angled into the light from the counter frame, a hand
 // above the bowls. Both the lip underneath and the small clip are in
 // the paint, so the slate still reads at market distance.
 const last=stalls.find(p=>p.text==='NOODLES');
 if(last&&stalls.length<=14){
  lunchCount(g);
  const {x,y,z}=last,n=pos.length/3;
  for(const j of [0,1])for(const k of [0,1]){
   pos.push(x+.48+(1-2*k)*1.19,y+1.39+.70*j,z-1.468+.124*j);
   uv.push((2050+700*k)/4096,(2+j*204)/832);
  }
  indices.push(n,n+1,n+2,n+1,n+3,n+2);
  const point=(w,y1,front=0)=>[x+.48+w,y+1.39+y1,z-1.465+.177*y1+front];
  const face=(a,b,c,d,col)=>shop.quad(a,b,c,d,col,0,1,0,1);
  face(point(1.2,0,.036),point(-1.2,0,.036),point(1.2,.74,.036),point(-1.2,.74,.036),marine);
  face(point(-1.2,0),point(1.2,0),point(-1.2,0,.04),point(1.2,0,.04),gilt);
  for(const w of [-1.2,1.2]){
   face(point(w,0),point(w,.74),point(w,0,.038),point(w,.74,.038),bronze);
  }
  for(const w of [-.86,.84]){
   face(point(w,.664,-.01),point(w+.092,.664,-.01),point(w,.78),point(w+.092,.78),gilt);
  }
 }
 const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map,toneMapped:false,name:'Arcade / gilt transoms'});
 const geom=new T.BufferGeometry();geom.setIndex(indices);
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const mesh=new T.Mesh(geom,m);mesh.name='Atrium / market names';mesh.userData={noCollide:true,renderOnly:true};root.add(mesh);
}

function marquee(shop,x,y,z){
 // Recessed post shoes leave the worktop clear between the two uprights.
 shop.frame(x,y,z-1.1,4,.8,[
  [.057,.008,bronze],[.058,.046,lit],[.059,.063,gilt],[.06,.087,marine],
  [.055,.105,teak],[.055,.797,gilt],[.058,.813,marine],[.062,.86,gilt],
  [.069,.885,ivory],[.069,.961,gilt],[.061,.973,ivory],[-.012,.975]
 ]);
 shop.frame(x,y,z-1.3,3.61,.084,[[.004,2.1,lit],[.02,2.115,gilt],[.026,2.142,gilt],[.008,2.158]]);
 shop.frame(x,y,z,3.985,2.98,[[0,2.744,gilt],[.022,2.764,lit],[.022,2.779,gilt],[.022,2.815]]);
 for(const s of [-1,1]){
  shop.round(x+1.86*s,y,z-1.3,[[.092,.972,bronze],[.092,1.017,gilt],[.079,1.034,gilt],
   [.048,1.073,gilt],[.038,1.127,bronze],[.033,2.078,gilt],[.058,2.115,gilt],[.058,2.753,gilt],[.084,2.8]],9);
  shop.round(x+1.9*s,y,z+1.4,[[.081,.917,bronze],[.081,1.023,gilt],[.074,1.036,gilt],
   [.074,2.739,bronze],[.088,2.8]],8);
  shop.frame(x+1.96*s,y,z-1.1,.11,.915,[[0,.087,marine],[0,.843]]);
  shop.frame(x+1.96*s,y,z-1.1,.096,.923,[[0,.101,gilt],[0,.808]]);
  shop.frame(x+1.96*s,y,z-1.1,.069,.929,[[0,.114,marine],[0,.794]]);
  // Bell shades are spun brass outside, opal below, hung over the counter.
  shop.round(x+1.38*s,y,z-.74,[[0,1.948,lit],[.146,1.948,gilt],[.158,1.957,gilt],
   [.148,2.014,gilt],[.109,2.073,gilt],[.054,2.095,bronze],[.041,2.146,gilt],
   [.031,2.164,bronze],[.013,2.167,bronze],[.013,2.79]],12);
 }
 for(const dx of [-1.4,-.47,.47,1.4]){
  shop.frame(x+dx,y,z-1.7,.66,.34,[[.003,.007,coffee],[.005,.03,wicker],[.009,.238,bronze],
   [.013,.248,wicker],[.016,.274,bronze],[-.014,.283]]);
 }
 // Back of house, drawer frames, satin pulls and the shared marble shelf.
 shop.frame(x,y,z+1.2,4,.6,[[.02,.012,marine],[.022,.098,gilt],[.023,.112,ivory],
  [.023,.83,gilt],[.054,.848,gilt],[.055,.876,ivory],[.055,.926,gilt],[.05,.937]]);
 for(let i=-2;i<=2;i++){
  const a=x+i*.785;
  shop.frame(a,y,z+1.2,.762,.668,[[0,.136,grooved],[0,.575]]);
  shop.frame(a,y,z+1.2,.762,.669,[[0,.591,ivory],[0,.798]]);
  for(const side of [-1,1])shop.frame(a,y,z+1.2+side*.35,.162,.039,[[0,.686,bronze],[0,.718,gilt],[-.019,.722]]);
 }
}
const grooved=[0xbca783,4];

// Retire only the matching striped covers and the six herb pots where glazed
// pastry cases and individual displays take their place. Attribute buffers
// in a prepared page are shared, so only edit a private draw index.
function clearCountertops(facade,stalls){
 let removed=0;
 const cells=new Map(stalls.map(s=>[Math.round(s.x/12)+','+Math.round((s.z-14)/16),s]));
 for(const o of facade.children){
  if(!o.name.startsWith('P6_atrium_gardens')||!o.geometry?.index)continue;
  const old=o.geometry,a=old.attributes.position,src=old.index.array;
  const bolts=clothRun(stalls,old),base=stalls[0].y;
  let dest=null,k=0;
  const check=(j,s)=>Math.abs(a.getX(j)-s.x)<1.9&&Math.abs(a.getZ(j)-s.z+1.36)<.26&&
   a.getY(j)>s.y+.968&&a.getY(j)<s.y+1.476;
  for(let i=0;i<src.length;i+=3){
   const j=src[i],x=a.getX(j),z=a.getZ(j);
   if(bolts&&a.getY(j)>base+2.73&&a.getY(j)<base+3.52&&x>-87&&x<-9&&z>12.13&&z<31.63){
    const s=cells.get(Math.round(x/12)+','+Math.round((z-14)/16));
    if(s)bolts.record(s,i,dest?k:i);
   }
   let herb=false;
   if(x>-87&&x<-9&&z>12.3&&z<28.94){
    const s=cells.get(Math.round(x/12)+','+Math.round((z-14)/16));
    herb=s&&check(j,s)&&check(src[i+1],s)&&check(src[i+2],s);
   }
   if(herb){
    if(!dest){dest=src.slice();k=i;}
    removed++;
   }else if(dest){dest[k++]=j;dest[k++]=src[i+1];dest[k++]=src[i+2];}
  }
  // The existing botanical pass may have already converted herb clumps
  // into instances. Remove the corresponding foliage with its retired pot.
  const matrix=new T.Matrix4();
  for(const herb of o.children)if(herb.isInstancedMesh&&herb.name==='Atrium / flowering-bed foliage'){
   let used=0;
   for(let i=0;i<herb.count;i++){
    herb.getMatrixAt(i,matrix);
    const [x,y,z]=matrix.elements.slice(12,15),s=cells.get(Math.round(x/12)+','+Math.round((z-14)/16));
    if(s&&Math.abs(x-s.x)<1.91&&Math.abs(z-s.z+1.36)<.22&&y>s.y+.96&&y<s.y+1.52)continue;
    if(i!==used)herb.setMatrixAt(used,matrix);used++;
   }
   if(used!==herb.count){herb.count=used;herb.instanceMatrix.needsUpdate=true;herb.computeBoundingSphere();}
  }
  if(!dest)continue;
  if(bolts)k=bolts.sew(dest,k);
  const g=new T.BufferGeometry();g.name=old.name;
  for(const [name,attr] of Object.entries(old.attributes))g.setAttribute(name,attr);
  g.setIndex(new T.BufferAttribute(dest.subarray(0,k),1));
  g.boundingBox=old.boundingBox;g.boundingSphere=old.boundingSphere;
  o.geometry=g;
 }
 return removed;
}

export function furnishArcade(root,facade,parts,night,hotDrinks=[]){
 const signs=parts.filter(p=>p.room==='atrium6-food'&&p.part==='sign');
 const stalls=[];
 for(const p of parts)if(p.part==='p6_stall_canopy'){
  const [x,y,z]=p.at;
  const sign=signs.find(s=>Math.abs(s.at[0]-x)<.01&&Math.abs(s.at[2]-z+1.3)<.01);
  if(sign)stalls.push({x,y:y-2.86,z,text:sign.text});
 }
 if(!stalls.length)return {stands:0};
 const shop=metalwork(night),retired=clearCountertops(facade,stalls);
 canvasCovers(shop,stalls);
 entablature(root,stalls,shop);
 for(const {x,y,z} of stalls)marquee(shop,x,y,z);
 marketProduce(root,stalls,shop,night);
 for(const stall of stalls)if(/COFFEE|TEA|BAKERY|BREAD/.test(stall.text))hotDrinks.push(stall);
 return {stands:stalls.length,awnings:stalls.filter(s=>s.cover).length,retired,triangles:shop.finish(root,'Atrium / market joinery')};
}
