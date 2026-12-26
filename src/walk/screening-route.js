// The belt end is a cul-de-sac at the hull. Point back through the
// only door into passenger transfer. The D2 name is raised type on
// the old lintel at station 25.8. Keep it visible against the new back.
export function exitDoor(shop,stamp){
 const back=shop.upright(0,25.845,0,-1);
 const r=back.rect;
 r('ink',-2.55,2.516,2.55,3.409);
 r('ocean',-2.46,2.878,2.46,3.338,.008);
 r('teal',-2.36,3.277,2.36,3.304,.016);
 r('ink',-1.43,2.508,1.43,2.903,.089);
 r(stamp,-.84,2.51,.84,2.899,.104);
 for(const u of [-1.196,1.196])direction(back,u,2.705,0,.32,.113);
 for(const s of [-1,1]){
  const t=s*2.279;
  r('ink',t-.265,.053,t+.265,3.285,.051);
  r('flight',t-.196,.126,t+.196,2.503,.061);
  r('teal',t-.096,.403,t+.096,2.507,.068);
  r('frost',t-.051,.59,t+.051,2.502,.072);
  r('ink',t-.215,1.269,t+.215,1.806,.077);
  direction(back,t,1.534,-s,.343,.082);
  r('sky',t-.206,.115,t+.206,.365,.082);
  for(const side of [-1,1]){
   const e=shop.upright(-t-s*side*.265,25.831,-s*side,0);
   e.rect('ink',-.083,.055,.07,side>0?3.351:2.53);
  }
 }
 const foot=shop.face((u,v,h)=>shop.point(u,h,v));
 foot.rect('ink',-2.026,25.754,2.026,25.89,2.507);
 foot.rect('teal',-1.653,25.782,1.653,25.84,2.505);
 // Give the two-sided header a finished face along the corridor.
 const front=shop.upright(0,25.869,0,1);
 front.rect('ocean',-2.552,2.511,2.552,3.406);
 front.rect('ink',-2.037,2.53,2.037,2.606,.004);
 front.rect('teal',-1.78,2.556,1.78,2.606,.007);
 for(const s of [-1,1]){
  const t=s*2.279;
  front.rect('ink',t-.266,.053,t+.266,2.618,.012);
  front.rect('sky',t-.203,.131,t+.203,2.565,.016);
  front.rect('teal',t-.113,.478,t+.113,2.533,.021);
  // The original wayfinding case sits in front of this return. Keep
  // one continuous light visible down each side at the oblique.
  front.rect('frost',t-.057,.61,t+.057,2.48,.025);
 }
}
export function direction(face,u,v,turn,size,d){
 const x=turn,z=1-Math.abs(x);
 // Local tip is up. Rotate both the finger and its stem together.
 for(const poly of [[[0,.52],[-.49,.056],[-.49,-.224],[0,.181],[.49,-.224],[.49,.056]],
     [[-.115,-.434],[.115,-.434],[.115,.249],[-.115,.249]]]){
  const xy=poly.map(([a,b])=>[u+size*(z*a+x*b),v+size*(z*b-x*a),d]);
  if(poly.length===4)face.polygon('frost',xy);
  else{
   face.polygon('frost',xy.slice(0,4));
   face.polygon('frost',[xy[0],...xy.slice(3)]);
  }
 }
}


// Three reading directions on the curved metal threshold. These are
// instructions. They do not add a second coloured lane to the room.
export function entryOrder(shop,steps){
 const metal=shop.floor(0,24.92);
 function arc(stock,l,r,inside,outside,h,n=15){
  const P=(a,r,s,t)=>[r*Math.sin(a),r*Math.cos(a),h,s,t];
  for(let i=0;i<n;i++){
   const s=i/n,t=(i+1)/n,a=l+(r-l)*s,b=l+(r-l)*t;
   metal.polygon(stock,[P(a,inside,s,0),P(b,inside,t,0),P(b,outside,t,1),P(a,outside,s,1)]);
  }
 }
 arc('ink',-.682,.682,5.178,7.071,.029,36);
 arc('flight',-.677,.677,5.24,7.009,.032,36);
 arc('paper',-.618,.618,5.27,6.966,.035,36);
 for(const [i,[l,r]] of [[-.586,-.235],[-.207,.219],[.249,.586]].entries()){
  arc('ink',l-.004,r+.004,5.372,6.873,.038);
  arc(steps[i],l,r,5.435,6.819,.041);
 }
 for(const side of [-1,1]){
  const m=side*.647;
  for(let j=-1;j<=1;j++){
   const R=6.12+j*.513;
   arc('ink',m-.006,m+.006,R-.072,R+.072,.038,1);
  }
 }
}
