'use strict';
// All geometry is in millimetres. Preview, printing and PDF share the same artwork.
const BingoPrint=(()=>{
 const papers={A3:[297,420],A4:[210,297],A5:[148,210],letter:[215.9,279.4]};
 const layouts={1:[1,1],2:[1,2],4:[2,2],6:[2,3],8:[2,4],9:[3,3]};
 const clean=v=>v.normalize('NFC').trim().replace(/\s+/gu,' ');
 const validName=v=>!v||([...v].length<=20&&/^[\p{L}\p{M}\p{N}.’'-]+(?: [\p{L}\p{M}\p{N}.’'-]+)?$/u.test(v));
 const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 function plan(o,count){
   const {paper,landscape,layout,first,quantity,margin,gap}=o;
   if(!whole(first,1,count)||!whole(quantity,1,count-first+1))return {error:'range'};
   if(!whole(margin,0,30)||!whole(gap,0,15))return {error:'margin'};
   if(!Object.hasOwn(papers,paper))return {error:'size'};
   const [w,h]=landscape?[...papers[paper]].reverse():papers[paper];
   const areaW=w-2*margin,areaH=h-2*margin;
   let cols,rows,width,height;
   if(layout==='size'){
     width=o.width*10;height=o.height*10;
     if(!whole(width,50,420)||!whole(height,60,420))return {error:'size'};
     cols=Math.floor((areaW+gap)/(width+gap));
     rows=Math.floor((areaH+gap)/(height+gap));
   }else{
     if(!Object.hasOwn(layouts,layout))return {error:'size'};
     [cols,rows]=landscape?[...layouts[layout]].reverse():layouts[layout];
     width=(areaW-(cols-1)*gap)/cols;height=(areaH-(rows-1)*gap)/rows;
   }
   if(!cols||!rows||width<50||height<60)return {error:'fit'};
   const capacity=cols*rows;
   return {width,height,cols,rows,w,h,first,quantity,gap,capacity,sheets:Math.ceil(quantity/capacity),
     x:(w-cols*width-(cols-1)*gap)/2,y:(h-rows*height-(rows-1)*gap)/2};
 }
 function svg(name,attrs,parent){
   const e=document.createElementNS('http://www.w3.org/2000/svg',name);
   for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
   parent?.append(e);
   return e;
 }
 function illustration(parent,theme,x,y,side){
   const symbol=document.getElementById('fold-'+theme);
   const group=svg('g',{transform:'translate('+x+' '+y+') scale('+side/100+')'},parent);
   for(const part of symbol.children)group.append(part.cloneNode(true));
 }
 function ticket(parent,game,o,p,id,x,y){
   const {cards,c,theme,rule,colors}=game;
   const {width:w,height:h}=p,unit=Math.min(w,h*.88)/100;
   const card=svg('g',{transform:'translate('+x+' '+y+')'},parent);
   const minimal=o.style==='simple'||o.mono,retro=o.style==='retro',garden=o.style==='garden';
   const [main,accent,gold,pale]=o.mono?['#111','#222','#999','#fff']:colors;
   function rect(x,y,width,height,fill,r=0,stroke='none',sw=.3){
     return svg('rect',{x,y,width,height,fill,rx:r,stroke,'stroke-width':sw*unit},card);
   }
   function text(value,x,y,size,color,max,weight=700,family='Arial, sans-serif'){
     const chars=[...String(value)];
     const length=chars.reduce((len,ch)=>len+(/[ilI 1.·']/u.test(ch)?.36:/[WM]/.test(ch)?.95:.68),0);
     const font=Math.min(size,max/Math.max(1,length));
     const txt=svg('text',{x,y:y+font*.34,'font-size':font,'text-anchor':'middle','font-family':family,'font-weight':weight,fill:color},card);
     txt.textContent=value;
   }
   const m=3.6*unit,top=16*unit,footer=(o.credit?14:10)*unit;
   const heading=o.names[id-1]||o.caption||theme;
   if(o.trim){
     const outline=rect(.14,.14,w-.28,h-.28,'none',0,'#777',.24);
     outline.setAttribute('stroke-dasharray','1 1');
   }
   rect(unit,unit,w-2*unit,h-2*unit,minimal?'white':garden?pale:'#fffbef',retro?unit:4*unit,main,.55);
   if(!minimal){
     rect(m,m,w-m*2,top-m,main,retro?.3:2*unit);
     if(retro){
       for(let i=0;i<18;i++)svg('circle',{cx:m+(w-2*m)*(i+.5)/18,cy:top+unit,r:.46*unit,fill:accent},card);
     }else{
       for(const cx of [m+2*unit,w-m-2*unit])for(let i=0;i<3;i++){
         const y=m+unit*(2+3.8*i),d=1.05*unit;
         svg('path',{d:'M'+cx+' '+(y-d)+'l'+d+' '+d+' -'+d+' '+d+' -'+d+' -'+d+'Z',fill:i===1?'white':gold},card);
       }
     }
     illustration(card,c.theme,m+4*unit,m+unit,10.5*unit);
   }
   text(heading,w*.49,top*.61,6.25*unit,minimal?main:'#fff',w-36*unit);
   text('#'+String(id).padStart(2,'0'),w-12*unit,top*.61,4.45*unit,minimal?accent:gold,12*unit);
   const bands=BingoModel.columns(c);
   const startX=m+5*unit,dx=(w-startX-m)/5,begin=top+(bands?15:11)*unit;
   for(let i=0;i<5;i++){
     text('BINGO'[i],startX+dx*(i+.5),top+5.6*unit,8.3*unit,i%2?main:accent,dx*.9,700,retro?'Georgia, serif':'Arial, sans-serif');
     if(bands)text(bands[i].label,startX+dx*(i+.5),top+11.8*unit,3.5*unit,main,dx*.93);
   }
   const dy=(h-begin-footer)/c.rows;
   for(let i=0;i<c.rows;i++){
     text('ABCDE'[i],m+2*unit,begin+dy*(i+.5),4.7*unit,main,4.4*unit);
     for(let j=0;j<5;j++){
       const n=cards[id-1][i*5+j],x=startX+j*dx,y=begin+i*dy;
       const pad=retro?.04*unit:.63*unit;
       const fill=minimal?'#fff':n===null?gold:(i+j)%2&&garden?'#fffaec':'#fff';
       rect(x+pad,y+pad,dx-pad*2,dy-pad*2,fill,retro?0:garden?Math.min(dx,dy)/3:1.65*unit,main,.35);
       if(n!==null)text(n,x+dx/2,y+dy/2,Math.min(dx*.55,dy*.65),o.mono?'#111':'#192e2c',dx*.86);
       else if(o.mono)text('★',x+dx/2,y+dy/2,Math.min(dx,dy)*.65,main,dx*.78);
       else{
         const side=Math.min(dx,dy)*.82;
         illustration(card,c.theme,x+(dx-side)/2,y+(dy-side)/2,side);
       }
     }
   }
   text([rule,BingoModel.range(c),c.seed.slice(0,6).toUpperCase()].join('  ·  '),w/2,h-footer+4*unit,3.9*unit,main,w-m*2);
   if(o.credit)text('senhoritaminuto.com.br/util/bingo',w/2,h-5*unit,3.5*unit,main,w-m*2,400);
 }
 function sheet(game,o,p,index){
   const root=svg('svg',{viewBox:'0 0 '+p.w+' '+p.h,width:p.w+'mm',height:p.h+'mm','aria-hidden':'true'});
   svg('rect',{width:p.w,height:p.h,fill:'white'},root);
   const offset=index*p.capacity;
   for(let i=0;i<Math.min(p.capacity,p.quantity-offset);i++){
     ticket(root,game,o,p,p.first+offset+i,p.x+i%p.cols*(p.width+p.gap),p.y+Math.floor(i/p.cols)*(p.height+p.gap));
   }
   return root;
 }
 async function pdfLib(){
   if(!globalThis.PDFLib)await new Promise((resolve,reject)=>{
     const s=document.createElement('script');
     s.src='/util/lib/pdf.js';s.onload=resolve;s.onerror=reject;
     document.head.append(s);
   });
   return globalThis.PDFLib;
 }
 async function download(game,o,p,progress,cancelled){
   const {PDFDocument}=await pdfLib(),pdf=await PDFDocument.create();
   const factor=72/25.4,ptW=p.w*factor,ptH=p.h*factor;
   // Render one sheet at a time, bounding mobile memory even for a large batch.
   const pixels=Math.min(7.5,2450/Math.max(p.w,p.h));
   const canvas=document.createElement('canvas');
   canvas.width=Math.round(p.w*pixels);canvas.height=Math.round(p.h*pixels);
   const ctx=canvas.getContext('2d',{alpha:false});
   for(let i=0;i<p.sheets;i++){
     if(cancelled())return;
     progress(i+1);
     const surface=sheet(game,o,p,i);
     surface.setAttribute('width',canvas.width);surface.setAttribute('height',canvas.height);
     const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(surface)],{type:'image/svg+xml'}));
     try{
       const image=new Image();
       image.src=url;
       await image.decode();
       ctx.drawImage(image,0,0,canvas.width,canvas.height);
       const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
       const embedded=await pdf.embedJpg(await jpg.arrayBuffer());
       pdf.addPage([ptW,ptH]).drawImage(embedded,{x:0,y:0,width:ptW,height:ptH});
     }finally{URL.revokeObjectURL(url)}
   }
   canvas.width=canvas.height=0;
   const bytes=await pdf.save();
   if(cancelled())return;
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
   a.download='bingo-'+game.c.theme+'-'+p.first+'-'+(p.first+p.quantity-1)+'.pdf';
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 }
 function mount(game,rename){
   const $=id=>el('bg-'+id),dialog=$('printing');
   const ids=['first','quantity','paper','orient','layout','width','height','margin','gap','caption','names','style','mono','trim','credit'];
   let options,geometry,index=0,seed='',busy=false,abort=false;
   const number=id=>$(id).valueAsNumber;
   const input=id=>$(id).type==='checkbox'?$(id).checked:$(id).value;
   const pageRule=document.createElement('style');
   document.head.append(pageRule);
   function refresh(){
     const g=game(),count=g.c.count;
     const o={...Object.fromEntries(ids.map(id=>[id,input(id)])),landscape:input('orient')==='landscape'};
     const prefs={...o};
     for(const field of ['first','quantity','width','height','margin','gap'])o[field]=number(field);
     o.caption=clean(o.caption);
     o.names=o.names.split('\n').map(clean);
     while(o.names.length&&!o.names.at(-1))o.names.pop();
     const p=plan(o,count),bad=o.names.findIndex(n=>!validName(n));
     const problem=!validName(o.caption)||bad>=0?'name':o.names.length>count?'many':p.error;
     const errors={
       name:(bad>=0?'#'+(bad+1)+' · ':'')+t('Use até duas palavras e 20 caracteres.','Use up to two words and 20 characters.'),
       many:t('A lista tem mais linhas que cartelas.','There are more lines than cards.'),
       range:t('A quantidade precisa caber no lote, a partir da cartela escolhida.','Choose a quantity that fits the set from your starting card.'),
       fit:t('Não cabe. Use menos cartelas por folha, reduza a margem ou escolha outro papel.','Doesn’t fit. Use fewer cards per page, smaller margins or a larger sheet.'),
       margin:t('Use margens de 0 a 30 mm e espaços de 0 a 15 mm, em números inteiros.','Use 0–30 mm margins and 0–15 mm spacing, in whole millimeters.'),
       size:t('Use pelo menos 5 × 6 cm, com uma casa decimal no máximo.','Choose at least 5 × 6 cm, with at most one decimal place.')
     };
     $('first').max=count;$('quantity').max=Math.max(1,count-o.first+1);
     $('dimensions').hidden=o.layout!=='size';
     $('stock').textContent=t('Lote com ','Set of ')+count+t(' cartelas. Para mudar o total, use Configurar.',' cards. Use Settings to change the total.');
     for(const b of $('amounts').children)b.disabled=Number(b.dataset.quantity)>count;
     $('print-error').textContent=errors[problem]||'';
     $('print-now').disabled=$('download').disabled=!!problem;
     $('prev-sheet').disabled=$('next-sheet').disabled=true;
     if(problem){
       $('proof').replaceChildren();$('index').textContent='—';$('measure').textContent='';
       return;
     }
     options=o;geometry=p;
     try{sessionStorage.setItem('mu-bingo-paper',JSON.stringify({seed,prefs}))}catch{}
     pageRule.textContent='@page{size:'+p.w+'mm '+p.h+'mm;margin:0}';
     index=Math.max(0,Math.min(index,p.sheets-1));
     $('prev-sheet').disabled=index===0;$('next-sheet').disabled=index===p.sheets-1;
     $('index').textContent=t('Folha ','Sheet ')+(index+1)+' / '+p.sheets;
     $('proof').replaceChildren(sheet(g,o,p,index));
     const cm=v=>(v/10).toLocaleString(locale,{maximumFractionDigits:2});
     $('measure').textContent='#'+p.first+' – #'+(p.first+p.quantity-1)+' · '+p.capacity+t(' por folha',' per sheet')+' · '+cm(p.width)+' × '+cm(p.height)+' cm';
     rename(o.caption,o.names);
   }
   function reset(){
     const g=game();
     if(seed===g.c.seed)return;
     seed=g.c.seed;index=0;
     options=null;geometry=null;
     let saved;
     try{saved=JSON.parse(sessionStorage.getItem('mu-bingo-paper'))}catch{}
     const prefs=saved?.seed===seed?saved.prefs:null;
     const defaults={first:1,quantity:g.c.count,names:'',caption:''};
     for(const id of ids){
       const value=prefs?.[id]??defaults[id];
       if(value===undefined)continue;
       if($(id).type==='checkbox')$(id).checked=!!value;
       else $(id).value=value;
     }
     refresh();
     if(!geometry){
       $('layout').value='4';$('margin').value=10;$('gap').value=4;$('paper').value='A4';
       $('first').value=1;$('quantity').value=g.c.count;
       $('caption').value=$('names').value='';
       refresh();
     }
   }
   $('print').onclick=()=>{
     reset();index=0;refresh();
     dialog.showModal();dialog.scrollTop=0;
   };
   $('fields-print').oninput=()=>{index=0;refresh()};
   for(const b of $('amounts').children)b.onclick=()=>{
     const amount=b.dataset.quantity;
     const n=amount==='all'?game().c.count:amount==='active'?1:+amount;
     if(amount==='active')$('first').value=game().active;
     else if(amount==='all'||!whole(number('first'),1,game().c.count-n+1))$('first').value=1;
     $('quantity').value=n;index=0;refresh();
   };
   $('next-sheet').onclick=()=>{index++;refresh()};
   $('prev-sheet').onclick=()=>{index--;refresh()};
   $('print-now').onclick=()=>window.print();
   $('download').onclick=async()=>{
     if(busy||!geometry)return;
     const label=$('download').querySelector('span'),text=label.textContent;
     const plan=geometry;
     abort=false;busy=true;
     $('fields-print').inert=true;
     $('download').disabled=$('print-now').disabled=true;
     try{
       await download(game(),options,plan,i=>{label.textContent=i+' / '+plan.sheets},()=>abort);
     }catch{
       $('print-error').textContent=t('Falha ao gerar o PDF. Use Imprimir e escolha Salvar em PDF.','PDF creation failed. Use Print and choose Save as PDF.');
     }finally{
       busy=false;label.textContent=text;$('fields-print').inert=false;
       $('download').disabled=$('print-now').disabled=false;
     }
   };
   dialog.addEventListener('close',()=>{
     abort=true;
     if($('print-error').textContent){
       seed='';
       reset();
     }
   });
   window.addEventListener('beforeprint',()=>{
     const g=game();
     let o=options,p=geometry;
     if(g.guest){
       o={paper:'A4',layout:'1',margin:12,gap:0,first:g.active||1,quantity:1,names:g.localNames,caption:'',style:'party',credit:true};
       p=plan(o,g.c.count);
     }
     if(!p)return;
     const pages=$('pages');
     pages.replaceChildren();
     // Leave sub-millimetre page rounding to the browser without shrinking the card.
     pages.style.setProperty('--sheet-height',p.h+'mm');
     for(let i=0;i<p.sheets;i++){
       const wrapper=node('div','bg-print-sheet','');
       wrapper.append(sheet(g,o,p,i));
       pages.append(wrapper);
     }
   });
   window.addEventListener('afterprint',()=>$('pages').replaceChildren());
   return reset;
 }
 return {mount,plan,clean,validName};
})();
