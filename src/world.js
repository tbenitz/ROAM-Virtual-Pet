import {extra,startExtra,resumeHunt,extraTap,updateExtra} from './activities.js'

import * as T from 'three'
import {makeAnimal} from './animal.js'
import {makeHabitat} from './habitat.js'
import {catalogue,playground,model,entry,oval} from './props.js'
import {clamp,pick,age,level,evolve,remember,grow,favorite} from './state.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,TAU=2*PI
const mix=(a,b,f)=>a+(b-a)*f
const plane=new T.Plane(V(0,1,0),0)
const at=(o)=>o?.m.position||V()
const rad=()=>Math.random()*2-1
const diff=(x,y)=>Math.atan2(Math.sin(y-x),Math.cos(y-x))
function soft(){
 const c=document.createElement('canvas');c.width=c.height=96;const p=c.getContext('2d'),g=p.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#1a0c06c9');g.addColorStop(.51,'#26100665');g.addColorStop(1,'#190b0400');p.fillStyle=g;p.fillRect(0,0,96,96)
 return new T.CanvasTexture(c)
}
const speciesHabit={panda:'bed',dog:'ball',cat:'cushion',blackcat:'box',ferret:'gift',dragon:'hoop',husky:'ball',rabbit:'tunnel',raccoon:'box',otter:'pool',capybara:'water',alien:'crystal',slime:'pool',robot:'feeder',dino:'car'}
export class World{
 constructor(canvas,config,sound,notify,quest,saveRoom){
  Object.assign(this,{canvas,config,sound,notify,quest,saveRoom})
  const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  this.scene=new T.Scene()
  this.camera=new T.PerspectiveCamera(39,innerWidth/innerHeight,.045,100)
  this.camera.position.set(0,2.08,5.65);this.camera.lookAt(0,.8,0)
  this.ray=new T.Raycaster()
  this.yaw=0;this.pitch=0;this.zoom=1;this.aim=V(0,.8,0)
  this.follow=V();this.position=V();this.rotation=0;this.time=0;this.look={x:0,y:0,until:0}
  this.lastFrame=0;this.lastTick=0;this.night=0;this.rev=0;this.wet=0;this.scale=1;this.cool=15;this.mode='idle';this.effects=[]
  this.fill=new T.DirectionalLight(0xfff5e7,1.04);this.fill.position.set(-2,4,4);this.scene.add(this.fill)
  this.tex=soft();this.shadow=this.blob(1.99,1.68,.92)
  this.marker=new T.Mesh(new T.RingGeometry(.94,1,56),new T.MeshBasicMaterial({color:0xffb737,transparent:true,opacity:.95,depthTest:false}))
  this.marker.rotation.x=-PI/2;this.marker.renderOrder=9;this.scene.add(this.marker);this.marker.visible=false
  this.resize();addEventListener('resize',()=>this.resize())
  this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.notify('Graphics paused. Restoring the scene…')})
  this.canvas.addEventListener('webglcontextrestored',()=>this.notify('Graphics restored'))
 }
 resize(){
  let q=this.config.quality
  let ratio=Math.min(devicePixelRatio,q==='eco'?.8:q==='high'?2:1.45,Math.sqrt((q==='eco'?680000:q==='high'?2600000:1550000)/(innerWidth*innerHeight)))
  this.baseRatio=ratio;this.ratio=ratio;this.renderer.setPixelRatio(ratio);this.renderer.setSize(innerWidth,innerHeight,false)
  this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix()
  this.renderer.shadowMap.enabled=q!=='eco';this.frametimes=[]
 }
 blob(w,d,opacity){
  let m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({transparent:true,opacity,map:this.tex,depthWrite:false}))
  m.rotation.x=-PI/2;m.position.y=.029;this.scene.add(m);return m
 }
 setRoom(room){
  this.cancel();for(let e of this.effects)this.drop(e.m);this.effects.length=0;this.room=room;this.hab?.dispose();this.hab=makeHabitat(this.scene,room.base)
  this.position.set(0,0,0);this.rotation=0;this.follow.set(0,0,0);this.resetCamera();this.rebuild()
 }
 resetCamera(){this.yaw=this.pitch=0;this.zoom=1}
 rebuild(){
  this.props?.dispose()
  for(let [m] of this.shades||[]){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
  this.props=playground(this.scene,this.room.items,this.hab.bounds,(a,b)=>this.impact(a,b))
  this.props.setDesign(!!this.design)
  this.shades=this.props.objects.map(o=>{
    let [,,a,,b]=catalogue[o.data.type],s=o.data.size
    return [this.blob(a*s*3.3,b*s*3,.71),o]
  })
 }
 impact(a,b){
  this.sound.play('ball',at(a).x/4)
  if(!b)return
  if(b.data.type==='sprinkler'){this.sprayUntil=this.time+6;this.wet=1}
  if(b.data.type==='blocks'&&this.time>(this.chainCool||0)){
   this.chainCool=this.time+3;this.chain=true;this.float('✦',at(b))
  }
  if(b.data.type==='bowl')this.burst(at(b),'#ba6c35',14)
 }
 object(type,x,z){
  const found=this.props.find(type);if(found)return found
  let d=entry(type,x,z);this.room.items.push(d);let o=this.props.add(d);this.saveRoom();return o
 }
 setPet(p){
  this.p=p;const key=JSON.stringify([p.species,p.looks])
  if(key===this.key)return
  this.key=key;this.pet?.dispose();this.pet=makeAnimal(p.species,{...p.looks,low:this.config.quality==='eco'});this.scene.add(this.pet.root);this.pet.root.visible=false
 }
 setNet(s){
  const old=this.net;this.net=s
  if(this.pet)this.pet.root.visible=this.shadow.visible=!!s.visible
  if(s.visible){
   this.setPet(s.pet)
   if(!old?.visible){
    evolve(this.p);this.cancel();this.cool=15;this.position.set(0,0,0);this.rotation=0
    if(s.phase==='arriving'){
      this.p.nap=0;this.p.lastTrip=Date.now()
      this.transit={tick:performance.now(),x:-s.direction*6.1,z:0}
      this.sound.play('whistle',-s.direction*.6);remember(this.p,`Arrived in ${this.room.name} on ${this.config.name}`)
      this.p.visit[s.me]=Date.now()
    }else if(this.p.nap>Date.now())this.sleep(true);else if(this.p.hunt)resumeHunt(this)
   }
   if(s.phase==='leaving'&&old?.phase!=='leaving'){
    this.cancel();this.transit={tick:performance.now(),x:this.position.x,z:this.position.z};this.sound.play('whistle',s.direction*.6)
   }
   if(s.phase==='here'&&old?.phase==='arriving'){this.position.set(0,0,0);this.act('listen',2);this.float('♥');resumeHunt(this)}
  }else if(old?.visible){this.cancel();this.pet?.dispose();this.pet=null;this.key=null;this.p=null}
 }
 float(label,pos=this.position){
  if(!this.net?.visible)return
  let p=V(pos.x,1.66+pos.y,pos.z).project(this.camera),el=document.createElement('span')
  el.textContent=label;el.style.left=clamp((p.x+1)*50+rad()*3,8,90)+'%';el.style.top=clamp((1-p.y)*50,13,86)+'%'
  document.getElementById('particles').append(el);setTimeout(()=>el.remove(),1740)
 }
 drop(m){m.removeFromParent();if(m.userData.temp){m.material.dispose();m.geometry.dispose()}}
 burst(pos,color='#77d6e8',n=14){
  for(let i=0;i<n;i++){
   let m=oval(this.scene,color,pos.x,pos.y+.22,pos.z,.018+Math.random()*.024)
   m.castShadow=false;this.effects.push({m,v:V(rad()*1.14,1+Math.random()*1.45,rad()*1.1),ttl:1.1})
  }
 }
 goto(x,z,then,speed=1.55){
  this.target={x:clamp(x,-3.55,3.55),z:clamp(z,-2.06,1.65),then,speed}
  this.act(speed>2.1?'run':'walk',9)
 }
 act(mode,seconds,after=null){
  this.mode=mode;this.until=this.time+seconds;this.after=after
  if(!['walk','run'].includes(mode))this.target=null
 }
 idle(wait=7){this.cool=this.time+wait;this.act('idle',wait)}
 settle(){
  if(this.position.length()>.55)this.goto(0,0,()=>this.idle(10))
  else this.idle(9)
 }
 cancel(){
  this.target=null;this.after=null;this.game=null;this.carry=false;this.quest('')
  if(this.toy){this.drop(this.toy);this.toy=null}
  if(this.props?.find('ball'))this.props.find('ball').m.visible=true
  this.idle(8);this.sprayUntil=0;this.chain=false;this.carChain=0
 }
 earn(xp,message,delta={}){
  let p=this.p;if(!p)return
  let lv=level(p);p.xp+=xp;grow(p,delta);if(message)remember(p,message)
  const traits=p.personality
  for(const [skill,change] of Object.entries({Energy:delta.fitness,Confidence:delta.training,Playfulness:-(delta.bored||0),Intelligence:delta.smart,Appetite:delta.food,Affection:delta.love,Sociability:delta.heart,Curiosity:delta.curious})){
   if(change)traits[skill]=clamp(traits[skill]+change*.052)
  }
  if(level(p)>lv){this.notify('Level '+level(p)+(level(p)<=4?'! A new accessory is available.':'!'));this.sound.play('reward')}
  this.onSave?.(p)
 }
 eat(kind='Kibble',autonomous=false){
  const water=kind==='Water',treat=kind==='Treat',b=this.object(water?'water':treat?'feeder':'bowl',water?1.85:-1.79,.71)
  this.burst(at(b),water?'#7fd1f5':'#b96b32')
  const v=at(b)
  this.goto(v.x,v.z-.61,()=>{
   this.rotation=0;this.act(water?'drink':'eat',2.7,()=>this.settle())
   this.sound.play('eat',v.x/4);this.float(water?'💧':'♥')
  },2.36)
  if(!water){this.p.meals[kind]=(this.p.meals[kind]||0)+1;let h=new Date().getHours();this.p.hours[h]=(this.p.hours[h]||0)+1}
  this.earn(autonomous?0:4,water?'Had a drink of water':`Enjoyed ${kind.toLowerCase()} from ${this.from}`,water?{water:38,comfort:3}:{food:treat?13:28,heart:treat?9:5,love:2})
 }
 sleep(resume=false){
  const o=this.props.find('bed')||this.props.find('cushion'),v=at(o)
  if(!resume)this.p.nap=Date.now()+95000
  this.goto(v.x,v.z,()=>{this.act('sleep',Math.max(1,(this.p.nap-Date.now())/1000),()=>{this.p.nap=0;this.settle()});this.float('Zzz')})
  if(!resume)this.earn(2,`Curled up for a nap in ${this.room.name}`,{energy:10,comfort:9})
 }
 fetch(a={}){
  let x=clamp(Number(a.x)||0,-3,3),v=clamp(Number(a.v)||-4.2,-8,5)
  let ball=this.object('ball',1.45,1)
  this.props.toss(x,1.78,clamp(Number(a.dx)||rad()*2.7,-7,7),v,1.5,1.28)
  this.game={type:'fetch',start:this.time,ball};this.act('listen',12)
  this.sound.play('ball');this.quest('Fetch · Chase the ball')
 }
 gameOver(name,score=10){
  this.earn(score,`${name} · Earned ${score} XP`,{bored:-19,heart:8,energy:-4,fitness:3,training:2})
  this.p.games[name]=(this.p.games[name]||0)+1
  let spray=this.sprayUntil;this.cancel();this.sprayUntil=spray;this.sound.play('reward');this.float('⭐');this.notify(`${name}  +${score} XP`)
  this.act('trick',1.3,()=>this.settle())
 }
 gameStart(type){
  const g=this.game={type,start:this.time,score:0,next:this.time};this.act('play',60)
  if(type==='bubbles')this.quest('Bubble pop · Tap 8 bubbles')
  if(type==='car'){
   g.car=this.object('car',1.4,-.97);this.quest('Toy car · Tap the floor to steer')
  }
  if(type==='hide'){
   const choices=this.props.objects.filter(o=>o.data.type!=='ball');if(choices.length<2){choices.push(this.object('pot',-2,.1),this.object('bed',2,-1))}
   g.item=pick(choices);this.quest('Hide & seek · Tap objects to find the treat')
   this.act('sit',60)
  }
  if(type==='agility'){
   this.object('hoop',0,-.91);g.pads=['hoop','trampoline','ramp'].map((k,i)=>this.object(k,[0,-2,2][i],[-.9,.1,0][i]))
   this.quest('Agility · Tap the ring, trampoline, then ramp')
  }
  if(type==='tug'){this.quest('Tug · Tap your pet quickly!');this.act('play',30)}
  if(type==='paint'){this.quest('Paw painting · Tap the floor to make a trail')}
  if(type==='drone'||type==='disc'){
    let m=this.toy=new T.Group();this.scene.add(m);oval(m,'#f37941',0,0,0,.275,.048,.275);oval(m,'#ffcf78',0,.025,0,.222,.044,.222)
    if(type==='drone')for(let i of [-1,1])for(let j of [-1,1])oval(m,'#366871',i*.193,.064,j*.193,.142,.015,.142)
    this.quest(type==='drone'?'Drone chase · Tap to steer':'Flying disc · Jump to catch')
  }
 }
 command(a,from='This screen'){
  if(!this.p||!a)return
  let p=this.p,k=a.type
  if(k==='profile'){
   if(typeof a.name==='string'&&a.name.trim())p.name=a.name.trim().slice(0,18)
   if(this.species.some(v=>v.id===a.species))p.species=a.species
   if(typeof a.adult==='boolean')p.adult=a.adult
   if(a.looks)p.looks={accessory:['bow','scarf','crown','flower'].includes(a.looks.accessory)?a.looks.accessory:'none',tint:/^#[a-f0-9]{6}$/i.test(a.looks.tint)?a.looks.tint:null,collar:/^#[a-f0-9]{6}$/i.test(a.looks.collar)?a.looks.collar:null}
   this.setPet(p);this.float('♥');return this.onSave(p)
  }
  if(k==='route'){
   if(['manual','auto','stay','follow','schedule','adventure'].includes(a.travel))p.travel=a.travel
   if(Array.isArray(a.schedule))p.schedule=a.schedule.filter(s=>/^\d\d:\d\d$/.test(s?.time)&&typeof s?.id==='string').slice(-24)
   return this.onSave(p)
  }
  if(k==='lights'||k==='music'){
   p[k]=!p[k];if(k==='music'&&p.music)this.act('dance',6)
   this.onSave(p);return
  }
  if(k==='next')return this.nextRoom()
  if(k==='steer'&&this.game){this.game.goal=V(clamp(a.x,-3,3),0,clamp(a.z,-2,1.5));return}
  if(k==='tugtap'&&this.game?.type==='tug'){let g=this.game;g.score++;this.float('♥');if(g.score>=8)this.gameOver('Tug-of-war',14);else this.quest(`Tug · ${8-g.score} more taps`);return}
  this.cancel();p.nap=0;this.from=from
  if(k!=='hunt')p.hunt=null
  if(extra.includes(k)){startExtra(this,k);return}
  const happy=()=>this.settle()
  switch(k){
   case 'feed':case 'drink':case 'treat':{
    const food=k==='drink'?'Water':k==='treat'?'Treat':['Kibble','Apple','Carrot','Fish','Bamboo','Berries'].includes(a.food)?a.food:'Kibble'
    p.feeders[from]=(p.feeders[from]||0)+1;this.eat(food);break}
   case 'sleep':this.sleep();break
   case 'pet':this.act('pet',2.2,happy);this.sound.play('pet');this.float('♥');grow(p,{love:4,heart:6,bored:-3});p.personality.Affection=clamp(p.personality.Affection+.3);this.earn(3,`Got a cuddle from ${from}`);break
   case 'whistle':case 'call':this.sound.play('whistle');this.act('listen',.6,()=>this.goto(0,.4,()=>{this.act('trick',2.1,happy);this.float('♥')},2.86));break
   case 'fetch':this.fetch(a);break
   case 'go':this.goto(clamp(a.x,-3.4,3.4),clamp(a.z,-2,1.5),()=>this.idle(7),2.42);break
   case 'train':{
    let trick=['Wave','Spin','Sit','Dance','Jump'].includes(a.trick)?a.trick:'Wave'
    p.tricks[trick]=(p.tricks[trick]||0)+1;this.act(({Wave:'trick',Spin:'spin',Sit:'sit',Jump:'jump',Dance:'dance'})[trick],trick==='Spin'?1.28:2.7,happy);this.sound.play('reward');this.float('✦')
    this.earn(7,`Practiced ${trick.toLowerCase()} · ${p.tricks[trick]} times`,{training:4,smart:2,bored:-6});break}
   case 'wash':case 'sprinkler':case 'swim':{
    const o=k==='wash'?null:k==='swim'?this.object('pool',-1.9,-.95):this.object('sprinkler',1.4,-1.34)
    if(k==='sprinkler')this.sprayUntil=this.time+9
    let run=()=>{this.wet=1;this.act(k==='swim'?'swim':'wash',5,happy);this.burst(this.position);this.float('💧')}
    if(o)this.goto(at(o).x,at(o).z+(k==='swim'?0:.55),run,2.4);else run()
    this.earn(5,k==='wash'?'Had a bath':'Splashed in the water',{clean:44,heart:4,fitness:2});break}
   case 'bubbles':case 'hide':case 'agility':case 'tug':case 'car':case 'paint':case 'disc':case 'drone':this.gameStart(k);break
   case 'gift':this.object('gift',-.89,.61);this.float('🎁');this.earn(2,`Got a gift from ${from}`,{heart:6});break
   case 'chain':{
    for(const o of [['blocks',0,-.68],['car',-1.65,-1.52],['sprinkler',1.9,-1]])this.object(...o)
    this.rebuild();this.fetch({x:0,v:-6,dx:.001});this.game.launch=true;const b=this.props.find('blocks').data,side=b.z<0?1:-1;this.props.toss(b.x,b.z+side*1.69,0,-side*5,.76,.33);break}
   default:this.settle()
  }
  this.onSave(p)
 }


 tap(x,y){
  let hit=this.hit(x,y),g=this.game,v=this.ground(x,y)
  if(this.design){this.select(hit?.id||'');return}
  if(!this.net?.visible)return this.notify('Use the dock to send a remote action.')
  if(g&&extra.includes(g.type)){extraTap(this,g,x,y,v);return}
  if(g?.type==='bubbles'){
   const all=this.effects.filter(e=>e.bubble).sort((a,b)=>this.screenDist(a.m,x,y)-this.screenDist(b.m,x,y))
   if(all[0]&&this.screenDist(all[0].m,x,y)<Math.max(42,innerHeight*.07)){
    let e=all[0];e.ttl=0;this.burst(e.m.position,0xb4edfa,6);this.sound.play('pop');this.goto(e.m.position.x,e.m.position.z,()=>this.act('jump',.5),3)
    if(++g.score>=8)this.gameOver('Bubble pop',18);else this.quest(`Bubble pop · ${g.score} / 8`)
   }return
  }
  if(g?.type==='hide'){
    if(hit?.id===g.item.data.id){this.burst(at(g.item),'#ffc060');this.gameOver('Hide & seek',15)}
    else this.notify(at(g.item).x>v.x?'Look farther right':'Look farther left')
    return
  }
  if(g?.type==='tug')return this.command({type:'tugtap'})
  if(g?.type==='agility'){
   const pad=g.pads[g.score];if(hit?.id!==pad.data.id)return this.notify('Tap the '+catalogue[pad.data.type][0].toLowerCase())
   this.goto(at(pad).x,at(pad).z,()=>{
    this.act('jump',.8);this.sound.play('pop');this.float('✦')
    if(++g.score===3)this.gameOver('Agility',20);else this.quest('Agility · Tap the '+catalogue[g.pads[g.score].data.type][0].toLowerCase())
   },3.2);return
  }
  if(g?.type==='paint'){
   this.goto(v.x,v.z,()=>{if(++g.score>=6)this.gameOver('Paw painting',12);else this.quest(`Paw painting · ${6-g.score} spots left`)},2.7);return
  }
  if(g?.type==='drone'||g?.type==='car'){g.goal=v;return}
  if(g?.type==='disc'){if(this.toy.position.distanceTo(this.position)<1.97)this.gameOver('Flying disc',13);else this.notify('Jump when the disc is close!');return}
  if(hit?.pet)return this.command({type:this.p.nap>Date.now()?'call':'pet'})
  if(hit?.type){
   const type=({bowl:'feed',water:'drink',feeder:'treat',ball:'fetch',pool:'swim',bed:'sleep',cushion:'sleep',sprinkler:'sprinkler',car:'car',trampoline:'train',screen:'music',lamp:'lights',gift:'treat'})[hit.type]
   if(type)return this.command({type,trick:'Jump'})
  }
  this.command({type:'go',x:v.x,z:v.z})
 }
 raycast(x,y){this.ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},this.camera);return this.ray}
 ground(x,y){
  let v=this.raycast(x,y).ray.intersectPlane(plane,V())||V(0,0,-2)
  v.x=clamp(v.x,-3.48,3.48);v.z=clamp(v.z,-2,1.64);return v
 }
 screenDist(m,x,y){let p=m.position.clone().project(this.camera);return Math.hypot((p.x+1)*innerWidth/2-x,(1-p.y)*innerHeight/2-y)}
 hit(x,y){
  let list=this.props.objects.map(o=>o.m).concat(this.props.dynamic.map(d=>d.m))
  if(!this.design&&this.pet?.root.visible)list.push(this.pet.root)
  const results=this.raycast(x,y).intersectObjects(list,true)
  for(let {object} of results){
   while(object){
    if(object===this.pet?.root)return {pet:true}
    let d=this.room.items.find(o=>o.id===object.userData.item)
    if(d)return d
    object=object.parent
   }
  }
 }
 autonomous(){
  let p=this.p,s=p.stats,r=Math.random(),fav=this.props.find(speciesHabit[p.species])
  if(s.food<28)return this.eat('Kibble',true)
  if(s.water<25)return this.eat('Water',true)
  if(s.energy<22||(!p.lights||this.night>.8)&&r<.55)return this.sleep()
  if(p.music&&r<.6)return this.act('dance',5,()=>this.settle())
  let hour=new Date().getHours()
  if(s.food<68&&p.hours[hour]>=2&&r<.42)return this.eat(favorite(p.meals),true)
  if(r<.08&&Object.values(p.tricks).some(n=>n>=3)){
    const trick=favorite(p.tricks)
    return this.act(({Wave:'trick',Spin:'spin',Sit:'sit',Jump:'jump',Dance:'dance'})[trick],trick==='Spin'?1.28:2.4,()=>this.settle())
  }
  if(r<.12+(p.personality.Playfulness-70)*.002&&this.props.find('ball')){return this.fetch()}
  if(r<.4+(p.personality.Laziness-26)*.002)return this.act(pick(['sit','listen','pet']),3+Math.random()*4,()=>this.settle())
  let o=(fav&&r<.76)?fav:pick(this.props.objects)
  if(!o||r>.86)return this.goto(rad()*1.9,rad(),()=>this.act('sit',3,()=>this.settle()))
  const type=o.data.type
  if(type==='ball'&&p.species==='dog')return this.fetch()
  const destination=at(o).clone()
  this.goto(destination.x,destination.z+(['bed','cushion','pool','tunnel','trampoline'].includes(type)?0:.64),()=>{
    if(['vase','gift','box','blocks'].includes(type)&&['raccoon','ferret','cat','blackcat','dino'].includes(p.species))o.bodies.at(-1)?.applyImpulse(V(.08,.08,-.082),true)
    if(type==='pool'||type==='sprinkler'){this.wet=.94;this.burst(this.position)}
    if(type==='feeder')grow(p,{food:7})
    grow(p,{curious:1,bored:-3})
    this.act(({water:'drink',bowl:'eat',ramp:'jump',hoop:'jump',trampoline:'jump',pool:'wash',bed:'sit',cushion:'sit',screen:'dance',feeder:'eat'})[type]||'listen',3,()=>this.settle())
  })
 }
 react(dt,t){
   if(this.chain&&this.props.find('car')){this.chain=false;this.carChain=t}
   if(this.carChain&&t-this.carChain<3){
    let car=this.props.find('car'),s=this.props.find('sprinkler');if(car&&s){car.m.position.lerp(s.m.position,dt*2.1);if(car.m.position.distanceTo(s.m.position)<.34){this.sprayUntil=t+7;this.carChain=0;this.wet=1;this.burst(s.m.position);this.earn(7,'Set off the sprinkler with a chain reaction')}}
   }
 }
 followGame(dt){
  const g=this.game,t=this.time,elapsed=t-g.start
  if(extra.includes(g.type)){updateExtra(this,g,t);return}
  if(elapsed>60){this.cancel();this.notify('Activity finished. Play again anytime.');return}
  if(g.type==='fetch'){
   if(g.launch&&elapsed<1.55)return
   if(!this.carry&&elapsed>.29){
    let v=at(g.ball)
    if(v.y<.62&&Math.hypot(this.position.x-v.x,this.position.z-v.z)<.68||elapsed>7){
      this.carry=true;g.ball.m.visible=false;this.toy=model('ball',g.ball.data.color);this.toy.scale.setScalar(.73);this.scene.add(this.toy)
      this.quest('Fetch · Bringing it back')
      this.goto(0,.1,()=>{
       this.props.toss(.39,.83,.84,.53,.6,.44);this.gameOver('Fetch',8)
      },2.7)
    }else this.goto(v.x,v.z,()=>{},3.65)
   }
  }else if(g.type==='bubbles'&&t>g.next){
   g.next=t+.56
   const m=new T.Mesh(new T.SphereGeometry(.195,20,14),new T.MeshPhongMaterial({color:pick([0x76e5ff,0xffb3df,0xb2f8ce]),specular:0xffffff,shininess:15,transparent:true,opacity:.58,depthWrite:false}))
   m.userData.temp=true;this.scene.add(m);m.position.set(rad()*Math.min(2.6,this.camera.aspect*1.64),.15,Math.random()*.6+.52)
   oval(m,'#ffffff',-.07,.081,.15,.038);this.effects.push({m,v:V(rad()*.094,.48,0),ttl:5.4,bubble:true})
  }else if(g.type==='car'||g.type==='drone'){
   let m=g.car?.m||this.toy,v=m.position,goal=g.goal||V(2.2*Math.cos(elapsed*1.3),0,Math.sin(elapsed*2.6))
   m.rotation.y=-Math.atan2(goal.z-v.z,goal.x-v.x);v.lerp(goal,Math.min(1,dt*3))
   if(!g.car)v.y=1.76+Math.cos(t*2.4)*.13
   if(g.goal&&Math.hypot(v.x-goal.x,v.z-goal.z)<.2)g.goal=null
   this.goto(v.x,v.z,()=>{},2.66)
   if(elapsed>14)this.gameOver(g.car?'Toy car chase':'Drone chase',12)
  }else if(g.type==='disc'){
    this.toy.position.set(Math.cos(t*1.6)*2.2,1.4+.27*Math.sin(t*3.2),Math.sin(t*1.6))
    this.toy.rotation.z=.28*Math.cos(t*2);this.goto(this.toy.position.x,this.toy.position.z,()=>{},2.08)
  }else if(g.type==='tug'){this.rotation=.19*Math.sin(t*10)}
 }
 simulate(dt){
  let t=this.time,p=this.p,pos=this.position,phase=this.net.phase,mo=this.mode,speed=0
  if((phase==='leaving'||phase==='arriving')&&this.transit){
   const tr=this.transit,f=clamp((performance.now()-tr.tick)/1500,0,1),dir=this.net.direction,away=phase==='leaving'
   let k=away?clamp((f-.19)/.81,0,1):1-(1-f)**2
   pos.x=mix(tr.x,away?dir*6.55:0,k);pos.z=tr.z*(1-k)
   this.rotation=mix(dir*1.51,0,away?0:k**5);mo=away&&f<.19?'listen':'run';speed=4
  }else if(this.design){mo='sit'}
  else{
   if(this.game)this.followGame(dt)
   if(this.target){
    let a=this.target,dx=a.x-pos.x,dz=a.z-pos.z,dist=Math.hypot(dx,dz),step=Math.min(a.speed*dt,dist)
    if(dist<.056){this.idle(5);a.then?.()}
    else{
     this.rotation+=diff(this.rotation,Math.atan2(dx,dz))*Math.min(1,dt*11)
     pos.x+=dx/dist*step;pos.z+=dz/dist*step;speed=a.speed
     if((this.game?.type==='paint'||this.room.base==='snow'||this.wet>.44)&&t>(this.lastStamp||0)){
       this.lastStamp=t+.155
       let color=this.game?.type==='paint'?pick([0xec7453,0x719fc1,0xffca32,0x7bae65]):0x788b92
       const m=new T.Group();this.scene.add(m);m.position.copy(pos);m.position.y=.03;m.rotation.y=this.rotation
       oval(m,color,0,0,0,.062,.006,.052)
       for(let j=-1;j<=1;j++)oval(m,color,j*.05,0,.066-.018*j*j,.02,.006,.024)
       this.effects.push({m,v:V(),ttl:this.game?.type==='paint'?18:3,stamp:true})
     }
    }
   }else{
    if(this.mode==='spin')this.rotation+=dt*TAU/1.28
    else this.rotation+=diff(this.rotation,0)*Math.min(1,dt*6)
    if(t>this.until){
      const done=this.after;this.after=null
      if(done)done();else if(!this.game)this.autonomous()
    }
   }
   mo=this.mode
  }
  if(mo==='sleep'&&Math.floor(t*2)%6===0&&t-(this.zz||0)>1.7){this.zz=t;this.float('z')}
  if(t>this.lastTick+4){
   evolve(p);if(mo==='sleep')grow(p,{energy:3.1});this.lastTick=t;this.onSave?.(p)
  }
  let base=this.props.objects.find(o=>['bed','cushion','ramp','trampoline','pool'].includes(o.data.type)&&Math.hypot(pos.x-o.data.x,pos.z-o.data.z)<.56*o.data.size)
  let y=base?base.data.size*({bed:.21,cushion:.19,trampoline:.27,pool:-.025,ramp:.33})[base.data.type]:.018
  pos.y=mix(pos.y,y,Math.min(1,dt*12));let jump=mo==='jump'?Math.abs(Math.sin(t*4.3))*.56:0
  if(mo==='swim')jump=.054*Math.sin(t*5)
  const animal=this.pet,root=animal.root
  root.position.copy(pos);root.position.y+=jump;root.rotation.y=this.rotation
  this.shadow.position.set(pos.x,Math.max(.029,pos.y+.016),pos.z-.096)
  this.shadow.material.opacity=clamp(.95-jump*.95,.23,.95)
  const size=({Baby:1,Juvenile:1.02,Adolescent:1.05,Adult:1.08,Senior:1.06})[age(p)]
  root.scale.setScalar(size);this.wet=Math.max(0,this.wet-dt/28)
  let tracking=this.look.until>t&&!this.tv
  animal.update(dt,t,{action:mo==='spin'?'dance':mo,speed,lookX:tracking?this.look.x:0,lookY:tracking?this.look.y:0,wet:this.wet,dirt:(100-p.stats.clean)/105})
  if(this.carry&&this.toy)this.toy.position.set(pos.x+.94*Math.sin(this.rotation),pos.y+.64,pos.z+.94*Math.cos(this.rotation))
 }
 view(dt,visible){
  let ar=this.camera.aspect,t=this.time,portrait=ar<.81,editing=this.design
  const x=visible?this.position.x:0,z=visible?this.position.z:0
  let follow=visible&&this.net.phase==='here'&&!editing
  let targetX=follow?x*(this.tv?.85:portrait?.95:.55):0
  let f=1-Math.exp(-dt*(this.tv?1.7:3.25))
  this.follow.x=mix(this.follow.x,targetX,f);this.follow.z=mix(this.follow.z,follow?z*.6:0,f)
  let angle=this.yaw+(this.tv?.26*Math.sin(t*.117):0)
  let dist=(editing?7.6:this.tv?4.9+.48*Math.sin(t*.137):5.65)*this.zoom
  let height=editing?4.38:2.08+this.pitch+(this.tv?.36*Math.cos(t*.156):0)
  let cx=this.follow.x+(editing&&innerWidth>620?1.18:0)
  this.camera.position.lerp(V(cx+Math.sin(angle)*dist,height,this.follow.z+Math.cos(angle)*dist),f)
  this.aim.lerp(V(cx,editing?(innerWidth<=620?-1.63:.2):.8,this.follow.z),f)
  this.camera.fov=mix(this.camera.fov,editing&&innerWidth<=620?65:portrait?Math.max(42,Math.min(61,22/ar)):39,f)
  this.camera.lookAt(this.aim);this.camera.updateProjectionMatrix()
 }
 render(now,s){
  if(!this.hab||document.hidden)return
  let elapsed=(now-this.lastFrame)*.001,dt=clamp(elapsed,0,.08)
  if(elapsed<(this.config.quality==='eco'?.031:.015))return
  this.lastFrame=now;this.time+=dt;let t=this.time
  if(this.config.quality==='auto'&&elapsed<4){
   this.frametimes.push(elapsed)
   if(this.frametimes.length>=((elapsed>.095)?14:85)){
    let mean=this.frametimes.reduce((a,b)=>a+b,0)/90;this.frametimes.length=0
    let ratio=mean>.08?Math.max(this.baseRatio*.55,this.ratio*.78):mean>.036?Math.max(this.baseRatio*.61,this.ratio*.89):mean<.021?Math.min(this.baseRatio,this.ratio*1.04):this.ratio
    if(Math.abs(ratio-this.ratio)>.01)this.renderer.setPixelRatio(this.ratio=ratio)
   }
  }
  let clock=new Date(),h=clock.getHours()+clock.getMinutes()/60
  let night=this.room.light==='night'||s.pet.lights===false?1:this.room.light==='clock'?clamp((Math.abs(12.5-h)-5.45)/1.65,0,1):0
  this.night=mix(this.night,night,1-Math.exp(-dt*2));this.fill.intensity=1.04-.73*this.night
  let weather=this.room.weather==='auto'?['clear','snow','clear','rain'][Math.floor(Date.now()/180000)%4]:this.room.weather
  this.hab.update(dt,t,{night:this.night,weather,wind:.23});this.sound.tick(t,s.pet.music&&s.visible,weather==='rain')
  this.props.step(dt)
  for(let [m,o] of this.shades){m.position.x=at(o).x;m.position.z=at(o).z;m.visible=o.m.visible;if(o.data.type==='ball')m.material.opacity=.69/Math.max(1,at(o).y*3.4)}
  if(s.visible)this.react(dt,t)
  if(this.sprayUntil>t&&this.props.find('sprinkler')){
   const v=at(this.props.find('sprinkler'))
   for(let j=0;j<2;j++){let a=t*6+j*PI,m=oval(this.scene,'#85daee',v.x,.23,v.z,.026);m.castShadow=false;this.effects.push({m,v:V(Math.cos(a)*2,4.6,Math.sin(a)*2),ttl:1.18})}
  }
  for(let i=this.effects.length-1;i>=0;i--){
   let e=this.effects[i];e.ttl-=dt
   if(!e.bubble&&!e.stamp)e.v.y-=9.81*dt
   e.m.position.addScaledVector(e.v,dt)
   if(e.m.position.y<0||e.ttl<=0){this.drop(e.m);this.effects.splice(i,1)}
  }
  if(this.pet)this.pet.root.visible=s.visible
  this.shadow.visible=s.visible&&!!this.pet
  if(s.visible&&this.p&&this.pet)this.simulate(dt)
  let sel=this.room.items.find(i=>i.id===this.selected)
  this.marker.visible=!!(this.design&&sel)
  if(this.marker.visible){this.marker.position.set(sel.x,.042,sel.z);this.marker.scale.setScalar((.18+catalogue[sel.type][2])*sel.size)}
  this.view(dt,s.visible);this.renderer.render(this.scene,this.camera)
 }
 photo(){
  this.renderer.render(this.scene,this.camera);return this.canvas.toDataURL('image/jpeg',.93)
 }
}

