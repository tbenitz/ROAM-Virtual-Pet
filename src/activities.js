
import * as T from 'three'
import {model,oval} from './props.js'
import {pick} from './state.js'
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const extra=['fish','snowball','castle','treasure','puzzle','cook','hunt']
const gameNames={fish:'Fishing',snowball:'Snowball toss',castle:'Sandcastle',treasure:'Treasure hunt',puzzle:'Puzzle box',cook:'Pet kitchen',hunt:'Travel hunt'}
function cue(w,g){
 const target=g.recipe[g.score]
 w.quest((g.type==='puzzle'?'Unlock the box · ':'Cook a meal · ')+target+' ('+(g.score+1)+'/5)')
}
function bobber(w,x,z){
 const m=new T.Group()
 oval(m,'#e44439',0,0,0,.106);oval(m,'#fff6dc',0,.076,0,.093,.061,.093)
 oval(m,'#edb26c',0,.18,0,.024,.12,.024);m.position.set(x,.245,z)
 w.toy.add(m);return m
}
function jewel(w,x,z,c){
 let m=new T.Group();w.toy.add(m);m.position.set(x,.35,z)
 oval(m,c,0,0,0,.23,.23,.23);oval(m,'#fff9ec',-.068,.108,.167,.05,.035,.038);return m
}
export function startExtra(w,type){
 w.cancel();const t=w.time,g=w.game={type,start:t,score:0,next:t}
 w.toy=new T.Group();w.scene.add(w.toy)
 w.act('sit',60)
 if(type==='fish'){
  let pool=w.object('pool',0,.86);g.point=pool.m.position.clone()
  g.float=bobber(w,g.point.x,g.point.z)
  w.goto(g.point.x,g.point.z-.98,()=>w.act('sit',56))
  g.next=t+2+Math.random()*2;w.quest('Fishing · Wait for a bite')
 }
 if(type==='castle'){
   g.castle=model('sand','#eeb87a');g.castle.position.set(0,0,.91);g.castle.scale.setScalar(.41);w.toy.add(g.castle)
   w.quest('Sandcastle · Tap the castle to pack 6 layers')
 }
 if(type==='treasure'){
  g.treasure=v((Math.random()-.5)*2.7,0,(Math.random()-.5)*2)
  w.quest('Treasure · Tap the floor to dig. Follow the clues.')
 }
 if(type==='snowball'){
  g.target=jewel(w,0,0,'#e44631')
  w.quest('Snowballs · Hit the moving red target 5 times')
 }
 if(type==='puzzle'||type==='cook'){
  let colors=['#f55335','#ffc330','#3b9fea'],names=type==='puzzle'?['Red','Gold','Blue']:['Red apple','Yellow corn','Blueberries']
  g.options=colors.map((c,i)=>({m:jewel(w,(i-1)*Math.min(1,w.camera.aspect*1.76),1.02,c),name:names[i]}))
  g.recipe=Array.from({length:5},()=>pick(names));cue(w,g)
 }
 if(type==='hunt'){
  let dest=w.net.devices.filter(d=>d.online&&d.id!==w.net.me)
  if(!dest.length){w.cancel();w.notify('Pair a second screen to start a travel hunt.');return}
  let d=pick(dest);w.p.hunt={id:d.id,origin:w.net.me,name:d.name};w.onSave(w.p);w.quest('Travel hunt · Send your pet to '+d.name+' and find the star')
 }
}
export function resumeHunt(w){
 const h=w.p.hunt;if(!h||w.game)return
 if(h.id!==w.net.me){w.quest('Travel hunt · Visit '+h.name);return}
 w.toy=new T.Group();w.scene.add(w.toy)
 const g=w.game={type:'hunt',start:w.time,score:0}
 g.star=new T.Group();w.toy.add(g.star)
 for(let i=0;i<5;i++){
  let a=i*2*Math.PI/5
  oval(g.star,'#ffd641',.108*Math.sin(a),.108*Math.cos(a),0,.078,.177,.077).rotation.z=-a
 }
 g.star.position.set(.85,.49,.7);w.quest('Travel hunt · Tap the golden star')
}
export function updateExtra(w,g,t){
 if(g.type==='fish'){
  if(t>g.next){
    g.bite=!g.bite
    g.next=t+(g.bite?1.8:1.5+Math.random()*2.9)
    if(g.bite){w.sound.play('pop');w.burst(g.float.position);w.quest('Bite! Tap the float now · '+g.score+' / 3')}
    else w.quest('Fishing · Wait for a bite')
  }
  g.float.position.y=g.bite?.17+Math.sin(t*24)*.076:.26+Math.sin(t*3.5)*.022
 }
 if(g.target){g.target.position.x=Math.sin(t*1.76)*Math.min(1.89,w.camera.aspect*1.58);g.target.position.y=1.33+.4*Math.sin(t*2.45);g.target.position.z=.95}
 if(g.star){g.star.rotation.z=.21*Math.sin(t*4);g.star.position.y=.73+.16*Math.sin(t*3)}
}
export function extraTap(w,g,x,y,point){
 let close=m=>w.screenDist(m,x,y)<Math.max(46,innerHeight*.087)
 function finish(){w.gameOver(gameNames[g.type],16)}
 if(g.type==='fish'){
  if(!g.bite||!close(g.float)){w.notify('Tap the float when it dips.');return}
  w.burst(g.float.position);w.sound.play('pop');g.next=w.time
  if(++g.score>=3){w.p.meals.Fish=(w.p.meals.Fish||0)+1;finish()}
 }
 if(g.type==='snowball'){
  let hit=close(g.target),m=oval(w.scene,'#f6fbff',0,.44,2.9,.123)
  let p=hit?g.target.position:v(point.x,1,point.z)
  w.effects.push({m,v:p.clone().sub(m.position).multiplyScalar(4).add(v(0,1.23,0)),ttl:.25})
  if(hit){
   w.burst(p,'#fffafa');w.sound.play('pop');w.act('jump',.45)
   if(++g.score>=5)finish();else w.quest('Snowballs · '+g.score+' / 5')
  }
 }
 if(g.type==='castle'){
  if(Math.hypot(point.x,point.z-.91)>.97&&Math.abs(x-innerWidth*.5)>innerWidth*.13)return
  g.castle.scale.setScalar(.41+.12*++g.score);w.burst(g.castle.position,'#edbe79',5);w.sound.play('ball')
  if(g.score>=6){w.object('sand',0,.91);finish()}else w.quest('Sandcastle · '+(6-g.score)+' more layers')
 }
 if(g.type==='treasure'){
  let d=g.treasure.distanceTo(point)
  w.goto(point.x,point.z,()=>{
    if(w.game!==g)return
    w.burst(point,'#b47d4d',7)
    if(d<.54){w.object('gift',point.x,point.z);finish()}
    else w.quest('Dig '+(g.treasure.x>point.x?'right':'left')+' and '+(g.treasure.z<point.z?'farther back':'closer')+' · '+(d<1?'Warm':'Cold'))
  },2.7)
 }
 if(g.type==='puzzle'||g.type==='cook'){
  let o=g.options.find(d=>close(d.m));if(!o)return
  if(o.name!==g.recipe[g.score]){g.score=0;w.notify('Try the sequence again.');cue(w,g);return}
  w.burst(o.m.position,'#ffc948',5);w.sound.play('pop');w.act('trick',.55)
  if(++g.score>=5){finish();if(g.type==='cook')w.eat('Apple')}else cue(w,g)
 }
 if(g.star&&close(g.star)){w.p.hunt=null;finish()}
}

