// Orthographic face relief. The sparse detector has no depth channel.
// Its approximate surface uses anatomical anchors and is explicitly labelled.
export function relief(points,face,whole,low){
 const [cx,cy,width,height]=whole
 const x=i=>(points[i][0]-cx)/width,y=i=>(points[i][1]-cy)/width
 const eye=low?[39,42]:[133,362],tip=low?30:1,mouth=low?62:13
 const ey=(y(eye[0])+y(eye[1]))/2,ny=y(tip),my=y(mouth)
 const dense=!low&&face.depth?.every(Number.isFinite)
 const gauss=(u,v)=>Math.exp(-u*u-v*v)
 const base=(u,v)=>.43*Math.sqrt(Math.max(0,1-4*u*u-((v+.11)/.66)**2))-.25
 function sculpt(u,v){
 let a=base(u,v)
 for(const i of [36,45]){
 const ex=(x(i)+x(i===36?39:42))/2
 a+=.045*gauss((u-ex)/.17,(v-ey+.093)/.06)-.057*gauss((u-ex)/.135,(v-ey)/.063)+.045*gauss((u-ex)/.16,(v-ny)/.11)
 }
 const dx=u-x(tip),dy=v-ny,lip=u-x(mouth)
 return a+.105*gauss(dx/.068,(dy+.095)/.154)+.108*gauss(dx/.088,dy/.057)+.05*gauss(dx/.126,(dy-.014)/.036)
 +.062*gauss(lip/.175,(v-my)/.08)-.024*gauss(lip/.136,(v-my)/.012)+.066*gauss(lip/.15,(v-.427)/.071)
 }
 const anchors=points.map((_,i)=>[x(i),y(i),dense?-face.depth[i]/width:sculpt(x(i),y(i))])
 function depth(u,v){
 if(!dense)return sculpt(u,v)
 let sum=0,s=0
 for(const [a,b,c] of anchors){
 const d=(a-u)**2+(b-v)**2
 if(d>.026)continue
 const weight=1/(.00054+d)**2
 sum+=weight*c;s+=weight
 }
 return s?sum/s:base(u,v)-.15
 }
 // A small height field avoids repeated landmark interpolation for every normal.
 const grid=new Float32Array(121*181)
 for(let j=0;j<=180;j++)for(let i=0;i<=120;i++)grid[j*121+i]=depth(i/100-.6,j/100-1)
 function field(u,v){
 const a=Math.max(0,Math.min(119.99,(u+.6)*100)),b=Math.max(0,Math.min(179.99,(v+1)*100))
 const i=Math.floor(a),j=Math.floor(b),k=j*121+i
 return ((1-a+i)*grid[k]+(a-i)*grid[k+1])*(1-b+j)+((1-a+i)*grid[k+121]+(a-i)*grid[k+122])*(b-j)
 }
 const rows=[],colors=Array.from({length:32},(_,i)=>'rgb('+[37+i*7,23+i*6,64+i*4].join(',')+')')
 // A regular sampling grid keeps the contour ribbons coherent during yaw.
 for(let j=0;j<=104;j++){
 const v=(j/104-.5)*(height/width+(low?.34:0))-(low?.17:0)
 const r=.49*Math.sqrt(Math.max(0,1-((j/104-.5)*2)**2))*(1-.12*Math.max(0,(j-68)/36))
 const row=[]
 for(let i=-43;i<=43;i++){
 const u=r*i/43,d=field(u,v)
 const dx=(field(u+.009,v)-field(u-.009,v))/.018,dy=(field(u,v+.009)-field(u,v-.009))/.018
 row.push({u,v,d,dx,dy,n:1/Math.hypot(1,dx,dy),x:0,y:0})
 }
 rows.push(row)
 }
 return function render(ctx,X,Y,k,angle,t,paths,tone){
 const ca=Math.cos(angle),sa=Math.sin(angle),size=k*width*.91
 const ox=X+cx*k,oy=Y+cy*k+(low?.14*size:0)
 const px=(u,d)=>ox+size*(u*ca+d*sa),py=v=>oy+size*v
 const light= 1.04*Math.sin(t*6.28+.3),scan=104*t
 ctx.save();ctx.translate(ox,oy);ctx.scale(size,size)
 for(let j=0;j<3;j++){
 ctx.beginPath();ctx.ellipse(0,0,.68+j*.038,.13+j*.026,angle*.32-.26,0,Math.PI*2)
 ctx.strokeStyle=['#ffdcac65','#ffd9b333','#fad6ff22'][j];ctx.lineWidth=.8/size;ctx.stroke()
 const th=t*6.28+j*2.1
 ctx.save();ctx.rotate(angle*.32-.26);ctx.beginPath();ctx.arc((.68+j*.038)*Math.cos(th),(.13+j*.026)*Math.sin(th),2.3/size,0,7);ctx.fillStyle='#ffddb7';ctx.fill();ctx.restore()
 }
 ctx.restore()
 for(let j=0;j<rows.length;j++){
 const row=rows[j],flash=Math.exp(-((j-scan)**2)/24)
 ctx.beginPath()
 for(const p of row){
 p.x=px(p.u,p.d);p.y=py(p.v);ctx.lineTo(p.x,p.y)
 }
 ctx.strokeStyle='rgba(255,208,169,'+(.06+flash*.48)+')';ctx.lineWidth=flash+.6;ctx.stroke()
 for(const p of row){
 const lit=Math.max(0,Math.min(1,(.39+light*p.dx+.68*p.dy)*p.n))
 const radius=Math.min(.012*size*(row[86].u+.04),(.45+lit*1.04+flash*.32)*Math.min(1.35,size/300))
 ctx.fillStyle=flash>.65?'#fff5dc':colors[Math.floor(31*lit)]
 ctx.fillRect(p.x-radius,p.y-radius,radius*2,radius*2)
 }
 }
 paths.forEach((lines,i)=>{
 ctx.strokeStyle=tone[i];ctx.lineWidth=1.5;ctx.shadowBlur=6;ctx.shadowColor=tone[i]
 for(const line of lines){
 ctx.beginPath()
 for(const id of line){const [u,v,d]=anchors[id];ctx.lineTo(px(u,d),py(v))}
 ctx.stroke()
 }
 })
 ctx.shadowBlur=0
 ctx.fillStyle='#fff5d8'
 for(const [u,v,d] of anchors){ctx.beginPath();ctx.arc(px(u,d),py(v),low?1.6:.93,0,7);ctx.fill()}
 }
}
