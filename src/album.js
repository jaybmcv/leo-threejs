// Screen colours. Keep them in sRGB for the sign painter and CSS. WebGL
// gets linear values, printed after the photographic tone curve.
import {Color} from 'three';

export const paint=Object.freeze({
 weft:'#18404A',current:'#2D5158',ripple:'#406163',
 // The flat overhead field and its return sit below the opals. Light
 // stocks receiving MIN shadows have all three channels at or above
 // lavender so a cast can replace their hue without losing dark print.
 underside:'#93ABC5', returnFace:'#B0C3D2', warmPool:'#FFE6C7',
 limestone:'#E6D9C6', seaSalt:'#BBCBCF', oyster:'#DFD0C6', heather:'#D3C8DC', celadon:'#CFE7D2', sunleaf:'#FFF0D6',
 flight:'#C1CDD5', vellum:'#E7DAC7', causeway:'#AEBCCA',
 vapour:'#A1BEB9', mist:'#CBDBD1', atriumHaze:'#96AEC3',
 enamel:'#D2D3D1', ash:'#ECDBC6', fawn:'#DFCBC6', beech:'#DDCBC6', stoneware:'#D2CCC6', flax:'#DED2C8', chalkBlue:'#C7CFDA',
 pewter:'#C3C7C6', custard:'#F4E7D5', biscuit:'#D1BDA1', tuck:'#B88D69',
 bookCloth:'#AFB4B4', linen:'#D2CCB9', watchBlue:'#576B90', bearing:'#AAB6CF',
 // Table hardware follows the room's original brass and mist finishes.
 bog:'#171B1C',patina:'#435251',brass:'#B29755',gilt:'#E7CD89',baize:'#243439',
 stalls:'#38244F', velvet:'#1C1A23', claret:'#452537', garnet:'#713848', clay:'#C98B65', oak:'#EDBF89', plum:'#86576A',
 orange:'#F85800', lit:'#FF802C', paper:'#F4F0E8', ink:'#0A242B', key:'#18203A',
 lavender:'#AAA3C6', sky:'#718EAD', teal:'#48BCB4', mars:'#C41E3A',
 dust:'#FF7850', ochre:'#FFC47B', shade:'#4A5279', porcelain:'#DFE1E4',
 opal:'#FFFCEB', chalk:'#FFFADE', violet:'#777BA2', ocean:'#24415A', frost:'#9FF5DF',
 citron:'#FFDC6C', sand:'#EAC59D', roseClay:'#C9988D', cedar:'#A7644B', walnut:'#563C47', mint:'#A7DDCA', pine:'#26635E', leaf:'#55A87A', shoot:'#ACCF72',
});
export const fonts=Object.freeze({title:'Archivo',body:'Sora',label:'"JetBrains Mono"'});
export function rgb(name){
 return 'vec3('+new Color(paint[name]).toArray().map(n=>n.toFixed(6)).join(',')+')';
}
export const inkScale={value:1};
