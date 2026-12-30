import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const habitats=[
 ['cabin','Mountain Cabin'],['apartment','Modern Apartment'],['beach','Tropical Beach'],['yard','Backyard'],['forest','Forest Sanctuary'],
 ['snow','Snowy Pines'],['autumn','Autumn Park'],['loft','Skyline Loft'],['playroom','Playroom'],['garden','Greenhouse'],['camp','Riverside Camp'],['orbit','Starship Lounge'],['reef','Aquarium Room'],
 ['farm','Countryside Farm'],['jungle','Jungle Falls'],['sky','Floating Island'],['metro','Miniature City'],['bunker','Underground Bunker'],
 ['zen','Japanese Garden'],['resort','Beach Resort'],['chalet','Mountain Lodge']
].map(([id,name])=>({id,name}))
const PI=Math.PI,TAU=2*PI, sin=Math.sin,cos=Math.cos, C=(v)=>new T.Color(v)
function canvas(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d',{willReadFrequently:true}),w,h)
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
function shade(c,x,y,r,a,b){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function grad(c,h,...colors){const g=c.createLinearGradient(0,0,0,h);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function path(c,pts,fill){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()
}
function disc(c,x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function grain(c,w,h,n,rnd){
 const img=c.getImageData(0,0,w,h),a=img.data
 for(let i=0;i<a.length;i+=4){let v=(rnd()-.5)*n;a[i]+=v;a[i+1]+=v;a[i+2]+=v}
 c.putImageData(img,0,0)
}
// A layered painted panorama beyond the 3D stage. All terrain and skyline silhouettes are seeded.
function panorama(rnd,city,beach,autumn,snow,river,sky){return canvas(2048,768,(c,w,h)=>{
 const sw=w,sh=h;w=3072;h=1152;c.scale(sw/w,sh/h)
 c.fillStyle=grad(c,h*.53,'#529aca','#a0d9ed','#fff6d2');c.fillRect(0,0,w,h)
 for(let i=0;i<60;i++){
  let x=rnd()*w,y=rnd()*h*.43;c.save();c.translate(x,y);c.scale(1,.23)
  for(let j=0;j<9;j++){let a=rnd()*200,b=rnd()*130,R=35+rnd()*115;disc(c,a,b,R,shade(c,a,b,R,'#fffff380','#fffcf000'))}c.restore()
 }
 const sx=w*.549,sy=h*.381
 disc(c,sx,sy,385,shade(c,sx,sy,385,'#fffde4','#ffefbf00'));disc(c,sx,sy,38,'#fffdf0')
 if(sky){
  c.fillStyle=grad(c,h,'#679eea','#a3d6f2','#ffe3cd','#b3d1f8');c.fillRect(0,0,w,h)
  for(let j=0;j<100;j++){
   let x=rnd()*w,y=482+rnd()*366
   for(let i=0;i<15;i++){let a=x+rnd()*221,b=y+rnd()*67,r=rnd()*78+21;disc(c,a,b,r,shade(c,a,b,r,'#fffef6e7','#fff3dc00'))}
  }
 }else if(city){
  for(let k=0;k<3;k++)for(let x=0;x<w;){
   let a=30+rnd()*95,y=355+k*68+rnd()*190
   c.fillStyle=['#a6c4ce','#7395a9','#48647b'][k];c.fillRect(x,y,a,500);c.fillRect(x+a*.28,y-16,a*.35,21)
   c.fillStyle='#f5f0d738';c.fillRect(x,y,a*.34,500)
   for(let i=5;i<a-5;i+=12)for(let j=y+7;j<780;j+=14){c.fillStyle=rnd()>.8?'#fff6c092':'#13294235';c.fillRect(x+i,j,6,8)}
   x+=a+rnd()*14
  }
 }else if(!beach){
  for(let k=0;k<3;k++){
   let line=[[0,h]]
   const ridge=x=>495+k*67+45*sin(x*.012+4*k)+37*sin(x*.021-3*k)+18*cos(x*.047+k*2)+7*sin(x*.12)+4*sin(x*.39)+36*cos(x*.005+k)
   for(let x=0;x<w+4;x+=3)line.push([x,ridge(x)+rnd()*5])
   path(c,[...line,[w,h]],['#abc6d0','#7fa5b6','#597f91'][k])
   for(let i=1;i<line.length;i++){const [x,y]=line[i],end=y+3+Math.max(0,495+k*30-y)*(.3+rnd()*.19)
    if(ridge(x+10)>y)path(c,[[x,y],[x+7,y+2],[x+27,end+60]],'#fbefde26')
    if(k<2&&end-y>8)path(c,[[x,y],[x+5,y-1],[x+18,end],[x+9,(end+y)/2]],k?'#e8efee82':'#fffaf0bd')
   }
  }
  function pine(c,x,y,s,f,light){
   c.fillStyle=f;c.fillRect(x-s*.013,y-s,s*.026,s)
   for(let i=1;i<21;i++){
    let v=y-s+i*s*.041,b=s*(.015+i*.009)*(.6+rnd()*.6)
    for(let side of [-1,1]){
     let a=side*b
     path(c,[[x,v-s*.07],[x+a*.55,v],[x+a,v+s*.044],[x+a*.74,v+s*.031],[x+a*.8,v+s*.047],[x,v+s*.033]],f)
     if(light&&side===1)path(c,[[x,v-s*.04],[x+a,v+s*.044],[x+a*.62,v+s*.025]],light)
    }
   }
  }
  for(let l=0;l<4;l++){
   let f=(autumn?['#bb8474','#ba7544','#af5432','#84372a']:['#608883','#47766c','#355f53','#224738'])[l]
   // Draw a small library of silhouettes once and reuse them for the treeline.
   const grove=Array.from({length:5},()=>{
    const tile=document.createElement('canvas');tile.width=136;tile.height=270
    pine(tile.getContext('2d',{willReadFrequently:true}),68,264,254,f,snow?'#fffcf0c7':l>1?'#dbdf9138':null)
    return tile
   })
   for(let x=-20;x<w+20;){
    let base=645+l*53+49*cos(x*.007+3*l)-24*sin(.012*x+l)
    let s=(55+17*l*l)*(.42+rnd()*.93)
    c.drawImage(grove[Math.floor(rnd()*5)],x-s*.266,base-s*1.04,s*.532,s*1.065);x+=s*.117+3
   }
  }
 }
 if(beach||river){
  let y=beach?552:663;c.fillStyle=grad(c,960,'#3878b2','#3e87a9','#2197ae','#65dace');c.fillRect(0,y,w,h-y)
  if(beach)for(let i=0;i<10;i++){let x=rnd()*w;path(c,[[x-160,y],[x-47,y-23],[x,y-46],[x+28,y-39],[x+124,y]],'#51969a')}
  for(let i=0;i<11000;i++){
   let x=rnd()*w,v=rnd()*380
   c.fillStyle=(Math.abs(x-sx)<rnd()*v*.69+15)?'#fff9e589':(rnd()>.5?'#ffffff57':'#004c701c')
   c.fillRect(x,y+v,rnd()*40,1+rnd()*v*.009)
  }
 }
 disc(c,sx,sy,590,shade(c,sx,sy,590,'#fff0b393','#fff7cc00'))
 grain(c,sw,sh,6,rnd)
})}
function observation(rnd,space){return canvas(2048,768,(c,w,h)=>{
 c.fillStyle=space?grad(c,h,'#0b0d30','#301947','#7153a2'):grad(c,h,'#8ef2e1','#007fa4','#001f54')
 c.fillRect(0,0,w,h)
 if(space){
  for(let i=0;i<47;i++){
   let x=rnd()*w,y=h*.34+.12*x+sin(x*.015)*36,r=rnd()*164+17
   disc(c,x,y,r,shade(c,x,y,r,'#c990e823','#9275dc00'))
  }
  for(let i=0;i<3300;i++){
   let x=rnd()*w,y=rnd()*h,r=rnd()*1.23+.16
   disc(c,x,y,r,i%3?'#dae5fcbd':'#fff8e5')
   if(i%17===0)disc(c,x,y,r*7,shade(c,x,y,r*7,'#d1d8f79f','#b9c9ff00'))
  }
  disc(c,936,334,148,shade(c,936,334,148,'#ffc067d6','#ffa14400'))
  const ring=(a,b)=>{
   for(let i=0;i<37;i++){
    c.beginPath();c.ellipse(936,334,i+85,18+i*.17,-.28,a,b)
    c.lineWidth=.92;c.strokeStyle=i%4?'#ffca9bbd':'#faebe6';c.stroke()
   }
  }
  ring(PI,TAU)
  c.save();c.beginPath();c.arc(936,334,68,0,TAU);c.clip()
  const col=shade(c,967,298,116,'#fff0c4','#9d495a');col.addColorStop(.68,'#ee8c61')
  disc(c,936,334,70,col)
  c.translate(936,334);c.rotate(-.28)
  for(let i=0;i<57;i++){c.fillStyle=i%2?'#a23d491e':'#fffcb124';c.fillRect(-70,rnd()*140-70,140,rnd()*4)}
  c.restore();ring(0,PI)
  disc(c,1121,371,17,shade(c,1131,364,28,'#a7eff5','#2b6097'))
  disc(c,1207,1178,747,shade(c,1207,1178,747,'#86dbf8','#74f6ff00'))
  c.save();c.beginPath();c.arc(1207,1178,728,0,TAU);c.clip()
  const planet=shade(c,1207,1178,728,'#13285f','#caeffb')
  planet.addColorStop(.89,'#20578d');planet.addColorStop(.98,'#529ad8')
  c.fillStyle=planet;c.fillRect(0,0,w,h)
  for(let i=0;i<160;i++)disc(c,700+rnd()*825,455+rnd()*47,rnd()*18,'#ffffff37')
  c.restore()
 }else{
  for(let i=0;i<29;i++){
   let x=rnd()*w;path(c,[[x,0],[x+rnd()*85,0],[x+406,541],[x+323,541]],grad(c,504,'#ffffff58','#e4fffc00'))
  }
  for(let j=0;j<4;j++){
   let fill=['#17769c','#12547d','#103557','#092540'][j]
   for(let x=0;x<w;x+=6){
    let y=450+30*j+sin(x*.021+j)*45+sin(x*.058+j)*22,r=3+rnd()*19
    disc(c,x,y,r,fill);c.fillStyle=fill;c.fillRect(x-4,y,9,h-y)
   }
  }
  for(let i=0;i<140;i++){
   const x=rnd()*w,y=398+rnd()*85
   for(let j=0;j<4;j++){
    let l=rnd()*56,f=i%3===0?'#137c76':i%2?'#13837a':'#df897b'
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+21,y-l*.5,x+l*.37-j*8,y-l)
    c.lineWidth=rnd()*4+1;c.strokeStyle=f;c.stroke()
   }
  }
  for(let i=0;i<350;i++)disc(c,rnd()*w,rnd()*h,rnd()*2,'#d0faff66')
 }
 grain(c,w,h,7,rnd)
})}

function woodTex(rnd){return canvas(512,256,(c,w,h)=>{
 c.fillStyle='#ecd8bf';c.fillRect(0,0,w,h)
 for(let j=0;j<450;j++){
  let y=rnd()*h;c.beginPath()
  for(let x=0;x<=w;x+=4){
   let v=y+sin(x*.024+y*.017)*2.35+sin(x*.064+y*.059)*.7+sin(x*.012+y*.2)*3
   v+=8*Math.exp(-((x-280)**2/4600+(y-120)**2/240))*Math.sign(y-120)
   c.lineTo(x,v+rnd()*.6)
  }
  c.strokeStyle=rnd()>.45?'#71391c25':'#ffeddc45';c.lineWidth=rnd()*1.6;c.stroke()
 }
 grain(c,w,h,22,rnd)
})}
function rugTex(rnd,modern){return canvas(1024,1024,(c,w,h)=>{
 const linen=modern?'#f7efe0':'#ffe8bf',amber=modern?'#de9f76':'#d89b56',green=modern?'#728f8b':'#728777',pine=modern?'#49616b':'#354f4a'
 c.translate(512,512)
 const ring=(r,width,f)=>{c.strokeStyle=f;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
 disc(c,0,0,511,linen)
 ring(495,20,green);ring(467,23,pine);ring(429,43,green);ring(401,9,amber);ring(381,10,green);ring(364,4,pine);ring(254,6,amber);ring(239,13,green);ring(217,3,green)
 for(let i=0;i<84;i++){
  c.rotate(TAU/84)
  const diamond=(y,w,h,f)=>path(c,[[-w,y],[0,y-h],[w,y],[0,y+h]],f)
  diamond(428,14,25,linen);diamond(428,6,12,amber);diamond(466,11,6,amber)
  if(i%3===0){diamond(307,29,42,green);diamond(307,17,28,linen);diamond(307,10,16,amber)}
  if(i%3===1){disc(c,12,307,5,amber)}
  if(i%6===0){diamond(147,22,50,amber);diamond(147,13,39,linen)}
 }
 for(let i=0;i<512;i+=1.95)ring(i,1.1,i%4<2?'#5e3b214a':'#ffffff64')
 grain(c,w,h,64,rnd)
})}
export function makeHabitat(scene,id='cabin'){
 const farm=id==='farm',jungle=id==='jungle',sky=id==='sky',metro=id==='metro',bunker=id==='bunker',zen=id==='zen',resort=id==='resort',chalet=id==='chalet'
 const space=id==='orbit',reef=id==='reef',loft=id==='loft',beach=resort||id==='beach',snow=id==='snow',yard=id==='yard',autumn=id==='autumn',river=id==='camp',city=id==='apartment'||id==='loft',cabin=id==='cabin',garden=id==='garden',playroom=id==='playroom',inside=city||cabin||garden||playroom||space||reef||bunker||zen
 let seed=2582;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const g=new T.Group();g.name='Habitat';scene.add(g)
 const fog=new T.FogExp2(0xffead3,inside?.021:.034);scene.fog=fog;scene.background=C(0xe3f1ee)
 const make=(geo,mat,x,y,z)=>{let m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m}
 const basic=(map,o)=>new T.MeshBasicMaterial({map,...o})
 const wood=woodTex(rnd),cloth=canvas(128,128,(c,w,h)=>{c.fillStyle='#fdfbf8';c.fillRect(0,0,w,h);for(let i=0;i<128;i+=2){c.fillStyle='#56290022';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}grain(c,w,h,49,rnd)})
 wood.wrapS=wood.wrapT=cloth.wrapS=cloth.wrapT=T.RepeatWrapping
 const mats={
  base:new T.MeshStandardMaterial({vertexColors:true,roughness:.76}),
  wood:new T.MeshStandardMaterial({vertexColors:true,map:wood}),
  cloth:new T.MeshStandardMaterial({vertexColors:true,map:cloth}),
  glow:basic(null,{vertexColors:true,toneMapped:false}),
  scenery:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
  stone:new T.MeshStandardMaterial({vertexColors:true,map:cloth,roughness:1}),
 }
 const batches={}
 function add(geo,x,y,z,col,key='base',rx=0,ry=0,rz=0){
  if(geo.index)geo=geo.toNonIndexed()
  geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))).translate(x,y,z)
  const n=geo.attributes.position.count,a=new Float32Array(n*3),color=C(col)
  for(let i=0;i<n;i++)color.toArray(a,i*3)
  geo.setAttribute('color',new T.BufferAttribute(a,3))
  ;(batches[key]??=[]).push(geo)
 }
 const box=(x,y,z,w,h,d,col,r=0,key='base',rx,ry,rz)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,col,key,rx,ry,rz)
 const ball=(x,y,z,w,h,d,col,key,rx,ry,rz)=>add(new T.SphereGeometry(1,key==='scenery'?8:12,key==='scenery'?6:9).scale(w,h,d),x,y,z,col,key,rx,ry,rz)
 const cyl=(x,y,z,r,b,h,col,key,rx,ry,rz)=>add(new T.CylinderGeometry(r,b,h,20),x,y,z,col,key,rx,ry,rz)
 function rod(a,b,r,col,key){
  let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),geo=new T.CylinderGeometry(r,r,v.length(),7)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
  add(geo,...p.lerp(q,.5).toArray(),col,key)
 }
 const radial=canvas(128,128,(c)=>{let f=shade(c,64,64,64,'#fffffff0','#ffffff00');f.addColorStop(.5,'#ffffff75');c.fillStyle=f;c.fillRect(0,0,128,128)})
 const shadowmat=basic(radial,{transparent:true,color:0x291409,depthWrite:false,opacity:.65})
 const shadows=[]
 const contact=(x,z,w,d,y=.014)=>{let p=new T.PlaneGeometry(w,d);p.rotateX(-PI/2);p.translate(x,y,z);shadows.push(p)}
 const halos=[]
 function halo(x,y,z,size,col,opacity){
  let s=new T.Sprite(new T.SpriteMaterial({map:radial,transparent:true,opacity,color:col,depthWrite:false,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.set(size,size,1);g.add(s);halos.push([s,opacity]);return s
 }
 const backdrop=make(new T.PlaneGeometry(51,19.125),basic(space||reef?observation(rnd,space):panorama(rnd,city||metro,beach,autumn,snow,river,sky),{fog:false,toneMapped:false}),0,1.35,-16)
 const light=new T.DirectionalLight(0xffe6bf,2.5);light.position.set(3.8,7,3.8);light.castShadow=true;light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.12,far:24});light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.015;light.shadow.bias=-.00025;light.shadow.radius=2
 const hemi=new T.HemisphereLight(0xfff3e0,0xffd3af,1.45),rim=new T.DirectionalLight(0xffe7bd,1.35)
 rim.position.set(2.8,3,-5);g.add(light,hemi,rim)
 let hearthLight,lampLight,water
 const fires=[],motions=[]
 const amber=0xe3b16f,brass=0xc89657,oak=0xc48750,walnut=0x764427,dark=0x392d27,ivory=0xffe7c2,sage=0x577d62
 function plant(x,y,z,s,pot=ivory,hang=false){
  cyl(x,y+s*.16,z,.2*s,.152*s,.32*s,pot)
  cyl(x,y+.285*s,z,.211*s,.21*s,.065*s,pot)
  cyl(x,y+.319*s,z,.19*s,.19*s,.01*s,dark)
  if(hang)for(let i=0;i<3;i++)rod([x+sin(i*TAU/3)*s*.2,y+s*.26,z+cos(i*TAU/3)*s*.2],[x,y+s*.97,z],.006,amber)
  if(!hang)contact(x,z,.7*s,.61*s,y+.014)
  for(let i=0;i<17;i++){
   let a=i*2.399,r=s*(.09+rnd()*.29),h=s*(.26+rnd()*.49),f=[0x648346,0x45775a,0x87a649,0x39664b,0xa2b854][i%5]
   let p=[x+r*sin(a),y+.27*s+h*.62,z+r*cos(a)]
   rod([x,y+.3*s,z],p,.009*s,sage)
   let geo=new T.SphereGeometry(1,6,5).scale(.074*s,.22*s,.031*s).rotateX(.48+rnd()*.95).rotateY(a)
   add(geo,...p,f)
   if(hang&&i%4===0){
    let l=s*(.36+rnd()*.8)
    rod(p,[p[0],p[1]-l,p[2]],.007,sage)
    for(let j=0;j<6;j++)ball(p[0]+.03*(j%2?1:-1),p[1]-l*j/6,p[2],s*.065,s*.082,s*.035,j%2?f:sage,'base',.4,0,j%2?-.6:.6)
   }
  }
 }
 function lamp(x,y,z,h){
  cyl(x,y+.045,z,.23,.25,.09,brass);cyl(x,y+h*.5,z,.027,.027,h,brass)
  cyl(x,y+h,z,.28,.405,.48,0xffdf9e,'glow')
  for(let s of [-1,1])cyl(x,y+h+s*.242,z,s>0?.285:.409,s>0?.285:.409,.015,brass)
  halo(x,y+h,z+.32,1.6,0xffad48,.3);contact(x,z,.93,.72,y+.013)
  lampLight=new T.PointLight(0xffbe66,3.3,3.5);lampLight.position.set(x,y+h-.29,z);g.add(lampLight)
 }
 function fireplace(x,z){
  // Broad schist chimney, deep iron insert, hand-split firewood and a timber mantel.
  box(x,2.3,z-.41,2.42,4.6,.77,0x534a41)
  const rocks=[0x938172,0xb1a292,0x816e5c,0x988976,0xab9278,0x86776b]
  for(let j=0;j<19;j++){
   let start=-1.24,h=.245
   while(start<1.23){
    let w=.33+rnd()*.55;if(1.24-start-w<.25)w=1.24-start
    box(x+start+w/2,h*(j+.5),z-.17+rnd()*.055,w-.012,h-.013,.52,rocks[Math.floor(rnd()*rocks.length)],.035,'stone',0,.014*(rnd()-.5),.025*(rnd()-.5))
    start+=w
   }
  }
  box(x,.72,z+.12,1.76,1.24,.16,0x342820,.064)
  box(x,.72,z+.214,1.59,1.06,.038,0x130f10,.035)
  box(x,.119,z+.17,2.78,.238,.99,0x887c6d,.035,'stone')
  box(x,1.55,z+.07,2.84,.195,.82,walnut,.038,'wood')
  box(x,1.69,z+.07,2.92,.092,.91,oak,.021,'wood')
  box(x,.663,z+.235,1.54,.824,.01,0x24100b)
  for(let i=0;i<7;i++){
   let a=(i-3)*.188
   cyl(x+a,.332+(i%2)*.065,z+.396,.086,.103,.38,0x442218,'wood',PI/2,.21*sin(i),0)
   cyl(x+a+.04*sin(i),.332+(i%2)*.065,z+.584,.065,.071,.01,i%2?0xaf4922:0x7e3117,'glow',PI/2,.21*sin(i),0)
  }
  const geo=new T.SphereGeometry(1,11,10),ps=geo.attributes.position
  for(let i=0;i<ps.count;i++){let v=(ps.getY(i)+1)/2;ps.setXYZ(i,ps.getX(i)*(1-v*.75)+v*v*.43,v,ps.getZ(i)*(1-v*.75))}
  const fm=[0xff6414,0xff9b24,0xffdc5e,0xffec9e].map(color=>basic(null,{color,toneMapped:false}))
  for(let i=0;i<23;i++){
   let a=rnd()-.5,j=i%4
   let f=make(geo,fm[j],x+a*1.16,.29,z+.28+j*.077);f.scale.set(.11+rnd()*.086,1,.084)
   fires.push([f,(.9-.85*Math.abs(a))*(1-j*.173),rnd()*10])
  }
  halo(x,.62,z+.66,2.38,0xff8116,.57);halo(x,.42,z+.72,1.22,0xffb63b,.66)
  hearthLight=new T.PointLight(0xff8b2d,4,4.1);hearthLight.position.set(x,.64,z+.88);g.add(hearthLight)
  for(let i=0;i<3;i++){
   let h=.2+rnd()*.19,px=x+.69+i*.14
   cyl(px,1.74+h/2,z+.28,.057,.057,h,ivory);ball(px,1.778+h,z+.28,.028,.049,.028,0xffca53,'glow')
   halo(px,1.778+h,z+.28,.34,0xffbc55,.54)
  }
  plant(x-.94,1.74,z+.18,.76)
  cyl(x,2.26,z+.176,.43,.43,.086,walnut,'wood',PI/2)
  cyl(x,2.26,z+.226,.376,.376,.03,ivory,'base',PI/2)
  for(let i=0;i<12;i++)ball(x+.315*sin(i*PI/6),2.26+.315*cos(i*PI/6),z+.246,.014,.015,.012,walnut)
  rod([x,2.26,z+.25],[x-.127,2.426,z+.25],.018,dark);rod([x,2.26,z+.25],[x+.22,2.43,z+.25],.012,dark)
  contact(x,z+.46,4.8,2.3)
 }
 function couch(x,z,w,col){
  contact(x,z,w*1.54,2.72);contact(x,z,w*1.31,1.98)
  for(let i of [-1,1])for(let j of [-1,1]){
   cyl(x+i*(w/2-.25),.165,z+j*.423,.086,.055,.33,walnut,'wood');contact(x+i*(w/2-.25),z+j*.423,.43,.35)
  }
  box(x,.355,z,w,.29,1.27,col,.107,'cloth')
  box(x,.87,z-.474,w-.04,.99,.371,col,.12,'cloth',-.1)
  for(let i of [-1,1]){
   box(x+i*(w/2-.149),.69,z+.018,.335,.83,1.236,col,.135,'cloth')
   box(x+i*(w-.64)*.25,.58,z+.135,w/2-.33,.248,1.018,C(col).multiplyScalar(1.19),.11,'cloth')
   box(x+i*(w-.64)*.25,1.026,z-.249,w/2-.306,.786,.343,C(col).multiplyScalar(1.12),.147,'cloth',-.172)
  }
  function cushion(px,cz,y,c,a,size,turn){
   const geo=new RoundedBoxGeometry(size,size,.26,3,.1),p=geo.attributes.position
   for(let j=0;j<p.count;j++){
    let u=p.getX(j)*2/size,v=p.getY(j)*2/size,b=p.getZ(j)
    p.setZ(j,b*(1.64-.5*u*u-.5*v*v));p.setX(j,p.getX(j)*(.91+.1*v*v));p.setY(j,p.getY(j)*(.91+.11*u*u))
   }
   geo.computeVertexNormals()
   add(geo,px,y,cz,c,'cloth',-.313,turn,a)
  }
  cushion(x-w/2+.66,z+.069,1.064,ivory,.243,.715,.29)
  cushion(x-w/2+.95,z+.29,.959,0xd78b34,-.14,.54,.12)
  cushion(x+w/2-.69,z+.116,1.024,0xcf7147,-.205,.68,-.29)
  // Contrasting woven blanket draped over the front.
  let throwgeo=new T.PlaneGeometry(.635,1.174,14,23),p=throwgeo.attributes.position
  for(let j=0;j<p.count;j++){
   let u=p.getX(j),v=p.getY(j),b=Math.max(0,.02-v)
   p.setXYZ(j,u+.025*sin(v*6),.722-b+.021*cos(u*29+v*3),.628-Math.max(v,0)+.04*cos(u*30)*b+.11*(1-Math.exp(-b*15)))
  }
  throwgeo.computeVertexNormals();add(throwgeo,x+.485,0,z,0xe8d0a6,'cloth')
  for(let i=0;i<23;i++)rod([x+.17+i*.028,.131+.018*cos(i*.7),z+.733],[x+.17+i*.028,.071,z+.737],.006,ivory)
 }
 function shelves(x,z,w=2.4,h=2.43){
  const c=city?0xa56843:oak
  box(x,h/2,z-.26,w,h,.12,walnut,0,'wood')
  for(let i of [-1,1])box(x+i*(w/2-.05),h/2,z,.096,h,.51,c,.008,'wood')
  const colors=[0xb75837,0x468078,0xb0b676,0x334d54,0xe1b95e,0xede2be]
  for(let j=0;j<4;j++){
   let y=.06+j*h/4
   box(x,y,z,w,.088,.56,c,.012,'wood')
   let left=x-w*.5+.13
   for(let i=0;i<7;i++){
    let bw=.095+rnd()*.084,bh=(.45+rnd()*.32)*h/4
    box(left+bw/2,y+.05+bh/2,z+.036,bw,bh,.32,colors[(i+j*2)%6],.007)
    box(left+bw/2,y+.05+bh*.78,z+.2,bw*.79,.022,.009,ivory)
    left+=bw+.014
   }
   if(j%2===0){
    ball(x+w*.27,y+.218,z,.154,.186,.148,j?0xc4693e:ivory)
    cyl(x+w*.27,y+.403,z,.071,.054,.185,j?0xc4693e:ivory)
   }else{
    box(x+.54,y+.239,z,.59,.39,.4,j===3?0xbca674:0x748983,.04,'cloth')
    box(x+.54,y+.264,z+.204,.138,.038,.016,dark,.008)
   }
  }
  box(x,h,z,w+.02,.112,.56,c,.017,'wood')
  plant(x-w*.218,h+.04,z,.772,0xbe7750)
  contact(x,z,w*1.3,1.29)
 }
 function observatory(){
  const steel=space?0x3c4d73:0x156275,trim=space?0x91aac0:0xbb9c73,neon=space?0x8febff:0x8eeccf
  box(0,-.17,0,14,.2,11,steel)
  for(let i=0;i<10;i++)for(let j=0;j<8;j++)box((i-4.5)*1.4,-.043,(j-3.5)*1.3,1.394,.086,1.293,space?0x8295b3:0x709ba4,.014)
  for(let s of [-1,1]){
   box(5.74*s,2.33,-4.63,3.396,4.66,.38,steel,.116)
   box(6.53*s,2.33,.15,.4,4.66,9.7,steel)
   box(4.04*s,2.23,-4.283,.39,4.57,.55,trim,.148)
   box(3.88*s,2.23,-4.065,.038,4.57,.039,neon,.01,'glow')
   for(let j=0;j<2;j++){
    let sy=j?3.351:.335
    box(3.665*s,sy,-4.26,.34,1.74,.474,trim,.09,'base',0,0,(j?1:-1)*s*.672)
    box(3.579*s,sy,-4.001,.039,1.66,.025,neon,0,'glow',0,0,(j?1:-1)*s*.672)
   }
  }
  box(0,.213,-4.504,13.3,.426,.695,steel,.057)
  box(0,.436,-4.374,13.4,.154,.811,trim,.061)
  box(0,3.765,-4.275,13.38,.5,.655,steel,.084)
  for(let y of [.405,3.568])box(0,y,-3.963,7.899,.025,.04,neon,.006,'glow')
  for(let j of [-1,1]){
   const x=j*3.167,z=-3.308
   if(space){
    box(x,.461,z,2.17,.897,.885,steel,.11)
    box(x,.716,z+.454,1.79,.053,.012,neon,.005,'glow')
    box(x,.971,z,2.295,.155,1.013,trim,.042,'base',.21)
    box(x,1.052,z,2.089,.083,.788,0x21314e,.017,'base',.21)
    for(let i=0;i<23;i++){
     let v=.232*sin(i)
     box(x+.079*(i-11),1.095-.209*v,z+v,.051,.016,.093,i%4?neon:0xff8666,0,'glow',.21)
    }
    box(x,1.57,z-.324,1.695,.973,.166,steel,.07,'base',-.1)
    box(x,1.58,z-.238,1.48,.779,.02,0x0a1831,.019,'base',-.1)
    for(let i=0;i<10;i++){
     const h=.083+rnd()*.464
     box(x+(i-4.5)*.124,1.287+h*.5,z-.187-h*.05,.083,h,.016,i%3?neon:0xff9866,.007,'glow',-.1)
    }
    contact(x,z,3.22,2.08)
   }else{
    plant(x,.018,z,2.17,0xf2c99a);plant(x+j*.754,.018,z+.287,1.446,0x388994)
    lamp(x-j*.583,0,z-.095,1.576)
   }
  }
  if(!space){
   const fish=canvas(128,76,c=>{
    path(c,[[31,36],[3,8],[10,38],[3,65]],'#ef932f');path(c,[[45,29],[44,4],[86,24]],'#fed456')
    c.fillStyle=grad(c,65,'#ffdc90','#fd7d1e');c.beginPath();c.ellipse(69,38,50,27,0,0,TAU);c.fill()
    for(let x of [39,69,91]){c.fillStyle='#fff5de';c.fillRect(x,14+(x===69?0:6),7,x===69?49:36)}
    disc(c,104,31,5,'#282631');disc(c,105,29,1.88,'#ffffff')
   })
   const m=basic(fish,{transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
   for(let i=0;i<19;i++){
    let f=make(new T.PlaneGeometry(.635,.377),m,0,.833+rnd()*2.453,-5.033-rnd()*4.125),sgn=i%3?1:-1,offset=rnd()*18,s=.432+rnd()*.845,y=f.position.y
    f.scale.set(s*sgn,s,s);motions.push(t=>{f.position.x=sgn*((offset+t*.423*s)%18-9);f.position.y=y+.083*sin(1.37*t+i);f.rotation.y=.41*sin(7.32*t+i)})
   }
  }
  ringFloor(2.36,steel,neon)
  lampLight=new T.PointLight(space?0x7edefe:0xa1efed,3.16,5.73);lampLight.position.set(0,1.54,-3.223);g.add(lampLight)
 }
 function ringFloor(r,col,edge){
  add(new T.CylinderGeometry(r,r+.045,.017,96),0,.008,0,col)
  for(let v of [r-.065,r-.22]){
   add(new T.RingGeometry(v-.013,v+.013,96),0,.02,0,edge,'glow',-PI/2)
  }
 }

 function indoor(){
  let base=loft?0x99735f:cabin?0xe1a669:city?0xe0b391:garden?0xc59162:0xf2c797
  box(0,-.114,0,14,.164,11,0x472b1a)
  for(let i=0;i<29;i++){
   let z=-4.42+i*.352,px=-6.7
   for(let j=0;j<5&&px<6.7;j++){
    let w=Math.min(6.7-px,j===0?1+rnd()*3.3:3.15+rnd()*2)
    box(px+w*.5,-.041,z,w-.004,.082,.351,C(base).multiplyScalar(.83+rnd()*.26),.005,'wood')
    px+=w
   }
  }
  const wall=loft?0x4d5f69:city?0xf3e2c6:garden?0xbdc9ac:playroom?0x95b6b4:0x995c39
  const win=city?3.19:2.36,frame=city?0x433d36:cabin?0x844b29:0xf3debe
  for(let side of [-1,1]){
   box(side*(win+2.7),2.7,-4.553,5.42,5.4,.18,wall)
   box(side*6.63,2.7,.2,.19,5.4,9.42,wall)
   if(cabin||garden){
    for(let i=0;i<19;i++)box(side*(win+2.19),.147+i*.293,-4.407,4.38,.291,.167,C(0xd18a51).multiplyScalar(.8+rnd()*.31),.017,'wood')
    for(let j=0;j<3;j++)box(side*6.35,2.6,-4+j*3.28,.39,5.2,.375,walnut,.013,'wood')
    if(side===1)for(let j=0;j<3;j++)box(0,4.58,-4+j*3.28,13.15,.49,.34,walnut,.015,'wood')
   }
   box(side*6.48,.12,0,.18,.24,9.28,frame,.013,'wood')
   box(side*(win+2.08),.103,-4.221,4.16,.206,.15,frame,.014,'wood')
   box(side*(win+.038),2.2,-4.21,.264,4.4,.373,frame,.021,'wood')
   box(side*(win-.106),2.2,-4.24,.055,4.4,.22,cabin?oak:frame,.004,'wood')
  }
  box(0,4.96,0,13.2,.15,10,wall)
  const bottom=city?.145:.572
  box(0,bottom/2,-4.4,win*2,bottom,.32,wall,.01,'wood')
  box(0,4.34,-4.4,win*2,1.32,.32,wall,.01,'wood')
  box(0,bottom,-4.249,win*2+.32,.136,.61,frame,.019,'wood')
  box(0,bottom+.076,-4.22,win*2+.48,.034,.75,cabin?oak:ivory,.009,'wood')
  box(0,3.693,-4.249,win*2+.32,.216,.57,frame,.018,'wood')
  for(let j=0;j<4;j++){
   const x=(j-1.5)*win*.385
   box(x,city?1.92:2.12,-4.304,.072,city?3.62:3.22,.169,frame,.004,'wood')
  }
  for(let y of garden?[1.05,1.64,2.23,2.82]:city?[2.84]:[1.46,2.44]){
   box(0,y,-4.296,win*2,.054,.125,frame,.004,'wood')
   box(0,y+.029,-4.287,win*2,.008,.139,cabin?amber:ivory,0,'wood')
  }
  if(cabin){
   // The exterior railing sits in front of the mountain ridge.
   box(0,.705,-5.41,12,.102,.174,0xaa7748,.014,'wood')
   for(let i=-12;i<=12;i++)box(i*.513,.28,-5.412,.061,.84,.065,0x926443,0,'wood')
   fireplace(-3.711,-3.464)
   couch(4.03,-3.026,3.353,0x63877a);lamp(2.011,0,-3.473,1.89)
   plant(-1.84,0,-3.225,1.432,0xc47349)
   plant(-1.465,.68,-4.14,.575,ivory);plant(1.81,2.44,-4,.84,0xc5693d,true)
   plant(-2,2.169,-4,.625,0xf5d5a0,true)
   shelves(4.1,-3.97,2.36,2.336)
   // Log cradle.
   box(-5.379,.28,-3.04,.764,.546,.746,walnut,.026,'wood')
   for(let i=0;i<7;i++)cyl(-5.56+(i%3)*.185,.56+Math.floor(i/3)*.15,-3.063,.095,.112,.72,0xcb985b,'wood',PI/2)
   plant(4.74,0,-1.235,2.195,ivory)
  }else{
   const accent=loft?0xbb7544:city?0x698e90:garden?0x75875a:0xe1a557
   couch(3.46,-3.082,3.68,accent);lamp(1.78,0,-3.677,1.943)
   shelves(-3.878,-3.947,2.382,playroom?1.904:2.314)
   plant(-2.557,0,-2.916,1.798,cabin?0xb77141:ivory);plant(4.798,0,-1.22,2.316,0x957d64)
   if(garden||playroom){
    for(let j=0;j<7;j++)plant(-1.23+j*.409,.69,-4.148,.48+rnd()*.41,j%2?ivory:0xc47246)
    plant(1.59,2.176,-3.933,.97,ivory,true);plant(-1.83,2.44,-3.934,.77,oak,true)
   }
   if(playroom){
    for(let i=0;i<12;i++){
     let x=(i-5.5)*.483,y=2.84+.057*x*x
     rod([x-.242,y-.07*x,-3.61],[x+.24,y+.07*x,-3.61],.014,ivory)
     cyl(x,y-.172,-3.61,.23,0,.344,[0xde8158,0xefca80,0x8fa699,0x79a9ba][i%4],'base',0,.2)
    }
    for(let j=0;j<5;j++)for(let i=0;i<4-j;i++)box(-3.75+i*.367+j*.18,.18+j*.353,-2.648,.345,.35,.35,[0xbac975,0xeba359,0x68b4bb,0xec7e68][(i+j)%4],.03)
   }
   if(city){
    if(!loft)for(let i of [-1,1])for(let j=0;j<7;j++){
     let x=i*(2.741+j*.076),z=-3.896
     let geo=new T.PlaneGeometry(.158,4.116,5,7),p=geo.attributes.position
     for(let v=0;v<p.count;v++){let a=p.getX(v),b=p.getY(v)
      p.setXYZ(v,a*(1-.255*cos(b*1.8))+.061*sin(b*1.55)*i,b,.097*sin(j*2.12+a*21)+.04*cos(b))
     }
     geo.computeVertexNormals();add(geo,x,2.105,z,j%2?0xd3bca0:ivory,'cloth')
    }
    for(let x of [3.933,4.88]){
     box(x,2.312,-4.331,.864,1.08,.087,walnut,.02,'wood')
     box(x,2.312,-4.277,.797,1.01,.03,ivory)
     box(x,2.312,-4.256,.637,.871,.022,x>4?0xb8c3ad:0xd38353)
     cyl(x,2.381,-4.231,.223,.223,.024,ivory,'base',PI/2)
    }
   }
  }
  // Hand-tufted circular rug and a feathered grounding shadow.
  contact(0,0,6.93,6.93,.004)
  cyl(0,.008,0,2.428,2.437,.016,cabin?0xa0723c:0x746747,'cloth')
  const rug=make(new T.CircleGeometry(2.426,104),new T.MeshStandardMaterial({map:rugTex(rnd,!cabin),roughness:1}),0,.017,0)
  rug.rotation.x=-PI/2;rug.receiveShadow=true
  // Soft sunlight raking across the floor from the tall window.
  const sunmap=canvas(512,512,(c,w,h)=>{
   c.filter='blur(5px)';c.fillStyle='#ffebbf'
   c.transform(1,0,-.52,1,124,0)
   for(let i=0;i<5;i++)for(let j=0;j<3;j++)c.fillRect(109+i*61,29+j*130,57,119)
   c.filter='none';c.globalCompositeOperation='destination-in'
   c.fillStyle=grad(c,h,'#ffffff00','#ffffffa0','#ffffffff','#ffffff00');c.fillRect(-200,0,1100,h)
  })
  const patches=make(new T.PlaneGeometry(8,7.5),basic(sunmap,{depthWrite:false,blending:T.AdditiveBlending,transparent:true,opacity:.31}),-.965,.025,-.56)
  patches.rotation.x=-PI/2;motions.push((t,night,weather)=>{patches.material.opacity=.32*(1-night)*(weather==='clear'?1:.12)})
 }
 function zenRoom(){
  // Woven tatami, shoji screens and an open viewing deck.
  box(0,-.042,0,14,.081,11,0x544739)
  for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++)box(i*1.21,-.016,j*2.42,1.176,.037,2.404,i%2?0xdbc995:0xc3ba87,0,'cloth')
  for(let s of [-1,1]){
   const x=4.546*s
   box(6.54*s,2.24,-.55,.23,4.48,9.3,walnut,0,'wood')
   box(x,2.03,-4.631,3.617,4.07,.14,ivory,0,'base')
   for(let i=-5;i<=5;i++)box(x+i*.355,2.04,-4.52,.044,4.08,.087,walnut,0,'wood')
   for(let j=1;j<9;j++)box(x,j*.442,-4.48,3.59,.044,.076,walnut,0,'wood')
   for(let y of [.16,3.39])box(x,y,-4.369,3.62,.32,.27,walnut,.014,'wood')
   box(2.861*s,2.07,-4.411,.245,4.14,.317,walnut,.013,'wood')
   for(let i=0;i<5;i++){
    let px=(1.97+i*.28)*s,pz=-6.05-rnd()*1.23,h=3.38+rnd()*1.86
    cyl(px,h*.5-.69,pz,.053,.093,h,0x80a04e)
    for(let j=0;j<8;j++)cyl(px,j*.48,pz,.088,.088,.051,0x607d47)
    for(let j=0;j<6;j++)ball(px+.19*sin(j*3),1.3+rnd()*1.88,pz,.064,.032,.31,j%2?sage:0x7da046,'base',-.47,rnd()*3)
   }
   const lx=2.35*s
   rod([lx,3.76,-3.974],[lx,2.69,-3.974],.013,dark)
   ball(lx,2.383,-3.974,.262,.361,.262,0xffbe87,'glow')
   for(let j=-4;j<=4;j++)cyl(lx,2.383+j*.074,-3.974,.267*Math.sqrt(1-j*j*.042),.267*Math.sqrt(1-j*j*.042),.014,0xb35428)
   for(let j of [-1,1])cyl(lx,2.383+j*.349,-3.974,.093,.113,.08,dark)
   halo(lx,2.36,-3.684,1.57,0xffae4e,.363)
   box(3.55*s,.191,-3.416,2.315,.162,1.084,walnut,.046,'wood')
   for(let j of [-1,1])box(3.55*s+j*.88,.059,-3.41,.08,.139,.94,walnut,.008,'wood')
   contact(3.55*s,-3.41,3.46,1.85)
   if(s<0){
    cyl(-3.54,.391,-3.3,.397,.347,.227,0x345c5c)
    rod([-3.54,.48,-3.3],[-3.727,1.068,-3.3],.086,walnut)
    rod([-3.727,1.05,-3.3],[-3.45,1.486,-3.3],.068,walnut)
    rod([-3.72,1.016,-3.3],[-4.154,1.223,-3.3],.039,walnut)
    for(let j=0;j<13;j++)ball(-3.724+sin(j*2)*.441+rnd()*.209,.978+j*.045,-3.304+.186*sin(j*6),.296,.156,.214,j%2?0x456745:0x708648)
   }else{
    ball(3.78,.475,-3.2,.245,.196,.21,0x4f6e6a);cyl(3.78,.64,-3.2,.164,.19,.088,0x658783)
    ball(3.78,.718,-3.2,.045,.058,.045,brass);rod([3.624,.496,-3.2],[3.42,.662,-3.2],.049,0x4f6e6a)
    for(let i=0;i<3;i++)cyl(2.893+i*.217,.351,-3.213,.078,.057,.151,ivory)
    box(3.48,.077,-2.556,1.021,.15,.518,0xb65739,.074,'cloth')
   }
  }
  box(0,.066,-4.691,5.837,.132,.47,oak,.015,'wood')
  const pond=make(new T.PlaneGeometry(15,10),new T.MeshStandardMaterial({color:0x48999b}),0,-.293,-9.562)
  pond.rotation.x=-PI/2
  for(let i=-12;i<=12;i++){
   let x=i*.279,y=.422-.045*x*x
   box(x,y,-7.557,.292,.111,1.279,0xb04426,.016,'wood',0,0,-.09*x)
   for(let s of [-1,1]){
    if(i%3===0)cyl(x,y+.23,-7.557+s*.543,.041,.055,.44,0xb54929)
    box(x,y+.454,-7.557+s*.543,.304,.073,.094,0xb54929,.012,'base',0,0,-.09*x)
   }
  }
  for(let i=0;i<54;i++){
   let x=-2.865+rnd()*4.22
   ball(x,3.087-.143*x+rnd()*1.076,-8.54+rnd(),.643,.544,.434,[0xfeb2ab,0xe98e99,0xffdcce][i%3],'scenery')
  }
 }
 function bunkerRoom(){
  const slate=0x495558,gray=0x7a8a86,orange=0xd57732
  box(0,-.076,0,14,.152,12,slate);box(0,2.43,-4.836,13.54,4.86,.461,slate)
  for(let s of [-1,1]){
   box(s*6.65,2.43,0,.29,4.86,11,slate)
   for(let j=0;j<5;j++)box((2.025+j*.976)*s,1.833,-4.411,.96,3.663,.24,gray,.043,'stone')
   for(let y of [.422,.636,2.779,2.993])cyl(3.914*s,y,-4.08,.083,.083,4.369,y<1?slate:orange,'base',0,0,PI/2)
   for(let j=0;j<4;j++)box((2.024+j*1.186)*s,2.898,-4.066,.086,.61,.265,slate,.013)
   box(2.853*s,2.303,-4.06,1.511,.178,.192,slate,.052)
   box(2.853*s,2.285,-3.956,1.343,.104,.051,0xfee9b4,.033,'glow')
   halo(2.853*s,2.28,-3.88,2.256,0xffdda3,.3)
   for(let j=0;j<3;j++){
    let px=(3.319+.975*(j%2))*s,y=.428+(j===2?.862:0)
    box(px,y,-3.429,.953,.858,.919,j%2?0x8e774c:0x7e8b5a,.053)
    for(let k of [-1,1])box(px+k*.35,y,-3.429,.086,.893,.962,slate,.024)
    box(px,y+.212,-2.958,.381,.081,.048,dark,.014)
    box(px,y-.022,-2.967,.466,.199,.02,ivory,.016)
    for(let k=0;k<7;k++)box(px-.153+k*.052,y-.022,-2.953,.024,.136,.011,slate)
   }
   contact(3.84*s,-3.37,3.382,1.965)
   box(s*3.614,.005,0,.06,.009,6.61,0xe2b443)
   for(let j=0;j<21;j++)box(3.962*s,.006,j*.29-3,.481,.012,.146,0xe2b443,0,'base',0,s*.304)
  }
  // Heavy hatch and radial release wheel.
  cyl(0,1.516,-4.436,1.495,1.495,.65,0x354344,'base',PI/2)
  cyl(0,1.516,-4.072,1.332,1.332,.245,gray,'base',PI/2)
  cyl(0,1.516,-3.928,1.18,1.18,.051,slate,'base',PI/2)
  for(let i=0;i<16;i++){
   let a=i*TAU/16
   cyl(sin(a)*1.261,1.516+1.261*cos(a),-3.904,.052,.052,.089,0xa7b8b2,'base',PI/2)
  }
  add(new T.TorusGeometry(.492,.046,9,36),0,1.666,-3.756,orange)
  for(let i=0;i<3;i++)box(0,1.666,-3.756,.993,.06,.06,orange,.021,'base',0,0,i*PI/3)
  cyl(0,1.666,-3.828,.138,.138,.319,orange,'base',PI/2)
  lampLight=new T.PointLight(0xffbf68,3.4,4.774);lampLight.position.set(-2.3,2.391,-3.341);g.add(lampLight)
  ringFloor(2.61,0x455054,0xdab265)
 }
 function miniature(){
  // A tiny city around a pet-sized green.
  box(0,-.067,0,19,.123,16,0x4b545c)
  box(0,-.017,0,7.72,.047,4.91,0x97bd77,.014,'cloth')
  for(let s of [-1,1]){
   box(3.826*s,.014,0,.093,.028,4.894,ivory)
   box(0,.014,2.423*s,7.63,.028,.073,ivory)
   for(let i=-17;i<=17;i++)box(i*.461,.004,s*2.99,.207,.011,.025,ivory)
   for(let j=-12;j<=12;j++)box(4.46*s,.004,j*.463,.023,.011,.226,ivory)
   for(let j=0;j<8;j++)box(s*3.78,.008,-2.536-j*.129,.459,.013,.057,ivory)
   for(let j=0;j<8;j++){
    let x=(.745+j*.876)*s
    cyl(x,.301,-3.566,.021,.031,.61,0x425967)
    ball(x,.638,-3.566,.076,.087,.071,0xffebb2,'glow');halo(x,.641,-3.565,.476,0xffbe62,.35)
    if(j%2)cyl(x+.369,.165,-3.555,.036,.048,.349,walnut)
    if(j%2)ball(x+.369,.466,-3.555,.16,.218,.147,0x5c9b4b)
   }
  }
  const colors=[0xdf935b,0x538782,0xa46050,0x6f93ab,0x8189ae,0xd1a563]
  for(let k=0;k<2;k++)for(let j=-9;j<=9;j++){
   const x=j*.931+.063*k,z=-4.246-1.37*k,h=.58+rnd()*.937+k*.938+Math.min(1.1,Math.abs(j)*.131)
   box(x,h/2,z,.82,h,.896,colors[Math.floor(rnd()*6)],.025)
   box(x,h+.048,z,.879,.091,.937,ivory,.014)
   box(x,h+.157,z-.193,.249,.153,.272,0x657582)
   if(j%3===0)cyl(x,h+.38,z-.193,.01,.013,.37,0x63686e)
   for(let a=0;a<3;a++)for(let y=.326;y<h-.051;y+=.283)box(x+(a-1)*.232,y,z+.455,.147,.172,.014,rnd()>.69?0xffd98a:0x345571)
   box(x,.126,z+.458,.22,.254,.016,0x425668)
  }
  const car=(color)=>{
   const unit=new T.Group();g.add(unit)
   const part=(geo,col,x,y,z)=>{let m=new T.Mesh(geo,new T.MeshLambertMaterial({color:col}));m.position.set(x,y,z);unit.add(m);return m}
   part(new RoundedBoxGeometry(.486,.133,.245,1,.038),color,0,.118,0)
   part(new RoundedBoxGeometry(.273,.114,.216,1,.039),0x36475d,-.021,.218,0)
   for(let j of [-1,1])part(new T.CylinderGeometry(.059,.059,.261,10),dark,j*.145,.061,0).rotation.x=PI/2
   return unit
  }
  for(let i=0;i<4;i++){
   let obj=car([0xce4431,0x4189d9,0xffcc4e,0x80c4bf][i]),s=i%2===0?1:-1
   obj.position.z=-2.986+s*.245;obj.rotation.y=s===1?0:PI
   motions.push(t=>{obj.position.x=((t*(.644+.099*i)+i*4.375)%17.5-8.75)*s})
  }
 }
 function farmstead(x,z,isCabin){
  const wall=isCabin?0xb26d41:0xb94332,roof=isCabin?0x3f5756:0x465560,border=isCabin?0x894b27:ivory
  box(x,1.063,z,3.86,2.126,2.41,wall)
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1.93,0,0,1.93,0,0,0,1.319,0],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));geo.computeVertexNormals()
  add(geo,x,2.126,z+1.207,wall)
  if(isCabin){
   for(let j=0;j<14;j++)box(x,j*.151+.079,z+1.229,3.88,.143,.139,C(wall).multiplyScalar(.977+rnd()*.36),.024,'wood')
   box(x,.861,z+1.351,.912,1.721,.079,0x61341e,.007,'wood')
   box(x,1.293,z+1.4,.546,.472,.029,0xffde9c,.009,'glow')
   ball(x+.328,.727,z+1.417,.052,.051,.041,brass)
   box(x-.985,2.733,z,.442,2.474,.459,0x797364,.075,'stone')
   box(x-.985,3.953,z,.528,.079,.546,0x494546,.019)
   for(let j=0;j<5;j++){
    let p=make(new T.PlaneGeometry(.884,.833),basic(radial,{color:0xeeeeef,opacity:.486,transparent:true,depthWrite:false}),x-.985,3.961,z)
    motions.push(t=>{const a=(t*.237+j*.2)%1;p.position.y=3.961+a*1.84;p.position.x=x-.985+a*.823;p.material.opacity=(1-a)*.476;p.scale.setScalar(.45+a*.673)})
   }
   halo(x,1.318,z+1.449,1.537,0xffac4b,.261)
  }else{
   for(let j=0;j<20;j++)box(x-1.818+j*.192,.964,z+1.221,.173,1.924,.07,C(wall).multiplyScalar(.91+rnd()*.18),.007)
   box(x,.769,z+1.269,1.515,1.535,.111,0x922f25)
   for(let j of [-1,1]){
    box(x+j*.767,.785,z+1.361,.077,1.572,.118,ivory)
    box(x,.764,z+1.338,2.078,.07,.077,ivory,0,'base',0,0,j*.777)
   }
   box(x,1.577,z+1.354,1.604,.078,.081,ivory)
  }
  for(let s of [-1,1]){
   box(x+s*1.048,2.836,z,2.611,.162,2.905,roof,.017,'base',0,0,-s*.596)
   box(x+s*1.045,2.832,z+1.461,2.63,.116,.084,border,.012,'base',0,0,-s*.596)
   const px=x+s*1.324
   box(px,1.19,z+1.335,.686,.742,.148,border,.012)
   for(let dx of [-1,1])for(let dy of [-1,1])box(px+dx*.151,1.19+dy*.162,z+1.423,.253,.284,.034,isCabin?0xffbe65:0x31557b,.002,isCabin?'glow':'base')
   if(isCabin)halo(px,1.21,z+1.48,1.24,0xffb551,.291)
  }
  box(x,2.045,z+1.263,3.97,.113,.129,border)
  cyl(x,2.55,z+1.258,.333,.333,.128,border,'base',PI/2)
  cyl(x,2.55,z+1.341,.258,.258,.092,isCabin?0xffd687:0x345b79,isCabin?'glow':'base',PI/2)
  contact(x,z+1.269,5.92,2.21)
 }
 function meadow(){
  const x=3.89,z=-5.617
  farmstead(-3.53,-6.516,false)
  cyl(x,1.166,z,.585,.821,2.332,0xf6ddaf)
  cyl(x,2.588,z,0,.804,.621,0x8a3f28)
  box(x,.486,z+.774,.423,.957,.072,walnut,.048,'wood')
  cyl(x,2.012,z+.714,.164,.164,.556,walnut,'wood',PI/2)
  const windmill=new T.Group();g.add(windmill);windmill.position.set(x,2.012,z+.901)
  for(let i=0;i<4;i++){
   let a=i*PI/2
   const blade=new T.Mesh(new RoundedBoxGeometry(.229,1.076,.037,1,.016),new T.MeshLambertMaterial({color:0xfff0c2}))
   blade.position.set(-sin(a)*.71,cos(a)*.71,0);blade.rotation.z=a;windmill.add(blade)
   const stilt=new T.Mesh(new T.BoxGeometry(.054,1.298,.066),new T.MeshLambertMaterial({color:walnut}))
   stilt.position.set(-sin(a)*.647,cos(a)*.647,.033);stilt.rotation.z=a;windmill.add(stilt)
  }
  motions.push((t,n,w)=>windmill.rotation.z=t*.5)
  for(let k=-9;k<=9;k++){
   const px=k*1.036
   box(px,.37,-4.216,.09,.74,.104,0xe4c88c,.013,'wood')
   for(let h of [.237,.538])box(px,h,-4.132,1.036,.083,.059,ivory,0,'wood')
  }
  for(let j=0;j<6;j++){
   const px=2.414+j*.398,z=-3.044+rnd()*.414
   for(let k=0;k<8;k++)ball(px+.094*sin(k*PI/4),.176,z+.094*cos(k*PI/4),.105,.181,.099,j%2?0xef901d:0xe87426,'base',0,0,-.16*sin(k*PI/4))
   cyl(px,.336,z,.026,.041,.134,0x62723e);contact(px,z,.688,.625)
  }
  for(let j=0;j<5;j++){
   const px=-3.71+j*.751
   cyl(px,.372,-3.491,.376,.376,.774,0xeaba59,'cloth',PI/2)
   cyl(px,.372,-3.094,.295,.295,.012,0xcda353,'cloth',PI/2)
   cyl(px,.372,-3.079,.222,.222,.01,0xe7bc68,'cloth',PI/2)
   contact(px,-3.414,1.259,1.252)
  }
 }
 function archipelago(){
  const cloud=canvas(512,256,(c,w,h)=>{
   for(let i=0;i<31;i++){
    const x=69+rnd()*345,y=92+rnd()*69,r=34+rnd()*53
    disc(c,x,y,r,shade(c,x,y,r,'#fff4e7ef','#fffdf100'))
   }
  })
  const cm=basic(cloud,{transparent:true,opacity:.98,depthWrite:false,toneMapped:false})
  for(let j=0;j<13;j++){
   const x=rnd()*22-11,y=rnd()*3.1-.715,z=-8-rnd()*6
   const o=make(new T.PlaneGeometry(5,2.5),cm,x,y,z)
   motions.push(t=>{o.position.x=x+.75*sin(t*.084+j);o.position.y=y+.17*sin(t*.163+j*.81)})
  }
  for(let j=0;j<8;j++){
   const x=(j%2?1:-1)*(1.788+rnd()*8),z=-9.1-rnd()*5,y=rnd()*2.341-.39,s=.416+rnd()*.81
   cyl(x,y,z,s,.111,s*1.012,0x665b85,'stone')
   cyl(x,y+.541*s,z,s*1.045,s,.145*s,0xaed978)
   const h=.57+rnd()*.715
   cyl(x,y+s*.594+.5*h,z,.186*s,.188*s,h,ivory)
   cyl(x,y+s*.804+h,z,0,.271*s,.485*s,0xaf5084)
   for(let k=0;k<4;k++)ball(x+.574*s*sin(k*1.571),y+.686*s,z+.56*s*cos(k*1.571),.18,.156,.17,k%2?0xffadce:0xd8b1f8)
  }
  for(let s of [-1,1]){
   const balloon=new T.Group();g.add(balloon)
   const hi=s===1?2.104:1.331
   balloon.position.set(s*4.074,hi,-6.213)
   const cloth=new T.MeshLambertMaterial({color:0xffdfa6}),stripe=new T.MeshLambertMaterial({color:s===1?0xe45b4f:0x597cad})
   for(let j=0;j<12;j++){
    const panel=new T.Mesh(new T.SphereGeometry(.624,5,16,j*TAU/12,TAU/12),j%2?cloth:stripe)
    panel.scale.y=1.24;balloon.add(panel)
   }
   let basket=new T.Mesh(new T.CylinderGeometry(.192,.142,.206,14),new T.MeshLambertMaterial({color:0x9b6331}));basket.position.y=-1.043;balloon.add(basket)
   for(let a of [-1,1]){
    let cable=new T.Mesh(new T.CylinderGeometry(.009,.009,.387,5),basket.material);cable.position.set(a*.179,-.811,0);balloon.add(cable)
   }
   motions.push(t=>{balloon.position.y=hi+.293*sin(.541*t+s*2);balloon.rotation.z=.087*sin(.72*t+3*s)})
  }
 }
 function snowfriend(){
  const x=-3.181,z=-3.269
  contact(x,z,2.31,1.64)
  ball(x,.448,z,.572,.566,.536,0xecf4fc);ball(x,1.156,z,.452,.436,.445,0xf3fbff)
  for(let s of [-1,1]){
   rod([x+s*.409,.612,z],[x+s*.879,.958,z],.035,walnut)
   rod([x+s*.712,.831,z],[x+s*.755,1.051,z],.022,walnut)
   ball(x+s*.14,1.23,z+.42,.044,.047,.036,dark)
  }
  for(let i=0;i<5;i++)ball(x+.088*(i-2),1.003+.015*(i-2)**2,z+.406,.022,.025,.021,dark)
  for(let j=0;j<3;j++)ball(x,.297+j*.19,z+.541,.044,.048,.033,dark)
  cyl(x,.891,z,.398,.447,.141,0xc63932)
  box(x+.21,.727,z+.47,.174,.484,.073,0xc63932,.026,'cloth',0,0,.15)
  cyl(x,1.491,z,.48,.48,.077,0x2e425a)
  cyl(x,1.71,z,.301,.321,.406,0x35435e)
  cyl(x,1.584,z,.324,.325,.094,0xcf4136)
  cyl(x+.046,1.14,z+.551,0,.073,.329,0xf0883c,'base',PI/2,.31)
 }
 function bonfire(x,z){
  contact(x,z,2.25,1.69)
  for(let i=0;i<13;i++){
   let a=i*TAU/13
   add(new T.DodecahedronGeometry(.147),x+.572*cos(a),.124,z+.552*sin(a),i%2?0x8b7963:0x4f5850,'scenery',a,a,0)
  }
  for(let j of [-1,1])for(let i of [-1,1])cyl(x+i*.211,.166,z+j*.163,.083,.11,.842,walnut,'wood',PI/2,j*i*.399,-j*.61)
  const flame=new T.SphereGeometry(1,8,9);flame.translate(0,1,0);flame.scale(1,.5,1)
  const m=[0xff7124,0xffbb34,0xfff592].map(color=>basic(null,{color,toneMapped:false}))
  for(let j=0;j<13;j++){
   let a=j*2.41,b=j%3
   const f=make(flame,m[b],x+.221*cos(a),.166,z+.166*sin(a)+b*.079)
   f.scale.set(.149,1,.14);fires.push([f,.992-b*.207,rnd()*7])
  }
  halo(x,.492,z+.428,1.626,0xff9022,.733)
  hearthLight=new T.PointLight(0xff733a,4,4.612);hearthLight.position.set(x,.688,z+.042);g.add(hearthLight)
 }

 function outdoor(){
  const lawn=canvas(768,768,(c,w,h)=>{
   c.fillStyle=beach?'#f9daa1':snow?'#e8eff0':autumn?'#ad9b48':'#91b866';c.fillRect(0,0,w,h)
   for(let j=0;j<210;j++){
    let x=rnd()*w,y=rnd()*h,r=15+rnd()*95
    for(let a=Math.floor((x-r)/w);a<=Math.floor((x+r)/w);a++)for(let b=Math.floor((y-r)/h);b<=Math.floor((y+r)/h);b++){
     let px=x-a*w,py=y-b*h
     disc(c,px,py,r,shade(c,px,py,r,j%3===0?'#fff08649':'#2446302c','#7a865500'))
    }
   }
   if(!beach&&!snow)for(let j=0;j<19000;j++){
    let x=rnd()*w,y=rnd()*h
    path(c,[[x,y],[x+1.3,y],[x+5*rnd()-2,y-rnd()*5]],rnd()>.5?'#fff49766':'#29470e50')
   }
   grain(c,w,h,beach?29:47,rnd)
  })
  lawn.wrapS=lawn.wrapT=T.RepeatWrapping;lawn.repeat.set(2.56,2)
  const ground=make(sky?new T.CircleGeometry(1,66).scale(5.462,4.237,1):new T.PlaneGeometry(22,beach||river?13:18),new T.MeshStandardMaterial({map:lawn}),0,0,beach||river?1:0)
  ground.rotation.x=-PI/2;ground.receiveShadow=true
  if(beach||river){
   const waves=canvas(512,512,(c,w,h)=>{
    c.fillStyle=grad(c,h,'#2890ac','#29bbc0','#66d9ca','#83dac0','#c4ebd7')
    c.fillRect(0,0,w,h)
    for(let i=0;i<3200;i++){
     let x=rnd()*w,y=rnd()*h;c.fillStyle=i%2?'#ffffff76':'#1187a65a';c.fillRect(x,y,1+rnd()*18,rnd()*1.15)
    }
    for(let i=0;i<110;i++){
     let x=rnd()*w,y=479+11*sin(x*PI/128)+rnd()*23
     disc(c,x,y,rnd()*13,'#ffffff74')
    }
    c.globalCompositeOperation='destination-in';c.fillStyle=grad(c,h*.69,'#ffffff00','#ffffff44','#ffffffff');c.fillRect(0,0,w,h)
   })
   waves.wrapS=T.RepeatWrapping;waves.repeat.x=3
   water=make(new T.PlaneGeometry(38,11),basic(waves,{toneMapped:false,fog:false,transparent:true}),0,.01,-10.495)
   water.rotation.x=-PI/2
   motions.push(t=>{water.position.z=-10.39+.32*sin(t*1.3);waves.offset.x=t*.008})
  }
  function pine(x,z,h){
   const tint=rnd()*.24+.82
   cyl(x,h*.36,z,h*.021,h*.042,h*.72,walnut,'wood');contact(x,z,h*.96,h*.687)
   for(let j=0;j<8;j++){
    let rad=(.23-.019*j)*h,base=h*(.152+j*.096),geo=new T.ConeGeometry(rad,h*(.362-.013*j),13,2, true)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i),d=p.getZ(i),v=Math.atan2(a,d),k=1+.11*sin(v*6+j*5)
     p.setXYZ(i,a*k,b+(a*a+d*d)*k*.036*h*cos(v*6)/(rad*rad),d*k)}
    geo.computeVertexNormals()
    const f=autumn?[0x994128,0xbc5d25,0xd38626,0xd0842e][j%4]:[0x2e5d43,0x335e42,0x3c764c,0x446f46][j%4]
    add(geo,x,base+h*.177,z,C(f).multiplyScalar(tint*(.76+.058*j)),'scenery',0,j*.745)
    if(snow)add(geo.clone().scale(.944,1,.944),x,base+h*.208,z,0xe6f1fc,'scenery',0,j*.745)
   }
  }
  function palm(x,z,h,dir){
   let px=x
   for(let i=0;i<15;i++){
    let u=i/14
    px=x+dir*(u*.71+.29*sin(u*PI))
    cyl(px,h*u,z,.137-.046*u,.167-.046*u,h*.082,i%2?0x875531:0xb67941,'wood',0,0,-dir*(.71+.91*cos(u*PI))/h)
   }
   for(let i=0;i<13;i++){
    let a=i*2.4,geo=new T.PlaneGeometry(1,1,4,24),p=geo.attributes.position
    let l=i%2?2.34:1.87
    for(let j=0;j<p.count;j++){
     let v=p.getY(j)+.5,u=p.getX(j),w=.92*Math.pow(Math.max(0,sin(PI*v)),.68)*((Math.round(v*24)+i)%3===0?.64:1)
     p.setXYZ(j,u*w,v*(i%2?1.1:2.18)-2.17*v*v-.35*Math.abs(u)*w,v*l)
    }
    geo.computeVertexNormals();geo.rotateY(a)
    add(geo,px,h,z,[0x518536,0x8baa42,0x40814d,0x769e42][i%4],'scenery')
   }
   for(let i=0;i<4;i++)ball(px+.195*sin(i*2),h-.12-.047*i,z+.17*cos(i*2),.138,.184,.144,walnut)
   contact(x,z,2.59,1.4)
  }
  if(sky){
   archipelago()
   for(let i=0;i<54;i++){
    const a=i*TAU/54,x=5.402*cos(a),z=4.132*sin(a)
    add(new T.DodecahedronGeometry(.211+rnd()*.271),x,-.102,z,i%2?0x90789d:0xb898be,'scenery',0,a,a)
    if(z<0&&i%2===0)ball(x,.239,z,.281,.255,.25,i%3?0xec93c2:0x9e76ce,'scenery')
   }
  }else if(jungle){
   for(let s of [-1,1]){
    for(let j=0;j<4;j++){
     palm((4.144+j*.888)*s,-3.376-j*.793,2.832+rnd()*1.444,-s*.66)
     for(let i=0;i<4;i++){
      let x=(2.223+rnd()*4.79)*s,z=-4.416-rnd()*3.821
      cyl(x,1.721,z,.046,.062,3.478,0x517547)
      for(let k=0;k<3;k++)ball(x+.142*sin(k),.582+rnd()*2.418,z,.159,.059,.469,[0x226642,0x658531,0x78a742][k],'scenery',-.874,rnd()*4)
     }
    }
    for(let j=0;j<14;j++){
     let x=(1.88+rnd()*2.976)*s,y=2.593+rnd()*.966,z=-4.235
     ball(x,y,z,.862,.441,.744,[0x325445,0x377340,0x5d873e][j%3],'scenery')
     const h=rnd()*1.222+.358
     rod([x,y,z],[x-.089*s,y-h,z],.015,sage)
     for(let k=0;k<4;k++)ball(x-.089*s*(k+1)/4,y-h*(k+1)/4,z,.081,.098,.031,k%2?0x6ba246:0x609250,'scenery',0,0,k%2?.74:-.74)
    }
    for(let j=0;j<7;j++){
     let x=s*(1.74+.546*j),y=.257+rnd()*.17,z=-3.35-rnd()*.951
     for(let k=0;k<8;k++){
      let a=k*2.41,leaf=new T.SphereGeometry(1,6,5).scale(.154,.477,.083).rotateX(.744+rnd()*.629).rotateY(a)
      add(leaf,x+.38*sin(a),y,z+.39*cos(a),k%2?0x73a444:0x287044,'scenery')
     }
     for(let k=0;k<4;k++)ball(x+.086*cos(k*1.57),y+.268,z+.087*sin(k*1.57),.098,.095,.103,j%3?0xed5b35:0xf6c532,'scenery')
    }
   }
   for(let j=0;j<46;j++){
    const x=(j%2?1:-1)*(1.751+rnd()*6.446),y=rnd()*2.485-.465
    add(new T.DodecahedronGeometry(.534+rnd()*.615),x,y,-6.891-rnd()*.649,j%2?0x56594c:0x53664d,'scenery',0,j,j)
   }
   box(0,1.383,-7.582,15.768,2.984,.907,0x4c594a,.134,'stone')
   for(let i=-13;i<=13;i++){
    let x=i*.464
    ball(x,2.916+.178*cos(i),-7.287,.682,.33,.521,i%2?0x386136:0x547a32,'scenery')
   }
   const stream=canvas(192,256,(c,w,h)=>{
    c.fillStyle='#78ccd4';c.fillRect(0,0,w,h)
    for(let j=0;j<188;j++){
     let x=rnd()*w,y=rnd()*h,l=rnd()*76
     c.fillStyle=j%2?'#fbffff94':'#1d8da62e';c.fillRect(x,y,1+rnd()*4,l);c.fillRect(x,y-h,2,l)
    }
   })
   stream.wrapT=T.RepeatWrapping;stream.repeat.set(1,2)
   make(new T.PlaneGeometry(2.162,2.94),basic(stream),0,1.474,-6.866)
   motions.push(t=>stream.offset.y=t*.86)
   for(let j=0;j<23;j++)ball(-1.25+rnd()*2.562,.123,-6.52+rnd()*.571,.248,.161,.234,j%2?0xcdf0f8:0xbde7ea,'scenery')
   ball(0,.011,-5.664,2.165,.013,1.459,0x45c2bf)
  }else if(resort){
   for(let i=0;i<29;i++)box(0,.002,(i-14)*.313,12.924,.028,.307,C(0xbc8554).multiplyScalar(.86+rnd()*.19),.004,'wood')
   for(let s of [-1,1]){
    palm(5.396*s,-3.968,3.358,-s*.784)
    const x=3.276*s,z=-3.48
    cyl(x,1.169,z,.027,.044,2.313,oak,'wood')
    for(let i=0;i<16;i++)add(new T.ConeGeometry(1.602,.676,4,1,true,i*TAU/16,TAU/16),x,2.17,z,i%2?0x45a5b2:0xffefd5,'scenery')
    contact(x,z,3.878,3.397,.018)
    for(let d of [-1,1]){
     let px=x+d*.642
     box(px,.31,z+.029,.962,.159,1.739,ivory,.059,'cloth')
     box(px,.718,z-.61,.962,.99,.159,ivory,.051,'cloth',-.472)
     box(px,.942,z-.61,.821,.273,.226,0x62a6b5,.083,'cloth',-.472)
     for(let j of [-1,1])box(px+j*.377,.142,z+.029,.08,.28,1.62,walnut,.017,'wood')
    }
   }
   for(let i=-8;i<=8;i++)box(i*.622,.398,-4.416,.053,.769,.061,walnut,.011,'wood')
   box(0,.787,-4.419,10.032,.071,.119,oak,.018,'wood')
  }else if(beach){
   palm(-4.25,-2.89,2.924,.79);palm(4.675,-3.69,3.67,-.68);palm(6.79,-3.22,2.36,-.97)
   const ux=2.82,uz=-3.68
   cyl(ux,1.167,uz,.023,.036,2.34,oak,'wood')
   for(let i=0;i<14;i++)add(new T.ConeGeometry(1.346,.53,4,1,true,i*TAU/14,TAU/14),ux,2.102,uz,i%2?0xe3764a:0xffebca,'scenery')
   ball(ux,2.373,uz,.052,.057,.052,walnut)
   contact(ux,uz,3.57,2.93)
   for(let j=0;j<3;j++)box(ux,.026+j*.083,uz,.973,.078,.69,j===1?0xfea13c:ivory,.037,'cloth')
   for(let j=0;j<15;j++){let x=(rnd()>.5?1:-1)*(2.29+rnd()*2.45),z=-2.7-rnd()*2.69;ball(x,.025,z,.067,.053,.057,j%2?ivory:0xe5885f)}
  }else{
   if(farm)meadow()
   if(chalet)farmstead(-2.979,-5.212,true)
   if(snow)snowfriend()
   if(yard){
    for(let i=-21;i<=21;i++){
     let x=i*.337
     box(x,.611,-4.58,.309,1.222,.104,0xf4dec0,.017,'wood')
     cyl(x,1.311,-4.58,.075,.207,.178,ivory,'wood',0,PI/4)
    }
    for(let j of [.31,.89])box(0,j,-4.595,14,.121,.139,ivory)
    // Small painted timber kennel.
    box(-3.31,.614,-3.48,1.619,1.222,1.647,0xe1a153,.021,'wood')
    box(-3.31,.466,-2.627,.711,.93,.068,0x302119,.17)
    for(let i of [-1,1])box(-3.31+i*.465,1.308,-3.47,1.24,.14,1.986,0x8e4331,.02,'wood',0,0,-i*.563)
    contact(-3.31,-3.38,3,2.52)
   }
   if(river){
    // An A-frame canvas tent and a little stone-lined campfire.
    for(let s of [-1,1])box(-3.57+s*.526,.937,-3.699,.07,2.277,2.335,s===1?0xdd833f:0xb45936,.022,'cloth',0,0,s*.514)
    let gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute([-1.115,0,0,1.115,0,0,0,1.94,0],3));gg.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));gg.computeVertexNormals()
    add(gg.clone(),-3.57,0,-2.526,0xc6853d)
    add(gg.scale(.58,.85,1),-3.57,0,-2.514,0x3d3026)
    contact(-3.57,-3.12,3.5,3);bonfire(2.842,-3.276)
   }
   for(let i=0;i<(river?7:26);i++){
    let x=(i%2?1:-1)*(1.46+rnd()*8.56),z=river?-4.6:-5.251-rnd()*3.72
    if(river)x=(i%2?1:-1)*(4.8+rnd()*3.2)
    if(farm||chalet)z=-8.216
    pine(x,z,2.255+rnd()*(farm?1.237:4.715))
   }
   for(let s of [-1,1]){
    pine(s*(farm||chalet?6.141:5.28),-2.65,5.645)
    for(let i=0;i<12;i++){
     let x=(2.315+rnd()*3.908)*s,z=-2.86-rnd()*2.39,r=rnd()*.427+.184
     if(farm||river||((yard||chalet||snow)&&s===-1))continue
     let geo=new T.DodecahedronGeometry(r,0);geo.scale(1.183,.487+rnd()*.53,.872)
     add(geo,x,.016,z,snow?0xe5f4ff:i%3?0x76756a:0x9d8f77,'scenery',0,rnd()*PI)
     contact(x,z,r*3.8,r*2.62)
     if(i%2===0&&!snow){
      for(let j=0;j<3;j++)ball(x+.26*cos(j*2),.25,z+.17*sin(j*2),r*.81,r*.8,r*.77,autumn?0xdb5d21:0x5c863f,'scenery')
     }
    }
   }
   if(!snow){
    for(let i=0;i<430;i++){
     let x=(rnd()-.5)*12,z=rnd()*8-5.7
     if(Math.abs(x)<3.775&&z>-2.325)continue
     for(let j=0;j<4;j++){
      let h=rnd()*.21+.078
      let geo=new T.ConeGeometry(.021,h,3)
      add(geo,x+.054*cos(j*2),h*.418,z+.057*sin(j*2),autumn?0xaba43d:j%2?0x62852c:0xa5bf46,'scenery',rnd()*.745,rnd()*TAU)
     }
     if(i%5===0){
      rod([x,0,z],[x,.221,z],.01,sage)
      ball(x,.225,z,.052,.045,.052,[0xf7d555,0xf1f5cf,0xe09eb4][i%3])
     }
    }
   }
  }
 }
 if(space||reef)observatory();else if(zen)zenRoom();else if(bunker)bunkerRoom();else if(metro)miniature();else if(inside)indoor();else outdoor()
 if(shadows.length)make(mergeGeometries(shadows),shadowmat,0,0,0)
 for(let key in batches){
  let mesh=make(mergeGeometries(batches[key]),mats[key],0,0,0)
  mesh.receiveShadow=mesh.castShadow=key!=='glow';batches[key].length=0
 }
 shadows.length=0
 // Small flecks of drifting dust, petals or fireflies, plus precipitation outside the windows.
 function flecks(count,material){
  let pg=new T.BufferGeometry(),pts=new T.Points(pg,material),a=new Float32Array(count*3)
  pg.setAttribute('position',new T.BufferAttribute(a,3));pts.frustumCulled=false;g.add(pts)
  return pts
 }
 const drops=flecks(inside?630:910,new T.PointsMaterial({color:0xf4fbff,transparent:true,depthWrite:false,map:radial,size:.12,opacity:.95}))
 const rain=canvas(64,64,c=>{c.fillStyle='#ffffff';c.fillRect(31,3,3,58)})
 const dust=flecks(inside?58:96,new T.PointsMaterial({size:.033,color:0xffdf95,map:radial,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 const dropSeed=Array.from({length:3000},rnd)
 function animateParticles(t,weather,wind){
  const wet=weather==='rain',p=drops.geometry.attributes.position
  drops.visible=!space&&!reef&&(weather==='snow'||wet)
  if(drops.visible){
   drops.material.size=wet?.366:.114;drops.material.map=wet?rain:radial
   for(let i=0;i<p.count;i++){
    let a=dropSeed[i*3],b=dropSeed[i*3+1],v=dropSeed[i*3+2]
    let y=8-((b*8+t*(wet?6.4:.58)*(.64+.743*v))%8)
    p.setXYZ(i,(a-.5)*18+.382*sin(t*.82+v*41)+wind*.17*(8-y),y,inside?-4.86-v*6:2.96-v*13)
   }
   p.needsUpdate=true
  }
  const q=dust.geometry.attributes.position
  for(let i=0;i<q.count;i++){
   let a=dropSeed[3*i],b=dropSeed[3*i+1],v=dropSeed[3*i+2]
   q.setXYZ(i,(a-.5)*9+.71*sin(v*53+t*.23),.35+b*2.991+.36*sin(t*.36+i*5),2.13-v*6)
  }q.needsUpdate=true
 }
 const day=C(0xfff0dc),blue=C(0x839fea),nightFog=C(0x25395c),sun=C(inside?0xffe7c6:0xffefca),nightWindow=C(0x29406e)
 function update(dt,t,{night=0,weather='clear',wind=0}={}){
  const cloud=weather==='rain'?.6:weather==='snow'?.76:1
  light.color.copy(sun).lerp(blue,night);light.intensity=(inside?2.09:2.36)*cloud*(1-night*.76)
  hemi.color.copy(day).lerp(blue,night);hemi.intensity=(inside?1.213:1.378)*(1-.43*night)
  hemi.groundColor.setHex(inside?0xf5bd8e:0xb5c492).lerp(nightFog,night)
  rim.color.copy(sun).lerp(blue,night);rim.intensity=(inside?1.386:1.08)*cloud*(1-night*.53)
  backdrop.material.color.setHex(0xffffff).lerp(nightWindow,night).multiplyScalar(cloud)
  fog.color.copy(day).lerp(nightFog,night);scene.background.copy(fog.color)
  if(hearthLight)hearthLight.intensity=(3.4+.274*sin(17*t)+.351*sin(7*t))*(1+.46*night)
  if(lampLight)lampLight.intensity=2.43+3.53*night
  for(let [f,h,a] of fires){
   f.scale.y=h*(.86+.159*sin(9*t+a)+.078*sin(21*t+a*4));f.rotation.z=.115*sin(t*4+a)-.035
  }
  for(let [s,a] of halos)s.material.opacity=a*(1+.13*night+.062*sin(t*7))
  for(let fn of motions)fn(t,night,weather)
  animateParticles(t,weather,wind)
 }
 update(0,0)
 return {bounds:{x:3.6,z:2.1},update,dispose(){
  scene.remove(g);light.shadow.dispose()
  let materials=new Set([...Object.values(mats),shadowmat]),geos=new Set(),tex=new Set([rain,radial,wood,cloth])
  g.traverse(o=>{if(o.geometry&&!o.isSprite)geos.add(o.geometry);if(o.material)materials.add(o.material)})
  for(let m of materials){if(m.map)tex.add(m.map);m.dispose()}
  for(let geo of geos)geo.dispose()
  for(let t of tex)t.dispose()
  if(scene.fog===fog)scene.fog=null
 }}
}
