import {bucket,finishBucket} from './ship-fixture-geometry.js';
import * as T from 'three';
import {paint} from '../album.js';

// The space under the lake has walking routes too. This is an optical
// section in the glazing, not a volume of solid water in that passage.
// Each vertex of the relief moves along the eye ray into the 9 cm
// between face and backing. The factor also corrects perspective on
// the map. No scene copy, depth sample, or per-frame CPU transforms.
function glassSection(material,y){
 material.customProgramCacheKey=()=>'under-glass';
 material.onBeforeCompile=s=>{
  const decl='varying vec4 aperture;\n';
  s.vertexShader=decl+'attribute float sidePane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 eye=cameraPosition;
   vec3 point=position;
   bool side=sidePane>.5;
   float glass=side?97.937:-34.063;
   float coord=side?eye.x:eye.z;
   bool reverse=coord>glass;
   float reach=glass-coord;
   float depth=(side?point.x:point.z)-glass;
   // Two smaller inspection openings are on the service side.
   // Turn the whole section about its centre, including the ends.
   if(reverse){
    if(side)point.xz=vec2(97.937+98.098,-44.)-point.xz;
    else point.xz=vec2(216.222222,-34.063-33.902)-point.xz;
    reach=coord-(side?98.098:-33.902);
   }
   float t=max(.001,reach)/(max(.001,reach)+depth);
   float w=t+(reverse?.01:.021)*(1.-t);
   vec3 transformed=mix(eye,point,w);
   vec3 hit=mix(eye,point,t);
   float u=side?(hit.z+22.)/12.:(108.111111-hit.x)/10.111111;
   float v=(hit.y-(${(y+2.412).toFixed(4)}))/.969;
   if(reverse){
    u*=side?2.:7./3.;
    v*=.969/.653;
   }
   float a=w/t;
   aperture=vec4(a*u,a*v,reach<=.001?-a:a,w);
   vMapUv*=w;
  `);
  s.fragmentShader=decl+s.fragmentShader.replace('#include <map_fragment>',`
   if(max(abs(aperture.x),abs(aperture.y))>aperture.z) discard;
   diffuseColor*=texture2D(map,vMapUv/aperture.w);
  `);
 };
}

// Position uses world coordinates in the static deck band. One camera
// can see both faces at the elbow so both must clip independently.
function viewingGlass(parent,base,t,build){
 const dst=bucket(),pane=[];
 function window(x,z,side,w){
  const start=dst.p.length/3;
  const loc=side?(u,y,d)=>[x+d,base+y,z+u]:(u,y,d)=>[x-u,base+y,z+d];
  const n=side?[-1,0,0]:[0,0,-1];
  build(dst,loc,n,w,side);
  for(let i=start;i<dst.p.length/3;i++)pane.push(+side);
 }
 window(97.937,-22,true,24);
 window(108+1/9,-34.063,false,20+2/9);
 const g=finishBucket(dst);
 g.setAttribute('sidePane',new T.Float32BufferAttribute(pane,1));
 // Cull on the physical faces of the case, not the virtual depth.
 g.boundingBox=new T.Box3(new T.Vector3(97.93,base+1.44,-34.07),new T.Vector3(118.23,base+3.39,-9.99));
 g.boundingBox.getBoundingSphere(g.boundingSphere);
 const mat=new T.MeshBasicMaterial({map:t,toneMapped:false,alphaTest:.2,alphaToCoverage:true,fog:false});
 glassSection(mat,base);
 const m=new T.Mesh(g,mat);
 m.userData={noCollide:true,renderOnly:true};m.name='Marine water section';parent.add(m);
}

function illustrators(c){
 const pen=(colour,w,pts)=>{
  c.beginPath();c.moveTo(...pts[0]);
  for(const p of pts.slice(1)){
   if(p.length===2)c.lineTo(...p);
   else if(p.length===4)c.quadraticCurveTo(...p);
   else c.bezierCurveTo(...p);
  }
  if(colour){c.closePath();c.fillStyle=paint[colour];c.fill()}
  if(w){c.lineWidth=w;c.strokeStyle=paint.ink;c.stroke()}
 };
 const ink=(colour,w,...pts)=>pen(colour,w,pts);
 const dot=(x,y,r,p)=>{
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=paint[p];c.fill();
 };
 return {ink,dot};
}

// A long-finned fish seen from the gallery. The second row of the
// sheet separates its near fin and the little shoals below the inlet.
function carp(c){
 const {ink,dot}=illustrators(c);
 c.save();c.translate(8,266);
 // Tail, high dorsal, and fins on the far side.
 ink('sand',2.1,[116,104],[48,96,55,72,5,42],[44,85,3,94,40,108],[22,110,26,142,6,155],[86,152,68,121,117,120]);
 ink('chalk',1.6,[98,104],[51,103,64,90,22,63],[55,99,24,99,78,111]);
 ink('clay',0,[110,115],[65,125,84,136,19,151],[48,131,74,120,110,115]);
 ink('clay',1.95,[139,91],[163,70,193,69,210,58],[240,36,251,49,278,12],[267,38,285,41,293,68]);
 ink('ochre',1.8,[185,142],[198,152,188,168,138,194],[166,192,199,185,225,160],[231,148]);
 ink('clay',2,[277,158],[288,179,264,204,250,214],[314,201,331,174,327,157]);
 // Shoulder, silver belly and two amber saddles.
 ink('chalk',2.4,[82,104],[128,88,212,50,271,56],[364,62,381,83,422,118],
  [416,120,426,130,407,132],[388,151,342,173,282,166],[171,159,138,121,83,121],
  [75,114,77,111,82,104]);
 c.save();c.clip();
 ink('mint',0,[74,116],[135,103,177,144,294,140],[365,138,380,120,422,126],[420,174],[94,174]);
 ink('ochre',0,[63,111],[94,117,119,105,143,99],[180,87,179,111,222,105],[269,101,241,75,270,49],[51,60]);
 ink('cedar',0,[63,104],[125,89,184,87,211,81],[224,76,234,57,238,37],[53,47]);
 ink('cedar',0,[260,28],[294,44,273,90,332,93],[347,103,351,79,380,84],[362,35]);
 ink('ochre',0,[366,62],[369,91,390,105,424,121],[441,61]);
 ink('ocean',0,[256,106],[269,78,294,91,300,104],[289,97,277,117,272,114],[266,116,266,112,256,106]);
 for(let j=0;j<3;j++)for(let i=0;i<6-j;i++){
  const x=160+i*15+j%2*7,y=79+j*10;
  ink(null,1.18,[x,y],[x-1,y+9,x+13,y+4]);
 }
 ink('paper',0,[164,93],[208,76,262,65,324,74],[245,77,231,85,164,93]);
 c.restore();
 // Gill return and short barbels. Copy the far fin in foreshortening only.
 ink(null,2.1,[343,107],[327,127,352,142,370,144]);
 ink(null,1.1,[356,92],[319,114,326,135,345,142]);
 ink(null,2.4,[409,126],[426,129,420,144,433,141]);
 ink(null,1.7,[411,130],[415,137,398,149,406,157]);
 ink(null,1.5,[398,121],[403,118,408,122,418,121]);
 ink('sand',2,[312,131],[303,153,268,196,198,190],[241,180,249,141,272,135],[294,126,312,131]);
 ink('ochre',0,[280,139],[260,163,256,173,224,185],[289,167,296,136]);
 ink(null,1.1,[302,135],[275,148,278,168,232,185]);
 for(const [r,t] of [[12,'ink'],[10,'ochre'],[6.7,'ink']])dot(383,110,r,t);
 dot(380,106,2.5,'paper'); dot(400,113,1.1,'ink');
 c.restore();
}

// Tall pennant fins, dark mask and vertical bars. This silhouette
// reads side-on from the far bend where the smaller fry disappear.
function pennant(c){
 const {ink,dot}=illustrators(c);
 c.save();c.translate(465,265);
 ink('mint',2,[96,105],[48,97,31,66,8,69],[17,93,37,119,4,153],[32,156,68,125,95,125]);
 ink('teal',0,[31,143],[79,121],[83,110],[48,118]);
 ink('paper',2.2,[65,117],[114,94,118,18,191,3],[173,35,160,38,194,59],
  [226,75,210,80,250,104],[236,107,240,111,245,114],
  [229,123,222,145,192,152],[155,171,171,195,174,220],[144,209,125,151,103,141],[90,127,65,128]);
 c.save();c.clip();
 ink('mint',0,[50,119],[124,130,197,148,248,102],[261,174],[169,229],[90,168]);
 ink('ochre',0,[76,113],[111,105,121,37,294,86],[174,-31],[93,0]);
 ink('ocean',0,[87,83],[117,104,88,152,143,193],[106,120,142,59,209,-16],[61,9]);
 ink('ocean',0,[156,36],[193,115,113,119,186,226],[148,140,245,83,165,24]);
 ink('ink',0,[191,55],[203,86,187,101,230,136],[236,132,239,122,247,124],[202,90,239,57,212,44]);
 c.restore();
 ink(null,2,[188,116],[186,132,200,139,208,139]);
 ink('ochre',1.7,[177,116],[147,113,143,121,117,129],[139,132,153,144,177,124]);
 for(const [r,t] of [[9,'key'],[7.4,'ochre'],[4.8,'ink']])dot(210,98,r,t);
 dot(212,95,2,'paper');
 ink(null,1.6,[182,146],[164,159,173,192,132,230]);
 ink(null,1.6,[189,142],[182,163,178,201,155,228]);
 c.restore();
}

function shoal(c){
 const {ink,dot}=illustrators(c);
 c.save();c.translate(740,271);
 ink('mint',2,[3,3],[59,28],[69,29],[183,-6,223,15,244,44],[151,97,69,49],[40,49],[7,69],[24,39]);
 ink('teal',0,[11,7],[56,26,154,24,235,40],[117,8,76,40,11,7]);
 ink('ink',0,[39,33],[146,45,165,27,193,37],[141,33,154,52,39,37]);
 ink('chalk',0,[116,27],[145,15,173,13,211,27],[161,20,144,31,116,27]);
 dot(217,37,6,'key');dot(219,35,1.8,'opal');
 c.restore();
}

// Wingtips sweep apart in perspective. The edge next to the viewer
// shows the pale underside, while the far wing stays in dark blue.
function ray(c){
 const {ink,dot}=illustrators(c);
 c.save();c.translate(1000,266);
 ink(null,3.6,[256,107],[125,163,97,33,7,92]);
 ink(null,1.4,[214,119],[120,149,72,57,29,80]);
 ink('ocean',2.5,[215,110],[289,58,337,73,398,13],[439,8,438,50,448,60],[466,64,494,64,512,84],
  [502,135,448,116,398,191],[375,220,305,230,299,212],[286,176,239,131,215,110]);
 c.save();c.clip();
 ink('sky',0,[208,124],[284,78,365,65,433,11],[431,99,320,58,283,150]);
 ink('teal',0,[231,107],[326,42,341,67,396,7],[425,9,445,33,447,53],[387,28,330,86,231,107]);
 ink('mint',0,[211,118],[311,145,356,57,506,85],[430,92,407,111,396,178],[300,273]);
 ink('paper',0,[208,132],[322,134,394,86,492,106],[403,129,379,211,341,218],[368,164,336,171,318,169]);
 ink('ocean',0,[331,250],[380,197,376,132,429,102],[460,81,493,104,526,75],[555,168]);
 ink('teal',0,[499,103],[393,123,418,218,365,200],[465,213]);
 for(const [x,y] of [[261,106],[290,95],[330,89],[341,76],[355,99],[371,84],[385,61],[401,71],[416,39],
   [409,89],[453,84],[423,135],[400,154],[392,173],[433,121],[449,116]]){
  dot(x,y,3.3,'frost');
 }
 ink(null,1.6,[308,135],[367,97,405,97,426,102]);
 for(let i=0;i<4;i++)ink(null,1.35,[356+i*8,143-i*5],[361+i*8,135-i*5,378+i*8,128-i*5]);
 c.restore();
 ink('teal',2,[450,69],[458,49,478,59,479,71]);
 dot(467,65,6.5,'ink');dot(469,63,2.6,'chalk');
 c.restore();
}

// Back-lit leaf fans, with the tallest blades bending in the flow.
// The same stems are also used small and cool, on the far bank.
function foliage(c,x,y,scale,lit){
 const {ink}=illustrators(c);
 c.save();c.translate(x,y);c.scale(scale,Math.abs(scale));
 for(const [u,v,a,w,t] of [[3,176,-65,22,'pine'],[91,144,63,18,'leaf'],
  [-77,122,13,25,'teal'],[-106,91,-28,16,'pine'],[71,103,10,17,'leaf'],
  [44,184,3,14,'leaf'],[-21,91,-58,12,'pine'],[93,57,-23,18,'teal']]){
  const h=v*.43;
  ink(lit?t:'ocean',lit?1.55:0,[0,16],[a-w,-h,u-a-w,-v*.76,u,-v],[u-a+w,-v*.74,a+w,-h,0,16]);
  if(lit)ink('ink',0,[0,16],[a-1,-h,u-a-3,-v*.75,u,-v],[u-a-6,-v*.7,a+w,-h,0,16]);
 }
 c.restore();
}
function stones(c,x,y,s){
 const {ink}=illustrators(c);
 c.save();c.translate(x,y);c.scale(s,Math.abs(s));
 ink('ocean',1.6,[-99,0],[-87,-31],[-59,-46],[-27,-35],[11,-97],[49,-94],[63,-71],[75,-70],[94,-49],[92,-16],[137,-5],[139,21],[-93,12]);
 ink('teal',0,[-26,-33],[12,-94],[48,-92],[23,-78],[19,-63],[-12,-38]);
 ink('sky',0,[-60,-44],[-31,-33],[-78,-23],[-86,-29]);
 ink('ink',0,[-25,-35],[-5,-32],[14,-6],[77,-32],[75,-24],[132,-7],[139,21],[-90,8]);
 ink(null,1.2,[51,-86],[46,-72],[31,-67],[18,-39]);
 c.restore();
}

function marl(c){
 const {ink}=illustrators(c);
 c.save();c.beginPath();c.rect(0,0,2048,256);c.clip();
 c.fillStyle=paint.pine;c.fillRect(0,0,2048,256);
 // The high waterline. Two bright, broken strata and a quiet lower shelf.
 c.fillStyle=paint.teal;c.fillRect(0,0,2048,71);
 c.fillStyle=paint.frost;c.fillRect(0,0,2048,28);
 for(const [x,w,h] of [[-35,255,18],[300,110,24],[408,195,33],[842,375,11],[1462,293,35],[1790,240,25]]){
  ink('mint',0,[x,19],[x+w*.8,27],[x+w,19+h*.5],[x+w*.61,18+h],[x+w*.57,32],[x+35,30]);
  ink('teal',0,[x,22],[x+w*.43,18],[x+w,25],[x+w*.69,25],[x+w*.23,21]);
 }
 ink('ocean',0,[0,157],[232,124,275,186,553,183],[880,197,1202,113,1339,175],
   [1572,178,1900,225,2048,160],[2048,256],[0,256]);
 for(const [x,s]of [[88,-.55],[169,.41],[271,.52],[731,-.55],[790,-.38],[882,.476],[1256,.32],[1564,.76],[1735,.33],[1940,-.51]])
  foliage(c,x,208,s,false);
 ink('ink',0,[0,208],[144,203,210,229,420,217],[766,202,893,189,1090,205],[1261,201,1513,233,1644,189],[1872,232,1956,212,2048,201],[2048,256],[0,256]);
 for(const [x,y,s] of [[246,204,.57],[590,218,-.44],[810,218,.72],[1360,227,.38],[1730,210,-.59],[1856,225,.31]])stones(c,x,y,s);
 c.restore();
}

function lakeSheet(canvas){
 canvas.width=4096;canvas.height=1024;
 const c=canvas.getContext('2d');
 c.scale(2,2);c.lineJoin=c.lineCap='round';
 marl(c);carp(c);pennant(c);shoal(c);ray(c);
 foliage(c,1654,474,1.04,true);stones(c,1895,469,1);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 return t;
}

// Coordinates along a face, height above the gallery deck and relief
// behind the glass. All layers use the same mesh and the same page.
const plates={
 carp:[1,261,446,237],pennant:[459,261,269,243],fry:[737,263,251,92],
 ray:[996,261,528,239],fan:[1528,270,241,226],rock:[1786,344,254,164],
 bank:[6,2,2036,251],tide:[6,4,2036,43],bed:[6,229,2036,24],end:[9,2,15,251]
};
function lakeLayer(dst,loc,n,key,x,h,d,w,height,angle=0,sweep=0,bow=0){
 const [l,t,a,b]=plates[key],cs=Math.cos(angle),sn=Math.sin(angle);
 const nx=bow?8:1,ny=bow?4:1;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny,p=dst.p.length/3;
  const dx=(u-.5)*Math.abs(w),dy=(v-.5)*height;
  // A shallow crown catches the pennants in profile. A deeper bow
  // folds over itself at the grazing angle down the gallery.
  const z=sweep*dx*.29+bow*(1-.208*Math.sin(u*Math.PI)*Math.sin(v*Math.PI));
  dst.p.push(...loc(x+dx*cs-dy*sn,h+dx*sn+dy*cs,d+z));dst.n.push(...n);
  dst.uv.push((l+a*(w<0?1-u:u))/2048,1-(t+b*(1-v))/512);
  if(i&&j)dst.ix.push(p-nx-2,p-nx-1,p,p-nx-2,p,p-1);
 }
}

// The inlet side has the carp at the first clear pane, then a quiet
// break in the reeds, then a family of tall fish by the filters.
// At the elbow, look into the other arm to see the lifted wing.
function schools(dst,point,n,w,side){
 const d=1.77,r=.5*w;
 const place=(...args)=>lakeLayer(dst,point,n,...args);
 place('bank',0,2.56,d,side?w:-w,2.82);
 for(const s of [-1,1]){
  const edge=(u,y)=>point(s*r,y,d*.5-s*u);
  lakeLayer(dst,edge,n,'end',0,2.56,0,d,2.82);
  const ledge=(u,v)=>point(u,2.56+s*1.41,d*.5-s*v);
  lakeLayer(dst,ledge,n,s>0?'tide':'bed',0,0,0,w,d);
 }
 const group=side?[
  ['ray',-10.303,2.307,.489,2.816,1.292,-.134,-.255,.137],
  ['pennant',-7.03,2.53,.701,-.71,.748,.17,.22,.083],
  ['pennant',-6.45,2.31,.614,-.459,.487,-.1,-.067,.061],
  ['carp',-1.032,2.351,.264,2.082,1.085,.104,-.193,.185],
  ['pennant',3.681,2.81,.731,.53,.576,.223,-.27,.167],
  ['pennant',6.701,2.387,.293,-1.244,1.287,-.223,.348,.137],
  ['pennant',9.213,2.626,.725,-.653,.76,.138,.114,.21],
  ['pennant',8.713,2.162,.32,-.464,.519,-.32,-.07,.124]
 ]:[
  ['carp',-8.18,2.162,.46,-1.681,.851,-.061,-.198,.22],
  ['pennant',-4.85,2.519,.709,.918,1.058,.11,-.196,.167],
  ['pennant',-3.973,2.119,.391,.621,.687,.21,.155,.102],
  ['ray',2.329,2.383,.341,-2.542,1.26,-.128,.123,.17],
  ['carp',7.693,2.732,.883,1.333,.595,.196,.102,.16]
 ];
 for(const fish of group)place(...fish);
 const banks=side?[
  [-11.5,1.18,.86],[-8.6,.54,-.83],[-7.77,.949,.47],[-4.24,.469,1.392],
  [-3.797,.98,-.761],[-.177,.639,-.75],[2.19,1.155,1.234],[5.718,.772,-.932],
  [6.31,.988,.47],[10.395,1.092,.94],[11.086,.53,-1.243]
 ]:[
  [-9.288,.712,-1.226],[-6.258,.812,.82],[-5.43,.558,-.632],[-1.214,1.212,.817],
  [.349,.433,-.731],[3.779,.657,1.511],[4.449,.97,.876],[8.974,.338,-.887]
 ];
 for(const [x,z,h] of banks){
  const size=Math.abs(h),stem=1.22+size*.51;
  place('fan',x,stem,z,h,size*1.22,Math.sin(x)*.16,.18);
  if(size>.8)place('rock',x-.144,1.42,z-.155,h*1.24,size*.62,-.04,-.14);
 }
 // The leading pair breaks away at a different pitch from the school.
 const shoals=side?[[-5.82,2.7,1],[2.37,2.34,-1],[9.866,2.682,1]]:
  [[-2.639,2.617,-1],[4.764,2.375,1]];
 for(const [x,h,s] of shoals)for(let i=0;i<11;i++){
  const f=i*2.59+x*1.27,k=.227+.216*(.5+.5*Math.cos(f*1.826));
  place('fry',x+s*(.271*i-1.24),h+.24*Math.sin(f)+.072*Math.sin(x-i),1.081+.366*Math.cos(f),
    s*k,.321*k,.211*Math.cos(f*.49),.34*Math.cos(f));
 }
}

export function wetSection(parent,base,canvas){
 viewingGlass(parent,base,lakeSheet(canvas),schools);
}
