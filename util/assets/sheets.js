'use strict';
// Bounded data-only tables. No workbook code, links or original package parts
// are transferred to the new file.
const SheetsLocal=(()=>{
 const MAX_ROWS=5000,MAX_COLS=64,MAX_CELLS=30000,MAX_TEXT=400000;
 function fail(pt,eng){const e=Error(t(pt,eng));e.known=true;throw e}
 function limit(ok){
   if(!ok)fail('Divida a tabela em partes de até 5.000 linhas, 64 colunas, 30 mil células e 400 mil caracteres.',
     'Split the table into parts of up to 5,000 rows, 64 columns, 30,000 cells and 400,000 characters.');
 }
 function check(rows){
   let chars=0,cells=0,cols=0,content=false;
   limit(rows.length<=MAX_ROWS);
   for(const r of rows){
     cols=Math.max(cols,r.length);cells+=r.length;
     limit(cols<=MAX_COLS&&cells<=MAX_CELLS);
     for(const val of r){
       const s=val??'';
       chars+=s.length;limit(chars<=MAX_TEXT&&s.length<=32767);
       if(s.trim())content=true;
     }
   }
   if(!content)fail('Não encontrei dados visíveis nesta tabela.','No visible data found in this table.');
   return cols;
 }
 function delimiter(s){
   // Count unquoted separators in the first record. Prefer semicolons in
   // Brazilian tables containing decimal commas. The UI also allows override.
   const counts={'\t':0,';':0,',':0};
   let quoted=false;
   for(let i=0;i<s.length;i++){
     if(s[i]==='"')quoted=!quoted;
     else if(!quoted){
       if(s[i]==='\n')break;
       if(Object.hasOwn(counts,s[i]))counts[s[i]]++;
     }
   }
   return counts['\t']?'\t':counts[';']?';':',';
 }
 function parseCSV(text,separator){
   const invalid=()=>fail('Confira as aspas e o separador do CSV. Use texto em UTF-8.','Check CSV quotes and delimiter. Use UTF-8 text.');
   const s=text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n');
   if(/[\0-\x08\x0b\x0c\x0e-\x1f]/.test(s))invalid();
   const sep=({comma:',',semi:';',tab:'\t'})[separator]||delimiter(s);
   const rows=[];let row=[],value='',quoted=false,closed=false,count=0;
   for(let i=0;i<=s.length;i++){
     const c=s[i];
     if(quoted){
       if(c===undefined)invalid();
       if(c!=='"')value+=c;
       else if(s[i+1]==='"'){value+='"';i++}
       else {quoted=false;closed=true}
     }else if(c===sep||c==='\n'||c===undefined){
       if(c===undefined&&i&&s[i-1]==='\n')break;
       row.push(value);value='';closed=false;
       limit(++count<=MAX_CELLS&&row.length<=MAX_COLS);
       if(c!==sep){rows.push(row);row=[];limit(rows.length<=MAX_ROWS)}
     }else if(c==='"'&&!value&&!closed)quoted=true;
     else if(closed)invalid();
     else value+=c;
   }
   check(rows);
   return rows;
 }
 function csvField(text){
   // Quoting alone cannot prevent a spreadsheet application from interpreting
   // a leading formula. Allow literal signed numbers, escape other expressions.
   const s=/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(text)&&!/^[-+]?\d+(?:[.,]\d+)?$/.test(text)?"'"+text:text;
   return '"'+s.replaceAll('"','""')+'"';
 }
 function column(n){
   let name='';
   for(n++;n;n=Math.floor((n-1)/26))name=String.fromCharCode(65+(n-1)%26)+name;
   return name;
 }
 function xml(s){
   return s.replace(/_x[0-9a-f]{4}_/ig,m=>'_x005F_'+m.slice(1))
     .replace(/[^\u0009\u000a\u000d\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'')
     .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 }
 function exportRows(rows,target,archive,preview){
   const cols=check(rows);
   preview?.(rows.slice(0,8),rows.length,cols);
   if(target==='csv'){
     const sep=t(';',',');
     const lines=rows.map(row=>Array.from({length:cols},(_,i)=>csvField(row[i]??'')).join(sep));
     return new Blob(['\ufeff',lines.join('\r\n'),'\r\n'],{type:'text/csv;charset=utf-8'});
   }
   // inlineStr preserves identifiers with leading zeroes and formula-looking text.
   const widths=Array(cols).fill(12);
   const body=rows.map((row,i)=>{
     const cells=row.map((s,j)=>{
       if(!s)return '';
       widths[j]=Math.max(widths[j],Math.min(s.length+3,52));
       return '<c r="'+column(j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(s)+'</t></is></c>';
     });
     return '<row r="'+(i+1)+'">'+cells.join('')+'</row>';
   });
   const sizes=widths.map((n,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+n+'" customWidth="1"/>');
   const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
   const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
   const link=(type,path)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+path+'"/></Relationships>';
   const mime='application/vnd.openxmlformats-officedocument.spreadsheetml';
   return archive({
     '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+mime+'.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+mime+'.worksheet+xml"/></Types>',
     '_rels/.rels':link('officeDocument','xl/workbook.xml'),
     'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="'+t('Dados','Data')+'" sheetId="1" r:id="rId1"/></sheets></workbook>',
     'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
     'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'"><cols>'+sizes.join('')+'</cols><sheetData>'+body.join('')+'</sheetData></worksheet>'
   },mime+'.sheet');
 }
 const attr=(node,name)=>node?.getAttribute(name)||'';
 const yes=(node,key)=>/^(?:1|true)$/.test(attr(node,key));
 function sheetError(){fail('Use uma planilha XLSX simples, sem senha. Para arquivos XLS, salve uma cópia como XLSX.','Choose a simple XLSX file without a password. Save older XLS files as XLSX first.')}
 function parseXML(text,root){
   const doc=new DOMParser().parseFromString(text,'application/xml');
   if(doc.querySelector('parsererror')||doc.documentElement.localName!==root)sheetError();
   return doc.documentElement;
 }
 function children(el,key){return Array.from(el?.children||[]).filter(c=>c.localName===key)}
 function child(el,key){return children(el,key)[0]}
 function stringValue(node){
   // Exclude phonetic hints and formatting.
   const raw=Array.from(node?.children||[]).map(x=>
     x.localName==='t'?x.textContent:x.localName==='r'?child(x,'t')?.textContent:'').join('');
   return raw.replace(/_x([0-9a-f]{4})_/ig,(_,hex)=>String.fromCharCode(parseInt(hex,16))).replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g,'');
 }
 function formatValue(text,fmt,base1904){
   if(!/^-?\d+(?:\.\d+)?(?:E[+-]?\d+)?$/i.test(text))return text;
   const n=Number(text);
   if(!Number.isFinite(n))return text;
   if(fmt==='date'||fmt==='dateTime'||fmt==='time'){
     if(n<0||n>2957000)return text;
     const dt=new Date(Date.UTC(1899,11,30)+Math.round((n+(base1904?1462:n<60?1:0))*86400)*1000);
     const iso=dt.toISOString(),date=t(iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4),iso.slice(0,10));
     return fmt==='date'?date:fmt==='time'?iso.slice(11,19):date+' '+iso.slice(11,19);
   }
   const value=fmt==='percent'?String(Number((100*n).toPrecision(14)))+'%':text;
   return t(value.replace('.',','),value);
 }
 function styleFormats(text){
   if(!text)return [];
   const styles=parseXML(text,'styleSheet'),custom=new Map();
   for(const item of children(child(styles,'numFmts'),'numFmt'))
     custom.set(+attr(item,'numFmtId'),attr(item,'formatCode').replace(/"[^"]*"|\\.|\[[^\]]*\]/g,''));
   return children(child(styles,'cellXfs'),'xf').map(x=>{
     const id=+attr(x,'numFmtId'),pattern=custom.get(id)||'';
     if(id===22||(/[yd]/i.test(pattern)&&/[hs]/i.test(pattern)))return 'dateTime';
     if((id>=14&&id<=17)||/[yd]/i.test(pattern))return 'date';
     if((id>=18&&id<=21)||[45,47].includes(id)||/[hs]/i.test(pattern))return 'time';
     if([9,10].includes(id)||pattern.includes('%'))return 'percent';
     return '';
   });
 }
 async function readSheet(file,number){
   const main='xl/workbook.xml',rels='xl/_rels/workbook.xml.rels',shared='xl/sharedStrings.xml',styles='xl/styles.xml';
   const sheetPath=/^xl\/worksheets\/sheet[1-9]\d*\.xml$/;
   const pkg=await Formats.officeParts(file,key=>[main,rels,shared,styles].includes(key)||sheetPath.test(key));
   const book=parseXML(await pkg.xml(main,512000),'workbook');
   const base1904=yes(child(book,'workbookPr'),'date1904');
   const visible=children(child(book,'sheets'),'sheet').filter(x=>['','visible'].includes(attr(x,'state')));
   const chosen=visible[number-1];
   if(!chosen)fail('Aba indisponível. Total de abas visíveis no arquivo: '+visible.length+'.','Sheet unavailable. Visible sheets in this file: '+visible.length+'.');
   const id=Array.from(chosen.attributes).find(x=>x.localName==='id')?.value;
   const links=parseXML(await pkg.xml(rels,512000),'Relationships');
   const ref=children(links,'Relationship').find(node=>attr(node,'Id')===id);
   if(!id||!ref||!/\/worksheet$/.test(attr(ref,'Type'))||attr(ref,'TargetMode')==='External')sheetError();
   const path=attr(ref,'Target'),filePath=path.startsWith('/')?path.slice(1):'xl/'+path;
   if(!sheetPath.test(filePath))sheetError();
   const table=parseXML(await pkg.xml(filePath),'worksheet');
   const strings=await pkg.xml(shared,2000000);
   const ss=strings?children(parseXML(strings,'sst'),'si').map(stringValue):[];
   const formats=styleFormats(await pkg.xml(styles,512000));
   const hidden=new Set();
   for(const c of children(child(table,'cols'),'col')){
     if(yes(c,'hidden')){
       const min=Number(attr(c,'min')),max=Number(attr(c,'max'));
       if(!Number.isInteger(min)||min<1||max<min)sheetError();
       for(let i=min;i<=Math.min(max,MAX_COLS);i++)hidden.add(i-1);
     }
   }
   const rows=[];let chars=0,total=0;
   for(const r of children(child(table,'sheetData'),'row')){
     if(yes(r,'hidden'))continue;
     const row=[];let j=0;
     for(const c of children(r,'c')){
       const pos=attr(c,'r');
       if(pos){
         const label=/^([A-Z]{1,3})[1-9]\d*$/.exec(pos)?.[1];if(!label)sheetError();
         j=Array.from(label).reduce((n,l)=>n*26+l.charCodeAt(0)-64,0)-1;
       }
       const col=j++;
       if(hidden.has(col))continue;
       const type=attr(c,'t'),value=child(c,'v')?.textContent;
       if(child(c,'f')&&(value==null||value===''))fail('Há fórmulas sem resultado salvo. Recalcule e salve no editor antes de converter.','Some formulas have no saved result. Recalculate and save in your spreadsheet editor first.');
       let str=value??'';
       if(type==='s'){
         if(!/^\d+$/.test(str)||ss[+str]===undefined)sheetError();
         str=ss[+str];
       }else if(type==='inlineStr')str=stringValue(child(c,'is'));
       else if(type==='b')str=str==='1'?t('VERDADEIRO','TRUE'):t('FALSO','FALSE');
       else if(type==='n'||!type)str=formatValue(str,formats[+attr(c,'s')],base1904);
       if(!str)continue;
       chars+=str.length;limit(col<MAX_COLS&&chars<=MAX_TEXT);
       while(row.length<col)row.push('');
       row[col]=str;
     }
     if(row.length){
       total+=row.length;limit(rows.length<MAX_ROWS&&total<=MAX_CELLS);
       rows.push(row.filter((_,k)=>!hidden.has(k)));
     }
   }
   check(rows);
   return rows;
 }
 // Infer the grid from positioned, selectable text. Align sparse rows to a
 // reference row with the most columns, within the current PDF page.
 function pdfRows(items,view){
   const words=[];
   for(const item of items){
     if(!item.str?.trim())continue;
     const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);
     if(![x,y,item.width,item.height].every(Number.isFinite))sheetError();
     words.push({x,y,end:x+item.width,h:Math.max(1,item.height),s:item.str.trim()});
   }
   words.sort((a,b)=>a.y-b.y||a.x-b.x);
   const lines=[];
   for(const word of words){
     const line=lines.at(-1);
     if(line&&Math.abs(line[0].y-word.y)<Math.max(1.5,Math.min(line[0].h,word.h)*.35))line.push(word);
     else lines.push([word]);
   }
   if(!lines.length)return [];
   limit(lines.length<=MAX_ROWS);
   let guide=[];
   const grid=lines.map(line=>{
     const cells=[];
     for(const w of line.sort((a,b)=>a.x-b.x)){
       const last=cells.at(-1);
       const gap=w.x-(last?.end??0);
       if(!last||gap>Math.max(3,w.h*.74))cells.push({...w});
       else {last.s+=(gap>w.h*.12?' ':'')+w.s;last.end=Math.max(last.end,w.end)}
     }
     limit(cells.length<=MAX_COLS);
     if(cells.length>guide.length)guide=cells;
     return cells;
   });
   return grid.map(cells=>{
     const row=[];
     for(let i=0;i<cells.length;i++){
       const cell=cells[i];
       let j=row.length;
       while(j<guide.length-(cells.length-i)&&Math.abs(guide[j+1].x-cell.x)<Math.abs(guide[j].x-cell.x)){row.push('');j++}
       row.push(cell.s);
     }
     return row;
   });
 }
 async function tablePDF(rows,alive){
   const cols=check(rows);
   if(cols>12)fail('Use até 12 colunas para gerar o PDF em A4. Para uma tabela maior, escolha outro formato.','Use up to 12 columns for an A4 PDF. Choose another format for wider tables.');
   const {PDFDocument,StandardFonts,rgb}=globalThis.PDFLib;
   const doc=await PDFDocument.create();
   const font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
   const size=cols<=5?10:cols<=9?9:8,margin=28,line=size+3;
   const [w,h]=cols<=4?[595.28,841.89]:[841.89,595.28];
   const available=w-2*margin;
   const weights=Array(cols).fill(0);
   for(const r of rows)r.forEach((s,k)=>{weights[k]=Math.max(weights[k],Math.min(s.length,38))});
   const sum=weights.reduce((a,b)=>a+b,0)||1;
   const widths=weights.map(len=>38+(available-cols*38)*len/sum);
   const ink=rgb(.095,.22,.205),teal=rgb(.04,.34,.30),light=rgb(.94,.97,.955),white=rgb(1,1,1),border=rgb(.78,.85,.82);
   function wrap(text,width,face){
     const lines=[];
     for(const part of text.replace(/\t/g,'  ').split(/\r\n?|\n/)){
       let s='';
       for(const letter of part){
         if(s&&face.widthOfTextAtSize(s+letter,size)>width){
           const space=s.lastIndexOf(' ');
           lines.push(space>0?s.slice(0,space):s);
           s=space>0?s.slice(space+1):'';
           if(face.widthOfTextAtSize(s+letter,size)>width){lines.push(s);s=''}
         }
         s+=letter;
       }
       lines.push(s);
     }
     return lines;
   }
   function shape(row,face){
     const cells=widths.map((width,j)=>wrap(row[j]||'',width-12,face));
     return {cells,face,height:Math.max(...cells.map(x=>x.length))*line+10};
   }
   let page,y=0;
   function draw({cells,face,height},bg,fg){
     let x=margin;
     y-=height;
     cells.forEach((values,j)=>{
       page.drawRectangle({x,y,width:widths[j],height,color:bg,borderWidth:.45,borderColor:border});
       values.forEach((s,k)=>{
         if(s)page.drawText(s,{x:x+6,y:y+height-5-size-k*line,size,font:face,color:fg});
       });
       x+=widths[j];
     });
   }
   const header=shape(rows[0],bold);
   for(let i=0;i<rows.length;i++){
     if(i%75===0){await new Promise(resolve=>setTimeout(resolve,0));if(!alive())throw Error('cancel')}
     const row=i?shape(rows[i],font):null;
     if(header.height+(row?.height||0)>h-2*margin-12)
       fail('Há uma linha grande demais para uma página. Divida o conteúdo dessa linha.','A row exceeds the page height. Split the long row before converting.');
     if(!page||y-(row?.height||0)<margin+12){
       if(doc.getPageCount()>=150)fail('O PDF passaria de 150 páginas. Divida a tabela.','The PDF would exceed 150 pages. Split the table.');
       page=doc.addPage([w,h]);y=h-margin;
       page.drawText(t('Página ','Page ')+doc.getPageCount(),{x:margin,y:18,size:8,font,color:ink});
       draw(header,teal,white);
     }
     if(i)draw(row,i%2?white:light,ink);
   }
   return new Blob([await doc.save()],{type:'application/pdf'});
 }
 async function convert(file,target,opts,archive,alive){
   let rows;
   if(/\.csv$/i.test(file.name)){
     limit(file.size<=2000000);
     let text;
     try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
     catch{fail('Salve o CSV em UTF-8.','Save the CSV as UTF-8.')}
     rows=parseCSV(text,opts.separator);
   }else{
     if(!/^[1-9]\d{0,3}$/.test(opts.sheet))fail('Informe o número da aba a partir de 1.','Enter the sheet number starting at 1.');
     try{rows=await readSheet(file,Number(opts.sheet))}
     catch(e){if(e.known)throw e;sheetError()}
   }
   if(!alive())throw Error('cancel');
   return target==='pdf'?tablePDF(rows,alive):exportRows(rows,target,archive,opts.tablePreview);
 }
 return {convert,exportRows,parseCSV,pdfRows};
})();
