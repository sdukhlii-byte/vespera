import {createHash,timingSafeEqual} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
// $1 for 7 days, then $19.99 every 14 days. The site sells only while Whop agrees.
export const offer={initial:1,days:7,renewal:19.99,period:14,currency:'usd'}
// Closed to new buyers. Members who joined on it keep their access: $19.99 every 30 days.
const earlier='plan_O5zfII7ZBQbyW'
const claimWindow=86400000
// How long the numbers for an unopened reading wait for their buyer.
export const keepWindow=3*86400000
// Whop starts a license key with letters of its own choice (V-, WHOP-, none at all).
export const isKey=s=>typeof s==='string'&&s.length<=100&&/^[a-zA-Z0-9]{1,24}(?:-[a-zA-Z0-9]{4,24}){2,8}$/.test(s)
export const hash=s=>createHash('sha256').update(s).digest('hex')
export function gateway(env,send=fetch){
 const {WHOP_API_KEY:key,WHOP_PRODUCT_ID:product='prod_5TsW2MNjC6rWw',WHOP_VARIANT_ID:chosen}=env
 // A leftover setting for the closed plan must not stop sales.
 const variant=chosen&&chosen!==earlier?chosen:'plan_IPqCge8Azuv6N'
 const ready=!!(key&&env.DATA_DIR&&env.OPENAI_API_KEY&&/^prod_[a-zA-Z0-9]+$/.test(product)&&/^plan_[a-zA-Z0-9]+$/.test(variant))
 const ours=p=>[variant,earlier].includes(p.variant_id??p.plan_id??p.plan?.id)
 const live=ready&&env.WHOP_SALES==='enabled'
 async function get(path){
  const res=await send('https://api.whop.com/api/v1/'+path,{headers:{Authorization:'Bearer '+key,'Api-Version-Date':'2026-08-21-1'},signal:AbortSignal.timeout(8000),redirect:'error'})
  if(res.status===404&&/^(memberships|payments)\//.test(path))return null
  if(!res.ok)throw Object.assign(Error('Whop unavailable'),{status:res.status})
  return res.json()
 }
 const planPath='variants/'+variant+'?presentment_country=US'
 function planIssues(p,requireStock){
  const checks={
   variant:p.id===variant,
   product:(p.product?.id??p.product_id)===product,
   currency:p.currency==='usd',
   recurring:['renewal','recurring'].includes(p.billing_type??p.plan_type),
   firstCharge:Number(p.initial_price)===offer.initial,
   renewal:Number(p.renewal_price)===offer.renewal,
   period:Number(p.billing_period)===offer.period,
   firstPeriod:Number(p.trial_period_days)===offer.days,
   buyNow:p.release_method==='buy_now',
   noInstallments:!p.split_pay_required_payments,
   active:p.visibility!=='archived',
   inventory:!requireStock||p.unlimited_stock===true||(Number.isInteger(p.stock)&&p.stock>0)
  }
  // Elements uses the plan ID. If supplied, check that the hosted URL agrees.
  if(p.purchase_url){
   const url=new URL(p.purchase_url)
   checks.link=url.origin==='https://whop.com'&&url.pathname.replace(/\/$/,'')==='/checkout/'+variant&&!url.username&&!url.password
  }
  return Object.keys(checks).filter(k=>!checks[k])
 }
 async function checkout(){
  if(!live)return null
  return planIssues(await get(planPath),true).length?null:variant
 }
 // Whop drops the first week for anyone it takes for an earlier buyer, even under a new
 // email, and asks $20.99 where the page says $1. A checkout configuration can keep the
 // week for everyone. One is made, remembered on the volume and reused. Without it the
 // site sells through the plain variant.
 // Each quiz has its own, because Whop sends some buyers back to the address kept in it.
 const doors={palm:{file:'checkout-link.txt',page:'quiz-palm'},face:{file:'checkout-link-face.txt',page:'quiz-face'}}
 for(const door of Object.values(doors))door.link={id:'',until:0}
 const isLink=s=>/^ch_[a-zA-Z0-9]{1,80}$/.test(s||'')
 const rightLink=c=>isLink(c?.id)&&c.trial_eligibility==='always'&&c.mode==='payment'&&c.variant?.id===variant&&Number(c.variant.initial_price)===offer.initial&&Number(c.variant.trial_period_days)===offer.days&&Number(c.variant.renewal_price)===offer.renewal&&Number(c.variant.billing_period)===offer.period
 async function configuration(path,body){
  const res=await send('https://api.whop.com/api/v1/checkout_configurations'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,'Api-Version-Date':'2026-12-23',...body&&{'Content-Type':'application/json'}},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(8000),redirect:'error'})
  if(res.status===404&&!body)return null
  if(!res.ok)throw Object.assign(Error('Whop unavailable'),{status:res.status})
  return res.json()
 }
 async function renewLink(door){
  const note=join(env.DATA_DIR||'.',door.file)
  let id=door.link.id
  if(!id)try{id=readFileSync(note,'utf8').trim()}catch{}
  try{
   if(isLink(id)){
    if(rightLink(await configuration('/'+id))){door.link={id,until:Date.now()+600000};return}
    door.link={id:'',until:0}
   }
   const made=await configuration('',{account_id:env.WHOP_ACCOUNT_ID||'biz_B4dCMYRvqajFVH',mode:'payment',variant_id:variant,trial_eligibility:'always',redirect_url:'https://vesperalines.com/'+door.page+'?paid=1'})
   if(!rightLink(made))throw Error('terms')
   door.link={id:made.id,until:Date.now()+600000}
   try{writeFileSync(note,made.id)}catch{}
   console.log('Vespera checkout: first week for every buyer')
  }catch(e){
   // Keep a link that worked a moment ago, and do not ask Whop again for every visitor.
   door.link.until=Date.now()+60000
   console.warn('Vespera checkout link unavailable: '+(e.status||e.message))
  }
 }
 async function checkoutLink(funnel='palm'){
  if(!live)return ''
  const door=doors[funnel]||doors.palm
  if(door.link.until<Date.now())await (door.making??=renewLink(door).finally(()=>{door.making=null}))
  return door.link.id
 }
 async function verifyConnection(){
  if(!key)return {configured:false}
  const account=env.WHOP_ACCOUNT_ID||'biz_B4dCMYRvqajFVH'
  const probe=async(path,test)=>{
   try{return test(await get(path))?'ok':'mismatch'}catch(e){return Number.isInteger(e.status)?e.status:'error'}
  }
  return {
   account:await probe('accounts/me',a=>a.id===account),
   memberships:await probe('memberships?first=1&account_id='+encodeURIComponent(account),m=>Array.isArray(m.data)),
   offer:await probe(planPath,p=>{
    const issues=planIssues(p,false)
    const typeLabel=v=>typeof v==='string'&&/^[a-z_]{1,32}$/.test(v)?v:'unset'
    console.log('Vespera check billing='+typeLabel(p.billing_type)+' plan='+typeLabel(p.plan_type)+' type='+typeLabel(p.type))
    if(issues.length)console.warn('Vespera check plan fields='+issues.join(','))
    return !issues.length
   }),
   sales:live
  }
 }
 async function check(token){
  if(!ready||!isKey(token))return null
  const m=await get('memberships/'+encodeURIComponent(token))
  return access(m,token)
 }
 function access(m,token){
  if(!m)return null
  const end=Date.parse(m.current_period_end),start=Date.parse(m.current_period_start)
  if((token&&m.license_key!==token)||(m.product_id??m.product?.id)!==product||!ours(m)||!/^mem_[a-zA-Z0-9]+$/.test(m.id)||!['active','trialing'].includes(m.status)||!(start<=Date.now()&&end>Date.now())||[m.expires_at,m.cancels_at].some(x=>x&&Date.parse(x)<=Date.now()))return null
  const id='whop:'+hash(m.id)
  return {id,ref:m.id,code:id+':'+start,end,every:(m.variant_id??m.plan_id??m.plan?.id)===earlier?'30 days':'2 weeks',cancel:!!m.cancel_at_period_end,manage:/^https:\/\/whop\.com\/billing\//.test(m.manage_url)?m.manage_url:'https://whop.com/@me/settings/orders/'}
 }
 async function active(ref){
  if(!ready)throw Error('Missing configuration')
  const m=await get('memberships/'+encodeURIComponent(ref))
  return !!(m?.id===ref&&access(m))
 }
 async function payments(after){
  const query=new URLSearchParams({account_id:env.WHOP_ACCOUNT_ID||'biz_B4dCMYRvqajFVH',first:'100',order:'created_at',direction:'desc'})
  if(after)query.set('after',after)
  const page=await get('payments?'+query)
  if(!Array.isArray(page.data))throw Error('Whop response')
  return {rows:page.data.filter(p=>(p.product_id??p.product?.id)===product&&ours(p)),next:page.page_info?.has_next_page?page.page_info.end_cursor:null}
 }
 // The buyer's email carries the key, so this answer never goes to the browser.
 async function membership(ref){
  if(!/^mem_[a-zA-Z0-9]+$/.test(ref))return null
  const m=await get('memberships/'+ref)
  const allowed=m?.id===ref?access(m):null
  return allowed&&{...allowed,key:isKey(m.license_key)?m.license_key:''}
 }
 // Match a finished checkout to the browser that started it. The browser keeps a random
 // secret and only its hash travels with the order, so a payment ID alone opens nothing.
 async function purchase(payment,secret){
  if(!ready||!/^pay_[a-zA-Z0-9]{6,80}$/.test(payment)||!/^[a-f0-9]{64}$/.test(secret))return null
  const p=await get('payments/'+payment)
  const mark=String(p?.metadata?.vespera_claim||'')
  if(!p||p.id!==payment||mark.length!==64||!timingSafeEqual(Buffer.from(mark),Buffer.from(hash(secret))))return null
  if((p.product_id??p.product?.id)!==product||!ours(p))return null
  if(p.status!=='paid'||!p.paid_at)return ['draft','open','authorized','pending'].includes(p.status)&&!['failed','blocked','canceled'].includes(p.substatus)?{pending:true}:null
  if(['refunded','auto_refunded','dispute_lost','open_dispute','dispute_needs_response','dispute_under_review'].includes(p.substatus)||Date.now()-Date.parse(p.paid_at)>claimWindow)return null
  const ref=p.membership_id??p.membership?.id
  if(!/^mem_[a-zA-Z0-9]+$/.test(ref||''))return {pending:true}
  const m=await get('memberships/'+ref)
  if(!m||m.id!==ref||!isKey(m.license_key))return {pending:true}
  return access(m)?{key:m.license_key,payment}:null
 }
 // Whop can take the buyer away before the page learns the payment ID, so look the order
 // up by the same secret among the latest payments.
 const marks=new Map()
 let listed={until:0,rows:[]}
 async function find(secrets){
  const wanted=(Array.isArray(secrets)?secrets:[]).filter(s=>/^[a-f0-9]{64}$/.test(s)).slice(0,8)
  if(!ready||!wanted.length)return null
  const recent=await latest()
  for(const secret of wanted){
   const mark=hash(secret),order=recent.find(p=>marks.get(p.id)===mark)
   const found=order&&await purchase(order.id,secret)
   if(found)return found
  }
  return null
 }
 // The code of the order that started this membership.
 async function orderMark(ref){
  if(!ready)return ''
  const order=(await latest()).find(p=>(p.membership_id??p.membership?.id)===ref&&marks.get(p.id))
  return order?marks.get(order.id):''
 }
 async function latest(){
  if(listed.until<Date.now())listed={until:Date.now()+4000,rows:(await payments()).rows}
  const recent=listed.rows.filter(p=>/^pay_[a-zA-Z0-9]{6,80}$/.test(p.id)&&!(Date.now()-Date.parse(p.paid_at||p.created_at)>keepWindow))
  if(marks.size>2000)marks.clear()
  let looked=0
  for(const p of recent){
   if(p.metadata)marks.set(p.id,p.metadata.vespera_claim||'')
   else if(!marks.has(p.id)&&looked++<12)marks.set(p.id,(await get('payments/'+p.id))?.metadata?.vespera_claim||'')
  }
  return recent
 }
 return {ready,live,checkout,checkoutLink,purchase,find,orderMark,check,verifyConnection,active,payments,membership}
}
