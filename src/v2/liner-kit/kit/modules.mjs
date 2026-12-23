import {finishes,tile as K} from './finishes.mjs';
import {emitCeilingBay,resolveCeiling} from './ceiling-standard.mjs';
const mix=(a,b,s)=>a+(b-a)*s,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=2*Math.PI;
export const basis=(o,u,v,n)=>(a,b,d=0)=>o.map((x,i)=>x+a*u[i]+b*v[i]+d*n[i]);
export const partNames=['wall','window','glass','portal','threshold','ceiling','floor','corner','end','junction','cove','apron'];
// Coordinates u,v lie on the mounting surface. d projects toward the occupant.
// A survey adapter may replace a planar basis with a sampled hull function.
// The host owns batched geometry and materials. This routine creates no objects.
export function emitPart(sinks,spec){
 const {kind,look='white',pass=2,W,H,map}=spec,F=finishes[look];if(!F||!partNames.includes(kind)||!Number.isFinite(W)||!Number.isFinite(H)||W<=0||H<=0||typeof map!=='function')throw Error('Invalid finish module '+kind);
 const provision=spec.provision||{},glass=sinks.glass,solid=sinks.solid,lights=sinks.light||solid,g0=solid.ix?.length||0,l0=sinks.light&&sinks.light!==solid?sinks.light.ix.length:0,rich=pass>=2,liner=look==='liner',obs=look==='observatory',flight=look==='flight',f=F.face,a=F.accent,metal=F.metal,dark=F.dark,soft=F.soft,lt=F.light;
 const gap=Math.min(.015,W/60,H/60),skin=provision.base||0;
 const p=(u,v,d)=>map(u,v,d+skin);
 const normalAt=(u,v)=>{const a=p(u,v,0),b=p(u,v,.01);return b.map((v,i)=>v-a[i])};
 function poly(verts,c=f,t=K.plain,s=solid,uv=null){
   const U=verts.reduce((v,p)=>v+p[0],0)/verts.length,V=verts.reduce((v,p)=>v+p[1],0)/verts.length;
   s.poly(verts.map(([u,v,d])=>p(u,v,d)),t,c,normalAt(U,V),uv)}
 const q=(u,v,U,V,d,c,t=K.plain,s=solid)=>{if(U-u>.0001&&V-v>.0001)poly([[u,v,d],[U,v,d],[U,V,d],[u,V,d]],c,t,s)};
 const xyVerts=(u,v,U,V,k)=>{k=clamp(k,0,Math.min((U-u)/2,(V-v)/2)*.92);return k>1e-5?[[u+k,v],[U-k,v],[U,v+k],[U,V-k],[U-k,V],[u+k,V],[u,V-k],[u,v+k]]:[[u,v],[U,v],[U,V],[u,V]]};
 const face=(uv,d,c,t=K.plain,s=solid)=>{const xs=uv.map(p=>p[0]),ys=uv.map(p=>p[1]),l=Math.min(...xs),b=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-b;poly(uv.map(([x,y])=>[x,y,d]),c,t,s,uv.map(([x,y])=>[(x-l)/(w||1),1-(y-b)/(h||1)]))};
 // On paired windows a common web can replace either straight jamb.
 // Leave each curved corner attached to its own pressure pane.
 const connect=(A,B,d,D,c,t=K.plain,segments=1,open=false,web=null)=>{for(let i=0;i<(open?A.length-1:A.length);i++){
  const j=(i+1)%A.length;
  if(web&&A[i][0]===A[j][0]&&((web.left&&A[i][0]<=0)||(web.right&&A[i][0]>=W)))continue;
  const steps=segments===1?1:Math.max(1,Math.ceil(Math.max(Math.abs(A[i][0]-A[j][0]),Math.abs(A[i][1]-A[j][1]))/segments));for(let s=0;s<steps;s++){const t0=s/steps,t1=(s+1)/steps,at=(A,t,h)=>[mix(A[i][0],A[j][0],t),mix(A[i][1],A[j][1],t),h];poly([at(A,t0,d),at(A,t1,d),at(B,t1,D),at(B,t0,D)],c,t)}}};
 const slab=(u,v,U,V,back,front,bevel,c,t=K.quiet,k=.035)=>{if(U-u<.025||V-v<.025)return;
 const be=Math.min(bevel,(U-u)*.14,(V-v)*.14),A=xyVerts(u,v,U,V,k),B=xyVerts(u+be,v+be,U-be,V-be,Math.max(.005,k-be*.25));connect(A,B,back,front,metal);face(B,front,c,t)};
 const line=(x,y,X,Y,w,d,c,t=K.plain,s=solid)=>{const L=Math.hypot(X-x,Y-y);if(!L)return;const u=(y-Y)*w*.5/L,v=(X-x)*w*.5/L;poly([[x+u,y+v,d],[X+u,Y+v,d],[X-u,Y-v,d],[x-u,y-v,d]],c,t,s)};
 function oval(cx,cy,rx,ry,w,d,c,t=K.plain,s=solid,start=0,end=TAU,n=28){for(let i=0;i<n;i++){const A=mix(start,end,i/n),B=mix(start,end,(i+1)/n),pt=(a,b)=>[cx+(rx-b)*Math.cos(a),cy+(ry-b)*Math.sin(a),d];poly([pt(A,0),pt(B,0),pt(B,w),pt(A,w)],c,t,s)}}
 const bead=(u,v,U,V,c,d=.04)=>q(u,v,U,V,d,c,K.metal);
 if(kind==='window'){
  // W and H are the registered clear aperture. All casing is outside it.
  const band=provision.margin??.126,curve=provision.curveStep??1,depth=F.rim,R=Math.min(provision.corner??F.corner,W*.48,H*.48),grow=(e)=>{
   if(R<=.15)return xyVerts(-e,-e,W+e,H+e,R+e*.37);
   const ring=[];for(const [x,y,start]of[[W-R,R,-Math.PI/2],[W-R,H-R,0],[R,H-R,Math.PI/2],[R,R,Math.PI]])for(let j=0;j<=5;j++){const t=start+j*Math.PI/10;ring.push([x+(R+e)*Math.cos(t),y+(R+e)*Math.sin(t)])}return ring};
  const profile=rich?[[.0,.012,dark],[.016,.033,dark],[.032,depth*.48,metal],[.055,depth*.81,soft],[.069,depth*.94,f],[.078,depth,liner?metal:f],[.097,depth*.98,liner?f:metal],[.108,depth*.86,soft],[.126,.035,dark]]:[[0,.015,dark],[.025,.038,dark],[.071,depth*.88,soft],[.105,depth,f],[.126,.027,metal]];
  for(let i=1;i<profile.length;i++){const [x,d]=profile[i-1],[X,D,c]=profile[i];connect(grow(x*band/.126),grow(X*band/.126),d,D,c,K.plain,curve,false,provision.web)}
  const left=-band,right=W+band,lo=-band,depthS=F.sill;
  // A narrow head and a rolled lower edge give the eye distinct top and bottom datums.
  const vary=(from,to,y,Y,d,D,c,t=K.plain)=>{const n=curve===1?1:Math.ceil((to-from)/curve);for(let i=0;i<n;i++){const u=mix(from,to,i/n),U=mix(from,to,(i+1)/n);poly([[u,y,d],[U,y,d],[U,Y,D],[u,Y,D]],c,t)}};
  vary(left,right,lo-.084,lo-.057,.037,depthS*.90,metal);vary(left,right,lo-.057,lo-.016,depthS*.90,depthS,soft);vary(left,right,lo-.016,lo+.008,depthS,depthS*.83,f);
  if(rich){const head=provision.headDetail!==false;if(head){vary(left,right,H+band+.016,H+band+.065,depth*.87,depth*.68,obs?dark:soft);vary(left,right,H+band+.065,H+band+.079,depth*.68,.053,metal)}
   const n=Math.max(1,Math.floor(W/1.8));for(let i=0;i<n;i++){const x=(i+.5)*W/n;if(head&&obs){q(x-.10,H+band+.026,x+.10,H+band+.04,depth*.91,lt,K.lens,lights)}
    if(head&&flight){q(x-.095,H+band+.025,x+.095,H+band+.054,depth*.90,dark);q(x-.054,H+band+.028,x+.035,H+band+.046,depth*.92,a)}
    if(liner){q(x-.019,lo-.052,x+.019,lo-.024,depthS*.99,metal)}}}
 }else if(kind==='glass'){
  // One face set per side. Real existing glass is supplied by the game. Standalone
  // assembly emits one transparent pane in the middle, with no coincident copies.
  const bot=provision.bottom??.028,top=H-.028,post=F.post;
  const rail=(head)=>{const Y=v=>head?top-v:bot+v,pr=rich?[[0,.022,dark],[.024,post*.86,metal],[.058,post,f],[.096,post*.95,soft],[.108,post*.8,metal],[.129,.023,dark]]:[[0,.021,dark],[.026,post*.9,metal],[.089,post*.9,f],[.117,.022,dark]];for(let k=1;k<pr.length;k++){const [v,d]=pr[k-1],[V,D,c]=pr[k];poly([[0,Y(v),d],[W,Y(v),d],[W,Y(V),D],[0,Y(V),D]],c)}};
  rail(false);rail(true);
  const half=Math.min(.062,W*.14),posts=provision.posts??(W<.65?[]:[half,W-half]);
  for(const x of posts){const pr=rich?[[-1,.012,dark],[-.83,.024,dark],[-.68,post*.78,metal],[-.49,post,f],[.37,post,f],[.54,post*.97,liner?metal:soft],[.72,post*.76,metal],[1,.014,dark]]:[[-1,.012,dark],[-.72,post*.84,metal],[-.48,post,f],[.49,post,soft],[1,.014,dark]];
   for(let i=1;i<pr.length;i++){const [v,d]=pr[i-1],[V,D,c]=pr[i];poly([[x+v*half,bot+.097,d],[x+V*half,bot+.097,D],[x+V*half,top-.097,D],[x+v*half,top-.097,d]],c)}
   if(rich&&flight)q(x-.018,bot+.156,x+.018,bot+.202,post+.001,a)}
  if(provision.safety!==false)for(let t=.16,j=0;t<W-.12;t+=.29,j++){if(posts.some(x=>Math.abs(x-t)<.095))continue;const y=Math.min(H*.52,1.24),h=j%4===0?.06:.031;q(t-.012,y,t+.012,y+h,.006,0xe8ebe0)}
  if(glass&&provision.pane)q(.005,.015,W-.005,H-.015,0,0xffffff,K.plain,glass);
 }else if(kind==='portal'){
  // Three legs on the outside of the door bounding box. The floor stays flush.
  const width=Math.min(.21,provision.margin??.17),r=look==='flight'?.069:obs?.120:.045;
  const frame=e=>[[-e,0],[-e,H-r],[r,H+e],[W-r,H+e],[W+e,H-r],[W+e,0]];
  // Inner corners flare above the lintel. No leg or diagonal enters the clear box.
  const contour=e=>frame(e).map(([u,v],i)=>[u,(i===1||i===4)?v+r:v]);
  const rows=[[0,.007,dark],[width*.21,.055,metal],[width*.62,.091,f],[width*.84,.091,soft],[width,.033,dark]];
  for(let i=1;i<rows.length;i++)connect(contour(rows[i-1][0]),contour(rows[i][0]),rows[i-1][1],rows[i][1],rows[i][2],K.plain,1,true);
  if(rich){if(liner){for(const s of[-1,1]){const x=s<0?-width*.71:W+width*.71;bead(x-.009,.20,x+.009,H-.05,metal,.095)}q(.13,H+.072,W-.13,H+.089,.098,lt,K.lens,lights)}
   else if(obs){for(const x of[-width*.58,W+width*.58]){q(x-.018,.38,x+.018,H-.12,.095,dark);q(x-.009,H-.46,x+.009,H-.13,.098,lt,K.lens,lights)}}
   else if(flight){for(const x of[-width*.56,W+width*.56])for(const y of[.30,H-.35])q(x-.035,y,x+.035,y+.11,.095,a)}
   else q(.18,H+.068,W-.18,H+.088,.094,lt,K.lens,lights)}
 }else if(kind==='threshold'){
  // W is doorway width and H is available length spanning the hand-off. The
  // neutral centre belongs to the opening. The two rooms own their far edges.
  q(0,0,W,H,.003,soft,K.service);for(const y of[.14*H,.86*H])q(0,y,W,y+.013,.005,metal);
  if(rich)for(const x of[.035,W-.17]){q(x,H*.32,x+.135,H*.68,.006,dark,K.metal);q(x+.018,H*.41,x+.116,H*.52,.008,flight?a:metal)}
 }else if(kind==='wall'){
  const split=Math.min(H*.38,1.04);
  slab(gap,gap,W-gap,split-.01,.008,.048,.024,soft,flight?K.access:K.quiet,.038);
  slab(gap,split+.016,W-gap,H-gap,.006,.046,.021,f,K.wall,obs?.072:.042);
  q(.004,.022,W-.004,.124,.050,dark,K.metal);q(.004,split-.014,W-.004,split+.027,.056,metal,K.metal);
  if(rich&&W>.45){if(liner){slab(.012,split-.112,W-.012,split-.016,.049,.083,.014,a,K.quiet,.018);bead(.02,split-.032,W-.02,split-.019,metal,.084);slab(.11,H-.38,W-.11,H-.165,.048,.067,.02,f,K.slots,.026)}
   else if(obs){slab(.13,H-.37,W-.13,H-.14,.048,.071,.018,dark,K.slots,.043);q(W*.18,H-.204,W*.55,H-.188,.073,lt,K.lens,lights);q(W*.72,split+.15,W*.90,split+.29,.048,metal,K.plate)}
   else if(flight){slab(W*.13,split+.26,W*.86,H-.30,.049,.067,.017,soft,K.access,.068);for(const x of[W*.17,W*.8]){q(x,split+.37,x+.045,split+.54,.072,dark);q(x+.008,split+.44,x+.036,split+.485,.074,a)}}
   else {q(.13,H-.267,W-.13,H-.21,.048,dark,K.slots);q(W*.19,H-.247,W*.62,H-.232,.05,lt,K.lens,lights)}} 
 }else if(kind==='floor'){
  q(gap,gap,W-gap,H-gap,.002,f,spec.aisle?K.aisle:K.deck);
  if(spec.aisle)for(const x of[.045,W-.069])bead(x,.012,x+.022,H-.012,liner?metal:soft,.004);
  if(rich&&spec.aisle){if(obs){for(const x of[W*.16,W*.84])line(x-.07,H*.5,x+.07,H*.5,.012,.006,a)}
   if(flight)for(let i=0;i<3;i++)line(.11+i*.070,H*.15,.15+i*.070,H*.21,.023,.006,a);
   if(liner)for(const x of[.105,W-.12])bead(x,.015,x+.012,H-.015,a,.006)}
 }else if(kind==='ceiling'&&!spec.fixtureOnly){
  const treatment=resolveCeiling(spec.ceilingTreatment),B=spec.bay?.bounds||[0,0,W,H],options=spec.bay||{lower:treatment==='clean'?null:[[0,H]],small:true,cover:treatment==='service'};
  const push=(P,col,t,lit)=>{const Q=P.map(([u,v,d])=>[u-B[0],v-B[1],d]);poly(Q,col,t,lit?lights:solid,Q.map(([u,v])=>[u/W,1-v/H]))};
  const result=emitCeilingBay(push,B,{...options,look,lit:!spec.unlit});
  return {kind,lamp:result.lamp||null,cover:result.cover||null,solidTriangles:((solid.ix?.length||0)-g0)/3,lightTriangles:sinks.light&&sinks.light!==solid?(sinks.light.ix.length-l0)/3:0};
 }else if(kind==='ceiling'){
  const back=spec.fixtureOnly?0:.036,short=Math.min(W,H),cx=W/2,cy=H/2;
  const saddle=liner&&rich&&!spec.unlit;
  if(spec.fixtureOnly&&!saddle){const span=spec.mountGap??.46;for(const x of[W*.31,W*.69])slab(x-.055,cy-.15,x+.055,cy+.15,-span,back+.009,.006,metal,K.metal,.012)}
  if(spec.unlit){}else if(obs){
   const rx=W*.41,ry=H*.36,n=rich?24:20,wide=Math.min(.14,short*.085);oval(cx,cy,rx,ry,wide,back+.075,dark,K.plain,solid,0,TAU,n);oval(cx,cy,rx-wide*.19,ry-wide*.19,wide*.29,back+.079,lt,K.lens,lights,0,TAU,n);
   for(const cut of[0,wide]){const ring=Array.from({length:n},(_,i)=>[cx+(rx-cut)*Math.cos(i*TAU/n),cy+(ry-cut)*Math.sin(i*TAU/n)]);connect(ring,ring,back+.001,back+.075,cut?dark:metal)}
   if(rich){oval(cx,cy,rx*.73,ry*.73,.026,back+.05,metal,K.metal,solid,0,TAU,28);
    for(let j=0;j<8;j++){const t=j*TAU/8;line(cx+Math.cos(t)*(rx-wide-.018),cy+Math.sin(t)*(ry-wide-.018),cx+Math.cos(t)*(rx-wide-.126),cy+Math.sin(t)*(ry-wide-.126),.023,back+.035,a)}
    slab(cx-W*.14,cy-H*.09,cx+W*.14,cy+H*.09,back+.02,back+.073,.023,soft,K.slots,.065)}
  }else if(liner){const U=W*.25,V=H*.14;
   slab(cx-U-.12,cy-V-.105,cx+U+.12,cy+V+.105,back,back+.068,.036,f,K.quiet,.14);
   slab(cx-U-.047,cy-V-.047,cx+U+.047,cy+V+.047,back+.068,back+.101,.024,metal,K.metal,.10);
   const L=xyVerts(cx-U,cy-V,cx+U,cy+V,.09);face(L,back+.108,lt,K.lens,lights);
   if(saddle){
    // Set each ceiling clip astride the housing. The joint across
    // the glass lines up with the clip and ends in the metal bezel.
    for(const s of [-1,1]){
     const x=cx+s*U*.78,foot=V+.158;
     slab(x-.056,cy-foot,x+.056,cy+foot,-(spec.mountGap??.46),back+.076,.01,soft,K.metal,.018);
     q(x-.014,cy-V-.013,x+.014,cy+V+.013,back+.112,metal);
    }
   }
  }else if(flight){
   slab(W*.12,H*.20,W*.88,H*.80,back,back+.065,.033,soft,K.access,.105);
   for(const y of[H*.32,H*.61]){q(W*.21,y-.022,W*.79,y+.126,back+.068,dark);q(W*.24,y,W*.76,y+.098,back+.070,lt,K.lens,lights);
    if(rich)for(let i=0;i<4;i++)q(W*(.298+i*.132),y-.014,W*(.298+i*.132)+.023,y+.117,back+.083,metal)}
   if(rich){q(W*.138,H*.43,W*.195,H*.55,back+.07,a);q(W*.81,H*.43,W*.868,H*.55,back+.07,a)}
  }else {slab(W*.13,H*.32,W*.87,H*.68,back,back+.074,.04,metal,K.metal,.09);q(W*.18,H*.395,W*.82,H*.605,back+.078,lt,K.lens,lights)}
 }else if(kind==='cove'){
  // Mount above the head of the highest opening. Join both faces at a corner.
  const pr=[[0,.013,dark],[H*.16,.045,metal],[H*.47,.071,f],[H*.61,.069,liner?metal:soft],[H*.78,.099,soft],[H,.104,f]];
  for(let i=1;i<pr.length;i++){const [v,d]=pr[i-1],[V,D,c]=pr[i];poly([[0,v,d],[W,v,d],[W,V,D],[0,V,D]],c)}
  if(rich&&W>.8&&obs)q(W*.10,H*.25,W*.65,H*.37,.071,lt,K.lens,lights);
 }else if(kind==='apron'){
  if(W>.16&&H>.10){slab(.013,.015,W-.013,H-.015,.008,.044,.014,f,flight?K.access:K.quiet,.035);q(0,0,W,Math.min(H*.20,.085),.051,dark,K.metal);
  if(rich&&W>.64&&H>.23){const wd=W*(liner?.62:.41);
   slab(W*.5-wd*.5,H*.31,W*.5+wd*.5,H*.74,.047,.065,.009,liner?soft:metal,obs||flight?K.slots:K.quiet,.022);
   if(liner)bead(W*.5-wd*.50,H*.698,W*.50+wd*.50,H*.725,metal,.068);
   if(flight)q(W*.135,H*.39,W*.135+.073,H*.51,.052,a)}}
 }else if(kind==='corner'||kind==='end'){
  // Put this on each exposed face of a corner. Chamfer is behind the clear walk.
  slab(.001,0,W-.001,H,.015,.071,.018,f,K.quiet,.023);bead(W*.27,.035,W*.44,H-.035,metal,.074);
  if(kind==='end')poly([[W,0,.071],[W,0,-.040],[W,H,-.040],[W,H,.071]],metal,K.metal);
 }else if(kind==='junction'){
  // Center plate at an elbow or tee. Supply the actual outgoing arms.
  q(0,0,W,H,.003,f,K.deck);const dirs=spec.arms||['N','E'];const m=Math.min(W,H),w=m*.027,cx=W/2,cy=H/2;
  for(const arm of dirs){const end={N:[cx,H],S:[cx,0],E:[W,cy],W:[0,cy]}[arm];if(!end)throw Error('Bad junction arm '+arm);line(cx,cy,...end,w,.006,metal)}
  if(rich){const n=obs?24:8;oval(cx,cy,m*.13,m*.13,m*.016,.008,metal,K.plain,solid,0,TAU,n)}
 }
 return {kind,solidTriangles:((solid.ix?.length||0)-g0)/3,lightTriangles:sinks.light&&sinks.light!==solid?(sinks.light.ix.length-l0)/3:0};
}
