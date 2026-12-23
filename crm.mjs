const groups={
 leads:'01 · Leads — not purchased',
 buyers:'02 · Buyers — active',
 ending:'03 · Canceling — still active',
 past:'04 · Membership ended',
 refund:'05 · Refund or dispute',
 renewed:'06 · Renewed — active'
}
export function brevo(env,send=fetch){
 async function request(path,method='GET',body){
  const res=await send('https://api.brevo.com/v3/'+path,{method,headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(12000),body:body&&JSON.stringify(body)})
  if(!res.ok)throw Object.assign(Error('Brevo API'),{status:res.status})
  const raw=await res.text();return raw?JSON.parse(raw):{}
 }
 async function all(path,key){
  const rows=[]
  for(let offset=0;offset<10000;offset+=50){
   const page=await request(path+'?limit=50&offset='+offset)
   if(!Array.isArray(page[key])){if(!Object.keys(page).length||Number(page.count)===0)return rows;console.warn('Vespera CRM format',key,Object.keys(page).slice(0,6).join(','));throw Error('Brevo response')}
   rows.push(...page[key])
   if(page[key].length<50||rows.length>=page.count)return rows
  }
  throw Error('Brevo limit')
 }
 async function setup(){
  const name='Vespera · vesperalines.com'
  const folder=(await all('contacts/folders','folders')).find(x=>x.name===name)||await request('contacts/folders','POST',{name})
  if(!Number.isSafeInteger(Number(folder.id))||Number(folder.id)<1){console.warn('Vespera CRM folder format',Object.keys(folder).join(','));throw Error('Invalid folder')}
  const existing=(await all('contacts/lists','lists')).filter(x=>Number(x.folderId)===Number(folder.id)),ids={}
  for(const [key,title] of Object.entries(groups)){
   const listName='Vespera · '+title
   const list=existing.find(x=>x.name===listName)||await request('contacts/lists','POST',{name:listName,folderId:Number(folder.id)})
   if(!Number.isSafeInteger(Number(list.id))||Number(list.id)<1){console.warn('Vespera CRM list format',key);throw Error('Invalid list')}
   ids[key]=Number(list.id)
  }
  return ids
 }
 return {request,setup}
}

export async function testDelivery(db,env,send){
 if(!env.BREVO_TEST_TO)return
 db.exec('CREATE TABLE IF NOT EXISTS delivery_check (id INTEGER PRIMARY KEY,message TEXT)')
 const api=brevo(env,send)
 if(db.prepare('INSERT OR IGNORE INTO delivery_check(id) VALUES(1)').run().changes){
  const result=await api.request('smtp/email','POST',{sender:{email:env.REMINDER_FROM,name:'Vespera'},to:[{email:env.BREVO_TEST_TO}],subject:'Vespera · Email delivery check',textContent:'This is the single delivery test you requested for Vespera. No payment was made, and no membership or marketing subscription was created.\n\nVespera\nhttps://vesperalines.com'})
  db.prepare('UPDATE delivery_check SET message=? WHERE id=1').run(result.messageId)
  console.info('Brevo check accepted')
 }
 const id=db.prepare('SELECT message FROM delivery_check WHERE id=1').get()?.message
 if(!id)return
 for(const delay of [10000,30000,90000])setTimeout(async()=>{
  try{
   const r=await api.request('smtp/statistics/events?messageId='+encodeURIComponent(id))
   const types=(r.events||[]).filter(e=>e.messageId===id).map(e=>e.event).filter(v=>/^[a-z_]{2,30}$/i.test(v))
   console.info('Brevo check events',types.join(','))
  }catch(e){console.warn('Brevo check status unavailable',e.status||0)}
 },delay).unref()
}
