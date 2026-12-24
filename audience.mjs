import {htmlMail} from './mail.mjs'
import {randomUUID} from 'node:crypto'
import {brevo} from './crm.mjs'
const hour=3600000
const address=value=>typeof value==='string'&&/^[^\s@<>]{1,64}@[a-z0-9.-]{1,180}\.[a-z]{2,24}$/i.test(value.trim())?value.trim().toLowerCase():null
const amount=n=>Number(n?.amount??n??0)
export function classify(p){
 if(p.dispute_created_at&&!['dispute_won','resolution_won','dispute_warning_closed'].includes(p.substatus))return 'refund'
 if(['refunded','auto_refunded','dispute_lost'].includes(p.substatus)||p.status==='refunded'||p.auto_refunded||
    (amount(p.refunded_amount)>0&&amount(p.refunded_amount)>=amount(p.total)))return 'refund'
 return p.status==='paid'&&Date.parse(p.paid_at)>0&&amount(p.total)>0?'paid':null
}

export function audience(db,env,whop,mailReady,send=fetch){
 const api=brevo(env,send)
 db.exec(`CREATE TABLE IF NOT EXISTS audience(email TEXT PRIMARY KEY, created INTEGER, state TEXT DEFAULT 'leads', synced TEXT, checked INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS receipts(pid TEXT PRIMARY KEY,email TEXT,ref TEXT,paid INTEGER,kind TEXT,renewed INTEGER,message TEXT,delivered INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS receipts_email ON receipts(email,paid DESC);`)
 const sql=q=>db.prepare(q)
 // One-time, recipient-locked verification. Do not retry sends on restarts.
 async function checkMail(){
  const email=address(env.BREVO_TEST_TO)
  if(!email||!mailReady())return
  const {createHash}=await import('node:crypto')
  if(createHash('sha256').update(email).digest('hex')!=='8973f44c093c38fdaa68cec00a17bff42a3167447797c24751dcacdc616031a3'){console.warn('Brevo check recipient mismatch');return}
  const subject='Vespera · Your reading library'
  const textContent='Your Vespera email is working. This is a delivery check. No purchase or subscription was created.\n\nhttps://vesperalines.com/member.html\n\nVespera · support@vesperalines.com'
  const events=async()=>{
   const r=await api.request('smtp/statistics/events?days=2&limit=100&email='+encodeURIComponent(email))
   for(const name of ['Vespera · Email delivery check',subject]){
    const results=(r.events||[]).filter(e=>e.email?.toLowerCase()===email&&e.subject===name).map(e=>e.event).filter(e=>/^[a-z_]{2,30}$/i.test(e))
    console.info('Brevo verified recipient',name===subject?'branded':'previous',results.join(',')||'pending')
   }
  }
  db.exec('CREATE TABLE IF NOT EXISTS brand_delivery_check (id INTEGER PRIMARY KEY)')
  if(sql('SELECT id FROM brand_delivery_check WHERE id=1').get())return events()
  const icon=await fetch('https://vesperalines.com/vespera-mail.png',{signal:AbortSignal.timeout(10000)})
  if(!icon.ok||!icon.headers.get('content-type')?.includes('image/png')){console.warn('Brevo check waiting for logo');return}
  if(!sql('INSERT OR IGNORE INTO brand_delivery_check VALUES (1)').run().changes)return
  await api.request('smtp/email','POST',{sender:{email:env.REMINDER_FROM,name:'Vespera'},to:[{email}],subject,textContent,htmlContent:htmlMail(subject,textContent),headers:{idempotencyKey:'20a5c9db-ad56-4262-af6e-1e72fa256edf'}})
  console.info('Brevo branded check accepted')
  for(const ms of [10000,35000,75000,120000])setTimeout(()=>events().catch(()=>console.warn('Brevo check log unavailable')),ms).unref()
 }
 if(env.BREVO_TEST_TO)setTimeout(()=>checkMail().catch(e=>console.warn('Brevo check unavailable',e.status||0)),25000).unref()
 let ids,busy=false,lastFull=0
 // Match a previously requested delivery diagnostic without logging addresses or message IDs.
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='delivery_check'").get()){
  const id=sql('SELECT message FROM delivery_check WHERE id=1').get()?.message
  if(id)api.request('smtp/statistics/events?limit=100&days=1').then(data=>{
   const normalize=s=>String(s).replace(/[<>]/g,'').trim()
   const events=(data.events||[]).filter(e=>normalize(e.messageId)===normalize(id)||e.subject==='Vespera · Email delivery check').map(e=>e.event).filter(e=>/^[a-z_]{2,30}$/i.test(e))
   console.info('Brevo check delivery',events.join(',')||'no matching event')
   if(events.includes('delivered'))sql('DELETE FROM delivery_check WHERE id=1').run()
  }).catch(e=>console.warn('Brevo status unavailable',e.status||0))
 }
 function lead(input){
  const email=address(input?.email)
  if(!email||input?.save!==true)return false
  sql('INSERT OR IGNORE INTO audience(email,created) VALUES (?,?)').run(email,Date.now())
  return true
 }
 function record(p){
  const kind=classify(p),email=address(p.customer_email||p.user?.email),ref=p.membership_id??p.membership?.id
  if(!kind)return
  if(!email||!/^mem_[a-zA-Z0-9]+$/.test(ref)||!p.id){console.warn('Vespera CRM incomplete payment');return}
  const when=Date.parse(p.paid_at)||Date.parse(p.created_at)
  if(!when)return
  const renewed=p.billing_reason==='subscription_cycle'?1:0
  db.exec('BEGIN IMMEDIATE')
  try{
   sql('INSERT OR IGNORE INTO audience(email,created) VALUES (?,?)').run(email,Date.now())
   const changed=sql(`INSERT INTO receipts(pid,email,ref,paid,kind,renewed,message) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(pid) DO UPDATE SET kind=excluded.kind WHERE receipts.kind!=excluded.kind`).run(p.id,email,ref,when,kind,renewed,randomUUID())
   if(changed.changes)sql('UPDATE audience SET checked=0 WHERE email=?').run(email)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 async function sync(email,state){
  const wanted=state.split(',').map(k=>ids[k])
  const unlinkListIds=Object.values(ids).filter(id=>!wanted.includes(id))
  const path='contacts/'+encodeURIComponent(email)
  try{await api.request(path,'PUT',{listIds:wanted,unlinkListIds})}
  catch(e){
   if(e.status!==404)throw e
   await api.request('contacts','POST',{email,listIds:wanted})
  }
 }
 async function receipt(row,member){
  if(!mailReady()||row.delivered||Date.now()-row.paid>24*hour)return
  const renew=!!row.renewed
  const subject=renew?'Your Vespera membership has renewed':'Your Vespera membership is active'
  const textContent=[renew?'Your renewal includes a new 22-page reading.':'Your first 22-page reading is included.',
   'Return to your quiz tab to review your lines and read online. Downloading the PDF is optional. If you closed the tab, start a new scan at https://vesperalines.com/quiz-palm before generating your first reading.',
   'Find your Vespera license key in Whop Orders. Use it to unlock the report and open your chapter library at https://vesperalines.com/member.html',
   member.cancel?'Your membership is set to end on '+new Date(member.end).toISOString().slice(0,10)+' UTC.':'Next renewal: $19.99 plus applicable tax on '+new Date(member.end).toISOString().slice(0,10)+' UTC, then every 30 days until canceled.',
   'Manage or cancel before renewal in Whop Orders: https://whop.com/@me/settings/orders/','Vespera · support@vesperalines.com'].join('\n\n')
  await api.request('smtp/email','POST',{sender:{email:env.REMINDER_FROM,name:'Vespera'},to:[{email:row.email}],subject,textContent,htmlContent:htmlMail(subject,textContent),headers:{idempotencyKey:row.message}})
  sql('UPDATE receipts SET delivered=1 WHERE pid=?').run(row.pid)
 }
 async function reconcile(person){
  const {email}=person
  const rows=sql('SELECT * FROM receipts WHERE email=? ORDER BY paid DESC').all(email)
  let state='leads',current,member
  if(rows.length){
   state=rows[0].kind==='refund'?'refund':'past'
   const seen=new Set()
   for(const row of rows){
    if(seen.has(row.ref))continue
    seen.add(row.ref)
    if(row.kind!=='paid')continue
    const m=await whop.membership(row.ref)
    if(!m)continue
    current=row;member=m
    state='buyers'+(m.cancel?',ending':'')+(row.renewed?',renewed':'')
    break
   }
  }
  sql('UPDATE audience SET state=? WHERE email=?').run(state,email)
  if(current){
   try{await receipt(current,member)}catch(e){console.warn('Brevo receipt deferred',e.status||0);current.retry=true}
  }
  if(person.synced!==state){
   await sync(email,state)
   sql('UPDATE audience SET synced=? WHERE email=?').run(state,email)
  }
  sql('UPDATE audience SET checked=? WHERE email=?').run(current?.retry?0:Date.now(),email)
 }
 async function tick(){
  if(busy)return
  busy=true
  try{
   if(!ids){
    ids=await api.setup()
    console.info('Vespera lists',JSON.stringify(ids))
   }
   const full=Date.now()-lastFull>=hour
   let after
   do{
    const page=await whop.payments(after)
    for(const p of page.rows)record(p)
    if(page.next&&page.next===after)throw Error('Repeated cursor')
    after=page.next
   }while(after&&full)
   if(full){lastFull=Date.now();console.info('Vespera CRM payments reconciled')}
   const batch=sql(`SELECT * FROM audience WHERE checked=0 OR synced IS NOT state
    OR (state!='leads' AND checked<?) ORDER BY checked LIMIT 100`).all(Date.now()-10*60000)
   for(const person of batch){
    try{await reconcile(person)}
    catch(e){console.warn('Vespera CRM contact deferred',e.status||0);if(e.status===429)break}
   }
  }catch(e){console.warn('Vespera CRM sync deferred',e.status||0)}
  finally{busy=false}
 }
 return {lead,tick}
}
