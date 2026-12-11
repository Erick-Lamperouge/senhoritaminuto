import { MASCOT_TIMING, readingDuration } from './timing.js';

// Registration is declarative: the central traveler need not know mascot names.
export const PROJECT_MASCOT_SELECTOR = '[data-sm-project-mascot]';

export function isVisibleInViewport(element, viewport = globalThis) {
  if (!element || element.isConnected === false || viewport.document?.hidden ||
      typeof element.getBoundingClientRect !== 'function') return false;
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
