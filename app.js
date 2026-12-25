const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),card=$('article'),nav=$('nav'),main=$('main')
// Keep rings continuous across the date line before repeating the world.
const coast=topojson.feature(world,world.objects.land)
for(const polygon of coast.features[0].geometry.coordinates){
 // The source stores the south pole as a separate artificial ring.
 if(polygon[1]?.[0][1]<-89)polygon.pop()
 for(const ring of polygon){
  for(let i=1;i<ring.length;i++){
   const previous=ring[i-1][0]
   ring[i][0]+=360*Math.round((previous-ring[i][0])/360)
  }
  if(Math.abs(ring[0][0]-ring.at(-1)[0])>350){
   ring.push([ring.at(-1)[0],-91],[ring[0][0],-91],ring[0])
  }
  const [left,right]=d3.extent(ring,p=>p[0])
  const shift=360*Math.round((left+right)/720)
  for(const point of new Set(ring))point[0]-=shift
 }
}
const outline=d3.geoPath()(coast)
function paintCoast(c,path,x,y,s,width){
 c.lineJoin='round'
 for(let i=-1;i<=1;i++){
  const origin=x+i*360*s
  if(origin+290*s<0||origin-290*s>c.canvas.width)continue
  c.setTransform(s,0,0,-s,origin,y)
  for(const [a,b] of [[11,'#71cbce12'],[5,'#78b7b72b'],[1.2,'#b6ba96']]){
   c.strokeStyle=b;c.lineWidth=a*width/s;c.stroke(path)
  }
  c.fillStyle='#667d73';c.fill(path,'evenodd')
 }
}
// Reuse a single world texture while dragging, including across the date line.
const atlas=document.createElement('canvas')
atlas.width=4096;atlas.height=2048
paintCoast(atlas.getContext('2d'),new Path2D(outline),2048,1024,4096/360,1.6)
let detail,detailTimer,worker,revision=0
if(window.OffscreenCanvas&&window.Worker){
 const source=`${paintCoast}
 let path,features
 onmessage=({data})=>{
  if(typeof data==='string'){path=new Path2D(data);return}
  if(Array.isArray(data)){features=data;return}
  const {x,y,s,r,width,height}=data
  const surface=new OffscreenCanvas(width,height)
  let visible=path
  if(features){
   visible=new Path2D()
   const north=(y+8)/s,south=(y-height/r-8)/s
   const west=(-x-8)/s,east=(width/r-x+8)/s
   for(const item of features){
    const [l,b,right,t]=item
    if(b>north||t<south||Math.ceil((west-right)/360)>Math.floor((east-l)/360))continue
    if(typeof item[4]==='string')item[4]=new Path2D(item[4])
    visible.addPath(item[4])
   }
  }
  paintCoast(surface.getContext('2d'),visible,x*r,y*r,s*r,r)
  const bitmap=surface.transferToImageBitmap()
  postMessage({...data,bitmap},[bitmap])
 }`
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
 worker=new Worker(url);URL.revokeObjectURL(url)
 worker.postMessage(outline)
 worker.onmessage=({data})=>{
  if(data.id!==revision){data.bitmap.close();return}
  detail?.bitmap.close();detail=data;draw()
 }
}
let fineRequested=false,fineRetry=0
function requestFineCoast(){
 if(fineRequested||Date.now()<fineRetry)return
 fineRequested=true
 const script=document.createElement('script')
 script.src='coast-detail.js'
 script.onload=()=>loadFineCoast(fineCoast)
 script.onerror=()=>{fineRequested=false;fineRetry=Date.now()+30000;script.remove()}
 document.head.append(script)
}
function loadFineCoast(paths){
 if(!worker)return
 worker.postMessage(paths)
 paths.length=0
 detail?.bitmap.close();detail=null
 scheduleDraw()
}
function drawCoast(cx,cy){
 const period=360*scale
 clearTimeout(detailTimer)
 revision++
 if(detail&&detail.s===scale){
  const dx=available/2-detail.anchor+wrap(detail.lon-lon)*scale-detail.pad
  const dy=cy-detail.y
  const width=detail.width/detail.r,height=detail.height/detail.r
  if(dx<=0&&dy<=0&&dx+width>=w&&dy+height>=h){
   ctx.drawImage(detail.bitmap,dx,dy,width,height);return
  }
 }
 for(let x=cx-period/2-Math.ceil((cx-period/2)/period)*period;x<w;x+=period){
  ctx.drawImage(atlas,x,cy-period/4,period,period/2)
 }
 // Refine close-ups off the main thread, with a margin for subsequent pans.
 if(worker&&scale>10)detailTimer=setTimeout(()=>{
  requestFineCoast()
  const pad=256,r=Math.min(devicePixelRatio,1.5)
  worker.postMessage({x:cx+pad,y:cy+pad,lon,anchor:available/2,s:scale,r,pad,
   width:Math.ceil((w+2*pad)*r),height:Math.ceil((h+2*pad)*r),id:revision})
 },140)
}
let selected=0,index=Math.max(0,fleet[0][6].findIndex(([key])=>key==='中')),lon=175,lat=15,scale,w,h,available,timer,anim,paused=false
const events=()=>mode?grouped:fleet[selected][6],place=i=>mode>=3?grouped[i][3].point:places[events()[i][0]],mobile=()=>phoneQuery.matches
const wrap=x=>((x+540)%360+360)%360-180
const layers=[...document.querySelectorAll('#panel input')]
const noise=document.createElement('canvas');noise.width=noise.height=200
const ocean=document.createElement('canvas')
let n=noise.getContext('2d')
for(let i=0;i<40000;i++){n.fillStyle='rgba(192,226,224,'+Math.random()*.055+')';n.fillRect(i%200,i/200|0,1,1)}
function resize(){
 const phone=mobile()&&tray.isConnected
 const side=phone&&sideView()
 w=side&&sheetLevel===1?tray.offsetLeft:main.clientWidth
 h=phone?(side&&sheetLevel!==0?main.clientHeight:sheetMapHeight||Math.max(120,tray.offsetTop)):$('footer').offsetTop
 available=w-(card.hidden||mobile()?0:card.offsetWidth+25)
 if(mode!==2)main.style.setProperty('--war-center',available/2+'px')
 if(mobile()){main.style.setProperty("--map-height",h+"px");main.style.setProperty("--map-width",w+"px")}
 updateGuards()
 let r=Math.min(devicePixelRatio,2)
 if(canvas.width===Math.floor(w*r)&&canvas.height===Math.floor(h*r))return
 canvas.width=w*r;canvas.height=h*r;canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(r,0,0,r,0,0)
 ocean.width=canvas.width;ocean.height=canvas.height
 const c=ocean.getContext('2d')
 c.scale(r,r)
 const bg=c.createRadialGradient(w*.42,h*.45,1,w*.42,h*.45,w*.76)
 bg.addColorStop(0,'#1b5266');bg.addColorStop(1,'#081f34')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.fillStyle=c.createPattern(noise,'repeat');c.fillRect(0,0,w,h)
}
function anchorY(){return h*.5}
function project(x,y){return [available/2+wrap(x-lon)*scale,anchorY()+(lat-y)*scale]}
function minScale(){return Math.max(h/180,w/360,0.1)}
function constrain(){
 scale=Math.max(minScale(),scale)
 const y=anchorY()
 lat=Math.max((h-y)/scale-90,Math.min(90-y/scale,lat))
}
let frame
function scheduleDraw(){
 constrain()
 if(!frame)frame=requestAnimationFrame(draw)
}
function draw(){
 cancelAnimationFrame(frame);frame=0
 constrain()
 syncZoomRail()
 let c=ctx,cy=project(lon,0)[1],cx=available/2-lon*scale
 c.drawImage(ocean,0,0,w,h)
 drawCoast(cx,cy)
 let step=scale<4?30:scale<14?15:scale<35?5:2
 c.font='10px Georgia';c.fillStyle='#d1e3db88';c.strokeStyle='#cce6df23';c.lineWidth=.7;c.beginPath()
 if(layers[2].checked){
 for(let i=-180;i<180;i+=step){let x=project(i,0)[0];c.moveTo(x,0);c.lineTo(x,h);c.fillText(Math.abs(i)+'°'+(i<0?'W':'E'),x+4,15)}
 for(let i=-90;i<=90;i+=step){let y=cy-i*scale;c.moveTo(0,y);c.lineTo(w,y);c.fillText(Math.abs(i)+'°'+(i<0?'S':'N'),5,y-4)}c.stroke()}
 if(layers[0].checked&&mode<3&&mode!==1&&!(mode===2&&sharedOnly))drawRoutes(c)
 else routePaths=[]
 drawTools(c)
 const boxes=viewportGuards.slice(),eventNames=new Set()
 if(mode===1||mode>=3)battleMap.draw(boxes,eventNames)
 else drawFleetPins(c,boxes,eventNames)
 if(layers[2].checked)boxes.push([0,0,w,18],[0,0,31,h])
 drawNames(c,boxes,eventNames)
}
// Pin placement uses world pixels so a pan does not reshuffle nearby events.
let fleetLayout,viewportGuards=[]
function updateGuards(){
 const base=main.getBoundingClientRect()
 viewportGuards=['main>.warDate','#controls','#readout','#compass','#legend','#distance'].map(selector=>{
  const r=$(selector).getBoundingClientRect()
  return r.width&&r.height?[r.left-base.left-4,r.top-base.top-4,r.right-base.left+4,r.bottom-base.top+4]:null
 }).filter(Boolean)
}
function overlaps(a,b){
 return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
}
function safeLabel(x,y,r){
 const rect=[x-r,y-16,x+r,y+16]
 if(rect[0]<3||rect[1]<3||rect[2]>available-3||rect[3]>h-3)return false
 return !viewportGuards.some(box=>overlaps(rect,box))
}
function layoutFleet(){
 const period=360*scale
 const delta=d=>d-period*Math.round(d/period)
 const buttons=[...$('#pins').children]
 const order=buttons.map((_,i)=>i).filter(i=>i!==index)
 const priority=i=>mode===2&&focusRoute!==-1&&shipsAt(i).includes(focusRoute)?0:battleInfo[events()[i][0]]?.importance||5
 order.sort((a,b)=>priority(a)-priority(b))
 const pins=[]
 const phone=mobile()
 for(const i of [index,...order]){
  const el=buttons[i],label=el.querySelector('span')
  const [lng,latitude,name]=place(i)
  const faded=phone&&mode===2&&focusRoute!==-1&&!shipsAt(i).includes(focusRoute)
  el.classList.toggle('muted',faded)
  const r=i===index?30:el.dataset.rank?battleSizes[el.dataset.rank]/2+2:17
  const target=lng*scale,originalY=-latitude*scale
  let x=target,y=originalY
  function crowded(){
   return pins.some(p=>{
    const gap=Math.max(phone?44:0,r+p.r+4)
    return Math.abs(p.y-y)<gap&&delta(p.x-x)**2+(p.y-y)**2<gap*gap
   })
  }
  // Limit leader lengths at overview scale. Zooming reveals co-located events.
  let attempt=0
  while(crowded()&&attempt<(scale<12?8:40)){
   const radius=(phone?46:40)*(1+Math.floor(attempt/8))
   const angle=attempt*Math.PI/4
   x=target+Math.cos(angle)*radius;y=originalY+Math.sin(angle)*radius
   attempt++
  }
  el.hidden=crowded()||(phone&&scale<12&&attempt>0&&pins.some(p=>Math.abs(p.y-originalY)<24&&Math.abs(delta(p.x-target))<24))
  if(el.hidden)continue
  pins.push({i,el,label,name,lng,latitude,faded,x,y,r,dx:x-target,dy:y-originalY})
 }
 const reserved=pins.map(p=>[p.x,p.y,p.r,p.r])
 for(const p of pins){
  const active=p.i===index
  if(!layers[1].checked||p.faded&&!active){p.label.hidden=true;continue}
  const half=Math.ceil(p.name.length*(active?16:13)/2)+11
  const v=p.r+19,u=half+p.r+6
  const choices=[[0,v],[0,-v],[u,0],[-u,0],[half,-v],[-half,-v],[half,v],[-half,v]]
  const free=choices.filter(([dx,dy])=>!reserved.some(([x,y,w,h])=>
   Math.abs(p.y+dy-y)<h+18&&Math.abs(delta(p.x+dx-x))<w+half+3))
  if(!free.length&&!active){p.label.hidden=true;continue}
  p.half=half
  p.choices=active?(free.length?free:choices):free.slice(0,1)
  const [a,b]=p.choices[0]
  reserved.push([p.x+a,p.y+b,half,16])
 }
 return pins
}
function drawFleetPins(c,boxes,eventNames){
 const key=[scale,mobile(),focusRoute,layers[1].checked,index].join('/')
 if(fleetLayout?.key!==key)fleetLayout={key,pins:layoutFleet()}
 let activeLabel
 for(const p of fleetLayout.pins){
  const [px,py]=project(p.lng,p.latitude)
  const x=px+p.dx,y=py+p.dy
  const outside=x< -p.r||x>available+p.r||y< -p.r||y>h+p.r
  if(outside!==p.outside){p.el.hidden=outside;p.outside=outside}
  if(outside)continue
  if(p.dx||p.dy){
   c.strokeStyle='#fae9c3';c.lineWidth=1;c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.stroke()
  }
  p.el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
  boxes.push([x-p.r,y-p.r,x+p.r,y+p.r])
  if(!p.choices)continue
  const pos=x>=0&&x<=available&&y>=0&&y<=h&&p.choices.find(([a,b])=>safeLabel(x+a,y+b,p.half))
  if(!pos){p.label.hidden=true;continue}
  const [a,b]=pos
  const box=[x+a-p.half,y+b-16,x+a+p.half,y+b+16]
  if(activeLabel&&overlaps(box,activeLabel)){p.label.hidden=true;continue}
  if(p.i===index)activeLabel=box
  if(p.pos!==pos){
   p.label.style.cssText='transform:translate(-50%,-50%);left:calc(50% + '+a+'px);top:calc(50% + '+b+'px)'
   p.pos=pos
  }
  p.label.hidden=false
  eventNames.add(p.name)
  boxes.push(box)
 }
}
let lastFlight=-Infinity,destination
function interruptFlight(){
 cancelAnimationFrame(anim)
 destination=null
}
function move(x,y,s,smooth=true){
 cancelPan()
 interruptFlight()
 s=Math.max(minScale(),s)
 destination={x,y,s}
 const start=performance.now(),a=lon,b=lat,d=scale||s,dx=wrap(x-a)
 const distance=Math.hypot(dx,y-b)
 const spans=distance*d/Math.max(1,Math.min(h,available))
 const rapid=start-lastFlight<240
 lastFlight=smooth?start:-Infinity
 const duration=!smooth||reduceMotion.matches||distance<.001&&Math.abs(d-s)<.01?0:
  rapid?240:Math.min(820,280+spans*180+Math.abs(Math.log(s/d))*60)
 // Keep nearby pans at the current zoom and take the short route over the date line.
 const overview=rapid||spans<.6?Math.min(d,s):Math.max(minScale(),Math.min(d,s)/(1+(spans-.6)*.52))
 const dip=Math.max(0,Math.log(Math.min(d,s)/overview))
 function tick(t){
  const k=duration?d3.easeCubicInOut(Math.min(1,Math.max(0,(t-start)/duration))):1
  lon=wrap(a+dx*k);lat=b+(y-b)*k
  scale=k===1?s:d*Math.exp(Math.log(s/d)*k-4*k*(1-k)*dip)
  draw()
  if(k<1)anim=requestAnimationFrame(tick)
  else destination=null
 }
 tick(start)
}
function fit(smooth=true){
 if(!events().length)return
 resize()
 let points=events().map((_,i)=>place(i)).filter((_,i)=>mode!==4||warMap.visible(i))
 if(mode===1&&(!yearStart||battleMap.filter()==='major')&&battleMap.filter()!=='all'){
  const major=points.filter((_,i)=>battleMap.rank(i)===1)
  if(major.length)points=major
 }
 if(!mode)events().forEach(([key],i)=>{
  if(i)points.push(...legs(events()[i-1][0],key).slice(1,-1))
 })
 // Cut the longitude circle at its largest empty gap, including date-line crossings.
 const xs=points.map(p=>p[0]).sort((a,b)=>a-b)
 let l=xs[0],r=xs.at(-1)
 for(let i=1;i<xs.length;i++){
  if(xs[i]-xs[i-1]>360-(r-l)){l=xs[i];r=xs[i-1]+360}
 }
 const [b,t]=d3.extent(points,p=>p[1])
 const pad=(mode===1||mode>=3)&&mobile()?50:0
 const inset=mode===3&&!mobile()?Math.min(90,available*.16):0
 const zoomLevel=Math.max(1,Math.min((available-95-pad-inset)/(r-l||1),(h-85-inset)/(t-b||1),11))
 move((l+r)/2+(pad-inset)/(2*zoomLevel),(t+b)/2,zoomLevel,smooth)
}
function home(){
 resize();move(171,15,Math.min(available/137,h/91),false)
}
// Preserve native disclosure state independently for career and comparison.
const openGroups=new Map()
function shipRow(i){
 const [name,en,number]=fleet[i],type=catalog[i].type
 const label=`<span><b>${name}</b>${number?' <span class="pennant">'+number+'</span>':''}<small>${en}</small></span>`
 if(mode===2){
  const on=team.has(i)
  return `<button data-ship="${i}" style="--ship:${colors[i]}" aria-pressed="${on}" onclick="toggleShip(${i})" ${on&&team.size===1?'disabled':''}>${label}<i>${on?'✓':'＋'}</i></button>`
 }
 return `<button data-ship="${i}" class="${selected===i?'active':''}" onclick="choose(${i})">${label}<svg viewBox="0 0 300 90" aria-hidden="true"><title>${type}舰影示意</title><use href="#hull${hullTypes.indexOf(type)}"></use></svg></button>`
}
function details(profile=false){
 profileOpen=profile
 const currentPhoto=card.querySelector('figure.ship-photo')
 let [name,en,id,type,years,info,log]=fleet[selected],[key,date,story]=log[index],p=place(index)
 let others=fleet.map((f,i)=>i!==selected&&f[6].some(row=>row[0]===key)?`<button onclick="choose(${i},'${key}')">${f[0]}</button>`:'').join('')
 card.hidden=false
 card.innerHTML=`<section><button onclick="details(${!profile})">${profile?'‹ 返回事件':'‹ '+name+'档案'}</button><div></div>${archiveLink(selected)}<b>${profile?catalog[selected].type:p[3]}</b><button title="关闭详情" onclick="closeCard()">×</button></section><figure></figure><div class="content"><h2>${profile?name:p[2]}</h2><em>${profile?en+'　'+id:date+'　 ·　'+Math.abs(p[1])+'°'+(p[1]<0?'S':'N')+'　'+Math.abs(p[0])+'°'+(p[0]<0?'W':'E')}</em>
 ${profile?`<h3>${type} · ${years}</h3><p>${info}</p><h3>生涯事件</h3><div class="chips">${log.map((_,i)=>'<button onclick="go('+i+')">'+place(i)[2]+'</button>').join('')}</div>`:`
 ${battleInfo[key]?.background?'<h3>战役背景</h3><p>'+battleInfo[key].background+'</p>':''}
 <h3>${name} · ${p[3]==='战役'?'作战表现':'生涯记录'}</h3><p>${story}</p>
 ${others?'<h3>相关军舰</h3><div class="chips">'+others+'</div>':''}`}</div>`
 card.scrollTop=0
 const slot=card.querySelector('figure')
 if(currentPhoto?.dataset.shipId===String(selected))slot.replaceWith(currentPhoto)
 else showShipPhoto(slot,selected)
}
function render(profile=false){
 hideTip()
 if(mode)modeDetails()
 else{rememberShip();details(profile)}
 list()
 $('#play').hidden=!!mode&&mode!==4
 if(!mode)mapDate.career()
 if(mode===1||mode===3)mapDate.selection()
 if(mode===4)warMap.update()
 else{
  $('footer small').textContent=['生涯时间轴','按日期排列','共同战役显示舰数','按沉没日期排列'][mode]
  $('#ship').textContent=[
   fleet[selected][0]+' '+fleet[selected][2],
   yearStart?yearLabel():'战役时间轴',
   (sharedOnly?'共同':'对比')+' · '+team.size+' 艘',
   '沉舰 · '+grouped.length+' 艘'
  ][mode]
 }
 for(const id of ['#prev','#count','#next'])$(id).disabled=!events().length
 $('#count').textContent=(events().length?index+1:0)+' / '+events().length
 $('#count').setAttribute('aria-label',!events().length?'暂无记录':'查看完整时间轴，当前第 '+(index+1)+' 项，共 '+events().length+' 项')
 fleetLayout=null
 if(mode===1||mode>=3)battleMap.render()
 else $('#pins').innerHTML=events().map((e,i)=>{
 let p=place(i),kind=p[3]==='战役'?0:['沉没','退役','拆解'].includes(p[3])?2:1
 const level=!mode&&battleInfo[e[0]]?.importance
 const attrs=level?' data-rank="'+level+'"':''
 const style=level?'--size:'+battleDiameter(level,i===index)+'px':pinStyle(i)
 return `<button data-event="${i}"${attrs} aria-label="${e[1]} ${p[2]}" style="${style}" class="pin ${['','port','end'][kind]} ${i===index?'sel':''}" onclick="go(${i})">${level?battleIcon(level,i===index):['⚔︎','⚓︎','◆'][kind]}${badge(i)}<span>${p[2]}</span></button>`}).join('')
 nav.innerHTML=events().map(([key,date],i)=>{
  const name=place(i)[2],loss=mode===4&&grouped[i][3].loss
  const label=loss?'◆ '+loss.name:mode===3?name:battleInfo[key]?.shortName||name
  const stamp=mode===4?date.slice(5):date.slice(0,7)
  return `<button title="${name}" aria-label="${date} ${name}" data-event="${i}" class="${i<=index?'done':''} ${i===index?'now':''}" onclick="go(${i})">${stamp}<i></i>${label}</button>`
 }).join('')
 if(events().length)nav.scrollLeft=nav.children[index].offsetLeft-nav.offsetLeft-nav.clientWidth/2+44
 syncPhone();resize()
}
function choose(i,key){
 if(mobile()&&!sheetLevel)snap(1,false)
 if(mode>=3)$('#query').value=''
 stop();setMode(0);selected=i;index=key?events().findIndex(e=>e[0]===key):0
 $('aside').classList.remove('open');render(!key);if(key)center();else fit()
}
function center(){if(!events().length)return;let [x,y]=place(index);move(x,y,Math.max(destination?.s??scale,Math.min(available/88,11),mode===1?battleMap.focusScale():0))}
function go(i){warMap.pause();if(!events().length)return;stopYears();stop();if((mode===1||mode>=3)&&mobile()&&!sheetLevel)snap(1,false);index=(i+events().length)%events().length;render();center()}
function closeCard(){warMap.pause();if(mobile())return snap(0);stop();if(!mode)mapDate.career();card.hidden=true;resize();draw()}
$('#prev').onclick=()=>go(index-1)
$('#next').onclick=()=>go(index+1)
$('#query').oninput=()=>mode===3?wreckMap.refresh():list()
$('#menu').onclick=()=>$('aside').classList.toggle('open')
$('#layers').onclick=()=>$('#panel').hidden=!$('#panel').hidden
$('#help').onclick=()=>$('dialog').showModal()
$('#panel').onchange=draw
document.addEventListener('click',e=>{if(!e.target.closest('#layers,#panel'))$('#panel').hidden=true})
function zoom(f,x=available/2,y=project(lon,lat)[1]){
 if(mode===4)warMap.free()
 cancelPan()
 interruptFlight()
 let s=Math.max(minScale(),Math.min(480,scale*f))
 lon=wrap(lon+(x-available/2)*(1/scale-1/s));lat-=(y-anchorY())*(1/scale-1/s);scale=s;scheduleDraw()
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)}
let touches=new Map()
canvas.onpointerdown=e=>{if(mobile())return;interruptFlight();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)}
canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
canvas.onpointermove=e=>{
 let old=touches.get(e.pointerId);if(!old)return
 if(mode===4)warMap.free()
 interruptFlight()
 let other=[...touches.values()].find(p=>p!==old)
 if(other){let dist=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);zoom(dist(e)/Math.max(1,dist(old)),(other.offsetX+e.offsetX)/2,(other.offsetY+e.offsetY)/2)}
 else{lon=wrap(lon-(e.clientX-old.clientX)/scale);lat+=(e.clientY-old.clientY)/scale;scheduleDraw()}
 touches.set(e.pointerId,e)
}
;[...$('#controls').children].forEach((b,i)=>b.onclick=[()=>zoom(1.4),()=>zoom(1/1.4),center,()=>{if(mobile()||mode===4)freeView();fit()}][i])
window.onresize=()=>{if(mobile()!==tray.isConnected)phoneLayout();resize();draw();alignTime()}
function openMapLink(){
 const link=location.hash.slice(1)
 const legacy=/^ship-([0-9]+)$/.exec(link)
 if(legacy&&fleet[Number(legacy[1])])return choose(Number(legacy[1]))
 const target=/^vessel-([a-z0-9-]+)(?:\/(.+))?$/.exec(link)
 const id=target?catalog.findIndex(s=>s.id===target[1]):link.startsWith('cv6-')?catalog.findIndex(s=>s.id==='enterprise'):-1
 if(id<0)return
 const code=target?target[2]:link.slice(4)
 const event=fleet[id][6].find(([key])=>encodeURIComponent(key)===code)
 choose(id,event?.[0])
}
startAtlas()
