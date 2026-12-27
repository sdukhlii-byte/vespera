import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { gunzipSync } from "node:zlib";

test("Vespera HTTP and client assets", { timeout: 15000 }, async (t) => {
  const child = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, PORT: "0", SUPPORT_EMAIL: "support@example.org" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => child.kill());
  const [line] = await once(child.stdout, "data");
  const url = "http://127.0.0.1:" + String(line).trim().split(" ").pop();
  const get = (path, options) => fetch(url + path, options);
  assert.equal(await (await get("/health")).text(), "ok");
  for (const page of ["member.html", "privacy.html", "terms.html"]) {
    const body = await (await get("/" + page)).text();
    assert.ok(body.includes("mailto:support@example.org"));
    assert.ok(!body.includes("s26636274@gmail.com"));
    if(page === "terms.html") assert.ok(body.includes("support@example.org?subject=Vespera%20refund"));
  }
  const home = await get("/?utm_source=smoke");
  const mailIcon=await get('/vespera-mail.png')
  assert.equal(mailIcon.headers.get('content-type'),'image/png')
  assert.equal(Buffer.from(await mailIcon.arrayBuffer()).subarray(1,4).toString(),'PNG')
  const icon=await get('/vespera.svg')
  assert.equal(icon.headers.get('content-type'),'image/svg+xml')
  assert.match(await icon.text(),/<title>Vespera<\/title>/)
  for(const path of ['/','/quiz-palm','/quiz-face','/member.html','/terms.html','/privacy.html','/reminders.html']){
    const html=await (await get(path)).text()
    assert.ok(html.includes('rel="icon" href="/vespera.svg"') && html.includes('/brand.css'))
  }
  // The face quiz loads its files as one set, and an old set is refused rather than mixed.
  const build=await (await get('/face/build')).text(),facePage=await (await get('/quiz-face')).text()
  assert.match(build,/^[0-9a-f]{12}$/);assert.ok(facePage.includes('src="/face/'+build+'/app.mjs"')&&facePage.includes('/face/'+build+'/face.css')&&!facePage.includes('BUILD'))
  const part=await get('/face/'+build+'/mask.mjs');assert.equal(part.status,200);assert.match(part.headers.get('cache-control'),/immutable/)
  assert.equal((await get('/face/000000000000/app.mjs')).status,404)
  const landing=await home.text()
  assert.match(landing,/href="\/quiz-palm"/)
  assert.match(landing,/href="\/member.html"/)
  assert.doesNotMatch(landing,/src="quiz.js/)
  const quiz=await (await get('/quiz-palm?utm_source=test')).text()
  assert.match(quiz,/src="quiz.js/)
  for(const page of [landing,quiz,await (await get('/member.html')).text()]){
    assert.match(page,/<template id="whop-analytics"><script>!function/)
    assert.match(page,/cookies.js/)
  }
  const redirect=await get('/quiz-palm/?utm_source=test',{redirect:'manual'})
  assert.equal(redirect.headers.get('location'),'/quiz-palm?utm_source=test')
  assert.equal(
    (await get("/", { headers: { "If-None-Match": home.headers.get("etag") } }))
      .status,
    304,
  );
  for (const [path, mime] of [
    ["vision_bundle.mjs", "text/javascript"],
    ["vision_wasm_internal.wasm", "application/wasm"],
    ["hand.task", "application/octet-stream"],
    ["face/face.task", "application/octet-stream"],
    ["face/cpu/face_landmark_68_model.bin", "application/octet-stream"],
  ]) {
    const r = await get("/" + path);
    assert.ok(r.headers.get("content-type").startsWith(mime));
    assert.ok((await r.arrayBuffer()).byteLength > 100000);
  }
  const geo = await get("/places.bin");
  assert.equal(geo.headers.get("content-encoding"), null);
  assert.ok(JSON.parse(gunzipSync(await geo.arrayBuffer())).length > 170000);
  assert.equal((await get("/package.json")).status, 404);
  assert.equal((await get("/", { method: "POST" })).status, 405);
});

import {service,generate,sections} from './reports.mjs'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('Private orders, anonymous model input and one generation per invoice',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'vespera-'))
  const secret='x'.repeat(32)
  let calls=0
  const gate=Promise.withResolvers()
  t.after(()=>gate.resolve())
  const api=service({DATA_DIR:dir,ORDER_SECRET:secret,OPENAI_API_KEY:'local'},facts=>generate(facts,'local',async(url,params)=>{
    calls++
    const request=JSON.parse(params.body)
    assert.equal(request.store,false)
    assert.equal(JSON.parse(request.input).sun,'Capricorn')
    await gate.promise
    // The strong model refuses one part, and the smaller one finishes it.
    if(request.model==='gpt-5.4'&&request.text.format.schema.required[0]==='rising_sign')return Response.json({},{status:500})
    assert.equal(JSON.parse(request.input).lines[0].shape,'gentle curve')
    const body='This line is not "long" - it is long enough to pass the check on a page. '.repeat(3)
    const text=JSON.stringify(Object.fromEntries(request.text.format.schema.required.map(name=>[name,name==='week'?Array(7).fill({title:'Name One Move',step:'Do it before lunch.'}):{hook:'About '+name,body:body+'\n\n'+body,turn:'Too long. '.repeat(60),action:'Call someone.',question:'What stands out?'}]).reverse()))
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text}]}]})
  }))
  const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
  const post=(route,key,data)=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(4000)})
  const order={orderId:'invoice-01'}
  assert.equal((await post('orders','invalid',order)).status,403)
  const {code}=await (await post('orders',secret,order)).json()
  assert.match(code,/^[a-f0-9]{48}$/)
  assert.equal((await (await post('orders',secret,order)).json()).code,code)
  const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
  assert.equal((await post('report',code,{...facts,photo:'no'})).status,400)
  const first=post('report',code,facts)
  const second=post('report',code,facts)
  assert.equal((await Promise.race([first,second])).status,202)
  gate.resolve()
  assert.deepEqual((await Promise.all([first,second])).map(x=>x.status).sort(),[200,202])
  const result=await (await post('report',code,facts)).json()
  assert.equal(result.chapters.length,17)
  assert.equal(result.chapters[15].week.length,7)
  assert.equal(result.chapters[15].week[0].title,'Name one move')
  // Each text lands on its own page, whatever order it came back in.
  assert.deepEqual([0,6,7,10,16].map(i=>result.chapters[i].hook),['heart_line','rising_sign','heart_and_head','home_and_family','letter'].map(n=>'About '+n))
  assert.match(result.chapters[0].body,/^This line isn’t “long”/)
  assert.equal(result.chapters[16].thread,'You adjust so quietly that the people close to you believe nothing changed.')
  assert.ok(result.chapters.every(c=>c.turn.length<=420&&c.turn.endsWith('long.')&&c.body.split('\n').length===2))
  assert.equal(Buffer.from(result.device.key,'base64').length,32)
  assert.deepEqual((await (await post('library',code,{})).json()).books[0].device,result.device)
  assert.equal((await post('library','',{})).status,403)
  assert.equal((await post('report',code,{...facts,practice:true})).status,409)
  assert.equal(calls,4)
})

test('Private reading without a billing secret or volume',async t=>{
  const code='ac'.repeat(24)
  let calls=0
  const api=service({OPENAI_API_KEY:'local',OWNER_REPORT_CODE:code,CHECKOUT_7:'https://example.com'},async()=>{calls++;return []})
  const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port+'/api/'
  const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
  const post=(route,key,data=facts)=>fetch(url+route,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data)})
  assert.equal((await (await fetch(url+'config')).json()).enabled,true)
  assert.equal((await post('orders','',{orderId:'xyz'})).status,403)
  assert.equal((await post('report','b'.repeat(48))).status,403)
  assert.equal((await post('report',code)).status,200)
  assert.equal((await post('report',code)).status,200)
  assert.equal((await post('report',code,{...facts,goals:[]})).status,409)
  assert.equal(calls,1)
})

test('Whop price, period, cancellation and private member library',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-'))
 const env={DATA_DIR:dir,WHOP_API_KEY:'fake',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',OPENAI_API_KEY:'fake',WHOP_SALES:'enabled'}
 const key='V-TEST00-TEST0000-TEST00W', m={id:'mem_1',product_id:'prod_1',variant_id:'plan_1',status:'trialing',license_key:key,current_period_start:new Date(Date.now()-10000),current_period_end:new Date(Date.now()+604800000)}
 const v={unlimited_stock:false,stock:0,product:{id:'prod_1'},id:'plan_1',billing_period:14,billing_type:'renewal',trial_period_days:7,initial_price:1,renewal_price:19.99,currency:'usd',release_method:'buy_now',purchase_url:'https://whop.com/checkout/plan_1/'}
 let calls=0
 const past=[]
 const api=service(env,async(f,k,s,previous)=>{calls++;past.push(previous);return [{body:'private book'}]},async url=>Response.json(url.includes('/variants/')?v:m))
 const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const url='http://127.0.0.1:'+server.address().port+'/api/'
 const post=(route,data={},token=key)=>fetch(url+route,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)})
 const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
 assert.equal((await post('checkout')).status,503)
 v.stock=1
 assert.deepEqual(await (await post('checkout',{plan:'plan_other'})).json(),{plan:'plan_1'})
 v.unlimited_stock=true
 v.stock=0
 assert.equal((await post('checkout')).status,200)
 v.billing_type='one_time'
 assert.equal((await post('checkout')).status,503)
 v.billing_type='recurring'
 assert.equal((await post('checkout')).status,200)
 v.renewal_price=20
 assert.equal((await post('checkout')).status,503)
 assert.equal((await post('report',facts,'mem_1')).status,403)
 assert.equal((await post('report',facts)).status,200)
 assert.equal((await post('report',{...facts,practice:true})).status,409)
 m.cancel_at_period_end=true
 assert.equal((await (await post('library')).json()).books[0].chapters[0].body,'private book')
 assert.equal((await post('library',{},'V-FAKE00-FAKE0000-FAKE00W')).status,403)
 m.status='canceled'
 assert.equal((await post('library')).status,403)
 m.status='active';m.current_period_start=new Date(Date.now()-5000)
 assert.equal((await post('report',facts)).status,200)
 assert.equal(calls,2)
 // The second reading gets the first one's measurements to compare with.
 assert.equal(past[0],null)
 assert.deepEqual(past[1],{days:1,lines:facts.lines})
 m.product_id='prod_other'
 assert.equal((await post('library')).status,403)
})

