import * as T from 'three';
import {fixtureUV} from './ship-fixture-atlas.js';
import {forumFrontispiece} from './ship-forum-fittings.js';
import {bucket,appendRange,finishBucket,boundsFor} from './ship-fixture-geometry.js';

// These are desktop exhibition fittings, built on the measured café tops. The side bays
// are glass. Nothing is hung on a pane or placed on the public walking surface.
const forum='d16-voyage-forum-bow';
const identities=[
 ['Reading Room','BOOKBINDING','Spine, endpaper and sewn signatures'],
 ['Colour Works','PIGMENT WORKSHOP','Pigments and brushes'],
 ['Little Orbits','THE SOLAR SYSTEM','Orbits and relative distance'],
 ['Listening Room','LISTENING STATION','Stereo playback and rehearsal'],
 ['Games Club','CHESS CLOCKS','Match equipment'],
 ['Slow Room','TEA SERVICE','Steeping and serving'],
 ['Tinker Room','THE REPAIR BENCH','Measuring and assembly'],
 ['Long Table','TEACHING KITCHEN','Preparation tools'],
 ['Quiet Grove','BOTANICAL STUDY','Leaf form and propagation'],
 ['Voyage Forum','VOYAGE FORUM','Assembly · stage and demonstration gallery']
];
const names=new Set(['kitchen_worktop','counter_top','keyboard_case','play_table','workbench','table_top','community_table','low_table','e_stage_platform','e_stage_screen','e_foyer_counter','e_lectern']);
const q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const boxGeo=new T.BoxGeometry(1,1,1),disc=new T.CylinderGeometry(1,1,1,16),bell=new T.ConeGeometry(1,1,12),orb=new T.SphereGeometry(1,12,6),rim=new T.TorusGeometry(.92,.08,5,20);
const puck=q(Math.PI/2),flat=q(-Math.PI/2),ident=q();
for(const g of [boxGeo,disc,bell,orb,rim])g.computeBoundingBox();

