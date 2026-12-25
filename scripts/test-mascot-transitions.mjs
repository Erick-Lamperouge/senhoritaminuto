import assert from 'node:assert/strict';
import { preview } from 'astro';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const origin = process.env.MASCOT_ORIGIN || 'http://127.0.0.1:4322';
const server = process.env.MASCOT_ORIGIN ? null : await preview({ server: { host: '127.0.0.1', port: 4322 }, logLevel: 'silent' });
let browser;

async function checkCelebrations(browser,origin){
  const errors=[];
  async function at(path,utc){
    const p=await browser.newPage({timezoneId:'America/Recife',viewport:{width:320,height:800},reducedMotion:'reduce'});
    p.on('pageerror',error=>errors.push(error.message));
    await p.addInitScript(()=>{
      localStorage.setItem('senhorita-minuto-welcome-v6','1');
      window.AudioContext=undefined;
    });
    const time=Date.parse(utc);
    await p.clock.install({time:new Date(time-2000)});
    await p.clock.pauseAt(new Date(time));
    await p.goto(origin+path,{waitUntil:'networkidle'});
    return p;
  }
  const tap=(p,selector)=>p.locator(selector).evaluate(el=>el.click());
  const eve=await at('/','2026-12-25T02:59:58Z');
  assert.equal(await eve.locator('.festive-hat').count(),0);
  await eve.clock.runFor(2800);
  assert.equal(await eve.locator('#mascotButton').getAttribute('data-celebration'),'natal');
  const bubble=eve.locator('#mascotSpeech');
  assert.match(await bubble.innerText(),/Feliz Natal/);
  assert.equal(await eve.locator('#mascotButton .bow-piece:not(.festive-hat)').isVisible(),false);
  const seen=new Set([await bubble.innerText()]);
  for(let n=0;n<2;n++){
    await tap(eve,'#mascotButton');
    seen.add(await bubble.innerText());
  }
  assert.equal(seen.size,3);
  await eve.evaluate(()=>window.SM_I18N.applyLanguage('en'));
  assert.match(await bubble.innerText(),/wrap up/);
  await tap(eve,'#mascotButton');
  assert.match(await bubble.innerText(),/Merry Christmas/);
  assert.equal(await eve.locator('.festive-hat').count(),1);
  await eve.close();

  const last=await at('/','2026-12-26T02:59:58Z');
  await last.clock.runFor(1000);
  assert.match(await last.locator('#mascotSpeech').innerText(),/Feliz Natal/);
  await last.clock.runFor(1100);
  assert.equal(await last.locator('.festive-hat').count(),0);
  assert.equal(await last.locator('#mascotSpeech').isVisible(),false);
  assert.ok(await last.locator('#mascotButton .bow-piece').isVisible());
  await last.close();

  const utility=await at('/util/relogio/','2026-12-26T02:59:58Z');
  const line=utility.locator('#speech');
  assert.match(await line.innerText(),/Feliz Natal/);
  assert.equal(await utility.locator('#minuto .festive-hat,[data-portal-invite] .festive-hat').count(),2);
  const lines=new Set([await line.innerText()]);
  for(let n=0;n<2;n++){
    await tap(utility,'#minuto');
    lines.add(await line.innerText());
  }
  assert.equal(lines.size,3);
  await tap(utility,'#start');
  const running=await line.innerText();
  await utility.clock.runFor(3100);
  assert.equal(await utility.locator('.festive-hat').count(),0);
  assert.ok(await utility.locator('#minuto .sprout').isVisible());
  assert.ok(await utility.locator('[data-portal-invite] > img').isVisible());
  assert.equal(await line.innerText(),running);
  assert.equal(await utility.locator('#work').getAttribute('data-state'),'running');
  assert.equal(await utility.locator('#readout').textContent(),'00:04:57');
  await utility.close();

  const english=await at('/util/en/clock/','2027-03-28T15:00:00Z');
  assert.equal(await english.locator('#minuto').getAttribute('data-celebration'),'pascoa');
  assert.match(await english.locator('#speech').innerText(),/Happy Easter/);
  await english.close();
  assert.deepEqual(errors,[]);
  console.log('PASS bilingual seasonal outfits, greetings and active timer across both Christmas midnights');
}

