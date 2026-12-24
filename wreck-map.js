// Losses share the career log, battle index and map projection.
const wreckMap=(()=>{
 const rows=wrecks.map(w=>{
  const id=catalog.findIndex(s=>s.id===w.id)
  const {type,navy,country}=catalog[id]
  const light=['龙骧级','祥凤级','千岁级','独立级'].includes(fleet[id][3])
  const kind=type==='航空母舰'?(light?'轻型航母':'舰队航母'):type
  const terms=shipTerms[id]+'|'+normalizeQuery([w.sea,w.date,w.cause,w.fate,kind].join('|'))+'|'+(w.battle?eventTerms(w.battle):'')
  return {...w,navy,kind,terms,year:w.date.slice(0,4),ship:id,color:country==='USA'?'#32779e':'#a84d3d',
   level:light?2:1,point:[...places[w.event].slice(0,2),w.name,'沉没']}
 }).sort((a,b)=>a.date.localeCompare(b.date))
 const fields={navy:'全部海军',kind:'全部舰种',year:'全部年份',cause:'全部主因'}
 let form
 function init(){
  form=document.createElement('form')
  form.id='wreckFilters'
  form.hidden=true
  form.innerHTML=Object.entries(fields).map(([key,label])=>
   '<select name="'+key+'" aria-label="'+label+'"><option value="">'+label+'</option>'+
   [...new Set(rows.map(r=>r[key]))].map(v=>'<option>'+v+'</option>').join('')+'</select>').join('')+
   '<label><input type="checkbox" name="post">含战后沉舰</label><button type="button">重置</button><div aria-live="polite"></div>'
  $('#list').before(form)
  $('#panel').insertAdjacentHTML('beforeend','<div id="wreckKey"><span>●</span> 美国　<span>●</span> 日本　<span>●</span> 选中<br>大图标为舰队航母，小图标为轻型航母。数字为附近沉舰总数，点击可展开。<br>仅统计本站收录舰艇，按致损主因归类。</div>')
  form.onchange=()=>{
   const f=form.elements
   if(!f.post.checked)for(const k of ['year','cause']){
    if(!rows.some(r=>!r.postwar&&r[k]===f[k].value))f[k].value=''
   }
   refresh()
  }
  form.querySelector('button').onclick=()=>{form.reset();$('#query').value='';refresh()}
 }
 function sync(){
  form.hidden=mode!==3
  $('#menu').title=mode===3?'沉舰名录':mode===1?'战役名录':'军舰列表'
  layers[0].parentElement.hidden=mode===1||mode===3
  layers[1].nextSibling.textContent=mode===3?' 沉舰名称':mode===1?' 战役名称':' 事件名称'
  if(mode===3){
   $('#legend').innerHTML='<i>●</i>美国　<i>●</i>日本　<span>●</span> 选中　数字为附近沉舰数'
   $('#query').placeholder='舰名、舷号、海域或战役'
  }else form.reset()
 }
 function settings(){
  return {query:$('#query').value,...Object.fromEntries(new FormData(form))}
 }
 function restore(saved){
  if(!saved)return
  $('#query').value=typeof saved.query==='string'?saved.query:''
  form.elements.post.checked=saved.post==='on'
  for(const k in fields)form.elements[k].value=saved[k]||''
 }
 function refresh(){build(grouped[index]?.[0])}
 function build(key,show=true){
  const f=form.elements
  const terms=$('#query').value.trim().replace(/(cvl?)[ -]+(?=\d)/ig,'$1').split(/\s+/).map(normalizeQuery)
  const pool=rows.filter(r=>f.post.checked||!r.postwar)
  for(const k of ['year','cause'])for(const o of f[k].options)o.hidden=o.disabled=!!o.value&&!pool.some(r=>r[k]===o.value)
  grouped=pool.filter(r=>Object.keys(fields).every(k=>!f[k].value||f[k].value===r[k])&&terms.every(t=>r.terms.includes(t)))
   .map(r=>[r.event,r.date,[r.ship],r])
  index=grouped.findIndex(([k])=>k===key)
  if(index<0)index=grouped.findIndex(([, , ,r])=>r.battle===key)
  if(index<0)index=0
  if(show){render();if(grouped.length)fit()}
 }
 function listRows(){
  const root=$('#list')
  delete root.dataset.key
  $('aside strong').textContent='沉舰名录'
  $('aside small').textContent=grouped.length+' 艘'
  const stats=k=>[...new Set(grouped.map(e=>e[3][k]))].map(v=>v+' '+grouped.filter(e=>e[3][k]===v).length).join(' · ')
  form.querySelector('div').innerHTML=grouped.length?stats('navy')+'<br>'+stats('cause'):'未找到沉舰，请调整筛选条件'
  root.innerHTML=grouped.map(([k,d,,r],i)=>
   `<button data-event="${i}" class="${index===i?'active':''}" onclick="closeTeam();go(${i})">
   <b><span style="color:${r.color}">●</span> ${r.name}</b> ${d}
   <small>${r.sea} · ${r.cause}</small></button>`).join('')
 }
 function related(id){
  const r=rows.find(w=>w.id===id)
  if(!grouped.some(e=>e[3]===r)){
   form.reset();$('#query').value='';build(r.event,false)
  }
  go(grouped.findIndex(e=>e[3]===r))
 }
 function battle(){
  const r=grouped[index][3]
  const key=r.battle||fleet[r.ship][6].filter(([k])=>battleInfo[k]).at(-1)[0]
  yearStart=yearEnd=until=''
  syncYears()
  $('#query').value=''
  setMode(1);rebuild(key,false);go(index)
 }
 function details(){
  card.hidden=false
  if(!grouped.length){
   card.innerHTML='<div class="content"><h3>未找到沉舰</h3><p>请在沉舰名录中调整筛选条件。</p><div class="chips"><button onclick="document.querySelector(\'#wreckFilters button\').click()">重置筛选</button></div></div>'
   return
  }
  const r=grouped[index][3],id=r.ship,log=fleet[id][6]
  const others=rows.filter(w=>r.battle&&w.battle===r.battle&&w!==r)
  const last=r.battle?log.find(([k])=>k===r.battle):log.filter(([k])=>battleInfo[k]).at(-1)
  const link=(url,label)=>'<a class="battleSource" target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>'
  const photo=card.querySelector('figure.ship-photo')
  card.innerHTML=`<section><button onclick="choose(${id},'${r.event}')">‹ 查看生涯</button><div></div>${archiveLink(id)}<b>${r.postwar?'战后':'战时'}</b><button title="关闭详情" onclick="closeCard()">×</button></section>
   <figure></figure><div class="content"><h2>${r.name}</h2><em>${r.date} · ${r.sea}</em>
   <p>${r.navy} · ${fleet[id][3]} · ${r.kind}</p>
   <h3>沉没主因 · ${r.cause}</h3><p>${r.fate}</p>
   ${last?'<h3>'+(r.postwar?'最后参战记录':'关联战役')+'</h3><div class="chips"><button onclick="wreckMap.battle()">'+places[last[0]][2]+' ›</button></div>':''}
   ${last&&last!==log.at(-1)&&!r.postwar?'<p>'+last[2]+'</p>':''}
   <h3>沉没经过</h3><p>${log.at(-1)[2]}</p>
   <h3>沉没位置 · ${r.precision}</h3><p>${coordinate(r.point)}${r.precision==='确认坐标'?'':'（约）'}<br>${r.survey||'本站暂未收录已确认的残骸调查资料。'}</p>
   ${r.surveyURL?link(r.surveyURL,'查看残骸调查'):''}
   ${others.length?'<h3>同役沉舰 · 本站收录</h3><div class="chips">'+others.map(w=>`<button onclick="wreckMap.related('${w.id}')">${w.name}</button>`).join('')+'</div>':''}
   <h3>史料来源</h3>${link(r.source,'舰历与损失记录')}</div>`
  card.scrollTop=0
  const slot=card.querySelector('figure')
  if(photo?.dataset.shipId===String(id))slot.replaceWith(photo)
  else showShipPhoto(slot,id)
 }
 return {init,sync,settings,restore,refresh,build,listRows,details,related,battle}
})()
