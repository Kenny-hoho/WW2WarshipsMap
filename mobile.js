const phoneQuery=matchMedia('(max-width:740px)')
const tray=document.createElement('div')
tray.id='tray'
tray.innerHTML=`<button id="grip" aria-label="拖动或点按切换详情高度"></button><div id="routes"></div>`
let foot
let sheetLevel=1,focusRoute=-1,routePaths=[],dragSheet=null
const routeCtx=document.createElement('canvas').getContext('2d')
function snap(level,paint=true){
 sheetLevel=level
 tray.dataset.level=level
 tray.style.removeProperty('height')
 tray.querySelector('#grip').setAttribute('aria-label',['展开事件详情','全屏查看详情','返回半屏地图'][level])
 if(paint){resize();draw();alignTime()}
}
function alignTime(){
 const item=nav.children[index]
 if(item&&mobile())nav.scrollLeft=item.offsetLeft+(item.offsetWidth-nav.clientWidth)/2
}
function phonePhoto(){
 if(!mobile()||mode||selected!==0||!card.querySelector('figure')||!card.querySelector('em').textContent.includes('°'))return
 const photo={
  舟:['020679d','1936 年 · 企业号下水后'],
  中:['g32225','1942 年 6 月 4 日 · 中途岛海战'],
  冲:['020608','1945 年 5 月 14 日 · 冲绳战役']
 }[events()[index][0]]
 if(photo)card.querySelector('figure').innerHTML=`<a href="enterprise.html#gallery"><img alt="${photo[1]}" src="cv6/${photo[0]}.jpg"><figcaption>${photo[1]}　查看相册 ↗</figcaption></a>`
}
function syncPhone(){
 if(!mobile())return
 if(!team.has(focusRoute)||mode!==2)focusRoute=-1
 const row=$('#routes')
 row.hidden=mode!==2
 row.innerHTML=mode!==2?'':[...team].map(id=>`<button data-route="${id}" aria-pressed="${focusRoute===id}" style="--ink:${colors[id]}" onclick="highlightRoute(${id})">${fleet[id][0]}</button>`).join('')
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
 $('aside').classList.remove('open')
 if(mobile()){
  main.append(tray)
  tray.append(foot,card)
  $('aside section').append($('#help'))
  if(card.hidden){card.hidden=false;sheetLevel=0}
  snap(sheetLevel,false)
  syncPhone();phonePhoto()
 }else if(tray.isConnected){
  main.append(card,foot)
  tray.remove()
  $('header').append($('#help'))
  if(card.querySelector('figure img'))card.querySelector('figure').outerHTML=scene(selected)
  $('#ship').onclick=null;$('#ship').removeAttribute('title')
  focusRoute=-1
 }
}
function initMobile(){
 foot=$('footer')
 phoneLayout()
 phoneQuery.addEventListener('change',()=>{phoneLayout();resize();draw()})
 const grip=tray.querySelector('#grip')
 // Prevent a synthetic tap from landing on newly revealed content after snap.
 grip.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
 grip.onpointerdown=e=>{
  if(!e.isPrimary)return
  grip.setPointerCapture(e.pointerId)
  dragSheet={y:e.clientY,height:tray.offsetHeight}
 }
 grip.onpointermove=e=>{
  if(!dragSheet||!e.isPrimary)return
  tray.style.height=Math.min(main.clientHeight,Math.max(66,dragSheet.height+dragSheet.y-e.clientY))+'px'
 }
 grip.onpointerup=e=>{
  if(!dragSheet||!e.isPrimary)return
  const delta=dragSheet.y-e.clientY
  dragSheet=null
  const next=Math.abs(delta)<7?(sheetLevel===2?1:sheetLevel+1):
   Math.abs(delta)<24?sheetLevel:Math.abs(delta)>main.clientHeight*.48?(delta>0?2:0):sheetLevel+Math.sign(delta)
  snap(Math.max(0,Math.min(2,next)))
 }
 grip.onpointercancel=()=>{dragSheet=null;snap(sheetLevel)}
 grip.onclick=e=>{if(!e.detail)snap(sheetLevel===2?1:sheetLevel+1)}
 let tap
 canvas.addEventListener('pointerdown',e=>{
  tap=mobile()&&mode===2&&e.isPrimary&&!measuring&&layers[0].checked?[e.offsetX,e.offsetY]:null
 })
 canvas.addEventListener('pointermove',e=>{
  if(tap&&Math.hypot(e.offsetX-tap[0],e.offsetY-tap[1])>7)tap=null
 })
 canvas.addEventListener('pointerup',e=>{
  if(!tap)return
  tap=null
  for(const width of [6,14,24]){
   routeCtx.lineWidth=width
   const hit=routePaths.find(([id,path])=>routeCtx.isPointInStroke(path,e.offsetX,e.offsetY))
   if(hit){highlightRoute(hit[0]);return}
  }
  if(focusRoute!==-1)highlightRoute(focusRoute)
 })
 document.addEventListener('click',e=>{
  if(!mobile())return
  if(!e.target.closest('aside,#menu')||e.target.closest('#modes'))$('aside').classList.remove('open')
 },true)
 $('#panel').addEventListener('change',()=>{if(mobile()&&!layers[0].checked&&focusRoute!==-1)highlightRoute(focusRoute)})
 tray.addEventListener('click',e=>{
  if(mobile()&&e.target.closest('#play')&&sheetLevel===2)snap(1)
 })
}

