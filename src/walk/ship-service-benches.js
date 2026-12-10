import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {benchType} from './ship-bench-register.js';

// The collision volume remains the original cabinet. The peg rail is on the
// -Z side of the board. Work pieces sit below that rail, on the cutting mat.
const parts={P4_workbench:'case',P4_workbench_top:'top',P4_tool_panel:'board',P4_tool:'tools'};
export function benchRecipe(id,name){
 if(!parts[name]||!benchType(id))return;
 return (id.startsWith('d04-')?'marine/':'care/')+parts[name];
}
const sides=[-1,1];
export function benchModel(key,look){
 const p=kit(look),{box,roll,link}=p,[style,part]=key.split('/'),care=style==='care';
 const casework=care?'enamel':'flightBlue',band=care?'petrol':'amber',edge=care?'brass':'aluminium',drawer=care?'cargoJade':'cobalt';
 if(part==='case'){
  box(0,-.397,0,2.266,.106,.927,'graphite');
  box(0,.049,0,2.393,.801,.981,casework,.032);
  for(const s of sides){
   box(.777*s,.046,-.495,.758,.724,.034,'graphite');
   for(let j=0;j<3;j++){
    const y=.284-.237*j;
    box(.777*s,y,-.516,.732,.218,.037,drawer,.013);
    box(.777*s,y+.05,-.545,.436,.026,.043,edge);
    box(.777*s+.283,y-.046,-.539,.081,.04,.014,'manifest');
   }
   box(s*1.198,.127,.002,.012,.372,.697,care?'cargoJade':'vents');
   box(s*1.20,-.129,.002,.017,.025,.693,band);
  }
  box(0,.041,-.5,.741,.714,.046,casework,.019);
  box(0,.268,-.545,.434,.039,.059,edge,.009);
  box(0,-.114,-.525,.558,.194,.012,'vents');
  box(0,.372,.494,2.309,.023,.015,band);
  for(const s of sides)box(.579*s,.051,.497,.961,.486,.018,drawer);
 }else if(part==='top'){
  box(0,0,0,2.497,.08,1.094,care?'oak':'stainless',.026);
  box(0,-.014,-.545,2.414,.019,.012,band);
  box(0,.048,-.079,2.169,.016,.821,care?'blotter':'graphite');
  box(0,.057,-.452,2.112,.003,.028,edge);
 }else if(part==='board'){
  box(0,0,0,2.288,1.086,.079,casework,.031);
  box(0,.014,-.042,2.132,.848,.02,care?'cargoJade':'perforated');
  box(0,.025,.041,2.078,.811,.022,care?'petrol':'graphite',.01);
  for(const s of sides){
   box(1.106*s,-.078,0,.081,1.235,.109,edge,.01);
   box(1.106*s,-.705,-.052,.139,.071,.229,'graphite',.016);
   box(1.106*s,-.065,-.06,.042,.714,.014,band);
   box(s*.367,.011,-.055,.014,.633,.016,'nickel');
  }
  box(0,-.445,-.076,2.203,.046,.165,drawer);
  box(0,.503,-.089,2.329,.089,.263,drawer,.023);
  box(0,.457,-.151,2.109,.013,.086,'opal');
  box(0,-.323,.061,1.891,.013,.022,band);
  // The three source tool pivots become the mounting rails below. Hang a
  // different set on each rail, all in the local coordinates of this board.
  for(const t of [-1,0,1]){
   const x=t*.7;
   if(t===-1){
    for(let j=0;j<4;j++){
     const a=x-.194+j*.129,y=-.164+j*.031;
     roll(a,.132,-.123,.013,.302,'stainless','y',.013,7);
     roll(a,y,-.123,.04,.215-j*.014,j%2?band:drawer,'y',.033,9);
     roll(a,y+.097-j*.006,-.123,.043,.028,edge,'y',.043,9);
     box(a,.257,-.123,j%2?.092:.037,.041,.034,'nickel');
    }
   }else if(t===0){
    for(let j=0;j<3;j++){
     const a=(j-1)*.178,h=.32-.056*j;
     box(a,.183-h/2,-.128,.045,h,.034,'stainless',.008);
     box(a,.146-h/2,-.15,.019,h-.128,.011,band);
     roll(a,.193-h,-.128,.058,.045,edge,'z',.058,10);
     roll(a,.193-h,-.153,.031,.008,'graphite','z',.031,6);
     box(a,.181,-.128,.131,.042,.048,edge);
     for(const side of sides)box(a+.047*side,.217,-.128,.033,.071,.045,edge,.008);
    }
   }else{
    box(x-.142,-.011,-.127,.056,.492,.037,edge);
    box(x-.1,.119,-.152,.141,.039,.043,'nickel');
    box(x-.054,.163,-.152,.028,.089,.04,edge);
    box(x-.089,.217,-.127,.135,.028,.036,edge);
    box(x-.142,-.097,-.152,.024,.253,.018,band);
    for(const s of sides){
     link([x+.145-s*.058,.267,-.129],[x+.145,.081,-.129],.018,'stainless');
     link([x+.145,.081,-.129],[x+.145+s*.084,-.181,-.129],.027,band);
    }
    roll(x+.145,.081,-.13,.043,.048,edge,'z',.043,10);
   }
  }
 }else{
  box(0,.222,-.014,.549,.038,.047,edge);
  box(0,.092,-.015,.524,.024,.057,'graphite');
  for(const x of [-.23,.23])box(x,.221,-.043,.034,.057,.031,band,.006);
 }
 return finishBucket(p.d);
}
