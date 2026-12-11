// Paint a categorical finish at texel centres. Antialiasing the ID channel
// at a room boundary can encode a third, unrelated finish on the threshold.
export function writeFinishIds(image, deck, rooms, cabins, register) {
 const {width:w,height:h,data}=image, unit=576/w;
 const codes={preserve:0,white:50,liner:100,flight:150,observatory:200};
 const value=look=>deck===2&&look==='liner'?0:codes[look];
 const ids=new Uint8Array(w*h).fill(value(register.decks[deck]));
 function fill(poly,id){
  if(!poly?.length)return;
  const zs=poly.map(p=>p[1]),start=Math.max(0,Math.ceil((Math.min(...zs)+120)/unit-.5)),end=Math.min(h,Math.ceil((Math.max(...zs)+120)/unit-.5));
  for(let row=start;row<end;row++){const z=(row+.5)*unit-120,hits=[];
   for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [x0,z0]=poly[j],[x1,z1]=poly[i];if((z0>z)!==(z1>z))hits.push(x0+(z-z0)*(x1-x0)/(z1-z0));}
   hits.sort((a,b)=>a-b);
   for(let i=0;i+1<hits.length;i+=2){const a=Math.max(0,Math.ceil((hits[i]+288)/unit-.5)),b=Math.min(w,Math.ceil((hits[i+1]+288)/unit-.5));if(b>a)ids.fill(id,row*w+a,row*w+b);}
  }
 }
 for(const r of rooms)if(r.deck===deck)fill(r.polygon,value(register.rooms[r.id]??register.decks[deck]));
 for(const r of cabins)if(r.deck===deck)fill(r.polygon,codes.white);
 for(let i=0;i<ids.length;i++)data[4*i]=ids[i];
}
