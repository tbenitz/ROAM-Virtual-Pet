
export const clamp=(v,lo=0,hi=100)=>Math.min(hi,Math.max(lo,v));
export const pick=array=>array[Math.floor(Math.random()*array.length)];
export const stats={food:'Fullness',heart:'Happiness',energy:'Energy',water:'Hydration',clean:'Cleanliness',love:'Affection',smart:'Intelligence',fitness:'Fitness',curious:'Curiosity',comfort:'Comfort',bored:'Boredom',training:'Training'};
export const colors={food:'#ff9c63',heart:'#ff7f93',energy:'#ffda68',water:'#55b9d5'};
export const newPet=()=>({name:'Maple',species:'panda',created:Date.now(),updated:Date.now(),xp:0,adult:false,looks:{accessory:'none',tint:null,collar:null},
 stats:{food:84,heart:96,energy:78,water:78,clean:94,love:54,smart:42,fitness:69,curious:81,comfort:92,bored:7,training:3},
 personality:{Playfulness:77,Affection:69,Independence:46,Curiosity:81,Confidence:65,Mischief:55,Appetite:64,Sociability:70,Caution:32,Laziness:26,Intelligence:50,Energy:80},
 memories:[],meals:{},feeders:{},hours:{},games:{},tricks:{},visit:{},travel:'manual',schedule:[],lastTrip:0,lastSchedule:'',music:false,lights:true,nap:0});
export function grow(p,delta){
 for(let k in delta)if(k in stats)p.stats[k]=clamp(p.stats[k]+delta[k],k==='bored'?0:3);
}
export function evolve(p){
 let t=Date.now(),h=clamp((t-p.updated)/36e5,0,18);p.updated=t;
 let sleeping=p.nap>t;
 grow(p,{food:-h*7.5,water:-h*8,energy:h*(sleeping?45:-5),heart:-h*3,clean:-h*2.5,bored:h*5,comfort:-h*2});
}
export function remember(p,event){
 p.memories.unshift({t:Date.now(),event});p.memories=p.memories.slice(0,40)
}
export const level=p=>Math.floor(Math.sqrt(p.xp/35))+1;
export const age=p=>p.adult?'Adult':(d=>d<7?'Baby':d<30?'Juvenile':d<90?'Adolescent':d<730?'Adult':'Senior')((Date.now()-p.created)/864e5);
export const mood=p=>p.nap>Date.now()?'Asleep':p.stats.water<23?'Thirsty':p.stats.food<30?'Hungry':p.stats.energy<30?'Sleepy':p.stats.bored>70?'Curious':p.stats.heart>85?'Happy':'Relaxed';
export const favorite=o=>Object.keys(o).sort((a,b)=>o[b]-o[a])[0]||'Still exploring';
export const deviceName=()=>/CrOS/.test(navigator.userAgent)?'Chromebook':/SmartTV|Android TV|Tizen/.test(navigator.userAgent)?'TV':/Mobile/.test(navigator.userAgent)?'Phone':/iPad|Tablet|Android/.test(navigator.userAgent)?'Tablet':'Computer';
export async function localStore(defaults,warn){
 let db;
 try{
 db=await new Promise((ok,bad)=>{let q=indexedDB.open('roam.habitat.1',1);q.onupgradeneeded=()=>q.result.createObjectStore('store');q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=bad});
 let val=await new Promise((ok,bad)=>{let q=db.transaction('store').objectStore('store').get('settings');q.onsuccess=()=>ok(q.result);q.onerror=bad});
 Object.assign(defaults,val)
 }catch{warn('This browser cannot save room changes.')}
 let timeout;
 function write(){
 clearTimeout(timeout);if(!db)return;
 try{let q=db.transaction('store','readwrite');q.objectStore('store').put(defaults,'settings');q.onabort=()=>warn('Room save failed. Check free storage.')}catch{warn('Could not save room changes.')}
 }
 addEventListener('pagehide',write);document.addEventListener('visibilitychange',()=>{if(document.hidden)write()})
 return ()=>{clearTimeout(timeout);timeout=setTimeout(write,180)}
}
export class Sound{
 enable(enabled){
  if(!this.ctx&&!enabled)return;
  const c=this.ctx??=new AudioContext();this.on=enabled;
  if(enabled)c.resume().catch(()=>{});else c.suspend().catch(()=>{});
  if(!this.wind){
   let buf=c.createBuffer(1,c.sampleRate*3,c.sampleRate),arr=buf.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
   let src=c.createBufferSource(),f=c.createBiquadFilter();this.wind=c.createGain();this.wind.gain.value=.015;
   src.buffer=buf;src.loop=true;f.type='lowpass';f.frequency.value=620;src.connect(f).connect(this.wind).connect(c.destination);src.start()
  }
 }
 note(hz=540,dur=.25,volume=.08,pan=0,delay=0,end=hz){
  if(!this.on)return;
  let c=this.ctx,t=c.currentTime+delay,g=c.createGain(),o=c.createOscillator(),st=c.createStereoPanner();
  st.pan.value=clamp(pan,-1,1);o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(st).connect(c.destination);o.start(t);o.stop(t+dur+.05)
 }
 play(id,x=0){
  if(id==='pop')return this.note(560,.16,.11,x,0,1100);
  if(id==='ball')return this.note(182,.18,.08,x,0,53);
  if(id==='whistle'){this.note(1050,.37,.045,x,0,1690);this.note(1460,.28,.04,x,.25,1000);return}
  if(id==='pet'){this.note(365,.25,.07,x,0,860);this.note(650,.3,.06,x,.14,415);return}
  if(id==='eat'){for(let i=0;i<4;i++)this.note(130+i*18,.078,.08,x,i*.18,62);return}
  for(let [i,h] of (id==='reward'?[523,659,784,1046]:[587,784]).entries())this.note(h,.4,.046,x,i*.105)
 }
 tick(t,music,rain){
  if(!this.on)return;
  this.wind.gain.value=rain?.055:.016+.004*Math.sin(t*.8);
  const beat=Math.floor(t*3.3);if(music&&this.beat!==beat){
   this.beat=beat;let h=[330,415,494,622,554,494,415,370,277,330,415,554,494,415,370,330][beat%16];
   this.note(h,.58,.055);if(beat%4===0)this.note(h/2,.9,.041)
  }
 }
}

