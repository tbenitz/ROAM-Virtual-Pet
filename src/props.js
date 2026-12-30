import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const catalogue={
 bowl:['Food bowl','#dc5334',.36,.2,.36],water:['Water dish','#529bba',.32,.18,.32],bed:['Cloud bed','#69a795',.83,.28,.62],ball:['Fetch ball','#e65031',.172,.344,.172],blocks:['Stacking blocks','#edaf51',.38,.76,.14],car:['Wind-up car','#379b90',.32,.24,.18],
 sprinkler:['Sprinkler','#85ae55',.22,.22,.22],pot:['Houseplant','#d78b60',.34,1,.34],lamp:['Floor lamp','#f7c666',.27,1.75,.27],cushion:['Floor cushion','#e3985e',.52,.25,.48],stool:['Side table','#a56542',.46,.72,.4],vase:['Porcelain vase','#4a94a1',.18,.43,.18],box:['Toy chest','#aa6231',.42,.58,.32],pool:['Splash pool','#579eb4',1,.16,.78],trampoline:['Trampoline','#bc5c49',.68,.29,.68],tunnel:['Pet tunnel','#77ac96',.5,.94,.62],ramp:['Launch ramp','#d49b51',.54,.6,.9],tree:['Pine tree','#457657',.53,2,.53],screen:['Television','#3c4957',.76,1,.2],feeder:['Treat machine','#c47840',.31,.95,.27],hoop:['Agility ring','#ed6d40',.65,1.45,.1],frame:['Photo frame','#a06346',.44,.76,.17],rock:['Garden stone','#a49c8b',.33,.36,.28],gift:['Gift box','#de4b4b',.22,.45,.22],sand:['Sandcastle','#edbf7d',.5,.75,.45],crystal:['Glow stones','#6ec7ba',.3,.74,.28]};
export const entry=(type,x,z,color)=>({id:crypto.randomUUID(),type,x,z,rot:0,size:1,color:color||catalogue[type][1]});
export function furnish(id){
 const items=[entry('bowl',-1.79,.71),entry('ball',1.47,1.02,'#e95136'),entry('bed',2.38,-1.48,id==='beach'?'#f08455':'#71a6a0')];
 if(id==='yard')items.push(entry('sprinkler',-2,-1.25),entry('blocks',1.7,-.4));
 if(id==='beach')items.push(entry('sand',-2.5,-1.2));
 if(id==='forest')items.push(entry('rock',-2,-1.6),entry('crystal',-2.35,-1.76));
 if(id==='apartment')items.push(entry('car',-1.8,-1.2));
 return items;
}
const PI=Math.PI,tau=2*PI, V=(x,y,z)=>new T.Vector3(x,y,z);
const geos=new Map(), mats=new Map();
function cached(key,make){if(!geos.has(key))geos.set(key,make());return geos.get(key)}
function material(c){
 if(c.isMaterial)return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.68}));
 return mats.get(c)
}
export function mesh(g,geo,c,x=0,y=0,z=0){
 let m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m
}
export function oval(g,c,x,y,z,a,b=a,d=a){
 let m=mesh(g,cached('o',()=>new T.SphereGeometry(1,24,16)),c,x,y,z);m.scale.set(a,b,d);return m
}
function box(g,c,x,y,z,a,b,d,r=.025){
 let m=mesh(g,cached([a,b,d,r].join(),()=>new RoundedBoxGeometry(a,b,d,2,r)),c,x,y,z);return m}
function cyl(g,c,x,y,z,a,b,h){
 return mesh(g,cached('c'+[a,b,h],()=>new T.CylinderGeometry(a,b,h,32)),c,x,y,z)}
function tor(g,c,x,y,z,r,h){
 let m=mesh(g,cached('t'+[r,h],()=>new T.TorusGeometry(r,h,12,48)),c,x,y,z);m.rotation.x=PI/2;return m}
