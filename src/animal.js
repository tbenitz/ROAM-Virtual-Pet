import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// All dimensions are in habitat units. The animated skeleton sits below the
// navigation transform so the same pet can walk, turn and emote independently.
export const speciesList = [
  ['panda','Red panda'],['dog','Golden retriever'],['cat','Orange tabby'],['ferret','Ferret'],['dragon','Baby dragon'],
  ['husky','Husky'],['blackcat','Black cat'],['rabbit','Rabbit'],['raccoon','Raccoon'],['otter','Otter'],['capybara','Capybara'],
  ['dino','Miniature dinosaur'],['robot','Robot companion'],['slime','Living slime'],['alien','Alien creature']
].map(([id,name])=>({id,name}))

// Topcoat, lower coat, bib, mittens, ear lining, iris
const colors={
  panda:[0xe46120,0x902911,0xffefcf,0x422729,0x582526,0xba5617],
  dog:[0xf5ad4d,0xbc6525,0xffdfa2,0xf8b858,0xdb8046,0x914623],
  cat:[0xfb972f,0xaf4212,0xffefcf,0xffdeb0,0xff9488,0x66a65c],
  ferret:[0x775040,0x3d2b2a,0xffe5c1,0x392423,0xdf826f,0xaa522a],
  dragon:[0x77cb91,0x318998,0xffcf70,0x47a48f,0xff9278,0xffa22e],
  husky:[0x798397,0x313746,0xfff7e8,0xe7e7e5,0xea9a89,0x65c7eb],
  blackcat:[0x343445,0x1b1622,0xede6dc,0x221a25,0xa35667,0xe9bd39],
  rabbit:[0xfff3dd,0xd59b73,0xfff7e3,0xfde9cc,0xff9d97,0x9e603f],
  raccoon:[0x98938b,0x4c4440,0xfff6de,0x262127,0x462c2a,0x99541c],
  otter:[0x8b5335,0x543327,0xffcc8f,0x603327,0x5a3027,0x91552f],
  capybara:[0xbe7b43,0x714029,0xe6ab65,0x855034,0x6f3421,0x61291a],
  dino:[0x81bc50,0x3a8055,0xffe495,0x88b249,0xf19252,0xde6520],
  robot:[0xd2eaf6,0x4b6d94,0xffca5b,0x58708f,0x29eee2,0x41ffff],
  slime:[0x46dbc3,0x296bcc,0x8bf9e2,0x53c1ee,0x5b5dc2,0x27e1ee],
  alien:[0xbb93ff,0x5941a5,0x8beae0,0x8b5dde,0xf4a7ec,0x70f4e7]
}
const {PI,sin,cos,sqrt,exp,abs,max,min,pow}=Math
const TAU=2*PI,V=THREE.Vector3,C=THREE.Color
const sat=v=>min(1,max(0,v))
function smooth(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
function spot(x,y,w,h,f=.4){return smooth(1,1-f,(x/w)**2+(y/h)**2)}

export function makeAnimal(species='panda',options={}){
  const s=Object.hasOwn(colors,species)?species:'panda'
  const panda=s==='panda',dog=s==='dog',tabby=s==='cat',cat=tabby||s==='blackcat',raccoon=s==='raccoon',ferret=s==='ferret',bunny=s==='rabbit',husky=s==='husky',otter=s==='otter',capy=s==='capybara',dragon=s==='dragon',dino=s==='dino',robot=s==='robot',slime=s==='slime',alien=s==='alien'
  const reptile=dragon||dino, furry=!(reptile||robot||slime||alien)
  const [coat,under,bib,paw,lining,iris]=colors[s].map(i=>new C(i))
  if(options.tint){let dye=new C(options.tint);coat.lerp(dye,.72);under.lerp(dye.multiplyScalar(.45),.6)}
  const dark=new C(0x24161a),nose=new C(cat||bunny||ferret?0xbc6159:0x1b1215),rose=new C(0xff7764),gold=new C(0xffc454)
  let seed=43835
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const materials=new Map(), standard=(color,r=.82,metal=0,light=0)=>{
    const key=[color?.isColor?color.getHex():color,r,metal,light].join('_')
    if(!materials.has(key)) materials.set(key,new THREE.MeshStandardMaterial({color,roughness:r,metalness:metal,emissive:light?color:0,emissiveIntensity:light}))
    return materials.get(key)
  }
  const skin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:robot?.32:slime?.22:.89,metalness:robot?.3:0})
  const glint=new THREE.MeshBasicMaterial({color:0xfffcf0,toneMapped:false})
  const black=standard(0x0b0710,.19,.05)
  const metal=standard(0xffbc45,.36,.34)
  function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g}
  function mesh(parent,geometry,material,x=0,y=0,z=0){
    let o=new THREE.Mesh(geometry,material?.isMaterial?material:standard(material));o.position.set(x,y,z)
    o.castShadow=o.receiveShadow=material!==glint;parent.add(o);return o
  }
  function oval(parent,x,y,z,w,h,d,mat,seg=18){
    return mesh(parent,new THREE.SphereGeometry(1,max(8,seg*(options.low?.59:.797)|0),max(6,seg*(options.low?.435:.55)|0)).scale(w,h,d),mat,x,y,z)
  }
  function stroke(parent,pts,r,c,closed=false){
    return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V(...p)),closed),pts.length*4,r,6,closed),c)
  }
  // Build a closed, smoothly shaded surface from a family of cross sections.
  // Each vertex carries its own coat color so markings follow the skull,
  // cheeks, belly, etc. all the way around the body.
  function sculpt(parent,U,H,shape,color,tufts=0,length=.022,flow=0){
    const detail=U>90?(options.low?.784:1):options.low?.62:.826
    U=Math.max(12,Math.round(U*detail))
    if(H!==84)H=Math.max(8,Math.round(H*detail))
    let xyz=[],rgb=[],ix=[],temp=new C()
    for(let j=0;j<=H;j++){
      const v=j/H,a=(v-.5)*(PI-.0002),y=sin(a),k=cos(a)
      for(let i=0;i<U;i++){
        const u=i/U,b=TAU*u,x=sin(b)*k,z=cos(b)*k
        xyz.push(...shape(x,y,z,v,b))
        if(typeof color==='function')color(temp,x,y,z,v,b);else temp.copy(color)
        temp.multiplyScalar(furry?.961+.069*rnd():1)
        rgb.push(temp.r,temp.g,temp.b)
        const n=j*U+i,l=j*U+(i+1)%U
        if(j<H)ix.push(n,l,n+U,n+U,l,l+U)
      }
    }
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    geo.setIndex(ix);geo.computeVertexNormals()
    const o=mesh(parent,geo,skin)
    if(furry&&tufts){
      // Tapered overcoat strands distributed between the surface vertices.
      // Tangent directions change at the cheeks, mane, chest and tail.
      const count=Math.floor(tufts*(options.low?.34:.838))
      const P=new Float32Array(count*9),N=new Float32Array(count*9),B=new Float32Array(count*9)
      const a=new V(),normal=new V(),t=new V(),width=new V(),col=new V(),q=new V(),base=new V(),tip=new V()
      const nn=geo.attributes.normal.array
      for(let i=0;i<count;i++){
        const tri=3*Math.floor(rnd()*(ix.length/3))
        let u=rnd(),v=rnd()
        if(u+v>1){u=1-u;v=1-v}
        a.setScalar(0);normal.setScalar(0);col.setScalar(0)
        for(let h=0;h<3;h++){
          let off=ix[tri+h]*3,w=h===0?u:h===1?v:1-u-v
          a.addScaledVector(q.fromArray(xyz,off),w)
          normal.addScaledVector(q.fromArray(nn,off),w)
          col.addScaledVector(q.fromArray(rgb,off),w)
        }
        normal.normalize()
        if(flow===1)t.set(a.x*4,a.y>.1?.74:-.73,-.55)
        else if(flow===2)t.set(1,-.1,.05)
        else if(flow===3)t.set(0,1,0)
        else t.set(0,-.66,-.6)
        t.addScaledVector(normal,-t.dot(normal)).normalize()
        t.x+=rnd()*.55-.275;t.y+=rnd()*.55-.275;t.z+=rnd()*.55-.275
        t.addScaledVector(normal,.29+rnd()*.57).normalize()
        width.crossVectors(t,normal).normalize().multiplyScalar(length*(.06+rnd()*.12))
        const len=length*(.44+.81*rnd())
        base.copy(a).addScaledVector(normal,-.001)
        tip.copy(a).addScaledVector(t,len)
        const j=i*9
        q.copy(base).sub(width).toArray(P,j);q.copy(base).add(width).toArray(P,j+3);tip.toArray(P,j+6)
        normal.toArray(N,j);normal.toArray(N,j+3);normal.toArray(N,j+6)
        col.multiplyScalar(.68+rnd()*.43)
        col.toArray(B,j);col.toArray(B,j+3);col.multiplyScalar(1.26).toArray(B,j+6)
      }
      let hair=new THREE.BufferGeometry()
      hair.setAttribute('position',new THREE.BufferAttribute(P,3))
      hair.setAttribute('normal',new THREE.BufferAttribute(N,3))
      hair.setAttribute('color',new THREE.BufferAttribute(B,3))
      mesh(parent,hair,skin).castShadow=false
    }
    return o
  }
  const root=group(),rig=group(root),trunk=group(rig),neck=group(rig),head=group(neck),tail=group(rig)
  const ears=[],eyes=[],legs=[],wings=[]
  let tongue,snout
  let bodyY=slime?.4:reptile?.55:.596
  const headY=slime?.616:1.016, headZ=slime?.04:reptile?.19:.398
  const height=capy?.426:bunny?.4:slime?.61:.445
  const width=capy?.435:slime?.65:ferret?.444:robot?.53:.517
  const depth=slime?.605:capy?.51:.419
  const skull=(x,y,z)=>[x*width*(1-(robot?0:.116)*y+.054*exp(-((y+.22)**2)/.098)),y*height,z*depth*(1-.048*y)]
  const eyeX=slime?.231:capy?.19:ferret?.166:.204
  const eyeY=slime?.048:capy?.024:-.018
  const eyeZ=depth*sqrt(1-(eyeX/(width*1.024))**2)-.032
  const eyeR=robot?.105:slime?.112:capy?.073:ferret?.092:.107
  function face(c,x,y,z){
    let ax=abs(x)
    c.copy(under).lerp(coat,smooth(-.87,.48,y)*.63+.29)
    const front=smooth(.02,.46,z)
    const cheek=spot(ax-.69,y+.319,.334,.268,.6)
    const brow=spot(ax-.394,y-.31-.33*(ax-.38),.182,.119,.763)
    const mask=spot(ax-.402,y+.062,.348,.278,.72)
    const chin=smooth(-.237,-.55,y+.38*ax**2)
    if(panda){
      c.lerp(bib,front*max(cheek,chin,brow,smooth(.742,.943,ax)*smooth(.41,-.22,y)))
      const tear=spot(ax-.414+.359*(y+.2),y+.27,.125,.364,.7)
      c.lerp(under,front*max(tear,.75*mask)).lerp(dark,front*(.36*tear+.45*mask))
    }else if(ferret||raccoon||husky){
      c.lerp(bib,front*max(smooth(.422,.147,y-.17*cos(8*ax)),chin,brow,.94*cheek,husky?smooth(.19,.02,ax):0))
      const band=spot(ax-.505,y+.072-.22*(ax-.46),raccoon?.57:.417,.263,.39)
      c.lerp(raccoon||husky?paw:under,(husky?.33:1)*front*band)
    }else if(cat||dog||bunny||otter){
      if(tabby||dog||otter||bunny)c.lerp(bib,front*max(chin,spot(ax,y+.446,.385,.29,.44),dog?brow*.29:0))
      if(tabby){
        const stripe=spot(ax-.185+.23*(y-.62),y-.804,.063,.388,.72)
        const stripes=max(stripe,spot(ax,y-.854,.061,.343,.62),spot(ax-.938,y+.127-.49*(ax-.9),.316,.055,.7),spot(ax-.918,y+.341-.37*(ax-.87),.291,.057,.75))
        c.lerp(under,max(stripes*.91,.14*mask))
      }else c.lerp(under,.21*mask)
    }else if(robot)c.lerp(dark,smooth(.49,.59,z)*smooth(.553,.484,abs(y+.045)))
    else if(reptile||alien){
      c.lerp(bib,front*chin)
      c.lerp(under, .76*max(spot(ax-.719,y-.316,.069,.08),spot(ax-.818,y-.179,.053,.064),spot(ax-.692,y-.137,.041,.045)))
    }
    c.lerp(rose,.26*front*spot(ax-.547,y+.275,.175,.106,.84))
    c.multiplyScalar(.738+.248*smooth(-.9,.13,y))
  }
  sculpt(head,112,68,skull,face,23800,.022,1)
  if(!slime){
    sculpt(trunk,64,44,(x,y,z)=>[x*(reptile?.395:.369)*(1-.119*y-.047*z),y*(reptile?.501:.378)+.046*z,z*(reptile?.418:.643)],(c,x,y,z)=>{
      c.copy(panda||raccoon?paw:under).lerp(coat,smooth(panda?-.05:-.76,panda?.432:.499,y-.283*z))
      if(!panda&&s!=='blackcat')c.lerp(bib,smooth(.424,.864,z-.55*y))
      if(tabby)c.lerp(under,smooth(.56,.78,sin(z*21+abs(x)*1.43))*smooth(-.321,.52,y))
      if(reptile)c.lerp(bib,smooth(.521,.76,z+.14*(1-y)))
      c.multiplyScalar(.93-.31*smooth(.246,.932,z)-.134*smooth(-.21,-.77,y))
    },10000,.034)
    if(reptile)for(let i=0;i<5;i++)oval(trunk,0,-.234+.095*i,.346-(i-2)**2*.011,.252-.009*i,.091,.081,bib)
  }
  for(let k of [-1,1]){
    const orbit=group(head,k*eyeX,eyeY,eyeZ)
    orbit.rotation.y=k*.331
    const lid=group(orbit),eyeball=group(orbit),pupil=group(eyeball)
    eyes.push({lid,eyeball,pupil,k})
    oval(eyeball,0,0,0,eyeR*1.062,eyeR*1.102,.061,robot?standard(iris,.3,.15,1.7):standard(0x241218,.46),26)
    oval(eyeball,0,0,.012,eyeR,eyeR*1.05,.067,black,28)
    let ir=sculpt(pupil,36,22,(x,y,z)=>[x*eyeR*.863,y*eyeR*.892,z*.042],(c,x,y)=>c.copy(iris).lerp(dark,smooth(-.795,.374,y)*.791))
    ir.position.z=.043
    oval(pupil,0,.008,.059,eyeR*.706,eyeR*.766,.034,black,26)
    oval(pupil,-.026,.036,.086,.022,.021,.008,glint)
    oval(pupil,.032,-.025,.085,.01,.01,.006,glint)
    stroke(lid,[[-eyeR*.84,-.002,.045],[0,.018,.059],[eyeR*.84,0,.045]],.013,0x291619)
    if(!robot&&!slime&&!dino){
      const ear=group(head,k*(bunny?.172:dog?.392:.329),dog?.212:bunny?.329:capy?.259:.251,dog?.067:-.052)
      ears.push({ear,k})
      if(dog){
        sculpt(ear,34,32,(x,y,z)=>[x*.139+.214*k*(1-y)*.5,y*.309-.237,z*.198+.087],(c,x,y)=>c.copy(under).lerp(coat,.17+.37*(y+1)/2),2900,.036)
      }else if(reptile||alien){
        const endY=dragon?.385:alien?.453:.284
        if(alien)stroke(ear,[[0,0,0],[k*.073,.121,-.033],[k*.092,endY,-.087]],.022,under)
        if(dragon)sculpt(ear,26,20,(x,y,z,v)=>[x*.147*(1-v)+k*.093*v,v*.397,z*.154*(1-v)-.127*v],(c,x,y)=>c.copy(gold).lerp(bib,smooth(-.61,.87,y)))
        else oval(ear,k*.092,endY,-.087,.081,.081,.081,lining)
      }else{
        const h=bunny?.71:cat||husky?.409:capy||ferret||otter?.218:.333
        const w=bunny?.127:husky?.168:capy||ferret||otter?.127:.199
        const taper=cat||husky?.601:panda?.344:bunny?.01:.123
        sculpt(ear,48,34,(x,y,z)=>[x*w*(1-taper*y),y*h*.583+h*.34,z*.111-.048*y],(c,x,y,z)=>{
          const rim=smooth(.572,.716,z-.039*y)
          c.copy(panda?bib:coat).lerp(lining,rim)
          if(panda)c.lerp(rose, .48*rim*smooth(.28,-.25,y))
          c.multiplyScalar(.8+.2*smooth(-.356,.721,y))
        },3000,.026,3)
      }
    }
  }
  if(slime||robot||alien){
    stroke(head,[[-.068,-.103,depth-.003],[0,-.148,depth-.006],[.068,-.103,depth-.003]],.012,robot?standard(iris,.25,.2,1.2):dark)
    if(slime)for(const [x,y,z,r] of [[.23,.33,.437,.068],[.338,.285,.405,.034],[-.45,.16,.39,.033]])oval(head,x,y,z,r,r*.64,r*.23,glint)
    if(robot)for(let k of [-1,1]){oval(head,k*.499,.07,0,.112,.154,.129,under);oval(head,k*.575,.07,.004,.04,.114,.088,standard(iris,.34,.2,.66))}
  }else{
    const muzzle=snout=group(head,0,capy?-.196:-.151,depth-.033)
    const scale=capy?1.32:dog?1.19:husky?1.168:bunny?.69:cat?.813:1
    muzzle.scale.set(scale,scale,scale*(husky||dog||capy?1.294:1))
    if(reptile){
      oval(muzzle,0,.008,.016,.259,.113,.136,bib,32)
      for(let k of [-1,1])oval(muzzle,k*.087,.062,.12,.021,.024,.013,under)
      stroke(muzzle,[[-.129,-.043,.115],[0,-.068,.123],[.129,-.043,.115]],.008,0x472229)
    }else{
      if(dog||husky||panda||cat){
        tongue=group(muzzle,0,-.04,.116)
        oval(tongue,0,-.027,-.002,.055,.046,.012,0x641c27)
        oval(tongue,0,-.055,.006,.039,.05,.013,0xf56b80)
        stroke(tongue,[[0,-.039,.02],[0,-.059,.02],[0,-.071,.02]],.0022,0xb23e56)
      }
      const mcol=capy?under:bib
      sculpt(muzzle,44,32,(x,y,z)=>[x*.177,y*.112+.018*abs(x),z*.113+.019+.025*abs(x)],(c,x,y,z)=>c.copy(mcol).multiplyScalar(.811+.186*smooth(-.62,.28,y)),1050,.011,1)
      const n=sculpt(muzzle,32,16,(x,y,z)=>[x*.066*(1+.392*y),y*.045,z*.039],nose)
      n.material=standard(nose,.365)
      n.position.set(0,.034,.13)
      oval(muzzle,-.013,.054,.164,.018,.006,.003,0x96817c)
      for(let k of [-1,1]){
        stroke(muzzle,[[0,.002,.136],[0,-.029,.132],[k*.047,-.052,.125],[k*.087,-.034,.127]],.006,capy?dark:0x4e2420)
        if(!capy)for(let i=0;i<3;i++)oval(muzzle,k*(.093+.027*(i%2)),.016+.021*(i-1),.124-.014*(i%2),.005,.005,.005,under)
        if(cat||panda||ferret||otter||bunny||raccoon)for(let i=-1;i<=1;i++){
          const L=cat?.648:.58
          stroke(muzzle,[[k*.142,.017+i*.023,.091],[k*.322,-.004+i*.076,.103],[k*L,-.089+i*.127,.036]],cat?.0026:.0018,panda?0xffedce:0xf3d8aa)
        }
      }
    }
  }

  if(dragon){
    for(let k of [-1,1]){
      const wing=group(trunk,k*.236,.102,-.122)
      wings.push({wing,k})
      const bones=[[0,0,0],[.138,.207,-.035],[.384,.381,-.124],[.598,.201,-.187],[.619,.006,-.251],[.503,-.124,-.264],[.262,-.227,-.148],[.149,-.107,-.052]]
      const pts=bones.map(([x,y,z])=>[k*x,y,z])
      const membrane=standard(lining,.69)
      membrane.side=THREE.DoubleSide
      const geo=new THREE.BufferGeometry()
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3))
      geo.setIndex([0,1,7,1,2,3,1,3,4,1,4,5,1,5,6,1,6,7]);geo.computeVertexNormals()
      mesh(wing,geo,membrane)
      stroke(wing,pts.slice(0,5),.029,under)
      for(let i of [4,5,6])stroke(wing,[pts[1],pts[i]],.012,coat)
    }
  }
  if(dino){
    for(let i=0;i<7;i++)oval(head,0,.432*cos(i*.39),-.43*sin(i*.39),.101,.133,.113,lining)
    for(let i=0;i<6;i++)oval(trunk,0,.274-i*.094,-.331-.091*sin(i*.531),.094,.106,.128,lining)
    for(let k of [-1,1]){
      const fin=group(head,k*.306,.147,-.119)
      fin.rotation.z=-k*.884
      oval(fin,0,.088,0,.143,.247,.081,under)
      oval(fin,0,.11,.039,.094,.189,.068,lining)
    }
  }
  let tailShapes=[]
  if(bunny)oval(tail,0,.041,-.345,.157,.157,.157,bib)
  else if(!capy&&!robot&&!slime&&!alien){
    const p=(panda||raccoon)?[[0,0,-.061],[.268,-.069,-.323],[.619,-.148,-.21],[.926,-.126,.058],[1.103,.039,.347],[1.148,.361,.5],[1.047,.61,.539]]
    :cat||husky?[[0,0,-.09],[.236,.021,-.433],[.625,.326,-.387],[.751,.763,-.235],[.616,.991,-.044],[.481,.925,.127]]
    :dog?[[0,-.009,-.099],[.262,.058,-.43],[.614,.155,-.442],[.848,.422,-.401],[.966,.664,-.285]]
    :[[0,-.02,-.03],[.136,-.119,-.284],[.432,-.222,-.453],[.804,-.291,-.318],[1.103,-.231,.036],[1.242,.136,.369]]
    const curve=new THREE.CatmullRomCurve3(p.map(c=>new V(...c)))
    const frames=curve.computeFrenetFrames(84,false)
    const centers=curve.getPoints(84)
    const shape=(x,y,z,v,a)=>{
      const i=Math.round(v*84)
      const r=(panda?.214:raccoon?.164:cat?.068:husky?.145:dog?.136:reptile?.224:otter?.166:.105)
        *(reptile?.98-.919*v:.777+.223*sin(PI*v))
        *sqrt(max(.0001,1-pow(max(0,(v-.847)/.153),2)))
      const q=centers[i].clone().addScaledVector(frames.normals[i],r*sin(a)).addScaledVector(frames.binormals[i],-r*cos(a))
      return q.toArray()
    }
    sculpt(tail,28,84,shape,(c,x,y,z,v,a)=>{
      const stripes=.5+.5*sin(v*TAU*(panda?5:4)+.253*sin(a*4))
      if(panda)c.copy(under).lerp(coat,smooth(.103,.423,stripes)).lerp(gold,.28*smooth(.64,.94,stripes)).lerp(under,smooth(.92,.958,v))
      else if(tabby||raccoon)c.copy(tabby?coat:paw).lerp(tabby?under:coat,smooth(.366,.52,stripes)).lerp(tabby?bib:paw,smooth(.856,.922,v))
      else c.copy(under).lerp(coat,.6+sin(a)*.23).lerp(husky?bib:coat,smooth(.6,.91,v))
    },6600,dog||husky?.046:.032,2)
    for(const part of tail.children){
      const geo=part.geometry,points=geo.attributes.position
      const sways=new Float32Array(points.count*3),waves=new Float32Array(points.count*3)
      for(let i=0;i<points.count;i++){
        let x=points.getX(i),y=points.getY(i),w=sat((x-.12)*.747+max(y,0)*.728)
        sways[3*i]=w*(.143+.195*y)
        sways[3*i+1]=-.095*w*w
        waves[3*i+1]=.143*w*w
        waves[3*i+2]=.219*w
      }
      geo.morphTargetsRelative=true
      geo.morphAttributes.position=[new THREE.BufferAttribute(sways,3),new THREE.BufferAttribute(waves,3)]
      part.updateMorphTargets()
      part.frustumCulled=false
      tailShapes.push(part)
    }
  }
  const shadeMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide})
  function shade(){
    const geo=new THREE.CircleGeometry(.204,16)
    const rgb=[.061,.033,.017,.634]
    for(let i=1;i<geo.attributes.position.count;i++)rgb.push(.10,.045,.022,0)
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,4))
    const o=mesh(rig,geo.rotateX(-PI*.5),shadeMat)
    o.scale.z=1.16
    o.castShadow=o.receiveShadow=false
    return o
  }
  if(!slime)for(let k of [-1,1])for(let front of [true,false]){
    const upper=group(rig),shin=group(rig),foot=group(rig),shadow=shade()
    const elbow=front?.108:reptile?.143:.116,thick=front?.131:reptile||bunny?.188:.157
    const arm=front&&reptile
    legs.push({k,front,upper,shin,foot,shadow,arm})
    const tint=(tabby||husky||bunny||!front&&reptile)?coat:paw
    sculpt(upper,26,20,(x,y,z)=>[x*thick*(1+.195*y),y*.218-.098,z*thick*1.097],(c,x,y)=>c.copy(paw).lerp(tint,smooth(-.886,.452,y)).multiplyScalar(.89+.09*y),730,.021)
    sculpt(shin,22,16,(x,y,z)=>[x*elbow,y*.198-.106,z*elbow],(c,x,y)=>c.copy(paw).lerp(tint,.53*smooth(-.518,.664,y)),590,.016)
    const col=robot?under:paw
    oval(foot,0,0,.029,.125,.092,.153,col)
    for(let j=-1;j<=1;j++)oval(foot,j*.059,-.022,.129-.014*abs(j),.055,.056,reptile?.106:.081,reptile?bib:col,12)
    if(arm)for(let limb of [foot,shin,upper])limb.scale.setScalar(.68)
    if(robot)oval(shin,0,.005,0,.133,.131,.129,coat)
  }
  const band=group(neck,0,options.accessory==='scarf'?-.326:-.379,-.099)
  band.rotation.x=.154
  if(options.collar||options.accessory==='scarf'){
    const scarf=options.accessory==='scarf'
    const hue=options.collar||(scarf?0x43a99c:0x2d9999)
    const loop=mesh(band,new THREE.TorusGeometry(.307,scarf?.081:.037,12,48),hue)
    loop.rotation.x=PI/2
    if(scarf){
      const tie=oval(band,.142,-.11,.289,.079,.216,.046,hue)
      tie.rotation.z=.49
      oval(band,.068,0,.328,.101,.084,.089,hue)
    }else{
      oval(band,0,-.058,.335,.058,.068,.021,metal)
      oval(band,0,-.049,.351,.023,.026,.006,0xffeca8)
    }
  }
  if(options.accessory==='bow'){
    const bow=group(head,-.29,.308,.233)
    bow.rotation.z=.39
    for(let k of [-1,1])oval(bow,.096*k,0,0,.113,.086,.065,0xec4866)
    oval(bow,0,0,.037,.064,.059,.051,0xff7690)
  }
  if(options.accessory==='flower'){
    const flower=group(head,-.334,.286,.187)
    for(let i=0;i<7;i++)oval(flower,.077*sin(i*TAU/7),.077*cos(i*TAU/7),.017,.045,.056,.026,0xffe9d6)
    oval(flower,0,0,.052,.054,.053,.029,metal)
  }
  if(options.accessory==='crown'){
    const crown=group(head,0,.406,.044)
    mesh(crown,new THREE.CylinderGeometry(.186,.164,.092,24),metal)
    for(let i=0;i<7;i++){
      const x=.147*sin(i*TAU/7),z=.147*cos(i*TAU/7)
      mesh(crown,new THREE.ConeGeometry(.082,.155,9),metal,x,.092,z)
      oval(crown,x,.166,z,.028,.028,.028,metal)
    }
    oval(crown,0,.034,.186,.041,.05,.019,0x37cbae)
  }
  // Batch the rigid parts of each joint, never the articulated or morphed meshes.
  function compact(g){
    const sets=new Map()
    for(const m of g.children){
      if(m.isGroup){compact(m);continue}
      if(!m.isMesh||m.morphTargetInfluences||m.material===shadeMat)continue
      if(!sets.has(m.material))sets.set(m.material,[])
      sets.get(m.material).push(m)
    }
    for(const [mat,parts] of sets)if(parts.length>1){
      const shapes=parts.map(m=>{
        m.updateMatrix()
        let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry
        geo.deleteAttribute('uv')
        return geo.applyMatrix4(m.matrix)
      })
      const geo=mergeGeometries(shapes)
      for(let m of parts){m.geometry.dispose();g.remove(m)}
      mesh(g,geo,mat)
    }
  }
  compact(rig)
  let step=0,gait=0,tilt=.024,pitch=0,yaw=0,nextBlink=3.6,lastBlink=-8
  const pose={sleep:0,sit:0,pet:0,eat:0,jump:0,play:0,dance:0,listen:0,trick:0,wash:0,swim:0}
  const sy=ferret?.706:otter?.853:capy?.828:bunny?.904:1
  rig.scale.set(ferret?.884:1,sy,ferret?1.223:bunny?.867:1)
  const dirty=new C(0x9c7752),wet=new C(0xb5c8d3)
  function update(dt,t,state={}){
    let action=state.action||'idle'
    const speed=abs(state.speed||0)||(action==='run'?3.3:action==='walk'?1.1:0)
    const move=speed>.086
    const cadence=.87+.563*speed
    const halfStride=min(.332,speed/(4*cadence))
    const a=1-exp(-dt*9),b=1-exp(-dt*5)
    gait+=((move?min(1.5,.67+speed*.185):0)-gait)*a
    step+=dt*(move?TAU*cadence:5)
    for(let key in pose){
      let on=action===key||key==='eat'&&action==='drink'
      pose[key]+=(+on-pose[key])*(key==='sleep'?b*.599:key==='jump'?a:a*.788)
    }
    const {sleep,sit,pet,eat,jump,play,dance,listen,trick,wash,swim}=pose
    if(t>=nextBlink){lastBlink=t;nextBlink=t+2.11+rnd()*4.3}
    const blink=max(1-sat(abs(t-lastBlink-.076)/.088),sleep,pet*.986,eat*.62*max(0,sin(t*6.94)),wash)
    const breath=sin(t*(2.82-.96*sleep))
    const happy=pet+listen+play+trick+dance+wash
    const bound=bunny?max(0,sin(step))*gait*.163:0
    const flit=dragon?sat(gait-.77)*(.348+.061*sin(17.48*t)):0
    const beat=sin(8.8*t),hop=sat(beat)*dance*.186+abs(cos(step))*gait*.053+play*.106*abs(sin(t*6.5))+bound+flit
    const resting=sat(sit+trick)
    const paddle=sin(t*7.15)
    const bounce=hop+breath*.012+.033*swim*paddle
    const headBob=sin(t*1.81)*.011+abs(sin(step))*gait*.027
    const low=-.285*sleep-.138*resting-.198*swim
    const shake=wash*sin(t*23.1)
    const headLow=-.378*sleep-.324*eat-.109*pet-.076*resting-.148*swim
    trunk.position.set(.039*beat*dance,bodyY+bounce+low,-.142-.074*resting)
    trunk.rotation.set(.078+.052*eat-.399*resting,.051*sin(step)*gait+shake*.175,-.081*beat*dance+.086*swim*paddle)
    trunk.scale.set(1+breath*.013,1+breath*.029-.108*sleep,1)
    neck.position.set(beat*dance*.095+.029*swim*paddle,headY+bounce+headBob+headLow-.049*gait,headZ+.097*eat+.079*sleep-.046*resting)
    if(slime){
      neck.position.y=.602+hop+.074*abs(sin(step))*gait-.254*sleep-.11*eat
      head.scale.set(1-.041*breath+.162*sleep,1+.052*breath-.402*sleep-.16*eat,1)
    }
    const lx=state.lookX||0,ly=state.lookY||0
    const idle=1-sat(gait+sleep+eat)
    tilt+=(-.049+.071*sin(.93*t)*idle+.247*listen+.131*pet+.161*dance*beat+.25*shake+.088*sleep-tilt)*b
    yaw+=((.447*lx+.117*sin(t*.808)+.096*sin(1.337*t))*idle+.069*sin(step)*gait+.172*sleep+.192*shake-yaw)*a
    pitch+=(-.086-.24*ly*idle-.093*listen-.15*pet+.047*breath+.586*eat+.091*eat*sin(7.1*t)+.098*sleep-.175*jump+.086*gait-.123*swim-pitch)*a
    head.rotation.set(pitch,yaw,tilt,'YXZ')
    if(snout){
      const chewing=sin(t*10.37)*eat
      snout.position.y=(capy?-.196:-.151)+.015*chewing+(bunny?.006*sin(t*17.53):0)
      snout.rotation.x=chewing*.044
    }
    if(tongue){
      const pant=dog?.6:husky?.22:0
      const out=sat(pant+play+pet*.62+trick+dance+(dog||husky?gait*.48:0)+eat*(.3+.34*sin(10.37*t)))*(1-sleep)
      tongue.visible=out>.08
      tongue.scale.y=out*(.86+.11*sin(t*9.18))
    }
    for(const {lid,eyeball,pupil} of eyes){
      eyeball.visible=blink<.895
      lid.visible=!eyeball.visible
      eyeball.scale.y=max(.084,1-.986*blink)
      pupil.position.x=lx*.012*idle
      pupil.position.y=ly*.012*idle
    }
    for(const {ear,k} of ears){
      const flick=pow(max(0,sin(1.58*t+.819*k)),19)*sin(25*t)
      ear.rotation.x=(dog?.129:.046)+.041*sin(t*2.946+k)+gait*.117*sin(step+k)+flick*.165+.397*sleep-.173*listen
      ear.rotation.z=-k*((dog?.026:bunny?.21:cat?.297:.489)+flick*.118+.163*pet+sleep*.203-.171*listen+.077*gait*sin(step)+.131*shake)
    }
    tail.position.set(0,.515+(cat||husky?low:.74*low)+bounce,reptile?-.438:-.599)
    tail.rotation.y=.051*sin(t*2.217)+.183*happy*sin(t*8)+.159*gait*sin(step)+.471*sleep+(dog?.31*sin(t*5.7)*(1-sleep):0)
    tail.rotation.z=-.039*sleep+.138*play
    for(const part of tailShapes){
      part.morphTargetInfluences[0]=(.587+.359*happy)*sin(t*(dog?4.16:2.21))*(1-.798*sleep)
      part.morphTargetInfluences[1]=.511*cos(3.739*t)+.411*happy*sin(t*7.5)
    }
    for(const {k,wing} of wings)wing.rotation.y=k*(.632+.207*sin(t*2.683)+(.358*jump+.236*gait)*sin(t*17.48)-.427*play)
    for(const {k,front,upper,shin,foot,shadow,arm} of legs){
      // During stance, move the paw backward at ground speed. Swing
      // through a smooth arc, with hind and front pairs in opposite phase.
      const phase=step+(bunny?(front?0:1.042):(k===1?PI:0)+(front?0:PI))
      const cycle=(phase%TAU)/TAU
      const lift=max(0,sin(phase))*gait
      const reach=(cycle<.5?2*smooth(0,.5,cycle)-1:3-4*cycle)*halfStride
      const px=k*(front?.209:reptile?.269:.233)
      const py=bodyY-.035+bounce-.239*sleep-(front?.036:.264)*resting-.162*swim
      const pz=(front?.224:reptile?-.097:-.514)-.061*resting
      const fx=px+k*(.067*sleep+.032*resting)
      const wave=front&&k===-1?trick:0
      const fy=.089+swim*(.069+.089*paddle*k)+lift*.143+(arm?.32:0)+wave*(.34+beat*.064)+hop*dance+.076*jump+bound*.78+flit
      const fz=(front?.296:reptile?.092:-.52)+reach*(arm?.36:1)+.128*swim*k*cos(t*7.15)+.233*sleep+(front?.079:.211)*resting+.174*wave
      foot.position.set(fx,fy,fz)
      if(reptile&&!front)foot.scale.set(1.24,1.224,1.317)
      foot.rotation.x=lift*.22-.839*wave+.33*jump
      shadow.position.set(fx,.025/sy,fz+.027)
      shadow.visible=!arm&&fy<.214&&swim<.2&&jump<.12&&root.position.y<.15
      shadow.scale.x=1.088-.924*(fy-.089)
      upper.position.set(px,py,pz)
      // Analytic two-link solution in the sagittal plane. A planted foot
      // stays locked as the chest rises, with hocks bending away from elbows.
      const dy=py-fy,dz=fz-pz,dist=max(.001,Math.hypot(dy,dz))
      const r=arm?.173:.252
      const off=(front?-1:1)*min(.142,sqrt(max(0,r*r-.25*dist*dist)))
      const ky=(py+fy)*.5+dz*off/dist,kz=(pz+fz)*.5+dy*off/dist
      shin.position.set((px+fx)*.5,ky,kz)
      upper.rotation.x=-Math.atan2(kz-pz,py-ky)
      shin.rotation.x=-Math.atan2(fz-kz,ky-fy)
      upper.rotation.z=shin.rotation.z=(fx-px)*1.6
      upper.scale.y=min(1.49,max(.52,Math.hypot(ky-py,kz-pz)/.248))
      shin.scale.y=min(1.49,max(.52,Math.hypot(fy-ky,fz-kz)/.248))
    }
    skin.color.setHex(0xffffff).lerp(dirty,sat(state.dirt||0)*.672).lerp(wet,sat(state.wet||0)*.62)
    if(furry)skin.roughness=.89-.53*sat(state.wet||0)
  }
  update(0,0)
  function dispose(){
    root.traverse(o=>o.geometry?.dispose())
    for(let mat of [...materials.values(),skin,glint,shadeMat])mat.dispose()
    root.removeFromParent()
  }
  return {root,update,dispose}
}
