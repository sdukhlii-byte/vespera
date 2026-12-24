(()=>{
 const key='vespera-consent-v1',gpc=navigator.globalPrivacyControl===true
 // US law lets a site measure ads until the visitor says no, so nobody there is asked first.
 // Everywhere else the answer comes before the pixels.
 const zone=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch{return ''}})()
 const inUS=/^(US\/|America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Louisville|Indianapolis|Fort_Wayne|Indiana\/|Kentucky\/|North_Dakota\/)|Pacific\/Honolulu$)/.test(zone)
 function choice(){
  if(gpc)return 'essential'
  try{
   const {until,value}=JSON.parse(localStorage.getItem(key))
   if(until>Date.now()&&['analytics','essential'].includes(value))return value
  }catch{}
  if(inUS)return 'analytics'
 }
 const pixel=document.getElementById('whop-analytics')
 let loaded=false
 function apply(value){
  window.vesperaAnalytics=value==='analytics'&&!gpc
  window.metaStart?.(window.vesperaAnalytics)
  if(pixel&&window.vesperaAnalytics&&!loaded){
   loaded=true
   document.head.append(document.importNode(pixel.content,true))
  }
 }
 const host=document.createElement('div')
 host.id='consent-panel'
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 :host{display:block;position:relative;z-index:2147483600}
 aside{box-sizing:border-box;position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(94%,760px);max-height:80dvh;overflow:auto;display:flex;align-items:center;gap:18px;padding:16px 18px;font:14px/1.45 O,system-ui;text-align:left;background:#2c222e;color:#f8edeb;border:1px solid #73565b;border-radius:20px;box-shadow:0 12px 54px #09051188}
 a{color:#ffd3ae;text-underline-offset:3px}div{display:flex;gap:8px;flex:none}
 button{background:#45313d;color:#ffddbe;font:600 14px O,system-ui;border:1px solid #b98c78;border-radius:12px;min-height:44px;padding:8px 14px;cursor:pointer}
 button:hover,button:focus-visible{background:#ffd3ae;color:#2a1827}
 @media(max-width:680px){aside{display:block;padding:9px 12px;font-size:12px;line-height:1.35;border-radius:16px}div{margin-top:8px}button{flex:1;padding:4px 3px;font-size:13px;min-height:40px}}
 </style><aside aria-label="Cookie settings"><span>${gpc?'Global Privacy Control is on. We only use essential storage.':'Essential cookies run sign-in and checkout. May Whop and Meta also measure visits and ads?'} <a href="/privacy.html" target="_blank" rel="noopener">Privacy</a></span><div><button>${gpc?'Close':'Essential only'}</button>${gpc?'':'<button>Accept analytics</button>'}</div></aside>`
 const banner=root.querySelector('aside')
 const resize=()=>{host.style.height=(banner.offsetHeight+24)+'px'}
 new ResizeObserver(resize).observe(banner)
 function show(){
  document.body.append(host)
  resize()
 }
 function save(value){
  try{localStorage.setItem(key,JSON.stringify({value,until:Date.now()+180*86400000}))}catch{}
  host.remove()
  apply(value)
 }
 root.querySelector('button').onclick=()=>save('essential')
 if(!gpc)root.querySelector('button:last-child').onclick=()=>save('analytics')
 document.addEventListener('click',e=>{
  const link=e.target.closest('[data-cookies]')
  if(!link)return
  e.preventDefault()
  link.closest('dialog')?.close()
  show();root.querySelector('button').focus()
 })
 window.addEventListener('storage',e=>{if(e.key===key||!e.key){host.remove();apply(choice());if(!choice())show()}})
 window.addEventListener('pageshow',e=>{if(e.persisted){apply(choice());if(!choice())show();else host.remove()}})
 apply(choice())
 if(!choice())show()
})()
