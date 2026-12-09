import * as T from 'three';

// Printed flight plots. They are part of the desk artwork and are never used
// for controls. One sheet carries the wide, desktop and horizontal formats.
export const chartRects={
 wall:[0,0,3072,256],flight:[0,260,1534,508],signals:[1538,260,1534,508],
 keys:[0,776,800,246],badge:[814,776,512,246],wing:[1340,776,1360,246]
};
export function flightInstruments(factory){
 const c=factory?.()||document.createElement('canvas');c.width=3072;c.height=1024;
 const g=c.getContext('2d');
 const ink='#e2f1f0',sky='#8dd5ea',dim='#4e8199',gold='#edb973',grid='#224658';
 let seed=65;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const text=(s,x,y,size,color=ink,bold=500)=>{
  g.fillStyle=color;g.font=bold+' '+size+'px "Segoe UI",sans-serif';g.fillText(s,x,y);
 };
 const line=(x,y,X,Y,color=dim,l=1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=l;g.strokeStyle=color;g.stroke();};
 const disc=(x,y,r,color)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();};
 const ellipse=(x,y,a,b,t,color,l)=>{g.beginPath();g.ellipse(x,y,a,b,t,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=l;g.stroke();};
 function panel(name,paint){
  const [x,y,w,h]=chartRects[name];g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
  const shade=g.createLinearGradient(0,0,w*.22,h);shade.addColorStop(0,'#142e40');shade.addColorStop(1,'#071420');rect(0,0,w,h,shade);
  paint(w,h);g.restore();
 }
 function graph(x,y,w,h,mode){
  for(let i=0;i<=5;i++)line(x,y+i*h/5,x+w,y+i*h/5,grid);
  for(let i=0;i<=12;i++)line(x+w*i/12,y,x+w*i/12,y+h,grid);
  for(const k of [1,2]){
   let last;
   for(let i=0;i<112;i++){
    const t=i/112;
    const v=.53+.17*Math.sin(11*t+k+mode)+.106*Math.cos((k+mode+1)*6*t)+.06*rng();
    if(mode===1){if(i%3===k)rect(x+w*t,y+h*v,w*.009,h*(1-v),k===1?dim:sky);}
    else if(i)line(x+w*(i-1)/112,last,x+w*t,y+h*v,k===1?gold:sky,2.2);
    last=y+h*v;
   }
  }
 }
 function orbit(x,y,r){
  g.save();g.translate(x,y);g.scale(r,r);
  for(let i=0;i<290;i++)disc(2*rng()-1,.56*rng()-.28,.0008+.002*rng(),rng()>.9?ink:dim);
  for(const q of [.23,.52,.78,1]){
   ellipse(0,0,q,.145*q,-.135,q===.78?sky:dim,q===.78?.005:.0016);
   const t=q*11.2;disc(q*(.991*Math.cos(t)+.0195*Math.sin(t)),q*(-.135*Math.cos(t)+.144*Math.sin(t)),.009,q===.23?gold:ink);
  }
  ellipse(0,0,.21,.21,0,dim,.0016);ellipse(0,0,.055,.055,0,sky,.0016);
  line(-1.03,0,1.03,0,grid,.0016);line(0,-.24,0,.24,dim,.0016);
  for(let i=0;i<64;i++)line((i-32)/32,-.009,(i-32)/32,i%4?.008:.019,dim,.0016);
  disc(0,0,.015,gold);g.restore();
 }
 function mars(x,y,r){
  const a=g.createRadialGradient(x-r*.64,y-r*.4,0,x-r*.54,y-r*.49,1.54*r);
  for(const [t,s]of [[0,'#fbc595'],[.4,'#b96443'],[.6,'#85412f'],[.78,'#34282b'],[1,'#0a1827']])a.addColorStop(t,s);
  disc(x,y,r,a);g.save();g.clip();
  for(let i=0;i<950;i++){
   const u=r*(rng()*2-1),v=r*(rng()*2-1),w=r*(.005+rng()**5*.1);
   ellipse(x+u,y+v,w,w*.63,.28*Math.cos(u*.03),'rgba(252,196,137,.13)',1);
  }
  g.restore();ellipse(x,y,r*1.18,r*1.18,0,dim,1.7);line(x-r*1.4,y,x+r*1.4,y,'rgba(177,216,220,.38)',1);
  line(x,y-r*1.28,x,y+r*1.28,'rgba(177,216,220,.38)',1);
 }
 function stack(x,y,w,h){
  for(const [i,label] of ['TRAJECTORY','ATTITUDE','TELEMETRY'].entries()){
   const yy=y+i*h/3;
   text(label,x,yy,Math.min(18,h*.085),sky,600);rect(x,yy+11,w,5,grid);rect(x,yy+11,w*[.83,.69,.92][i],5,i===1?gold:ink);
  }
 }
 panel('wall',(w,h)=>{
  for(const x of [44,w-370]){graph(x,32,326,86,0);graph(x,139,326,86,1);}
  for(const x of [403,w-403]){line(x,16,x,h-16,dim,2);for(const q of [33,217])disc(x,q,4,ink);}
  text('L E O     /     2 0',458,87,33,ink,650);text('FLIGHT OPERATIONS',458,130,21,sky);rect(458,164,73,5,gold);
  orbit(1325,121,484);mars(2065,123,79);stack(2306,63,271,177);
  for(let i=0;i<=144;i++)line(785+7.46*i,229,785+7.46*i,i%12===0?211:224,dim,2);
 });
 for(const name of ['flight','signals'])panel(name,(w,h)=>{
  text(name==='flight'?'ORBITAL SURVEY':'SIGNAL ANALYSIS',53,65,27,ink,600);text('L E O     /     F L I G H T',1193,65,21,sky,600);
  line(50,93,w-50,93,dim,2);
  if(name==='flight')orbit(543,275,463);else{graph(65,129,921,175,0);graph(65,325,921,105,1);}
  stack(1110,178,333,280);line(53,454,w-53,454,dim,1);
  for(let i=0;i<24;i++)rect(55+i*38,476,18,4,i%5?dim:gold);
 });
 panel('keys',()=>{
  graph(25,29,282,114,1);
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
   const x=356+53*j,y=26+i*42;rect(x,y,46,33,i===2&&j===4?'#775533':grid);
   rect(x+6,y+8,21,3,i===2&&j===4?gold:sky);
  }
  for(let j=0;j<5;j++)rect(26+58*j,177,47,22,j===3?gold:dim);
 });
 panel('badge',()=>{text('L E O',123,131,85,ink,650);text('F L I G H T     C R E W',108,188,27,gold,600);});
 panel('wing',()=>{text('L E O      /      F L I G H T',66,149,61,ink,600);line(940,122,1289,122,gold,6);});
 const map=new T.CanvasTexture(c);map.name='Command / printed flight plots';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