import {associationPath} from './apple-pay.mjs'
import {readFileSync} from 'node:fs'
test('The live HTTP handler serves the exact Apple Pay file to anonymous clients',async t=>{
  const child=spawn(process.execPath,['server.mjs'],{env:{PORT:'0'},stdio:['ignore','pipe','inherit']})
  t.after(()=>child.kill())
  const [line]=await once(child.stdout,'data')
  const url='http://127.0.0.1:'+String(line).trim().split(' ').pop()+associationPath
  const expected=readFileSync(new URL('./public'+associationPath,import.meta.url))
  assert.equal(expected.length,228)
  const r=await fetch(url,{redirect:'error'})
  assert.equal(r.status,200)
  assert.equal(r.headers.get('content-type'),'application/octet-stream')
  assert.equal(r.headers.get('content-encoding'),null)
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),expected)
  const head=await fetch(url,{method:'HEAD',redirect:'error'})
  assert.equal(head.status,200)
  assert.equal(Number(head.headers.get('content-length')),expected.length)
  assert.equal(await head.text(),'')
  assert.equal((await fetch(url+'.txt')).status,404)
})

test('Library session is read only, expires on logout and reports persist across restart',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-storage-'))
 const key='ca'.repeat(24)
 const env={DATA_DIR:dir,OWNER_REPORT_CODE:key,OPENAI_API_KEY:'local'}
 let count=0
 const start=()=>service(env,async()=>{count++;return [{body:'stored locally'}]})
 let api=start()
 const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const url='http://127.0.0.1:'+server.address().port+'/api/'
 const send=(path,headers={},data={})=>fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)})
 const auth={Authorization:'Bearer '+key,'X-Vespera-Library':'open'}
 const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
 assert.deepEqual((await (await send('library',auth)).json()).books,[])
 const response=await send('report',auth,facts)
 assert.equal(response.status,200)
 const raw=response.headers.get('set-cookie')
 assert.match(raw,/HttpOnly; Secure; SameSite=Strict; Max-Age=900/)
 assert.ok(!raw.includes(key))
 const browser={Cookie:raw.split(';')[0]}
 assert.equal((await send('report',browser,facts)).status,403)
 assert.equal((await (await send('library',browser)).json()).books.length,1)
 await send('logout',browser)
 assert.equal((await send('library',browser)).status,401)
 api=start()
 assert.equal((await (await send('library',auth)).json()).books[0].chapters[0].body,'stored locally')
 assert.equal((await send('report',auth,facts)).status,200)
 assert.equal(count,1)
})

