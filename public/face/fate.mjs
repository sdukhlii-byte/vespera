// Two parts of Chinese face reading behind the offer: the five face types (who fits the reader)
// and the age map (when a new stretch of life begins). The price page, the book and the prompt
// in face.mjs all take them from here.
import {signature} from './portrait.mjs'
// Rows: how the outline narrows to the jaw (a lot, gently, hardly). Columns: how long the lower
// half of the face runs (short, middle, long). Both are categories the server already has.
const types=[['Fire','Fire','Wood'],['Water','Metal','Wood'],['Water','Earth','Earth']]
export const typeOf=shape=>types[shape[9]][shape[10]]
export const faceType=values=>typeOf(signature(values))
export const an=type=>(type==='Earth'?'an ':'a ')+type
// The cycle of the five elements: water feeds wood, wood feeds fire and so on, and each one
// has another that wears it down.
export const feeds={Wood:'Water',Fire:'Wood',Earth:'Fire',Metal:'Earth',Water:'Metal'}
export const drains={Wood:'Metal',Fire:'Water',Earth:'Wood',Metal:'Fire',Water:'Earth'}
export const natures={
 Wood:'plans ahead, wants to grow, says what should change',
 Fire:'quick, warm, lively, starts things and gets bored',
 Earth:'steady, keeps promises, feeds people, moves slowly',
 Metal:'clear, tidy, holds high standards, says little and means it',
 Water:'easy to talk to, adapts, listens, hard to pin down'
}
// Which part of the face each stretch of life belongs to, and what readers look for there.
export const stages=[
 {from:15,to:30,place:'forehead',about:'where you come from and what you start'},
 {from:31,to:34,place:'brows',about:'the people beside you, friends and rivals'},
 {from:35,to:40,place:'eyes',about:'what you want and who you want it with'},
 {from:41,to:50,place:'nose',about:'money and trusting your own judgment'},
 {from:51,to:60,place:'mouth',about:'what you say, ask for and enjoy'},
 {from:61,to:75,place:'jaw',about:'home and what you decide to keep'}
]
export const span=s=>s.from+' to '+s.to
export const validAge=v=>Number.isInteger(v)&&v>=18&&v<=99
export function years(age){
 const i=stages.findLastIndex(s=>age>=s.from)
 return {now:stages[i],next:stages[i+1]}
}
export const moneyYears=stages[3]
