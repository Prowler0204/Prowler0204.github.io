/**
 * The spike's "playground": one viewer, scenes swapped inside one context, re-mounted after a context restore.
 * Loaded by a dynamic import, so three.js is not part of the initial JS.
 */
import { createViewer, liveViewers, type Viewer } from './viewer';
import { mountPoints, type Mounted } from './adapters/points';
import { mountSplats } from './adapters/splats';

export type SceneId = 'points' | 'splats';

export interface StageUi {
  host: HTMLElement;
  status: (text: string) => void;
  fail: (text: string) => void;
}

export function startStage(ui: StageUi) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current: SceneId = 'points';
  let mounted: Mounted | null = null;
  let abort: AbortController | null = null;
  let ready = false;

  const viewer: Viewer | null = createViewer(ui.host, {
    onFail: (reason) => {
      ready = false;
      ui.fail(
        reason === 'no-webgl'
          ? 'This browser could not start WebGL, so the static image stays.'
          : 'The graphics context was lost and did not come back, so the static image stays. Reloading the page may help.',
      );
    },
    onRestore: () => void show(current), // Spark keeps GPU state three.js does not re-upload: re-mount the scene
  });
  if (!viewer) return null;

  async function show(id: SceneId) {
    if (!viewer) return;
    current = id;
    ready = false;
    abort?.abort();
    abort = new AbortController();
    const signal = abort.signal;
    mounted?.dispose();
    mounted = null;
    viewer.clear();
    if (id === 'points') {
      mounted = mountPoints(viewer, { reducedMotion });
      ui.status('Procedural points: 60,000 samples of a generated height field.');
    } else {
      ui.status('Loading the splat renderer (about 2.9 MB, once)…');
      try {
        const m = await mountSplats(viewer, { signal });
        if (!m) return; // superseded by another switch
        mounted = m;
        ui.status('Procedural Gaussian splats: 20,000 generated discs drawn by Spark. A renderer test, not a reconstruction.');
      } catch (err) {
        console.error(err);
        ui.status('The splat renderer could not load. The points scene still works.');
        return;
      }
    }
    ready = true;
    viewer.invalidate();
  }

  void show('points');

  if (new URLSearchParams(location.search).has('qa')) {
    (window as unknown as { __qa: unknown }).__qa = {
      report: () => liveViewers().map((v) => v.report()),
      show,
      get scene() {
        return current;
      },
      get ready() {
        return ready;
      },
      sceneObjects: () => viewer.root.children.map((c) => c.name),
      /** Fraction of canvas pixels drawn (alpha > 0), read back right after a render. Proves pixels, not just objects. */
      coverage() {
        if (viewer.report().state !== 'ok') return 0;
        viewer.renderer.render(viewer.scene, viewer.camera);
        const w = 160;
        const h = 100;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(viewer.renderer.domElement, 0, 0, w, h); // same task as the render, so the buffer is intact
        const d = ctx.getImageData(0, 0, w, h).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++;
        return n / (w * h);
      },
    };
  }
  return { show };
}
