'use strict';
(()=>{
 const file=el('picture'),panel=el('photo-editor'),preview=el('image-preview'),issue=el('photo-error');
 const w=el('width-px'),h=el('height-px'),lock=el('ratio'),quality=el('photo-quality'),type=el('photo-type');
 const save=el('make-photo'),result=el('photo-result');
 let img=null,turn=0,source=null,request=0,url='';
 const bytes=n=>(n<1e6?(n/1000).toLocaleString(locale,{maximumFractionDigits:1})+' kB':(n/1e6).toLocaleString(locale,{maximumFractionDigits:2})+' MB');
 const original=()=>turn%2?[img.height,img.width]:[img.width,img.height];
 const scaled=value=>Math.max(1,Math.round(value));
 function invalidate(){
   if(url)URL.revokeObjectURL(url);url='';result.hidden=true;result.replaceChildren();issue.textContent='';request++;
 }
 function clear(){
   invalidate();img?.close();img=source=null;turn=0;
   file.value='';preview.width=preview.height=1;panel.hidden=true;save.disabled=false;
 }
 function paint(canvas,width,height){
   canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d');
   if(type.value==='JPG'){ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height)}
   ctx.translate(width/2,height/2);ctx.rotate(turn*Math.PI/2);
   const dx=turn%2?height:width,dy=turn%2?width:height;
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,-dx/2,-dy/2,dx,dy);
 }
 function show(){
   if(!img)return;
   invalidate();
   const x=w.valueAsNumber,y=h.valueAsNumber;
   save.disabled=!(Number.isInteger(x)&&Number.isInteger(y)&&x>=1&&y>=1&&Math.max(x,y)<=16000&&x*y<=32000000);
   if(save.disabled){issue.textContent=t('Use medidas inteiras positivas, até 16 mil por lado e 32 milhões de pixels no total.','Use positive whole sizes up to 16,000 per side and 32 million pixels in total.');return}
   const factor=Math.min(1,820/x,520/y);
   paint(preview,scaled(x*factor),scaled(y*factor));
   el('quality-line').hidden=type.value==='PNG';el('percent').textContent=quality.value+'%';
   el('photo-note').textContent=type.value==='JPG'?t('No JPG, as áreas transparentes ficam brancas.','JPG fills transparent areas with white.'):t('Áreas transparentes são preservadas.','Transparent areas are kept.');
 }
 file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   clear();const token=request;
   try{
     if(!f.size||f.size>100e6){issue.textContent=t('Escolha uma foto de até 100 MB.','Choose a photo up to 100 MB.');return}
     const head=new Uint8Array(await f.slice(0,12).arrayBuffer()),tag=String.fromCharCode(...head);
     const jpg=head[0]===255&&head[1]===216&&head[2]===255,png=tag.startsWith('\x89PNG\r\n\x1a\n');
     if(!jpg&&!png&&!(tag.startsWith('RIFF')&&tag.slice(8)==='WEBP'))throw Error();
     const bitmap=await createImageBitmap(f);
     if(token!==request){bitmap.close();return}
     if(bitmap.width*bitmap.height>32000000||Math.max(bitmap.width,bitmap.height)>16000){
        bitmap.close();issue.textContent=t('Escolha até 32 megapixels e 16 mil pixels por lado.','Choose up to 32 megapixels and 16,000 pixels per side.');return
     }
     img=bitmap;source=f;lock.checked=true;quality.value=85;type.value=jpg?'JPG':png?'PNG':'WebP';
     w.value=img.width;h.value=img.height;
     el('original').textContent=t('Original ','Original ')+img.width+' × '+img.height+' px · '+bytes(f.size);
     panel.hidden=false;show();
   }catch{if(token===request)issue.textContent=t('Não consegui abrir essa foto. Use JPG, PNG ou WebP.','Could not open this photo. Use JPG, PNG or WebP.')}
 };
 for(const b of document.querySelectorAll('[data-scale]'))b.onclick=()=>{
   const [x,y]=original();w.value=scaled(x*+b.dataset.scale);h.value=scaled(y*+b.dataset.scale);show()
 };
 el('rotate').onclick=()=>{turn=(turn+1)%4;[w.value,h.value]=[h.value,w.value];show()};
 w.oninput=()=>{if(lock.checked&&+w.value>0){const [x,y]=original();h.value=scaled(+w.value*y/x)}show()};
 h.oninput=()=>{if(lock.checked&&+h.value>0){const [x,y]=original();w.value=scaled(+h.value*x/y)}show()};
 lock.onchange=()=>w.oninput();type.onchange=quality.oninput=show;
 el('clear-photo').onclick=clear;
 save.onclick=async()=>{
   if(save.disabled||!img)return;
   invalidate();save.disabled=true;const token=request,canvas=document.createElement('canvas');
   const ext=type.value.toLowerCase(),mime='image/'+(ext==='jpg'?'jpeg':ext);
   try{
     paint(canvas,+w.value,+h.value);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,+quality.value/100));
     if(token!==request)return;
     if(!blob||blob.type!==mime)throw Error();
     const link=node('a','primary',t('Baixar ','Download ')+type.value);
     url=URL.createObjectURL(blob);link.href=url;link.download=source.name.replace(/\.[^.]+$/,'')+'-'+w.value+'x'+h.value+'.'+ext;
     const note=node('p','',w.value+' × '+h.value+' px · '+bytes(source.size)+' → '+bytes(blob.size));
     result.append(note,link);result.hidden=false;link.focus();
     document.dispatchEvent(new CustomEvent('sm:arquivo-pronto',{detail:ext}));
   }catch{if(token===request)issue.textContent=t('Tente uma medida menor ou outro formato.','Try a smaller size or another format.')}
   finally{canvas.width=canvas.height=1;if(token===request)save.disabled=false}
 };
 window.addEventListener('pagehide',clear);
})();
