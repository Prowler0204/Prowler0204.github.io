/**
 * Demand-driven render scheduler (TypeScript port of the prototype viewer's loop).
 *
 * INVARIANT: at most one pending animation frame, ever. Every path that schedules a frame goes through
 * `schedule()`, which checks the pending id. Breaking this (a second rAF while one is pending) doubles the
 * number of ticks every frame, stalls the GPU and ends in a driver reset that loses every WebGL context on
 * the page (measured 2026-11-28: 131,071 renders in 7 s). The unit tests guard it.
 */
export type FrameFn = (timeSeconds: number, dtSeconds: number) => boolean | void;

export interface SchedulerOptions {
  render: () => void;
  raf?: (cb: FrameRequestCallback) => number;
  caf?: (id: number) => void;
  /** Cap for continuous animation; interaction still feels immediate at 60. */
  maxFps?: number;
}

export interface Scheduler {
  /** Ask for one frame (no-op if one is already pending, halted or invisible). */
  invalidate(): void;
  /** Register a per-frame function; return true from it while it is still animating. */
  onFrame(fn: FrameFn): () => void;
  /** Render every frame while visible (e.g. a splat renderer sorting asynchronously). */
  setContinuous(on: boolean): void;
  /** Off-screen or hidden tab: no frames at all. */
  setVisible(on: boolean): void;
  /** Context lost: stop drawing until resume(). */
  halt(): void;
  resume(): void;
  readonly pending: boolean;
  readonly renders: number;
}

export function createScheduler(options: SchedulerOptions): Scheduler {
  const raf = options.raf ?? ((cb: FrameRequestCallback) => requestAnimationFrame(cb));
  const caf = options.caf ?? ((id: number) => cancelAnimationFrame(id));
  const minGap = 1000 / (options.maxFps ?? 60) - 2;
  const fns = new Set<FrameFn>();
  let pending = 0;
  let visible = true;
  let halted = false;
  let continuous = false;
  let lastT = 0;
  let lastDraw = 0;
  let renders = 0;

  const schedule = () => {
    if (!pending && !halted && visible) pending = raf(tick);
  };
  const cancel = () => {
    if (pending) caf(pending);
    pending = 0;
  };

  function tick(now: number) {
    pending = 0;
    if (halted || !visible) return;
    if (lastDraw && now - lastDraw < minGap) {
      schedule(); // frame cap: skip this vsync, keep exactly one frame pending
      return;
    }
    lastDraw = now;
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    let animating = false;
    for (const fn of fns) if (fn(now / 1000, dt)) animating = true; // fns may call invalidate(): schedule() dedupes
    if (halted) return;
    options.render();
    renders++;
    if (animating || continuous) schedule();
    else {
      lastT = 0;
      lastDraw = 0;
    }
  }

  return {
    invalidate: schedule,
    onFrame(fn) {
      fns.add(fn);
      schedule();
      return () => fns.delete(fn);
    },
    setContinuous(on) {
      continuous = on;
      schedule();
    },
    setVisible(on) {
      visible = on;
      if (on) schedule();
      else cancel();
    },
    halt() {
      halted = true;
      cancel();
    },
    resume() {
      halted = false;
      schedule();
    },
    get pending() {
      return pending !== 0;
    },
    get renders() {
      return renders;
    },
  };
}
