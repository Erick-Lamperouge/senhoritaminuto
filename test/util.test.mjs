import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const file=path=>readFileSync('util/assets/'+path,'utf8');
test('Trena follows shared lifecycle and respects reduced motion',()=>{
 const c=readFileSync('src/components/ToolboxMascot.astro','utf8');
 for(const item of ['createProjectDialogue','data-sm-project-mascot="trena"','prefers-reduced-motion:no-preference','aria-live="polite"'])assert.ok(c.includes(item));
});
test('Portuguese and international catalogues are local and cover different countries',()=>{
 const br=JSON.parse(file('cities/br.json')),intl=JSON.parse(file('cities/world.json'));
 assert.equal(new Set(br.map(r=>r[1])).size,5571);
 assert.ok(br.some(([s,k])=>k===2611606&&s==='Recife, PE'));
 assert.ok(br.some(([s,k])=>k===2504009&&s==='Campina Grande, PB'));
 assert.ok(intl.length>31000&&intl.includes('London, England, United Kingdom'));
});
test('weighted split always conserves the total in minor units',()=>{
 const allocate=runInNewContext(file('conta.js').split('const tool=')[0]+'\nallocate;');
 for(const n of [1,2,3,12,50])for(let amount=0;amount<=305;amount++){
   const shares=Array.from({length:n},(_,k)=>(k+1)*37),r=allocate(amount,shares);
   assert.equal(r.reduce((a,b)=>a+b,0),amount);assert.ok(r.every(Number.isInteger));
 }
 assert.deepEqual([...allocate(10000,[1,1,1])],[3334,3333,3333]);
 assert.deepEqual([...allocate(8000,[2,1,1])],[4000,2000,2000]);
});
test('document conversion escapes XML, rejects invalid ZIP and checks PDF page bounds',async()=>{
 const {Formats,FilesLocal}=runInNewContext(file('formats.js')+'\n'+file('documents.js')+'\n;({Formats,FilesLocal})',{TextEncoder,TextDecoder,DecompressionStream,Blob,t:x=>x});
 const doc=FilesLocal.docx('Café <texto> & conteúdo');
 assert.match(await Formats.readBody(doc),/Café &lt;texto&gt; &amp; conteúdo/);
 const sliced={size:doc.size,slice:doc.slice.bind(doc),arrayBuffer(){throw new Error('Unexpected full document read')}};
 assert.equal(await Formats.readBody(sliced),await Formats.readBody(doc));
 await assert.rejects(Formats.readBody(new Blob(['invalid'])));
 assert.deepEqual([...FilesLocal.parsePages('2, 4-5',5)],[1,3,4]);
 for(const p of ['0','2-1','3-100','','99999999'])if(p)assert.throws(()=>FilesLocal.parsePages(p,5));
});
test('tools avoid trackers and remote processing',()=>{
 for(const name of ['site','everyday','viagem','conta','precos','energia','calc','formats','word','sheets','documents','convert','midia','relogio','calculadora','unidades','foto','sorteio','bingo','bingo-engine','bingo-print','studio','recorte','recorte-worker','paginas','imagens','leitura']){
  const js=file(name+'.js');
  assert.doesNotMatch(js,/navigator\.sendBeacon|XMLHttpRequest|adsbygoogle|googlesyndication|innerHTML|window\.open\(/);
  if(name!=='viagem')assert.doesNotMatch(js,/\bfetch\(/);
 }
});

test('conversion actions, output previews and file extensions stay in sync',()=>{
 const code=file('convert.js');
 const choices=runInNewContext(code.slice(code.indexOf('function choices('),code.indexOf('let outputs='))+';choices',{t:pt=>pt});
 for(const source of ['image','pdf']){
   const options=choices(source,false);
   for(const type of ['png','jpg']){
     assert.ok(options[type].label.includes('Converter')&&options[type].label.endsWith(type.toUpperCase()));
     assert.equal(options[type].action,'Converter para '+type.toUpperCase());
     assert.equal(options[type].ext,type);
   }
 }
 assert.deepEqual(Object.keys(choices('pdf',true)),['merge']);
 assert.deepEqual(Object.keys(choices('image',true)),['pdf']);
 assert.equal(choices('image',false).small.ext,'jpg');
 assert.equal(choices('docx',false).pdf.ext,'pdf');
 assert.equal(choices('pdf',false).extract.ext,'pdf');
 assert.equal(choices('docx',false).txt.ext,'txt');
 assert.equal(choices('pdf',false).webp.ext,'webp');
 for(const src of ['xlsx','csv','pdf']){
   for(const ext of ['xlsx','csv','pdf'])if(src!==ext)assert.equal(choices(src,false)[ext].ext,ext);
 }
 for(const type of ['jpgzip','pngzip'])assert.equal(choices('pdf',false)[type].ext,'zip');
 assert.deepEqual(Object.keys(choices('txt',false)),['pdf','docx']);
});
test('page sharing does not read files, form inputs, or contact other services',()=>{
 const js=readFileSync('public/compartilhar.js','utf8');
 assert.doesNotMatch(js,/\.files\b|\.elements\b|new FormData|XMLHttpRequest|fetch\(|sendBeacon|window\.open\(|localStorage/);
});

test('published tool names, actions and paths are unique and complete in each language',()=>{
 const tools=Object.values(JSON.parse(readFileSync('util/catalog.json','utf8')));
 for(const lang of ['pt-BR','en']){
  const entries=tools.map(tool=>tool[lang]);
  assert.equal(new Set(entries.map(entry=>entry.slug)).size,entries.length);
  for(const item of entries){
   assert.match(item.slug,/^[a-z0-9-]+$/);
   for(const key of ['name','description','action','lead','privacy','title','searchTitle','searchDescription'])assert.ok(item[key].trim());
  }
 }
});

test('TXT accepts UTF-8, handles BOM and line breaks, rejects binary and oversized input',async()=>{
 const formats=runInNewContext(file('formats.js')+'\nFormats;', {TextDecoder,Blob});
 assert.equal(await formats.plainText(new Blob(['\ufeffPão\r\nAção'])), 'Pão\nAção');
 for(const b of [new Uint8Array([255,0,5]),'a\0b',' ','x'.repeat(180001),'a\n'.repeat(4501)])await assert.rejects(formats.plainText(new Blob([b])));
});

test('CSV preserves escaped quotes, line breaks and identifiers and rejects oversized inputs',async()=>{
 const {parseCSV,exportRows}=runInNewContext(file('sheets.js')+'\nSheetsLocal;',{t:pt=>pt,Blob});
 const rows=parseCSV('\ufeffNome;Obs;Código\r\nJosé;"a;\n""b""";005\r\n');
 assert.deepEqual(JSON.parse(JSON.stringify(rows)),[['Nome','Obs','Código'],['José','a;\n"b"','005']]);
 assert.equal(parseCSV('a,b\nc,d')[1][1],'d');
 assert.equal(parseCSV('a\tb\nc\td')[0][1],'b');
 assert.equal(parseCSV('a;b,c','comma')[0][0],'a;b');
 for(const text of ['"open','a;"foo"x',', '.repeat(65),'x\n'.repeat(5001),'a\0b',''])assert.throws(()=>parseCSV(text));
 const safe=await exportRows([['=1+2','-4,2',' @X','+A1','"a"']], 'csv').text();
 assert.equal(safe,'"\'=1+2";"-4,2";"\' @X";"\'+A1";"""a"""\r\n');
});
test('PDF tables align separate text runs and sparse rows without dropping the empty middle cell',()=>{
 const {pdfRows}=runInNewContext(file('sheets.js')+'\nSheetsLocal;',{t:pt=>pt});
 const word=(x,y,str)=>({str,height:10,width:14,transform:[1,0,0,1,x,y]});
 const items=[word(50,10,'B'),word(10,10,'A'),word(100,10,'C'),word(100,50,'Sim'),word(10,50,'São'),word(27,50,'José')];
 assert.deepEqual(JSON.parse(JSON.stringify(pdfRows(items,{convertToViewportPoint:(x,y)=>[x,y]}))),[['A','B','C'],['São José','','Sim']]);
});

const everyday=runInNewContext(file('everyday.js')+'\nEveryday;', {URL,Intl});
test('calendar tools handle leap dates, short months and partial weeks',()=>{
 const {date,age,span}=everyday;
 assert.equal(date('2026-02-29'),null);
 assert.equal(date('0000-01-01'),null);
 const born=date('2000-02-29'),asof=date('2026-02-28'),a=age(born,asof);
 assert.deepEqual([a.years,a.months,a.days,a.toBirthday],[26,0,0,365]);
 const m=age(date('2024-01-31'),date('2024-03-01'));
 assert.deepEqual([m.months,m.days,m.total],[1,1,30]);
 assert.throws(()=>age(asof,born));
 const fri=date('2026-12-18'),mon=date('2026-12-21');
 assert.deepEqual({...span(fri,mon,false)},{days:3,weekdays:1,weekend:2});
 assert.deepEqual({...span(fri,mon,true)},{days:4,weekdays:2,weekend:2});
 assert.deepEqual({...span(mon,mon,false)},{days:0,weekdays:0,weekend:0});
 assert.throws(()=>span(mon,fri,true));
});
test('five percentage modes handle reductions and reject undefined ratios',()=>{
 const {percent}=everyday;
 for(const [op,x,y,result] of [['part',150,20,30],['discount',150,20,120],['increase',150,20,180],['share',1,4,25],['change',100,80,-20],['change',80,100,25]])assert.equal(percent(op,x,y),result);
 for(const args of [['share',1,0],['change',0,1],['discount',10,101],['increase',NaN,10]])assert.throws(()=>percent(...args));
});
test('Unicode words and the direct QR destination stay on the device',()=>{
 const {count,address}=everyday;
 assert.deepEqual({...count('Oi e\u0301!\n\nSol','pt-BR')},{words:3,chars:10,compact:7,paragraphs:2});
 assert.equal(count('👩‍🌾','en').chars,1);
 assert.equal(address('senhoritaminuto.com.br/util/'),'https://senhoritaminuto.com.br/util/');
 assert.equal(address('https://example.org/a?q=1#b'),'https://example.org/a?q=1#b');
 for(const bad of ['','um texto','javascript:alert(1)','ftp://example.org','https://a:b@example.org','https://not a site.com'])assert.throws(()=>address(bad));
});

// Exercise the same algorithms shipped in the browser without constructing a DOM.
function standalone(name,end,exports){
 const src=file(name+'.js');
 assert.ok(src.indexOf(end)>0);
 return runInNewContext(src.slice(0,src.indexOf(end))+'\n;({'+exports+'})');
}
test('clock rolls past midnight, handles countdown rounding and rejects malformed times',()=>{
 const {nextAlarm,clockText}=standalone('relogio','function startClock','nextAlarm,clockText');
 const now=+new Date(2026,11,31,23,59,50);
 assert.equal(nextAlarm('00:01',now),+new Date(2027,0,1,0,1));
 assert.equal(nextAlarm('23:59',now),+new Date(2027,0,1,23,59));
 assert.equal(nextAlarm('08:37',+new Date(2026,3,1,7)),+new Date(2026,3,1,8,37));
 for(const text of ['','24:00','12:60','7:00','10:10:05'])assert.equal(nextAlarm(text,now),null);
 assert.equal(clockText(1001,true),'00:00:02');
 assert.equal(clockText(59999),'00:00:59');assert.equal(clockText(3599001,true),'01:00:00');
});
test('calculator uses precedence, localized decimals, percentages and selectable angle units',()=>{
 const {solve}=standalone('calculadora','function startCalculator','solve');
 for(const [expr,value] of [['2+3×4',14],['200 × (1 − 15%)',170],['2^3^2',512],['-2^2',-4],['2^-2',.25],['√(9)+1,5',4.5],['1e-3',.001],['sin(30)',.5],['log(100)',2],['abs(-5)',5]])assert.ok(Math.abs(solve(expr)-value)<1e-10,expr);
 assert.ok(Math.abs(solve('sin(π/2)',true)-1)<1e-10);
 for(const expr of ['','alert(0)','this','1/0','ln(-1)','sqrt(-1)','tan(90)','2+','2 3','(','1+2)','1.2.3','1e999'])assert.throws(()=>solve(expr));
});
test('measurement units round-trip across all categories, including absolute zero',()=>{
 const {groups,convertUnit:f}=standalone('unidades','function startUnits','groups,convertUnit');
 assert.equal(groups.length,8);
 for(const [k,[,,units]] of groups.entries())for(const [a] of units)for(const [b] of units)assert.ok(Math.abs(f(k,b,a,f(k,a,b,27))-27)<1e-8);
 assert.equal(f(2,'°C','°F',100),212);assert.equal(f(2,'°F','K',-459.67),0);
 assert.equal(f(2,'K','°C',-1),null);assert.equal(f(0,'lb','kg',1),.45359237);
 assert.equal(f(1,'mi','km',1),1.609344);assert.equal(f(7,'MiB','B',1),1048576);
});
test('draws support sparse ranges, selection without replacement and repeated items',()=>{
 const {drawIndexes}=standalone('sorteio','function startDraw','drawIndexes');
 for(const n of [1,2,41,100,2e9+1]){
   const count=Math.min(n,100),xs=drawIndexes(n,count,true,limit=>Math.floor(limit/2));
   assert.equal(new Set(xs).size,count);assert.ok(xs.every(x=>x>=0&&x<n));
 }
 assert.deepEqual([...drawIndexes(1,3,false,()=>0)],[0,0,0]);
 assert.throws(()=>drawIndexes(5,6,true));assert.throws(()=>drawIndexes(0,1,true));
});

const bingo=runInNewContext(file('sorteio.js').split('function startDraw')[0]+file('bingo-engine.js')+'\nBingoModel',{crypto});
const bingoConfig={theme:'natal',seed:'6ec7678e452fde88aeb12591da97ab12',max:75,rows:5,count:100,free:false,rule:'line'};
test('bingo counts distinct sets exactly, even when the pack takes the entire range',()=>{
 assert.equal(bingo.combinations(50,25),126410606437752n);
 assert.equal(bingo.combinations(99,25),181889452290252840761628n);
 assert.equal(bingo.combinations(24,25),0n);
 assert.equal(bingo.limit({...bingoConfig,max:25}),1);
 for(const rows of [3,4,5]){
   for(const free of (rows===5?[false,true]:[false])){
     const k=rows*5-Number(free);
     for(const [max,count] of [[k,1],[k+1,k+1],[50,100],[99,100],[200,100]]){
       const c={...bingoConfig,rows,free,max,count},cards=bingo.pack(c);
       assert.equal(cards.length,count);
       assert.equal(new Set(cards.map(card=>[...card].sort((a,b)=>a-b).join(','))).size,count);
       for(const card of cards){
         assert.equal(card.length,rows*5);
         assert.equal(card[12]===null,free);
         assert.equal(new Set(card).size,card.length);
         assert.ok(card.every(n=>n===null||n>=1&&n<=max));
       }
     }
   }
 }
});
test('bingo columns cover the pool once and produce distinct, sorted cards',()=>{
 const c={...bingoConfig,first:0,max:50};
 const ranges=config=>Array.from(bingo.columns(config),b=>b.label);
 assert.deepEqual(ranges(c),['0–9','10–19','20–29','30–39','40–49']);
 assert.deepEqual(ranges({...c,max:100}),['0–19','20–39','40–59','60–79','80–99']);
 assert.deepEqual(ranges({...c,max:99,first:1}),['1–20','21–40','41–60','61–80','81–99']);
 assert.equal(bingo.total(c),252n**5n);
 assert.equal(bingo.total({...c,max:100}),15504n**5n);
 assert.equal(bingo.total({...c,max:99}),15504n**4n*11628n);
 assert.equal(bingo.total({...c,free:true}),252n**4n*210n);
 assert.equal(bingo.total({...c,max:24}),0n);
 assert.equal(bingo.total({...c,max:24,free:true}),1n);
 assert.equal(bingo.limit({...c,max:26}),6);
 assert.throws(()=>bingo.pack({...c,max:26,count:7}));
 for(const first of [0,1])for(const rows of [3,4,5])for(const free of rows===5?[false,true]:[false]){
   const min=5*rows-Number(free);
   for(const max of [min,min+1,min+2,50,72,99,100,200]){
     const config={...c,first,rows,free,max};
     config.count=bingo.limit(config);
     const bands=bingo.columns(config),cards=bingo.pack(config);
     assert.equal(new Set(cards.map(card=>card.join(','))).size,config.count);
     let next=first;
     bands.forEach(({first:lo,length},i)=>{
       assert.equal(lo,next);
       next+=length;
       assert.ok(length===Math.floor(max/5)||length===Math.ceil(max/5));
       for(const card of cards){
         const col=card.filter((n,j)=>j%5===i&&n!==null);
         assert.equal(card.length,5*rows);
         assert.equal(card[12]===null,free);
         assert.equal(col.length,rows-Number(i===2&&free));
         assert.ok(col.every((n,j)=>n>=lo&&n<next&&(!j||n>col[j-1])));
       }
     });
     assert.equal(next,first+max);
   }
 }
});
test('50 balls cover 1 through 50 for cards, invitations and calls in both layouts',()=>{
 const numbers=Array.from({length:50},(_,i)=>i+1);
 for(const first of [undefined,1]){
   const c={...bingoConfig,max:50,first},cards=bingo.pack(c);
   assert.equal(cards.length,100);
   assert.deepEqual([...new Set(cards.flat())].sort((a,b)=>a-b),numbers);
   assert.deepEqual(Array.from(bingo.pool(c)),numbers);
   assert.deepEqual(bingo.pack(bingo.read(bingo.invite(c,100)).c),cards);
   const calls=new Set();
   for(const n of numbers){
     const chosen=bingo.draw(c,calls,()=>0);
     assert.equal(chosen,n);
     calls.add(chosen);
   }
   assert.equal(bingo.draw(c,calls),null);
   assert.ok(cards.every(card=>bingo.wins(card,calls,'full')));
 }
});
test('the suggested fixes respect the distinct-card limit and the 100-card cap',()=>{
 const c={...bingoConfig,first:1};
 for(const [max,count,limit,fitCount,fitMax] of [
   [50,100,100,null,null],[50,101,100,100,null],[50,0,100,1,null],
   [26,100,6,6,28],[25,2,1,1,26],[24,100,0,null,28],[201,100,0,null,200]
 ]){
   const draft={...c,max,count},fix=bingo.suggestions(draft);
   assert.deepEqual({...fix},{limit,fitCount,fitMax});
   if(fitCount)assert.ok(bingo.valid({...draft,count:fitCount}));
   if(fitMax)assert.ok(bingo.valid({...draft,max:fitMax}));
 }
});
test('the print selection includes card 100 and preserves earlier cards when extended',()=>{
 const print=runInNewContext(file('bingo-print.js')+'\nBingoPrint',{BingoModel:bingo});
 const plan=(first,quantity)=>print.plan({paper:'A4',layout:'4',margin:10,gap:4,first,quantity},100);
 assert.equal(plan(1,100).sheets,25);
 assert.equal(plan(2,100).error,'range');
 assert.equal(plan(2,99).last,100);
 assert.equal(plan(100,1).sheets,1);
 assert.equal(plan(0,1).error,'range');
 assert.equal(plan(101,1).error,'range');
 assert.equal(print.available(2,100),99);
 assert.equal(print.available(6,6),1);
 const c={...bingoConfig,first:1,max:50,count:10},game={c,cards:bingo.pack(c)};
 const larger=print.prepare(game,plan(11,90));
 assert.equal(larger.c.count,100);
 assert.deepEqual(larger.cards.slice(0,10),game.cards);
 assert.equal(print.prepare(larger,plan(2,99)),larger);
});
test('zero is a normal bingo call, including on a card with a free center',()=>{
 const c={...bingoConfig,first:0,max:24,free:true,count:1};
 const [card]=bingo.pack(c),called=new Set();
 assert.deepEqual(Array.from(card),[0,5,10,14,19,1,6,11,15,20,2,7,null,16,21,3,8,12,17,22,4,9,13,18,23]);
 assert.ok(!bingo.wins(card,new Set([1,2,3,4]),'line'));
 assert.ok(bingo.wins(card,new Set([0,1,2,3,4]),'line'));
 assert.ok(bingo.wins(card,new Set([10,11,12,13]),'line'));
 assert.ok(!bingo.wins(card,new Set([4,19,23]),'corners'));
 assert.ok(bingo.wins(card,new Set([0,4,19,23]),'corners'));
 for(let n=0;n<24;n++){
   assert.equal(bingo.draw(c,called,()=>0),n);
   called.add(n);
 }
 assert.equal(bingo.draw(c,called),null);
 assert.ok(bingo.wins(card,called,'full'));
 called.delete(0);
 assert.ok(!bingo.wins(card,called,'full'));
 assert.equal(bingo.draw(c,called),0);
});
test('bingo invitations preserve mixed layouts and specify the starting number for ordered cards',()=>{
 const legacy='#b1.6ec7678e452fde88aeb12591da97ab12.natal.5.1.75.1.line.1';
 assert.deepEqual(Array.from(bingo.pack(bingo.read(legacy).c)[0]),[70,27,2,6,65,32,41,52,19,38,34,12,null,66,69,14,50,44,37,17,15,51,25,39,9]);
 for(const first of [0,1]){
   const c={...bingoConfig,first,max:100,free:true},link=bingo.invite(c,13);
   assert.ok(link.startsWith('#b2.'));
   assert.equal(bingo.read(link).id,13);
   assert.deepEqual(bingo.pack(bingo.read(link).c),bingo.pack(c));
   for(const bad of [link.slice(0,-2),link+'x',link.slice(0,-1)+'2',link.replace('#b2','#b1'),link+'.0'])assert.equal(bingo.read(bad),null);
 }
 for(const first of [-1,2,'0',null])assert.throws(()=>bingo.pack({...bingoConfig,first}));
});
test('bingo invitations reproduce the pack, excluding calls and player marks',()=>{
 const c={...bingoConfig,seed:bingo.seed()};
 const shared=bingo.invite(c),privateCard=bingo.invite(c,92);
 assert.equal(bingo.read(shared).id,0);
 assert.equal(bingo.read(privateCard).id,92);
 assert.deepEqual(bingo.pack(bingo.read(privateCard).c),bingo.pack(c));
 assert.equal(bingo.invite({...c,called:[1,2],marks:[4,5]}),shared);
 for(const bad of [shared+'x',shared+'.',shared.replace('natal','unknown'),shared.replace('.5.0.75.', '.4.1.75.'),shared.replace('.0.75.', '.0.201.'),shared.replace('line','bad'),privateCard.replace('.92','.101'),'#b1.','',null])assert.equal(bingo.read(bad),null);
 for(const bad of [{rows:6},{max:23},{max:33.1},{count:101},{count:0},{rows:4,free:true},{max:25,count:2},{seed:'1'}])assert.throws(()=>bingo.pack({...c,...bad}));
});
test('bingo draw is independent, without repeats, and all patterns support ties',()=>{
 const called=new Set();
 for(let i=0;i<99;i++){
   const value=bingo.draw({max:99},called);
   assert.ok(!called.has(value)&&value>=1&&value<=99);
   called.add(value);
 }
 assert.equal(bingo.draw({max:99},called),null);
 const card=Array.from({length:25},(_,i)=>i+1);
 for(const line of [[1,2,3,4,5],[1,6,11,16,21],[1,7,13,19,25],[5,9,13,17,21]]){
   assert.ok(bingo.wins(card,new Set(line),'line'));
   assert.ok(!bingo.wins(card,new Set(line.slice(1)),'line'));
 }
 assert.ok(bingo.wins(card,new Set([1,5,21,25]),'corners'));
 assert.ok(bingo.wins(card,called,'full'));
 assert.ok(!bingo.wins(card,new Set(card.slice(1)),'full'));
 assert.ok(!bingo.wins(card.slice(0,15),new Set([1,7,13]),'line'));
 assert.ok(bingo.wins(card.slice(0,15),new Set([1,6,11]),'line'));
 card[12]=null;
 assert.ok(bingo.wins(card,new Set([1,7,19,25]),'line'));
 assert.ok(bingo.pack(bingoConfig).every(row=>bingo.wins(row,called,'full')));
});