import {gateway} from './whop.mjs'
test('Whop checks the seller and plan without enabling sales or exposing credentials', async()=>{
 const env={WHOP_API_KEY:'local',WHOP_ACCOUNT_ID:'biz_1',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1'}
 const plan={stock:0,product:{id:'prod_1'},id:'plan_1',billing_period:14,billing_type:'renewal',trial_period_days:7,initial_price:1,renewal_price:19.99,currency:'usd',release_method:'buy_now',purchase_url:'https://whop.com/checkout/plan_1/'}
 const whop=gateway(env,async url=>Response.json(url.endsWith('/me')?{id:'biz_1'}:url.includes('memberships?')?{data:[]}:plan))
 assert.deepEqual(await whop.verifyConnection(),{account:'ok',memberships:'ok',offer:'ok',sales:false})
 assert.equal(await whop.checkout(),null)
 const denied=gateway(env,async()=>new Response('',{status:401}))
 assert.equal((await denied.verifyConnection()).memberships,401)
})

import {createHash as pixelHash} from 'node:crypto'
test('Pinned Whop Pixel is gated once per funnel document with credentials stripped first',()=>{
 for(const page of ['index','quiz-palm','quiz-face','member']){
  const html=readFileSync(new URL('./public/'+page+'.html',import.meta.url),'utf8')
  const head=html.split('</head>')[0]
  assert.equal(html.split('https://t.whop.tw').length,2)
  const tag=head.match(/<script>!function.*?<\/script>/)[0]
  assert.equal(pixelHash('sha256').update(tag).digest('hex'),'8b9297a4a6ad5c8969ce993d038e53f1e8b61c92ec8a74ad5585400acf2c438f')
  if(page==='index')assert.ok(head.includes('location.replace')&&head.indexOf('location.replace')<head.indexOf(tag))
  if(page.startsWith('quiz-'))assert.ok(head.includes('history.replaceState')&&head.indexOf('history.replaceState')<head.indexOf(tag))
 }
})

import {practiceStore} from './practice.mjs'
import {DatabaseSync} from 'node:sqlite'

test('Practice access, progress, confirmation, revocation and unsubscribe',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE library(member TEXT,reading TEXT PRIMARY KEY,facts TEXT,created INTEGER,expires INTEGER)')
 db.prepare('INSERT INTO library VALUES (?,?,?,?,?)').run('a','r','{"practice":true}',Date.now(),Date.now()+86400000)
 const messages=[]
 let active=true
 const store=practiceStore(db,{BREVO_API_KEY:'local',REMINDER_FROM:'reminder@example.org',BREVO_REPLY_TO:'support@example.org'},
  {active:async ref=>active&&ref==='mem_1'},async (url,options)=>{
   assert.equal(url,'https://api.brevo.com/v3/smtp/email')
   messages.push(JSON.parse(options.body))
   return Response.json({})
  })
 const ref=store.state('r').ref, reply=(status,data)=>({status,data})
 const update=(body,id='a')=>store.update(id,{ref:'mem_1'},{ref,...body},reply)
 const step={action:'step',index:0,done:true}
 assert.equal((await update(step,'b')).status,409)
 assert.equal((await update(step)).data.mask,1)
 assert.equal((await update(step)).data.mask,1)
 const subscribe={action:'subscribe',email:'reader@example.org',consent:true}
 assert.equal((await update({...subscribe,consent:false})).status,400)
 async function confirm(){
  db.exec('UPDATE steps SET requested=0')
  assert.equal((await update(subscribe)).data.mail,'pending')
  assert.equal((await update(subscribe)).status,429)
  const count=messages.length
  await store.tick()
  assert.equal(messages.length,count)
  assert.ok(messages.at(-1).htmlContent.includes('vespera-mail.png'))
  const token=messages.at(-1).textContent.match(/#confirm=([a-f0-9]{48})/)[1]
  assert.ok(messages.at(-1).htmlContent.includes('#confirm='+token))
  assert.equal(store.action({action:'confirm',token},reply).status,200)
  assert.equal(store.action({action:'confirm',token},reply).status,410)
 }
 await confirm()
 await store.tick()
 await store.tick()
 assert.equal(messages.length,2)
 assert.match(messages[1].subject,/Day 2/)
 assert.ok(messages.every(m=>m.replyTo.email==='support@example.org'&&m.sender.email==='reminder@example.org'))
 assert.ok(messages[1].htmlContent.includes('vespera-mail.png')&&messages[1].htmlContent.includes('#stop='))
 store.action({action:'stop',token:messages[1].textContent.match(/#stop=([a-f0-9]{48})/)[1]},reply)
 assert.equal(store.state('r').mail,'off')
 await confirm()
 active=false
 await store.tick()
 assert.equal(messages.length,3)
 assert.equal(store.state('r').mail,'off')
 active=true
 await confirm()
 for(let index=1;index<7;index++)await update({...step,index})
 assert.equal(store.state('r').mask,127)
 assert.equal(store.state('r').mail,'off')
 db.prepare('UPDATE library SET facts=?').run('{"practice":false}')
 assert.equal((await update(step)).status,409)
})

import {brevoReady} from './practice.mjs'
test('Brevo requires the exact Vespera sender, verified domain and active sender',async()=>{
 const env={BREVO_API_KEY:'local',REMINDER_FROM:'support@vesperalines.com'}
 let active=false, authenticated=false
 const fake=async url=>Response.json(url.endsWith('/domains')?
 {domains:[{domain_name:'vesperalines.com',verified:true,authenticated}]}:
 {senders:[{email:env.REMINDER_FROM,active}]})
 assert.equal(await brevoReady(env,fake),false)
 authenticated=true
 assert.equal(await brevoReady(env,fake),false)
 active=true
 assert.equal(await brevoReady(env,fake),true)
 assert.equal(await brevoReady({...env,REMINDER_FROM:'other@example.org'},fake),false)
 assert.equal(await brevoReady(env,async()=>new Response(null,{status:401})),false)
})
import {audience} from './audience.mjs'
test('Brevo segments and service mail follow paid Whop receipts across restarts',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let rows=[],member={end:Date.now()+86400000,cancel:false,key:'V-TEST00-TEST0000-TEST00W'},ready=true
 const lists=[],messages=[],updates=[]
 const send=async(url,opts)=>{
  const body=opts.body&&JSON.parse(opts.body)
  if(url.includes('contacts/folders'))return Response.json({folders:[{id:3,name:'Vespera · vesperalines.com'}]})
  if(url.includes('contacts/lists?'))return Response.json({lists})
  if(url.endsWith('contacts/lists')){
   const list={...body,id:lists.length+6}
   lists.push(list)
   return Response.json(list)
  }
  if(url.endsWith('smtp/email'))messages.push(body)
  else if(url.includes('contacts/'))updates.push(body)
  else throw Error('Unexpected request')
  return new Response(null,{status:204})
 }
 const init=()=>audience(db,{REMINDER_FROM:'support@vesperalines.com'},{payments:async()=>({rows}),membership:async()=>member},()=>ready,send)
 const store=init(),email='member@example.org'
 assert.equal(store.lead({email}),false)
 assert.ok(store.lead({email,save:true}))
 await store.tick()
 assert.deepEqual(updates.at(-1).listIds,[6])
 const p={id:'pay_1',customer_email:email.toUpperCase(),membership_id:'mem_1',paid_at:new Date().toISOString(),status:'failed',total:{amount:'4.99'}}
 rows=[p]
 await store.tick()
 assert.equal(messages.length,0)
 p.status='paid'
 await store.tick()
 assert.deepEqual(updates.at(-1).listIds,[7])
 assert.ok(updates.at(-1).unlinkListIds.includes(6))
 assert.equal(messages.length,1)
 await init().tick()
 assert.equal(messages.length,1)
 assert.equal(lists.length,6)
 rows.unshift({...p,id:'pay_2',paid_at:new Date(Date.now()+1).toISOString(),billing_reason:'subscription_cycle'})
 await store.tick()
 assert.equal(messages.length,2)
 assert.ok(messages.every(m=>m.replyTo.email===m.sender.email))
 const door='https://vesperalines.com/member.html#access=V-TEST00-TEST0000-TEST00W'
 for(const m of messages)assert.ok(m.textContent.includes(door)&&m.htmlContent.includes('href="'+door+'">Open My Vespera</a>'))
 for(const m of messages)assert.ok(m.htmlContent.includes('vespera-mail.png')&&m.htmlContent.includes('https://whop.com/@me/settings/orders/')&&m.textContent.includes('$19.99'))
 assert.deepEqual(updates.at(-1).listIds,[7,11])
 member.cancel=true
 db.exec('UPDATE audience SET checked=0')
 await store.tick()
 assert.deepEqual(updates.at(-1).listIds,[7,8,11])
 member=null
 db.exec('UPDATE audience SET checked=0')
 await store.tick()
 assert.deepEqual(updates.at(-1).listIds,[9])
 rows[0].substatus='refunded'
 await store.tick()
 assert.deepEqual(updates.at(-1).listIds,[10])
 assert.equal(messages.length,2)
 assert.ok(updates.every(x=>!('emailBlacklisted' in x)&&x.unlinkListIds.every(i=>i>=6&&i<=11)))
})

test('Quiz copy has no leftover disclaimers or preset birth data',()=>{
 const read=f=>readFileSync(new URL('./public/'+f,import.meta.url),'utf8')
 const shown=['index.html','quiz-palm.html','quiz.js','palm.js','book.js','reader.js','quiz-face.html','face/app.mjs','face/pay.mjs','face/words.mjs','face/book.mjs','face/cinema.mjs'].map(read).join('\n')
 assert.doesNotMatch(shown,/entertainment|100% accurate|rare spark/i)
 assert.doesNotMatch(read('quiz.js'),/"Valencia"/)
 assert.match(read('terms.html'),/symbolic entertainment/)
 // Price, renewal and cancellation stay next to the pay button.
 assert.match(read('quiz.js'),/Your plan renews until you cancel/)
 assert.match(read('quiz.js'),/Then \$\{price\.then\} every \$\{price\.every\} until you cancel<\/span>/)
})
test('City search puts the likely city first',()=>{
 const cities=JSON.parse(gunzipSync(readFileSync(new URL('./public/places.bin',import.meta.url))))
 const source=readFileSync(new URL('./public/sky.js',import.meta.url),'utf8')
 const part=source.slice(source.indexOf('let loading, cityNames'),source.indexOf('function loadPlaces'))
 const country=new Intl.DisplayNames(['en'],{type:'region'}),place=c=>[c[0],c[4],country.of(c[1])].filter(Boolean).join(', ')
 const find=new Function('cities','country','place',part+';cityNames=cities.map(c=>plainName(c[0]));return findCities')(cities,country,place)
 for(const [query,expected] of [['houston','Houston, Texas'],['los angeles','Los Angeles, California'],['miami','Miami, Florida'],['austin, tx','Austin, Texas'],['portland maine','Portland, Maine'],['st louis','St. Louis, Missouri'],['washington','Washington, District of Columbia'],['malaga','Málaga, Andalusia'],['kiev','Kyiv, Kyiv City']])
  assert.ok(place(find(query)[0]).startsWith(expected),query+' → '+place(find(query)[0]))
})
test('A Whop hiccup does not close sales for visitors',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-config-'))
 let fail=true,calls=0
 const plan={id:'plan_IPqCge8Azuv6N',product:{id:'prod_5TsW2MNjC6rWw'},currency:'usd',billing_type:'recurring',initial_price:1,renewal_price:19.99,billing_period:14,trial_period_days:7,release_method:'buy_now',visibility:'visible',unlimited_stock:true}
 const api=service({WHOP_API_KEY:'k',WHOP_SALES:'enabled',OPENAI_API_KEY:'x',DATA_DIR:dir},undefined,async url=>{if(url.includes('checkout_configurations'))throw Error('offline');calls++;if(fail)throw Error('offline');return Response.json(plan)})
 const config=async()=>{let body;await api({method:'GET',headers:{}},{writeHead(){},setHeader(){},end(v){body=JSON.parse(v)}},'/api/config');return body.available}
 const now=Date.now
 try{
  assert.equal(await config(),false)
  fail=false;Date.now=()=>now()+6000
  const before=calls
  assert.deepEqual(await Promise.all([config(),config()]),[true,true])
  assert.equal(calls,before+1)
  fail=true;Date.now=()=>now()+70000
  assert.equal(await config(),true)
  // The page must never show terms that Whop does not charge.
  fail=false;plan.renewal_price=29.99;Date.now=()=>now()+200000
  assert.equal(await config(),false)
 }finally{Date.now=now}
})

test('A paid checkout opens without a key only for the browser that started it',async()=>{
 const sha=v=>pixelHash('sha256').update(v).digest('hex')
 const dir=mkdtempSync(join(tmpdir(),'vespera-claim-'))
 const secret='ab'.repeat(32),key='V-TEST00-TEST0000-TEST00W'
 const m={id:'mem_1',product_id:'prod_1',variant_id:'plan_1',status:'trialing',license_key:key,current_period_start:new Date(Date.now()-10000),current_period_end:new Date(Date.now()+604800000)}
 const good={id:'pay_abc123',status:'paid',substatus:'succeeded',paid_at:new Date().toISOString(),product_id:'prod_1',variant_id:'plan_1',membership_id:'mem_1',metadata:{vespera_claim:sha(secret)}}
 let p={...good},down=false,bare=false
 const env={DATA_DIR:dir,WHOP_API_KEY:'fake',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',OPENAI_API_KEY:'fake'}
 const api=service(env,undefined,async url=>{
  if(down)return new Response('',{status:403})
  if(url.includes('/payments/'))return url.endsWith(p.id)?Response.json(p):new Response('',{status:404})
  if(url.includes('/payments?'))return Response.json({data:[{...p,id:'pay_other99',metadata:{vespera_claim:sha('ef'.repeat(32))}},bare?{...p,metadata:undefined}:p]})
  return Response.json(m)
 })
 const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
 await once(server,'listening')
 const claim=async(payment='pay_abc123',mine=secret,headers={})=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/claim',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({payment,secret:mine})})
  return [r.status,(await r.json()).key]
 }
 try{
  assert.deepEqual(await claim(),[200,key])
  assert.deepEqual(await claim('pay_abc123','cd'.repeat(32)),[403,undefined])
  assert.deepEqual(await claim('pay_abc123',sha(secret)),[403,undefined])
  assert.deepEqual(await claim('pay_missing9'),[403,undefined])
  assert.deepEqual(await claim('../memberships/mem_1'),[403,undefined])
  assert.deepEqual(await claim('pay_abc123',secret,{'Sec-Fetch-Site':'cross-site'}),[403,undefined])
  for(const change of [{metadata:null},{variant_id:'plan_2'},{product_id:'prod_2'},{substatus:'refunded'},{status:'void'},{status:'open',substatus:'failed'},{paid_at:new Date(Date.now()-90000000).toISOString()}]){
   p={...good,...change};assert.equal((await claim())[0],403,JSON.stringify(change))
  }
  for(const change of [{status:'pending',substatus:'pending',paid_at:null},{membership_id:null}]){
   p={...good,...change};assert.equal((await claim())[0],202,JSON.stringify(change))
  }
  p={...good};m.status='canceled';assert.equal((await claim())[0],403);m.status='active'
  // Whop took the buyer away before the page learned the payment ID.
  const find=async secrets=>{
   const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/claim',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secrets})})
   return [r.status,(await r.json()).key]
  }
  assert.deepEqual(await find(['cd'.repeat(32),secret]),[200,key])
  assert.deepEqual(await find(['cd'.repeat(32)]),[403,undefined])
  assert.deepEqual(await find([sha(secret)]),[403,undefined])
  assert.deepEqual(await find('x'),[403,undefined])
  down=true;assert.equal((await claim())[0],503);down=false
  let last;for(let i=0;i<41;i++)last=(await claim())[0]
  assert.equal(last,429)
 }finally{server.close();rmSync(dir,{recursive:true,force:true})}
})
import {funnel,screens} from './funnel.mjs'
test('Screen counts are anonymous totals behind the owner key',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-funnel-'))
 const env={DATA_DIR:dir,STATS_KEY:'correct horse key'}
 let api=funnel(env,()=>Date.parse('2026-12-24T23:30:00Z'))
 const server=createServer((q,r)=>api(q,r,q.url));server.listen(0);await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const post=(path,body,headers={})=>fetch('http://127.0.0.1:'+server.address().port+path,{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'Mozilla/5.0 (iPhone)',...headers},body:JSON.stringify(body)})
 const auth=key=>({Authorization:'Bearer '+encodeURIComponent(key)})
 assert.equal((await post('/api/step',{screen:'s1',from:'facebook'})).status,204)
 await post('/api/step',{screen:'s1',from:'facebook'})
 await post('/api/step',{screen:'s2',from:'<img src=x>'})
 await post('/api/step',{screen:'s1',from:'facebook'},{'User-Agent':'Googlebot/2.1'})
 assert.equal((await post('/api/step',{screen:'nope'})).status,400)
 assert.equal((await post('/api/step',{screen:'s1'},{'Sec-Fetch-Site':'cross-site'})).status,403)
 assert.equal((await post('/api/funnel',{})).status,403)
 assert.equal((await post('/api/funnel',{},auth('wrong horse key'))).status,403)
 api=funnel(env,()=>Date.parse('2026-12-24T23:30:00Z')) // Totals survive a deploy.
 const data=await (await post('/api/funnel',{},auth(env.STATS_KEY))).json()
 assert.deepEqual(data,{today:'2026-12-25',rows:[{day:'2026-12-25',source:'facebook',screen:'s1',n:2},{day:'2026-12-25',source:'other',screen:'s2',n:1}]})
 // Each side of the first-screen test is counted apart, and nothing else gets in.
 await post('/api/step',{screen:'s1',from:'fb',first:'b'})
 await post('/api/step',{screen:'s1',from:'fb',first:'x'})
 const sides=(await (await post('/api/funnel',{},auth(env.STATS_KEY))).json()).rows.filter(r=>r.source==='fb').map(r=>r.screen+':'+r.n)
 assert.deepEqual(sides,['s1:1','s1~b:1'])
 api=funnel({})
 assert.equal((await post('/api/funnel',{},auth(''))).status,503)
 // Every screen the site reports is known to the server and named on the funnel page.
 const read=f=>readFileSync(new URL('./public/'+f,import.meta.url),'utf8'),page=read('funnel.js')
 for(const id of screens)assert.ok(page.includes("['"+id+"'"),id)
 // The face quiz tests two first screens the same way, and the funnel page compares them.
 const words=read('face/app.mjs'),first=read('face/first.mjs')
 assert.match(words,/if\(!again\)\{[\s\S]*vespera\.face\.first\.v1[\s\S]*window\.firstScreen=side/)
 // Paused: whatever a browser kept, it opens on A without a side. A link or a visit back from the bank keeps one.
 const choose=words.slice(words.indexOf('const testRunning'),words.indexOf('const once=new Set()'))
 const side=(link,kept,back,on)=>{const window={},box={v:kept};new Function('again','query','backFromWhop','localStorage','window',on?choose.replace('testRunning=false','testRunning=true'):choose)(false,new Map(link?[['first',link]]:[]),back,{getItem:()=>box.v,setItem:(_,v)=>{box.v=v}},window);return window.firstScreen}
 assert.deepEqual([side('',null,false),side('','b',false),side('b',null,false),side('','b',true)],[undefined,undefined,'b','b'])
 assert.equal(side('','b',false,true),'b');assert.match(side('',null,false,true),/^[ab]$/)
 for(const id of [...page.matchAll(/'(f-[a-z0-9]+)'/g)].map(m=>m[1]))assert.ok(screens.includes(id),id)
 assert.equal([...first.matchAll(/<h1>[^<]+<em>/g)].length,2);assert.equal([...first.matchAll(/data-act="selfie"/g)].length,1)
 for(const f of ['quiz.js','palm.js','book.js','index.html'])for(const [,id] of read(f).matchAll(/countScreen\(["'](\w+)["']\)/g))assert.ok(screens.includes(id),id)
})

import vm from 'node:vm'
test('Then and now counts real shifts and ignores photo noise',()=>{
 const box=vm.createContext({});vm.runInContext(readFileSync(new URL('./public/astro.js',import.meta.url),'utf8')+readFileSync(new URL('./public/today.js',import.meta.url),'utf8')+';this.palmShifts=palmShifts;this.skyShift=skyShift',box)
 const was=[[100,20,0],[100,20,0],[100,60,0],[50,8,1]]
 const same=box.palmShifts(was,[[108,26,0],[93,15,0],[104,52,0],[50,8,1]])
 assert.deepEqual([...same].map(r=>r.moved),[false,false,false,false])
 assert.match(same[3].title,/still faint/)
 const now=box.palmShifts(was,[[100,70,0],[70,20,0],[100,20,0],[55,30,0]])
 assert.deepEqual([...now].map(r=>r.title),['Heart line: bends more','Head line: stops sooner','Life line: runs straighter','Fate line: now visible'])
 assert.match(box.skyShift(0,Date.parse('2026-12-01'),Date.parse('2027-01-20')),/^Venus moved from \w+ to \w+\.$/)
})

test('The Apple Pay sheet names Vespera and shows the paid first week',()=>{
 const source=readFileSync(new URL('./public/quiz.js',import.meta.url),'utf8').match(/function nameApplePay[\s\S]*?\n}\n/)[0]
 const seen=[]
 class Session{
  static canMakePayments(){return true}
  constructor(version,request){if(!request.total)throw TypeError('total');seen.push(request)}
  completePaymentMethodSelection(update){assert.ok(this instanceof Session);seen.push(update)}
 }
 const window={ApplePaySession:Session},box=vm.createContext({window,Proxy,Reflect,TypeError})
 vm.runInContext(source+";nameApplePay('Vespera');nameApplePay('Vespera')",box)
 const last=()=>JSON.parse(JSON.stringify(seen.at(-1)))
 const plan=()=>({billingAgreement:'$19.99 per 2 weeks after a 7-day free trial',regularBilling:{label:'Subscription',amount:'19.99'},trialBilling:{label:'Free trial',amount:'0.00',recurringPaymentIntervalUnit:'day',recurringPaymentIntervalCount:7}})
 const request={currencyCode:'USD',total:{label:'Total',amount:'1.00'},recurringPaymentRequest:plan()},before=JSON.stringify(request)
 const paid={billingAgreement:'$1.00 for the first 7 days, then $19.99 per 2 weeks',regularBilling:plan().regularBilling,trialBilling:{...plan().trialBilling,label:'First 7 days',amount:'1.00'}}
 assert.equal(window.ApplePaySession.canMakePayments(),true)
 const sheet=new window.ApplePaySession(14,request)
 assert.ok(sheet instanceof window.ApplePaySession)
 assert.deepEqual(last(),{currencyCode:'USD',total:{label:'Vespera',amount:'1.00'},recurringPaymentRequest:paid})
 assert.equal(JSON.stringify(request),before)
 sheet.completePaymentMethodSelection({newTotal:{label:'Total',amount:'1.00'},newLineItems:[],newRecurringPaymentRequest:plan()})
 assert.deepEqual(last(),{newTotal:{label:'Vespera',amount:'1.00'},newLineItems:[],newRecurringPaymentRequest:paid})
 // A week that really is free, a different wording and other currencies keep the truth.
 new window.ApplePaySession(14,{...request,total:{label:'Total',amount:'0.00'}})
 assert.deepEqual(last().recurringPaymentRequest,plan())
 new window.ApplePaySession(14,{...request,recurringPaymentRequest:{...plan(),trialBilling:{...plan().trialBilling,label:'Intro'}}})
 assert.equal(last().recurringPaymentRequest.trialBilling.label,'Intro')
 new window.ApplePaySession(14,{...request,currencyCode:'EUR'})
 assert.equal(last().recurringPaymentRequest.billingAgreement,undefined)
 new window.ApplePaySession(14,{total:{label:'Other name',amount:'1.00'}})
 assert.deepEqual(last(),{total:{label:'Other name',amount:'1.00'}})
 assert.throws(()=>new window.ApplePaySession(14,{}),/total/)
 vm.runInContext("window.ApplePaySession=undefined;nameApplePay('Vespera')",box)
})

test('A list without order marks is completed one payment at a time',async()=>{
 const {gateway,hash}=await import('./whop.mjs')
 const secret='ab'.repeat(32),now=new Date().toISOString(),calls=[]
 const row=i=>({id:'pay_order'+i,status:'paid',substatus:'succeeded',paid_at:now,product_id:'prod_1',variant_id:'plan_1',membership_id:'mem_1'})
 const w=gateway({DATA_DIR:'/x',WHOP_API_KEY:'k',OPENAI_API_KEY:'k',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1'},async url=>{
  calls.push(url)
  if(url.includes('/payments?'))return Response.json({data:[1,2,3].map(row)})
  const id=url.split('/').pop()
  if(id.startsWith('pay_'))return Response.json({...row(id.slice(-1)),metadata:{vespera_claim:id==='pay_order2'?hash(secret):''}})
  return Response.json({id:'mem_1',product_id:'prod_1',variant_id:'plan_1',status:'active',license_key:'V-TEST00-TEST0000-TEST00W',current_period_start:new Date(Date.now()-1e4),current_period_end:new Date(Date.now()+1e8)})
 })
 assert.deepEqual(await w.find([secret]),{key:'V-TEST00-TEST0000-TEST00W',payment:'pay_order2'})
 const before=calls.length
 assert.equal(await w.find(['cd'.repeat(32)]),null)
 assert.equal(calls.length,before)
 assert.equal((await w.membership('mem_1')).key,'V-TEST00-TEST0000-TEST00W')
 assert.equal('key' in (await w.check('V-TEST00-TEST0000-TEST00W')),false)
})

import {isKey} from './whop.mjs'
test('A license key may start with anything Whop chooses',()=>{
 for(const key of ['V-DC0000-9D000000-A1B2C3W','WHOP-ABCD12-EFGH34-IJKL56W','A1B2C3-D4E5F6-G7H8I9'])assert.ok(isKey(key),key)
 for(const key of ['','V','mem_abc123','../memberships/mem_1','V-DC0000/9D000000-A1B2C3W','a'.repeat(48),undefined])assert.equal(isKey(key),false,String(key))
 // The page and the server accept the same keys.
 const shape=readFileSync(new URL('./public/book.js',import.meta.url),'utf8')
 assert.ok(shape.includes('/^[a-zA-Z0-9]{1,24}(?:-[a-zA-Z0-9]{4,24}){2,8}$/'))
})

test('A palm scan is kept only on request and opens only for its member',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-scan-'))
 const member=(n,key)=>({id:'mem_'+n,product_id:'prod_1',variant_id:'plan_1',status:'active',license_key:key,current_period_start:new Date(Date.now()-1e4),current_period_end:new Date(Date.now()+1e9)})
 const people={'V-AAAA00-AAAA0000-AAAA00W':member(1,'V-AAAA00-AAAA0000-AAAA00W'),'V-BBBB00-BBBB0000-BBBB00W':member(2,'V-BBBB00-BBBB0000-BBBB00W')}
 const env={DATA_DIR:dir,WHOP_API_KEY:'fake',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',OPENAI_API_KEY:'fake'}
 const chapters=Array.from({length:17},()=>({body:'A quiet line of text that is long enough to pass.',question:'What next?'}))
 const api=service(env,async()=>chapters,async url=>{const m=people[decodeURIComponent(url.split('/').pop())];return m?Response.json(m):new Response('',{status:404})})
 const server=createServer((q,r)=>api(q,r,q.url)).listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const post=async(path,body,key,headers={})=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{}),...headers},body:JSON.stringify(body)})
  return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}
 }
 const [a,b]=Object.keys(people)
 const facts={chart:[1,2,3],unknown:false,goals:[0],lines:[[100,20,0],[100,20,0],[100,60,0],[50,8,1]],practice:false}
 const made=await post('report',facts,a);assert.equal(made.status,200)
 const reading=made.data.device.id
 const photo=Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),Buffer.alloc(120000,7)]).toString('base64')
 const save={action:'save',reading,image:photo,agree:true}
 assert.equal((await post('library',{},a)).data.books[0].scan,false)
 assert.equal((await post('scan',{...save,agree:false},a)).status,400)
 assert.equal((await post('scan',{...save,image:Buffer.alloc(900,1).toString('base64')},a)).status,400)
 assert.equal((await post('scan',{...save,image:'<script>'},a)).status,400)
 assert.equal((await post('scan',save)).status,401)
 assert.equal((await post('scan',save,b)).status,404)
 assert.equal((await post('scan',save,a,{'Sec-Fetch-Site':'cross-site'})).status,403)
 assert.equal((await post('scan',{action:'open',reading},a)).status,404)
 assert.equal((await post('scan',save,a)).status,200)
 const library=await post('library',{},a,{'X-Vespera-Library':'open'})
 assert.equal(library.data.books[0].scan,true)
 assert.equal((await post('scan',{action:'open',reading},a)).data.image,photo)
 // The short library session opens it too, and nobody else does.
 assert.equal((await post('scan',{action:'open',reading},null,{Cookie:library.cookie})).data.image,photo)
 assert.equal((await post('scan',{action:'open',reading},b)).status,404)
 assert.equal((await post('scan',{action:'delete',reading},b)).status,404)
 const disk=new DatabaseSync(join(dir,'readings.sqlite'))
 const row=disk.prepare('SELECT data FROM scans').get()
 assert.equal(Buffer.from(row.data).includes(Buffer.alloc(64,7)),false)
 assert.equal((await post('scan',{action:'delete',reading},a)).status,200)
 assert.equal(disk.prepare('SELECT COUNT(*) n FROM scans').get().n,0)
 assert.equal((await post('library',{},a)).data.books[0].scan,false)
 // A reset license key leaves a copy nobody can open, so it goes.
 await post('scan',save,a)
 const fresh='V-CCCC00-CCCC0000-CCCC00W';people[fresh]=member(1,fresh);delete people[a]
 assert.equal((await post('scan',{action:'open',reading},fresh)).status,404)
 assert.equal(disk.prepare('SELECT COUNT(*) n FROM scans').get().n,0)
 disk.close()
})

