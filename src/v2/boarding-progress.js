// The pass reports completed work. Download progress counts successful
// files once, in the same compressed bytes used by the public manifest.
// The remaining stops are the ship builders' own milestones, never a
// countdown or a prediction of how long the visitor has left.
export function walksHallFirst(otherside,choice){
 return otherside?choice!=='0':choice==='1';
}

// Weight real checkpoints by time to first view. Median elapsed times
// from eight desktop visits (45.04 s at Ready). In particular the first
// picture upload began at 31.34 s, rather than 84% of the way through.
// New intermediate checkpoints take the last completed stop's weight.
// A timer can update the elapsed label, never this number.
const download=[0,2,3,4,4,5,6,6,6,6,6,6,7,7,7];
const stops=[
 [15,8],[18,9],[20,16],[27,22],[35,26],[38,28],
 [49,40],[52,43],[55,44],[57,47],[61,48],[64,51],
 [75,59],[79,63],[81,64],[84,70],[85,75],[86,79],
 [87,83],[88,87],[89,91],[91,93],[94,94],[99,96],[100,100]
];
export function completedShare(step){
 if(step<download.length)return download[step];
 for(let i=stops.length-1;i>=0;i--)if(step>=stops[i][0])return stops[i][1];
}

export function boardingProgress(doc,total){
 const by=id=>doc.getElementById(id),card=by('loading'),line=by('loading-text');
 const files=new Set(),number=doc.createElement('span');
 number.className='boarding-measure';
 let bytes=0,value=-1,label='',since=0,timer=null,accepted=false;
 const paint=()=>{
  if(!line||!card||card.hasAttribute('data-failed')){clearTimeout(timer);return;}
  const elapsed=Math.floor((performance.now()-since)/1000);
  const suffix=elapsed>=2&&value<100?' · '+elapsed+' s':'';
  // Compact passes have no flight strip. Preserve one readable status
  // in both cases, including the full text used for recovery.
  number.textContent=completedShare(value)+'% · ';
  line.replaceChildren(number,label+suffix);
  // A long transfer or driver wait can span several seconds without
  // another event. Report elapsed time, never invent more progress.
  if(value<100)timer=setTimeout(paint,2100);
 };
 function mark(step,text){
  if(value>step||value===step&&label===text)return;
  clearTimeout(timer);
  value=step;label=text;since=performance.now();
  if(card)card.dataset.progress=String(completedShare(value));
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