function labels(canvasFactory){
 const c=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!c)return null;c.width=1024;c.height=512;const k=c.getContext('2d');
 for(let i=0;i<10;i++){const x=(i%2)*512,y=Math.floor(i/2)*96,[,name,line]=identities[i];k.fillStyle='#233638';k.fillRect(x,y,512,96);k.fillStyle='#d1ae75';k.fillRect(x+14,y+11,4,74);k.fillStyle='#f1ebda';k.font='600 30px Arial';k.fillText(name,x+34,y+42,460);k.fillStyle='#d2c8b0';k.font='20px Arial';k.fillText(line,x+35,y+73,450);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return new T.MeshStandardMaterial({name:'Forum and café engraved legends',map:tex,roughness:.68,metalness:.12,side:T.DoubleSide});
}
function supports(objects){
 const out=new Map(),m=new T.Matrix4();
 for(const obj of objects){if(!obj.isInstancedMesh||!obj.name.startsWith('P4_'))continue;const part=obj.name.slice(3);if(!names.has(part))continue;
  const g=obj.geometry,b=g.boundingBox||boundsFor(g,0,g.index?.count||g.attributes.position.count);
  for(const r of obj.userData.ownerRuns||[]){if(r.room!==forum&&!/^nose-commons-(0[2-9]|10)$/.test(r.room))continue;let parts=out.get(r.room);if(!parts){parts={};out.set(r.room,parts);}
   for(let i=r.start;i<r.start+r.count;i++){obj.getMatrixAt(i,m);const world=b.clone().applyMatrix4(m);(parts[part]??=[]).push({b:world,c:world.getCenter(new T.Vector3())});}}
 }return out;
}
function local(S,D,look,origin,yaw=0){
 const M=new T.Matrix4().makeRotationY(yaw).setPosition(...origin),R=q(0,yaw),at=p=>new T.Vector3(...p).applyMatrix4(M);
 const emit=(g,p,sz,skin,rot=ident)=>appendRange(S,g,0,g.index?.count||g.attributes.position.count,look,skin,g.boundingBox,null,new T.Matrix4().compose(at(p),R.clone().multiply(rot),new T.Vector3(...sz)));
 const box=(x,y,z,w,h,d,skin,rot)=>emit(boxGeo,[x,y,z],[w,h,d],skin,rot),cyl=(x,y,z,r,h,skin,rot)=>emit(disc,[x,y,z],[r,h,r],skin,rot);
 const ring=(x,y,z,rx,ry,rdepth,skin,rot)=>emit(rim,[x,y,z],[rx,ry,rdepth],skin,rot);
 const rod=(a,b,r,skin)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),l=v.length();if(!l)return;emit(disc,A.lerp(B,.5).toArray(),[r,l,r],skin,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));};
 const dot=(p,s,skin,rot=ident)=>emit(orb,p,s,skin,rot);
 const plate=(id,x,y,z,w,h,rot=ident)=>{const U=id%2*.5,V=Math.floor(id/2)*96/512,W=.5,H=96/512,G=new T.PlaneGeometry(w,h);G.computeBoundingBox();const P=G.attributes.position,N=G.attributes.normal,uv=G.attributes.uv,ix=G.index,b=D.p.length/3,m=new T.Matrix4().compose(at([x,y,z]),R.clone().multiply(rot),new T.Vector3(1,1,1));for(let j=0;j<P.count;j++){const p=new T.Vector3().fromBufferAttribute(P,j).applyMatrix4(m),n=new T.Vector3().fromBufferAttribute(N,j).transformDirection(m);D.p.push(...p.toArray());D.n.push(...n.toArray());D.uv.push(U+W*(.006+.988*uv.getX(j)),1-V-H*(.014+.972*(1-uv.getY(j))));}for(const i of ix.array)D.ix.push(b+i);G.dispose();};
 const folio=(x,y,z,w,angle=.16)=>{for(let s of [-1,1]){const Q=q(0,0,s*angle);box(x+s*w*.24,y+.035,z,w*.5,.056,w*.65,'indigo',Q);box(x+s*w*.24,y+.069,z,w*.47,.033,w*.62,'paper',Q);for(let i=0;i<3;i++)box(x+s*w*.24,y+.090,z-.10+i*.055,w*.30,.006,.008,'graphite',Q);}};
 return {box,cyl,ring,rod,dot,plate,folio,emit};
}
function shelves(k,w=2.15){const {box}=k;box(0,.10,.01,w+.1,.15,.51,'oak');for(const x of[-w*.42,w*.42])box(x,.53,-.17,.055,.94,.075,'brass');box(0,.96,-.14,w,.10,.14,'oak');}
function leaf(k,x,y,z,a,length,skin){const tip=[x+Math.sin(a)*length,y+Math.cos(a)*length,z+.02],mid=[(x+tip[0])/2,(y+tip[1])/2,z+.022];k.dot(mid,[length*.175,length*.51,.024],skin,q(0,0,-a));k.rod([x,y,z+.05],[tip[0],tip[1],z+.05],.007,'brass');}
// Sample the stain once for the faces of the workbench kit. With a
// full tile, each of the 45 grain strokes can cross the stock's shade
// cut and turn into a dark stripe on the 420 mm sample board.
const studioChip=skin=>fixtureUV('Ocean Liner',skin,.5,.5);
const paintBox=['clay','ochre','cobalt','sage','red'].map(studioChip);
const worktopOak=studioChip('oak');
function craft(k,deck){
 const {box,cyl,ring,rod,dot,plate,folio,emit}=k,i=deck-7;
 if(deck===7){shelves(k,2.1);for(let n=0;n<8;n++){const h=.39+(n%3)*.062;box(-.85+n*.13,.175+h/2,0,.109,h,.27,['clay','indigo','sage'][n%3],q(0,0,n===7?-.15:0));box(-.85+n*.13,.25,.141,.088,.019,.01,'brass');}folio(.54,.172,.02,.58);for(const x of[-.86,.86])rod([x,.20,-.11],[x,.68,-.11],.021,'brass');}
 if(deck===8){
  box(0,.09,0,2.04,.16,.46,worktopOak);
  for(const [n,tone] of paintBox.entries()){
   const x=-.78+n*.18;
   cyl(x,.265,.045,.070,.2,tone);
   cyl(x,.381,.045,.072,.03,'aluminium');
  }
  for(const x of [.34,.72]){
   cyl(x,.283,0,.115,.29,studioChip('enamel'));
   for(let j=0;j<4;j++){
    const dx=(j-1.5)*.065;
    rod([x+dx*.35,.40,0],[x+dx,.77+(j%2)*.09,.035],.012,worktopOak);
    dot([x+dx,.795+(j%2)*.09,.035],[.021,.052,.017],studioChip(j%2?'petrol':'ochre'));
   }
  }
 }
 if(deck===9){box(0,.080,0,2.4,.13,.45,'oak');for(const x of[-.92,.92])box(x,.55,-.08,.055,.94,.065,'brass');box(0,.65,-.025,2.0,.87,.075,'indigo');dot([0,.65,.075],[.105,.105,.10],'ochre');for(let j=0;j<4;j++){const r=.24+j*.22;ring(0,.64,.052,r,.13+j*.068,.042,'brass');const a=.71+j*1.71;dot([r*.94*Math.cos(a),.64+(.13+j*.068)*.94*Math.sin(a),.107],[.045+j*.011,.045+j*.011,.046],['clay','sage','cobalt','ochre'][j]);}}
 if(deck===10){box(0,.08,0,2.86,.15,.55,'oak');for(const x of[-1.02,1.02]){box(x,.52,-.05,.56,.76,.31,'oak');box(x,.53,.115,.50,.68,.034,'coalCloth');for(const [y,r]of [[.42,.168],[.72,.072]]){cyl(x,y,.143,r,.03,'softblack',puck);ring(x,y,.174,r,r,.10,'aluminium');dot([x,y,.169],[r*.38,r*.38,.044],'graphite');}}box(0,.231,.043,.87,.16,.45,'graphite');cyl(-.078,.329,.035,.185,.027,'softblack');for(const r of[.14,.115,.088])ring(-.078,.347,.035,r,r,.009,'graphite',flat);cyl(-.078,.35,.035,.047,.02,'clay');rod([.30,.342,-.087],[.199,.357,.10],.016,'stainless');}
 if(deck===11){box(0,.07,0,1.92,.14,.52,'oak');box(0,.38,0,.99,.49,.23,'oak',q(-.08));for(const x of[-.242,.242]){cyl(x,.39,.132,.17,.035,'creamCloth',puck);ring(x,.39,.151,.176,.176,.13,'brass');rod([x,.39,.165],[x+.05,.50,.165],.011,'graphite');rod([x,.39,.165],[x-.074,.357,.165],.013,'graphite');cyl(x,.667,0,.085,.06,'brass');}for(const s of[-1,1]){const x=s*.75;cyl(x,.17,.07,.105,.065,'graphite');emit(bell,[x,.32,.07],[.094,.23,.094],s<0?'creamCloth':'petrol');dot([x,.457,.07],[.075,.075,.075],s<0?'creamCloth':'petrol');}}
 if(deck===12){box(0,.072,0,2.1,.135,.48,'oak');dot([-.28,.327,.025],[.23,.18,.19],'petrol');cyl(-.28,.512,.025,.105,.04,'graphite');dot([-.28,.554,.025],[.045,.046,.045],'brass');ring(-.50,.377,.025,.118,.13,.17,'petrol');rod([-.11,.34,.025],[.038,.443,.025],.045,'petrol');for(const x of[.29,.57,.85]){dot([x,.21,.04],[.105,.065,.085],'enamel');cyl(x,.263,.04,.083,.009,'ochre');}for(let j=0;j<3;j++)box(-.75,.18+j*.063,.03,.38,.06,.29,'creamCloth');}
 if(deck===13){shelves(k,2.3);box(0,.56,-.145,1.97,.66,.05,'perforated');for(let j=0;j<3;j++){let x=-.78+j*.23;rod([x,.35,-.08],[x,.70,-.08],.021,'graphite');rod([x,.66,-.08],[x-.047,.735,-.08],.025,'stainless');rod([x,.66,-.08],[x+.047,.735,-.08],.025,'stainless');}box(.09,.55,-.077,.032,.46,.03,'aluminium');box(.20,.76,-.077,.22,.035,.03,'aluminium');rod([.45,.37,-.08],[.80,.70,-.08],.022,'brass');for(const a of[.48,.67])box(a,.45+(a-.48),-.058,.12,.035,.031,'aluminium');}
 if(deck===14){shelves(k,2.28);rod([-.94,.84,-.01],[.94,.84,-.01],.025,'stainless');for(const [j,x]of[-.78,-.43,-.08,.31,.70].entries()){ring(x,.78,-.005,.036,.052,.025,'brass');rod([x,.74,0],[x,.43,.054],.019,j%2?'oak':'stainless');if(j===0||j===2)dot([x,.38,.066],[.074,.10,.045],'stainless');else if(j===1){box(x,.375,.065,.128,.15,.027,'oak');}else if(j===3){for(let n=0;n<3;n++)rod([x-.038+n*.038,.455,.06],[x-.038+n*.038,.31,.06],.009,'stainless');}else ring(x,.36,.05,.105,.105,.045,'stainless');}}
 if(deck===15){box(0,.09,0,2.11,.16,.50,'oak');for(const x of[-.78,0,.78]){cyl(x,.239,.03,.113,.14,'enamel');rod([x,.306,.035],[x+.01,.88,0],.014,'sage');for(let j=0;j<4;j++)leaf(k,x,.36+j*.112,.025,(j%2?-1:1)*(.83+j*.06),.23-j*.02,['sage','petrol','sage','ochre'][j]);}}
 // The engraved card is screwed to the furniture fascia, below the object silhouette.
 box(0,.078,.269,1.67,.133,.045,'graphite');plate(i,0,.080,.294,1.62,.118);
}
function activity(k,deck){
 const {box,cyl,rod,dot,folio,ring}=k;
 if(deck===7){folio(0,.005,0,.72,.20);box(.44,.017,-.12,.03,.023,.26,'ochre',q(0,-.16));}
 if(deck===8){
  box(0,.021,0,.65,.04,.42,worktopOak);
  for(const [j,tone] of paintBox.entries())dot([-.235+j*.112,.051,.04],[.041,.016,.055],tone);
  rod([-.27,.066,-.13],[.20,.078,-.088],.012,worktopOak);
  dot([.238,.079,-.085],[.056,.016,.017],studioChip('petrol'));
 }
 if(deck===9){cyl(0,.03,0,.19,.05,'oak');rod([0,.055,0],[0,.18,0],.017,'brass');ring(0,.32,0,.22,.20,.08,'brass',q(.37,.18));dot([0,.32,0],[.124,.124,.124],'cobalt');dot([.095,.35,.068],[.038,.027,.026],'sage');}
 if(deck===10){for(const x of[-.22,.22])box(x,.092,.04,.20,.17,.105,'graphite',q(-.20));ring(0,.17,.018,.25,.21,.06,'softblack');for(const x of[-.21,.21])dot([x,.082,.065],[.068,.101,.059],'coalCloth');box(0,.025,-.19,.50,.04,.165,'oak');}
 if(deck===11){for(let j=0;j<2;j++){box(-.19+j*.38,.085,.018,.265,.17,.20,'oak',q(-.16));cyl(-.19+j*.38,.10,.123,.056,.018,'creamCloth',puck);cyl(-.19+j*.38,.185,.02,.032,.023,'brass');}}
 if(deck===12){box(0,.021,0,.49,.035,.35,'oak');for(const x of[-.131,.125]){dot([x,.081,.015],[.085,.055,.072],'enamel');cyl(x,.127,.015,.06,.009,'ochre');}}
 if(deck===13){box(0,.035,0,.70,.055,.41,'graphite');box(-.06,.073,.015,.40,.022,.29,'circuit');for(let j=0;j<3;j++)box(-.18+j*.097,.10,.005,.053,.03,.088,'graphite');box(.25,.134,-.03,.107,.19,.16,'cobalt');box(.25,.165,.054,.077,.055,.012,'spectrum');rod([.17,.073,.065],[.089,.072,.118],.011,'red');}
 if(deck===14){folio(0,.008,0,.65,.12);for(const x of[-.089,.089])cyl(x,.146,-.27,.043,.20,'oak');}
 if(deck===15){box(0,.025,0,.66,.034,.45,'oak');box(0,.049,0,.616,.013,.404,'paper');rod([-.19,.063,-.11],[.20,.063,.11],.008,'sage');for(let j=0;j<5;j++){const x=-.16+j*.071,z=-.085+j*.043;dot([x,.069,z+(j%2?-.052:.052)],[.064,.009,.034],'petrol',q(0,j%2?.6:-.5));}}
}
function shipModel(k){
 const {box,emit,rod}=k;box(0,.035,0,1.60,.065,.44,'oak');for(const x of [-.46,.46])box(x,.155,0,.055,.20,.16,'brass');
 const xs=[-.72,-.56,-.25,.25,.52,.73],ww=[.015,.146,.175,.16,.094,.008],body=new T.BufferGeometry(),P=[],ix=[];
 for(let j=0;j<xs.length;j++)for(const [dy,sz]of[[.11,0],[.19,-.65],[.32,-1],[.34,1],[.19,.65]])P.push(xs[j],dy,ww[j]*sz);
 for(let j=1;j<xs.length;j++)for(let k=0;k<5;k++){const a=(j-1)*5+k,b=(j-1)*5+(k+1)%5,c=b+5,d=a+5;ix.push(a,b,d,b,c,d);}
 body.setAttribute('position',new T.Float32BufferAttribute(P,3));body.setIndex(ix);body.computeVertexNormals();body.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));body.computeBoundingBox();emit(body,[0,0,0],[1,1,1],'petrol');body.dispose();
 box(-.06,.359,0,.77,.067,.23,'enamel');box(-.096,.414,-.002,.55,.061,.182,'enamel');box(-.134,.468,0,.318,.053,.134,'graphite');rod([-.04,.493,0],[-.07,.641,0],.009,'brass');
}
function roomForum(S,D,r,a,look){
 const stage=a.e_stage_platform?.[0],screen=a.e_stage_screen?.[0];if(!stage||!screen)return;
 const notes=[],s=stage.b,c=stage.c;
 const k=local(S,D,look,[s.max.x-.033,s.max.y,c.z],Math.PI/2);
 k.box(0,-.051,0,19.93,.081,.064,'oak');k.box(0,-.014,.036,19.93,.024,.016,'brass');
 for(let j=0;j<12;j++){const x=-9.1+j*1.65;k.box(x,-.097,0,.36,.058,.050,'graphite');k.box(x,-.097,.027,.27,.014,.009,'creamCloth');}
 for(const sign of[-1,1]){
  const l=local(S,D,look,[screen.b.max.x+.04,r.y,screen.c.z+sign*5.48],Math.PI/2);
  l.box(0,1.97,-.053,1.999,3.94,.153,'graphite');
  for(let j=0;j<9;j++){const u=-.844+j*.211;l.box(u,2.02,.061,.076,3.78,.07,'brass');l.box(u,2.02,.102,.021,3.62,.015,'lamp');}
  l.box(0,3.885,.071,2.01,.052,.07,'brass');l.box(0,.09,.066,2.01,.115,.07,'brass');
 }
 const sill=local(S,D,look,[screen.b.max.x,r.y,screen.c.z],Math.PI/2);
 sill.box(0,.328,-.005,8.97,.65,.12,'graphite');sill.box(0,.584,.064,8.97,.025,.023,'brass');
 for(const f of a.e_foyer_counter||[]){
  const front=f.c.z>0?-1:1,origin=[f.c.x,f.b.max.y,f.c.z],k=local(S,D,look,origin,front<0?Math.PI:0);k.box(0,.044,.01,4.74,.078,1.07,'oak');
  const left=local(S,D,look,[f.c.x-1.03,f.b.max.y+.084,f.c.z],front<0?Math.PI:0);shipModel(left);
  k.box(.96,.098,.04,.76,.084,.46,'graphite');k.box(.96,.31,-.08,.70,.4,.052,'brass',q(-.24));k.box(.96,.315,-.040,.655,.348,.033,'nav',q(-.24));
  k.box(0,-.31,.607,2.62,.25,.038,'graphite');k.plate(9,0,-.31,.629,2.56,.22);notes.push(f.c.toArray());
 }
 return {stage:stage.c.toArray(),screen:screen.c.toArray(),foyer:notes};
}