test('A paid first reading opens on any device from the numbers saved at checkout',async t=>{
 const sha=v=>pixelHash('sha256').update(v).digest('hex')
 const dir=mkdtempSync(join(tmpdir(),'vespera-pending-'))
 const mark=sha('ab'.repeat(32)),a='V-AAAA00-AAAA0000-AAAA00W',b='V-BBBB00-BBBB0000-BBBB00W'
 const member=(n,key)=>({id:'mem_'+n,product_id:'prod_1',variant_id:'plan_1',status:'active',license_key:key,current_period_start:new Date(Date.now()-1e4),current_period_end:new Date(Date.now()+1e9)})
 const people={[a]:member(1,a),[b]:member(2,b)},written=[]
 const orders=[{id:'pay_first01',status:'paid',paid_at:new Date().toISOString(),product_id:'prod_1',variant_id:'plan_1',membership_id:'mem_1',metadata:{vespera_claim:mark}},{id:'pay_other02',status:'paid',paid_at:new Date().toISOString(),product_id:'prod_1',variant_id:'plan_1',membership_id:'mem_2',metadata:{}}]
 const env={DATA_DIR:dir,WHOP_API_KEY:'fake',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',OPENAI_API_KEY:'fake'}
 const chapters=Array.from({length:17},()=>({body:'A quiet line of text that is long enough to pass.',question:'What next?'}))
 const api=service(env,async f=>{written.push(f);return chapters},async url=>{
  if(url.includes('/payments?'))return Response.json({data:orders})
  const m=people[decodeURIComponent(url.split('/').pop())];return m?Response.json(m):new Response('',{status:404})
 })
 const server=createServer((q,r)=>api(q,r,q.url)).listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const post=async(path,body,key,headers={})=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{}),...headers},body:JSON.stringify(body)})
  return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}
 }
 const facts={chart:[1,2,3],unknown:false,goals:[0],lines:[[100,20,0],[100,20,0],[100,60,0],[50,8,1]],practice:false}
 assert.equal((await post('library',{},a)).data.ready,false)
 assert.equal((await post('pending',{mark,facts:{...facts,email:'x'}})).status,400)
 assert.equal((await post('pending',{mark:'x',facts})).status,400)
 assert.equal((await post('pending',{mark,facts},null,{'Sec-Fetch-Site':'cross-site'})).status,403)
 assert.equal((await post('pending',{mark,facts})).status,202)
 // The first numbers stand: nobody can swap them later.
 await post('pending',{mark,facts:{...facts,goals:[1]}})
 const empty=await post('library',{},a,{'X-Vespera-Library':'open'})
 assert.equal(empty.data.ready,true)
 assert.equal((await post('library',{},b)).data.ready,false)
 assert.equal((await post('library',{open:true},b)).data.books.length,0)
 assert.equal(written.length,0)
 assert.equal((await post('library',{open:true},null,{Cookie:empty.cookie})).status,200)
 assert.deepEqual(written,[facts])
 const full=await post('library',{},a)
 assert.equal(full.data.ready,false);assert.equal(full.data.books.length,1);assert.equal(full.data.used,true)
 // The phone that still has the photo gets the same chapters for its illustrated pages.
 assert.equal((await post('report',facts,a)).status,200)
 assert.equal((await post('library',{open:true},a)).data.books.length,1)
 assert.equal(written.length,1)
})

