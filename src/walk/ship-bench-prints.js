import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';
import {workshops} from './ship-bench-fittings.js';

const plate={
 parts:['Bearing assembly','ROLLER BEARING','B–14',14,'#8cd3c4'],
 turbine:['Impeller balance','FAN ROTOR','F–17',17,'#85c8d8'],
 shuttleWheel:['Landing gear','WHEEL HUB','W–10',10,'#ffbe79']
};
function section(g,w,h,key){
 const {word,path,oval,rect}=artwork(g),[name,tag,code,n,tint]=plate[key];
 const paper='#f9ead1',sub='#a3b4b7',base='#112935';
 rect(0,0,w,h,base);
 for(let x=14;x<w;x+=18)for(let y=12;y<h;y+=18)rect(x,y,1.5,1.5,'#41616a');
 word('LEO    /    COMPONENT SERVICE',32,49,tint,19,'mono');
 word(name,31,112,paper,53,'sans','600','left',448);
 rect(32,139,433,2,tint);word(tag,32,186,sub,22,'mono');word(code,30,279,paper,76,'mono');
 word('CROSS SECTION     •     A',32,319,tint,18,'mono');
 g.save();g.translate(660,177);
 for(const r of [135,119,44,28,10])oval(0,0,r,r,paper,2);
 for(let i=0;i<n;i++){
  g.rotate(Math.PI*2/n);
  if(key==='turbine')path([[44,-2],[88,6,100,22,111,38],[80,14,63,7,43,9],[44,-2]],tint,2);
  else if(key==='parts')oval(79,0,16,16,tint,3);
  else path([[44,-10],[107,-15],[109,14],[44,10]],tint,3);
 }
 g.restore();for(const s of [-1,1]){
  path([[660+s*15,177],[660+s*150,177]],sub,1);
  path([[660,177+s*15],[660,177+s*159]],sub,1);
 }
}
export function benchPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_tool_panel']),key=>!!workshops[key]);
 if(!rows.length)return;
 const page=artSheet(ctx,'Ship_workshop_folios',1024,1536);if(!page)return;
 const cells={};
 for(const [i,key] of Object.keys(plate).entries()){
  const strip=page.print(0,512*i,1024,358,(g,w,h)=>{
   g.save();g.scale(w/860,h/346);section(g,860,346,key);g.restore();
  });
  const card=page.print(0,512*i+364,258,148,(g,w,h)=>{
   const {word,rect,oval,path}=artwork(g);
   rect(0,0,w,h,'#132d34');
   word(plate[key][1],17,32,'#e8dcbd',17,'mono');
   for(const r of [26,36,48])oval(73,89,r,r,'#95d1c4',2);
   for(let i=0;i<14;i++)path([[143+i*7,120],[143+i*7,52+19*Math.sin(i*.63)]],i===7?'#ffd898':'#70baa9',4);
  });cells[key]=[strip,card];
 }
 for(const row of rows){
  const [strip,card]=cells[row.key];
  page.face(row,[0,.054,.072],2.01,.694,strip,1);
  page.face(row,[0,.175,-.122],.509,.312,card);
 }
 page.finish();
}
