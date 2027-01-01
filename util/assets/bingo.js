'use strict';
(()=>{
 const M=BingoModel,$=id=>el('bg-'+id),desk=document.querySelector('.desk');
 const envelope=BingoLive.split(location.hash);
 const invitation=M.read(envelope.hash),guest=!!invitation;
 if(guest)invitation.view=envelope.view;
 const key='mu-bingo-v1-'+(guest?invitation.c.seed:'host');
 const label=n=>t('Cartela ','Card ')+String(n).padStart(2,'0');
 const options=()=>cards.map((_,i)=>new Option(label(i+1),i+1));
 const themeName=(theme=c.theme)=>document.querySelector('[data-theme="'+theme+'"] span').textContent;
 const pattern=()=>Array.from($('rule').options).find(o=>o.value===c.rule).textContent;
 const note=message=>{$('error').textContent=message;$('error').hidden=false};
 const defaultTheme=()=>({0:'ano',3:'pascoa',5:'junina',11:'natal'}[new Date().getMonth()]||'classico');
 let c,active,cards,called,marks,sound=false,audio;
 let localNames=[],heading='',liveRound=0,issued=false;
 const live=BingoLive.mount({
   invite:invitation,qr,session:()=>({seed:c.seed,calls:[...called]}),
   update:({round,calls})=>{
     if(round<liveRound||round===liveRound&&calls.length<called.size)return;
     if(liveRound&&liveRound!==round)marks=cards.map(()=>new Set());
     liveRound=round;called=new Set(calls);
     $('current').textContent=calls.at(-1)??'—';
     $('recent').textContent=calls.length?calls.length+' / '+c.max+' · '+calls.slice(-6,-1).reverse().join(' · '):t('Aguardando sorteio','Waiting for a call');
     $('progress').textContent=calls.length+' / '+c.max+t(' sorteados',' called');
     if($('history').open)showPanel();
     stamp();save();
   }
 });
 function displayHeading(){
   const name=localNames[active-1]||heading;
   $('name').hidden=!active;
   $('custom-name').textContent=name||t('Adicionar nome','Add a name');
   $('name').setAttribute('aria-label',t('Personalizar nome da cartela ','Edit card name ')+active);
   for(let i=0;i<cards.length;i++){
     const option=$('card').options[i+Number(guest)],alias=localNames[i]||heading;
     if(option)option.textContent=alias?'#'+String(i+1).padStart(2,'0')+' · '+alias:label(i+1);
   }
 }
 const paper=BingoPrint.mount(()=>{
   const style=getComputedStyle(desk);
   return {c,active,cards,guest,localNames,started:called.size>0,theme:themeName(),rule:pattern(),
     colors:['--deep','--accent','--gold','--pale'].map(v=>style.getPropertyValue(v).trim())};
 },(caption,names)=>{heading=caption;localNames=names;displayHeading()},output=>{
   issued=true;
   if(output.c.count>c.count)resize(output.c.count,output.cards);
   else save();
 });
 $('name').onclick=()=>{
   $('title-naming').textContent=label(active);
   $('alias').value=localNames[active-1]||'';
   $('name-error').textContent='';
   $('naming').showModal();$('alias').focus();
 };
 $('alias').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('name-ok').click()};
 $('name-ok').onclick=()=>{
   const name=BingoPrint.clean($('alias').value);
   if(!BingoPrint.validName(name)){
     $('name-error').textContent=t('Use até duas palavras e 20 caracteres.','Use up to two words and 20 characters.');
     return;
   }
   if(guest){
     localNames[active-1]=name;displayHeading();save();
   }else{
     const list=localNames.slice();
     list[active-1]=name;
     paper.setNames(list);
     showCalls();
   }
   $('naming').close();
 };
 function save(){
   try{
     sessionStorage.setItem(key,JSON.stringify({c,active,liveRound,issued,aliases:guest?localNames:[],called:[...called],marks:marks.map(m=>[...m])}));
   }catch{
     note(t('Esta aba não consegue guardar a rodada. Deixe a página aberta.','This tab can’t save your round. Keep the page open.'));
   }
 }
 function start(config,saved){
   if(c?.seed!==config.seed)issued=saved?.issued===true;
   c=config;
   cards=M.pack(c);
   if(guest)localNames=cards.map((_,i)=>{
     const value=saved?.aliases?.[i];
     return typeof value==='string'&&BingoPrint.validName(value)?value:'';
   });
   active=invitation?.id||(Number.isInteger(saved?.active)&&saved.active>0&&saved.active<=c.count?saved.active:guest?0:1);
   liveRound=Number.isSafeInteger(saved?.liveRound)?saved.liveRound:0;
   called=new Set((!guest||invitation.view)&&Array.isArray(saved?.called)?saved.called.filter(n=>M.contains(c,n)):[]);
   marks=cards.map((card,i)=>{
     const stored=saved?.marks?.[i];
     return new Set(Array.isArray(stored)?stored.filter(n=>M.contains(c,n)&&card.includes(n)&&(guest||called.has(n))):[]);
   });
   $('card').replaceChildren(...options());
   if(guest)$('card').prepend(new Option(t('Escolha a cartela','Choose your card'),'0'));
   $('card').value=String(active);
   $('board').classList.toggle('is-guest',guest);
   for(const id of ['caller','toolbar'])$(id).hidden=guest;
   for(const id of ['guest','host','clear'])$(id).hidden=!guest;
   $('welcome').textContent=t('Sua cartela de bingo','Your bingo card')+' · '+themeName();
   $('preview').hidden=guest;
   $('clear').disabled=!active;
   $('prev').disabled=$('next').disabled=c.count===1||!active;
   setTheme(c.theme);
   if(!guest)paper.reset();
   showCard();
   showCalls();
   save();
 }
 // Count is independent of the draw and the seed. Keep the existing card IDs.
 function resize(count,prepared){
   const next={...c,count};
   cards=prepared??M.pack(next);
   c=next;
   active=Math.min(count,active);
   marks=cards.map((_,i)=>marks[i]??new Set());
   $('card').replaceChildren(...options());
   setTheme(c.theme);
   choose(active);
   showCalls();
 }
 function setTheme(theme){
   c.theme=theme;
   desk.dataset.party=theme;
   for(const b of $('themes').children)b.setAttribute('aria-pressed',String(b.dataset.theme===theme));
   for(const graphic of document.querySelectorAll('.bg-decor use,#bg-preview use'))graphic.setAttribute('href','#fold-'+theme);
   const countLabel=quantity(c.count);
   const batch=c.seed.slice(0,6).toUpperCase();
   const range=M.range(c);
   $('overview').replaceChildren(node('strong','',t('Bolas ','Balls ')+range),node('span','',countLabel),node('span','',t('Lote ','Set ')+batch));
   $('print-game').textContent=countLabel+' · '+range+' · '+batch;
   $('draw-range').textContent=range;
   $('summary').textContent=[themeName(),'5 × '+c.rows,range,countLabel,pattern(),batch].join(' · ');
 }
 function choose(id){
   active=id;
   $('card').value=String(id);
   $('prev').disabled=$('next').disabled=c.count===1||!active;
   $('clear').disabled=!active;
   showCard();save();
 }
 $('prev').onclick=()=>choose(active===1?c.count:active-1);
 $('next').onclick=()=>choose(active===c.count?1:active+1);
 $('card').onchange=()=>choose(+$('card').value);
 function letters(config){
   const bands=M.columns(config);
   return [...'BINGO'].map((ch,i)=>{
     const letter=node('strong','bg-letter',ch);
     if(bands)letter.append(node('small','bg-band',bands[i].label));
     return letter;
   });
 }
 function grid(index){
   const cells=[node('span','bg-star','✦')];
   cells.push(...letters(c));
   cards[index].forEach((n,i)=>{
     const r='ABCDE'[Math.floor(i/5)];
     if(i%5===0)cells.push(node('span','bg-row',r));
     const cell=node(guest&&n!==null?'button':'span','bg-cell',n??'★');
     if(n===null){
       cell.classList.add('bg-free');
       cell.setAttribute('aria-label',t('Centro livre','Free center'));
     }else if(guest){
       cell.type='button';
       cell.dataset.number=n;
       cell.setAttribute('aria-label','BINGO'[i%5]+' '+r+', '+n);
       cell.onclick=()=>{
         const marked=marks[index];
         if(!guest&&!called.has(n)){
           $('stamp').textContent=n+t(' ainda não saiu.',' has not been called yet.');
           return;
         }
         const won=M.wins(cards[index],marked,c.rule);
         if(marked.has(n))marked.delete(n);else marked.add(n);
         stamp();save();
         if(!won&&M.wins(cards[index],marked,c.rule))celebrate($('ticket'));
       };
     }
     cells.push(cell);
   });
   return cells;
 }
 function showCard(){
   displayHeading();
   $('grid').replaceChildren(...(active?grid(active-1):[]));
   $('grid').hidden=!active;
   stamp();
 }
 function stamp(){
   $('stamp').classList.remove('bg-complete');
   if(!active){
     $('stamp').textContent=t('Selecione o número que o anfitrião te deu.','Choose the number your host gave you.');
     return;
   }
   if(!guest){
     const values=cards[active-1];
     $('grid').querySelectorAll('.bg-cell').forEach((e,i)=>e.classList.toggle('bg-hit-preview',called.has(values[i])));
     $('stamp').textContent=called.size?
       (M.wins(values,called,c.rule)?t('Bingo confirmado!','Bingo confirmed!'):values.filter(n=>called.has(n)).length+' / '+M.size(c)+t(' números sorteados aqui',' numbers called on this card')):
       (c.count===1?t('Cartela pronta para imprimir ou compartilhar.','Your card is ready to print or share.'):
       t('Use as setas para ver as outras cartelas.','Use the arrows to see the other cards.'));
     return;
   }
   const marked=marks[active-1];
   let pending=0;
   for(const b of $('grid').querySelectorAll('button')){
     const n=+b.dataset.number,hit=marked.has(n),missed=called.has(n)&&!hit;
     b.setAttribute('aria-pressed',String(hit));
     b.classList.toggle('bg-missed',missed);
     if(missed)pending++;
   }
   const won=M.wins(cards[active-1],marked,c.rule);
   $('stamp').classList.toggle('bg-complete',won);
   $('stamp').textContent=won?(guest?t('Bingo! Mostre a cartela para conferir.','Bingo! Show your card to the host.'):t('Bingo! Cartela completa para esta regra.','Bingo! You matched the pattern.')):
     pending?t('Toque nos números destacados para marcar.','Tap highlighted numbers to mark them.'):
     guest?t('Toque no número que ouvir.','Tap each number you hear.'):t('Marque os números que saírem.','Mark each number as it comes up.');
 }
 function celebrate(target){
   if(matchMedia('(prefers-reduced-motion: reduce)').matches||!target.animate)return;
   for(let i=0;i<22;i++){
     const bit=node('i','bg-confetti','');
     bit.setAttribute('aria-hidden','true');
     bit.style.background=['#ffc048','#f96951','#63d8aa','#fff5cf','#db6aa8'][i%5];
     target.append(bit);
     const x=Math.round((i%11-5)*8);
     const a=bit.animate([{transform:'scale(.3)'},{transform:'translate('+x/2+'px,-78px) rotate(120deg)',offset:.3},
       {transform:'translate('+x*3+'px,95px) rotate(490deg)',opacity:0}],{duration:950+i*21,easing:'ease-out'});
     a.finished.then(()=>bit.remove(),()=>bit.remove());
   }
 }
 function showCalls(fresh=false){
   if(guest)return;
   const all=[...called],n=all.at(-1);
   $('ball').textContent=n??'?';
   const bands=M.columns(c);
   const letter=bands&&n!==undefined?'BINGO'[bands.findIndex(b=>n<b.first+b.length)]:'';
   if(letter)$('ball').append(node('span','bg-call-letter',letter));
   $('ball').setAttribute('aria-label',n!==undefined?t('Sorteado ','Called ')+(letter?letter+' ':'')+n:t('Pronto para começar','Ready to start'));
   $('progress').textContent=called.size+' / '+c.max+t(' sorteados',' called');
   const last=all.slice(-6,-1).reverse();
   $('last').replaceChildren(...Array.from({length:5},(_,i)=>node('span',last[i]===undefined?'empty':'',last[i]??'·')));
   $('draw').disabled=called.size===c.max;
   $('draw').querySelector('span').textContent=$('draw').disabled?t('Fim do sorteio','Draw complete'):t('Sortear número','Draw number');
   $('again').disabled=!called.size;
   stamp();
   if(fresh&&$('ball').animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     $('ball').animate([{transform:'translateY(-10%) rotate(-18deg) scale(.75)'},{transform:'translateY(4%) scale(1.05)'},{transform:'none'}],{duration:355,easing:'ease-out'});
   }
   const before=new Set(called);
   before.delete(n);
   const winners=[],previous=[];
   cards.forEach((card,i)=>{
     if(M.wins(card,before,c.rule))previous.push(i+1);
     else if(M.wins(card,called,c.rule))winners.push(i+1);
   });
   const results=$('winners');
   results.hidden=!(winners.length||previous.length);
   results.replaceChildren();
   function list(text,ids){
     if(!ids.length)return;
     const line=node('div','',text+' ');
     for(const id of ids){
       const b=node('button','',label(id)+(localNames[id-1]?' · '+localNames[id-1]:''));
       b.type='button';
       b.onclick=()=>{bigScreen(false);choose(id);$('card').focus()};
       line.append(b);
     }
     results.append(line);
   }
   list(t('Bingo agora!','Bingo now!'),winners);
   list(t('Já completaram','Already won'),previous);
   if(!results.hidden)results.append(node('small','',t('Confira se as cartelas foram distribuídas.','Check that the winning cards were handed out.')));
   if(winners.length&&fresh)celebrate($('caller'));
 }
 function chime(){
   if(!sound)return;
   try{
     audio??=new AudioContext();
     if(audio.state==='suspended')audio.resume().catch(()=>{});
     [659,988].forEach((freq,i)=>{
       const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+i*.105;
       osc.frequency.value=freq;
       gain.gain.setValueAtTime(.001,at);
       gain.gain.exponentialRampToValueAtTime(.115,at+.012);
       gain.gain.exponentialRampToValueAtTime(.001,at+.42);
       osc.connect(gain).connect(audio.destination);
       osc.start(at);osc.stop(at+.45);
     });
   }catch{
     sound=false;
     $('sound').setAttribute('aria-pressed','false');
     note(t('Som indisponível neste aparelho.','Audio is unavailable on this device.'));
   }
 }
 $('sound').onclick=()=>{sound=!sound;$('sound').setAttribute('aria-pressed',String(sound));chime()};
 $('draw').onclick=()=>{
   const n=M.draw(c,called);
   if(n===null)return;
   called.add(n);save();showCalls(true);chime();live.send();
 };
 $('panel').onclick=$('all-calls').onclick=showPanel;
 function showPanel(){
   $('numbers').replaceChildren(...M.pool(c).map(n=>{
     const item=node('span',called.has(n)?'bg-hit':'',n);
     if(called.has(n))item.setAttribute('aria-label',t('Sorteado ','Called ')+n);
     return item;
   }));
   $('total').textContent=M.range(c)+' · '+$('progress').textContent+' · '+(c.max-called.size)+t(' restantes',' left');
   $('order').textContent=t('Ordem do sorteio','Draw order')+' · '+([...called].join(', ')||'—');
   if(!$('history').open)$('history').showModal();
 };
 function bigScreen(on){
   $('board').classList.toggle('bg-big',on);
   document.body.classList.toggle('bg-presenting',on);
   $('exit').hidden=!on;
   $('ticket').hidden=on;
   $('screen').hidden=on;
   for(const e of document.querySelectorAll('body > header,body > footer,.pitch,.tool-nav,#bg-toolbar,#bg-overview,#bg-notes,main > :not(.desk)'))e.inert=on;
   (on?$('draw').disabled?$('exit'):$('draw'):$('screen')).focus();
 }
 $('screen').onclick=()=>bigScreen(true);
 $('exit').onclick=()=>bigScreen(false);
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!$('exit').hidden)bigScreen(false);
 });
 for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
 for(const id of ['count','max','quantity','first'])$(id).onfocus=()=>$(id).select();
 function confirmRound(question,action,yes){
   $('title-confirm').textContent=action;
   $('question').textContent=question;
   $('yes').textContent=action;
   $('yes').onclick=()=>{$('confirm').close();yes()};
   $('confirm').showModal();
 }
 $('again').onclick=()=>confirmRound(
   t('Zerar o sorteio e as marcações daqui? As cartelas e os convites continuam valendo. Peça a cada pessoa que limpe suas marcações.','Reset the draw and marks here? Cards and invitations stay the same. Ask each player to clear their marks.'),
   t('Reiniciar sorteio','Restart draw'),()=>{start(c);live.send(true)});
 $('clear').onclick=()=>confirmRound(
   t('Apagar as marcações desta cartela?','Clear the marks on this card?'),
   t('Limpar marcações','Clear marks'),()=>{marks[active-1].clear();stamp();save()});
 let draftTheme;
 function pending(){
   return {...c,theme:draftTheme,rows:+$('rows').value,max:$('max').valueAsNumber,count:$('count').valueAsNumber,
     rule:$('rule').value,free:$('free').checked,first:$('organize').checked?+$('start').value:undefined};
 }
 const sameGame=(next,current=c)=>['rows','max','first','free','rule'].every(field=>next[field]===current[field]);
 const quantity=n=>n+t(n===1?' cartela':' cartelas',n===1?' card':' cards');
 function calculate(){
   $('free-field').hidden=$('free').disabled=$('rows').value!=='5';
   if($('free').disabled)$('free').checked=false;
   const next=pending(),k=M.size(next),possible=M.total(next),ordered=next.first!==undefined;
   const {limit,fitCount,fitMax}=M.suggestions(next);
   $('order-options').hidden=!ordered;
   $('start').options[0].textContent=possible?'1–'+next.max+t(' (padrão)',' (default)'):t('Começar em 1','Start at 1');
   $('start').options[1].textContent=possible?'0–'+(next.max-1)+t(' (com zero)',' (with zero)'):t('Começar em 0','Start at 0');
   $('ranges').replaceChildren(...(ordered&&possible?letters(next):[]));
   $('pool').textContent=possible?t('Cartelas e sorteio de ','Cards and draw from ')+M.start(next)+t(' a ',' to ')+(M.start(next)+next.max-1)+
     (next.first===0?t(' · inclui o zero',' · includes zero'):''):'';
   $('rule-note').textContent=next.rule==='full'?t('Marque todos os números.','Mark every number.'):
     next.rule==='corners'?t('Marque os quatro cantos.','Mark all four corners.'):
     next.rows===5?t('Vale uma linha horizontal, vertical ou diagonal.','Complete a row, column or main diagonal.'):
     t('Vale uma linha horizontal ou vertical.','Complete a row or column.');
   $('max').min=k;
   $('count').max=limit||M.maxCards;
   $('pool-hint').textContent=k+t(' a 200 bolas',' to 200 balls');
   $('capacity').textContent=!limit?t('Até 100 cartelas','Up to 100 cards'):
     limit===1?t('Só 1 combinação','Only 1 combination'):t('De 1 a ','From 1 to ')+quantity(limit);
   $('possible').textContent=possible?possible.toLocaleString(locale)+
     (possible===1n?t(' cartela possível',' possible card'):t(' cartelas possíveis',' possible cards')):'—';
   const presets=[...document.querySelectorAll('[data-max]')];
   for(const b of presets)b.setAttribute('aria-pressed',String(next.first!==0&&+b.dataset.max===next.max));
   const totals=new Set(presets.map(b=>+b.dataset.max));
   if(possible)totals.add(next.max);
   $('compare').replaceChildren(...[...totals].sort((a,b)=>a-b).map(n=>{
     const sample={...next,max:n};
     const item=node('div','',M.total(sample).toLocaleString(locale));
     item.prepend(node('b','',M.range(sample)));
     return item;
   }));
   const valid=M.valid(next),keep=sameGame(next),changed=c.count!==next.count;
   const restricted=limit<M.maxCards&&Number.isInteger(next.count)&&next.count>limit;
   $('invalid').textContent=valid?'':!possible?
     t('Para esta grade, use de ','For this grid use ')+k+t(' a 200 bolas, sem decimais.',' to 200 balls, whole numbers only.'):
     restricted?t('Com ','With ')+next.max+t(' bolas e esta grade, ',' balls and this grid, ')+
       (limit===1?t('só há 1 cartela possível.','only 1 card is possible.'):
         t('o máximo é de ','the limit is ')+quantity(limit)+'.'):
     t('Use um número inteiro de 1 a ','Enter a whole number from 1 to ')+quantity(limit)+'.';
   $('correction').hidden=valid;
   $('fit-count').hidden=!fitCount;
   $('fit-count').textContent=fitCount?t('Usar ','Use ')+quantity(fitCount):'';
   $('fit-count').onclick=()=>{$('count').value=fitCount;calculate();$('count').focus()};
   $('fit-max').hidden=!fitMax;
   $('fit-max').textContent=fitMax?t('Usar ','Use ')+fitMax+t(' bolas',' balls'):'';
   $('fit-max').onclick=()=>{$('max').value=fitMax;calculate();$('max').focus()};
   $('count').setAttribute('aria-invalid',String(!!limit&&!valid));
   $('max').setAttribute('aria-invalid',String(!possible));
   $('create').disabled=$('setup-print').disabled=!valid;
   $('create').textContent=called.size&&keep?t('Continuar jogo','Resume game'):t('Jogar sem imprimir','Play without printing');
   $('new-cards').hidden=!valid||!keep||changed;
   $('change-note').textContent=!valid?'':!keep?
     (issued||called.size||live.open()||heading||localNames.some(Boolean)?
       t('Esta mudança cria outro lote e reinicia o sorteio.','This change creates a new set and restarts the draw.'):''):
     !changed?'':next.count<c.count?t('O sorteio vai conferir até a cartela nº ','The draw will check up to card #')+next.count+'.':
     t('As novas entram no fim. O sorteio e as cartelas atuais continuam iguais.','New cards go at the end. The draw and current cards stay the same.');
 }
 function selectTheme(theme){
   draftTheme=theme;
   for(const b of $('themes').children)b.setAttribute('aria-pressed',String(b.dataset.theme===theme));
   $('current-theme').textContent=themeName(theme);
 }
 for(const b of $('themes').children)b.onclick=()=>selectTheme(b.dataset.theme);
 function edit(){
   for(const name of ['rows','rule','max','count'])$(name).value=c[name];
   $('free').checked=c.free;
   $('organize').checked=c.first!==undefined;
   $('start').value=c.first??1;
   selectTheme(c.theme);
   $('printing').hidden=true;
   $('setup').classList.remove('bg-paper-mode');
   $('game-fields').hidden=false;
   $('title-setup').textContent=t('Configurar bingo','Bingo settings');
   calculate();
   if(!$('setup').open)$('setup').showModal();
   $('setup').querySelector('.bg-setting-body').scrollTop=0;
   $('setup').querySelector('[data-close]').focus({preventScroll:true});
 }
 $('settings').onclick=$('back').onclick=edit;
 $('game-fields').oninput=event=>{
   if(event.target===$('organize'))$('start').value=1;
   calculate();
 };
 for(const b of document.querySelectorAll('[data-max]'))b.onclick=()=>{
   $('max').value=b.dataset.max;
   $('start').value=1;
   calculate();
 };
 function applySettings(print,fresh=false){
   const next=pending();
   if(!M.valid(next))return calculate();
   const keep=!fresh&&sameGame(next);
   function create(){
     if(!keep){
       if(live.open())live.stop();
       start({...next,seed:M.seed()});
     }else{
       const resized=c.count!==next.count;
       const recolor=c.theme!==next.theme;
       if(recolor)setTheme(next.theme);
       if(resized)resize(next.count);
       if(resized)paper.reset(true);
       if(recolor)save();
     }
     if(print){
       $('game-fields').hidden=true;
       $('printing').hidden=false;
       $('setup').classList.add('bg-paper-mode');
       $('title-setup').textContent=t('Imprimir ou PDF','Print or PDF');
       paper.open();
     }else{
       $('setup').close();
       $('settings').focus({preventScroll:true});
     }
   }
   if(keep&&next.count<c.count&&(called.size||issued)){
     return confirmRound(t('Parar de conferir as cartelas acima da nº ','Stop checking cards above #')+next.count+
       t('? Os números já sorteados continuam valendo.','? Previous calls still count.'),t('Reduzir o jogo','Reduce card count'),create);
   }
   if(keep||(!fresh&&!issued&&!called.size&&!live.open()&&!heading&&!localNames.some(Boolean)))return create();
   confirmRound(t('Gerar outras cartelas? Isso apaga os nomes e o sorteio. As cartelas e os convites anteriores deixam de valer.','Make different cards? This clears names and the draw. Previous cards and invitations will no longer match.'),
     t('Gerar outras cartelas','Make a fresh set'),create);
 }
 $('create').onclick=()=>applySettings(false);
 $('setup-print').onclick=()=>applySettings(true);
 $('new-cards').onclick=()=>applySettings(false,true);
 function qr(){
   const link=location.origin+location.pathname+M.invite(c,+$('recipient').value)+live.suffix();
   $('link').textContent=link;
   $('copied').textContent='';
   const code=qrcode(0,'M');
   code.addData(link,'Byte');code.make();
   const count=code.getModuleCount(),canvas=$('qr'),scale=8;
   canvas.width=canvas.height=(count+8)*scale;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle='#0e2927';
   for(let r=0;r<count;r++)for(let col=0;col<count;col++){
     if(code.isDark(r,col))ctx.fillRect((col+4)*scale,(r+4)*scale,scale,scale);
   }
 }
 $('invite').onclick=()=>{
   $('recipient').replaceChildren(new Option(t('Toda a turma','The whole group'),0),...options());
   qr();$('sharing').showModal();issued=true;save();
 };
 $('recipient').onchange=qr;
 $('copy').onclick=()=>copyText($('link').textContent,$('link'),$('copied'));

 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(key))}catch{}
 if(!M.valid(saved?.c))saved=null;
 if(guest){
   if(saved&&(saved.c.seed!==invitation.c.seed||!sameGame(invitation.c,saved.c)))saved=null;
   document.querySelector('.switch').hash=location.hash;
   document.querySelector('.skip').onclick=e=>{
     e.preventDefault();
     $('card').focus();
   };
 }else if(location.hash.startsWith('#b')){
   note(t('Convite inválido. Peça um novo link ao anfitrião. Você está no modo de organização.','Invalid invitation. Ask your host for a new link. You are in host mode.'));
 }
 start(invitation?.c||saved?.c||{theme:defaultTheme(),seed:M.seed(),max:75,rows:5,count:30,free:false,rule:'line'},saved);
 live.init();
 window.addEventListener('hashchange',e=>{
   if([e.newURL,e.oldURL].some(url=>/^#b[12]\./.test(new URL(url).hash)))location.reload();
 });
})();