// Native exhibition consoles are noninteractive rectangles. Return them to
// their own sculptural plinths as small labels so they cannot eclipse the framed works.
function exhibitionLabels(objects,room='d16-launch-d-06'){
 const plinths=[],screens=[],m=new T.Matrix4(),moved=[];
 for(const o of objects){if(!['P4_display_plinth','P4_console_screen'].includes(o.name))continue;const g=o.geometry,b=g.boundingBox||boundsFor(g,0,g.index?.count||g.attributes.position.count);for(const r of o.userData.ownerRuns||[]){if(r.room!==room)continue;for(let i=r.start;i<r.start+r.count;i++){o.getMatrixAt(i,m);const box=b.clone().applyMatrix4(m),c=box.getCenter(new T.Vector3());if(o.name==='P4_display_plinth')plinths.push({c,box});else screens.push({o,i,c});}}}
 for(const s of screens){const p=plinths.reduce((a,b)=>!a||Math.hypot(b.c.x-s.c.x,b.c.z-s.c.z)<Math.hypot(a.c.x-s.c.x,a.c.z-s.c.z)?b:a,null);if(!p)continue;const n=new T.Vector3(s.c.x-p.c.x,0,s.c.z-p.c.z),d=n.length();if(d<1.14||d>1.26)continue;n.multiplyScalar(1/d);const size=p.box.getSize(new T.Vector3()),side=(Math.abs(n.x)*size.x+Math.abs(n.z)*size.z)/2+.011;
  s.o.getMatrixAt(s.i,m);m.scale(new T.Vector3(.29,.13,.26));m.setPosition(p.c.x-n.x*side,p.box.max.y-.145,p.c.z-n.z*side);s.o.setMatrixAt(s.i,m);s.o.instanceMatrix.needsUpdate=true;s.o.boundingBox=null;s.o.boundingSphere=null;
  moved.push({original:s.c.toArray(),plinth:p.c.toArray(),label:new T.Vector3().setFromMatrixPosition(m).toArray()});}
 return moved;
}

