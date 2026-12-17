// Run the arrival reveal once, after the fully interactive camera is ready.
// No timers or locks on movement. Any input brings the controls back.
export function createWalkPresentation(motion){
 const body=document.body;
 let start=0,first=true;
 const reveal=()=>{
  body.removeAttribute('data-walk-reveal');
  for(const event of ['pointerdown','keydown','wheel'])window.removeEventListener(event,reveal,true);
 };
 return {
  update({now,atGuide,moving,third,free}){
   if(first){
    first=false;
    if(atGuide&&free&&!motion.matches){
     start=now;
     body.setAttribute('data-walk-reveal','');
     for(const event of ['pointerdown','keydown','wheel'])window.addEventListener(event,reveal,true);
    }
   }
   if(body.hasAttribute('data-walk-reveal')&&(now-start>=1550||moving||!free||motion.matches))reveal();
   const roaming=third&&free&&!motion.matches;
   body.toggleAttribute('data-roaming',roaming);
   body.toggleAttribute('data-striding',roaming&&moving);
  },
  get revealing(){return body.hasAttribute('data-walk-reveal');},
  dispose(){reveal();body.removeAttribute('data-striding');body.removeAttribute('data-roaming');}
 };
}
