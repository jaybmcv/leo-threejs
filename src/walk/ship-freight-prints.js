import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';
import {freight} from './ship-freight-register.js';

export function freightPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_pallet']),k=>freight[k]);if(!rows.length)return;
 const sheet=artSheet(ctx,'Ship_freight_tickets',2048,2048);if(!sheet)return;
 const marks={},numbers=[];
 for(const [i,[key,[title]]] of Object.entries(freight).entries()){
  const deck=i<16?'01':'04',tone=i<16?'#233d47':'#184244',accent=i<16?'#eca75a':'#8bcfc3';
  marks[key]=sheet.print((i%4)*512,(i>>2)*300,512,296,g=>{
   const {rect,path,word}=artwork(g);
   rect(0,0,512,296,'#e8e2d0');rect(0,0,512,76,tone);
   rect(0,0,12,76,accent);
   word('LEO   /   D '+deck,34,49,'#fff3d9',31,'mono');
   word('LOT',405,49,accent,27,'mono');
   word(title,27,147,tone,51,'sans','600','left',457);
   rect(26,167,454,2,'#917b58');
   for(let j=0;j<45;j++)rect(28+j*5.2,195,1.8+Math.cos(j*46+i*13)*1.55,59,tone);
   for(const x of [303,350]){
    path([[x,249],[x,202],[x-16,221],[x,202],[x+16,221]],tone,6);
   }
   rect(281,258,90,5,tone);rect(402,188,79,86,tone);
  });
 }
 for(let i=0;i<56;i++)numbers.push(sheet.print(80*(i%24),1805+80*Math.floor(i/24),76,76,g=>{
  const a=artwork(g);a.rect(0,0,76,76,'#172c33');a.word(String(i+1).padStart(2,'0'),38,56,'#fff2cd',50,'mono','600','center');
 }));
 const totals={};
 for(const q of rows){
  for(const s of [-1,1]){
   sheet.face(q,[0,.236,.757*s],.439,.249,marks[q.key],s);
   sheet.face(q,[s*.157,.167,.758*s],.065,.065,numbers[q.n%56],s);
  }
  totals[q.id]=(totals[q.id]||0)+1;
 }
 ctx.stats.freightTickets=totals;sheet.finish();
}