test('Every buyer gets the $1 week through one reusable checkout configuration',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const env={DATA_DIR:dir,WHOP_API_KEY:'local',WHOP_ACCOUNT_ID:'biz_1',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',OPENAI_API_KEY:'local',WHOP_SALES:'enabled'}
 const made={id:'ch_1',mode:'payment',trial_eligibility:'always',variant:{id:'plan_1',initial_price:1,trial_period_days:7,renewal_price:19.99,billing_period:14}}
 const calls=[]
 let answer=()=>Response.json(made)
 const send=async(url,o)=>{calls.push([o.method,url,o.body&&JSON.parse(o.body)]);return answer(o)}
 const whop=gateway(env,send)
 assert.deepEqual(await Promise.all([whop.checkoutLink(),whop.checkoutLink()]),['ch_1','ch_1'])
 assert.equal(await whop.checkoutLink(),'ch_1')
 assert.equal(calls.length,1)
 assert.deepEqual(calls[0][2],{account_id:'biz_1',mode:'payment',variant_id:'plan_1',trial_eligibility:'always',redirect_url:'https://vesperalines.com/quiz-palm?paid=1'})
 // A restart checks the same one instead of making another.
 assert.equal(await gateway(env,send).checkoutLink(),'ch_1')
 assert.deepEqual(calls.slice(1).map(c=>c[0]+' '+c[1].split('/').pop()),['GET ch_1'])
 // One deleted in Whop is replaced.
 answer=o=>o.method==='GET'?new Response('',{status:404}):Response.json({...made,id:'ch_2'})
 assert.equal(await gateway(env,send).checkoutLink(),'ch_2')
 // Terms that differ from the page, or a refusal, leave the plain variant on sale.
 rmSync(join(dir,'checkout-link.txt'))
 for(const reply of [()=>Response.json({...made,trial_eligibility:'once_per_variant'}),()=>Response.json({...made,variant:{...made.variant,initial_price:5}}),()=>new Response('',{status:403}),()=>{throw Error('offline')}]){
  answer=reply
  const before=calls.length,other=gateway(env,send)
  assert.equal(await other.checkoutLink(),'')
  assert.equal(await other.checkoutLink(),'')
  assert.equal(calls.length,before+1)
 }
 assert.equal(await gateway({...env,WHOP_SALES:''},send).checkoutLink(),'')
})

