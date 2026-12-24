const $=q=>document.querySelector(q),store='vespera.stats'
const path=[['s1','Старт квиза'],['s2','Дата рождения'],['s3','Время рождения'],['s4','Город'],['s5','Карта неба'],['s6','Отношения'],['s7','Что волнует'],['s8','Цвет книги'],['s9','Любимое место'],['s10','Профиль'],['s11','Просим фото ладони'],['photo','Ладонь распознана'],['s12','Сканирование'],['s13','Почта'],['s14','Семь дней практики'],['s15','Сборка разбора'],['s16','Пейвол'],['plan','Увидели цену и форму оплаты'],['form','Согласились на продление'],['paid','Оплата'],['book','Открыт платный разбор']]
const extra=[['home','Главная страница'],['email','Оставили почту'],['s17','Проверка линий с пейвола'],['s18','Бесплатный разбор']]
const num=n=>n.toLocaleString('ru-RU'),share=(a,b)=>{if(!b)return '–';const v=a/b*100;return (v&&v<10?v.toFixed(1).replace('.',','):Math.round(v))+'%'}
let data
const read=()=>{try{return localStorage.getItem(store)||''}catch{return ''}}
const save=v=>{try{v?localStorage.setItem(store,v):localStorage.removeItem(store)}catch{}}
async function load(key){
 $('#notice').textContent='Загружаю…'
 let r
 try{r=await fetch('/api/funnel',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+encodeURIComponent(key)},body:'{}'})}
 catch{$('#login').hidden=false;$('#notice').textContent='Нет связи. Попробуй ещё раз.';return}
 if(!r.ok){
  if(r.status===403)save('')
  $('#login').hidden=false
  $('#notice').textContent=r.status===503?'Счётчик уже работает. Чтобы открыть цифры, добавь в Railway переменную STATS_KEY, от 12 символов.':r.status===429?'Слишком много попыток. Подожди минуту.':'Пароль не подошёл.'
  return
 }
 data=await r.json()
 save(key)
 try{localStorage.setItem('vespera.owner','1')}catch{}
 $('#login').hidden=true;$('#notice').textContent='';$('#data').hidden=false
 show()
}
function show(){
 const days=+$('#period').value,start=days?new Date(Date.parse(data.today)-(days-1)*86400000).toISOString().slice(0,10):''
 const period=data.rows.filter(r=>r.day>=start),chosen=$('#source').value||'*'
 const sources={}
 for(const r of period)if(r.screen==='s1')sources[r.source]=(sources[r.source]||0)+r.n
 for(const r of period)sources[r.source]??=0
 if(chosen!=='*')sources[chosen]??=0
 $('#source').replaceChildren(new Option('Все источники','*'),...Object.entries(sources).sort((a,b)=>b[1]-a[1]).map(([k,n])=>new Option(k+' · '+num(n),k)))
 $('#source').value=chosen
 const count={}
 for(const r of period)if(chosen==='*'||r.source===chosen)count[r.screen]=(count[r.screen]||0)+r.n
 const rows=path.map(([id,name],i)=>{
  const n=count[id]||0,next=path[i+1]
  return {name,n,lost:next?Math.max(0,n-(count[next[0]]||0)):null}
 })
 const base=rows[0].n,most=Math.max(1,...rows.map(r=>r.n))
 // A few visits say nothing about a screen, so name the worst one only from 30.
 const top=rows.filter(r=>r.n>=30&&r.lost).sort((a,b)=>b.lost-a.lost)[0]
 $('.totals').innerHTML=[['Начали квиз',num(base),''],['Дошли до пейвола',num(count.s16||0),share(count.s16||0,base)],['Оплатили',num(count.paid||0),share(count.paid||0,base)]].map(([a,b,c])=>`<div><b>${b}</b><small>${a}${c?' · '+c:''}</small></div>`).join('')
 $('#worst').textContent=top?`Больше всего уходит на экране «${top.name}»: ${num(top.lost)} из ${num(top.n)}, это ${share(top.lost,top.n)}.`:base?'Визитов пока мало. Худший экран покажу, когда на нём будет хотя бы 30.':'За этот период визитов нет.'
 $('#steps tbody').innerHTML=rows.map(r=>`<tr><td>${r.name}</td><td>${num(r.n)}</td><td>${share(r.n,base)}</td><td class="${r===top?'top':''}">${r.lost===null||!r.n?'–':num(r.lost)+' · '+share(r.lost,r.n)}</td></tr><tr class="bar" aria-hidden="true"><td colspan="4"><i style="width:${r.n/most*100}%"></i></td></tr>`).join('')
 $('#extra tbody').innerHTML=extra.map(([id,name])=>`<tr><td>${name}</td><td>${num(count[id]||0)}</td></tr>`).join('')
}
$('#login').onsubmit=e=>{e.preventDefault();const key=$('#login input').value.trim();if(key)load(key)}
$('#period').onchange=$('#source').onchange=show
$('#exit').onclick=()=>{save('');location.reload()}
const key=read()
if(key)load(key);else $('#login').hidden=false
