import assert from 'node:assert/strict';
import {buildTargets} from '../feedback/targets.mjs';

export async function checkVotes(browser,origin,shots=false) {
  const targets=buildTargets();
  const samples=['/','/projetos/fernando/','/util/','/util/converter/','/util/en/image-to-text/',
    '/engenharia/','/engenharia/en/compare-renovation-quotes/','/orif/','/orif/en/about/','/futebolando/','/futebolando/en/articles/ball-in-play/'];
  const p=await browser.newPage({reducedMotion:'reduce'});
  const votes=[],errors=[];
  let result=204;
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async route=>{
    const r=route.request();
    if(r.url().startsWith(origin+'/')||r.url().startsWith('blob:')||r.url().startsWith('data:'))return route.continue();
    if(r.url().endsWith('/api/voto')){
      const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'};
      if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
      votes.push({data:r.postDataJSON(),ref:r.headers().referer,cookie:r.headers().cookie,method:r.method()});
      return route.fulfill({status:result,headers});
    }
    return route.abort();
  });
  for(const width of [320,1280])for(const path of samples){
    await p.setViewportSize({width,height:800});
    const start=votes.length;
    await p.goto(origin+path+'?private=test#private',{waitUntil:'domcontentloaded'});
    const panel=p.locator('[data-sm-vote]');
    if(!await panel.count()){
      assert.ok(await p.locator('a[href^="mailto:"]').count());continue;
    }
    const expected=targets.get(path);
    await panel.waitFor({state:'visible'});
    await panel.scrollIntoViewIfNeeded();
    const opt=id=>panel.locator('[data-vote-option="'+id+'"]');
    const mail=()=>panel.locator('[data-part=email]').getAttribute('href');
    assert.ok((await mail()).startsWith('mailto:')&&!(await mail()).includes('private'));
    const fits=async()=>assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1),path+' width '+width);
    await fits();
    if(shots)await panel.screenshot({path:'../vote-'+expected.key+'-'+width+'.png'});
    await opt('no').click();await fits();await opt('back').click();await opt('suggest').click();await opt('back').click();
    assert.equal(votes.length,start,'no auto-vote or tracking');
    const choice=path==='/util/converter/'?'format':path==='/orif/'?'movie':'ok';
    result=503;
    if(choice!=='ok')await opt(choice==='format'?'no':'suggest').click();
    await opt(choice).click();
    await opt('retry').waitFor({timeout:3900});await fits();
    result=204;await opt('retry').click();
    await panel.getByText(/Valeu pela ajuda|Thanks for helping/).waitFor({timeout:4000});
    assert.equal(votes.length,start+2);
    for(const item of votes.slice(start))assert.deepEqual(item,{data:{page:expected.key,language:path.includes('/en/')?'en':'pt',choice},ref:undefined,cookie:undefined,method:'POST'});
    assert.equal(await panel.locator('button').count(),0);await fits();
    if(expected.type==='article'&&path.startsWith('/futebolando/'))assert.equal(await p.locator('a[data-response]').count(),4);
    if(path.startsWith('/engenharia/')){
      const links=p.locator('a[download]');
      assert.equal(await links.count(),['/engenharia/','/engenharia/en/'].includes(path)?2:1);
      assert.ok(await links.evaluateAll(nodes=>nodes.every(a=>a.href===nodes[0].href)));
    }
  }
  await p.close();
  assert.deepEqual(errors,[]);
  console.log('PASS feedback UI | '+samples.length+' routes, 2 widths | '+votes.length+' simulated requests, no real votes');
}
