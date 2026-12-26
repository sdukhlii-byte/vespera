// Orders and the payment block of the face quiz. The same rules as in quiz.js: one $1 week,
// the renewal terms ticked first, wallets under the price, the card form on request.
// Orders live under their own names, so a palm page never opens a face order or the reverse.
export const price={first:'$1',then:'$19.99',every:'2 weeks'}
const day=86400000,names={claim:'vespera.face.claim.v1',orders:'vespera.face.orders.v1',copy:'vespera.face.checkout.v1'}
const count=s=>window.countScreen?.('f-'+s)
const read=(name,store='localStorage')=>{try{return JSON.parse(window[store].getItem(name))}catch{return null}}
const drop=name=>{for(const store of ['localStorage','sessionStorage'])try{window[store].removeItem(name)}catch{}}
const post=(path,body,wait=20000)=>fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(wait)})
export function readClaim(){
 const claim=read(names.claim)
 if(claim?.until>Date.now())return claim
 if(claim)drop(names.claim)
 return null
}
export function writeClaim(claim){
 if(!claim)return drop(names.claim)
 try{localStorage.setItem(names.claim,JSON.stringify({...claim,until:Date.now()+day}))}catch{}
}
export const readOrders=()=>{const list=read(names.orders);return Array.isArray(list)?list.filter(o=>o.until>Date.now()):[]}
function rememberOrder(secret){
 try{localStorage.setItem(names.orders,JSON.stringify([{secret,until:Date.now()+day},...readOrders()].slice(0,8)))}catch{}
}
export const forgetAll=()=>Object.values(names).forEach(drop)
// The photo and answers this browser holds while the buyer pays. They never leave it.
export function readCopy(id){
 for(const store of ['localStorage','sessionStorage']){
  const copy=read(names.copy,store)
  if(copy?.expires>Date.now()&&(!id||copy.id===id)&&copy.image?.startsWith('data:image/jpeg;base64,'))return copy
 }
 return null
}
export const dropCopy=()=>drop(names.copy)
function saveCopy(id,make){
 dropCopy()
 let failure
 for(const store of ['localStorage','sessionStorage'])for(const quality of [.92,.8,.6])try{
  return window[store].setItem(names.copy,JSON.stringify({id,expires:Date.now()+day,...make(quality)}))
 }catch(e){failure=e}
 throw failure
}
// Resolves to the license key, or null when there is no paid order in this browser.
export async function findOrder(tries=1){
 const secrets=[...new Set([readClaim()?.secret,...readOrders().map(o=>o.secret)].filter(Boolean))].slice(0,8)
 if(!secrets.length)return null
 for(let i=0;i<tries;i++){
  if(i)await new Promise(r=>setTimeout(r,2500))
  try{
   const r=await post('claim',{secrets,funnel:'face',meta:window.metaIds?.()})
   if(r.status===200){const order=await r.json();window.metaPurchase?.(order.payment);return order.key}
   if(r.status===202)tries=Math.max(tries,12)
  }catch{}
 }
 return null
}
export async function claimPurchase(secret,payment){
 // Whop can need a few seconds to finish the order.
 for(let i=0;i<30;i++){
  try{
   const r=await post('claim',{payment,secret,funnel:'face',meta:window.metaIds?.()})
   if(r.status===200){window.metaPurchase?.(payment);return (await r.json()).key}
   if(r.status===403)return findOrder(4)
  }catch{}
  await new Promise(r=>setTimeout(r,2500))
 }
 return null
}
// Whop fills the Apple Pay sheet with "Total" where Apple expects the business name, and
// calls the paid first week a free trial. Display only: the amount stays as Whop sent it.
function nameApplePay(name){
 const Native=window.ApplePaySession
 if(typeof Native!=='function'||Native.named)return
 const label=line=>line?.label==='Total'?{...line,label:name}:line
 const terms=(plan,total,currency)=>{
  const trial=plan?.trialBilling,days=trial?.recurringPaymentIntervalCount
  if(!(total?.amount>0)||trial?.label!=='Free trial'||+trial.amount!==0||trial.recurringPaymentIntervalUnit!=='day'||!(days>1))return plan
  const next={...plan,trialBilling:{...trial,label:`First ${days} days`,amount:total.amount}}
  const renewal=/^(.+) after a \d+-day free trial$/.exec(plan.billingAgreement)?.[1]
  if(renewal){
   if(currency==='USD')next.billingAgreement=`$${total.amount} for the first ${days} days, then ${renewal}`
   else delete next.billingAgreement
  }
  return next
 }
 const rewrite=(source,totalKey,planKey,total,currency)=>{
  if(!source)return source
  const next={...source}
  if(source[totalKey])next[totalKey]=label(source[totalKey])
  if(source[planKey])next[planKey]=terms(source[planKey],source[totalKey]||total,currency)
  return next
 }
 try{
  window.ApplePaySession=new Proxy(Native,{
   get:(target,key)=>key==='named'||Reflect.get(target,key),
   construct(target,[version,request,...rest]){
    const session=new target(version,rewrite(request,'total','recurringPaymentRequest',null,request?.currencyCode),...rest)
    for(const step of ['completePaymentMethodSelection','completeShippingContactSelection','completeShippingMethodSelection','completeCouponCodeChange'])try{
     const send=session[step]
     if(typeof send==='function')session[step]=(update,...more)=>send.call(session,update&&typeof update==='object'?rewrite(update,'newTotal','newRecurringPaymentRequest',request.total,request.currencyCode):update,...more)
    }catch{}
    return session
   }
  })
 }catch{}
}
function loadWhop(){
 nameApplePay('Vespera')
 if(window.WhopElements)return Promise.resolve()
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://cdn.whop.com/elements/amber/elements.js'
  script.dataset.whopElements=''
  const failed=()=>{clearTimeout(timer);script.remove();reject(Error('SDK unavailable'))},timer=setTimeout(failed,15000)
  script.onerror=failed
  script.onload=()=>{clearTimeout(timer);if(window.WhopElements)resolve();else failed()}
  document.head.append(script)
 })
}
const theme={appearance:'dark',accentColor:'orange'},gone={display:'none'}
const cardLook={theme,classes:{'whop-CheckoutPayButton':{backgroundColor:'#ffd0a6',color:'#2a1827',borderRadius:'18px'},'whop-CheckoutTotal':{color:'#ffcfac'},'whop-CheckoutExpress':gone,'whop-CheckoutExpressDivider':gone,'whop-CheckoutCompanyPurchase':gone}}
export const planHTML=`<label class="plan"><input id="accept" type="checkbox"><span class="tick"></span><span class="terms"><b>7 days, everything open</b>Then ${price.then} every ${price.every} until you cancel</span><strong>${price.first}</strong></label>
<p id="saleError" role="alert"></p><p id="payStatus" role="status"></p>
<div class="pay locked"><div id="wallets"></div><button type="button" id="byCard">Pay by card</button><div id="cardForm" hidden></div></div>
<button type="button" class="link" id="retryPayment" hidden>Reload payment</button>`
// facts go to our server under the order's one-time code, copy(quality) stays in the browser.
// paid(promise of the key) is called once, as soon as Whop confirms the payment.
export function mountPayment({facts,copy,paid,started}){
 const $=q=>document.querySelector(q),box=$('.pay')
 const wallets=$('#wallets'),card=$('#cardForm'),byCard=$('#byCard'),status=$('#payStatus'),retry=$('#retryPayment'),agree=$('#accept')
 let handles=[],order,attempt=0,done=false
 const clear=()=>{handles.forEach(h=>{try{h.destroy()}catch{}});handles=[]}
 const finish=key=>{if(done)return;done=true;count('paid');paid(key)}
 // Back from Whop's own page with the price still open: the order may be paid already.
 const recheck=async()=>{
  if(document.visibilityState!=='visible'||done)return
  const key=await findOrder()
  if(key&&box.isConnected)finish(Promise.resolve(key))
 }
 addEventListener('pageshow',recheck)
 document.addEventListener('visibilitychange',recheck)
 const seen=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){seen.disconnect();count('plan')}})
 seen.observe(box)
 const ways=()=>{
  if(!agree.checked)return
  if(box.classList.contains('noWallet'))count('nowallet')
  else if(box.classList.contains('ready'))count('wallet')
 }
 const lock=()=>{
  wallets.inert=card.inert=!agree.checked
  box.classList.toggle('locked',!agree.checked)
  if(!agree.checked)return
  agree.closest('label').classList.remove('missing')
  if(status.dataset.ask){delete status.dataset.ask;status.textContent=''}
  count('form');ways();started?.()
 }
 agree.onchange=lock
 lock()
 box.onclick=e=>{
  if(!agree.checked){
   count('tap')
   agree.closest('label').classList.add('missing')
   status.dataset.ask='1'
   status.textContent='Tap your 7 days above, then pay.'
   agree.closest('label').scrollIntoView({block:'center',behavior:'smooth'})
  }else if(e.target===byCard)openCard()
 }
 retry.onclick=open
 open()
 async function prepare(){
  const res=await post('checkout',{funnel:'face'},12000)
  if(!res.ok)throw Error()
  const {plan,link}=await res.json()
  if(!/^plan_[a-zA-Z0-9]+$/.test(plan))throw Error()
  const hex=bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('')
  const id=crypto.randomUUID(),secret=hex(crypto.getRandomValues(new Uint8Array(32)))
  const mark=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret)))
  return {sold:/^ch_[a-zA-Z0-9]+$/.test(link)?{checkoutConfiguration:link}:{plan},id,secret,mark}
 }
 function checkout(current,appearance,onReady){
  const active=()=>box.isConnected&&attempt===current,{sold,id,secret,mark}=order
  const handle=window.WhopElements().checkout.create({
   ...sold,locale:'en',appearance,metadata:{vespera_claim:mark},returnUrl:location.origin+'/quiz-face?vespera_return='+id,
   onLoadingChange(loading){if(active()&&!loading)onReady()},
   onComplete(result){
    if(!active()||done||result?.result!=='payment')return
    status.textContent='Payment received. Opening your reading…'
    const matched=/^pay_\w+$/.test(result.paymentId||'')
    if(matched)writeClaim({id,secret,from:window.visitSource,counted:true,payment:result.paymentId})
    const key=matched?claimPurchase(secret,result.paymentId):findOrder(12)
    // Whop leaves this page only after an off-site step such as bank approval.
    setTimeout(()=>{if(active())finish(key)},1200)
   }
  })
  handles.push(handle)
  return handle
 }
 function failed(message){
  count('payerr')
  clear()
  order=null
  card.hidden=byCard.hidden=true
  retry.hidden=false
  status.textContent=message
 }
 async function open(){
  const current=++attempt,active=()=>box.isConnected&&attempt===current
  clear()
  retry.hidden=true;byCard.hidden=false;byCard.disabled=true;card.hidden=true
  wallets.replaceChildren()
  box.classList.remove('noWallet','ready')
  status.textContent=''
  let message='Payment isn’t available right now and you haven’t been charged. Please try again in a few minutes.'
  try{
   const next=await prepare()
   if(!active())return
   order=next
   message='This tab needs temporary storage to keep your photo during checkout. Allow site storage and try again.'
   saveCopy(order.id,copy)
   writeClaim({id:order.id,secret:order.secret,from:window.visitSource})
   rememberOrder(order.secret)
   // Only the numbers a reading is written from. They let it open on any device after payment.
   fetch('/api/pending',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({mark:order.mark,facts})}).catch(()=>{})
   message='Payment didn’t load. Check your connection or content blocker and try again.'
   await loadWhop()
   if(!active())return
   byCard.disabled=false
   // A phone without a wallet gets no button here, so the card becomes the main one.
   const shown=()=>(wallets.firstElementChild?.offsetHeight||0)>=30
   const follow=()=>{if(!active()||!shown())return;box.classList.remove('noWallet');box.classList.add('ready');ways()}
   const giveUp=()=>{if(!active()||shown())return;box.classList.add('noWallet');ways()}
   checkout(current,{theme},follow).create('expressCheckout',{layout:'vertical',onReady:follow,onError:giveUp}).mount('#wallets')
   const size=new ResizeObserver(()=>shown()?follow():setTimeout(()=>{if(box.classList.contains('ready'))giveUp()},1500))
   new MutationObserver((_,watch)=>{if(!active()){watch.disconnect();size.disconnect()}else if(wallets.firstElementChild)size.observe(wallets.firstElementChild)}).observe(wallets,{childList:true})
   if(wallets.firstElementChild)size.observe(wallets.firstElementChild)
   setTimeout(giveUp,4500)
  }catch{if(active())failed(message)}
 }
 function openCard(){
  if(!order||!card.hidden)return
  count('card')
  const current=attempt
  byCard.hidden=true;card.hidden=false
  card.classList.add('loading')
  card.replaceChildren()
  const slow=setTimeout(()=>{if(attempt===current&&box.isConnected){status.textContent='Still loading? Check your connection, then reload payment.';retry.hidden=false}},20000)
  try{
   // Whop asks for an emailed code when an address is prefilled, so the box stays empty.
   checkout(current,cardLook,()=>{clearTimeout(slow);card.classList.remove('loading');retry.hidden=true}).create('checkout').mount('#cardForm')
   card.scrollIntoView({block:'start',behavior:'smooth'})
  }catch{clearTimeout(slow);failed('Payment didn’t load. Check your connection or content blocker and try again.')}
 }
 return ()=>{
  attempt++
  removeEventListener('pageshow',recheck)
  document.removeEventListener('visibilitychange',recheck)
  seen.disconnect();clear()
 }
}
