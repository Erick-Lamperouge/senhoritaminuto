/** A group owns every callback in one animation or conversation. */
export class TimerGroup {
  constructor(clock = globalThis) {
    this.clock = clock;
    this.ids = new Map();
  }
  set(callback, delay) {
    const token = {};
    const id = this.clock.setTimeout(() => {
      // Timer identifiers may be reused after cancellation.
      if (this.ids.get(id) !== token) return;
      this.ids.delete(id);
      callback();
    }, delay);
    this.ids.set(id, token);
    return id;
  }
  get size() { return this.ids.size; }
  clear(id) {
    if (id == null) return;
    this.clock.clearTimeout(id);
    this.ids.delete(id);
  }
  clearAll() {
    for (const id of this.ids.keys()) this.clock.clearTimeout(id);
    this.ids.clear();
  }
}
