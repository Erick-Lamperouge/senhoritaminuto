'use strict';
startStudio(({pdf,render,photo,localScript,canvas,fail,task,status,offer})=>{
 const range=el('range'),out=el('transcript'),notice=el('copied-note'),copy=el('copy-ocr');
 let doc,picture,worker;
 function output(value){
   out.value=value;notice.textContent='';
   out.parentElement.hidden=el('save').hidden=copy.hidden=!value;
 }
 out.oninput=()=>{notice.textContent=''};
 copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(out.value);notice.textContent=t('Copiado.','Copied.')}
   catch{out.select();notice.textContent=t('Copie o texto selecionado.','Copy the selected text.')}
 };
 function selected(){
   if(!doc)return [1];
   const unique=new Set();
   for(const part of range.value.split(',')){
     const m=part.match(/^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/);
     const a=Number(m?.[1]),b=Number(m?.[2]||a);
     if(!m||a<1||b>doc.numPages||b<a)fail('Confira as páginas. Exemplo 1, 3-5.','Check your page numbers. Example 1, 3-5.');
     for(let i=a;i<=b;i++){
       unique.add(i);
       if(unique.size>10)fail('Leia até dez páginas por vez.','Read up to ten pages at a time.');
     }
   }
   return [...unique];
 }
 el('read').onclick=()=>task(async()=>{
   const list=selected(),texts=[];
   let index=0;
   status(t('Carregando o leitor e o idioma…','Loading reader and language…'));
   if(!window.Tesseract)await localScript('tesseract.min.js');
   const base=location.origin+'/util/lib/';
   try{
     worker=await window.Tesseract.createWorker(el('language').value,1,{
       workerBlobURL:false,cacheMethod:'none',workerPath:base+'worker.min.js',
       corePath:base+'tesseract-core-lstm.wasm.js',langPath:base.slice(0,-1),
       logger:m=>{if(m.status==='recognizing text')status(t('Lendo ','Reading ')+index+' / '+list.length+' · '+Math.round(m.progress*100)+'%')},
       errorHandler:()=>{}
     });
     for(const n of list){
       index++;
       let input;
       if(doc)input=await render(doc,n,2400);
       else{
         const factor=Math.min(2,2600/Math.max(picture.width,picture.height));
         input=canvas(Math.max(1,Math.round(picture.width*factor)),Math.max(1,Math.round(picture.height*factor)));
         const ctx=input.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,input.width,input.height);ctx.drawImage(picture,0,0,input.width,input.height);
       }
       const result=await worker.recognize(input);
       input.width=input.height=1;
       texts.push(result.data.text.trim());
     }
     if(!texts.some(Boolean))fail('Não encontrei palavras. Experimente uma foto mais nítida.','No words found. Try a clearer photo.');
     output(texts.join('\n\n'));
   }finally{await worker?.terminate();worker=null}
 });
 return {
   reset(){worker?.terminate();worker=null;picture?.close();picture=doc=null;output('');range.value=''},
   async open(file){
     const isPDF=(await file.slice(0,8).text()).startsWith('%PDF-');
     if(isPDF){
       doc=await pdf(file,2000);range.value=doc.numPages===1?'1':'1-'+Math.min(10,doc.numPages);
       el('pages').textContent=doc.numPages+t(' pág. · Leia até 10 por vez.',' pp. · Read up to 10 at a time.');
     }else{
       picture=await photo(file);
       el('pages').textContent=picture.width+' × '+picture.height+' px';
     }
     range.parentElement.hidden=!isPDF;
   },
   save(){
     if(!out.value.trim())fail('Inclua algum texto.','Enter some text.');
     offer(new Blob([out.value],{type:'text/plain;charset=utf-8'}),'txt');
   }
 };
});
