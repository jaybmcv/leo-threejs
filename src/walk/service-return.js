import {ROOM_ENTRY_HEIGHT} from '../v2/room-entries.js';
import {fonts,paint} from '../album.js';

// The street already carries the room name, symbol and approach mark.
// Read the light bar on the way back from the cabinet.
// Nothing spans the original doorway below its head.
export function bayReturn(shop,room,compact){
 const {width,center}=room.door;
 const length=center[0]-Math.min(...room.polygon.map(([x])=>x));
 const {rect,polygon}=shop.upright(0,length,0,-1);
 const j=width*.5+.006,h=ROOM_ENTRY_HEIGHT;
 const badge=shop.sheet(g=>hall(g,compact));
 for(const s of [-1,1]){
  const bar=(c,a,b,t,k,d)=>rect(c,s*j+(s>0?a:-b),t,s*j+(s>0?b:-a),k,d);
  // The trolley scuffs the lower half of the post. A replaceable
  // stainless shoe covers it, under the existing wall rail.
  bar('ocean',0,.187,.018,h+.114,.067);
  bar('ink',0,.131,.018,h+.101,.074);
  bar('paper',.019,.113,.296,h-.217,.086);
  bar('flight',.029,.070,.359,h-.45,.088);
  bar('key',0,.218,.036,.387,.096);
  bar('sky',.012,.199,.082,.356,.101);
  bar('flight',.013,.201,.291,.338,.107);
  bar('ink',.041,.067,.248,.274,.112);
  bar('ink',.161,.185,.248,.274,.112);
  bar('sky',.017,.112,h-.195,h+.034,.091);
  bar('ink',.01,.142,h-.259,h-.205,.109);
 }
 rect('key',-j-.174,h+.008,j+.174,h+.152,.114);
 rect('flight',-j-.115,h+.032,j+.128,h+.128,.117);
 rect('ink',-j-.115,h+.032,j+.128,h+.074,.12);
 // In the shallow phone rooms the way out sits over the left
 // jamb. Keep the whole word on the bar when approaching from
 // the left, clear of the map and the controls.
 rect('opal',-j+.226,h+.046,j-.226,h+.087,.1225);
 const a=compact ? -1.073 : -.467,top=h+(compact ? .191 : .262);
 polygon('ink',[[a,h+.012,.125],[a+.956,h+.012,.125],[a+.956,top-.081,.125],
  [a+.88,top,.125],[a,top,.125]]);
 rect(badge(4,4,502,119),a+.015,h+.022,a+.869,top-.011,.131);
 // A heel strike on the shoe nearest the nose of the trolley.
 polygon('paper',[[j+.017,.179,.108],[j+.124,.225,.108],[j+.061,.218,.108]]);
 polygon('ink',[[j+.043,.152,.109],[j+.104,.182,.109],[j+.052,.17,.109]]);
}

function hall(g,compact){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 g.fillStyle=paint.mint;g.fillRect(8,9,112,108);
 g.strokeStyle=paint.key;g.lineWidth=13;
 g.beginPath();g.moveTo(64,98);g.lineTo(64,31);
 g.moveTo(31,64);g.lineTo(64,31);g.lineTo(97,64);g.stroke();
 g.font=(compact?'900 128px ':'900 104px ')+fonts.title;
 g.fillStyle=paint.paper;g.fillText('HALL',155,compact?111:102,327);
}
