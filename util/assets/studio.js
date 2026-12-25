'use strict';
// One selected file at a time. Only local, fixed resources can be requested.
function startStudio(init){
 const select=el('local-file'),desk=el('studio'),ready=el('ready'),download=el('download'),view=el('view');
 const status=msg=>{el('status').textContent=msg},problem=msg=>{
   el('problem').textContent=msg;
   if(msg)el('problem').scrollIntoView({block:'nearest'});
 };
 const fail=(pt,eng)=>{throw Object.assign(Error(t(pt,eng)),{user:true})};
 const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const encode=(c,mime='image/png',q=.92)=>new Promise((resolve,reject)=>c.toBlob(blob=>{
   if(!blob||blob.type!==mime)return reject(Error('encoding'));
   resolve(blob);
 },mime,q));
 const localScript=src=>new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src='/util/lib/'+src;tag.onload=resolve;tag.onerror=reject;document.head.append(tag);
 });
 let uri='',source,loading,busy=false,closed=false;
 function invalidate(){
   if(uri)URL.revokeObjectURL(uri);
   uri='';ready.hidden=true;download.removeAttribute('href');status('');problem('');
 }
 function offer(blob,ext){
   invalidate();
   if(closed||!source)return;
   uri=URL.createObjectURL(blob);download.href=uri;
   download.download=source.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} _-]/gu,'-').slice(0,94)+'-minuto.'+ext;
   download.textContent=t('Baixar ','Download ')+ext.toUpperCase()+' · '+Math.ceil(blob.size/1000).toLocaleString(locale)+' kB';
   ready.hidden=false;
   document.dispatchEvent(new CustomEvent('sm:arquivo-pronto',{detail:ext}));
 }
 async function task(fn){
   if(busy||closed)return;
   busy=true;desk.inert=true;desk.setAttribute('aria-busy','true');select.disabled=true;
   invalidate();status(t('Preparando no seu aparelho…','Preparing on your device…'));
   try{
     await fn();status('');
   }catch(e){
     status('');
     problem(e.user?e.message:e.name==='PasswordException'?t('Este PDF pede uma senha. Escolha uma cópia sem senha.','Choose a copy without a password.'):
       t('Não consegui concluir. Confira o formato, tente um arquivo menor ou atualize o navegador.','Could not finish. Check the file format, try a smaller file or update your browser.'));
   }finally{
     desk.inert=false;desk.setAttribute('aria-busy','false');select.disabled=false;busy=false;
     if(!ready.hidden)download.focus();
   }
 }
 async function photo(file){
   const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer()),tag=String.fromCharCode(...bytes);
   if(!((bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||tag.startsWith('\x89PNG\r\n\x1a\n')||
        (tag.startsWith('RIFF')&&tag.endsWith('WEBP'))))fail('Use uma imagem JPG, PNG ou WebP.','Choose a JPG, PNG or WebP image.');
   return createImageBitmap(file);
 }
 async function pdf(file,limit){
   const lib=await import('./lib/pdf.min.mjs');
   lib.GlobalWorkerOptions.workerSrc='/util/lib/pdf.worker.min.mjs';
   loading=lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true,useWasm:false,
      enableXfa:false,maxImageSize:32000000,stopAtErrors:true});
   const doc=await loading.promise;
   if(doc.numPages>limit)fail('Use até '+limit+' páginas por arquivo.','Use up to '+limit+' pages per file.');
   return doc;
 }
 async function render(doc,n,side,target=canvas(1,1),rotation=0){
   const sheet=await doc.getPage(n);
   const angle=(sheet.rotate+rotation)%360,original=sheet.getViewport({scale:1,rotation:angle});
   const scale=side/Math.max(original.width,original.height);
   const viewport=sheet.getViewport({scale,rotation:angle});
   target.width=Math.max(1,Math.round(viewport.width));target.height=Math.max(1,Math.round(viewport.height));
   // Use a pixel-readable, opaque backing store. WebKit can otherwise tile and
   // invert the first page when PDF.js paints a large canvas before OCR.
   const pixels=target.getContext('2d',{willReadFrequently:true,alpha:false});
   await sheet.render({canvasContext:pixels,viewport}).promise;
   sheet.cleanup();return target;
 }
 function drag(target,begin,move,end){
   let pointer=null;
   function point(e){
     const r=target.getBoundingClientRect(),clamp=n=>Math.max(0,Math.min(1,n));
     return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)];
   }
   target.onpointerdown=e=>{
     if(pointer!==null||e.button!==0||desk.inert)return;
     invalidate();if(begin(point(e))===false)return;
     pointer=e.pointerId;target.setPointerCapture(pointer);
   };
   target.onpointermove=e=>{if(pointer===e.pointerId)move(point(e))};
   target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
     if(pointer===e.pointerId){pointer=null;end?.()}
   };
 }
 const refresh=()=>desk.querySelectorAll('input[type=range]').forEach(x=>el(x.id+'-value').textContent=x.value+'%');
 desk.addEventListener('input',()=>{invalidate();refresh()},true);
 const tool=init({view,task,fail,tick,photo,pdf,render,localScript,canvas,encode,offer,invalidate,problem,status,drag,refresh});
 function clear(){
   tool.reset();loading?.destroy().catch(()=>{});loading=null;source=null;
   if(view)view.width=view.height=1;
   select.value='';desk.hidden=true;el('picker').hidden=false;invalidate();
 }
 el('discard').onclick=()=>{clear();select.focus()};
 select.onchange=()=>{
   const file=select.files[0];if(!file)return;
   clear();source=file;
   task(async()=>{
     if(!file.size||file.size>100e6)fail('Use um arquivo de até 100 MB.','Choose a file up to 100 MB.');
     try{await tool.open(file)}catch(e){clear();throw e}
     if(closed){clear();return}
     el('filename').textContent=file.name;
     el('picker').hidden=true;desk.hidden=false;refresh();
   });
 };
 el('save').onclick=()=>task(tool.save);
 window.addEventListener('pagehide',()=>{closed=true;clear()});
 window.addEventListener('pageshow',()=>{closed=false});
}
