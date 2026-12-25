import { MASCOT_TIMING, readingDuration } from './mascot/timing.js';
import { TimerGroup } from './mascot/timers.js';
import { createPortalController } from './mascot/portals.js';
import { createSpeechBubble } from './mascot/speech.js';
import { watchCelebrations } from './mascot/celebrations.js';
import { MILESTONES, crackLevel, needsFuture, readProgress, writeProgress, futureTimeline, wasReload } from './mascot/progress.js';
import { createRetroChime } from './mascot/audio.js';
import { balloonTrajectory } from './mascot/flight.js';
import { hasVisibleProjectMascot, hasActiveProjectScene, isVisibleInViewport, receiveInteractionRequest, normalizeInteractionTiming, canOfferClickSpeech } from './mascot/interaction.js';
import { portfolioProjects } from '../config/portfolio.mjs';

const traveler = document.querySelector('#mascotTraveler');
const button = document.querySelector('#mascotButton');
const speech = document.querySelector('#mascotSpeech');
const portalLeft = document.querySelector('#portalLeft');
const portalRight = document.querySelector('#portalRight');
const interactionPortal = document.querySelector('#interactionPortal');
const climbRouteLeft = document.querySelector('#climbRouteLeft');
const climbRouteRight = document.querySelector('#climbRouteRight');
const windStreaks = document.querySelector('#windStreaks');
const rewindClock = document.querySelector('#rewindClock');
const projectToken = document.querySelector('#projectToken');
const projectTokenName = document.querySelector('#projectTokenName');
const mineEvent = document.querySelector('#mineEvent');
const mineBlast = document.querySelector('#mineBlast');
const musicNotes = document.querySelector('#musicNotes');
const leafShower = document.querySelector('#leafShower');
const clickCounter = document.querySelector('#clickCounter');
const clickCounterValue = document.querySelector('#clickCounterValue');
const futureVisitor = document.querySelector('#futureVisitor');
const futureSpeech = document.querySelector('#futureSpeech');
const repairBeam = document.querySelector('#repairBeam');

const ready =
  traveler instanceof HTMLElement &&
  button instanceof HTMLButtonElement &&
  speech instanceof HTMLElement &&
  portalLeft instanceof HTMLElement &&
  portalRight instanceof HTMLElement &&
  interactionPortal instanceof HTMLElement &&
  climbRouteLeft instanceof HTMLElement &&
  climbRouteRight instanceof HTMLElement &&
  windStreaks instanceof HTMLElement &&
  rewindClock instanceof HTMLElement &&
  projectToken instanceof HTMLAnchorElement &&
  projectTokenName instanceof HTMLElement &&
  mineEvent instanceof HTMLElement &&
  mineBlast instanceof HTMLElement &&
  musicNotes instanceof HTMLElement &&
  leafShower instanceof HTMLElement &&
  clickCounter instanceof HTMLElement &&
  clickCounterValue instanceof HTMLElement &&
  futureVisitor instanceof HTMLElement &&
  futureSpeech instanceof HTMLElement &&
  repairBeam instanceof HTMLElement;

