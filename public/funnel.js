const $=q=>document.querySelector(q),store='vespera.stats'
const steps=[['s1','Старт квиза'],['s2','Дата рождения'],['s3','Время рождения'],['s4','Город'],['s5','Карта неба'],['s6','Отношения'],['s7','Что волнует'],['s8','Цвет книги'],['s9','Любимое место'],['s10','Профиль'],['s11','Просим фото ладони'],['photo','Ладонь распознана'],['s12','Сканирование'],['s13','Почта'],['s14','Семь дней практики'],['s15','Сборка разбора'],['s16','Пейвол'],['plan','Увидели цену и форму оплаты'],['form','Поставили галочку тарифа'],['paid','Оплата'],['book','Открыт платный разбор']]
const extra=[['home','Главная страница'],['tap','Нажали оплатить без галочки'],['wallet','С галочкой, есть Apple Pay или Google Pay'],['nowallet','С галочкой, есть только карта'],['card','Открыли форму карты'],['payerr','Оплата не загрузилась'],['email','Оставили почту'],['s17','Проверка линий с пейвола'],['s18','Бесплатный разбор']]
// The face quiz has its own screens. Its first one is the welcome screen with the scan.
const face={
 steps:[['f-start','Первый экран'],['f-selfie','Просим селфи'],['f-wrong','Увидели себя в 3D, вопрос 1'],['f-q1','Вопрос 2'],['f-q2','Вопрос 3'],['f-q3','Вопрос 4'],['f-age','Вопрос 5, возраст'],['f-mail','Досмотрели скан, почта'],['f-price','Пейвол'],['f-plan','Увидели цену и форму оплаты'],['f-form','Поставили галочку тарифа'],['f-paid','Оплата'],['f-book','Открыт платный разбор']],
 extra:[['f-try','Нажали «попробовать на примере»'],['f-sample','Прошли весь квиз на примере'],['f-photo','Своё селфи распознано'],['f-badphoto','Фото не подошло'],['f-tap','Нажали оплатить без галочки'],['f-wallet','С галочкой, есть Apple Pay или Google Pay'],['f-nowallet','С галочкой, есть только карта'],['f-card','Открыли форму карты'],['f-payerr','Оплата не загрузилась'],['f-email','Оставили почту']]
}
// The two sides of each first-screen test, and the lines to compare: name, screen on A, screen on B.
const palm={steps,extra,sides:['A, планета','B, ладонь'],note:'На паузе с 26 декабря: все новые видят A. Здесь только визиты до паузы. ',
 test:[['Начали квиз','s1'],['Прошли первый экран','s2','s11'],['Сняли ладонь','photo'],['Дошли до пейвола','s16'],['Увидели цену','plan'],['Поставили галочку','form'],['Оплатили','paid']]}
