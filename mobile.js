const phoneQuery=matchMedia('(max-width:740px), (pointer:coarse) and (orientation:landscape) and (max-height:550px) and (max-width:1100px)')
const tray=document.createElement('div')
tray.id='tray'
tray.innerHTML=`<button id="grip" aria-label="拖动或点按切换详情高度"></button><div id="routes"></div>`
let foot
let sheetLevel=1,focusRoute=-1,routePaths=[],dragSheet=null
const routeCtx=document.createElement('canvas').getContext('2d')
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let sheetFrame=0,sheetMapHeight=0
function resetSheetMotion(){
 cancelAnimationFrame(sheetFrame)
 sheetFrame=sheetMapHeight=0
 tray.classList.remove('moving')
 for(const key of ['height','width','--reveal'])tray.style.removeProperty(key)
 for(const key of ['--map-shift','--rail-height','--rail-width','--rail-alpha'])main.style.removeProperty(key)
}
function sheetMetrics(){
 const full=main.clientHeight,side=sideView()
 const half=innerHeight<=700&&innerWidth<=740?full*.5:Math.min(full*.47,455)
 return {full,side,half,span:main.clientWidth,minimum:70+parseFloat(getComputedStyle(tray).paddingBottom)}
}
function showSheet(height,reveal,width){
 tray.style.height=height+'px'
 tray.style.setProperty('--reveal',Math.min(1,Math.max(0,reveal)))
 if(width)tray.style.width=width+'px'
}
function startSheetMotion(metrics){
 cancelAnimationFrame(sheetFrame)
 sheetFrame=0
 tray.classList.add('moving')
 if(!metrics.side)sheetMapHeight=h
 alignTime()
}
function positionSheet(height,metrics,reveal,width){
 const {full,half,side}=metrics
 if(!side&&full-height>sheetMapHeight+1){
  // Grow only to the next stop so opening the photo never changes the map zoom.
  sheetMapHeight=Math.ceil(full-(height>=half?half:metrics.minimum))
  resize();draw()
 }
 showSheet(height,reveal??(height-half)/(full-half),width)
 // Track the visible map, even when the backing canvas keeps its cached height.
 const room=full-height
 let space=room
 if(side){
  // Clear the drawer horizontally before extending the rail to full height.
  const turn=(full-metrics.minimum)*.6
  const shift=Math.min(1,Math.max(0,(height-metrics.minimum)/Math.max(1,full-metrics.minimum-turn)))
  const right=metrics.span-width*shift
  main.style.setProperty('--rail-width',right+'px')
  const railHeight=room>=turn?room:full-(full-turn)*room/turn
  space=Math.min(right,railHeight)
  main.style.setProperty('--rail-height',railHeight+'px')
 }else{
  main.style.setProperty('--map-shift',(Math.max(120,room)-sheetMapHeight)/2+'px')
  main.style.setProperty('--rail-height',room+'px')
 }
 main.style.setProperty('--rail-alpha',Math.min(1,Math.max(0,(space-148)/32)))
}
function snap(level,paint=true){
 const from=tray.getBoundingClientRect()
 const before=Number(getComputedStyle(tray).getPropertyValue('--reveal'))
 const animate=tray.hasAttribute('data-level')&&!reduceMotion.matches
 resetSheetMotion()
 sheetLevel=level
 tray.dataset.level=level
 tray.querySelector('#grip').setAttribute('aria-label',['展开事件详情','全屏查看详情','返回半屏地图'][level])
 if(level!==2)card.scrollTop=0
 const to=tray.getBoundingClientRect()
 const reveal=level===2?1:0
 if(!animate||(from.height===to.height&&from.width===to.width&&before===reveal)){
  if(paint){resize();draw();alignTime()}
  return
 }
 const metrics=sheetMetrics()
 startSheetMotion(metrics)
 const start=performance.now()
 const duration=Math.min(310,170+Math.max(Math.abs(to.height-from.height),Math.abs(to.width-from.width))*.32)
 function settle(time){
  const t=Math.min(1,Math.max(0,(time-start)/duration))
  if(t===1){
   resetSheetMotion()
   resize();draw();alignTime()
   return
  }
  const mix=(a,b)=>a+(b-a)*(1-(1-t)**3)
  positionSheet(mix(from.height,to.height),metrics,mix(before,reveal),metrics.side?mix(from.width,to.width):0)
  sheetFrame=requestAnimationFrame(settle)
 }
 settle(start)
}
function alignTime(){
 const item=nav.children[index]
 if(item&&mobile())nav.scrollLeft=item.offsetLeft+(item.offsetWidth-nav.clientWidth)/2
}
function syncPhone(){
 if(!mobile())return
 if(!team.has(focusRoute)||mode!==2)focusRoute=-1
 const row=$('#routes')
 row.hidden=mode!==2
 row.innerHTML=mode!==2?'':`<button id="addShip" onclick="openTeam()">＋ 添加</button>`+[...team].map(id=>`
  <span style="--ink:${colors[id]}"><button data-route="${id}" aria-pressed="${focusRoute===id}" onclick="highlightRoute(${id})">${fleet[id][0]}</button>${team.size>1?`<button aria-label="移除${fleet[id][0]}" onclick="toggleShip(${id})">×</button>`:''}</span>`).join('')
 playbackUI()
 if(!mode){
  const [name,,code]=fleet[selected]
  $('#ship').textContent=name
  if(code){
   const number=document.createElement('span')
   number.textContent=code
   $('#ship').append(number)
  }
 }
 $('#ship').title='展开或收起详情'
 $('#ship').onclick=()=>snap(sheetLevel?0:1)
 alignTime()
}
function highlightRoute(id){
 focusRoute=focusRoute===id?-1:id
 for(const b of tray.querySelectorAll('[data-route]')){
  b.setAttribute('aria-pressed',Number(b.dataset.route)===focusRoute)
  if(Number(b.dataset.route)===focusRoute)b.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 draw()
}
function phoneLayout(){
 resetSheetMotion()
 endSlide()
 tray.removeAttribute('data-level')
 $('aside').classList.remove('open')
 if(mobile()){
  if(!$('#speed')){
   $('#ship').insertAdjacentHTML('afterend','<button id="speed" aria-label="播放速度" onclick="changeSpeed()">1×</button><button id="follow" onclick="toggleFollow()">跟随</button>')
   $('aside section').insertAdjacentHTML('beforeend','<button id="finishTeam" onclick="closeTeam()">完成</button>')
  }
  main.append(tray)
  tray.append(foot,card)
  $('aside section').append($('#help'))
  if(card.hidden){card.hidden=false;sheetLevel=1}
  snap(sheetLevel,false)
  syncPhone()
 }else if(tray.isConnected){
  $('#speed').remove();$('#follow').remove();$('#finishTeam').remove()
  main.append(card,foot)
  tray.remove()
  $('header').append($('#help'))
  if(!mode)$('#ship').textContent=fleet[selected][0]+' '+fleet[selected][2]
  if(card.querySelector('figure img'))card.querySelector('figure').outerHTML=scene(selected)
  $('#ship').onclick=null;$('#ship').removeAttribute('title')
  focusRoute=-1;clearMapInput()
 }
}
// The phone rail and pinch gestures share one logarithmic zoom scale.
let zoomRange
function setupZoomRail(){
 const controls=$('#controls')
 const [plus,minus,locate,fitAll,ruler]=controls.children
 const rail=document.createElement('div')
 rail.id='zoomRail'
 rail.innerHTML='<input type="range" aria-label="地图缩放" aria-orientation="vertical" min="0" max="1000" step="1">'
 zoomRange=rail.firstElementChild
 zoomRange.onpointerdown=()=>{cancelPan();interruptFlight()}
 zoomRange.oninput=()=>{
  freeView()
  const min=minScale()
  zoom(min*(480/min)**(zoomRange.valueAsNumber/1000)/scale)
 }
 const tools=document.createElement('div')
 tools.id='phoneTools'
 const toggle=$('#layers')
 const original=toggle.innerHTML
 const layout=()=>{
  if(mobile()){
   controls.prepend(rail)
   plus.hidden=minus.hidden=true
   tools.append(fitAll,ruler)
   for(const button of [fitAll,ruler])button.setAttribute('aria-label',button.title)
   $('#panel').prepend(tools)
   toggle.textContent='工具'
   toggle.title='地图工具与图层'
  }else{
   rail.remove()
   tools.remove()
   plus.hidden=minus.hidden=false
   controls.append(fitAll,ruler)
   for(const button of [fitAll,ruler])button.removeAttribute('aria-label')
   toggle.innerHTML=original
   toggle.removeAttribute('title')
  }
 }
 locate.setAttribute('aria-label',locate.title)
 tools.addEventListener('click',e=>{
  if(!e.target.closest('button'))return
  $('#panel').hidden=true
  if(sheetLevel===2){
   snap(1)
   if(e.target===fitAll){
    e.stopPropagation()
    const refit=()=>{
     if(sheetFrame)requestAnimationFrame(refit)
     else if(mobile()&&sheetLevel===1){freeView();fit()}
    }
    refit()
   }
  }
 },true)
 layout()
 phoneQuery.addEventListener('change',layout)
}
function syncZoomRail(){
 if(!mobile()||!zoomRange)return
 const min=minScale()
 const value=Math.round(1000*Math.log(scale/min)/Math.log(480/min))
 if(zoomRange.dataset.step===String(value))return
 zoomRange.dataset.step=value
 zoomRange.value=value
 zoomRange.style.setProperty('--fill',value/10+'%')
 zoomRange.setAttribute('aria-valuetext','最小比例的 '+(scale/min).toFixed(1)+' 倍')
}
function initMobile(){
 setupZoomRail()
 foot=$('footer')
 setupDirectorySwipe()
 setupTimeline()
 setupMap()
 setupSheet()
 phoneLayout()
 phoneQuery.addEventListener('change',()=>{phoneLayout();resize();draw()})

 // Ignore a compatibility click from the swipe, but never the next tap.
 document.addEventListener('pointerdown',()=>{directorySwiped=false},true)
 document.addEventListener('click',e=>{
  if(!mobile())return
  if(directorySwiped&&e.detail&&e.target.closest('main,aside')){
   directorySwiped=false
   e.stopPropagation()
   return
  }
  if(!e.target.closest('aside,#menu'))closeTeam()
 },true)
 $('#panel').addEventListener('change',()=>{if(mobile()&&!layers[0].checked&&focusRoute!==-1)highlightRoute(focusRoute)})
}
function sideView(){return mobile()&&innerWidth>innerHeight&&innerHeight<=550}
function openTeam(){
 $('#query').value='';list()
 $('aside').classList.add('open')
}
function closeTeam(){$('aside').classList.remove('open')}

function slideDirectory(dx){
 if(reduceMotion.matches)return
 const panel=$('aside')
 const width=panel.offsetWidth
 const x=Math.max(-width,Math.min(0,dx-(panel.classList.contains('open')?0:width)))
 panel.classList.add('sliding')
 panel.style.transform='translate3d('+x+'px,0,0)'
 main.style.setProperty('--shade',1+x/width)
}
function endSlide(){
 const panel=$('aside')
 panel.classList.remove('sliding')
 panel.style.removeProperty('transform')
 main.style.removeProperty('--shade')
}
function setupDirectorySwipe(){
 const panel=$('aside')
 let start
 panel.addEventListener('pointerdown',e=>{
  if(start)endSlide()
  start=!e.target.closest('input[type=range]')&&mobile()&&panel.classList.contains('open')&&e.pointerType==='touch'&&e.isPrimary
   ?{id:e.pointerId,x:e.clientX,y:e.clientY}:null
 })
 panel.addEventListener('pointermove',e=>{
  if(!start||e.pointerId!==start.id)return
  const dx=start.x-e.clientX,dy=Math.abs(e.clientY-start.y)
  // Leave vertical scrolling and rightward gestures to the browser.
  if(Math.hypot(dx,dy)<7&&!start.drag)return
  if(!start.drag&&dx<=dy*1.5){start=null;return}
  start.drag=true
  slideDirectory(-dx)
 })
 panel.addEventListener('pointercancel',()=>{start=null;endSlide()})
 panel.addEventListener('pointerup',e=>{
  if(!start||e.pointerId!==start.id)return
  const dx=start.x-e.clientX,dy=Math.abs(e.clientY-start.y)
  if(start.drag)directorySwiped=true
  start=null
  endSlide()
  if(dx>=32&&dx>dy*1.5){
   directorySwiped=true
   closeTeam()
  }
 })
}

function dragPanel(d,y,time){
 d.v=(y-d.prev)/Math.max(1,time-d.time)
 d.time=time;d.prev=y
 if(sideView())return
 if(!d.metrics){
  d.metrics=sheetMetrics()
  startSheetMotion(d.metrics)
 }
 positionSheet(Math.max(d.metrics.minimum,Math.min(d.metrics.full,d.height+d.y-y)),d.metrics)
}
function releasePanel(d,time){
 const dy=d.y-d.prev
 const step=Math.abs(dy)>main.clientHeight*.55?2:
  Math.abs(dy)>42||Math.abs(d.v)>.42&&time-d.time<100?1:0
 snap(Math.max(0,Math.min(2,sheetLevel+Math.sign(dy)*step)))
}
function setupSheet(){
 const grip=tray.querySelector('#grip')
 grip.onclick=()=>snap(sheetLevel===2?1:sheetLevel+1)
 // The header is draggable. Full-page text keeps native scrolling until it reaches the top.
 tray.addEventListener('touchstart',e=>{
  if(dragSheet?.drag)snap(sheetLevel)
  dragSheet=null
  if(e.touches.length!==1||e.target.closest('#routes,nav'))return
  const y=e.touches[0].clientY
  dragSheet={x:e.touches[0].clientX,y,prev:y,time:e.timeStamp,height:tray.offsetHeight,
   body:!!e.target.closest('article .content,figure'),drag:false,v:0}
 },{passive:true})
 tray.addEventListener('touchmove',e=>{
  const d=dragSheet
  if(!d)return
  if(e.touches.length!==1){dragSheet=null;snap(sheetLevel);return}
  const y=e.touches[0].clientY,dy=y-d.y
  if(!d.drag){
   if(Math.abs(dy)<7)return
   if(Math.abs(e.touches[0].clientX-d.x)>Math.abs(dy)||
     (d.body&&sheetLevel===2&&(card.scrollTop>1||dy<0))){dragSheet=null;return}
   d.drag=true
  }
  if(e.cancelable)e.preventDefault()
  dragPanel(d,y,e.timeStamp)
 },{passive:false})
 tray.addEventListener('touchend',e=>{
  const d=dragSheet
  dragSheet=null
  if(!d?.drag)return
  if(e.cancelable)e.preventDefault()
  releasePanel(d,e.timeStamp)
 },{passive:false})
 tray.addEventListener('touchcancel',()=>{if(dragSheet)snap(sheetLevel);dragSheet=null})
}

function setupTimeline(){
 let drag,suppressClick=false
 // Short touch swipes can also synthesize a click on the newly centered item.
 nav.addEventListener('click',e=>{
  if(mobile()&&suppressClick&&e.detail){
   e.preventDefault()
   e.stopPropagation()
   suppressClick=false
  }
 },true)
 nav.addEventListener('pointerdown',e=>{
  if(!mobile()||!e.isPrimary)return
  suppressClick=false
  // Stop the previous snap immediately if the user swipes again.
  nav.scrollTo({left:nav.scrollLeft,behavior:'instant'})
  drag={x:e.clientX,y:e.clientY,prev:e.clientY,height:tray.offsetHeight,
   left:nav.scrollLeft,time:e.timeStamp,axis:null}
 })
 nav.addEventListener('pointermove',e=>{
  if(!drag||!e.isPrimary)return
  const dx=drag.x-e.clientX
  if(!drag.axis){
   const dy=drag.y-e.clientY
   if(Math.max(Math.abs(dx),Math.abs(dy))<7)return
   // Lock once, favoring the drawer when a vertical swipe drifts sideways.
   drag.axis=Math.abs(dx)>Math.abs(dy)*1.15?'x':'y'
   nav.setPointerCapture(e.pointerId)
  }
  if(drag.axis==='y')return dragPanel(drag,e.clientY,e.timeStamp)
  nav.scrollLeft=drag.left+dx*1.2
 })
 nav.addEventListener('pointerup',e=>{
  if(!drag||!e.isPrimary)return
  const finished=drag
  const {axis,x,time,left}=finished
  drag=null
  if(axis==='y'){
   suppressClick=true
   releasePanel(finished,e.timeStamp)
   return
  }
  if(!axis){
   const item=e.target.closest('[data-event]')
   if(e.pointerType==='touch'&&item){
    suppressClick=true
    go(Number(item.dataset.event))
   }
   return
  }
  suppressClick=true
  const dx=x-e.clientX
  nav.scrollLeft=left+dx*1.2
  const released=nav.scrollLeft
  const center=released+nav.clientWidth/2
  let target=d3.leastIndex([...nav.children],b=>Math.abs(b.offsetLeft+b.offsetWidth/2-center))
  // A short flick steps once. A long drag still lands on the nearest event.
  const threshold=e.timeStamp-time<180?12:20
  if(target===index&&Math.abs(dx)>=threshold){
   target=Math.max(0,Math.min(nav.children.length-1,index+Math.sign(dx)))
  }
  if(target!==index)go(target)
  else alignTime()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const destination=nav.scrollLeft
   nav.scrollLeft=released
   nav.scrollTo({left:destination,behavior:'smooth'})
  }
 })
 nav.onpointercancel=()=>{
  if(drag?.axis==='y')snap(sheetLevel)
  else alignTime()
  drag=null
 }
}

