/**
 * Splat adapter (spike version): Spark is imported on demand, so its ≈2.9 MB module stays out of the initial
 * and hero chunks. The splats are procedural (a renderer test), not a reconstruction.
 */
import * as THREE from 'three';
import type { Viewer } from '../viewer';
import type { Mounted } from './points';

export async function mountSplats(v: Viewer, { count = 20_000, seed = 17, signal }: { count?: number; seed?: number; signal?: AbortSignal } = {}): Promise<Mounted | null> {
  const { SparkRenderer, SplatMesh } = await import('@sparkjsdev/spark');
  if (signal?.aborted) return null;

  const spark = new SparkRenderer({ renderer: v.renderer, maxStdDev: Math.sqrt(8) });
  v.scene.add(spark);

  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const center = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const color = new THREE.Color();
  const mesh = new SplatMesh({
    constructSplats: (splats) => {
      for (let i = 0; i < count; i++) {
        // a loose spherical canopy of flattened discs over a thin ground disc
        const ground = i < count * 0.3;
        const r = ground ? Math.sqrt(rand()) * 2.2 : 0.9 * Math.cbrt(rand());
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        if (ground) center.set(r * Math.cos(th), -0.9, r * Math.sin(th));
        else center.set(r * Math.sin(ph) * Math.cos(th), 0.35 + r * Math.cos(ph) * 0.8, r * Math.sin(ph) * Math.sin(th));
        const size = ground ? 0.05 : 0.035;
        scale.set(size, size * 0.25, size);
        quat.setFromEuler(euler.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI));
        if (ground) color.setHSL(0.09, 0.25, 0.32 + rand() * 0.12);
        else color.setHSL(0.27 + rand() * 0.08, 0.45, 0.28 + rand() * 0.2);
        splats.pushSplat(center, scale, quat, ground ? 0.9 : 0.75, color);
      }
    },
  });
  mesh.name = 'splats';
  v.root.add(mesh);
  await mesh.initialized;
  if (signal?.aborted) {
    v.root.remove(mesh);
    mesh.dispose();
    v.scene.remove(spark);
    spark.dispose();
    return null;
  }
  v.setContinuous(true); // Spark sorts asynchronously in a worker, so it needs frames while visible
  return {
    dispose() {
      v.setContinuous(false);
      v.root.remove(mesh);
      mesh.dispose();
      v.scene.remove(spark);
      spark.dispose();
      v.invalidate();
    },
  };
}