if (ready) {
  const tx = (key, fallback = '') => window.SM_I18N?.t?.(key, fallback) ?? fallback;
  const DEBUG = new URLSearchParams(window.location.search).has('smdebug');
  const debug = (...args) => { if (DEBUG) console.debug('[Senhorita Minuto]', ...args); };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = () => motionPreference.matches;
  const wideLayout = () => window.innerWidth >= 1180;
  // One coordinate owner for every viewport. CSS supplies only the pre-JS
  // fallback; an !important mobile top used to prevent the whole flight.
  const baseY = () => Math.max(112, window.innerHeight - (window.innerWidth <= 720 ? 98 : wideLayout() ? 148 : 120));
  const rangeForSide = (which) =>
    which === 'left'
      ? [14, 86]
      : [Math.max(14, window.innerWidth - 188), Math.max(92, window.innerWidth - 112)];
  const currentRect = () => traveler.getBoundingClientRect();

  const timers = {
    speech: new TimerGroup(),
    patrol: new TimerGroup(),
    scheduler: new TimerGroup(),
    action: new TimerGroup(),
    interaction: new TimerGroup(),
    special: new TimerGroup(),
    idle: new TimerGroup(),
    wake: new TimerGroup(),
    ui: new TimerGroup(),
    counter: new TimerGroup(),
    reward: new TimerGroup(),
    rewind: new TimerGroup(),
  };

  const portals = createPortalController({
    left: portalLeft,
    right: portalRight,
    interaction: interactionPortal,
    clamp,
  });

  const activeAnimations = new Set();

  const state = {
    owner: 'patrol', // patrol | autonomous | interaction | sleep | future
    side: Math.random() < 0.5 ? 'left' : 'right',
    patrolTargetIndex: 0,
    clickCount: 0,
    repaired: false,
    lastUserActivity: Date.now(),
    wakeScheduled: false,
    pendingInteraction: null,
    activeInteractionTarget: null,
    pendingEgg: null,
    lastClickSpeechAt: -Infinity,
    lastClickPhrase: -1,
  };

  const eggs = new Map(MILESTONES.map(count=>[count,'mascot.egg.'+count]));
  const projects = portfolioProjects.map(p=>({nameKey:p.titleKey,name:p.title,href:p.href}));
  const chime = createRetroChime({host:window});

  function projectMascotVisible() {
    return hasVisibleProjectMascot(document, window);
  }

  let interactionObserver = null;
  function stopInteractionObserver() {
    interactionObserver?.disconnect();
    interactionObserver = null;
  }
  function notifyInteractionStart(target) {
    state.activeInteractionTarget = target;
    traveler.dataset.interactionTarget = target;
    window.dispatchEvent(new CustomEvent('sm:interaction-state', { detail: { active: true, target } }));
  }
  function notifyInteractionEnd(reason) {
    stopInteractionObserver();
    const target = state.activeInteractionTarget;
    state.activeInteractionTarget = null;
    delete traveler.dataset.interactionTarget;
    window.dispatchEvent(new CustomEvent('sm:interaction-state', { detail: { active: false, target, reason } }));
  }

  function setMood(mood = 'neutral') {
    traveler.dataset.mood = mood;
  }

  function setFacing(value) {
    traveler.style.setProperty('--facing', String(value));
  }

  function setFacingForDirection(nextX, currentX) {
    setFacing(nextX >= currentX ? 1 : -1);
  }

  function setSide(which) {
    state.side = which;
    traveler.dataset.side = which;
  }

  function setPosition(left, top, instant = false) {
    if (instant) traveler.classList.add('no-travel-transition');
    traveler.style.left = `${left}px`;
    traveler.style.top = `${top}px`;
    if (instant) {
      traveler.getBoundingClientRect();
      traveler.classList.remove('no-travel-transition');
    }
  }

  function cancelActiveAnimations() {
    for (const animation of activeAnimations) {
      try {
        animation.cancel();
      } catch {}
    }
    activeAnimations.clear();
  }

  function freezeTravelerPosition() {
    // Read the rendered position before canceling a WAAPI flight or a patrol
    // transition; cancel() otherwise restores the old inline launch position.
    const style = window.getComputedStyle(traveler);
    const left = parseFloat(style.left);
    const top = parseFloat(style.top);
    cancelActiveAnimations();
    if (Number.isFinite(left) && Number.isFinite(top)) setPosition(left, top, true);
  }

  function trackAnimation(animation) {
    activeAnimations.add(animation);
    const done = () => activeAnimations.delete(animation);
    animation.addEventListener?.('finish', done, { once: true });
    animation.addEventListener?.('cancel', done, { once: true });
    return animation;
  }

  function patrolPoints() {
    const [a, b] = rangeForSide(state.side);
    const y = baseY() - 18;
    return [
      { x: a, y },
      { x: b, y },
    ];
  }

  function alignToPatrolBase(instant = false) {
    const points = patrolPoints();
    const chosen = points[state.patrolTargetIndex % 2];
    traveler.dataset.mode = 'walk';
    setPosition(chosen.x, chosen.y, instant);
  }

  let celebration, lineIndex = 0;
  const minuteBubble=createSpeechBubble(speech,{timers:timers.speech,highlight:null,onHide(){
    if (speech.hasAttribute('data-festive')) {
      speech.removeAttribute('data-festive');
      speech.textContent = '';
    }
  }});
  function hideMinuteSpeech(immediate=false){minuteBubble.hide(immediate);}
  function say(message,duration,festive=false){
    const nextDuration=typeof duration==='number'?duration:readingDuration(message,{min:MASCOT_TIMING.normalMinMs,max:12_000});
    window.dispatchEvent(new CustomEvent('sm:minute-bubble-open',{detail:{owner:state.owner}}));
    speech.toggleAttribute('data-festive', festive);
    minuteBubble.show(message,nextDuration);
  }

  function updateCounter() {
    clickCounterValue.textContent = String(state.clickCount);
  }

  function showClickCounter(duration = 3000) {
    clickCounter.hidden = false;
    timers.counter.clearAll();
    timers.counter.set(() => {
      clickCounter.hidden = true;
    }, duration);
  }

  function updateCracks(){traveler.dataset.crack=crackLevel(state.clickCount,state.repaired);}
  function persistProgress(){try{writeProgress(window.sessionStorage,{count:state.clickCount,repaired:state.repaired});}catch{}}
  function hasPendingReward() {
    return state.pendingEgg !== null || needsFuture(state.clickCount, state.repaired);
  }
  function flushReward(){
    timers.reward.clearAll();
    if(!hasPendingReward()||state.owner!=='patrol'||document.hidden)return false;
    if(hasActiveProjectScene(document,window)||!speech.hidden){
      // Wait for the complete scene, including the gap before a reply.
      timers.reward.set(flushReward,500);
      return false;
    }
    if(needsFuture(state.clickCount,state.repaired)){state.pendingEgg=null;runFutureRepair();return true;}
    if(state.pendingEgg!==null){const key=eggs.get(state.pendingEgg);state.pendingEgg=null;if(key){const message=tx(key,key);showClickCounter();say(message,readingDuration(message,{min:MASCOT_TIMING.clickMinMs,max:9800}));}}
    return false;
  }
  // A tap can advance our own greeting, never another conversation or a reward.
  function festiveReply() {
    if (!celebration || state.owner !== 'patrol' || document.hidden || hasPendingReward() ||
        hasActiveProjectScene(document,window) || (!speech.hidden && !speech.hasAttribute('data-festive'))) return;
    timers.ui.clearAll();
    const message = celebration.lines[lineIndex];
    lineIndex = (lineIndex + 1) % celebration.lines.length;
    say(message,readingDuration(message,{min:MASCOT_TIMING.clickMinMs}),true);
    try { sessionStorage.setItem('sm-festive-welcome',celebration.day); } catch {}
  }
  function maybeClickSpeech() {
    if (celebration) return festiveReply();
    if (!canOfferClickSpeech({
      owner:state.owner, hidden:document.hidden,
      activeScene:hasActiveProjectScene(document,window), bubbleVisible:!speech.hidden,
      pendingReward:hasPendingReward()||timers.ui.size>0,
      now:Date.now(), lastAt:state.lastClickSpeechAt,
    })) return;
    // Reuse the existing bilingual phrases, without repeating the last one.
    const choices=[0,1,2,3,4].filter(index=>index!==state.lastClickPhrase);
    const index=choices[Math.floor(Math.random()*choices.length)];
    state.lastClickPhrase=index;
    state.lastClickSpeechAt=Date.now();
    const key='mascot.phrase.'+(index+1);
    const message=tx(key,key);
    say(message,readingDuration(message,{min:MASCOT_TIMING.clickMinMs}));
  }

  function clearVisualEphemera({ closePortals = true } = {}) {
    windStreaks.classList.remove('active');
    rewindClock.classList.remove('active');
    projectToken.classList.remove('active');
    climbRouteLeft.classList.remove('active');
    climbRouteRight.classList.remove('active');
    mineEvent.classList.remove('active');
    mineBlast.classList.remove('active');
    musicNotes.classList.remove('active');
    leafShower.classList.remove('active');
    if (closePortals) portals.closeAll();
  }

  function normalizeTravelerClasses() {
    timers.rewind.clearAll();
    traveler.classList.remove(
      'portal-enter',
      'portal-exit',
      'blink-in',
      'interacting',
      'interaction-power',
      'power-active',
      'balloon-falling',
    );
  }

  function stopPatrol() {
    timers.patrol.clearAll();
  }

  function startPatrol() {
    stopPatrol();
    if (state.owner !== 'patrol' || reducedMotion()) return;

    const step = () => {
      if (state.owner !== 'patrol') return;
      const points = patrolPoints();
      state.patrolTargetIndex = (state.patrolTargetIndex + 1) % 2;
      const target = points[state.patrolTargetIndex];
      const current = currentRect();
      traveler.dataset.mode = 'side-walk';
      traveler.style.transition =
        'left 1.8s ease-in-out, top .8s ease, opacity .28s ease, transform .35s ease, filter .35s ease';
      setFacingForDirection(target.x, current.left);
      setPosition(target.x, target.y);
      timers.patrol.set(step, 1900);
    };

    step();
  }

  function returnToPatrol({ instant = false } = {}) {
    timers.action.clearAll();
    freezeTravelerPosition();
    clearVisualEphemera();
    normalizeTravelerClasses();
    setMood('neutral');
    state.owner = 'patrol';
    traveler.dataset.mode = 'walk';

    const points = patrolPoints();
    const current = currentRect();
    const nearest = Math.abs(current.left - points[0].x) <= Math.abs(current.left - points[1].x) ? 0 : 1;
    state.patrolTargetIndex = nearest;
    setFacingForDirection(points[nearest].x, current.left);
    setPosition(points[nearest].x, points[nearest].y, instant);
    startPatrol();
    scheduleAutonomousAction();
    flushReward();
  }

  function cancelAutonomousAction({ keepPosition = true } = {}) {
    if (state.owner !== 'autonomous') return;
    timers.action.clearAll();
    freezeTravelerPosition();
    clearVisualEphemera();
    normalizeTravelerClasses();
    setMood('neutral');
    state.owner = 'patrol';
    traveler.dataset.mode = 'walk';
    if (!keepPosition) alignToPatrolBase(true);
  }

  function beginAutonomous(mode) {
    if (state.owner !== 'patrol' || reducedMotion()) return false;
    state.owner = 'autonomous';
    stopPatrol();
    timers.action.clearAll();
    freezeTravelerPosition();
    clearVisualEphemera();
    normalizeTravelerClasses();
    traveler.dataset.mode = mode;
    return true;
  }

  function finishAutonomous(delay = 0) {
    timers.action.set(() => returnToPatrol(), delay);
  }

  function scheduleAutonomousAction() {
    timers.scheduler.clearAll();
    if (reducedMotion() || state.owner === 'sleep' || state.owner === 'future') return;

    timers.scheduler.set(() => {
      if (state.owner !== 'patrol' || document.hidden || hasActiveProjectScene(document,window) || !speech.hidden || hasPendingReward()) {
        if(state.owner==='patrol')flushReward();
        scheduleAutonomousAction();
        return;
      }

      const roll = Math.random();
      if (!wideLayout()) {
        if (roll < 0.27) balloonDrop();
        else if (roll < 0.48) guitarSolo();
      } else if (roll < 0.18) climbAdventure();
      else if (roll < 0.34) balloonDrop();
      else if (roll < 0.50) guitarSolo();
      else if (roll < 0.68) crossToOtherSide();

      scheduleAutonomousAction();
    }, 7200 + Math.random() * 3200);
  }

  function scheduleIdleSleep() {
    timers.idle.clearAll();
    if (reducedMotion() || state.owner === 'sleep' || state.owner === 'future') return;

    const elapsed = Date.now() - state.lastUserActivity;
    const remaining = Math.max(0, MASCOT_TIMING.idleSleepMs - elapsed);
    timers.idle.set(tryIdleSleep, remaining);
  }

  function tryIdleSleep() {
    timers.idle.clearAll();
    const elapsed = Date.now() - state.lastUserActivity;
    if (elapsed < MASCOT_TIMING.idleSleepMs) {
      scheduleIdleSleep();
      return;
    }

    if (state.owner === 'future') {
      timers.idle.set(tryIdleSleep, 1000);
      return;
    }

    if (state.owner === 'interaction') {
      timers.idle.set(tryIdleSleep, 750);
      return;
    }

    if (state.owner === 'autonomous') cancelAutonomousAction({ keepPosition: true });
    enterSleep('idle');
  }

  function sleepMessage(reason) {
    const options =
      reason === 'hidden'
        ? [
            tx('mascot.sleep.hidden1', 'Dê tempo ao tempo... eu já volto.'),
            tx('mascot.sleep.hidden2', 'Preciso descansar um pouquinho.'),
          ]
        : [
            tx('mascot.sleep.idle1', 'Dê tempo ao tempo.'),
            tx('mascot.sleep.idle2', 'Que sono... preciso descansar.'),
            tx('mascot.sleep.idle3', 'Só vou tirar um cochilo rapidinho.'),
          ];
    return options[Math.floor(Math.random() * options.length)];
  }

  function enterSleep(reason = 'idle') {
    debug('sleep:start', { reason, owner: state.owner, idleMs: Date.now() - state.lastUserActivity });
    if (state.owner === 'sleep' || state.owner === 'future') return;

    timers.scheduler.clearAll();
    timers.action.clearAll();
    timers.interaction.clearAll();
    state.pendingInteraction=null;
    timers.idle.clearAll();
    timers.wake.clearAll();
    state.wakeScheduled = false;
    cancelActiveAnimations();
    stopPatrol();
    clearVisualEphemera();
    normalizeTravelerClasses();
    hideMinuteSpeech(true);

    state.owner = 'sleep';
    setMood('neutral');

    const points = patrolPoints();
    const current = currentRect();
    const nearest = Math.abs(current.left - points[0].x) <= Math.abs(current.left - points[1].x) ? 0 : 1;
    state.patrolTargetIndex = nearest;
    const destination = points[nearest];
    setFacing(1);
    traveler.dataset.mode = 'walk';
    traveler.style.transition =
      'left .65s ease, top .65s ease, opacity .28s ease, transform .35s ease, filter .35s ease';
    setPosition(destination.x, destination.y);

    timers.idle.set(() => {
      if (state.owner !== 'sleep') return;
      traveler.dataset.mode = 'sleep';
      const message = sleepMessage(reason);
      say(message, readingDuration(message, { min: 3000, max: 6200 }));
    }, 680);
  }

  function wakeFromSleep() {
    debug('sleep:wake');
    if (state.owner !== 'sleep') return;
    timers.wake.clearAll();
    timers.idle.clearAll();
    state.wakeScheduled = false;
    hideMinuteSpeech(true);
    clearVisualEphemera();
    normalizeTravelerClasses();
    state.owner = 'patrol';
    traveler.dataset.mode = 'walk';
    setMood('neutral');
    alignToPatrolBase(true);
    state.lastUserActivity = Date.now();
    startPatrol();
    scheduleAutonomousAction();
    scheduleIdleSleep();
    flushReward();
  }

  function registerUserActivity() {
    state.lastUserActivity = Date.now();

    if (state.owner === 'sleep') {
      // A primeira movimentação inicia a contagem. Movimentos seguintes não
      // reiniciam os 3 s; assim ela sempre acorda três segundos depois.
      if (!state.wakeScheduled) {
        state.wakeScheduled = true;
        timers.wake.set(wakeFromSleep, MASCOT_TIMING.wakeDelayMs);
      }
      return;
    }

    scheduleIdleSleep();
  }

  function beginInteraction(detail) {
    debug('interaction:request', detail?.target);
    if (state.owner === 'sleep' || state.owner === 'future' || state.owner === 'interaction') return false;
    const selector = typeof detail?.target === 'string' ? detail.target : '';
    if (!/^#[A-Za-z][A-Za-z0-9_-]*$/.test(selector) || document.hidden) return false;
    const target = document.getElementById(selector.slice(1));
    if (!(target instanceof HTMLElement) || !isVisibleInViewport(target, window)) return false;
    if (state.owner === 'autonomous') cancelAutonomousAction({ keepPosition: true });

    state.owner = 'interaction';
    notifyInteractionStart(selector);
    debug('interaction:start', { target: selector });
    timers.scheduler.clearAll();
    timers.interaction.clearAll();
    stopPatrol();
    freezeTravelerPosition();
    clearVisualEphemera();
    normalizeTravelerClasses();
    hideMinuteSpeech(true);

    const homeSide = state.side;
    const power = Boolean(detail?.power);
    const mood = typeof detail?.mood === 'string' ? detail.mood : 'happy';
    const { duration, hold } = normalizeInteractionTiming(detail);
    function ensureVisible() {
      if (isVisibleInViewport(target, window)) return true;
      abortInteraction('target-hidden');
      returnToPatrol({ instant: true });
      scheduleIdleSleep();
      return false;
    }

    // Watch a live destination even after the reply has started.
    stopInteractionObserver();
    if (typeof IntersectionObserver === 'function') {
      interactionObserver = new IntersectionObserver(() => {
        if (state.owner === 'interaction' && state.activeInteractionTarget === selector) ensureVisible();
      }, { threshold: 0 });
      interactionObserver.observe(target);
    }

    traveler.classList.add('interacting');
    if (power) traveler.classList.add('power-active', 'interaction-power');
    traveler.dataset.mode = 'portal';
    setMood('neutral');

    portals.closeGlobals();
    portals.openInteraction({ power });

    timers.interaction.set(() => traveler.classList.add('portal-enter'), 170);
    timers.interaction.set(() => {
      // O portal de interação mora dentro do traveler. Ele viaja junto com ela,
      // então nunca existe um segundo portal órfão na lateral da tela.
      if (!ensureVisible()) return;
      const targetRect = target.getBoundingClientRect();
      const targetX = clamp(targetRect.left - 92, 10, Math.max(10, window.innerWidth - 112));
      const targetY = clamp(targetRect.bottom - 110, 12, Math.max(12, window.innerHeight - 124));
      setPosition(targetX, targetY, true);
      setSide(targetX > window.innerWidth / 2 ? 'right' : 'left');
      setFacing(1);
      traveler.classList.remove('portal-enter');
      traveler.classList.add('blink-in');
    }, 560);
    timers.interaction.set(() => portals.closeInteraction(), 820);
    timers.interaction.set(() => {
      if (!ensureVisible()) return;
      traveler.dataset.mode = 'interaction';
      setMood(mood);
      if (typeof detail?.message === 'string') say(detail.message, duration);
    }, 900);
    timers.interaction.set(() => traveler.classList.remove('blink-in'), 1180);
    timers.interaction.set(() => {
      if (!ensureVisible()) return;
      window.dispatchEvent(new CustomEvent('sm:interaction-phase', {
        detail: { target: selector, phase: 'speech-ended' },
      }));
    }, 900 + duration);
    timers.interaction.set(() => returnFromInteraction(homeSide), 900 + hold);
    return true;
  }

  function returnFromInteraction(homeSide) {
    debug('interaction:return', { homeSide });
    if (state.owner !== 'interaction') return;
    timers.interaction.clearAll();
    portals.closeGlobals();
    portals.openInteraction({ power: traveler.classList.contains('interaction-power') });
    hideMinuteSpeech(true);
    setMood('neutral');
    traveler.dataset.mode = 'portal';

    timers.interaction.set(() => traveler.classList.add('portal-enter'), 150);
    timers.interaction.set(() => {
      const [targetX] = rangeForSide(homeSide);
      const targetY = baseY() - 18;
      setSide(homeSide);
      traveler.classList.remove('interacting');
      setPosition(targetX, targetY, true);
      traveler.classList.remove('portal-enter');
      traveler.classList.add('blink-in');
      setFacing(homeSide === 'left' ? 1 : -1);
    }, 500);
    timers.interaction.set(() => portals.closeInteraction(), 760);
    timers.interaction.set(() => {
      normalizeTravelerClasses();
      traveler.dataset.mode = 'walk';
      setMood('neutral');
      state.owner = 'patrol';
      notifyInteractionEnd('completed');
      startPatrol();
      scheduleAutonomousAction();
      scheduleIdleSleep();
      const pending=state.pendingInteraction;state.pendingInteraction=null;
      if(flushReward())return;
      if(pending && Date.now()-pending.queuedAt<=12000)beginInteraction(pending.detail);
    }, 1120);
  }

  function placeMine() {
    const rect = currentRect();
    mineEvent.style.left = `${rect.left + 26}px`;
    mineEvent.style.top = `${rect.bottom - 6}px`;
    mineBlast.style.left = `${rect.left - 4}px`;
    mineBlast.style.top = `${rect.bottom - 58}px`;
  }

  function placeWindAndClock(top) {
    const left = state.side === 'left' ? 10 : Math.max(10, window.innerWidth - 150);
    windStreaks.style.left = `${left}px`;
    windStreaks.style.top = `${Math.max(40, top - 10)}px`;
    rewindClock.style.left = `${state.side === 'left' ? 70 : Math.max(10, window.innerWidth - 130)}px`;
    rewindClock.style.top = `${Math.max(24, top - 40)}px`;
  }

  function placeNotes() {
    const rect = currentRect();
    musicNotes.style.left = `${rect.left + 64}px`;
    musicNotes.style.top = `${rect.top + 20}px`;
  }

  function placeLeaves() {
    const rect = currentRect();
    leafShower.style.left = `${rect.left - 6}px`;
    leafShower.style.top = `${Math.max(-8, rect.top - 8)}px`;
  }

  function chooseProject() {
    const project = projects[Math.floor(Math.random() * projects.length)];
    projectToken.href = project.href;
    projectTokenName.textContent = tx(project.nameKey, project.name);
    projectToken.style.left = `${state.side === 'left' ? 106 : Math.max(18, window.innerWidth - 300)}px`;
    return project;
  }

  function isHorizontalPathClear() {
    if (!wideLayout()) return false;
    const rect = currentRect();
    const routeTop = rect.top - 10;
    const routeBottom = rect.bottom + 10;
    const centerLeft = 125;
    const centerRight = window.innerWidth - 125;
    const blockers = document.querySelectorAll(
      'main h1, main h2, main h3, main p, main a, main button, main iframe, main .project-card, main .hero-console, main .fernando-hero, main .embed-shell, main .integration-ready, footer',
    );

    return !Array.from(blockers).some((node) => {
      if (!(node instanceof HTMLElement)) return false;
      const style = window.getComputedStyle(node);
      if (style.visibility === 'hidden' || style.display === 'none') return false;
      const box = node.getBoundingClientRect();
      return box.right > centerLeft && box.left < centerRight && box.bottom > routeTop && box.top < routeBottom;
    });
  }

  function crossToOtherSide() {
    if (isHorizontalPathClear()) skateCross();
    else portalJump();
  }

  function skateCross() {
    if (!beginAutonomous('skate')) return;
    const to = state.side === 'left' ? 'right' : 'left';
    const targetRange = rangeForSide(to);
    const current = currentRect();
    traveler.style.transition =
      'left 4.2s cubic-bezier(.18,.72,.24,1), top .8s ease, opacity .28s ease, transform .35s ease, filter .35s ease';
    setFacingForDirection(targetRange[0], current.left);
    traveler.dataset.side = to;
    setPosition(targetRange[0], baseY() - 18);
    timers.action.set(() => {
      setSide(to);
      state.patrolTargetIndex = 0;
      returnToPatrol();
    }, 4300);
  }

  function portalJump() {
    debug('portal:autonomous-jump', { from: state.side });
    if (!beginAutonomous('portal')) return;
    const from = state.side;
    const to = from === 'left' ? 'right' : 'left';
    const source = from === 'left' ? portalLeft : portalRight;
    const target = to === 'left' ? portalLeft : portalRight;
    const current = currentRect();
    const [targetX] = rangeForSide(to);
    const portalY = current.top + 54;

    portals.closeGlobals();
    portals.openGlobal(source, { x: current.left + 8, y: portalY });
    timers.action.set(() => traveler.classList.add('portal-enter'), 180);
    timers.action.set(() => {
      portals.openGlobal(target, { x: targetX + 8, y: portalY });
      setSide(to);
      setPosition(targetX, current.top, true);
      setFacingForDirection(targetX, current.left);
      traveler.classList.remove('portal-enter');
      traveler.classList.add('portal-exit');
    }, 650);
    timers.action.set(() => {
      portals.closeGlobals();
      traveler.classList.remove('portal-exit');
      state.patrolTargetIndex = 0;
      returnToPatrol();
    }, 1320);
  }

  function balloonDrop() {
    if (!beginAutonomous('mine-step')) return;

    const sideRange = rangeForSide(state.side);
    const minX = sideRange[0];
    const maxX = sideRange[1];
    const centerX = (minX + maxX) / 2;
    const launchTop = -170;
    const landingTop = baseY() - 18;
    const fallDuration = 5200;

    traveler.style.transition =
      'left .3s ease, top .3s ease, opacity .28s ease, transform .35s ease, filter .35s ease';
    placeMine();
    mineEvent.classList.add('active');

    timers.action.set(() => {
      traveler.dataset.mode = 'blast';
      mineBlast.classList.add('active');
      traveler.style.transition =
        'left .2s ease, top .85s cubic-bezier(.22,.78,.3,1), opacity .28s ease, transform .35s ease, filter .35s ease';
      setPosition(centerX, launchTop);
    }, 650);

    timers.action.set(() => {
      mineEvent.classList.remove('active');
      mineBlast.classList.remove('active');
      traveler.dataset.mode = 'balloon-drop';
      say(tx('mascot.balloon', 'uuuh...'), 3200);
      setPosition(centerX, launchTop, true);
      placeLeaves();
      leafShower.classList.add('active');

      const travelerFrames = balloonTrajectory({ minX, maxX, launchTop, landingTop });
      const leafFrames = travelerFrames.map((frame) => ({
        offset: frame.offset,
        left: `${parseFloat(frame.left) - 6}px`,
        top: `${parseFloat(frame.top) - 8}px`,
      }));

      const fall = trackAnimation(traveler.animate(travelerFrames, { duration: fallDuration, easing: 'linear', fill: 'forwards' }));
      const leaves = trackAnimation(leafShower.animate(leafFrames, { duration: fallDuration, easing: 'linear', fill: 'forwards' }));

      timers.action.set(() => {
        try {
          fall.cancel();
          leaves.cancel();
        } catch {}
        setPosition(centerX, landingTop, true);
        leafShower.classList.remove('active');
        traveler.dataset.mode = 'impact';
      }, fallDuration + 20);
    }, 1600);

    timers.action.set(() => {
      traveler.dataset.mode = 'rewind';
    }, 1600 + fallDuration + 900);
    finishAutonomous(1600 + fallDuration + 2050);
  }

  function guitarSolo() {
    if (!beginAutonomous('guitar')) return;
    const message = tx('mascot.guitar', '♪ Tempo tempo tempo... ♫');
    say(message, readingDuration(message, { min: 4200, max: 7200 }));
    placeNotes();
    musicNotes.classList.add('active');
    finishAutonomous(4400);
  }

  function climbAdventure() {
    if (!wideLayout() || !beginAutonomous('climb')) return;

    const route = state.side === 'left' ? climbRouteLeft : climbRouteRight;
    route.classList.add('active');

    const leftSteps =
      state.side === 'left'
        ? [16, 54, 16, 56, 18, 58, 22, 58]
        : [
            window.innerWidth - 110,
            window.innerWidth - 148,
            window.innerWidth - 110,
            window.innerWidth - 150,
            window.innerWidth - 112,
            window.innerWidth - 152,
            window.innerWidth - 116,
            window.innerWidth - 152,
          ];
    const ySteps = [baseY() - 18, baseY() - 93, baseY() - 168, baseY() - 243, 340, 280, 220, 165];
    const willFall = Math.random() < 0.45;

    setFacing(state.side === 'left' ? 1 : -1);
    setPosition(leftSteps[0], baseY() - 18, false);
    traveler.style.transition =
      'left .52s ease, top .56s cubic-bezier(.38,.03,.26,.98), opacity .28s ease, transform .35s ease, filter .35s ease';

    let delay = 260;
    const climbTo = willFall ? 4 : 8;
    for (let i = 0; i < climbTo; i += 1) {
      timers.action.set(() => setPosition(leftSteps[i], ySteps[i]), delay);
      delay += 560;
    }

    const finishClimb = () => {
      if (state.owner !== 'autonomous') return;
      traveler.dataset.mode = 'project-found';
      traveler.style.transition =
        'left .4s ease, top .4s ease, opacity .28s ease, transform .35s ease, filter .35s ease';
      const platformStartX = state.side === 'left' ? 18 : Math.max(18, window.innerWidth - 118);
      const platformEndX = state.side === 'left' ? 72 : Math.max(72, window.innerWidth - 172);
      const jumpX = state.side === 'left' ? 88 : Math.max(88, window.innerWidth - 188);
      const topY = 46;
      const projectSpeechDuration = 5600;
      const projectButtonExtra = 3000;

      setFacing(state.side === 'left' ? 1 : -1);
      setPosition(platformStartX, topY);
      const project = chooseProject();
      projectToken.classList.add('active');
      const projectName = tx(project.nameKey, project.name);
      const message = tx(
        'mascot.projectFound',
        'Olha esse projeto que incrível: {project}. Clica nele pra olhar.',
      ).replace('{project}', projectName);
      say(message, Math.max(projectSpeechDuration, readingDuration(message, { min: 5200, max: 9000 })));

      timers.action.set(() => projectToken.classList.remove('active'), projectSpeechDuration + projectButtonExtra);
      timers.action.set(() => {
        traveler.dataset.mode = 'side-walk';
        traveler.style.transition =
          'left 1.2s ease-in-out, top .4s ease, opacity .28s ease, transform .35s ease, filter .35s ease';
        setFacingForDirection(platformEndX, platformStartX);
        setPosition(platformEndX, topY);
      }, projectSpeechDuration);
      timers.action.set(() => {
        traveler.dataset.mode = 'jump';
        traveler.style.transition =
          'left .45s ease-in-out, top .45s ease-out, opacity .28s ease, transform .35s ease, filter .35s ease';
        setPosition(jumpX, 12);
      }, projectSpeechDuration + 1450);
      timers.action.set(() => {
        traveler.dataset.mode = 'parachute-drop';
        traveler.style.transition =
          'left .9s ease-in-out, top 2.1s ease-in-out, opacity .28s ease, transform .35s ease, filter .35s ease';
        const midX = state.side === 'left' ? 50 : Math.max(50, window.innerWidth - 150);
        setPosition(midX, baseY() - 22);
      }, projectSpeechDuration + 1900);
      finishAutonomous(projectSpeechDuration + projectButtonExtra + 900);
    };

    if (willFall) {
      const fallFromY = ySteps[3];
      const fallToY = ySteps[1] + 22;
      timers.action.set(() => {
        traveler.dataset.mode = 'climb-fall';
        placeWindAndClock(fallFromY);
        windStreaks.classList.add('active');
        traveler.style.transition =
          'left .25s ease, top .95s cubic-bezier(.52,.03,.92,.36), opacity .28s ease, transform .35s ease, filter .35s ease';
        setPosition(leftSteps[2], fallToY);
      }, 2500);
      timers.action.set(() => {
        windStreaks.classList.remove('active');
        rewindClock.classList.add('active');
        traveler.dataset.mode = 'climb-rewind';
        traveler.style.transition =
          'left .25s ease, top 1.18s cubic-bezier(.14,.82,.24,1), opacity .28s ease, transform .35s ease, filter .35s ease';
        setPosition(leftSteps[3], fallFromY);
      }, 3800);
      timers.action.set(() => {
        rewindClock.classList.remove('active');
        traveler.dataset.mode = 'climb-recover';
        traveler.style.transition =
          'left .52s ease, top .56s cubic-bezier(.38,.03,.26,.98), opacity .28s ease, transform .35s ease, filter .35s ease';
        let recoverDelay = 220;
        for (let i = 4; i < 8; i += 1) {
          timers.action.set(() => setPosition(leftSteps[i], ySteps[i]), recoverDelay);
          recoverDelay += 560;
        }
      }, 5100);
      timers.action.set(finishClimb, 7400);
    } else {
      timers.action.set(finishClimb, 5000);
    }
  }

  function clearFutureVisuals(){
    timers.special.clearAll();portals.closeAll();futureVisitor.classList.remove('active','leaving');futureVisitor.hidden=true;futureSpeech.hidden=true;repairBeam.classList.remove('active');
    traveler.classList.remove('is-dismantled','is-repairing','power-active');
  }
  function abortFuture(){
    if(state.owner!=='future')return false;
    clearFutureVisuals();state.owner='patrol';setMood('neutral');traveler.dataset.mode='walk';
    notifyInteractionEnd('future-cancelled');return true;
  }

  function runFutureRepair() {
    debug('future:repair:start');
    if(state.owner!=='patrol'||state.repaired||document.hidden)return;

    state.owner = 'future';
    state.pendingInteraction=null;
    notifyInteractionStart('future');
    timers.idle.clearAll();
    timers.scheduler.clearAll();
    timers.action.clearAll();
    timers.special.clearAll();
    stopPatrol();
    cancelActiveAnimations();
    clearVisualEphemera();
    hideMinuteSpeech(true);
    setMood('surprised');
    traveler.dataset.mode = 'broken';
    traveler.classList.add('is-dismantled');

    const futureMessage=tx('mascot.future','Eu vim do futuro para consertar você.');
    const timeline=futureTimeline(readingDuration(futureMessage,{min:MASCOT_TIMING.normalMinMs}));
    const brokenRect = currentRect();
    const futureX = clamp(
      brokenRect.left + (brokenRect.left < window.innerWidth / 2 ? 112 : -112),
      14,
      Math.max(14, window.innerWidth - 124),
    );
    const futureY = clamp(brokenRect.top - 12, 20, Math.max(20, window.innerHeight - 142));

    timers.special.set(() => {
      portals.openGlobal(portalRight, { x: futureX + 14, y: futureY + 62, future: true });
    }, 1250);
    timers.special.set(() => {
      futureVisitor.style.left = `${futureX}px`;
      futureVisitor.style.top = `${futureY}px`;
      futureVisitor.dataset.bubbleSide = futureX < window.innerWidth / 2 ? 'right' : 'left';
      futureVisitor.hidden = false;
      futureVisitor.classList.remove('leaving');
      futureVisitor.getBoundingClientRect();
      futureVisitor.classList.add('active');
    }, timeline.arrival);
    timers.special.set(()=>portals.closeGlobals(),timeline.arrivalClose);
    timers.special.set(() => {
      futureSpeech.textContent = futureMessage;
      futureSpeech.hidden = false;
    }, timeline.speechAt);
    timers.special.set(() => {
      futureSpeech.hidden = true;
      repairBeam.classList.add('active');
      traveler.classList.add('is-repairing', 'power-active');
      setMood('happy');
      state.repaired = true;
      traveler.dataset.crack = '0';
      persistProgress();
    }, timeline.repairAt);
    timers.special.set(() => {
      repairBeam.classList.remove('active');
      traveler.classList.remove('is-dismantled', 'is-repairing', 'power-active');
      traveler.dataset.mode = 'walk';
      setMood('happy');
    }, timeline.reassembled);
    timers.special.set(() => {
      futureVisitor.classList.add('leaving');
      portals.openGlobal(portalRight, { x: futureX + 14, y: futureY + 62, future: true });
    }, timeline.departure);
    timers.special.set(() => {
      clearFutureVisuals();
      state.owner = 'patrol';
      notifyInteractionEnd('future-completed');
      setMood('neutral');
      returnToPatrol({ instant: true });
      scheduleIdleSleep();
    }, timeline.end);
  }

  function loadPersistentState(resetOnReload=true) {
    try{
      const p=readProgress(window.sessionStorage,{reset:resetOnReload&&wasReload(window.performance),fallback:{count:state.clickCount,repaired:state.repaired}});
      state.clickCount=p.count;state.repaired=p.repaired;
    }catch{}
    state.pendingEgg=null;updateCounter();updateCracks();clickCounter.hidden=true;
  }

  button.addEventListener('click',()=>{
    if(state.owner==='future')return;
    registerUserActivity();
    state.clickCount=Math.min(Number.MAX_SAFE_INTEGER,state.clickCount+1);
    updateCounter();persistProgress();updateCracks();chime.play();
    if(needsFuture(state.clickCount,state.repaired)||eggs.has(state.clickCount)){
      state.pendingEgg=state.clickCount;showClickCounter();
      // Clicks count but never cancel an autonomous adventure or a conversation.
      flushReward();
    } else {
      maybeClickSpeech();
    }
  });

  window.addEventListener('sm:project-bubble-open', () => {
    // Falas de mascotes têm prioridade. Se uma ação autônoma antiga ainda
    // estivesse em andamento, ela é cancelada junto com seus timers.
    if (state.owner === 'future' || state.owner === 'interaction') return;
    if (state.owner === 'autonomous') {cancelAutonomousAction({ keepPosition: true });startPatrol();scheduleAutonomousAction();}
    portals.closeGlobals();
    hideMinuteSpeech(true);
  });

  window.addEventListener('sm:say', (event) => {
    const detail = event instanceof CustomEvent ? event.detail : null;
    if (!detail || typeof detail.message !== 'string' || ['sleep','future','interaction'].includes(state.owner)) return;
    if (state.owner === 'autonomous') {cancelAutonomousAction({ keepPosition: true });startPatrol();scheduleAutonomousAction();}
    portals.closeGlobals();
    say(
      detail.message,
      Number(detail.duration) || readingDuration(detail.message, { min: 4200, max: 9000 }),
    );
  });

  window.addEventListener('sm:interact', (event) => {
    const detail = event instanceof CustomEvent ? event.detail : null;
    receiveInteractionRequest(detail, {
      owner: state.owner, hidden: document.hidden, begin: beginInteraction,
      // One bounded pending legacy request; timed scenes require an immediate acknowledgement.
      queue: pending => { state.pendingInteraction = { detail: pending, queuedAt: Date.now() }; },
    });
  });

  window.addEventListener('sm:rewind', (event) => {
    if (state.owner === 'sleep' || state.owner === 'future') return;
    const detail = event instanceof CustomEvent ? event.detail : null;
    const duration = Math.max(700, Number(detail?.duration) || 1250);
    timers.rewind.clearAll();
    const rewindOwner=state.owner;
    traveler.classList.add('power-active');
    if (state.owner === 'interaction') {
      setMood('evil');
      timers.rewind.set(() => {
        if (state.owner===rewindOwner&&!traveler.classList.contains('interaction-power')) traveler.classList.remove('power-active');
      }, duration);
      return;
    }
    const previousMode = traveler.dataset.mode || 'walk';
    traveler.dataset.mode = 'rewind';
    timers.rewind.set(() => {
      if(state.owner!==rewindOwner||traveler.dataset.mode!=='rewind')return;
      traveler.classList.remove('power-active');
      traveler.dataset.mode = state.owner === 'patrol' ? 'side-walk' : previousMode;
    }, duration);
  });

  const firstVisitKey = 'senhorita-minuto-welcome-v6';
  watchCelebrations(button, next => {
    const initial = celebration === undefined;
    const translating = next && celebration?.day === next.day;
    const speaking = speech.hasAttribute('data-festive');
    celebration = next;
    if (translating) {
      if (speaking) {
        lineIndex = (lineIndex + next.lines.length - 1) % next.lines.length;
        festiveReply();
      }
      return;
    }
    lineIndex = 0;
    if (speaking) hideMinuteSpeech(true);
    if (!initial && !next) { timers.ui.clearAll(); return; }
    if (projectMascotVisible()) return;
    if (next && location.pathname !== '/') return;
    try {
      if (next ? sessionStorage.getItem('sm-festive-welcome') === next.day : localStorage.getItem(firstVisitKey)) return;
    } catch {}
    timers.ui.set(() => {
      if (state.owner !== 'patrol' || document.hidden || projectMascotVisible() || !speech.hidden) return;
      if (celebration) return festiveReply();
      const welcome = tx('mascot.welcome', 'Oi! Eu sou a Senhorita Minuto.');
      say(welcome, readingDuration(welcome, {min:MASCOT_TIMING.initialMinMs,max:11_000}));
      try { localStorage.setItem(firstVisitKey,'1'); } catch {}
    },700);
  });

  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((eventName) => {
    window.addEventListener(eventName, registerUserActivity, { passive: true });
  });

  function abortInteraction(reason = 'cancelled'){
    if(state.owner!=='interaction')return false;
    timers.interaction.clearAll();state.pendingInteraction=null;portals.closeAll();normalizeTravelerClasses();hideMinuteSpeech(true);state.owner='patrol';
    notifyInteractionEnd(reason);return true;
  }
  window.addEventListener('sm:language-changed',()=>{
    state.pendingInteraction=null;
    if(abortInteraction('language-changed')){returnToPatrol({instant:true});scheduleIdleSleep();}
    else if(state.owner!=='future'&&!speech.hasAttribute('data-festive'))hideMinuteSpeech(true);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      chime.close();
      if (state.owner === 'autonomous') cancelAutonomousAction({ keepPosition: true });
      abortInteraction('page-hidden');abortFuture();
      if(state.owner==='sleep'){timers.wake.clearAll();state.wakeScheduled=false;}
      else enterSleep('hidden');
      return;
    }
    // Ela permanece dormindo ao voltar para a aba. O primeiro movimento real
    // do usuário dispara o relógio de 3 segundos para acordar.
    if (state.owner !== 'sleep') {
      state.lastUserActivity = Date.now();
      scheduleIdleSleep();
      flushReward();
    }
  });

  window.addEventListener('scroll', () => {
    if (state.owner !== 'interaction' || !state.activeInteractionTarget) return;
    const target = document.getElementById(state.activeInteractionTarget.slice(1));
    if (!isVisibleInViewport(target, window) && abortInteraction('target-hidden')) {
      returnToPatrol({ instant: true });
      scheduleIdleSleep();
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    if(state.owner==='future')return; // Keep the visitor's arrival/departure sequence intact.
    if(abortInteraction('resize')){returnToPatrol({instant:true});scheduleIdleSleep();return;}
    if(state.owner==='autonomous'){cancelAutonomousAction({keepPosition:false});returnToPatrol({instant:true});return;}
    portals.closeGlobals();
    if (state.owner !== 'patrol') return;
    alignToPatrolBase(true);
    startPatrol();
  });

  motionPreference.addEventListener('change', () => {
    if (reducedMotion()) {
      timers.scheduler.clearAll();
      timers.idle.clearAll();
      stopPatrol();
      if (state.owner === 'autonomous') cancelAutonomousAction({ keepPosition: false });
      if (state.owner === 'patrol') alignToPatrolBase(true);
      return;
    }
    if (state.owner === 'patrol' && !document.hidden) {
      startPatrol();
      scheduleAutonomousAction();
      scheduleIdleSleep();
    }
  });

  window.addEventListener(
    'pagehide',
    () => {
      Object.values(timers).forEach((group) => group.clearAll());
      cancelActiveAnimations();
      portals.closeAll();chime.close();
      stopInteractionObserver();
      state.pendingInteraction=null;
    },
  );
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    Object.values(timers).forEach(group=>group.clearAll());
    clearVisualEphemera();normalizeTravelerClasses();hideMinuteSpeech(true);
    clearFutureVisuals();loadPersistentState(false);
    state.owner='patrol';state.wakeScheduled=false;state.lastUserActivity=Date.now();state.pendingInteraction=null;
    notifyInteractionEnd('page-restored');
    setMood('neutral');alignToPatrolBase(true);startPatrol();scheduleAutonomousAction();scheduleIdleSleep();flushReward();
  });

  loadPersistentState();
  setSide(state.side);
  alignToPatrolBase(true);
  if (!reducedMotion()) {
    startPatrol();
    scheduleAutonomousAction();
    scheduleIdleSleep();
  }
  flushReward();
}
