import {DatabaseSync} from 'node:sqlite'
import {createHash,timingSafeEqual} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'

// Counts how many visits reach each screen. It stores totals per day and traffic
// source, never a visitor: no IDs, answers, emails or IP addresses.
export const screens=['home',...Array.from({length:18},(_,i)=>'s'+(i+1)),'photo','email','plan','tap','wallet','nowallet','card','payerr','form','paid','book',
 // The face quiz counts its own screens, so the two never mix.
 ...['start','selfie','try','photo','badphoto','wrong','q1','q2','q3','age','mail','email','price','sample','plan','tap','wallet','nowallet','card','payerr','form','paid','book'].map(s=>'f-'+s)]
const known=new Set(screens),bots=/bot|crawl|spider|preview|facebookexternalhit|headless|lighthouse/i
const digest=v=>createHash('sha256').update(v).digest()
const dayOf=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(t)
export function funnel(env=process.env,now=Date.now){
 const dir=env.DATA_DIR,key=(env.STATS_KEY||'').trim()
 if(dir)mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(dir?join(dir,'funnel.sqlite'):':memory:')
 db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS visits(day TEXT,source TEXT,screen TEXT,n INTEGER NOT NULL,PRIMARY KEY(day,source,screen)) WITHOUT ROWID')
 // One time only: visits from before the ads were our own tests. They move to visits_tests,
 // and visits that came from Facebook or Instagram stay.
 if(!db.prepare('PRAGMA user_version').get().user_version){
  const tests="source NOT LIKE 'fb%' AND source NOT LIKE 'ig%' AND source NOT IN ('facebook','instagram')"
  db.exec(`BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS visits_tests(day TEXT,source TEXT,screen TEXT,n INTEGER NOT NULL,PRIMARY KEY(day,source,screen)) WITHOUT ROWID; INSERT OR REPLACE INTO visits_tests SELECT * FROM visits WHERE ${tests}; DELETE FROM visits WHERE ${tests}; PRAGMA user_version=1; COMMIT`)
 }
 // 27 December 2026, twice: before the ads of the face quiz, and again when they went live.
 // Its visits move to visits_tests, so the funnel starts from zero.
 if(db.prepare('PRAGMA user_version').get().user_version<3)
  db.exec("BEGIN IMMEDIATE; INSERT INTO visits_tests SELECT * FROM visits WHERE screen LIKE 'f-%' ON CONFLICT DO UPDATE SET n=n+excluded.n; DELETE FROM visits WHERE screen LIKE 'f-%'; PRAGMA user_version=3; COMMIT")
 const add=db.prepare('INSERT INTO visits VALUES (?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1')
 const hits=new Map(),tries=new Map()
 setInterval(()=>{hits.clear();tries.clear()},60000).unref()
 const over=(map,ip,max)=>{const n=(map.get(ip)||0)+1;if(map.size>20000&&n===1)return true;map.set(ip,n);return n>max}
 // Anyone can invent a utm_source, so a day keeps at most 40 of them.
 function label(day,value){
  const source=typeof value==='string'&&/^[a-z0-9][a-z0-9_.-]{0,31}$/.test(value)?value:'other'
  const seen=db.prepare('SELECT DISTINCT source FROM visits WHERE day=?').all(day).map(r=>r.source)
  return seen.includes(source)||seen.length<40?source:'other'
 }
 return async(req,res,path)=>{
  const respond=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(value?JSON.stringify(value):undefined)}
  if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json')return respond(400,{error:'Invalid request'})
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return respond(403,{})
  const ip=(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket?.remoteAddress||'unknown'
  let body
  try{let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>512)throw Error()}body=JSON.parse(raw)}catch{return respond(400,{error:'Bad request'})}
  if(path==='/api/step'){
   if(!known.has(body?.screen))return respond(400,{})
   if(over(hits,ip,300))return respond(429,{})
   if(!bots.test(req.headers['user-agent']||'bot')){
    const day=dayOf(now())
    // The side of the first-screen test travels with the screen name: s1~a, s1~b.
    add.run(day,label(day,body.from),body.screen+(/^[ab]$/.test(body.first)?'~'+body.first:''))
   }
   return respond(204)
  }
  if(key.length<12)return respond(503,{error:'STATS_KEY'})
  if(over(tries,ip,20))return respond(429,{})
  const given=String(req.headers.authorization||'').replace(/^Bearer /,'')
  if(!timingSafeEqual(digest(given),digest(encodeURIComponent(key))))return respond(403,{})
  return respond(200,{today:dayOf(now()),rows:db.prepare('SELECT day,source,screen,n FROM visits ORDER BY day').all()})
 }
}
