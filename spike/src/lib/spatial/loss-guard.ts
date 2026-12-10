/**
 * WebGL context-loss protocol (ARCHITECTURE.md §4):
 * lost → preventDefault (ask the browser to restore) and halt drawing;
 * restored → resume (three.js re-uploads its own GPU state; onRestored re-mounts anything it does not, e.g. Spark);
 * no restore within `restoreTimeout`, or more than `maxLosses` losses → give up and show the static fallback,
 * so the browser never escalates to blocking WebGL for the whole page.
 */
export type LossState = 'ok' | 'lost' | 'gave-up';

export interface LossGuardOptions {
  maxLosses?: number;
  restoreTimeout?: number;
  onLost?: () => void;
  onRestored?: () => void;
  onGiveUp?: (reason: 'timeout' | 'repeated') => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface LossGuard {
  readonly state: LossState;
  readonly losses: number;
  readonly restores: number;
  dispose(): void;
}

export function createLossGuard(canvas: EventTarget, o: LossGuardOptions = {}): LossGuard {
  const maxLosses = o.maxLosses ?? 2;
  const restoreTimeout = o.restoreTimeout ?? 4000;
  const setTimer = o.setTimer ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const clearTimer = o.clearTimer ?? ((h: unknown) => clearTimeout(h as ReturnType<typeof setTimeout>));
  let state: LossState = 'ok';
  let losses = 0;
  let restores = 0;
  let timer: unknown = null;

  const giveUp = (reason: 'timeout' | 'repeated') => {
    if (state === 'gave-up') return;
    state = 'gave-up';
    o.onGiveUp?.(reason);
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    if (state === 'gave-up') return;
    losses++;
    state = 'lost';
    o.onLost?.();
    if (timer !== null) clearTimer(timer);
    timer = null;
    if (losses > maxLosses) giveUp('repeated');
    else timer = setTimer(() => state === 'lost' && giveUp('timeout'), restoreTimeout);
  };
  const onRestored = () => {
    if (timer !== null) clearTimer(timer);
    timer = null;
    if (state === 'gave-up') return;
    state = 'ok';
    restores++;
    o.onRestored?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    get state() {
      return state;
    },
    get losses() {
      return losses;
    },
    get restores() {
      return restores;
    },
    dispose() {
      if (timer !== null) clearTimer(timer);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    },
  };
}
