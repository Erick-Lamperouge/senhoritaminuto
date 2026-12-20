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
  // Never extract to disk. Enforce a separate allowlist and expansion budget for each part.
  async function officeParts(file,allow){
    // Office files are ZIP containers. Read only their directory and the
    // requested members. A large unused picture need not be copied into RAM.
    const read=async(start,length)=>{
      check(start>=0&&length>=0&&start+length<=file.size);
      const bytes=await file.slice(start,start+length).arrayBuffer();
      check(bytes.byteLength===length);
      return new DataView(bytes);
    };
    const length=Math.min(file.size,65557);
    const end=await read(file.size-length,length);
    let footer=length-22;
    while(footer>=0&&!(end.getUint32(footer,true)===0x06054b50&&footer+22+end.getUint16(footer+20,true)===length))footer--;
    check(footer>=0&&!end.getUint16(footer+4,true)&&!end.getUint16(footer+6,true));
    let entries=end.getUint16(footer+10,true),p=0;
    const offset=end.getUint32(footer+16,true),dirSize=end.getUint32(footer+12,true);
    check(entries<=4000&&dirSize<=4*1024*1024&&offset+dirSize<=file.size-length+footer);
    const directory=await read(offset,dirSize);
    const u16=i=>directory.getUint16(i,true),u32=i=>directory.getUint32(i,true);
    const decoder=new TextDecoder(),parts=new Map();
    while(entries--){
      check(p+46<=dirSize&&u32(p)===0x02014b50);
      const nl=u16(p+28),nx=p+46+nl+u16(p+30)+u16(p+32);
      check(nx<=dirSize);
      const name=decoder.decode(new Uint8Array(directory.buffer,p+46,nl));
      if(allow(name)){
        check(!parts.has(name));
        parts.set(name,p);
      }
      p=nx;
    }
    const bytes=async(name,budget)=>{
        if(!parts.has(name))return null;
        const p=parts.get(name);
        const start=u32(p+42),expected=u32(p+24),size=u32(p+20),mode=u16(p+10),crc=u32(p+16);
        check(!(u16(p+8)&1)&&start+30<=offset&&[0,8].includes(mode));
        const header=await read(start,30);
        check(header.getUint32(0,true)===0x04034b50&&header.getUint16(8,true)===mode);
        const content=start+30+header.getUint16(26,true)+header.getUint16(28,true);
        check(content+size<=offset&&expected>0);
        const limit='Esse documento é muito longo. Tente converter um trecho menor.';
        check(expected<=budget,limit);
        const member=file.slice(content,content+size);
        let buf;
        if(mode===8){
          check(typeof DecompressionStream==='function','Atualize o navegador para abrir documentos do Word.');
          const stream=member.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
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
        }else{
          check(size===expected);
          buf=new Uint8Array(await member.arrayBuffer());
        }
        check(buf.length===expected&&crc32(buf)===crc);
        return buf;
    };
    async function xml(name,limit=DOC_LIMIT){
      const data=await bytes(name,limit);
      if(!data)return '';
      const markup=new TextDecoder('utf-8',{fatal:true}).decode(data);
      check(!/<!DOCTYPE|<!ENTITY/i.test(markup));
      return markup;
    }
    return {bytes,xml};
  }
  async function wordPackage(file){
    const {bytes,xml}=await officeParts(file,name=>name==='word/document.xml'||name==='word/_rels/document.xml.rels'||/^word\/media\/[\w .-]+\.(?:png|jpe?g)$/i.test(name));
    const body=await xml('word/document.xml');
    check(body);
    return {body,bytes,xml};
  }
  async function readBody(file){return (await wordPackage(file)).body}
  function parseBody(xml){
    const doc=new DOMParser().parseFromString(xml,'application/xml'),ns=doc.documentElement.namespaceURI;
    check(XML_WORD.test(ns)&&doc.documentElement.localName==='document'&&!doc.querySelector('parsererror'));
    const body=doc.getElementsByTagNameNS(ns,'body')[0];check(body);
    return body;
  }
  function paragraphs(xml){
    const body=parseBody(xml),ns=body.namespaceURI;
    const result=[];let count=0;
    for(const p of body.getElementsByTagNameNS(ns,'p')){
      if(p.closest('del,moveFrom,drawing,pict'))continue;
      let s='';
      for(const x of p.getElementsByTagNameNS(ns,'*')){
        if(x.closest('p')!==p||x.closest('del,moveFrom'))continue;
        if(x.closest('r')?.getElementsByTagNameNS(ns,'vanish').length)continue;
        if(x.localName==='t')s+=x.textContent;
        else if(x.localName==='tab')s+='    ';
        else if(x.localName==='br'||x.localName==='cr')s+='\n';
      }
      s=s.normalize('NFC').replace(/[\u00ad\u200b\ufeff]/g,'').replace(/[\u202f\u00a0]/g,' ');
      count+=s.length;
      check(count<180000&&result.length<4500,'O texto está muito longo. Divida o documento em partes menores.');
      result.push({s});
    }
    check(result.some(x=>x.s.trim()),'O documento não tem texto legível. Para converter uma foto, escolha um arquivo de imagem.');
    return result;
  }
  async function plainText(file){
    check(file.size<=800000,'O TXT é muito grande. Use até 180 mil caracteres.');
    let text;
    try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
    catch{check(false,'Salve o TXT com codificação UTF-8 e tente de novo.')}
    text=text.replace(/\r\n?/g,'\n').normalize('NFC');
    check(text.trim()&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text),'Escolha um TXT em UTF-8 com texto legível.');
    check(text.length<=180000&&text.split('\n').length<=4500,'O texto está muito longo. Divida o arquivo em partes menores.');
    return text;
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
      bitmap.close();
      const type=target==='pdf'?types.jpg:types[target];
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,quality));
      check(blob&&blob.type===type,'Este navegador não conseguiu gerar o formato escolhido. Tente PNG ou PDF.');
      return blob;
    }finally{bitmap.close();canvas.width=1;canvas.height=1}
  }
  async function photoPDF(files,alive){
    const doc=await globalThis.PDFLib.PDFDocument.create();
    for(const f of files){
      if(!alive())throw Error('cancel');
      const img=await doc.embedJpg(await (await raster(f,'pdf')).arrayBuffer());
      const [w,h]=img.width>img.height?[841.89,595.28]:[595.28,841.89];
      const page=doc.addPage([w,h]),dims=img.scaleToFit(w-48,h-48);
      page.drawImage(img,{x:(w-dims.width)/2,y:(h-dims.height)/2,...dims});
    }
    return new Blob([await doc.save()],{type:'application/pdf'});
  }
  async function convert(files,target,notice,alive=()=>true){
    if(/\.docx$/i.test(files[0].name)){
      if(target==='txt'){
        const lines=paragraphs(await readBody(files[0])).map(p=>p.s);
        return new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'});
      }
      const pkg=await wordPackage(files[0]);
      return WordPDF.render(parseBody(pkg.body),pkg,notice);
    }
    if(target==='pdf'){
      check(globalThis.PDFLib,'O leitor de PDF não carregou. Atualize a página e tente de novo.');
      return photoPDF(files,alive);
    }
    return raster(files[0],target);
  }
  return {convert,readBody,paragraphs,plainText,raster,crc32,officeParts};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Formats;
