'use strict';
startStudio(({view,task,photo,fail,canvas,encode,offer,drag,refresh,invalidate})=>{
 let input,turn=0,mirror=false,crop,origin,frame=0;
 const edit=page==='editor',fmt=el('format'),quality=el('quality');
 const val=id=>+el(id).value/100;
 function measure(){
   const w=turn%2?input.height:input.width,h=turn%2?input.width:input.height;
   const ratio=edit&&+el('ratio').value||w/h,zoom=edit?val('zoom'):1;
   const width=Math.max(1,Math.round(Math.min(w,h*ratio)/zoom)),height=Math.max(1,Math.round(Math.min(h,w/ratio)/zoom));
   return {w,h,width,height,dx:w-width,dy:h-height};
 }
 function draw(c,scale){
   const {w,h,width,height,dx,dy}=crop;
   c.width=Math.max(1,Math.round(width*scale));c.height=Math.max(1,Math.round(height*scale));
   const ctx=c.getContext('2d');
   if(fmt.value==='jpeg'){ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)}
   ctx.imageSmoothingQuality='high';ctx.scale(c.width/width,c.height/height);
   ctx.translate(w/2-(edit?dx*val('panx'):0),h/2-(edit?dy*val('pany'):0));
   if(mirror)ctx.scale(-1,1);
   ctx.rotate(turn*Math.PI/2);
   ctx.drawImage(input,-input.width/2,-input.height/2);
   // Compute pixel values directly so Safari and Chrome use the same color math.
   if(!edit)return;
   const light=val('light'),contrast=val('contrast'),color=val('color');
   if(light===1&&contrast===1&&color===1)return;
   const step=Math.max(1,Math.floor(1e6/c.width));
   for(let y=0;y<c.height;y+=step){
     const part=ctx.getImageData(0,y,c.width,Math.min(step,c.height-y)),d=part.data;
     for(let i=0;i<d.length;i+=4){
       const gray=d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722;
       for(let j=i;j<i+3;j++)d[j]=((gray+(d[j]-gray)*color)*light-127.5)*contrast+127.5;
     }
     ctx.putImageData(part,0,y);
   }
 }
 function show(){
   invalidate();refresh();crop=measure();
   const {width,height}=crop;
   quality.parentElement.hidden=fmt.value==='png';
   el('dimensions').textContent=width+' × '+height+' px'+(edit?t(' · Arraste para enquadrar',' · Drag to frame'):'');
   draw(view,Math.min(1,1024/Math.max(width,height)));
 }
 function neutral(){
   turn=0;mirror=false;origin=null;
   if(edit){
     el('ratio').value='0';
     for(const id of ['light','color','contrast','zoom','panx','pany'])el(id).value=el(id).defaultValue;
   }
   show();
 }
 if(edit){
   el('spin').onclick=()=>{turn=(turn+(mirror?3:1))%4;el('panx').value=el('pany').value=50;show()};
   el('flip').onclick=()=>{mirror=!mirror;el('panx').value=100-+el('panx').value;show()};
   el('neutral').onclick=neutral;
   drag(view,([x,y])=>{origin={x,y,left:val('panx'),top:val('pany')}},([x,y])=>{
     if(!origin)return;
     if(crop.dx)el('panx').value=100*(origin.left-(x-origin.x)*crop.width/crop.dx);
     if(crop.dy)el('pany').value=100*(origin.top-(y-origin.y)*crop.height/crop.dy);
     show();
   },()=>{origin=null});
 }
 el('studio').addEventListener('input',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(show)});
 return {
   reset(){cancelAnimationFrame(frame);input?.close();input=origin=null},
   async open(file){
     if(edit)input=await photo(file);
     else{
       const {heicTo,isHeic}=await import('./lib/heic-to.min.js');
       if(!await isHeic(file))fail('Escolha uma foto HEIC ou HEIF.','Choose a HEIC or HEIF photo.');
       input=await heicTo({blob:file,type:'bitmap'});
     }
     if(input.width*input.height>50000000||Math.max(input.width,input.height)>16000)
       fail('Use uma foto de até 50 megapixels e 16 mil pixels por lado.','Use up to 50 megapixels and 16,000 pixels per side.');
     fmt.value=file.type==='image/png'?'png':'jpeg';quality.value=92;neutral();
   },
   async save(){
     cancelAnimationFrame(frame);crop=measure();
     const out=canvas(1,1);
     try{draw(out,1);offer(await encode(out,'image/'+fmt.value,val('quality')),fmt.value==='jpeg'?'jpg':'png')}
     finally{out.width=out.height=1}
   }
 };
});
