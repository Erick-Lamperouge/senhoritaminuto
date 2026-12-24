'use strict';
(()=>{
 const M=BingoModel,$=id=>el('bg-'+id),desk=document.querySelector('.desk');
 const envelope=BingoLive.split(location.hash);
 const invitation=M.read(envelope.hash),guest=!!invitation;
 if(guest)invitation.view=envelope.view;
 const key='mu-bingo-v1-'+(guest?invitation.c.seed:'host');
 const label=n=>t('Cartela ','Card ')+String(n).padStart(2,'0');
 const options=()=>cards.map((_,i)=>new Option(label(i+1),i+1));
 const themeName=()=>document.querySelector('[data-theme="'+c.theme+'"] span').textContent;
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
   for(const id of ['caller','toolbar','themes'])$(id).hidden=guest;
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
   const quantity=c.count+t(c.count===1?' cartela':' cartelas',c.count===1?' card':' cards');
   $('overview').textContent='5 × '+c.rows+' · '+M.range(c)+' · '+quantity;
   $('summary').textContent=[themeName(),'5 × '+c.rows,M.range(c),quantity,pattern(),c.seed.slice(0,6).toUpperCase()].join(' · ');
 }
 for(const b of $('themes').children)b.onclick=()=>{setTheme(b.dataset.theme);save()};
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
   $('numbers').replaceChildren(...Array.from({length:c.max},(_,i)=>{
     const n=M.start(c)+i;
     const item=node('span',called.has(n)?'bg-hit':'',n);
     if(called.has(n))item.setAttribute('aria-label',t('Sorteado ','Called ')+n);
     return item;
   }));
   $('total').textContent=$('progress').textContent+' · '+(c.max-called.size)+t(' restantes',' left');
   $('order').textContent=t('Ordem do sorteio','Draw order')+' · '+([...called].join(', ')||'—');
   if(!$('history').open)$('history').showModal();
 };
 function bigScreen(on){
   $('board').classList.toggle('bg-big',on);
   document.body.classList.toggle('bg-presenting',on);
   $('exit').hidden=!on;
   $('ticket').hidden=on;
   $('screen').hidden=on;
   for(const e of document.querySelectorAll('body > header,body > footer,.pitch,.tool-nav,#bg-toolbar,#bg-themes,#bg-notes,main > :not(.desk)'))e.inert=on;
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
 function pending(){
   return {...c,rows:+$('rows').value,max:$('max').valueAsNumber,count:$('count').valueAsNumber,
     rule:$('rule').value,free:$('free').checked,first:$('organize').checked?+$('start').value:undefined};
 }
 const sameGame=(next,current=c)=>['rows','max','first','free','rule'].every(field=>next[field]===current[field]);
 function calculate(){
   $('free').disabled=$('rows').value!=='5';
   if($('free').disabled)$('free').checked=false;
   const next=pending(),k=M.size(next),possible=M.total(next),ordered=next.first!==undefined;
   $('order-options').hidden=!ordered;
   $('max-label').textContent=ordered?t('Total de números','Total numbers'):t('Números de 1 até','Numbers from 1 to');
   $('ranges').replaceChildren(...(ordered&&possible?letters(next):[]));
   $('rule-note').textContent=next.rule==='full'?t('Marque todos os números.','Mark every number.'):
     next.rule==='corners'?t('Marque os quatro cantos da cartela.','Mark the four corner squares.'):
     next.rows===5?t('Vale uma linha na horizontal, vertical ou diagonal.','Complete a row, column or main diagonal.'):
     t('Vale uma linha na horizontal ou vertical.','Complete a row or column.');
   $('max').min=k;
   const max=M.limit(next);
   $('count').max=max||100;
   $('capacity').textContent=max===1?t('Só 1 cartela com estes números','Only 1 card with these numbers'):
     max?t('Até ','Up to ')+max+t(' cartelas neste jogo',' cards in this game'):'';
   $('possible').textContent=possible?possible.toLocaleString(locale)+
     (possible===1n?t(' cartela possível',' possible card'):t(' cartelas possíveis',' possible cards')):'—';
   const presets=[...document.querySelectorAll('[data-max]')];
   for(const b of presets){
     b.setAttribute('aria-pressed',String(+b.dataset.max===next.max));
     b.textContent=ordered?b.dataset.max:'1–'+b.dataset.max;
   }
   const totals=new Set(presets.map(b=>+b.dataset.max));
   if(possible)totals.add(next.max);
   $('compare').replaceChildren(...[...totals].map(n=>{
     const sample={...next,max:n};
     const item=node('div','',M.total(sample).toLocaleString(locale));
     item.prepend(node('b','',M.range(sample)));
     return item;
   }));
   $('invalid').textContent=!possible?t('Escolha um número inteiro de ','Enter a whole number from ')+k+t(' a 200.',' to 200.'):
     !M.valid(next)?(max===1?t('Com essa faixa só cabe 1 cartela.','Only 1 card is possible for this range.'):
     t('Escolha de 1 a ','Choose 1 to ')+max+t(' cartelas por rodada.',' cards per round.')):'';
   const valid=M.valid(next),keep=sameGame(next),changed=c.count!==next.count;
   $('fit-count').hidden=!max||valid;
   const suggested=next.count>max?max:1;
   $('fit-count').textContent=t('Usar ','Use ')+suggested+t(suggested===1?' cartela':' cartelas',suggested===1?' card':' cards');
   $('fit-count').onclick=()=>{$('count').value=suggested;calculate()};
   $('count').setAttribute('aria-invalid',String(!!max&&!valid));
   $('max').setAttribute('aria-invalid',String(!possible));
   $('create').disabled=$('setup-print').disabled=!valid;
   $('create').textContent=!keep?t('Gerar cartelas','Make cards'):changed?t('Aplicar','Apply'):t('Voltar ao jogo','Back to game');
   $('setup-print').querySelector('span').textContent=!keep?t('Gerar e imprimir','Make and print'):changed?t('Aplicar e imprimir','Apply and print'):t('Imprimir','Print');
   $('new-cards').hidden=!valid||!keep||changed;
   $('change-note').textContent=!valid?'':!keep?
     t('Novas cartelas vão substituir as atuais. O sorteio volta ao início e o convite muda.','New cards will replace the current ones. The draw will restart and the invitation will change.'):
     !changed?t('Em Imprimir, você pode escolher outra quantidade.','You can choose a different quantity in Print.'):
     next.count<c.count?t('O sorteio vai conferir até a cartela nº ','The draw will check up to card #')+next.count+t('. As cartelas mantêm os mesmos números.','. The cards keep their numbers.'):
     t('As novas cartelas entram no fim. As atuais e o sorteio continuam iguais.','New cards go at the end. The current cards and draw stay the same.');
 }
 $('settings').onclick=()=>{
   for(const name of ['rows','rule','max','count'])$(name).value=c[name];
   $('free').checked=c.free;
   $('organize').checked=c.first!==undefined;
   $('start').value=c.first??0;
   calculate();$('setup').showModal();$('setup').scrollTop=0;
 };
 $('setup').oninput=calculate;
 for(const b of document.querySelectorAll('[data-max]'))b.onclick=()=>{$('max').value=b.dataset.max;calculate()};
 function applySettings(print,fresh=false){
   const next=pending();
   if(!M.valid(next))return calculate();
   const keep=!fresh&&sameGame(next);
   function create(){
     $('setup').close();
     if(!keep){
       if(live.open())live.stop();
       start({...next,seed:M.seed()});
     }else if(c.count!==next.count){
       resize(next.count);
       paper.reset(true);
     }
     if(print)$('print').click();
     else $('settings').focus({preventScroll:true});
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
