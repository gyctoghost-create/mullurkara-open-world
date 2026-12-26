export class EventBus {
  constructor() { this._l = new Map(); }
  on(ev, fn) { if (!this._l.has(ev)) this._l.set(ev, new Set()); this._l.get(ev).add(fn); return () => this.off(ev, fn); }
  off(ev, fn) { this._l.get(ev)?.delete(fn); }
  emit(ev, payload) { const s = this._l.get(ev); if (!s) return; for (const fn of s) { try { fn(payload); } catch (e) { console.error(ev, e); } } }
}