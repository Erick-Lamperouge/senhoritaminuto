'use strict';
// Calendar dates are midnight UTC values. Subtraction is independent of time
// zones, local clock changes and daylight saving time.
const Everyday=(()=>{
 const day=86400000;
 function date(iso){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso.startsWith('0000-'))return null;
   const value=new Date(iso+'T00:00:00Z');
   return Number.isFinite(+value)&&value.toISOString().slice(0,10)===iso?value:null;
 }
 function addMonths(from,count){
   const end=new Date(from);
   end.setUTCMonth(end.getUTCMonth()+count+1,0);
   end.setUTCDate(Math.min(from.getUTCDate(),end.getUTCDate()));
   return end;
 }
 function age(birth,when){
   if(when<birth)throw new RangeError('dates');
   let months=(when.getUTCFullYear()-birth.getUTCFullYear())*12+when.getUTCMonth()-birth.getUTCMonth();
   if(addMonths(birth,months)>when)months--;
   const years=Math.floor(months/12);
   const next=addMonths(birth,(years+1)*12);
   return {years,months:months%12,days:(when-addMonths(birth,months))/day,
     total:(when-birth)/day,toBirthday:(next-when)/day,next};
 }
 function span(start,end,inclusive){
   if(end<start)throw new RangeError('dates');
   const days=(end-start)/day+Number(inclusive);
   const first=start.getUTCDay()+(inclusive?0:1);
   let weekdays=Math.floor(days/7)*5;
   for(let i=0;i<days%7;i++){
     const n=(first+i)%7;if(n>0&&n<6)weekdays++;
   }
   return {days,weekdays,weekend:days-weekdays};
 }
 function percent(op,a,b){
   if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0)throw new RangeError('amount');
   if(op==='share'&&b===0||op==='change'&&a===0)throw new RangeError('zero');
   if(op==='discount'&&b>100)throw new RangeError('discount');
   switch(op){
     case 'discount':return a*(100-b)/100;
     case 'increase':return a*(100+b)/100;
     case 'part':return a*b/100;
     case 'share':return a/b*100;
     case 'change':return (b-a)/a*100;
     default:throw new RangeError('operation');
   }
 }
 function count(text,lang){
   const s=text.replace(/\r\n?/g,'\n').normalize('NFC');
   let chars=0,compact=0,words=0;
   if(typeof Intl.Segmenter==='function'){
     const tokens=new Intl.Segmenter(lang,{granularity:'word'});
     for(const item of tokens.segment(s))if(item.isWordLike)words++;
     const letters=new Intl.Segmenter(lang,{granularity:'grapheme'});
     for(const item of letters.segment(s)){chars++;if(!/^\s+$/u.test(item.segment))compact++}
   }else{
     words=(s.match(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu)||[]).length;
     for(const letter of s){chars++;if(!/\s/u.test(letter))compact++}
   }
   return {words,chars,compact,paragraphs:s.trim()?s.trim().split(/\n(?:[ \t]*\n)+/).length:0};
 }
 function address(raw){
   const value=raw.trim();
   if(!value||/[\u0000-\u0020\\]/.test(value))throw new RangeError('address');
   const url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);
   if(!['https:','http:'].includes(url.protocol)||url.username||url.password||!url.hostname.includes('.')||
      url.hostname.startsWith('.')||url.hostname.includes('..')||/^[\w+.-]+:(?!\/\/|\d)/.test(value))throw new RangeError('address');
   return url.href;
 }
 return {age,date,span,day,percent,count,address};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Everyday;

