import { createServer } from 'node:http'
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { WebSocketServer } from 'ws'
import { coordinator, HOLD } from '../src/coord.mjs'

const port=Number(process.env.PORT||8787), base=resolve(process.env.DATA_DIR||'./worlds')
const origins=(process.env.ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean)
const maxRooms=Number(process.env.MAX_ROOMS||100), boot=performance.now(), sessions=new Map()
mkdirSync(base,{recursive:true,mode:0o700})
let count=readdirSync(base).filter(f=>f.endsWith('.json')).length
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/plain'}); res.end('ROAM coordinator online\n')})
const wss=new WebSocketServer({server,maxPayload:100*1024,perMessageDeflate:false})
function room(msg){
  const code=msg.code
  if(typeof code!=='string'||!/^[A-Z2-9]{20}$/.test(code))return
  if(sessions.has(code))return sessions.get(code)
  const path=resolve(base,code+'.json'), found=existsSync(path)
  if(!found && (!msg.create||count>=maxRooms||!msg.pet||typeof msg.pet!=='object'||Array.isArray(msg.pet)))return
  function store(pet){
    writeFileSync(path+'.tmp',JSON.stringify(pet),{mode:0o600})
    renameSync(path+'.tmp',path)
  }
  if(!found){store(msg.pet);count++}
  const hub=coordinator({pet:JSON.parse(readFileSync(path,'utf8')),store,wait:found?Math.max(0,boot+HOLD-performance.now()):0})
  sessions.set(code,hub)
  return hub
}
wss.on('connection',(ws,req)=>{
  if(origins.length && !origins.includes(req.headers.origin))return ws.close(1008,'Origin not allowed')
  if(wss.clients.size>300)return ws.close(1013,'Busy')
  let link, rate=0, t=Date.now()
  const send=m=>{
    if(ws.readyState!==1)return
    if(ws.bufferedAmount>400*1024)return ws.terminate()
    ws.send(JSON.stringify(m))
  }
  const timeout=setTimeout(()=>{if(!link)ws.close(1008,'Handshake timed out')},8000)
  ws.on('message',raw=>{
    try{
      if(Date.now()-t>=1000){t=Date.now();rate=0}
      if(++rate>60)return ws.close(1008,'Please slow down')
      const m=JSON.parse(raw.toString())
      if(!link){
        if(m?.kind!=='hello')return ws.close(1008,'Missing hello')
        link=room(m)?.attach(m.id,send)
        if(!link)return ws.close(1008,'Room unavailable')
        send({kind:'ready'})
      } else link.receive(m)
    } catch(error) {
      if(!(error instanceof SyntaxError))console.error('Could not process room update',error.code||error.name)
      ws.close(1011,'Cannot process message')
    }
  })
  ws.on('close',()=>{clearTimeout(timeout);link?.close()})
  ws.on('error',()=>ws.terminate())
})
setInterval(()=>{for(const hub of sessions.values())hub.tick()},200).unref()
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('ROAM listening on '+port))
