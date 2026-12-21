'use strict';
startStudio(({view,photo,drag,task,fail,offer,encode,invalidate,canvas,status,refresh})=>{
 const brush=el('brush'),undo=el('undo'),fill=el('fill'),edge=el('threshold'),size=el('size'),tol=el('tolerance'),paper=el('paper');
 let source,small,mask,network,baseline,previous,buffer=[],drawing=null;
 const ctx=()=>mask.getContext('2d',{willReadFrequently:true});
 function compose(target){
   const g=target.getContext('2d'),w=target.width,h=target.height;
   g.save();g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';
   g.drawImage(target===view?small:source,0,0,w,h);
   g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0,w,h);
   if(fill.value!=='none'){
     g.globalCompositeOperation='destination-over';g.fillStyle=fill.value==='white'?'white':paper.value;g.fillRect(0,0,w,h);
   }
   g.restore();
 }
 function preview(){
   refresh();undo.disabled=buffer.length===0;
   edge.parentElement.hidden=!baseline;
   paper.parentElement.hidden=fill.value!=='paint';
   size.parentElement.hidden=brush.value==='pick';tol.parentElement.hidden=brush.value!=='pick';
   compose(view);
 }
 function resetMask(){
   invalidate();buffer=[];baseline=null;edge.value=50;
   ctx().fillStyle='#fff';ctx().fillRect(0,0,mask.width,mask.height);preview();
 }
 function threshold(){
   if(!baseline)return;
   const alpha=baseline.getContext('2d'),pixels=alpha.createImageData(320,320),cut=+edge.value/100;
   const width=Math.min(.23,cut,1-cut);
   for(let i=0;i<network.length;i++){
     const z=Math.min(1,Math.max(0,(network[i]-cut+width)/(2*width)));
     pixels.data[4*i+3]=Math.round(255*z*z*(3-2*z));
   }
   alpha.putImageData(pixels,0,0);
   const g=ctx();g.clearRect(0,0,mask.width,mask.height);
   g.imageSmoothingQuality='high';g.drawImage(baseline,0,0,mask.width,mask.height);
   // Keep manual retouches independent of the model's cutoff.
   for(const action of buffer)apply(action);
   preview();
 }
 el('auto').onclick=()=>task(async()=>{
   if(!network){
     status(t('Preparando o recorte automático neste aparelho…','Preparing the automatic cutout on your device…'));
     const local=new Worker('/util/recorte-worker.js');
     try{
       const sample=canvas(320,320),g=sample.getContext('2d');
       g.fillStyle='#fff';g.fillRect(0,0,320,320);g.drawImage(small,0,0,320,320);
       const data=g.getImageData(0,0,320,320).data;
       network=await new Promise((resolve,reject)=>{
         const timer=setTimeout(()=>reject(Error()),120000);
         local.onmessage=e=>{clearTimeout(timer);e.data?resolve(e.data):reject(Error())};
         local.onerror=()=>{clearTimeout(timer);reject(Error())};
         local.postMessage(data,[data.buffer]);
       });
     }catch{
       fail('O modo automático não conseguiu recortar. Tente Apagar cor vizinha ou o pincel.','Auto cutout failed. Try Remove adjacent color or the brush.');
     }finally{local.terminate()}
   }
   buffer=[];edge.value=50;baseline=canvas(320,320);threshold();
 });
 function flood([x,y],tolerance){
   const w=mask.width,h=mask.height,start=Math.min(w-1,Math.floor(x*w))+w*Math.min(h-1,Math.floor(y*h));
   const rgb=small.getContext('2d').getImageData(0,0,w,h).data;
   const pixels=ctx().getImageData(0,0,w,h),queue=new Uint32Array(w*h),visited=new Uint8Array(w*h);
   const index=4*start,max=3*(tolerance*2.55)**2;
   let end=0;
   function add(n){
     if(visited[n])return;
     visited[n]=1;const i=n*4;
     if((rgb[i]-rgb[index])**2+(rgb[i+1]-rgb[index+1])**2+(rgb[i+2]-rgb[index+2])**2<=max)queue[end++]=n;
   }
   add(start);
   for(let i=0;i<end;i++){
     const n=queue[i];pixels.data[4*n+3]=0;
     if(n%w)add(n-1);if(n%w<w-1)add(n+1);if(n>=w)add(n-w);if(n<w*(h-1))add(n+w);
   }
   ctx().putImageData(pixels,0,0);
 }
 function line(action,a,b){
   const w=mask.width,h=mask.height,g=ctx();g.save();
   g.globalCompositeOperation=action.kind==='erase'?'destination-out':'source-over';
   g.strokeStyle='white';g.lineCap='round';g.lineWidth=action.width*Math.min(w,h)/100;
   g.beginPath();g.moveTo(a[0]*w,a[1]*h);g.lineTo(b[0]*w+.01,b[1]*h);g.stroke();g.restore();
 }
 function apply(action){
   if(action.kind==='pick'){flood(action.path[0],action.limit);return}
   action.path.forEach((point,i)=>line(action,action.path[i-1]||point,point));
 }
 function replay(){
   if(baseline){threshold();return}
   const g=ctx();g.fillStyle='white';g.fillRect(0,0,mask.width,mask.height);
   buffer.forEach(apply);preview();
 }
 drag(view,point=>{
   const action={kind:brush.value,width:+size.value,limit:+tol.value,path:[point]};
   buffer.push(action);apply(action);preview();
   if(action.kind==='pick')return false;
   drawing=action;previous=point;
 },point=>{
   if(!drawing)return;
   drawing.path.push(point);line(drawing,previous,point);previous=point;compose(view);
 },()=>{drawing=null});
 undo.onclick=()=>{invalidate();buffer.pop();replay()};
 brush.onchange=fill.onchange=paper.oninput=preview;
 edge.onchange=threshold;
 el('original').onclick=resetMask;
 return {
   reset(){source?.close();source=baseline=network=mask=small=drawing=null;buffer=[]},
   async open(file){
     source=await photo(file);
     if(source.width*source.height>32000000||Math.max(source.width,source.height)>16000)fail('Use fotos de até 32 megapixels e 16 mil pixels por lado.','Use photos of up to 32 megapixels and 16,000 pixels per side.');
     const scale=Math.min(1,1800/Math.max(source.width,source.height)),w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale));
     mask=canvas(w,h);small=canvas(w,h);small.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0,w,h);
     view.width=w;view.height=h;fill.value='none';brush.value='erase';
     el('dimensions').textContent=source.width+' × '+source.height+' px · '+t('Xadrez = transparente','Checkerboard = transparent');
     resetMask();
   },
   async save(){
     const out=canvas(source.width,source.height);
     try{compose(out);offer(await encode(out),'png')}finally{out.width=out.height=1}
   }
 };
});