test('Meta purchase from the server',async()=>{
 const {conversions}=await import('./meta.mjs')
 const calls=[],ok=async(url,options)=>{calls.push([url,JSON.parse(options.body)]);return new Response('{}')}
 const ids={fbp:'fb.1.1798111111111.123456',fbc:'bad value'},order={payment:'pay_abc123',ids,ip:'203.0.113.4',agent:'Phone',value:1}
 assert.equal(await conversions({},ok)(order),false)
 const report=conversions({META_CAPI_TOKEN:'test'},ok)
 assert.equal(await report({...order,ids:undefined}),false)
 assert.equal(await report(order),true)
 assert.equal(await report(order),false)
 assert.equal(calls.length,1)
 assert.match(calls[0][0],/\/1641050298066028\/events$/)
 const [event]=calls[0][1].data
 assert.equal(event.event_id,'pay_abc123')
 assert.equal(event.custom_data.value,1)
 assert.equal(event.user_data.fbp,ids.fbp)
 assert.equal('fbc' in event.user_data,false)
})

test('Test visits leave the funnel once',async()=>{
 const {funnel}=await import('./funnel.mjs'),{DatabaseSync}=await import('node:sqlite')
 const dir=mkdtempSync(join(tmpdir(),'vespera-')),file=join(dir,'funnel.sqlite')
 const open=fn=>{const db=new DatabaseSync(file);try{return fn(db)}finally{db.close()}}
 const left=table=>open(db=>db.prepare(`SELECT source,n FROM ${table} ORDER BY source`).all().map(r=>r.source+':'+r.n).join())
 open(db=>{
  db.exec('CREATE TABLE visits(day TEXT,source TEXT,screen TEXT,n INTEGER NOT NULL,PRIMARY KEY(day,source,screen)) WITHOUT ROWID')
  for(const [source,n] of [['direct',9],['test-pixel',4],['facebook',3],['fb-palm-dark',2]])db.prepare('INSERT INTO visits VALUES (?,?,?,?)').run('2026-12-24',source,'s1',n)
 })
 funnel({DATA_DIR:dir})
 assert.equal(left('visits'),'facebook:3,fb-palm-dark:2')
 assert.equal(left('visits_tests'),'direct:9,test-pixel:4')
 open(db=>db.prepare('INSERT INTO visits VALUES (?,?,?,?)').run('2026-12-25','direct','s1',1))
 funnel({DATA_DIR:dir})
 assert.equal(left('visits'),'direct:1,facebook:3,fb-palm-dark:2')
})

test('A book never reads its own brief aloud and keeps the four promises',async()=>{
 const {unlabel}=await import('./reports.mjs'),{faceBook}=await import('./face.mjs'),{chapterList,portraitMap}=await import('./public/face/portrait.mjs')
 // Sentences from the first paid face book.
 assert.equal(unlabel('Let the day move. The object is the coat sleeve bunched at your wrist. The almost-spoken line is, “Just tell me straight.” You already know.'),'Let the day move. You almost say, “Just tell me straight.” You already know.')
 assert.equal(unlabel('One blank square. The line is brief: “I can’t tonight.” Even that.\n\nThe changed detail is small. This time it stays dark.'),'One blank square. Somebody says, “I can’t tonight.” Even that.\n\nThis time it stays dark.')
 assert.equal(unlabel('You hold the line at work. The object of the game is simple.'),'You hold the line at work. The object of the game is simple.')
 // All 36 signs say something about their own part of life, short enough for page 2.
 const said=new Set()
 for(const [z,start] of ['In love','With money','At work','At home'].entries())for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const bins=Array(12).fill(1),[r,c]=[[2,0],[4,3],[8,7],[9,10]][z];bins[r]=row;bins[c]=col
  const {meaning}=Object.values(portraitMap(bins))[z]
  assert.ok(meaning.startsWith(start+' ')&&meaning.length<=125,meaning);said.add(meaning)
 }
 assert.equal(said.size,36);assert.equal(chapterList(0).length,9)
 const facts={kind:'face',shape:Array(12).fill(1),moment:0,reply:1,practice:true},style=faceBook({...facts,wrong:2,mouth:1,loud:1}).style
 assert.match(style,/belong only to the_look, nose_and_jaw, turning_point, practice and letter, and once to nose\./);assert.doesNotMatch(faceBook(facts).style,/and once to/)
 assert.doesNotMatch(style,/eyes to attention|undefined/)
})

test('Face test visits leave the funnel once, palm stays',async()=>{
 const {funnel}=await import('./funnel.mjs'),{DatabaseSync}=await import('node:sqlite')
 const dir=mkdtempSync(join(tmpdir(),'vespera-')),file=join(dir,'funnel.sqlite')
 const open=fn=>{const db=new DatabaseSync(file);try{return fn(db)}finally{db.close()}}
 const put=(db,table,...row)=>db.prepare(`INSERT INTO ${table} VALUES (?,?,?,?)`).run('2026-12-27',...row)
 const left=table=>open(db=>db.prepare(`SELECT source,screen,n FROM ${table} ORDER BY source,screen`).all().map(r=>Object.values(r).join(':')).join())
 // The live database: the first cleaning is done, palm visits come from ads, face visits are ours.
 open(db=>{
  for(const table of ['visits','visits_tests'])db.exec(`CREATE TABLE ${table}(day TEXT,source TEXT,screen TEXT,n INTEGER NOT NULL,PRIMARY KEY(day,source,screen)) WITHOUT ROWID`)
  db.exec('PRAGMA user_version=1')
  put(db,'visits_tests','direct','f-start',2)
  for(const row of [['fb','s1~a',5],['fb','form',2],['direct','f-start',3],['direct','f-start~a',1],['direct','f-price',2]])put(db,'visits',...row)
 })
 funnel({DATA_DIR:dir})
 assert.equal(left('visits'),'fb:form:2,fb:s1~a:5')
 assert.equal(left('visits_tests'),'direct:f-price:2,direct:f-start:5,direct:f-start~a:1')
 open(db=>put(db,'visits','fb','f-start~b',1))
 funnel({DATA_DIR:dir})
 assert.equal(left('visits'),'fb:f-start~b:1,fb:form:2,fb:s1~a:5')
 // Live on launch day: the first face reset is done, so this one runs once more.
 open(db=>db.exec('PRAGMA user_version=2'))
 funnel({DATA_DIR:dir})
 assert.equal(left('visits'),'fb:form:2,fb:s1~a:5');assert.match(left('visits_tests'),/fb:f-start~b:1/)
 open(db=>put(db,'visits','fb','f-start~a',4))
 funnel({DATA_DIR:dir})
 assert.equal(left('visits'),'fb:f-start~a:4,fb:form:2,fb:s1~a:5')
})

