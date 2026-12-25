// Tells our own server that this visit reached a screen. Sends the screen name and
// the traffic source, nothing about the visitor, and stores nothing in the browser.
(()=>{
 const seen=new Set(),query=new URLSearchParams(location.search)
 let off=false
 // The owner's browser opts out when the funnel page is opened in it.
 try{off=!!localStorage.getItem('vespera.owner')}catch{}
 const clean=v=>(v||'').toLowerCase().replace(/[^a-z0-9_.-]+/g,'-').replace(/^[^a-z0-9]+/,'').slice(0,32)
 window.visitSource=clean(query.get('utm_source'))||(query.has('fbclid')?'facebook':query.has('ttclid')?'tiktok':['gclid','wbraid','gbraid'].some(k=>query.has(k))?'google':'direct')
 window.countScreen=screen=>{
  if(off||seen.has(screen))return
  seen.add(screen)
  fetch('/api/step',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({screen,from:window.visitSource,first:window.firstScreen||undefined}),keepalive:true}).catch(()=>{})
 }
 // A refresh or a return from checkout continues a visit that is already counted.
 window.skipScreens=list=>list.forEach(x=>seen.add(x))
 window.repeatVisit=['reload','back_forward'].includes(performance.getEntriesByType?.('navigation')[0]?.type)
})()
