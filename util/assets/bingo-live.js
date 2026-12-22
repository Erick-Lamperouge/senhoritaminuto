'use strict';
// Optional, one-way broadcast. Card layout, seed, names and marks stay off the wire.
const BingoLive=(()=>{
 const token=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
 const endpoint=document.querySelector('#bg-online')?.dataset.service;
 const enabled=endpoint==='https://senhorita-minuto-bingo.vercel.app/api/room';
 const $=id=>el('bg-'+id);
 const storeKey='mu-bingo-live';
 const sleep=ms=>new Promise(done=>setTimeout(done,ms));
 function split(hash){
   const parts=hash.split('~');
   return parts.length===2&&token(parts[1])?{hash:parts[0],view:parts[1]}:{hash,view:null};
 }
 function connect(payload,signal){
   return fetch(endpoint,{method:'POST',signal,mode:'cors',cache:'no-store',redirect:'error',credentials:'omit',
     referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain'},body:JSON.stringify(payload)});
 }
 function mount({invite,session,update,qr}){
   let host=null,sending=false,request=0,seq=0,stream=null,retryTimer;
   const view=invite?.view;
   function status(message,failed=false){
     $('signal').hidden=false;$('status').textContent=message;
     $('signal').classList.toggle('bg-disconnected',failed);
     $('retry').hidden=!failed;
     $('live-note').textContent=message;
     $('live-note').classList.toggle('bg-disconnected',failed);
   }
   function persist(){
     try{if(host)sessionStorage.setItem(storeKey,JSON.stringify(host));else sessionStorage.removeItem(storeKey)}catch{}
   }
   async function post(room,calls,closed=false){
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
     try{
       const res=await connect({owner:room.owner,state:{round:room.round,calls,closed}},controller.signal);
       if(!res.ok)throw Error();
       const {id}=await res.json();
       if(!token(id))throw Error();
       return id;
     }finally{clearTimeout(timer)}
   }
   function buttons(){
     $('online').hidden=!enabled||!!invite;
     $('live-stop').hidden=!host;
     $('live-start').hidden=!!host;
     $('tip-local').hidden=!!host?.id;
     $('tip-live').hidden=!host?.id;
     $('link').hidden=$('copy').hidden=$('qr').hidden=!!host&&!host.id;
     $('title-sharing').textContent=host?t('Sala ao vivo','Live room'):t('Convidar para o bingo','Invite to bingo');
   }
   function stop(){
     const room=host;
     clearTimeout(retryTimer);
     host=null;persist();
     $('signal').hidden=true;$('live-note').textContent='';
     buttons();
     if(room)post(room,[],true).catch(()=>{});
     if($('sharing').open)qr();
   }
   async function flush(){
     if(!host||sending)return;
     sending=true;
     const current=host,order=request;
     let retry=false;
     try{
       const id=await post(current,session().calls);
       if(current!==host)return;
       const first=!current.id;
       current.id=id;persist();buttons();
       if(first&&$('sharing').open)qr();
       status(t('Ao vivo · sorteio sincronizado','Live · draw synced'));
     }catch{
       if(current===host){
         status(t('Sem sincronização. O sorteio local continua.','Not synced. You can still call numbers locally.'),true);
         retry=true;
       }
     }finally{
       sending=false;
       if(host&&request!==order)flush();
       else if(retry&&host)retryTimer=setTimeout(send,12000);
     }
   }
   function send(reset=false){
     if(!host)return;
     clearTimeout(retryTimer);
     if(reset){
       host.round=Math.max(Date.now(),host.round+1);
       persist();
     }
     request++;status(t('Sincronizando…','Syncing…'));flush();
   }
   function start(){
     if(!enabled||invite)return;
     host={owner:BingoModel.seed(),seed:session().seed,round:Date.now()};
     persist();buttons();send();
   }
   function endStream(){
     seq++;stream?.abort();stream=null;
   }
   async function watch(){
     if(!view||!enabled)return;
     endStream();
     const current=seq;
     let backoff=1000;
     while(seq===current&&!document.hidden){
       const ac=stream=new AbortController();
       let timer;
       const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>ac.abort(),26000)};
       try{
         arm();
         const res=await connect({view},ac.signal);
         if(!res.ok||!res.body)throw Error();
         const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();
         let buffer='';
         while(seq===current){
           const {value,done}=await reader.read();
           if(done)break;
           arm();
           buffer+=value;
           let pos;
           while((pos=buffer.indexOf('\n'))!==-1){
             const state=JSON.parse(buffer.slice(0,pos));
             buffer=buffer.slice(pos+1);
             if(seq!==current)return;
             if(state.closed){
               status(t('Sala encerrada. Continue marcando à mão.','Room closed. You can keep marking manually.'));
               return;
             }
             if(!Number.isSafeInteger(state.round)||state.round<1||!Array.isArray(state.calls)||
               state.calls.length>session().max||new Set(state.calls).size!==state.calls.length||
               !state.calls.every(n=>Number.isInteger(n)&&n>=1&&n<=session().max))throw Error();
             update(state);
             status(t('Ao vivo · conectado','Live · connected'));
             backoff=1000;
           }
           if(buffer.length>2500)throw Error();
         }
       }catch{
         if(current===seq){
           status(t('Conexão pausada. Tentando de novo…','Connection paused. Reconnecting…'),true);
           backoff=Math.min(20000,2*backoff);
         }
       }finally{clearTimeout(timer);ac.abort()}
       await sleep(backoff);
     }
   }
   function init(){
     if(view){
       if(!enabled){
         status(t('Transmissão indisponível. Marque ao ouvir as chamadas.','Broadcast unavailable. Listen to the caller and mark manually.'));
         return;
       }
       $('guest-tip').textContent=t('Os números chegam aqui. Toque nas casas da sua cartela para marcar.','Numbers appear here. Tap your card to mark them.');
       $('feed').hidden=false;
       $('retry').onclick=watch;
       document.addEventListener('visibilitychange',()=>document.hidden?endStream():watch());
       window.addEventListener('online',watch);
       window.addEventListener('pagehide',endStream);
       window.addEventListener('pageshow',e=>{if(e.persisted)watch()});
       status(t('Conectando à sala…','Connecting to room…'));watch();
     }else if(!invite&&enabled){
       try{
         const s=JSON.parse(sessionStorage.getItem(storeKey));
         if(s?.seed===session().seed&&token(s.owner)&&Number.isSafeInteger(s.round)&&(!s.id||token(s.id)))host=s;
       }catch{}
       $('live-start').onclick=start;
       $('live-stop').onclick=stop;
       $('retry').onclick=()=>send();
       window.addEventListener('online',()=>send());
       window.addEventListener('pageshow',e=>{if(e.persisted)send()});
       buttons();
       if(host)send();
     }
   }
   return {init,send,stop,suffix:()=>host?.id?'~'+host.id:'',open:()=>!!host};
 }
 return {mount,split};
})();
