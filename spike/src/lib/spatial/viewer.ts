/**
 * Renderer lifecycle for one canvas (ARCHITECTURE.md §4): one persistent WebGLRenderer, demand-driven frames,
 * pause when off-screen or hidden, DPR cap, context-loss recovery with a give-up path to the static fallback.
 */
import * as THREE from 'three';
import { createScheduler, type FrameFn } from './scheduler';
import { createLossGuard, type LossState } from './loss-guard';

export interface ViewerOptions {
  /** WebGL unavailable, or the context could not be kept: show the poster / message. */
  onFail?: (reason: 'no-webgl' | 'timeout' | 'repeated') => void;
  /** Context restored: re-mount anything three.js does not re-upload by itself (e.g. Spark). */
  onRestore?: () => void;
  maxFps?: number;
  dprCap?: number;
}

export interface ViewerReport {
  renders: number;
  pending: boolean;
  state: LossState;
  losses: number;
  restores: number;
  calls: number;
  geometries: number;
  textures: number;
  programs: number;
}

export interface Viewer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  /** Scene content goes here so clear() never touches lights or helpers on `scene`. */
  readonly root: THREE.Group;
  invalidate(): void;
  onFrame(fn: FrameFn): () => void;
  setContinuous(on: boolean): void;
  /** Remove and dispose everything under root. */
  clear(): void;
  report(): ViewerReport;
  dispose(): void;
}

const live = new Set<Viewer>();
/** Every live viewer, for the `?qa=1` harness. */
export const liveViewers = (): Viewer[] => [...live];

export function createViewer(host: HTMLElement, o: ViewerOptions = {}): Viewer | null {
  let renderer: THREE.WebGLRenderer;
  try {
    // three throws when no WebGL2 context can be created. No separate probe canvas: a probe would need
    // loseContext() to release it, and forced losses count towards Chrome blocking WebGL for the page.
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  } catch {
    o.onFail?.('no-webgl');
    return null;
  }
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 200);
  camera.position.set(0, 0.8, 6);
  camera.lookAt(0, 0, 0);
  const root = new THREE.Group();
  scene.add(root);

  const scheduler = createScheduler({ render: () => renderer.render(scene, camera), maxFps: o.maxFps });
  // three's async readback polls a fence and calls reject() with no reason when the context is lost
  // (probeAsync, three/src/utils.js); Spark's sort readback leaves that promise unhandled. Swallow exactly
  // that case (reason undefined, during or just after a loss) so real errors stay visible.
  let lostAt = -Infinity;
  const onUnhandled = (e: PromiseRejectionEvent) => {
    if (e.reason === undefined && (guard.state !== 'ok' || performance.now() - lostAt < 2000)) e.preventDefault();
  };
  addEventListener('unhandledrejection', onUnhandled);
  const guard = createLossGuard(canvas, {
    onLost: () => {
      lostAt = performance.now();
      scheduler.halt();
    },
    onRestored: () => {
      scheduler.resume();
      o.onRestore?.();
    },
    onGiveUp: (reason) => {
      scheduler.halt();
      o.onFail?.(reason);
    },
  });

  const dprCap = o.dprCap ?? (matchMedia('(pointer: coarse)').matches ? 1.5 : 2);
  const resize = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    scheduler.invalidate();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let inView = true;
  const syncVisible = () => scheduler.setVisible(inView && !document.hidden);
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    syncVisible();
  });
  io.observe(host);
  document.addEventListener('visibilitychange', syncVisible);

  const disposeObject = (obj: THREE.Object3D) => {
    obj.traverse((n) => {
      const m = n as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mat) => mat.dispose());
    });
  };

  const viewer: Viewer = {
    renderer,
    scene,
    camera,
    root,
    invalidate: scheduler.invalidate,
    onFrame: scheduler.onFrame,
    setContinuous: scheduler.setContinuous,
    clear() {
      for (const child of [...root.children]) {
        root.remove(child);
        disposeObject(child);
      }
      scheduler.invalidate();
    },
    report() {
      const info = renderer.info;
      return {
        renders: scheduler.renders,
        pending: scheduler.pending,
        state: guard.state,
        losses: guard.losses,
        restores: guard.restores,
        calls: info.render.calls,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        programs: info.programs?.length ?? 0,
      };
    },
    dispose() {
      live.delete(viewer);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', syncVisible);
      removeEventListener('unhandledrejection', onUnhandled);
      scheduler.halt();
      guard.dispose();
      viewer.clear();
      renderer.dispose(); // never forceContextLoss(): repeated forced losses make Chrome block WebGL for the page
      canvas.remove();
    },
  };
  live.add(viewer);
  return viewer;
}
