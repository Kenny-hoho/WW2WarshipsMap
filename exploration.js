// Keep library and filter settings independent of the generated fleet order.
const libraryKey='naval-atlas-library-v1'
const shipIdMap=new Map(catalog.map((s,i)=>[s.id,i]))
function readLibrary(){
 try{
  const saved=JSON.parse(localStorage.getItem(libraryKey))
  const valid=ids=>Array.isArray(ids)?[...new Set(ids.filter(id=>shipIdMap.has(id)))]:[]
  return {stars:new Set(valid(saved.stars)),recent:valid(saved.recent).slice(0,8)}
 }catch{return {stars:new Set(),recent:[]}}
}
const library=readLibrary()
let shelf='all',routeStyle='full',sharedOnly=false,commonCount=0
function storeLibrary(){
 try{localStorage.setItem(libraryKey,JSON.stringify({stars:[...library.stars],recent:library.recent}))}catch{}
}
function rememberShip(){
 const id=catalog[selected].id
 if(library.recent[0]===id)return
 library.recent=[id,...library.recent.filter(s=>s!==id)].slice(0,8)
 storeLibrary()
}
function starButton(id){
 const on=library.stars.has(catalog[id].id)
 return '<button class="star" data-star="'+id+'" aria-label="'+(on?'取消收藏':'收藏')+fleet[id][0]+'" aria-pressed="'+on+'">'+(on?'★':'☆')+'</button>'
}
function libraryRow(id){
 return '<div class="libraryRow">'+shipRow(id)+starButton(id)+'</div>'
}
function classRows(ids){
 const groups=new Map()
 for(const id of ids){
  const name=fleet[id][3]
  if(!groups.has(name))groups.set(name,[])
  groups.get(name).push(id)
 }
 return [...groups].map(([name,members])=>'<div class="classTitle">'+name+'<span>'+members.length+' 艘</span></div>'+members.map(libraryRow).join('')).join('')
}
function setupLibrary(){
 $('#list').insertAdjacentHTML('beforebegin',`<div id="libraryTabs">
 <button data-shelf="all">全部</button><button data-shelf="stars">☆ 收藏</button><button data-shelf="recent">最近浏览</button>
 </div><div id="commonFilter" hidden><label><input type="checkbox"> 仅看共同战役</label><small></small></div>`)
 $('#libraryTabs').onclick=e=>{
  const key=e.target.dataset.shelf
  if(!key)return
  shelf=key;$('#query').value='';list()
 }
 $('#list').addEventListener('click',e=>{
  const btn=e.target.closest('[data-star]')
  if(!btn)return
  const i=+btn.dataset.star,id=catalog[i].id
  if(library.stars.has(id))library.stars.delete(id)
  else library.stars.add(id)
  storeLibrary()
  if(shelf==='stars')delete $('#list').dataset.key
  else btn.outerHTML=starButton(i)
  list()
 })
 $('#commonFilter input').onchange=e=>{
  sharedOnly=e.target.checked
  rebuild(events()[index][0])
  if(mobile()&&sharedOnly)closeTeam()
 }
 const route=layers[0].parentElement
 route.insertAdjacentHTML('afterend',`<select id="routeStyle" aria-label="生涯航线显示">
 <option value="full">完整生涯航线</option><option value="past">截至当前事件</option>
 <option value="near">仅相邻航段</option><option value="off">隐藏航线</option></select>`)
 $('#routeStyle').insertAdjacentHTML('afterend','<small id="routeKey">实线为已航行段，粗线到达当前事件，虚线为后续航程。</small>')
 $('#routeStyle').onchange=e=>{
  layers[0].checked=e.target.value!=='off'
  if(layers[0].checked)routeStyle=e.target.value
 }
 layers[0].addEventListener('change',syncRoute)
}
function syncRoute(){
 $('#routeStyle').hidden=mode!==0
 $('#routeKey').hidden=mode!==0
 $('#routeStyle').value=layers[0].checked?routeStyle:'off'
}
function updateLibrary(){
 $('#libraryTabs').hidden=mode===1||mode>=3
 $('#commonFilter').hidden=mode!==2
 $('#years').hidden=mode!==1
 layers[0].disabled=mode===1||mode===2&&sharedOnly
 if(mode===2)layers[0].nextSibling.textContent=sharedOnly?' 共同战役仅显示事件点':' 示意航线'
 if(mode===0)layers[0].nextSibling.textContent=' 示意航线'
 if(mode===1){
  const major=$('#battleOptions [value=major]')
  major.disabled=!grouped.some(([key])=>battleInfo[key].importance===1)
  if(major.disabled&&major.checked)$('#battleOptions [value=auto]').checked=true
  major.nextSibling.textContent=major.disabled?' 此时段无重大战役':' 仅显示重大战役'
  return
 }
 for(const b of document.querySelectorAll('[data-shelf]'))b.setAttribute('aria-pressed',b.dataset.shelf===shelf)
 $('#libraryTabs [data-shelf="stars"]').textContent='☆ 收藏 '+library.stars.size
 if(mode!==2)return
 const box=$('#commonFilter input')
 box.checked=sharedOnly
 box.disabled=!commonCount
 $('#commonFilter small').textContent=team.size<2?'请至少选择两艘军舰':commonCount?'全部 '+team.size+' 艘均参加 · '+commonCount+' 场':'暂无全部所选军舰均参加的战役'
}
function inRoute(i){
 return mode!==0||routeStyle==='full'||(routeStyle==='past'?i<=index:i===index||i===index+1)
}
// A newly imported battle may not have any associated ships yet.
const dates=[...new Set(fleet.flatMap(f=>f[6].map(([key])=>battleInfo[key]?.date).filter(Boolean)))].sort()
const battleYears=[...new Set(dates.map(d=>d.slice(0,4)))]
const validCutoff=d=>typeof d==='string'&&/^\d{4}\.\d{2}\.\d{2}$/.test(d)&&d>=dates[0]&&d<=dates.at(-1)
let yearStart='',yearEnd='',until='',yearTimer
const yearLabel=()=>until?'至 '+until:!yearStart?'全部年份':yearStart===yearEnd?yearStart+' 年':yearStart+'–'+yearEnd
function withinYears(date){
 if(until)return date<=until
 const year=date.slice(0,4)
 return !yearStart||year>=yearStart&&year<=yearEnd
}
function stopYears(){
 clearInterval(yearTimer)
 yearTimer=null
 $('#advanceYears').textContent='▶ 逐年'
 $('#yearPause').hidden=true
}
function syncYears(){
 $('#untilDate').value=until.replaceAll('.','-')
 $('#yearFrom').value=yearStart
 $('#yearTo').value=yearEnd
 $('#yearTo').disabled=!yearStart
 for(const option of $('#yearTo').options)option.disabled=!!yearStart&&option.value<yearStart
}
function applyYears(from,to,cutoff=''){
 until=cutoff
 yearStart=from;yearEnd=to
 syncYears()
 $('#query').value=''
 const current=events()[index][0]
 rebuild(current)
}
function setupYears(){
 const options=battleYears.map(y=>'<option value="'+y+'">'+y+'</option>').join('')
 $('#list').insertAdjacentHTML('beforebegin',`<div id="years" hidden>
 <div><select id="yearFrom" aria-label="起始年份"><option value="">全部年份</option>${options}</select>
 <span>至</span><select id="yearTo" aria-label="结束年份"><option value="">全部</option>${options}</select></div>
 <details><summary>按截止日期筛选</summary><input id="untilDate" aria-label="累计至该日" type="date" min="${dates[0].replaceAll('.','-')}" max="${dates.at(-1).replaceAll('.','-')}"></details>
 <div><button id="advanceYears">▶ 逐年</button><button id="resetYears">重置年份</button></div>
 </div>`)
 $('#untilDate').onchange=e=>{
  const date=e.target.value.replaceAll('-','.')
  stopYears()
  if(!date)return applyYears('','')
  if(!validCutoff(date)){e.target.reportValidity();return}
  applyYears(battleYears[0],date.slice(0,4),date)
 }
 $('#yearFrom').onchange=e=>{stopYears();applyYears(e.target.value,e.target.value)}
 $('#yearTo').onchange=e=>{stopYears();applyYears(yearStart,e.target.value)}
 $('#resetYears').onclick=()=>{stopYears();applyYears('','')}
 $('#count').insertAdjacentHTML('beforebegin','<button id="yearPause" title="暂停逐年播放" hidden>Ⅱ</button>')
 $('#yearPause').onclick=stopYears
 $('#advanceYears').onclick=()=>{
  if(yearTimer){stopYears();return}
  let i=yearStart===yearEnd?battleYears.indexOf(yearStart):-1
  if(i===battleYears.length-1)i=-1
  const next=()=>{
   const year=battleYears[++i]
   applyYears(year,year)
   if(i===battleYears.length-1)stopYears()
  }
  yearTimer=setInterval(next,4200)
  $('#advanceYears').textContent='Ⅱ 暂停'
  $('#yearPause').hidden=false
  next()
  if(mobile())closeTeam()
 }
 syncYears()
}
function phaseSettings(){
 return {yearStart,yearEnd,until,routeStyle,sharedOnly}
}
function restoreSettings(state){
 if(battleYears.includes(state.yearStart)&&battleYears.includes(state.yearEnd)&&state.yearStart<=state.yearEnd){
  yearStart=state.yearStart;yearEnd=state.yearEnd
  if(validCutoff(state.until))until=state.until
 }
 if(['full','past','near'].includes(state.routeStyle))routeStyle=state.routeStyle
 sharedOnly=state.sharedOnly===true
 syncYears();syncRoute()
}

