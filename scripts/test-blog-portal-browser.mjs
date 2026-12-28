import assert from 'node:assert/strict';
import {preview} from 'astro';
import {mkdirSync,readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {checkVotes} from './test-feedback.mjs';
import {checkAudience} from './test-audience.mjs';
const origin='http://127.0.0.1:4321';
const profile=JSON.parse(readFileSync('.blog-core-source/v2/config/futebolando-trust.json','utf8'));
const support=JSON.parse(readFileSync('.blog-core-source/v2/config/futebolando-support.json','utf8'));
const inventory=JSON.parse(readFileSync('.blog-core-source/v2/review-shots/seo-inventory.json','utf8'));
const server=await preview({server:{host:'127.0.0.1',port:4321},logLevel:'silent'});
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(origin+'/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,500));}
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:process.env.CHROMIUM_PATH?['--no-sandbox']:[]});mkdirSync('review-shots',{recursive:true});
 await checkVotes(browser,origin);
 await checkAudience(browser);
 for(const [route,width] of [['/engenharia/',390],['/engenharia/en/',1440]]){
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'no-preference'});
  await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-26T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-26T12:01:00Z'));
  await page.goto(origin+route);
  const checkScene=async name=>{
   assert.equal(await page.locator('[data-project][aria-pressed=true]').getAttribute('data-project'),name);
   const src=await page.locator('#project-view').evaluate(async img=>{await img.decode();return img.currentSrc});
   assert.ok(src.includes('/projeto-'+name),src);
  };
  await checkScene('casa');
  for(const [delay,before,after] of [[5000,'casa','apartamento'],[5000,'apartamento','casa'],[15000,'casa','apartamento']]){
   await page.clock.runFor(delay-1);
   await checkScene(before);
   await page.clock.runFor(1);
   await checkScene(after);
  }
  await page.locator('[data-project="casa"]').click();
  await page.clock.runFor(14999);
  await checkScene('casa');
  await page.locator('.scene-playback').click();
  await page.clock.runFor(31000);
  await checkScene('casa');
  await page.locator('[data-project="apartamento"]').press('Enter');
  await checkScene('apartamento');
  await page.locator('.scene-playback').press('Space');
  await page.clock.runFor(15000);
  await checkScene('casa');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await checkScene('apartamento');
  await page.clock.runFor(31000);
  await checkScene('apartamento');
  for(const id of ['indice-livro','indice-guia','indice-banheiro','indice-guia-banheiro']){
   await page.locator('[data-index="'+id+'"]').click();
   assert.ok(await page.locator('#'+id).evaluate(el=>el.open),route+' '+id);
  }
  await page.locator('#banheiro .excerpt summary').click();
  assert.ok(await page.locator('#banheiro .excerpt ul').isVisible());
  for(const w of [...new Set([width,320,390,840,1440])]){
   await page.setViewportSize({width:w,height:850});
   const overflow=await page.locator('#livros').evaluate(el=>[...el.querySelectorAll('summary,.offer a,.volume-nav a')].filter(a=>{
    const box=a.getBoundingClientRect();
    return box.width===0||box.left<0||box.right>document.documentElement.clientWidth+1||a.scrollWidth>a.clientWidth+2;
   }).map(a=>a.innerText));
   assert.deepEqual(overflow,[],route+' width '+w+' '+overflow.join(', '));
  }
  await page.close();
 }
 console.log('PASS Engineering books | indexes, sample and responsive offers');
 console.log('PASS Engineering backgrounds | first cycle, repeat, manual choice, pause and reduced motion');
 // Exercise one page across all local periods. Each capture uses the production background.
 for(const [width,height] of [[1440,800],[390,844],[820,900],[320,800]]){
  const mobile=width<=720, suffix=mobile?'-celular':'';
  const p=await browser.newPage({viewport:{width,height},timezoneId:'America/Recife',reducedMotion:'reduce'});
  const requests=new Set(),errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  p.on('request',req=>{
    const url=new URL(req.url());
    if(url.pathname.startsWith('/assets/ceus/'))requests.add(url.pathname);
  });
  const localTime=h=>new Date(Date.UTC(2026,11,18,h+3,0,0));
  // Capture the returning visitor view without the temporary welcome speech over the art.
  await p.addInitScript(site=>{
    if(window===window.top && location.origin===site)localStorage.setItem('senhorita-minuto-welcome-v6','1');
  },origin);
  await p.clock.setFixedTime(localTime(6));
  await p.goto(origin+'/',{waitUntil:'networkidle'});
  assert.deepEqual([...requests],['/assets/ceus/recife'+suffix+'.svg']);
  const geometry=()=>p.locator('.hero h1,.hero-actions,.hero-directory,#projetos').evaluateAll(nodes=>nodes.map(node=>{
    const {x,y,width,height}=node.getBoundingClientRect();return [x,y,width,height];
  }));
  const positions=await geometry();assert.equal(positions.length,4);
  if(!mobile){
    const clear=await p.evaluate(()=>{
      const art=getComputedStyle(document.querySelector('.timed-cover .hero-copy'),'::before');
      const bottom=document.querySelector('.timed-cover').getBoundingClientRect().bottom-parseFloat(art.bottom);
      return bottom<=document.querySelector('#projetos h2').getBoundingClientRect().top;
    });
    assert.ok(clear,'Cover overlaps the projects heading at '+width);
  }
  for(const [hour,sky] of [[6,'recife'],[12,'bussola'],[18,'jade'],[0,'lua']]){
    await p.clock.setFixedTime(localTime(hour));
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    assert.equal(await p.locator('html').getAttribute('data-sm-cover'),sky);
    const asset='/assets/ceus/'+sky+suffix+'.svg';
    const layer=await p.locator('.timed-cover .hero-copy').evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
    assert.ok(layer.includes(asset),layer);
    await p.evaluate(async path=>{
      const img=new Image();img.src=path;await img.decode();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    },asset);
    assert.deepEqual(await geometry(),positions);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Sky overflow at '+width);
    if(width===1440||width===390||sky==='recife'||sky==='bussola')
      await p.screenshot({path:'review-shots/capa-'+sky+'-'+width+'.png',animations:'disabled'});
  }
  assert.equal(requests.size,4);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS home cover | four local periods at four widths | no layout shift | one initial sky');
 // A returning visitor keeps the same clock across all introductions.
 for(const [width,height] of [[1440,790],[390,844],[820,950]]){
  const p=await browser.newPage({viewport:{width,height},timezoneId:'America/Recife',reducedMotion:'reduce'});
  const errors=[],skies=new Set();
  p.on('pageerror',error=>errors.push(error.message));
  await p.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  p.on('request',r=>{const s=new URL(r.url()).pathname;if(s.startsWith('/assets/ceus/'))skies.add(s)});
  await p.addInitScript(site=>{
    if(window===window.top && location.origin===site)localStorage.setItem('senhorita-minuto-welcome-v6','1');
  },origin);
  const routes=[
    ['projetos/scratch','scratchCat'],['projetos/fernando','fernandoInline'],
    ['projetos/jack-up','jack-character'],['projetos/blogs','archive-character'],
    ['util','trena-character'],['util/en','trena-character'],['privacidade',null]
  ];
  for(const [i,[path,id]] of routes.entries()){
    const slot=[1,3,2,1,0,2,3][i],sky=['lua','recife','bussola','jade'][slot];
    await p.clock.setFixedTime(new Date(Date.UTC(2026,11,18,slot*6+3)));
    skies.clear();
    await p.goto(origin+'/'+path+'/',{waitUntil:'networkidle'});
    const asset='/assets/ceus/'+sky+(width<=720?'-celular':'')+'.svg';
    assert.deepEqual([...skies],[asset],path);
    assert.ok((await p.locator('body').evaluate(b=>getComputedStyle(b,'::before').backgroundImage)).includes(asset),path);
    assert.equal(await p.locator('header a.brand[href="/"]').count(),1);
    if(id)assert.equal(await p.locator('#'+id+',#mascotButton').count(),2,path);
    if(id==='trena-character'){
      const clear=await p.evaluate(()=>{
        const art=getComputedStyle(document.body,'::before');
        const labels=document.querySelectorAll('.utility-hall .browse h2, .utility-hall label[for="tool-filter"]');
        return labels.length===2 && [...labels].every(el=>el.getBoundingClientRect().top>=parseFloat(art.height));
      });
      assert.ok(clear,'Sky over tool directory at '+path+' '+width);
    }
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' '+width);
    if(i<5)await p.screenshot({path:'review-shots/portal-'+path.split('/').pop()+'-'+width+'.png',animations:'disabled'});
  }
  for(const path of ['futebolando/transparencia','futebolando/en/transparency']){
    await p.goto(origin+'/'+path+'/',{waitUntil:'networkidle'});
    for(const section of ['#about','footer']){
      const home=p.locator(section+' [data-network-home]'),catalog=p.locator(section+' [data-network-catalog]');
      assert.equal(await home.getAttribute('href'),'/');assert.ok(await home.isVisible());
      assert.equal(await catalog.getAttribute('href'),'/projetos/blogs/');assert.ok(await catalog.isVisible());
    }
    assert.equal(await p.locator('[data-sm-clock],#mascotButton').count(),0);
    if(path==='futebolando/transparencia'){
      await p.locator('#about').screenshot({path:'review-shots/sobre-'+width+'.png',animations:'disabled'});
      await p.locator('footer').screenshot({path:'review-shots/rodape-'+width+'.png',animations:'disabled'});
    }
    await p.locator('#about [data-network-home]').click();
    await p.waitForURL(origin+'/');assert.equal(await p.locator('[data-sm-space="home"]').count(),1);
    await p.goBack();
    await p.locator('footer [data-network-catalog]').click();
    await p.waitForURL(origin+'/projetos/blogs/');assert.equal(await p.locator('#archive-character').count(),1);
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS portal skies | five project introductions, EN utility hall, privacy and both blog return paths at three widths');
 for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await p.goto(origin+'/',{waitUntil:'networkidle'});
  assert.equal(await p.locator('#mascotButton').count(),1);
  assert.equal(await p.locator('#portfolio-projects .project-card-link:visible').count(),5);
  await p.locator('#project-search').fill('blogs');assert.equal(await p.locator('#portfolio-projects .project-card-link:visible').count(),1);
  await p.locator('#portfolio-projects a[href="/projetos/blogs/"]').click();
  await p.waitForURL('**/projetos/blogs/');
  assert.equal(await p.locator('#archive-character').count(),1);assert.equal(await p.locator('#mascotButton').count(),1);
  await p.locator('#archive-character').scrollIntoViewIfNeeded();
  await p.locator('#archive-character').click();
  assert.equal(await p.locator('#archive-speech').evaluate(el=>getComputedStyle(el).position),'absolute');
  assert.equal(await p.locator('#archive-mascot').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
  assert.ok(await p.locator('#archive-speech').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;}),'archive bubble overflow');
  await p.waitForFunction(()=>document.querySelector('#mascotTraveler')?.getAttribute('data-mode')==='interaction',{},{timeout:18000});
  assert.equal(await p.locator('#portalLeft.is-open,#portalRight.is-open').count(),0);
  assert.equal(await p.locator('#archive-speech').isVisible(),false);
  await p.waitForFunction(()=>!document.querySelector('#mascotTraveler')?.classList.contains('interacting'),{},{timeout:18000});
  await p.locator('#selector-next').click();
  assert.equal(await p.locator('[data-selector-index="1"]').getAttribute('data-slot'),'front');
  assert.equal(await p.locator('[data-selector-detail="1"] a').getAttribute('href'),'/orif/');
  assert.equal(await p.locator('[data-selector-detail="2"] a').count(),0);
  assert.equal(await p.locator('[data-selector-detail="3"] a').getAttribute('href'),'/engenharia/');
  await p.locator('#selector-prev').click();
  assert.equal(await p.locator('[data-selector-index="0"]').getAttribute('data-slot'),'front');
  assert.equal(await p.locator('#selector-stage a[href]').count(),3);
  assert.equal(await p.locator('#selector-stage a[aria-pressed]').count(),0);
  assert.equal(await p.locator('#selector-stage button[data-selector-index="2"]').count(),1);
  await p.locator('#selector-stage').focus();await p.keyboard.press('ArrowLeft');
  assert.equal(await p.locator('[data-selector-index="3"]').getAttribute('data-slot'),'front');
  await p.keyboard.press('Home');
  assert.equal(await p.locator('[data-selector-index="0"]').getAttribute('data-slot'),'front');
  assert.equal(await p.locator('[data-blog-entry]').count(),3);
  await p.locator('#selector-motion').click();assert.equal(await p.locator('#selector-stage').getAttribute('data-paused'),'true');await p.locator('#selector-motion').click();
  assert.equal(await p.locator('[data-selector-index="0"] .selector-emblem').evaluate(el=>getComputedStyle(el).animationName),'none');
  await p.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await p.locator('[data-selector-index="0"] .selector-emblem').evaluate(el=>getComputedStyle(el).animationDuration),'6s');
  assert.equal(await p.locator('[data-selector-index="1"] .selector-emblem').evaluate(el=>getComputedStyle(el).animationDuration),'7.5s');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.locator('#blog-search').fill('orcamento obra');
  assert.equal(await p.locator('[data-blog-entry]:visible a.primary').getAttribute('href'),'/engenharia/');
  await p.locator('#blog-search').fill('marvel');assert.equal(await p.locator('[data-blog-entry]:visible').count(),1);
  assert.equal(await p.locator('[data-blog-entry]:visible a.primary').getAttribute('href'),'/orif/');
  await p.locator('#blog-search').fill('unknown-test');assert.equal(await p.locator('[data-blog-entry]:visible').count(),0);
  await p.locator('#blog-search').fill('futebol');assert.equal(await p.locator('[data-blog-entry]:visible').count(),1);
  await p.locator('#blog-search').fill('');
  await p.locator('#languageTrigger').click();await p.locator('[data-language="en"]').click();assert.equal(await p.locator('html').getAttribute('lang'),'en');
  assert.equal(await p.locator('h1').textContent(),'Blog Network');assert.equal(await p.locator('#selector-heading').textContent(),'Choose a universe');
  for(const id of ['engenharia','futebolando','orif']){
    assert.equal(await p.locator('#selector-stage a[href="/'+id+'/en/"]').count(),1);
  }
  await p.locator('#languageTrigger').click();await p.locator('[data-language="pt"]').click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'catalog overflow');
  await p.screenshot({path:'review-shots/catalog-'+name+'.png',fullPage:true,animations:'disabled'});
  for(const id of ['engenharia','futebolando','orif']){
    await p.locator('#selector-stage a[href="/'+id+'/"] .selector-emblem').click();
    await p.waitForURL(origin+'/'+id+'/');
    await p.goBack();
  }
  await p.locator('.catalog-card a[href="/futebolando/"]').click();await p.waitForURL('**/futebolando/');assert.equal(await p.locator('[data-article-id]:visible').count(),inventory.pages.filter(p=>p.kind==='article'&&p.locale==='pt-BR').length);
  assert.equal(await p.locator('#archive-character,#mascotButton').count(),0);
  await p.locator('.street-scene').evaluate(el=>el.decode());
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('.street-more a').count(),3);
  await p.screenshot({path:'review-shots/futebol-de-rua-'+name+'.png',animations:'disabled'});
  await p.locator('.street-menu [data-all-stories]').click();
  await p.locator('#pauta-search').fill('zzzzzz');
  assert.equal(await p.locator('[data-pauta]:visible').count(),0);
  await p.locator('.street-menu [data-all-stories]').click();
  assert.equal(await p.locator('[data-pauta]:visible').count(),inventory.pages.filter(page=>page.kind==='article'&&page.locale==='pt-BR').length);
  await p.locator('#blog-theme').selectOption('dark');assert.equal(await p.locator('html').getAttribute('data-blog-theme'),'dark');
  const sample=inventory.pages.find(page=>page.kind==='article'&&page.locale==='pt-BR'&&page.id==='expected-goals')??inventory.pages.find(page=>page.kind==='article'&&page.locale==='pt-BR');
  assert.ok(sample,'At least one Portuguese article is required');
  await p.locator('[data-article-id="'+sample.id+'"] a').click();if(sample.id==='expected-goals')assert.equal(await p.locator('[data-stat-example]').count(),1);
  await p.locator('.blog-languages a[hreflang="en"]').click();assert.equal(await p.locator('html').getAttribute('lang'),'en');
  assert.equal(await p.locator('#archive-character,#mascotButton').count(),0);
  for(const language of ['en','pt-BR']){
    if(language==='pt-BR')await p.locator('.blog-languages a[hreflang="pt-BR"]').click();
    // The deferred sharing control mounts after navigation to the other language.
    await p.locator('[data-share-page] .sm-share').waitFor({state:'visible'});
    assert.equal(await p.locator('[data-share-page] .sm-share:visible').count(),1);
    const block=p.locator('[data-feedback]');
    assert.equal(await block.count(),profile.operator?1:0);
    if(profile.operator){
      const id=await block.getAttribute('data-feedback');
      const links=await block.locator('a[data-response]').evaluateAll(as=>as.map(a=>[a.dataset.response,a.href]));
      assert.deepEqual(links.map(([k])=>k),['useful','unclear','correction','topic']);
      for(const [k,url] of links){
        const mail=new URL(url);assert.equal(mail.protocol,'mailto:');assert.equal(mail.pathname,profile.operator.contactEmail);
        assert.equal(mail.searchParams.get('subject'),['Futebolando','FB1',id,language,k].join(' '));
      }
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
  }
  await p.locator('.blog-languages a[hreflang="en"]').click();
  await p.screenshot({path:'review-shots/blog-'+name+'.png',fullPage:true,animations:'disabled'});
  await p.locator('[data-trust-link]').click();assert.equal(await p.locator('[data-trust-page]').count(),1);assert.equal(await p.locator('[data-contact-pending]').count(),profile.operator?0:1);assert.equal(await p.locator('form').count(),0);
  const trustMail=await p.locator('a[href^="mailto:"]').evaluateAll(links=>links.map(a=>({to:new URL(a.href).pathname,feedback:a.matches('[data-part=email]')})));
  assert.deepEqual(trustMail,profile.operator?[{to:profile.operator.contactEmail,feedback:false},
    ...(await p.locator('[data-sm-vote]').count()?[{to:profile.operator.contactEmail,feedback:true}]:[])]:[]);
  assert.equal(await p.locator('#mascotButton,#archive-character').count(),0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.screenshot({path:'review-shots/trust-'+name+'.png',fullPage:true,animations:'disabled'});
  await p.locator('[data-support-link]').click();assert.equal(await p.locator('[data-support-page]').count(),1);assert.equal(await p.locator('[data-financial-support]').count(),support.methods.length?1:0);assert.equal(await p.locator('#mascotButton,#archive-character').count(),0);
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__copied=value;}}}));
  for(const x of support.methods){
    const block=p.locator('[data-support-method="'+x.id+'"]');
    assert.equal(await block.count(),1);
    if(x.kind==='external')continue;
    assert.equal(await block.locator('textarea').inputValue(),x.copyValue);
    assert.equal(await block.locator('svg[data-support-qr]').count(),x.kind==='crypto'?1:0);
    await block.locator('button[data-copy-target]').click();
    assert.equal(await p.evaluate(()=>window.__copied),x.copyValue);
    if(x.id==='xrp')assert.equal(await block.locator('[data-xrp-tag="none"]').count(),1);
  }
  await p.locator('[data-copy-target="support-share-url"]').click();assert.equal(await p.evaluate(()=>window.__copied),'https://senhoritaminuto.com.br/futebolando/en/');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:'review-shots/support-'+name+'.png',fullPage:true,animations:'disabled'});

  await p.goto(origin+'/projetos/jack-up/',{waitUntil:'networkidle'});
  assert.equal(await p.locator('#jack-character').count(),1);assert.equal(await p.locator('#mascotButton').count(),1);assert.equal(await p.locator('#jack-mascot').getAttribute('data-mascot-species'),'alligator');assert.equal(await p.locator('#jogar iframe').getAttribute('src'),'https://jack-up-ten.vercel.app/');
  await p.locator('#jack-character').scrollIntoViewIfNeeded();await p.locator('#jack-character').click();
  assert.equal(await p.locator('#jack-mascot').getAttribute('data-pose'),'dribble');
  assert.equal(await p.locator('#jack-speech').evaluate(el=>getComputedStyle(el).position),'absolute');
  assert.ok(await p.locator('#jack-speech').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;}),'Jack bubble overflow');
  await p.waitForFunction(()=>document.querySelector('#mascotTraveler')?.getAttribute('data-mode')==='interaction',{},{timeout:18000});
  assert.equal(await p.locator('#portalLeft.is-open,#portalRight.is-open').count(),0);
  assert.equal(await p.locator('#jack-speech').isVisible(),false);
  await p.waitForFunction(()=>!document.querySelector('#mascotTraveler')?.classList.contains('interacting'),{},{timeout:18000});
  await p.locator('#languageTrigger').click();await p.locator('[data-language="en"]').click();
  assert.equal(await p.locator('#jack-character').getAttribute('aria-label'),'Talk to Jack');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Jack mascot overflow');
  await p.screenshot({path:'review-shots/jack-'+name+'.png',fullPage:true,animations:'disabled'});
  assert.deepEqual(errors,[]);await p.close();console.log('PASS portal, blog and Jack '+name);
 }
 const legacy=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const legacyErrors=[];legacy.on('pageerror',e=>legacyErrors.push(e.message));
 await legacy.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await legacy.addInitScript(()=>{Math.random=()=>0.99;});
 await legacy.clock.install();
 await legacy.goto(origin+'/projetos/scratch/',{waitUntil:'networkidle'});
 await legacy.locator('#scratchCat').scrollIntoViewIfNeeded();
 await legacy.evaluate(()=>document.querySelector('#scratchCat').click());
 await legacy.clock.runFor(2500);
 await legacy.evaluate(()=>document.querySelector('#scratchCat').click());
 await legacy.clock.runFor(700);
 assert.equal(await legacy.locator('#catBubble').isVisible(),true);
 await legacy.evaluate(()=>document.querySelector('#scratchCat').click());
 await legacy.evaluate(()=>window.SM_I18N.applyLanguage('en'));
 await legacy.clock.runFor(1500);
 assert.equal(await legacy.locator('html').getAttribute('lang'),'en');
 assert.equal(await legacy.locator('#portalLeft.is-open,#portalRight.is-open').count(),0);
 assert.equal(await legacy.locator('#catPortal.active').count(),0);
 await legacy.goto(origin+'/projetos/fernando/',{waitUntil:'networkidle'});
 await legacy.locator('#fernandoInlineButton').scrollIntoViewIfNeeded();
 await legacy.evaluate(()=>document.querySelector('#fernandoInlineButton').click());
 await legacy.clock.runFor(2500);
 await legacy.evaluate(()=>document.querySelector('#fernandoInlineButton').click());
 await legacy.clock.runFor(700);
 assert.equal(await legacy.locator('#fernandoInlineBubble').isVisible(),true);
 await legacy.locator('#fernandoCharacter').scrollIntoViewIfNeeded();
 await legacy.evaluate(()=>document.querySelector('#fernandoCharacter').click());
 assert.equal(await legacy.locator('#fernandoInlineBubble').isVisible(),false);
 assert.equal(await legacy.locator('#fernandoBubble').isVisible(),true);
 await legacy.evaluate(()=>window.SM_I18N.applyLanguage('pt'));
 assert.equal(await legacy.locator('#fernandoBubble').isVisible(),false);
 assert.equal(await legacy.locator('#fernandoProp img').count(),0);
 assert.deepEqual(legacyErrors,[]);await legacy.close();console.log('PASS legacy mascot dialogue replacement and language cleanup');
 const idle=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
 await idle.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await idle.addInitScript(()=>{Math.random=()=>0.99;window.AudioContext=undefined;window.webkitAudioContext=undefined;sessionStorage.setItem('senhorita-minuto-clickcount-session-v1','999');});
 await idle.clock.install();
 await idle.goto(origin+'/',{waitUntil:'networkidle'});
 await idle.clock.fastForward(92000);
 await idle.clock.runFor(800);
 assert.equal(await idle.locator('#mascotTraveler').getAttribute('data-mode'),'sleep');
 await idle.evaluate(()=>document.querySelector('#mascotButton').click());
 await idle.clock.runFor(2500);
 assert.equal(await idle.locator('#mascotTraveler').getAttribute('data-mode'),'sleep');
 await idle.evaluate(()=>window.dispatchEvent(new PointerEvent('pointermove')));
 await idle.clock.runFor(600);
 assert.notEqual(await idle.locator('#mascotTraveler').getAttribute('data-mode'),'sleep');
 assert.equal(await idle.locator('#portalLeft.is-open,#portalRight.is-open,#interactionPortal.active').count(),0);
 assert.equal(await idle.locator('#clickCounterValue').textContent(),'1000');
 await idle.clock.runFor(2100);
 assert.ok(await idle.locator('#futureVisitor').isVisible());
 await idle.clock.runFor(10000);
 assert.equal(await idle.locator('#futureVisitor').isVisible(),false);
 assert.equal(await idle.locator('#mascotTraveler').getAttribute('data-crack'),'0');
 await idle.close();console.log('PASS original idle and wake timing, deferred future during sleep');
 const future=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const futureErrors=[];future.on('pageerror',e=>futureErrors.push(e.message));
 await future.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await future.addInitScript(()=>{Math.random=()=>0.99;window.AudioContext=undefined;window.webkitAudioContext=undefined;if(!sessionStorage.getItem('sm-test-seeded')){sessionStorage.setItem('sm-test-seeded','1');sessionStorage.setItem('senhorita-minuto-clickcount-session-v1','999');}});
 await future.clock.install();
 await future.goto(origin+'/projetos/blogs/',{waitUntil:'networkidle'});
 await future.locator('#archive-character').scrollIntoViewIfNeeded();
 // Trigger an existing project interaction explicitly, then cross the 1000th click during it.
 await future.evaluate(()=>window.dispatchEvent(new CustomEvent('sm:interact',{detail:{target:'#archive-mascot',message:'Teste de interação',duration:3000,hold:4000}})));
 await future.clock.runFor(1000);
 assert.equal(await future.locator('#mascotTraveler').getAttribute('data-mode'),'interaction');
 await future.evaluate(()=>document.querySelector('#mascotButton').click());
 assert.equal(await future.locator('#mascotTraveler').getAttribute('data-mode'),'interaction');
 await future.clock.runFor(7100);
 assert.ok(await future.locator('#futureVisitor').isVisible());
 assert.equal(await future.locator('#portalLeft.is-open,#portalRight.is-open').count(),0);
 await future.clock.runFor(10000);
 assert.equal(await future.locator('#futureVisitor').isVisible(),false);
 assert.equal(await future.locator('#mascotTraveler').getAttribute('data-crack'),'0');
 assert.equal(await future.locator('#portalLeft.is-open,#portalRight.is-open,#interactionPortal.active').count(),0);
 assert.equal(await future.evaluate(()=>sessionStorage.getItem('senhorita-minuto-repaired-session-v1')),'1');
 await future.goto(origin+'/',{waitUntil:'networkidle'});
 assert.equal(await future.locator('#clickCounterValue').textContent(),'1000');
 assert.equal(await future.locator('#mascotTraveler').getAttribute('data-crack'),'0');
 assert.deepEqual(futureErrors,[]);await future.close();console.log('PASS deferred 1000-click future, portal cleanup and session navigation');
 const reload=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await reload.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await reload.addInitScript(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;if(!sessionStorage.getItem('sm-test-seeded')){sessionStorage.setItem('sm-test-seeded','1');sessionStorage.setItem('senhorita-minuto-clickcount-session-v1','123');}});
 // Real NavigationTiming: a fake clock can virtualize the performance API.
 await reload.goto(origin+'/',{waitUntil:'networkidle'});
 assert.equal(await reload.locator('#clickCounterValue').textContent(),'123');
 await reload.reload({waitUntil:'networkidle'});
 assert.equal(await reload.evaluate(()=>performance.getEntriesByType('navigation')[0]?.type),'reload');
 assert.equal(await reload.locator('#clickCounterValue').textContent(),'0');
 assert.equal(await reload.evaluate(()=>sessionStorage.getItem('senhorita-minuto-clickcount-session-v1')),null);
 await reload.close();console.log('PASS real browser navigation reload clears progress');
 const crossing=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
 await crossing.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await crossing.addInitScript(()=>{
   Math.random=()=>0.60;window.AudioContext=undefined;
   // This scenario isolates the traversal, not the first-visit greeting.
   try{localStorage.setItem('senhorita-minuto-welcome-v6','1');}catch{}
 });
 await crossing.clock.install();await crossing.goto(origin+'/',{waitUntil:'networkidle'});
 await crossing.evaluate(()=>{const el=document.createElement('p');el.textContent='fixture';el.style.cssText='position:fixed;left:150px;right:150px;bottom:0;height:200px;z-index:1';document.querySelector('main').append(el);});
 await crossing.clock.runFor(9200);
 assert.equal(await crossing.locator('#mascotTraveler').getAttribute('data-mode'),'portal');
 assert.ok(await crossing.locator('#portalLeft.is-open,#portalRight.is-open').count()>=1);
 await crossing.clock.runFor(1500);
 assert.equal(await crossing.locator('#portalLeft.is-open,#portalRight.is-open,#interactionPortal.active').count(),0);
 await crossing.close();console.log('PASS blocked traversal uses portal and cleans both endpoints');

