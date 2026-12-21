/* Levels are screen pixels per degree. Naval landmarks take priority over
   the general Natural Earth gazetteer at the same level. */
const landmarks=[
 [0,'ocean',177,6,'太　平　洋'],[0,'ocean',80,-13,'印 度 洋'],[0,'ocean',-40,24,'大 西 洋'],
 [1,'country',107,40,'中　国'],[1,'country',137,39,'日 本'],[1,'country',135,-25,'澳 大 利 亚'],
 [1,'country',-108,42,'美 国'],[1,'country',100,60,'苏　联'],[1,'country',121,11,'菲律宾'],
 [4,'group',-155,18,'夏威夷群岛'],[5,'sea',149,-23,'珊 瑚 海'],
 [7,'island',-177.37,28.21,'中途岛'],[7,'island',166.62,19.29,'威克岛'],
 [8,'island',144.78,13.46,'关岛'],[9,'island',141.32,24.78,'硫磺岛'],
 [9,'port',-157.96,21.35,'珍珠港'],[9,'port',139.65,35.28,'横须贺'],
 [9,'port',132.55,34.24,'吴港'],[9,'port',121.51,31.24,'上海港'],
 [9,'port',120.97,14.59,'马尼拉'],[9,'port',-122.4,37.8,'旧金山'],
 [9,'port',-117.17,32.71,'圣迭戈'],[9,'port',-76.31,36.95,'诺福克'],
 [10,'port',103.85,1.27,'新加坡'],[10,'port',151.21,-33.85,'悉尼'],
 [10,'port',152.18,-4.2,'拉包尔'],[10,'port',166.44,-22.28,'努美阿'],
 [11,'island',127.83,26.5,'冲绳岛'],[12,'island',145.75,15.19,'塞班岛'],
 [12,'island',160.1,-9.62,'瓜达尔卡纳尔岛'],[12,'island',-169.53,16.73,'约翰斯顿岛'],
 [14,'port',129.72,33.16,'佐世保'],[14,'port',135.32,35.48,'舞鹤'],
 [14,'port',-157.87,21.31,'檀香山'],[14,'port',-76.44,36.99,'纽波特纽斯'],
 [16,'island',167.73,8.72,'夸贾林环礁'],[16,'island',151.83,7.4,'特鲁克群岛'],
 [18,'island',-166.28,23.77,'法属军舰礁'],[20,'island',-171.73,25.77,'莱桑岛'],
 [22,'island',-175.73,27.83,'珍珠和赫米斯环礁'],[24,'island',-178.3,28.42,'库雷环礁'],
 [24,'island',-158,21.48,'瓦胡岛'],[24,'island',-159.53,22.06,'考艾岛'],
 [24,'island',-156.33,20.8,'毛伊岛'],[24,'island',-155.53,19.62,'夏威夷岛'],
 [35,'island',-157.03,21.14,'莫洛凯岛'],[36,'island',-156.93,20.83,'拉奈岛'],
 [40,'port',-155.07,19.73,'希洛'],[50,'port',-156.47,20.89,'卡胡卢伊港']
]
const mapNames=landmarks.concat(gazetteer).sort((a,b)=>a[0]-b[0])
const widths=new Map()
const typeStyle={
 ocean:[22,'#badde09c',14], country:[15,'#ede9ce',21], sea:[14,'#acd9e2',72],
 group:[14,'#ede0b9',85], island:[13,'#f1e6c7',Infinity],
 port:[13,'#ffda93',Infinity],city:[12,'#dae3df',Infinity]
}
function drawNames(c,boxes,eventNames){
 const shown=new Set(),centerY=anchorY()
 const bottom=h
 c.save()
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 for(const [level,kind,lng,latitude,name] of mapNames){
  if(level>scale)break
  const [size,color,limit]=typeStyle[kind]
  if(scale>limit||shown.has(name))continue
  const y=centerY+(lat-latitude)*scale
  if(y<10||y>bottom-9)continue
  const x=available/2+wrap(lng-lon)*scale
  if(x<8||x>available-8)continue
  const port=kind==='port',city=kind==='city',point=port||city||kind==='island'
  if(port?!layers[4].checked:!layers[3].checked)continue
  if(eventNames.has(name)){
   if(port&&!boxes.some(([l,t,r,b])=>x>=l-5&&x<=r+5&&y>=t-5&&y<=b+5)){
    c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=2;c.stroke()
    boxes.push([x-5,y-5,x+5,y+5])
   }
   continue
  }
  const key=size+name,font=size+'px "Microsoft YaHei",sans-serif'
  if(!widths.has(key)){c.font=font;widths.set(key,c.measureText(name).width)}
  const a=widths.get(key)/2+5,b=size/2+4
  const offsets=point?[[-a-4,0],[a+4,0],[0,b+4],[0,-b-4]]:[[0,0]]
  for(const [dx,dy] of offsets){
   const u=x+dx,v=y+dy
   const l=Math.min(x-5,u-a),r=Math.max(x+5,u+a),t=Math.min(y-5,v-b),d=Math.max(y+5,v+b)
   if(l<2||r>available-2||t<2||d>bottom-2||boxes.some(([left,top,right,base])=>l<right&&r>left&&t<base&&d>top))continue
   boxes.push([l,t,r,d]);shown.add(name)
   if(point){
    c.beginPath();c.arc(x,y,port?4:2.2,0,2*Math.PI)
    c.strokeStyle='#132f3e';c.lineWidth=2.5;c.stroke();c.fillStyle=color;c.fill()
    if(port){c.beginPath();c.arc(x,y,2,0,2*Math.PI);c.fillStyle='#143447';c.fill()}
   }
   c.font=font;c.lineWidth=3;c.strokeStyle=kind==='ocean'?'#14374930':'#102e40bc'
   c.strokeText(name,u,v);c.fillStyle=color;c.fillText(name,u,v)
   break
  }
 }
 c.restore()
}
