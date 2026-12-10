// Surface samples for the ship's four approved interior finishes. Each tile is used on
// the fitted part's own mesh. No screen is drawn over a native display or control.
import * as T from 'three';
import {equipmentNames,drawEquipmentTile} from './ship-fixture-swatches.js';
export const fixtureLooks=['White Refit','Ocean Liner','Flight Test','Observatory'];
const rows=['face','top','cushion','back','bed','tread','under','metal','dark','lamp','label','linen'];
const P=[
 {face:'#e8e9dd',inner:'#d2d7cf',edge:'#a3ada5',metal:'#b2b6a6',dark:'#536467',lit:'#e8d1a4',cloth:'#81938f',thread:'#bac1ae',top:'#dedfd4',wood:false},
 {face:'#ede2c8',inner:'#c8b89a',edge:'#6f5745',metal:'#bb9764',dark:'#283e40',lit:'#f3dba6',cloth:'#a56a50',thread:'#dfb68e',top:'#926448',wood:true},
 {face:'#89999b',inner:'#687b80',edge:'#36484d',metal:'#bbc4bc',dark:'#30454c',lit:'#edaa65',cloth:'#627a7c',thread:'#aac2ba',top:'#b5c1bd',wood:false},
 {face:'#dce5e3',inner:'#b7cbd0',edge:'#657e8d',metal:'#9baeba',dark:'#364e65',lit:'#b8deea',cloth:'#7893a1',thread:'#c3d4d6',top:'#cbd7d8',wood:false}
];
const S=192,G=4,H=rows.length+Math.ceil(equipmentNames.length/4);
export function fixtureAtlas(canvas){
 canvas.width=4*S;canvas.height=H*S;const c=canvas.getContext('2d');
 for(let row=0;row<rows.length;row++)for(let col=0;col<P.length;col++){
  const p=P[col],role=rows[row];c.save();c.translate(S*col,S*row);c.beginPath();c.rect(0,0,S,S);c.clip();
  const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  const line=(x,y,X,Y,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
  const rr=(x,y,w,h,r,color,width=0)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}else{c.fillStyle=color;c.fill();}};
  const grad=(a,b)=>{const g=c.createLinearGradient(0,0,S*.35,S);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
  rect(0,0,S,S,grad(p.face,p.inner));
  if(role==='face'){
   rr(7,8,178,176,8,p.edge);rr(8,9,176,173,7,grad(p.face,p.inner));line(13,61,179,61,p.edge,2);line(13,64,179,64,'rgba(255,255,245,.45)');
   rr(114,21,54,16,3,p.dark);rect(122,26,34,3,p.metal);rect(157,26,5,3,p.lit);
   rr(62,73,68,6,2,p.edge);rect(66,73,60,2,p.metal);
   for(let j=0;j<6;j++){rr(21+j*8,148,4,18,2,p.edge);rect(22+j*8,149,1,12,'rgba(255,255,240,.3)');}
   for(const x of [15,177])for(const y of [15,175]){rr(x-2,y-2,4,4,2,p.metal);line(x-1,y+1,x+1,y-1,p.edge);}
  }else if(role==='top'){
   rect(0,0,S,S,grad(p.top,p.inner));if(p.wood){for(let i=0;i<55;i++){c.beginPath();c.moveTo(0,i*3.7);c.bezierCurveTo(50,i*3.7+2.5*Math.sin(i),120,i*3.7-3,S,i*3.7+1);c.strokeStyle=i%3?'rgba(74,43,32,.20)':'rgba(248,204,146,.25)';c.lineWidth=.8;c.stroke();}}
   else for(let j=0;j<110;j++){const x=(j*179)%183,y=(j*37)%183;rect(x,y,1,1,'rgba(48,60,61,.10)');}
   rr(7,7,178,178,4,p.edge,1.2);rr(9,9,174,174,3,'rgba(255,250,232,.5)',1);
  }else if(['cushion','back','bed'].includes(role)){
   const base=role==='bed'?(col===0?'#d6d9cb':p.face):p.cloth;rect(0,0,S,S,grad(base,role==='bed'?p.inner:p.cloth));
   for(let j=0;j<S;j+=3){line(0,j,S,j,'rgba(255,255,240,.075)',1);line(j,0,j,S,'rgba(40,43,45,.075)');}
   rr(9,9,174,174,16,'rgba(35,41,39,.48)',3);c.setLineDash([3,3]);rr(12,12,168,168,14,role==='bed'?p.edge:p.thread,1.6);c.setLineDash([]);
   if(role==='back')for(let j=0;j<4;j++){const y=40+j*29;line(30,y,162,y,'rgba(35,42,39,.35)',2);line(31,y+2,161,y+2,'rgba(255,248,213,.24)');}
   if(role==='bed'){rect(9,129,174,32,p.cloth);line(10,132,182,132,p.thread,2);line(10,156,182,156,p.thread,2);}
  }else if(role==='tread'){
   rect(0,0,S,S,grad(p.top,p.inner));for(let i=0;i<16;i++){const x=i*12;line(x,9,x,183,'rgba(87,80,64,.16)',1);}
   rect(0,0,S,14,p.dark);rect(0,3,S,4,p.metal);rect(0,9,S,2,p.lit);
   for(const y of [20,24,28])line(3,y,189,y,'rgba(45,51,49,.52)',1.6);
  }else if(role==='under'){
   rect(0,0,S,S,grad(p.inner,p.edge));rect(0,0,S,6,p.edge);rect(0,7,S,2,p.metal);
  }else if(role==='dark'||role==='lamp'||role==='label'||role==='linen'){
   if(role==='linen'){
    rect(0,0,S,S,grad(p.face,p.inner));for(let i=0;i<S;i+=3){line(1,i,191,i,'rgba(61,63,49,.07)');line(i,0,i,S,'rgba(255,250,235,.19)');}
    rect(10,0,4,S,p.thread);rect(18,0,2,S,p.edge);
   }else{
    rect(0,0,S,S,role==='lamp'?grad('#fff8dc',p.lit):grad(p.dark,p.edge));
    if(role==='label'){rect(9,11,174,170,p.dark);rect(18,18,55,10,p.lit);for(let i=0;i<5;i++)rect(18,49+i*19,64+(i*19)%76,3,p.metal);for(let i=0;i<8;i++)rect(20+i*18,157,12,6,i<5?p.lit:p.edge);}
   }
  }else{
   rect(0,0,S,S,grad(p.metal,p.edge));for(let j=0;j<S;j+=3)line(0,j,S,j,'rgba(255,255,244,.1)',.6);
  }
  c.restore();
 }
 for(const [i,name] of equipmentNames.entries()){c.save();c.translate((i%4)*S,(rows.length+Math.floor(i/4))*S);c.beginPath();c.rect(0,0,S,S);c.clip();drawEquipmentTile(c,S,name);c.restore();}
 const tex=new T.CanvasTexture(canvas);tex.name='Ship native fitted furniture finish atlas';tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function fixtureUV(look,tile,u,v){const i=equipmentNames.indexOf(tile),col=i>=0?i%4:fixtureLooks.indexOf(look),row=i>=0?rows.length+Math.floor(i/4):rows.indexOf(tile),s=(S-2*G)/S;
 return [(Math.max(0,col)+G/S+s*Math.min(1,Math.max(0,u)))/4,1-(Math.max(0,row)+G/S+s*(1-Math.min(1,Math.max(0,v))))/H];}
export function fixtureMaterial(canvasFactory){
 const canvas=canvasFactory?.()||(typeof document==='undefined'?null:document.createElement('canvas'));
 return new T.MeshStandardMaterial({name:'Ship_fitted_furniture_and_stairs',map:canvas?fixtureAtlas(canvas):null,color:0xffffff,roughness:.68,metalness:.13});
}
