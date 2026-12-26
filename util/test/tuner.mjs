import assert from 'node:assert/strict';

// Use a generated MediaStream in place of a physical microphone. The browser's
// real Web Audio graph, sampling, detector, meter and track cleanup all run.
export async function checkTuner(browser,origin){
  const p=await browser.newPage({viewport:{width:360,height:820},reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[],unexpected=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const req=r.request();
    if(req.url().startsWith(origin+'/')&&req.method()==='GET')return r.continue();
    unexpected.push([req.method(),req.url()]);return r.abort();
  });
  await p.addInitScript(()=>{
    const fake=window.testMic={requests:[],mode:'ok'};
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
      getUserMedia:async options=>{
        fake.requests.push(options);
        if(fake.mode==='blocked')throw new DOMException('Permission denied','NotAllowedError');
        const ctx=fake.ctx=new AudioContext();
        const osc=fake.osc=ctx.createOscillator(),dest=ctx.createMediaStreamDestination();
        osc.frequency.value=110;osc.connect(dest);osc.start();
        fake.track=dest.stream.getAudioTracks()[0];
        if(fake.mode==='pending')await new Promise(resolve=>fake.grant=resolve);
        return dest.stream;
      }
    }});
  });
  const state=value=>p.waitForSelector('#tune-screen[data-state="'+value+'"]');
  const setFrequency=value=>p.evaluate(hz=>{window.testMic.osc.frequency.value=hz},value);
  const ended=async()=>{
    await p.waitForFunction(()=>window.testMic.track.readyState==='ended');
    await p.evaluate(()=>window.testMic.ctx.close());
    assert.equal(await p.getAttribute('#start','aria-pressed'),'false');
  };
  try{
    await p.goto(origin+'/util/afinador/');
    assert.equal(await p.inputValue('#instrument'),'violao');
    assert.equal(await p.locator('.tune-string').count(),6);
    assert.equal(await p.innerText('#tune-code'),'E2');
    await p.click('.tune-string:last-child');
    assert.equal(await p.innerText('#tune-code'),'E4');
    await p.click('#tune-play');await state('tone');
    await p.click('#tune-play');await state('idle');
    assert.equal(await p.evaluate(()=>window.testMic.requests.length),0);
    await p.click('#tune-auto');
    await p.click('#start');await state('good');
    assert.equal(await p.innerText('#tune-code'),'A2');
    assert.equal(await p.innerText('#tune-advice'),'Afinado!');
    assert.equal(await p.evaluate(()=>window.testMic.requests[0].video),false);
    await setFrequency(108);
    await p.waitForFunction(()=>document.querySelector('#tune-advice').textContent.includes('Aperte'));
    assert.match(await p.getAttribute('#tune-needle','transform'),/^rotate\(-/);
    await setFrequency(112);
    await p.waitForFunction(()=>document.querySelector('#tune-advice').textContent.includes('Afrouxe'));
    assert.match(await p.getAttribute('#tune-needle','transform'),/^rotate\(\d/);
    await p.click('.tune-string:first-child');await state('far');
    assert.equal(await p.innerText('#tune-code'),'E2');
    await p.click('#tune-auto');await setFrequency(110);await state('good');
    await p.click('#tune-play');await state('tone');await state('good');
    await p.click('#start');await ended();
    await p.selectOption('#tuning','8');
    assert.equal(await p.locator('.tune-string').count(),10);
    await p.selectOption('#instrument','viola');
    assert.equal(await p.locator('.tune-string').count(),8);
    assert.equal(await p.innerText('#tune-code'),'A2');
    await p.selectOption('#instrument','livre');
    assert.equal(await p.isVisible('#tune-manual'),false);
    await p.click('.tune-settings summary');await p.selectOption('#tune-a4','432');
    assert.match(await p.innerText('#tune-reading'),/432 Hz/);
    await p.locator('#tune-volume').press('Home');
    await p.click('#tune-play');assert.match(await p.innerText('#tune-error'),/zero/);
    await p.click('#tune-reset');assert.equal(await p.innerText('#tune-percent'),'40%');
    assert.equal(await p.inputValue('#tune-a4'),'440');
    await p.click('#start');await state('good');await setFrequency(523.25);
    await p.waitForFunction(()=>document.querySelector('#tune-code').textContent==='C5');
    await p.evaluate(()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await ended();
    await p.setViewportSize({width:1100,height:820});
    await p.goto(origin+'/util/en/tuner/');
    await p.evaluate(()=>{window.testMic.mode='blocked'});
    await p.click('#start');
    await p.waitForSelector('#tune-error:visible');
    assert.match(await p.innerText('#tune-error'),/blocked/);
    await p.click('#tune-play');await state('tone');
    await p.click('#tune-play');await state('idle');
    await p.evaluate(()=>{window.testMic.mode='pending'});
    await p.click('#start');await p.waitForFunction(()=>!!window.testMic.grant);
    await p.click('#start');await p.evaluate(()=>window.testMic.grant());await ended();
    await p.evaluate(()=>{window.testMic.mode='ok'});
    await p.click('#start');await state('good');
    assert.equal(await p.innerText('#tune-advice'),'In tune!');
    await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await ended();
    await p.setViewportSize({width:320,height:740});
    for(const k of await p.locator('#instrument option').evaluateAll(list=>list.map(o=>o.value))){
      await p.selectOption('#instrument',k);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+k);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    console.log('PASS tuner | simulated microphone, tuning guidance, permission handling, local audio and shutdown');
  }finally{await p.close()}
}
