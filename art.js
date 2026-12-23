// Generic type silhouettes, not reconstructions of individual ships.
function hull(type){
 if(type!=='航空母舰'){
  const heavy=type==='战列舰',cruiser=type==='巡洋舰'
  const guns=heavy?[45,83,220,253]:cruiser?[52,85,230]:[56,225]
  return `<g fill="currentColor"><path d="M5 56H295L270 79H42L24 73Z M100 56V42H115V29H128V42H187V56Z M144 47V21H159V47Z M174 46V${heavy?34:24}H186V46Z"/>
  <path fill="none" stroke="currentColor" stroke-width="3" d="M119 34V5M110 12H129M164 44V17"/>
  ${guns.map(x=>'<path transform="translate('+x+' 56) scale('+(x<150?-1:1)*(heavy?1:cruiser?.8:.6)+' 1)" d="M-12 0V-10H10L14 -7V0ZM9 -9L38 -17V-14L9 -6Z"/>').join('')}</g>`
 }

let windows=Array.from({length:28},(_,i)=>'<path d="M'+(40+i*8)+' 65h4v2h-4z"/>').join('')
return `<g fill="currentColor"><path d="M9 59L289 56L277 75L255 81H48L26 76Z M3 51H295V56H3Z M34 53V62H275V54Z"/>
<g><path d="M145 51V41H156V34H171V28H182V37H191V47H206V52Z M133 49V32H151V49Z M130 30H151V34H130Z M163 31V21H180V30Z"/>
<path fill="none" stroke="currentColor" stroke-width="2" d="M171 29V1M161 10H181M165 17H177M164 34L171 9L179 31M188 45V17M149 46L156 16M204 50L212 33M42 51V26M65 51V32M258 51V23"/>
<path d="M157 37H192V40H157Z M159 25H185V27H159Z M171 4l12 3-12 3Z"/></g>
${Array.from({length:7},(_,i)=>'<path transform="translate('+(20+i*16)+' 50)" d="M0 0L2 -6L5 -3H14V0Z"/>').join('')}
<g fill="#162e3c">${windows}</g></g>`
}
function showShipPhoto(figure,id){
 const {page,portrait}=catalog[id]
 if(!portrait){figure.outerHTML=scene(id);return}
 figure.className='ship-photo'
 figure.dataset.shipId=id
 const link=document.createElement('a'),img=new Image(),caption=document.createElement('figcaption')
 link.href=page+'#gallery'
 link.append(img,caption)
 figure.append(link)
 img.alt=portrait[1]
 caption.textContent=portrait[1]+'　查看相册 ↗'
 img.onerror=()=>{figure.outerHTML=scene(id)}
 img.src=portrait[0]
}
function scene(id){
let rnd=d3.randomLcg(47),waves='',cloud=''
for(let i=0;i<460;i++)waves+='<path stroke-width="'+rnd()*2+'" opacity="'+rnd()*.65+'" d="M'+rnd()*720+' '+(225+rnd()*85)+'h'+(rnd()*75)+'"/>'
for(let i=0;i<90;i++)cloud+='<ellipse cx="'+rnd()*720+'" cy="'+(70+rnd()*130)+'" rx="'+rnd()*160+'" ry="'+rnd()*22+'" opacity="'+rnd()*.28+'"/>'
return `<figure><svg viewBox="0 0 720 310" style="color:#192e36"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#708993"/><stop offset=".7" stop-color="#f6deb1"/></linearGradient><filter id="grain"><feTurbulence baseFrequency=".5" numOctaves="3" stitchTiles="stitch"/></filter></defs><path fill="url(#sky)" d="M0 0H720V310H0Z"/><circle fill="#ffe6b5" cx="524" cy="121" r="74"/><g fill="#fff3d8">${cloud}</g>
<path fill="#697c7a" d="M0 170L100 197L210 207L550 211L650 191L720 179V230H0Z"/><path fill="#294957" d="M0 212H720V310H0Z"/>
<g transform="translate(38 63) scale(2.12)">${hull(catalog[id].type)}</g><path fill="#fbe6be" d="M16 237L140 226L305 236L541 230L608 212L595 234L680 238L541 242Z"/><g stroke="#ede2cc">${waves}</g>
${[0,1,2].map(i=>`<path transform="translate(${89+i*74} ${45+i%2*33}) rotate(-12) scale(${1.2-i*.24})" fill="#263b43" d="M0 0l12 -2 -10 -13 5 0 17 12 14 1 4 -5 3 1 -2 7 -20 3 -16 12 -5 0 10 -13z"/>`).join('')}
<path filter="url(#grain)" opacity=".32" d="M0 0H720V310H0Z"/></svg><figcaption>舰影示意</figcaption></figure>`
}
