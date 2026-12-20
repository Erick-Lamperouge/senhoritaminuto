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
 const tones={
   bell:[[659,0,.64],[988,.22,.72],[1319,.5,1.3]],
   tide:[[392,0,1.15],[494,.32,1.1],[587,.6,1.2],[784,.95,1.45]],
   pixel:[[523,0,.12],[659,.13,.12],[784,.26,.13],[1047,.41,.32],[784,.76,.22]],
   pulse:[[880,0,.17],[880,.24,.17],[880,.48,.17],[1175,.83,.3]]
 };
 let nodes=[];
 function hush(){
   clearInterval(ringLoop);clearTimeout(stopSound);
   pendingChime=0;
   for(const n of nodes){try{n.stop()}catch{}n.disconnect()}
   nodes=[];
 }
 function enableAudio(){
   try{
     if(!context||context.state==='closed')context=new (window.AudioContext||window.webkitAudioContext)();
     if(context.state!=='running')context.resume().catch(soundIssue);
   }catch{soundIssue()}
 }
 function soundIssue(){error.textContent=t('O navegador bloqueou o som. Toque em Ouvir para testar.','Sound is blocked. Press Listen to test it.')}
 function chime(delay=0){
   if(!context)return;
   const tone=el('tone').value;
   for(const [freq,offset,len] of tones[tone]){
     const osc=context.createOscillator(),gain=context.createGain(),when=context.currentTime+delay+offset;
     osc.type=tone==='pixel'?'square':tone==='pulse'?'triangle':'sine';
     osc.frequency.value=freq;
     gain.gain.setValueAtTime(.0001,when);
     gain.gain.exponentialRampToValueAtTime(tone==='pixel'?.055:.22,when+.012);
     gain.gain.exponentialRampToValueAtTime(.0001,when+len);
     osc.connect(gain);gain.connect(context.destination);
     nodes.push(osc);
     osc.onended=()=>{nodes=nodes.filter(n=>n!==osc);osc.disconnect();gain.disconnect()};
     osc.start(when);osc.stop(when+len+.02);
   }
 }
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
 el('hear').onclick=()=>{error.textContent='';hush();enableAudio();chime()};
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
     speak.textContent={
       timer:t('Quanto tempo você quer marcar?','How long should I count down?'),
       stopwatch:t('Eu marco cada volta com você.','I’ll keep track of your laps.'),
       alarm:t('Que horas eu te chamo?','What time should I ring?'),
       focus:t('Vamos focar um pouco? Depois vem a pausa.','Let’s focus first, then take a break.')
     }[mode];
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
   ringLoop=setInterval(()=>chime(),3000);stopSound=setTimeout(hush,45000);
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
 hero.onclick=()=>{speak.textContent=[t('Agora são ','It’s ')+localTime(Date.now())+'.',t('Um minuto também é um começo.','One minute is a start, too.'),t('Já tomou uma água?','Time for a sip of water?')][voice++%3]};
 document.addEventListener('visibilitychange',()=>{tick();keepAwake()});
 window.addEventListener('pagehide',clear);
 setup();
}
startClock();
