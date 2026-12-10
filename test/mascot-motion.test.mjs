import test from 'node:test';
import assert from 'node:assert/strict';
import { balloonTrajectory } from '../src/scripts/mascot/flight.js';
import { createPortalController } from '../src/scripts/mascot/portals.js';

test('balloon descends continuously, swings both ways and lands in its side lane', () => {
  for (const [minX, maxX, landingTop] of [[14, 86, 728], [202, 278, 728], [1252, 1328, 834]]) {
    const frames = balloonTrajectory({ minX, maxX, launchTop: -170, landingTop });
    const center = (minX + maxX) / 2;
    assert.equal(parseFloat(frames[0].top), -170);
    assert.equal(parseFloat(frames.at(-1).top), landingTop);
    assert.ok(Math.abs(parseFloat(frames.at(-1).left) - center) < 0.001);
    assert.ok(frames.some(frame => parseFloat(frame.left) > center + 20));
    assert.ok(frames.some(frame => parseFloat(frame.left) < center - 20));
    for (let i = 1; i < frames.length; i++) {
      assert.ok(parseFloat(frames[i].top) > parseFloat(frames[i - 1].top));
      assert.ok(frames[i].offset > frames[i - 1].offset);
      assert.ok(parseFloat(frames[i].left) >= minX && parseFloat(frames[i].left) <= maxX);
    }
  }
});

function element() {
  const classes = new Set();
  return {
    style: {},
    classList: {
      add(...names) { names.forEach(name => classes.add(name)); },
      remove(...names) { names.forEach(name => classes.delete(name)); },
      toggle(name, on) { on ? classes.add(name) : classes.delete(name); },
      contains(name) { return classes.has(name); },
    },
  };
}

test('a closing portal keeps its endpoint until invisible, including repeated cleanup', () => {
  const left = element(), right = element(), interaction = element();
  const portals = createPortalController({ left, right, interaction, clamp: value => value });
  left.style.left = '31px'; left.style.top = '782px'; left.style.right = 'auto';
  left.classList.add('anchored', 'is-open');
  portals.closeGlobal(left);
  portals.closeAll();
  assert.equal(left.classList.contains('is-open'), false);
  assert.equal(left.classList.contains('anchored'), true);
  assert.deepEqual(left.style, { left: '31px', top: '782px', right: 'auto' });
});

test('reopening an endpoint resets obsolete coordinates while hidden', () => {
  const left = element(), right = element(), interaction = element();
  let closedWhenPlaced = false;
  left.getBoundingClientRect = () => {
    closedWhenPlaced = left.classList.contains('portal-reset') && !left.classList.contains('is-open');
    return {};
  };
  const portals = createPortalController({ left, right, interaction, clamp: value => value });
  left.style.left = '31px'; left.style.top = '782px';
  left.classList.add('anchored', 'is-open', 'future-color');
  portals.openGlobal(left);
  assert.equal(closedWhenPlaced, true);
  assert.equal(left.style.left, ''); assert.equal(left.style.top, '');
  assert.equal(left.classList.contains('portal-reset'), false);
  assert.equal(left.classList.contains('future-color'), false);
  assert.equal(left.classList.contains('is-open'), true);
});
