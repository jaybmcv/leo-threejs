// The solar vector points aft. No direct sun is assigned to these interior
// receivers. Use local diffusers, with a finite footprint in lamp space.
export const canopy=[169,180];
export const gantries=[-28,-13,0,13,28];
export const outlets=[4,14,24,32];
// Same station and passenger aisle offsets as arrival-bridge-fields.js.
const arrival=[[2,-1.9],[11,-1.9],[4,-11.2],[8,-11.2],[8,7.4],[11,7.4]]
 .map(([i,z])=>[-141+(i-.5)*4.285,-52.5175106+z]);
export const fittings={
 canopy:{owner:'bridge-fittings',centres:canopy.map(x=>[x,0]),turn:.525},
 apron:{owner:'bay-fittings',centres:gantries.flatMap(x=>outlets.flatMap(z=>[[184+x,z],[184+x,-z]]))},
 opal:{owner:'arrival-bridge-fields',centres:arrival},
 panel:{owner:'ship-print',spacing:[6.24,5.3]}
};
export const pools=[
 ['canopy',1.38,7.24],['apron',3.2,2.4],['opal',3.4,1.65],['panel',1.86,1.07]
].map(([source,x,z])=>({source,half:[x,z],receiver:'floor'}));

export function poolMask(id,receiver='floor'){
 const p=pools.find(p=>p.source===id),s=fittings[id];
 if(!p||!s?.owner||receiver!=='floor'||p.receiver!==receiver||!p.half.every(x=>x>0))
  throw Error('Unregistered floor light '+id+' on '+receiver);
 const pair=a=>'vec2('+a.map(x=>x.toFixed(5)).join(',')+')';
 const code=q=>{
  const r=s.turn?('mat2('+[Math.cos(s.turn),Math.sin(s.turn),-Math.sin(s.turn),Math.cos(s.turn)].join(',')+')*'):'';
  return 'dot(pow(abs('+r+'('+q+'))/'+pair(p.half)+',vec2(4.)),vec2(1.))';
 };
 if(id==='apron'){
  const nearest=(axis,values)=>values.map(v=>'abs('+axis+'-'+v.toFixed(3)+')').reduce((a,b)=>'min('+a+','+b+')');
  return '(1.-smoothstep(.97,1.03,'+code('vec2('+nearest('p.x',gantries.map(x=>184+x))+','+nearest('abs(p.z)',outlets)+')')+'))';
 }
 const terms=s.spacing?[code('mod(p.xz+.5*'+pair(s.spacing)+','+pair(s.spacing)+')-.5*'+pair(s.spacing))]:
  s.centres.map(c=>code('p.xz-'+pair(c)));
 return '(1.-smoothstep(.97,1.03,'+terms.reduce((a,b)=>'min('+a+','+b+')')+'))';
}