async function pageFor(viewport, roll) {
  const page = await browser.newPage({ viewport, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
  await page.addInitScript(value => {
    // addInitScript also runs in cross-origin/blocked game iframes.
    if (window.top !== window) return;
    Math.random = () => value;
    window.AudioContext = undefined;
    window.webkitAudioContext = undefined;
    try { localStorage.setItem('senhorita-minuto-welcome-v6', '1'); } catch {}
  }, roll);
  await page.clock.install({ time: new Date('2026-12-10T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-10T12:00:01Z'));
  await page.goto(origin + '/', { waitUntil: 'networkidle' });
  return { page, errors };
}

const layout = page => page.locator('#mascotTraveler').evaluate(element => {
  const style = getComputedStyle(element);
  return { left: parseFloat(style.left), top: parseFloat(style.top), mode: element.dataset.mode };
});

async function seekFlight(page, time) {
  return page.locator('#mascotTraveler').evaluate((element, time) => {
    const animation = element.getAnimations().find(candidate => candidate.effect?.target === element && candidate.effect.getTiming().duration === 5200);
    if (!animation) throw new Error('The balloon flight is missing');
    animation.pause(); animation.currentTime = time;
    const style = getComputedStyle(element);
    return { left: parseFloat(style.left), top: parseFloat(style.top) };
  }, time);
}

async function addInteractionTarget(page) {
  await page.evaluate(() => {
    const target = document.createElement('div');
    target.id = 'transition-test-target';
    target.style.cssText = 'position:fixed;left:50%;top:120px;width:100px;height:100px';
    document.querySelector('main').append(target);
  });
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(origin + '/')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'The portal preview did not start');
  browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  mkdirSync('review-shots', { recursive: true });
  await checkCelebrations(browser,origin);

  for (const [name, width, height, bottomGap] of [['desktop', 1440, 1000, 166], ['tablet', 820, 1000, 138], ['mobile', 390, 844, 116]]) {
    const viewport = { width, height };
    const { page, errors } = await pageFor(viewport, 0.25);
    await page.clock.runFor(8000); // deterministic autonomous choice: bomb/balloon
    assert.equal((await layout(page)).mode, 'mine-step');
    await page.clock.runFor(650);
    const launch = await page.locator('#mascotTraveler').evaluate(element => {
      const transition = element.getAnimations().find(animation => animation.effect?.target === element && animation.transitionProperty === 'top');
      if (transition) { transition.pause(); transition.currentTime = 850; }
      return { top: parseFloat(getComputedStyle(element).top), mode: element.dataset.mode };
    });
    assert.equal(launch.mode, 'blast');
    assert.ok(launch.top < 0, name + ': the explosion must reach the top of the screen');
    await page.clock.runFor(950);
    assert.equal((await layout(page)).mode, 'balloon-drop');
    assert.equal(await page.locator('.mascot-balloon').evaluate(element => getComputedStyle(element).display), 'block');
    const samples = [];
    for (const time of [0, 650, 1300, 1950, 2600, 3250, 3900, 4550, 5200]) samples.push(await seekFlight(page, time));
    for (let i = 1; i < samples.length; i++) assert.ok(samples[i].top > samples[i - 1].top + 1, name + ': descent must move vertically');
    assert.ok(Math.max(...samples.map(sample => sample.left)) - Math.min(...samples.map(sample => sample.left)) > 40, name + ': descent must sway laterally');
    assert.ok(samples.every(sample => sample.left >= 10 && sample.left + 104 <= width), name + ': flight must stay inside the viewport');
    await seekFlight(page, 2600);
    await page.locator('#leafShower').evaluate(element => { for (const animation of element.getAnimations()) if (animation.effect?.target === element) { animation.pause(); animation.currentTime = 2600; } });
    await page.screenshot({ path: `review-shots/mascot-balloon-${name}.png`, animations: 'allow' });
    await page.clock.runFor(5220);
    const landed = await layout(page);
    assert.equal(landed.mode, 'impact');
    assert.ok(Math.abs(landed.top - (height - bottomGap)) < 1, name + ': landing must return to the original baseline');
    assert.equal(await page.locator('#leafShower.active,#mineEvent.active,#mineBlast.active').count(), 0);
    await page.clock.runFor(2100);
    assert.equal((await layout(page)).mode, 'side-walk');
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS bomb, smooth balloon descent and landing: ' + name);

    const interaction = await pageFor(viewport, 0.99);
    await addInteractionTarget(interaction.page);
    const source = await layout(interaction.page);
    await interaction.page.evaluate(() => window.dispatchEvent(new CustomEvent('sm:interact', { detail: { target: '#transition-test-target', message: 'Teste de chegada', duration: 3000, hold: 4000 } })));
    const beforeTeleport = await layout(interaction.page);
    assert.ok(Math.abs(beforeTeleport.top - source.top) < 1, name + ': opening a portal must not jump to the destination early');
    assert.equal(await interaction.page.locator('#interactionPortal.active').count(), 1);
    assert.equal(await interaction.page.locator('#portalLeft.is-open,#portalRight.is-open').count(), 0);
    await interaction.page.clock.runFor(560);
    assert.ok(Math.abs((await layout(interaction.page)).top - 110) < 1, name + ': teleport must arrive at the target');
    await interaction.page.clock.runFor(340);
    assert.equal((await layout(interaction.page)).mode, 'interaction');
    assert.equal(await interaction.page.locator('#interactionPortal.active').count(), 0);
    await interaction.page.clock.runFor(4000);
    assert.ok(Math.abs((await layout(interaction.page)).top - 110) < 1, name + ': return portal opens where the character is standing');
    await interaction.page.clock.runFor(500);
    assert.ok(Math.abs((await layout(interaction.page)).top - (height - bottomGap)) < 1, name + ': return teleport must reach the side baseline');
    await interaction.page.clock.runFor(700);
    assert.equal(await interaction.page.locator('#portalLeft.is-open,#portalRight.is-open,#interactionPortal.active').count(), 0);
    assert.deepEqual(interaction.errors, []);
    await interaction.page.close();
    console.log('PASS portal departure, arrival and return positions: ' + name);
  }

  const crossing = await pageFor({ width: 1440, height: 1000 }, 0.60);
  await crossing.page.evaluate(() => {
    const blocker = document.createElement('p');
    blocker.style.cssText = 'position:fixed;left:150px;right:150px;bottom:0;height:200px';
    document.querySelector('main').append(blocker);
  });
  await crossing.page.clock.runFor(9120);
  assert.equal((await layout(crossing.page)).mode, 'portal');
  const endpoints = await crossing.page.locator('#portalLeft,#portalRight').evaluateAll(elements => elements.map(element => ({ id: element.id, top: element.style.top, left: element.style.left })));
  const source = endpoints.find(endpoint => endpoint.top);
  assert.ok(source, 'The departure portal must have an anchored endpoint');
  await crossing.page.clock.runFor(650);
  assert.equal(await crossing.page.locator('#portalLeft.is-open,#portalRight.is-open').count(), 2);
  const anchors = await crossing.page.locator('#portalLeft,#portalRight').evaluateAll(elements => elements.map(element => ({ id: element.id, top: element.style.top, left: element.style.left })));
  await crossing.page.clock.runFor(670);
  for (const anchor of anchors) {
    const fading = await crossing.page.locator('#' + anchor.id).evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { top: element.style.top, left: element.style.left, center: rect.top + rect.height / 2 };
    });
    assert.equal(fading.top, anchor.top, 'Closing must retain endpoint vertical coordinates through the fade');
    assert.equal(fading.left, anchor.left, 'Closing must retain endpoint horizontal coordinates through the fade');
    assert.ok(Math.abs(fading.center - parseFloat(anchor.top)) < 1, 'A closing portal must not move to the middle of the screen');
  }
  assert.equal(await crossing.page.locator('#portalLeft.is-open,#portalRight.is-open,#interactionPortal.active').count(), 0);
  assert.deepEqual(crossing.errors, []);
  await crossing.page.close();
  console.log('PASS global portal closing keeps both real endpoints without a ghost');

  const interrupted = await pageFor({ width: 390, height: 844 }, 0.25);
  await interrupted.page.clock.runFor(9600);
  const flying = await seekFlight(interrupted.page, 2200);
  await interrupted.page.evaluate(() => window.dispatchEvent(new CustomEvent('sm:say', { detail: { message: 'Interrupção durante a queda' } })));
  const resumed = await layout(interrupted.page);
  assert.ok(Math.abs(resumed.top - flying.top) < 2, 'Interrupting a flight must preserve its rendered position');
  assert.equal(await interrupted.page.locator('#leafShower.active').count(), 0);
  assert.equal(await interrupted.page.locator('#mascotTraveler').evaluate(element => element.getAnimations().some(animation => animation.effect?.target === element && animation.effect.getTiming().duration === 5200)), false);
  assert.deepEqual(interrupted.errors, []);
  await interrupted.page.close();
  console.log('PASS interruption cancels the flight without snapping to its old launch position');

  const preference = await pageFor({ width: 390, height: 844 }, 0.25);
  await preference.page.clock.runFor(9600);
  await seekFlight(preference.page, 2200);
  await preference.page.emulateMedia({ reducedMotion: 'reduce' });
  // MediaQueryList listeners follow the browser rendering cycle, not the virtual clock.
  await preference.page.waitForFunction(() => document.querySelector('#mascotTraveler').dataset.mode === 'walk', {}, { timeout: 5000, polling: 'raf' });
  assert.ok(Math.abs((await layout(preference.page)).top - 728) < 1);
  assert.equal(await preference.page.locator('#leafShower.active,#mineEvent.active,#mineBlast.active').count(), 0);
  await preference.page.clock.runFor(20000);
  assert.equal((await layout(preference.page)).mode, 'walk');
  assert.deepEqual(preference.errors, []);
  await preference.page.close();
  console.log('PASS enabling reduced motion stops an in-flight animation and returns to rest');
  const registered = await pageFor({ width: 1440, height: 1000 }, 0.25);
  await addInteractionTarget(registered.page);
  await registered.page.evaluate(() => {
    const target = document.getElementById('transition-test-target');
    target.dataset.smProjectMascot = 'future-character';
    target.dataset.smSceneActive = 'true';
    window.__interactionEnds = [];
    window.addEventListener('sm:interaction-state', e => {
      if (!e.detail.active) window.__interactionEnds.push(e.detail);
    });
  });
  await registered.page.clock.runFor(8000);
  assert.equal((await layout(registered.page)).mode, 'side-walk', 'An unknown registered mascot with an active scene must suppress autonomous actions');
  const ask = target => registered.page.evaluate(target => {
    let accepted = false;
    window.dispatchEvent(new CustomEvent('sm:interact', { detail: {
      target, message: 'Test', duration: 3000, hold: 4000, acknowledge(value) { accepted = value; },
    } }));
    return accepted;
  }, target);
  assert.equal(await ask('#nonexistent'), false);
  assert.equal(await ask('#transition-test-target'), true);
  assert.equal(await ask('#transition-test-target'), false, 'An acknowledged request must not be queued');
  await registered.page.evaluate(() => document.getElementById('transition-test-target').remove());
  await registered.page.clock.runFor(600);
  assert.equal(await registered.page.locator('#interactionPortal.active,#portalLeft.is-open,#portalRight.is-open').count(), 0);
  assert.equal(await registered.page.evaluate(() => window.__interactionEnds.at(-1)?.reason), 'target-hidden');
  assert.deepEqual(registered.errors, []);
  await registered.page.close();
  console.log('PASS declarative registration, acknowledged request, busy rejection and removed-target cleanup');

  const rejected = await pageFor({ width: 1440, height: 1000 }, 0.99);
  await rejected.page.addInitScript(() => {
    if (window.top !== window) return;
    window.__blockedRequests = 0;
    window.__rewinds = 0;
    window.addEventListener('sm:interact', e => {
      window.__blockedRequests++;
      e.stopImmediatePropagation();
    }, { capture: true });
    window.addEventListener('sm:rewind', () => window.__rewinds++);
  });
  await rejected.page.goto(origin + '/projetos/scratch/', { waitUntil: 'networkidle' });
  await rejected.page.locator('#scratchCat').evaluate(el => {
    el.scrollIntoView({ block: 'center' });
    el.click();
  });
  await rejected.page.clock.runFor(30000);
  assert.ok(await rejected.page.evaluate(() => window.__blockedRequests > 0), 'The Scratch scene must attempt a reply');
  assert.equal(await rejected.page.evaluate(() => window.__rewinds), 0);
  assert.equal(await rejected.page.locator('#catPortal.active,#catRewind.active,#timeWand.active').count(), 0);
  assert.deepEqual(rejected.errors, []);
  await rejected.page.close();
  console.log('PASS Scratch refuses to run a magic scene after an unaccepted request');

  const accepted = await pageFor({ width: 1440, height: 1000 }, 0.99);
  await accepted.page.addInitScript(() => {
    if (window.top !== window) return;
    window.__sequence = [];
    window.addEventListener('sm:interaction-phase', e => {
      if (e.detail?.target === '#scratchCatScene') window.__sequence.push(e.detail.phase);
    });
    window.addEventListener('sm:rewind', () => window.__sequence.push('rewind'));
  });
  await accepted.page.goto(origin + '/projetos/scratch/', { waitUntil: 'networkidle' });
  await accepted.page.locator('#scratchCat').evaluate(el => {
    el.scrollIntoView({ block: 'center' });
    el.click();
  });
  await accepted.page.clock.runFor(30000);
  assert.deepEqual(await accepted.page.evaluate(() => window.__sequence), ['speech-ended','rewind']);
  assert.equal(await accepted.page.locator('#catPortal.active,#catRewind.active,#timeWand.active').count(), 0);
  assert.equal(await accepted.page.locator('#mascotTraveler').getAttribute('data-interaction-target'), null);
  assert.deepEqual(accepted.errors, []);
  await accepted.page.close();
  console.log('PASS Scratch accepted scene follows actual speech completion and cleans all magic effects');

  const skate = await pageFor({ width: 1440, height: 1000 }, 0.60);
  await skate.page.evaluate(() => {
    const style = document.createElement('style');
    style.textContent = 'main,footer {visibility:hidden!important}';
    document.head.append(style);
    const idle = document.createElement('div');
    idle.id = 'idle-project-mascot'; idle.dataset.smProjectMascot='future-idle';
    idle.style.cssText='position:fixed;left:50%;top:120px;width:100px;height:100px';
    document.body.append(idle);
  });
  await skate.page.clock.runFor(9120);
  assert.equal((await layout(skate.page)).mode, 'skate', 'An idle visible mascot must not block a clear route');
  await skate.page.evaluate(()=>{for(let i=0;i<5;i++)document.querySelector('#mascotButton').click();});
  assert.equal((await layout(skate.page)).mode,'skate','A milestone click must not cancel a skate');
  assert.equal(await skate.page.locator('#mascotSpeech').isVisible(),false);
  await skate.page.clock.runFor(4500);
  assert.match(await skate.page.locator('#mascotSpeech').textContent(),/5 cliques/);
  assert.deepEqual(skate.errors,[]);
  await skate.page.close();
  console.log('PASS clear-route skate with idle mascot, milestone click and deferred reward');

  const casual = await pageFor({width:1440,height:1000},0.10);
  await casual.page.emulateMedia({reducedMotion:'reduce'});
  const tap=()=>casual.page.evaluate(()=>document.querySelector('#mascotButton').click());
  await tap();
  const first=await casual.page.locator('#mascotSpeech').textContent();
  assert.ok(await casual.page.locator('#mascotSpeech').isVisible());
  assert.match(first,/Eu fico patrulhando/);
  await tap();
  assert.equal(await casual.page.locator('#mascotSpeech').textContent(),first);
  await casual.page.clock.runFor(14000);
  await tap();
  assert.equal(await casual.page.locator('#mascotSpeech').isVisible(),false);
  await casual.page.clock.runFor(1001);
  await tap();
  assert.ok(await casual.page.locator('#mascotSpeech').isVisible());
  assert.notEqual(await casual.page.locator('#mascotSpeech').textContent(),first);
  assert.deepEqual(casual.errors,[]);
  await casual.page.close();
  console.log('PASS casual click dialogue cooldown, no replacement and no repeated phrase');

  const hello = await pageFor({width:1440,height:1000},0.99);
  await hello.page.addInitScript(()=>{
    if(window.top!==window)return;
    window.__fernandoVisits=[];
    window.addEventListener('sm:interaction-state',e=>{
      if(e.detail?.active&&e.detail.target==='#fernandoInline')window.__fernandoVisits.push(e.detail.target);
    });
  });
  await hello.page.goto(origin+'/projetos/fernando/',{waitUntil:'networkidle'});
  await hello.page.locator('#fernandoInlineButton').evaluate(el=>el.scrollIntoView({block:'center'}));
  await hello.page.clock.runFor(1800);
  assert.ok(await hello.page.locator('#fernandoInlineBubble').isVisible(),'Fernando greets without clicks');
  await hello.page.evaluate(()=>{for(let i=0;i<5;i++)document.querySelector('#mascotButton').click();});
  assert.ok(await hello.page.locator('#fernandoInlineBubble').isVisible(),'Milestone cannot hide the greeting');
  assert.equal(await hello.page.locator('#mascotSpeech').isVisible(),false);
  await hello.page.clock.runFor(8500);
  assert.deepEqual(await hello.page.evaluate(()=>window.__fernandoVisits),['#fernandoInline']);
  assert.equal((await layout(hello.page)).mode,'interaction');
  await hello.page.evaluate(()=>document.querySelector('#mascotButton').click());
  assert.equal((await layout(hello.page)).mode,'interaction');
  await hello.page.clock.runFor(12000);
  assert.equal(await hello.page.locator('#mascotTraveler').getAttribute('data-interaction-target'),null);
  assert.deepEqual(hello.errors,[]);
  await hello.page.close();
  console.log('PASS Fernando automatic greeting and reply protected against clicks');
} finally {
  await browser?.close();
  await server?.stop();
}
