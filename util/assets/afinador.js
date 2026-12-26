'use strict';
(()=>{
  const T=MinutoTuning;
  const instrument=el('instrument'),tuning=el('tuning'),strings=el('tune-strings');
  const auto=el('tune-auto'),mic=el('start'),play=el('tune-play'),settings=el('tune-a4'),volume=el('tune-volume');
  const screen=el('tune-screen'),needle=el('tune-needle'),advice=el('tune-advice'),error=el('tune-error');
  const Context=window.AudioContext||window.webkitAudioContext;
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const freq=hz=>number.format(hz)+' Hz';
  const a4=()=>Number(settings.value);
  const write=(element,value)=>{if(element.textContent!==value)element.textContent=value};
  const notesLabel=m=>T.label(m,en);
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
    for(const [i,button] of Array.from(strings.children).entries()){
      button.setAttribute('aria-pressed',String(pinned===i));
      button.classList.toggle('tracking',pinned===null&&active===i);
    }
    const m=current();
    write(el('tune-note'),notesLabel(m));
    write(el('tune-code'),en?String(Math.floor(m/12)-1):T.code(m));
    write(play.querySelector('span'),tone?t('Parar som','Stop tone'):t('Ouvir ','Listen to ')+notesLabel(m));
    play.setAttribute('aria-pressed',String(!!tone));
    play.setAttribute('aria-label',tone?t('Parar som','Stop tone'):t('Ouvir ','Listen to ')+notesLabel(m)+' · '+T.code(m)+' · '+freq(T.hz(m,a4())));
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
  function loadStrings(){
    stopTone();pinned=null;active=0;lastChromatic=69;
    targets=T.targets(instrument.value,tuning.selectedIndex);
    strings.replaceChildren();
    const pairs=targets.some(s=>s.pair);
    el('tune-manual').hidden=!targets.length;
    write(el('tune-title'),pairs?t('Escolha o par','Choose a pair'):t('Escolha a corda','Choose a string'));
    for(const [i,s] of targets.entries()){
      const button=node('button','tune-string','');
      button.type='button';
      const name=stringLabel(s);
      button.append(node('small','',name),node('strong','',notesLabel(s.m)),node('span','',T.code(s.m)));
      button.setAttribute('aria-label',name+' · '+notesLabel(s.m)+' · '+T.code(s.m)+' · '+freq(T.hz(s.m,a4())));
      button.addEventListener('click',()=>choose(i));
      strings.append(button);
    }
    strings.style.setProperty('--strings',String(targets.length>7?Math.ceil(targets.length/2):targets.length));
    strings.classList.toggle('paired',pairs);
    write(el('tune-tip'),pairs?t('Afine uma corda do par por vez. Se as duas tiverem a mesma nota, use o mesmo botão.',
      'Tune each string of a pair separately. Use the same button for both when they share a pitch.'):
      t('Toque no nome da corda para fixá-la.','Tap a string to lock it.'));
    idle();
  }
  function loadInstrument(){
    const items=T.library[instrument.value];
    tuning.replaceChildren(...items.map((item,i)=>new Option(item[en?1:0],String(i))));
    tuning.disabled=items.length===1;
    loadStrings();
  }
  instrument.addEventListener('change',loadInstrument);
  tuning.addEventListener('change',loadStrings);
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
    targets.forEach((s,i)=>{
      strings.children[i].setAttribute('aria-label',stringLabel(s)+' · '+notesLabel(s.m)+' · '+T.code(s.m)+' · '+freq(T.hz(s.m,a4())));
    });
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
