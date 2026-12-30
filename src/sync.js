// One local tab (or the optional WebSocket service) coordinates all leases.
// Hosts work offline. WebRTC is started only when the user enables pairing.
import {Peer} from 'peerjs'
import {coordinator, DISPLAY, HOLD, TRAVEL, makeCode} from './coord.mjs'

const now=()=>performance.now()
const uid=()=>makeCode().toLowerCase()
const clone=o=>JSON.parse(JSON.stringify(o))
const normalize=s=>String(s||'').toUpperCase().replace(/[\s-]/g,'')
const addr=code=>'roam-3-'+code.slice(0,10).toLowerCase()
function rpcUrl(url) {
  if(!url)return ''
  try {
    const u=new URL(url)
    if(!u.username&&!u.password&&!u.hash&&(u.protocol==='wss:'||u.protocol==='ws:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))return u.href
  }catch{}
  throw new Error('Use a wss:// coordinator URL or ws://localhost for testing.')
}

async function storage(initialPet,error) {
  const fresh=()=>({code:makeCode(),mode:'solo',url:'',id:uid()})
  let db,failed=false
  function warn(){
    if(!failed){failed=true;error('Local saves unavailable. Keep this tab open to retain progress.')}
  }
  try{
    db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('roam.world.v1',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('world')
      req.onsuccess=()=>resolve(req.result)
      req.onerror=req.onblocked=reject
    })
  }catch{warn()}
  const cache={pet:clone(initialPet),config:fresh()}
  async function open(){
    if(!db)return cache
    return new Promise(resolve=>{
      try{
        const tx=db.transaction('world','readwrite'),table=tx.objectStore('world')
        for(const k of ['config','pet']){
          const q=table.get(k)
          q.onsuccess=()=>{if(q.result)cache[k]=q.result;else table.put(cache[k],k)}
        }
        tx.oncomplete=()=>resolve(cache)
        tx.onabort=()=>{warn();resolve(cache)}
      }catch{warn();resolve(cache)}
    })
  }
  function put(k,v){
    cache[k]=clone(v)
    if(!db)return
    try{
      const tx=db.transaction('world','readwrite')
      tx.objectStore('world').put(cache[k],k);tx.onabort=warn
    }catch{warn()}
  }
  return {open,put}
}

export async function connect({name='This screen',habitat='cabin',initialPet={},onChange=()=>{},onAction=()=>{},onError=()=>{}}={}){
  const db=await storage(initialPet,onError)
  const initial=await db.open()
  let profile=initial.config, pet=clone(initial.pet), me=profile.id
  let details={name,habitat,position:0}
  let mode='solo',status='Starting',code='',url='',devices=[],owner='',phase='away',direction=1,epoch=''
  let active=false,ready=false,local=false,guestTab=false,until=0,untilUTC=0
  let lastPong=0,lastPulse=0,lastWrite=0,dirty=false,lastView='',lastTag='',seq=0
  let generation=0, wire=()=>{}, cleanup=()=>{}, startSharing=()=>{}, endSharing=()=>{}, unlock=()=>{}
  let depart,arrive,writing,ticker,bc,pending=[],persisted=true
  const pulses=new Map(), retired=new Set(), applied=new Set()
  const visible=()=>active && owner===me && !document.hidden && now()<until && Date.now()<untilUTC
  function snapshot(){return {me,mode,status,code:mode==='solo'?'':code,url,devices,owner,visible:visible(),phase,direction,pet}}
  function notify(force=false){
    const tag=[status,phase,mode,owner,code,visible(),direction,lastView].join('|')
    if(!force && tag===lastTag)return
    lastTag=tag
    onChange(snapshot())
  }
  function transition(s){status=s;notify()}
  function remember(){
    if(guestTab)return
    profile={id:me,mode,code,url}
    db.put('config',profile)
  }
  function pulse(){
    if(!ready)return
    lastPulse=now()
    const n=++seq
    pulses.set(n,[lastPulse,Date.now()])
    if(pulses.size>12)pulses.delete(pulses.keys().next().value)
    wire({...details,kind:'pulse',seq:n,up:!document.hidden})
  }
  function sendPet(){
    clearTimeout(writing)
    if(!dirty||!visible())return
    dirty=false;lastWrite=now()
    wire({kind:'save',epoch,pet:clone(pet)})
  }
  function save(data){
    if(!visible())return
    pet=data;dirty=true
    clearTimeout(writing)
    const delay=lastWrite+(local?900:750)-now()
    if(delay>0)writing=setTimeout(sendPet,delay)
    else sendPet()
  }
  function conceal(){
    active=false;until=0;untilUTC=0;phase='away'
    clearTimeout(depart);clearTimeout(arrive)
    notify()
  }
  function release(bye=false){
    const token=epoch, wasOwner=owner===me && token && !retired.has(token)
    if(wasOwner)retired.add(token)
    const message={kind:bye?'bye':'release',epoch:token,pet:wasOwner?clone(pet):undefined,up:!document.hidden}
    dirty=false
    conceal()
    if(!ready || !wasOwner&&!bye)return
    wire(message)
  }
  function transferOut(){
    if(phase==='leaving')return
    clearTimeout(arrive)
    phase='leaving'
    const token=epoch
    depart=setTimeout(()=>{
      if(token!==epoch||phase!=='leaving')return
      // Hide first. A pair of frames allows the empty scene to be painted
      // before the coordinator is told that a new lease can start.
      active=false;notify()
      let done=false
      const complete=()=>{
        if(done||token!==epoch||phase!=='leaving')return
        done=true;release()
      }
      requestAnimationFrame(()=>requestAnimationFrame(complete))
      setTimeout(complete,180)
    },TRAVEL)
  }
  function drain(){
    if(!visible() || phase!=='here')return
    const todo=pending;pending=[];todo.forEach(receive)
  }
  function receive(m){
    if(!m||typeof m!=='object')return
    if(m.kind==='ready'){
      if(ready)return
      ready=true;lastPong=now()
      if(!local){transition('Connected');if(!persisted)remember();persisted=true}
      pulse();return
    }
    if(!ready)return
    if(m.kind==='view'){
      const old=epoch
      owner=m.owner; devices=m.devices; direction=m.direction; epoch=m.epoch
      const switched=old!==epoch
      if(switched){
        active=false;phase='away'
        clearTimeout(depart);clearTimeout(arrive)
        pending=[];dirty=false
      }
      const replace=m.pet && (switched || owner!==me || !active)
      if(replace)pet=m.pet
      lastView=JSON.stringify(devices)
      if(owner===me&&!retired.has(epoch)){
        if(m.next && active)transferOut()
        if(!active && phase!=='leaving')phase=m.arriving?'arriving':'here'
        if(switched && !m.next)pulse()
      } else {active=false;phase='away'}
      notify(!!replace);return
    }
    if(m.kind==='pong'){
      const sent=pulses.get(m.seq)
      if(!sent)return
      pulses.delete(m.seq);lastPong=now()
      if(m.lease===epoch && epoch && owner===me && !retired.has(epoch) && !document.hidden){
        if(now()-sent[0]>=DISPLAY||Date.now()-sent[1]>=DISPLAY)return
        until=sent[0]+DISPLAY;untilUTC=sent[1]+DISPLAY
        if(!active && phase!=='leaving'){
          active=true
          if(phase==='arriving'){
            const token=epoch
            arrive=setTimeout(()=>{if(epoch===token && phase==='arriving'){phase='here';notify();drain()}},TRAVEL)
          } else phase='here'
          notify()
          drain()
        }
      }
      return
    }
    if(m.kind==='action' && m.epoch===epoch && !applied.has(m.id) && owner===me) {
      if(!visible()||phase!=='here'){if(pending.length<100)pending.push(m);return}
      applied.add(m.id)
      if(applied.size>2048)applied.delete(applied.keys().next().value)
      onAction(m.action,m.from)
      save(pet)
    }
  }
  function reset(){
    ++generation
    clearInterval(ticker);clearTimeout(writing)
    release(true)
    cleanup();cleanup=()=>{}
    wire=()=>{};startSharing=endSharing=()=>{}
    retired.clear();pulses.clear()
    active=ready=local=dirty=false;owner=epoch='';devices=[];lastView=''
    notify()
  }
  function heartbeat(drop){
    clearInterval(ticker)
    ticker=setInterval(()=>{
      if(active&&!visible())conceal()
      if(ready && now()-lastPulse>=600)pulse()
      if(ready && !local && now()-lastPong>6500)drop()
    },150)
  }
  function openBC(){
    try{return new BroadcastChannel('roam-pair-3-'+code)}catch{return null}
  }
  function openHub(wait=0){
    const gen=generation
    local=true;guestTab=false
    const hub=coordinator({pet,store:p=>db.put('pet',p),wait})
    const self=hub.attach(me,receive,true), channels=new Map()
    let peer,retry,dead=false
    const clock=setInterval(hub.tick,200)
    bc=openBC()
    if(bc)bc.onmessage=({data:d})=>{
      if(!d||d.to!==':'||d.from===me)return
      const id=d.from
      if(d.msg?.kind==='hello'){
        if(d.msg.code!==code)return
        if(channels.has(id))channels.get(id).close()
        const client=hub.attach(id,m=>bc?.postMessage({from:':',to:id,msg:m}))
        if(!client)return
        channels.set(id,client)
        bc.postMessage({from:':',to:id,msg:{kind:'ready'}})
      } else {
        channels.get(id)?.receive(d.msg)
        if(d.msg?.kind==='bye')channels.delete(id)
      }
    }
    function inbound(conn){
      let client
      const timeout=setTimeout(()=>{if(!client)conn.close()},9000)
      conn.on('data',d=>{
        if(!client){
          if(d?.kind!=='hello'||d.code!==code||d.id===me)return conn.close()
          client=hub.attach(d.id,m=>{if(conn.open)conn.send(m)})
          if(!client)return conn.close()
          conn.send({kind:'ready'})
          return
        }
        client.receive(d)
      })
      function disconnect(){clearTimeout(timeout);client?.close()}
      conn.on('close',disconnect);conn.on('error',disconnect)
    }
    function advertise(){
      if(dead||generation!==gen||mode!=='host')return
      transition('Pairing…')
      function failed(){
        if(dead||generation!==gen||mode!=='host')return
        transition('Local only · retrying')
        clearTimeout(retry)
        retry=setTimeout(()=>{const old=peer;peer=null;old?.destroy();advertise()},6500)
      }
      try{
        const p=peer=new Peer(addr(code),{debug:0,secure:true})
        p.on('open',()=>{if(peer===p)transition('Hosting')})
        p.on('connection',inbound)
        p.on('disconnected',()=>{
          if(p!==peer||dead)return
          transition('Local only · retrying')
          clearTimeout(retry)
          retry=setTimeout(()=>{if(p===peer&&p.disconnected){try{p.reconnect()}catch{failed()}}},5000)
        })
        p.on('error',e=>{
          if(p!==peer||dead||['peer-unavailable','webrtc','network'].includes(e.type))return
          if(!p.open)failed()
        })
      }catch{failed()}
    }
    startSharing=advertise
    endSharing=()=>{
      clearTimeout(retry)
      const p=peer;peer=null;p?.destroy()
      for(const c of channels.values())c.close()
      channels.clear();bc?.close();bc=null
    }
    cleanup=()=>{dead=true;clearInterval(clock);endSharing();self.close()}
    wire=self.receive
    status=mode==='solo'?'On this device':'Pairing…'
    receive({kind:'ready'})
    heartbeat()
    if(mode==='host')advertise()
  }
  function remote(create=false){
    const gen=generation
    let family,dead=false,attempt=0,connecting
    const fresh=()=>generation===gen&&!dead
    function dial(){
      if(!fresh())return
      ++attempt
      const n=attempt
      let socket,peer,channel,rtc,bound=false,timer,retry,alert
      const live=()=>fresh()&&attempt===n
      const hello={kind:'hello',code,id:me}
      if(create){hello.create=true;hello.pet=clone(pet)}
      transition(n===1?'Connecting…':'Reconnecting…')
      function stop(){
        clearTimeout(timer);clearTimeout(retry);clearTimeout(alert)
        socket?.close();channel?.close();rtc?.close();peer?.destroy()
      }
      family=stop
      function failed(reason='Waiting for host'){
        if(!live())return
        ++attempt;ready=false
        conceal();stop()
        owner='';devices=[];epoch='';lastView=''
        transition(reason)
        connecting=setTimeout(()=>{
          if(!fresh())return
          if(guestTab && !ready && code===profile.code)tryLocal()
          else dial()
        },3200)
      }
      function bind(transmit){
        if(!live()||bound)return
        bound=true
        clearTimeout(timer);clearTimeout(retry);clearTimeout(alert)
        wire=transmit
        create=false
        receive({kind:'ready'})
        heartbeat(()=>failed(url?'Coordinator offline':'Waiting for host'))
      }
      timer=setTimeout(()=>failed(url?'Coordinator offline':'Waiting for host'),10000)
      alert=setTimeout(()=>{if(live()&&!bound)transition(url?'Connecting to server…':'Looking for host…')},2800)
      if(url) {
        try{
          socket=new WebSocket(url)
          const transmit=m=>{if(socket.readyState===1)socket.send(JSON.stringify(m))}
          socket.onopen=()=>{if(live())transmit(hello)}
          socket.onmessage=e=>{
            if(!live())return
            try{
              const m=JSON.parse(e.data)
              if(m.kind==='ready')bind(transmit)
              else receive(m)
            }catch{failed('Unreadable update')}
          }
          socket.onclose=e=>failed(e.code===1008?'Check room code or server access':'Coordinator offline')
        }catch{failed('Coordinator offline')}
        return
      }
      const localSend=m=>channel?.postMessage({from:me,to:':',msg:m})
      channel=openBC()
      if(channel){
        channel.onmessage=({data:d})=>{
          if(!live()||d?.from!==':'||d.to!==me)return
          if(d.msg?.kind==='ready')bind(localSend)
          else receive(d.msg)
        }
        localSend(hello)
      }
      retry=setTimeout(()=>{
        if(!live()||bound)return
        channel?.close();channel=null
        if(guestTab && code===profile.code && ['host','solo'].includes(profile.mode))return failed()
        try{
          peer=new Peer({secure:true,debug:0})
          peer.on('open',()=>{
            if(!live()||rtc)return
            rtc=peer.connect(addr(code),{reliable:true,serialization:'json'})
            const transmit=m=>{if(rtc?.open)rtc.send(m)}
            rtc.on('open',()=>transmit(hello))
            rtc.on('data',m=>{
              if(!live())return
              if(m?.kind==='ready')bind(transmit)
              else receive(m)
            })
            rtc.on('close',()=>failed())
            rtc.on('error',()=>failed())
          })
          peer.on('error',()=>{if(!bound)failed()})
        }catch{failed('Pairing unavailable')}
      },channel?700:5)
    }
    cleanup=()=>{dead=true;clearTimeout(connecting);family?.()}
    dial()
  }
  async function claim(){
    if(!navigator.locks)return true
    return new Promise(resolve=>{
      navigator.locks.request('roam.primary.3',{ifAvailable:true},lock=>{
        if(!lock)return resolve(false)
        return new Promise(releaseLock=>{
          unlock=releaseLock;resolve(true)
        })
      }).catch(()=>resolve(true))
    })
  }
  async function tryLocal(){
    const gen=generation
    const first=await claim()
    if(gen!==generation){if(first)unlock();return}
    reset()
    const latest=await db.open()
    profile=latest.config
    mode=profile.mode;url=profile.url;code=profile.code;me=profile.id;pet=clone(latest.pet)
    guestTab=!first
    if(!first){
      if(mode!=='server')mode='guest'
      me=uid()
    }
    if(mode==='solo'||mode==='host')openHub(mode==='host'?HOLD:0)
    else remote()
  }
  async function host(){
    if(mode==='host')return snapshot()
    if(!local){onError('Start pairing on the home screen or leave this connection first.');return snapshot()}
    mode='host';remember();startSharing()
    return snapshot()
  }
  async function join(input,endpoint=''){
    let address
    try{address=rpcUrl(endpoint.trim())} catch(e){onError(e.message);return snapshot()}
    const entered=normalize(input),create=!entered&&!!address
    if(!create&&!/^[A-Z2-9]{20}$/.test(entered)){
      onError('Enter the full 20-character pairing code.');return snapshot()
    }
    if(address===url&&entered===code){notify(true);return snapshot()}
    if(create&&local)sendPet()
    const needsWait=create && local && owner && owner!==me
    const copyPet=clone(pet)
    reset()
    mode=address?'server':'guest';url=address;code=entered||makeCode()
    // Only persist a pairing after a successful handshake. The owner's local
    // world is deliberately separate from borrowed worlds and server rooms.
    pet=copyPet;persisted=false
    if(needsWait){
      const gen=generation
      transition('Finishing handoff…')
      await new Promise(r=>setTimeout(r,HOLD))
      if(gen!==generation)return snapshot()
    }
    remote(create)
    return snapshot()
  }
  async function leave(){
    if(mode==='solo')return snapshot()
    if(guestTab){
      reset();mode='guest';url=code='';status='Disconnected'
      notify()
      return snapshot()
    }
    const needsWait=local && owner && owner!==me
    reset()
    const saved=await db.open()
    pet=clone(saved.pet)
    code=makeCode();url='';mode='solo';remember()
    openHub(needsWait?HOLD:0)
    return snapshot()
  }
  function identify(changes={}){
    for(const k of ['name','habitat','position'])if(changes[k]!==undefined)details[k]=changes[k]
    pulse()
  }
  function send(action){
    if(!ready || !owner){onError('Waiting for a connected display.');return false}
    wire({kind:'action',action,id:uid()});return true
  }
  function transfer(to){
    if(!ready||!devices.some(d=>d.id===to&&d.online)){
      onError('Open ROAM on that screen to bring it online.');return false
    }
    if(to===owner)return false
    wire({kind:'transfer',to});return true
  }
  function visibility(){
    if(document.hidden){
      if(owner===me)release()
      pulse()
    }else pulse()
  }
  function pagehide(){
    reset();unlock()
  }
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',pagehide)
  window.addEventListener('pageshow',e=>{if(e.persisted)tryLocal()})
  await tryLocal()
  return {snapshot,host,join,leave,identify,send,transfer,save}
}
