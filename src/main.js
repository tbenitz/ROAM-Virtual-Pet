
import {World} from './world.js'
import {catalogue,furnish,entry,initPhysics} from './props.js'
import {habitats} from './habitat.js'
import {speciesList} from './animal.js'
import {connect} from './sync.js'
import {stats,colors,level,age,mood,deviceName,newPet,localStore,Sound,clamp,pick,favorite,remember} from './state.js'
import {initArt,icon} from './art.js'
import QRCode from 'qrcode'
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
const canvas=$('world'),sound=new Sound(),settings={name:deviceName(),position:0,quality:'auto',active:'cabin',rooms:{},photos:[],sound:false}
let w,api,save,net,toastTimer,page='',prior='',shot,drag,editing,selected,joining,lastActivity=0,lastCheck=0,original,dirty,returnFocus,refreshId
const room=()=>settings.rooms[settings.active]
const pet=()=>net.pet
const dev=id=>net.devices.find(d=>d.id===id)
const titleBase=id=>habitats.find(h=>h.id===id)?.name||id
const isSmall=()=>innerWidth<=620
const now=()=>Date.now()
const toast=(message,ms=2700)=>{clearTimeout(toastTimer);$('toasts').textContent=String(message);toastTimer=setTimeout(()=>$('toasts').textContent='',ms)}
const quest=text=>{$('quest').hidden=!text;$('quest').querySelector('span').textContent=text}
const button=(cmd,title,ic='',cls='soft',extra='')=>`<button class="${cls}" data-cmd="${esc(cmd)}" ${extra}>${ic?icon(ic):''}${esc(title)}</button>`
const tile=(cmd,name,hint,ic,active=false)=>`<button data-cmd="${esc(cmd)}" class="tile ${active?'active':''}">${icon(ic)}<div>${esc(name)}<small>${esc(hint)}</small></div>${icon(active?'check':'next')}</button>`
const options=(pairs,current)=>pairs.map(([v,l])=>`<option value="${esc(v)}" ${v==current?'selected':''}>${esc(l)}</option>`).join('')
const grid=items=>`<div class="grid">${items.map(([k,n,i,a=false])=>button(k,n,i,a?'active':'')).join('')}</div>`
const active=(yes)=>yes?'active chip':'chip'
const stat=(p,k,compact=false,label=stats[k],val=p.stats[k])=>`<div class="meter" style="--bar:${colors[k]||'#68af99'}" title="${esc(label)}" aria-label="${esc(label)} ${Math.round(val)} percent">${compact?icon(k):'<span>'+esc(label)+'</span>'}<div class="track"><div style="width:${val}%"></div></div><span>${Math.round(val)}%</span></div>`
function createRoom(base,key=base,name=titleBase(base)){
 return settings.rooms[key]={base,name,items:furnish(base),light:'day',weather:base==='snow'?'snow':'clear'}
}
function activate(key){
 if(!settings.rooms[key])createRoom(key)
 settings.active=key;w.setRoom(room());$('roomname').textContent=room().name
 api?.identify({habitat:room().name});save()
}
function hud(s){
 const p=s.pet
 $('petname').textContent=p.name;$('level').textContent='Lv. '+level(p);$('pettype').textContent=speciesList.find(o=>o.id===p.species)?.name||'Companion'
 $('feeling').textContent=mood(p)
 const sleep=document.querySelector('#dock [data-cmd=sleep] span'),sleepText=p.nap>now()?'Wake':'Sleep';if(sleep.textContent!==sleepText)sleep.textContent=sleepText
 const meters=['heart','food','energy'].map(k=>stat(p,k,true)).join('')
 if(meters!==hud.last){$('vitals').innerHTML=meters;hud.last=meters}
 $('deviceButton').classList.toggle('off',!s.owner||s.status.includes('retry'))
 $('travel').hidden=s.visible||s.phase==='leaving'
 $('travel').querySelector('span').textContent=s.owner?(p.name+' · '+(dev(s.owner)?.name||'In transit')):s.status
 $('travel').querySelector('button').hidden=!s.owner||s.owner===s.me
 document.body.dataset.display=s.visible?'here':'away'
 document.body.dataset.phase=s.phase
 if(page==='devices'&&$('screens'))drawDevices()
 if(page==='pair'&&$('pairStatus'))$('pairStatus').textContent=s.status
}
function change(s){
 net=s;w.setNet(s);hud(s)
 if($('joinState')&&joining)$('joinState').textContent=s.status
 if(page==='travel'&&s.pet&&$('triptime')&&$('body').dataset.route!==JSON.stringify([s.pet.travel,s.pet.schedule]))show('travel','devices',true)
 if((page==='join'||page==='server')&&s.status==='Connected'&&joining){joining=false;setTimeout(()=>{show('devices');toast('Connected to the shared world')},10)}
}
function acted(a,id){
 if(editing&&a.type==='next'){endEdit(true);close()}
 w.command(a,dev(id)?.name||settings.name)
 if(net?.visible)hud(net)
}
function send(type,params={}){
 const sent=api.send({type,...params})
 if(sent&&!net.visible)toast(`Sent to ${dev(net.owner)?.name||'the other screen'}`)
 return sent
}
function requestMove(id,manual=true){
 if(net.pet.travel==='stay'&&manual){toast('Choose Manual in Travel to leave this screen.');return}
 if(id===net.owner)return toast('Already here')
 if(api.transfer(id)){close();toast(`Calling ${pet().name} to ${dev(id)?.name}…`,1500)}
}
function travelCheck(){
 if(!net.visible||net.phase!=='here'||editing)return
 let p=pet(),t=now(),destinations=net.devices.filter(d=>d.online&&d.id!==net.me)
 if(!destinations.length||t-p.lastTrip<45000)return
 let chosen
 if(p.travel==='schedule'){
  const d=new Date(),stamp=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),key=d.toDateString()+stamp
  if(p.lastSchedule!==key){let a=p.schedule.find(x=>x.time===stamp);chosen=destinations.find(x=>x.id===a?.id);if(chosen)p.lastSchedule=key}
 }
 if(p.travel==='adventure'&&t-p.lastTrip>85000)chosen=pick(destinations)
 if(p.travel==='auto'&&t-p.lastTrip>130000){
   const need=p.stats.food<50?favorite(p.feeders):p.stats.energy<40?'bedroom':''
   chosen=destinations.find(d=>need&&d.name.toLowerCase().includes(need.toLowerCase()))||destinations.sort((a,b)=>(p.visit[a.id]||0)-(p.visit[b.id]||0))[0]
 }
 if(chosen){p.lastTrip=t;api.save(p);requestMove(chosen.id,false)}
}
function tick(time){
 const s=api.snapshot()
 w.render(time,s)
 if(time-lastCheck>1000){lastCheck=time;hud(s);travelCheck()}
 requestAnimationFrame(tick)
}
function enableSound(){
 if(!settings.sound)return
 try{sound.enable(true)}catch{toast('Audio is unavailable in this browser.')}
}
function initInput(){
 document.addEventListener('pointerdown',e=>{
  if(settings.sound&&!sound.on)enableSound()
  if(net.pet.travel==='follow'&&!net.visible&&now()-lastActivity>5000&&e.target===canvas){requestMove(net.me);lastActivity=now()}
 })
 canvas.addEventListener('pointermove',e=>{
  w.look={x:(e.clientX/innerWidth-.5)*2,y:1-2*e.clientY/innerHeight,until:w.time+1.8}
  if(!drag)return
  let x=e.clientX,y=e.clientY,dx=x-drag.x,dy=y-drag.y
  if(Math.hypot(dx,dy)<6&&!drag.moving)return
  drag.moving=true
  if(editing&&drag.hit?.id){
   const v=w.ground(x,y),item=drag.hit
   item.x=v.x;item.z=v.z
   const group=w.props.objects.find(o=>o.data.id===item.id)
   if(group){
    if(item.type==='blocks'){for(let {o,m} of w.props.dynamic)if(o===group){m.position.x+=v.x-group.m.position.x;m.position.z+=v.z-group.m.position.z}}
    group.m.position.x=v.x;group.m.position.z=v.z
   }
   dirty=true
  }else if(!editing&&drag.hit?.type!=='ball'&&!w.game){
   w.yaw=clamp(drag.yaw-dx/innerWidth*1.7,-.9,.9)
   w.pitch=clamp(drag.pitch+dy/innerHeight*3.5,-.95,3.2)
  }
 })
 canvas.addEventListener('pointerdown',e=>{
  if(w.tv){exitTV();return}
  canvas.setPointerCapture(e.pointerId)
  let hit=w.hit(e.clientX,e.clientY)
  drag={hit,x:e.clientX,y:e.clientY,time:performance.now(),yaw:w.yaw,pitch:w.pitch}
  if(editing&&hit?.id)selectItem(hit.id)
 })
 canvas.addEventListener('pointercancel',()=>{drag=null})
 canvas.addEventListener('pointerup',e=>{
  if(!drag)return
  let {moving,hit,x,y,time}=drag;drag=null
  if(!moving){w.tap(e.clientX,e.clientY);return}
  if(editing){if(dirty){w.rebuild();dirty=false}return}
  if(hit?.type==='ball'){
    const speed=clamp(475/(performance.now()-time),.5,2.4)
    send('fetch',{x:hit.x,dx:(e.clientX-x)/95*speed,v:(e.clientY-y)/85*speed})
  }
 })
 canvas.addEventListener('wheel',e=>{e.preventDefault();w.zoom=clamp(w.zoom+e.deltaY*.001,.69,1.34)},{passive:false})
 canvas.addEventListener('dblclick',()=>{if(!editing)w.resetCamera()})
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&w.tv)exitTV()})
 document.addEventListener('keydown',e=>{
  if(w.tv){exitTV();return}
  if(e.key==='Escape'){if(page)close();else if(w.game)send('stop');else w.resetCamera();return}
  if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
    let a=Array.from(document.querySelectorAll((page?'#panel':'#hud')+' button:not(:disabled)')).filter(el=>el.getClientRects().length)
    const k=['ArrowRight','ArrowDown'].includes(e.key)?1:-1
    e.preventDefault();a[(a.indexOf(document.activeElement)+k+a.length)%a.length]?.focus()
  }
  if(!page&&e.key===' '&&e.target===document.body){e.preventDefault();send('fetch')}
  if(!page&&e.key.toLowerCase()==='f')tv()
 })
 document.addEventListener('click',e=>{
  let b=e.target.closest('button[data-cmd]')
  if(b)action(b.dataset.cmd).catch(err=>{toast(err.message);console.error(err)})
  if(e.target===$('panelWrap')&&!editing)close()
 })
}
let wakeLock
async function tv(){
 close();w.tv=true;document.body.classList.add('tv')
 try{await document.documentElement.requestFullscreen()}catch{}
 try{wakeLock=await navigator.wakeLock?.request('screen')}catch{}
}
function exitTV(){
 w.tv=false;document.body.classList.remove('tv');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});wakeLock?.release()
}
async function run(){
 initArt()
 const params=new URLSearchParams(location.hash.slice(1))
 let invite=params.get('roam'),url=params.get('server')||''
 if(invite)history.replaceState(null,'',location.pathname+location.search)
 const physics=initPhysics();save=await localStore(settings,toast);await physics
 w=new World(canvas,settings,sound,toast,quest,save);w.species=speciesList
 w.select=selectItem;w.onSave=p=>{if(api){api.save(p);hud(net)}}
 w.nextRoom=()=>activate(habitats[(habitats.findIndex(h=>h.id===room().base)+1)%habitats.length].id)
 activate(settings.active)
 api=await connect({name:settings.name,habitat:room().name,initialPet:newPet(),onChange:change,onAction:acted,onError:e=>toast(e,4300)})
 api.identify({position:settings.position})
 change(api.snapshot());initInput()
 $('sound').innerHTML=icon(settings.sound?'sound':'muted')
 requestAnimationFrame(tick)
 if(invite&&invite!==net.code){show('join');$('joinCode').value=invite;$('joinUrl').value=url}
 $('boot').style.opacity=0;setTimeout(()=>$('boot').remove(),390)
 if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
function fail(error){console.error(error);if($('loading'))$('loading').textContent='ROAM needs WebGL 2. Enable hardware acceleration and reload. '+error.message;else toast(error.message)}
run().catch(fail)


const headings={rooms:'Habitats',newroom:'New habitat',settings:'Settings',profile:'My companion',looks:'Customize pet',more:'More actions',play:'Play together',feed:'Time to eat',devices:'Devices',pair:'Pair a screen',join:'Join a world',travel:'Travel',training:'Trick training',memories:'Memory book',camera:'Photo',help:'How to play',build:'Habitat designer',catalog:'Add an object',screen:'This device',weather:'Light & weather',server:'Shared server',confirmleave:'Leave world?',album:'Photo album'}
const routes={manual:'Manual',auto:'Autonomous',follow:'Follow me',schedule:'Scheduled',stay:'Stay',adventure:'Adventure'}
const travelNotes={manual:'Use the device map to move your pet between online screens.',auto:'Visits another available screen every few minutes, with a preference for familiar feeding spots or a bedroom when tired.',follow:'Tap the empty habitat on an online screen to bring your companion over.',schedule:'Trips run while a screen is active, using the displaying device’s clock. Offline destinations are skipped.',stay:'Remains on the current display while it is available. Switch modes before a manual move.',adventure:'Explores a random online screen every 85 seconds.'}
const pairing=()=>(location.protocol==='file:'?'https://tbenitz.github.io/ROAM-Virtual-Pet/':location.href.split('#')[0])+'#'+new URLSearchParams({roam:net.code,...(net.url?{server:net.url}:{})})
const gear=[['none','No accessory',1],['bow','Bow',1],['scarf','Scarf',2],['flower','Flower',3],['crown','Crown',4]]
function show(id,back='',keep=false){
 if(!page)returnFocus=document.activeElement
 if(!headings[id])return
 const p=pet(),r=room(),hab=habitats.map(h=>[h.id,h.name])
 let scroll=keep?$('body').scrollTop:0
 prior=back;page=id;$('panelWrap').hidden=false;$('heading').textContent=headings[id];$('back').hidden=!back
 const html=content=>{$('body').innerHTML=content}
 switch(id){
 case 'profile':{
  let lv=level(p),next=35*lv*lv
  html(`<div class="note"><h2>${esc(p.name)} · Lv. ${lv}</h2><p>${esc(speciesList.find(v=>v.id===p.species)?.name)} · ${age(p)} · ${mood(p)}</p><p>${p.xp} XP · ${next-p.xp} XP until level ${lv+1}</p></div>
  <div class="row">${button('looks','Customize','palette','primary')}${button('memories','Memories','book')}</div><h3>Wellbeing</h3>
  ${Object.keys(stats).map(k=>stat(p,k)).join('')}
  <h3>Personality</h3>${Object.entries(p.personality).map(([k,v])=>stat(p,k,false,k,v)).join('')}`);break}
 case 'looks':
  html(`<label>Name<input id="pname" maxlength="18" value="${esc(p.name)}"></label>
  <label>Animal<select id="species">${options(speciesList.map(v=>[v.id,v.name]),p.species)}</select></label><p>Change your companion’s appearance and keep your shared memories and progress.</p>
  <label>Accessory<select id="gear">${gear.map(([v,l,n])=>`<option value="${v}" ${v===p.looks.accessory?'selected':''} ${level(p)<n?'disabled':''}>${l}${level(p)<n?' · Level '+n:''}</option>`).join('')}</select></label>
  <div class="row"><div class="grow"><b>Coat</b><select id="hasTint">${options([[0,'Natural'],[1,'Tinted']],+!!p.looks.tint)}</select></div><input style="max-width:61px;align-self:end" type="color" id="tint" aria-label="Fur tint" value="${esc(p.looks.tint||'#e18432')}"></div>
  <div class="row"><div class="grow"><b>Collar</b><select id="hasCollar">${options([[0,'Off'],[1,'On']],+!!p.looks.collar)}</select></div><input style="max-width:61px;align-self:end" type="color" id="collar" aria-label="Collar color" value="${esc(p.looks.collar||'#429584')}"></div>
  <label>Aging<select id="aging">${options([[0,'Grow over time'],[1,'Always adult']],+p.adult)}</select></label>
  ${button('applypet','Save changes','check','primary')}`)
  $('tint').oninput=()=>$('hasTint').value=1;$('collar').oninput=()=>$('hasCollar').value=1;break
 case 'memories':
  html(`<div class="note"><b>Favorite food</b><p>${esc(favorite(p.meals))}</p><br><b>Favorite activity</b><p>${esc(favorite(p.games))}</p><br><b>Most meals from</b><p>${esc(favorite(p.feeders))}</p></div>
  ${tile('album','Photos on this device',settings.photos.length+' saved','pic')}
  <h3>Recent moments</h3><div class="timestamps">${p.memories.map(m=>`<div>${esc(m.event)}<small>${new Date(m.t).toLocaleString()}</small></div>`).join('')}<div>${esc(p.name)} came home<small>${new Date(p.created).toLocaleDateString()}</small></div></div>`);break
 case 'feed':
  html(`<div class="note">${stat(p,'food')}${stat(p,'water')}</div><h3>Choose a meal</h3>${grid([['meal:Kibble','Kibble','bowl'],['meal:Apple','Apple','heart'],['meal:Carrot','Carrot','garden'],['meal:Bamboo','Bamboo','leaf'],['meal:Fish','Fish','waves'],['meal:Berries','Berries','spark']])}
  <div class="row">${button('act:drink','Water','drink')}${button('act:treat','Treat','treat')}</div>
  <p>${net.visible?'Tap the food bowl in the room for a quick meal.':'Food will arrive on '+esc(dev(net.owner)?.name||'the active display')+'.'}</p>`);break
 case 'play':
  html(`${tile('act:fetch','Play fetch','Throw the ball or swipe it across the room.','ball')}
  <div class="row">${button('throw','Swipe to throw','send','primary')}${button('training','Train tricks','cup')}</div>
  ${grid([['act:bubbles','Bubble pop','spark'],['act:hide','Hide & seek','eye'],['act:agility','Agility','cup'],['act:tug','Tug-of-war','hand'],['act:car','Toy car','joystick'],['act:disc','Flying disc','wind'],['act:drone','Drone chase','bot'],['act:paint','Paw painting','palette'],['act:swim','Swimming','waves'],['act:chain','Chain reaction','energy'],['act:fish','Fishing','water'],['act:snowball','Snowballs','snow'],['act:castle','Sandcastle','playroom'],['act:treasure','Treasure hunt','gift'],['act:puzzle','Puzzle box','bot'],['act:cook','Pet kitchen','bowl'],['act:hunt','Travel hunt','devices']])}
  <p>${net.visible?'Tap the ground to lead your companion. Complete activities for XP.':'Games play on the active display. You can steer toys and throw a ball from here.'}</p>
  ${button('controls','Remote controls','game')}`);break
 case 'more':
  html(`${grid([['profile','My pet','paw'],['memories','Memory book','book'],['act:whistle','Whistle','wind'],['act:call','Call '+p.name,'voice'],['act:wash','Bath','wash'],['act:sprinkler','Sprinkler','water'],['act:music',p.music?'Stop music':'Start music','music'],['act:lights',p.lights?'Lights off':'Lights on','moon'],['act:next','Next room','home'],['act:gift','Send a gift','gift'],['weather','Weather','sun'],['training','Training','cup'],['controls','Remote','devices'],['voice','Voice control','voice'],['tv','TV mode','expand'],['help','How to play','help']])}`);break
 case 'training':
  html(`<p>Practice a trick to build your companion’s training and intelligence. Each lesson earns 7 XP.</p>${['Wave','Spin','Sit','Dance','Jump'].map((t,i)=>tile('trick:'+t,t,(p.tricks[t]||0)+' lessons · '+((p.tricks[t]||0)>=3?'Learned':'Learning'),['hand','undo','paw','music','energy'][i])).join('')}`);break
 case 'rooms':
  html(`${tile('weather',r.name,`${r.light==='clock'?'Local time':r.light==='day'?'Day':'Night'} · ${r.weather} · ${r.items.length} objects`,r.base,true)}
   <div class="row">${button('newroom','New habitat','plus','primary')}${button('build','Design','palette')}</div>
   ${Object.keys(settings.rooms).some(k=>!habitats.some(h=>h.id===k))?'<h3>My habitats</h3>'+grid(Object.entries(settings.rooms).filter(([k])=>!habitats.some(h=>h.id===k)).map(([k,v])=>['room:'+k,v.name,v.base,k===settings.active])):''}
   <h3>Visit a habitat</h3>${grid(habitats.map(h=>['room:'+h.id,h.name,h.id,settings.active===h.id]))}`);break
 case 'newroom':
  html(`<label>Habitat name<input id="roomTitle" maxlength="28" placeholder="My hideaway"></label>
  <label>Setting<select id="base">${options(hab,r.base)}</select></label><label>Furnishings<select id="init">${options([['default','Starter items'],['empty','Empty play area'],['clone','Copy the current layout']])}</select></label>${button('addroom','Create habitat','plus','primary')}`);break
 case 'weather':
  html(`<div class="note"><h2>${esc(r.name)}</h2><p>These settings apply to this habitat on ${esc(settings.name)}.</p></div>
  <h3>Lighting</h3>${grid([['light:day','Day','sun',r.light==='day'],['light:night','Night','moon',r.light==='night'],['light:clock','Local time','time',r.light==='clock']])}
  <h3>Weather</h3>${grid([['sky:clear','Clear','sun',r.weather==='clear'],['sky:snow','Snow','snow',r.weather==='snow'],['sky:rain','Rain','rain',r.weather==='rain'],['sky:auto','Changing','wind',r.weather==='auto']])}
  ${p.lights?'':'<p>The shared lights are off. Switch them on to see daylight.</p>'+button('act:lights','Lights on','sun')}
  ${button('close','Done','check','primary')}`);break
 case 'settings':
  html(`${tile('screen',settings.name,'Name and physical position','devices')}
  <label>Graphics<select id="quality">${options([['auto','Auto · adapts to frame rate'],['eco','Eco · battery saver'],['high','High detail']],settings.quality)}</select></label>
  ${grid([['sound',settings.sound?'Sound on':'Sound off',settings.sound?'sound':'muted',settings.sound],['resetview','Reset view','undo'],['weather','Weather','sun'],['tv','TV mode','expand']])}
  ${tile('devices','Devices & travel',net.status,'wifi')}${tile('help','How to play','Controls, pairing and saved data','help')}
  <p>ROAM saves automatically on this device. Install it from your browser menu for offline access after the first visit.</p>`)
  $('quality').onchange=e=>{settings.quality=e.target.value;save();w.resize();if(w.p){w.key=null;w.setPet(w.p)}toast('Graphics updated')};break
 case 'help':
  html(`<h2>Life with ${esc(p.name)}</h2><h3>Companion</h3><p>Tap your pet for affection or tap the floor to walk there. The heart, drumstick and lightning bolt show happiness, fullness and energy. Open your pet’s name card to see all needs, choose an animal or change its name. Your pet can get hungry, but never dies from neglect.</p>
  <h3>Play</h3><p>Swipe the ball to throw it. Try Play for a game or training. Tap the bed to sleep, the bowl for food, and the pet to wake up. A nap lasts about 95 seconds.</p>
  <h3>Camera & TV</h3><p>Drag the background to orbit, scroll to zoom or double-tap to reset. The camera button takes a photo. Use fullscreen or F for TV mode. Tap or press any key to return. Arrow keys move focus and Enter selects.</p>
  <h3>Habitat designer</h3><p>Select a room at the top, then Build to add and drag objects. Save the layout to keep changes. A habitat belongs to this device.</p>
  <h3>Other screens</h3><p>Open Devices, choose Pair a screen and scan the code on a second device. Keep the host page open and awake. The device map moves the pet. The dock controls it remotely. A paired tab without a live connection waits for permission before showing the pet.</p>
  <h3>Saved data</h3><p>Your browser saves rooms, photos and the local world in IndexedDB. A shared server keeps its own world. Clearing site data removes local progress. The voice button uses your browser’s optional speech service, which may process audio online.</p>`);break
 case 'camera':
  html(`<img src="${shot}" alt="Habitat photo"><div class="row">${button('savepic','Save to album','pic','primary')}${button('download','Download','download')}</div>`);break
 case 'album':
  html(settings.photos.map((v,i)=>`<img src="${v.data}" alt="Saved photo"><div class="row"><div class="grow">${esc(v.name)}<small>${new Date(v.t).toLocaleString()}</small></div>${button('photo:'+i,'Save','download')}${button('delpic:'+i,'','trash','soft','aria-label="Remove photo"')}</div>`).join('')||'<p>Take a picture with the camera button to start your album.</p>');break
 default:extraPanels(id,html)
 }
 $('body').scrollTop=scroll
}
function close(){
 if(editing)endEdit(false)
 if(joining&&!['Connected','On this device'].includes(net.status)){joining=false;api.leave()}
 page=prior='';$('panelWrap').hidden=true;$('body').innerHTML='';returnFocus?.focus?.({preventScroll:true});returnFocus=null
}


Object.assign(headings,{throw:'Throw a ball',controls:'Remote controls',voice:'Voice control'})
function drawDevices(){
 let devices=[...net.devices].sort((a,b)=>a.position-b.position)
 const key=JSON.stringify([net.status,devices,net.owner,net.pet.name])
 if($('screens').dataset.key===key)return
 $('screens').dataset.key=key
 $('online').textContent=net.status+' · '+devices.filter(d=>d.online).length+' online'
 $('screens').innerHTML=devices.map(d=>{
  let on=d.id===net.owner,sub=on?pet().name+' is here':d.online?'Call here':'Offline'
  return `<button class="tile ${on?'active':''}" draggable="${on}" data-cmd="bring:${esc(d.id)}" ${d.online?'':'disabled'}>${icon(on?'paw':'devices')}<div>${esc(d.name)}${d.id===net.me?' · This device':''}<small>${esc(d.habitat)} · ${esc(sub)}</small></div>${icon(on?'check':'send')}</button>`
 }).join('')||'<p>Waiting for the coordinator…</p>'
 for(let el of $('screens').querySelectorAll('button')){
  el.ondragstart=e=>{if(!el.draggable)e.preventDefault();else e.dataTransfer.setData('text/plain',net.owner)}
  el.ondragover=e=>{e.preventDefault();el.classList.add('target')}
  el.ondragleave=()=>el.classList.remove('target')
  el.ondrop=e=>{e.preventDefault();el.classList.remove('target');if(e.dataTransfer.getData('text/plain')===net.owner)el.click()}
 }
}
function extraPanels(id,html){
 const p=pet(),r=room(),mode=net.mode
 if(id==='devices'){
   html(`<div class="row"><b class="grow" id="online"></b>${button('screen','Edit device','settings','chip')}</div><div class="map" id="screens"></div>
    <p>Tap a destination or drag ${esc(p.name)}’s card to an online screen. Screens are sorted from left to right.</p>
    ${tile('travel','Travel mode',routes[p.travel],'move')}${button('controls','Remote controls','game')}
    ${mode!=='guest'?button('pair','Pair a screen','qr','primary'):''}
    ${mode==='solo'?button('join','Join with a code','link')+button('server','Use a shared server','wifi'):button('confirmleave',mode==='host'?'Stop sharing':'Leave world','close','soft danger')}`)
   drawDevices()
 }else if(id==='pair'){
   let url=pairing()
   html(`<p id="pairStatus">${esc(net.status)}</p><p>Scan this private link with another device or open ROAM and choose Devices → Join with a code.</p>
   <img class="qr" id="qr" alt="Private pairing QR code" hidden><div class="note" id="code">${esc(net.code.match(/.{1,4}/g)?.join(' '))}</div>
   <div class="row">${button('copycode','Copy code','copy')}${button('copylink','Copy link','link','primary')}</div>
   <p>${net.url?'Enter this server address with the code on your other device.':'Keep this host tab open and awake. Direct pairing uses PeerJS for signaling and may be blocked on some networks.'}</p>
   ${net.url?'<input readonly value="'+esc(net.url)+'">':''}
   <p>Only share with people you trust. Anyone with this code can interact with your shared pet.</p>${button('devices','See connected devices','devices')}`)
   QRCode.toDataURL(url,{width:420,margin:3,color:{dark:'#34251c',light:'#ffffff'}}).then(src=>{if($('qr')){$('qr').src=src;$('qr').hidden=false}}).catch(()=>toast('Use the pairing code below.'))
 }else if(id==='join'||id==='server'){
   const server=id==='server'
   html(`<p>${server?'Use your own ROAM coordinator for a world that doesn’t need an open host tab. A new server world starts with a copy of this pet.':'Get a code from Devices → Pair a screen on the device that currently has your pet.'}</p>
    ${server?'':'<label>Private pairing code<input id="joinCode" placeholder="Enter 20 characters" autocomplete="off" autocapitalize="characters"></label>'}
    <label>${server?'Coordinator address':'Coordinator address (optional)'}<input type="url" id="joinUrl" placeholder="wss://…" autocomplete="off"></label>
    <p>Use only a server you trust. It receives and saves the pet’s state. Your local world stays saved separately.</p>
    ${button(server?'newserver':'connect',server?'Create server world':'Join world','link','primary')}
    <p id="joinState"></p>${button('abortjoin','Cancel','close')}`)
 }else if(id==='confirmleave'){
  html(`<p>${mode==='host'?'The other screens will disconnect. Your companion stays on this device.':'Return to your saved local world. The shared pet will stay with the connected world.'}</p>${button('leave','Confirm','check','primary')}${button('devices','Cancel')}`)
 }else if(id==='screen'){
  html(`<label>Device name<input id="screenName" maxlength="32" value="${esc(settings.name)}"></label><label>Position from left to right<input type="number" id="position" min="-99" max="99" value="${settings.position}"></label><p>Use a smaller number on screens to your left and a larger one on screens to your right. This controls the direction of travel.</p>${button('savescreen','Save device','check','primary')}`)
 }else if(id==='travel'){
  $('body').dataset.route=JSON.stringify([p.travel,p.schedule])
  html(`<div class="grid">${Object.entries(routes).map(([k,v])=>button('route:'+k,v,'',active(p.travel===k))).join('')}</div><p>${travelNotes[p.travel]}</p>
  <h3>Daily trips</h3>${p.schedule.map((s,i)=>`<div class="row"><b class="grow">${esc(s.time)} · ${esc(dev(s.id)?.name||s.name||'Offline')}</b>${button('unschedule:'+i,'Remove','trash','chip')}</div>`).join('')}
  <div class="row"><input type="time" aria-label="Time" id="triptime" value="08:00"><select aria-label="Destination" id="tripdest">${options(net.devices.map(d=>[d.id,d.name]),net.me)}</select></div>
  ${button('schedule','Add trip','plus')}${button('devices','Done','check','primary')}`)
 }else if(id==='controls'||id==='throw'){
  html(`<div class="note"><h2>${esc(dev(net.owner)?.name||'Waiting for a screen')}</h2><p>${esc(p.name)} · ${esc(dev(net.owner)?.habitat)}</p></div>
    ${id==='controls'?grid([['act:whistle','Whistle','wind'],['act:feed','Feed','food'],['act:treat','Treat','treat'],['act:drink','Water','drink'],['act:car','Toy car','joystick'],['act:drone','Drone','bot'],['act:tugtap','Pull rope','hand'],['act:stop','Stop game','close']]):''}
    <div id="pad" style="touch-action:none;display:grid;place-items:center;min-height:150px;background:#dfede2;color:#286952;border-radius:19px;text-align:center;padding:14px;cursor:crosshair">${icon('ball')}<b>Swipe to throw</b>Tap to steer a car or drone</div>
    <p>Swipe farther for a faster throw. Start a car or drone chase before steering. If the pet is on this screen, close the controls to see it play.</p>`)
   let start
   $('pad').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,performance.now()]}
   $('pad').onpointerup=e=>{
    if(!start)return
    let r=e.currentTarget.getBoundingClientRect(),dx=e.clientX-start[0],dy=e.clientY-start[1],power=clamp(330/(performance.now()-start[2]),.6,2)
    if(Math.hypot(dx,dy)>11){send('fetch',{dx:dx*.027*power,v:-Math.max(2.3,Math.abs(dy*.037*power)),x:((start[0]-r.x)/r.width-.5)*4});if(net.visible)close()}
    else send('steer',{x:((e.clientX-r.x)/r.width-.5)*6,z:((e.clientY-r.y)/r.height-.5)*3.6})
    start=null
   }
 }else if(id==='voice'){
  html(`<p>Say “${esc(p.name)}”, “fetch”, “treat”, “sleep”, “spin”, “jump”, “wave” or “dance”.</p><p>Browser speech recognition requires microphone permission. Your browser may send audio to its speech service. Listening stops after one command.</p>
   ${button('listen','Listen once','voice','primary')}<p id="heard"></p>`)
 }else if(id==='build'||id==='catalog')designPanel(id,html)
}
function selectItem(id){selected=id;w.selected=selected;show('build')}
function edit(){
 original=structuredClone(room().items);editing=w.design=true;document.body.classList.add('design');w.cancel();w.resetCamera();w.props.setDesign(true);selectItem('')
}
function endEdit(keep){
 if(!editing)return
 if(!keep){room().items=original;w.rebuild();save()}
 w.props.setDesign(false);w.selected=selected=null;editing=w.design=false;document.body.classList.remove('design');w.resetCamera();if(keep)save()
}
function designPanel(id,html){
 let items=room().items,o=items.find(d=>d.id===selected)
 if(id==='catalog'){
  html(grid(Object.entries(catalogue).map(([k,[name]])=>['put:'+k,name,({water:'drink',bowl:'bowl',ball:'ball',car:'joystick',pot:'garden',lamp:'sun',bed:'moon',tree:'forest',frame:'pic',pool:'waves',gift:'gift',trampoline:'energy',feeder:'food',screen:'devices',sprinkler:'water'})[k]||'plus'])))
  return
 }
 html(`<div class="row">${button('catalog','Add item','plus')}${button('doneedit','Save layout','check','primary')}</div>
 <p>Drag an item on the floor to move it. Select one here to adjust it. Closing cancels unsaved changes.</p>
 <select id="pickitem" aria-label="Select item">${options([['','Choose an object…'],...items.map((d,i)=>[d.id,(i+1)+'. '+catalogue[d.type][0]])],selected)}</select>
 ${o?`<div class="row"><b class="grow">Color</b><input type="color" aria-label="Object color" id="itemcolor" style="max-width:58px" value="${esc(o.color)}"></div>
 ${[['size','Size',.45,2,.05],['rot','Rotation',-3.14,3.14,.04],['x','Across',-3.4,3.4,.05],['z','Depth',-2,1.8,.05]].map(([key,l,min,max,step])=>`<label>${l}<input type="range" id="prop-${key}" min="${min}" max="${max}" step="${step}" value="${o[key]}"></label>`).join('')}
 ${o.type==='frame'?'<label>Choose a photo<input id="picture" type="file" accept="image/*"></label>':''}
 <div class="row">${button('duplicate','Duplicate','copy')}${button('remove','Remove','trash','soft danger')}</div>`:''}
 ${button('revert','Undo changes','undo')}`)
 $('pickitem').onchange=e=>selectItem(e.target.value)
 if(o){
  $('itemcolor').onchange=e=>{o.color=e.target.value;w.rebuild()}
  for(let k of ['size','rot','x','z'])$('prop-'+k).oninput=e=>{
   o[k]=Number(e.target.value);cancelAnimationFrame(refreshId);refreshId=requestAnimationFrame(()=>w.rebuild())
  }
  if($('picture'))$('picture').onchange=async e=>{
   const f=e.target.files?.[0];if(!f)return
   try{
    let b=await createImageBitmap(f),c=document.createElement('canvas');c.width=480;c.height=360
    const s=Math.max(c.width/b.width,c.height/b.height);c.getContext('2d').drawImage(b,(480-b.width*s)/2,(360-b.height*s)/2,b.width*s,b.height*s);b.close()
    o.photo=c.toDataURL('image/jpeg',.84);w.rebuild()
   }catch{toast('Choose a readable image file.')}
  }
 }
}


