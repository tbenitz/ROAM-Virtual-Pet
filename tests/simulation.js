import { World } from '../src/world.js'
import { newPet, evolve, level } from '../src/state.js'
import { catalogue, initPhysics, furnish } from '../src/props.js'
import {extra} from '../src/activities.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import test from 'node:test'
await initPhysics()
const noop = () => {}
// Use the real play area, physics, behavior and action handlers without a browser renderer.
function fixture(){
 const w = Object.create(World.prototype)
 Object.assign(w,{
   config:{quality:'auto'},scene:new T.Scene(),time:0,position:new T.Vector3(),mode:'idle',
   lastTick:0,p:newPet(),net:{phase:'here',visible:true,me:'home',devices:[{id:'tv',name:'TV',online:true}]},
   pet:{root:new T.Group(),update:noop},rotation:0,room:{name:'Test',items:furnish('cabin')},
   wet:0,hab:{bounds:{x:3.6,z:2.1}},effects:[],sound:{play:noop},look:{},quest:noop,notify:noop,
   camera:new T.PerspectiveCamera(),tex:null,shadow:new T.Mesh(),onSave:noop,saveRoom:noop,float:noop
 })
 w.rebuild()
 w.advance=steps=>{
  for(let i=0;i<steps;i++){
   w.time+=1/60
   w.props.step(1/60)
   w.react(1/60,w.time)
   w.simulate(1/60)
   assert(Number.isFinite(w.position.x+w.position.y+w.position.z))
  }
 }
 return w
}
test('a ball hits the blocks and the toy car sets off the sprinkler before retrieval',()=>{
 const w=fixture()
 w.command({type:'chain'})
 w.advance(240)
 assert(w.sprayUntil>w.time)
 assert.equal(w.p.games.Fetch,1)
 assert.equal(w.p.xp,15)
 w.props.dispose()
})
test('animal care and play use the same growing pet',()=>{
 const w=fixture()
 w.command({type:'feed',food:'Bamboo'},'Phone')
 assert.equal(w.p.feeders.Phone,1)
 assert.equal(w.p.stats.food,100)
 for(const type of ['drink','fetch','go','pet','call','train','sleep','wash','sprinkler','swim','bubbles','car','disc','hide','agility','drone','paint','tug','gift','lights','music','stop',...extra]){
  w.command({type,x:.4,z:.2})
  w.advance(210)
 }
 assert.equal(w.p.hunt.id,'tv')
 assert.equal(w.p.tricks.Wave,1)
 assert(level(w.p)>1)
 for(const type in catalogue)w.object(type,.8,-.55)
 w.rebuild()
 w.advance(120)
 assert.equal(w.props.objects.length,Object.keys(catalogue).length)
 w.props.dispose()
})
test('long absences are forgiving',()=>{
 const p=newPet()
 p.updated-=86400000*800
 evolve(p)
 assert(p.stats.food>0 && p.stats.energy>0 && p.stats.water>0)
 assert(Object.values(p.stats).every(n=>Number.isFinite(n)&&n>=0&&n<=100))
})