function describeBattle(key,date,ids){
 const battle=battleInfo[key],detail=battle?.detail,p=places[key]
 const period=detail||battle?.period
 const span=period&&period.start!==period.end?period.start+' — '+period.end:date
 const byNavy=groupShips(ids,'country')
 const participants=[...byNavy.values()].map(members=>{
  const navy=catalog[members[0]].navy
  return '<h4>'+navy+' · '+members.length+' 艘</h4><div class="chips">'+members.map(id=>
   '<button data-record="'+id+'">'+fleet[id][0]+'</button>').join('')+'</div>'
 }).join('')
 const records=[...byNavy.values()].map(members=>{
  const navy=catalog[members[0]].navy
  const entries=members.map(id=>{
   const [,when,story]=fleet[id][6].find(e=>e[0]===key)
   return `<section style="--ship:${colors[id]}" data-ship="${id}"><strong>${fleet[id][0]}</strong><div></div>${archiveLink(id)}<button onclick="choose(${id},'${key}')">查看生涯 ›</button></section>
   ${battle?'<small>'+(detail&&when<detail.start?'前期行动':'本舰记录')+' · '+when+'</small>':''}<p>${story}</p>`
  }).join('')
  return (battle?'<h3>'+navy+' · 作战表现</h3>':'')+entries
 }).join('')
 return `<h2>${p[2]}</h2><em>${battle&&!period?'代表日 · ':''}${span}　·　${coordinate(p)}</em>
 ${detail?'<div class="battleResult"><b>战役结果</b>'+detail.result+'</div>':''}
 ${battle?.background?'<h3>战役背景</h3><p>'+battle.background+'</p>':''}
 ${detail?'<h3>战役经过</h3><p>'+detail.course+'</p><h3>战役影响</h3><p>'+detail.impact+'</p>':''}
 ${battle?'<h3>'+(mode===2?'所选参战军舰':'已收录参战军舰')+'</h3><small>仅列出'+(mode===2?'当前对比中':'本站')+'有相关记录的军舰，非实际参战总数。</small>'+participants:''}
 ${records}
 ${mode===1&&battle?.period?.source?'<a class="battleSource" target="_blank" rel="noopener" href="'+battle.period.source+'">战役日期参考 ↗</a>':''}
 ${detail?'<h3>战役史料</h3><a class="battleSource" target="_blank" rel="noopener" href="'+detail.source+'">美国海军历史与遗产司令部 ↗</a>':''}`
}
function setupExploration(){
 setupLibrary();setupYears()
 card.addEventListener('click',e=>{
  const btn=e.target.closest('[data-record]')
  if(!btn)return
  const record=card.querySelector('[data-ship="'+btn.dataset.record+'"]')
  const distance=record.getBoundingClientRect().top-card.getBoundingClientRect().top-card.querySelector('section').offsetHeight
  card.scrollBy({top:distance,behavior:reduceMotion.matches?'instant':'smooth'})
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopYears()})
 $('#query').addEventListener('input',stopYears)
}
