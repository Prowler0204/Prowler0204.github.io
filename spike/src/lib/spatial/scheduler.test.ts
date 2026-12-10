import { describe, expect, it } from 'vitest';
import { createScheduler } from './scheduler';
import { createLossGuard } from './loss-guard';

/** A fake display: frames advance only when we say so, at a chosen refresh rate. */
function fakeDisplay(hz = 144) {
  let id = 0;
  let now = 0;
  const queue = new Map<number, FrameRequestCallback>();
  return {
    raf: (cb: FrameRequestCallback) => {
      queue.set(++id, cb);
      return id;
    },
    caf: (i: number) => void queue.delete(i),
    /** Run one vsync: every callback queued before it fires once. */
    frame() {
      now += 1000 / hz;
      const due = [...queue.values()];
      queue.clear();
      due.forEach((cb) => cb(now));
    },
    get queued() {
      return queue.size;
    },
  };
}

describe('render scheduler', () => {
  it('never renders more than once per frame when frame callbacks invalidate (the 2026-11-28 bug)', () => {
    const d = fakeDisplay(60);
    let renders = 0;
    const s = createScheduler({ render: () => renders++, raf: d.raf, caf: d.caf });
    // The hero's pipeline animation calls invalidate() from inside its frame callback, as the prototype did.
    s.onFrame(() => {
      s.invalidate();
      return true;
    });
    for (let f = 0; f < 120; f++) {
      d.frame();
      expect(d.queued).toBeLessThanOrEqual(1);
    }
    expect(renders).toBe(120); // one per frame, not 2^n
  });

  it('caps continuous animation at maxFps on a 144 Hz display', () => {
    const d = fakeDisplay(144);
    const s = createScheduler({ render: () => {}, raf: d.raf, caf: d.caf, maxFps: 60 });
    s.setContinuous(true);
    for (let f = 0; f < 144; f++) d.frame(); // one second
    expect(s.renders).toBeGreaterThanOrEqual(45);
    expect(s.renders).toBeLessThanOrEqual(61);
  });

  it('draws nothing while idle, off-screen or halted', () => {
    const d = fakeDisplay(60);
    const s = createScheduler({ render: () => {}, raf: d.raf, caf: d.caf });
    s.invalidate();
    d.frame();
    expect(s.renders).toBe(1);
    for (let f = 0; f < 30; f++) d.frame();
    expect(s.renders).toBe(1); // demand-driven: nothing changed, nothing drawn
    s.setContinuous(true);
    s.setVisible(false);
    for (let f = 0; f < 30; f++) d.frame();
    expect(s.renders).toBe(1);
    s.setVisible(true);
    s.halt();
    for (let f = 0; f < 30; f++) d.frame();
    expect(s.renders).toBe(1);
    s.resume();
    d.frame();
    expect(s.renders).toBe(2);
  });
});

describe('context-loss guard', () => {
  const lost = () => new Event('webglcontextlost', { cancelable: true });
  const restored = () => new Event('webglcontextrestored');
  const timers = () => {
    const pending: Array<() => void> = [];
    return { setTimer: (fn: () => void) => pending.push(fn), clearTimer: () => void pending.splice(0), fire: () => pending.splice(0).forEach((f) => f()) };
  };

  it('asks the browser to restore and recovers', () => {
    const c = new EventTarget();
    const events: string[] = [];
    const t = timers();
    const g = createLossGuard(c, { ...t, onLost: () => events.push('lost'), onRestored: () => events.push('restored') });
    const e = lost();
    c.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(g.state).toBe('lost');
    c.dispatchEvent(restored());
    expect(g.state).toBe('ok');
    expect(events).toEqual(['lost', 'restored']);
  });

  it('gives up when the context is not restored in time', () => {
    const c = new EventTarget();
    const t = timers();
    let reason = '';
    const g = createLossGuard(c, { ...t, onGiveUp: (r) => (reason = r) });
    c.dispatchEvent(lost());
    t.fire();
    expect(g.state).toBe('gave-up');
    expect(reason).toBe('timeout');
    c.dispatchEvent(restored()); // a late restore does not resurrect a page that already shows its fallback
    expect(g.state).toBe('gave-up');
  });

  it('gives up after more than maxLosses losses', () => {
    const c = new EventTarget();
    const t = timers();
    let reason = '';
    const g = createLossGuard(c, { ...t, maxLosses: 2, onGiveUp: (r) => (reason = r) });
    for (let i = 0; i < 2; i++) {
      c.dispatchEvent(lost());
      c.dispatchEvent(restored());
    }
    expect(g.state).toBe('ok');
    c.dispatchEvent(lost());
    expect(g.state).toBe('gave-up');
    expect(reason).toBe('repeated');
  });
});
