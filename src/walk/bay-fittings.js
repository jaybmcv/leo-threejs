import {deckTransfer,stencil,sweep,tread,cover} from './deck-transfer.js';
import {castSheet} from './cast-sheet.js';
import {roomKeys} from './light-sources.js';
import {gantries,outlets} from './light-sources.js';
import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {albumKit} from './album-kit.js';

// One set of printing plates for all four loading aprons. The first two
// rows use the same pitch as the moving tape on the bridge.
function transfers(compact){
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=compact?1024:2048;
 const g=sheet.getContext('2d'),scale=sheet.width/2048;
 g.scale(scale,scale);
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const text=(s,x,y,h,c,f=fonts.title)=>{
  g.font='800 '+h+'px '+f+', sans-serif';g.fillStyle=c;g.fillText(s,x,y);
 };
 const polygon=(c,...points)=>{
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  g.closePath();g.fillStyle=c;g.fill();
 };
 rect(0,0,2048,2048,'#fff');
 for(let i=0;i<4;i++){
  const x=(i%2)*1024,y=Math.floor(i/2)*488;
  g.save();g.translate(x,y);
  rect(0,0,1016,480,p.key);
  rect(23,24,407,432,i<2?p.teal:p.ochre);
  text('0'+(i+1),44,338,293,p.key);
  text('PAD   /   0'+(i+1),474,79,47,p.paper,fonts.label);
  for(let j=0;j<11;j++)rect(474+40*j,99,24,27,j<4?p.teal:p.shade);
  // Shuttle plan. A notched nose, two cradles and a split rear thruster.
  polygon(p.paper,[502,258],[547,206],[619,206],[676,157],[727,157],[715,206],[857,206],[932,246],[932,270],[857,310],[715,310],[727,359],[676,359],[619,310],[547,310]);
  polygon(p.ocean,[821,222],[852,222],[905,249],[905,265],[852,294],[821,294]);
  for(const h of [192,286])rect(526,h,112,42,p.sky);
  for(let j=0;j<6;j++)rect(630+j*29,244,18,24,p.key);
  text(i<2?'PORT':'STARBOARD',472,434,53,p.paper);
  g.restore();
 }
 for(let i=0;i<4;i++){
  const x=(i%2)*1024,y=984+Math.floor(i/2)*464;
  g.save();g.translate(x,y);
  rect(0,0,1014,454,p.ocean);rect(11,11,992,432,p.key);
  text('TRANSFER',46,86,58,p.frost);
  text('0'+(i+1),54,372,286,p.paper);
  rect(446,40,4,370,p.sky);
  text('PRE-FLIGHT',488,102,62,p.paper);
  for(const [k,label] of ['HATCH','CRADLE','UMBILICAL'].entries()){
   rect(492,145+86*k,46,46,p.teal);
   g.beginPath();g.moveTo(499,167+86*k);g.lineTo(511,180+86*k);g.lineTo(530,155+86*k);
   g.strokeStyle=p.key;g.lineWidth=7;g.stroke();
   text(label,565,185+k*86,49,p.paper,fonts.label);
  }
  g.translate(163,301);g.rotate(-.092);
  rect(0,0,245,105,p.ochre);rect(66,-9,92,21,p.porcelain);
  text('S'+(1+i%2)+' / '+['JM','V','RL','K'][i],22,75,42,p.key,fonts.label);
  g.restore();
 }
 rect(0,1920,1820,111,p.key);
 text('TRANSFER    /    KEEP CLEAR',34,2003,86,p.paper,fonts.label);
 for(let i=0;i<7;i++){
  const x=1377+i*56;polygon(p.ochre,[x,2018],[x+30,2018],[x+58,1933],[x+28,1933]);
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}

export function bayFittings(layout){
 const room=layout.rooms.find(r=>r.id==='d02-hangar-9');
 const {box,pipe,label,finish,add}=albumKit(room.y,transfers(globalThis.LEO_WALK_PHONE));
 const x=room.x;
 // Keep the amber floor codes and clear handling strip visible through
 // the throw. The gantry flanges, feed reel, treads and docked fuselage
 // share one azimuth. Cast each end of the rail on its own pad.
 const cast=castSheet(roomKeys.bay,{add});
 for(const s of [-1,1]){
  for(const dx of gantries){
   // The high beam has an open web between two flanges.
   for(const edge of [-.44,.44])cast.top(x+dx+edge,s*17.8,.165,34.4,6.33);
   for(const z of outlets)cast.top(x+dx,z*s,.92,.22,6.33);
   cast.block(x+dx,s*13.56,1.5,.94,6.46,4.39);
  }
  cast.top(x,s*13.71,60,.36,4.82);
  for(const dx of [-17,17]){
   const a=x+dx;
   cast.oval(a+4.7,s*12.8,.69,.74,4.07);
   cast.block(a+4.7,s*13.71,1.49,1.49,4.38,3.67);
   cast.block(a-3.9,s*9.85,.59,5.51,5.52,2.79);
   for(let j=0;j<8;j++)cast.block(a-6,s*(15.7+.4*j),2.99,.385,.1875*(j+1));
   cast.block(a-.41,s*18.31,3.25,.138,1.39);
   cast.oval(a,s*22,10.62,4.3,2.26);
   cast.block(a-1.98,s*22,6.23,12.65,2.27,1.31);
  }
 }
 const angle=(axis,v)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis),v);
 const half=Math.PI/2;
 // The liner fitter cuts the old handling beams out of the double-height
 // void. These flanged beams cross the void below its new ceiling.
 for(const dx of gantries){
  const a=x+dx;
  box(a,6.69,0,.85,.84,69,'ocean',.105,true);
  box(a,6.33,0,1.08,.23,69.3,'key',.048,true);
  box(a,6.54,0,.92,.14,69,'sky');
  for(const s of [-1,1]){
   for(const z of outlets){
    box(a,6.19,s*z,1.28,.28,1.12,'sky',.066,true);
    box(a,6.02,s*z,.94,.115,.72,'chalk',.024);
   }
   // Knee brace and bolted shoe above the perimeter service track.
   const q=angle([1,0,0],s*.54);
   box(a,5.68,s*11.9,.66,.63,4.13,'paper',.064,true,q);
   box(a,5.33,s*11.9,.41,.12,4.03,'shade',0,false,q);
   box(a,5.46,s*13.56,1.5,2.39,.94,'ocean',.132,true);
   box(a-.79,5.34,s*13.56,.132,1.04,.57,'sky',.039);
  }
 }
 for(const side of [-1,1]){
  // Longitudinal rails, insulated feeds and clamps at each cross member.
  box(x,4.82,side*13.71,60,.71,1.16,'key',.067,true);
  box(x,4.92,side*13.095,60,.33,.12,'sky');
  for(const dz of [0,.47])pipe([x-30,5.92,side*(8.28+dz)],[x+30,5.92,side*(8.28+dz)],.123,dz?'sky':'teal');
  for(const dx of gantries)box(x+dx,6.012,side*8.52,.41,.58,1.01,'paper',.045,true);
  for(const dx of [-17,17]){
   const a=x+dx,i=(side<0?0:2)+(dx<0?0:1);
   const panel=[i%2*1024,Math.floor(i/2)*488,1016,480];
   const check=[i%2*1024,984+Math.floor(i/2)*464,1014,454];
   // A suspended double-sided call board faces incoming walkers and
   // leaves over three metres clear under its lowest return.
   const u=a-3.9,v=side*9.85;
   box(u,6.84,v,.84,.53,6.16,'ocean',.086,true);
   for(const t of [-1,1]){
    box(u,5.77,v+t*2.31,.29,2.69,.256,'key',.041);
    box(u,5.36,v+t*2.31,.37,.5,.35,'sky',.034,true);
   }
   box(u,4.18,v,.56,2.69,5.55,'paper',.146,true);
   box(u,4.14,v,.63,2.49,5.34,'key',.05,true);
   for(const t of [-1,1])label(panel,u+t*.324,4.13,v,5.19,2.389,t*half);
   box(u,2.79,v,.42,.1,4.69,'teal',.023);
   // The real boarding stairs occupy a-7.5 through a-4.5. Keep all
   // signs flush to the plinth to the right of these steps.
   const yaw=side<0?0:Math.PI;
   box(a-.41,.778,side*18.31,3.25,1.28,.138,'ocean',.051,true);
   label(check,a-.41,.78,side*18.227,2.741,1.212,yaw);
   for(const t of [-1,1]){
    pipe([a-.41+t*1.533,.447,side*18.198],[a-.41+t*1.533,1.091,side*18.198],.047,'teal');
   }
   box(a+4.19,.741,side*18.285,4.61,.408,.061,'ink',0,true);
   label([0,1920,1820,111],a+4.19,.741,side*18.243,4.5,.294,yaw);
   for(let j=0;j<8;j++){
    const h=.1875*(j+1);
    box(a-6,h+.015,side*(15.7+.4*j),2.99,.023,.385,'sky',0,true);
    box(a-6,h+.029,side*(15.555+.4*j),2.94,.011,.068,j===0||j===7?'ochre':'key');
   }
   // Feed reel above the platform, with a closed service loop. No
   // changes to the cabin, pressure boundary or animated doors.
   const b=a+4.7;
   box(b,4.336,side*13.71,2.83,.47,1.92,'sky',.11,true);
   box(b,3.967,side*13.71,1.49,.61,1.49,'paper',.083,true);
   for(const [d,r,c] of [[.79,.592,'ink'],[.88,.447,'ochre'],[.97,.256,'key']])
    pipe([b,4.07,side*13.71],[b,4.07,side*(13.71-d)],r,c);
   for(const sign of [-1,1]){
    pipe([b+sign*.565,3.74,side*13.71],[b+sign*.565,3.35,side*13.71],.082,'key');
   }
   pipe([b-.565,3.35,side*13.71],[b+.565,3.35,side*13.71],.081,'teal');
  }
 }
 const mesh=finish();
 deckTransfer(mesh,roomKeys.bay,patch=>{
  // Left tyre of the tug, curling off the centreline into 01.
  patch(156.86,-4.7,4.43,8.4,g=>{
   sweep(g,-3.27,3.75,5.18,4.96,6.19,p.sky,.068);
   sweep(g,-3.27,3.75,4.96,5.18,5.85,p.ocean,.022);
   sweep(g,-3.27,3.75,3.62,5.07,6.08,p.sky,.09);
   stencil(g,'01',-.724,-2.314,.81);
   stencil(g,'TOW',-.724,-1.79,.4);
  },103);
  patch(161.52,4.12,3.62,4.05,g=>{
   cover(g,2.416,1.41,'03   HV',1,p.orange);
   stencil(g,'ISOLATE',-.25,1.24,.38);
   tread(g,-1.5,2,3.91,.23,.057);
  });
  patch(170.86,-11.67,1.92,2.85,g=>{
   sweep(g,-.95,.07,1.61,5.63,6.89,p.teal,.067);
   stencil(g,'REEL',-.09,-.162,.27);stencil(g,'01',-.04,.41,.54);
  });
  patch(186.7,-4.19,3.38,5.52,g=>{
   g.save();g.rotate(Math.PI);
   stencil(g,'02',.31,-.24,1.13);stencil(g,'TOW',.32,.376,.46);
   g.fillStyle=p.ocean;g.fillRect(-1,-2.47,.083,4.79);
   g.translate(-1,.34);g.rotate(-.77);g.fillRect(-.053,-.03,1.12,.097);g.restore();
   tread(g,1.24,2.65,4.81,.31,.103);
  });
  patch(198,5,3.83,6.35,g=>{
   sweep(g,2.79,2.53,4.47,3.32,4.398,p.sky,.072);
   sweep(g,2.79,2.53,3.87,3.42,4.31,p.sky,.029);
   stencil(g,'04',.35,-1.945,.76);
  });
 });

 mesh.name='Transfer gantries and boarding ledgers';
 return mesh;
}