export function model(type,c,photo){
 let g=new T.Group(),w='#fff2d4',br='#77472f',dk='#343643',yellow='#ffbd47',green='#669c57';
 let lit=(color,n=1)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:n});
 let paw=(x,y,z)=>{oval(g,w,x,y,z,.052,.038,.01);for(let i=-1;i<=1;i++)oval(g,w,x+i*.042,y+.053-.016*i*i,z-.005,.015,.02,.009)};
 switch(type){
 case 'bowl':case 'water':{
 cyl(g,c,0,.094,0,.306,.36,.166);tor(g,'#542d25',0,.023,0,.338,.02);tor(g,w,0,.176,0,.293,.026);
 cyl(g,type==='water'?lit('#64bbdf',.24):br,0,.176,0,.276,.27,.01);
 if(type==='bowl'){paw(0,.081,.336);for(let k=0;k<37;k++){let a=k*2.398,r=Math.sqrt(k/37)*.246;oval(g,[br,'#ad5a2e','#c07534'][k%3],Math.cos(a)*r,.205+.067*(1-r/.246),Math.sin(a)*r,.043,.036,.044).rotation.x=k}}
 break}
 case 'bed':case 'cushion':{
 let bed=type==='bed';g.scale.set(bed?1:.64,bed?1:.85,bed?.75:.59);
 cyl(g,c,0,.09,0,.8,.77,.14);oval(g,w,0,.14,0,.69,.095,.69);tor(g,c,0,.2,0,.718,.135);tor(g,w,0,.291,0,.802,.009);
 for(let i=0;i<6;i++)oval(g,'#e4d3b9',.33*Math.sin(i*PI/3),.222,.33*Math.cos(i*PI/3),.027,.01,.027);
 if(bed)box(g,'#d48945',0,.2,.852,.21,.108,.018);break}
 case 'ball':{
 oval(g,c,0,0,0,.172);
 for(let j=0;j<2;j++){
 let points=[];
 for(let i=0;i<44;i++){let a=i/44*tau,b=.64+Math.sin(a*2)*.4;points.push(V(.172*Math.cos(a)*Math.cos(b),.172*Math.sin(a)*Math.cos(b),.172*Math.sin(b)*(j?-1:1)))}
 mesh(g,cached('ball'+j,()=>new T.TubeGeometry(new T.CatmullRomCurve3(points,true),80,.011,6,true)),w)
 }
 g.rotation.set(.37,-.6,-.36);break}
 case 'car':{
 box(g,c,0,.135,0,.57,.142,.29,.049);box(g,yellow,-.04,.227,0,.32,.152,.26,.045);box(g,'#485967',-.04,.229,0,.28,.097,.267);
 for(let i of [-1,1])for(let j of [-1,1]){cyl(g,dk,i*.174,.092,j*.143,.091,.091,.067).rotation.x=PI/2;oval(g,w,i*.174,.092,j*.183,.047,.047,.01)}
 for(let i of [-1,1])oval(g,lit(yellow),.28,.159,i*.082,.014,.034,.035);break}
 case 'blocks':for(let i=0;i<6;i++){
 let a=new T.Group();g.add(a);a.position.set(i<3?(i-1)*.267:i<5?(i-3.5)*.267:0,i<3?.133:i<5?.399:.665,0);box(a,[c,'#71b8ab','#d7593c'][i%3],0,0,0,.264,.264,.264);tor(a,w,0,0,.133,.072,.013).rotation.x=0;
 }break;
 case 'stool':
 for(let x of [-.34,.34])for(let z of [-.29,.29])cyl(g,br,x,.339,z,.05,.039,.667);box(g,c,0,.687,0,.92,.088,.8,.043);break;
 case 'vase':oval(g,c,0,.169,0,.18,.167,.18);cyl(g,c,0,.313,0,.088,.135,.2);tor(g,w,0,.415,0,.089,.017);tor(g,w,0,.136,0,.174,.018);break;
 case 'pot':cyl(g,c,0,.194,0,.24,.174,.37);tor(g,c,0,.355,0,.23,.036);cyl(g,br,0,.37,0,.222,.222,.017);
 for(let i=0;i<13;i++){let a=i*2.398,l=.07+i*.014;let m=oval(g,i%2?green:'#3d7e4c',Math.sin(a)*l,.76-l,Math.cos(a)*l,.087,.31,.07);m.rotation.order='YXZ';m.rotation.y=a;m.rotation.x=i*.095}break;
 case 'tree':cyl(g,br,0,.4,0,.1,.13,.8);for(let i=0;i<4;i++)cyl(g,c,0,.73+.301*i,0,.026,.61-.103*i,.8);break;
 case 'crystal':for(let i=-1;i<=1;i++){let m=mesh(g,new T.OctahedronGeometry(.26),lit(c,.35),i*.162,.25,0);m.scale.set(.55,i?1.2:1.92,.56);m.rotation.z=-i*.42}break;
 case 'lamp':cyl(g,br,0,.054,0,.16,.2,.1);cyl(g,br,0,.85,0,.032,.032,1.6);cyl(g,lit(c,.42),0,1.52,0,.187,.29,.41);oval(g,lit('#ffda95'),0,1.34,0,.192,.09,.192);break;
 case 'tunnel':cyl(g,new T.MeshStandardMaterial({color:c,side:T.DoubleSide}),0,.457,0,.46,.46,1.22).geometry=cached('tunnel',()=>new T.CylinderGeometry(.46,.46,1.22,36,1,true));g.children[0].rotation.x=PI/2;
 for(let i=-2;i<=2;i++)tor(g,w,0,.457,i*.302,.461,.025).rotation.x=0;break;
 case 'hoop':tor(g,c,0,.82,0,.605,.054).rotation.x=0;box(g,w,0,.135,0,.15,.27,.15);box(g,c,0,.05,0,.89,.1,.34);break;
 case 'ramp':box(g,c,0,.289,0,1.08,.05,1.88).rotation.x=.32;for(let x of [-.43,.43])box(g,br,x,.27,-.79,.084,.54,.12);break;
 case 'sprinkler':cyl(g,c,0,.061,0,.176,.234,.115);cyl(g,dk,0,.116,0,.084,.084,.207);box(g,yellow,0,.206,0,.39,.069,.08);break;
 case 'trampoline':case 'pool':{let swim=type==='pool';cyl(g,swim?lit('#4faed0',.14):dk,0,swim?.072:.23,0,.66,.66,swim?.14:.046);tor(g,c,0,swim?.084:.236,0,.647,.088);
 if(swim)g.scale.set(1.4,1,1.08);else for(let i=0;i<5;i++)cyl(g,br,.61*Math.cos(tau*i/5),.118,.61*Math.sin(tau*i/5),.04,.036,.226);break}
 case 'box':case 'gift':box(g,c,0,.283,0,.83,.55,.64);box(g,c,0,.524,0,.87,.13,.68);box(g,yellow,0,.45,.332,.12,.12,.05);
 if(type==='gift'){g.scale.set(.54,.7,.67);box(g,w,0,.3,0,.127,.625,.694);box(g,w,0,.3,0,.88,.627,.1);for(let i of [-1,1])tor(g,w,.111*i,.674,0,.103,.031).rotation.x=0}break;
 case 'feeder':box(g,c,0,.478,0,.622,.96,.47,.071);box(g,dk,0,.265,.23,.431,.28,.036);oval(g,lit('#9df4ae'),0,.72,.224,.086,.086,.027);paw(0,.524,.244);break;
 case 'screen':case 'frame':{
 let tv=type==='screen',b=tv?1.52:.88,h=tv?.832:.664;box(g,c,0,h*.5+.087,0,b,h,.082);
 let mat=lit(tv?'#306484':'#ecc177',.33);if(!tv&&photo){let tex=new T.TextureLoader().load(photo);tex.colorSpace=T.SRGBColorSpace;mat=new T.MeshBasicMaterial({map:tex})}
 mesh(g,cached('pic'+tv,()=>new T.PlaneGeometry(b-.087,h-.087)),mat,0,h*.5+.087,.045);
 for(let i of [-1,1])box(g,c,i*b*.34,.046,0,.072,.092,.28);break}
 case 'rock':mesh(g,cached('stone',()=>new T.DodecahedronGeometry(.328)),c,0,.157,0).scale.y=.666;break;
 case 'sand':box(g,c,0,.197,0,.7,.394,.65);for(let i of [-1,1])for(let j of [-1,1])cyl(g,c,i*.324,.298,j*.277,.116,.17,.592);cyl(g,c,0,.565,0,.114,.172,.43);box(g,br,0,.15,.328,.166,.3,.024);break;
 }return g
}
let ready;
export function initPhysics(){return ready??=R.init()}
export function playground(scene,items,bounds,impact){
 let world=new R.World(V(0,-9.81,0)),objects=[],dynamic=[],acc=0,design=false;
 let floor=(x,y,z,a,b,d)=>world.createCollider(R.ColliderDesc.cuboid(a,b,d).setTranslation(x,y,z).setRestitution(.24));
 floor(0,-.1,0,8,.1,8);for(let s of [-1,1]){floor(s*(bounds.x+.32),2,0,.1,2,6);floor(0,2,s*(bounds.z+.32),6,2,.1)}
 const events=new R.EventQueue(true),byHandle=new Map();
 function physics(o,m,shape,at,dyn,rot){
 let desc=dyn?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.fixed();
 let b=world.createRigidBody(desc.setTranslation(at.x,at.y,at.z).setRotation(rot||m.quaternion).setAngularDamping(1).setLinearDamping(.32));
 if(dyn)b.enableCcd(true);
 let col=world.createCollider(shape.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS).setRestitution(o.data.type==='ball'?.91:.21).setFriction(.61),b);
 o.bodies.push(b);byHandle.set(col.handle,o);
 if(dyn)dynamic.push({o,m,b})
 }
 function add(d){
 let {type,x,z,size:s,color,rot}=d,m=model(type,color,d.photo),o={m,data:d,bodies:[]};m.userData.item=d.id;m.scale.setScalar(s);scene.add(m);objects.push(o);
 let [,,a,h,b]=catalogue[type];m.position.set(x,0,z);m.rotation.y+=rot;
 if(type==='ball'){m.position.y=a*s;physics(o,m,R.ColliderDesc.ball(a*s).setDensity(2.2),m.position,true)}
 else if(type==='blocks'){
 m.updateMatrixWorld(true);
 for(let child of [...m.children]){scene.attach(child);child.userData.item=d.id;physics(o,child,R.ColliderDesc.cuboid(.132*s,.132*s,.132*s),child.position,true)}
 }else if(type==='ramp')physics(o,m,R.ColliderDesc.cuboid(.54*s,.025*s,.94*s),V(x,.29*s,z),false,m.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),.32)));
 else if(!['car','pool','tunnel','hoop'].includes(type)){
 if(type==='vase'||type==='gift'||type==='box'){
 const parent=new T.Group();scene.add(parent);parent.position.set(x,h*s/2,z);parent.rotation.y=rot;parent.attach(m);o.m=parent;parent.userData.item=d.id;physics(o,parent,R.ColliderDesc.cuboid(a*s,h*s/2,b*s),parent.position,true)
 }else physics(o,m,R.ColliderDesc.cuboid(a*s,h*s*.5,b*s),V(x,h*s*.5,z),false)
 }
 return o}
 items.forEach(add);
 function find(type){return objects.find(o=>o.data.type===type)}
 function toss(x,z,vx=0,vz=-4,vy=2.5,y=1.5){
 let o=find('ball')||add(entry('ball',0,0)),b=o.bodies[0];b.setTranslation(V(x,y,z),true);b.setLinvel(V(vx,vy,vz),true);b.setAngvel(V(-6,1.4,4),true);o.m.visible=true;return o}
 function step(dt){
 if(design)return;
 acc+=Math.min(.08,dt);
 while(acc>=1/60){world.step(events);acc-=1/60;events.drainCollisionEvents((a,b,start)=>{if(!start)return;let oa=byHandle.get(a),ob=byHandle.get(b);if(ob?.data.type==='ball')[oa,ob]=[ob,oa];if(oa?.data.type==='ball'&&new T.Vector3().copy(oa.bodies[0].linvel()).length()>.4)impact(oa,ob)})}
 for(let {m,b,o} of dynamic){m.position.copy(b.translation());m.quaternion.copy(b.rotation());if(o.data.type==='ball'){o.data.x=m.position.x;o.data.z=m.position.z}}
 }
 function dispose(){
 for(let m of [...objects.map(o=>o.m),...dynamic.map(o=>o.m)]){m.removeFromParent();m.traverse(c=>{if(c.material&&!mats.has(c.material.color?.getStyle())&&![...mats.values()].includes(c.material)){c.material.map?.dispose();c.material.dispose()}})}
 world.free();events.free()
 }
 return {world,objects,find,add,toss,step,dispose,dynamic,setDesign(flag){design=flag}}
}