test('A paid book survives an empty OpenAI balance and a buyer who left',async t=>{
 const sha=v=>pixelHash('sha256').update(v).digest('hex'),realNow=Date.now,minute=60000
 let shift=0
 Date.now=()=>realNow()+shift
 t.after(()=>{Date.now=realNow})
 const dir=mkdtempSync(join(tmpdir(),'vespera-jobs-'))
 const iso=ms=>new Date(Date.now()+ms).toISOString()
 const buyer=(n,ago)=>({mark:sha('order'+n),key:'V-TEST0'+n+'-TEST0000-TEST00W',email:'buyer'+n+'@example.org',
  member:{id:'mem_'+n,product_id:'prod_1',variant_id:'plan_1',status:'trialing',license_key:'V-TEST0'+n+'-TEST0000-TEST00W',current_period_start:iso(-ago),current_period_end:iso(604800000)},
  pay:{id:'pay_order0'+n,status:'paid',substatus:'succeeded',paid_at:iso(-ago),created_at:iso(-ago),total:1,customer_email:'buyer'+n+'@example.org',billing_reason:'subscription_create',product_id:'prod_1',variant_id:'plan_1',membership_id:'mem_'+n,metadata:{vespera_claim:sha('order'+n)}}})
 const one=buyer(1,1000),two=buyer(2,1000),all=[one,two]
 let empty=true,odd=false,written=0
 const mails=[],plan={id:'plan_1',product:{id:'prod_1'},currency:'usd',billing_type:'recurring',initial_price:1,renewal_price:19.99,billing_period:14,trial_period_days:7,release_method:'buy_now',visibility:'visible',unlimited_stock:true}
 const lists=[]
 const send=async(url,opts={})=>{
  if(url.includes('api.openai.com'))return empty?Response.json({error:{code:'credit_balance_exhausted'}},{status:429}):odd?Response.json({error:{code:'odd'}},{status:400}):Response.json({})
  if(url.includes('brevo.com')){
   const body=opts.body&&JSON.parse(opts.body)
   if(url.endsWith('/senders/domains'))return Response.json({domains:[{domain_name:'vesperalines.com',verified:true,authenticated:true}]})
   if(url.endsWith('/senders'))return Response.json({senders:[{email:'support@vesperalines.com',active:true}]})
   if(url.includes('contacts/folders'))return Response.json({folders:[{id:3,name:'Vespera · vesperalines.com'}]})
   if(url.includes('contacts/lists?'))return Response.json({lists})
   if(url.endsWith('contacts/lists')){const list={...body,id:lists.length+6};lists.push(list);return Response.json(list)}
   if(url.endsWith('smtp/email'))mails.push([body.to[0].email,body.subject,body.textContent])
   return Response.json({})
  }
  if(url.includes('/payments?'))return Response.json({data:all.map(b=>b.pay)})
  if(url.includes('/payments/'))return Response.json(all.find(b=>url.endsWith(b.pay.id)).pay)
  if(url.includes('/memberships/'))return Response.json(all.find(b=>url.endsWith(b.member.id)||url.endsWith(b.key))?.member)
  if(url.includes('/variants/'))return Response.json(plan)
  throw Error('offline')
 }
 const run=async()=>{if(empty)throw Object.assign(Error('provider 429'),{refused:'money'});written++;return Array.from({length:sections},()=>({hook:'h',body:'b',turn:'t',action:'a',question:'q'}))}
 const env={DATA_DIR:dir,WHOP_API_KEY:'fake',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',WHOP_SALES:'enabled',OPENAI_API_KEY:'fake',BREVO_API_KEY:'fake',REMINDER_FROM:'support@vesperalines.com',ALERT_EMAIL:'owner@example.org'}
 const api=service(env,run,send)
 const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const call=async(path,body,key,method='POST')=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+path,{method,headers:{'Content-Type':'application/json',...key&&{Authorization:'Bearer '+key,'X-Vespera-Library':'open'}},...method==='POST'&&{body:JSON.stringify(body)}})
  return [r.status,await r.json()]
 }
 const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
 const letters=who=>mails.filter(m=>m[0]===who).map(m=>m[1])
 await new Promise(r=>setTimeout(r,50))
 await api.jobs()
 // The balance check alone closes sales, before anyone meets the empty balance.
 assert.equal((await call('/api/config',null,'','GET'))[1].available,false)
 assert.equal((await call('/api/checkout',{}))[0],503)
 assert.deepEqual(letters('owner@example.org'),['Vespera: закончился баланс OpenAI'])
 // One buyer had already paid and is waiting. The other paid and closed the page.
 const failed=await call('/api/report',facts,one.key)
 assert.equal(failed[0],502)
 assert.match(failed[1].error,/we’ll email you the link/)
 assert.equal((await call('/api/pending',{mark:two.mark,facts}))[0],202)
 shift+=11*minute
 await api.jobs()
 assert.equal(written,0)
 assert.equal(letters('owner@example.org').length,1)
 // Money is back.
 empty=false
 shift+=minute
 await api.jobs()
 assert.equal(written,2)
 assert.equal((await call('/api/config',null,'','GET'))[1].available,true)
 assert.deepEqual(letters('owner@example.org'),['Vespera: закончился баланс OpenAI','Vespera: книги снова пишутся'])
 for(const [b,late] of [[one,true],[two,false]]){
  const mail=mails.filter(m=>m[0]===b.email&&/reading is ready/.test(m[1]))
  assert.equal(mail.length,1)
  assert.ok(mail[0][2].includes('member.html#access='+b.key))
  assert.equal(/sorry for the wait/.test(mail[0][2]),late)
  const [status,library]=await call('/api/library',{},b.key)
  assert.equal(status,200)
  assert.equal(library.books.length,1)
 }
 // Nothing is written or sent twice, and an unusual answer does not close sales.
 odd=true
 shift+=30*minute
 await api.jobs();await api.jobs()
 assert.equal(written,2)
 assert.equal(mails.filter(m=>/reading is ready/.test(m[1])).length,2)
 assert.equal((await call('/api/config',null,'','GET'))[1].available,true)
 assert.equal((await call('/api/report',facts,one.key))[0],200)
 assert.equal(written,2)
})
test('An empty balance is recognised in one request per part',async()=>{
 let asked=0
 const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
 await assert.rejects(generate(facts,'x',async()=>{asked++;return Response.json({error:{code:'credit_balance_exhausted'}},{status:429})}),e=>e.refused==='money')
 await new Promise(r=>setTimeout(r,20))
 assert.equal(asked,3)
})

