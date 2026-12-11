import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_MASCOT_SELECTOR, isVisibleInViewport, hasVisibleProjectMascot,
  requestMinuteInteraction, receiveInteractionRequest, normalizeInteractionTiming, bindProjectLifecycle, setProjectSceneActive, hasActiveProjectScene, ACTIVE_PROJECT_SCENE_SELECTOR, canOfferClickSpeech } from '../src/scripts/mascot/interaction.js';

const view = { innerWidth: 390, innerHeight: 844, document: { hidden: false } };
const element = (overrides = {}) => ({ isConnected: true, getBoundingClientRect: () =>
  ({ width: 100, height: 100, left: 50, right: 150, top: 50, bottom: 150, ...overrides }) });

test('visibility rejects detached, hidden, zero-area and offscreen mascots', () => {
  assert.equal(isVisibleInViewport(element(), view), true);
  assert.equal(isVisibleInViewport({ ...element(), isConnected: false }, view), false);
  assert.equal(isVisibleInViewport(element(), { ...view, document: { hidden: true } }), false);
  assert.equal(isVisibleInViewport(element({ width: 0 }), view), false);
  assert.equal(isVisibleInViewport(element({ top: 900, bottom: 1000 }), view), false);
  assert.equal(isVisibleInViewport(element({ left: 400, right: 500 }), view), false);
});

test('future mascot registration needs no hard-coded ID', () => {
  const doc = { querySelectorAll(selector) {
    assert.equal(selector, PROJECT_MASCOT_SELECTOR);
    return [{ ...element(), id: 'unknown-future-character' }];
  } };
  assert.equal(hasVisibleProjectMascot(doc, view), true);
});

test('no receiver means no accepted interaction', () => {
  assert.equal(requestMinuteInteraction({ message: 'Hello' }, new EventTarget()), false);
});

test('choreography starts only for an acknowledged immediate interaction', () => {
  const host = new EventTarget();
  let owner = 'patrol', hidden = false, starts = 0, queued = 0, valid = true;
  host.addEventListener('sm:interact', event => receiveInteractionRequest(event.detail, {
    owner, hidden, begin: () => { starts++; return valid; }, queue: () => { queued++; },
  }));
  const detail = { target: '#future-mascot', message: 'Hello' };
  assert.equal(requestMinuteInteraction(detail, host), true);
  valid = false;
  assert.equal(requestMinuteInteraction(detail, host), false);
  for (const blocked of ['sleep', 'future', 'interaction']) {
    owner = blocked;
    assert.equal(requestMinuteInteraction(detail, host), false);
  }
  owner = 'patrol'; hidden = true;
  assert.equal(requestMinuteInteraction(detail, host), false);
  assert.equal(starts, 2);
  assert.equal(queued, 0);
  hidden = false; owner = 'interaction';
  host.dispatchEvent(new CustomEvent('sm:interact', { detail }));
  assert.equal(queued, 1);
});

test('interaction timers preserve valid values and bound malformed values', () => {
  assert.deepEqual(normalizeInteractionTiming({ duration: 3000, hold: 4000 }), { duration: 3000, hold: 4000 });
  assert.deepEqual(normalizeInteractionTiming({ duration: 999999, hold: 999999 }), { duration: 12000, hold: 15000 });
  assert.deepEqual(normalizeInteractionTiming({ duration: Infinity, hold: Infinity, message: 'Hello' }), { duration: 3000, hold: 4500 });
  assert.deepEqual(normalizeInteractionTiming({ duration: 1, hold: 1 }), { duration: 3000, hold: 3900 });
});

import { TimerGroup } from '../src/scripts/mascot/timers.js';

test('recycled timer IDs cannot let an old callback consume a new timer', () => {
  let current;
  const clock = { setTimeout(fn) { current = fn; return 0; }, clearTimeout() {} };
  const timers = new TimerGroup(clock);
  let count = 0;
  timers.set(() => count++, 1);
  const obsolete = current;
  timers.clearAll();
  timers.set(() => count += 10, 1);
  obsolete();
  assert.equal(count, 0);
  assert.equal(timers.size, 1);
  current();
  assert.equal(count, 10);
  assert.equal(timers.size, 0);
});

test('common lifecycle filters speech and disposes listeners only on final navigation', () => {
  const host = new EventTarget(), doc = new EventTarget();
  doc.hidden = false;
  doc.querySelector = () => ({dataset: {interactionTarget: '#existing'}});
  const events = [];
  const lifecycle = bindProjectLifecycle({
    host, doc, source: 'new-character',
    onMinuteSpeech: () => events.push('speech'),
    onInteraction: detail => events.push(detail.active ? 'busy' : 'free'),
    onLanguage: () => events.push('language'),
    onHidden: () => events.push('hide'),
    onVisible: () => events.push('show'),
    onRestore: () => events.push('restore'),
  });
  const send = (name, detail) => host.dispatchEvent(new CustomEvent(name, {detail}));
  const pageEvent = (name, persisted) => host.dispatchEvent(Object.assign(new Event(name), {persisted}));
  send('sm:project-bubble-open',{source:'new-character'});
  send('sm:project-bubble-open',{source:'other'});
  send('sm:minute-bubble-open',{});
  send('sm:interaction-state',{active:false});
  doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'));
  doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'));
  pageEvent('pagehide',true);
  pageEvent('pageshow',true);
  send('sm:language-changed',{});
  pageEvent('pagehide',false);
  send('sm:language-changed',{});
  assert.deepEqual(events,['busy','speech','speech','free','hide','show','hide','restore','language','hide']);
  lifecycle.dispose();
});

test('shared visibility rejects visibility:hidden even when layout has area', () => {
  assert.equal(isVisibleInViewport(element(), {...view, getComputedStyle: () => ({visibility:'hidden'})}), false);
});

test('registered but idle mascots do not reserve the stage', () => {
  const mascot={...element(),dataset:{}};
  const doc={querySelectorAll(selector){
    assert.equal(selector,ACTIVE_PROJECT_SCENE_SELECTOR);
    return mascot.dataset.smSceneActive==='true'?[mascot]:[];
  }};
  assert.equal(hasActiveProjectScene(doc,view),false);
  setProjectSceneActive(mascot,true);
  assert.equal(hasActiveProjectScene(doc,view),true);
  setProjectSceneActive(mascot,false);
  assert.equal(hasActiveProjectScene(doc,view),false);
});
test('casual click speech is 20 percent only when idle, with 15 second cooldown', () => {
  const options={owner:'patrol',hidden:false,activeScene:false,bubbleVisible:false,pendingReward:false,now:15000,lastAt:0,random:()=>0.19};
  assert.equal(canOfferClickSpeech(options),true);
  assert.equal(canOfferClickSpeech({...options,random:()=>0.20}),false);
  assert.equal(canOfferClickSpeech({...options,now:14999}),false);
  for(const state of ['autonomous','interaction','sleep','future'])
    assert.equal(canOfferClickSpeech({...options,owner:state}),false);
  for(const field of ['hidden','activeScene','bubbleVisible','pendingReward'])
    assert.equal(canOfferClickSpeech({...options,[field]:true}),false);
});
