// Metres above the deck. The Linen bench ends at 1.38, with
// a pencil at 1.413. The rear rack fits two 274 mm bottles
// between three 47 mm shelves. The supports stop below the name.
export const linenShelves=[1.51,1.85,2.19];
export const linenHeaderTop=linenShelves[2]+.60;

// Over-shelf containers are the ten-sided jars in dressServiceRooms.
// Keep the original axis at the back of the shelf. Roll the printed
// sleeve over the two cheeks. The front face clears the original label
// by 2.5 mm on desktop. The phone inset uses the same section
// compressed along the depth of the rack.
const body=[[-.066,.192],[-.066,.285],[-.048,.333],[.048,.333],[.066,.285],[.066,.192]];
const cap=[[-.046,.215],[-.039,.302],[.039,.302],[.046,.215]];
const wrap=[.985,.945,.88,.12,.055,.015];
// Both ends of a printed seam have the same UV. Share them, keeping
// the triangle order of the separate rectangles and the lid's return.
const sides=[];
for(let k=0;k<2*(body.length-1);k+=2)sides.push(k,k+2,k+3,k,k+3,k+1);

export function rackJar({polygon,rect},u,foot,film,contents,seal,grip,backCast=false){
 const ring=(profile,a,b,lid,print)=>{
  if(print){
   const roll=[];
   for(let j=0;j<profile.length;j++){
    const [x,d]=profile[j],s=wrap[j];
    roll.push([u+x,a,d,0,s],[u+x,b,d,1,s]);
   }
   polygon(print,roll,sides);
  }else for(let j=1;j<profile.length;j++){
   const [l,d]=profile[j-1],[r,e]=profile[j];
   if(grip&&j===2){
    rect(grip,u+l,a,u+r,b,d);
    continue;
   }
   const enamel=!seal&&j===2?'sky':'ink';
   polygon(enamel,[[u+l,a,d],[u+r,a,e],[u+r,b,e],[u+l,b,d]]);
  }
  polygon(lid,profile.map(([x,z])=>[u+x,b,z]));
 };
 // The housekeeping lamp points into a dark return. Use the
 // deeper step of that steel and keep the foot against the jar.
 if(backCast)polygon('ink',[[u-.048,foot,.333],[u+.048,foot,.333],[u+.119,foot,.251],[u+.034,foot,.164]]);
 else polygon('lavender',[[u-.054,foot,.328],[u+.082,foot,.376],[u+.114,foot,.264],[u-.047,foot,.23]]);
 ring(body,foot,foot+.222,contents,film);
 ring(cap,foot+.222,foot+.274,'sky');
 if(seal){
  const width=grip ? .019 : .029;
  rect(seal,u-width,foot+.239,u+width,foot+.263,.303);
 }
}