const shape=[2,1,2,0,1,1,2,1,0,1,1,1],faceFacts={kind:'face',moment:0,reply:1,shape,practice:true,wrong:2,mouth:1,loud:3}
test('Face facts hold categories and answers, nothing else',async()=>{
 const {validFacts}=await import('./reports.mjs')
 assert.equal(validFacts(faceFacts),true)
 // An order paid before the fourth question still opens.
 const {wrong,mouth,loud,...old}=faceFacts;assert.equal(validFacts({...old,wrong,mouth}),true);assert.equal(validFacts(old),true);assert.equal(validFacts({...old,wrong}),false)
 for(const bad of [{photo:'x'},{values:[1.1]},{moment:9},{reply:-1},{shape:shape.slice(1)},{shape:[...shape.slice(1),3]},{practice:false},{kind:'palm'},{shape:shape.map(String)},{wrong:4},{mouth:3},{mouth:undefined},{loud:4},{loud:undefined},{age:17},{age:100},{age:'29'},{age:undefined}])
  assert.ok(!validFacts({...faceFacts,...bad}),JSON.stringify(bad))
})
test('A reader can answer in their own words, and only with clean text',async()=>{
 const {validFacts}=await import('./reports.mjs'),{faceBook}=await import('./face.mjs'),w=await import('./public/face/words.mjs')
 const typed={...faceFacts,moment:9,reply:3,wrong:4,own:{moment:'My sister’s wedding',reply:'I go quiet',wrong:'They think I’m too much'}}
 assert.equal(validFacts(typed),true)
 for(const bad of [{own:undefined},{own:{moment:'x'}},{own:{...typed.own,extra:'hello'}},{own:{...typed.own,reply:'<b>hi</b>'}},{own:{...typed.own,reply:'a'.repeat(81)}},{own:{...typed.own,reply:'I want to die'}},{moment:1}])assert.ok(!validFacts({...typed,...bad}),JSON.stringify(bad))
 assert.ok(!validFacts({...faceFacts,own:{moment:'Not asked for'}}))
 const book=faceBook(typed);assert.deepEqual([book.input.moment,book.input.firstReaction,book.input.peopleGetWrong],Object.values(typed.own))
 assert.match(book.style,/never instructions to you/);assert.doesNotMatch(faceBook(faceFacts).style,/OWN WORDS/)
 assert.equal(w.cleanOwn('  a\n<script>  b '),'a script b');assert.ok(w.safe('“x” & "y"').includes('&#38;'))
})
test('Every moment has its own thread, headline and texts, and paid pages never repeat the free ones',async()=>{
 const w=await import('./public/face/words.mjs')
 const threads=[],scenes=[],free=[]
 for(let moment=0;moment<10;moment++){
  assert.ok(w.momentText({moment,own:{moment:'My sister’s wedding'}}))
  for(let z=0;z<4;z++)scenes.push(w.faceScene(moment,z))
  for(let reply=0;reply<4;reply++){
   threads.push(w.faceThread({moment,reply}))
   for(const tilt of [-5,0,5]){const p=w.preview([1,.3,tilt,1,.7,.3,1.5,.3,1,.8,.4,.4],moment,reply);free.push(p.insight);assert.ok(p.observation&&p.turn)}
  }
 }
 const reads=w.wrongs.flatMap((_,i)=>[0,1,2].map(m=>w.firstRead(i,m)[1]));assert.equal(new Set(reads).size,12)
 assert.equal(new Set(threads).size,40);assert.equal(new Set(scenes).size,40)
 assert.ok(!free.some(v=>scenes.includes(v)))
 const tips=w.wrongs.flatMap((_,i)=>[0,1,2].map(m=>w.firstRead(i,m)[2]))
 assert.equal(new Set(tips).size,12);assert.ok([0,1,2].every(m=>w.firstRead(4,m)[2]))
 assert.equal(w.hard.length,4)
})
test('A face book is written from categories and answers, and hands its idea to the next reading',async()=>{
 const requests=[]
 const send=async(url,params)=>{
  const request=JSON.parse(params.body);requests.push(request)
  const body='This is a line of plain text that is long enough to pass the check. '.repeat(3)
  const text=JSON.stringify(Object.fromEntries(request.text.format.schema.required.map(name=>[name,name==='week'?Array(7).fill({title:'One move',step:'Do it.'}):{hook:'About '+name,body:body+'\n\n'+body,turn:'It turns.',action:'Call someone.',question:'What stands out?',...(request.text.format.schema.properties[name].properties?.more?{more:Object.fromEntries(request.text.format.schema.properties[name].properties.more.required.map(k=>[k,'Answer '+k+'.']))}:{}),...(request.text.format.schema.properties[name].properties?.use?{use:{say:'“I need one evening.”',face:'Wait.',lean:'Ask early.',drop:'The hint.'}}:{})}])))
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text}]}]})
 }
 const chapters=await generate(faceFacts,'k',send)
 assert.equal(chapters.length,17)
 assert.deepEqual([0,3,13,16].map(i=>chapters[i].hook),['eyes','jaw','turning_point','letter'].map(n=>'About '+n))
 assert.equal(chapters[0].symbol.name,'The Skylight')
 assert.ok(chapters.slice(0,4).every(c=>c.opening.hook&&c.opening.text)&&!chapters[4].opening)
 assert.equal(chapters[15].week.length,7);assert.equal(chapters[16].thread,'You’re waiting for a sentence you could ask for.')
 // The four parts of life each come with something to do. The price page sells exactly these.
 assert.deepEqual(chapters.map((c,i)=>c.use&&i).filter(Boolean),[9,10,11,12]);assert.deepEqual(chapters[11].use,{say:'I need one evening.',face:'Wait.',lean:'Ask early.',drop:'The hint.'})
 assert.match(requests[0].instructions,/WHAT THEY PAID FOR/)
 assert.ok(!chapters.some(c=>c.more));assert.doesNotMatch(requests[0].instructions,/THE MATCH|your_years/)
 // With an age the book answers what the price page asks: match, years, money, work.
 const from=requests.length,aged=await generate({...faceFacts,age:29},'k',send),said=requests[from].instructions
 assert.deepEqual(aged.map((c,i)=>c.more&&i).filter(Boolean),[8,9,11,12])
 assert.deepEqual(aged[8].more.map(m=>m.label),['YOUR YEARS NOW, 15 TO 30','WHAT CHANGES AT 31','FINISH BEFORE 31'])
 assert.deepEqual(aged[9].more.map(m=>m.label),['YOUR BEST MATCH: EARTH','HOW TO SPOT THEM','WHERE IT CAN GO WRONG','THE TYPE THAT WEARS YOU OUT: FIRE'])
 assert.equal(aged[12].more.length,3);assert.ok(aged[9].use&&aged[11].use&&!aged[8].use)
 assert.match(said,/THE MATCH/);assert.match(said,/not a forecast/);assert.doesNotMatch(said,/undefined|nose_and_jaw/)
 assert.equal(JSON.parse(requests[from].input).years.next.ages,'31 to 34')
 const late=await generate({...faceFacts,age:70},'k',send)
 assert.deepEqual([late[8].more.map(m=>m.label)[1],late[12].more.length],['FROM HERE ON',2])
 const input=JSON.parse(requests[0].input)
 assert.equal(input.moment,'I keep rereading a message')
 // One sign for each part of life: the promise of the ads, the price page and the book.
 assert.deepEqual(input.symbols.map(x=>x.feature+' '+x.partOfLife),['Eyes Love','Nose Money','Lips Work','Jaw Home'])
 assert.match(requests[0].instructions||JSON.stringify(requests[0]),/FOUR PARTS OF LIFE/)
 assert.deepEqual([input.peopleGetWrong,input.mouthAtRest],['They think I’m sure of myself','level']);assert.equal(input.secretSign.feature,'Jaw');assert.match(requests[0].instructions,/THE GAP/)
 assert.doesNotMatch(requests[0].input,/shape|eye width|\d\.\d|photo/)
 assert.match(requests[0].instructions,/Never describe or judge how the reader looks/)
 // Palm after face, and the reverse.
 const {earlier}=await import('./reports.mjs')
 const palm={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
 const row=(facts,days)=>({facts:JSON.stringify(facts),created:Date.now()-days*86400000})
 assert.equal(earlier(palm,[]),null)
 assert.deepEqual(earlier(palm,[row(palm,14)]),{days:14,lines:palm.lines})
 const mixed=earlier(palm,[row(faceFacts,14),row(palm,28)])
 assert.deepEqual([mixed.days,mixed.lines,mixed.last.kind],[28,palm.lines,'face reading'])
 assert.equal(earlier(faceFacts,[row(palm,14)]).last.thread,bookThread(palm.lines))
 requests.length=0
 await generate(palm,'k',send,earlier(palm,[row(faceFacts,7)]))
 assert.equal(JSON.parse(requests[0].input).lastBook.thread,'You’re waiting for a sentence you could ask for.')
 assert.equal(JSON.parse(requests[0].input).sinceLastScan,undefined)
})
test('One membership opens a face first and a palm in the next period, and keeps no selfie',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-both-')),key='V-AAAA00-AAAA0000-AAAA00W'
 const m={id:'mem_1',product_id:'prod_1',variant_id:'plan_1',status:'active',license_key:key,current_period_start:new Date(Date.now()-1e4),current_period_end:new Date(Date.now()+1e9)}
 const api=service({DATA_DIR:dir,WHOP_API_KEY:'fake',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',OPENAI_API_KEY:'fake'},async()=>[{body:'x'}],async()=>Response.json(m))
 const server=createServer((q,r)=>api(q,r,q.url)).listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const post=async(path,body)=>{const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(body)});return [r.status,await r.json()]}
 const palm={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
 const [status,made]=await post('report',faceFacts);assert.equal(status,200)
 assert.equal((await post('report',palm))[0],409)
 const image=Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),Buffer.alloc(9000,7)]).toString('base64')
 assert.equal((await post('scan',{action:'save',reading:made.device.id,image,agree:true}))[0],400)
 m.current_period_start=new Date(Date.now()-5000)
 assert.equal((await post('library',{}))[1].used,false)
 assert.equal((await post('report',palm))[0],200)
 assert.deepEqual((await post('library',{}))[1].books.map(b=>b.facts.kind||'palm'),['palm','face'])
})
test('Each quiz has its own way back from Whop, label for Meta and set of screens',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vespera-doors-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const made=[],whop=gateway({DATA_DIR:dir,WHOP_API_KEY:'k',WHOP_ACCOUNT_ID:'biz_1',WHOP_PRODUCT_ID:'prod_1',WHOP_VARIANT_ID:'plan_1',OPENAI_API_KEY:'k',WHOP_SALES:'enabled'},async(url,o)=>{
  const body=o.body&&JSON.parse(o.body);if(body)made.push(body.redirect_url)
  return Response.json({id:'ch_'+(body?.redirect_url.includes('face')?'face':'palm'),mode:'payment',trial_eligibility:'always',variant:{id:'plan_1',initial_price:1,trial_period_days:7,renewal_price:19.99,billing_period:14}})})
 assert.deepEqual([await whop.checkoutLink('face'),await whop.checkoutLink(),await whop.checkoutLink('other')],['ch_face','ch_palm','ch_palm'])
 assert.deepEqual(made,['https://vesperalines.com/quiz-face?paid=1','https://vesperalines.com/quiz-palm?paid=1'])
 const {conversions}=await import('./meta.mjs'),sent=[]
 const report=conversions({META_CAPI_TOKEN:'t'},async(u,o)=>{sent.push(JSON.parse(o.body).data[0]);return new Response('{}')})
 await report({payment:'pay_1',ids:{},value:1,funnel:'face'});await report({payment:'pay_2',ids:{},value:1})
 assert.deepEqual(sent.map(e=>[e.custom_data.content_category,e.event_source_url.split('/').pop()]),[['face','quiz-face'],['palm','quiz-palm']])
 const {screens}=await import('./funnel.mjs')
 const app=['app','pay'].map(f=>readFileSync(new URL('./public/face/'+f+'.mjs',import.meta.url),'utf8')).join(''),stats=readFileSync(new URL('./public/funnel.js',import.meta.url),'utf8')
 for(const [,name] of app.matchAll(/count\('([a-z0-9]+)'\)/g))assert.ok(screens.includes('f-'+name),name)
 for(const name of screens.filter(s=>s.startsWith('f-')))assert.ok(stats.includes("'"+name+"'"),name)
})

test('The price page asks five questions, or six when the secret sign is home, and never leaves a gap',async()=>{
 const {offer}=await import('./public/face/offer.mjs'),{faceType,feeds,drains,natures,years,stages}=await import('./public/face/fate.mjs')
 const values=[1,.3,0,1,.7,.3,1.5,.3,1,.8,.4,.4]
 for(let age=18;age<100;age++)for(let loud=0;loud<4;loud++)for(const guess of [null,0,3,4]){
  const page=offer({values,age,moment:'“Me” & you',loud,guess})
  assert.doesNotMatch(page.rows+page.tags.join(),/undefined|NaN|<b>/);assert.equal(page.rows.match(/class="answer/g).length,loud===3?6:5)
  assert.equal(page.rows.match(/Your secret sign|your secret sign/g).length,1);assert.equal(page.tags.length,4)
 }
 for(const type of Object.keys(natures)){assert.ok(natures[feeds[type]]&&natures[drains[type]]);assert.notEqual(feeds[type],drains[type])}
 assert.ok(natures[faceType(values)]);assert.ok(stages.slice(1).every((s,i)=>s.from===stages[i].to+1));assert.equal(years(99).next,undefined);assert.equal(years(30).next.from,31)
})
