import {cloth,fileCloth,spineLevels,clothCell,plateCell,pressBookplates,sheetHeight} from './library-bookplates.js';
import {paint,fonts} from '../album.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {bucket,boundsFor,finishBucket} from './ship-fixture-geometry.js';
import {fittings} from './light-sources.js';
import {readingDesk} from './library-blotter.js';
import {parts,readingChair} from './ship-salon-joinery.js';

const replace=new Set(['Seat','Back','Leg','Polish_tailored_seam','Table_leg','Shared_table','Shelf','Rack_post','Refined_inventory_labels','Book_stack','Table_book','Open_book_page','Open_book_cover']);
const sections=['Astronomy','Exploration','History','Culture','Science','Art','Cartography','Literature','Nature','Engineering'];
export function stackTickets(g,row){
 pressBookplates(g,sections,row);
}
export function stackHeading(g,i){
 const title=sections[i];
 g.fillStyle=paint.ink;g.fillRect(0,0,1536,168);
 g.fillStyle=paint.teal;g.fillRect(24,18,133,132);
 g.font='bold 79px '+fonts.label;g.textAlign='center';g.fillStyle=paint.ink;
 g.fillText(String(i+1).padStart(2,'0'),91,114);
 g.font='800 104px '+fonts.title;g.fillStyle=paint.paper;
 g.fillText(title.toUpperCase(),765,121,1115);
 for(let j=0;j<=i%5;j++)g.fillRect(1346+j*31,61,18,50);
}
function letterpress(factory){
 const sheet=factory?.()||document.createElement('canvas');
 sheet.width=1536;sheet.height=sheetHeight;
 const g=sheet.getContext('2d');
 sections.forEach((_,i)=>{
  g.save();g.translate(0,i*168);
  stackHeading(g,i);
  g.restore();
 });
 pressBookplates(g,sections);
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
function stack(ends){
 const {d,lamps,box,swatch}=parts(),spines=bucket();
 box(0,.136,0,4.849,.214,1.492,'walnut',.044);
 box(0,.05,0,4.887,.074,1.532,'brass',.021);
 box(0,2.795,0,5.052,.471,1.732,'walnut',.045);
 box(0,3.018,0,5.066,.049,1.761,'brass',.016);
 for(const s of [-1,1]){
  box(0,2.789,s*.867,4.534,.408,.031,'brass',.014);
  box(0,2.789,s*.887,4.482,.378,.018,'petrol',.009);
  for(const u of [-1,1]){
   box(u*2.405,1.489,s*.75,.174,2.898,.165,'walnut',.029);
   box(u*2.405,1.527,s*.832,.057,2.685,.022,'brass',.009);
   for(const y of [.18,2.906])box(u*2.405,y,s*.75,.247,.248,.233,'brass',.031);
  }
  box(0,1.451,s*.736,.076,2.328,.088,'walnut',.018);
  box(0,1.451,s*.779,.021,2.328,.011,'brass');
 }
 for(let row=0;row<3;row++){
  const y=.3+.88*row;
  box(0,y,0,4.962,.105,1.559,'walnut',.015);
  // Recess a tongue inside the 98 mm gap between the two banks of
  // books. Fold its ends over the two taller openings, keeping both
  // ends open to the full height of the tallest cover and its ticket.
  const lid=row===2?2.56:y+.8275;
  box(0,(lid+y+.0525)*.5,0,4.634,lid-y-.0525,.068,'midnight');
  if(row<2)for(const side of [-1,1]){
   box(side*2.331,lid-.152,0,.028,.304,1.36,'midnight');
   box(side*2.331,lid-.314,0,.035,.02,1.36,'brass');
  }
  // Each volume occupies a real slot, with a separate paper edge and
  // rounded spine. Build one stack and instance it at the ten shelf origins.
  let seed=59+row*351;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const s of [-1,1]){
   box(0,y+.011,s*.781,4.625,.022,.012,'brass');
   const lip=row===2?2.552:y+.807;
   box(0,lip-.027,s*.693,4.635,.046,.063,'lit',.009);
   box(0,lip,s*.713,4.636,.049,.091,'brass',.01);
   for(const half of [-1,1]){
    const first=spines.uv.length;
    let u=.063;
    while(u<2.23){
     const width=Math.min(2.318-u,.069+.116*rng()),x=(u+width/2)*half;
     const h=.298+.151*rng(),depth=.469+rng()*.1,cover=Math.floor(rng()*12);
     const tint=['claret','midnight','juniper','red','brass','graphite','oak','walnut','indigo','sage','ochre','petrol'][cover];
     // The plain side boards pick one chip from their own cloth.
     // Stretching an atlas ramp across a return crosses the ink
     // threshold on indigo, oak and red. The loose spine print and
     // the end illustrations below keep the full map.
     box(x,y+.053+h/2,s*(.049+depth/2),width-.005,h,depth,swatch(tint));
     box(x,y+.054+h,s*(.04+depth/2),width-.021,.003,depth-.064,'paper');
     const k=spines.p.length/3;
     for(const [a,b]of [[0,0],[1,0],[1,1],[0,1]]){
      spines.p.push(x+s*(a-.5)*(width-.005),y+.053+h*b,s*(.051+depth));
      spines.n.push(0,0,s);spines.uv.push((cover+.02+.96*a)/12,.002+.996*b);
     }
     spines.ix.push(k,k+1,k+2,k,k+2,k+3);u+=width;
     if(u>=2.23)ends.push({s,half,u,h,depth,cover,row,base:y});
    }
    fileCloth(spines,first);
   }
  }
 }
 return [d,lamps,spines];
}
function leather(factory){
 const paper=factory||(()=>document.createElement('canvas'));
 const c=paper();c.width=1152;c.height=768;
 const g=c.getContext('2d');
 cloth.forEach((tone,i)=>{
  g.save();g.translate(i*96,0);
  g.fillStyle=tone;g.fillRect(0,0,96,384);
  g.fillStyle=paint.ink;g.fillRect(0,0,8,384);
  g.fillStyle=paint.sand;
  for(const y of [26,35,318,352])g.fillRect(7,y,82,4);
  if(i%2===0)g.fillRect(7,158,82,4);
  for(let j=0;j<2+i%3;j++){
   const n=26+(i+j*13)%34;g.fillRect((96-n)/2,74+j*16,n,6);
  }
  g.font='600 33px '+fonts.label;g.textAlign='center';g.fillText(String(i+1),48,296);
  g.fillStyle='rgba(255,247,197,.16)';g.fillRect(26,0,9,384);g.restore();
 });
 g.drawImage(c,0,0,1152,384,0,384,1152,384);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 map.generateMipmaps=false;map.mipmaps=spineLevels(c,paper);
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
// The only broad sides one can read are at the ends of the rows.
// Use the final volume's own colour and number. Print its subject on
// the front board and exchange slips on some of the back boards.
// Their flat quads share the existing section atlas and shelf draw.
function endCover(titles,c,y,book,index){
 const {s,half,u,h,depth,cover,row,base}=book;
 const front=s===half;
 const thickness=.002;
 function page(cell,scale,ratio,offset=0){
  const [x0,y0,w,l]=cell;
  const start=titles.p.length/3;
  const height=h*scale,width=ratio?height*ratio:depth;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   titles.p.push(c.x+half*(u-.0025+thickness+offset),
    y+base+.053+h/2+(b-.5)*height,
    c.z+s*(.049+depth/2)+half*(.5-a)*width);
   titles.n.push(half,0,0);
   titles.uv.push((x0+2+(w-4)*a)/1536,1-(y0+2+(l-4)*(1-b))/sheetHeight);
  }
  titles.ix.push(start,start+1,start+2,start,start+2,start+3);
 }
 page(clothCell(cover),1,0);
 if(front&&row===1)page(plateCell(index),.675,1.34,.0015);
 if(!front&&row===(index+(s<0?1:0))%3)
  page(plateCell(s<0?10:11),.561,1.41,.0015);
}

