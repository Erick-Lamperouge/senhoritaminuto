'use strict';
(()=>{
  const T=MinutoTuning;
  const instrument=el('instrument'),tuning=el('tuning'),strings=el('tune-strings');
  const auto=el('tune-auto'),mic=el('start'),play=el('tune-play'),settings=el('tune-a4'),volume=el('tune-volume');
  const screen=el('tune-screen'),needle=el('tune-needle'),advice=el('tune-advice'),error=el('tune-error');
  const menu=el('tune-list');
  const Context=window.AudioContext||window.webkitAudioContext;
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const freq=hz=>number.format(hz)+' Hz';
  const a4=()=>Number(settings.value);
  const write=(element,value)=>{if(element.textContent!==value)element.textContent=value};
  const notesLabel=(m,s)=>T.label(m,en,s?.flat);
  let preset=0,reverse=false;
  let targets=[],pinned=null,active=0,lastChromatic=69;
  let listening=false,asking=false,serial=0,session=null,timer=0;
  let output=null,tone=null,quietUntil=0,lastSeen=0,recent=[];
  function current(){
    return targets.length?targets[pinned??active].m:lastChromatic;
  }
  function stringLabel(s){
    if(!s.pair)return en?'#'+s.number:s.number+'ª';
    return (en?'Pair ':'Par ')+s.number+(s.side===1?t(' · grossa',' · thick'):s.side===2?t(' · fina',' · thin'):'');
  }
  function problem(message=''){
    error.hidden=!message;error.textContent=message;
  }
  function highlight(){
    auto.setAttribute('aria-pressed',String(pinned===null));
    const m=current(),target=targets[pinned??active];
    const matching=targets.filter(s=>s.m===m);
    const ambiguous=matching.length>1&&pinned===null;
    for(const button of strings.children){
      const i=Number(button.dataset.index);
      button.setAttribute('aria-pressed',String(pinned===i));
      button.classList.toggle('tracking',pinned===null&&targets[i].m===m);
    }
    if(target){
      let title=target.pair?stringLabel(target):en?'String '+target.number:target.number+'ª corda';
      if(ambiguous)title=t('Pares ','Pairs ')+matching.map(s=>s.number).join(t(' e ',' and '));
      if(!target.pair&&['violao','guitarra'].includes(instrument.value)&&(m===40||m===64)){
        title+=m===64?t(' · Mi agudo',' · High E'):t(' · Mi grave',' · Low E');
      }
      write(el('tune-title'),title);
    }
    const name=notesLabel(m,target),code=T.code(m,target?.flat);
    write(el('tune-note'),name);
    write(el('tune-code'),en?String(Math.floor(m/12)-1):code);
    write(play.querySelector('span'),tone?t('Parar som','Stop tone'):t('Ouvir ','Listen to ')+name);
    play.setAttribute('aria-pressed',String(!!tone));
    play.setAttribute('aria-label',tone?t('Parar som','Stop tone'):t('Ouvir ','Listen to ')+name+' · '+code+' · '+freq(T.hz(m,a4())));
  }
  function status(state,message){
    screen.dataset.state=state;
    write(advice,message);
  }
  function idle(){
    recent=[];lastSeen=0;needle.setAttribute('opacity','0');
    highlight();
    write(el('tune-reading'),t('Referência','Reference')+' · '+freq(T.hz(current(),a4())));
    if(tone)return status('tone',t('Ouça e compare com seu instrumento.','Listen and compare with your instrument.'));
    if(asking)return status('waiting',t('Permita o microfone no navegador.','Allow microphone access in your browser.'));
    if(listening)return status('waiting',targets.length?t('Toque uma corda solta.','Play one open string.'):t('Toque uma nota por vez.','Play one note at a time.'));
    status('idle',t('Ative o microfone ou ouça a nota.','Start the microphone or listen to the note.'));
  }
  function showPitch(f){
    const result=T.match(f,targets,pinned,a4());
    if(result.index===null)lastChromatic=result.m;
    else active=result.index;
    highlight();
    const cents=Math.round(result.cents),delta=Math.abs(result.cents);
    const far=delta>90;
    const label=cents>0?'+'+cents:String(cents);
    write(el('tune-reading'),freq(f)+' · '+label+' cents');
    needle.setAttribute('opacity','1');
    needle.setAttribute('transform','rotate('+Math.max(-47,Math.min(47,result.cents*.94))+' 210 255)');
    if(delta<=5)status('good',t('Afinado!','In tune!'));
    else if(far)status('far',t('Confira a corda e a oitava antes de ajustar.','Check the string and octave before adjusting.'));
    else if(!targets.length)status('move',cents<0?t('Um pouco abaixo. Suba a nota.','A little flat. Raise the pitch.'):t('Um pouco acima. Baixe a nota.','A little sharp. Lower the pitch.'));
    else if(cents<0)status('move',t('Grave demais. Aperte um pouco.','Flat. Tighten a little.'));
    else status('move',t('Agudo demais. Afrouxe um pouco.','Sharp. Loosen a little.'));
  }
  function choose(index){
    stopTone();
    if(index!==null)active=index;
    pinned=index;
    idle();
  }
  function stringTip(){
    if(targets[0]?.pair)return t('Afine uma corda do par por vez. Se as duas tiverem a mesma nota, use o mesmo botão.',
      'Tune each string of a pair separately. Use the same button for both when they share a pitch.');
    const guitar=['violao','guitarra'].includes(instrument.value);
    if(guitar)return t('A 1ª corda é a mais fina. Toque em uma corda para fixá-la.',
      'The 1st string is the thinnest. Tap a string to lock it.');
    if(instrument.value==='banjo')return t('A 5ª corda é a curta e aguda. Toque em uma corda para fixá-la.',
      'The 5th string is the short, high string. Tap a string to lock it.');
    if(instrument.value==='ukulele'&&preset===0)return t('A 4ª corda é um Sol agudo. Se a sua for grave, escolha Sol grave.',
      'The 4th string is high G. For a low G string, choose Low G.');
    return t('Toque no nome da corda para fixá-la.','Tap a string to lock it.');
  }
  function describe(s){
    return stringLabel(s)+' · '+notesLabel(s.m,s)+' · '+T.code(s.m,s.flat)+' · '+freq(T.hz(s.m,a4()));
  }
  function renderStrings(){
    const items=T.library[instrument.value],list=T.ordered(targets,reverse);
    const pairs=!!list[0]?.pair;
    write(el('tune-name'),items[preset][en?1:0]);
    tuning.disabled=items.length===1;
    strings.replaceChildren();
    el('tune-manual').hidden=el('tune-summary').hidden=!targets.length;
    if(!targets.length)return;
    const start=list[0].number,end=list.at(-1).number;
    const order=pairs?t('Par ','Pair ')+start+' → '+end:en?'#'+start+' → #'+end:start+'ª → '+end+'ª';
    write(el('tune-order'),order);
    write(el('tune-sequence'),T.sequence(targets,reverse,en));
    for(const s of list){
      const i=targets.indexOf(s),button=node('button','tune-string','');
      button.dataset.index=String(i);button.type='button';
      button.classList.toggle('unison',s.pair&&!s.side);
      button.append(node('small','',stringLabel(s)),node('strong','',notesLabel(s.m,s)),node('span','',T.code(s.m,s.flat)));
      button.setAttribute('aria-label',describe(s));
      button.addEventListener('click',()=>choose(i));
      strings.append(button);
    }
    strings.style.setProperty('--strings',String(targets.length));
    strings.classList.toggle('paired',pairs);
    write(el('tune-tip'),stringTip());
  }
  function loadStrings(){
    stopTone();pinned=null;lastChromatic=69;
    targets=T.targets(instrument.value,preset);
    active=targets.length?targets.indexOf(T.ordered(targets,reverse)[0]):0;
    renderStrings();idle();
  }
  function loadInstrument(){
    preset=0;
    loadStrings();
  }
  function showTunings(){
    const choices=el('tune-options');
    choices.replaceChildren();
    const order=reverse?t('Da última à primeira','Last string first'):t('Da primeira à última','First string first');
    write(el('tune-instrument'),instrument.selectedOptions[0].textContent+' · '+order);
    for(const [i,item] of T.library[instrument.value].entries()){
      const list=T.targets(instrument.value,i);
      const button=node('button','tune-option','');
      button.type='button';
      button.setAttribute('aria-pressed',String(i===preset));
      button.append(node('strong','',item[en?1:0]),node('span','',T.sequence(list,reverse,en)));
      button.addEventListener('click',()=>{
        menu.close();
        if(i!==preset){preset=i;loadStrings()}
      });
      choices.append(button);
    }
    menu.showModal();
    choices.children[preset].focus({preventScroll:true});
    choices.children[preset].scrollIntoView({block:'nearest'});
  }
  instrument.addEventListener('change',loadInstrument);
  tuning.addEventListener('click',showTunings);
  el('tune-close').addEventListener('click',()=>menu.close());
  menu.addEventListener('click',e=>{
    if(e.target!==menu)return;
    const box=menu.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)menu.close();
  });
  el('tune-reverse').addEventListener('click',()=>{
    reverse=!reverse;
    renderStrings();highlight();
  });
  auto.addEventListener('click',()=>choose(null));

  function micLabel(){
    mic.setAttribute('aria-pressed',String(listening));
    mic.classList.toggle('on',listening||asking);
    write(mic.querySelector('span'),listening?t('Desligar microfone','Stop microphone'):asking?t('Cancelar','Cancel'):t('Ativar microfone','Start microphone'));
  }
  function stopTracks(stream){for(const track of stream?.getTracks()||[])track.stop()}
  function release(job){
    job?.source?.disconnect();job?.analyser?.disconnect();stopTracks(job?.stream);
    if(job?.ctx&&job.ctx.state!=='closed')job.ctx.close().catch(()=>{});
  }
  function stopMic(){
    serial++;clearInterval(timer);
    const old=session;session=null;listening=asking=false;
    release(old);micLabel();idle();
  }
  function interrupted(job){
    if(session!==job)return;
    stopMic();
    problem(t('O microfone parou. Ative de novo para continuar.','The microphone stopped. Start it again to continue.'));
  }
  async function startMic(){
    if(listening||asking){stopMic();return}
    problem();stopTone();
    if(!window.isSecureContext||!Context||!navigator.mediaDevices?.getUserMedia){
      problem(t('Abra esta página em HTTPS em um navegador com acesso ao microfone. Você também pode afinar de ouvido.',
        'Open this page over HTTPS in a browser with microphone support. You can also tune by ear.'));return;
    }
    const request=++serial,job={};
    session=job;asking=true;micLabel();idle();
    try{
      job.ctx=new Context();
      const resumed=job.ctx.resume().catch(()=>{});
      const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{
        channelCount:{ideal:1},echoCancellation:false,noiseSuppression:false,autoGainControl:false
      }});
      if(serial!==request){stopTracks(stream);return}
      job.stream=stream;await resumed;
      if(serial!==request)return;
      const track=stream.getAudioTracks()[0];
      if(!track||track.readyState==='ended'||job.ctx.state!=='running')throw Error('inactive');
      track.addEventListener('ended',()=>interrupted(job),{once:true});
      job.ctx.addEventListener('statechange',()=>{
        if(listening&&session===job&&job.ctx.state!=='running')interrupted(job);
      });
      const meter=T.detector(job.ctx.sampleRate);
      job.source=job.ctx.createMediaStreamSource(stream);
      job.analyser=job.ctx.createAnalyser();job.analyser.fftSize=meter.frameSize;
      // No speaker connection, recording, storage or network path for the microphone.
      job.source.connect(job.analyser);
      const frame=new Float32Array(meter.frameSize);
      asking=false;listening=true;micLabel();idle();
      timer=setInterval(()=>{
        const now=performance.now();
        if(tone||now<quietUntil||session!==job)return;
        job.analyser.getFloatTimeDomainData(frame);
        const f=meter.measure(frame);
        if(!f){
          recent=[];
          if(lastSeen&&now-lastSeen>750)idle();
          return;
        }
        if(recent.length&&Math.abs(Math.log2(f/recent.at(-1)))>.052)recent=[];
        recent.push(f);if(recent.length>3)recent.shift();
        if(recent.length<2){
          if(lastSeen&&now-lastSeen>750)idle();
          return;
        }
        lastSeen=now;showPitch([...recent].sort((a,b)=>a-b)[1]);
      },70);
    }catch(err){
      if(serial!==request)return;
      stopMic();
      problem(err?.name==='NotAllowedError'?t('O acesso ao microfone foi bloqueado. Permita o acesso nas configurações do site ou use Ouvir para afinar de ouvido.',
        'Microphone access was blocked. Allow it in your site settings or use Listen to tune by ear.'):
        t('Não consegui abrir o microfone. Confira a conexão, feche outros aplicativos de áudio ou use Ouvir.',
          'Could not open the microphone. Check the connection, close other audio apps or use Listen.'));
    }
  }
  mic.addEventListener('click',startMic);
  function stopTone(){
    if(tone){
      const previous=tone;tone=null;
      for(const osc of previous.oscillators){try{osc.stop()}catch{}osc.disconnect()}
      previous.gain.disconnect();quietUntil=performance.now()+350;
      idle();
    }
  }
  async function reference(){
    if(tone){stopTone();return}
    if(!Context){problem(t('Este navegador não tem suporte a áudio.','This browser does not support audio.'));return}
    if(!Number(volume.value)){problem(t('O volume está em zero. Aumente em Ajustes de som.','Volume is at zero. Raise it in Sound settings.'));return}
    problem();
    try{
      if(!output||output.state==='closed')output=new Context();
      const ctx=output,gain=ctx.createGain(),job={gain,oscillators:[]};
      tone=job;idle();
      await ctx.resume();
      if(tone!==job)return;
      const start=ctx.currentTime,stop=start+1.9;
      gain.gain.value=Number(volume.value)/100*.36;
      gain.connect(ctx.destination);
      // A single reference pitch with a soft attack and a quieter second partial.
      const frequency=T.hz(current(),a4());
      for(const n of [1,2]){
        const osc=ctx.createOscillator(),level=ctx.createGain();
        osc.frequency.value=frequency*n;
        level.gain.setValueAtTime(0,start);
        level.gain.linearRampToValueAtTime(n===1 ? .75 : .18,start+.025);
        level.gain.exponentialRampToValueAtTime(.0001,stop);
        osc.connect(level);level.connect(gain);
        job.oscillators.push(osc);
        if(n===1)osc.onended=()=>{if(job===tone)stopTone()};
        osc.start(start);osc.stop(stop);
      }
    }catch{stopTone();problem(t('Não foi possível tocar a nota neste navegador.','This browser could not play the reference pitch.'))}
  }
  play.addEventListener('click',reference);
  function adjust(){
    write(el('tune-standard'),t('Lá','A4')+' · '+a4()+' Hz');
    write(el('tune-percent'),volume.value+'%');
    if(tone)tone.gain.gain.setTargetAtTime(Number(volume.value)/100*.36,output.currentTime,.015);
  }
  function calibrate(){
    stopTone();adjust();idle();
    for(const button of strings.children)button.setAttribute('aria-label',describe(targets[Number(button.dataset.index)]));
  }
  settings.addEventListener('change',calibrate);
  volume.addEventListener('input',adjust);
  el('tune-reset').addEventListener('click',()=>{settings.value='440';volume.value='40';calibrate()});
  function shutdown(){
    stopTone();stopMic();
    if(output&&output.state!=='closed')output.close().catch(()=>{});
    output=null;
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)shutdown()});
  window.addEventListener('pagehide',shutdown);
  loadInstrument();adjust();
})();
