import {fonts,paint} from '../album.js';

// Two blades are hanging to dry. The bare clip and the remaining
// outline go with the small glass blade on the counter.
export function wingTools(walls,half){
 const rack=walls.upright(-half,3,1,0);
 const marks=walls.sheet(labels);
 // The blade stamp fits at the end of the other sign's sheet. Keep
 // all 251 texels across BLADES even on the oblique hall approach.
 const refill=walls.inset(g=>{
  stencil(g,'REFILL',320);
  bladeStamp(g);
 });
 rail(rack,marks,refill(322,2,188,124));
 squeegee(rack,-.574,.188,.535,'sky',-.059);
 squeegee(rack,.584,.264,.66,'sand',.009);
 // Keep the 01 ticket intact at the close stop. Give the two long
 // boards a full sheet height each for the grazing approach.
 dispenser(walls.upright(half,3,-1,0),walls.sheet(dosage),refill(3,2,314,124));
}

function rail({rect,polygon},marks,die){
 const trim=(tone,l,r,b,t,d)=>polygon(tone,[[l,b+.039,d],[l+.039,b,d],
  [r-.03,b,d],[r,b+.03,d],[r,t,d],[l,t,d]]);
 trim('lavender',-.943,1.009,1.814,2.083,.061);
 trim('ink',-.978,.99,1.846,2.112,.075);
 trim('sky',-.969,.982,1.885,2.104,.084);
 rect('paper',-.96,2.071,.977,2.102,.087);
 rect('key',-.92,1.898,.94,1.923,.089);
 for(const x of [-.907,.914]){
  rect('ink',x-.017,1.948,x+.017,1.982,.091);
  rect('paper',x-.014,1.967,x+.008,1.975,.092);
 }
 // Keep the cap and both screws visible around the plate.
 rect(die,-.804,1.871,-.098,2.092,.104);
 rect(marks(2,2,251,124),-.098,1.871,.816,2.092,.104);
 for(const x of [-.574,0,.584]){
  rect('key',x-.059,1.776,x+.059,1.919,.097);
  rect('sky',x-.052,1.797,x+.044,1.891,.101);
  if(!x)continue;
  rect('flight',x-.028,1.809,x+.024,1.868,.107);
 }
 // Trace of the missing blade. Tuck the handle behind its ticket
 // and meet the narrow blue slot below it.
 rect('ocean',-.031,1.419,.031,1.793,.064);
 rect('flight',-.019,1.428,.019,1.798,.068);
 rect('ocean',-.186,1.371,.178,1.433,.069);
 rect('flight',-.173,1.383,.165,1.421,.073);
 // A clip and tag in the same mint as the GLASS tray.
 polygon('ink',[[-.138,1.534,.107],[.138,1.551,.107],
  [.138,1.684,.107],[-.138,1.667,.107]]);
 rect('key',-.015,1.609,.017,1.828,.103);
 const slip=marks(260,2,250,124);
 polygon(slip,[[-.129,1.545,.109,0,0],[.129,1.562,.109,1,0],
  [.129,1.674,.109,1,1],[-.129,1.657,.109,0,1]]);
 rect('ocean',-.029,1.65,.033,1.703,.117);
 rect('flight',-.02,1.66,.019,1.689,.12);
 rect('paper',-.015,1.678,.013,1.687,.127);
}

function squeegee({polygon},x,edge,length,band,tilt){
 const at=(l,t,d)=>[x+l-t*tilt,1.861-t-tilt*l,d];
 function cut(tone,l,r,t,b,d){
  polygon(tone,[at(l,b,d),at(r,b,d),at(r,t,d),at(l,t,d)]);
 }
 cut('lavender',-.012,.076,.051,length+.027,.057);
 cut('lavender',-edge+.035,edge+.035,length-.012,length+.055,.057);
 cut('ink',-.046,.046,0,.276,.112);
 cut(band,-.035,.033,.014,.266,.116);
 cut('ocean',-.046,.046,.19,.249,.122);
 cut('paper',-.025,-.01,.04,.166,.124);
 cut('ink',-.026,.026,.276,length-.068,.107);
 cut('sky',-.021,.013,.276,length-.068,.111);
 cut('paper',-.015,-.003,.276,length-.068,.114);
 cut('ink',-edge,edge,length-.046,length+.021,.1);
 cut('teal',-edge+.007,edge-.007,length-.006,length+.015,.104);
 cut('flight',-edge+.029,edge-.034,length-.04,length-.018,.105);
 cut('ink',-.061,.061,length-.097,length-.02,.119);
 cut(band,-.051,.048,length-.088,length-.04,.121);
}

function stencil(g,word,w){
 g.fillStyle=paint.key;g.fillRect(0,0,w,128);
 g.save();
 g.fillStyle=paint.paper;g.font='900 123px '+fonts.title;
 g.textAlign='center';g.fillText(word,w*.5,108,w*.916);
 g.restore();
}

// Centre the plate over the clips. The blade at its near end fits
// behind the jamb with the whole word visible from outside.
function bladeStamp(g){
 g.save();
 g.fillStyle=paint.key;g.fillRect(320,0,192,128);
 g.fillStyle=paint.sky;g.fillRect(503,22,4,84);
 g.translate(412,64);g.scale(.91,1.8);g.rotate(-.148);
 g.fillStyle=paint.teal;g.fillRect(-63,-19,126,5);
 g.fillStyle=paint.paper;g.fillRect(-61,-11,122,6);g.fillRect(-10,-9,20,17);
 g.fillRect(-14,6,28,15);g.fillRect(-58,-1,4,11);g.fillRect(-48,-1,4,15);
 g.restore();
}

