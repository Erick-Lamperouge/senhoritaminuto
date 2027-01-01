import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {checkTuner} from './tuner.mjs';
import {checkPdfTasks} from './pdf-tasks.mjs';
export async function checkTools(browser,origin,{withPortal=true}={}){
 const shots='review-shots';
 mkdirSync(shots,{recursive:true});
 const pdfPath='util/assets/lib/pdf.js';
 runInThisContext(readFileSync(pdfPath,'utf8'));
 const pdf=await PDFLib.PDFDocument.create();
 pdf.addPage().drawText('Serviço e viagem');pdf.addPage().drawText('Página dois');
 const buf=Buffer.from(await pdf.save()),sample={name:'teste.pdf',mimeType:'application/pdf',buffer:buf};
 const pt=['','viagem/','converter/','precos/','energia/','conta/','calculadora-de-idade/','calculadora-de-datas/','gerador-de-qr-code/','calculadora-de-porcentagem/','contador-de-palavras/','relogio/','converter-video-e-audio/','calculadora/','redimensionar-imagem/','sorteador/','converter-unidades/','remover-fundo/','editar-pdf/','heic-para-jpg/','organizar-pdf/','editor-de-fotos/','imagem-para-texto/','bingo/','converter-word-em-pdf/','juntar-pdf/','comprimir-pdf/','converter-pdf-em-word/','jpg-em-pdf/','pdf-em-jpg/','comprimir-imagem/','afinador/','apoie/'];
 const en=['en/','en/trip/','en/convert/','en/prices/','en/energy/','en/split/','en/age-calculator/','en/date-calculator/','en/qr-code-generator/','en/percentage-calculator/','en/word-counter/','en/clock/','en/video-to-mp3/','en/calculator/','en/image-resizer/','en/random-number-generator/','en/unit-converter/','en/remove-background/','en/edit-pdf/','en/heic-to-jpg/','en/organize-pdf/','en/photo-editor/','en/image-to-text/','en/bingo/','en/word-to-pdf/','en/merge-pdf/','en/compress-pdf/','en/pdf-to-word/','en/jpg-to-pdf/','en/pdf-to-jpg/','en/compress-image/','en/tuner/','en/support/'];
 const supportIndex=pt.length-1;
 const errors=[],third=[],blocked=[];
 const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',async d=>{errors.push('dialog '+d.type());await d.dismiss()});
 await p.route('**/*',r=>{
   const req=r.request();
   if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('blob:')&&!req.url().startsWith('data:')){third.push(req.url());return r.abort()}
   if(!['GET','HEAD'].includes(req.method())){blocked.push(req.method());return r.abort()}
   return r.continue();
 });
 const open=async(i,eng=false)=>{await p.goto(origin+'/util/'+(eng?en:pt)[i]);await p.evaluate(()=>document.fonts.ready)};
 const checkWidth=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url()+' overflow');
 const shot=async label=>p.screenshot({path:shots+'/util-'+label+'.png',fullPage:true});
 if(withPortal){
   await p.goto(origin+'/');
   await p.locator('#project-search').fill('minuto util');
   const toolLink=p.locator('#portfolio-projects a[href="/util/"]');
   assert.equal(await toolLink.isVisible(),true);
   assert.equal(await p.locator('#mascotButton').count(),1);
   assert.equal(await p.locator('#trena-character,[data-sm-project-mascot]').count(),0);
   await toolLink.locator('.project-card-cta span').first().hover();
   assert.equal(await toolLink.locator('.project-card-cta').evaluate(n=>getComputedStyle(n).textDecorationLine),'none');
   assert.equal(await toolLink.locator('.project-card-cta span').first().evaluate(n=>getComputedStyle(n).textDecorationLine),'underline');
   await shot('portfolio-hover');
   await toolLink.click();await p.waitForURL('**/util/');
   await p.locator('#trena-character').scrollIntoViewIfNeeded();
   await p.locator('#trena-character').click();
   await p.locator('#trena-speech').waitFor({state:'visible'});
   assert.equal(await p.locator('#trena-mascot').getAttribute('data-motion-preference'),'reduce');
   await shot('portal');
   await p.click('[data-filter="music"]');
   assert.equal(await p.locator('.tool-shelf a:visible').getAttribute('href'),'/util/afinador/');
   await p.fill('#tool-filter','violao');
   assert.equal(await p.locator('.tool-shelf a:visible').getAttribute('href'),'/util/afinador/');
   await p.click('[data-filter="pdf"]');
   assert.equal(await p.locator('.tool-shelf a:visible').count(),10);
   await p.click('[data-filter="images"]');
   assert.equal(await p.locator('.tool-shelf a:visible').count(),8);
   await p.click('[data-filter="time"]');
   assert.equal(await p.locator('.tool-shelf a:visible').count(),3);
   assert.ok(await p.isVisible('a[href="/util/relogio/"]'));
   await p.fill('#tool-filter','mp3');
   assert.equal(await p.locator('.tool-shelf a:visible').getAttribute('href'),'/util/converter-video-e-audio/');
   await p.fill('#tool-filter','gasolina');assert.equal(await p.locator('.tool-shelf a:visible').count(),1);
   for(const [query,i] of [['quantos dias faltam',7],['qrcode',8],['porcentagem',9],['palavras',10]]){
     await p.fill('#tool-filter',query);assert.equal(await p.locator('.tool-shelf a:visible').getAttribute('href'),'/util/'+pt[i]);
   }
   await p.fill('#tool-filter','pdf');
   for(const path of ['converter','converter-word-em-pdf','juntar-pdf','comprimir-pdf','converter-pdf-em-word','jpg-em-pdf','pdf-em-jpg','editar-pdf','organizar-pdf','imagem-para-texto'])assert.ok(await p.isVisible('.tool-shelf a[href="/util/'+path+'/"]'));
   await p.click('#languageTrigger');await p.click('[data-language="en"]');await p.waitForURL('**/util/en/');
   assert.equal(await p.getAttribute('.tool-shelf a:first-child','href'),'/util/en/trip/');
   await p.setViewportSize({width:320,height:660});
   for(const reducedMotion of ['no-preference','reduce']){
     await p.emulateMedia({reducedMotion});
     await open(0);
     await p.locator('#trena-mascot[data-motion-preference]').waitFor();
     const pieces=await p.locator('#trena-character .piece').evaluateAll(parts=>parts.map(part=>({
       visible:getComputedStyle(part).display!=='none',moving:part.getAnimations().length>0
     })));
     assert.equal(pieces.length,4);
     for(const piece of pieces){
       assert.equal(piece.visible,reducedMotion==='no-preference');
       assert.equal(piece.moving,reducedMotion==='no-preference');
     }
     const companion=await p.locator('#mascotButton').boundingBox();
     const toolbox=await p.locator('#trena-character').boundingBox();
     assert.ok(companion.y+companion.height<toolbox.y,'The two mascots have separate touch targets');
   }
 }
 const map=await (await p.request.get(origin+'/util/sitemap.xml')).text();
 assert.equal((map.match(/<loc>/g)||[]).length,2*supportIndex);
 for(const width of [1280,360,390]){
   await p.setViewportSize({width,height:870});
   for(const english of [false,true])for(let i=0;i<pt.length;i++){
      await open(i,english);
      assert.equal(await p.locator('html').getAttribute('lang'),english?'en':'pt-BR');
      assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://senhoritaminuto.com.br/util/'+(english?en:pt)[i]);
      assert.equal(await p.locator('[data-util-ad]').count(),i===supportIndex?0:1);
      assert.equal(await p.locator('[data-util-ad]:visible').count(),0);
      const invite=p.locator('a[data-portal-invite]');
      assert.equal(await invite.count(),1);
      assert.equal(await invite.isVisible(),true);
      assert.equal(await invite.getAttribute('href'),'/');
      assert.equal(await invite.getAttribute('target'),'_blank');
      assert.equal(await invite.getAttribute('rel'),'noopener');
      assert.match(await invite.innerText(),english?/Explore the site/:/Conhecer o portal/);
      assert.equal(await p.locator('iframe').count(),0);
      assert.equal(await p.locator('#mascotButton').count(),i===0?1:0);
      assert.equal(await p.locator('#trena-character').count(),i===0?1:0);
      if(i===0){
        assert.equal(await p.locator('.tool-shelf a').count(),supportIndex-1);
        assert.equal(await p.getAttribute('#trena-character img','src'),'/util/art/trena.webp');
        const trena=await p.locator('#trena-character').boundingBox();
        const toolsStart=await p.locator('.browse').boundingBox();
        assert.ok(trena.y+trena.height+8<=toolsStart.y, 'Trena stays clear of the tool search');
        for(let n=1;n<supportIndex;n++)assert.equal(await p.locator('.tool-shelf a').nth(n-1).getAttribute('href'),'/util/'+(english?en:pt)[n]);
      }
      if(i===supportIndex){
        assert.equal(await p.locator('[data-support-qr]').count(),3);assert.equal(await p.locator('[data-copy]').count(),4);
        for(const k of ['btc','xrp','eth'])await p.locator('#pay-'+k).evaluate(n=>n.closest('details').open=true);
      }
      if(i>0&&i<supportIndex){
        assert.equal(await p.locator('.pitch .promise li').count(),3);
        assert.ok((await p.innerText('.pitch .privacy-line')).length>25);
      }
      if(i&&i!==2&&i<=10){
        await p.click('#example');
        await p.locator('#output .big').waitFor({state:'visible'});
      }
      await checkWidth();
      if(!english&&width!==390&&[0,1,2,5,6,8,10,supportIndex].includes(i))await shot(i+'-'+width);
      if(i!==0&&!english&&width===360){await p.click('#more');await checkWidth();await p.click('#less')}
   }
 }
 // Help, privacy and page sharing are common controls with page-specific content.
 for (const eng of [false,true]){
   for(let i=0;i<pt.length;i++){
     await open(i,eng);
     assert.equal(await p.locator('[data-share-page] .sm-share:visible').count(),1,p.url());
     if(!i)continue;
     for(const trigger of ['help','privacy']){
       await p.click('#'+trigger);
       const body=await p.innerText('#infoBody');
       assert.ok(body.trim().length>65);
       if(i!==1)assert.doesNotMatch(body,/Google Maps|rotas brasileiras|Brazilian routes/);
       if(i!==2&&i<17)assert.doesNotMatch(body,/PNG|PDF|DOCX/);
       if(i===2)assert.doesNotMatch(body,/moeda|currency|calculadora|calculator|cidades|cities/i);
       if(i===1&&trigger==='privacy')assert.match(body,/Google Maps/);
       if(i===2&&trigger==='help')assert.match(body,/PNG/);
       await p.keyboard.press('Escape');
     }
   }
 }
 // One pack is shared across both languages. Guests mark independently from the caller.
 for(const eng of [false,true]){
   await p.setViewportSize({width:360,height:840});
   await open(pt.indexOf('bingo/'),eng);
   assert.equal(await p.locator('#bg-grid .bg-letter').allTextContents().then(v=>v.join('')),'BINGO');
   assert.equal(await p.locator('#bg-grid .bg-row').allTextContents().then(v=>v.join('')),'ABCDE');
   const printCards=async()=>{
     await p.click('#bg-settings');await p.click('#bg-setup-print');
     await p.locator('#bg-printing').waitFor({state:'visible'});
   };
   await p.click('#bg-settings');await p.click('#bg-appearance summary');
   await p.click('[data-theme=ano]');await p.click('#bg-appearance summary');await p.click('#bg-create');
   await p.click('#bg-name');
   await p.fill('#bg-alias','Ana Maria Santos');await p.click('#bg-name-ok');
   assert.ok(await p.isVisible('#bg-naming'));
   await p.fill('#bg-alias','Ana Maria');await p.click('#bg-name-ok');
   assert.equal(await p.innerText('#bg-custom-name'),'Ana Maria');
   await printCards();
   await p.click('[data-quantity="20"]');
   await p.fill('#bg-caption','Festa Azul');
   assert.equal(await p.innerText('#bg-index'),eng?'Sheet 1 / 5':'Folha 1 / 5');
   assert.match(await p.textContent('#bg-proof'),/Ana Maria/);
   await p.fill('#bg-first','5');
   assert.doesNotMatch(await p.textContent('#bg-proof'),/Ana Maria/);
   await p.selectOption('#bg-layout','size');
   await p.fill('#bg-width','27');assert.ok(await p.isDisabled('#bg-print-now'));
   await p.fill('#bg-width','8');await p.fill('#bg-height','10');
   await p.click('#bg-paper-options summary');await p.uncheck('#bg-credit');await p.check('#bg-mono');
   assert.doesNotMatch(await p.textContent('#bg-proof'),/senhoritaminuto/);
   assert.ok(await p.isEnabled('#bg-print-now'));
   await p.click('#bg-next-sheet');assert.match(await p.innerText('#bg-index'),/2 \/ 5/);
   await p.click('[data-quantity="active"]');
   const [exported]=await Promise.all([p.waitForEvent('download'),p.click('#bg-download')]);
   const saved=await PDFLib.PDFDocument.load(readFileSync(await exported.path()));
   assert.equal(saved.getPageCount(),1);
   await checkWidth();await p.keyboard.press('Escape');
   await p.click('#bg-settings');
   await p.fill('#bg-max','24');assert.equal(await p.isDisabled('#bg-create'),true);
   await p.click('[data-max="50"]');await p.click('#bg-setup .bg-math summary');
   assert.match(await p.innerText('#bg-possible'),/126[.,]410[.,]606/);
   await p.selectOption('#bg-rows','3');
   await p.fill('#bg-count','2');await p.fill('#bg-max','16');
   await p.click('#bg-create');
   if(await p.isVisible('#bg-yes'))await p.click('#bg-yes');
   await p.click('#bg-next');
   assert.equal(await p.locator('#bg-grid button').count(),0);
   const cells=await p.locator('#bg-grid .bg-cell').allTextContents();
   assert.equal(new Set(cells).size,15);
   await p.click('#bg-invite');
   await p.selectOption('#bg-recipient','2');
   const link=await p.textContent('#bg-link');
   assert.ok(link.startsWith(p.url()+'#b1.'));
   await checkWidth();await p.keyboard.press('Escape');
   await p.click('#bg-screen');await p.click('#bg-draw');await p.keyboard.press('Escape');
   await p.evaluate(()=>{for(let i=1;i<16;i++)document.getElementById('bg-draw').click()});
   assert.equal(await p.isDisabled('#bg-draw'),true);
   assert.equal(await p.locator('#bg-winners button').count(),2);
   await p.click('#bg-panel');
   assert.equal(await p.locator('#bg-numbers .bg-hit').count(),16);
   await p.keyboard.press('Escape');await p.click('#bg-again');await p.click('#bg-yes');
   assert.equal(await p.isVisible('#bg-winners'),false);
   await p.goto(link);await p.waitForSelector('#bg-guest:visible');
   assert.equal(await p.isVisible('#bg-caller'),false);
   assert.deepEqual(await p.locator('#bg-grid button').allTextContents(),cells);
   for(let n=0;n<5;n++)await p.locator('#bg-grid button').nth(n).click();
   assert.ok(await p.isVisible('#bg-stamp.bg-complete'));
   await p.reload();
   assert.equal(await p.locator('#bg-grid [aria-pressed=true]').count(),5);
   await p.click('#bg-clear');await p.click('#bg-yes');
   assert.equal(await p.locator('#bg-grid [aria-pressed=true]').count(),0);
   await p.click('#bg-host');await p.waitForSelector('#bg-caller:visible');
   await p.click('#bg-settings');await p.check('#bg-organize');
   await p.click('[data-max="50"]');
   const ranges=()=>p.locator('#bg-ranges .bg-band').allTextContents();
   assert.equal(await p.inputValue('#bg-start'),'1');
   assert.deepEqual(await ranges(),['1–10','11–20','21–30','31–40','41–50']);
   await p.selectOption('#bg-start','0');
   assert.deepEqual(await ranges(),['0–9','10–19','20–29','30–39','40–49']);
   await p.click('[data-max="100"]');await p.selectOption('#bg-start','1');
   assert.deepEqual(await ranges(),['1–20','21–40','41–60','61–80','81–100']);
   await p.selectOption('#bg-start','0');await p.selectOption('#bg-rows','5');
   await p.check('#bg-free');await p.fill('#bg-max','24');await p.fill('#bg-count','1');
   const bands=await ranges();
   await p.click('#bg-create');assert.ok(await p.isVisible('#bg-confirm'));
   await p.click('#bg-yes');await checkWidth();
   assert.deepEqual(await p.locator('#bg-grid .bg-band').allTextContents(),bands);
   const ordered=await p.locator('#bg-grid .bg-cell').allTextContents();
   assert.equal(ordered[0],'0');assert.equal(ordered[12],'★');
   await printCards();
   const proof=await p.locator('#bg-proof svg text').allTextContents();
   assert.deepEqual(proof.filter(s=>bands.includes(s)),bands);
   assert.deepEqual(proof.filter(s=>/^\d+$/.test(s)),ordered.filter(s=>s!=='★'));
   assert.ok(await p.isDisabled('#bg-plus'));
   assert.ok(await p.isHidden('[data-quantity="extra"]'));
   await p.fill('#bg-quantity','2');assert.ok(await p.isDisabled('#bg-download'));
   await p.click('#bg-print-fix');assert.ok(await p.isEnabled('#bg-download'));
   await p.keyboard.press('Escape');
   await p.evaluate(()=>{for(let i=0;i<24;i++)document.getElementById('bg-draw').click()});
   assert.ok(await p.isDisabled('#bg-draw'));
   await p.reload();await p.click('#bg-panel');
   assert.deepEqual(await p.locator('#bg-numbers .bg-hit').allTextContents(),Array.from({length:24},(_,i)=>String(i)));
   await p.keyboard.press('Escape');await p.click('#bg-invite');await p.selectOption('#bg-recipient','1');
   const orderedLink=await p.textContent('#bg-link');
   assert.ok(orderedLink.startsWith(p.url()+'#b2.'));
   await p.keyboard.press('Escape');await p.goto(orderedLink);await p.waitForSelector('#bg-guest:visible');
   assert.deepEqual(await p.locator('#bg-grid .bg-cell').allTextContents(),ordered);
   await p.click('#bg-grid button[data-number="0"]');await p.reload();
   assert.equal(await p.getAttribute('#bg-grid button[data-number="0"]','aria-pressed'),'true');
   await p.evaluate(()=>sessionStorage.removeItem('mu-bingo-v1-host'));
   // Print more than originally planned, including just the missing cards.
   await p.click('#bg-host');await p.waitForSelector('#bg-caller:visible');
   await p.click('#bg-settings');await p.fill('#bg-count','10');await p.click('#bg-setup-print');
   assert.equal(await p.inputValue('#bg-quantity'),'10');
   await p.click('#bg-personal summary');await p.fill('#bg-names','Ana Maria');
   await p.keyboard.press('Escape');
   await p.click('#bg-draw');
   const ball=await p.innerText('#bg-ball');
   const original=await p.locator('#bg-grid .bg-cell').allTextContents();
   await printCards();await p.click('[data-quantity="20"]');
   assert.match(await p.innerText('#bg-print-total'),/20 .*5 .*A4/);
   await p.click('#bg-plus');assert.equal(await p.inputValue('#bg-quantity'),'21');
   await p.click('#bg-minus');await p.click('[data-quantity="extra"]');
   assert.equal(await p.inputValue('#bg-first'),'11');
   assert.equal(await p.inputValue('#bg-quantity'),'10');
   assert.match(await p.textContent('#bg-name-range'),/11/);
   await p.fill('#bg-names','Clara\nJoão');
   assert.match(await p.textContent('#bg-proof'),/Clara/);
   assert.doesNotMatch(await p.textContent('#bg-proof'),/Ana Maria/);
   await p.click('#bg-to-proof');await p.click('#bg-to-inputs');
   await p.keyboard.press('Escape');
   assert.equal(await p.locator('#bg-card option').count(),10);
   await printCards();
   const [extra]=await Promise.all([p.waitForEvent('download'),p.click('#bg-download')]);
   assert.match(extra.suggestedFilename(),/-11-20\.pdf$/);
   assert.equal((await PDFLib.PDFDocument.load(readFileSync(await extra.path()))).getPageCount(),3);
   await p.keyboard.press('Escape');await p.reload();
   assert.equal(await p.locator('#bg-card option').count(),20);
   assert.equal(await p.innerText('#bg-ball'),ball);
   assert.deepEqual(await p.locator('#bg-grid .bg-cell').allTextContents(),original);
   assert.equal(await p.innerText('#bg-custom-name'),'Ana Maria');
   await p.selectOption('#bg-card','11');assert.equal(await p.innerText('#bg-custom-name'),'Clara');
   await printCards();await p.click('[data-quantity="all"]');await p.fill('#bg-quantity','5');
   assert.equal((await PDFLib.PDFDocument.load(await p.pdf({preferCSSPageSize:true}))).getPageCount(),2);
   assert.equal(await p.locator('#bg-card option').count(),20);
   await p.fill('#bg-quantity','24');
   assert.equal((await PDFLib.PDFDocument.load(await p.pdf({preferCSSPageSize:true}))).getPageCount(),6);
   await p.keyboard.press('Escape');await p.click('#bg-settings');
   assert.equal(await p.inputValue('#bg-count'),'24');
   await p.fill('#bg-count','30');await p.click('#bg-create');
   assert.equal(await p.innerText('#bg-ball'),ball);
   assert.equal(await p.innerText('#bg-custom-name'),'Clara');
   await printCards();assert.equal(await p.inputValue('#bg-quantity'),'30');
   await checkWidth();await p.keyboard.press('Escape');
   // 50 calls, 100 cards, 25 A4 sheets. Neither view may silently switch to a 0-based game.
   const clearBingo=()=>p.evaluate(()=>{
     sessionStorage.removeItem('mu-bingo-v1-host');
     sessionStorage.removeItem('mu-bingo-paper');
   });
   await clearBingo();await p.reload();
   await p.setViewportSize({width:320,height:720});
   await p.click('#bg-settings');await p.click('[data-max="50"]');await p.check('#bg-organize');
   await p.fill('#bg-count','101');
   assert.ok(await p.isDisabled('#bg-create')&&await p.isDisabled('#bg-setup-print'));
   assert.match(await p.innerText('#bg-invalid'),/100/);
   await p.click('#bg-fit-count');assert.equal(await p.inputValue('#bg-count'),'100');
   await p.fill('#bg-max','26');assert.equal(await p.getAttribute('#bg-count','max'),'6');
   await p.click('#bg-fit-max');assert.equal(await p.inputValue('#bg-max'),'28');
   await p.click('[data-max="50"]');
   assert.equal(await p.inputValue('#bg-start'),'1');
   assert.match(await p.innerText('#bg-pool'),/1 .*50/);
   assert.ok(await p.isEnabled('#bg-create'));
   const fits=selector=>p.locator(selector).evaluate(n=>n.scrollWidth<=n.clientWidth+1);
   assert.ok(await fits('.bg-setting-body'),'Settings fit a narrow screen');
   if(!eng)await shot('bingo-settings-mobile');
   await p.click('#bg-setup-print');
   assert.ok(await p.isVisible('#bg-setup[open] #bg-printing'));
   assert.equal(await p.inputValue('#bg-quantity'),'100');
   assert.match(await p.innerText('#bg-index'),/1 \/ 25/);
   assert.ok(await p.isEnabled('#bg-print-now')&&await p.isEnabled('#bg-download'));
   assert.ok(await fits('.bg-editor'),'Print preview fits a narrow screen');
   const numbers=(await p.locator('#bg-proof svg text').allTextContents()).filter(s=>/^\d+$/.test(s));
   assert.equal(numbers.length,100);
   assert.ok(numbers.every(s=>+s>=1&&+s<=50));
   assert.deepEqual(numbers.slice(0,25),await p.locator('#bg-grid .bg-cell').allTextContents());
   await p.fill('#bg-first','2');assert.equal(await p.inputValue('#bg-quantity'),'99');
   assert.match(await p.innerText('#bg-print-limit'),/99/);assert.ok(await p.isEnabled('#bg-download'));
   await p.fill('#bg-first','100');assert.equal(await p.inputValue('#bg-quantity'),'1');
   await p.fill('#bg-first','1');assert.equal(await p.inputValue('#bg-quantity'),'100');
   await p.fill('#bg-first','2');await p.fill('#bg-quantity','100');
   assert.ok(await p.isDisabled('#bg-download'));
   await p.click('[data-quantity="all"]');
   assert.equal(await p.inputValue('#bg-first'),'1');
   assert.equal(await p.inputValue('#bg-quantity'),'100');
   if(!eng){
     await shot('bingo-print-mobile');
     await p.setViewportSize({width:1280,height:900});
     await shot('bingo-print');
     assert.equal((await PDFLib.PDFDocument.load(await p.pdf({preferCSSPageSize:true}))).getPageCount(),25);
   }
   await p.click('#bg-back');assert.equal(await p.inputValue('#bg-count'),'100');
   await p.click('#bg-create');assert.ok(await p.isHidden('#bg-setup'));
   assert.equal(await p.locator('#bg-card option').count(),100);
   assert.match(await p.innerText('#bg-overview'),/1–50/);
   await p.evaluate(()=>{for(let i=0;i<50;i++)document.getElementById('bg-draw').click()});
   assert.ok(await p.isDisabled('#bg-draw'));await p.click('#bg-panel');
   assert.deepEqual(await p.locator('#bg-numbers .bg-hit').allTextContents(),Array.from({length:50},(_,i)=>String(i+1)));
   await p.keyboard.press('Escape');await clearBingo();
 }
 await p.setViewportSize({width:320,height:850});
 await open(11);
 assert.equal(await p.locator('#tone option').count(),19);
 await p.selectOption('#tone','crystal');await p.click('#hear');assert.equal(await p.getAttribute('#hear','aria-pressed'),'true');
 await p.fill('#volume','0');assert.ok(await p.isVisible('#muted'));await p.click('#hear');
 assert.equal(await p.getAttribute('#hear','aria-pressed'),'false');
 await p.fill('#volume','45');await p.click('#motion');await p.click('#minuto');
 assert.ok((await p.innerText('#speech')).includes('Agora'));
 await p.fill('#time-m','0');await p.fill('#time-s','1');await p.click('#start');
 await p.waitForSelector('#work[data-state="done"]');await p.fill('#volume','20');
 assert.equal(await p.innerText('#percent'),'20%');await p.click('#later');
 assert.equal(await p.getAttribute('#work','data-state'),'running');
 await p.click('#reset');await p.click('[data-choice="stopwatch"]');await p.click('#start');
 await p.click('#lap');await p.click('#start');assert.equal(await p.locator('#laps li').count(),1);
 assert.equal(await p.getAttribute('#work','data-state'),'paused');
 await p.click('#reset');await p.click('[data-choice="alarm"]');
 await p.fill('#ring-at','07:45');await p.click('#start');assert.match(await p.innerText('#time-note'),/07:45/);
 await p.click('#reset');await p.click('[data-choice="focus"]');
 assert.equal(await p.innerText('#readout'),'00:25:00');await checkWidth();
 await open(12);
 await p.click('[data-choice="mp3"]');
 assert.equal(await p.locator('#audio-rate option').count(),5);
 await p.setInputFiles('#source-file',{name:'bad.mp4',mimeType:'video/mp4',buffer:Buffer.from('wrong format')});
 await p.waitForFunction(()=>document.querySelector('#media-error').textContent.length>0);
 assert.ok(await p.isDisabled('#media-run'));
 await p.click('#media-clear');
 // A half-second PCM tone exercises the bundled MP3 encoder with no network fixture.
 const pcm=Buffer.alloc(44+44100);
 pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);
 pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);
 pcm.writeUInt32LE(44100,24);pcm.writeUInt32LE(88200,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);
 pcm.write('data',36);pcm.writeUInt32LE(pcm.length-44,40);
 for(let i=0;i<22050;i++)pcm.writeInt16LE(Math.round(3000*Math.sin(i*2*Math.PI*440/44100)),44+2*i);
 await p.setInputFiles('#source-file',{name:'sound.wav',mimeType:'audio/wav',buffer:pcm});
 await p.waitForFunction(()=>!document.querySelector('#media-run').disabled);
 await p.selectOption('#audio-rate','128');await p.click('#media-run');
 const track=p.locator('#media-result a[download$=".mp3"]');
 await track.waitFor({state:'visible',timeout:20000});
 assert.equal(await track.getAttribute('download'),'sound-minuto.mp3');
 await p.waitForFunction(()=>document.querySelector('#media-result audio')?.duration>0.4);
 await p.click('#media-clear');assert.equal(await track.count(),0);
 await open(13);
 await p.fill('#expression','(2 + 3) × 4');await p.click('#equals');assert.equal(await p.innerText('#sum'),'20');
 await p.fill('#expression','1/0');await p.click('#equals');assert.ok(await p.isVisible('#sum.problem'));
 await open(14);
 await p.setInputFiles('#picture',{name:'test.webp',mimeType:'image/webp',buffer:readFileSync('util/assets/art/trena.webp')});
 await p.click('[data-scale="0.5"],[data-scale=".5"]');await p.click('#rotate');
 assert.equal(await p.inputValue('#width-px'),'200');assert.equal(await p.inputValue('#height-px'),'300');
 await p.selectOption('#photo-type','PNG');await p.click('#make-photo');
 await p.waitForSelector('#photo-result a[download$=".png"]');await checkWidth();
 await open(15);
 await p.click('[data-choice="names"]');await p.fill('#names','Lia\nLia\nAna');await p.fill('#picks','2');await p.click('#draw');
 assert.deepEqual((await p.innerText('#draw-result')).split(' · ').sort(),['Ana','Lia']);
 await open(16);await p.click('[data-pair="2"]');await p.fill('#amount','32');
 assert.equal(await p.innerText('#converted'),'0 °C');await p.click('#swap-units');await p.fill('#amount','100');
 assert.equal(await p.innerText('#converted'),'212 °F');
 // A clear multi-page sample catches flips, partial first pages and ordering errors.
 const print=await PDFLib.PDFDocument.create();
 for(const text of ['FIRST PAGE','SECOND PAGE']){
   const sheet=print.addPage([540,760]);
   sheet.drawText(text,{x:30,y:650,size:48});
   sheet.drawText('HELLO WORLD',{x:30,y:570,size:48});
   sheet.drawText('MINUTO UTIL',{x:30,y:480,size:42});
 }
 const readable={name:'read.pdf',mimeType:'application/pdf',buffer:Buffer.from(await print.save())};
 const still={name:'test.webp',mimeType:'image/webp',buffer:readFileSync('util/assets/art/trena.webp')};
 for(const n of [17,18,19,20,21,22]){
   await open(n);
   await p.setInputFiles('#local-file',n===18||n===20?sample:n===22?readable:still);
   if(n===19){await p.waitForSelector('#problem:visible');continue}
   await p.waitForSelector('#studio:visible');assert.equal(await p.isVisible('#picker'),false);
   if(n===17){await p.click('#view');await p.click('#undo')}
   if(n===18){await p.fill('#words','Nome');await p.click('#marks')}
   if(n===20){await p.click('#later');await p.click('#rotate');await p.click('#remove');await p.click('#undo')}
   if(n===21){await p.selectOption('#ratio','1');await p.click('#spin');await p.click('#flip')}
   if(n===22){
     await p.selectOption('#language','eng');await p.click('#read');
     await p.waitForFunction(()=>!document.getElementById('studio').inert,null,{timeout:30000});
     const words=await p.inputValue('#transcript');
     assert.match(words,/FIRST PAGE[\s\S]+HELLO WORLD[\s\S]+SECOND PAGE[\s\S]+HELLO WORLD/);
   }
   await p.click('#save');await p.waitForSelector('#download[href^="blob:"]');await checkWidth();
   await p.click('#discard');assert.ok(await p.isVisible('#picker'));assert.equal(await p.isVisible('#studio'),false);
 }
 await p.goto(origin+'/util/converter/?ignore=private#private');
 await p.setInputFiles('#files',sample);
 await p.selectOption('#format','png');
 assert.equal(await p.innerText('#format option:checked'),'Converter página em PNG');
 assert.match(await p.innerText('#conversion'),/PDF\s*→\s*PNG/);
 assert.equal(await p.innerText('#go'),'Converter para PNG');
 await checkWidth();
 const shareButton=p.locator('[data-share-page] .sm-share');
 await p.evaluate(()=>{
   Object.defineProperties(navigator,{
     canShare:{configurable:true,value:()=>true},
     share:{configurable:true,value:async data=>{window.received=data}},
     clipboard:{configurable:true,value:{writeText:async text=>{window.copiedLink=text}}}
   });
 });
 const url='https://senhoritaminuto.com.br/util/converter/';
 await shareButton.click();
 assert.deepEqual(await p.evaluate(()=>window.received),{url,title:await p.title()});
 await p.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('Cancelled','AbortError')}}));
 await shareButton.click();
 assert.equal(await p.evaluate(()=>window.copiedLink),undefined);
 await p.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:undefined}));
 await shareButton.click();
 await p.waitForFunction(()=>window.copiedLink);
 assert.equal(await p.evaluate(()=>window.copiedLink),url);
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));
 await shareButton.click();
 assert.equal(await p.inputValue('[data-share-page] input[readonly]'),url);
 await checkWidth();
 assert.equal(await p.inputValue('#format'),'png');
 await p.click('#more');await checkWidth();
 await p.click('#less');
 await p.setViewportSize({width:390,height:870});
 await open(2);
 await p.setInputFiles('#files',sample);
 await p.selectOption('#format','png');
 await shot('converter-png');
 await p.click('#privacy');await shot('privacy-converter');await p.click('#info .primary');
 await open(2,true);await p.setInputFiles('#files',sample);await p.selectOption('#format','png');
 assert.equal(await p.innerText('#go'),'Convert to PNG');
 await p.setViewportSize({width:1300,height:900});
 await open(5);
 await p.fill('#amount','100,00');await p.fill('#people','3');
 assert.match(await p.innerText('#live'),/33,34/);
 await p.click('#weighted');await p.fill('#part1','2');
 assert.match(await p.innerText('#live'),/50,00/);
 await p.locator('#gratuity summary').click();await p.click('[data-tip="10"]');
 assert.match(await p.innerText('#live'),/55,00/);
 await p.fill('#people','0');assert.equal(await p.innerText('#live'),'');
 await open(6);
 await p.fill('#birth','2000-02-29');await p.fill('#asof','2026-02-28');await p.click('#go');
 assert.match(await p.innerText('#output .big'),/^26 anos, 0 meses e 0 dias$/);
 await p.fill('#asof','1999-12-31');await p.click('#go');
 assert.equal(await p.getAttribute('#asof','aria-invalid'),'true');
 assert.equal(await p.isVisible('#answer'),false);
 await open(7);
 await p.fill('#begin','2026-12-18');await p.fill('#until','2026-12-21');
 await p.check('#inclusive');await p.click('#go');
 assert.equal(await p.innerText('#output .big'),'4 dias');
 await p.selectOption('#operation','subtract');await p.fill('#offset','18');await p.click('#go');
 assert.match(await p.innerText('#output .big'),/30 de novembro de 2026/);
 await open(8);
 await p.fill('#text','javascript:alert(1)');await p.click('#go');
 assert.equal(await p.getAttribute('#text','aria-invalid'),'true');
 await p.selectOption('#kind','text');await p.fill('#text','Café <script>exemplo</script>');await p.click('#go');
 assert.equal(await p.locator('#output script').count(),0);
 for(const ext of ['png','svg']){
   const [file]=await Promise.all([p.waitForEvent('download'),p.click('[download="qr-code.'+ext+'"]')]);
   const bytes=readFileSync(await file.path());
   if(ext==='png')assert.equal(bytes.subarray(1,4).toString(),'PNG');
   else{assert.match(bytes.toString(),/^<svg /);assert.doesNotMatch(bytes.toString(),/script|exemplo|Café/)}
 }
 await p.fill('#text','novo');assert.equal(await p.locator('#output canvas').count(),0);
 await open(9);
 await p.selectOption('#operation','change');await p.fill('#base','100,50');await p.fill('#factor','80,40');await p.click('#go');
 assert.equal(await p.innerText('#output .big'),'-20%');
 await open(10);
 await p.fill('#text','Café com leite\n\nPão');await p.fill('#limit','3');
 await p.waitForFunction(()=>document.querySelector('#counts').innerText.includes('Corte 1 palavra.'));
 await p.click('#go');assert.equal(await p.innerText('#output .big'),'4 palavras');
 await p.click('#work [type=reset]');assert.equal(await p.inputValue('#text'),'');
 await p.waitForFunction(()=>document.querySelector('#counts b').innerText==='0');
 assert.equal(await p.isVisible('#answer'),false);
 for(const i of [6,7,8,9]){
   await open(i);
   const original=await p.locator('#work input,#work textarea,#work select').evaluateAll(list=>list.map(x=>x.type==='checkbox'?x.checked:x.value));
   if(i===7)await p.selectOption('#operation','add');
   if(i===9)await p.selectOption('#operation','share');
   if(i===8)await p.selectOption('#kind','text');
   if(i===6)await p.fill('#asof','2000-02-29');
   await p.click('#work [type=reset]');
   await p.waitForFunction(values=>{
     const list=Array.from(document.querySelectorAll('#work input,#work textarea,#work select'));
     return list.every((x,n)=>(x.type==='checkbox'?x.checked:x.value)===values[n]);
   },original);
   assert.equal(await p.isVisible('#answer'),false);
   if(i===7)assert.ok(await p.isVisible('#until'));
   if(i===8)assert.equal(await p.locator('#text').getAttribute('placeholder'),'https://senhoritaminuto.com.br/');
   if(i===9)assert.equal(await p.innerText('label[for=factor]'),'Desconto');
 }
 await open(4);
 await p.selectOption('#kind','va');
 for(const [volts,amps] of [['110','10'],['220','5']]){
   await p.fill('#volts',volts);await p.fill('#amps',amps);await p.fill('#pf','1');await p.fill('#hours','1');await p.fill('#rate','1');await p.click('#go');
   assert.match(await p.innerText('#output'),/33,00/);
 }
 await p.selectOption('#kind','kwh');await p.fill('#kwh','15');await p.click('#go');assert.match(await p.innerText('#output'),/15,00/);
 await open(3);
 await p.click('#example');assert.match(await p.innerText('#output'),/9,52%/);
 await p.selectOption('#bu','l');await p.click('#go');assert.ok((await p.innerText('#bu-err')).length);
 await open(1);
 await p.click('#city summary');await p.fill('#start','Recife');
 await p.waitForFunction(()=>[...document.querySelectorAll('#start-cities option')].some(o=>o.value==='Recife, PE, Brasil'));
 await p.fill('#start','Recife, PE, Brasil');await p.fill('#end','Campina Grande, PB, Brasil');
 await p.locator('#maps').waitFor();const u=new URL(await p.getAttribute('#maps','href'));
 assert.equal(u.origin,'https://www.google.com');assert.equal(u.searchParams.get('origin'),'Recife, PE, Brasil');
 if(await p.locator('body').getAttribute('data-roads')==='1'){
   await p.waitForFunction(()=>!!document.querySelector('#distance').value);
   const d=Number((await p.inputValue('#distance')).replace(',','.'));assert.ok(d>130&&d<300);
   await p.click('#swap');
   await p.waitForFunction(()=>!!document.querySelector('#distance').value);
   assert.equal(Number((await p.inputValue('#distance')).replace(',','.')),d);
   assert.equal(await p.inputValue('#start'),'Campina Grande, PB, Brasil');
   assert.equal(await p.inputValue('#end'),'Recife, PE, Brasil');
   await p.fill('#distance','234');await p.click('#swap');
   await p.waitForFunction(()=>document.querySelector('#road-note').textContent.includes('2024'));
   assert.equal(await p.inputValue('#distance'),'234');
   console.log('Minuto Util reference route verified in both directions with manual override:',d);
 }
 await p.fill('#end','London');await p.waitForFunction(()=>document.querySelector('#end-cities option')!==null);
 await p.click('#example');assert.match(await p.innerText('#output'),/5,45/);
 await p.check('#back');await p.click('#go');assert.match(await p.innerText('#output'),/130,00/);
 await open(2);
 // Check the selection limit without allocating or reading a 100 MB fixture.
 const selectSizes=async (ext,sizes)=>p.evaluate(({ext,sizes})=>{
   const picker=document.getElementById('files'),transfer=new DataTransfer();
   sizes.forEach((bytes,i)=>{
     const f=new File(['x'],i+'.'+ext);
     Object.defineProperty(f,'size',{value:bytes});
     transfer.items.add(f);
   });
   picker.files=transfer.files;
   picker.dispatchEvent(new Event('change'));
 },{ext,sizes});
 assert.equal(await p.getAttribute('#file-limit','data-mb'),'100');
 await selectSizes('pdf',[60e6,40e6]);
 assert.equal(await p.innerText('#failure'),'');
 assert.match(await p.innerText('.batch-note'),/100 MB/);
 await selectSizes('pdf',[1]);
 assert.match(await p.innerText('#failure'),/100 MB/);
 assert.equal(await p.locator('#selection .item').count(),2);
 await p.click('#work .clear');
 for(const [ext,limit] of [['csv',2e6],['txt',800000]]){
   await selectSizes(ext,[limit+1]);
   assert.match(await p.innerText('#failure'),ext==='csv'?/2 MB/:/800 kB/);
 }
 const set=async files=>{if(await p.isVisible('#work .clear'))await p.click('#work .clear');await p.setInputFiles('#files',files)};
 const convert=async k=>{
  await p.selectOption('#format',k);await p.click('#go');
  await p.waitForFunction(()=>document.querySelector('#output a[download]')||document.querySelector('#failure').textContent);
  assert.equal(await p.innerText('#failure'),'',k+' '+await p.innerText('#failure'));
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#output a[download]')]);
  assert.equal(await p.locator('#output .note').count(),1);
  const bytes=readFileSync(await download.path());assert.ok(bytes.length);return bytes;
 };
 assert.equal(await p.innerText('h1'),'Converter Arquivos');
 await p.click('[data-mode="word"]');
 assert.match(await p.innerText('#file-limit'),/Cabeçalhos e rodapés ficam de fora/);
 assert.equal(await p.isVisible('#answer'),false);
 await p.click('#sample');
 assert.equal(await p.inputValue('#format'),'pdf');
 await convert('pdf');
 await p.click('.preview-toggle');
 await p.locator('canvas[aria-label="Página 1 / 1"]').waitFor();
 await p.click('.clear');
 assert.equal(await p.locator('#output canvas, #output a[download]').count(),0);
 await p.click('[data-mode="pdf"]');
 await set(sample);
 assert.equal(await p.inputValue('#format'),'docx');
 await p.click('.clear');
 await p.click('[data-mode="more"]');
 assert.equal(await p.isVisible('#route'),true);
 await p.selectOption('#route','csv:xlsx');
 const csv={name:'notas.csv',mimeType:'text/csv',buffer:Buffer.from('Nome;Bairro;Código\nJoão;"São José";0012\nAna;Centro;=2+3')};
 await set(csv);
 assert.equal(await p.inputValue('#format'),'xlsx');
 const excel=await convert('xlsx');assert.equal(excel.readUInt32LE(0),0x04034b50);
 assert.ok(!excel.includes('<f>'));
 const fromCSV=await convert('pdf');
 assert.equal((await PDFLib.PDFDocument.load(fromCSV)).getPageCount(),1);
 await set({name:'tabela.xlsx',mimeType:'application/octet-stream',buffer:excel});
 const fromExcel=await convert('pdf');
 assert.equal((await PDFLib.PDFDocument.load(fromExcel)).getPageCount(),1);
 const csvResult=(await convert('csv')).toString();
 assert.ok(csvResult.includes('"João";"São José";"0012"')&&csvResult.includes("'=2+3"));
 await p.click('.clear');
 await p.click('[data-mode="excel"]');
 await set({...sample,buffer:fromExcel});
 assert.equal(await p.inputValue('#format'),'xlsx');
 assert.equal(await p.innerText('h1'),'Converter Arquivos');
 const extracted=await convert('xlsx');
 assert.ok(extracted.includes('São José')&&extracted.includes('0012'));
 await p.click('.sheet-preview summary');
 assert.equal(await p.innerText('.sheet-scroll tr:nth-child(2) td:nth-child(2)'),'São José');
 await checkWidth();
 assert.ok((await convert('csv')).toString().includes('"João";"São José";"0012"'));
 await set([sample,sample]);const merged=await convert('merge');
 assert.equal((await PDFLib.PDFDocument.load(merged)).getPageCount(),4);
 await set(sample);const single=await convert('extract');assert.equal((await PDFLib.PDFDocument.load(single)).getPageCount(),1);
 const pngPage=await convert('png');assert.equal(pngPage.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const jpg=await convert('jpg');assert.equal(jpg[0],255);
 for(const ext of ['png','jpg']){
  const packed=await convert(ext+'zip');
  assert.equal(packed.readUInt32LE(0),0x04034b50);
  assert.ok(packed.includes('page-001.'+ext)&&packed.includes('page-002.'+ext));
 }
 // Render two pages with direct formatting, embedded media and a remote
 // relationship that must be ignored. No external library or visitor fixture.
 const styled=await p.evaluate(async encoded=>{
    const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const body=new DOMParser().parseFromString(
      '<w:body xmlns:w="'+ns+'" xmlns:a="urn:drawing" xmlns:r="urn:relationships">'+
      '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Primeira</w:t><w:br w:type="page"/></w:r></w:p>'+
      '<w:p><w:r><w:rPr><w:i/></w:rPr><w:t>Última</w:t><w:drawing><a:blip r:embed="photo"/></w:drawing>'+
      '<w:drawing><a:blip r:embed="ignored"/></w:drawing></w:r></w:p></w:body>','application/xml').documentElement;
    const requests=[];let warnings=0;
    const pkg={
      xml:async()=>'<Relationships><Relationship Type="attachment/image" Id="photo" Target="media/embedded.jpg"/>'+
        '<Relationship Type="attachment/image" Id="ignored" TargetMode="External" Target="media/remote.jpg"/></Relationships>',
      bytes:async path=>{requests.push(path);return Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))}
    };
    const blob=await WordPDF.render(body,pkg,()=>warnings++);
    const result=await PDFLib.PDFDocument.load(await blob.arrayBuffer());
    const names=result.context.enumerateIndirectObjects().map(([,o])=>String(o)).join(' ');
    return {warnings,requests,count:result.getPageCount(),bold:names.includes('Helvetica-Bold'),
      italic:names.includes('Helvetica-Oblique'),photo:names.includes('/Subtype /Image')};
 },jpg.toString('base64'));
 assert.deepEqual(styled,{warnings:1,requests:['word/media/embedded.jpg'],count:2,bold:true,italic:true,photo:true});
 const webp=await convert('webp');assert.equal(webp.subarray(8,12).toString(),'WEBP');
 const docx=await convert('docx');assert.equal(docx.readUInt32LE(0),0x04034b50);
 await set({name:'texto.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:docx});
 const word=await convert('pdf');assert.equal((await PDFLib.PDFDocument.load(word)).getPageCount(),1);
 assert.match((await convert('txt')).toString(),/Serviço e viagem/);
 const plain='Conversão de texto\nMaçã & ação <ano>';
 await set({name:'notas.txt',mimeType:'text/plain',buffer:Buffer.from(plain)});
 const txtPDF=await convert('pdf');assert.equal((await PDFLib.PDFDocument.load(txtPDF)).getPageCount(),1);
 const txtDoc=await convert('docx');
 await set({name:'notas.docx',mimeType:'application/octet-stream',buffer:txtDoc});
 assert.equal((await convert('txt')).toString(),plain);
 const img={name:'foto.jpg',mimeType:'image/jpeg',buffer:jpg};
 await set(img);assert.equal((await convert('png'))[0],137);assert.ok((await convert('small')).length<=500000);
 await set([img,img]);const photos=await convert('pdf');assert.equal((await PDFLib.PDFDocument.load(photos)).getPageCount(),2);
 await p.click('.preview-toggle');
 await p.locator('canvas[aria-label="Página 1 / 2"]').waitFor();
 await p.click('.pager button:last-of-type');
 await p.locator('canvas[aria-label="Página 2 / 2"]').waitFor();
 await p.click('.pager button:first-of-type');
 await p.locator('canvas[aria-label="Página 1 / 2"]').waitFor();
 // Create a deterministic image-only PDF and exercise real re-encoding and download.
 const scan=await PDFLib.PDFDocument.create();
 const pngData=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=700;c.height=800;
   const ctx=c.getContext('2d'),img=ctx.createImageData(700,800);
   let seed=41;
   for(let i=0;i<img.data.length;i+=4){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const x=180+(seed>>>26);
     img.data[i]=x;img.data[i+1]=x;img.data[i+2]=x;img.data[i+3]=255;
   }
   ctx.putImageData(img,0,0);ctx.font='44px sans-serif';ctx.fillText('Minuto',80,125);
   return c.toDataURL().split(',')[1];
 });
 const picture=await scan.embedPng(Buffer.from(pngData,'base64'));
 scan.addPage([420,480]).drawImage(picture,{x:0,y:0,width:420,height:480});
 const before=Buffer.from(await scan.save());
 await set({...sample,buffer:before});
 await p.selectOption('#format','xlsx');await p.click('#go');
 await p.locator('#failure').waitFor();
 assert.match(await p.innerText('#failure'),/texto selecionável/);
 assert.equal(await p.locator('#output a[download]').count(),0);
 const after=await convert('reduce');
 assert.ok(after.length<before.length);
 assert.equal((await PDFLib.PDFDocument.load(after)).getPageCount(),1);
 console.log('Minuto Util | compressed scanned PDF',before.length,'to',after.length);
 await set({name:'teste.docx',mimeType:'application/octet-stream',buffer:Buffer.from('corrupt')});
 await p.click('#go');await p.locator('#failure').waitFor();assert.equal(await p.locator('#output a[download]').count(),0);
 assert.deepEqual(errors,[]);assert.deepEqual(third,[]);assert.deepEqual(blocked,[]);
 await checkPdfTasks(p,origin,docx,before);
 assert.deepEqual(errors,[]);assert.deepEqual(third,[]);assert.deepEqual(blocked,[]);
 await p.close();
 await checkTuner(browser,origin);
 console.log('PASS Minuto Util | 66 pages | 3 widths | local downloads | no upload, ads or remote lookups');
}
