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

export function rackJar({polygon,rect},u,foot,film,contents,seal){
 const ring=(profile,a,b,lid,print)=>{
  for(let j=1;j<profile.length;j++){
   const [l,d]=profile[j-1],[r,e]=profile[j];
   if(print){
    const s=wrap[j-1],t=wrap[j];
    polygon(print,[[u+l,a,d,0,s],[u+r,a,e,0,t],[u+r,b,e,1,t],[u+l,b,d,1,s]]);
   }else{
    const enamel=!seal&&j===2?'sky':'ink';
    polygon(enamel,[[u+l,a,d],[u+r,a,e],[u+r,b,e],[u+l,b,d]]);
   }
  }
  polygon(lid,profile.map(([x,z])=>[u+x,b,z]));
 };
 polygon('lavender',[[u-.054,foot,.328],[u+.082,foot,.376],[u+.114,foot,.264],[u-.047,foot,.23]]);
 ring(body,foot,foot+.222,contents,film);
 ring(cap,foot+.222,foot+.274,'sky');
 if(seal)rect(seal,u-.029,foot+.239,u+.029,foot+.263,.303);
}
