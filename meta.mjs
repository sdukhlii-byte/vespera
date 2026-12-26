// Reports a confirmed first payment to Meta from the server, for browsers that block the
// pixel. The Whop payment ID is the event ID, so Meta counts both copies as one purchase.
export function conversions(env,send=fetch){
 const token=(env.META_CAPI_TOKEN||'').trim(),pixel=(env.META_PIXEL_ID||'1641050298066028').trim(),test=(env.META_TEST_EVENT_CODE||'').trim()
 const sent=new Set(),valid=v=>typeof v==='string'&&/^fb\.\d\.\d{10,16}\.[\w.-]{1,600}$/.test(v)
 return async function purchase({payment,ids,ip,agent,value,funnel='palm'}){
  // No ids object means the visitor did not allow ads measurement.
  if(!token||!ids||typeof ids!=='object'||sent.has(payment))return false
  if(sent.size>5000)sent.clear()
  sent.add(payment)
  const user={client_ip_address:ip,client_user_agent:String(agent||'').slice(0,400)}
  for(const name of ['fbp','fbc'])if(valid(ids[name]))user[name]=ids[name]
  const event={event_name:'Purchase',event_time:Math.floor(Date.now()/1000),event_id:payment,action_source:'website',event_source_url:'https://vesperalines.com/quiz-'+funnel,user_data:user,custom_data:{value,currency:'USD',content_ids:[funnel==='face'?'vespera-face':'vespera'],content_category:funnel,content_type:'product'}}
  try{
   const res=await send('https://graph.facebook.com/v24.0/'+pixel+'/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[event],access_token:token,...test&&{test_event_code:test}}),signal:AbortSignal.timeout(8000)})
   if(!res.ok)throw Error('status '+res.status)
   return true
  }catch(e){
   sent.delete(payment)
   console.warn('Meta purchase not sent: '+e.message)
   return false
  }
 }
}
