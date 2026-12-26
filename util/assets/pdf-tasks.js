'use strict';
// A dedicated entry point chooses one operation. The file engine is shared with Convert Files.
(()=>{
  const word=page==='wordpdf', merge=page==='juntarpdf', compress=page==='comprimirpdf';
  const toWord=page==='pdfword', toJpg=page==='pdfjpg', photos=page==='jpgpdf', shrink=page==='comprimirimagem';
  const multi=merge||photos, imageInput=photos||shrink;
  const jobs={
    wordpdf:['pdf','docx-pdf'],juntarpdf:['merge','pdf-merge'],comprimirpdf:['reduce','pdf-reduce'],
    pdfword:['docx','pdf-docx'],jpgpdf:['pdf','image-pdf'],pdfjpg:['jpg','pdf-jpg'],comprimirimagem:['small','image-small']
  };
  const more=photos?t('Adicionar foto','Add photo'):t('Adicionar PDF','Add PDF');
  const settings=Array.from(el('work').querySelectorAll('.field select,.field input'));
  const work=el('work'), picker=el('files'), go=el('go'), drop=el('drop');
  const list=el('selection'), failure=el('failure'), progress=el('progress');
  const label=el('pick').querySelector('strong span'), initial=label.textContent;
  const selected=t('Trocar arquivo','Replace file');
  const total=items=>items.reduce((bytes,f)=>bytes+f.size,0);
  function size(bytes){
    const unit=bytes>=1e6?1e6:bytes>=1000?1000:1;
    return (bytes/unit).toLocaleString(locale,{maximumFractionDigits:2})+(unit===1e6?' MB':unit===1000?' kB':' B');
  }
  let files=[],busy=false,version=0,objectURL='',closePreview=null;
  function discard(){
    version++;
    closePreview?.();closePreview=null;
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL='';
    el('answer').hidden=true;clearAnswer();failure.textContent='';
  }
  function fail(message){
    failure.textContent=message;
    failure.focus();
  }
  function controls(){
    picker.disabled=busy;
    go.disabled=busy || files.length<(merge?2:1);
    for(const button of list.querySelectorAll('button'))button.disabled=busy;
    for(const control of settings)control.disabled=busy;
    work.setAttribute('aria-busy',String(busy));
    progress.hidden=!busy;
    progress.textContent=busy?t('Preparando o arquivo…','Preparing your file…'):'';
    work.querySelector('[type=reset]').textContent=busy?t('Cancelar','Cancel'):t('Limpar','Clear');
  }
  function render(){
    list.replaceChildren();
    work.classList.toggle('has-files',files.length>0);
    label.textContent=!files.length?initial:multi?more:selected;
    if(multi && files.length){
      const count=photos?t('Ordem das fotos','Photo order')+' · '+files.length+'/10 · '+size(total(files)):
        files.length===1?t('Adicione pelo menos mais um PDF.','Add at least one more PDF.'):
        t('Ordem dos documentos','Document order')+' · '+files.length+' PDFs · '+size(total(files));
      list.append(node('p','pdf-count',count));
    }
    files.forEach((file,i)=>{
      const line=node('div','item pdf-item','');
      const name=node('span','',(multi?(i+1)+'. ':'')+file.name);
      name.append(node('small','',size(file.size)));line.append(name);
      const buttons=node('div','pdf-buttons','');
      function button(title,to){
        const b=node('button','',title);b.type='button';
        b.setAttribute('aria-label',title+' '+file.name);
        b.onclick=()=>{
          if(busy)return;
          discard();
          files.splice(i,1);
          if(to!==null)files.splice(to,0,file);
          render();
          const focus=list.querySelectorAll('.pdf-item')[to??Math.min(i,files.length-1)];
          (focus?.querySelector('button')||picker).focus();
        };
        buttons.append(b);
      }
      if(i>0)button(t('Subir','Move up'),i-1);
      if(i<files.length-1)button(t('Descer','Move down'),i+1);
      button(t('Retirar','Remove'),null);
      line.append(buttons);list.append(line);
    });
    controls();
  }
  function choose(input){
    if(busy)return;
    const added=Array.from(input);
    picker.value='';
    if(!added.length)return;
    discard();
    if(!multi && added.length>1)return fail(t('Escolha um arquivo por vez.','Choose one file at a time.'));
    const extension=word?/\.docx$/i:imageInput?/\.(jpe?g|png|webp)$/i:/\.pdf$/i;
    if(added.some(f=>!extension.test(f.name)))
      return fail(word?t('Escolha um arquivo do Word salvo em DOCX. Para DOC, use Salvar como no editor.','Choose a DOCX file. For DOC, use Save As in your editor first.'):
        imageInput?t('Use fotos JPG, PNG ou WebP.','Choose JPG, PNG or WebP photos.'):
        t('Escolha apenas arquivos PDF.','Only PDF files are supported.'));
    if(added.some(f=>!f.size))return fail(t('O arquivo está vazio. Escolha outra cópia.','The file is empty. Choose another copy.'));
    const batch=multi?files.concat(added):added;
    if(batch.length>10)return fail(photos?t('Escolha até 10 fotos por vez.','Choose up to 10 pictures at a time.'):t('Você pode juntar até 10 PDFs por vez.','You can merge up to 10 PDFs at a time.'));
    if(total(batch)>100e6)return fail(t('O total passa de 100 MB. Escolha arquivos menores.','The total exceeds 100 MB. Choose smaller files.'));
    files=batch;render();
    if(go.getBoundingClientRect().bottom>innerHeight){
      // Keep the next action in view on small screens, including when adding a batch.
      (work.offsetHeight<innerHeight-32?work:go).scrollIntoView({block:'nearest'});
    }
  }
  picker.onchange=()=>choose(picker.files);
  for(const event of ['dragenter','dragover','dragleave','drop']){
    drop.addEventListener(event,e=>{
      e.preventDefault();
      drop.classList.toggle('over',event==='dragenter'||event==='dragover');
      if(event==='drop')choose(e.dataTransfer.files);
    });
  }
  if(word)el('sample').onclick=()=>{
    const blob=FilesLocal.docx(t('Meu primeiro PDF\n\nEste é um documento de exemplo.\nConfira o texto na prévia.',
      'My first PDF\n\nThis is a sample document.\nCheck the text in the preview.'));
    choose([new File([blob],t('exemplo.docx','sample.docx'),{type:blob.type})]);
    go.focus();
  };
  function fields(){
    if(toJpg)el('page-field').hidden=el('pages').value==='all';
    if(shrink)el('kb-field').hidden=el('size-goal').value!=='custom';
  }
  for(const control of settings){
    control.addEventListener('input',()=>{discard();fields()});
    control.addEventListener('change',()=>{discard();fields()});
  }
  work.onreset=e=>{
    e.preventDefault();
    discard();files=[];picker.value='';busy=false;
    for(const control of settings){
      if(control.tagName==='SELECT')control.selectedIndex=0;
      else control.value=control.defaultValue;
    }
    fields();
    render();picker.focus();
  };
  work.onsubmit=async e=>{
    e.preventDefault();
    if(busy || go.disabled)return;
    discard();
    const current=version,alive=()=>version===current;
    const original=files.slice(),input=total(original);
    const strong=compress && el('level').value==='strong';
    const zip=toJpg&&el('pages').value==='all';
    const [action,metric]=zip?['jpgzip','pdf-jpgzip']:jobs[page];
    const pageNumber=toJpg&&!zip?el('page-number').value:'';
    const goal=shrink?el('size-goal').value:'auto';
    const kb=goal==='auto'?null:Number(goal==='custom'?el('goal-kb').value:goal);
    if(toJpg&&!zip&&!/^[1-9]\d*$/.test(pageNumber))
      return fail(t('Digite o número da página a partir de 1.','Enter a page number starting at 1.'));
    if(kb!==null&&(!Number.isInteger(kb)||kb<20||kb>10000))
      return fail(t('Escolha um limite de 20 a 10.000 kB.','Choose a limit of 20 to 10,000 kB.'));
    let omitted=false,previewText='';
    busy=true;controls();
    try{
      const blob=await FilesLocal.process(original,action,{quality:strong ? .5 : .76,edge:strong ? 980 : 1480,
        page:pageNumber,kb,smallerOnly:shrink,textPreview:s=>{previewText=s},imageNotice:()=>{omitted=true}},alive);
      if(!alive())return;
      const out=el('output');
      objectURL=URL.createObjectURL(blob);
      const ext=toWord?'docx':zip?'zip':shrink||toJpg?'jpg':'pdf';
      const download=node('a','primary',t('Baixar ','Download ')+ext.toUpperCase());
      download.href=objectURL;
      const base=original[0].name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} _-]/gu,'-').slice(0,80)||'minuto';
      const suffix=compress||shrink?t('-reduzido','-compressed'):zip?t('-paginas','-pages'):
        toJpg?t('-pagina-','-page-')+pageNumber:'';
      const name=merge?t('documentos-juntos','merged-documents'):photos&&original.length>1?t('fotos','photos'):base;
      download.download=name+suffix+'.'+ext;
      const title=merge?t('PDFs reunidos','PDFs merged'):compress?t('PDF comprimido','PDF compressed'):
        toWord?t('Documento do Word pronto','Word document ready'):zip?t('Imagens em ZIP','Images in a ZIP file'):
        shrink?t('Imagem comprimida','Image compressed'):toJpg?t('Imagem pronta','Image ready'):t('PDF pronto','PDF ready');
      const summary=(compress||shrink)?t('De ','From ')+size(input)+t(' para ',' to ')+size(blob.size)+
        ' · '+((input-blob.size)/input).toLocaleString(locale,{style:'percent',maximumFractionDigits:1})+t(' menor',' smaller'):
        download.download+' · '+size(blob.size);
      out.append(node('h2','',title),node('p','explain',summary));
      if(omitted)out.append(node('p','image-warning',t('Algumas imagens ficaram de fora. Confira a prévia.',
        'Some images were omitted. Check the preview.')));
      out.append(download);
      if(ext==='pdf')closePreview=FilesLocal.preview(out,blob);
      if(ext==='jpg'){
        const photo=document.createElement('img');
        photo.src=objectURL;photo.className='pdf-sample';photo.alt=t('Prévia do JPG','JPG preview');
        out.append(photo);
      }
      if(toWord){
        const sample=node('div','pdf-text',previewText);
        sample.tabIndex=0;
        out.append(node('p','pdf-note-small',t('Início do texto extraído','Start of the extracted text')),sample);
      }
      el('answer').hidden=false;reveal();
      document.dispatchEvent(new CustomEvent('sm:arquivo-pronto',{detail:metric}));
    }catch(error){
      if(!alive())return;
      const protectedFile=/password|encrypt|senha/i.test(error?.message||'');
      fail(error?.known?error.message:protectedFile?t('Este arquivo está protegido. Use uma cópia sem senha.',
        'This file is protected. Choose a copy without a password.'):word?
        t('Não consegui abrir o DOCX. Salve outra cópia no editor e tente de novo.','Could not read the DOCX. Save a new copy in your editor and try again.'):
        imageInput?t('Não consegui converter a imagem. Tente uma foto menor.','Could not convert the image. Try a smaller picture.'):
        t('Não consegui abrir o PDF. Confira se ele abre no seu leitor e tente outra cópia.','Could not read the PDF. Check it in a PDF reader and try another copy.'));
    }finally{if(alive()){busy=false;controls()}}
  };
  window.addEventListener('pagehide',e=>{if(!e.persisted)discard()});
  fields();render();
})();
