'use strict';
startStudio(({view,task,pdf,render,canvas,encode,offer,localScript,drag,invalidate,fail,problem,status})=>{
 const editing=page==='editar',undo=el('undo');
 let doc,file,cursor=0,order=[],history=[],observer,strokes=[],pending=null,version=0;
 const none=()=>{undo.disabled=!(editing?strokes.length:history.length)};
 const selected=()=>order[cursor];
 // Thumbnails are rendered on demand so a long document doesn't open hundreds of canvases at once.
 function grid(){
   const sheets=el('sheets'),token=++version;
   observer?.disconnect();
   const buttons=order.map(({n,angle},i)=>{
     const b=node('button','',''),thumb=canvas(90,115);
     b.type='button';b.append(thumb,node('span','',String(n)+(angle?' · '+angle+'°':'')));
     b.setAttribute('aria-label',t('Página ','Page ')+n);
     b.setAttribute('aria-pressed',String(i===cursor));
     b.onclick=()=>{invalidate();cursor=i;selectPage();b.focus({preventScroll:true})};
     return b;
   });
   function selectPage(){
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===cursor)));
     el('position').value=cursor+1;el('position').max=order.length;
     el('earlier').disabled=cursor===0;el('later').disabled=cursor===order.length-1;
     el('remove').disabled=order.length===1;none();
     el('selection').textContent=t('Página original ','Original page ')+selected().n+t(' · Posição ',' · Position ')+(cursor+1)+' / '+order.length;
   }
   let queue=Promise.resolve();
   observer=new IntersectionObserver(entries=>{
     for(const e of entries)if(e.isIntersecting&&token===version){
       observer.unobserve(e.target);
       const {n,angle}=order[buttons.indexOf(e.target)];
       queue=queue.then(async()=>{
         if(token===version)await render(doc,n,240,e.target.firstChild,angle);
       }).catch(()=>{if(token===version)problem(t('Uma prévia não abriu. Confira a cópia.','A preview failed. Check the saved copy.'))});
     }
   },{root:sheets,rootMargin:'160px'});
   sheets.replaceChildren(...buttons);buttons.forEach(b=>observer.observe(b));selectPage();
   requestAnimationFrame(()=>{
     if(token!==version)return;
     const r=buttons[cursor].getBoundingClientRect(),box=sheets.getBoundingClientRect();
     if(r.bottom>box.bottom||r.top<box.top)sheets.scrollTop+=r.top-box.top;
   });
 }
 function change(fn){
   invalidate();history.push({order:order.map(p=>({...p})),cursor});
   if(history.length>80)history.shift();
   fn();grid();
 }
 function move(pos){
   if(!Number.isInteger(pos)||pos<0||pos>=order.length){
     problem(t('Escolha uma posição entre 1 e ','Pick a position from 1 to ')+order.length+'.');return;
   }
   if(pos!==cursor)change(()=>{order.splice(pos,0,order.splice(cursor,1)[0]);cursor=pos});
 }
 const marks=el('marks'),pen=el('pen'),words=el('words'),ink=el('ink'),weight=el('weight');
 function paint(target,n){
   const ctx=target.getContext('2d'),w=target.width,h=target.height;
   ctx.clearRect(0,0,w,h);
   for(const item of pending?[...strokes,pending]:strokes){
     const {kind,color,size,coords,text}=item;
     if(item.n!==n&&kind!=='watermark')continue;
     const unit=Math.min(w,h)*size;
     ctx.save();ctx.strokeStyle=ctx.fillStyle=color;
     if(kind==='watermark'||kind==='text'){
       if(kind==='watermark'){
         ctx.translate(w/2,h/2);ctx.rotate(-Math.atan2(h,w)*.7);ctx.globalAlpha=.24;ctx.textAlign='center';
         ctx.font='bold '+unit*.092+'px sans-serif';ctx.fillText(text,0,0,w*.91);
       }else{
         const font=unit*.025;ctx.font=font+'px sans-serif';
         const x=Math.max(0,Math.min(coords[0][0]*w,w-ctx.measureText(text).width-2));
         ctx.fillText(text,x,Math.max(font,Math.min(coords[0][1]*h,h-.24*font)),w-2);
       }
     }else{
       ctx.globalAlpha=kind==='highlight'?.37:1;
       ctx.lineWidth=Math.max(1,unit*(kind==='highlight'?.031:.0036));
       ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();
       for(const [x,y] of coords)ctx.lineTo(x*w,y*h);
       if(coords.length===1)ctx.lineTo(coords[0][0]*w+.1,coords[0][1]*h);
       ctx.stroke();
     }
     ctx.restore();
   }
 }
 function redraw(){paint(marks,cursor+1);none()}
 async function turn(index){
   await render(doc,index+1,1700,view);
   cursor=index;marks.width=view.width;marks.height=view.height;
   el('folio').textContent=(cursor+1)+' / '+doc.numPages;
   el('prev').disabled=!cursor;el('next').disabled=cursor+1===doc.numPages;
   redraw();
 }
 if(editing){
   el('prev').onclick=()=>task(()=>turn(cursor-1));el('next').onclick=()=>task(()=>turn(cursor+1));
   pen.onchange=()=>{
     const text=['text','watermark'].includes(pen.value);
     words.parentElement.hidden=!text;
     ink.value=pen.value==='highlight'?'#ffc400':'#143766';
     el('how').textContent=pen.value==='watermark'?t('Digite e toque na página para marcar todas as folhas.','Type and tap the page to mark all sheets.'):
       text?t('Digite acima. Toque onde quer escrever e arraste para ajustar.','Type above. Tap to place your text and drag to adjust.'):
       t('Passe o dedo ou o mouse na folha.','Draw on the page with a finger or mouse.');
   };
   undo.onclick=()=>{
     const last=strokes.pop();invalidate();
     if(last&&last.kind!=='watermark'&&last.n!==cursor+1)task(()=>turn(last.n-1));
     else redraw();
   };
   drag(marks,point=>{
     const kind=pen.value,text=words.value.trim();
     if(['text','watermark'].includes(kind)&&!text){
       problem(t('Digite o texto primeiro.','Type the text first.'));words.focus();return false;
     }
     pending={n:cursor+1,kind,text,color:ink.value,size:+weight.value,coords:[point]};redraw();
   },point=>{
     if(!pending)return;
     if(['text','watermark'].includes(pending.kind))pending.coords[0]=point;
     else pending.coords.push(point);
     redraw();
   },()=>{if(pending)strokes.push(pending);pending=null;redraw()});
 }else{
   el('earlier').onclick=()=>move(cursor-1);el('later').onclick=()=>move(cursor+1);
   el('move').onclick=()=>move(el('position').valueAsNumber-1);
   el('remove').onclick=()=>change(()=>{order.splice(cursor,1);cursor=Math.min(cursor,order.length-1)});
   el('rotate').onclick=()=>change(()=>{selected().angle=(selected().angle+90)%360});
   undo.onclick=()=>{invalidate();const last=history.pop();if(last){order=last.order;cursor=last.cursor;grid()}};
   el('single').onclick=()=>task(()=>exportPDF(true));
 }
 async function exportPDF(one=false){
   if(!window.PDFLib)await localScript('pdf.js');
   const {PDFDocument,degrees}=window.PDFLib;
   const base=await PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});
   const out=editing?base:await PDFDocument.create();
   if(editing){
     if(!strokes.length)fail('Faça uma anotação antes de salvar.','Add a note first.');
     for(let n=1;n<=doc.numPages;n++){
       if(!strokes.some(s=>s.n===n||s.kind==='watermark'))continue;
       status(t('Salvando página ','Saving page ')+n+' / '+doc.numPages);
       const sheet=await doc.getPage(n),v=sheet.getViewport({scale:1});
       const scale=1700/Math.max(v.width,v.height);
       const overlay=canvas(Math.max(1,Math.round(v.width*scale)),Math.max(1,Math.round(v.height*scale)));
       paint(overlay,n);
       const data=await encode(overlay);overlay.width=overlay.height=1;
       const img=await out.embedPng(await data.arrayBuffer());
       // Match the visible crop box even for a rotated scan; leave the original text intact.
       const [x,y]=v.convertToPdfPoint(0,v.height);
       out.getPage(n-1).drawImage(img,{x,y,width:v.width/(v.userUnit||1),height:v.height/(v.userUnit||1),rotate:degrees(v.rotation)});
       await img.embed();
     }
   }else{
     const list=one?[selected()]:order;
     const pages=await out.copyPages(base,list.map(p=>p.n-1));
     pages.forEach((sheet,i)=>{
       sheet.setRotation(degrees((sheet.getRotation().angle+list[i].angle)%360));out.addPage(sheet);
     });
   }
   offer(new Blob([await out.save()],{type:'application/pdf'}),'pdf');
 }
 return {
   reset(){
     observer?.disconnect();version++;doc=file=null;cursor=0;order=[];history=[];strokes=[];pending=null;
     if(editing){marks.width=marks.height=1;words.value='';pen.value='text';pen.onchange()}
     else el('sheets').replaceChildren();
   },
   async open(source){
     file=source;doc=await pdf(file,editing?100:300);
     if(editing)await turn(0);
     else{order=Array.from({length:doc.numPages},(_,i)=>({n:i+1,angle:0}));grid()}
   },
   save:()=>exportPDF()
 };
});
