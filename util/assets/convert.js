'use strict';
const work=el('work'),format=el('format'),picker=el('files'),drop=el('drop');
let list=[],version=0,url='',busy=false;
const size=n=>n<1000?n+' B':(n<1e6?(n/1e3).toLocaleString(locale,{maximumFractionDigits:1})+' kB':(n/1e6).toLocaleString(locale,{maximumFractionDigits:2})+' MB');
const kind=f=>!f?'':/\.docx$/i.test(f.name)?'docx':/\.txt$/i.test(f.name)?'txt':/\.pdf$/i.test(f.name)?'pdf':/\.(png|jpe?g|webp)$/i.test(f.name)?'image':'other';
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
 if(type==='image'){
  const pdf=option('pdf',many?t('Juntar fotos em PDF','Combine photos into PDF'):as('PDF'),many?t('Gerar PDF','Create PDF'):as('PDF'));
  return many?{pdf}:{
    pdf,small:option('jpg',t('Reduzir foto em JPG','Compress photo to JPG'),t('Reduzir foto','Compress photo')),
    jpg:image('JPG'),png:image('PNG'),webp:image('WebP')
  };
 }
 if(many)return {merge:option('pdf',t('Juntar PDFs','Merge PDFs'))};
 return {
   reduce:option('pdf',t('Reduzir tamanho do PDF','Compress PDF'),t('Reduzir PDF','Compress PDF')),
   extract:option('pdf',t('Extrair páginas em PDF','Extract pages to PDF'),t('Extrair páginas','Extract pages')),
   jpg:image('JPG'),png:image('PNG'),webp:image('WebP'),
   docx:option('docx',t('Converter em Word (só texto)','Convert to Word (text only)'),as('Word')),
   txt:option('txt',t('Extrair texto em TXT','Extract text to TXT'),t('Extrair texto','Extract text'))
 };
}
let outputs={},mode='word',disposePreview=()=>{};
const originalTitle=el('convert-title').textContent;
const modes={
 word:[originalTitle,el('file-tip').textContent,el('file-limit').textContent],
 pdf:[t('Converter PDF em Word','Convert PDF to Word'),
      t('Um PDF com texto selecionável, até 25 MB e 200 páginas.','One PDF with selectable text, up to 25 MB and 200 pages.'),
      t('O Word recebe apenas texto. Imagens e digitalizações não são transcritas.','Word receives text only. Images and scans are not transcribed.')],
 image:[t('Converter fotos em PDF','Convert photos to PDF'),
      t('Até dez fotos em JPG, PNG ou WebP, com 25 MB no total.','Up to ten JPG, PNG or WebP photos, 25 MB total.'),
      t('Cada foto ocupa uma página A4. Você pode mudar a ordem.','Each photo fills one A4 page. You can change the order.')],
 more:[t('Converter arquivos','Convert files'),
       t('Junte ou reduza PDFs, extraia páginas ou converta imagens e textos.','Merge or compress PDFs, extract pages or convert images and text.'),
       t('Até dez imagens ou PDFs, ou um único DOCX ou TXT. Limite total de 25 MB.','Up to ten images or PDFs, or one DOCX or TXT. Total limit of 25 MB.')]
};
function changeMode(key){
 mode=key;
 for(const b of work.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===key));
 [el('convert-title').textContent,el('file-tip').textContent,el('file-limit').textContent]=modes[key];
 el('sample').hidden=key!=='word';
 el('failure').textContent='';
}
for(const button of work.querySelectorAll('[data-mode]'))button.onclick=()=>changeMode(button.dataset.mode);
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
  const type=kind(list[0]);
  el('convert-title').textContent=type==='docx'&&format.value==='pdf'?originalTitle:
    type==='pdf'&&format.value==='docx'?modes.pdf[0]:
    type==='image'&&format.value==='pdf'?modes.image[0]:
    format.value==='merge'?result.label:modes.more[0];
  const input=kind(list[0])==='image'&&list.length>1?t('Fotos','Photos'):list[0].name.split('.').pop().toUpperCase();
  preview.append(node('span','',input),node('span','', '→'),node('strong','',result.ext.toUpperCase()));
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
 let hint=hints[v];
 if(!list.length)hint='';
 else if(k==='docx')hint=v==='txt'
   ? t('Extrai o texto dos parágrafos, sem fotos ou estilos.','Extracts paragraph text without pictures or styles.')
   : t('Estilos básicos e imagens JPG e PNG. Tabelas viram texto. Cabeçalhos e rodapés ficam de fora. Confira a paginação na prévia.','Basic styles and JPG and PNG images. Tables become text. Headers and footers are omitted. Check pagination in the preview.');
 else if(k==='txt')hint=t('Use um TXT em UTF-8 de até 180 mil caracteres e 4.500 linhas.','Use a UTF-8 TXT file of up to 180,000 characters and 4,500 lines.');
 else if(k==='pdf'){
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
 const k=kind(list[0]),many=list.length>1;
 work.classList.toggle('has-files',!!k);
 el('answer').hidden=true;
 if(!k)changeMode(mode);
 el('pick').querySelector('strong span').textContent=!k?t('Escolher arquivos','Choose files'):['txt','docx'].includes(k)?t('Trocar arquivo','Replace file'):t('Adicionar arquivos','Add files');
 outputs=choices(k,many);
 format.replaceChildren(...Object.entries(outputs).map(([value,item])=>new Option(item.label,value)));
 if(k==='pdf'&&!many&&mode==='pdf')format.value='docx';
 options();
}
function choose(input){
 if(busy)return;
 const next=Array.from(input);picker.value='';
 if(!next.length)return;
 discard();const k=kind(next[0]);
 if(next.some(f=>kind(f)==='other'||!f.size))return fail(t('Escolha um PDF, JPG, PNG, WebP, TXT ou DOCX válido. Arquivos .doc antigos devem ser salvos como .docx.','Choose a valid PDF, JPG, PNG, WebP, TXT or DOCX. Save older .doc files as .docx first.'));
 if(next.some(f=>kind(f)!==k)||['docx','txt'].includes(k)&&next.length>1)return fail(t('Escolha só fotos, só PDFs ou um único DOCX ou TXT.','Choose images only, PDFs only or a single DOCX or TXT.'));
 const all=k===kind(list[0])&&!['docx','txt'].includes(k)?[...list,...next]:next;
 if(all.length>10||all.reduce((n,f)=>n+f.size,0)>25e6)return fail(t('Escolha até 10 arquivos e 25 MB por vez.','Select up to 10 files and 25 MB per batch.'));
 list=all;showList();
}
picker.onchange=()=>choose(picker.files);
format.onchange=()=>{discard();options()};
el('options').oninput=()=>discard();
for(const event of ['dragover','dragenter','drop','dragleave']){
 drop.addEventListener(event,e=>{e.preventDefault();drop.classList.toggle('over',event==='dragover'||event==='dragenter');if(event==='drop')choose(e.dataTransfer.files)})
}
work.onreset=e=>{e.preventDefault();discard();picker.value='';list=[];showList()};
work.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 discard();if(!list.length){fail(t('Escolha o arquivo primeiro.','Choose a file first.'));picker.focus();return}
 const req=version,alive=()=>req===version,target=format.value,source=list.slice(),x=el('extra')?.value.trim()||'';
 let skipped=false;
 const opts={imageNotice:()=>{skipped=true},range:target==='extract'?x:'',page:x,kb:Number(x),quality:x==='strong'?.5:.76,edge:x==='strong'?980:1480};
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
  const out=el('output'),input=source.reduce((n,f)=>n+f.size,0);
  out.replaceChildren(node('h2','',t('Arquivo pronto','Your file is ready')),node('p','explain',name),node('p','explain',t('Original ','Original ')+size(input)+t(' · Resultado ',' · Result ')+size(blob.size)),dl);
  if(ext==='pdf'&&['docx','txt','image'].includes(kind(source[0])))disposePreview=FilesLocal.preview(out,blob);
  if(skipped)out.append(node('p','image-warning',t('Uma ou mais imagens ficaram de fora. Confira a prévia antes de usar o PDF.','One or more pictures were omitted. Check the preview before using the PDF.')));
  if(target==='docx'||kind(source[0])==='docx'||target==='reduce')out.append(node('p','explain',t('Confira o conteúdo e mantenha o arquivo original.','Check the contents and keep your original.')));
  dl.addEventListener('click',()=>{
   const note=node('p','note',t('Foi útil? Você pode apoiar o trabalho de Erick Lamperouge. ','Was this helpful? You can support Erick Lamperouge’s work. '));
   const a=node('a','',t('Ver Pix e criptomoedas','View Pix and crypto options'));a.href=t('/util/apoie/','/util/en/support/');
   note.append(a);out.append(note);
  },{once:true});
  el('answer').hidden=false;reveal();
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
