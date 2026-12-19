/** Inert, local-only visual experiment on the integrated build. Never contacts ad services. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {preview} from 'astro';
import {chromium} from 'playwright';
import {advertisingSurface,planSideRails,RAIL_LAYOUT} from './advertising-readiness.mjs';

const origin='http://127.0.0.1:4323';
const server=await preview({server:{host:'127.0.0.1',port:4323},logLevel:'silent'});
let browser;
const report=[];
try{
 let ready=false;
 for(let i=0;i<60;i++){try{if((await fetch(origin+'/')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
 assert.ok(ready);
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{} )});
 mkdirSync('review-shots',{recursive:true});
 const inventory=JSON.parse(readFileSync('.blog-core-source/v2/review-shots/seo-inventory.json','utf8'));
 const article=inventory.pages.find(page=>page.kind==='article'&&page.locale==='pt-BR');
 assert.ok(article?.path?.startsWith('/futebolando/artigos/'),'Need a visible guide for placement tests');
 const english=inventory.pages.find(page=>page.kind==='article'&&page.locale==='en');
 assert.ok(english?.path?.startsWith('/futebolando/en/articles/'));
 const cases=[
  ['english-article',english.path,1920,1080,2],
  ['english-article-mobile',english.path,390,844,0],
  ['football-article-mobile',article.path,390,844,0],
  ['word-download-excluded','/util/converter/',1920,1080,0],
  ['word-download-mobile','/util/en/convert/',390,844,0],
  ['english-support-excluded','/futebolando/en/support/',1920,1080,0],
  ['football-wide','/futebolando/',1920,1080,2],
  ['football-article',article.path,1920,1080,2],
  ['football-english','/futebolando/en/',1920,1080,2],
  ['football-mobile','/futebolando/',390,844,0],
  ['football-tablet','/futebolando/',820,1000,0],
  ['portal-ultrawide','/',2560,1080,2],
  ['portal-desktop','/',1440,1000,0],
  ['portal-mobile','/',390,844,0],
  ['scratch-excluded','/projetos/scratch/',2560,1080,0],
  ['jack-excluded','/projetos/jack-up/',2560,1080,0],
  ['catalog-excluded','/projetos/blogs/',2560,1080,0],
  ['fernando-excluded','/projetos/fernando/',2560,1080,0],
  ['privacy-excluded','/privacidade/',2560,1080,0],
  ['support-excluded','/futebolando/apoie/',1920,1080,0],
 ];
 for(const [name,route,width,height,expected] of cases){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[],unexpectedAds=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const url=r.request().url();
    if(/googlesyndication|doubleclick|googleadservices|googletagmanager|google-analytics/i.test(url))unexpectedAds.push(url);
    return url.startsWith(origin+'/')?r.continue():r.abort();
  });
  await p.addInitScript(()=>{if(window.top!==window)return;try{localStorage.setItem('senhorita-minuto-welcome-v6','1');}catch{}});
  await p.goto(origin+route,{waitUntil:'networkidle'});
  assert.equal(await p.locator('[data-ad-preview],.adsbygoogle,[data-ad-slot]').count(),0,'No mock or real ad may exist in production HTML');
  const main=p.locator(route.startsWith('/util/')?'main#principal':'main#content');
  const rect=await main.boundingBox();
  assert.ok(rect,name+' content missing');
  const initial=await p.evaluate(()=>document.documentElement.scrollWidth);
  const surface=advertisingSurface(route);
  const slots=planSideRails({surface,viewportWidth:width,viewportHeight:height,contentLeft:rect.x,contentRight:rect.x+rect.width,contentTop:rect.y});
  assert.equal(slots.length,expected,name+' unexpected candidate placement');
  if(slots.length){
    await p.evaluate(({slots,english})=>{
      for(const slot of slots){
        const panel=document.createElement('div');
        panel.dataset.adPreview=slot.id;panel.setAttribute('aria-hidden','true');
        panel.style.cssText='position:absolute;pointer-events:none;box-sizing:border-box;z-index:0;display:grid;place-items:center;text-align:center;border:1px dashed currentColor;border-radius:6px;opacity:.75;font:600 12px/1.5 system-ui;padding:10px;background:rgba(127,127,127,.07);left:'+slot.x+'px;top:'+slot.y+'px;width:'+slot.width+'px;height:'+slot.height+'px';
        panel.textContent=english?'LAYOUT STUDY · NO ADS':'ESTUDO DE ESPAÇO · SEM ANÚNCIOS';document.body.append(panel);
      }
    },{slots,english:route.includes('/en/')});
    const after=await main.boundingBox();
    assert.deepEqual(after,rect,name+' content shifted');
    for(const slot of slots){
      const box=await p.locator('[data-ad-preview="'+slot.id+'"]').boundingBox();
      assert.ok(box&&box.x>=0&&box.x+box.width<=width);
      assert.ok(box.x+box.width<=rect.x-RAIL_LAYOUT.contentGap+1||box.x>=rect.x+rect.width+RAIL_LAYOUT.contentGap-1);
      if(surface==='portal'){
        const traveler=await p.locator('#mascotTraveler').boundingBox();
        assert.ok(traveler);
        assert.ok(box.x+box.width<traveler.x||box.x>traveler.x+traveler.width||box.y+box.height<traveler.y);
      }
    }
    await p.screenshot({path:'review-shots/ads-layout-'+name+'.png',animations:'disabled'});
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),initial,name+' horizontal overflow');
  assert.deepEqual(unexpectedAds,[],name+' ad request');
  assert.deepEqual(errors,[],name+' page errors');
  report.push({name,route,viewport:{width,height},surface,slots,content:rect,networkAdRequests:unexpectedAds.length,live:false});
  await p.close();
 }
 // Real public privacy page and its language switch, without interactive characters.
 for(const width of [1440,390]){
   const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   await p.goto(origin+'/privacidade/',{waitUntil:'networkidle'});
   assert.equal(await p.locator('[data-portal-privacy]').count(),1);
   assert.match(await p.locator('h1').textContent(),/Privacidade/);
   assert.equal(await p.locator('#mascotButton,iframe').count(),0);
   await p.locator('#languageTrigger').click();
   await p.locator('[data-language="en"]').click();
   assert.equal(await p.locator('html').getAttribute('lang'),'en');
   assert.equal(await p.locator('h1').textContent(),'Privacy and transparency');
   assert.equal(await p.locator('footer a[href="/privacidade/"]').textContent(),'Privacy');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.close();
 }
 writeFileSync('review-shots/advertising-layout-study.json',JSON.stringify({mode:'inert-layout-review',live:false,portalMotionApproved:false,cases:report},null,2)+'\n');
 console.log('PASS advertising layout: '+report.length+' route/viewport scenarios plus 2 bilingual privacy scenarios; no provider requests');
}finally{await browser?.close();await server.stop();}
