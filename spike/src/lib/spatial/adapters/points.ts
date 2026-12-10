/** Points adapter (spike version): a seeded procedural height field drawn as THREE.Points. Generated, not measured. */
import * as THREE from 'three';
import type { Viewer } from '../viewer';

export interface Mounted {
  dispose(): void;
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth height from a few sine octaves: deterministic and cheap, enough for a smoke test. */
const height = (x: number, z: number) =>
  0.35 * Math.sin(x * 1.3 + 0.4) * Math.cos(z * 1.1) + 0.15 * Math.sin(x * 3.1 - z * 2.3) + 0.06 * Math.cos(x * 7.0 + z * 5.0);

export function mountPoints(v: Viewer, { count = 60_000, seed = 23, reducedMotion = false } = {}): Mounted {
  const rand = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const low = new THREE.Color('#2b1a4a');
  const high = new THREE.Color('#f3b35a');
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 5;
    const z = (rand() - 0.5) * 5;
    const y = height(x, z);
    pos.set([x, y - 0.4, z], i * 3);
    c.copy(low).lerp(high, THREE.MathUtils.clamp((y + 0.55) / 1.1, 0, 1));
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const material = new THREE.PointsMaterial({ size: 0.022, vertexColors: true, sizeAttenuation: true });
  const points = new THREE.Points(geometry, material);
  points.name = 'points';
  v.root.add(points);

  const stop = reducedMotion
    ? () => {}
    : v.onFrame((_t, dt) => {
        points.rotation.y += dt * 0.12;
        return true; // slow turntable while visible; the scheduler caps it and pauses off-screen
      });
  v.invalidate();
  return {
    dispose() {
      stop();
      v.root.remove(points);
      geometry.dispose();
      material.dispose();
      v.invalidate();
    },
  };
}
