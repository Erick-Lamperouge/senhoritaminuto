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
  const pick=async index=>{
    await p.click('#tuning');
    await p.waitForSelector('#tune-list[open]');
    await p.locator('.tune-option').nth(index).click();
    await p.waitForSelector('#tune-list',{state:'hidden'});
  };
  const codes=()=>p.locator('.tune-string span').allTextContents();
  const ended=async()=>{
    await p.waitForFunction(()=>window.testMic.track.readyState==='ended');
    await p.evaluate(()=>window.testMic.ctx.close());
    assert.equal(await p.getAttribute('#start','aria-pressed'),'false');
  };
  try{
    await p.goto(origin+'/util/afinador/');
    assert.equal(await p.inputValue('#instrument'),'violao');
    assert.equal(await p.locator('.tune-string').count(),6);
    assert.equal(await p.innerText('#tune-name'),'Padrão · 6 cordas');
    assert.equal(await p.innerText('#tune-sequence'),'Mi–Si–Sol–Ré–Lá–Mi');
    assert.deepEqual(await codes(),['E4','B3','G3','D3','A2','E2']);
    assert.equal(await p.innerText('#tune-code'),'E4');
    assert.match(await p.innerText('#tune-title'),/1ª corda · Mi agudo/);
    await p.click('#tuning');
    assert.equal(await p.locator('.tune-option').count(),9);
    assert.equal(await p.innerText('.tune-option[aria-pressed=true] span'),'Mi–Si–Sol–Ré–Lá–Mi');
    await p.keyboard.press('Escape');
    await pick(1);
    assert.equal(await p.innerText('#tune-sequence'),'Mi–Si–Sol–Ré–Lá–Ré');
    await pick(0);
    await p.click('.tune-string:last-child');
    assert.equal(await p.innerText('#tune-code'),'E2');
    assert.match(await p.innerText('#tune-title'),/6ª corda · Mi grave/);
    await p.click('#tune-reverse');
    assert.equal(await p.innerText('#tune-sequence'),'Mi–Lá–Ré–Sol–Si–Mi');
    assert.equal(await p.innerText('#tune-code'),'E2');
    assert.equal(await p.getAttribute('.tune-string:first-child','aria-pressed'),'true');
    await p.click('#tune-reverse');
    await p.click('#tune-play');await state('tone');
    await p.click('#tune-play');await state('idle');
    assert.equal(await p.evaluate(()=>window.testMic.requests.length),0);
    await p.click('#tune-auto');
    await p.click('#start');await state('good');
    assert.equal(await p.innerText('#tune-code'),'A2');
    assert.equal(await p.innerText('#tune-advice'),'Afinado!');
    assert.equal(await p.evaluate(()=>window.testMic.requests[0].video),false);
    await setFrequency(329.6276);
    await p.waitForFunction(()=>document.querySelector('#tune-code').textContent==='E4');
    assert.equal(await p.innerText('.tune-string.tracking small'),'1ª');
    await setFrequency(82.4069);
    await p.waitForFunction(()=>document.querySelector('#tune-code').textContent==='E2');
    assert.equal(await p.innerText('.tune-string.tracking small'),'6ª');
    await setFrequency(108);
    await p.waitForFunction(()=>document.querySelector('#tune-advice').textContent.includes('Aperte'));
    assert.match(await p.getAttribute('#tune-needle','transform'),/^rotate\(-/);
    await setFrequency(112);
    await p.waitForFunction(()=>document.querySelector('#tune-advice').textContent.includes('Afrouxe'));
    assert.match(await p.getAttribute('#tune-needle','transform'),/^rotate\(\d/);
    await p.click('.tune-string:last-child');await state('far');
    assert.equal(await p.innerText('#tune-code'),'E2');
    await p.click('#tune-auto');await setFrequency(110);await state('good');
    await p.click('#tune-play');await state('tone');await state('good');
    await p.click('#start');await ended();
    await pick(8);
    assert.deepEqual(await codes(),['E4','B3','G3','G4','D3','D4','A2','A3','E2','E3']);
    await p.click('#tune-reverse');
    assert.deepEqual(await codes(),['E2','E3','A2','A3','D3','D4','G3','G4','B3','E4']);
    await p.click('#tune-reverse');
    await p.selectOption('#instrument','viola');
    assert.equal(await p.locator('.tune-string').count(),8);
    assert.equal(await p.innerText('#tune-code'),'D4');
    assert.equal(await p.innerText('#tune-sequence'),'Ré–Lá–Fá♯–Ré–Lá');
    assert.equal(await p.locator('.tune-string.tracking').count(),2);
    assert.equal(await p.innerText('#tune-title'),'Pares 1 e 4');
    await p.click('.tune-string:first-child');
    assert.equal(await p.innerText('#tune-title'),'Par 1');
    await p.selectOption('#instrument','livre');
    assert.equal(await p.isVisible('#tune-summary'),false);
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
    await p.setViewportSize({width:390,height:710});
    await p.selectOption('#instrument','violao');
    for(let n=0;n<3;n++)await p.click('#more');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await p.setViewportSize({width:320,height:600});
    await p.click('#tuning');
    assert.ok(await p.locator('.tune-option').evaluateAll(buttons=>buttons.every(b=>b.scrollHeight<=b.clientHeight+1)));
    await p.locator('.tune-option').last().click();
    assert.equal(await p.innerText('#tune-name'),'Padrão · 12 cordas');
    await pick(0);
    for(let n=0;n<3;n++)await p.click('#less');
    await p.setViewportSize({width:1100,height:820});
    await p.goto(origin+'/util/en/tuner/');
    assert.equal(await p.innerText('#tune-name'),'Standard · 6 strings');
    assert.equal(await p.innerText('#tune-sequence'),'E–B–G–D–A–E');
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
      if(await p.isEnabled('#tuning')){
        await p.click('#tuning');
        const names=await p.locator('.tune-option span').allTextContents();
        assert.ok(names.length>=2&&names.every(s=>s.includes('–')));
        assert.equal(await p.locator('.tune-option[aria-pressed=true]').count(),1);
        await p.click('#tune-close');
      }
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+k);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    console.log('PASS tuner | simulated microphone, tuning guidance, permission handling, local audio and shutdown');
  }finally{await p.close()}
}
