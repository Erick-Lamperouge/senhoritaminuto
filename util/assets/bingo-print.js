'use strict';
// All geometry is in millimetres. Preview, printing and PDF share the same artwork.
const BingoPrint=(()=>{
 const papers={A3:[297,420],A4:[210,297],A5:[148,210],letter:[215.9,279.4]};
 const layouts={1:[1,1],2:[1,2],4:[2,2],6:[2,3],8:[2,4],9:[3,3]};
 const clean=v=>v.normalize('NFC').trim().replace(/\s+/gu,' ');
 const validName=v=>!v||([...v].length<=20&&/^[\p{L}\p{M}\p{N}.’'-]+(?: [\p{L}\p{M}\p{N}.’'-]+)?$/u.test(v));
 const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 // Moving the first card can shorten a print run. Never change the game to do it.
 function available(first,limit){
   return whole(first,1,limit)?limit-first+1:0;
 }
 function plan(o,limit){
   const {paper,landscape,layout,first,quantity,margin,gap}=o;
   if(!whole(quantity,1,available(first,limit)))return {error:'range'};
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
   return {width,height,cols,rows,w,h,first,quantity,last:first+quantity-1,gap,capacity,sheets:Math.ceil(quantity/capacity),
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
 // A preview may need extra cards, but only printing or a completed download
 // adds them to the draw. Numbering never starts a different game.
 function prepare(g,p){
   if(p.last<=g.c.count)return g;
   const c={...g.c,count:p.last};
   return {...g,c,cards:BingoModel.pack(c)};
 }
 function mount(game,rename,onOutput){
   const $=id=>el('bg-'+id),dialog=$('setup'),panel=$('printing'),editorPane=panel.querySelector('.bg-editor');
   const ids=['first','quantity','paper','orient','layout','width','height','margin','gap','caption','style','mono','trim','credit'];
   let options,geometry,index=0,seed='',busy=false,abort=false,requested;
   const number=id=>$(id).valueAsNumber;
   const input=id=>$(id).type==='checkbox'?$(id).checked:$(id).value;
   const pageRule=document.createElement('style');
   document.head.append(pageRule);
   const activeButton=dialog.querySelector('[data-quantity="active"]');
   const extraButton=dialog.querySelector('[data-quantity="extra"]');
   const allButton=dialog.querySelector('[data-quantity="all"]');
   const cardNo=n=>t('nº ','#')+String(n).padStart(2,'0');
   const amount=n=>n+t(n===1?' cartela':' cartelas',n===1?' card':' cards');
   const preview=dialog.querySelector('.bg-paper-view');
   const fix=$('print-fix');
   // Store names by card number. The editor only shows the selected range.
   let names=[],shown=null;
   function loadNames(list){
     names=list.slice();shown=null;
     $('names').value='';
   }
   function editor(p){
     if(p.error||shown&&shown.first===p.first&&shown.last===p.last)return;
     shown=p;
     $('names').value=names.slice(p.first-1,p.last).join('\n').trimEnd();
     $('name-range').textContent=t('A primeira linha é da cartela ','The first line is for card ')+cardNo(p.first)+'.';
   }
   function readNames(p){
     if(!shown)return false;
     const list=$('names').value.split('\n').map(clean);
     while(list.length&&!list.at(-1))list.pop();
     const size=shown.first===p.first?Math.max(p.quantity,shown.quantity):shown.quantity;
     if(list.length>size)return true;
     for(let i=0;i<Math.max(list.length,shown.quantity);i++){
       names[shown.first-1+i]=list[i]||'';
     }
     while(names.length&&!names.at(-1))names.pop();
     return false;
   }
   function offer(text,action){
     fix.hidden=false;fix.textContent=text;
     fix.onclick=()=>{action();index=0;refresh()};
   }
   function resetSize(){
     $('layout').value='4';$('margin').value=10;$('gap').value=4;
     $('paper').value='A4';$('orient').value='portrait';
   }
   function describe(g,p){
     const count=g.c.count,range=p.quantity===1?t('Cartela ','Card ')+cardNo(p.first):
       t('Da ','From ')+cardNo(p.first)+t(' à ',' to ')+cardNo(p.last);
     const stock=$('stock');
     let message;
     if(p.last>count){
       message=t('Ao abrir a impressão ou baixar o PDF, o jogo passa de ','Opening the print dialog or saving the PDF increases the game from ')+count+
         t(' para ',' to ')+amount(p.last)+t('. As atuais ficam iguais.','. Existing cards stay the same.');
       if(p.first>count+1)message+=t(' As cartelas anteriores à ',' Cards before ')+cardNo(p.first)+t(' ficam fora da impressão.',' will not be printed.');
       if(g.started)message+=t(' Os números já sorteados também valem para as novas.',' Previous calls count for new cards too.');
     }else if(p.quantity<count){
       message=t('O jogo continua com ','Your game still has ')+amount(count)+'.';
     }else if(count===BingoModel.limit(g.c)){
       message=count===1?t('Cartela selecionada.','Card selected.'):
         t('Todas as ','All ')+amount(count)+t(' estão selecionadas.',' selected.');
     }else{
       message=t('Precisa de mais? Aqui você pode escolher até ','Need more? You can choose up to ')+amount(BingoModel.limit(g.c))+'.';
     }
     stock.replaceChildren(node('strong','',range),node('span','',message));
     $('print-total').textContent=amount(p.quantity)+' · '+p.sheets+
       t(p.sheets===1?' folha ':' folhas ',p.sheets===1?' sheet ':' sheets ')+$('paper').selectedOptions[0].textContent;
   }
   function refresh(){
     const g=game(),count=g.c.count,limit=BingoModel.limit(g.c);
     const o={...Object.fromEntries(ids.map(id=>[id,input(id)])),landscape:input('orient')==='landscape'};
     const prefs={...o};
     for(const field of ['first','quantity','width','height','margin','gap'])o[field]=number(field);
     o.caption=clean(o.caption);
     const p=plan(o,limit),many=readNames(p),bad=names.findIndex(n=>!validName(n));
     o.names=names.slice();prefs.names=names.join('\n');
     const room=available(o.first,limit),fromOK=room>0,remaining=room||limit;
     $('print-limit').textContent=!fromOK?t('O jogo vai da cartela nº 1 à nº ','Card numbers run from 1 to ')+limit+'.':
       t('A partir da ','Starting at ')+cardNo(o.first)+t(', cabem até ', ', print up to ')+amount(remaining)+
       (room<requested&&o.quantity===room?t('. Quantidade ajustada.','. Quantity adjusted.') : '.');
     const problem=p.error||(many?'many':!validName(o.caption)||bad>=0?'name':null);
     const errors={
       name:(bad>=0?cardNo(bad+1)+' · ':'')+t('Use até duas palavras e 20 caracteres.','Use up to two words and 20 characters.'),
       many:t('Há mais nomes do que cartelas selecionadas. Aumente a quantidade ou diminua a lista.','More names than selected cards. Increase the quantity or shorten the list.'),
       range:!fromOK?t('A primeira cartela deve estar entre 1 e ','Choose a starting card from 1 to ')+limit+'.':
         remaining===1?t('A partir daqui só cabe 1 cartela.','Only 1 card is available from here.'):
         t('A partir da ','From ')+cardNo(o.first)+t(', escolha de 1 a ', ', choose 1 to ')+amount(remaining)+'.',
       fit:t('As cartelas não cabem. Reduza o tamanho ou use uma folha maior.','These cards won’t fit. Use smaller cards or a larger sheet.'),
       margin:t('Use margens de 0 a 30 mm e espaços de 0 a 15 mm, sem decimais.','Use whole numbers for margins (0–30 mm) and gaps (0–15 mm).'),
       size:t('Use de 5 a 42 cm de largura e de 6 a 42 cm de altura, com até uma casa decimal.','Choose 5–42 cm wide and 6–42 cm high, with up to one decimal place.')
     };
     $('first').max=limit;$('quantity').max=remaining;
     $('minus').disabled=!fromOK||o.quantity<=1;
     $('plus').disabled=!fromOK||o.quantity>=remaining;
     $('dimensions').hidden=o.layout!=='size';
     for(const b of $('amounts').children){
       if(b===allButton)continue;
       const n=+b.dataset.quantity;
       b.disabled=n>remaining;
       b.setAttribute('aria-pressed',String(o.quantity===n));
     }
     activeButton.textContent=t('Só a ','Only ')+cardNo(g.active);
     allButton.textContent=t('Todas','All')+' ('+count+')';
     const extra=Math.min(limit-count,p.last>count?p.last-count:10);
     extraButton.hidden=extra===0;
     extraButton.dataset.extra=extra;
     extraButton.textContent=t('Só ','Only ')+extra+t(extra===1?' nova':' novas',' new');
     extraButton.setAttribute('aria-label',extraButton.textContent+t(' a partir da ',' starting at ')+cardNo(count+1));
     $('print-error').textContent=errors[problem]||'';
     $('print-now').disabled=$('download').disabled=busy||!!problem;
     $('prev-sheet').disabled=$('next-sheet').disabled=true;
     fix.hidden=true;fix.onclick=null;
     $('first').setAttribute('aria-invalid',String(!fromOK));
     $('quantity').setAttribute('aria-invalid',String(fromOK&&problem==='range'));
     $('names').setAttribute('aria-invalid',String(bad>=0||problem==='many'));
     $('caption').setAttribute('aria-invalid',String(!validName(o.caption)));
     if(problem){
       geometry=null;
       $('print-total').textContent='';$('stock').replaceChildren();
       $('proof').replaceChildren();$('index').textContent='—';$('measure').textContent='';
       $('to-proof').disabled=true;
       if(problem==='range'){
         const n=whole(o.quantity,1,remaining)?o.quantity:o.quantity>remaining?remaining:1;
         offer(t('Usar ','Use ')+amount(n)+t(' a partir da ',' from ')+cardNo(fromOK?o.first:1),()=>{
           if(!fromOK)$('first').value=1;
           requested=n;$('quantity').value=n;
         });
       }else if(problem==='name'||problem==='many'){
         offer(t('Corrigir nome','Edit name'),()=>{
           if(bad>=0||problem==='many'){$('personal').open=true;$('names').focus()}
           else $('caption').focus();
         });
       }else offer(t('Usar A4 com 4 por folha','Use A4 with 4 per sheet'),resetSize);
       return;
     }
     editor(p);
     $('to-proof').disabled=false;
     describe(g,p);
     options=o;geometry=p;
     try{sessionStorage.setItem('mu-bingo-paper',JSON.stringify({seed,prefs}))}catch{}
     pageRule.textContent='@page{size:'+p.w+'mm '+p.h+'mm;margin:0}';
     index=Math.max(0,Math.min(index,p.sheets-1));
     $('prev-sheet').disabled=index===0;$('next-sheet').disabled=index===p.sheets-1;
     $('index').textContent=t('Folha ','Sheet ')+(index+1)+' / '+p.sheets;
     $('proof').replaceChildren(sheet(prepare(g,p),o,p,index));
     const cm=v=>(v/10).toLocaleString(locale,{maximumFractionDigits:2});
     $('measure').textContent=p.capacity+t(' por folha',' per sheet')+' · '+cm(p.width)+' × '+cm(p.height)+' cm';
     rename(o.caption,o.names);
   }
   function setNames(list){
     loadNames(list);
     refresh();
   }
   function reset(resized=false){
     const g=game();
     if(resized){
       $('first').value=1;requested=g.c.count;$('quantity').value=g.c.count;index=0;
       setNames(g.localNames);
       return;
     }
     if(seed===g.c.seed)return;
     seed=g.c.seed;index=0;
     options=null;geometry=null;
     let saved;
     try{saved=JSON.parse(sessionStorage.getItem('mu-bingo-paper'))}catch{}
     const prefs=saved?.seed===seed?saved.prefs:null;
     const defaults={first:1,quantity:g.c.count,caption:''};
     for(const id of ids){
       const value=prefs?.[id]??defaults[id];
       if(value===undefined)continue;
       if($(id).type==='checkbox')$(id).checked=!!value;
       else $(id).value=value;
     }
     requested=number('quantity');
     setNames(typeof prefs?.names==='string'?prefs.names.split('\n'):[]);
     if(!geometry){
       resetSize();
       $('first').value=1;$('quantity').value=g.c.count;
       requested=g.c.count;$('caption').value='';
       setNames([]);
     }
   }
   function open(){
     reset();index=0;requested=number('quantity');refresh();
     editorPane.scrollTop=0;$('back').focus({preventScroll:true});
   }
   $('fields-print').oninput=e=>{
     if(e.target===$('quantity'))requested=number('quantity');
     if(e.target===$('first')){
       const room=available(number('first'),BingoModel.limit(game().c));
       if(room&&Number.isInteger(requested)&&requested>0)$('quantity').value=Math.min(requested,room);
     }
     index=0;refresh();
   };
   function select(n,first){
     if(first!==undefined)$('first').value=first;
     requested=n;$('quantity').value=n;index=0;refresh();
   }
   for(const b of $('amounts').children)b.onclick=()=>{
     if(b===allButton)select(game().c.count,1);
     else select(+b.dataset.quantity);
   };
   activeButton.onclick=()=>select(1,game().active);
   extraButton.onclick=()=>select(+extraButton.dataset.extra,game().c.count+1);
   $('minus').onclick=()=>select(Math.max(1,(number('quantity')||1)-1));
   $('plus').onclick=()=>select(Math.min(+$('quantity').max,(number('quantity')||0)+1));
   $('to-proof').onclick=()=>{preview.focus({preventScroll:true});preview.scrollIntoView({block:'start'})};
   $('to-inputs').onclick=()=>{editorPane.scrollTop=0;$('quantity').focus({preventScroll:true})};
   $('next-sheet').onclick=()=>{index++;refresh()};
   $('prev-sheet').onclick=()=>{index--;refresh()};
   function include(g){
     const expanded=g.c.count>game().c.count;
     onOutput(g);
     if(expanded)refresh();
   }
   $('print-now').onclick=()=>{if(geometry&&!busy)window.print()};
   $('download').onclick=async()=>{
     if(busy||!geometry)return;
     const label=$('download').querySelector('span'),text=label.textContent;
     const plan=geometry,g=prepare(game(),plan);
     abort=false;busy=true;
     $('back').disabled=true;$('fields-print').inert=true;
     $('download').disabled=$('print-now').disabled=true;
     try{
       await download(g,options,plan,i=>{label.textContent=i+' / '+plan.sheets},()=>abort);
       if(!abort)include(g);
     }catch{
       $('print-error').textContent=t('Falha ao gerar o PDF. Use Imprimir e escolha Salvar em PDF.','PDF creation failed. Use Print and choose Save as PDF.');
     }finally{
       busy=false;label.textContent=text;$('back').disabled=false;$('fields-print').inert=false;
       $('download').disabled=$('print-now').disabled=!geometry;
     }
   };
   // The two views share one dialog. An invalid print draft must never block play.
   function discardInvalid(){
     if($('print-error').textContent){seed='';reset()}
   }
   $('back').addEventListener('click',discardInvalid);
   dialog.addEventListener('close',()=>{
     abort=true;
     discardInvalid();
   });
   window.addEventListener('beforeprint',()=>{
     let g=game(),o=options,p=geometry;
     if(g.guest){
       o={paper:'A4',layout:'1',margin:12,gap:0,first:g.active||1,quantity:1,names:g.localNames,caption:'',style:'party',credit:true};
       p=plan(o,g.c.count);
     }
     const pages=$('pages');
     pages.replaceChildren();
     if(!p)return;
     if(!g.guest){
       g=prepare(g,p);
       include(g);
     }
     // Leave sub-millimetre page rounding to the browser without shrinking the card.
     pages.style.setProperty('--sheet-height',p.h+'mm');
     for(let i=0;i<p.sheets;i++){
       const wrapper=node('div','bg-print-sheet','');
       wrapper.append(sheet(g,o,p,i));
       pages.append(wrapper);
     }
   });
   window.addEventListener('afterprint',()=>$('pages').replaceChildren());
   return {reset,setNames,open};
 }
 return {mount,plan,available,prepare,clean,validName};
})();
