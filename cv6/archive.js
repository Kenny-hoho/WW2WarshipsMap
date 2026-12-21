const log=fleet[0][6]
const battles=log.filter(([key])=>places[key][3]==='战役')
const photos=[
 ['020679d','1936.10.03','下水后的企业号停在詹姆斯河','纽波特纽斯造船厂'],
 ['020603','1939.04.12','航行中的企业号，舰载机列于甲板','美国海军 · 80-G-463246'],
 ['020617','1939.04.27','穿越巴拿马运河，驶向太平洋','NavSource · NS020617'],
 ['g32225','1942.06.04','中途岛海战清晨，从彭萨科拉号眺望企业号','美国海军 · 80-G-32225'],
 ['020636','1943.07.02','甲板训练中的 F6F「地狱猫」战斗机','美国海军 · 80-G-74510'],
 ['020695','1943.08.04','舰艇识别手册 · 侧视与俯视','美国海军 · ONI 54-R，第 4 号增补'],
 ['020695a','1943.08.04','舰艇识别手册 · 侧面线图与多角度照片','美国海军 · ONI 54-R，第 4 号增补'],
 ['020696','1943.11.01','大修后以 23 节航速驶过华盛顿州沿海','美国海军舰船局 · NS020696'],
 ['020641','1945.03.13','着舰指挥官用信号板引导战斗机降落','W. T. Stillman · NS020641'],
 ['020608','1945.05.14','冲绳战役中弹瞬间，摄于华盛顿号','美国海军 · NS020608']
]
const viewer=document.querySelector('dialog')
let current=0
function showPhoto(n){
 current=(n+photos.length)%photos.length
 const [id,date,title,source]=photos[current]
 const href=current===3?'https://www.ibiblio.org/hyperwar/OnlineLibrary/photos/images/g30000/g32225c.htm':
  'https://www.navsource.net/archives/02/'+(current<3?'06':'06a')+'.htm#'+id
 const original=document.querySelector('#original')
 original.src='cv6/'+id+'.jpg';original.alt=title
 document.querySelector('#credit').innerHTML=`<b>${current+1} / ${photos.length}　${date}</b>　${title}<br><a target="_blank" rel="noopener" href="${href}">${source} ↗</a>`
 if(!viewer.open)viewer.showModal()
}
viewer.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')showPhoto(current+(e.key==='ArrowLeft'?-1:1))
}
viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
function photo(i){
 const [id,date,title]=photos[i]
 return `<button class="print" onclick="showPhoto(${i})"><img src="cv6/${id}.jpg" alt="${title}"><span>${date}　↗</span>${title}</button>`
}
function facts(rows){
 return '<dl>'+rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
}
function basic(){
 const hits=battles.filter(([k])=>['东','圣','冲'].includes(k)).length
 return `<div class="stats">${[['服役时长','8 年 9 个月'],['战斗之星','20 枚'],['收录战役',battles.length+' 场'],['重点受损记录',hits+' 次']].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')}</div>
 <div class="columns"><section><h2>舰籍资料</h2>${facts([
 ['舰名','企业号 · USS Enterprise'],['所属','美国海军 · 太平洋舰队（战时）'],['舰级','约克城级二号舰'],['建造厂','纽波特纽斯造船与干船坞公司'],
 ['铺设龙骨','1934.07.16'],['下水','1936.10.03'],['服役','1938.05.12 · 诺福克'],['退役','1947.02.17 · 纽约'],['除籍','1956.10.02'],['最终结局','1958 年售出拆解']
 ])}<a class="action" href="index.html#ship-0">在地图上查看生涯　→</a></section>
 <section><h2>大 E 的太平洋航程</h2><p>水兵们称她为「大 E」。1941 年 12 月 7 日，企业号正在从威克岛返航。第二天，她驶入遭到袭击的珍珠港，补给后又很快出海。</p>
 <p>不到一年，两艘同级舰先后沉没。企业号在圣克鲁斯海战负伤后，一边抢修，一边重返瓜达尔卡纳尔岛附近海域。到战争末期，她已能在夜间派出机群搜索目标、掩护舰队。</p>
 <h3>舰队荣誉</h3><p>企业号获得 20 枚战斗之星，同时获授总统部队嘉奖和海军部队嘉奖。战役和受损统计仅计算本页收录的记录。</p>
 <h3>同级舰 · 查看生涯</h3><div class="sisters">${[1,2].map(i=>`<a href="index.html#ship-${i}">${fleet[i][0]}　${fleet[i][2]} ↗</a>`).join('')}</div>
 </section></div>`
}
function specs(){
 return `<div class="columns"><section><h2>舰体与作战能力</h2>${facts([
 ['排水量','19,800 长吨'],['舰长','246.74 米（809 英尺 6 英寸）'],['舰宽','25.32 米'],['最大宽度','34.75 米'],['吃水','8.53 米'],['航速','33 节（约 61 公里 / 小时）'],['编制人数','2,919 人'],['舰载机','80 架'],['主要火炮','8 门 127 毫米炮']
 ])}<p class="note">采用美国海军舰史辞典条目开头的参数。英制尺寸换算至米，舰载机编成、人员和防空武器随任务与改装变化。</p>
 <h3>1943 年 · 普吉特湾大修</h3><p>夏季至秋季，企业号在布雷默顿接受大修。舰桥增设平台，舰岛轮廓随之变化。可对照 8 月出版的识别图与 11 月的海试照片。</p>
 <h3>1945 年 · 夜间航空作战</h3><p>企业号搭载夜间航空队，在白天攻击机群起飞前出动侦察机，入夜后继续执行战斗巡逻和对地袭扰。</p></section>
 <section><h2>舰形识别图</h2>${photo(6)}${photo(5)}${photo(7)}</section></div>`
}
const extra=[
 ['1936.10.03','詹姆斯河下水','船体下水后，企业号继续在纽波特纽斯完成舾装。'],
 ['1938.05.12','在诺福克服役','首任舰长为牛顿·怀特上校。她是美国海军第七艘使用 Enterprise 舰名的军舰。'],
 ['1939.04.27','驶过巴拿马运河','从大西洋驶往太平洋，加入西海岸的舰队活动。'],
 ['1942.11','瓜达尔卡纳尔海战','圣克鲁斯海战后，企业号带着维修人员出海。舰载机利用亨德森机场接力作战，攻击日军舰船和运输队。'],
 ['1943.07','普吉特湾大修','进入布雷默顿船厂。秋季重返舰队后，参与吉尔伯特群岛作战。'],
 ['1945.01','夜间出击','在吕宋岛以北及南海执行夜间空中掩护、侦察和袭扰。'],
 ['1945.10','从太平洋返航','战争结束后，经巴拿马运河驶往纽约。随后参与“魔毯行动”，接运海外军人回国。'],
 ['1956.10.02','除籍','从美国海军舰艇名册中除名。'],
 ['1958','出售拆解','保存企业号的尝试未能成功，舰体最终出售拆解。']
]
function historyView(combat){
 const rows=(combat?battles:log).map(([key,date,story])=>[date,places[key][2],key==='退'?'在纽约退役，转入后备状态。':story,key])
 if(!combat)rows.push(...extra)
 rows.sort((a,b)=>a[0].localeCompare(b[0]))
 return `<section class="timeline"><h2>${combat?'太平洋战场 · 已收录战役':'从开工到拆解'}　<small>${rows.length} 条</small></h2>
 ${rows.map(([date,title,story,key])=>{
 const peers=combat?fleet.slice(1).filter(f=>f[6].some(row=>row[0]===key)).map(f=>f[0]):[]
 return `<div class="entry"><time>${date}</time><div><strong>${title}</strong>${combat&&['东','圣','冲'].includes(key)?'<mark>舰体受损</mark>':''}<p>${story}</p>${peers.length?'<small>本站另收录　'+peers.join('、')+'</small>':''}</div>${key?'<a href="index.html#cv6-'+encodeURIComponent(key)+'">地图定位 ↗</a>':''}</div>`
 }).join('')}</section>`
}
const pages=[
 ['overview','基本资料',basic],['specs','性能参数',specs],['history','服役生涯',()=>historyView(false)],
 ['battles','战役记录',()=>historyView(true)],['gallery','历史相册',()=>'<h2>照片与识别图　<small>点击放大，方向键切换</small></h2><div class="gallery">'+photos.map((_,i)=>photo(i)).join('')+'</div>']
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
