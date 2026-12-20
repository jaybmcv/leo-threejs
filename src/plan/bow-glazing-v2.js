// The cockpit bow (Jay, 2026-11-06): the bridge, the voyage forum and the nose commons cafes trade their regular 3 m panes
// at a 3.3 m pitch for a few wide, round-cornered panes, drawn from his reference and measured on the hull. Each entry
// lists a patch's openings in its own chart ([u0,u1,y0,y1,radius]; the head and cafe charts run u along +z, the side rows
// along +x). A side row keeps its regular windows aft of keepBelow, so only its forward end changes. The observation
// lounge (its own carrier over the shoulders) is not here yet.
const R=.6,SILL=.5,TOP=2.7,pane=(u0,u1)=>[u0,u1,SILL,TOP,R];
// A centre pane and mirrored flanks, port to starboard.
const centred=(c,...flanks)=>[...flanks.map(([a,b])=>pane(-b,-a)).reverse(),pane(-c,c),...flanks.map(([a,b])=>pane(a,b))];
const NOSE=centred(3.4,[5.9,10.2]),BRIDGE_SIDE={keepBelow:175,openings:[[176,186,SILL,5.4,R]]};
// From the off-axis crew door the forward ray crosses the shoulder at
// x 183.16. Keep 38 cm to the join, the original sill and every other bay.
// On centreline the ray rises to 3.53 m and the disc spans the old head.
const windscreen=[pane(-19.4,-9.9),[-7.4,7.4,SILL,6.35,R],pane(9.9,19.4)];
export const BOW_GLAZING={
 'd20-bridge-9--head':{openings:windscreen},
 'd20-bridge-9--side-1-0':BRIDGE_SIDE,
 'd20-bridge-9--side1-1':BRIDGE_SIDE,
 'd16-voyage-forum-bow--head':{openings:centred(10.7,[15.5,25.8])},
 ...Object.fromEntries(Array.from({length:10},(_,i)=>['nose-commons-'+String(i+1).padStart(2,'0'),{openings:NOSE}])),
};
// Every opening of a profiled patch must sit on actual skin and lining across its whole extent (the glass grid samples
// every 0.25 m node of its bounding rect), so a pane that does not fit fails the build instead of quietly vanishing.
export function bowOpenings(p,depth){const profile=BOW_GLAZING[p.id];if(!profile)return null;
 for(const o of profile.openings){const nx=Math.ceil((o[1]-o[0])/.25),ny=Math.ceil((o[3]-o[2])/.25);
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=o[0]+(o[1]-o[0])*i/nx,y=o[2]+(o[3]-o[2])*j/ny;try{depth(p.surface,u,y);depth(p.inner,u,y);}catch(e){throw Error('Bow pane '+p.id+' '+JSON.stringify(o)+' leaves the skin at '+[u,y].map(v=>v.toFixed(2)),{cause:e});}}}
 return profile;}
export const isBowOpening=(p,r)=>!!BOW_GLAZING[p.id]?.openings.some(o=>o.length===r.length&&o.every((v,i)=>Math.abs(v-r[i])<1e-9));

// The three bow charts retire the old 3.7 m distribution lid *outside*
// their fixed depths. Where the charts meet there is also a narrow spine
// inside the room, from the recessed transom to the head chart. The room
// has its own 9 m ceiling here. Only the distribution lid takes this cut.
export function bridgeLightwell(layout){
 const id='d20-bridge-9';
 const patches=layout.hullPrototypes.prototypes;
 const head=patches.find(p=>p.id===id+'--head');
 if(!head)return [];
 const port=patches.find(p=>p.id===id+'--side-1-0');
 const starboard=patches.find(p=>p.id===id+'--side1-1');
 const room=layout.rooms.find(r=>r.id===id);
 if(!room||!port||!starboard)return [];
 const aft=room.polygon[0][0],v1=head.fixedV;
 const rect=[-port.fixedV-.01,starboard.fixedV+.01,3.63,3.73];
 return [{p:head,rect,v0:aft,v1:v1+.01,ignoreOwner:true}];
}

// Only the opaque liner ends exactly on its neighbour's chart. The
// standard room cutter bites 230 mm back from that plane to clear the
// distribution wall. Here that exposes the outside ceramic through the
// shoulder. Keep both cuts for the inner cheeks and the entry returns.
export function flightLiningCuts(p,cuts){
 if(!p.id.startsWith('d20-bridge-9--side'))return cuts;
 return cuts.filter(c=>c.p.id!=='d20-bridge-9--head'||p.rect[1]>c.p.fixedV+1e-6);
}

// The distant deck roof and the haze roof share a footprint. The room mask
// stops at the pressure lining. In a recessed pane the reveal continues all
// the way to the outer skin, so a slice of proxy roof can hang in the glass.
// Take that last bite only where a real aperture crosses the proxy.
export function flightApertureFootprints(p,lo,hi){
 if(!p.id.startsWith('d20-bridge-9--'))return [];
 const {origin,u,v}=p.chart,project=(a,b)=>[0,2].map(i=>origin[i]+a*u[i]+b*v[i]);
 const masks=[];
 for(const [a,b,base,top] of p.openings){
  if(lo>=origin[1]+top||hi<=origin[1]+base)continue;
  const far=p.surface.reduce((m,t)=>Math.max(m,...t.map(q=>q[2])),p.fixedV)+.01;
  masks.push([project(a,p.fixedV),project(b,p.fixedV),project(b,far),project(a,far)]);
 }
 return masks;
}
