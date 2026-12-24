// All measurements are in the atlas cell's own pixels. Fit the font, never
// squeeze glyphs to a maximum width. The caller owns the physical aspect ratio.
import {paint,fonts} from '../album.js';
export const petrol=paint.ink,ivory=paint.paper,brass=paint.teal;
export const sans=fonts.body,serif=fonts.title;
export function nameCase(value){
 return value.toLowerCase().replace(/\b[a-z]/g,(c,i,s)=>i>0&&/^(?:and|to|at|of|the|in)\b/.test(s.slice(i))?c:c.toUpperCase());
}
export function line(c,value,x,y,width,size,{display=false,ink=ivory,track=0,align='center'}={}){
 c.save();c.fillStyle=ink;c.textAlign=align;c.textBaseline='middle';
 const font=display?'bold ':'600 ',family=display?serif:sans;
 // A transom can start 90 pixels above its fitted size. Estimate
 // once, then check both sides of the fit with the browser's own
 // metrics. Stay on the original one-pixel steps, fractional start
 // and minimum included. The face can change while boarding.
 function set(n){
  const px=size-n;
  c.font=font+px+'px '+family;c.letterSpacing=px*track+'px';
 }
 set(0);
 const full=c.measureText(value).width,last=Math.ceil(size-6)-1;
 if(full>width&&last>0){
  let drop=Math.max(1,Math.min(last,Math.ceil(size*(full-width)/full)));
  set(drop);
  if(c.measureText(value).width>width){
   while(drop<last){set(++drop);if(c.measureText(value).width<=width)break;}
  }else{
   while(drop>1){
    set(drop-1);
    if(c.measureText(value).width>width){set(drop);break;}
    drop--;
   }
  }
 }
 c.fillText(value,x,y);c.restore();
}
export function enamel(c,w,h){
 const k=Math.min(w,h),edge=k*.044;
 c.fillStyle=petrol;c.fillRect(0,0,w,h);
 c.beginPath();c.roundRect(edge,edge,w-2*edge,h-2*edge,k*.062);
 c.lineWidth=Math.max(1.5,k*.015);c.strokeStyle=brass;c.stroke();
}
function lozenge(c,x,y,r){
 c.save();c.fillStyle=brass;c.translate(x,y);c.rotate(Math.PI/4);c.fillRect(-r,-r,r*2,r*2);c.restore();
}
function rules(c,w,y,left,right,d){
 c.fillStyle=brass;
 for(const x of [left,w-right])c.fillRect(x,y-d*.5,right-left,d);
}
export function destination(c,w,h,text,tag,operational=false){
 enamel(c,w,h);
 const size=h*.185;
 line(c,tag,w/2,h*.264,w*.55,size,{track:.14,ink:brass});
 rules(c,w,h*.26,w*.11,w*.205,h*.013);
 line(c,text,w/2,h*.639,w*.90,h*.465,{display:!operational,track:operational ? .055 : 0});
}
// Interior names occupy wide transoms. Correct for the different widths in
// the common 1024 x 128 sheet while keeping the original UV and row order.
export function transom(c,w,h,name){
 enamel(c,w,h);
 line(c,name,w/2,h*.522,w*.83,h*.55,{display:true});
 for(const x of [.05,.95])lozenge(c,w*x,h*.5,h*.055);
}
export function directory(c,row){
 enamel(c,1024,300);
 line(c,'DECK '+String(row.deck).padStart(2,'0')+'   /   '+row.youAreHere.split(' · ').at(-1).toUpperCase(),32,33,665,25,{ink:brass,align:'left',track:.08});
 line(c,'YOU ARE HERE',992,33,302,19,{ink:brass,align:'right',track:.12});
 c.fillStyle='#986f43';c.fillRect(32,53,960,1.5);c.fillRect(511,65,1.5,191);
 row.rows.forEach((s,i)=>line(c,s,i<10?34:530,69+(i%10)*20.2,460,17,{align:'left',ink:s.startsWith('Deck '+row.deck+' ·')?brass:ivory}));
 line(c,row.note,512,273,940,16,{ink:brass,track:.025});
}
export function podCard(c,id,capacity=100){
 enamel(c,704,388);
 line(c,'EMERGENCY ESCAPE',352,74,578,36,{ink:brass,track:.117});
 line(c,id,352,177,632,114,{track:.018});
 rules(c,704,254,58,327,3);lozenge(c,352,254,9);
 line(c,capacity+' SEATS',352,311,379,43,{track:.13});
 for(let j=0;j<3;j++)rules(c,704,304+j*9,73+j*15,166,3);
}
export function podStrip(c,w,h,text,side=false){
 if(side){
  // Only the central strip of the long side is clear of the window
  // framing. The painted hull code gets that section to itself.
  enamel(c,w,h);
  const parts=/^(POD) (D2-[PS]\d+)$/.exec(text);
  if(parts){
   line(c,parts[1],w*.097,h*.525,w*.134,h*.424,{display:true});
   line(c,parts[2],w*0.494,h*.521,w*.436,h*.813,{display:true,track:.016});
   c.fillStyle=brass;
   c.fillRect(w*.185,h*.178,h*.025,h*.644);
   // End elevation. Pitched shoulders either side of the inset
   // boarding hatch. Keep this a symbol, clear of the side number.
   c.save();c.translate(w*.84,h*.497);c.scale(h,h);
   c.beginPath();c.moveTo(-.543,.272);c.lineTo(-.543,-.135);
   c.lineTo(-.411,-.264);c.lineTo(.411,-.264);c.lineTo(.543,-.135);
   c.lineTo(.543,.272);c.closePath();c.fill();
   c.fillStyle=petrol;c.fillRect(-.147,-.156,.294,.448);
   for(const l of [-.455,.216])c.fillRect(l,-.073,.239,.142);
   c.fillStyle=ivory;c.fillRect(-.118,-.131,.236,.042);
   c.restore();return;
  }
 }else {c.fillStyle=petrol;c.fillRect(0,0,w,h);}
 line(c,text,w/2,h*.513,w*.91,h*(side ? .714 : .79),{track:side ? .068 : .108});
}
export function carousel(c,n){
 enamel(c,512,160);
 line(c,String(n).padStart(2,'0'),94,80,137,102,{ink:brass});
 c.fillStyle=brass;c.fillRect(178,30,2,100);
 line(c,'BAGGAGE',339,50,264,29,{ink:brass,track:.18});
 line(c,'Reclaim',339,106,268,60,{display:true});
}
export function landing(c,name,deck=2){
 enamel(c,256,320);
 line(c,'DECK',128,55,195,28,{ink:brass,track:.2});
 line(c,String(deck),128,147,205,164);
 rules(c,256,234,49,115,2);lozenge(c,128,234,5);
 line(c,nameCase(name),128,270,222,23,{display:true});
}

