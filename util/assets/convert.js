'use strict';
const work=el('work'),format=el('format'),picker=el('files'),drop=el('drop');
let list=[],version=0,url='',busy=false;
const size=n=>n<1000?n+' B':(n<1e6?(n/1e3).toLocaleString(locale,{maximumFractionDigits:1})+' kB':(n/1e6).toLocaleString(locale,{maximumFractionDigits:2})+' MB');
const kind=f=>!f?'':/\.docx$/i.test(f.name)?'docx':/\.pdf$/i.test(f.name)?'pdf':/\.(png|jpe?g|webp)$/i.test(f.name)?'image':'other';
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
 if(type==='docx')return {pdf:option('pdf',t('Converter em PDF (só texto)','Convert to PDF (text only)'),as('PDF'))};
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
   jpg:image('JPG'),png:image('PNG'),
   docx:option('docx',t('Converter em Word (só texto)','Convert to Word (text only)'),as('Word')),
   txt:option('txt',t('Extrair texto em TXT','Extract text to TXT'),t('Extrair texto','Extract text'))
 };
}
let outputs={};
function updatePreview(){
 const result=outputs[format.value], preview=el('conversion');
 preview.replaceChildren();
 preview.hidden=!list.length;
 if(list.length){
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
 version++;running(false);if(url)URL.revokeObjectURL(url);
 url='';clearAnswer();el('failure').textContent='';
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
 if(!list.length)hint=t('Fotos em PDF, JPG, PNG e WebP. PDF para Word, texto ou imagem. Word para PDF simples.','Photos to PDF, JPG, PNG and WebP. PDF to Word, text or image. Word to simple PDF.');
 else if(k==='docx')hint=t('Apenas texto do corpo. O PDF não preserva imagens, cabeçalhos, rodapés, organização de tabelas ou paginação original.','Body text only. Images, headers, footers, table layout and original pagination are not preserved.');
 else if(k==='pdf'){
  if(v==='extract')extra(t('Páginas para manter, como 1, 3-5','Pages to keep, such as 1, 3-5'),'1','text');
  if(v==='txt')hint=hints.docx;
  if(v==='png'||v==='jpg'){extra(t('Número da página','Page number'),'1');hint=t('Salva uma página por vez como imagem.','Save one PDF page as an image.')}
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
 el('pick').querySelector('strong').textContent=!k?t('Escolher arquivos','Choose files'):k==='docx'?t('Trocar arquivo','Replace file'):t('Adicionar arquivos','Add files');
 outputs=choices(k,many);
 format.replaceChildren(...Object.entries(outputs).map(([value,item])=>new Option(item.label,value)));
 options();
}
function choose(input){
 const next=Array.from(input);picker.value='';
 if(!next.length||busy)return;
 discard();const k=kind(next[0]);
 if(next.some(f=>kind(f)==='other'||!f.size))return fail(t('Escolha um PDF, JPG, PNG, WebP ou DOCX válido. Arquivos .doc antigos devem ser salvos como .docx.','Choose a valid PDF, JPG, PNG, WebP or DOCX. Save older .doc files as .docx first.'));
 if(next.some(f=>kind(f)!==k)||k==='docx'&&next.length>1)return fail(t('Escolha só fotos, só PDFs ou um único DOCX.','Choose images only, PDFs only or a single DOCX.'));
 const all=k===kind(list[0])&&k!=='docx'?[...list,...next]:next;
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
 const opts={range:target==='extract'?x:'',page:x,kb:Number(x),quality:x==='strong'?.5:.76,edge:x==='strong'?980:1480};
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
  if(target==='docx'||kind(source[0])==='docx'||target==='reduce')out.append(node('p','explain',t('Confira o conteúdo e mantenha o arquivo original.','Check the contents and keep your original.')));
  dl.addEventListener('click',()=>{
   const note=node('p','note',t('Foi útil? Você pode apoiar o trabalho de Erick Lamperouge. ','Was this helpful? You can support Erick Lamperouge’s work. '));
   const a=node('a','',t('Ver Pix e criptomoedas','View Pix and crypto options'));a.href=t('/util/apoie/','/util/en/support/');
   note.append(a);out.append(note);
  },{once:true});
  reveal();
 }catch(err){
  if(!alive())return;
  const msg=String(err?.message||'');
  fail(err.known?msg:/WinAnsi|cannot encode/i.test(msg)?t('O texto contém símbolos que esta versão não consegue representar. Use a exportação do seu editor.','Some characters cannot be rendered. Use the original editor’s export option.'):
   /encrypt|password/i.test(msg)?t('Este PDF está protegido. Escolha um PDF sem senha.','This PDF is protected. Choose an unprotected document.'):
   !en&&/^(Esse|Essa|Este|O |A |Não |Escolha|Sem |Atualize|Divida)/.test(msg)?msg:t('Não foi possível converter. Confira o arquivo, o tamanho e a versão do navegador.','Could not convert. Check the file, size and browser version.'));
 }finally{if(alive())running(false)}
};
window.addEventListener('pagehide',e=>{if(!e.persisted&&url)URL.revokeObjectURL(url)});
showList();
