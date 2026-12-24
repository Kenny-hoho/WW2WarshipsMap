let measuring=false,points=[],nautical=false,down=null,cursor
const coordinate=([x,y])=>Math.abs(y).toFixed(2)+'°'+(y<0?'S':'N')+'　'+Math.abs(x).toFixed(2)+'°'+(x<0?'W':'E')
const locationAt=(x,y)=>[wrap(lon+(x-available/2)/scale),Math.max(-90,Math.min(90,lat-(y-anchorY())/scale))]
function drawTools(c){
 const mid=locationAt(available/2,h/2)
 const km=111.195*Math.cos(mid[1]*Math.PI/180)/scale/(nautical?1.852:1)
 const base=10**Math.floor(Math.log10(km*95))
 const len=[5,2,1].find(i=>i*base<=km*95)*base
 const bar=$('#scaleBar')
 bar.style.width=len/km+'px'
 bar.textContent=+(len.toPrecision(2))+(nautical?' 海里':' km')
 $('#coords').textContent=coordinate(cursor?locationAt(...cursor):mid)
 if(!measuring||!points.length)return
 c.save();c.strokeStyle='#fff3ac';c.lineWidth=2
 if(points.length===2){
  const track=d3.geoInterpolate(...points)
  c.beginPath()
  let last
  for(let i=0;i<=120;i++){
   const [x,y]=project(...track(i/120))
   if(i===0||Math.abs(last-x)>180*scale)c.moveTo(x,y)
   else c.lineTo(x,y)
   last=x
  }
  c.stroke()
 }
 points.forEach((p,i)=>{
  const [x,y]=project(...p)
  c.fillStyle='#122331';c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fill();c.stroke()
  c.fillStyle='#fff3ac';c.font='bold 13px Georgia';c.fillText(i?'B':'A',x-5,y+5)
 })
 c.restore()
}
function measure(on,clear=true){
 measuring=on
 if(clear)points=[]
 main.classList.toggle('measuring',on)
 $('#ruler').setAttribute('aria-pressed',on)
 const box=$('#distance')
 box.hidden=!on
 if(on){
  if(timer)play()
  hideTip()
  const km=points.length===2?6371.0088*d3.geoDistance(...points):0
  box.innerHTML=(points.length===2?'大圆距离　'+km.toFixed(1)+' km / '+(km/1.852).toFixed(1)+' 海里':points.length?'请选择终点 B':'请选择起点 A')+
   '　<button onclick="measure(true)">重置</button>　<button onclick="measure(false)">退出</button>'
 }
 scheduleDraw()
}
function hideTip(){
 $('#tip').hidden=true
 document.querySelectorAll('.linked').forEach(e=>e.classList.remove('linked'))
 if(hoverShip>=0){hoverShip=-1;scheduleDraw()}
}
function preview(el){
 hideTip()
 let ids,rows,body
 if(el.hasAttribute('data-event')){
  const i=+el.dataset.event
  ids=shipsAt(i);rows=[i]
  body='<b>'+place(i)[2]+'</b>　'+events()[i][1]+'<br>'+(mode===3?grouped[i][3].sea+' · '+grouped[i][3].cause:namesAt(i))
 }else{
  const id=+el.dataset.ship
  ids=[id];hoverShip=id
  rows=events().flatMap((e,i)=>shipsAt(i).includes(id)?[i]:[])
  if(!rows.length)rows=events().flatMap((e,i)=>fleet[id][6].some(a=>a[0]===e[0]&&place(i)[3]==='战役')?[i]:[])
  const f=fleet[id]
  body='<b>'+f[0]+'</b>　'+f[4]+'<br>'+f[3]+' · '+f[6].length+' 个事件'+(mode===0&&id!==selected?' · '+rows.length+' 场共同战役':'')
  scheduleDraw()
 }
 for(const id of ids)document.querySelectorAll('[data-ship="'+id+'"]').forEach(b=>b.classList.add('linked'))
 for(const i of rows)document.querySelectorAll('[data-event="'+i+'"]').forEach(b=>b.classList.add('linked'))
 const tip=$('#tip'),rect=el.getBoundingClientRect()
 tip.innerHTML=body;tip.hidden=false
 tip.style.left=Math.max(5,Math.min(innerWidth-tip.offsetWidth-8,rect.left+rect.width/2-tip.offsetWidth/2))+'px'
 tip.style.top=(rect.top>tip.offsetHeight+12?rect.top-tip.offsetHeight-9:rect.bottom+8)+'px'
}
function initExplore(){
 setMode(0)
 Array.from($('#modes').children).forEach((b,i)=>b.onclick=()=>switchMode(i))
 $('#play').onclick=play
 $('#ruler').onclick=()=>measure(!measuring)
 $('#scaleBar').onclick=()=>{nautical=!nautical;scheduleDraw()}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&measuring)measure(false)})
 canvas.addEventListener('pointerdown',e=>{
  if(mobile())return
  down=measuring&&e.isPrimary?[e.clientX,e.clientY]:null
 })
 canvas.addEventListener('pointermove',e=>{
  if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)down=null
  cursor=[e.offsetX,e.offsetY];$('#coords').textContent=coordinate(locationAt(...cursor))
 })
 canvas.addEventListener('pointerleave',()=>{cursor=null;scheduleDraw()})
 canvas.addEventListener('pointerup',e=>{
  if(mobile()||!down||!measuring)return
  down=null
  if(points.length===2)points=[]
  points.push(locationAt(e.offsetX,e.offsetY));measure(true,false)
 })
 const target='[data-event],[data-ship]'
 document.addEventListener('pointerover',e=>{
  const el=e.target.closest(target)
  if(el&&!mobile()&&e.pointerType==='mouse'&&!el.contains(e.relatedTarget)&&!measuring)preview(el)
 })
 document.addEventListener('pointerout',e=>{
  const el=e.target.closest(target)
  if(el&&!el.contains(e.relatedTarget))hideTip()
 })
}
