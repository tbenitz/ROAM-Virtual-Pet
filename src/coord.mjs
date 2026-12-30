// Shared by the in-browser hub and the optional persistent WebSocket service.
// All times are local monotonic deltas. No clock agreement between screens is needed.
export const DISPLAY = 2600, HOLD = 4300, TRAVEL = 1500
const LIVE = 3800, FORGET = 45000
const text = (s,n) => String(s||'').replace(/[\x00-\x1f<>]/g,'').slice(0,n)
const record = x => x && typeof x==='object' && !Array.isArray(x)
const copy = x => JSON.parse(JSON.stringify(x))
const key = () => makeCode()
export function makeCode(){
  const symbols='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), v=>symbols[v%32]).join('')
}
export function coordinator({pet, store=()=>{}, wait=0, now=()=>performance.now()}){
  const devices=new Map(), seen=new Map(), actions=[]
  let owner='', next='', dir=1, epoch='', held=now()+wait, limit=0, arrive=0, revision=1
  pet = copy(pet)
  const online=(d,t=now())=> d && d.up && d.open && t-d.last<LIVE
  const push=(d,m)=>{if(d?.open && d.last>=0) d.post(m)}
  function broadcast(){
    const t=now(), list=[...devices.values()].filter(d=>d.last>=0)
    const view={kind:'view',owner,next,direction:dir,epoch,arriving:t<arrive,revision,devices:list.map(d=>({
      ...d.info,id:d.id,online:!!online(d,t)
    }))}
    for(const d of list){
      if(!d.open) continue
      if(d.rev!==revision) { d.rev=revision; push(d,{...view,pet:copy(pet)}) }
      else push(d,view)
    }
  }
  function grant(id,enter=true){
    owner=id; next=''; epoch=key(); held=now()+HOLD; arrive=enter?now()+TRAVEL:0
    broadcast()
  }
  function flush(){
    if(next || !owner || now()<arrive || !online(devices.get(owner)) || now()>=held) return
    while(actions.length) {
      const a=actions.shift()
      if(a.expires>now()) push(devices.get(owner),{kind:'action',epoch,action:a.action,from:a.from,id:a.id})
    }
  }
  function save(data){
    if(!record(data)) return
    pet=copy(data); revision++; store(pet)
  }
  function tick(){
    const t=now()
    let changed=false
    for (const [id,d] of devices) {
      if(d.live!==!!online(d,t)){d.live=!!online(d,t); changed=true}
      if(!d.stable && d.last>=0 && t-d.last>FORGET) {devices.delete(id); changed=true}
    }
    if(arrive && t>=arrive) {arrive=0;changed=true}
    if(next && t>limit) { // Stop renewing the old owner. A stalled screen must lose its lease first.
      if(t>=held) finish()
    } else if(owner && t>=held) finish()
    if(!owner && t>=held) {
      const d=[...devices.values()].find(v=>online(v,t))
      if(d) grant(d.id,false)
    }
    if(changed) broadcast()
    flush()
  }
  function finish(){
    const dest=next
    owner=''; next=''; held=now(); epoch=''; arrive=0
    if(dest && online(devices.get(dest))) grant(dest)
    else broadcast()
  }
  function attach(id,post,stable=false){
    const prior=devices.get(id)
    if(typeof id!=='string' || (id===owner && now()<held) || !/^[a-z0-9-]{8,50}$/i.test(id) || (!prior && devices.size>=48) || prior?.open && now()-prior.last<LIVE) return null
    const d={id,post,stable,last:-1,open:true,up:false,rev:0,info:{name:'Screen',habitat:'cabin',position:0}}
    devices.set(id,d)
    function close(){
      if(devices.get(id)!==d || !d.open)return
      d.open=false
      if(d.last<0)devices.delete(id)
      broadcast()
    }
    function receive(m){
      if(devices.get(id)!==d || !d.open || !record(m))return
      const t=now()
      if(m.kind==='pulse' && Number.isSafeInteger(m.seq)){
        const first=d.last<0, before=JSON.stringify(d.info), lastUp=d.up
        d.last=t; d.up=!!m.up
        d.info={name:text(m.name,36)||'Screen',habitat:text(m.habitat,50)||'cabin',position:Math.max(-99,Math.min(99,Number(m.position)||0))}
        if(!owner && t>=held && d.up) grant(id,false)
        else if(first || lastUp!==d.up || before!==JSON.stringify(d.info)) broadcast()
        const ok = d.up && id===owner && (!next || t<limit)
        if(ok)held=t+HOLD
        push(d,{kind:'pong',seq:m.seq,lease:ok?epoch:''})
        flush();return
      }
      if(d.last<0)return
      if(m.kind==='bye' || m.kind==='release'){
        if(owner===id && m.epoch===epoch) {
          save(m.pet)
          if(m.kind==='bye'||!m.up)d.up=false
          finish()
        }
        if(m.kind==='bye')close()
        tick();return
      }
      if(!online(d))return
      if(m.kind==='save' && owner===id && m.epoch===epoch && t<held){
        save(m.pet);broadcast()
      } else if(m.kind==='transfer' && !next && owner && m.to!==owner && online(devices.get(m.to))) {
        next=m.to; limit=t+TRAVEL+1150
        dir=devices.get(next).info.position >= devices.get(owner).info.position ? 1 : -1
        broadcast()
      } else if(m.kind==='action' && record(m.action) && typeof m.id==='string' && m.id.length<=60 && !seen.has(m.id)) {
        seen.set(m.id,t)
        if(seen.size>2048)seen.delete(seen.keys().next().value)
        if(actions.length<100)actions.push({id:m.id,action:m.action,from:id,expires:t+12000})
        flush()
      }
    }
    return {receive,close}
  }
  return {attach,tick, get pet(){return pet}}
}
