// The price page: the reader's own face with four answers pinned to it, and under it the
// questions people come with. Each one opens in the book, see `more` and `use` in face.mjs.
import {lineMap,plain} from './portrait.mjs'
import {faceType,typeNames,an,years,moneyYears} from './fate.mjs'
import {spheres,safe} from './words.mjs'
const lock='<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>'
const counts={5:'Five',6:'Six'}
// loud is the feature with the secret sign, guess the face type picked on the email screen.
export function offer({values,age,moment,loud,guess}){
 const {now,next}=years(age),signs=spheres.map((_,z)=>lineMap(values,z)),early=age<=moneyYears.to
 const type=faceType(values),yours=guess===null?`You have ${an(type)} face.`:typeNames[guess]===type?`You guessed it: you have ${an(type)} face.`:`You said ${typeNames[guess]}. You have ${an(type)} face.`
 const row=(name,question,free,opens,zone)=>`<div class="answer${zone===loud?' mine':''}">${zone===loud?`<span class="found">✦ Your secret sign: ${signs[loud].symbol}</span>`:''}<small>${name}</small><strong>${question}</strong><p>${free}</p><em>${lock}<span>${opens}</span></em></div>`
 const rows=[
  row('Love','Who is right for me?',`${yours} Of the five types, one brings out your best, and one wears you out.`,'Your best match, how to spot them, and the type that wears you out',0),
  next?row('The years ahead','When does my life change?',`Face readers give every age a place on the face. At ${age} you’re on the ${now.place}. At ${next.from} you move to the ${next.place}.`,`What changes at ${next.from}, and what to finish before it`)
   :row('The years ahead','What are these years for?',`Face readers give every age a place on the face. At ${age} yours is the ${now.place}.`,'What this stretch is about, and what to finish first'),
  row('Money','Where does my money go?',plain(signs[1]),early?'The leak, one rule that closes it, and your money years':'The leak, and one rule that closes it',1),
  row('Work','What am I made for?',plain(signs[2]),'The role that fits you, and how to ask for more money in one sentence',2),
  ...loud===3?[row('Home','What do I keep giving away?',plain(signs[3]),'A short no you don’t have to explain, and the habit to drop first',3)]:[],
  row('Right now',`“${safe(moment)}”`,'That’s what you told us. Your book comes back to it.','Why it keeps happening, and what to do about it this week')
 ]
 return {
  title:'Your face reading <em>is ready.</em>',
  tags:[['love','♥','Your match'],['turn','⧗',next?'Next turn at '+next.from:'The years ahead'],['money','✦',early?'Money years':'Your money sign'],['work','➚','Work that fits']],
  rows:`<h2>${counts[rows.length]} answers, <em>all about you</em></h2>${rows.join('')}`
 }
}
