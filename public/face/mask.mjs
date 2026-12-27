// The visitor's own face as a mask of glowing dots: it turns, a bar of light runs down it and
// two thin orbits go around. The 478 points form a surface of about 850 triangles. We read
// height, slope and the brightness of the photo from it, on a grid of dots that turns with the face.
// The point set leaves the eyes and the mouth open. Close them with a point in the middle.
const openings=[[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382],[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]]
const cache=new WeakMap(),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
function build({face,points:found}){
 const points=found.slice(),depth=face.depth.slice()
 const middles=openings.map((ring,e)=>{const mean=f=>ring.reduce((a,i)=>a+f(i),0)/ring.length;points.push([mean(i=>found[i][0]),mean(i=>found[i][1])]);depth.push(mean(i=>depth[i])+(e<2?-2:4));return points.length-1})
 const n=points.length,edges=face.F.FACE_LANDMARKS_TESSELATION,tri=[]
 for(let i=0;i+2<edges.length;i+=3)tri.push(edges[i].start,edges[i+1].start,edges[i+2].start)
 const own=tri.length
 openings.forEach((ring,e)=>ring.forEach((i,k)=>tri.push(i,ring[(k+1)%ring.length],middles[e])))
 const X=points.map(p=>p[0]),Y=points.map(p=>p[1]),cx=(Math.max(...X)+Math.min(...X))/2,cy=(Math.max(...Y)+Math.min(...Y))/2,size=Math.max(...Y)-Math.min(...Y)
 const mean=depth.reduce((a,b)=>a+b,0)/n
 // x right, y down, z toward the viewer, in units of the height of the face.
 const P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=(X[i]-cx)/size;P[i*3+1]=(Y[i]-cy)/size;P[i*3+2]=-(depth[i]-mean)/size}
 const N=new Float32Array(n*3)
 // All triangles of the set wind the same way, so one sign fits all, even near the ears.
 let way=0;for(let t=0;t<own;t+=3){const [a,b,c]=[tri[t]*3,tri[t+1]*3,tri[t+2]*3];way+=(P[b]-P[a])*(P[c+1]-P[a+1])-(P[b+1]-P[a+1])*(P[c]-P[a])}
 for(let t=0;t<tri.length;t+=3){
  const [a,b,c]=[tri[t]*3,tri[t+1]*3,tri[t+2]*3],u=[0,1,2].map(k=>P[b+k]-P[a+k]),v=[0,1,2].map(k=>P[c+k]-P[a+k])
  let m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  if(t<own?way<0:m[2]<0)m=m.map(q=>-q)
  for(const i of [a,b,c])for(let k=0;k<3;k++)N[i+k]+=m[k]
 }
 for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;for(let k=0;k<3;k++)N[i*3+k]/=l}
 // Points on the rim fade out, so the surface ends softly.
 const rim=new Float32Array(n).fill(1);for(const {start,end} of face.F.FACE_LANDMARKS_FACE_OVAL)rim[start]=rim[end]=0
 // The photo around the face, small enough to read quickly.
 const side=640,x0=cx-size*.62,y0=cy-size*.62,span=size*1.24,tex=document.createElement('canvas');tex.width=tex.height=side
 const g=tex.getContext('2d',{willReadFrequently:true});g.scale(side/span,side/span)
 g.drawImage(face.source,face.left-x0,face.top-y0,face.source.width*face.scale,face.source.height*face.scale)
 const T=new Float32Array(n*2);for(let i=0;i<n;i++){T[i*2]=(X[i]-x0)/span*side;T[i*2+1]=(Y[i]-y0)/span*side}
 return {n,tri,P,N,T,rim,side,photo:g.getImageData(0,0,side,side).data,edges,ratio:(Math.max(...X)-Math.min(...X))/size}
}
function shape(scan){let s=cache.get(scan.face);if(!s)cache.set(scan.face,s=build(scan));return s}
const masks=new WeakMap(),mix=(a,b,t)=>a+(b-a)*t
const colors=Array.from({length:40},(_,i)=>{const t=i/39;return 'rgb('+[mix(40,255,t),mix(25,222,t**1.12),mix(68,190,t**1.25)].map(Math.round).join()+')'})
// Heights, slopes and light of the surface, seen from the front.
const M=260,MH=380
function survey(scan){
 const s=shape(scan),{n,tri,P,N,T,rim,side,photo:tex,ratio}=s,U=new Float32Array(n*2)
 for(let i=0;i<n;i++){U[i*2]=(P[i*3]/ratio+.65)*M/1.3;U[i*2+1]=(P[i*3+1]/ratio+.95)*MH/1.9}
 const Z=new Float32Array(M*MH).fill(-9),out={z:Z,nx:new Float32Array(M*MH),ny:new Float32Array(M*MH),nz:new Float32Array(M*MH),lum:new Float32Array(M*MH),in:new Float32Array(M*MH)}
 for(let t=0;t<tri.length;t+=3){
  const [i,j,m]=[tri[t],tri[t+1],tri[t+2]],x1=U[i*2],y1=U[i*2+1],x2=U[j*2],y2=U[j*2+1],x3=U[m*2],y3=U[m*2+1],area=(x2-x1)*(y3-y1)-(x3-x1)*(y2-y1)
  if(Math.abs(area)<1e-4)continue
  for(let y=Math.max(0,Math.ceil(Math.min(y1,y2,y3)));y<=Math.min(MH-1,Math.max(y1,y2,y3));y++)for(let x=Math.max(0,Math.ceil(Math.min(x1,x2,x3)));x<=Math.min(M-1,Math.max(x1,x2,x3));x++){
   const b=((x-x1)*(y3-y1)-(x3-x1)*(y-y1))/area,c=((x2-x1)*(y-y1)-(x-x1)*(y2-y1))/area,a=1-b-c
   if(a<-.01||b<-.01||c<-.01)continue
   const o=y*M+x,z=(a*P[i*3+2]+b*P[j*3+2]+c*P[m*3+2])/ratio
   if(z<=Z[o])continue
   const nx=a*N[i*3]+b*N[j*3]+c*N[m*3],ny=a*N[i*3+1]+b*N[j*3+1]+c*N[m*3+1],nz=a*N[i*3+2]+b*N[j*3+2]+c*N[m*3+2],l=Math.hypot(nx,ny,nz)||1
   Z[o]=z;out.nx[o]=nx/l;out.ny[o]=ny/l;out.nz[o]=nz/l;out.in[o]=a*rim[i]+b*rim[j]+c*rim[m]
   const u=clamp(a*T[i*2]+b*T[j*2]+c*T[m*2],0,side-1)|0,v=clamp(a*T[i*2+1]+b*T[j*2+1]+c*T[m*2+1],0,side-1)|0,q=(v*side+u)*4
   out.lum[o]=(tex[q]*.3+tex[q+1]*.59+tex[q+2]*.11)/255
  }
 }
 // Past the edge of the mesh the head goes on from the nearest point, rounding away.
 const near=new Int32Array(M*MH).fill(-1),far=(o,q)=>Math.hypot((o%M-q%M)*1.3/M,((o/M|0)-(q/M|0))*1.9/MH)
 for(let o=0;o<Z.length;o++)if(Z[o]>-9)near[o]=o
 for(const dir of [1,-1,1,-1])for(let k=0;k<Z.length;k++){
  const o=dir>0?k:Z.length-1-k,x=o%M
  if(near[o]===o)continue
  for(const q of [x>0?o-1:-1,x<M-1?o+1:-1,o-M,o+M]){if(q<0||q>=Z.length||near[q]<0)continue;if(near[o]<0||far(o,near[q])<far(o,near[o]))near[o]=near[q]}
 }
 const own=Z.map((v,o)=>v>-9?1:0)
 for(let o=0;o<Z.length;o++)if(!own[o]){const l=far(o,near[o]);Z[o]=Z[near[o]]-.35*l-1.5*l*l}
 let soft=Z.slice()
 for(let pass=0;pass<14;pass++){const next=soft.slice();for(let o=M+1;o<Z.length-M-1;o++)if(!own[o])next[o]=(soft[o-1]+soft[o+1]+soft[o-M]+soft[o+M])/4;soft=next}
 for(let o=0;o<Z.length;o++)Z[o]=soft[o]
 for(let y=2;y<MH-2;y++)for(let x=2;x<M-2;x++){
  const o=y*M+x;if(out.in[o]>.55)continue
  const dx=(Z[o+2]-Z[o-2])/(4*1.3/M),dy=(Z[o+2*M]-Z[o-2*M])/(4*1.9/MH),l=Math.hypot(1,dx,dy),k=own[o]?clamp(out.in[o]*1.8):0
  out.nx[o]=mix(-dx/l,out.nx[o],k);out.ny[o]=mix(-dy/l,out.ny[o],k);out.nz[o]=mix(1/l,out.nz[o],k)
 }
 // Brows, eyes and lips stand out against the skin right around them, whatever the lamp did.
 out.near=new Float32Array(M*MH)
 const sum=new Float64Array((M+1)*(MH+1)),cnt=new Float64Array((M+1)*(MH+1))
 for(let y=0;y<MH;y++)for(let x=0;x<M;x++){const o=y*M+x,p=(y+1)*(M+1)+x+1;sum[p]=out.lum[o]+sum[p-1]+sum[p-M-1]-sum[p-M-2];cnt[p]=own[o]+cnt[p-1]+cnt[p-M-1]-cnt[p-M-2]}
 const area=(s,x,y,r)=>{const a=Math.max(0,x-r),b=Math.min(M,x+r+1),c=Math.max(0,y-r),d=Math.min(MH,y+r+1),w=M+1;return s[d*w+b]-s[d*w+a]-s[c*w+b]+s[c*w+a]}
 for(let y=0;y<MH;y++)for(let x=0;x<M;x++)out.near[y*M+x]=area(sum,x,y,22)/Math.max(1,area(cnt,x,y,22))
 return out
}
function build3(scan){
 const s=shape(scan),{P,n,ratio}=s,map=survey(scan),tall=1/ratio,rows=[]
 // Skin can be dark or light, the lamp can be weak: compare with this photo's own middle tone.
 const tones=[...map.lum].filter((v,i)=>map.in[i]>.5).sort((a,b)=>a-b),middle=tones[tones.length>>1]||.5,spread=Math.max(.12,(tones[Math.floor(tones.length*.92)]||.7)-(tones[Math.floor(tones.length*.08)]||.3))
 for(let j=0;j<=112;j++){
  const f=(j/112-.5)*2,v=f*tall*.555-.02,r=.51*Math.sqrt(Math.max(0,1-f*f))*(1-.12*Math.max(0,(j-73)/39)),row=[]
  for(let i=-46;i<=46;i++){
   const u=r*i/46,x=Math.round((u+.65)*M/1.3),y=Math.round((v+.95)*MH/1.9),o=clamp(y,0,MH-1)*M+clamp(x,0,M-1)
   const k=clamp(map.in[o]*1.6)
   row.push({u,v,d:map.z[o],nx:map.nx[o],ny:map.ny[o],nz:map.nz[o],tone:k*clamp(.45*(map.lum[o]-middle)/spread+1.5*(map.lum[o]-map.near[o])/spread,-1,1),k,x:0,y:0})
  }
  rows.push(row)
 }
 const anchors=[];for(let i=0;i<Math.min(478,n);i++)anchors.push([P[i*3]/ratio,P[i*3+1]/ratio,P[i*3+2]/ratio])
 return {rows,anchors,tall}
}
// Draws the mask with its center at x, y. size is the width of the face, t runs from 0 to 1
// over one pass of the bar. still: no bar and a fixed lamp, for pages of the book.
// light: where a fixed lamp stands, from -1 (left) to 1 (right).
export function mask(ctx,scan,{x:ox,y:oy,size,angle=0,t=.2,still=false,orbits=true,light}){
 let m=masks.get(scan.face);if(!m)masks.set(scan.face,m=build3(scan))
 const {rows,anchors}=m,ca=Math.cos(angle),sa=Math.sin(angle),scanAt=still?-99:112*t,last=rows[0].length-1
 const px=(u,d)=>ox+size*(u*ca+d*sa),py=v=>oy+size*v,lamp=light??(still?-Math.sign(angle||1)*.62:.8*Math.sin(t*6.28+.3))
 ctx.save()
 if(orbits)for(let j=0;j<3;j++){
  const a=(.68+j*.038)*size,b=(.13+j*.026)*size,turn=angle*.32-.26,th=t*6.28+j*2.1
  ctx.beginPath();ctx.ellipse(ox,oy,a,b,turn,0,Math.PI*2);ctx.strokeStyle=['#ffdcac65','#ffd9b333','#fad6ff22'][j];ctx.lineWidth=.8;ctx.stroke()
  const p=a*Math.cos(th),q=b*Math.sin(th);ctx.beginPath();ctx.arc(ox+p*Math.cos(turn)-q*Math.sin(turn),oy+p*Math.sin(turn)+q*Math.cos(turn),2.3,0,7);ctx.fillStyle='#ffddb7';ctx.fill()
 }
 const cell=size*.98/last,big=cell*.47
 for(let j=0;j<rows.length;j++){
  const row=rows[j],flash=Math.exp(-((j-scanAt)**2)/24)
  if(flash>.05){
   ctx.beginPath();for(const p of row)ctx.lineTo(px(p.u,p.d),py(p.v))
   ctx.strokeStyle='rgba(255,208,169,'+flash*.48+')';ctx.lineWidth=flash+.6;ctx.stroke()
  }
  for(const p of row){
   // A dot on the far side of the head is hidden by the near side.
   const facing=p.nz*ca+p.nx*-sa
   if(facing<.02)continue
   const slope=.44*p.nz+lamp*p.nx*.9-.5*p.ny,lit=clamp((slope+.42*p.tone+.14)*(.55+.45*p.k))
   const r=big*Math.min(1,.34+lit*.66+flash*.3)
   ctx.fillStyle=flash>.65?'#fff5dc':colors[Math.floor(39*lit)]
   ctx.fillRect(px(p.u,p.d)-r,py(p.v)-r,2*r,2*r)
  }
 }
 ctx.fillStyle='#fff5d8'
 const dot=still?size*.0019:Math.max(.45,size*.0021)
 for(const [u,v,d] of anchors){ctx.beginPath();ctx.arc(px(u,d),py(v),dot,0,7);ctx.fill()}
 ctx.restore()
}
