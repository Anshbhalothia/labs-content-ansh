/* Atoms & Materials Lab — shared engine
   One WebGL renderer is shared by all tabs. Each tab owns its own scene,
   camera and controls; only the active tab is simulated and rendered. */
(function () {
  'use strict';

  const Lab = (window.Lab = {});

  // Colour management: treat hex colours as sRGB (as designers specify them) and convert to
  // linear space for lighting. Three.js r128 does not do this automatically.
  const _setHex = THREE.Color.prototype.setHex;
  THREE.Color.prototype.setHex = function (hex) { _setHex.call(this, hex); return this.convertSRGBToLinear(); };
  Lab.reducedMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  Lab.tabs = {};
  Lab.order = [];
  Lab.active = null;
  Lab.time = 0;

  /* ---------- small utilities ---------- */
  Lab.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  Lab.lerp = (a, b, t) => a + (b - a) * t;
  Lab.smooth = (t) => { t = Lab.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  Lab.$ = (id) => document.getElementById(id);

  // scientific formatting, e.g. 8.49 × 10²²
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  Lab.sup = (n) => String(n).split('').map((c) => SUP[c]).join('');
  Lab.sci = function (x, digits = 3) {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e < 4) return Number(x.toPrecision(digits)).toString();
    const m = x / Math.pow(10, e);
    return m.toFixed(digits - 1) + ' × 10' + String(e).split('').map((c) => SUP[c]).join('');
  };
  // length with sensible unit
  Lab.len = function (m) {
    const u = [[1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm']];
    for (const [s, n] of u) if (m >= s * 0.999) return +(m / s).toPrecision(3) + ' ' + n;
    return +(m / 1e-12).toPrecision(3) + ' pm';
  };

  /* ---------- renderer ---------- */
  Lab.init = function () {
    Lab.viewport = null;
    const r = (Lab.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    r.domElement.className = 'gl';
    r.domElement.setAttribute('aria-label', '3D visualization. Drag to rotate, scroll or pinch to zoom.');
    r.domElement.setAttribute('role', 'img');

    const lr = (Lab.labelRenderer = new THREE.CSS2DRenderer());
    lr.domElement.className = 'labels-layer';

    // overlay chips shared by all tabs (moved into the active tab's view)
    Lab.hud = { status: document.createElement('div'), note: document.createElement('div') };
    Lab.hud.status.className = 'lab-status';
    Lab.hud.status.setAttribute('role', 'status');
    Lab.hud.status.setAttribute('aria-live', 'polite');
    Lab.hud.note.className = 'lab-note';

    // Dark photo-studio environment: soft-box reflections without washing out colours
    const pmrem = new THREE.PMREMGenerator(r);
    const room = makeStudio();
    Lab.envMap = pmrem.fromScene(room, 0.03).texture;
    pmrem.dispose();
    room.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });

    Lab.glowTex = makeGlowTexture();

    const ro = new ResizeObserver(() => Lab.resize());
    document.querySelectorAll('.v3d').forEach((el) => ro.observe(el));

    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      Lab.renderFrame(dt);
    }
    requestAnimationFrame(frame);
  };

  Lab.renderFrame = function (dt) {
    const tab = Lab.active;
    if (!tab || !tab.stage) return;
    const simDt = tab.state.running ? dt : 0;
    Lab.time += simDt;
    if (Lab._camTween) Lab._camTween(dt);
    tab.update(simDt, dt);
    tab.stage.controls.update();
    Lab.renderer.setViewport(0, 0, Lab.w, Lab.h);
    Lab.renderer.setScissorTest(false);
    Lab.renderer.render(tab.stage.scene, tab.stage.camera);
    Lab.labelRenderer.render(tab.stage.scene, tab.stage.camera);
    if (tab.afterRender) tab.afterRender(Lab.renderer);
    // refresh the status chip a few times per second (cheap, avoids per-frame DOM writes)
    Lab._uiT = (Lab._uiT || 0) + dt;
    if (Lab._uiT > 0.4) { Lab._uiT = 0; Lab.ui.sync(); }
  };

  // Advance the active simulation by `sec` seconds without drawing (used by automated tests)
  Lab.advance = function (sec, step = 0.05) {
    const t = Lab.active;
    for (let n = Math.ceil(sec / step); n > 0; n--) {
      const d = t.state.running ? step : 0;
      Lab.time += d;
      t.update(d, step);
    }
  };

  // Put the shared canvas, label layer and chips into a tab's 3D box
  Lab.mount = function (container) {
    const ph = container.querySelector('canvas:not(.gl)');
    if (ph) { ph.hidden = true; Lab.renderer.domElement.setAttribute('aria-label', ph.getAttribute('aria-label') + '. Drag to rotate, scroll or pinch to zoom.'); }
    container.appendChild(Lab.renderer.domElement);
    container.appendChild(Lab.labelRenderer.domElement);
    container.appendChild(Lab.hud.status);
    container.appendChild(Lab.hud.note);
    Lab.viewport = container;
    Lab.resize();
  };

  Lab.resize = function () {
    const vp = Lab.viewport;
    if (!vp) return;
    const w = Math.max(1, vp.clientWidth), h = Math.max(1, vp.clientHeight);
    Lab.w = w; Lab.h = h;
    Lab.renderer.setSize(w, h, false);
    Lab.renderer.domElement.style.width = w + 'px';
    Lab.renderer.domElement.style.height = h + 'px';
    Lab.labelRenderer.setSize(w, h);
    for (const id of Lab.order) {
      const t = Lab.tabs[id];
      if (t.stage) { t.stage.camera.aspect = w / h; fitCamera(t.stage); t.stage.camera.updateProjectionMatrix(); }
      if (t.onResize) t.onResize(w, h);
    }
  };

  // On narrow portrait screens, widen the field of view so the whole experiment stays in frame
  function fitCamera(stage) {
    // keep the horizontal field of view designed for a 1.4:1 viewport on narrower screens
    const a = stage.camera.aspect, base = stage.baseFov, design = 1.2;
    if (a < design) {
      const t = Math.tan((base * Math.PI) / 360) * design;
      stage.camera.fov = Math.min(80, (2 * Math.atan(t / a) * 180) / Math.PI);
    } else stage.camera.fov = base;
  }

  /* ---------- stage (scene + camera + controls + lights) ---------- */
  Lab.makeStage = function (opt) {
    opt = Object.assign({ fov: 40, pos: [0, 6, 14], target: [0, 1, 0], minD: 4, maxD: 30, bench: true, benchSize: [16, 8], benchY: 0, pan: true }, opt);
    const scene = new THREE.Scene();
    scene.environment = Lab.envMap;
    const camera = new THREE.PerspectiveCamera(opt.fov, Lab.w / Lab.h, 0.1, 200);
    camera.position.set(...opt.pos);
    const controls = new THREE.OrbitControls(camera, Lab.renderer.domElement);
    controls.target.set(...opt.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = opt.minD;
    controls.maxDistance = opt.maxD;
    controls.maxPolarAngle = opt.maxPolar || Math.PI * 0.49;
    controls.enablePan = opt.pan;
    controls.screenSpacePanning = true;
    controls.zoomSpeed = 0.8;
    controls.enabled = false;
    controls.addEventListener('start', () => Lab.viewport.classList.add('grabbing'));
    controls.addEventListener('end', () => Lab.viewport.classList.remove('grabbing'));
    controls.update();

    // Lighting: soft environment + key light with soft shadows + cool rim light
    scene.add(new THREE.HemisphereLight(0xbfd6ff, 0x1a1410, 0.35));
    const key = new THREE.DirectionalLight(0xfff3e2, 2.2);
    key.position.set(6, 12, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const s = Math.max(opt.benchSize[0], opt.benchSize[1]) * 0.6;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 40 });
    key.shadow.radius = 4;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7fb4ff, 0.9);
    rim.position.set(-8, 6, -10);
    scene.add(rim);

    if (opt.bench) Lab.addBench(scene, opt.benchSize[0], opt.benchSize[1], opt.benchY);

    const stage = { scene, camera, controls, key, home: { pos: new THREE.Vector3(...opt.pos), target: new THREE.Vector3(...opt.target) }, baseFov: opt.fov };
    fitCamera(stage);
    camera.updateProjectionMatrix();
    return stage;
  };

  Lab.addBench = function (scene, w, d, y = 0) {
    const g = new THREE.Group();
    const topMat = new THREE.MeshPhysicalMaterial({ color: 0x2a2f38, roughness: 0.62, metalness: 0.0, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.7 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), topMat);
    top.position.y = y - 0.15;
    top.receiveShadow = true;
    g.add(top);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x0d0f14, roughness: 0.8 });
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 1.2, d - 0.4), sideMat);
    skirt.position.y = y - 0.9;
    g.add(skirt);
    // subtle illuminated front edge
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0.55 });
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, 0.025), edgeMat);
    edge.position.set(0, y - 0.02, d / 2 + 0.005);
    g.add(edge);
    scene.add(g);
    return g;
  };

  /* ---------- materials & shared geometry ---------- */
  Lab.geo = {};
  Lab.geo.sphere = new THREE.SphereGeometry(1, 32, 20);
  Lab.geo.sphereLo = new THREE.SphereGeometry(1, 16, 10);
  Lab.geo.cyl = new THREE.CylinderGeometry(1, 1, 1, 14, 1);

  Lab.mat = {
    atom(color, o = {}) {
      return new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.35, metalness: 0.0, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 1.0 }, o));
    },
    metal(color, rough = 0.3, o = {}) {
      return new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: Math.max(rough, 0.3), metalness: 1.0, envMapIntensity: 1.6 }, o));
    },
    plastic(color, rough = 0.45, o = {}) {
      return new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: rough, metalness: 0, clearcoat: 0.3, envMapIntensity: 0.7 }, o));
    },
    glass(o = {}) {
      return new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xdfefff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }, o));
    },
    bond(color = 0x9aa4b4) {
      return new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0.1, clearcoat: 0.4 });
    },
  };

  /* ---------- labels & glows ---------- */
  Lab.label = function (html, cls = '') {
    const div = document.createElement('div');
    div.className = 'lbl ' + cls;
    div.innerHTML = html;
    const o = new THREE.CSS2DObject(div);
    o.isLabel = true;
    return o;
  };

  function makeStudio() {
    const sc = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.BoxGeometry(30, 16, 30), new THREE.MeshBasicMaterial({ color: 0x0c0f14, side: THREE.BackSide }));
    room.position.y = 6;
    sc.add(room);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0x050608 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.9;
    sc.add(floor);
    const box = (w, h, x, y, z, rgb, look) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      m.material.color.setRGB(rgb[0], rgb[1], rgb[2]);
      m.position.set(x, y, z);
      m.lookAt(look || new THREE.Vector3(0, 0, 0));
      sc.add(m);
    };
    box(10, 6, 0, 13.5, 2, [2.2, 2.2, 2.3]);          // overhead soft box
    box(3, 9, -14, 5, 4, [0.9, 1.1, 1.5]);            // cool strip, left
    box(3, 9, 14, 5, -2, [1.5, 1.25, 1.0]);           // warm strip, right
    box(9, 2.5, 0, 4, 14.5, [0.7, 0.75, 0.85]);       // front fill
    box(12, 1.2, 0, 9, -14.5, [0.5, 0.65, 0.9]);      // back rim
    return sc;
  }

  function makeGlowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.2, 'rgba(255,255,255,0.55)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  // "Subtle bloom": additive halo sprite (cheaper than a post-processing pass)
  Lab.glow = function (color, size, opacity = 0.8) {
    const m = new THREE.SpriteMaterial({ map: Lab.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(m);
    s.scale.set(size, size, 1);
    return s;
  };

  // Line segments helper for bonds between pairs of points
  Lab.bondMesh = function (pairs, radius, material) {
    const up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    const mesh = new THREE.InstancedMesh(Lab.geo.cyl, material, Math.max(1, pairs.length));
    pairs.forEach(([a, b], i) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const L = d.length();
      q.setFromUnitVectors(up, d.normalize());
      m.compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), q, new THREE.Vector3(radius, L, radius));
      mesh.setMatrixAt(i, m);
    });
    mesh.count = pairs.length;
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  };

  Lab.disposeTree = function (obj) {
    obj.traverse((o) => {
      if (o.geometry && !Object.values(Lab.geo).includes(o.geometry)) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      if (o.isLabel && o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element);
    });
    if (obj.parent) obj.parent.remove(obj);
  };

  /* ---------- camera helpers ---------- */
  Lab.zoom = function (factor) {
    const st = Lab.active && Lab.active.stage;
    if (!st) return;
    const c = st.controls;
    const off = new THREE.Vector3().subVectors(st.camera.position, c.target);
    const from = off.length();
    const to = Lab.clamp(from * factor, c.minDistance, c.maxDistance);
    tweenCam(st, null, null, from, to);
  };
  Lab.resetView = function () {
    const st = Lab.active && Lab.active.stage;
    if (!st) return;
    tweenCam(st, st.home.pos.clone(), st.home.target.clone());
  };
  function tweenCam(st, pos, target, d0, d1) {
    const p0 = st.camera.position.clone(), t0 = st.controls.target.clone();
    let k = 0;
    const dur = Lab.reducedMotion ? 0.01 : 0.45;
    Lab._camTween = (dt) => {
      k = Math.min(1, k + dt / dur);
      const e = Lab.smooth(k);
      if (pos) {
        st.controls.target.lerpVectors(t0, target, e);
        st.camera.position.lerpVectors(p0, pos, e);
      } else {
        const dir = new THREE.Vector3().subVectors(p0, t0).normalize();
        st.camera.position.copy(st.controls.target).addScaledVector(dir, Lab.lerp(d0, d1, e));
      }
      if (k >= 1) Lab._camTween = null;
    };
  }

  /* ---------- tabs ---------- */
  Lab.register = function (tab) {
    tab.state = { running: true, mode: 'manual' };
    Lab.tabs[tab.id] = tab;
    Lab.order.push(tab.id);
  };

  Lab.activate = function (id) {
    const tab = Lab.tabs[id];
    if (!tab || Lab.active === tab) return;
    if (Lab.active) {
      const old = Lab.active;
      old.stage.controls.enabled = false;
      // hide this scene's DOM labels so they don't linger over the next scene
      old.stage.scene.traverse((o) => { if (o.isLabel) o.element.style.display = 'none'; });
      if (old.deactivate) old.deactivate();
    }
    Lab._camTween = null;
    Lab.active = tab;
    Lab.mount(Lab.$(tab.id).querySelector('.v3d'));
    if (!tab.stage) { tab.init(); tab.stage.camera.aspect = Lab.w / Lab.h; Lab.resize(); }
    tab.stage.controls.enabled = true;
    if (tab.activate) tab.activate();
    Lab._forceSync = true;
    Lab.ui.sync();
  };

  Lab.setRunning = function (on) {
    if (!Lab.active) return;
    Lab._forceSync = true;
    Lab.active.state.running = on;
    Lab.ui.sync();
  };
  Lab.setMode = function (mode) {
    const t = Lab.active;
    if (!t || t.state.mode === mode) return;
    t.state.mode = mode;
    if (mode === 'auto') t.state.running = true;
    Lab._forceSync = true;
    if (t.onMode) t.onMode(mode);
    Lab.ui.sync();
  };
  // Called by a tab when the student operates a manual control during Auto mode:
  // the student always wins, so Auto hands over to Manual.
  Lab.userTookControl = function (tab) {
    if (tab.state.mode === 'auto') Lab.setMode('manual');
  };
  Lab.resetTab = function () {
    const t = Lab.active;
    if (!t) return;
    t.reset();
    Lab._forceSync = true;
    Lab.ui.sync();
  };

  /* ---------- toolbar UI ---------- */
  Lab.ui = {
    sync() {
      const t = Lab.active;
      if (!t) return;
      const panel = Lab.$(t.id);
      panel.querySelectorAll('[data-act="play"]').forEach((b) => { b.textContent = t.state.running ? '❚❚ Pause' : '▶ Play'; b.setAttribute('aria-pressed', String(!t.state.running)); });
      panel.querySelectorAll('[data-act="auto"]').forEach((b) => { b.textContent = 'Autoplay: ' + (t.state.mode === 'auto' ? 'on' : 'off'); b.setAttribute('aria-pressed', String(t.state.mode === 'auto')); });
      const lblOn = !document.body.classList.contains('lab-no-labels');
      panel.querySelectorAll('[data-act="labels"]').forEach((b) => { b.textContent = 'Labels: ' + (lblOn ? 'on' : 'off'); b.setAttribute('aria-pressed', String(lblOn)); });
      Lab.hud.note.textContent = t.scaleNote || 'Not to scale';
      const st = Lab.hud.status;
      const txt = (t.state.mode === 'auto' ? 'AUTO' : 'MANUAL') + ' · ' + (t.state.running ? 'Running' : 'Paused') + (t.statusExtra && t.statusExtra() ? ' · ' + t.statusExtra() : '');
      if (st.textContent === txt && st.dataset.mode === t.state.mode && st.parentNode === Lab.viewport && !Lab._forceSync) return;
      Lab._forceSync = false;
      st.textContent = (t.state.mode === 'auto' ? 'AUTO' : 'MANUAL') + ' · ' + (t.state.running ? 'Running' : 'Paused') + (t.statusExtra && t.statusExtra() ? ' · ' + t.statusExtra() : '');
      st.dataset.mode = t.state.mode;
      st.dataset.running = t.state.running;
    },
  };

  /* ---------- small 2D chart helper (heating curve, energy curve) ---------- */
  Lab.Chart = function (canvas, opt) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.o = opt;
  };
  Lab.Chart.prototype.draw = function (series, marker) {
    const c = this.c, g = this.g, o = this.o;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = c.clientWidth || 300, H = c.clientHeight || 140;
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const L = 40, R = 10, T = 10, B = 26;
    const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
    const X = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
    const Y = (y) => H - B - ((y - y0) / (y1 - y0)) * (H - T - B);
    g.strokeStyle = 'rgba(0,33,71,0.12)';
    g.lineWidth = 1;
    g.font = '10px system-ui, sans-serif';
    g.fillStyle = '#5a6b84';
    (o.yTicks || []).forEach((v) => { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(W - R, Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(o.yFmt ? o.yFmt(v) : v, L - 4, Y(v) + 3); });
    if (o.zero !== undefined) { g.strokeStyle = 'rgba(0,33,71,0.55)'; g.beginPath(); g.moveTo(L, Y(o.zero)); g.lineTo(W - R, Y(o.zero)); g.stroke(); }
    g.textAlign = 'center';
    (o.xTicks || []).forEach((v) => g.fillText(o.xFmt ? o.xFmt(v) : v, X(v), H - B + 13));
    g.fillText(o.xLabel || '', (L + W - R) / 2, H - 3);
    g.save(); g.translate(10, (T + H - B) / 2); g.rotate(-Math.PI / 2); g.fillText(o.yLabel || '', 0, 0); g.restore();
    (o.hLines || []).forEach((h) => { g.setLineDash([4, 3]); g.strokeStyle = h.color; g.beginPath(); g.moveTo(L, Y(h.y)); g.lineTo(W - R, Y(h.y)); g.stroke(); g.setLineDash([]); g.fillStyle = h.color; g.textAlign = 'left'; g.fillText(h.text, L + 4, Y(h.y) - 4); });
    series.forEach((s) => {
      g.strokeStyle = s.color; g.lineWidth = 2; g.beginPath();
      s.pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))));
      g.stroke();
    });
    if (marker) { g.fillStyle = marker.color || '#fff'; g.beginPath(); g.arc(X(marker.x), Y(marker.y), 4, 0, 7); g.fill(); }
  };
})();
