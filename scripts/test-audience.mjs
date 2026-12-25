import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {valid} from '../feedback/service/vote.js';

const site='https://senhoritaminuto.com.br';
const config=JSON.parse(readFileSync('feedback/config.json','utf8'));

// The browser only sees files from dist. No network requests leave this test.
export async function checkAudience(browser){
  if(!config.endpoint||!config.audience)return;
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  const events=[],errors=[];
  const files=mkdtempSync(path.join(tmpdir(),'sm-audience-'));
  function fixture(name,contents){
    const file=path.join(files,name);
    writeFileSync(file,contents);
    return file;
  }
  let outage=false;
  p.setDefaultTimeout(6500);
  p.on('pageerror',err=>errors.push(err.message));
  await p.route('**/*',async route=>{
    const r=route.request(), u=new URL(r.url());
    if(u.origin===site){
      const file=path.join('dist',u.pathname,u.pathname.endsWith('/')?'index.html':'');
      if(!existsSync(file))return route.fulfill({status:404});
      return route.fulfill({path:file});
    }
    if(u.href!==config.endpoint){
      errors.push('Unexpected external request '+u.origin);
      return route.abort();
    }
    const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'};
    if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
    const h=await r.allHeaders();
    if(r.method()!=='POST'||h.cookie||h.referer||h.origin!==site)errors.push('Unexpected request metadata');
    const data=r.postDataJSON();
    if(!valid(data))errors.push('Unexpected value');
    events.push(data);
    return route.fulfill({status:outage?503:204,headers});
  });
  // Simulate visitor preferences only on the local fixture.
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'webdriver',{value:false});
    Object.defineProperty(navigator,'doNotTrack',{value:location.hash==='#dnt'?'1':null});
    Object.defineProperty(navigator,'globalPrivacyControl',{value:location.hash==='#gpc'});
  });
  const go=async route=>{
    await p.goto(site+route,{waitUntil:'load'});
    await delay(100);
  };
  const expect=async(...expected)=>{
    for(let i=0;i<60&&events.length<expected.length;i++)await delay(40);
    await delay(80);
    assert.deepEqual(events.splice(0),expected.map(([page,language,choice])=>({page,language,choice})));
    assert.deepEqual(errors,[]);
  };
  try {
    await go('/util/converter/?private=never-send#test');
    await expect(['util.medir-converter','pt','open']);
    await p.click('#help');
    await p.click('#info .primary');
    await expect();
    await p.setInputFiles('#files',fixture('sensitive-name.pdf','invalid document'));
    await expect(['util.medir-converter','pt','feature']);
    await p.click('#go');
    await p.waitForFunction(()=>document.getElementById('failure').textContent.trim().length>0);
    await p.click('#work button[type=reset]');
    await expect();
    await p.click('#sample');
    await p.click('#go');
    await p.locator('#answer a[download]').waitFor();
    await expect(['util.medir-converter-docx-pdf','pt','result']);
    await p.evaluate(()=>document.dispatchEvent(new CustomEvent('sm:arquivo-pronto',{detail:'sensitive-name.pdf'})));
    await expect();
    await go('/util/en/word-counter/');
    await expect(['util.medir-palavras','en','open']);
    await p.fill('#work textarea','never send this text');
    await p.fill('#work textarea','second edit');
    await expect(['util.medir-palavras','en','feature']);
    await go('/privacidade/#audiencia');
    const toggle=p.locator('#sm-count-settings input');
    assert.ok(await toggle.isChecked());
    await toggle.uncheck();
    await go('/util/en/word-counter/');
    await p.fill('#work textarea','opted out');
    await go('/orif/');
    await go('/privacidade/#audiencia');
    assert.ok(!await toggle.isChecked());
    await toggle.check();
    await go('/orif/#gpc');
    await go('/util/bingo/#dnt');
    await expect();
    await go('/util/bingo/');
    await expect(['util.medir-bingo','pt','open']);
    await p.click('#bg-draw');
    await p.click('#bg-draw');
    await expect(['util.medir-bingo','pt','feature']);
    await go('/orif/en/');
    await expect(['orif.medir-home','en','open']);
    await go('/futebolando/');
    assert.equal(events.length,1);
    assert.ok(events.shift().page.startsWith('futebolando.medir-'));
    outage=true;
    await go('/util/en/convert/');
    await expect(['util.medir-converter','en','open']);
    await p.setInputFiles('#files',fixture('sensitive-name.txt','never send this text'));
    await expect(['util.medir-converter','en','feature']);
    await p.click('#go');
    await p.locator('#answer a[download]').waitFor();
    await expect(['util.medir-converter-txt-pdf','en','result']);
    console.log('PASS private counts | page, use, successful files, no names or text, failed conversion, outage, opt-out, GPC and DNT');
  } finally {rmSync(files,{recursive:true,force:true});await p.close()}
}