// Two enamel cheeks, a rolled jade hood and the strip of glass
// visible below the brass. One fine glint follows the roll.
function banker({box,solid,lathe,sweep,swatch},x){
 const trim=swatch('damask',.75,.5),jade=swatch('emerald',.42),back=swatch('damask',.5,.5);
 const arc=Array.from({length:21},(_,i)=>{
  const a=(i-10)*Math.PI/20;
  return [1.162+.111*Math.cos(a),.111*Math.sin(a)];
 });
 arc.unshift([1.138,-.111]);arc.push([1.138,.111]);
 const strip=arc.map(([y,z])=>[-.218,.218].map(u=>new T.Vector3(x+u,y,z)));
 sweep(strip.slice(0,7),back);
 sweep(strip.slice(6,16),jade);
 sweep(strip.slice(15,17),swatch('damask',.25,.5));
 sweep(strip.slice(16),jade);
 for(const s of [-1,1]){
  const end=new T.Shape(arc.map(([y,z])=>new T.Vector2(-z*s,y)));
  solid(new T.ShapeGeometry(end).rotateY(s*Math.PI/2).translate(x+s*.218,0,0),jade);
  solid(new T.CylinderGeometry(.036,.036,.009,18).rotateZ(Math.PI/2)
   .translate(x+s*.222,1.206,0),back);
 }
 // A single face of glass under the rolled lip. Keep the same
 // underside, with no extra dark wafer to split it at a distance.
 box(x,1.127,0,.444,.022,.228,trim,.006);
 const h=1.116-fittings.reader.height;
 box(x,1.116-h/2,0,.428,h,.219,'lit',.004);
 lathe(x,.84,0,[[.124,.01],[.128,.016],[.126,.019],[.119,.022]],trim);
 lathe(x,.84,0,[[.039,.064],[.043,.069],[.04,.078],[.027,.082]],back);
}
function study(){
 const kit=parts(),{d,lamps,box,solid,lathe,edge,swatch}=kit;
 const nosing=swatch('walnut');
 const rounded=(x,y,z,w,h,l,r,k)=>solid(new RoundedBoxGeometry(w,h,l,2,r).translate(x,y,z),k);
 for(const s of [-1,1]){
  rounded(s*1.35,.405,0,.226,.746,1.06,.064,nosing);
  rounded(s*1.35,.061,0,.272,.091,1.108,.04,'brass');
  for(const z of [-.531,.531])box(s*1.35,.418,z,.028,.614,.012,'brass');
 }
 rounded(0,.738,0,3.366,.044,1.46,.02,'brass');
 rounded(0,.79,0,3.415,.09,1.515,.044,nosing);
 box(0,.836,0,3.17,.006,1.314,'brass');
 readingDesk({solid,swatch});
 for(const [j,cloth] of ['midnight','claret','petrol'].entries()){
  const y=.87+j*.054,x=-.858-j*.022;
  box(x,y,.118,.34,.051,.242,cloth,.006);
  box(x,y,.119,.324,.036,.244,'paper');
  box(x-.164,y,.118,.014,.053,.24,cloth,.004);
  box(x+.009,y+.027,.118,.236,.004,.166,'nocturne');
 }
 box(.574,.853,-.16,.566,.021,.375,'walnut',.007);
 for(const side of [-1,1]){
  const x=.574+side*.133;
  box(x,.874,-.16,.264,.03,.347,'down',.009);
  box(x,.891,-.16,.253,.005,.338,side<0?'folio':'skyPage');
 }
 // Stay clear of the authored folio, pencil and stack left on each table.
 for(const x of fittings.reader.lamps){
  lathe(x,.841,0,[[0,0],[.113,0],[.126,.017],[.108,.027],[.06,.037],[.033,.07],[.022,.093],[.017,.224],[.026,.242],[.034,.248],[.032,.269],[0,.272]],'brass');
  for(const s of [-1,1]){
   edge([new T.Vector3(x,.262+.841,0),new T.Vector3(x+s*.151,1.102,0),new T.Vector3(x+s*.219,1.117,0),new T.Vector3(x+s*.232,1.207,0)],.009,'brass');
   solid(new T.SphereGeometry(.021,10,6).translate(x+s*.231,1.206,0),'brass');
  }
  banker(kit,x);
 }
 // Deco bridge lamp over the long axis. Twin rods and a stepped fan sit
 // above the diffuser so the ends stay clear from the neighbouring aisle.
 for(const s of [-1,1]){
  lathe(s*.77,2.752,0,[[.016,0],[.016,.485],[.044,.51],[.073,.519],[.092,.564],[0,.564]],'brass',12);
 }
 rounded(0,fittings.reader.bar,0,2.391,.174,.256,.079,'lit');
 rounded(0,2.737,0,2.464,.108,.295,.053,'brass');
 for(let j=0;j<3;j++)solid(new T.TorusGeometry(.132+j*.068,.012,5,22,Math.PI).translate(0,2.773,0),'brass');
 for(let i=-12;i<=12;i++)if(i%3===0)rounded(i*.09,2.657,0,.016,.172,.262,.007,'brass');
 return [d,lamps];
}
// The aperture between the posts is open in the original collision.
// Do not catch the lens on the wider cornice until it actually rises
// past the top row of books. Both clients use the same two spans.
export function stackClearance(framing,centres,yaw=0){
 const spans=[],c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
 for(const [x,y,z] of centres){
  for(const [w,d,lo,hi] of [[2.318,.76,.2,2.552],[2.533,.899,2.552,3.043]]){
   const u=c*w+s*d,v=s*w+c*d;
   spans.push(new T.Box3(new T.Vector3(x-u,y+lo,z-v),new T.Vector3(x+u,y+hi,z+v)));
  }
 }
 framing.row(spans);
}
export function library({bands,framing,mat,canvasFactory,contacts,omit,stats}){
 const rows=[],tables=[],racks=[],seats=[];
 for(const group of bands.values())for(const mesh of group.children){
  const g=mesh.geometry;if(!g?.attributes.normal||mesh.isInstancedMesh)continue;
  for(const r of g.userData.preparedRanges||[]){
   if(!replace.has(r.name))continue;
   const room=r.owner?.room||(typeof r.owner==='string'?r.owner:r.patchOwner)?.split('|')[0];
   if(room!=='d16-library-2')continue;
   rows.push(r);
   const targets={Shared_table:tables,Seat:seats,Shelf:racks}[r.name];
   if(targets){
    const b=boundsFor(g,r.start*3,r.count*3),c=b.getCenter(new T.Vector3());
    targets.push({c,b,group});
   }
  }
 }
 if(tables.length!==8||racks.length!==30||seats.length!==32)return;
 for(const row of rows)omit.add(row);
 const lamp=new T.MeshBasicMaterial({name:'Library / honey glass',color:paint.chalk,toneMapped:false});
 const set=(name,model,m,poses)=>{
  const o=new T.InstancedMesh(finishBucket(model),m,poses.length);
  poses.forEach((p,i)=>o.setMatrixAt(i,p));o.computeBoundingBox();o.computeBoundingSphere();
  o.name='Ship_library_'+name;o.userData={shipFixtureFinish:true,noCollide:true};tables[0].group.add(o);
  if(name==='chair')framing?.instances(o);
 };
 const tt=[],cc=[],rr=[],titles=bucket();
 for(const {c,b} of tables){
  const y=b.max.y-.84;
  tt.push(new T.Matrix4().makeTranslation(c.x,y,c.z));
  contacts.push([16,c.x,c.z,4.79,.97,1]);
  for(const s of [-1,1]){
   contacts.push([16,c.x+s*1.35,c.z,1.34,.85]);
   for(const dx of [-1,1]){
    cc.push(new T.Matrix4().makeRotationY(s>0?0:Math.PI).setPosition(c.x+dx,y,c.z+s*1.25));
    contacts.push([16,c.x+dx,c.z+s*1.25,.916,.78]);
   }
  }
 }
 const ends=[],shelf=stack(ends);
 const low=racks.sort((a,b)=>a.c.y-b.c.y).slice(0,10);
 low.sort((a,b)=>b.c.z-a.c.z||a.c.x-b.c.x);
 if(framing)stackClearance(framing,low.map(({c})=>[c.x,c.y-.30,c.z]));
 low.forEach(({c},i)=>{
  const y=c.y-.30;
  for(const book of ends)endCover(titles,c,y,book,i);
  rr.push(new T.Matrix4().makeTranslation(c.x,y,c.z));
  for(const dx of [-2,-1,0,1,2])contacts.push([16,c.x+dx,c.z,1.82,.98],[16,c.x+dx,c.z,2.78,.48,1]);
  for(const s of [-1,1]){
   const k=titles.p.length/3;
   for(const [u,v]of [[0,0],[1,0],[1,1],[0,1]]){
    titles.p.push(c.x+s*(u-.5)*4.358,y+2.789+(v-.5)*.37,c.z+s*.899);
    titles.n.push(0,0,s);titles.uv.push(.002+u*.996,1-(i+.019+(1-v)*.962)*168/sheetHeight);
   }
   titles.ix.push(k,k+1,k+2,k,k+2,k+3);
  }
 });
 for(const [k,model,poses]of [['table',study(),tt],['shelf',shelf,rr]]){
  set(k,model[0],mat,poses);set(k+'_light',model[1],lamp,poses);
  if(model[2])set('bindings',model[2],leather(canvasFactory),poses);
 }
 set('section',titles,letterpress(canvasFactory),[new T.Matrix4()]);
 set('chair',readingChair(),mat,cc);
 stats.library={tables:tt.length,chairs:cc.length,stacks:rr.length};
}
