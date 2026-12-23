const ship=JSON.parse(document.querySelector('#record').textContent)
const {profile:p,rows,sisters}=ship
const photos=p.photos||[],battles=rows.filter(row=>row.battle)
const viewer=document.querySelector('dialog')
const mapLink='index.html#vessel-'+ship.id
if(new URLSearchParams(location.search).get('from')==='map'){
 document.querySelector('.back').href='index.html#resume'
}
const missing='<p>资料暂未收录。</p>'
let current=0
if(photos[p.cover]){
 const button=document.querySelector('.photo')
 document.querySelector('.hero').style.setProperty('--cover','url('+photos[p.cover].file+')')
 button.hidden=false
 button.textContent='◩　'+(p.coverLabel||photos[p.cover].date)+'　↗'
 button.onclick=()=>showPhoto(p.cover)
}
document.querySelector('footer .wrap').innerHTML='史料索引　 '+(p.sources?.length?
 p.sources.map(([name,url])=>`<a href="${url}">${name}</a>`).join('　'):'暂未收录')
function showPhoto(n){
 current=(n+photos.length)%photos.length
 const {file,date,title,url,source}=photos[current]
 const original=document.querySelector('#original')
 original.src=file;original.alt=title
 document.querySelector('#credit').innerHTML=`<b>${current+1} / ${photos.length}　${date}</b>　${title}<br><a target="_blank" rel="noopener" href="${url}">${source} ↗</a>`
 if(!viewer.open)viewer.showModal()
}
viewer.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')showPhoto(current+(e.key==='ArrowLeft'?-1:1))
}
viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
function photo(i){
 const {file,date,title}=photos[i]
 return `<button class="print" onclick="showPhoto(${i})"><img src="${file}" alt="${title}"><span>${date}　↗</span>${title}</button>`
}
function facts(data){
 return '<dl>'+data.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
}
function basic(){
 const hits=battles.filter(row=>row.damaged).length
 const stats=[...(p.stats||[['服役年份',ship.years]]),['收录战役',battles.length+' 场']]
 if(hits)stats.push(['重点受损记录',hits+' 次'])
 const info=[['舰名',ship.name+' · '+ship.english],...(p.facts||[['所属',ship.navy],['舰级',ship.shipClass],['服役年份',ship.years]])]
 const links=sisters.map(([id,name,hull])=>`<a href="index.html#vessel-${id}">${name}　${hull} ↗</a>`).join('')
 return `<div class="stats">${stats.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')}</div>
 <div class="columns"><section><h2>舰籍资料</h2>${facts(info)}<a class="action" href="${mapLink}">在地图上查看生涯　→</a></section>
 <section><h2>${p.heading||'生涯简介'}</h2>${(p.paragraphs||[ship.summary]).map(s=>'<p>'+s+'</p>').join('')}
 ${p.honors?'<h3>舰队荣誉</h3><p>'+p.honors+'</p>':''}
 ${links?'<h3>同级舰 · 查看生涯</h3><div class="sisters">'+links+'</div>':''}
 </section></div>`
}
function specs(){
 const values=Object.entries(p.specs)
 return `<div class="columns"><section><h2>舰体与作战能力</h2>${values.length?facts(values):missing}
 ${p.note?'<p class="note">'+p.note+'</p>':''}
 ${(p.refits||[]).map(([title,body])=>'<h3>'+title+'</h3><p>'+body+'</p>').join('')}</section>
 <section><h2>舰形识别图</h2>${p.plans?.length?p.plans.map(photo).join(''):missing}</section></div>`
}
function historyView(combat){
 const events=combat?battles:[...rows,...(p.extra||[]).map(([date,title,story])=>({date,title,story}))].sort((a,b)=>a.date.localeCompare(b.date))
 const heading=combat?p.battleTitle||'已收录战役':p.historyTitle||'服役生涯'
 return `<section class="timeline"><h2>${heading}　<small>${events.length} 条</small></h2>
 ${events.map(({date,title,story,key,damaged,peers})=>`
 <div class="entry"><time>${date}</time><div><strong>${title}</strong>${combat&&damaged?'<mark>舰体受损</mark>':''}<p>${story}</p>${combat&&peers.length?'<small>本站另收录　'+peers.join('、')+'</small>':''}</div>${key?'<a href="'+mapLink+'/'+encodeURIComponent(key)+'">地图定位 ↗</a>':''}</div>`).join('')}</section>`
}
const pages=[
 ['overview','基本资料',basic],['specs','性能参数',specs],['history','服役生涯',()=>historyView(false)],
 ['battles','战役记录',()=>historyView(true)],['gallery','历史相册',()=>photos.length?'<h2>照片与识别图　<small>点击放大，方向键切换</small></h2><div class="gallery">'+photos.map((_,i)=>photo(i)).join('')+'</div>':missing]
]
function displayPage(){
 const tab=pages.find(row=>row[0]===location.hash.slice(1))||pages[0]
 if(viewer.open)viewer.close()
 document.querySelector('#tabs').innerHTML=pages.map(([key,name])=>`<a href="#${key}" ${key===tab[0]?'aria-current="page"':''}>${name}</a>`).join('')
 document.querySelector('#sheet').innerHTML=tab[2]()
 if(scrollY>document.querySelector('nav').offsetTop)scrollTo(0,document.querySelector('nav').offsetTop)
}
window.onhashchange=displayPage
displayPage()
