import {htmlMail,replyAddress} from './mail.mjs'
import {randomBytes,randomUUID} from 'node:crypto'
import {hash} from './whop.mjs'

const root='https://vesperalines.com'
const day=86400000
const emailOK=s=>typeof s==='string'&&/^[^\s@<>]{1,64}@[a-z0-9.-]{1,180}\.[a-z]{2,24}$/i.test(s)
const nonce=()=>randomBytes(24).toString('hex')

export function practiceStore(db,env,whop,send=fetch){
 let enabled=!!(env.BREVO_API_KEY&&emailOK(env.REMINDER_FROM))
 db.exec(`CREATE TABLE IF NOT EXISTS steps (reading TEXT PRIMARY KEY,mask INTEGER DEFAULT 0,requested INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS nudges (reading TEXT PRIMARY KEY, memberRef TEXT, email TEXT, confirm TEXT, stop TEXT, expires INTEGER, due INTEGER, last INTEGER DEFAULT 0, failures INTEGER DEFAULT 0);`)
 function clean(){
  db.prepare('DELETE FROM steps WHERE reading NOT IN (SELECT reading FROM library WHERE expires>?)').run(Date.now())
  db.prepare('DELETE FROM nudges WHERE expires<=? OR reading NOT IN (SELECT reading FROM steps)').run(Date.now())
 }
 function state(reading){
  const n=db.prepare('SELECT confirm FROM nudges WHERE reading=? AND expires>?').get(reading,Date.now())
  return {ref:hash(reading),mask:db.prepare('SELECT mask FROM steps WHERE reading=?').get(reading)?.mask||0,mail:n?(n.confirm?'pending':'active'):enabled?'off':'disabled'}
 }
 async function mail(email,subject,textContent){
  const r=await send('https://api.brevo.com/v3/smtp/email',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
   headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({sender:{name:'Vespera',email:env.REMINDER_FROM},to:[{email}],subject,textContent,replyTo:{email:replyAddress(env),name:'Vespera Support'},htmlContent:htmlMail(subject,textContent),headers:{idempotencyKey:randomUUID()}})})
  if(!r.ok)throw Error('Mail service unavailable')
 }
 function action({token,action},reply){
  if(!/^[a-f0-9]{48}$/.test(token))return reply(400,{error:'Invalid link.'})
  if(action==='stop'){
   db.prepare('DELETE FROM nudges WHERE stop=?').run(token)
   return reply(200,{ok:true})
  }
  if(action!=='confirm')return reply(400,{error:'Invalid link.'})
  const now=Date.now()
  const ok=db.prepare('UPDATE nudges SET confirm=NULL,expires=?,due=? WHERE confirm=? AND expires>?').run(now+7*day,now,hash(token),now)
  return ok.changes?reply(200,{ok:true}):reply(410,{error:'This link was used or expired. Check your library.'})
 }
 async function update(id,member,payload,reply){
  const b=db.prepare('SELECT reading,facts FROM library WHERE member=? AND expires>? ORDER BY created DESC LIMIT 1').get(id,Date.now())
  if(!b||!JSON.parse(b.facts).practice||hash(b.reading)!==payload?.ref)return reply(409,{error:'Reopen your latest practice.'})
  const key=b.reading
  const stop=()=>db.prepare('DELETE FROM nudges WHERE reading=?').run(key)
  db.prepare('INSERT OR IGNORE INTO steps(reading) VALUES (?)').run(key)
  if(payload.action==='step'&&Number.isInteger(payload.index)&&payload.index>=0&&payload.index<7&&typeof payload.done==='boolean'){
   const bit=1<<payload.index
   db.prepare('UPDATE steps SET mask=(mask & ?) | ? WHERE reading=?').run(~bit,payload.done?bit:0,key)
   if(state(key).mask===127)stop()
  }else if(payload.action==='stop')stop()
  else if(payload.action==='subscribe'&&enabled&&payload.consent===true&&emailOK(payload.email)){
   const now=Date.now(),current=state(key)
   if(current.mask===127||current.mail==='active')return reply(409,{error:'Refresh your library to see current progress.'})
   if(!db.prepare('UPDATE steps SET requested=? WHERE reading=? AND requested<?').run(now,key,now-300000).changes)return reply(429,{error:'Please wait five minutes before requesting a new link.'})
   const code=nonce(),off=nonce()
   db.prepare('INSERT OR REPLACE INTO nudges(reading,memberRef,email,confirm,stop,expires,due) VALUES(?,?,?,?,?,?,?)').run(key,member?.ref||null,payload.email,hash(code),off,now+day,now)
   try{await mail(payload.email,'Confirm your Vespera reminders',`Confirm daily reminders for up to seven days. The first reminder follows confirmation.\n\n${root}/reminders.html#confirm=${code}\n\nIf you did not request this, ignore this email. This link expires in 24 hours.\nCancel request: ${root}/reminders.html#stop=${off}`)}
   catch{db.prepare('DELETE FROM nudges WHERE stop=?').run(off);return reply(502,{error:'Could not send verification. Try again later.'})}
  }else return reply(400,{error:'Check the address and your reminder preference.'})
  return reply(200,state(key))
 }
 let busy=false
 async function tick(){
  if(busy||!enabled)return
  busy=true
  try{
   clean()
   const now=Date.now()
   const rows=db.prepare(`SELECT n.*,s.mask FROM nudges n JOIN steps s USING(reading) JOIN library l USING(reading)
    WHERE n.confirm IS NULL AND n.due<=? AND n.expires>? AND l.expires>? LIMIT 25`).all(now,now,now)
   for(const n of rows){
    const remove=()=>db.prepare('DELETE FROM nudges WHERE stop=?').run(n.stop)
    if(n.mask===127||n.last>=7){remove();continue}
    try{
     if(n.memberRef&&!await whop.active(n.memberRef)){remove();continue}
     if(!db.prepare('UPDATE nudges SET due=? WHERE stop=? AND due=?').run(now+day,n.stop,n.due).changes)continue
     const step=Array.from({length:7},(_,i)=>i).find(i=>!(n.mask&(1<<i)))+1
     await mail(n.email,'Your Vespera practice · Day '+step,`Your next exercise is ready. Set aside five minutes to open your reading and mark your progress.\n\n${root}/member.html\n\nYou enabled daily practice reminders. Stop reminders: ${root}/reminders.html#stop=${n.stop}`)
     if(n.last>=6)remove()
     else db.prepare('UPDATE nudges SET last=last+1,failures=0 WHERE stop=?').run(n.stop)
    }catch{
     if(n.failures>=2)remove()
     else db.prepare('UPDATE nudges SET failures=failures+1,due=? WHERE stop=?').run(now+3600000,n.stop)
    }
   }
  }finally{busy=false}
 }
 return {clean,state,action,update,tick,get enabled(){return enabled},setReady(value){enabled=value===true}}
}

