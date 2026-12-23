const groups={
 leads:'01 · Leads — not purchased',
 buyers:'02 · Buyers — active',
 ending:'03 · Canceling — still active',
 past:'04 · Membership ended',
 refund:'05 · Refund or dispute',
 marketing:'06 · Marketing — confirmed',
 optedout:'07 · Marketing — opted out',
 renewed:'08 · Renewed — active'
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
   if(!Array.isArray(page[key])){if(Number(page.count)===0)return rows;console.warn('Vespera CRM format',key,Object.keys(page).slice(0,6).join(','));throw Error('Brevo response')}
   rows.push(...page[key])
   if(page[key].length<50||rows.length>=page.count)return rows
  }
  throw Error('Brevo limit')
 }
 async function setup(){
  const name='Vespera · vesperalines.com'
  const folder=(await all('contacts/folders','folders')).find(x=>x.name===name)||await request('contacts/folders','POST',{name})
  if(!Number.isSafeInteger(Number(folder.id))||Number(folder.id)<1){console.warn('Vespera CRM folder format',Object.keys(folder).join(','));throw Error('Invalid folder')}
  const existing=await all('contacts/folders/'+folder.id+'/lists','lists'),ids={}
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
