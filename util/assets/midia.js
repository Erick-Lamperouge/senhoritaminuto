'use strict';
// Decode only local files. No link extraction, external players or upload endpoint.
(()=>{
 const file=el('source-file'),run=el('media-run'),reset=el('media-clear'),info=el('media-info');
 const note=el('media-note'),status=el('media-status'),error=el('media-error'),result=el('media-result');
 const bar=el('media-progress'),res=el('resolution'),quality=el('quality'),audioRate=el('audio-rate');
 const choices=[...el('media-kind').children],maxOut=250e6;
 let kind='video',source=null,job=null,seq=0,url='',mp3Ready=false;
 const size=bytes=>bytes<1e6?(bytes/1000).toLocaleString(locale,{maximumFractionDigits:1})+' kB':(bytes/1e6).toLocaleString(locale,{maximumFractionDigits:2})+' MB';
 const duration=s=>[Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
 function clean(){
   result.querySelector('audio,video')?.pause();result.replaceChildren();result.hidden=true;
   if(url)URL.revokeObjectURL(url);
   url='';error.textContent=status.textContent='';
 }
 function settings(){
   if(!source?.video)return {};
   const {width:w,height:h}=source,limit=+res.value;
   const scale=limit?Math.min(1,limit/Math.min(w,h)):1;
   const width=2*Math.floor(w*scale/2),height=2*Math.floor(h*scale/2);
   const factor={light:1.05,medium:2.4,high:4.8}[quality.value];
   const bitrate=Math.max(160000,Math.round(width*height*factor/1000)*1000);
   return {width,height,bitrate};
 }
 function refresh(){
   const busy=Boolean(job),music=kind==='mp3';
   const unavailable=source&&(music?!source.audio:!source.video);
   for(const b of choices){
     b.disabled=busy;b.setAttribute('aria-pressed',String(b.dataset.choice===kind));
   }
   for(const e of [file,res,quality,audioRate])e.disabled=busy;
   el('video-options').hidden=music;el('audio-options').hidden=!music;
   run.disabled=busy||!source||Boolean(unavailable);
   run.textContent=music?t('Criar MP3','Create MP3'):t('Converter vídeo','Convert video');
   reset.hidden=!(source||busy||error.textContent);
   reset.textContent=busy?t('Cancelar','Cancel'):t('Limpar','Clear');
   bar.hidden=!busy;
   if(unavailable){
     note.textContent=music?t('Esse vídeo não tem uma faixa de áudio. Escolha outro arquivo para criar um MP3.','No audio track was found. Choose another file for MP3.'):t('Esse arquivo só tem áudio. Selecione “Só áudio” ou abra um vídeo.','This file only has sound. Select Audio only or choose a video.');
     return;
   }
   if(music)note.textContent=t('Para fala, experimente 96 kbps. Para música, 192 kbps.','Try 96 kbps for speech or 192 kbps for music.');
   else if(source){
     const {width,height}=settings();
     note.textContent=t('Cópia em ','Copy at ')+width+' × '+height+' px · '+(source.audio?t('com som','with sound'):t('vídeo sem som','silent video'))+'. '+t('A resolução não aumenta.','Resolution is never increased.');
   }else note.textContent=t('A cópia será MP4 ou WebM, conforme o navegador. Até 500 MB de entrada.','The copy will be MP4 or WebM depending on your browser. Up to 500 MB input.');
 }
 function clear(){
   ++seq;
   if(job?.conversion?.state==='executing')job.conversion.cancel().catch(()=>{});
   if(source)source.input.dispose();
   job=source=null;file.value='';bar.value=0;info.textContent='';clean();refresh();
 }
 reset.onclick=clear;
 for(const b of choices)b.onclick=()=>{kind=b.dataset.choice;clean();refresh()};
 res.onchange=quality.onchange=audioRate.onchange=()=>{clean();refresh()};
 file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   clear();const id=seq;
   if(!f.size||f.size>500e6){error.textContent=t('Escolha um arquivo de até 500 MB.','Choose a file up to 500 MB.');refresh();return}
   const work=job={};bar.removeAttribute('value');refresh();
   status.textContent=t('Abrindo no seu aparelho…','Opening on this device…');
   let input;
   try{
     const m=await import('./lib/mediabunny.mjs');
     if(seq!==id)return;
     input=new m.Input({source:new m.BlobSource(f),formats:m.ALL_FORMATS});
     const video=await input.getPrimaryVideoTrack(),audio=await input.getPrimaryAudioTrack();
     if(!video&&!audio)throw Error();
     const width=video?await video.getDisplayWidth():0,height=video?await video.getDisplayHeight():0;
     const seconds=await input.getDurationFromMetadata().catch(()=>null);
     if(seq!==id)return;
     source={m,input,f,video,audio,width,height,seconds};
     if(!video)kind='mp3';
     info.textContent=[f.name,size(f.size),video?width+' × '+height+' px':'',seconds&&Number.isFinite(seconds)?duration(seconds):''].filter(Boolean).join(' · ');
     status.textContent='';
   }catch{
     if(seq===id){status.textContent='';error.textContent=t('Não consegui abrir o arquivo. Use um vídeo ou áudio compatível, sem proteção.','Cannot open this file. Choose a supported, unprotected video or audio file.')}
   }finally{
     if(input!==source?.input)input?.dispose();
     if(work===job){job=null;refresh()}
   }
 };
 async function audioConfig(m){
   if(!mp3Ready){
     if(!await m.canEncodeAudio('mp3')){
       const {registerMp3Encoder}=await import('./lib/mp3.mjs');registerMp3Encoder();
     }
     mp3Ready=true;
   }
   return {format:new m.Mp3OutputFormat(),video:{discard:true},
     audio:{codec:'mp3',bitrate:+audioRate.value*1000,sampleRate:44100,numberOfChannels:2,forceTranscode:true},type:'audio/mpeg',ext:'mp3'};
 }
 async function videoConfig(m,src){
   const {width,height,bitrate}=settings();
   const options={width,height,bitrate};
   if(width<2||height<2||width*height>8294400||Math.max(width,height)>7680)return null;
   const existing=await src.audio?.getCodec();
   const aac=!src.audio||existing==='aac'||await m.canEncodeAudio('aac',{bitrate:160000,sampleRate:48000,numberOfChannels:2});
   const mp4=aac&&await m.canEncodeVideo('avc',options);
   const audioCodec=mp4?'aac':'opus';
   const codec=mp4?'avc':await m.canEncodeVideo('vp9',options)?'vp9':await m.canEncodeVideo('vp8',options)?'vp8':null;
   if(!codec)return null;
   return {format:mp4?new m.Mp4OutputFormat({fastStart:false}):new m.WebMOutputFormat(),
     video:{...options,codec,fit:'contain',forceTranscode:true,allowRotationMetadata:false},
     audio:!src.audio?{discard:true}:existing===audioCodec?{codec:audioCodec}:{codec:audioCodec,bitrate:160000,numberOfChannels:2,sampleRate:48000},
     type:mp4?'video/mp4':'video/webm',ext:mp4?'mp4':'webm'};
 }
 function offer(blob,ext,src){
   const less=blob.size<src.f.size;
   url=URL.createObjectURL(blob);
   const preview=document.createElement(kind==='mp3'?'audio':'video');
   preview.controls=true;preview.playsInline=true;preview.preload='metadata';preview.src=url;
   const download=node('a','primary',t('Baixar ','Download ')+ext.toUpperCase());
   download.download=(src.f.name.replace(/\.[^.]*$/,'')||'minuto')+'-minuto.'+ext;
   download.href=url;
   const summary=node('p','',size(src.f.size)+' → '+size(blob.size));
   result.append(summary,preview,download);
   if(!less)result.append(node('p','hint',t('A cópia ficou maior. Tente uma qualidade menor.','This copy is larger. Try a lower quality.')));
   result.hidden=false;
   document.dispatchEvent(new CustomEvent('sm:arquivo-pronto',{detail:ext}));
   download.focus({preventScroll:true});result.scrollIntoView({block:'nearest'});
 }
 run.onclick=async()=>{
   if(!source||job||run.disabled)return;
   const src=source,{m,input}=src,work=job={},music=kind==='mp3';
   clean();bar.value=0;refresh();
   status.textContent=t('Preparando a conversão…','Preparing conversion…');
   let message=t('Seu navegador não conseguiu converter esse formato. Tente outro arquivo ou um navegador atualizado.','Your browser could not convert this format. Try another file or an up-to-date browser.');
   try{
     const config=music?await audioConfig(m):await videoConfig(m,src);
     if(job!==work)return;
     if(!config){message=t('Escolha uma resolução menor ou um navegador com suporte à gravação de vídeo.','Try a smaller size or a browser with video encoding support.');throw Error()}
     const {format,type,ext,video,audio}=config;
     const target=new m.BufferTarget();
     target.on('write',({end})=>{
       if(end>maxOut){
         message=t('A cópia passa de 250 MB. Reduza a qualidade ou a resolução.','Output exceeds 250 MB. Lower the quality or resolution.');
         throw RangeError();
       }
     });
     const output=new m.Output({target,format});
     const conversion=await m.Conversion.init({input,output,tracks:'primary',video,audio,tags:{},showWarnings:false});
     if(job!==work)return;
     work.conversion=conversion;
     // Never offer silent video if a selected audio track could not be converted.
     if(!conversion.isValid||(!music&&!conversion.utilizedTracks.includes(src.video))||
        (src.audio&&!conversion.utilizedTracks.includes(src.audio)))throw Error();
     conversion.onProgress=progress=>{
       if(job!==work)return;
       bar.value=Math.min(1,Math.max(0,progress||0));
       status.textContent=ext.toUpperCase()+' · '+Math.floor(bar.value*100)+'% · '+t('Deixe a página aberta.','Keep this page open.');
     };
     await conversion.execute();
     if(job!==work)return;
     if(!target.buffer?.byteLength||target.buffer.byteLength>maxOut)throw Error();
     offer(new Blob([target.buffer],{type}),ext,src);
     status.textContent=t('Pronto! Confira a cópia antes de salvar.','Ready! Check your copy before saving.');
   }catch{
     if(job===work){error.textContent=message;status.textContent=''}
   }finally{if(job===work){job=null;refresh()}}
 };
 window.addEventListener('pagehide',clear);refresh();
})();