// Do not release reminders until Brevo confirms domain ownership and DKIM.
export async function brevoReady(env,send=fetch){
 const domain='vesperalines.com'
 if(!env.BREVO_API_KEY||env.REMINDER_FROM!=='support@'+domain)return false
 const request=async(path,body)=>{
  const response=await send('https://api.brevo.com/v3/senders'+path,{
   method:body?'POST':'GET',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},
   redirect:'error',signal:AbortSignal.timeout(12000),body:body&&JSON.stringify(body)})
  if(!response.ok)throw Error(String(response.status))
  return response.json()
 }
 try{
  const {domains}=await request('/domains')
  const match=domains.find(d=>d.domain_name===domain)
  if(!match){
   if(env.BREVO_SETUP==='add-domain'){
    await request('/domains',{name:domain})
    console.info('Brevo domain added, DNS required')
   }else console.info('Brevo domain absent')
   return false
  }
  if(!match.authenticated||!match.verified){console.info('Brevo domain pending DNS');return false}
  const {senders}=await request('')
  const sender=senders.find(s=>s.email.toLowerCase()===env.REMINDER_FROM)
  if(!sender&&env.BREVO_SETUP==='add-domain'){
   await request('',{name:'Vespera',email:env.REMINDER_FROM})
   console.info('Brevo sender added, awaiting verification')
   return false
  }
  console.info(sender?.active?'Brevo ready':'Brevo sender inactive')
  return sender?.active===true
 }catch(e){console.warn('Brevo setup unavailable',/^\d{3}$/.test(e.message)?e.message:'network or format');return false}
}
