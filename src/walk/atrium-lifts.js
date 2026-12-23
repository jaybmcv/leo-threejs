import * as T from 'three';
import {metalwork,gilt,bronze,ivory,lit,marine} from './atrium-metalwork.js';

// Lift cages are shared by multiple floors in the baked architecture. Only
// dress their three fixed, glazed faces, leaving every working sill exposed.
// An identical bay rotates half a turn to fit the opposite side.
function surround(b){
 const H=3.72;
 for(const x of [-1.8,1.8])for(const z of [-1.8,1.8]){
  b.frame(x,0,z,.202,.202,[[.009,0,bronze],[.013,.12,gilt],[.013,.19,bronze],
   [0,.22,gilt],[0,H-.21,bronze],[.014,H-.19,gilt],[.014,H-.09,bronze],[.012,H]]);
 }
 const flanks=[(u,t,h)=>[-1.8-t,h,u],(u,t,h)=>[1.8+t,h,u],(u,t,h)=>[u,h,1.8+t]];
 for(const point of flanks){
  const across=[[-1.7,0],[1.7,3.4]];
  // The low glass stays frosted. A rolled rail catches the daylight along
  // the top of its existing frit, with a recessed enamel toe below.
  b.rail([[.109,.0,bronze],[.123,.086,gilt],[.121,.105,marine],[.113,.151,gilt],[.076,.167]],point,across);
  b.rail([[.076,.947,bronze],[.122,.959,gilt],[.124,1.012,bronze],[.115,1.033,gilt],[.074,1.046]],point,across);
  b.rail([[.069,3.44,bronze],[.112,3.47,gilt],[.125,3.506,lit],[.128,3.548,bronze],[.104,3.57,marine],[.105,H]],point,across);
  if(point===flanks[2]){
   for(const u of [-.6,.6]){
    for(const [lo,hi] of [[.158,.954],[1.038,3.468]]){
     b.rail([[-.042,.065,bronze],[-.042,.108,gilt],[-.019,.116,marine],[.019,.116,gilt],[.042,.108,bronze],[.042,.065]],
      (h,du,t)=>point(u+du,t,h),[[lo,0],[hi,hi-lo]]);
    }
   }
   continue;
  }
  // Looking down the avenue one sees these two fixed sides. Fold
  // the deep stiles in beside the clear central light. Their leading
  // edge runs in line from landing to landing. The two eyes sit
  // entirely in the frost below the grab rail.
  const enamel=[marine[0],5],lip=[lit[0],6];
  for(const s of [-1,1]){
   const u=s*1.096;
   // This broad reveal is dark satin like its return. In front of
   // a second glazed stile, a 47 mm glint leaves a 1–3 pixel light
   // gap between two dark lips. Keep the gold on the corner caps.
   b.rail([[-.026,.068,bronze],[-.026,.101,bronze],[.021,.121,enamel],
    [.492,.121,bronze],[.60,.096,bronze],[.60,.073]],
    (h,j,r)=>point(u+s*j,r,h),[[0,0],[H,H]]);
   b.rail([[.094,.121,enamel],[.157,.124,lip],[.316,.124,enamel],[.385,.121]],
    (h,j,r)=>point(u+s*j,r,h),[[.257,0],[.878,.621]]);
   b.rail([[.39,.122,lip],[.468,.122]],
    (h,j,r)=>point(u+s*j,r,h),[[1.055,0],[3.43,2.375]]);
  }
 }
}

