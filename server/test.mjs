import test from 'node:test'
import assert from 'node:assert/strict'
import {coordinator,DISPLAY,HOLD,TRAVEL,makeCode} from '../src/coord.mjs'

function world(wait=0){
  let time=50, pet={food:5}
  const hub=coordinator({pet,now:()=>time,wait,store:value=>{pet=value}})
  function screen(position=0){
    const id=makeCode(), inbox=[], channel=hub.attach(id,m=>inbox.push(m))
    const last=type=>inbox.findLast(m=>m.kind===type)
    const send=channel.receive
    const pulse=()=>send({kind:'pulse',up:true,position,name:'Screen',seq:time})
    pulse()
    return {id,inbox,last,pulse,send,close:channel.close}
  }
  return {screen,hub,advance:ms=>{time+=ms;hub.tick()},saved:()=>pet}
}
test('first call wins, physical directions agree and owner releases before the next grant',()=>{
  const w=world(), a=w.screen(), b=w.screen(-1), c=w.screen(1)
  const old=a.last('pong').lease
  assert.ok(old)
  assert.equal(b.last('pong').lease,'')
  b.send({kind:'transfer',to:b.id})
  c.send({kind:'transfer',to:c.id})
  const v=a.last('view')
  assert.equal(v.direction,-1)
  assert.equal(v.next,b.id)
  assert.equal(v.owner,a.id)
  w.advance(1500)
  b.pulse()
  assert.equal(b.last('pong').lease,'')
  a.send({kind:'release',epoch:old,pet:{food:8},up:true})
  b.pulse();a.pulse()
  assert.ok(b.last('pong').lease)
  assert.notEqual(b.last('pong').lease,old)
  assert.equal(a.last('pong').lease,'')
  assert.equal(b.last('view').owner,b.id)
  assert.equal(b.last('view').pet.food,8)
  a.send({kind:'save',epoch:old,pet:{food:0}})
  assert.equal(w.saved().food,8)
})
test('lost connection cannot shorten a lease or claim an overlapping session',()=>{
  const w=world(), a=w.screen(), b=w.screen()
  a.close()
  assert.equal(w.hub.attach(a.id,()=>{}),null)
  assert.ok(DISPLAY<HOLD)
  w.advance(HOLD-1);b.pulse()
  assert.equal(b.last('pong').lease,'')
  w.advance(2);b.pulse()
  assert.ok(b.last('pong').lease)
})
test('commands in flight wait for the new screen and duplicates are ignored',()=>{
  const w=world(), a=w.screen(), b=w.screen()
  a.send({kind:'transfer',to:b.id})
  const meal={kind:'action',id:'one',action:{cmd:'feed'}}
  b.send(meal);b.send(meal)
  assert.equal(a.last('action'),undefined)
  assert.equal(b.last('action'),undefined)
  a.send({kind:'release',epoch:a.last('pong').lease,up:true})
  b.pulse();b.send(meal)
  assert.equal(b.last('action'),undefined)
  w.advance(TRAVEL)
  assert.equal(b.inbox.filter(m=>m.kind==='action').length,1)
})
test('after a restart, old permissions expire before a replacement is issued',()=>{
  const w=world(HOLD),a=w.screen()
  assert.equal(a.last('pong').lease,'')
  w.advance(DISPLAY);a.pulse()
  assert.equal(a.last('pong').lease,'')
  w.advance(HOLD-DISPLAY);a.pulse()
  assert.ok(a.last('pong').lease)
})
test('if a target goes offline during the walk, another screen gets the next grant',()=>{
  const w=world(),a=w.screen(),b=w.screen(),c=w.screen()
  a.send({kind:'transfer',to:b.id})
  b.close()
  a.send({kind:'bye',epoch:a.last('pong').lease})
  c.pulse()
  assert.ok(c.last('pong').lease)
})
test('the browser hub can resume after the page was suspended for a long time',()=>{
  const w=world(), inbox=[]
  const link=w.hub.attach(makeCode(),m=>inbox.push(m),true)
  link.receive({kind:'pulse',up:true,seq:1})
  link.receive({kind:'pulse',up:false,seq:2})
  w.advance(120000)
  link.receive({kind:'pulse',up:true,seq:3})
  assert.ok(inbox.find(m=>m.kind==='pong'&&m.seq===3)?.lease)
})
