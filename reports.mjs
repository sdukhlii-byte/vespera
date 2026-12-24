import './public/thread.js'
import {scanStore} from './scans.mjs'
import {audience} from './audience.mjs'
import {practiceStore,brevoReady} from './practice.mjs'
import {offer,gateway,hash,keepWindow} from './whop.mjs'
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
// Every chapter has a job in the story and its own everyday setting, so no two repeat.
const plots=[
 'Heart line. How they show love. Setting: a message typed, softened and sent, or not sent.',
 'Head line. How they decide. Setting: a decision that has stayed open for weeks, in tabs, notes or lists.',
 'Life line. Where their strength goes. Setting: a weekday evening after everyone has asked for something.',
 'Fate line. How they hold or change direction. Setting: explaining their choices to a relative at a table.',
 'Sun sign. The side people meet first. Setting: walking into a room where they know two people.',
 'Moon sign. What they need when nobody is watching. Setting: the first ten minutes at home, door closed.',
 'Rising sign: the first impression. If it is Unknown, write about being hard to place, and never guess the sign. Setting: a stranger’s wrong guess about them.',
 'Heart line and head line together. When feeling and reason want different things. Setting: a purchase, a trip or a favor they agreed to too fast or too late.',
 'Life line and fate line together. Pace against direction. Setting: a Sunday spent on the wrong thing for good reasons.',
 'Relationships. What closeness asks of them, for someone single or not. Setting: a small silence in a car or a kitchen.',
 'Home and family. The role they were handed. Setting: a family chat, a holiday, a chore that is always theirs.',
 'Working life. What they are good at and what they hide behind it. Setting: a meeting where they knew the answer.',
 'Money habits. What spending or saving protects. Setting: a small purchase they explained to someone, or to themselves. No advice about money products.',
 'A turning point. The climax. The thread stops working for them, and they have to choose. Name the moment plainly, slow it down, and show both sides of the door.',
 'One realistic dilemma. Two good options, each with a price, laid out fairly. Do not choose for them. Give them a way to tell which price they would rather pay.',
 'A seven-day practice. Why seven small moves work better on this reader than one big promise.',
 'Personal letter. Speak from one person to another. Use two line observations and one goal, return to the thread, and let it loosen. End on one clear thing to do, said simply.'
]
export function validFacts(f){
 const nums=(a,n,m)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=m)
 return f&&typeof f==='object'&&Object.keys(f).sort().join()==='chart,goals,lines,practice,unknown'&&nums(f.chart,3,12)&&typeof f.unknown==='boolean'&&typeof f.practice==='boolean'&&Array.isArray(f.goals)&&f.goals.length<=8&&nums(f.goals,f.goals.length,7)&&Array.isArray(f.lines)&&f.lines.length===4&&f.lines.every(l=>nums(l,3,500)&&l[2]<=2)
}
export async function generate(f,key,send=fetch,previous=null){
 const signs='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces Unknown'.split(' ')
 const input={moon:signs[f.chart[0]],sun:signs[f.chart[1]],ascendant:f.unknown?'Unknown':signs[f.chart[2]],approximateTime:f.unknown,goals:f.goals.map(j=>['family harmony','career','wellbeing','marriage','travel','education','friends','children'][j])}
 const describe=lines=>lines.map(([span,arc,quality],i)=>({line:topics[i],spanPercentOfKnuckleWidth:span,arcExcessPercent:arc/10,source:['estimated','indistinct','adjusted by reader'][quality]}))
 input.lines=describe(f.lines)
 if(previous)input.previousReading={daysAgo:previous.days,lines:describe(previous.lines)}
 input.thread=bookThread(f.lines)
 input.alreadyPrinted=f.lines.map((line,i)=>topics[i]+': '+lineSecret(i,line).join(' '))
 const plan=plots.slice();if(!f.practice)plan[15]='An evening reflection. One quiet habit for the end of the day that fits this hand.'
 const style=`You write Vespera books: a palm and birth chart reading that someone paid for and reads on a phone at night. American English. Address the reader as you. The voice is a sharp, kind friend who notices things and says them plainly.

THE STORY. All ${sections} chapters are one story about the thread in the input. Chapters 1 to 4 plant it in the lines. 5 to 7 show who the reader is in public and in private. 8 to 13 show what the thread costs and gives on ordinary days. 14 is where it turns. 15 puts a real choice on the table. 16 makes it small enough to do. 17 closes it. Let the thread show through scenes. Never call it a thread, a theme or a tension, and never quote it.

EVERY CHAPTER HAS
hook: one statement of 40 to 95 characters that the reader would screenshot. Specific and a little uncomfortable. Not a question.
body: exactly two paragraphs separated by a blank line, 95 to 130 words together. The first says what the line or sign shows, using the supplied measurements in everyday words, and what palm readers or astrologers have long made of it. The second is a scene from an ordinary day with a place, an object and something somebody says or almost says.
In chapters 1 to 4 the page already opens with the shape of the line, its traditional meaning and the text in alreadyPrinted. Start after it. Do not repeat or reword it: go one step deeper and add something it leaves out.
turn: 35 to 55 words. The other side: what this costs, what people get wrong about them, or where the strength flips. This is the page’s dramatic moment.
action: 20 to 38 words. One thing to do this week. Say who, what and when. Free, under fifteen minutes, slightly brave.
question: under 110 characters. One they cannot answer with yes or no.

HOW IT SOUNDS. Short sentences next to longer ones. Real objects: a coat, a receipt, a second mug. Offer scenes as likely, not as known facts: “You may know this one”, “Picture”, “It might be”. Use each of those once at most. No “symbolically”, “may suggest”, “in concrete life”, “journey”, “energy”, “universe”, “embrace”, “navigate”, “structure” or “align”. No dashes used as punctuation. No lists of three adjectives. No two chapters open the same way or share an image. No percentages or measurements as numbers.

EXAMPLE OF THE VOICE, never reuse its content.
hook: You apologize first so the room can breathe again.
turn: It works, which is the problem. Everyone relaxes, and the thing that needed saying goes back in the drawer. After enough years people stop knowing there is a drawer. They call you easygoing. You’re keeping a list.
action: The next time “it’s fine” is on its way out, say “give me a minute” instead. Go to the window, count four breaths, then say one sentence about what isn’t fine.

WHAT STAYS TRUE. This is a reading for reflection. Drama comes from honesty and choices. Never use warnings, predictions, dates, illness, death, betrayal or loss. Never state facts about the reader’s life, partner, children, job, health, lifespan, fertility or wealth. No medical, legal or investment advice. Arc excess is path length over chord minus one, in percent: low is straight, high is a wide curve. An indistinct line is uncertain, not absent, so write that chapter as an open question. Never claim to see a photo. Mention no planets or signs beyond the input. Never give a rising sign when it is Unknown. Honor the chosen goals, and lean on the first one.${previous?' The reader has an earlier scan in previousReading. In each of the four line chapters, compare the two in one plain sentence, naming the change or the steadiness. Treat differences under 20 percent of span or 1.5 points of arc excess as steady, and an indistinct line as not comparable. Never call a change proof of anything. Write new scenes, and let the letter mention what stayed and what moved.':''}

ALL CHAPTERS
${plan.map((v,i)=>i+1+'. '+v).join('\n')}`
 // Three parts are written side by side from the same outline, so the reader waits for one.
 const parts=await Promise.all([[0,6],[6,12],[12,sections]].map(([from,to])=>write(from,to,style,input,key,send)))
 const chapters=parts.flatMap(p=>p.chapters)
 chapters[15].week=parts[2].week
 chapters[16].thread=input.thread
 return chapters
}
async function write(from,to,style,input,key,send){
 const last=to===sections,n=to-from
 const part={type:'object',additionalProperties:false,required:['chapters',...(last?['week']:[])],properties:{chapters:list(strings('hook','body','turn','action','question'),n),...(last?{week:list(strings('title','step'),7)}:{})}}
 const instructions=style+`\n\nWRITE NOW: chapters ${from+1} to ${to} only, in order, ${n} in total. The others are being written from this same outline.`+(last?' Also write week: seven moves, one a day, that build on each other from very small to slightly brave, with day seven looking back. title is 2 to 4 words, step is one instruction of 12 to 22 words.':'')
 let failure
 for(const [i,model] of models.entries())try{
  const response=await send('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(i?60000:95000),body:JSON.stringify({model,store:false,instructions,input:JSON.stringify(input),reasoning:{effort:'none'},max_output_tokens:7000,text:{format:{type:'json_schema',name:'vespera',schema:part,strict:true}}})})
  if(!response.ok){
   const detail=await response.json().catch(()=>null)
   console.warn('OpenAI status',response.status,detail?.error?.code,detail?.error?.param)
   throw Error('provider '+response.status)
  }
  const data=await response.json(),usage=data.usage
  if(usage)console.log(JSON.stringify({model,input:usage.input_tokens,output:usage.output_tokens,estimatedUSD:(usage.input_tokens*price[model][0]+usage.output_tokens*price[model][1])/1e6}))
  if(data.status!=='completed')throw Error('incomplete')
  return tidy(JSON.parse(data.output.flatMap(x=>x.content||[]).find(x=>x.type==='output_text').text),n,last)
 }catch(e){
  failure=e
  console.warn('Book part '+(from+1)+' failed on '+model+': '+e.message)
 }
 throw failure
}
// A sentence too many should not cost a buyer the book: cut at the last full sentence.
function tidy(result,n,last){
 const cut=(v,max)=>{
  const t=typeof v==='string'?v.replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/ *\n\s*/g,'\n').trim():''
  if(!t)throw Error('invalid structure')
  if(t.length<=max)return t
  const end=Math.max(...['. ','? ','! ','.\n','.”'].map(e=>t.lastIndexOf(e,max-2)+(e==='.”'?1:0)))
  return end>max*.5?t.slice(0,end+1):t.slice(0,t.lastIndexOf(' ',max-1))+'…'
 }
 if(result?.chapters?.length!==n||last&&result.week?.length!==7)throw Error('invalid structure')
 const chapters=result.chapters.map(c=>Object.fromEntries(Object.entries(limits).map(([name,max])=>[name,cut(c[name],max)])))
 if(chapters.some(c=>c.body.length<200))throw Error('invalid structure')
 return {chapters,week:last?result.week.map(d=>({title:cut(d.title,40),step:cut(d.step,170)})):null}
}
export function service(env=process.env,run=generate,send=fetch){
 const whop=gateway(env,send)
 const secret=env.ORDER_SECRET||'',key=env.OPENAI_API_KEY,dir=env.DATA_DIR
 const billing=Boolean(key&&secret.length>=32&&dir)
 const owner=env.OWNER_REPORT_CODE||''
 const personal=Boolean(key&&/^[a-f0-9]{48}$/.test(owner)&&owner!==secret)
 const enabled=billing||personal||whop.ready
 const ownerId=personal?'personal:'+createHash('sha256').update(owner).digest('hex'):null
 let db,practice,crm,scans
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
 const clean=()=>{
 practice.clean()
 db.prepare('DELETE FROM library WHERE expires<=?').run(Date.now())
 db.exec('DELETE FROM device_keys WHERE reading NOT IN (SELECT reading FROM library)')
 scans.clean()
 db.prepare('DELETE FROM pending WHERE expires<=?').run(Date.now())
 db.prepare('UPDATE reports SET body=NULL,code=NULL,fingerprint=NULL WHERE expires<? AND code IS NOT NULL').run(Date.now())}
 clean();setInterval(clean,3600000).unref()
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
 return async(req,res,path)=>{
 const respond=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
 if(path==='/api/config'&&req.method==='GET'){
 if(whop.live&&cachedUntil<Date.now())await refresh()
 return respond(200,{enabled,plans,offer,available,whop:whop.ready})
 }
 if(path==='/api/checkout'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
 const plan=await whop.checkout().catch(()=>null)
 const link=plan&&await whop.checkoutLink()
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
  return found.key?respond(200,{key:found.key}):respond(202,{pending:true})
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
  const mine=db.prepare('SELECT l.reading,l.expires FROM library l WHERE l.member=? AND l.expires>?').all(id,Date.now()).find(r=>device(r.reading,r.expires).id===payload?.reading)
  return mine?scans.action(payload,mine.reading,auth,respond):respond(404,{error:'This reading isn’t in your library.'})
 }
 if(!write){
 const rows=db.prepare('SELECT l.reading,l.expires,l.facts,l.created,r.body FROM library l JOIN reports r ON r.code=l.reading WHERE l.member=? AND l.expires>? AND r.expires>? AND r.body IS NOT NULL ORDER BY l.created DESC LIMIT 6').all(id,Date.now(),Date.now())
 remember()
 return respond(200,{ready:!rows.length&&!!await waiting(),end:member?.end||row?.expires||null,cancel:member?.cancel,manage:member?.manage,used:!!row?.body,practice:rows.length&&JSON.parse(rows[0].facts).practice?practice.state(rows[0].reading):null,books:rows.map(r=>({scan:scans.has(r.reading),device:device(r.reading,r.expires),facts:JSON.parse(r.facts),created:r.created,chapters:JSON.parse(r.body)}))})
 }
 if(!row)return respond(403,{error:'Access expired.'})
 if(!validFacts(facts))return respond(400,{error:'Check the scan and birth chart.'})
 const fingerprint=createHash('sha256').update(JSON.stringify(facts,Object.keys(facts).sort())).digest('hex')
 if(row.fingerprint&&row.fingerprint!==fingerprint)return respond(409,{error:'This key already opened a reading this period. Find it in My Vespera.'})
 if(row.body){remember();return respond(200,{device:device(code,row.expires),chapters:JSON.parse(row.body)})}
 if(!db.prepare('UPDATE reports SET busy=?,fingerprint=? WHERE code=? AND busy<? AND body IS NULL').run(Date.now()+180000,fingerprint,code,Date.now()).changes)return respond(202,{pending:true})
 try{
 const past=db.prepare('SELECT facts,created FROM library WHERE member=? AND reading!=? ORDER BY created DESC LIMIT 1').get(id,code)
 const previous=past?{days:Math.max(1,Math.round((Date.now()-past.created)/86400000)),lines:JSON.parse(past.facts).lines}:null
 const chapters=await run(facts,key,send,previous)
 db.exec('BEGIN IMMEDIATE')
 db.prepare('INSERT OR REPLACE INTO library VALUES (?,?,?,?,?)').run(id,code,JSON.stringify(facts),Date.now(),row.expires)
 db.prepare('UPDATE reports SET body=?,busy=0 WHERE code=?').run(JSON.stringify(chapters),code)
 db.exec('COMMIT')
 remember()
 return respond(200,{device:device(code,row.expires),chapters})
 }catch{
 if(db.isTransaction)db.exec('ROLLBACK')
 db.prepare('UPDATE reports SET busy=?,fingerprint=NULL WHERE code=? AND body IS NULL').run(Date.now()+30000,code)
 return respond(502,{error:'Your reading could not be completed. Try again in a minute.'})
 }
 }
}
