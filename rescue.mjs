import {randomUUID} from 'node:crypto'
import {keepWindow} from './whop.mjs'

// Finishes books that were paid for but not written, tells their buyers, and stops sales
// while OpenAI refuses to work for us. Runs inside the server once a minute.
const minute=60000,hour=60*minute
const spent=['credit_balance_exhausted','insufficient_quota','billing_hard_limit_reached','billing_not_active']
// 'money' or 'key' when a new attempt cannot help until the owner acts.
export const refusal=(status,code)=>spent.includes(code)||status===402?'money':status===401?'key':''

export function rescue({db,crm,whop,key,compose,send=fetch,now=Date.now}){
 db.exec(`CREATE TABLE IF NOT EXISTS jobs(code TEXT PRIMARY KEY,ref TEXT,facts TEXT,next INTEGER,tries INTEGER DEFAULT 0,written INTEGER DEFAULT 0,late INTEGER DEFAULT 0,message TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS first_books(ref TEXT PRIMARY KEY,expires INTEGER);
 CREATE TABLE IF NOT EXISTS alerts(name TEXT PRIMARY KEY,at INTEGER);`)
 const sql=q=>db.prepare(q)
 // Unknown until OpenAI has answered once, so a restart does not report a recovery.
 let refused,checked=0,busy=false
 const report=reason=>{refused=reason;checked=now()}
 const keep=(code,ref,facts,next,late,expires=now()+keepWindow)=>sql(`INSERT INTO jobs(code,ref,facts,next,late,message,expires) VALUES (?,?,?,?,?,?,?)
  ON CONFLICT(code) DO UPDATE SET facts=excluded.facts,next=excluded.next,late=MAX(late,excluded.late)`).run(code,ref,JSON.stringify(facts),next,late,randomUUID(),expires)
 const drop=code=>sql('DELETE FROM jobs WHERE code=?').run(code)

 // The smallest request there is. It shows an empty balance before a buyer meets it.
 async function probe(){
  try{
   const res=await send('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),body:JSON.stringify({model:'gpt-5.4-mini',store:false,input:'Reply OK',reasoning:{effort:'none'},max_output_tokens:16})})
   const reason=res.ok?'':refusal(res.status,(await res.json().catch(()=>null))?.error?.code)
   // Any other answer means the account itself is in order. Only an outage says nothing.
   if(reason||res.status<500)report(reason)
   else checked=now()
  }catch{checked=now()}
 }
 async function alerts(){
  if(refused===undefined||!crm)return
  const open=sql("SELECT at FROM alerts WHERE name='openai'").get()
  if(refused&&(!open||now()-open.at>12*hour)){
   const waiting=sql('SELECT COUNT(*) n FROM jobs WHERE written=0').get().n
   await crm.owner(refused==='money'?'Vespera: закончился баланс OpenAI':'Vespera: OpenAI не принимает ключ',
    [refused==='money'?'На балансе OpenAI нет денег, книги не пишутся.':'OpenAI отклоняет ключ OPENAI_API_KEY, книги не пишутся.',
     'Продажи на сайте на паузе. Книг в очереди: '+waiting+'.',
     refused==='money'?'Пополни баланс: https://platform.openai.com/settings/organization/billing':'Проверь ключ в Railway: проект stream-clipper, сервис vespera.',
     'Больше ничего делать не нужно: сайт сам откроет продажи, допишет книги и напишет покупателям.'].join('\n\n'))
   sql("INSERT OR REPLACE INTO alerts VALUES ('openai',?)").run(now())
  }else if(!refused&&open){
   await crm.owner('Vespera: книги снова пишутся','OpenAI снова отвечает. Продажи открыты, книги из очереди дописываются.')
   sql("DELETE FROM alerts WHERE name='openai'").run()
  }
 }
 // Buyers who closed the page before their book was started.
 async function collect(){
  if(!crm)return
  const rows=sql(`SELECT ref,MIN(paid) paid FROM receipts r WHERE kind='paid' AND renewed=0 AND paid>? AND paid<?
   AND NOT EXISTS (SELECT 1 FROM first_books f WHERE f.ref=r.ref) GROUP BY ref ORDER BY paid LIMIT 5`).all(now()-keepWindow,now()-10*minute)
  for(const {ref,paid} of rows){
   const member=await whop.membership(ref)
   if(member&&!sql('SELECT 1 FROM library WHERE member=?').get(member.id)&&!sql('SELECT 1 FROM jobs WHERE ref=?').get(ref)){
    const mark=await whop.orderMark(ref)
    if(!mark&&now()-paid<hour)continue
    const saved=mark&&sql('SELECT facts,expires FROM pending WHERE mark=? AND expires>?').get(mark,now())
    if(saved)keep(member.code,ref,JSON.parse(saved.facts),now(),0,saved.expires)
   }
   sql('INSERT OR IGNORE INTO first_books VALUES (?,?)').run(ref,now()+2*keepWindow)
  }
 }
 async function work(){
  for(const job of sql('SELECT * FROM jobs WHERE next<=? AND expires>? ORDER BY next LIMIT 3').all(now(),now())){
   const later=wait=>sql('UPDATE jobs SET tries=tries+1,next=? WHERE code=?').run(now()+wait,job.code)
   const member=await whop.membership(job.ref)
   if(!member||!job.written&&member.code!==job.code){drop(job.code);continue}
   if(!job.written){
    const result=await compose(member,JSON.parse(job.facts))
    if(result==='busy'){sql('UPDATE jobs SET next=? WHERE code=?').run(now()+minute,job.code);continue}
    if(result==='open'||result==='other'){drop(job.code);continue}
    if(result==='refused')return
    if(result==='failed'){
     later(Math.min(hour,2**job.tries*2*minute))
     if(job.tries===4)await crm?.owner('Vespera: книга не пишется','Книга покупателя не написалась 5 раз подряд, и это не баланс. Сервер продолжает пробовать. Причина в логах Railway: stream-clipper, vespera, поиск «Book part».').catch(()=>{})
     continue
    }
    console.info('Book written for a waiting buyer')
    sql('UPDATE jobs SET written=1,tries=0 WHERE code=?').run(job.code)
   }
   try{
    await crm?.finished(job.ref,member.key,job.late,job.message)
    drop(job.code)
   }catch(e){console.warn('Reading email deferred',e.status||0);later(5*minute)}
  }
 }
 async function tick(){
  if(busy)return
  busy=true
  try{
   sql('DELETE FROM jobs WHERE expires<=?').run(now())
   sql('DELETE FROM first_books WHERE expires<=?').run(now())
   if(refused||now()-checked>=5*minute)await probe()
   await alerts().catch(e=>console.warn('Owner alert deferred',e.status||0))
   await crm?.apology().catch(e=>console.warn('Personal letter deferred',e.status||0))
   await collect()
   if(!refused)await work()
  }catch(e){console.warn('Waiting books deferred',e.status||0)}
  finally{busy=false}
 }
 return {tick,keep,drop,report,done:code=>sql('UPDATE jobs SET written=1,tries=0,next=? WHERE code=?').run(now(),code),get closed(){return !!refused}}
}
