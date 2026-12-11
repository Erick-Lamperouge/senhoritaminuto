import { MASCOT_TIMING, readingDuration } from './timing.js';

// Registration is declarative: the central traveler need not know mascot names.
export const PROJECT_MASCOT_SELECTOR = '[data-sm-project-mascot]';

export function isVisibleInViewport(element, viewport = globalThis) {
  if (!element || element.isConnected === false || viewport.document?.hidden ||
      typeof element.getBoundingClientRect !== 'function') return false;
  const style = viewport.getComputedStyle?.(element);
  if (style && (style.visibility === 'hidden' || style.visibility === 'collapse')) return false;
  const r = element.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < viewport.innerHeight &&
    r.right > 0 && r.left < viewport.innerWidth;
}

export function hasVisibleProjectMascot(doc = globalThis.document, viewport = globalThis) {
  return Array.from(doc.querySelectorAll(PROJECT_MASCOT_SELECTOR))
    .some(element => isVisibleInViewport(element, viewport));
}

// Choreographies must know synchronously whether the traveler actually started.
// An unacknowledged legacy event may still use the existing bounded queue.
export function requestMinuteInteraction(detail, host = globalThis.window) {
  let accepted = false;
  host.dispatchEvent(new CustomEvent('sm:interact', {
    detail: { ...detail, acknowledge(value) { accepted = value === true; } },
  }));
  return accepted;
}

export function receiveInteractionRequest(detail, { owner, hidden, begin, queue }) {
  const acknowledge = typeof detail?.acknowledge === 'function' ? detail.acknowledge : null;
  let accepted = false;
  if (typeof detail?.message === 'string' && !hidden && owner !== 'sleep' && owner !== 'future') {
    if (owner === 'interaction') {
      if (!acknowledge) queue(detail);
    } else {
      accepted = begin(detail) === true;
    }
  }
  acknowledge?.(accepted);
  return accepted;
}

export function normalizeInteractionTiming(detail) {
  const requestedDuration = Number(detail?.duration);
  const requestedHold = Number(detail?.hold);
  const duration = Number.isFinite(requestedDuration) && requestedDuration > 0
    ? Math.max(MASCOT_TIMING.normalMinMs, Math.min(12_000, requestedDuration))
    : readingDuration(detail?.message || '', { min: 3000, max: 10_000 });
  const hold = Math.max(duration + 900,
    Number.isFinite(requestedHold) && requestedHold > 0 ? Math.min(15_000, requestedHold) : duration + 1500);
  return { duration, hold };
}

// Every project mascot shares the same cancellation and page lifecycle.
// Scene-specific actions remain in their own controllers.
export function bindProjectLifecycle({
  source, element, onMinuteSpeech, onOtherSpeech = onMinuteSpeech,
  onInteraction, onLanguage, onHidden, onVisible,
  onPageHide = onHidden, onRestore = onVisible, onViewportExit, onViewportEnter,
  host = globalThis.window, doc = globalThis.document,
}) {
  const abort = new AbortController();
  let observer = null, wasVisible = false;
  const listen = (target, event, handler) => {
    target.addEventListener(event, handler, { signal: abort.signal });
  };
  const stopObserver = () => { observer?.disconnect(); observer = null; };
  const startObserver = () => {
    stopObserver();
    if (!element || (!onViewportExit && !onViewportEnter) || typeof host.IntersectionObserver !== 'function') return;
    wasVisible = isVisibleInViewport(element, host);
    observer = new host.IntersectionObserver(() => {
      const visible = isVisibleInViewport(element, host);
      const previous = wasVisible;
      wasVisible = visible;
      if (previous && !visible) onViewportExit?.();
      if (!previous && visible) onViewportEnter?.();
    }, { threshold: 0 });
    observer.observe(element);
  };
  const dispose = () => { stopObserver(); abort.abort(); };

  listen(host, 'sm:minute-bubble-open', event => onMinuteSpeech?.(event.detail));
  listen(host, 'sm:project-bubble-open', event => {
    if (event.detail?.source !== source) onOtherSpeech?.(event.detail);
  });
  listen(host, 'sm:interaction-state', event => onInteraction?.(event.detail ?? {}));
  listen(host, 'sm:language-changed', event => onLanguage?.(event.detail));
  listen(doc, 'visibilitychange', () => {
    if (doc.hidden) { stopObserver(); onHidden?.(); }
    else { startObserver(); onVisible?.(); }
  });
  listen(host, 'pagehide', event => {
    stopObserver();
    onPageHide?.(event);
    if (!event.persisted) dispose();
  });
  listen(host, 'pageshow', event => {
    if (event.persisted) { startObserver(); onRestore?.(event); }
  });
  startObserver();
  // A mascot mounted during an existing interaction must start busy.
  const activeTarget = doc.querySelector?.('#mascotTraveler')?.dataset.interactionTarget;
  if (activeTarget) onInteraction?.({ active: true, target: activeTarget });
  return { listen, dispose };
}

// Visibility alone must not starve the traveler's adventures. A project
// reserves the stage only for its actual speech or unfinished choreography.
export const ACTIVE_PROJECT_SCENE_SELECTOR = PROJECT_MASCOT_SELECTOR + '[data-sm-scene-active="true"]';
export function setProjectSceneActive(element, active) {
  if (active) element.dataset.smSceneActive = 'true';
  else delete element.dataset.smSceneActive;
}
export function hasActiveProjectScene(doc = globalThis.document, viewport = globalThis) {
  return Array.from(doc.querySelectorAll(ACTIVE_PROJECT_SCENE_SELECTOR))
    .some(element => isVisibleInViewport(element, viewport));
}
export const CLICK_SPEECH_POLICY = Object.freeze({ chance: 0.20, cooldownMs: 15000 });
export function canOfferClickSpeech({ owner, hidden, activeScene, bubbleVisible, pendingReward,
  now, lastAt, random = Math.random }) {
  return owner === 'patrol' && !hidden && !activeScene && !bubbleVisible && !pendingReward &&
    now - lastAt >= CLICK_SPEECH_POLICY.cooldownMs && random() < CLICK_SPEECH_POLICY.chance;
}