function labels(g){
 stencil(g,'BLADES',256);
 g.fillStyle=paint.mint;g.fillRect(258,0,254,128);
 g.fillStyle=paint.key;g.font='900 86px '+fonts.title;
 g.fillText('01',278,104,83);
 g.fillRect(383,24,5,84);
 // The blade icon has the same three ridges as the loose grip.
 g.fillRect(410,33,80,13);
 g.fillRect(435,44,30,13);
 g.fillRect(445,46,10,59);
 g.fillStyle=paint.teal;g.fillRect(403,22,94,11);
 for(const y of [78,90,102])g.fillRect(440,y,20,6);
}

// 02 is down to its reserve at the counter. The tank supplies the
// measure through the high line. The cup is waiting under the spout.
function dispenser({rect,polygon},print,refill){
 const tube=(c,b,t,d)=>rect(c,-1.36,b,.038,t,d);
 tube('lavender',1.858,1.925,.056);
 tube('key',1.886,1.96,.061);
 tube('sky',1.902,1.95,.065);
 tube('paper',1.934,1.948,.069);
 for(const x of [-.984,-.408]){
  rect('ink',x-.039,1.842,x+.04,1.999,.074);
  rect('flight',x-.019,1.887,x+.013,1.97,.078);
 }
 rect(refill,-1.072,1.935,-.282,2.167,.096);
 // Refill tank, with shoulders, clips and a sight glass.
 const body=(tone,x,b,r,t,d)=>polygon(tone,[[x,b,d],[r,b,d],[r,t-.072,d],
  [r-.108,t,d],[x+.106,t,d],[x,t-.072,d]]);
 body('lavender',-1.69,1.199,-1.191,2.061,.059);
 body('ink',-1.64,1.222,-1.136,2.102,.073);
 body('flight',-1.615,1.256,-1.157,2.072,.08);
 rect('sky',-1.265,1.258,-1.159,1.981,.085);
 rect('ink',-1.506,2.077,-1.272,2.181,.09);
 rect('teal',-1.486,2.119,-1.292,2.16,.096);
 for(const h of [1.293,1.929]){
  rect('key',-1.674,h,-1.107,h+.071,.089);
  rect('sky',-1.665,h+.026,-1.122,h+.054,.093);
 }
 rect(print(2,3,235,122),-1.611,1.645,-1.165,1.88,.108);
 rect('key',-1.566,1.422,-1.214,1.529,.095);
 rect('mint',-1.552,1.452,-1.236,1.518,.105);
 for(let i=0;i<3;i++)rect('ink',-1.47+i*.082,1.451,-1.463+i*.082,1.479,.111);
 // Keep the nozzle clear of the rim. A first pour sits below line 1.
 rect('lavender',-.24,1.29,.17,2.026,.055);
 rect('key',-.215,1.325,.204,2.073,.074);
 rect('flight',-.196,1.36,.177,2.061,.082);
 rect('ocean',-.156,1.452,.143,1.834,.087);
 rect('key',-.126,1.797,.11,1.985,.09);
 rect('sky',-.112,1.852,.098,1.975,.094);
 rect('ink',-.04,1.747,.018,1.821,.095);
 rect('teal',-.034,1.753,.009,1.815,.098);
 rect('key',-.196,1.398,.19,1.488,.1);
 rect('paper',-.194,1.455,.177,1.477,.107);
 // Pressed foot, wide collar and a loop on the right.
 rect('ink',.041,1.533,.156,1.692,.106);
 rect('flight',.07,1.548,.142,1.681,.107);
 rect('ocean',.07,1.565,.121,1.669,.109);
 const cup=(tone,m,d)=>polygon(tone,[[-.11+m,1.471+m,d],[.057-m,1.471+m,d],
  [.087-m,1.717-m,d],[-.141+m,1.717-m,d]]);
 cup('ink',0,.111);
 cup('paper',.009,.113);
 rect('key',-.159,1.702,.095,1.724,.115);
 rect('flight',-.149,1.713,.086,1.721,.117);
 // In a close view each graduation is taller than the old shared
 // print. Reserve the whole height for each number and rule the
 // level marks in the same enamel as the frame.
 for(let i=0;i<2;i++){
  const mark=1.582+i*.08;
  rect(print(247+134*i,2,124,124),-.106,mark-.034,-.033,mark+.034,.118);
  rect('ocean',-.026,mark-.004,.052,mark+.004,.118);
 }
 rect('ocean',-.012,1.62,.052,1.624,.118);
 // A level meniscus between two sloping walls. Follow the inner
 // shoulder down to the foot, including through the shaded half.
 const left=h=>-.101-.031*(h-1.48)/.228;
 const right=h=>.048+.03*(h-1.48)/.228;
 const fill=(tone,lo,hi)=>polygon(tone,[
  [left(lo),lo,.12],[right(lo),lo,.12],[right(hi),hi,.12],[left(hi),hi,.12]
 ]);
 fill('teal',1.48,1.509);
 fill('mint',1.509,1.541);
 polygon('paper',[[left(1.525)+.009,1.525,.124],[-.069,1.525,.124],
  [-.066,1.535,.124],[left(1.535)+.009,1.535,.124]]);
}

function dosage(g){
 g.fillStyle=paint.key;g.fillRect(0,0,241,128);
 g.fillStyle=paint.paper;g.font='900 48px '+fonts.title;
 g.fillText('BASIN',36,109,170);
 g.fillStyle=paint.mint;g.fillText('02',85,58,73);
 for(const x of [35,171])g.fillRect(x,33,34,8);
 g.fillStyle=paint.paper;g.fillRect(241,0,271,128);
 g.fillStyle=paint.ocean;g.font='900 109px '+fonts.label;
 g.textAlign='center';
 g.fillText('1',309,104);
 g.fillText('2',443,104);
}