// The two original 7 m strip lamps sit 3.2 m up, below the slab.
// Fit pendants to their lenses and carry the top pair off the shafts,
// since the last stop opens straight into the skylight.
function pendants(b,open){
 for(const s of [-1,1]){
  const z=s*2;
  b.frame(0,3.2,z,7.05,.345,[[-.048,-.029,gilt],[.006,-.029,bronze],[.018,-.008,marine],
   [.018,.059,gilt],[.012,.079,bronze],[-.176,.079]]);
  for(const x of [-1.8,1.8]){
   b.round(x,3.2,z,[[.094,.078,gilt],[.094,.107,marine],[.026,.14,bronze],[.026,open?.268:.39,gilt],
    [.086,open?.274:.404,marine],[.088,open?.309:.48]],10);
  }
 }
 if(!open)return;
 for(const x of [-1.8,1.8]){
  b.frame(x,3.5,0,.186,8.64,[[-.093,-.048,gilt],[0,-.048,marine],[0,.052,gilt],
   [-.009,.081,bronze],[-.094,.081]]);
 }
}

export function liftCourt(root,layout,night){
 const b=metalwork(night,true),c=metalwork(night,true),bays=[],ceilings=[];
 surround(b);
 const crown=metalwork(night,true);
 pendants(crown,true);
 const served=layout.circulation.lifts.filter(l=>l.deck>=6&&l.id.startsWith('forward_lift_'));
 const top=Math.max(...served.map(l=>l.deck));
 for(const l of served){
  if(l.deck===top)continue;
  const y=layout.decks[l.deck-1].y,x=(l.x0+l.x1)/2,z=(l.z0+l.z1)/2;
  bays.push(new T.Matrix4().makeRotationY(z<0?Math.PI:0).setPosition(x,y,z));
  if(z<0)continue;
  ceilings.push(new T.Matrix4().makeTranslation(x,layout.decks[l.deck].y,0));
 }
 // The top shaft stops below the roof. Give it the same brass feet,
 // without extending any post through the last 3.4 m glass enclosure.
 const highStops=served.filter(s=>s.deck===top);
 if(highStops.length===2){
  const l=highStops[0],highY=layout.decks[top-1].y,x=(l.x0+l.x1)/2;
  for(const s of [-1,1]){
   bays.push(new T.Matrix4().makeScale(s,3.4/3.72,s).setPosition(x,highY,s*Math.abs(l.z0+l.z1)/2));
   crown.frame(0,3.405,s*6,3.92,3.92,[[.013,-.08,marine],[.013,.026,gilt],[-.022,.08,bronze],[-.17,.08],[-.17,-.08]]);
  }
  crown.finish(root,'Atrium / skylit lift portal',[new T.Matrix4().makeTranslation(x,highY,0)]);
 }
 // Coffers stop at the stair cutouts. Their two warm reveals frame
 // the hanging lights below the original shaft slab.
 const panel=[[0,-.265,bronze],[0,-.341,gilt],[-.076,-.357,ivory],[-.135,-.347,ivory],
  [-.286,-.349,gilt],[-.312,-.35,marine],[-.379,-.35,lit],[-.444,-.35,gilt],
  [-.471,-.331,ivory],[-.597,-.331,[0xac8659,1]],[-.616,-.33,ivory],[-1.695,-.316]];
 for(let i=0;i<3;i++){
  c.frame(-2.48+3.39*i,0,0,3.39,8.04,panel);
  for(const s of [-1,1])c.round(-2.48+3.39*i,0,s*2.61,[[.179,-.318,bronze],[.15,-.367,gilt],[.118,-.374,lit],[0,-.37]],16);
 }
 // The landing narrows to the clear strip between the stair flights.
 // The ceilings already translate by the forward lift's centre (132 m).
 // Express both landing panels in its local frame, like the three above.
 for(const x of [7.7,11.09]){
  c.frame(x,0,0,3.39,5.54,panel);
  c.round(x,0,0,[[.236,-.313,bronze],[.214,-.365,gilt],[.163,-.38,lit],[0,-.38]],20);
 }
 const pendantsBelow=metalwork(night,true);
 pendants(pendantsBelow,false);
 pendantsBelow.finish(root,'Atrium / twin pendants',ceilings.map(m=>m.clone().multiply(new T.Matrix4().makeTranslation(0,-4,0))));
 b.finish(root,'Atrium / bronze lift stiles',bays);
 c.finish(root,'Atrium / lift lobby light wells',ceilings);
 return bays.length;
}