// Explicit pose changes, CSS animations, finite scenes, OS reduced motion and cleanup.
for(const [pagePath,id,firstPose,secondPose,thirdPose,ambientPose,animationPart] of [
 ['/projetos/jack-up/','jack','dribble','cap','limp','dribble','.jack-ball'],
 ['/projetos/blogs/','archive','react','stand','sort','page','.archive-page']
]){
 const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await p.addInitScript(()=>{Math.random=()=>0.99;window.AudioContext=undefined;window.webkitAudioContext=undefined;});
 await p.clock.install();await p.goto(origin+pagePath,{waitUntil:'networkidle'});
 await p.locator('#'+id+'-character').scrollIntoViewIfNeeded();
 const root=p.locator('#'+id+'-mascot'),bubble=p.locator('#'+id+'-speech');
 assert.equal(await root.locator('button').count(),1);
 assert.equal(await root.locator('.project-scene-controls,[data-mascot-motion]').count(),0);
 assert.equal(await root.locator('.jack-mascot-kicker,.archive-kicker').count(),0);
 const click=()=>p.evaluate(id=>document.querySelector('#'+id+'-character').click(),id);
 await click();assert.equal(await root.getAttribute('data-pose'),firstPose);assert.ok(await bubble.isVisible());
 await p.screenshot({path:'review-shots/'+id+'-pose-1.png',animations:'allow'});
 await click();assert.equal(await root.getAttribute('data-pose'),secondPose);
 await p.screenshot({path:'review-shots/'+id+'-pose-2.png',animations:'allow'});
 await click();assert.equal(await root.getAttribute('data-pose'),thirdPose);
 await p.screenshot({path:'review-shots/'+id+'-pose-3.png',animations:'allow'});
 const prop=id==='jack'?'.jack-crutch':'.archive-files';assert.notEqual(await root.locator(prop).evaluate(el=>getComputedStyle(el).display),'none');
 await p.clock.runFor(3500);assert.equal(await root.getAttribute('data-pose'),'idle');
 await p.evaluate(()=>window.SM_I18N.applyLanguage('en'));await p.clock.runFor(500);
 assert.equal(await p.locator('html').getAttribute('lang'),'en');
 assert.match(await bubble.textContent(),id==='jack'?/I'm Jack/:/I'm the Archivist/);
 await p.clock.runFor(18000); // allow greeting and reply to complete
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.waitForFunction(id=>matchMedia('(prefers-reduced-motion: reduce)').matches&&document.querySelector('#'+id+'-mascot')?.dataset.motionPreference==='reduce'&&document.querySelector('#'+id+'-mascot')?.dataset.pose==='idle',id,{timeout:5000,polling:50});
 await p.clock.runFor(30000);assert.equal(await root.getAttribute('data-pose'),'idle');
 await p.emulateMedia({reducedMotion:'no-preference'});
 // Wait for the actual listener to acknowledge the media preference before advancing virtual time.
 await p.waitForFunction(id=>document.querySelector('#'+id+'-mascot')?.dataset.motionPreference==='full',id,{timeout:5000,polling:50});
 await p.evaluate(()=>window.dispatchEvent(new PointerEvent('pointermove')));
 await p.clock.runFor(14500);
 assert.equal(await root.getAttribute('data-pose'),ambientPose);
 assert.notEqual(await root.locator(animationPart).evaluate(el=>getComputedStyle(el).animationName),'none');
 // Inspect an actual transform at two points of the active CSS animation.
 const transforms=await root.locator(animationPart).evaluate(el=>{
   const anim=el.getAnimations().find(a=>a.effect?.target===el);
   if(!anim)return null;
   anim.pause();anim.currentTime=0;const start=getComputedStyle(el).transform;
   anim.currentTime=500;const middle=getComputedStyle(el).transform;
   anim.play();return {start,middle};
 });
 assert.ok(transforms&&transforms.start!==transforms.middle,'animated layer must actually move');
 // MediaQueryList change is delivered on browser rendering, not the virtual timer.
 await p.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await root.locator(animationPart).evaluate(el=>getComputedStyle(el).animationName),'none');
 await p.waitForFunction(id=>matchMedia('(prefers-reduced-motion: reduce)').matches&&document.querySelector('#'+id+'-mascot')?.dataset.motionPreference==='reduce'&&document.querySelector('#'+id+'-mascot')?.dataset.pose==='idle',id,{timeout:5000,polling:50});
 assert.equal(await root.getAttribute('data-pose'),'idle');
 assert.deepEqual(errors,[]);await p.close();console.log('PASS '+id+' articulated poses, speech, autonomous scene and reduced motion');
}
await (await import('../util/test/browser.mjs')).checkTools(browser,origin);
await (await import('../orif/browser.mjs')).checkCinema(browser,origin);
}finally{await browser?.close();await server.stop();}