let fingers=new Map(),gesture,panFrame,lastTap,directorySwiped=false
function cancelPan(){cancelAnimationFrame(panFrame);panFrame=null}
function clearMapInput(){if(gesture?.edge)endSlide();cancelPan();clearTimeout(lastTap?.action);gesture=null;lastTap=null;fingers.clear()}
function momentum(vx,vy){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 let prev=performance.now()
 function tick(t){
  const dt=Math.min(34,t-prev);prev=t
  lon=wrap(lon-vx*dt/scale);lat+=vy*dt/scale
  draw()
  const decay=Math.exp(-dt/165)
  vx*=decay;vy*=decay
  if(Math.hypot(vx,vy)>.025)panFrame=requestAnimationFrame(tick)
 }
 panFrame=requestAnimationFrame(tick)
}
// Use actual scale samples so alternating pointer events share one velocity.
function pinchMomentum(g,now){
 const samples=g.pinch
 if(!samples||samples.length<2||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const end=samples.at(-1),age=now-end.time
 if(age>=100)return
 const first=samples[0]
 const rate=Math.log(end.scale/first.scale)/Math.max(24,end.time-first.time)
 const speed=Math.max(-.0026,Math.min(.0026,rate))*(1-age/100)
 if(Math.abs(speed)<.00022)return
 const start=performance.now()
 let previous=0
 function tick(t){
  const elapsed=Math.max(0,t-start)
  const delta=speed*135*(Math.exp(-previous/135)-Math.exp(-elapsed/135))
  previous=elapsed
  zoom(Math.exp(delta),end.x,end.y)
  if(elapsed<430&&scale>minScale()&&scale<480)panFrame=requestAnimationFrame(tick)
 }
 panFrame=requestAnimationFrame(tick)
}
function routeAt(x,y){
 if(mode!==2||sharedOnly||!layers[0].checked)return
 for(const width of [6,14,24]){
  routeCtx.lineWidth=width
  const hit=routePaths.find(([id,path])=>routeCtx.isPointInStroke(path,x,y))
  if(hit)return hit[0]
 }
}
function mapTap(g,x,y){
 if(measuring){
  if(points.length===2)points=[]
  points.push(locationAt(x,y));measure(true,false);return
 }
 if(g.pin!==undefined){
  clearTimeout(lastTap?.action)
  if(mode===1||mode>=3){battleMap.activate(g.pin);lastTap=null;return}
  if(!sheetLevel)snap(1,false)
  go(g.pin);lastTap=null;return
 }
 const now=performance.now()
 if(lastTap&&now-lastTap.time<320&&Math.hypot(x-lastTap.x,y-lastTap.y)<30){
  clearTimeout(lastTap.action);lastTap=null
  freeView();zoom(2,x,y);return
 }
 clearTimeout(lastTap?.action)
 const route=routeAt(x,y)
 const action=setTimeout(()=>{
  if(route!==undefined)highlightRoute(route)
  else if(focusRoute!==-1)highlightRoute(focusRoute)
  else if(sheetLevel===1)snap(0)
  lastTap=null
 },320)
 lastTap={time:now,x,y,action}
}
function setupMap(){
 // Capture the entire gesture even when a finger starts on the label of a pin.
 const local=e=>{const r=main.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 main.addEventListener('pointerdown',e=>{
  if(!mobile()||!e.target.closest('canvas,.pin')||e.button!==0)return
  cancelPan()
  const [x,y]=local(e)
  main.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,[x,y])
  if(fingers.size===1){
   const pin=e.target.closest('.pin')
   gesture={x,y,pin:pin?Number(pin.dataset.event):undefined,time:e.timeStamp,vx:0,vy:0,
    dismiss:$('aside').classList.contains('open')||!$('#panel').hidden}
   gesture.edge=e.pointerType==='touch'&&!measuring&&!gesture.dismiss&&x<=48
  }else{
   clearTimeout(lastTap?.action);lastTap=null;gesture.drag=true;gesture.multi=true
   if(gesture.edge)endSlide()
   gesture.edge=false
   gesture.pinch=fingers.size===2?[{time:e.timeStamp,scale}]:null
  }
 })
 main.addEventListener('pointermove',e=>{
  const old=fingers.get(e.pointerId),g=gesture
  if(!old||!g)return
  const [x,y]=local(e)
  if(!g.drag&&Math.hypot(x-g.x,y-g.y)<7)return
  g.drag=true
  clearTimeout(lastTap?.action);lastTap=null
  // Hold the map still only while a rightward swipe is being resolved.
  if(g.edge){
   const right=x-g.x
   if(g.sliding||right>Math.abs(y-g.y)*1.5){
    g.sliding=true
    slideDirectory(right)
    fingers.set(e.pointerId,[x,y])
    return
   }
   g.edge=false
   old[0]=g.x;old[1]=g.y
  }
  interruptFlight();freeView()
  const other=[...fingers.values()].find(p=>p!==old)
  if(other){
   const [ox,oy]=other
   const ratio=Math.hypot(x-ox,y-oy)/Math.max(1,Math.hypot(old[0]-ox,old[1]-oy))
   zoom(ratio,(old[0]+ox)/2,(old[1]+oy)/2)
   if(g.pinch){
    g.pinch.push({time:e.timeStamp,scale,x:(x+ox)/2,y:(y+oy)/2})
    while(g.pinch.length>1&&e.timeStamp-g.pinch[0].time>95)g.pinch.shift()
   }
  }else if(g.multi&&Math.hypot(x-g.remaining[0],y-g.remaining[1])>6)g.pinch=null
  const dx=(x-old[0])/(other?2:1),dy=(y-old[1])/(other?2:1)
  lon=wrap(lon-dx/scale);lat+=dy/scale
  const dt=Math.max(10,e.timeStamp-g.time)
  g.vx=.45*g.vx+.55*dx/dt;g.vy=.45*g.vy+.55*dy/dt;g.time=e.timeStamp
  fingers.set(e.pointerId,[x,y]);scheduleDraw()
 })
 main.addEventListener('pointerup',e=>{
  if(!fingers.delete(e.pointerId)||!gesture)return
  if(fingers.size){gesture.remaining=[...fingers.values()][0];return}
  const g=gesture;gesture=null
  if(g.dismiss)return
  if(g.multi){pinchMomentum(g,e.timeStamp);return}
  if(g.edge){
   endSlide()
   const [x,y]=local(e),right=x-g.x
   if(right>=32&&right>Math.abs(y-g.y)*1.5){
    clearTimeout(lastTap?.action);lastTap=null
    directorySwiped=true
    $('aside').classList.add('open')
    return
   }
  }
  if(!g.drag)mapTap(g,...local(e))
  else if(e.timeStamp-g.time<80&&Math.hypot(g.vx,g.vy)>.15)momentum(g.vx,g.vy)
 })
 main.addEventListener('lostpointercapture',e=>{if(fingers.delete(e.pointerId)&&!fingers.size){if(gesture?.edge)endSlide();gesture=null}})
 main.addEventListener('pointercancel',clearMapInput)
 main.addEventListener('click',e=>{
  if(mobile()&&e.detail&&e.target.closest('.pin'))e.stopPropagation()
 },true)
}

