'use strict';
const Formats=(()=>{
  const DOC_LIMIT=4*1024*1024;
  const XML_WORD=/^http:\/\/(?:schemas\.openxmlformats\.org\/wordprocessingml\/2006\/main|purl\.oclc\.org\/ooxml\/wordprocessingml\/main)$/;
  function check(ok,message='Não deu para ler o arquivo. Escolha um DOCX válido e sem senha.'){
    if(!ok)throw new Error(message);
  }
  function crc32(bytes){
    let n=-1;
    for(const byte of bytes){n^=byte;for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0)}
    return (n^-1)>>>0;
  }
  // Read only word/document.xml. No file names are used as paths, and expansion is bounded.
  async function readBody(file){
    const ab=await file.arrayBuffer(),b=new Uint8Array(ab),v=new DataView(ab);
    const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
    let tail=b.length-22;
    while(tail>=Math.max(0,b.length-65557)&&!(u32(tail)===0x06054b50&&tail+22+u16(tail+20)===b.length))tail--;
    check(tail>=Math.max(0,b.length-65557)&&!u16(tail+4)&&!u16(tail+6));
    let entries=u16(tail+10),p=u32(tail+16);
    check(entries<=4000&&p+u32(tail+12)<=tail);
    const decoder=new TextDecoder();
    while(entries--){
      check(p+46<=tail&&u32(p)===0x02014b50);
      const nl=u16(p+28),nx=p+46+nl+u16(p+30)+u16(p+32);
      check(nx<=tail);
      if(decoder.decode(b.subarray(p+46,p+46+nl))==='word/document.xml'){
        const start=u32(p+42),expected=u32(p+24),size=u32(p+20),mode=u16(p+10),crc=u32(p+16);
        check(!(u16(p+8)&1)&&start+30<=p&&u32(start)===0x04034b50&&[0,8].includes(mode));
        const content=start+30+u16(start+26)+u16(start+28);
        check(content+size<=p&&expected>0);
        const limit='Esse documento é muito longo. Tente converter um trecho menor.';
        check(expected<=DOC_LIMIT,limit);
        let buf=b.subarray(content,content+size);
        if(mode===8){
          check(typeof DecompressionStream==='function','Atualize o navegador para abrir documentos do Word.');
          const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
          buf=new Uint8Array(expected);
          let written=0;
          try{
            while(true){
              const {done,value}=await stream.read();if(done)break;
              check(written+value.length<=expected,limit);
              buf.set(value,written);written+=value.length;
            }
          } finally {await stream.cancel().catch(()=>{})}
          check(written===expected);
        }
        check(buf.length===expected&&crc32(buf)===crc);
        const xml=decoder.decode(buf);
        check(!/<!DOCTYPE|<!ENTITY/i.test(xml));
        return xml;
      }
      p=nx;
    }
    check(false);
  }
  function paragraphs(xml){
    const doc=new DOMParser().parseFromString(xml,'application/xml'),ns=doc.documentElement.namespaceURI;
    check(XML_WORD.test(ns)&&doc.documentElement.localName==='document'&&!doc.querySelector('parsererror'));
    const body=doc.getElementsByTagNameNS(ns,'body')[0];check(body);
    const result=[];let count=0;
    for(const p of body.getElementsByTagNameNS(ns,'p')){
      let s='',heading=false;
      for(const x of p.getElementsByTagNameNS(ns,'*')){
        if(x.localName==='pStyle')heading=/^(heading|title|titulo|título|subtitle)/i.test(x.getAttributeNS(ns,'val')||'');
        if(x.localName==='t'&&x.closest('p')===p&&!x.closest('del,moveFrom'))s+=x.textContent;
        else if(x.localName==='tab')s+='    ';
        else if(x.localName==='br'||x.localName==='cr')s+='\n';
      }
      s=s.normalize('NFC').replace(/[\u00ad\u200b\ufeff]/g,'').replace(/[\u202f\u00a0]/g,' ');
      count+=s.length;
      check(count<180000&&result.length<4500,'O texto está muito longo. Divida o documento em partes menores.');
      result.push({s,heading});
    }
    check(result.some(x=>x.s.trim()),'O documento não tem texto legível. Para converter uma foto, escolha um arquivo de imagem.');
    return result;
  }
  async function textPDF(parts){
    const {PDFDocument,StandardFonts}=globalThis.PDFLib,doc=await PDFDocument.create();
    const normal=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
    doc.setLanguage('pt-BR');
    const width=595.28,height=841.89,margin=54,max=width-2*margin;
    let page,y;
    function addPage(){check(doc.getPageCount()<250,'Divida o documento em partes menores.');page=doc.addPage([width,height]);y=height-margin}
    addPage();
    for(const {s,heading} of parts){
      const font=heading?bold:normal,size=heading?16:11.5,leading=heading?22:16;
      const w=t=>font.widthOfTextAtSize(t,size);
      function line(t){
        if(y-leading<margin)addPage();
        if(t)page.drawText(t,{x:margin,y:y-size,font,size});
        y-=leading;
      }
      for(const src of s.split('\n')){
        let row='',len=0;
        for(const word of src.trim().split(/\s+/u)){
          if(!word)continue;
          const width=w(word);
          if(row&&len+w(' ')+width>max){line(row);row='';len=0}
          if(width>max){
            for(const c of word){
              const cw=w(c);
              if(len+cw>max){line(row);row='';len=0}
              row+=c;len+=cw;
            }
          }else{
            if(row){row+=' ';len+=w(' ')}
            row+=word;len+=width;
          }
        }
        line(row);
      }
      y+=s? -5:4;
    }
    return new Blob([await doc.save()],{type:'application/pdf'});
  }
  const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
  async function raster(file,target,quality=.94,maxDim=Infinity){
    const head=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const h=String.fromCharCode(...head);
    check((head[0]===255&&head[1]===216&&head[2]===255)||h.startsWith('\x89PNG\r\n\x1a\n')||(h.startsWith('RIFF')&&h.slice(8)==='WEBP'),'O arquivo não é uma foto JPG, PNG ou WebP válida.');
    const bitmap=await createImageBitmap(file).catch(()=>null);
    check(bitmap&&bitmap.width&&bitmap.height,'Não foi possível abrir essa imagem. Tente outra foto.');
    const canvas=document.createElement('canvas');
    try{
      const {width:w,height:h}=bitmap;
      check(w*h<=32000000&&Math.max(w,h)<=16000,'A resolução é muito alta. Escolha uma imagem menor, com até 32 megapixels.');
      const scale=Math.min(1,(target==='pdf'?2600:maxDim)/Math.max(w,h));
      const width=canvas.width=Math.max(1,Math.round(w*scale)),height=canvas.height=Math.max(1,Math.round(h*scale));
      const ctx=canvas.getContext('2d');check(ctx,'Sem memória para essa imagem. Escolha uma foto menor.');
      if(target==='jpg'||target==='pdf'){ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height)}
      ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,width,height);
      const type=target==='pdf'?types.jpg:types[target];
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,quality));
      check(blob&&blob.type===type,'Este navegador não conseguiu gerar o formato escolhido. Tente PNG ou PDF.');
      return blob;
    }finally{bitmap.close();canvas.width=1;canvas.height=1}
  }
  async function photoPDF(files){
    const doc=await globalThis.PDFLib.PDFDocument.create();
    for(const f of files){
      const img=await doc.embedJpg(await (await raster(f,'pdf')).arrayBuffer());
      const [w,h]=img.width>img.height?[841.89,595.28]:[595.28,841.89];
      const page=doc.addPage([w,h]),dims=img.scaleToFit(w-48,h-48);
      page.drawImage(img,{x:(w-dims.width)/2,y:(h-dims.height)/2,...dims});
    }
    return new Blob([await doc.save()],{type:'application/pdf'});
  }
  async function convert(files,target){
    if(target==='pdf'){
      check(globalThis.PDFLib,'O leitor de PDF não carregou. Atualize a página e tente de novo.');
      if(/\.docx$/i.test(files[0].name)){
        return textPDF(paragraphs(await readBody(files[0])));
      }
      return photoPDF(files);
    }
    return raster(files[0],target);
  }
  return {convert,readBody,paragraphs,textPDF,raster,crc32};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Formats;
