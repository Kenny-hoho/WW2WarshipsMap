// Exercise the real CLI in an isolated copy, using only ships already in the repository.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-test-data-'))
const file=name=>path.join(dir,name)
function run(command,expected='OK'){
 const r=spawnSync(process.execPath,['tools/data.mjs',command,'batch.json'],{cwd:dir,encoding:'utf8'})
 assert.equal(r.status,expected==='OK'?0:1,r.stderr)
 assert((r.stdout+r.stderr).includes(expected),r.stderr)
}
function batch(value){fs.writeFileSync(file('batch.json'),JSON.stringify(value))}
try{
 for(const name of ['tools','data','cv6','photos'])fs.cpSync(path.join(root,name),file(name),{recursive:true})
 const last=JSON.parse(fs.readFileSync(file('data/index.json'),'utf8')).slice(-2)
 const files=last.map(s=>'data/ships/'+s.country+'/'+s.id+'.json')
 const ships=files.map(f=>JSON.parse(fs.readFileSync(file(f),'utf8')))
 for(const f of files)fs.unlinkSync(file(f))
 run('build')
 const before=fs.readFileSync(file('data.js'),'utf8')
 const losses=JSON.parse(fs.readFileSync(file('data/wrecks.json'),'utf8'))
 batch({wrecks:[losses[0]]});run('preview','重复 ID')
 const invalid=losses.map((w,i)=>i?w:{...w,date:'1941.01.01'})
 fs.writeFileSync(file('data/wrecks.json'),JSON.stringify(invalid))
 run('build','沉舰与舰历末条记录不符')
 fs.writeFileSync(file('data/wrecks.json'),JSON.stringify(losses))
 const bad=structuredClone(ships)
 bad[1].events[0].date='1939.02.29'
 batch({ships:bad});run('import','无效日期')
 batch({ships:[...ships,ships[0]]});run('import','重复 ID')
 batch({ships:[{...ships[0],classId:'unknown'}]});run('import','找不到关联记录')
 batch({locations:[{id:'test',name:'坐标检查',lon:181,lat:20,kind:'驻泊'}]});run('preview','坐标越界')
 const sample=JSON.parse(fs.readFileSync(file('data/battles.json'),'utf8'))[0]
 for(const importance of [0,5,1.5,undefined]){
  batch({battles:[{...sample,id:'invalid-level',importance}]});run('preview','战役等级')
 }
 batch({ships});run('preview')
 assert.equal(fs.readFileSync(file('data.js'),'utf8'),before)
 assert(files.every(f=>!fs.existsSync(file(f))))
 run('import');run('check')
 for(const name of ['data.js','enterprise.html',...last.map(s=>s.page)]){
  const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r','')
  assert.equal(read(file(name)),read(path.join(root,name)))
 }
 run('import','重复 ID')
 console.log('批量导入、预览、错误拦截及迁移一致性测试通过')
}finally{
 fs.rmSync(dir,{recursive:true,force:true})
}
