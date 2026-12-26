'use strict';
const FilesLocal=(()=>{
 function error(pt,eng){const e=Error(t(pt,eng));e.known=true;throw e}
 async function engine(){
  if(globalThis.PDFLib)return globalThis.PDFLib;
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/util/lib/pdf.js';script.onload=resolve;script.onerror=reject;document.head.append(script)});
  return globalThis.PDFLib;
 }
 function parsePages(str,n){
   if(!str.trim())return Array.from({length:n},(_,i)=>i);
   const list=new Set();
   for(const tok of str.split(',')){
    const match=tok.match(/^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/);
    const a=Number(match?.[1]),b=Number(match?.[2]||a);
    if(!match||a<1||b>n||a>b)error('Escolha páginas de 1 a '+n+'. Exemplo 1, 3-5.','Choose pages from 1 to '+n+'. Example 1, 3-5.');
    for(let i=a-1;i<b;i++)list.add(i);
   }
   return [...list];
 }
 // Minimal OPC package. Only visible text is inserted into new paragraphs.
 function docx(text){
  const xml=s=>s.replace(/[^\u0009\u000a\u000d\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const files={
    '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+text.split('\n').map(s=>'<w:p><w:r><w:t xml:space="preserve">'+xml(s)+'</w:t></w:r></w:p>').join('')+'<w:sectPr/></w:body></w:document>'
  };
  return archive(files,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
 }
 // Entry names are chosen by the converter. No original filenames or paths.
 function archive(files,type){
  const count=Object.keys(files).length;
  const head=[],directory=[],encoder=new TextEncoder();let start=0,size=0;
  function zip(size){const arr=new Uint8Array(size),dv=new DataView(arr.buffer);return [arr,(i,n)=>dv.setUint16(i,n,true),(i,n)=>dv.setUint32(i,n,true)]}
  for(const [key,val] of Object.entries(files)){
    const name=encoder.encode(key),data=typeof val==='string'?encoder.encode('<?xml version="1.0" encoding="UTF-8"?>'+val):val;
    const [h,sh,lh]=zip(30);lh(0,0x04034b50);sh(4,20);sh(12,33);lh(14,Formats.crc32(data));lh(18,data.length);lh(22,data.length);sh(26,name.length);
    head.push(h,name,data);
    const [d,sd,ld]=zip(46);ld(0,0x02014b50);sd(4,20);d.set(h.subarray(4),6);ld(42,start);directory.push(d,name);
    size+=d.length+name.length;start+=h.length+name.length+data.length;
  }
  const [last,short,long]=zip(22);long(0,0x06054b50);short(8,count);short(10,count);long(12,size);long(16,start);
  return new Blob([...head,...directory,last],{type});
 }
 async function pdfBytes(file){
    const header=await file.slice(0,1024).arrayBuffer();
    if(!new TextDecoder().decode(header).includes('%PDF-'))error('O arquivo não contém um PDF válido.','The file is not a valid PDF.');
    return new Uint8Array(await file.arrayBuffer());
 }
 async function assemble(files,range,alive){
    const {PDFDocument,PDFName}=await engine(),result=await PDFDocument.create();
    for(const f of files){
      if(!alive())throw Error('cancel');
      const source=await PDFDocument.load(await pdfBytes(f),{updateMetadata:false});
      const n=source.getPageCount();if(n<1||n>500)error('Use documentos de 1 a 500 páginas.','Use documents with 1 to 500 pages.');
      const ids=parsePages(range,n);
      if(result.getPageCount()+ids.length>250)error('Selecione até 250 páginas de saída.','Select up to 250 output pages.');
      if(source.catalog.has(PDFName.of('AcroForm')))error('Para proteger formulários ou assinaturas, use o documento original.','To preserve forms or signatures, keep the original document.');
      for(const id of ids){
        const p=source.getPage(id).node;
        for(const key of ['AA','Annots','PresSteps'])p.delete(PDFName.of(key));
      }
      const pages=await result.copyPages(source,ids);
      for(const p of pages)result.addPage(p);
    }
    return new Blob([await result.save()],{type:'application/pdf'});
 }
 async function fromPDF(file,target,opts,alive){
    const pdfjs=await import('./lib/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc=new URL('/util/lib/pdf.worker.min.mjs',location.href).href;
    const loading=pdfjs.getDocument({data:await pdfBytes(file),isEvalSupported:false,useSystemFonts:true,useWasm:false,enableXfa:false,maxImageSize:32000000,stopAtErrors:true});
    try{
      const doc=await loading.promise;
      const images=target==='jpgzip'||target==='pngzip',tables=target==='xlsx'||target==='csv';
      const pages={},rows=[];
      const photo=['png','jpg','webp'].includes(target),compact=target==='reduce';
      if(photo&&(!/^[1-9]\d*$/.test(opts.page)||Number(opts.page)>doc.numPages))error('Escolha uma página entre 1 e '+doc.numPages+'.','Choose a page between 1 and '+doc.numPages+'.');
      if(!photo&&doc.numPages>(compact||images||tables?50:200))error('Para este arquivo, extraia um intervalo menor de páginas antes de converter.','Extract a smaller range of pages before converting this file.');
      const result=compact?await (await engine()).PDFDocument.create():null;
      const first=photo?Number(opts.page):1,last=photo?Number(opts.page):doc.numPages;
      let data='',pendingSize=0;
      for(let i=first;i<=last;i++){
        if(!alive())throw Error('cancel');
        const page=await doc.getPage(i);
        if(!compact&&!photo&&!images){
          const content=await page.getTextContent();
          for(const x of content.items)if('str' in x){
            data+=x.str+(x.hasEOL?'\n':' ');
            if(data.length>140000)error('Extraia menos páginas para converter este texto.','Extract fewer pages to convert this text.');
          }
          if(tables){
            const lineItems=SheetsLocal.pdfRows(content.items,page.getViewport({scale:1}));
            if(lineItems.length)rows.push(...lineItems);
            else opts.blankPage?.(i);
          }
          data+='\n';page.cleanup();continue;
        }
        const box=page.getViewport({scale:1}),edge=Math.max(box.width,box.height);
        if(!Number.isFinite(edge)||edge<=0)error('Dimensões de página inválidas.','Invalid page size.');
        const scale=Math.min((compact?opts.edge:images?2000:3200)/edge,compact?1.7:2.5);
        const view=page.getViewport({scale}),canvas=document.createElement('canvas');canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
        const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
        try{
           await page.render({canvasContext:ctx,viewport:view,annotationMode:pdfjs.AnnotationMode.DISABLE}).promise;
           const mime=target==='webp'?'image/webp':target.startsWith('png')?'image/png':'image/jpeg';
           const blob=await new Promise(r=>canvas.toBlob(r,mime,compact?opts.quality:.94));
           if(blob&&blob.type!==mime)error('Escolha PNG ou JPG neste navegador.','Choose PNG or JPG in this browser.');
           if(!blob)error('Não foi possível gerar a página.','The page could not be rendered.');
           if(photo)return blob;
           pendingSize+=blob.size;
           if(pendingSize>45e6)error('O resultado ficaria muito grande. Escolha um intervalo menor.','The output is too large. Select fewer pages.');
           if(images){
             const ext=target.slice(0,3);
             pages['page-'+String(i).padStart(3,'0')+'.'+ext]=new Uint8Array(await blob.arrayBuffer());
             continue;
           }
           const image=await result.embedJpg(await blob.arrayBuffer());
           const sheet=result.addPage([box.width,box.height]);sheet.drawImage(image,{x:0,y:0,width:box.width,height:box.height});
        }finally{canvas.width=1;canvas.height=1;page.cleanup()}
      }
      if(images)return archive(pages,'application/zip');
      if(compact){
        const blob=new Blob([await result.save()],{type:'application/pdf'});
        if(blob.size>=file.size)error('O original já é menor que esta cópia. Tente a redução maior ou mantenha o original.','Your original is already smaller. Try stronger compression or keep the original.');
        return blob;
      }
      if(!data.trim())error('Não encontrei texto selecionável. Digitalizações precisam de reconhecimento de texto.','No selectable text found. Scanned pages need text recognition.');
      if(tables)return SheetsLocal.exportRows(rows,target,archive,opts.tablePreview);
      opts.textPreview?.(data.trim().slice(0,700));
      return target==='docx'?docx(data.trim()):new Blob([data.trim()],{type:'text/plain;charset=UTF-8'});
    }finally{await loading.destroy().catch(()=>{})}
 }
 async function process(files,target,opts,alive){
   const f=files[0];
   if(target==='merge'||target==='extract')return assemble(files,opts.range||'',alive);
   if(/\.pdf$/i.test(f.name))return fromPDF(f,target,opts,alive);
   if(target==='pdf')await engine();
   if(/\.(xlsx|csv)$/i.test(f.name))return SheetsLocal.convert(f,target,opts,archive,alive);
   if(/\.txt$/i.test(f.name)){
     const text=await Formats.plainText(f);
     return target==='docx'?docx(text):WordPDF.render(text);
   }
   if(target==='small'){
     if(opts.kb!=null&&(!Number.isInteger(opts.kb)||opts.kb<20||opts.kb>10000))
       error('Use um limite entre 20 e 10.000 kB.','Choose 20 to 10,000 kB.');
     const requested=opts.kb==null?Infinity:opts.kb*1000;
     if(opts.smallerOnly&&requested>=f.size&&opts.kb!=null)
       error('A foto já cabe no limite. Use o original ou escolha um valor menor.','Your photo already fits. Use the original or choose a lower limit.');
     const reduced=await Formats.shrinkPhoto(f,opts.kb==null?f.size*.8:requested,alive);
     if(opts.smallerOnly&&reduced.size>=f.size)
       error('A cópia não ficou menor. Mantenha a foto original.','The copy is no smaller. Keep your original photo.');
     return reduced;
   }
   return Formats.convert(files,target,opts.imageNotice,alive);
 }
 // Only render a generated PDF, one page at a time, after the user requests it.
 function preview(out,blob){
   const toggle=node('button','preview-toggle',t('Ver prévia','Preview'));
   toggle.type='button';toggle.setAttribute('aria-expanded','false');
   const panel=node('div','preview',''),bar=node('div','pager','');
   const status=node('span','',''),prev=node('button','',t('Anterior','Previous')),next=node('button','',t('Próxima','Next'));
   prev.type=next.type='button';
   const paper=document.createElement('canvas');
   paper.setAttribute('role','img');
   panel.hidden=true;bar.append(prev,status,next);panel.append(bar,paper);out.append(toggle,panel);
   let loading,doc,task,busy=false,disposed=false,pageNumber=1;
   async function paint(wanted){
     if(busy||disposed)return;
     busy=prev.disabled=next.disabled=true;
     status.textContent=t('Abrindo…','Loading…');
     try{
       const pdfjs=await import('./lib/pdf.min.mjs');
       if(!doc){
         pdfjs.GlobalWorkerOptions.workerSrc=new URL('/util/lib/pdf.worker.min.mjs',location.href).href;
         const data=await blob.arrayBuffer();
         if(disposed)return;
         loading=pdfjs.getDocument({data,isEvalSupported:false,useWasm:false,enableXfa:false,useSystemFonts:true,maxImageSize:32000000,stopAtErrors:true});
         doc=await loading.promise;
       }
       if(disposed)return;
       const page=await doc.getPage(wanted);
       if(disposed)return;
       const box=page.getViewport({scale:1}),view=page.getViewport({scale:1200/Math.max(box.width,box.height)});
       paper.width=Math.ceil(view.width);paper.height=Math.ceil(view.height);
       task=page.render({canvasContext:paper.getContext('2d',{willReadFrequently:true,alpha:false}),viewport:view,annotationMode:pdfjs.AnnotationMode.DISABLE});
       await task.promise;
       page.cleanup();pageNumber=wanted;
       status.textContent=pageNumber+' / '+doc.numPages;
       paper.setAttribute('aria-label',t('Página ','Page ')+status.textContent);
       prev.disabled=pageNumber<=1;next.disabled=pageNumber>=doc.numPages;
     }catch{
       if(disposed)return;
       status.textContent=t('Prévia indisponível. Você pode baixar o PDF.','Preview unavailable. You can download the PDF.');
       paper.hidden=prev.hidden=next.hidden=true;
     }finally{busy=false}
   }
   toggle.onclick=()=>{
     panel.hidden=!panel.hidden;
     toggle.setAttribute('aria-expanded',String(!panel.hidden));
     toggle.textContent=panel.hidden?t('Ver prévia','Preview'):t('Ocultar prévia','Hide preview');
     if(!panel.hidden&&!doc)paint(1);
   };
   prev.onclick=()=>paint(pageNumber-1);next.onclick=()=>paint(pageNumber+1);
   return ()=>{disposed=true;task?.cancel();loading?.destroy().catch(()=>{});paper.width=paper.height=1};
 }
 return {process,parsePages,docx,preview};
})();
