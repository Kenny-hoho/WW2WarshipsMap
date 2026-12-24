// The directory and timeline share the same indexed fleet and event metadata.
const normalizeQuery=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\s.'’·_‐‑–—-]/g,'')
const aliases={enterprise:'大E Big E','saratoga-cv3':'萨拉姐 Sister Sara','lexington-cv2':'Lady Lex',shokaku:'翔鶴',zuikaku:'瑞鶴',soryu:'蒼龍',hiryu:'飛龍'}
const shipTerms=catalog.map(({id,type,navy,country},i)=>normalizeQuery([
 ...fleet[i].slice(0,4),type,type.includes('航空母舰')?'航母':'',navy,country,aliases[id]||''
].join('|')))
const eventTerms=key=>normalizeQuery(places[key][2]+'|'+(battleInfo[key]?.shortName||''))
const fleetTerms=shipTerms.map((terms,i)=>terms+'|'+fleet[i][6].map(([k,d])=>eventTerms(k)+'|'+d).join('|'))
const hullTypes=[...new Set(catalog.map(c=>c.type))]
function setupDirectory(){
 document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>'+
  hullTypes.map((type,i)=>'<symbol id="hull'+i+'" viewBox="0 0 300 90">'+hull(type)+'</symbol>').join('')+'</defs></svg>')
}
function groupShips(ids,field){
 const groups=new Map()
 for(const i of ids){
  const value=catalog[i][field]
  if(!groups.has(value))groups.set(value,[])
  groups.get(value).push(i)
 }
 return groups
}
function groupCount(ids){
 return mode===2?ids.filter(i=>team.has(i)).length+' / '+ids.length:ids.length+' 艘'
}
function addGroup(parent,key,title,ids,country=false){
 const group=document.createElement('details')
 group.dataset.group=key
 group.members=ids
 group.innerHTML='<summary>'+title+'<small>'+groupCount(ids)+'</small></summary>'
 parent.append(group)
 function expand(){
  if(group.children.length>1)return
  if(country){
   for(const [type,members] of groupShips(ids,'type'))addGroup(group,key+'-'+type,type,members)
  }else group.insertAdjacentHTML('beforeend',classRows(ids))
 }
 group.ontoggle=()=>{
  if(!group.isConnected)return
  const saved=openGroups.get(mode)
  if(group.open){saved.add(key);expand()}
  else saved.delete(key)
 }
 if(openGroups.get(mode).has(key)){group.open=true;expand()}
}
function list(){
 updateLibrary()
 if(mode===4)return warMap.listRows()
 if(mode===3)return wreckMap.listRows()
 directory()
 const root=$('#list')
 const terms=$('#query').value.trim().replace(/(cvl?)[ -]+(?=\d)/ig,'$1').split(/\s+/).map(normalizeQuery).filter(Boolean)
 const key=JSON.stringify(mode===1?[mode,terms,yearStart,yearEnd]:[mode,terms,shelf,shelf==='recent'?library.recent:null])
 if(root.dataset.key===key){
  if(mode===2){
   for(const group of root.querySelectorAll('details'))group.querySelector('small').textContent=groupCount(group.members)
   for(const row of root.querySelectorAll('[data-ship]')){
    const on=team.has(+row.dataset.ship)
    row.setAttribute('aria-pressed',on)
    row.disabled=on&&team.size===1
    row.querySelector('i').textContent=on?'✓':'＋'
   }
  }else{
   root.querySelector('.active')?.classList.remove('active')
   root.querySelector(mode?'[data-event="'+index+'"]':'[data-ship="'+selected+'"]')?.classList.add('active')
  }
  return
 }
 root.dataset.key=key
 if(mode===1)return battleList(terms)
 const ids=shelf==='all'?fleet.map((_,i)=>i):[...(shelf==='stars'?library.stars:library.recent)].map(id=>shipIdMap.get(id))
 if(shelf!=='all'&&!ids.length){
  root.innerHTML='<small>'+(shelf==='stars'?'点击舰名旁的 ☆ 添加收藏':'浏览过的军舰会显示在这里')+'</small>'
  return
 }
 if(terms.length||shelf!=='all'){
  root.innerHTML=ids.filter(i=>terms.every(q=>fleetTerms[i].includes(q))).map(libraryRow).join('')||'未找到匹配的军舰'
  return
 }
 if(!openGroups.has(mode))openGroups.set(mode,new Set())
 root.replaceChildren()
 for(const [country,ships] of groupShips(ids,'country')){
  const flag={USA:'us',Japan:'jp'}[country]
  addGroup(root,country,(flag?'<i class="'+flag+'"></i>':'')+catalog[ships[0]].navy,ships,true)
 }
}
function setupTimelinePicker(){
 const dialog=document.createElement('dialog')
 dialog.id='eventPicker'
 dialog.setAttribute('aria-labelledby','pickerTitle')
 document.body.append(dialog)
 const trigger=$('#count')
 trigger.onclick=()=>{
  warMap.pause()
  if(timer)play()
  stopYears()
  hideTip()
  const title=[fleet[selected][0]+' · 生涯时间轴','战役时间轴','多舰对比 · 时间轴','沉舰时间轴','战争演进'][mode]
  const years=[...new Set(events().map(e=>e[1].slice(0,4)))]
  dialog.innerHTML='<section><strong id="pickerTitle">'+title+'</strong><select aria-label="跳转至年份">'+
   years.map(y=>'<option>'+y+'</option>').join('')+'</select><button aria-label="关闭" autofocus>×</button></section><div>'+
   events().map(([k,date],i)=>{
    const year=date.slice(0,4),p=place(i)
    const heading=!i||!events()[i-1][1].startsWith(year)?'<h3 data-year="'+year+'">'+year+' 年</h3>':''
    const info=mode===2?'<small>'+namesAt(i)+'</small>':''
    return heading+'<button data-jump="'+i+'" aria-current="'+(i===index)+'"><time>'+date.slice(5)+'</time><span>'+p[2]+info+'</span></button>'
   }).join('')+'</div>'
  const select=dialog.querySelector('select')
  select.value=events()[index][1].slice(0,4)
  select.onchange=()=>dialog.querySelector('[data-year="'+select.value+'"]').scrollIntoView({block:'start'})
  dialog.showModal()
  dialog.querySelector('[aria-current=true]').scrollIntoView({block:'center'})
 }
 dialog.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  dialog.close()
  if(button.dataset.jump!==undefined){
   if(mobile()&&!sheetLevel)snap(1,false)
   go(+button.dataset.jump)
  }
 }
}

