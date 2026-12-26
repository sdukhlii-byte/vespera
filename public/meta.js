// Meta pixels for the Vespera ads. The palm quiz sends every event to each of them. The second
// is shared with Biblia Clara, so the face quiz leaves it out. Every event says which quiz it
// came from in content_category, for separate conversions in Ads Manager. cookies.js starts them when the visitor's
// choice allows ads measurement. Only the events below are sent, never answers or photos.
(()=>{
 const face=/^\/quiz-face/.test(location.pathname),funnel=face?'face':'palm'
 const pixels=['1641050298066028',...face?[]:['1013115991174937'],'920686524434527'],custom=['QuizComplete']
 let on=false
 const cookie=name=>document.cookie.split('; ').find(v=>v.startsWith(name+'='))?.slice(name.length+1)
 window.metaStart=allowed=>{
  if(on===allowed)return
  on=allowed
  if(!on||window.fbq)return
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js')
  // Without this Meta reads the text of every tapped button, which here is a quiz answer.
  for(const id of pixels)fbq('set','autoConfig',false,id)
  fbq.disablePushState=true
  for(const id of pixels)fbq('init',id)
  fbq('track','PageView')
 }
 window.metaEvent=(name,params={},eventID)=>{
  try{if(on)fbq(custom.includes(name)?'trackCustom':'track',name,{content_category:funnel,...params},eventID?{eventID}:{})}catch{}
 }
 // Lets our server report the same purchase. Nothing goes without permission.
 window.metaIds=()=>on?{fbp:cookie('_fbp'),fbc:cookie('_fbc')}:undefined
 // The payment ID is the event ID, so the copy from our server is counted once.
 window.metaPurchase=payment=>{
  if(!on||!/^pay_\w+$/.test(payment||''))return
  try{
   if(localStorage.getItem('vespera.purchase')===payment)return
   localStorage.setItem('vespera.purchase',payment)
  }catch{}
  metaEvent('Purchase',{value:1,currency:'USD',content_ids:[face?'vespera-face':'vespera'],content_type:'product'},payment)
 }
})()
