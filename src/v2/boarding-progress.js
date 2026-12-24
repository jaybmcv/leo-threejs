// The pass reports completed work. Download progress counts successful
// files once, in the same compressed bytes used by the public manifest.
// The remaining stops are the ship builders' own milestones, never a
// countdown or a prediction of how long the visitor has left.
export function walksHallFirst(otherside,choice){
 return otherside?choice!=='0':choice==='1';
}

export function boardingProgress(doc,total){
 const by=id=>doc.getElementById(id),card=by('loading'),line=by('loading-text');
 const files=new Set();
 let bytes=0,value=-1,label='',since=0,timer=null,accepted=false;
 const paint=()=>{
  if(!line||!card||card.hasAttribute('data-failed')){clearTimeout(timer);return;}
  const elapsed=Math.floor((performance.now()-since)/1000);
  const suffix=elapsed>=2&&value<100?' · '+elapsed+' s':'';
  line.textContent=value+'% · '+label+suffix;
  // A long transfer or driver wait can span several seconds without
  // another event. Report elapsed time, never invent more progress.
  if(value<100)timer=setTimeout(paint,2100);
 };
 function mark(percent,text){
  if(value>percent||value===percent&&label===text)return;
  clearTimeout(timer);
  value=percent;label=text;since=performance.now();
  if(card)card.dataset.progress=String(value);
  paint();
 }
 function accept(){
  if(accepted)return;
  accepted=true;
  if(card)card.dataset.boarding='';
  const hall=by('boarding-hall');
  if(hall)hall.textContent='Boarding';
 }
 return {
  mark,accept,get accepted(){return accepted;},
  received(name,size){
   if(!total||files.has(name))return;
   files.add(name);bytes+=size;
   mark(Math.min(14,Math.floor(14*bytes/total)),'Downloading the ship');
  },
  prepared(text){
   if(text.startsWith('Loading prepared finishes'))mark(15,'Unpacking the interiors');
   if(text.startsWith('Placing prepared rooms'))mark(16,'Putting the rooms in place');
   if(text.startsWith('Loading prepared collisions'))mark(17,'Checking walkable floors');
  },
  finish(){mark(100,accepted?'Welcome aboard':'Ready when you are');}
 };
}
