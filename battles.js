// Shared battle markers for careers and the battle map.
const battleSizes=[0,36,28,20,14]
const battleIcon=(level,active)=>active||level<4?'⚔︎':''
const battleDiameter=(level,active)=>active?42:battleSizes[level]

// Timeline indices stay chronological even when pins are grouped.
const battleMap=(()=>{

 const rank=i=>mode===4?grouped[i][3].rank:mode===3?grouped[i][3].level:battleInfo[grouped[i][0]].importance
 const filter=()=>$('#battleOptions input:checked').value
 let pins=[],groups=[],layoutKey='',fleetLayers,battleLayers,dialog
 function init(){
  $('#panel').insertAdjacentHTML('beforeend',`<fieldset id="battleOptions" hidden>
   <legend>战役显示</legend>
   <label><input type="radio" name="density" value="auto" checked>自动 · 随地图缩放</label>
   <label><input type="radio" name="density" value="major">仅显示重大战役</label>
   <label><input type="radio" name="density" value="all">显示全部战役</label>
   <label><input type="checkbox" id="combineBattles" checked>聚合密集战役</label>
   <small>数字表示附近战役数，点击展开</small>
  </fieldset>`)
  dialog=document.createElement('dialog')
  dialog.id='nearbyBattles'
  dialog.setAttribute('aria-labelledby','nearbyTitle')
  document.body.append(dialog)
  dialog.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn)return
   dialog.close()
   if(btn.dataset.pick!==undefined)go(+btn.dataset.pick)
  }
 }
 function switchLayers(from,to){
  if((from===1)===(to===1))return
  const current=layers.map(input=>input.checked)
  if(to===1)fleetLayers=current
  else{
   battleLayers=current
   dialog.close()
   pins=[];groups=[]
  }
  const restore=to===1?battleLayers:fleetLayers
  if(restore)layers.forEach((input,i)=>input.checked=restore[i])
  $('#battleOptions').hidden=to!==1
  layers[0].parentElement.hidden=to===1
  layers[1].nextSibling.textContent=to===1?' 战役名称':' 事件名称'
 }
 function levels(){
  const base=Math.max(4,minScale())
  return [0,0,base*1.5,base*3,base*5.5,base*10]
 }
 function focusScale(){
  // Explicit navigation to a minor battle must not leave the target filtered out.
  if(filter()==='major'&&rank(index)>1)$('#battleOptions [value=auto]').checked=true
  return levels()[rank(index)]*1.08
 }
 function render(){
  const root=$('#pins')
  root.innerHTML=grouped.map(([key,date],i)=>{
   if(mode===4&&!warMap.visible(i))return ''
   const level=rank(i),active=i===index,diameter=battleDiameter(level,active)
   const name=place(i)[2],wreck=mode===3?grouped[i][3]:null
   const loss=mode===4&&grouped[i][3].loss
   const icon=loss?'◆':wreck?'<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M4 12h10V9h3V5h2v4h3v3h6v2H4zm1 3h22l-4 5H9z" transform="rotate(22 16 16)"/><path d="M3 24q3 -3 6 0t6 0 6 0 7 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>':battleIcon(level,active)
   return `<button class="pin battlePin${loss?' warLoss':''}${active?' sel':''}" data-event="${i}" data-rank="${level}"
    aria-label="${date} ${name}" style="--size:${diameter}px;--navy:${wreck?.color||"inherit"}" onclick="battleMap.activate(${i})">
    ${icon}<b hidden></b><span>${name}</span></button>`
  }).join('')
  pins=Array.from(root.children,el=>{
   const i=Number(el.dataset.event)
   const [lng,lat,name]=place(i)
   return {el,i,lng,lat,name,level:rank(i),label:el.querySelector('span'),badge:el.querySelector('b'),
    r:i===index?29:battleSizes[rank(i)]/2+2}
  })
  pins.sort((a,b)=>Number(b.i===index)-Number(a.i===index)||(mode===4?b.i-a.i:0)||a.level-b.level||a.i-b.i)
  layoutKey=''
 }
 function activate(i){
  warMap.pause()
  const members=groups.find(g=>g.i===i)?.members
  if(!members||members.length===1)return go(i)
  hideTip()
  dialog.innerHTML=`<button aria-label="关闭">×</button><h2 id="nearbyTitle">${mode===4?'附近事件 · '+members.length+' 项':mode===3?'附近沉舰 · '+members.length+' 艘':'附近战役 · '+members.length+' 场'}</h2>`+
   [...members].sort((a,b)=>a-b).map(n=>`<button data-pick="${n}" aria-current="${n===index}">
    <time>${grouped[n][1]}</time>${place(n)[2]}</button>`).join('')
  // The touch that opened the dialog may generate a click over its first row.
  if(mobile()){
   const skip=e=>{if(e.detail)e.stopImmediatePropagation()}
   dialog.addEventListener('click',skip,true)
   document.addEventListener('pointerdown',()=>dialog.removeEventListener('click',skip,true),{once:true,capture:true})
  }
  dialog.showModal()
 }
 function layout(){
  const thresholds=levels(),choice=mode>=3?'all':filter(),cluster=mode>=3||$('#combineBattles').checked
  const tier=thresholds.filter(t=>scale>=t).length-1
  const first=yearStart?Math.min(...pins.map(p=>p.level)):1
  const limit=choice==='auto'?Math.max(first,Math.min(tier,4)):choice==='all'?4:1
  const names=mode>=3?Math.max(0,tier-1):choice==='auto'?Math.max(1,tier-1):limit
  const period=360*scale
  const dx=(x,u)=>Math.abs(x-u-period*Math.round((x-u)/period))
  groups=[]
  for(const p of pins){
   let visible=p.level<=limit||(yearStart&&choice==='auto'&&p.i===index)
   p.x=p.lng*scale;p.y=-p.lat*scale
   if(visible){
    const near=groups.find(g=>Math.hypot(dx(g.x,p.x),g.y-p.y)<Math.max(mobile()?44:0,p.r+g.r+6))
    if(near&&cluster){near.members.push(p.i);visible=false}
    else if(near&&choice!=='all'&&tier<5)visible=false
   }
   p.el.classList.toggle('shown',visible)
   p.el.disabled=!visible
   if(!visible)continue
   p.members=[p.i]
   groups.push(p)
  }
  // Reserve in world pixels, including the wrap at 180°. Panning never reflows names.
  const reserved=[]
  for(const p of groups){
   const count=p.members.length
   p.badge.hidden=count===1
   if(count>1)p.badge.textContent=count
   p.el.setAttribute('aria-label',count>1?p.name+'附近 '+count+(mode===4?' 项事件，点击展开':mode===3?' 艘沉舰，点击展开':' 场战役，点击展开'):grouped[p.i][1]+' '+p.name)
   p.el.style.zIndex=p.i===index?6:5-p.level
   reserved.push([p.x,p.y,p.r,p.r])
   if(count>1)reserved.push([p.x+p.r-2,p.y-p.r+2,11,11])
  }
  for(const p of groups){
   const active=p.i===index
   p.offset=null
   if(!layers[1].checked||(!active&&p.level>names))continue
   const half=p.name.length*(active?16:16-p.level)/2+10
   const v=p.r+20,u=p.r+half+6
   const choices=[[0,v],[0,-v],[-u,0],[u,0],[-half,-v],[half,v],[-half,v],[half,-v]]
   const loc=choices.find(([x,y])=>!reserved.some(([cx,cy,rx,ry])=>
    dx(cx,p.x+x)<rx+half+3&&Math.abs(cy-p.y-y)<ry+19))
   if(!loc&&!active)continue
   const [x,y]=loc||choices[0]
   p.offset=[x,y,half]
   p.label.style.left='calc(50% + '+x+'px)'
   p.label.style.top='calc(50% + '+y+'px)'
   reserved.push([p.x+x,p.y+y,half,16])
  }
 }
 function draw(boxes,eventNames){
  const key=[scale,minScale(),mobile(),filter(),layers[1].checked,$('#combineBattles').checked].join('/')
  if(key!==layoutKey){layoutKey=key;layout()}
  for(const p of groups){
   const [x,y]=project(p.lng,p.lat)
   const outside=x< -40||x>available+40||y< -40||y>h+40
   if(p.outside!==outside){p.el.hidden=outside;p.outside=outside}
   if(outside)continue
   p.el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
   const inside=x>=0&&x<=available&&y>=0&&y<=h
   p.label.hidden=!p.offset||!inside||!safeLabel(x+p.offset[0],y+p.offset[1],p.offset[2])
   if(!inside)continue
   boxes.push([x-p.r,y-p.r,x+p.r,y+p.r])
   if(p.label.hidden)continue
   const [a,b,r]=p.offset
   eventNames.add(p.name)
   boxes.push([x+a-r,y+b-16,x+a+r,y+b+16])
  }
 }
 function layerState(){
  const active=layers.map(input=>input.checked)
  return mode===1?[fleetLayers,active]:[active,battleLayers]
 }
 function restoreLayers(state){
  if(!Array.isArray(state))return
  const valid=values=>Array.isArray(values)&&values.length===layers.length&&values.every(v=>typeof v==='boolean')?values:undefined
  fleetLayers=valid(state[0])
  battleLayers=valid(state[1])
  const active=mode===1?battleLayers:fleetLayers
  if(active)layers.forEach((input,i)=>input.checked=active[i])
 }
 return {layerState,restoreLayers,init,switchLayers,rank,filter,focusScale,render,activate,draw}
})()