if(typeof document!=='undefined')(()=>{
 const form=el('work'),out=el('output'),copy=el('copy');
 const fmt=x=>x.toLocaleString(locale,{maximumFractionDigits:8});
 const pretty=d=>d.toLocaleDateString(locale,{timeZone:'UTC',dateStyle:'long'});
 const weekday=d=>d.toLocaleDateString(locale,{timeZone:'UTC',weekday:'long'});
 const dayCount=n=>fmt(n)+(n===1?t(' dia',' day'):t(' dias',' days'));
 const yearCount=n=>fmt(n)+(n===1?t(' ano',' year'):t(' anos',' years'));
 const monthCount=n=>fmt(n)+(n===1?t(' mês',' month'):t(' meses',' months'));
 let clip='',demo=false,timer,downloads=[];
 function today(){
   const d=new Date();
   return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 }
 function clean(){
   clearTimeout(timer);clearAnswer();clip='';
   for(const url of downloads)URL.revokeObjectURL(url);
   downloads=[];
   for(const f of form.querySelectorAll('[aria-invalid]')){
     f.removeAttribute('aria-invalid');el(f.id+'-err').textContent='';
   }
 }
 function warn(key,msg){
   const field=el(key);
   field.setAttribute('aria-invalid','true');el(key+'-err').textContent=msg;field.focus();
 }
 function result(head,main,rows,note=''){
   const heading=(demo?t('Exemplo · ','Example · '):'')+head;
   const dl=node('dl','','');
   for(const [name,value] of rows){
     const row=node('div','resultrow','');row.append(node('dt','',name),node('dd','',value));dl.append(row);
   }
   out.replaceChildren(node('h2','label',heading),node('p','big',main),dl);
   if(note)out.append(node('p','explain',note));
   clip=[heading+' — '+main,...rows.map(row=>row.join(' — ')),note].filter(Boolean).join('\n');
   copy.hidden=false;reveal();
 }
 function period(){
   const age=page==='idade',startId=age?'birth':'begin',endId=age?'asof':'until';
   const start=Everyday.date(el(startId).value);
   const badDay=t('Escolha uma data válida.','Enter a valid date.');
   if(!start)return warn(startId,badDay);
   if(!age&&el('operation').value!=='between'){
     const amount=el('offset').value.trim();
     if(!/^\d{1,7}$/.test(amount))return warn('offset',t('Use um número inteiro de dias, a partir de zero.','Use a whole number of days, starting at zero.'));
     const sign=el('operation').value==='add'?1:-1;
     const target=new Date(+start+sign*Number(amount)*Everyday.day);
     if(target.getUTCFullYear()<1||target.getUTCFullYear()>9999)return warn('offset',t('O ano do resultado precisa ficar entre 1 e 9999.','The result must fall between years 1 and 9999.'));
     result(t('Data final','Resulting date'),pretty(target),[[t('Dia da semana','Day of week'),weekday(target)],
       [t('Data inicial','Starting date'),pretty(start)],[t('Dias corridos','Calendar days'),(sign>0?'+':'−')+fmt(Number(amount))]]);
     return;
   }
   const end=Everyday.date(el(endId).value);
   if(!end)return warn(endId,badDay);
   if(end<start)return warn(endId,age?t('Escolha o dia do nascimento ou uma data posterior.','Use the birth date or a later date.'):t('A data final deve ser igual ou posterior à inicial.','Choose an end date on or after the start date.'));
   if(age){
     const a=Everyday.age(start,end);
     const parts=[yearCount(a.years),monthCount(a.months),dayCount(a.days)];
     result(t('Idade em ','Age on ')+pretty(end),parts[0]+', '+parts[1]+t(' e ',' and ')+parts[2],
       [[t('Dias vividos','Days lived'),fmt(a.total)],[t('Dia do nascimento','Born on'),weekday(start)],
        [t('Próximo aniversário','Next birthday'),pretty(a.next)],[t('Faltam','Time remaining'),dayCount(a.toBirthday)]],
       start.getUTCMonth()===1&&start.getUTCDate()===29?t('Em anos sem 29 de fevereiro, usamos 28 de fevereiro.','We use February 28 in non-leap years.'):'');
   }else{
     const include=el('inclusive').checked,a=Everyday.span(start,end,include);
     result(t('Dias corridos','Calendar days'),dayCount(a.days),
       [[t('De segunda a sexta','Monday to Friday'),dayCount(a.weekdays)],[t('Sábados e domingos','Saturdays and Sundays'),dayCount(a.weekend)],
        [t('Dia da semana da data final','End date falls on'),weekday(end)]],
       (include?t('O dia inicial entrou na conta.','The first day is included.'):t('O dia inicial ficou de fora.','The first day is excluded.'))+' '+t('Feriados não foram descontados.','Holidays are not excluded.'));
   }
 }
 const percentageFields={
   discount:[t('Preço original','Original price'),t('Desconto','Discount'),t('Preço com desconto','Discounted price')],
   increase:[t('Valor inicial','Starting value'),t('Aumento','Increase'),t('Valor com aumento','Increased value')],
   part:[t('Valor total','Total value'),t('Porcentagem','Percentage'),t('Parte do total','Part of the total')],
   change:[t('Valor inicial','Starting value'),t('Valor final','Final value'),t('Variação percentual','Percentage change')],
   share:[t('Parte','Part'),t('Total','Total'),t('Porcentagem do total','Percentage of the total')]
 };
 function percentage(){
   const op=el('operation').value;
   const input=[];
   for(const id of ['base','factor']){
     const s=el(id).value.trim();
     if(!/^\d{1,12}(?:[.,]\d{1,8})?$/.test(s))return warn(id,t('Digite só o número, sem separar milhares. Exemplo 1250,50.','Use a number without thousands separators, such as 1250.50.'));
     input.push(Number(s.replace(',','.')));
   }
   const [a,b]=input;
   if(op==='change'&&!a||op==='share'&&!b)return warn(op==='change'?'base':'factor',t('A base da divisão deve ser maior que zero.','The number to divide by must be greater than zero.'));
   if(op==='discount'&&b>100)return warn('factor',t('O desconto deve ficar entre 0% e 100%.','Enter a discount from 0% to 100%.'));
   const answer=Everyday.percent(op,a,b),unit=['share','change'].includes(op)?'%':'';
   const steps=[];
   if(op==='share')steps.push([t('Parte ÷ total × 100','Part ÷ total × 100'),fmt(a)+' ÷ '+fmt(b)+' × 100']);
   else if(op==='change'){
     steps.push([t('Diferença','Difference'),fmt(b-a)],[t('Diferença ÷ valor inicial × 100','Difference ÷ start × 100'),fmt(b-a)+' ÷ '+fmt(a)+' × 100']);
   }else{
     const part=Everyday.percent('part',a,b);
     steps.push([fmt(b)+'% '+t('de ','of ')+fmt(a),fmt(a)+' × '+fmt(b)+' ÷ 100 = '+fmt(part)]);
     if(op!=='part')steps.push([t('Conta final','Final calculation'),fmt(a)+(op==='discount'?' − ':' + ')+fmt(part)+' = '+fmt(answer)]);
   }
   result(percentageFields[op][2],fmt(answer)+unit,steps);
 }
 function writing(submit=false){
   const raw=el('text').value,stats=el('counts');
   stats.replaceChildren();
   if(raw.length>250000){
     const msg=t('O texto passou de 250 mil caracteres. Conte em partes menores.','Your text exceeds 250,000 characters. Count smaller sections.');
     if(submit)warn('text',msg);else stats.append(node('p','over',msg));
     return;
   }
   if(submit&&!raw.trim())return warn('text',t('Digite ou cole o texto que deseja contar.','Type or paste text to count.'));
   const data=Everyday.count(raw,locale);
   const labels={words:t('Palavras','Words'),chars:t('Caracteres','Characters'),compact:t('Sem espaços','No spaces')};
   for(const key of Object.keys(labels)){
     const label=node('span','','');label.append(node('b','',fmt(data[key])),labels[key]);stats.append(label);
   }
   const s=el('limit').value.trim(),key=el('metric').value;
   let note='';
   if(s){
     if(!/^\d{1,9}$/.test(s)){
       const msg=t('Use um limite inteiro, por exemplo 500.','Enter a whole number, such as 500.');
       if(submit)warn('limit',msg);else stats.append(node('p','over',msg));
       return;
     }
     const n=Number(s)-data[key],unit=key==='words'?(Math.abs(n)===1?t(' palavra',' word'):t(' palavras',' words')):(Math.abs(n)===1?t(' caractere',' character'):t(' caracteres',' characters'));
     note=n===0?t('Você chegou ao limite.','Right at the limit.'):n<0?t('Corte ','Cut ')+fmt(-n)+unit+'.':fmt(n)+unit+t(' até o limite.',' left.');
     stats.append(node('p',n<0?'over':'',note));
   }
   if(submit)result(t('Contagem do texto','Text count'),fmt(data.words)+(data.words===1?t(' palavra',' word'):t(' palavras',' words')),
       [[t('Caracteres com espaços','Characters with spaces'),fmt(data.chars)],
        [t('Caracteres sem espaços','Characters without spaces'),fmt(data.compact)],
        [t('Parágrafos','Paragraphs'),fmt(data.paragraphs)]],note);
 }
 function qr(){
   const link=el('kind').value==='url';
   let content=el('text').value;
   if(!content.trim())return warn('text',t('Preencha o conteúdo do código.','Enter content for the code.'));
   if(link){
     try{content=Everyday.address(content)}
     catch{return warn('text',t('Use um endereço de site, como https://senhoritaminuto.com.br/','Enter a website address, such as https://senhoritaminuto.com.br/'))}
   }
   const bytes=s=>Array.from(new TextEncoder().encode(s));
   if(content.length>1200||bytes(content).length>1200)return warn('text',t('O conteúdo é longo demais. Tente um texto ou link menor.','This is too long. Try a shorter text or link.'));
   const code=qrcode(0,'M');
   qrcode.stringToBytes=bytes;
   code.addData(content,'Byte');code.make();
   // Draw whole modules, with four white modules on every side. Only fixed
   // paths and integer coordinates are written to the SVG, never input markup.
   const modules=code.getModuleCount(),size=modules+8,pixel=Math.ceil(1200/size);
   const canvas=document.createElement('canvas');canvas.width=canvas.height=pixel*size;
   canvas.setAttribute('role','img');canvas.setAttribute('aria-label',t('Seu QR Code','Your QR code'));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle='#000';const marks=[];
   for(let row=0;row<modules;row++)for(let col=0;col<modules;col++)if(code.isDark(row,col)){
     const x=col+4,y=row+4;
     ctx.fillRect(x*pixel,y*pixel,pixel,pixel);
     marks.push('M'+x+' '+y+'h1v1h-1z');
   }
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="'+canvas.width+'" height="'+canvas.height+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+marks.join('')+'"/></svg>';
   const box=node('div','qr-result',''),links=node('div','','');
   box.append(canvas,links);
   const download=(name,href,cls)=>{
     const a=node('a',cls,t('Baixar ','Download ')+name);a.download='qr-code.'+name.toLowerCase();a.href=href;links.append(a);
   };
   links.append(node('h2','big',t('Seu QR Code está pronto','Your QR code is ready')),node('p','qr-content',content));
   download('PNG',canvas.toDataURL('image/png'),'primary');
   const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));downloads.push(url);
   download('SVG',url,'outline');
   out.replaceChildren(box,node('p','explain',t('Teste com a câmera antes de imprimir. Quem escanear poderá ler o conteúdo.','Scan it with a camera before printing. Anyone who scans the code can read it.')));
   reveal();
 }
 function adjust(){
   if(page==='datas'){
     const between=el('operation').value==='between';
     el('end-field').hidden=el('inclusive-field').hidden=!between;el('offset-field').hidden=between;
     el('until').disabled=!between;el('offset').disabled=between;
   }else if(page==='porcentagem'){
     const op=el('operation').value,[a,b]=percentageFields[op];
     form.querySelector('[for=base]').textContent=a;form.querySelector('[for=factor]').textContent=b;
     const asRate=!['share','change'].includes(op);
     el('factor-unit').textContent=asRate?'%':'';
     el('base').placeholder=op==='share'?'30':'150';el('factor').placeholder=asRate?'20':'120';
   }else if(page==='qr'){
     const link=el('kind').value==='url';
     form.querySelector('[for=text]').textContent=link?t('Link do site','Website link'):t('Texto','Text');
     el('text-hint').textContent=link?t('Cole o link. Quem escanear vai direto ao endereço informado.','Paste the link. People who scan it go directly to your address.'):t('Qualquer pessoa que vir o código poderá ler o texto.','Anyone who sees the code can read the text.');
     el('text').inputMode=link?'url':'text';
     el('text').placeholder=link?'https://senhoritaminuto.com.br/':t('Escreva aqui','Type here');
   }
 }
 function initial(){
   if(page==='idade')el('asof').value=today();
   if(page==='datas')el('begin').value=today();
   if(page==='palavras')writing();
   adjust();
 }
 const examples={
   idade:{birth:'1996-06-15',asof:'2026-12-20'},
   datas:{operation:'between',begin:'2026-12-21',until:'2026-12-25'},
   porcentagem:{operation:'discount',base:'150',factor:'20'},
   qr:{kind:'url',text:'https://senhoritaminuto.com.br/util/'},
   palavras:{text:t('Uma ideia de cada vez.\n\nNeste espaço, cada palavra conta.','One idea at a time.\n\nEvery word counts here.'),limit:'20'}
 };
 function calculate(){
   clean();
   if(page==='idade'||page==='datas')period();
   if(page==='porcentagem')percentage();
   if(page==='palavras')writing(true);
   if(page==='qr')try{qr()}catch{warn('text',t('Não foi possível criar a imagem. Recarregue a página ou use um texto menor.','Could not create the image. Refresh or try shorter text.'))}
 }
 form.oninput=()=>{
   demo=false;clean();adjust();
   if(page==='palavras')timer=setTimeout(()=>writing(),100);
 };
 form.onsubmit=e=>{e.preventDefault();calculate()};
 form.onreset=event=>{
   // Restore the controls and their dependent labels in the same event.
   // Native reset runs after this handler and does not emit input events.
   event.preventDefault();
   demo=false;clean();
   for(const field of form.querySelectorAll('input,textarea,select')){
     if(field.type==='checkbox')field.checked=field.defaultChecked;
     else if(field.tagName==='SELECT'){
       const index=Array.from(field.options).findIndex(option=>option.defaultSelected);
       field.selectedIndex=Math.max(0,index);
     }else field.value=field.defaultValue;
   }
   initial();
 };
 el('example').onclick=()=>{
   for(const [id,value] of Object.entries(examples[page]))el(id).value=value;
   if(page==='datas')el('inclusive').checked=false;
   demo=true;adjust();calculate();
 };
 copy.onclick=()=>copyText(clip,out,el('copied'));
 window.addEventListener('pagehide',e=>{if(!e.persisted)for(const url of downloads)URL.revokeObjectURL(url)});
 initial();
})();
