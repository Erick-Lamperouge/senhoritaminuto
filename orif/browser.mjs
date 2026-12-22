import assert from 'node:assert/strict';
import {cover} from './views.mjs';
import {readFileSync} from 'node:fs';
import {prepare,editions,forLanguage,home,support,about,pathFor,origin as canonical} from './editorial.mjs';
export async function checkCinema(browser,origin){
 const data=JSON.parse(readFileSync('orif/resenhas.json','utf8')),rows=prepare(data),bad=[];
 const p=await browser.newPage({reducedMotion:'reduce'});
 p.setDefaultTimeout(8500);
 p.on('pageerror',e=>bad.push(e.message));
 p.on('dialog',async d=>{bad.push(d.type());await d.dismiss()});
 await p.route('**/*',r=>{
  const req=r.request();
  if(!req.url().startsWith(origin+'/')||req.method()!=='GET'){bad.push(req.url());return r.abort()}
  return r.continue();
 });
 const go=async url=>{await p.goto(origin+url);await p.evaluate(()=>document.fonts.ready)};
 const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url()+' overflow');
 const shot=async name=>p.screenshot({path:'review-shots/orif-'+name+'.png',fullPage:true,animations:'disabled'});
 await go('/projetos/blogs/');
 await p.fill('#blog-search','orif');
 await p.click('[data-blog-id="orif"] a.primary');
 await p.waitForURL('**/orif/');
 for(const width of [1280,768,390,320]){
   await p.setViewportSize({width,height:885});
   for(const lang of editions){
     for(const route of [home,about,support]){
       const url=route(lang);await go(url);
       assert.equal(await p.getAttribute('html','lang'),lang);
       assert.equal(await p.getAttribute('link[rel="canonical"]','href'),canonical+url);
       assert.equal(await p.getAttribute('meta[name="author"]','content'),'Erick Lamperouge');
       if(!data.indexar)assert.equal(await p.getAttribute('meta[name="robots"]','content'),'noindex,follow');
       assert.equal(await p.locator('iframe,#mascotButton,[data-orif-ad]:visible').count(),0);
       assert.equal(await p.locator('h1').count(),1);
       assert.equal(await p.locator('[data-orif-ad]').count(),route===home?1:0);
       if(route===home){
         assert.equal(await p.locator('[data-review]').count(),forLanguage(rows,lang).length);
         if(forLanguage(rows,lang).length>1){
           await p.fill('#search',forLanguage(rows,lang)[0].edicoes[lang].titulo);
           assert.ok(await p.locator('[data-review]').first().isVisible());
           await p.fill('#search','xyz-orif-empty-search');
           assert.ok(await p.locator('#empty').isVisible());
           await p.fill('#search','');
         }
         assert.ok(await p.locator('.hero img').evaluate(el=>el.complete&&el.naturalWidth>0));
         if(width>760)assert.ok(await p.evaluate(()=>{
            const hero=document.querySelector('.hero').getBoundingClientRect();
            const text=document.querySelector('.intro p').getBoundingClientRect();
            return text.right<=hero.left+hero.width*.48;
         }),'The introduction must end before the illuminated marquee');
         if(lang==='pt-BR'&&width!==320)await shot('home-'+width);
         assert.ok(await p.isVisible('#share-question'));
         const first=await p.innerText('#prompt');await p.click('#another');assert.notEqual(first,await p.innerText('#prompt'));
         await p.click('#theme');assert.equal(await p.getAttribute('html','data-theme'),'light');
         if(width===1280&&lang==='en')await shot('light-en');
         await p.click('#theme');await fits();
       }else if(route===support){
         assert.equal(await p.locator('[data-copy]').count(),4);
         assert.equal(await p.locator('[data-support-qr]').count(),3);
         for(const id of ['btc','eth','xrp'])await p.locator('#value-'+id).evaluate(x=>x.closest('details').open=true);
         if(lang==='pt-BR'&&width===390)await shot('apoie-mobile');
       }else{
         assert.equal(await p.locator('#contato a[href^="mailto:"]').count(),1);
         if(lang==='pt-BR'&&width===1280)await shot('sobre');
       }
       await fits();
     }
     for(const row of forLanguage(rows,lang).slice(0,2)){
       const path=pathFor(lang,row);
       await go(path);await fits();
       assert.equal(await p.getAttribute('link[rel="canonical"]','href'),canonical+path);
       assert.equal(await p.getAttribute('meta[name="robots"]','content'),(data.indexar?'index':'noindex')+',follow');
       assert.equal(await p.locator('h1').textContent(),row.edicoes[lang].titulo);
       const reveal=p.locator('details.spoilers');
       if(await reveal.count()){
         assert.ok(!(await reveal.locator('[data-nosnippet]').isVisible()));
         await reveal.locator('summary').click();
         assert.ok(await reveal.locator('[data-nosnippet]').isVisible());await fits();
         await reveal.locator('summary').click();
       }
     }
   }
 }
 await p.setViewportSize({width:1120,height:820});
 await go('/orif/#pergunta-2');
 assert.match(await p.innerText('#prompt'),/coadjuvante/);
 await p.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.testShare=data}})});
 await p.click('#share-question');assert.equal(await p.evaluate(()=>window.testShare.url),origin+'/orif/#pergunta-2');
 await go('/orif/');await p.locator('.ticket').first().click({position:{x:14,y:34}});
 await p.waitForURL(u=>u.pathname.startsWith('/orif/')&&u.pathname!=='/orif/');
 // A test-only document verifies the complete ticket target even before the first article.
 const preview=cover('pt-BR',[{ano:2025,data:'2026-01-01',edicoes:{'pt-BR':{filme:'Sessão de teste',titulo:'Uma cena para lembrar',chamada:'Uma pergunta antes dos créditos.',texto:['Uma cena.'],slug:'ensaio-de-ingresso'}}}],false);
 await p.route(origin+'/orif/teste-local/',route=>route.fulfill({body:preview,contentType:'text/html'}));
 await p.route(origin+'/orif/resenhas/ensaio-de-ingresso/',route=>route.fulfill({body:'OK',contentType:'text/plain'}));
 await go('/orif/teste-local/');
 await p.locator('.review-card').first().hover();await fits();await shot('ticket-fixture');
 await p.locator('.review-card').click({position:{x:18,y:28}});
 await p.waitForURL('**/orif/resenhas/ensaio-de-ingresso/');
 assert.deepEqual(bad,[]);await p.close();
 console.log('PASS Orif | 2 editions | 4 widths | no third-party requests, ad calls or popups');
}