async function action(cmd){
 const [k,a]=cmd.split(':'),p=pet(),r=room(),items=r.items
 if(k==='build')return edit()
 if(k==='camera'){
   if(!net.visible)return toast('Take a photo from the screen showing your pet.')
   shot=w.photo();return show('camera')
 }
 if(k==='pair'){
  if(net.mode==='solo')await api.host()
  return show('pair','devices')
 }
 if(Object.hasOwn(headings,k))return show(k,page)
 switch(k){
 case 'close':return close()
 case 'back':if(prior)show(prior);else close();break
 case 'pet':case 'stop':send(k);break
 case 'sleep':send(p.nap>now()?'call':'sleep');break
 case 'act':{
  if(a==='music'&&!settings.sound&&net.visible){settings.sound=true;enableSound();$('sound').innerHTML=icon('sound');save()}
  if(page!=='controls'||net.visible)close();send(a);break}
 case 'meal':close();send('feed',{food:a});break
 case 'trick':close();send('train',{trick:a});break
 case 'applypet':{
   const data={name:$('pname').value,species:$('species').value,adult:$('aging').value==='1',looks:{accessory:$('gear').value,tint:+$('hasTint').value?$('tint').value:null,collar:+$('hasCollar').value?$('collar').value:null}}
   close();send('profile',data);break}
 case 'room':close();activate(a);break
 case 'addroom':{
   let key=crypto.randomUUID(),base=$('base').value,v=createRoom(base,key,$('roomTitle').value.trim()||'My '+titleBase(base))
   if($('init').value==='empty')v.items=[]
   if($('init').value==='clone')v.items=structuredClone(items)
   close();activate(key);break}
 case 'light':r.light=a;if(a!=='night'&&!p.lights)send('lights');save();show('weather',prior,true);break
 case 'sky':r.weather=a;save();show('weather',prior,true);break
 case 'sound':{
   settings.sound=!settings.sound
   if(settings.sound)enableSound();else sound.enable(false)
   $('sound').innerHTML=icon(settings.sound?'sound':'muted');$('sound').setAttribute('aria-label',settings.sound?'Mute sound':'Turn on sound')
   if(settings.sound)sound.play('on')
   if(page==='settings')show('settings',prior,true)
   save();break}
 case 'resetview':w.resetCamera();close();break
 case 'tv':tv();break
 case 'savepic':
  if(settings.photos.length>=24)return toast('Remove an older picture to make space in this album.')
  settings.photos.unshift({data:shot,t:now(),name:r.name});save();close();toast('Saved to your memory book');break
 case 'photo':case 'download':{
   let link=document.createElement('a');link.download='ROAM-'+now()+'.jpg';link.href=k==='photo'?settings.photos[+a].data:shot;link.click();break}
 case 'delpic':settings.photos.splice(+a,1);save();show('album','memories',true);break
 case 'copylink':case 'copycode':
   try{await navigator.clipboard.writeText(k==='copycode'?net.code:pairing());toast('Copied')}catch{toast('Select the code above to copy.')};break
 case 'connect':case 'newserver':{
   let url=$('joinUrl').value.trim(),code=$('joinCode')?.value?.trim()||''
   if(k==='newserver'&&!url)return toast('Enter your coordinator address.')
   if(k==='connect'&&!code)return toast('Enter a pairing code.')
   joining=true;$('joinState').textContent='Connecting…'
   await api.join(code,url)
   if($('joinState'))$('joinState').textContent=net.status
   if(net.mode==='server'&&k==='newserver'&&net.status==='Connected')show('devices')
   break}
 case 'abortjoin':if(joining){joining=false;await api.leave()}show('devices');break
 case 'leave':await api.leave();close();break
 case 'route':send('route',{travel:a});show('travel','devices');break
 case 'schedule':{
   let time=$('triptime').value,id=$('tripdest').value;if(!time||!id)return toast('Choose a time and destination.')
   if(p.schedule.length>=24)return toast('Remove a trip to add another.')
   let schedule=p.schedule.filter(s=>s.time!==time).concat({time,id,name:dev(id)?.name}).sort((a,b)=>a.time.localeCompare(b.time))
   send('route',{travel:'schedule',schedule});show('travel','devices');break}
 case 'unschedule':send('route',{schedule:p.schedule.filter((_,i)=>i!==+a)});show('travel','devices');break
 case 'bring':requestMove(a||net.me);break
 case 'savescreen':{
   settings.name=$('screenName').value.trim()||deviceName();settings.position=clamp(Number($('position').value)||0,-99,99);save()
   api.identify({name:settings.name,position:settings.position});show('devices');break}
 case 'put':case 'duplicate':{
   let x=clamp(-.42+(items.length%3)*.48,-2,2),z=-.75+(items.length%4)*.44
   let o=k==='put'?entry(a,x,z):{...items.find(d=>d.id===selected),id:crypto.randomUUID(),x,z}
   items.push(o);w.rebuild();selectItem(o.id);break}
 case 'remove':r.items=items.filter(o=>o.id!==selected);w.rebuild();selectItem('');break
 case 'revert':r.items=structuredClone(original);w.rebuild();selectItem('');break
 case 'doneedit':endEdit(true);close();toast('Layout saved');break
 case 'listen':{
   const R=window.SpeechRecognition||window.webkitSpeechRecognition
   if(!R)return toast('Speech control is unavailable in this browser.')
   let rec=new R();rec.lang='en-US';rec.maxAlternatives=1
   $('heard').textContent='Listening…'
   rec.onerror=()=>{if($('heard'))$('heard').textContent='No voice command received. Check microphone access.'}
   rec.onresult=e=>{
    if(page!=='voice')return
    let text=e.results[0][0].transcript.toLowerCase()
    let match=['fetch','treat','sleep','spin','jump','wave','dance',p.name.toLowerCase()].find(k=>text.includes(k))
    if(!match)return $('heard').textContent='Try another command.'
    close()
    if(['spin','jump','wave','dance'].includes(match))send('train',{trick:match[0].toUpperCase()+match.slice(1)})
    else send(match===p.name.toLowerCase()?'call':match)
   }
   rec.start();break}
 }
}