// Stable IDs allow the catalogue order to change between visits.
const viewKey='naval-atlas-view-v1'
let profileOpen=false
function saveView(){
 if(!events().length)return
 const [key,date]=events()[index]
 const state={...phaseSettings(),war:warMap.settings(),wreck:mode===3?wreckMap.settings():undefined,ship:catalog[selected].id,key,date,participants:shipsAt(index).map(i=>catalog[i].id),mode,team:[...team].map(i=>catalog[i].id),
  lon:destination?.x??lon,lat:destination?.y??lat,scale:destination?.s??scale,
  sheetLevel,profileOpen,hidden:card.hidden,scroll:card.scrollTop,
  layers:battleMap.layerState(),density:battleMap.filter(),cluster:$('#combineBattles').checked}
 const value=JSON.stringify(state)
 try{sessionStorage.setItem(viewKey,value)}catch{}
 try{localStorage.setItem(viewKey,value)}catch{}
}
function restoreView(){
 let state
 try{
  const returning=location.hash==='#resume'||performance.getEntriesByType('navigation')[0]?.type==='reload'
  state=JSON.parse(returning&&sessionStorage.getItem(viewKey)||localStorage.getItem(viewKey))
 }catch{return false}
 const find=id=>catalog.findIndex(ship=>ship.id===id)
 if(!state||find(state.ship)<0||![0,1,2,3,4].includes(state.mode)||!Array.isArray(state.team)||
  ![state.lon,state.lat,state.scale].every(Number.isFinite)||state.scale<=0||state.scale>480)return false
 const ids=state.team.map(find).filter(i=>i>=0)
 if(state.mode===2&&!ids.length)return false
 selected=find(state.ship)
 team=new Set(ids)
 warMap.restore(state.war)
 setMode(state.mode)
 if(mode===3)wreckMap.restore(state.wreck)
 battleMap.restoreLayers(state.layers)
 restoreSettings(state)
 if(['auto','major','all'].includes(state.density))$('#battleOptions [value="'+state.density+'"]').checked=true
 $('#combineBattles').checked=state.cluster!==false
 if(mode)rebuild(state.key,false)
 const target=events().findIndex(([key,date],i)=>key===state.key&&date===state.date&&
  (mode!==2||shipsAt(i).some(id=>state.participants?.includes(catalog[id].id))))
 if(mode!==4)index=target>=0?target:Math.max(0,events().findIndex(([key])=>key===state.key))
 if(mobile()&&[0,1,2].includes(state.sheetLevel)){
  tray.removeAttribute('data-level')
  snap(state.sheetLevel,false)
 }
 render(!mode&&!!state.profileOpen)
 if(!mobile()&&state.hidden)card.hidden=true
 resize()
 move(state.lon,state.lat,state.scale,false)
 card.scrollTop=state.scroll||0
 return true
}
function startAtlas(){
 setupDirectory()
 setupTimelinePicker()
 battleMap.init()
 setupExploration()
 wreckMap.init()
 mapDate.init()
 warMap.init()
 initExplore()
 initMobile()
 const direct=/^#(vessel-|ship-|cv6-)/.test(location.hash)&&performance.getEntriesByType('navigation')[0]?.type!=='reload'
 if(direct||!restoreView()){
  render();home()
  openMapLink()
 }
 if(window.ResizeObserver){
  const observer=new ResizeObserver(()=>{updateGuards();scheduleDraw()})
  for(const selector of ['#readout','#distance','#legend','#controls'])observer.observe($(selector))
 }
 window.addEventListener('hashchange',openMapLink)
 window.addEventListener('pagehide',saveView)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveView()})
 // Only the archive's return link resumes a view. Specific event links still take priority.
 document.addEventListener('click',e=>{
  const link=e.target.closest('article a.archive,article figure a')
  if(!link)return
  saveView()
  const url=new URL(link.href)
  url.searchParams.set('from','map')
  link.href=url.href
 },true)
}