Object.assign(face,{sides:['A, четыре вопроса','B, половина лица'],note:'На паузе с 27 декабря: все видят A. Здесь только визиты до паузы. ',
 test:[['Открыли первый экран','f-start'],['Нажали «Scan my face»','f-selfie'],['Своё селфи распознано','f-photo'],['Дошли до почты','f-mail'],['Дошли до пейвола','f-price'],['Поставили галочку','f-form'],['Оплатили','f-paid']]})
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
 // s1~a is screen s1 seen by a visitor on side A of the first-screen test.
 for(const r of data.rows)[r.screen,r.first='']=r.screen.split('~')
 save(key)
 try{localStorage.setItem('vespera.owner','1')}catch{}
 $('#login').hidden=true;$('#notice').textContent='';$('#data').hidden=false
 show()
}
function show(){
 const isFace=$('#quiz').value==='face',quiz=isFace?face:palm,{steps,extra}=quiz,first=steps[0][0],price=isFace?'f-price':'s16',paid=isFace?'f-paid':'paid'
 const days=+$('#period').value,start=days?new Date(Date.parse(data.today)-(days-1)*86400000).toISOString().slice(0,10):''
 const period=data.rows.filter(r=>r.day>=start),chosen=$('#source').value||'*'
 const sources={}
 for(const r of period)if(r.screen===first)sources[r.source]=(sources[r.source]||0)+r.n
 for(const r of period)sources[r.source]??=0
 if(chosen!=='*')sources[chosen]??=0
 $('#source').replaceChildren(new Option('Все источники','*'),...Object.entries(sources).sort((a,b)=>b[1]-a[1]).map(([k,n])=>new Option(k+' · '+num(n),k)))
 $('#source').value=chosen
 for(const i of [0,1])$('#first').options[i+1].textContent=quiz.sides[i]
 const side=$('#first').value,mine=period.filter(r=>chosen==='*'||r.source===chosen)
 const total=first=>{const c={};for(const r of mine)if(!first||r.first===first)c[r.screen]=(c[r.screen]||0)+r.n;return c}
 const count=total(side)
 compare(quiz,total('a'),total('b'),first,price)
 // B scans the palm right after the first screen, so its screens go in another order.
 // Both sides together have no single order, so nobody can be said to leave at a screen.
 const mixed=!isFace&&!side&&mine.some(r=>r.first)
 const path=side==='b'&&!isFace?[steps[0],...['s11','photo','s12'].map(id=>steps.find(x=>x[0]===id)),...steps.slice(1).filter(x=>!['s11','photo','s12'].includes(x[0]))]:steps
 const rows=path.map(([id,name],i)=>{
  const n=count[id]||0,next=path[i+1]
  return {name,n,lost:next&&!mixed?Math.max(0,n-(count[next[0]]||0)):null}
 })
 const base=rows[0].n,most=Math.max(1,...rows.map(r=>r.n))
 // A few visits say nothing about a screen, so name the worst one only from 30.
 const top=rows.filter(r=>r.n>=30&&r.lost).sort((a,b)=>b.lost-a.lost)[0]
 $('.totals').innerHTML=[['Начали квиз',num(base),''],['Дошли до пейвола',num(count[price]||0),share(count[price]||0,base)],['Оплатили',num(count[paid]||0),share(count[paid]||0,base)]].map(([a,b,c])=>`<div><b>${b}</b><small>${a}${c?' · '+c:''}</small></div>`).join('')
 $('#worst').textContent=mixed?'У вариантов A и B разный порядок экранов. Чтобы увидеть, где уходят, выбери вариант в третьем списке.':top?`Больше всего уходит на экране «${top.name}»: ${num(top.lost)} из ${num(top.n)}, это ${share(top.lost,top.n)}.`:base?'Визитов пока мало. Худший экран покажу, когда на нём будет хотя бы 30.':'За этот период визитов нет.'
 $('#steps tbody').innerHTML=rows.map(r=>`<tr><td>${r.name}</td><td>${num(r.n)}</td><td>${share(r.n,base)}</td><td class="${r===top?'top':''}">${r.lost===null||!r.n?'–':num(r.lost)+' · '+share(r.lost,r.n)}</td></tr><tr class="bar" aria-hidden="true"><td colspan="4"><i style="width:${r.n/most*100}%"></i></td></tr>`).join('')
 $('#extra tbody').innerHTML=extra.map(([id,name])=>`<tr><td>${name}</td><td>${num(count[id]||0)}</td></tr>`).join('')
}
$('#login').onsubmit=e=>{e.preventDefault();const key=$('#login input').value.trim();if(key)load(key)}
// Reaching the price is the first common point where both sides asked the same questions.
function compare({sides,note,test},a,b,first,price){
 $('#test').hidden=!(a[first]||b[first])
 ;[...document.querySelectorAll('#test th')].slice(1).forEach((th,i)=>th.textContent=sides[i])
 const line=(name,x,y)=>`<tr><td>${name}</td>${[[a,x],[b,y||x]].map(([c,id])=>`<td>${num(c[id]||0)}${id===first?'':' · '+share(c[id]||0,c[first]||0)}</td>`).join('')}</tr>`
 $('#test tbody').innerHTML=test.map(t=>line(...t)).join('')
 const need=400,na=a[first]||0,nb=b[first]||0,qa=a[price]||0,qb=b[price]||0,pa=qa/na,pb=qb/nb,p=(qa+qb)/(na+nb),z=(pb-pa)/Math.sqrt(p*(1-p)*(1/na+1/nb))
 $('#verdict').textContent=note+(Math.min(na,nb)<need?`Победителя выбирать рано: нужно хотя бы по ${need} стартов на вариант.`:
  Math.abs(z)>=1.96?`До пейвола чаще доводит ${sides[z>0?1:0]}: ${share(z>0?qb:qa,z>0?nb:na)} против ${share(z>0?qa:qb,z>0?na:nb)}. Это не случайность. Перед решением сравни и оплаты.`:
  'Разницы между вариантами пока не видно.')
}
$('#period').onchange=$('#quiz').onchange=$('#source').onchange=$('#first').onchange=show
$('#exit').onclick=()=>{save('');location.reload()}
const key=read()
if(key)load(key);else $('#login').hidden=false
