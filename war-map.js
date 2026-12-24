// Replay a sequence of documented events. The clock advances by event, not by day.
const warMap=(()=>{
 const chapters=[
  ['1941.12','珍珠港与南方作战','从夏威夷到东南亚，再到印度洋，观察日军航母的打击范围。'],
  ['1942.05','珊瑚海与中途岛','对照两场航母决战，查看双方损失的时间与位置。'],
  ['1942.08','瓜岛争夺','战斗重心转向所罗门群岛，航母交锋与增援船队遇袭交织。'],
  ['1943.01','岛链攻防','从拉包尔空袭到吉尔伯特群岛登陆，沿地图追踪美军攻势。'],
  ['1944.01','中太平洋推进','从马绍尔群岛到马里亚纳群岛，关注菲律宾海海战。'],
  ['1944.10','菲律宾战局','莱特湾海战之后，记录延伸至日本近海和东海。'],
  ['1945.01','从硫磺岛到吴港','从岛屿登陆战到日本本土空袭，回看已收录舰艇的最后战时记录。']
 ]
 const rows=Object.values(battleInfo).map(b=>{
  const ids=fleet.flatMap((s,i)=>s[6].some(e=>e[0]===b.id)?[i]:[])
  return [b.id,b.detail?.start||b.date,ids,{point:places[b.id],rank:b.importance}]
 }).filter(e=>e[2].length)
 for(const loss of wrecks){
  if(loss.postwar)continue
  const id=catalog.findIndex(c=>c.id===loss.id)
  rows.push([loss.event,loss.date,[id],{loss,rank:2,point:[...places[loss.event].slice(0,2),loss.name+'沉没','沉没']}])
 }
 rows.sort((a,b)=>a[1].localeCompare(b[1])||Number(!!a[3].loss)-Number(!!b[3].loss))
 const stats={battles:0,USA:0,Japan:0}
 for(const [,date,ids,item] of rows){
  if(item.loss)stats[catalog[ids[0]].country]++
  else stats.battles++
  item.stats={...stats}
  item.chapter=chapters.findLastIndex(([start])=>start<=date)
  item.time=Date.parse(date.replaceAll('.','-'))
  item.terms=normalizeQuery([date,item.point[2],item.loss?.sea,item.loss?.cause,chapters[item.chapter][1],
   ...ids.map(i=>shipTerms[i]),item.loss?.battle?places[item.loss.battle][2]:''].join('|'))
 }
 let clock=null,speed=1,follow=true,position=0
 const playing=()=>clock!==null
 function init(){
  $('#readout').insertAdjacentHTML('beforeend','<time class="warDate" aria-label="演进日期"></time>')
  main.insertAdjacentHTML('afterbegin','<time class="warDate" aria-label="演进日期"></time>')
  $('#list').insertAdjacentHTML('beforebegin',`<div id="warOptions" hidden>
   <select id="warChapter" aria-label="跳转至战争阶段">${chapters.map(([d,name],i)=>`<option value="${i}">${d}　${name}</option>`).join('')}</select>
   <select id="warScope" aria-label="播放内容"><option value="all">全部事件</option><option value="major">主要战役</option><option value="battle">全部战役</option><option value="loss">战时沉舰</option></select>
   <select id="warTrail" aria-label="地图保留范围"><option value="90">近 90 天</option><option value="30">近 30 天</option><option value="all">累计显示</option><option value="one">当前事件</option></select>
   <div id="warTotals"></div>
   <small>累计统计本站战时记录。顶部日期在事件间推进，长间隔加速。搜索仅筛选目录。</small>
  </div>`)
  $('#ship').insertAdjacentHTML('afterend','<button id="warSpeed" title="切换播放速度">1×</button><button id="warFollow" title="镜头跟随">跟随</button>')
  $('footer small').insertAdjacentHTML('afterend','<input id="warSeek" type="range" min="0" step="1" aria-label="拖动浏览战争进程">')
  $('#warSeek').oninput=e=>go(Number(e.target.value))
  $('#warOptions').insertAdjacentHTML('afterbegin','<input id="warMobileSeek" type="range" min="0" step="1" aria-label="拖动浏览战争进程">')
  $('#warMobileSeek').oninput=e=>go(Number(e.target.value))
  $('#warMobileSeek').onchange=closeTeam
  $('#warChapter').onchange=e=>{
   const n=grouped.findIndex(row=>row[3].chapter===+e.target.value)
   if(n>=0){closeTeam();go(n)}
  }
  $('#warScope').onchange=()=>{pause();build(true)}
  $('#warTrail').onchange=()=>{battleMap.render();draw()}
  $('#warSpeed').onclick=()=>{
   const resume=playing()
   pause()
   speed=speed===4?1:speed*2
   if(resume)schedule()
   controls()
  }
  $('#warFollow').onclick=()=>{follow=!follow;if(follow)center();else interruptFlight();controls()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  window.addEventListener('pagehide',pause)
  document.addEventListener('pointerdown',e=>{
   if(mode!==4)return
   if(e.target.closest('article,nav,aside,#menu,#count,#grip,#warSeek,.pin,#layers,#ruler'))pause()
  },true)
  document.addEventListener('keydown',e=>{
   if(mode!==4||e.target.closest('input,button,select,a,dialog')||$('dialog[open]'))return
   if(e.key===' '){e.preventDefault();play()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}
  })
 }
 function settings(){
  const [key,date,,r]=rows[position]
  return {key,date,loss:r.loss?.id,speed,follow,scope:$('#warScope').value,trail:$('#warTrail').value}
 }
 function restore(s){
  if(!s)return
  if([1,2,4].includes(s.speed))speed=s.speed
  follow=s.follow!==false
  position=Math.max(0,rows.findIndex(([k,d,,r])=>k===s.key&&d===s.date&&r.loss?.id===s.loss))
  for(const [id,value] of [['#warScope',s.scope],['#warTrail',s.trail]]){
   if([...$(id).options].some(o=>o.value===value))$(id).value=value
  }
 }
 function sync(){
  $('#warOptions').hidden=mode!==4
  if(mode!==4)return
  $('#menu').title='战争进程'
  $('#query').placeholder='搜索事件、军舰或日期'
  $('#legend').innerHTML='<i>⚔︎</i>战役　<i>◆</i>沉舰　<span>金色为当前事件</span>'
  layers[0].parentElement.hidden=true
 }
 function build(show=false){
  const scope=$('#warScope').value
  grouped=rows.filter(([,,,r])=>scope==='all'||(scope==='loss'?r.loss:!r.loss&&(scope==='battle'||r.rank<=2)))
  index=grouped.findIndex(e=>rows.indexOf(e)>=position)
  if(index<0)index=grouped.length-1
  for(const o of $('#warChapter').options)o.disabled=!grouped.some(e=>e[3].chapter===+o.value)
  if(show){render();center()}
 }
 function visible(i){
  if(i>index)return false
  if(i===index)return true
  const trail=$('#warTrail').value
  return trail==='all'||trail!=='one'&&(grouped[index][3].time-grouped[i][3].time<=Number(trail)*86400000)
 }
 function listRows(){
  const root=$('#list'),terms=$('#query').value.trim().split(/\s+/).map(normalizeQuery)
  const key=JSON.stringify(['war',$('#warScope').value,terms])
  if(root.dataset.key!==key){
   root.dataset.key=key
   const entries=grouped.flatMap(([k,date,,r],i)=>terms.every(q=>r.terms.includes(q))?
    [`<button data-event="${i}" onclick="closeTeam();go(${i})"><small>${date}　${r.loss?'◆ 沉舰':'⚔︎ 战役'}</small><b>${r.point[2]}</b></button>`]:[])
   $('aside strong').textContent='战争进程'
   $('aside small').textContent=entries.length+' 项'
   root.innerHTML=entries.join('')||'未找到匹配记录'
  }
  root.querySelector('.active')?.classList.remove('active')
  root.querySelector('[data-event="'+index+'"]')?.classList.add('active')
 }
 function controls(){
  if(mode!==4)return
  const end=index===grouped.length-1
  $('#play').textContent=playing()?'Ⅱ':end?'↻':'▶'
  $('#play').title=playing()?'暂停演进':end?'重新播放':'播放战争演进'
  $('#warSpeed').textContent=speed+'×'
  $('#warFollow').setAttribute('aria-pressed',follow)
 }
 function update(){
  const [,date,,r]=grouped[index]
  elapsed=0
  showDate(r.time)
  position=rows.indexOf(grouped[index])
  $('#ship').textContent=date
  $('footer small').textContent=chapters[r.chapter][1]
  for(const seek of [$('#warSeek'),$('#warMobileSeek')]){
   seek.max=grouped.length-1
   seek.value=index
   seek.setAttribute('aria-valuetext',date+' '+r.point[2])
  }
  $('#warChapter').value=r.chapter
  const s=r.stats
  $('#warTotals').innerHTML='<time>'+date+'</time>累计战役 <b>'+s.battles+'</b> 场　沉舰 <b>'+(s.USA+s.Japan)+'</b> 艘<br>美国 '+s.USA+' 艘　日本 '+s.Japan+' 艘'
  controls()
 }
 // Measure progress in 1× milliseconds so pausing and changing speed preserve the day.
 let elapsed=0,started=0
 const day=86400000
 function showDate(time){
  const iso=new Date(time).toISOString().slice(0,10)
  for(const el of document.querySelectorAll('.warDate')){
   el.dateTime=iso
   el.textContent=iso.replaceAll('-','.')
  }
 }
 function pause(){
  if(!playing())return
  elapsed+=(performance.now()-started)*speed
  clearTimeout(clock);clock=null
  controls()
 }
 function schedule(){
  const current=grouped[index][3].time
  const days=(grouped[index+1][3].time-current)/day
  const travel=days?Math.min(6000,Math.max(1200,days*120)):0
  const hold=days?3000:4200
  started=performance.now()
  function step(){
   if(mode!==4||document.hidden||$('dialog[open]'))return pause()
   const progress=elapsed+(performance.now()-started)*speed
   if(progress<hold+travel){
    const n=travel?Math.max(0,Math.floor((progress-hold)*days/travel)):0
    showDate(current+n*day)
    const next=hold+(days?(n+1)*travel/days:0)
    clock=setTimeout(step,Math.max(16,(next-progress)/speed))
    return
   }
   clock=null
   index++
   const hidden=card.hidden
   render()
   if(hidden){card.hidden=true;resize()}
   if(follow)center()
   else draw()
   if(index<grouped.length-1){schedule();controls()}
  }
  clock=setTimeout(step,0)
 }
 function play(){
  if(playing())return pause()
  closeTeam()
  if(mobile()&&sheetLevel===2)snap(1,false)
  if(grouped.length<2)return
  if(index===grouped.length-1)go(0)
  else if(follow)center()
  schedule();controls()
 }
 function free(){
  if(mode===4&&follow){follow=false;controls()}
 }
 function open(){
  const [key,,,r]=grouped[index]
  pause()
  $('#query').value=''
  if(!r.loss){yearStart=yearEnd=until='';syncYears()}
  setMode(r.loss?3:1)
  rebuild(key,false)
  go(index)
 }
 function details(){
  const [key,date,ids,r]=grouped[index],s=r.stats
  const [,title,intro]=chapters[r.chapter]
  const loss=r.loss,battle=loss?null:battleInfo[key]
  const story=loss?loss.fate:battle.summary||battle.background
  const participants=ids.map(id=>`<button onclick="choose(${id},'${key}')">${fleet[id][0]}</button>`).join('')
  card.hidden=false
  card.innerHTML=`<section><b>${loss?'沉舰':'战役'}</b><div class="warStage">${title}</div><button onclick="warMap.open()">${loss?'沉舰':'战役'}详情 ›</button><button title="关闭详情" onclick="closeCard()">×</button></section>
   <div class="content records"><h2>${r.point[2]}</h2>
   <em>${date} · ${loss?loss.sea:battle.detail?'战役开始':'战役代表日'}</em>
   <p>${story||''}</p>
   <div class="battleResult"><b>第 ${r.chapter+1} 阶段 · ${title}</b>${intro}</div>
   <h3>截至本节点 · 本站累计</h3><p>战役 ${s.battles} 场　沉舰 ${s.USA+s.Japan} 艘<br>美军损失 ${s.USA} 艘　日军损失 ${s.Japan} 艘</p>
   <h3>${loss?'查看军舰生涯':'已收录参战军舰 · '+ids.length+' 艘'}</h3><div class="chips">${participants}</div>
   <p><small>按事件顺序播放，同日记录逐条展示。阶段划分用于导览，统计仅限已收录舰艇。</small></p></div>`
  card.scrollTop=0
 }
 return {init,settings,restore,sync,build,visible,listRows,update,pause,play,free,open,details}
})()
