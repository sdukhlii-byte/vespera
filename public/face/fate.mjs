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
// The same in two or three words, as in the ads.
export const hints={Wood:'plans ahead',Fire:'starts things',Earth:'keeps promises',Metal:'has standards',Water:'is easy to talk to'}
export const typeNames=Object.keys(hints)
const drawn={Wood:'M12 21V9M12 14c-4 0-6-2-6-6 4 0 6 2 6 6zM12 11c0-4 2-7 6-7 0 4-2 7-6 7z',Fire:'M12 21c-4 0-6-2.500-6-6 0-4 4-5 4-11 4 2 8 6 8 11 0 3.500-2 6-6 6zM12 21c-2 0-3-1.500-3-3 0-2 2-2.500 3-5 1 2.500 3 3 3 5 0 1.500-1 3-3 3z',Earth:'M2 19l6-9 4 6 3-4 7 7zM6.500 12.200l1.500 1.300 1.500-1',Metal:'M12 3l7 4.500v9L12 21l-7-4.500v-9zM5 7.500l7 4 7-4M12 11.500V21',Water:'M12 3c4 5 6 8 6 11.500A6 6 0 016 14.500C6 11 8 8 12 3zM9 15a3 3 0 003 3'}
export const typeIcon=type=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${drawn[type]}"/></svg>`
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
