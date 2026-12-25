'use strict';
// Build a local wall-clock date, including the calendar rollover at midnight.
function nextAlarm(value,now){
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return null;
 const [hour,minute]=value.split(':').map(Number);
 const at=new Date(now);
 at.setHours(hour,minute,0,0);
 if(+at<=now)at.setDate(at.getDate()+1);
 if(at.getHours()!==hour||at.getMinutes()!==minute)return null;
 return +at;
}
function clockText(ms,roundUp=false){
 const secs=Math.max(0,Math[roundUp?'ceil':'floor'](ms/1000));
 return [Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function startClock(){
 const face=el('readout'),note=el('time-note'),speak=el('speech'),hero=el('minuto'),meter=el('clock-progress');
 const fields=['h','m','s'].map(k=>el('time-'+k)),modes=[...el('clock-mode').children];
 const play=el('start'),reset=el('reset'),later=el('later'),laps=el('laps'),lap=el('lap');
 const baseTitle=document.title,error=el('clock-error'),alarm=el('ring-at'),stay=el('stay');
 let mode='timer',state='idle',stage='focus',startAt=0,deadline=0,elapsed=0,duration=0,lastLap=0,lapCount=0,round=1,delayed=false;
 let loop,ringLoop,stopSound,context,wake=null,requestingWake=false,pendingChime=0,voice=0;
 let celebration=null,holidayLine=0;
 const tone=el('tone'),hear=el('hear'),volume=el('volume'),local=el('my-tone'),motion=el('motion');
 // Each score specifies seconds per step, the voice, MIDI notes (0 = a rest) and optional bass.
 // Chimes and fantasy themes are original. The last six are short, newly played classical phrases.
 const scores={
   bell:[.24,'bell',[76,83,[88,4]]],
   tide:[.46,'harp',[67,71,74,79,[78,2],74,71,[69,3],0,66,69,[71,2],[67,4]],[[43,4],[50,4],[40,4],[50,4],[43,4]]],
   pixel:[.13,'pixel',[72,76,79,[84,2],0,79,84,[88,3]]],
   pulse:[.24,'pulse',[81,81,81,0,[86,2],0,81,81,81]],
   crystal:[.265,'celesta',[78,81,85,[88,2],83,86,81,78,[76,2],73,76,80,83,[90,2],88,85,81,80,[78,5]],
      [[42,3],[49,3],[38,3],[45,3],[40,3],[47,3],[49,3],[42,5]]],
   forest:[.225,'flute',[[74,3],76,78,81,[83,3],81,[78,2],0,74,71,74,[76,3],78,76,73,[74,5]],
      [[50,2],57,62,[66,2],[55,2],62,67,[59,2],[52,2],59,64,[57,2],61,64,[50,5]]],
   moon:[.32,'harp',[[69,2],72,76,79,77,[76,2],72,[71,2],67,69,71,72,76,71,68,[69,4]],[[45,3],[52,3],[41,3],[48,3],[50,3],[40,3],[45,4]]],
   harbor:[.205,'bell',[69,74,76,[78,3],0,76,74,71,69,[73,3],71,69,66,69,[74,4]],[[50,6],[55,5],[57,5],[50,4]]],
   dew:[.39,'glass',[83,0,78,0,81,76,0,74,78,[76,3],0,71,[74,4]]],
   sun:[.34,'piano',[60,64,67,71,72,76,[79,2],77,76,72,69,[67,3],[72,4]],[[48,4],[52,4],[41,4],[43,3],[48,4]]],
   breeze:[.305,'flute',[[71,2],69,66,[64,3],0,66,69,71,[76,2],74,71,[69,5]],[[47,4],[40,4],[50,4],[45,4]]],
   garden:[.252,'wood',[72,67,69,0,76,72,74,0,79,76,72,0,69,67,64,67,[72,3]]],
   joy:[.3,'piano',[64,64,65,67,67,65,64,62,60,60,62,64,[64,1.5],[62,.5],[62,2],64,64,65,67,67,65,64,62,60,60,62,64,[62,1.5],[60,.5],[60,2]],
      [[48,4],[43,4],[48,4],[43,4],[48,4],[43,4],[48,4],[43,2],[48,2]]],
   elise:[.215,'piano',[76,75,76,75,76,71,74,72,[69,3],0,60,64,69,[71,3],0,64,68,71,[72,4]],
      [[0,8],45,52,57,[0,4],40,52,56,[0,4],45,52,57]],
   star:[.34,'glass',[72,72,79,79,81,81,[79,2],77,77,76,76,74,74,[72,3]],[[48,4],[41,2],[48,2],[41,2],[48,2],[43,2],[48,3]]],
   brahms:[.285,'harp',[64,64,[67,4],64,64,[67,4],64,67,[72,2],[71,2],[69,2],[69,2],[67,4]],[[0,2],[48,6],[48,6],[41,6],[48,6]]],
   autumn:[.42,'harp',[[78,2],[76,2],[74,2],[73,2],[71,2],[69,2],[71,2],[73,2],[74,3]],[[50,2],[45,2],[47,2],[42,2],[43,2],[38,2],[43,2],[45,2],[50,3]]],
   morning:[.286,'flute',[79,76,74,72,74,76,79,76,74,72,[74,.5],[76,.5],[74,.5],[76,.5],79,76,79,81,76,81,[79,4]],[[48,6],[43,6],[48,6],[48,4]]]
 };
 // Attack, tail, gain, overtone ratios and relative levels.
 const voices={
   bell:[.008,1.06,.22,[[2.01,.22],[3.01,.07]]],
   celesta:[.009,1.33,.21,[[2.01,.17],[3.97,.13],[5.36,.038]]],
   glass:[.016,1.75,.17,[[2.7,.13],[4.06,.03]]],
   harp:[.013,1.14,.20,[[2,.26],[3,.1]]],
   piano:[.008,.67,.22,[[2,.32],[3,.12],[4,.05]]],
   wood:[.007,.33,.26,[[3.9,.23]]],
   flute:[.052,.24,.19,[[2,.11],[3,.045]]],
   pulse:[.012,.052,.26,[]],pixel:[.008,.034,.062,[]]
 };
 let master,personal=null,request=0,decoding=false,repeat=3,preview=false,timeout;
 let nodes=new Set();
 function adjust(){
   const v=+volume.value;el('percent').textContent=v+'%';
   el('muted').hidden=v>0;
   if(master)master.gain.setTargetAtTime((v/100)**1.6,context.currentTime,.012);
 }
 volume.oninput=adjust;adjust();
 function previewLabel(on){
   preview=on;hear.textContent=on?t('■ Parar','■ Stop'):t('▷ Ouvir','▷ Listen');
   hear.setAttribute('aria-pressed',String(on));
   el('work').classList.toggle('listening',on);
 }
 function hush(){
   clearInterval(ringLoop);clearTimeout(stopSound);clearTimeout(timeout);
   pendingChime=0;
   for(const n of nodes){try{n.stop()}catch{}n.disconnect()}
   nodes.clear();previewLabel(false);
 }
 function enableAudio(){
   try{
     if(!context||context.state==='closed'){
       context=new (window.AudioContext||window.webkitAudioContext)();
       master=context.createGain();master.gain.value=(+volume.value/100)**1.6;master.connect(context.destination);
     }
     if(context.state!=='running')context.resume().catch(soundIssue);
   }catch{soundIssue()}
 }
 function soundIssue(){error.textContent=t('O navegador bloqueou o som. Toque em Ouvir para testar.','Sound is blocked. Press Listen to test it.')}
 function soundNode(n,gain,when,until){
   n.connect(gain);gain.connect(master);nodes.add(n);
   n.onended=()=>{nodes.delete(n);n.disconnect();gain.disconnect()};
   n.start(when);n.stop(until+.015);
 }
 function voiceNote(key,pitch,when,duration,level){
   const [attack,tail,peak,overtones]=voices[key];
   const held=key==='flute'||key==='pulse'||key==='pixel';
   const length=duration*(held?.81:.62)+tail;
   for(const [ratio,strength] of [[1,1],...overtones]){
     const osc=context.createOscillator(),amp=context.createGain(),g=amp.gain;
     const hz=440*2**((pitch-69)/12)*ratio;
     if(hz>context.sampleRate*.45)continue;
     osc.type=key==='pixel'?'square':key==='pulse'?'triangle':'sine';
     osc.frequency.value=hz;
     const max=peak*strength*level,end=when+length*(ratio===1||held?1:.57);
     g.setValueAtTime(.00001,when);
     g.linearRampToValueAtTime(max,when+attack);
     if(held)g.setValueAtTime(max*.83,when+duration*.76);
     else g.exponentialRampToValueAtTime(max*.22,when+attack+(end-when-attack)*.32);
     g.exponentialRampToValueAtTime(.00001,end);
     soundNode(osc,amp,when,end);
   }
   return length;
 }
 function chime(delay=0){
   if(!context||!master)return;
   const start=context.currentTime+delay+.012;
   if(tone.value==='custom'){
     if(!personal)return;
     const node=context.createBufferSource(),amp=context.createGain(),len=Math.min(15,personal.duration);
     node.buffer=personal;
     amp.gain.setValueAtTime(0,start);
     amp.gain.linearRampToValueAtTime(.82,start+Math.min(.025,len/4));
     amp.gain.setValueAtTime(.82,start+Math.max(len-.18,len*.55));
     amp.gain.linearRampToValueAtTime(0,start+len);
     soundNode(node,amp,start,start+len);repeat=len+.65;return;
   }
   const [step,key,melody,bass]=scores[tone.value];
   let final=0;
   function playLine(line,voice,level){
     let offset=0;
     for(const event of line){
       const [note,count]=Array.isArray(event)?event:[event,1];
       if(note)final=Math.max(final,offset+voiceNote(voice,note,start+offset,step*count,level));
       offset+=step*count;
     }
   }
   playLine(melody,key,1);
   if(bass)playLine(bass,'harp',.48);
   repeat=Math.max(2.6,final+.48);
 }
 function soundReady(){
   if(tone.value!=='custom'||personal)return true;
   error.textContent=decoding?t('Só um instante, estou preparando o áudio.','Still preparing your audio.'):t('Escolha seu áudio ou outro toque.','Choose an audio file or another sound.');
   return false;
 }
 tone.onchange=()=>{
   hush();error.textContent='';el('own').hidden=tone.value!=='custom';
   if(el('own').hidden){request++;personal=null;decoding=false;local.value=''}
 };
 local.onchange=async()=>{
   const file=local.files[0];if(!file)return;
   const token=++request;hush();personal=null;error.textContent='';decoding=true;
   try{
     if(file.size>10000000||!file.size)throw Error();
     enableAudio();
     const clip=await context.decodeAudioData(await file.arrayBuffer());
     if(token!==request)return;
     if(clip.duration<.1)throw Error();
     personal=clip;
   }catch{
     if(token===request){local.value='';error.textContent=t('Tente outro áudio curto de até 10 MB.','Try another short audio file up to 10 MB.')}
   }finally{if(token===request)decoding=false}
 };
 hear.onclick=()=>{
   if(preview){hush();return}
   error.textContent='';hush();if(!soundReady())return;
   enableAudio();if(!context)return;
   previewLabel(true);chime();timeout=setTimeout(()=>previewLabel(false),Math.max(.1,repeat-.45)*1000);
 };
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function rest(quiet){
   el('work').classList.toggle('still',quiet);
   motion.textContent=quiet?t('Animar','Animate'):t('Pausar animação','Pause animation');
 }
 rest(reduced.matches);reduced.addEventListener('change',()=>rest(reduced.matches));
 motion.onclick=()=>rest(!el('work').classList.contains('still'));

 function schedule(){
   if(mode==='stopwatch'||!context)return;
   pendingChime=context.currentTime+Math.max(0,(deadline-Date.now())/1000);
   chime(Math.max(0,pendingChime-context.currentTime));
 }
 async function keepAwake(){
   const wanted=()=>stay.checked&&state==='running'&&!document.hidden;
   if(!wanted()){if(wake){const previous=wake;wake=null;await previous.release().catch(()=>{})}return}
   if(wake||requestingWake)return;
   requestingWake=true;
   try{
     const lock=await navigator.wakeLock.request('screen');
     if(!wanted()){await lock.release();return}
     wake=lock;lock.onrelease=()=>{if(wake===lock)wake=null};
   }catch{stay.checked=false;error.textContent=t('Não foi possível manter a tela acesa.','Could not keep the screen awake.')}
   finally{requestingWake=false}
 }
 el('awake').hidden=!navigator.wakeLock;stay.onchange=keepAwake;

 const localTime=at=>new Date(at).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'});
 function dayTime(at){
   return (new Date(at).toDateString()===new Date().toDateString()?t('Hoje, ','Today, '):t('Amanhã, ','Tomorrow, '))+localTime(at);
 }
 function display(ms){
   const value=clockText(ms,mode!=='stopwatch');
   const fraction=mode==='stopwatch'?'.'+String(Math.floor(ms/10)%100).padStart(2,'0'):'';
   if(face.textContent!==value+fraction)face.textContent=value+fraction;
   if(state==='running'&&document.title!==value+' · '+baseTitle)document.title=value+' · '+baseTitle;
   if(duration)meter.value=Math.min(1,Math.max(0,1-ms/duration));
 }
 function idleMessage(){
   return {
     timer:celebration?.lines[0]??t('Quanto tempo você quer marcar?','How long should I count down?'),
     stopwatch:t('Eu marco cada volta com você.','I’ll keep track of your laps.'),
     alarm:t('Que horas eu te chamo?','What time should I ring?'),
     focus:t('Vamos focar um pouco? Depois vem a pausa.','Let’s focus first, then take a break.')
   }[mode];
 }
 function setup(){
   const ready=state==='idle',ringing=state==='done',watch=mode==='stopwatch',focus=mode==='focus';
   el('work').dataset.state=state;
   for(const b of modes){
     b.disabled=!ready;b.setAttribute('aria-pressed',String(b.dataset.choice===mode));
   }
   el('set-duration').hidden=el('presets').hidden=!(ready&&mode==='timer');
   el('set-alarm').hidden=!(ready&&mode==='alarm');
   el('focus-choices').hidden=!(ready&&focus);
   face.hidden=ready&&!watch&&!focus;
   el('audio-level').hidden=watch;
   el('sounds').hidden=watch||state==='running'||ringing;
   meter.hidden=watch||ready||state==='next'||ringing;
   lap.hidden=!watch||state!=='running';
   reset.hidden=ready&&mode!=='timer';
   reset.textContent=ringing?t('Desligar','Dismiss'):ready?t('Zerar','Clear'):t('Reiniciar','Reset');
   if(mode==='alarm'&&state==='running')reset.textContent=t('Cancelar alarme','Cancel alarm');
   later.hidden=!ringing||focus;
   play.hidden=(mode==='alarm'&&state==='running')||(ringing&&!focus);
   play.textContent=state==='running'?t('Pausar','Pause'):state==='paused'?t('Continuar','Resume'):
      mode==='alarm'?t('Ativar alarme','Set alarm'):focus?((ringing?stage==='focus':stage==='break')?t('Iniciar pausa','Start break'):t('Iniciar foco','Start focus')):t('Iniciar','Start');
   if(ready){
     note.textContent='';
     speak.textContent=idleMessage();
     holidayLine=mode==='timer'?1:0;
     if(mode==='alarm'){
        const at=nextAlarm(alarm.value,Date.now());note.textContent=at?dayTime(at):'';
     }
     if(watch)display(0);
     if(focus){display(Number(el('focus-length').value)*60000);note.textContent=t('Foco seguido de uma pausa','Focus followed by a break')}
   }
   keepAwake();
 }
 function clear(){
   clearInterval(loop);hush();state='idle';round=1;stage='focus';elapsed=duration=lastLap=lapCount=0;delayed=false;
   laps.replaceChildren();error.textContent='';document.title=baseTitle;setup();
 }
 function finish(){
   if(state!=='running')return;
   clearInterval(loop);state='done';display(0);document.title=t('Hora!','Time!')+' · '+baseTitle;
   setup();
   speak.textContent=mode==='focus'?(stage==='focus'?t('Você conseguiu! Hora de descansar.','You did it! Time to rest.'):t('Pausa concluída. Vamos de novo?','Break over. Go again?')):t('Deu a hora!','Time’s up!');
   note.textContent=mode==='alarm'?localTime(deadline):t('Tempo esgotado','Time is up');
   if(!context||context.state!=='running')soundIssue();
   if(!pendingChime||context.currentTime<pendingChime-.15||context.currentTime>pendingChime+2){
     hush();chime();
   }
   ringLoop=setInterval(()=>chime(),repeat*1000);stopSound=setTimeout(hush,45000);
 }
 const passed=()=>elapsed+Math.max(0,Date.now()-startAt);
 function tick(){
   if(state!=='running')return;
   if(mode==='stopwatch')display(passed());
   else if(Date.now()>=deadline)finish();
   else display(deadline-Date.now());
 }
 function begin(snooze=false){
   const now=Date.now();
   error.textContent='';
   if(mode!=='stopwatch'&&!soundReady())return;
   if(state==='done'&&mode==='focus'){
     if(stage==='break')round++;
     stage=stage==='break'?'focus':'break';
     elapsed=0;
   }
   if(snooze){duration=300000;elapsed=0;delayed=true}
   else if(state!=='paused'){
     if(mode==='timer'){
       if(fields.some((f,i)=>!/^\d{1,2}$/.test(f.value||'0')||Number(f.value)>(i?59:99))){
         error.textContent=t('Use de 0 a 99 horas e de 0 a 59 nos minutos e segundos.','Enter 0–99 hours and 0–59 minutes and seconds.');return
       }
       const [h,m,s]=fields.map(f=>Number(f.value));duration=(h*3600+m*60+s)*1000;
       if(!duration){error.textContent=t('Escolha pelo menos um segundo.','Set at least one second.');return}
     }
     if(mode==='alarm'){
       const at=nextAlarm(alarm.value,now);
       if(!at){error.textContent=t('Escolha uma hora válida.','Choose a valid time.');return}
       duration=at-now;
     }
     if(mode==='focus')duration=Number(el(stage+'-length').value)*60000;
   }
   hush();clearInterval(loop);startAt=now;deadline=now+duration-elapsed;
   state='running';
   if(mode!=='stopwatch'){enableAudio();schedule()}
   speak.textContent=delayed?t('Mais cinco minutinhos!','Five more minutes!'):mode==='alarm'?t('Alarme ligado. Fico de olho na hora.','Alarm set. I’ll keep an eye on the time.'):mode==='focus'?(stage==='focus'?t('Uma coisa de cada vez.','One thing at a time.'):t('Respire um pouco.','Take a breather.')):t('Pode deixar comigo!','I’ve got this!');
   note.textContent=mode==='alarm'?dayTime(deadline):mode==='stopwatch'?t('Horas, minutos, segundos e centésimos','Hours, minutes, seconds and hundredths'):mode==='focus'?(stage==='focus'?t('Foco','Focus'):t('Pausa','Break'))+' · '+t('Rodada ','Round ')+round:t('Termina às ','Ends at ')+localTime(deadline);
   setup();tick();if(state==='running')loop=setInterval(tick,mode==='stopwatch'?40:150);
 }
 function pause(){
   tick();if(state!=='running')return;
   elapsed=passed();clearInterval(loop);hush();state='paused';document.title=baseTitle;
   note.textContent=t('Em pausa','Paused');speak.textContent=t('Continuamos quando quiser.','Resume whenever you’re ready.');setup();
 }
 for(const b of modes)b.onclick=()=>{mode=b.dataset.choice;clear()};
 play.onclick=()=>state==='running'?pause():begin();
 reset.onclick=()=>{if(state==='idle')fields.forEach(f=>f.value='00');clear()};
 later.onclick=()=>begin(true);
 lap.onclick=()=>{
   const n=passed();lapCount++;
   const short=v=>clockText(v)+'.'+String(Math.floor(v/10)%100).padStart(2,'0');
   const line=node('li','',t('Volta ','Lap ')+lapCount+' · +'+short(n-lastLap)+' · '+short(n));
   lastLap=n;laps.prepend(line);if(laps.children.length>100)laps.lastChild.remove();
 };
 for(const f of fields){
   f.onfocus=()=>f.select();f.oninput=()=>error.textContent='';
   f.onblur=()=>{f.value=f.value.padStart(2,'0')};
   f.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();begin()}}
 }
 for(const b of el('presets').children)b.onclick=()=>{fields.forEach((f,i)=>f.value=i===1?b.dataset.min.padStart(2,'0'):'00');error.textContent=''};
 const inTen=new Date(Date.now()+600000);
 alarm.value=[inTen.getHours(),inTen.getMinutes()].map(x=>String(x).padStart(2,'0')).join(':');
 alarm.oninput=()=>{error.textContent='';setup()};el('focus-length').onchange=setup;
 hero.onclick=()=>{
   if(!el('work').classList.contains('still')){
     hero.classList.remove('hello');void hero.offsetWidth;hero.classList.add('hello');
   }
   if(state==='done')return;
   const time=t('Agora são ','It’s ')+localTime(Date.now())+'.';
   if(celebration&&state==='idle'){
     const line=celebration.lines[holidayLine];
     speak.textContent=(holidayLine===(mode==='timer'?1:0)?time+' ':'')+line;
     holidayLine=(holidayLine+1)%celebration.lines.length;
     return;
   }
   speak.textContent=[time,t('Um minuto também é um começo.','One minute is a start, too.'),t('Já tomou uma água?','Time for a sip of water?')][voice++%3];
 };
 document.addEventListener('visibilitychange',()=>{tick();keepAwake()});
 window.addEventListener('pagehide',()=>{request++;personal=null;local.value='';decoding=false;clear()});
 setup();
 // Optional art must never delay starting a timer or overwrite a running alarm.
 const portrait=document.querySelector('[data-portal-invite] > img');
 let shown=portrait;
 import('./celebrations.js').then(({watchCelebrations})=>watchCelebrations(hero,next=>{
   if(!next&&!celebration)return;
   celebration=next;
   holidayLine=mode==='timer'?1:0;
   if(state==='idle')speak.textContent=idleMessage();
   if(shown){
     const picture=next?hero.querySelector('svg').cloneNode(true):portrait;
     if(next)picture.classList.add('clock-portrait');
     shown.replaceWith(picture);
     shown=picture;
   }
 })).catch(()=>{ /* Keep the regular clock when the optional module is offline. */ });
}
startClock();
