const round=n=>Math.round(n*1000)/1000;
const face=(r,i)=>r.b[i]+(i%2?-1:1)*r.cut[i];
const roomMin=4.15;

// Align genuinely neighboring lengths of straight corridor, after all the
// original opposite-room clearance allowances have been applied.
export function alignDesktopFrontages(layout,specs){
 const lines=[],exceptions=[],decks=new Map(),key=(a,i)=>a.id+'/'+i;
 for(const s of specs)(decks.get(s.d)||decks.set(s.d,[]).get(s.d)).push(s);
 const cap=(s,i)=>Math.max(0,s.b[i|1]-s.b[i&~1]-roomMin-s.cut[i^1]);
 const indent=(s,i,target,why)=>{const sign=i%2?-1:1,delta=(target-face(s,i))*sign;if(delta<.035)return;
  const available=cap(s,i)-s.cut[i];if(!s.allowed[i]||s.shiftZ&&i>=2||available+.002<delta){exceptions.push({id:s.id,i,at:round(face(s,i)),target:round(target),why});return;}
  const old=face(s,i);s.cut[i]+=delta;lines.push({id:s.id,i,from:round(old),to:round(face(s,i)),why});};
 // The long service streets use a single frontage on each side. Thresholds,
 // cross streets, construction-plane thickness and protected anchor rooms are
 // respected. A distinct recessed bay more than one panel back is a new row.
 const streets=layout.circulation.corridors.filter(c=>c.kind==='public-street');
 for(const c of streets){const [a,b]=c.points;if(!a||!b)continue;const axis=Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1])?0:1,t=1-axis;if(Math.abs(a[t]-b[t])>.01)continue;
  const at=a[t],L=Math.min(a[axis],b[axis]),H=Math.max(a[axis],b[axis]),band=c.width/2;
  for(const side of [-1,1]){const i=2*t+(side<0?1:0),j=axis*2,found=[];
   for(const s of decks.get(c.deck)||[]){const n=side*(face(s,i)-at),lo=face(s,j),hi=face(s,j+1);if(n<band-.35||n>band+2.15||Math.min(hi,H)-Math.max(lo,L)<2.2)continue;found.push({s,n,lo,hi});}
   if(found.length<2)continue;const target=at+side*Math.max(...found.map(v=>v.n));for(const v of found)indent(v.s,i,target,c.id);
  }
 }
 // Continue local frontages beyond the named streets, using pairs of opaque
 // room ends across a real side passage. Do not join two sides of an atrium,
 // remote rooms across an open plaza or wing housekeeping/cabin rows.
 const links=[],add=(a,b,i)=>{if(a.allowed[i]&&b.allowed[i]&&!a.shiftZ&&!b.shiftZ)links.push({a,b,i});};
 for(const rr of decks.values())for(let ai=0;ai<rr.length;ai++)for(let bi=ai+1;bi<rr.length;bi++){
  const A=rr[ai],B=rr[bi];if(/housekeeping|^commons-|neighborhood-/.test(A.id+' '+B.id))continue;
  for(const j of [0,2]){const t=2-j;let a=A,b=B;if(face(a,j)>face(b,j))[a,b]=[b,a];const gap=face(b,j)-face(a,j+1),over=Math.min(face(a,t+1),face(b,t+1))-Math.max(face(a,t),face(b,t));
   if(gap<.65||gap>8.55||over<3.1)continue;
   for(const i of [t,t+1]){const diff=Math.abs(face(a,i)-face(b,i));if(diff>=.035&&diff<=1.44)add(a,b,i);}
  }
 }
 // Take the full straight joined line, including runs of three or more rooms.
 for(const i of [0,1,2,3]){const groups=new Map(),parent=new Map(),find=s=>parent.get(s)&&parent.get(s)!==s?find(parent.get(s)):s;
  for(const l of links.filter(l=>l.i===i)){const A=find(l.a),B=find(l.b);if(A!==B)parent.set(B,A);for(const v of [l.a,l.b])if(!parent.has(v))parent.set(v,v);}
  for(const s of parent.keys()){const r=find(s);(groups.get(r)||groups.set(r,[]).get(r)).push(s);}
  for(const list of groups.values()){const coords=list.map(s=>face(s,i)),n=(i%2?Math.min:Math.max)(...coords);if(Math.max(...coords)-Math.min(...coords)>2.65)continue;
   for(const s of list)indent(s,i,n,'adjacent room fronts');}
 }
 return {lines,exceptions};
}
