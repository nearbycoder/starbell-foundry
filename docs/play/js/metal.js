// Little drawing tools for the cabinet maker. All coordinates are tabletop units.
export const TAU=2*Math.PI, PI=Math.PI
export const gold=['#54270f','#c27732','#ffe4a0','#de9645','#803814','#ffc370','#7c3917']
export const copper=['#321f16','#a75321','#ffc270','#ae5e2a','#54301c','#d78c48','#4a2014']
export const steel=['#172627','#608d8d','#eefff8','#719da0','#284647','#9bc8c3','#112729']
export const brass=['#6d3515','#f0a852','#fff0af','#f1b252','#813913','#ec9a43','#57250c']
export const mix=(a,b,u)=>a+(b-a)*u
export const limit=(a,lo,hi)=>Math.max(lo,Math.min(a,hi))
export function gradient(g,colors) {
  colors.forEach((v,i)=>{
    if(typeof v==='string')g.addColorStop(i/(colors.length-1),v)
    else g.addColorStop(v[0],v[1])
  })
  return g
}
export const line=(c,x,y,a,b,colors)=>gradient(c.createLinearGradient(x,y,a,b),colors)
export const radial=(c,x,y,r,colors,dx=0,dy=0)=>gradient(c.createRadialGradient(x+dx,y+dy,0,x,y,r),colors)
export function style(c,fill,stroke,lw=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke&&lw){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
export function path(c,d,fill,stroke,lw=1) {
  const p=d instanceof Path2D?d:new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke(p)}
}
export function disk(c,x,y,r,fill,stroke,lw=1){
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  style(c,fill,stroke,lw)
}
export function box(c,x,y,w,h,r,fill,stroke,lw=1){
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  style(c,fill,stroke,lw)
}
export function dash(c,x,y,a,b,color,lw=1){
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(a,b)
  c.lineWidth=lw
  c.strokeStyle=color
  c.stroke()
}
export function arc(c,x,y,r,a,b,color,lw=1){
  c.beginPath()
  c.arc(x,y,r,a,b)
  c.strokeStyle=color
  c.lineWidth=lw
  c.stroke()
}
export function local(c,x,y,angle=0,sx=1,sy=sx){
  c.save()
  c.translate(x,y)
  if(angle)c.rotate(angle)
  if(sx!==1||sy!==1)c.scale(sx,sy)
}
export function star(c,x,y,r,color,n=4,inner=.27,a=-PI/2,stroke=null){
  c.beginPath()
  for(let j=0;j<n*2;j++){
    const z=a+j*PI/n,rad=j%2?r*inner:r
    const X=x+Math.cos(z)*rad,Y=y+Math.sin(z)*rad
    if(j)c.lineTo(X,Y)
    else c.moveTo(X,Y)
  }
  c.closePath()
  style(c,color,stroke)
}
export function text(c,str,x,y,size,color,options={}){
  const {weight=700,font='Barlow',align='center',max=600,space=0,outline=0}=options
  c.font=weight+' '+size+'px '+font+', sans-serif'
  c.textAlign=align
  c.textBaseline='middle'
  if(space)c.letterSpacing=space+'px'
  if(outline){
    c.strokeStyle='#0b1d20'
    c.lineWidth=outline
    c.strokeText(str,x,y,max)
  }
  c.fillStyle=color
  c.fillText(str,x,y,max)
  if(space)c.letterSpacing='0px'
}
export function shadow(c,blur=0,dy=0,dx=0,color='#020809d9') {
  const scale=c.getTransform().a
  c.shadowColor=color
  c.shadowBlur=blur*Math.abs(scale)
  c.shadowOffsetY=dy*Math.abs(scale)
  c.shadowOffsetX=dx*Math.abs(scale)
}
export function glow(c,x,y,r,color,alpha=1) {
  if(alpha<=0)return
  const a=c.globalAlpha
  c.globalAlpha=a*alpha
  disk(c,x,y,r,radial(c,x,y,r,[color,color+'00']))
  c.globalAlpha=a
}
export function turn(c,x,y,r,colors=gold){
  return line(c,x-r*.78,y-r,x+r*.68,y+r,colors)
}
export function ring(c,x,y,r,lw,colors=gold){
  disk(c,x,y,r,null,turn(c,x,y,r,colors),lw)
}
export function bolt(c,x,y,r=5,a=.65){
  disk(c,x,y,r+1.5,'#130f0b','#f1b664',.8)
  disk(c,x,y,r,turn(c,x,y,r,copper))
  const dx=Math.cos(a)*r*.67,dy=Math.sin(a)*r*.67
  dash(c,x-dx,y-dy,x+dx,y+dy,'#381d12',1.5)
}
export function jewel(c,x,y,r,color='#55f8d5',on=true){
  disk(c,x,y,r+2,'#10100c',turn(c,x,y,r+2,gold),2)
  disk(c,x,y,r,radial(c,x,y,r,on?['#ffffde',color,color+'95','#040f17']:['#4f6461','#162e30','#090e0c'],-r*.25,-r*.3))
  disk(c,x-r*.36,y-r*.36,r*.21,on?'#fffdee':'#8b9f93')
}
export function gear(c,x,y,r,n,spokes=6,colors=copper) {
  const t=turn(c,x,y,r,colors),a=TAU/n,inner=r*.68
  c.beginPath()
  for(let i=0;i<n;i++)for(const [k,m] of [[0,.88],[.14,1],[.56,1],[.71,.88]]){
    c.lineTo(x+Math.cos(a*(i+k))*r*m,y+Math.sin(a*(i+k))*r*m)
  }
  c.closePath()
  c.moveTo(x+inner,y)
  c.arc(x,y,inner,0,TAU,true)
  style(c,t,'#331709',1.1)
  ring(c,x,y,r*.77,1.4)
  for(let i=0;i<spokes;i++){
    const a=i*TAU/spokes
    dash(c,x,y,x+Math.cos(a)*inner,y+Math.sin(a)*inner,t,r*.14)
  }
  disk(c,x,y,r*.31,t,'#2d170d',1.5)
  bolt(c,x,y,r*.14)
}
export function piece(c,img,idx,x,y,r) {
  const w=img.width*.5,h=img.height*.5
  c.save()
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  c.clip()
  c.drawImage(img,idx%2*w+2,Math.floor(idx/2)*h+2,w-4,h-4,x-r,y-r,2*r,2*r)
  c.restore()
}
export function surface(width,height,unit=1) {
  const el=document.createElement('canvas')
  el.width=Math.round(width*unit)
  el.height=Math.round(height*unit)
  const c=el.getContext('2d',{alpha:true})
  c.setTransform(el.width/width,0,0,el.height/height,0,0)
  c.lineJoin='round'
  c.lineCap='round'
  return c
}
export function engrave(c,x1,y1,x2,y2,w,colors=brass){
  const d=Math.hypot(x1-x2,y1-y2)
  const dx=(y2-y1)*w*.5/d,dy=(x1-x2)*w*.5/d
  dash(c,x1,y1,x2,y2,line(c,x1-dx,y1-dy,x1+dx,y1+dy,colors),w)
}
export function leaves(c,x,y,s=1,sy=s){
  local(c,x,y,0,s,sy)
  const t=line(c,0,4,78,90,gold)
  path(c,'M0 97 Q10 18 74 11 Q18 22 0 97 M5 66 Q3 34 21 23 Q12 45 5 66 M28 21 Q39 2 73 5 Q52 9 28 21 M16 49 Q30 24 58 28 Q39 30 16 49 M10 68 C40 39 46 38 47 46 C49 55 37 56 44 47 Q38 43 10 68',t,t,1)
  path(c,'M5 80 Q18 39 69 17 M13 34 Q10 13 38 10',null,'#e3a654',1.1)
  star(c,16,13,8,'#ffca71')
  star(c,57,34,4.5,'#efb965')
  c.restore()
}
