// The price page answers three questions people already have: who fits me, when does it turn,
// where does my money go. Both answers about people and years come from Mian Xiang.
import {signature,lineMap,plain} from './portrait.mjs'
// Five face types of the tradition, from how the outline narrows to the jaw and how long the
// lower half runs. Rows: narrow, gentle, full jaw. Columns: short, middle, long.
const types=[['Fire','Fire','Wood'],['Water','Metal','Wood'],['Water','Earth','Earth']]
export const faceType=values=>{const b=signature(values);return types[b[9]][b[10]]}
// Which type feeds yours and which one wears it out, in the cycle of the five elements.
export const feeds={Wood:'Water',Fire:'Wood',Earth:'Fire',Metal:'Earth',Water:'Metal'}
export const drains={Wood:'Metal',Fire:'Water',Earth:'Wood',Metal:'Fire',Water:'Earth'}
// The age map: each stretch of life has its place on the face.
const ages=[[15,'forehead'],[31,'brows'],[35,'eyes'],[41,'nose'],[51,'mouth'],[61,'jaw']]
export function years(age){
 const i=ages.findLastIndex(([from])=>age>=from)
 return {now:ages[i][1],next:ages[i+1]?.[0],then:ages[i+1]?.[1]}
}
const lock='<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>'
const row=(name,question,free,opens)=>`<div class="ask1"><small>${name}</small><strong>${question}</strong><p>${free}</p><em>${lock}<span>${opens}</span></em></div>`
export function offerPage(version,{values,age,moment}){
 const type=faceType(values),y=years(age),turn=y.next||'',money=plain(lineMap(values,1)),work=plain(lineMap(values,2)),love=plain(lineMap(values,0))
 const loveRow=row('Love','Who is right for me?',`You have ${type==='Earth'?'an Earth':'a '+type} face. In the Chinese five elements, one type brings out your best and one wears you out.`,'Your best match, how to spot them, and the type to stop picking')
 const when=turn&&row('The years ahead','When does my life change?',`Face readers give every age a place on the face. At ${age} you’re on the ${y.now}. At ${turn} you move to the ${y.then}.`,`What changes at ${turn}, and what to finish before it`)
 const cash=row('Money','Where does my money go?',money,'The leak, one rule that closes it, and your strongest money years')
 const job=row('Work','What am I made for?',work,'The role that fits you, and how to ask for more money in one sentence')
 const now=row('Right now',`“${moment}”`,'You told us this is on your mind. The book starts here.','Why it keeps happening, and what to do about it this week')
 if(version==='b')return {
  title:`One face type <em>fits yours best.</em>`,
  tags:[['you','You:',type],['match','Your match:','?']],
  intro:`<p class="lead">You have ${type==='Earth'?'an Earth':'a '+type} face. One of the five types brings out your best. One wears you out.</p>`,
  rows:`<h2>Your reading <em>answers this</em></h2>`+row('Love','Who is right for me?','Your match has a face type too. It’s in your reading, with a drawing.','Your best match, how to spot them, and where it can go wrong')+row('Love','Why do I keep picking the wrong one?',love,'The type that wears you out, and the early sign to watch for')+when+cash+job,
  button:'Show me my match'}
 return {
  title:'Your face reading <em>is ready.</em>',
  tags:[['love','♥','Your match'],['turn','⧗',turn?'Next turn at '+turn:'Your years now'],['money','✦','Money years'],['work','➚','Work that fits']],
  intro:'',
  rows:`<h2>Five answers, <em>all about you</em></h2>`+loveRow+when+cash+job+now,
  button:'Get my answers'}
}
