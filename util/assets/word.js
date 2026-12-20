'use strict';
// The DOCX body is data, never markup for the page. Build a fresh A4 PDF with
// selectable text and locally decoded raster pictures. No field or link is run.
const WordPDF=(()=>{
  function stop(pt,english){
    const error=Error(t(pt,english));error.known=true;throw error;
  }
  const checkLength=()=>stop('Divida o documento em partes menores.','Split the document into smaller parts.');
  const clean=s=>s.normalize('NFC').replace(/[\u00ad\u200b\ufeff]/g,'').replace(/[\u202f\u00a0]/g,' ');
  // Match namespaces, not prefixes (w: and r: are not mandatory).
  const children=(node,tag)=>node?.getElementsByTagNameNS(node.namespaceURI,tag)??[];
  const child=(node,tag)=>node&&Array.from(node.children).find(x=>x.namespaceURI===node.namespaceURI&&x.localName===tag);
  const value=(node,tag)=>child(node,tag)?.getAttributeNS(node.namespaceURI,'val');
  const enabled=(node,tag)=>!!child(node,tag)&&!/^(0|false|off|none)$/i.test(value(node,tag));
  const limit=(v,min,max,otherwise)=>Number.isFinite(v)&&v>0?Math.max(min,Math.min(max,v)):otherwise;

  async function pictureReader(pkg,doc,notice){
    const paths=new Map(),cache=new Map();
    const xml=await pkg.xml('word/_rels/document.xml.rels',512*1024);
    if(xml){
      const rels=new DOMParser().parseFromString(xml,'application/xml');
      for(const rel of rels.getElementsByTagNameNS('*','Relationship')){
        const target=rel.getAttribute('Target')||'';
        if(rel.getAttribute('TargetMode')==='External'||!rel.getAttribute('Type')?.endsWith('/image'))continue;
        const match=/^(?:\/word\/)?(media\/[\w .-]+\.(?:jpe?g|png))$/i.exec(target);
        if(match)paths.set(rel.getAttribute('Id'),'word/'+match[1]);
      }
    }
    // Bound the expanded picture data separately from the file on disk.
    // Read one picture at a time and retain only the scaled JPEG in the PDF.
    let left=100e6,placements=0;
    return async drawing=>{
      const blip=drawing.getElementsByTagNameNS('*','blip')[0];
      const id=blip&&Array.from(blip.attributes).find(a=>a.localName==='embed')?.value;
      const path=paths.get(id);
      if(!path||++placements>80){notice();return}
      if(!cache.has(path)){
        if(cache.size>=40||!left){notice();return}
        cache.set(path,null);
        try{
          const bytes=await pkg.bytes(path,Math.min(left,32e6));
          if(!bytes){notice();return}
          left-=bytes.length;
          const isPNG=bytes[0]===137&&bytes[1]===80;
          const isJPG=bytes[0]===255&&bytes[1]===216;
          if(!isPNG&&!isJPG){notice();return}
          const jpg=await Formats.raster(new Blob([bytes],{type:isPNG?'image/png':'image/jpeg'}),'jpg',.91,1800);
          cache.set(path,await doc.embedJpg(await jpg.arrayBuffer()));
        }catch{notice();return}
      }
      const image=cache.get(path);
      if(!image)return;
      const extent=drawing.getElementsByTagNameNS('*','extent')[0];
      const width=limit(Number(extent?.getAttribute('cx'))/12700,1,488,image.width*.75);
      return {image,width};
    };
  }

  async function* blocks(body,picture,notice){
    let chars=0,marks=0;
    const paragraphs=children(body,'p');
    if(paragraphs.length>4500)checkLength();
    for(const p of paragraphs){
      if(p.closest('del,moveFrom,drawing,pict'))continue;
      const props=child(p,'pPr');
      const style=value(props,'pStyle')||'';
      const title=/^(heading|title|titulo|título|subtitle|subtítulo)/i.test(style);
      const base=title?(/2|3|^sub/i.test(style)?14:18):11.5;
      const align=value(props,'jc');
      const runs=[];
      for(const r of children(p,'r')){
        if(r.closest('p')!==p||r.closest('del,moveFrom'))continue;
        const rp=child(r,'rPr');
        if(enabled(rp,'vanish'))continue;
        const format={
          bold:child(rp,'b')?enabled(rp,'b'):title,italic:enabled(rp,'i'),underline:enabled(rp,'u'),
          size:limit(Number(value(rp,'sz'))/2,7,48,base),color:value(rp,'color')
        };
        for(const x of r.children){
          if(x.namespaceURI!==p.namespaceURI)continue;
          if(++marks>65000)checkLength();
          if(x.localName==='t'){
            const text=clean(x.textContent);
            chars+=text.length;if(chars>180000)checkLength();
            runs.push({...format,text});
          }else if(x.localName==='tab')runs.push({...format,text:'    '});
          else if(x.localName==='cr'||x.localName==='br')runs.push({page:x.getAttributeNS(p.namespaceURI,'type')==='page',br:true});
          else if(x.localName==='drawing'){
            const img=await picture(x);if(img)runs.push(img);
          }else if(x.localName==='pict'||x.localName==='object')notice();
        }
      }
      yield {runs,align,base,before:enabled(props,'pageBreakBefore')};
    }
  }
  async function render(source,pkg,notice=()=>{}){
    const {PDFDocument,StandardFonts,rgb}=globalThis.PDFLib;
    const doc=await PDFDocument.create();
    doc.setLanguage(t('pt-BR','en'));
    const fonts=await Promise.all(['Helvetica','HelveticaBold','HelveticaOblique','HelveticaBoldOblique'].map(f=>doc.embedFont(StandardFonts[f])));
    const dark=rgb(.08,.1,.13);
    const ink=v=>/^[a-f\d]{6}$/i.test(v)?rgb(...v.match(/../g).map(n=>parseInt(n,16)/255)):dark;
    const width=595.28,height=841.89,margin=48,max=width-2*margin;
    let page,y,drawn=false,lineCount=0;
    const addPage=()=>{
      if(doc.getPageCount()>=250)checkLength();
      page=doc.addPage([width,height]);y=height-margin;
    };
    const space=h=>{if(y-h<margin)addPage()};
    addPage();
    const content=pkg?blocks(source,await pictureReader(pkg,doc,notice),notice)
      :source.split('\n').map(text=>({base:11.5,runs:[{text,size:11.5}]}));
    for await(const {runs,align,base,before} of content){
      if(before&&y<height-margin)addPage();
      let row=[],used=0,largest=base;
      const offset=w=>align==='center'?(max-w)/2:align==='right'||align==='end'?max-w:0;
      function flush(force=false){
        if(!row.length&&!force)return;
        if(++lineCount>13000)checkLength();
        const leading=largest*1.32;
        space(leading);
        let x=margin+offset(used);
        for(const {text,font,size,color,underline,w} of row){
          const baseline=y-largest;
          page.drawText(text,{x,y:baseline,font,size,color});
          if(underline)page.drawLine({start:{x,y:baseline-1.6},end:{x:x+w,y:baseline-1.6},color,thickness:.65});
          if(text.trim())drawn=true;
          x+=w;
        }
        y-=leading;row=[];used=0;largest=base;
      }
      for(const run of runs){
        if(run.br){
          flush(!run.page);
          if(run.page)addPage();
          continue;
        }
        if(run.image){
          flush();
          const pic=run.image,dims=pic.scaleToFit(Math.min(run.width,max),height-2*margin);
          space(dims.height);
          page.drawImage(pic,{x:margin+offset(dims.width),y:y-dims.height,...dims});
          y-=dims.height+4;drawn=true;
          continue;
        }
        const size=run.size,font=fonts[(run.bold?1:0)+(run.italic?2:0)],color=ink(run.color);
        const measure=str=>font.widthOfTextAtSize(str,size);
        function put(text,w){
          if(used+w>max)flush();
          const last=row.at(-1);
          if(last?.run===run){last.text+=text;last.w+=w}
          else row.push({run,text,font,size,color,underline:run.underline,w});
          used+=w;largest=Math.max(largest,size);
        }
        for(const word of run.text.replace(/\t/g,'    ').match(/\S+| +|\n/g)||[]){
          if(word==='\n'){flush(true);continue}
          const w=measure(word);
          if(word.trim()===''&&used+w>max){flush();continue}
          if(w<=max)put(word,w);
          else{
            flush();
            for(const c of word)put(c,measure(c));
          }
        }
      }
      flush(!runs.length);
      y-=base>12?6:4;
    }
    if(!drawn)stop('Não encontrei texto ou imagens compatíveis.','No supported text or pictures found.');
    return new Blob([await doc.save()],{type:'application/pdf'});
  }
  return {render};
})();
