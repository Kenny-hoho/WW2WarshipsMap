// Node 18+, no dependencies. Run from any directory.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=f=>fs.readFileSync(path.resolve(root,f),'utf8').replace(/^\uFEFF/,'')
const parse=f=>{try{return JSON.parse(read(f))}catch(e){throw Error(f+' '+e.message)}}
const format=v=>JSON.stringify(v,null,2)+'\n'
const [command='check',input]=process.argv.slice(2)
assert(['check','build','import','preview'].includes(command),'使用 check | build | preview 文件.json | import 文件.json')
const importing=['import','preview'].includes(command)
if(importing)assert(input,'请提供批量导入 JSON 文件路径')
const batch=importing?parse(path.resolve(input)):{}
const tables=['countries','classes','locations','battles','wrecks']
assert(Object.keys(batch).every(k=>[...tables,'ships'].includes(k)),'未知导入表')
if(importing)assert(Object.values(batch).some(a=>Array.isArray(a)&&a.length),'空导入')
const updates=new Map()
function text(s,key){
 assert(typeof s==='string'&&s.trim()&&!/[<>"&]/.test(s),key+' 需要非空纯文本，不能包含 HTML 特殊字符')
}
function url(s){assert(typeof s==='string'&&/^https:\/\/[^\s"'<>]+$/.test(s)&&new URL(s).hostname,'需要 HTTPS 来源网址')}
function date(s,partial=false){
 assert(typeof s==='string'&&/^\d{4}(\.\d{2}){0,2}$/.test(s)&&(partial||s.length===10),'日期格式错误 '+s)
 const [y,m=1,d=1]=s.split('.').map(Number)
 const v=new Date(Date.UTC(y,m-1,d))
 assert(v.getUTCFullYear()===y&&v.getUTCMonth()===m-1&&v.getUTCDate()===d,'无效日期 '+s)
}
function unique(rows,name){
 const map=new Map()
 for(const item of rows){
  const {id}=item
  assert(typeof id==='string'&&/^[\p{L}\d_-]+$/u.test(id)&&!Object.hasOwn(Object.prototype,id),name+' 非法 ID '+id)
  assert(!map.has(id),name+' 重复 ID '+id)
  map.set(id,item)
  text(item.name,id+'.name')
 }
 return map
}
function table(name){
 const file='data/'+name+'.json',rows=parse(file)
 if(name in batch){
  assert(Array.isArray(batch[name]),name)
  rows.push(...batch[name]);updates.set(file,format(rows))
 }
 return unique(rows,name)
}
function ref(map,id){assert(map.has(id),'找不到关联记录 '+id);return map.get(id)}
function specs(obj={}){
 assert(obj&&typeof obj==='object'&&!Array.isArray(obj),'specs 必须为对象')
 for(const [k,v] of Object.entries(obj)){text(k,'参数名');text(v,k)}
}
const countries=table('countries'),classes=table('classes'),locations=table('locations'),battles=table('battles')
for(const c of countries.values()){
 assert(/^[A-Za-z][A-Za-z0-9-]*$/.test(c.id),'国家目录名错误')
 text(c.english,c.id)
}
for(const c of classes.values()){
 ref(countries,c.country);text(c.english,c.id);text(c.type,c.id);specs(c.specs)
}
const places=Object.create(null)
for(const p of locations.values()){
 assert(Number.isFinite(p.lon)&&Math.abs(p.lon)<=180&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90,'坐标越界 '+p.id)
 text(p.kind,p.id)
 if(p.kind!=='战役')places[p.id]=[p.lon,p.lat,p.name,p.kind]
}
for(const b of battles.values()){
 const p=ref(locations,b.location)
 assert(!places[b.id],'战役和非战役事件 ID 冲突 '+b.id)
 date(b.date)
 if(b.period){
  const {start,end,source}=b.period
  date(start);date(end)
  if(source)url(source)
  assert(!b.detail&&start<=b.date&&b.date<=end,b.id+' 战役时段冲突或代表日越界')
 }
 if(b.detail){
  const {start,end,source}=b.detail
  date(start);date(end);url(source)
  assert(start<=b.date&&b.date<=end,b.id+' 代表日不在战役时段内')
  for(const k of ['course','result','impact'])text(b.detail[k],b.id)
 }
 assert(Number.isInteger(b.importance)&&b.importance>=1&&b.importance<=4,b.id+' 战役等级应为 1 至 4 的整数')
 for(const k of ['background','summary','shortName'])if(k in b)text(b[k],b.id)
 places[b.id]=[p.lon,p.lat,b.name,'战役']
}
const ships=[]
const directory='data/ships'
for(const country of fs.readdirSync(path.join(root,directory))){
 for(const file of fs.readdirSync(path.join(root,directory,country)).filter(f=>f.endsWith('.json'))){
  const ship=parse(directory+'/'+country+'/'+file)
  assert(file===ship.id+'.json'&&country===ref(classes,ship.classId).country,'舰船目录或文件名不匹配 '+file)
  ships.push(ship)
 }
}
if('ships' in batch){
 assert(Array.isArray(batch.ships),'ships 必须为数组')
 for(const s of batch.ships){
  const c=ref(classes,s.classId)
  updates.set(directory+'/'+c.country+'/'+s.id+'.json',format(s))
  ships.push(s)
 }
}
unique(ships,'ships')
ships.sort((a,b)=>a.order-b.order)
const fleet=[],catalog=[],archives=[]
function validateProfile(p){
 assert(p&&typeof p==='object'&&!Array.isArray(p),'profile 格式错误')
 specs(p.specs)
 for(const k of ['heading','honors','historyTitle','battleTitle','note','coverLabel'])if(k in p)text(p[k],k)
 for(const k of ['paragraphs','stats','facts','refits','extra','sources','photos','plans'])if(k in p)assert(Array.isArray(p[k]),k)
 for(const s of p.paragraphs||[])text(s,'paragraphs')
 for(const k of ['stats','facts','refits','extra','sources']){
  for(const row of p[k]||[]){
   assert(Array.isArray(row)&&row.length===(k==='extra'?3:2),k+' 列数错误')
   if(k==='extra')date(row[0],true)
   row.forEach((s,i)=>k==='sources'&&i===1?url(s):text(s,k))
  }
 }
 for(const pic of p.photos||[]){
  text(pic.title,'图片标题');text(pic.source,'图片来源');url(pic.url)
  if(/^\d{4}–\d{4}$/.test(pic.date))assert(pic.date.slice(0,4)<=pic.date.slice(5),'照片年份范围错误')
  else date(pic.date,true)
  assert(/^[\w/-]+\.(jpg|jpeg|webp|png)$/i.test(pic.file)&&!pic.file.startsWith('/')&&fs.existsSync(path.join(root,pic.file)),'图片不存在 '+pic.file)
 }
}
for(const [i,s] of ships.entries()){
 try{
  assert(/^[a-z][a-z0-9-]*$/.test(s.id)&&s.order===i,'id 必须为小写英文标识，order 从 0 连续且不可重复')
  for(const k of ['english','years','summary'])text(s[k],k)
  if(s.hull!=='')text(s.hull,'hull')
  const cls=ref(classes,s.classId),country=ref(countries,cls.country),p=s.profile??{}
  validateProfile(p)
  const photo=n=>{assert(Number.isInteger(n)&&p.photos?.[n],'无效图片引用 '+n);return p.photos[n]}
  if('cover' in p)photo(p.cover)
  for(const n of p.plans||[])photo(n)
  const seen=new Set(),log=[]
  assert(Array.isArray(s.events)&&s.events.length,'缺少事件')
  for(const e of s.events){
   assert(('battle' in e)!==('location' in e),'事件须且仅须指定 battle 或 location')
   const b='battle' in e?ref(battles,e.battle):null
   if(!b)assert(ref(locations,e.location).kind!=='战役','战役请使用 battle')
   const key=b?b.id:e.location,when=e.date??b?.date
   date(when);text(e.story,key)
   assert(!seen.has(key),'重复事件 '+key)
   assert(!log.length||when>=log.at(-1)[1],'时间倒序 '+when)
   if('archiveStory' in e)text(e.archiveStory,key)
   if('damaged' in e)assert(typeof e.damaged==='boolean','damaged 需为布尔值')
   seen.add(key);log.push([key,when,e.story])
  }
  const page=s.id==='enterprise'?'enterprise.html':'archive-'+s.id+'.html'
  const cover=p.photos?.[p.cover]??p.photos?.find((_,n)=>!p.plans?.includes(n))
  const portrait=cover&&[cover.file,cover.date+' · '+s.name]
  catalog.push({id:s.id,country:country.id,navy:country.name,type:cls.type,page,portrait})
  fleet.push([s.name,s.english,s.hull,cls.name,s.years,s.summary,log])
  archives.push({s,cls,country,p,log,page})
 }catch(e){throw Error(s.id+' '+e.message)}
}
// One final loss per ship. Reuse the career's final position and account.
const wrecks=[...table('wrecks').values()]
for(const w of wrecks){
 const i=catalog.findIndex(s=>s.id===w.id)
 assert(i>=0&&fleet[i][0]===w.name,'未知沉舰 '+w.id)
 const log=fleet[i][6],last=log.at(-1)
 date(w.date)
 assert(last[0]===w.event&&last[1]===w.date,'沉舰与舰历末条记录不符 '+w.id)
 assert(typeof w.postwar==='boolean'&&w.postwar===(w.date>'1945.09.02'),'战后分类错误 '+w.id)
 if(w.battle){
  ref(battles,w.battle)
  assert(log.some(([k])=>k===w.battle),'沉舰未参加关联战役 '+w.id)
 }
 for(const field of ['sea','cause','fate'])text(w[field],w.id)
 assert(['历史记录','海域示意','确认坐标'].includes(w.precision),'未知位置精度')
 url(w.source)
 if(w.survey)text(w.survey,w.id)
 if(w.surveyURL){url(w.surveyURL);text(w.survey,w.id)}
}
const output=new Map()
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const battleInfo=Object.fromEntries(battles)
output.set('data.js','// Generated by node tools/data.mjs build. Edit data/ instead.\n'+
 Object.entries({places,fleet,catalog,battleInfo,wrecks}).map(([k,v])=>'const '+k+'='+json(v)).join('\n')+'\n')
output.set('data/index.json',format(catalog.map(({id,country,page},i)=>({id,country,page,name:ships[i].name,hull:ships[i].hull}))))
const template=read('tools/archive.template.html')
const participants=new Map()
for(const {s,log} of archives)for(const [key] of log){
 if(!participants.has(key))participants.set(key,[])
 participants.get(key).push(s)
}
for(const {s,cls,country,p,log,page} of archives){
 const rows=log.map(([key,date,story],i)=>({
  key,date,story:s.events[i].archiveStory||story,title:places[key][2],
  battle:battles.has(key),damaged:s.events[i].damaged,
  peers:participants.get(key).filter(other=>other!==s).map(other=>other.name)
 }))
 const sisters=ships.filter(o=>o!==s&&o.classId===s.classId).map(o=>[o.id,o.name,o.hull])
 const data={id:s.id,name:s.name,english:s.english,summary:s.summary,years:s.years,
  navy:country.name,shipClass:cls.name,rows,sisters,profile:{...p,specs:{...cls.specs,...p.specs}}}
 const fields={name:s.name,hull:s.hull,navy:country.name,id:s.id,english:s.english,
  eyebrow:country.english+'　 /　 '+cls.english,subtitle:cls.name+cls.type+'　 ·　'+s.years.replace('–','—'),
  data:json(data)}
 output.set(page,template.replace(/{{(\w+)}}/g,(_,k)=>fields[k]))
}
if(command==='check'){
 for(const [file,body] of output)assert(read(file).replaceAll('\r','')===body.replaceAll('\r',''),file+' 未同步，运行 node tools/data.mjs build')
}else if(command!=='preview'){
 // Validate and render the complete batch before writing any source or site files.
 for(const [file,body] of [...updates,...output]){
  const dest=path.join(root,file)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.writeFileSync(dest,body)
 }
}
console.log(command+' OK · '+ships.length+' 艘 · '+classes.size+' 个舰级 · '+battles.size+' 场战役 · '+locations.size+' 个地点 · '+fleet.reduce((n,f)=>n+f[6].length,0)+' 条事件')