export function addBowGallery({layout,bands,objects,mat,canvasFactory,stats}){
 stats.galleryPlinthLabels=exhibitionLabels(objects);
 stats.studyLabels=[...exhibitionLabels(objects,'d16-launch-d-05'),...exhibitionLabels(objects,'d17-launch-d-03')];
 const all=supports(objects),labelMaterial=labels(canvasFactory),report=[];
 const append=(data,material,name,group)=>{if(!data.ix.length||!material)return;const g=finishBucket(data);const o=new T.Mesh(g,material);o.name=name;o.userData.shipFixtureFinish=true;group.add(o);stats.staticDraws++;};
 for(const r of layout.rooms){const a=all.get(r.id);if(!a)continue;const band=bands.get(Math.floor((r.y+40.7)/4));if(!band)continue;const S=bucket(),D=bucket();
  if(r.id===forum){const info=roomForum(S,D,r,a,'Ocean Liner');if(info){forumFrontispiece(band,a.e_stage_screen[0],canvasFactory);report.push({id:r.id,identity:'Assembly and demonstration gallery',nativeSupport:'stage, projection screen and foyer counters',triangles:S.ix.length/3+D.ix.length/3,...info});}}
  else{
   const d=r.deck,i=d-7,back=a.kitchen_worktop?.[0],counter=a.counter_top?.[0];if(!back||!counter)continue;
   const direction=-Math.sign(back.c.z),look=[7,8,10,14,15].includes(d)?'Ocean Liner':d===9?'Observatory':d===13||d===11?'Flight Test':'White Refit',yaw=direction<0?Math.PI:0,at=[back.c.x-1.20,back.b.max.y,back.c.z];
   craft(local(S,D,look,at,yaw),d);
   // Use a free stretch of the serving top, away from its central espresso
   // machine and menu supports. Keep display objects off resident art and every game board.
   const tabletop=d===13?a.workbench?.[0]:d===14?a.community_table?.find(t=>t.b.max.x-t.b.min.x>5):counter;
   let aux;if(tabletop){const target=tabletop.b,dx=tabletop===counter?1.16:d===14?.75:.44;aux=[tabletop.c.x+dx,target.max.y,tabletop.c.z];activity(local(S,D,look,aux,yaw),d);}
   report.push({id:r.id,identity:identities[i][1],nativeSupport:'kitchen_worktop',at,front:direction,activity:aux,triangles:S.ix.length/3+D.ix.length/3});
  }
  append(S,mat,'Ship_bow_craft_'+r.deck,band);append(D,labelMaterial,'Ship_bow_engraved_legends_'+r.deck,band);
 }
 stats.bowGallery=report;return report;
}
