import './public/thread.js'
import {scanStore} from './scans.mjs'
import {audience} from './audience.mjs'
import {practiceStore,brevoReady} from './practice.mjs'
import {offer,gateway,hash,keepWindow} from './whop.mjs'
import {refusal,rescue} from './rescue.mjs'
import {conversions} from './meta.mjs'
import {faceBook,isFace,validFace} from './face.mjs'
import {faceThread} from './public/face/words.mjs'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,timingSafeEqual,createHash} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'

const topics=['Heart line','Head line','Life line','Fate line','Sun sign','Moon sign','Rising sign or birth time uncertainty','Heart and head together','Life and fate together','Relationships','Home and family','Career direction','Money habits','A turning point','One realistic dilemma','A seven-day practice','Personal letter']
// The first model writes. If it is slow or refuses, the second one finishes the book.
const models=['gpt-5.4','gpt-5.4-mini']
const price={'gpt-5.4':[2.5,15],'gpt-5.4-mini':[.75,4.5]}
export const sections=topics.length
const strings=(...names)=>({type:'object',additionalProperties:false,required:names,properties:Object.fromEntries(names.map(n=>[n,{type:'string'}]))})
const list=(items,n)=>({type:'array',minItems:n,maxItems:n,items})
// Longest text each field may have. A page shrinks its type a little, never past these.
const limits={hook:120,body:980,turn:420,action:300,question:150}
// What to do in one situation: only for chapters whose plot ends with that situation.
const useful={say:110,face:190,lean:190,drop:190}
// Every chapter has a name in the answer, a job in the story, a scene and an action of its own.
// The names tie each text to its page: a plain list once came back shifted by one.
const plots=[
 ['heart_line','How they show love.','late at night, a message to someone close, softened twice before it is sent.','send one sentence in its first version.'],
 ['head_line','How they decide.','a lunch break with a decision that has stayed open for weeks, and two lists that say different things.','decide one small open thing within ten minutes and tell nobody until it is done.'],
 ['life_line','Where their strength goes.','a weekday evening when one more person asks for one more favor.','turn down one request with two words and no reason.'],
 ['fate_line','How they hold or change direction.','a relative at a family table asks what the plan is.','write their direction in one line and put it where only they will see it.'],
 ['sun_sign','The Sun sign: the side people meet first.','arriving at a party where they know two people.','give an opinion in a group before hearing anyone else’s.'],
 ['moon_sign','The Moon sign: what they need when nobody is watching.','the first ten minutes after the front door closes.','protect ten quiet minutes, with something for the body to do.'],
 ['rising_sign','The rising sign: the first impression. If it is Unknown, write about being hard to place and never guess the sign.','a stranger in a line or on a train takes them for someone they are not.','ask one friend what they thought of them the first day they met.'],
 ['heart_and_head','The heart line and the head line together: when feeling and reason want different things.','something booked or agreed to after midnight, and the confirmation email the next morning.','answer the next invitation with “I’ll tell you tomorrow” and use the night.'],
 ['life_and_fate','The life line and the fate line together: pace against direction.','a Sunday when everything got done except the one thing that mattered.','book one hour in the calendar for that one thing and treat it like a doctor’s visit.'],
 ['relationships','Love and closeness, for someone single or not. What being close asks of them.','a silence in a parked car, engine off, nobody getting out.','ask someone close one question and listen to the end without fixing anything.'],
 ['home_and_family','Home and family: the role they were handed and never applied for.','the family group chat before a holiday, and the job that is always theirs.','hand one job to someone else, with a day attached, and let them do it badly.'],
 ['working_life','Work: what they are good at, and what they hide behind it.','a meeting where they knew the answer and heard somebody else say it.','speak within the first five minutes of the next meeting or class.'],
 ['money_habits','Money: what spending or saving protects. No advice about financial products.','a small purchase they explained to the cashier, or to themselves on the way home.','buy or skip one small thing and explain it to nobody.'],
 ['turning_point','The climax of the book. The habit that used to protect them stops working, and they have to choose.','return to the message from the first chapter. The first version is still in the drafts, and the reply to the soft version has just arrived. Slow this moment down to seconds. Show what happens if they put the phone away and what happens if they don’t.','leave the screen: call, or go and say it in person.'],
 ['dilemma','A realistic dilemma: two good options, each with a price, laid out fairly. Do not choose for them. Give them one way to tell which price they would rather pay.','someone they love needs them on the same day they had promised to themselves.','write both prices on paper, sleep, and cross one out in the morning.'],
 ['practice','Why seven small moves work better on this reader than one big promise.','a notebook or an app from an earlier fresh start, last opened on day nine.','choose a fixed minute of the day for the seven moves and tie it to something they already do.'],
 ['letter','A personal letter, from one person to another, written as “I” to “you”. Use two line observations and one goal, come back to the message in the drafts, and let the whole thing loosen.','no new scene.','one clear thing to do today, said simply, and different from every action above.']
]
export function validFacts(f){
 if(isFace(f))return validFace(f)
 const nums=(a,n,m)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=m)
 return f&&typeof f==='object'&&Object.keys(f).sort().join()==='chart,goals,lines,practice,unknown'&&nums(f.chart,3,12)&&typeof f.unknown==='boolean'&&typeof f.practice==='boolean'&&Array.isArray(f.goals)&&f.goals.length<=8&&nums(f.goals,f.goals.length,7)&&Array.isArray(f.lines)&&f.lines.length===4&&f.lines.every(l=>nums(l,3,500)&&l[2]<=2)
}
export async function generate(f,key,send=fetch,previous=null){
 if(isFace(f)){
  const book=faceBook(f,previous),chapters=await bind(book.style,book.plan,book.input,key,send)
  book.finish(chapters)
  return chapters
 }
 const signs='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces Unknown'.split(' ')
 const input={moon:signs[f.chart[0]],sun:signs[f.chart[1]],ascendant:f.unknown?'Unknown':signs[f.chart[2]],approximateTime:f.unknown,goals:f.goals.map(j=>['family harmony','career','wellbeing','marriage','travel','education','friends','children'][j])}
 // Shapes go out in the same words the page prints, so a chapter cannot contradict its own picture.
 const shape=arc=>arc>45?'wide curve':arc>12?'gentle curve':'nearly straight',size=span=>span>110?'long':span<60?'short':'medium length'
 input.lines=f.lines.map(([span,arc,quality],i)=>({line:topics[i],shape:shape(arc),length:size(span),...(quality===1?{trace:'faint in the photo, an open question'}:{})}))
 if(previous?.lines)input.sinceLastScan={daysAgo:previous.days,lines:f.lines.map((now,i)=>{
  const then=previous.lines[i],longer=now[0]/Math.max(1,then[0]),bend=now[1]-then[1]
  return topics[i]+': '+(now[2]===1||then[2]===1?'cannot be compared':[longer>=1.2?'longer':longer<=.8?'shorter':'',bend>=15?'more curved':bend<=-15?'straighter':''].filter(Boolean).join(' and ')||'steady')
 })}
 input.thread=bookThread(f.lines)
 if(previous?.last)input.lastBook={daysAgo:previous.last.days,kind:'face reading',thread:previous.last.thread}
 input.alreadyPrinted=f.lines.map((line,i)=>topics[i]+': '+lineSecret(i,line).join(' '))
 const plan=plots.map(p=>p.slice())
 if(!f.practice)plan[15]=['practice','An evening reflection: one quiet habit for the end of the day that fits this hand.','the last light they switch off at night.','keep one question by the bed and answer it with one line.']
 const style=`You write Vespera books: a palm and birth chart reading that someone paid for and reads on a phone at night. American English, always with contractions. Address the reader as you. The voice is a sharp, kind friend who notices things and says them plainly. If a sentence would sound odd said out loud across a table, write it again.

THE STORY. All ${sections} chapters are one story about the thread in the input. The four line chapters plant it. The three sign chapters show who the reader is in public and in private. The next six show what the thread costs and gives on ordinary days. In turning_point it breaks open. The last three let the reader out. Let it show through scenes. Never call it a thread, a theme or a tension, and never quote it.

EVERY CHAPTER HAS
hook: one statement of 40 to 95 characters that the reader would screenshot. Specific and a little uncomfortable. Not a question.
body: exactly two paragraphs separated by a blank line, 95 to 130 words together. The first says what this line, pair of lines, sign or part of life shows in this hand, and what palm readers or astrologers have long made of it. The second is the scene given for the chapter, with one object you can see and one thing somebody says or almost says.
In the four line chapters the page already opens with the shape of the line, its traditional meaning and the text in alreadyPrinted. Start after it. Do not repeat or reword it: go one step deeper and add something it leaves out.
turn: 35 to 55 words. The page’s dramatic moment: what this costs, what people get wrong about the reader, or where the strength flips. Land on a short last sentence.
action: 20 to 38 words. The action given for the chapter, made concrete for this reader: who, what and when this week. Free, under fifteen minutes unless the chapter says otherwise.
question: under 110 characters. One they cannot answer with yes or no.

WRITE IT, DON’T LABEL IT. This brief talks about a scene, an object and a line. The reader must never hear those words from it. Put the object in somebody’s hand and the words in somebody’s mouth, the way a story does.
Wrong: The object is a coat sleeve bunched at your wrist. The almost-spoken line is, “Just tell me straight.”
Right: Your coat sleeve bunches at your wrist. “Just tell me straight,” you almost say.
Start at most one scene in six with “Picture” or “Think of”.

STAY IN YOUR CHAPTER. Write each chapter only about its own subject, with its own scene and its own action. The scenes, objects and spoken lines of one chapter never appear in another, except that turning_point and letter return to the message from heart_line. Only heart_line, turning_point and letter are about messages. Mention the chosen goals where they belong naturally, and lean on the first one, but do not make every chapter about it. Name the signs in at most half of the chapters after rising_sign, and the shapes of the lines only where the chapter is about them.

HOW IT SOUNDS. Short sentences next to longer ones, everyday words, real things. Offer scenes as likely, not as known facts, and vary how you do it. At most one sentence per chapter may say that something is not one thing but another. No “symbolically”, “may suggest”, “journey”, “energy”, “universe”, “embrace”, “navigate”, “align”, “costume”, “permission”, “hold space” or “show up”. No abstract nouns doing things, such as “fairness becomes a way to delay ownership”: say what the person does. No dashes used as punctuation. No lists of three adjectives. No two chapters open the same way. No numbers for lines.

EXAMPLE OF THE VOICE, never reuse its content.
hook: You apologize first so the room can breathe again.
turn: It works, which is the problem. Everyone relaxes, and the thing that needed saying goes back in the drawer. After enough years people stop knowing there is a drawer. They call you easygoing. You’re keeping a list.
action: The next time “it’s fine” is on its way out, say “give me a minute” instead. Go to the window, count four breaths, then say one sentence about what isn’t fine.

WHAT STAYS TRUE. This is a reading for reflection. Drama comes from honesty and choices. Never use warnings, predictions, dates, illness, death, betrayal or loss. Never state facts about the reader’s life, partner, children, job, health, lifespan, fertility or wealth. No medical, legal or investment advice. Describe each line only with the shape and length in the input: a gentle curve is never called straight, broad or wide. A faint line is uncertain, not absent, so treat it as an open question. Never claim to see a photo. Mention no planets or signs beyond the input. Never give a rising sign when it is Unknown.${previous?.lines?' The reader has scanned before. In each of the four line chapters, say in one plain sentence what sinceLastScan gives for that line. Never call a change proof of anything. Write new scenes, and let the letter mention what stayed and what moved.':''}${previous?.last?' The reader’s last Vespera book was a face reading, and lastBook gives the sentence it was built around. Take that idea one step further in the letter, in new words. Never contradict it, never quote it and never describe that book.':''}`
 return bind(style,plan,input,key,send)
}
// What the member's earlier books hand to this one. A palm is compared with the last palm,
// and any book picks up the idea of the latest one when that was of the other kind.
export function earlier(facts,rows){
 const past=rows.map(r=>({facts:JSON.parse(r.facts),days:Math.max(1,Math.round((Date.now()-r.created)/86400000))}))
 if(!past.length)return null
 const [latest]=past,last=({facts:f,days})=>({days,kind:isFace(f)?'face reading':'palm and birth chart',thread:isFace(f)?faceThread(f):bookThread(f.lines)})
 if(isFace(facts))return {days:latest.days,last:last(latest)}
 const palm=past.find(p=>!isFace(p.facts))
 return {...palm&&{days:palm.days,lines:palm.facts.lines},...isFace(latest.facts)&&{last:last(latest)}}
}
// Three parts are written side by side from the same outline, so the reader waits for one.
async function bind(style,plan,input,key,send){
 const parts=await Promise.all([[0,6],[6,12],[12,sections]].map(([from,to])=>write(from,to,style,plan,input,key,send)))
 const chapters=parts.flatMap(p=>p.chapters)
 chapters[15].week=parts[2].week
 chapters[16].thread=input.thread
 return chapters
}
async function write(from,to,style,plan,input,key,send){
 const last=to===sections,mine=plan.slice(from,to),names=mine.map(p=>p[0])
 const brief=([name,job,scene,action,use,more])=>`${name}. ${job}\n  Scene: ${scene}\n  Action: ${action}`+(use?'\n  Situation for use: '+use:'')+(more?Object.entries(more).map(([k,[label,what]])=>`\n  more.${k}, printed under “${label}”: ${what}`).join(''):'')
 const part={type:'object',additionalProperties:false,required:[...names,...(last?['week']:[])],properties:{...Object.fromEntries(mine.map(([n,,,,use,more])=>{const part=strings(...Object.keys(limits)),extra={...use&&{use:strings(...Object.keys(useful))},...more&&{more:strings(...Object.keys(more))}};return [n,{...part,required:[...part.required,...Object.keys(extra)],properties:{...part.properties,...extra}}]})),...(last?{week:list(strings('title','step'),7)}:{})}}
 const instructions=style+`\n\nOTHER CHAPTERS, written by someone else from this outline. Leave their scenes, objects and actions to them.\n${plan.filter(p=>!mine.includes(p)).map(brief).join('\n')}\n\nWRITE THESE ${mine.length} CHAPTERS NOW\n${mine.map(brief).join('\n')}`+(last?'\nweek. Seven moves, one a day, that build on each other from very small to slightly brave. Each is a different kind of thing to do, only one of them is a message, none repeats a chapter’s action, and day seven looks back. title: 2 to 4 words, only the first word capitalized. step: one instruction for that day alone, 12 to 22 words.':'')
 let failure
 for(const [i,model] of models.entries())try{
  const response=await send('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(i?60000:95000),body:JSON.stringify({model,store:false,instructions,input:JSON.stringify(input),reasoning:{effort:i?'none':'low'},max_output_tokens:9000,text:{format:{type:'json_schema',name:'vespera',schema:part,strict:true}}})})
  if(!response.ok){
   const detail=await response.json().catch(()=>null)
   console.warn('OpenAI status',response.status,detail?.error?.code,detail?.error?.param)
   throw Object.assign(Error('provider '+response.status),{refused:refusal(response.status,detail?.error?.code)})
  }
  const data=await response.json(),usage=data.usage
  if(usage)console.log(JSON.stringify({model,input:usage.input_tokens,output:usage.output_tokens,estimatedUSD:(usage.input_tokens*price[model][0]+usage.output_tokens*price[model][1])/1e6}))
  if(data.status!=='completed')throw Error('incomplete')
  return tidy(JSON.parse(data.output.flatMap(x=>x.content||[]).find(x=>x.type==='output_text').text),names,last,mine)
 }catch(e){
  failure=e
  console.warn('Book part '+(from+1)+' failed on '+model+': '+e.message)
  if(e.refused)break // The other model is paid from the same balance.
 }
 throw failure
}
// One voice for the whole book: curly quotes, contractions, no dashes as punctuation.
export function polish(text){
 return text.replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/ *\n\s*/g,'\n').trim()
  .replace(/(^|[\s(\[“‘])"/g,'$1“').replace(/"/g,'”').replace(/(^|[\s(\[“])'/g,'$1‘').replace(/'/g,'’')
  .replace(/\s*[—–]\s*/g,', ')
  .replace(/\b(do|does|did|is|are|was|were|has|have|had|would|could|should) not\b/gi,'$1n’t').replace(/\b([Cc])annot\b/g,'$1an’t')
}
// Now and then a model reads its brief aloud: “The object is a coat sleeve.” Such a sentence
// goes, and “The line is, …” becomes somebody saying it.
export function unlabel(text){
 return text.replace(/\bThe (almost-spoken |unspoken |spoken |almost-said )?line (?:is|was|might be|might’ve been|could be|comes)\b[^.!?“”\n]*“([^”]+)”([.,]?)/g,(_,almost,words)=>(almost&&!almost.startsWith('spoken')?'You almost say, “':'Somebody says, “')+words+'”')
  .replace(/(^|[.!?”]\s+|\n)The (?:object|changed detail|visible thing|scene)(?: here)? (?:is|was|might be|might’ve been|could be|stays)\b[^.!?\n]*[.!?]”?[ \t]*/g,'$1')
  .replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').trim()
}
// A sentence too many should not cost a buyer the book: cut at the last full sentence.
function tidy(result,names,last,plan=[]){
 const cut=(v,max)=>{
  const t=typeof v==='string'?unlabel(polish(v)):''
  if(!t)throw Error('invalid structure')
  if(t.length<=max)return t
  const end=Math.max(...['. ','? ','! ','.\n','.”'].map(e=>t.lastIndexOf(e,max-2)+(e==='.”'?1:0)))
  return end>max*.5?t.slice(0,end+1):t.slice(0,t.lastIndexOf(' ',max-1))+'…'
 }
 if(names.some(n=>!result?.[n])||last&&result.week?.length!==7)throw Error('invalid structure')
 const chapters=names.map(n=>Object.fromEntries(Object.entries(limits).map(([name,max])=>[name,cut(result[n][name],max)])))
 if(chapters.some(c=>c.body.length<200))throw Error('invalid structure')
 for(const [name,,,,use,more] of plan){
  const chapter=chapters[names.indexOf(name)]
  if(more)chapter.more=Object.entries(more).map(([k,[label]])=>({label,text:cut(result[name].more?.[k],230)}))
  if(!use)continue
  const said=Object.fromEntries(Object.entries(useful).map(([k,max])=>[k,cut(result[name].use?.[k],max)]))
  chapter.use={...said,say:said.say.replace(/^“|”$/g,'')}
 }
 // "Name One Want" reads as a slide. Keep the first capital and any "I".
 const title=v=>cut(v,40).replace(/ [A-Z](?=[a-z])/g,m=>m.toLowerCase())
 return {chapters,week:last?result.week.map(d=>({title:title(d.title),step:cut(d.step,170)})):null}
}
export function service(env=process.env,run=generate,send=fetch){
 const whop=gateway(env,send),reportPurchase=conversions(env,send)
 const secret=env.ORDER_SECRET||'',key=env.OPENAI_API_KEY,dir=env.DATA_DIR
 const billing=Boolean(key&&secret.length>=32&&dir)
 const owner=env.OWNER_REPORT_CODE||''
 const personal=Boolean(key&&/^[a-f0-9]{48}$/.test(owner)&&owner!==secret)
 const enabled=billing||personal||whop.ready
 const ownerId=personal?'personal:'+createHash('sha256').update(owner).digest('hex'):null
 let db,practice,crm,scans,waitlist
 if(enabled){
 if(dir)mkdirSync(dir,{recursive:true})
 db=new DatabaseSync(dir?join(dir,'readings.sqlite'):':memory:')
 db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS reports (orderId TEXT PRIMARY KEY, code TEXT UNIQUE, fingerprint TEXT, body TEXT, busy INTEGER DEFAULT 0, expires INTEGER);')
 db.exec('CREATE TABLE IF NOT EXISTS library (member TEXT, reading TEXT PRIMARY KEY, facts TEXT, created INTEGER, expires INTEGER)')
 db.exec('CREATE TABLE IF NOT EXISTS device_keys (reading TEXT PRIMARY KEY, material TEXT NOT NULL)')
 // Numbers of a scan whose buyer is still at checkout, under the order's one-time code.
 db.exec('CREATE TABLE IF NOT EXISTS pending (mark TEXT PRIMARY KEY, facts TEXT, expires INTEGER)')
 practice=practiceStore(db,env,whop,send)
 scans=scanStore(db)
 if(practice.enabled){
  practice.setReady(false)
  const verify=async()=>practice.setReady(await brevoReady(env,send))
  if(whop.ready)crm=audience(db,env,whop,()=>practice.enabled,send)
  verify().then(()=>crm?.tick())
  setInterval(verify,900000).unref()
  if(crm)setInterval(()=>crm.tick(),60000).unref()
  setInterval(()=>practice.tick().catch(()=>console.warn('Reminder job unavailable')),60000).unref()
 }
 if(whop.ready){
  waitlist=rescue({db,crm,whop,key,send,compose:(member,facts)=>compose(member.id,member.code,facts,Date.now()+90*86400000)})
  setTimeout(()=>waitlist.tick(),5000).unref()
  setInterval(()=>waitlist.tick(),60000).unref()
 }
 const clean=()=>{
 practice.clean()
 db.prepare('DELETE FROM library WHERE expires<=?').run(Date.now())
 db.exec('DELETE FROM device_keys WHERE reading NOT IN (SELECT reading FROM library)')
 scans.clean()
 db.prepare('DELETE FROM pending WHERE expires<=?').run(Date.now())
 db.prepare('UPDATE reports SET body=NULL,code=NULL,fingerprint=NULL WHERE expires<? AND code IS NOT NULL').run(Date.now())}
 clean();setInterval(clean,3600000).unref()
 }
 // Writes one book, for the buyer's own request and for the waiting list alike.
 async function compose(id,code,facts,expires){
  db.prepare('INSERT OR IGNORE INTO reports(orderId,code,expires) VALUES (?,?,?)').run(code,code,expires)
  const row=db.prepare('SELECT * FROM reports WHERE code=? AND expires>?').get(code,Date.now())
  const fingerprint=createHash('sha256').update(JSON.stringify(facts,Object.keys(facts).sort())).digest('hex')
  if(!row||row.fingerprint&&row.fingerprint!==fingerprint)return 'other'
  if(row.body)return 'open'
  if(!db.prepare('UPDATE reports SET busy=?,fingerprint=? WHERE code=? AND busy<? AND body IS NULL').run(Date.now()+180000,fingerprint,code,Date.now()).changes)return 'busy'
  try{
   const previous=earlier(facts,db.prepare('SELECT facts,created FROM library WHERE member=? AND reading!=? ORDER BY created DESC LIMIT 6').all(id,code))
   const chapters=await run(facts,key,send,previous)
   waitlist?.report('')
   db.exec('BEGIN IMMEDIATE')
   db.prepare('INSERT OR REPLACE INTO library VALUES (?,?,?,?,?)').run(id,code,JSON.stringify(facts),Date.now(),row.expires)
   db.prepare('UPDATE reports SET body=?,busy=0 WHERE code=?').run(JSON.stringify(chapters),code)
   db.exec('COMMIT')
   return 'written'
  }catch(e){
   if(db.isTransaction)db.exec('ROLLBACK')
   if(e.refused)waitlist?.report(e.refused)
   db.prepare('UPDATE reports SET busy=?,fingerprint=NULL WHERE code=? AND body IS NULL').run(Date.now()+(e.refused?0:30000),code)
   return e.refused?'refused':'failed'
  }
 }
 // Short library and practice sessions. No billing via cookie, and no report except the
 // first one, already paid for, from numbers saved at checkout.
 const sessions=new Map(), lifetime=15*60*1000
 const cookieName='__Host-vespera'
 const cookie=(value,ttl)=>cookieName+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+ttl
 const prune=()=>{for(const [id,v] of sessions)if(v.until<=Date.now())sessions.delete(id)}
 setInterval(prune,60000).unref()
 // The browser keeps only encrypted illustrations. Release the key with verified chapters.
 function device(reading,expires){
  db.prepare('INSERT OR IGNORE INTO device_keys VALUES (?,?)').run(reading,randomBytes(32).toString('base64'))
  const key=db.prepare('SELECT material FROM device_keys WHERE reading=?').get(reading).material
  return {key,id:hash(key),expires}
 }
 const plans=[null,null,null]
 const emailHits=new Map()
 const claimHits=new Map(),pendingHits=new Map()
 setInterval(()=>{emailHits.clear();claimHits.clear();pendingHits.clear()},60000).unref()
 let cachedUntil=0,available=false
 // Visitors who arrive together share one check. A Whop hiccup keeps the last
 // known answer and retries soon, so it does not close sales for a minute.
 let checking
 const refresh=()=>checking??=whop.checkout().then(plan=>{available=!!plan;cachedUntil=Date.now()+60000;if(plan)whop.checkoutLink()},()=>{cachedUntil=Date.now()+5000}).finally(()=>{checking=null})
 const handler=async(req,res,path)=>{
 const respond=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
 if(path==='/api/config'&&req.method==='GET'){
 if(whop.live&&cachedUntil<Date.now())await refresh()
 return respond(200,{enabled,plans,offer,available:available&&!waitlist?.closed,whop:whop.ready})
 }
 if(path==='/api/checkout'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
 let body='';for await(const chunk of req){body+=chunk;if(body.length>512)return respond(400,{error:'Invalid request'})}
 const plan=waitlist?.closed?null:await whop.checkout().catch(()=>null)
 const link=plan&&await whop.checkoutLink(/"funnel":"face"/.test(body)?'face':'palm')
 return plan?respond(200,link?{plan,link}:{plan}):respond(503,{error:'Checkout unavailable. No payment taken.'})
 }
 if(!enabled)return respond(503,{error:'Membership access is unavailable.'})
 if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json')return respond(400,{error:'Invalid request'})
 const sessionId=(req.headers.cookie||'').split(/; */).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1)
 const session=sessions.get(sessionId)
 const fromSession=['/api/library','/api/practice','/api/scan'].includes(path)&&!req.headers.authorization
 if(path==='/api/logout'){
   sessions.delete(sessionId)
   res.setHeader('Set-Cookie',cookie('',0))
   return respond(200,{ok:true})
 }
 if(fromSession&&(!session||session.until<=Date.now()))return respond(401,{error:'Sign in to open your library.'})
 const auth=fromSession?session.token:String(req.headers.authorization||'').replace(/^Bearer /,'')
 const remember=()=>{
   if(fromSession||req.headers['x-vespera-library']!=='open')return
   prune()
   sessions.delete(sessionId)
   if(sessions.size>=5000)sessions.delete(sessions.keys().next().value)
   const sid=randomBytes(32).toString('hex')
   sessions.set(sid,{token:auth,until:Date.now()+lifetime})
   res.setHeader('Set-Cookie',cookie(sid,lifetime/1000))
 }
 if(path==='/api/orders'&&!billing)return respond(403,{error:'Orders disabled'})
 const admin=Buffer.from(secret),given=Buffer.from(auth)
 if(path==='/api/orders'&&(admin.length!==given.length||!timingSafeEqual(admin,given)))return respond(403,{error:'Not authorized'})
 let payload
 try{let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>(path==='/api/scan'?600000:4096))throw Error()}payload=JSON.parse(raw)}catch{return respond(400,{error:'Bad request'})}
 if(path==='/api/orders'){
 const id=payload?.orderId
 if(typeof id!=='string'||/^(personal|whop):/.test(id)||!/^[a-zA-Z0-9._:-]{3,120}$/.test(id))return respond(400,{error:'Invalid invoice ID'})
 db.prepare('INSERT OR IGNORE INTO reports(orderId,code,expires) VALUES (?,?,?)').run(id,randomBytes(24).toString('hex'),Date.now()+30*86400000)
 const row=db.prepare('SELECT code,expires FROM reports WHERE orderId=?').get(id)
 return row.expires>Date.now()?respond(200,row):respond(410,{error:'Access expired'})
 }
 if(path==='/api/reading-email'){
  if(!crm)return respond(503,{})
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return respond(403,{})
  const ip=(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket?.remoteAddress||'unknown'
  const count=emailHits.get(ip)||0
  if(count>=10||emailHits.size>5000)return respond(429,{})
  emailHits.set(ip,count+1)
  return crm.lead(payload)?respond(202,{ok:true}):respond(400,{})
 }
 if(path==='/api/pending'){
  if(!db||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return respond(403,{})
  const ip=(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket?.remoteAddress||'unknown'
  const count=pendingHits.get(ip)||0
  if(count>=30||pendingHits.size>5000)return respond(429,{})
  pendingHits.set(ip,count+1)
  if(!/^[a-f0-9]{64}$/.test(payload?.mark)||!validFacts(payload.facts))return respond(400,{})
  if(db.prepare('SELECT COUNT(*) n FROM pending').get().n>=100000)return respond(503,{})
  db.prepare('INSERT OR IGNORE INTO pending VALUES (?,?,?)').run(payload.mark,JSON.stringify(payload.facts),Date.now()+keepWindow)
  return respond(202,{ok:true})
 }
 if(path==='/api/claim'){
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return respond(403,{})
  const ip=(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket?.remoteAddress||'unknown'
  const count=claimHits.get(ip)||0
  if(count>=40||claimHits.size>5000)return respond(429,{error:'Please wait a minute.'})
  claimHits.set(ip,count+1)
  let found
  try{found=payload?.payment?await whop.purchase(String(payload.payment),String(payload.secret)):await whop.find(payload?.secrets)}
  catch{return respond(503,{error:'Whop is temporarily unavailable. Please retry shortly.'})}
  if(!found)return respond(403,{error:'Unable to match this payment.'})
  if(found.key)crm?.tick() // The email with the access link leaves now, not at the next minute.
  if(found.key)reportPurchase({payment:found.payment,ids:payload.meta,ip,agent:req.headers['user-agent'],value:offer.initial,funnel:payload.funnel==='face'?'face':'palm'})
  return found.key?respond(200,{key:found.key,payment:found.payment}):respond(202,{pending:true})
 }
 if(path==='/api/reminder-link')return practice.action(payload||{},respond)
 if(!['/api/report','/api/library','/api/practice','/api/scan'].includes(path))return respond(404,{})
 const own=personal&&given.length===48&&timingSafeEqual(Buffer.from(owner),given)
 let member
 try{member=own?null:await whop.check(auth)}
 catch{return respond(503,{error:'Whop is temporarily unavailable. Please retry shortly.'})}
 if(!own&&!member&&(!billing||!/^[a-f0-9]{48}$/.test(auth)))return respond(403,{error:'Unable to verify access. Check your code and membership.'})
 const code=own?ownerId:member?.code||auth
 const id=member?.id||hash(code)
 const expires=Date.now()+(member?90:30)*86400000
 if(own)db.prepare('DELETE FROM reports WHERE orderId=? AND expires<=?').run(code,Date.now())
 if((own||member)&&path==='/api/report'&&validFacts(payload))db.prepare('INSERT OR IGNORE INTO reports(orderId,code,expires) VALUES (?,?,?)').run(code,code,expires)
 let row=db.prepare('SELECT * FROM reports WHERE code=? AND expires>?').get(code,Date.now())
 // A first reading that was paid for but never written: its numbers are waiting here.
 const waiting=async()=>{
  if(!member?.ref||row?.body||db.prepare('SELECT 1 FROM library WHERE member=? AND expires>?').get(id,Date.now()))return null
  const mark=await whop.orderMark(member.ref).catch(()=>'')
  const saved=mark&&db.prepare('SELECT facts FROM pending WHERE mark=? AND expires>?').get(mark,Date.now())
  return saved?JSON.parse(saved.facts):null
 }
 let facts=payload,write=path==='/api/report'
 if(path==='/api/library'&&payload?.open===true){
  facts=await waiting()
  if(facts){
   write=true
   db.prepare('INSERT OR IGNORE INTO reports(orderId,code,expires) VALUES (?,?,?)').run(code,code,expires)
   row=db.prepare('SELECT * FROM reports WHERE code=? AND expires>?').get(code,Date.now())
  }
 }
 if(!member&&!row&&!(own&&path==='/api/library'))return respond(403,{error:'Create your first reading with an active code.'})
 if(path==='/api/practice')return practice.update(id,member,payload,respond)
 if(path==='/api/scan'){
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return respond(403,{})
  // The page knows a reading only by its device ID. Match it within this member's own readings.
  const mine=db.prepare('SELECT l.reading,l.expires,l.facts FROM library l WHERE l.member=? AND l.expires>?').all(id,Date.now()).find(r=>device(r.reading,r.expires).id===payload?.reading)
  if(mine&&payload.action==='save'&&isFace(JSON.parse(mine.facts)))return respond(400,{error:'A selfie stays on your device.'})
  return mine?scans.action(payload,mine.reading,auth,respond):respond(404,{error:'This reading isn’t in your library.'})
 }
 if(!write){
 const rows=db.prepare('SELECT l.reading,l.expires,l.facts,l.created,r.body FROM library l JOIN reports r ON r.code=l.reading WHERE l.member=? AND l.expires>? AND r.expires>? AND r.body IS NOT NULL ORDER BY l.created DESC LIMIT 6').all(id,Date.now(),Date.now())
 remember()
 return respond(200,{ready:!rows.length&&!!await waiting(),end:member?.end||row?.expires||null,cancel:member?.cancel,manage:member?.manage,used:!!row?.body,practice:rows.length&&JSON.parse(rows[0].facts).practice?practice.state(rows[0].reading):null,books:rows.map(r=>({scan:scans.has(r.reading),device:device(r.reading,r.expires),facts:JSON.parse(r.facts),created:r.created,chapters:JSON.parse(r.body)}))})
 }
 if(!row)return respond(403,{error:'Access expired.'})
 if(!validFacts(facts))return respond(400,{error:'Check your scan and answers.'})
 // Kept until the book exists, so neither a failure nor a restart loses it.
 if(member&&!row.body)waitlist.keep(code,member.ref,facts,Date.now()+240000,0)
 const result=await compose(id,code,facts,row.expires)
 if(result==='other'){if(member)waitlist.drop(code);return respond(409,{error:'This key already opened a reading this period. Find it in My Vespera.'})}
 if(result==='busy')return respond(202,{pending:true})
 if(result==='open'||result==='written'){
  // The buyer left while it was being written: the waiting list sends the link.
  if(member){if(result==='written'&&req.socket?.destroyed)waitlist.done(code);else waitlist.drop(code)}
  remember()
  return respond(200,{device:device(code,row.expires),chapters:JSON.parse(db.prepare('SELECT body FROM reports WHERE code=?').get(code).body)})
 }
 if(!member)return respond(502,{error:'Your reading could not be completed. Try again in a minute.'})
 waitlist.keep(code,member.ref,facts,Date.now()+(result==='refused'?0:60000),1)
 return respond(502,{error:crm?.reach(member.ref)?'Your reading needs a little longer. It’s saved, and we’ll email you the link as soon as it’s ready. You can close this page.':'Your reading is saved and needs a little longer. Open My Vespera in a few minutes.'})
 }
 return Object.assign(handler,{jobs:async()=>{await crm?.tick();await waitlist?.tick()}})
}
