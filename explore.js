let mode=0,grouped=[],team=new Set(),hoverShip=-1
const palette=['#ffcc72','#69dbff','#a6efab','#ff8877','#caa2ff','#f9a9da','#59ead4']
const colors=catalog.map((_,i)=>palette[i]||'hsl('+Math.round(i*137.508%360)+' 85% 70%)')
function archiveLink(id){
 return '<a class="archive" href="'+catalog[id].page+'">完整档案 ↗</a>'
}
const shipsAt=i=>mode?grouped[i][2]:[selected]
const namesAt=i=>shipsAt(i).map(id=>fleet[id][0]).join('、')
function setMode(next){
 warMap.pause()
 battleMap.switchLayers(mode,next)
 if(next!==mode){stopYears();shelf='all'}
 mode=next
 syncRoute()
 document.body.dataset.mode=mode
 Array.from($('#modes').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
 $('#query').placeholder=mode===1?'战役、军舰或年份':'舰名、舷号、舰级或战役'
 $('#panel input').disabled=mode===1
 $('#legend').innerHTML=mode===2?'数字为共同参战舰数 · 各色虚线为示意航线':mode===1?'⚔︎　标记大小表示战役等级 · 数字表示附近战役数':'<i>⚓︎</i>建造 / 驻泊　<i>⚔︎</i>战役　<i>◆</i>退役 / 沉没　<span>┄┄</span> 示意航线'
 wreckMap.sync()
 warMap.sync()
}
function switchMode(next){
 if(next===mode)return
 if(mobile())snap(1,false)
 const key=events()[index]?.[0]
 $('#query').value=''
 if(!next){
  const ids=key?shipsAt(index):[selected]
  choose(ids.includes(selected)?selected:ids[0],key);return
 }
 stop()
 if(next===2&&!team.size)team=new Set([selected,0,1,3])
 setMode(next);rebuild(key)
}
function rebuild(key,show=true){
 if(mode===4)return warMap.build(show)
 if(mode===3)return wreckMap.build(key,show)
 const rows=new Map()
 for(const id of mode===1?fleet.keys():team){
  for(const [k,date] of fleet[id][6]){
   const battle=places[k][3]==='战役'
   if(mode===1&&(!battle||!withinYears(battleInfo[k].date)))continue
   const uid=battle?k:k+":"+id
   if(!rows.has(uid))rows.set(uid,[k,battle?battleInfo[k].date:date,[]])
   rows.get(uid)[2].push(id)
  }
 }
 grouped=[...rows.values()].sort((a,b)=>a[1].localeCompare(b[1]))
 if(mode===2){
  const common=grouped.filter(([k,,ids])=>battleInfo[k]&&team.size>1&&ids.length===team.size)
  commonCount=common.length
  if(!commonCount)sharedOnly=false
  if(sharedOnly)grouped=common
 }
 index=grouped.findIndex(e=>e[0]===key)
 if(index<0&&mode===1&&yearStart){
  const rank=Math.min(...grouped.map(([k])=>battleInfo[k].importance))
  index=grouped.findIndex(([k])=>battleInfo[k].importance===rank)
 }
 if(index<0)index=grouped.findIndex(e=>e[0]==='中')
 if(index<0)index=0
 if(!show)return
 render()
 if(mode===1&&!yearStart&&battleMap.filter()==='auto'&&battleMap.rank(index)>1)center()
 else fit()
}
function directory(){
 $('aside strong').textContent=['军舰名录','战役名录','选择对比军舰'][mode]
 $('aside small').textContent=mode===1?grouped.length+' 场':mode===2?team.size+' / '+fleet.length:fleet.length+' 艘'
}
function toggleShip(id){
 const key=events()[index][0]
 if(team.has(id)){
  if(team.size===1)return
  team.delete(id)
 }else team.add(id)
 rebuild(key)
}
function battleList(terms){
 const rows=grouped.map(([k,date],i)=>{
  const name=places[k][2]
  const text=eventTerms(k)+'|'+date
  return terms.every(q=>text.includes(q)||shipsAt(i).some(id=>shipTerms[id].includes(q)))?
   `<button data-event="${i}" class="${index===i?'active':''}" onclick="go(${i});$('aside').classList.remove('open')"><b>${name}</b><small>${date}　·　${shipsAt(i).length} 艘</small></button>`:''
 })
 $('#list').innerHTML=rows.join('')||'未找到匹配记录'
}
function modeDetails(){
 if(mode===4)return warMap.details()
 if(mode===3)return wreckMap.details()
 const [key,date,ids]=grouped[index],p=places[key]
 card.hidden=false
 const type=mode===2&&ids.length>1?'共同战役':p[3]
 card.innerHTML=`<section><b>${type}</b><div></div>${mode===2?'已选':'已收录'} ${ids.length} 艘<button title="关闭详情" onclick="closeCard()">×</button></section>
 <div class="content records">${describeBattle(key,date,ids)}</div>`
 card.scrollTop=0
}
function pinStyle(i){
 return mode===2?'border-color:'+colors[shipsAt(i)[0]]:''
}
function badge(i){
 return mode===2&&shipsAt(i).length>1?'<b>'+shipsAt(i).length+'</b>':''
}
let progress=0,elapsed=0,startTime=0
function segment(a,b,bend=0){
 const [x,y]=project(...a),dx=wrap(b[0]-a[0])*scale,dy=(a[1]-b[1])*scale
 const length=Math.hypot(dx,dy)||1
 const mx=-dy/length*bend,my=dx/length*bend-Math.abs(dx)*.13
 return t=>[x+dx*t+2*t*(1-t)*mx,y+dy*t+2*t*(1-t)*my,Math.atan2(dy+2*(1-2*t)*my,dx+2*(1-2*t)*mx)]
}
// Schematic waypoints only. Both rendering and playback use this same path.
function legs(a,b){
 const canal=[[-74,34],[-70,23],[-74,19],[-76,15],[-79.9,9.4],[-79.55,8.9],[-79.6,6],[-85,5],[-105,9]]
 const gibraltar=[[-6,36],[-3,36],[1,37.5],[9,38.3]]
 if(a==='卡姆登'&&b!=='普吉特')return [places[a],...canal,[-124,17],[-157,21],places[b]]
 if(b==='费城')return [places[a],[149,23],[-157,21],[-124,17],...canal.reverse(),places[b]]
 if(a==='费城'&&b==='兴南')return [places[a],...canal,[-124,17],[-157,21],[142,25],[129,33],[130,36],places[b]]
 if(a==='费城'&&b==='湾训')return [places[a],[-76,35],[-79.8,26],[-81,24],[-84,24],places[b]]
 if(a==='达沃'&&b==='孟')return [places[a],[125,4],[119,6],[116,8],[109,5],[104,1.3],[100,5],[94,7],places[b]]
 if(a==='孟'&&b==='荷港')return [places[a],[94,7],[100,5],[104,1.3],[111,9],[120,20],[135,30],[147,37],[165,47],places[b]]
 if(a==='荷港'&&b==='特泊')return [places[a],[170,48],[155,35],[148,22],places[b]]
 if(a==='昆西'&&b==='日历')return [places[a],[-12,38],...gibraltar,places[b]]
 if(a==='日历'&&b==='包厘')return [places[a],...gibraltar.slice().reverse(),[-11,40],[-11,52],[-6,55],[-12,52],[-12,39],...gibraltar,places[b]]
 if(a==='包厘'&&b==='圣迭戈')return [places[a],...gibraltar.reverse(),[-14,35],...canal.slice(1),[-115,20],places[b]]
 if(b==='塔科马'||b==='普吉特')return [places[a],...canal,[-124,20],[-126,48],[-123,48.2],places[b]]
 if(a==='普吉特')return [places[a],[-123,48.2],[-126,48],places[b]]
 if(a==='舟'&&b!=='诺福克')return [places[a],...canal,[-124,14],places[b]]
 if(a==='纽波特'&&b==='阿克拉')return [places[a],[-39,25],[-19,13],[-13,3],places[b]]
 if(a==='阿克拉')return [places[a],[-13,3],[-19,15],places[b]]
 if(a==='火炬')return [places[a],[-12,40],[-12,57],[0,61],places[b]]
 if(a==='领袖')return [places[a],[-8,61],[-48,40],places[b]]
 if(a==='拉包'&&b==='锡'||a==='拉袭'&&b==='锡兰')return [places[a],[153,-6],[151,-11],[140,-11],[110,-13],[93,-7],places[b]]
 if(a==='锡'&&b==='珊')return [places[a],[93,-7],[110,-13],[140,-11],[145,-11],places[b]]
 if(a==='沙邦')return [places[a],[94,2],[105,-9],[114,-9],places[b]]
 if(b==='退')return [places[a],[152,24],[-170,19],[-124,14],...canal.reverse(),places[b]]
 if(b==='达'&&a==='拉包')return [places[a],[153,-6],[151,-11],[142,-11],places[b]]
 if(b==='达'&&a==='威攻')return [places[a],[134.5,7.3],[126,1],[126,-7],places[b]]
 if(a==='达'&&b==='锡')return [places[a],[110,-13],[93,-7],places[b]]
 if(a==='锡'&&b==='中')return [places[a],[90,-7],[110,-13],[140,-11],[153,-12],[163,1],places[b]]
 return [places[a],places[b]]
}
const routeCache=new Map()
function course(a,b,t){
 const key=a+'|'+b
 let cached=routeCache.get(key)
 if(!cached){
  const path=legs(a,b),sizes=path.slice(1).map((p,i)=>Math.hypot(wrap(p[0]-path[i][0]),p[1]-path[i][1]))
  cached={path,sizes,total:d3.sum(sizes)}
  routeCache.set(key,cached)
 }
 const {path,sizes,total}=cached
 let distance=t*total
 for(let i=0;i<sizes.length;i++){
  if(distance<=sizes[i]||i===sizes.length-1)return {path,i,t:Math.min(1,distance/(sizes[i]||1))}
  distance-=sizes[i]
 }
}
function drawRoutes(c){
 const highlighted=mobile()&&focusRoute!==-1?focusRoute:hoverShip
 routePaths=[]
 c.save()
 let boat
 const ids=mode===2?[...team]:[selected]
 ids.forEach((id,j)=>{
  const color=mode?colors[id]:'#f2c887'
  const log=fleet[id][6]
  for(let i=1;i<log.length;i++){
   const live=!mode&&(timer||paused)&&i===index+1
   if(!live&&!inRoute(i))continue
   const leg=course(log[i-1][0],log[i][0],progress)
   for(let part=0;part<leg.path.length-1;part++){
   const point=segment(leg.path[part],leg.path[part+1],(j-(ids.length-1)/2)*(leg.path.length>2?4:21))
   const moving=live
   const dim=mode?highlighted>=0&&highlighted!==id:i>index
   const [x,y]=point(0),[endX,endY]=point(1)
   for(const offset of [-360*scale,0,360*scale]){
    if(Math.max(x,endX)+offset<-100||Math.min(x,endX)+offset>w+100)continue
    if(mobile()&&mode===2){
     const [mx,my]=point(.5),path=new Path2D()
     path.moveTo(x+offset,y)
     path.quadraticCurveTo(2*mx-(x+endX)/2+offset,2*my-(y+endY)/2,endX+offset,endY)
     routePaths.push([id,path])
    }
    c.save();c.translate(offset,0)
    function line(t,alpha,width){
     const [u,v]=point(t),[mx,my]=point(t*.5)
     c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(2*mx-(x+u)/2,2*my-(y+v)/2,u,v)
     c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke()
    }
    const current=!mode&&i===index
    c.setLineDash(mode||dim?[6,5]:[])
    line(1,dim?(mode?.2:.35):current||mode?1:.82,current||highlighted===id?3:1.8)
    c.setLineDash([])
    if(moving){
     line(part<leg.i?1:part>leg.i?0:leg.t,1,2.6)
     const [u,v,heading]=point(leg.t)
     if(part===leg.i&&u+offset>0&&u+offset<w)boat=[u+offset,v,heading]
    }
    if(Math.hypot(endX-x,endY-y)>65){
     const [u,v,heading]=point(.56)
     c.translate(u,v);c.rotate(heading);c.fillStyle=color
     c.beginPath();c.moveTo(6,0);c.lineTo(-5,4);c.lineTo(-3,0);c.lineTo(-5,-4);c.fill()
    }
    c.restore()
   }
   }
  }
 })
 if(boat){
  c.translate(boat[0],boat[1]);c.rotate(boat[2]);c.fillStyle='#fff2b9';c.strokeStyle='#0d2635';c.lineWidth=2
  const hull=new Path2D('M-16 -5H6L18 0 6 5H-16Z')
  c.fill(hull);c.stroke(hull);c.fillStyle='#85633c';c.fillRect(-7,-3,11,6)
 }
 c.restore()
}
// Both playback modes share the map date. Use UTC days to avoid local time shifts.
const mapDate=(()=>{
 const day=86400000
 let displays,lastDay
 function init(){
  const stamp='<span class="warDate"></span>'
  $('#readout').insertAdjacentHTML('beforeend',stamp)
  main.insertAdjacentHTML('afterbegin',stamp)
  displays=document.querySelectorAll('.warDate')
 }
 function show(time){
  const current=Math.floor(time/day)
  if(current===lastDay)return
  lastDay=current
  const iso=new Date(current*day).toISOString().slice(0,10)
  for(const el of displays){
   el.classList.remove('range')
   el.removeAttribute('title')
   el.textContent=iso.replaceAll('-','.')
  }
 }
 const dates=fleet.map(ship=>ship[6].map(([,date])=>Date.parse(date.replaceAll('.','-'))))
 function career(fraction=0){
  const log=dates[selected],from=log[index],to=log[index+1]??from
  show(from+(to-from)*fraction)
 }
 function selection(){
  lastDay=undefined
  const row=grouped[index]
  const battle=mode===1&&row?battleInfo[row[0]]:null
  const period=battle?.detail||battle?.period
  const start=period?.start||row?.[1],end=period?.end||start
  for(const el of displays){
   const compact=el.parentElement.id==='readout'&&start?.slice(0,4)===end?.slice(0,4)
   el.textContent=!start?'':start===end?start:start+' – '+(compact?end.slice(5):end)
   el.classList.toggle('range',start!==end)
   el.title=!start?'':mode===3?'沉没日期':period?'战役时段':'战役记录日'
  }
 }
 return {init,show,career,selection}
})()
let playbackSpeed=1,following=true
function playbackUI(){
 if(mode===4)return
 if(!mobile())return
 $('#speed').textContent=playbackSpeed+'×'
 $('#follow').setAttribute('aria-pressed',following)
 $('#follow').title=following?'关闭跟随':'跟随军舰'
 const replay=index===events().length-1&&!timer
 $('#play').textContent=timer?'Ⅱ':replay?'↻':'▶'
 $('#play').title=timer?'暂停播放':replay?'重新播放':paused?'继续播放':'从当前事件播放'
}
function changeSpeed(){
 playbackSpeed=playbackSpeed===4?1:playbackSpeed*2
 if(timer)startTime=performance.now()-elapsed/playbackSpeed
 playbackUI()
}
function freeView(){
 if(mode===4)return warMap.free()
 if(mobile()&&following&&(timer||paused)){following=false;playbackUI()}
}
function toggleFollow(){
 following=!following
 if(following){
  cancelPan();interruptFlight()
  if(progress>0&&index<events().length-1){followBoat();draw()}
  else center()
 }
 playbackUI()
}
function followBoat(){
 const leg=course(events()[index][0],events()[index+1][0],progress)
 const [x,y]=segment(leg.path[leg.i],leg.path[leg.i+1])(leg.t)
 lon=wrap(lon+(x-available/2)/scale);lat-=(y-anchorY())/scale
}
function stop(){
 cancelAnimationFrame(timer);timer=null;paused=false;elapsed=progress=0
 $('#play').textContent='▶';$('#play').title='播放生涯'
}
function sail(now){
 elapsed=(now-startTime)*playbackSpeed
 progress=Math.max(0,Math.min(1,(elapsed-1400)/3500))
 if(elapsed>=4900){
  index++;render()
  if(index===events().length-1){
   stop();playbackUI()
   if(!mobile()||following)center()
   else draw()
   return
  }
  startTime=now;elapsed=progress=0;draw()
 }
 if(progress>0){
  mapDate.career(progress)
  if(!mobile()||following){interruptFlight();followBoat()}
  draw()
 }
 timer=requestAnimationFrame(sail)
}
function play(){
 if(mode===4)return warMap.play()
 if(timer){
  cancelAnimationFrame(timer);timer=null;paused=true
  $('#play').textContent='▶';$('#play').title='继续播放';return
 }
 if(measuring)measure(false)
 if(mobile()){
  cancelPan();snap(0,false)
  if(!paused){
   if(index===events().length-1)index=0
   render()
   if(following)move(...place(index).slice(0,2),Math.min(12,Math.max(6,scale)))
   else draw()
  }else{resize();draw()}
 }else if(!paused){index=0;render();move(...place(0).slice(0,2),Math.min(12,Math.max(6,scale)))}
 paused=false
 $('#play').textContent='Ⅱ';$('#play').title='暂停播放'
 startTime=performance.now()-elapsed/playbackSpeed;timer=requestAnimationFrame(sail)
}
