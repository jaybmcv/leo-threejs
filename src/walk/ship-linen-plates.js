import {fixtures,artSheet,artwork} from './ship-workroom-prints.js';
import {linen} from './ship-linen-workrooms.js';

export function linenPlates(ctx){
 const rows=fixtures(ctx,new Set(['P4_cold_cabinet']),k=>linen.has(k));if(!rows.length)return;
 const t=artSheet(ctx,'Ship_linen_controls',1536,1024);if(!t)return;
 const cycles=['Linen','Wool','Cotton','Towels','Delicates','Bedding'],dots=['#9fd7cf','#f7cf7f','#ed9b7d'];
 const labels=cycles.map((label,j)=>t.print(j%2*704,(j>>1)*216,696,210,g=>{
  const {word,oval,rect}=artwork(g);rect(0,0,696,210,'#122c36');word(label,30,98,'#fff4d7',74);
  for(let i=0;i<13;i++)rect(33+i*31,149,24,19,i<j+5?dots[j%3]:'#344c51');
  oval(584,105,75,75,dots[j%3],7);
  word('0'+(j+1),584,129,dots[j%3],67,'mono','600','center');
 }));
 const bins=['Bath','Bed','Dining','Towels','Aprons','Robes'].map((n,j)=>t.print(j%3*480,656+Math.floor(j/3)*176,474,169,g=>{
  const {word,rect}=artwork(g);rect(0,0,474,169,'#173744');rect(0,0,31,169,dots[j%3]);word(n,251,117,'#f6eacf',86,'sans','600','center');
 }));
 for(const r of rows){
  if(r.key==='laundry'){
   for(const s of [-1,1])t.face(r,[s*.6-.039,.447,-.46],.413,.123,labels[(r.n+(s===1?3:0))%6]);
  }else{
   for(const x of [-.583,.583])for(let j=0;j<3;j++)
    t.face(r,[x,-.213+j*.127,.452],.33,.115,bins[(j+(x>0?3:0)+r.n)%6],1);
  }
 }
 t.finish();
}
