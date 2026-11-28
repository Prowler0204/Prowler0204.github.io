/*
 * Minimal point-cloud viewer lifecycle shared by the design explorations (prototype code).
 * Classic script; three.js is passed in by the caller's module script.
 *
 * Handles: DPR cap, resize, pause when off-screen or tab hidden, reduced motion (render on demand),
 * drag-to-rotate that leaves vertical page scrolling alone, optional click-to-activate orbit controls,
 * keyboard rotation, WebGL context loss and full GPU disposal.
 *
 * Scheduler invariant: at most ONE pending requestAnimationFrame per viewer. Breaking it (scheduling a second rAF
 * while one is pending) doubles the renders every frame and ends in a GPU watchdog reset that loses every context
 * on the page; this happened on 2026-11-28 (see DEVELOPMENT_LOG.md). Context loss: preventDefault, pause,
 * restore via three.js + onRestore; no restore in restoreTimeout or more than maxLosses → onFail (static fallback).
 */
(function (global) {
  'use strict';

  const prefersReducedMotion = () => global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // sRGB hex → [r, g, b] in 0..1 with no colour-management conversion (our shaders output raw sRGB).
  const hex = (h) => {
    const n = parseInt(h.replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };

  const VERT = /* glsl */ `
    attribute float cls;
    attribute float val;
    attribute float az;
    attribute vec3 alt;
    attribute vec3 rgb;
    uniform float uSize, uPR, uViewScale, uMix, uScan, uScanOn;
    uniform int uMode;
    uniform vec3 uPal[4];
    uniform vec3 uRamp[9];
    uniform vec3 uInk;
    varying vec3 vColor;
    varying float vVal, vGlow, vDepth;

    vec3 ramp(float t) {
      t = clamp(t, 0.0, 1.0) * 8.0;
      vec3 c = uRamp[0];
      for (int i = 0; i < 8; i++) c = mix(c, uRamp[i + 1], clamp(t - float(i), 0.0, 1.0));
      return c;
    }
    vec3 pal(float k) {
      vec3 c = uPal[0];
      for (int i = 1; i < 4; i++) if (abs(k - float(i)) < 0.5) c = uPal[i];
      return c;
    }
    void main() {
      vec3 p = mix(alt, position, uMix);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float hidden = 0.0;
      vGlow = 0.0;
      if (uScanOn > 0.5) {
        float behind = uScan - az;          // radians the sweep has passed this point by
        hidden = step(behind, 0.0);
        vGlow = (1.0 - smoothstep(0.0, 0.3, behind)) * (1.0 - hidden);
      }
      if (uMode == 0) vColor = pal(cls);
      else if (uMode == 1) vColor = ramp(val);
      else if (uMode == 2) vColor = rgb;
      else vColor = uInk;
      vVal = val;
      vDepth = -mv.z;
      float size = max(1.0, uSize * uPR * uViewScale / max(-mv.z, 0.001));
      gl_PointSize = hidden > 0.5 ? 0.0 : size * (1.0 + vGlow * 0.9);
    }
  `;

  const FRAG = /* glsl */ `
    uniform vec3 uBg, uGlowCol, uContourCol;
    uniform vec2 uFog;
    uniform float uContours;
    varying vec3 vColor;
    varying float vVal, vGlow, vDepth;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      if (dot(c, c) > 0.25) discard;
      vec3 col = vColor;
      if (uContours > 0.0) {
        float k = abs(fract(vVal * uContours + 0.5) - 0.5);
        col = mix(col, uContourCol, (1.0 - smoothstep(0.0, 0.07, k)) * 0.92);
      }
      col = mix(col, uGlowCol, vGlow);
      col = mix(col, uBg, smoothstep(uFog.x, uFog.y, vDepth) * 0.85);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function create(THREE, host, options) {
    const o = Object.assign(
      {
        fov: 32,
        dprMax: 2,
        autoRotate: 0.1, // radians per second while idle
        mode: 'drag', // 'drag' | 'orbit' | 'none'
        OrbitControls: null,
        target: [0, 0, 0],
        distance: 6,
        pitch: 0.25,
        minPitch: -0.2,
        maxPitch: 0.9,
        label: '3D figure',
        onRotate: null, // (dx, dy) in px: redirect drag/keys to rotate objects instead of the camera
        onFail: null, // (state) 3D gave up: show a static fallback
        onRestore: null, // context came back: re-apply anything not held by three.js (e.g. Spark state)
        maxFps: 60, // cap continuous animation; interaction still feels immediate
        maxLosses: 2, // more losses than this on one canvas: stop trying
        restoreTimeout: 4000, // ms to wait for the browser to restore a lost context
      },
      options
    );
    const still = prefersReducedMotion();
    let spin = o.autoRotate; // radians per second while idle (0 = off)
    let paused = false; // pauses scene animation (sweeps, intros) and auto-rotation
    let continuous = false; // render every frame while visible (e.g. a splat renderer sorting asynchronously)

    let renderer;
    try {
      // 'default' rather than 'high-performance': on dual-GPU laptops it avoids waking the discrete GPU
      // (and a GPU switch can itself lose the context); point clouds of this size do not need it.
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'default' });
    } catch (err) {
      host.dataset.state = 'no-webgl';
      if (o.onFail) o.onFail('no-webgl');
      return null;
    }
    const mobile = global.matchMedia('(max-width: 720px)').matches;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, mobile ? 1.5 : o.dprMax));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.touchAction = 'pan-y';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(o.fov, 1, 0.01, 400);
    const root = new THREE.Group();
    scene.add(root);

    const shared = {
      uPR: { value: renderer.getPixelRatio() },
      uViewScale: { value: 400 },
    };

    // Camera rig: yaw/pitch around a target (drag mode) or OrbitControls (orbit mode).
    const target = new THREE.Vector3(...o.target);
    const view = { yaw: 0.6, pitch: o.pitch, yawT: 0.6, pitchT: o.pitch, dist: o.distance };
    const placeCamera = () => {
      const cp = Math.cos(view.pitch);
      camera.position.set(
        target.x + view.dist * cp * Math.sin(view.yaw),
        target.y + view.dist * Math.sin(view.pitch),
        target.z + view.dist * cp * Math.cos(view.yaw)
      );
      camera.lookAt(target);
    };
    placeCamera();

    let controls = null;
    if (o.mode === 'orbit' && o.OrbitControls) {
      controls = new o.OrbitControls(camera, canvas);
      controls.target.copy(target);
      controls.enableDamping = true;
      controls.enabled = false; // inert until the visitor activates the viewer
      controls.addEventListener('change', () => invalidate());
    }

    let raf = 0, visible = false, idle = 0, lastT = 0, lastDraw = 0, active = false, lost = false;
    const stats = { frames: 0, losses: 0, restores: 0 };
    const frameFns = [];
    // Demand-driven rendering: a frame is drawn only when something changed or is animating.
    const invalidate = () => {
      if (!raf && !lost) raf = requestAnimationFrame(tick);
    };

    function tick(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      // Frame cap: on 120/144 Hz screens an idle auto-rotating preview would otherwise draw 2–2.5× more than needed.
      if (lastDraw && now - lastDraw < 1000 / o.maxFps - 2) { raf = requestAnimationFrame(tick); return; }
      lastDraw = now;
      const t = now / 1000;
      const dt = Math.min(0.05, lastT && t - lastT < 1 ? t - lastT : 0.016);
      lastT = t;
      idle += dt;
      let animating = false;
      if (!paused) for (const fn of frameFns) if (fn(t, dt, still)) animating = true;
      const spinning = !still && !paused && spin > 0;
      if (!controls) {
        if (spinning && idle > 2.5) { view.yawT += spin * dt; animating = true; }
        const ease = still ? 1 : Math.min(1, dt * 6); // reduced motion: jump, never glide
        view.yaw += (view.yawT - view.yaw) * ease;
        view.pitch += (view.pitchT - view.pitch) * ease;
        placeCamera();
        if (Math.abs(view.yawT - view.yaw) > 1e-4 || Math.abs(view.pitchT - view.pitch) > 1e-4) animating = true;
      } else if (controls.enabled) {
        controls.autoRotate = spinning;
        controls.autoRotateSpeed = spin * 9.5;
        if (controls.update() || spinning) animating = true;
      } else if (spinning) {
        root.rotation.y += spin * 0.5 * dt;
        animating = true;
      }
      if (lost) return;
      renderer.render(scene, camera);
      stats.frames++;
      // A frame callback may already have scheduled the next tick (via invalidate). Never schedule a second one:
      // an orphaned extra rAF doubles the tick count every frame (2^n renders per frame), which stalls the GPU
      // until the driver's watchdog resets the device and every WebGL context on the page is lost.
      if (animating || continuous) { if (!raf) raf = requestAnimationFrame(tick); }
      else { lastT = 0; lastDraw = 0; }
    }
    const start = () => {
      if (!raf && !lost) raf = requestAnimationFrame(tick);
    };

    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      shared.uViewScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(o.fov / 2)));
      invalidate();
      start();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    }, { rootMargin: '100px' });
    io.observe(host);
    const onVis = () => !document.hidden && visible && start();
    document.addEventListener('visibilitychange', onVis);

    // Drag to rotate. touch-action: pan-y keeps vertical swipes scrolling the page.
    let drag = null;
    const onDown = (e) => {
      if (controls) return;
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      host.dataset.dragging = 'true';
    };
    const onMove = (e) => {
      if (!drag) return;
      if (o.onRotate) o.onRotate(e.clientX - drag.x, e.clientY - drag.y);
      else {
        view.yawT -= (e.clientX - drag.x) * 0.008;
        view.pitchT = Math.max(o.minPitch, Math.min(o.maxPitch, view.pitchT + (e.clientY - drag.y) * 0.005));
      }
      drag = { x: e.clientX, y: e.clientY };
      idle = 0;
      invalidate();
      start();
    };
    const onUp = () => {
      drag = null;
      delete host.dataset.dragging;
    };
    if (o.mode === 'drag') {
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onUp);
      canvas.addEventListener('pointercancel', onUp);
    }

    // Keyboard rotation on the focusable host.
    host.tabIndex = 0;
    host.setAttribute('aria-label', o.label);
    const onKey = (e) => {
      const step = 0.18;
      let used = true;
      if (o.onRotate && e.key.startsWith('Arrow')) {
        const d = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, -22], ArrowDown: [0, 22] }[e.key];
        if (d) o.onRotate(d[0], d[1]); else used = false;
      } else if (e.key === 'ArrowLeft') view.yawT += step, root.rotation.y += controls ? step : 0;
      else if (e.key === 'ArrowRight') view.yawT -= step, root.rotation.y -= controls ? step : 0;
      else if (e.key === 'ArrowUp') view.pitchT = Math.min(o.maxPitch, view.pitchT + step * 0.5);
      else if (e.key === 'ArrowDown') view.pitchT = Math.max(o.minPitch, view.pitchT - step * 0.5);
      else used = false;
      if (used) {
        e.preventDefault();
        idle = 0;
        invalidate();
        start();
      }
    };
    host.addEventListener('keydown', onKey);

    // Orbit mode: inert until activated, so the wheel and touch keep scrolling the page.
    const setActive = (on) => {
      if (!controls) return;
      active = on;
      controls.enabled = on;
      canvas.style.touchAction = on ? 'none' : 'pan-y';
      host.dataset.active = on ? 'true' : 'false';
      invalidate();
      start();
    };
    const onDocDown = (e) => active && !host.contains(e.target) && !e.target.closest('[data-viewer-keepalive]') && setActive(false);
    const onEsc = (e) => e.key === 'Escape' && active && setActive(false);
    document.addEventListener('pointerdown', onDocDown);
    document.addEventListener('keydown', onEsc);

    // Context loss: stop drawing, ask the browser to restore (preventDefault), and let three.js rebuild its GPU
    // state on restore (it re-uploads buffers and recompiles programs). If the context does not come back within
    // a few seconds, or is lost repeatedly, give up on 3D for this page and show the static fallback, so the
    // browser does not escalate to blocking WebGL for the whole page.
    let giveUpTimer = 0;
    const fail = (state) => {
      host.dataset.state = state;
      if (o.onFail) o.onFail(state);
    };
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      lost = true;
      stats.losses++;
      cancelAnimationFrame(raf);
      raf = 0;
      host.dataset.state = 'context-lost';
      clearTimeout(giveUpTimer);
      if (stats.losses > o.maxLosses) fail('gave-up');
      else giveUpTimer = setTimeout(() => lost && fail('gave-up'), o.restoreTimeout);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(giveUpTimer);
      if (host.dataset.state === 'gave-up') return;
      lost = false;
      stats.restores++;
      delete host.dataset.state;
      if (o.onRestore) o.onRestore();
      invalidate();
      start();
    });

    function material(uniforms) {
      return new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: Object.assign(
          {
            uSize: { value: 0.02 },
            uMix: { value: 1 },
            uScan: { value: 10 },
            uScanOn: { value: 0 },
            uMode: { value: 0 },
            uPal: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0.5, 0.5, 0.5)) },
            uRamp: { value: Array.from({ length: 9 }, (_, i) => new THREE.Vector3(i / 8, i / 8, i / 8)) },
            uInk: { value: new THREE.Vector3(0, 0, 0) },
            uBg: { value: new THREE.Vector3(1, 1, 1) },
            uGlowCol: { value: new THREE.Vector3(1, 0.6, 0.2) },
            uContourCol: { value: new THREE.Vector3(0, 0, 0) },
            uFog: { value: new THREE.Vector2(100, 200) },
            uContours: { value: 0 },
          },
          shared,
          uniforms || {}
        ),
      });
    }
    const setVec = (u, h) => u.value.set(...hex(h));
    const setRamp = (mat, stops) => stops.forEach((h, i) => mat.uniforms.uRamp.value[i].set(...hex(h)));
    const setPal = (mat, list) => list.forEach((h, i) => mat.uniforms.uPal.value[i].set(...hex(h)));

    function points(data, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
      if (data.cls) g.setAttribute('cls', new THREE.BufferAttribute(data.cls, 1));
      if (data.val) g.setAttribute('val', new THREE.BufferAttribute(data.val, 1));
      if (data.az) g.setAttribute('az', new THREE.BufferAttribute(data.az, 1));
      if (data.alt) g.setAttribute('alt', new THREE.BufferAttribute(data.alt, 3));
      if (data.rgb) g.setAttribute('rgb', new THREE.BufferAttribute(data.rgb, 3));
      g.computeBoundingSphere();
      const p = new THREE.Points(g, mat);
      p.frustumCulled = false;
      root.add(p);
      invalidate();
      return p;
    }

    function resetView() {
      view.yawT = 0.6;
      view.pitchT = o.pitch;
      root.rotation.set(0, 0, 0);
      if (controls) {
        camera.position.set(target.x + o.distance * 0.55, target.y + o.distance * 0.45, target.z + o.distance * 0.7);
        controls.target.copy(target);
        controls.update();
      }
      invalidate();
      start();
    }
    if (controls) resetView();

    // Free everything a scene put in the root (GPU buffers, programs) but keep the renderer and its context.
    // Reusing one context across scene switches avoids Chrome blocking WebGL after repeated context losses.
    function clearScene() {
      frameFns.length = 0;
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) [].concat(obj.material).forEach((m) => m.dispose());
      });
      root.clear();
      paused = false;
      continuous = false;
      spin = o.autoRotate;
      if (controls) setActive(false);
      invalidate();
    }

    // Re-frame the camera for a new scene without recreating anything.
    function configure(opts) {
      if (opts.distance) o.distance = opts.distance;
      if (opts.target) target.set(...opts.target);
      if (opts.autoRotate !== undefined) { o.autoRotate = opts.autoRotate; spin = opts.autoRotate; }
      resetView();
    }

    function dispose() {
      cancelAnimationFrame(raf);
      clearTimeout(giveUpTimer);
      registry.delete(api);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('pointerdown', onDocDown);
      document.removeEventListener('keydown', onEsc);
      host.removeEventListener('keydown', onKey);
      if (controls) controls.dispose();
      clearScene();
      renderer.dispose(); // no forceContextLoss(): repeated forced losses make Chrome block WebGL for the page
      canvas.remove();
    }

    const api = {
      name: o.label.split(':')[0],
      report: () => ({ visible, lost, state: host.dataset.state || 'ok', ...stats, ...renderer.info.memory, calls: renderer.info.render.calls, programs: renderer.info.programs ? renderer.info.programs.length : 0 }),
      THREE, scene, camera, root, renderer, canvas, controls, still, view, target,
      material, points, setVec, setRamp, setPal, hex,
      onFrame: (fn) => { frameFns.push(fn); invalidate(); },
      invalidate: () => { invalidate(); start(); },
      setAutoRotate: (on) => { spin = on ? o.autoRotate || 0.08 : 0; idle = 3; invalidate(); },
      setPaused: (on) => { paused = on; invalidate(); },
      setContinuous: (on) => { continuous = on; invalidate(); },
      isPaused: () => paused,
      isSpinning: () => spin > 0,
      setActive, resetView, dispose, clearScene, configure,
      isActive: () => active,
    };
    registry.add(api);
    return api;
  }

  // Live viewers, for QA (?qa=1 exposes window.__qa.report()) and for checking how many contexts exist.
  const registry = new Set();
  if (/[?&]qa=1/.test(global.location.search)) {
    global.__qa = { report: () => [...registry].map((v) => Object.assign({ name: v.name }, v.report())) };
  }

  global.ProtoViewer = { create, hex, prefersReducedMotion, live: () => registry.size };
})(window);
