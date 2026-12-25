'use strict';
const work=el('work'),format=el('format'),picker=el('files'),drop=el('drop');
let list=[],version=0,url='',busy=false;
const size=n=>n<1000?n+' B':(n<1e6?(n/1e3).toLocaleString(locale,{maximumFractionDigits:1})+' kB':(n/1e6).toLocaleString(locale,{maximumFractionDigits:2})+' MB');
const solo=k=>['txt','docx','xlsx','csv'].includes(k);
const kind=f=>!f?'':/\.xlsx$/i.test(f.name)?'xlsx':/\.csv$/i.test(f.name)?'csv':/\.docx$/i.test(f.name)?'docx':/\.txt$/i.test(f.name)?'txt':/\.pdf$/i.test(f.name)?'pdf':/\.(png|jpe?g|webp)$/i.test(f.name)?'image':'other';
const hints={
 merge:t('Um PDF na ordem da lista. Use PDFs simples, sem formulários ou assinaturas. Links e anotações não são transferidos.','One PDF in list order. Use simple PDFs without forms or signatures. Links and annotations are not copied.'),
 extract:t('Use páginas separadas por vírgula ou intervalos. O novo PDF não transfere links, comentários ou assinaturas.','Enter pages separated by commas or ranges. Links, comments and signatures are not transferred.'),
 reduce:t('Para PDFs de fotos ou digitalizações. Cria uma cópia em imagens. Texto pesquisável, links, assinaturas, anotações e formulários não serão preservados. Até 50 páginas. Guarde o original.','For photos or scanned PDFs. Produces an image-only copy. Searchable text, links, signatures, annotations and forms are lost. Up to 50 pages. Keep the original.'),
 docx:t('Somente o texto selecionável. Sem imagens, formatação original ou reconhecimento de fotos. A ordem pode mudar em textos com colunas.','Selectable text only. No images, original layout or scan recognition. Text order may change in columns.'),
 small:t('Gera uma cópia JPG. A qualidade e as dimensões podem diminuir. Transparências ficam brancas.','Creates a JPG copy. Quality and dimensions may decrease. Transparent areas turn white.'),
};
// One definition drives the menu, preview, submit button and download extension.
function choices(type,many){
 const option=(ext,label,action=label)=>({ext,label,action});
 const as=ext=>t('Converter para ','Convert to ')+ext;
 const image=ext=>option(ext.toLowerCase(),type==='pdf'
   ? t('Converter página em ','Convert page to ')+ext
   : as(ext),as(ext));
 if(!type)return {none:option('',t('Escolha um arquivo primeiro','Choose a file first'),t('Converter arquivo','Convert file'))};
 if(type==='docx')return {pdf:option('pdf',as('PDF')),txt:option('txt',t('Extrair texto em TXT','Extract text to TXT'))};
 if(type==='txt')return {pdf:option('pdf',as('PDF')),docx:option('docx',as('Word (.docx)'))};
 const excel=option('xlsx',as('Excel (.xlsx)'),as('Excel'));
 const csv=option('csv',as('CSV'));
 if(type==='xlsx')return {pdf:option('pdf',as('PDF')),csv};
 if(type==='csv')return {xlsx:excel,pdf:option('pdf',as('PDF'))};
 if(type==='image'){
  const pdf=option('pdf',many?t('Juntar fotos em PDF','Combine photos into PDF'):as('PDF'),many?t('Gerar PDF','Create PDF'):as('PDF'));
  return many?{pdf}:{
    pdf,small:option('jpg',t('Reduzir foto em JPG','Compress photo to JPG'),t('Reduzir foto','Compress photo')),
    jpg:image('JPG'),png:image('PNG'),webp:image('WebP')
  };
 }
 if(many)return {merge:option('pdf',t('Juntar PDFs','Merge PDFs'))};
 return {
   docx:option('docx',t('Converter em Word (só texto)','Convert to Word (text only)'),as('Word')),
   xlsx:excel,csv,
   reduce:option('pdf',t('Reduzir tamanho do PDF','Compress PDF'),t('Reduzir PDF','Compress PDF')),
   extract:option('pdf',t('Extrair páginas em PDF','Extract pages to PDF'),t('Extrair páginas','Extract pages')),
   jpg:image('JPG'),png:image('PNG'),webp:image('WebP'),
   jpgzip:option('zip',t('Todas as páginas em JPG (ZIP)','All pages to JPG (ZIP)'),t('Gerar imagens JPG','Create JPG images')),
   pngzip:option('zip',t('Todas as páginas em PNG (ZIP)','All pages to PNG (ZIP)'),t('Gerar imagens PNG','Create PNG images')),
   txt:option('txt',t('Extrair texto em TXT','Extract text to TXT'),t('Extrair texto','Extract text'))
 };
}
let outputs={},mode='all',disposePreview=()=>{};
const route=el('route'),allInputs=picker.accept;
const labels={pdf:'PDF',xlsx:'Excel (XLSX)',csv:'CSV',docx:'Word (DOCX)',image:t('Fotos','Photos'),txt:'TXT'};
const accept={pdf:'.pdf,application/pdf',docx:'.docx',image:'.jpg,.jpeg,.webp,.png,image/jpeg,image/png,image/webp',xlsx:'.xlsx',csv:'.csv,text/csv',txt:'.txt,text/plain'};
const preset={word:'docx:pdf',pdf:'pdf:docx',image:'image:pdf',excel:'pdf:xlsx'};
const capacity=Number(el('file-limit').dataset.mb)*1e6;
const byteLimit=type=>type==='txt'?800000:type==='csv'?2e6:capacity;
const totalBytes=files=>files.reduce((n,file)=>n+file.size,0);
const general=[el('file-tip').textContent,el('file-limit').textContent];
const tips={
 'docx:pdf':[t('Um DOCX de até 100 MB. Mantém negrito, itálico e imagens JPG e PNG.','One DOCX up to 100 MB. Supports bold, italics and JPG and PNG images.'),
      t('Tabelas viram texto. A paginação pode mudar. Cabeçalhos e rodapés ficam de fora.','Pagination may change. Tables become text. Headers and footers are omitted.')],
 'pdf:docx':[t('Um PDF com texto selecionável, até 100 MB e 200 páginas.','One PDF with selectable text, up to 100 MB and 200 pages.'),
      t('O Word recebe apenas texto. Imagens e digitalizações não são transcritas.','Word receives text only. Images and scans are not transcribed.')],
 'image:pdf':[t('Até dez fotos em JPG, PNG ou WebP, com 100 MB no total.','Up to ten JPG, PNG or WebP photos, 100 MB total.'),
      t('Cada foto ocupa uma página A4. Você pode mudar a ordem.','Each photo fills one A4 page. You can change the order.')],
 'pdf:xlsx':[t('Escolha um PDF com tabela e texto selecionável, até 50 páginas e 100 MB.','Choose a PDF with a selectable table, up to 50 pages and 100 MB.'),
      t('As colunas são estimadas pelo espaçamento. Digitalizações precisam de OCR.','Columns are estimated from spacing. Scanned pages need OCR.')],
 'pdf:merge':[t('Escolha de dois a dez PDFs, até 100 MB no total.','Select two to ten PDFs, up to 100 MB total.'),hints.merge]
};
tips['pdf:csv']=tips['pdf:xlsx'];
for(const [key,label] of Object.entries(labels)){
 const group=document.createElement('optgroup');group.label=label;
 const items=choices(key,false);
 if(key==='pdf')Object.assign(items,choices(key,true));
 for(const [dest,opt] of Object.entries(items)){
   const simple={docx:'Word (DOCX)',xlsx:'Excel (XLSX)',csv:'CSV',pdf:'PDF',txt:'TXT',jpg:'JPG',png:'PNG',webp:'WebP',jpgzip:'JPG (ZIP)',pngzip:'PNG (ZIP)'};
   const title=simple[dest]?label+' → '+simple[dest]:opt.label;
   group.append(new Option(title,key+':'+dest));
 }
 route.append(group);
}
function selection(){return mode==='more'?route.value:preset[mode]||''}
function changeMode(key){
 mode=key;
 for(const b of work.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===key));
 el('other-formats').hidden=key!=='more';
 if(key!=='more')route.value='';
 const choice=selection(),[source]=choice.split(':');
 const info=choice?[t('Formato de origem — ','Input format — ')+labels[source],
       source==='xlsx'?t('Até 100 MB. Uma aba visível por vez, sem gráficos.','Up to 100 MB. One visible sheet at a time, without charts.'):
       source==='csv'?t('CSV em UTF-8 de até 2 MB, com vírgula, ponto e vírgula ou tabulação.','Up to 2 MB of UTF-8 CSV with commas, semicolons or tabs.'):
       source==='txt'?t('TXT em UTF-8 de até 800 kB e 180 mil caracteres.','Up to 800 kB and 180,000 characters of UTF-8 text.'):
       t('Limite de 100 MB por conversão.','Up to 100 MB per conversion.')]:general;
 [el('file-tip').textContent,el('file-limit').textContent]=tips[choice]||info;
 picker.accept=accept[source]||allInputs;
 picker.multiple=!source||source==='image'&&choice==='image:pdf'||choice==='pdf:merge';
 el('sample').hidden=!!choice&&choice!=='docx:pdf';
 el('failure').textContent='';
}
route.onchange=()=>changeMode('more');
for(const button of work.querySelectorAll('[data-mode]'))button.onclick=()=>changeMode(mode===button.dataset.mode?'all':button.dataset.mode);
el('sample').onclick=()=>{
 const doc=FilesLocal.docx(t('Meu primeiro PDF\n\nEste é um exemplo do Minuto Útil.\nConfira a prévia e faça o download se quiser.','My first PDF\n\nThis is a sample from Minuto Útil.\nPreview it and download a copy if you like.'));
 choose([new File([doc],t('exemplo.docx','sample.docx'),{type:doc.type})]);
 format.focus();
};
function updatePreview(){
 const result=outputs[format.value], preview=el('conversion');
 preview.replaceChildren();
 preview.hidden=!list.length;
 if(list.length){
  const input=kind(list[0])==='image'&&list.length>1?t('Fotos','Photos'):list[0].name.split('.').pop().toUpperCase();
  preview.append(node('span','',input),node('span','', '→'),node('strong','',format.value.endsWith('zip')?format.value.slice(0,3).toUpperCase()+' (ZIP)':result.ext.toUpperCase()));
  const arrow=preview.children[1];
  arrow.setAttribute('aria-hidden','true');
  preview.lastElementChild.setAttribute('aria-label',t('Saída em ','Output as ')+result.ext.toUpperCase());
 }
 running(false);
}
function running(value){
 busy=value;el('go').disabled=value||!list.length;
 el('go').textContent=value?t('Convertendo…','Converting…'):outputs[format.value].action;
 format.disabled=value||!list.length;picker.disabled=value;work.setAttribute('aria-busy',String(value));
 for(const f of work.querySelectorAll('#selection button,#options input,#options select'))f.disabled=value;
}
function discard(){
 version++;disposePreview();disposePreview=()=>{};running(false);if(url)URL.revokeObjectURL(url);
 url='';el('answer').hidden=true;clearAnswer();el('failure').textContent='';
}
function fail(msg){el('failure').textContent=msg;el('failure').focus()}
function options(){
 const area=el('options'),k=kind(list[0]),v=format.value;
 area.replaceChildren();
 function extra(name,value,mode='numeric'){
  const field=node('div','field',''),label=node('label','',name),box=node('div','inputbox','');
  label.htmlFor='extra';const input=document.createElement('input');
  input.id='extra';input.type='text';input.inputMode=mode;input.maxLength=200;input.value=value;input.autocomplete='off';box.append(input);field.append(label,box);area.append(field);
 }
 const tablePDF=t('A4 com até 12 colunas. A primeira linha se repete como cabeçalho.','A4 with up to 12 columns. The first row repeats as a header.');
 const csvNote=t('CSV em UTF-8 com ponto e vírgula. Expressões que parecem fórmulas recebem um apóstrofo.','UTF-8 CSV with commas. Formula-like expressions are prefixed with an apostrophe.');
 let hint=hints[v];
 if(!list.length)hint='';
 else if(k==='docx')hint=v==='txt'
   ? t('Extrai o texto dos parágrafos, sem fotos ou estilos.','Extracts paragraph text without pictures or styles.')
   : t('Estilos básicos e imagens JPG e PNG. Tabelas viram texto. Cabeçalhos e rodapés ficam de fora. Confira a paginação na prévia.','Basic styles and JPG and PNG images. Tables become text. Headers and footers are omitted. Check pagination in the preview.');
 else if(k==='txt')hint=t('Use um TXT em UTF-8 de até 180 mil caracteres e 4.500 linhas.','Use a UTF-8 TXT file of up to 180,000 characters and 4,500 lines.');
 else if(k==='xlsx'){
  extra(t('Número da aba visível, da esquerda para a direita','Visible sheet number, from left to right'),'1');
  hint=t('Somente valores salvos. Sem gráficos, estilos ou linhas e colunas ocultas. ','Saved values only. Charts, styles, hidden rows and hidden columns are omitted. ')+(v==='pdf'?tablePDF:csvNote);
 }
 else if(k==='csv'){
  const field=node('div','field',''),label=node('label','',t('Separador do CSV','CSV delimiter')),select=document.createElement('select');
  label.htmlFor='extra';select.id='extra';
  for(const [id,name] of Object.entries({auto:t('Automático','Automatic'),semi:t('Ponto e vírgula','Semicolon'),comma:t('Vírgula','Comma'),tab:t('Tabulação','Tab')}))select.add(new Option(name,id));
  field.append(label,select);area.append(field);
  hint=t('Use CSV em UTF-8. ','Use UTF-8 CSV. ')+(v==='pdf'?tablePDF:t('As células serão salvas como texto, inclusive códigos com zeros à esquerda.','Cells are stored as text to preserve leading zeroes.'));
 }
 else if(k==='pdf'){
  if(v==='xlsx'||v==='csv')hint=t('Até 50 páginas com texto selecionável. Confira as colunas e os valores. Sem OCR. ','Up to 50 pages with selectable text. Check the columns and values. No OCR. ')+(v==='csv'?csvNote:t('As células serão salvas como texto.','Cells are stored as text.'));
  if(v.endsWith('zip'))hint=t('Um ZIP com uma imagem por página, até 50 páginas e 45 MB de saída.','One ZIP with one image per page. Up to 50 pages and 45 MB of output.');
  if(v==='extract')extra(t('Páginas para manter, como 1, 3-5','Pages to keep, such as 1, 3-5'),'1','text');
  if(v==='txt')hint=hints.docx;
  if(['png','jpg','webp'].includes(v)){extra(t('Número da página','Page number'),'1');hint=t('Salva uma página por vez como imagem.','Save one PDF page as an image.')}
  if(v==='reduce'){
    const field=node('div','field',''),label=node('label','',t('Nível de redução','Compression level')),select=document.createElement('select');
    label.htmlFor='extra';select.id='extra';
    select.add(new Option(t('Equilibrada','Balanced'),'normal'));select.add(new Option(t('Maior redução','Smaller file'),'strong'));field.append(label,select);area.append(field);
  }
 }else if(v==='small')extra(t('Tamanho máximo em kB, de 20 a 10.000','Maximum kB, from 20 to 10,000'),'500');
 else if(v==='pdf')hint=t('Cada foto vira uma página A4. Áreas transparentes ficam brancas.','One A4 page per image. Transparent areas turn white.');
 else hint=v==='jpg'
   ? t('O JPG usa fundo branco no lugar da transparência. Se for uma animação, só o primeiro quadro será salvo.','JPG replaces transparency with white. For animations only the first frame is saved.')
   : t('A transparência é preservada. Em animações, só o primeiro quadro será salvo.','Transparency is preserved. For animations only the first frame is saved.');
 el('description').textContent=hint;updatePreview();
}
function showList(){
 const items=el('selection');items.replaceChildren();
 if(list.length)items.append(node('strong','',list.length===1?t('Arquivo escolhido','Selected file'):t('Ordem das páginas','Page order')));
 list.forEach((file,i)=>{
  const line=node('div','item',''),name=node('span','',(list.length>1?(i+1)+'. ':'')+file.name+' ('+size(file.size)+')');
  const button=(txt,fn)=>{
    const b=node('button','',txt);b.type='button';b.setAttribute('aria-label',txt+' '+file.name);
    b.onclick=()=>{discard();fn();showList();picker.focus()};return b;
  };
  line.append(name);
  if(i>0)line.append(button(t('Subir','Move up'),()=>{[list[i-1],list[i]]=[list[i],list[i-1]]}));
  line.append(button(t('Retirar','Remove'),()=>list.splice(i,1)));items.append(line)
 });
 const bytes=totalBytes(list);
 if(bytes>25e6){
   const help=t('A conversão pode demorar. Se o aparelho ficar lento, divida em partes.','This may take a while. If your device slows down, try smaller batches.');
   items.append(node('p','batch-note',size(bytes)+' '+t('de 100 MB. ','of 100 MB. ')+help));
 }
 const k=kind(list[0]),many=list.length>1;
 work.classList.toggle('has-files',!!k);
 el('answer').hidden=true;
 if(!k)changeMode(mode);
 el('pick').querySelector('strong span').textContent=!k?t('Escolher arquivos','Choose files'):solo(k)?t('Trocar arquivo','Replace file'):t('Adicionar arquivos','Add files');
 outputs=choices(k,many);
 format.replaceChildren(...Object.entries(outputs).map(([value,item])=>new Option(item.label,value)));
 const [src,dest]=selection().split(':');
 if(src===k&&Object.hasOwn(outputs,dest))format.value=dest;
 if(k){picker.accept=allInputs;picker.multiple=true}
 options();
}
function choose(input){
 if(busy)return;
 const next=Array.from(input);picker.value='';
 if(!next.length)return;
 discard();const k=kind(next[0]);
 if(next.some(f=>kind(f)==='other'||!f.size))return fail(t('Escolha um PDF, JPG, PNG, WebP, TXT, DOCX, CSV ou XLSX válido. Salve DOC e XLS como DOCX e XLSX.','Choose a valid PDF, JPG, PNG, WebP, TXT, DOCX, CSV or XLSX. Save DOC and XLS as DOCX and XLSX first.'));
 if(next.some(f=>kind(f)!==k)||solo(k)&&next.length>1)return fail(t('Escolha só fotos, só PDFs ou um único documento ou planilha.','Choose images only, PDFs only or a single document or spreadsheet.'));
 const [src,dest]=selection().split(':');
 if(!list.length&&src&&src!==k)return fail(t('Para este atalho, escolha um arquivo do tipo ','For this shortcut, choose a file of type ')+labels[src]+'.');
 if(!list.length&&dest==='merge'&&next.length<2)return fail(t('Selecione pelo menos dois PDFs juntos.','Select at least two PDFs together.'));
 if(!list.length&&dest&&next.length>1&&!['merge','pdf'].includes(dest))return fail(t('Escolha apenas um arquivo para esta conversão.','Select one file for this conversion.'));
 const all=k===kind(list[0])&&!solo(k)?[...list,...next]:next;
 if(all.length>10)return fail(t('Junte até 10 fotos ou 10 PDFs por vez.','Combine up to 10 photos or 10 PDFs at a time.'));
 if(totalBytes(all)>byteLimit(k)){
   if(k==='txt')return fail(t('Divida o TXT em partes de até 800 kB e 180 mil caracteres.','Split your TXT into parts up to 800 kB and 180,000 characters.'));
   if(k==='csv')return fail(t('Divida o CSV em arquivos de até 2 MB.','Split the CSV into files of up to 2 MB.'));
   return fail(t('O total passa de 100 MB. Escolha um arquivo menor ou divida em partes.','The total exceeds 100 MB. Choose a smaller file or split the batch.'));
 }
 list=all;showList();
}
picker.onchange=()=>choose(picker.files);
format.onchange=()=>{discard();options()};
el('options').oninput=()=>discard();
for(const event of ['dragover','dragenter','drop','dragleave']){
 drop.addEventListener(event,e=>{e.preventDefault();drop.classList.toggle('over',event==='dragover'||event==='dragenter');if(event==='drop')choose(e.dataTransfer.files)})
}
work.onreset=e=>{e.preventDefault();discard();picker.value='';list=[];changeMode('all');showList()};
// Keep the table local, render a bounded sample as text and dispose it on reset.
function renderTable(out,{sample,count,cols}){
 const details=node('details','sheet-preview','');
 const title=t('Conferir tabela','Check table');
 const summary=node('summary','',title);
 const caption=t('Linhas exibidas de 1 a ','Showing rows 1 to ')+sample.length+t(' de ',' of ')+count+'.';
 const frame=node('div','sheet-scroll','');
 frame.tabIndex=0;frame.setAttribute('role','region');frame.setAttribute('aria-label',title);
 const table=node('table','','');
 table.append(node('caption','',caption));
 for(const row of sample){
   const tr=table.insertRow();
   for(let k=0;k<cols;k++)tr.insertCell().textContent=row[k]??'';
 }
 frame.append(table);details.append(summary,frame);out.append(details);
}
work.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 discard();if(!list.length){fail(t('Escolha o arquivo primeiro.','Choose a file first.'));picker.focus();return}
 const req=version,alive=()=>req===version,target=format.value,source=list.slice(),x=el('extra')?.value.trim()||'';
 let skipped=false,table;
 const blank=[];
 const opts={tablePreview:(sample,count,cols)=>{table={sample,count,cols}},sheet:x,separator:x,blankPage:i=>blank.push(i),imageNotice:()=>{skipped=true},range:target==='extract'?x:'',page:x,kb:Number(x),quality:x==='strong'?.5:.76,edge:x==='strong'?980:1480};
 if(target==='extract'&&!x)return fail(t('Indique as páginas para extrair.','Enter the pages to extract.'));
 if(target==='small'&&(!/^\d+$/.test(x)||opts.kb<20||opts.kb>10000))return fail(t('Escolha um limite de 20 a 10.000 kB.','Enter a size from 20 to 10,000 kB.'));
 running(true);
 try{
  const blob=await FilesLocal.process(source,target,opts,alive);
  if(!alive())return;
  const ext=outputs[target].ext;
  url=URL.createObjectURL(blob);
  const base=source.length>1?t('arquivos','files'):source[0].name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} _-]/gu,'_').slice(0,80)||'file';
  const name=base+t('-convertido.','-converted.')+ext;
  const dl=node('a','primary',t('Baixar ','Download ')+ext.toUpperCase());dl.href=url;dl.download=name;
  const out=el('output'),input=totalBytes(source);
  out.replaceChildren(node('h2','',t('Arquivo pronto','Your file is ready')),node('p','explain',name),node('p','explain',t('Original ','Original ')+size(input)+t(' · Resultado ',' · Result ')+size(blob.size)),dl);
  if(ext==='pdf'&&['docx','txt','image','xlsx','csv'].includes(kind(source[0])))disposePreview=FilesLocal.preview(out,blob);
  if(table){
    renderTable(out,table);
    if(kind(source[0])==='pdf')out.append(node('p','explain',t('Confira os valores e as colunas. Cabeçalhos repetidos e números de página podem aparecer na tabela.','Check values and columns. Repeated headers and page numbers may appear in the table.')));
  }
  if(blank.length)out.append(node('p','image-warning',t('Páginas sem texto extraído: ','Pages without extracted text: ')+blank.join(', ')+'.'));
  if(skipped)out.append(node('p','image-warning',t('Uma ou mais imagens ficaram de fora. Confira a prévia antes de usar o PDF.','One or more pictures were omitted. Check the preview before using the PDF.')));
  if(target==='docx'||kind(source[0])==='docx'||target==='reduce')out.append(node('p','explain',t('Confira o conteúdo e mantenha o arquivo original.','Check the contents and keep your original.')));
  dl.addEventListener('click',()=>{
   const note=node('p','note',t('Foi útil? Você pode apoiar o trabalho de Erick Lamperouge. ','Was this helpful? You can support Erick Lamperouge’s work. '));
   const a=node('a','',t('Ver Pix e criptomoedas','View Pix and crypto options'));a.href=t('/util/apoie/','/util/en/support/');
   note.append(a);out.append(note);
  },{once:true});
  el('answer').hidden=false;reveal();
  document.dispatchEvent(new CustomEvent('sm:arquivo-pronto',{detail:kind(source[0])+'-'+target}));
 }catch(err){
  if(!alive())return;
  const msg=String(err?.message||'');
  fail(err.known?msg:/WinAnsi|cannot encode/i.test(msg)?t('O texto contém símbolos que esta versão não consegue representar. Use a exportação do seu editor.','Some characters cannot be rendered. Use the original editor’s export option.'):
   /encrypt|password/i.test(msg)?t('Este PDF está protegido. Escolha um PDF sem senha.','This PDF is protected. Choose an unprotected document.'):
   !en&&/^(Esse|Essa|Este|O |A |Não |Escolha|Sem |Atualize|Divida|Salve)/.test(msg)?msg:t('Não foi possível converter. Confira o arquivo, o tamanho e a versão do navegador.','Could not convert. Check the file, size and browser version.'));
 }finally{if(alive())running(false)}
};
window.addEventListener('pagehide',e=>{if(!e.persisted&&url)URL.revokeObjectURL(url)});
showList();
