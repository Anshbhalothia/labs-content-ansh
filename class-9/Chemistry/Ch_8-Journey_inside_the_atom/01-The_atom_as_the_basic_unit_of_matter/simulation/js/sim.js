/* 3D covalent bonding lab. Drives the existing HTML without altering its structure. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var base = document.currentScript.src.replace(/[^/]*$/, '');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent = '.visual{position:relative;height:clamp(340px,66vh,640px);min-height:0;padding:0;overflow:hidden;align-self:start}' +
    '.visual canvas{position:absolute;inset:0;width:100%;height:100%;min-height:0;touch-action:none;cursor:grab}.visual canvas:active{cursor:grabbing}' +
    '.v-tools{position:absolute;right:10px;bottom:10px;display:flex;gap:6px}.v-tools button{min-width:42px;height:42px;padding:0 10px;border:1px solid #c7d2e0;border-radius:11px;background:#fffffff0;color:#002147;font-weight:800;cursor:pointer}.v-tools button[aria-pressed=true]{background:#002147;color:#fff}' +
    '.v-info{position:absolute;left:10px;top:10px;right:10px;width:max-content;max-width:calc(100% - 20px);padding:7px 12px;border-radius:10px;background:#002147e8;color:#fff;font-size:12.5px;pointer-events:none}' +
    '.v-key{position:absolute;left:10px;bottom:60px;font-size:12px;font-weight:700;color:#002147;pointer-events:none;line-height:1.7}.v-key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}' +
    '.hero .eyebrow{white-space:normal}@media(max-width:780px){.visual{height:clamp(320px,58vh,480px)}}';
  css.textContent = css.textContent.replace('left:10px;bottom:60px;', 'left:10px;top:50px;') + '[hidden]{display:none!important}.stepper{display:flex;align-items:center;gap:10px;margin-top:10px;font-weight:700;color:#002147}.stepper b{min-width:1.6em;text-align:center;font-size:1.2rem}.stepper .btn{margin:0;min-width:42px}' +
    '.v-key:empty{display:none}.v-key{background:#ffffffe6;padding:6px 10px;border-radius:10px}.v-cap{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);width:max-content;max-width:min(640px,calc(100% - 20px));padding:10px 16px;border-radius:12px;background:#002147ec;color:#fff;font-size:14px;line-height:1.4;text-align:center;pointer-events:none;box-shadow:0 8px 24px #00214740}.v-cap:empty{display:none}.v-cap.pop{animation:capin .35s ease}@keyframes capin{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}' +
    '.v-bar{position:absolute;left:0;right:0;top:0;height:4px;background:#00214714}.v-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffc20e,#dc143c)}' +
    '.btn[aria-pressed=false]{background:#fff;color:#002147}.btn:hover{filter:brightness(1.12)}.btn:active{transform:translateY(1px)}.molecule-list button:hover{border-color:#002147}' +
    '@media(max-width:520px){.v-cap{font-size:12.5px;padding:8px 12px;bottom:56px}}';
  document.head.appendChild(css);

  var views = {}, active = 'zo';

  /* ── tabs ── */
  var tabs = $$('.tabs [data-page]');
  function open(id) {
    active = id;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.page === id)); });
    $$('.lab').forEach(function (s) { s.hidden = s.id !== id; });
    if (window.labOpen) window.labOpen(id);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { open(t.dataset.page); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { var n = tabs[(i + d + tabs.length) % tabs.length]; open(n.dataset.page); n.focus(); }
    });
  });

  function load(file, next) {
    var s = document.createElement('script');
    s.src = base + 'vendor/' + file; s.onload = next; s.onerror = fail;
    document.head.appendChild(s);
  }
  function fail() {
    $$('.visual').forEach(function (v) { v.insertAdjacentHTML('beforeend', '<p class="v-info">The 3D view could not start. Check that js/vendor is present and WebGL is enabled.</p>'); });
  }
  load('three.min.js', function () { load('OrbitControls.js', function () { try { start(); } catch (e) { console.error(e); fail(); } }); });

  function start() {
    var T = window.THREE;
    var V = function (x, y, z) { return new T.Vector3(x, y, z); };
    var sphere = new T.SphereGeometry(1, 40, 28), dot = new T.SphereGeometry(0.11, 16, 12);
    var rod = new T.CylinderGeometry(1, 1, 1, 18), ring = new T.TorusGeometry(1, 0.012, 8, 96);
    var std = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.32, metalness: 0.08 }, o)); };
    var M = { C: std(0x35404f), H: std(0xf4f7fb), bond: std(0x93a3b8), eC: std(0xf5a300, { emissive: 0x6b4300 }), eH: std(0x1f74d6, { emissive: 0x0b3566 }),
      Cl: std(0x2e9e5b), O: std(0xd93a3a), pick: std(0xffc20e), Br: std(0x9a4a1f), ghost: std(0xdc143c, { transparent: true, opacity: 0.28 }), bad: std(0xdc143c) };
    var shellMat = new T.MeshBasicMaterial({ color: 0x1f74d6, transparent: true, opacity: 0.07, depthWrite: false });
    var ringMat = new T.MeshBasicMaterial({ color: 0x3d618c, transparent: true, opacity: 0.65 });

    var texts = {};
    function label(text) {
      if (!texts[text]) {
        var c = document.createElement('canvas'); c.width = c.height = 128;
        var g = c.getContext('2d'); g.font = '800 72px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(text, 64, 68); g.fillStyle = '#002147'; g.fillText(text, 64, 68);
        texts[text] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false });
      }
      var s = new T.Sprite(texts[text]); s.scale.set(0.6, 0.6, 1); s.userData.label = true; return s;
    }

    function envScene() {
      var s = new T.Scene(), g = new T.SphereGeometry(20, 24, 16), p = g.attributes.position, col = [], a = new T.Color(0x1c2744), b = new T.Color(0xb5c9f0), c = new T.Color();
      for (var i = 0; i < p.count; i++) { c.copy(a).lerp(b, (p.getY(i) / 20 + 1) / 2); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
      [[-8, 12, 6, 6, 3], [10, 8, -4, 4, 6], [0, 5, 14, 10, 2]].forEach(function (q) {
        var m = new T.MeshBasicMaterial({ side: T.DoubleSide }); m.color.setScalar(6);
        var pl = new T.Mesh(new T.PlaneGeometry(q[3], q[4]), m); pl.position.set(q[0], q[1], q[2]); pl.lookAt(0, 0, 0); s.add(pl);
      });
      return s;
    }
    function View(id) {
      var canvas = $('#' + id + ' canvas'), box = canvas.parentNode, self = this;
      var r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); r.localClippingEnabled = true; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      var scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
      scene.add(new T.HemisphereLight(0xb7c8f0, 0x1a2238, 0.7));
      var sun = new T.DirectionalLight(0xfff3e0, 1.25); sun.position.set(4, 8, 6); sun.castShadow = true;
      sun.shadow.mapSize.set(512, 512);
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
      scene.add(sun); var rimL = new T.DirectionalLight(0x6f9bff, 0.9); rimL.position.set(-6, 4, -5); scene.add(rimL); var fillL = new T.PointLight(0x7fb0ff, 0.5, 40); fillL.position.set(0, 3, 9); scene.add(fillL); sun.shadow.bias = -0.0005;
      var envDone = false; function ensureEnv() { if (envDone) return; envDone = true; try { var pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(envScene(), 0.02).texture; pm.dispose(); } catch (e) { console.warn(e); } }
      this.setFloor = function (y) { floor.position.y = y + 0.002; stage.position.y = y - 0.01; rim.position.y = y; rim2.position.y = y; gl2.position.y = y + 0.02; };
      var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.45 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -3; floor.receiveShadow = true; scene.add(floor);
      var grid = { position: { y: 0 } };
      var stage = new T.Mesh(new T.CircleGeometry(4.7, 72), new T.MeshStandardMaterial({ color: 0x0a1226, roughness: 0.14, metalness: 0.9, envMapIntensity: 1.1 })); stage.rotation.x = -Math.PI / 2; stage.receiveShadow = true; scene.add(stage);
      var rim = new T.Mesh(new T.RingGeometry(4.7, 4.76, 96), new T.MeshBasicMaterial({ color: 0x5b8cf0, transparent: true, opacity: 0.8 })); rim.rotation.x = -Math.PI / 2; scene.add(rim);
      var rim2 = new T.Mesh(new T.RingGeometry(3.2, 3.23, 96), new T.MeshBasicMaterial({ color: 0x35508a, transparent: true, opacity: 0.45 })); rim2.rotation.x = -Math.PI / 2; scene.add(rim2); var gl2 = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({ map: GLOW, color: 0x2f5fd0, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false })); gl2.rotation.x = -Math.PI / 2; scene.add(gl2);

      var ctl = new T.OrbitControls(cam, canvas);
      ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 4; ctl.maxDistance = 30;
      ctl.screenSpacePanning = true; ctl.autoRotate = false; ctl.autoRotateSpeed = 3.2;

      var goal = null, fit = 12, home = V(0.25, 0.3, 1).normalize(), touched = false;
      var clamp = function (d) { return Math.max(ctl.minDistance, Math.min(ctl.maxDistance, d)); };
      var dist = function () { return cam.position.distanceTo(ctl.target); };
      function zoom(f) { touched = true; goal = clamp((goal || dist()) * f); }
      function reset() { ctl.target.set(0, 0, 0); cam.position.copy(home).multiplyScalar(fit); goal = null; touched = false; }
      ctl.addEventListener('start', function () { goal = null; touched = true; });
      box.addEventListener('wheel', function (e) { e.preventDefault(); e.stopPropagation(); zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0015)); }, { capture: true, passive: false });

      var bar = document.createElement('div'); bar.className = 'v-tools';
      function button(text, name, fn, pressed) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = name; b.setAttribute('aria-label', name);
        if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
        b.onclick = function () { var v = fn(); if (v !== undefined) b.setAttribute('aria-pressed', String(v)); };
        bar.appendChild(b);
      }
      var labels = true;
      button('+', 'Zoom in', function () { zoom(0.8); });
      button('−', 'Zoom out', function () { zoom(1.25); });
      button('Reset', 'Reset view', reset);
      button('Spin', 'Auto-rotate', function () { return (ctl.autoRotate = !ctl.autoRotate); }, ctl.autoRotate);
      button('Labels', 'Labels', function () { labels = !labels; box.classList.toggle('nolab', !labels); return labels; }, true);
      box.appendChild(bar);

      var info = document.createElement('div'); info.className = 'v-info';
      var intro = 'Drag to rotate · scroll or pinch to zoom · right-drag or two fingers to pan · tap an atom';
      info.textContent = intro; box.appendChild(info);
      this.setIntro = function (t) { intro = t; info.textContent = t; };
      var capEl = document.createElement('div'); capEl.className = 'v-cap'; box.appendChild(capEl);
      this.cap = function (t) { if (capEl.textContent !== t) { capEl.textContent = t; capEl.classList.remove('pop'); void capEl.offsetWidth; capEl.classList.add('pop'); } };
      var barEl = document.createElement('div'); barEl.className = 'v-bar'; barEl.innerHTML = '<i></i>'; box.appendChild(barEl);
      this.prog = function (f) { barEl.firstChild.style.width = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%'; };
      this.key = document.createElement('div'); this.key.className = 'v-key'; box.appendChild(this.key);
      var ray = new T.Raycaster(), down = null;
      canvas.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
      canvas.addEventListener('pointerup', function (e) {
        if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
        var b = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
        var hit = ray.intersectObjects(self.group.children).filter(function (h) { return h.object.userData.info; })[0];
        info.textContent = hit ? hit.object.userData.info : intro;
        if (hit && self.onTap) self.onTap(hit.object);
      });

      this.group = new T.Group(); scene.add(this.group);
      this.pairs = []; this.box = box; this.cam = cam; this.ctl = ctl;
      this.clear = function () { scene.remove(self.group); self.group = new T.Group(); scene.add(self.group); self.pairs = []; };
      var w = 0, h = 0, time = 0;
      this.size = function (rad) { self.radius = rad; w = 0; touched = false; };
      this.elev = function (y) { home.set(0.25, y, 1).normalize(); w = 0; touched = false; };
      this.frame = function (dt) {
        ensureEnv();
        var nw = box.clientWidth, nh = box.clientHeight;
        if (nw !== w || nh !== h) {
          w = nw; h = nh; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
          fit = clamp((self.radius || 3.6) / Math.sin(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect));
          if (!touched) reset();
        }
        if (goal) {
          var d = dist(), n = d + (goal - d) * Math.min(1, dt * 10);
          cam.position.sub(ctl.target).setLength(n).add(ctl.target);
          if (Math.abs(n - goal) < 0.01) goal = null;
        }
        time += dt * (calm ? 0.2 : 1); ctl.update();
        self.pairs.forEach(function (p) {
          var a = time * 2.4 + p.phase;
          p.a.position.copy(p.at).addScaledVector(p.u, Math.cos(a) * 0.2).addScaledVector(p.v, Math.sin(a) * 0.2);
          p.b.position.copy(p.at).multiplyScalar(2).sub(p.a.position);
        });
        self.group.children.forEach(function (o) {
          o.traverse(function (q) { if (q.userData.label) q.visible = labels; });
          if (o.userData.ring) o.quaternion.copy(cam.quaternion);
          if (o.userData.to) { o.position.lerp(o.userData.to, Math.min(1, dt * 8)); if (o.userData.tag) o.userData.tag.position.copy(o.position); }
        });
        if (self.tick) self.tick(dt);
        r.render(scene, cam);
      };
    }

    function mesh(v, geo, mat, pos, s) {
      var m = new T.Mesh(geo, mat); m.position.copy(pos); if (s) m.scale.setScalar(s); v.group.add(m); return m;
    }
    function atom(v, el, pos, mat, from) {
      var m = mesh(v, sphere, mat || M[el], from || pos, el === 'C' ? 0.55 : el === 'H' ? 0.36 : 0.52);
      m.castShadow = mat !== M.ghost;
      m.userData.info = el === 'C' ? 'Carbon: electrons 2,4. It needs 4 shared pairs to complete its octet.' : el === 'H' ? 'Hydrogen forms one bond.' : el === 'Br' ? 'Bromine forms one bond.' : el === 'Cl' ? 'Chlorine forms one bond.' : 'Oxygen forms two bonds.';
      var t = label(el); t.position.copy(m.position); v.group.add(t);
      if (from) { m.userData.to = pos; m.userData.tag = t; }
      return m;
    }
    function sides(a, b) {
      var axis = b.clone().sub(a).normalize();
      var u = V(0, 1, 0).addScaledVector(axis, -axis.y);
      if (u.lengthSq() < 0.01) u = V(1, 0, 0).addScaledVector(axis, -axis.x);
      u.normalize(); return { axis: axis, u: u, v: axis.clone().cross(u) };
    }
    function pair(v, at, a, b) {
      var s = sides(a, b);
      v.pairs.push({ at: at, u: s.u, v: s.v, phase: v.pairs.length, a: mesh(v, dot, M.eC, at), b: mesh(v, dot, M.eH, at) });
    }
    function bond(v, a, b, order, cc) {
      var s = sides(a, b), len = a.distanceTo(b);
      for (var i = 0; i < order; i++) {
        var off = s.u.clone().multiplyScalar((i - (order - 1) / 2) * 0.36);
        var m = mesh(v, rod, M.bond, a.clone().add(b).multiplyScalar(0.5).add(off));
        m.scale.set(0.085, len, 0.085); m.quaternion.setFromUnitVectors(V(0, 1, 0), s.axis); m.castShadow = true;
        m.userData.info = ['Single', 'Double', 'Triple'][order - 1] + ' bond: ' + order + ' shared pair' + (order > 1 ? 's' : '') + '.';
        pair(v, m.position.clone(), a, b);
        if (cc) m.userData.order = order;
        if (cc) v.pairs[v.pairs.length - 1].b.material = M.eC;
      }
    }



    function text(id, t) { var e = $('#' + id); if (e.textContent !== t) e.textContent = t; }
    function pressed(attr, val) { $$('[data-' + attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + attr) === val)); }); }
    function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    function seeded(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function hex(c) { return ('000000' + c.toString(16)).slice(-6); }
    function toggle(btn, on, label) { btn.setAttribute('aria-pressed', String(on)); btn.textContent = label + ': ' + (on ? 'on' : 'off'); }
    function fillRange(el) { var mn = +el.min || 0, mx = +el.max || 100; el.style.setProperty('--pct', ((el.value - mn) / (mx - mn) * 100).toFixed(1) + '%'); }
    function plate(t, w, fg) {
      var c = document.createElement('canvas'); c.width = 512; c.height = 96; var g = c.getContext('2d');
      g.font = '800 54px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText(t, 256, 50); g.fillStyle = fg || '#002147'; g.fillText(t, 256, 50);
      var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false })); s.scale.set(w, w * 96 / 512, 1); return s;
    }
    var gc = document.createElement('canvas'); gc.width = gc.height = 64;
    (function () { var g = gc.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })();
    var GLOW = new T.CanvasTexture(gc);
    function glow(color, v) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
      s.visible = false; v.group.add(s); return s;
    }
    function metalMat(c, r) { return std(c, { metalness: 1, roughness: r == null ? 0.3 : r, envMapIntensity: 1.3 }); }
    var glass = new T.MeshPhysicalMaterial({ color: 0x9fc4e8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.36, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
    var tubeGlass = new T.MeshPhysicalMaterial({ color: 0xb4d2ee, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.0 });
    var steel = std(0x9aa4b2, { metalness: 0.9, roughness: 0.35 }), dark = std(0x2b3440, { metalness: 0.6, roughness: 0.45 });
    var box = new T.BoxGeometry(1, 1, 1), pebble = new T.SphereGeometry(1, 20, 14), bub = new T.SphereGeometry(0.11, 10, 8);
    var bubMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });

    function subs(n) { return n === 1 ? '' : String(n).replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[d]; }); }
    function sup(n) { return String(n).replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }); }
    function ionSym(s, q) { var a = Math.abs(q); return s + (a > 1 ? sup(a) : '') + (q > 0 ? '⁺' : '⁻'); }
    var markCache = {};
    function mark(txt, col) {
      var k = txt + col;
      if (!markCache[k]) {
        var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
        g.font = '900 46px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.strokeText(txt, 32, 36); g.fillStyle = col || '#002147'; g.fillText(txt, 32, 36);
        markCache[k] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false });
      }
      var s = new T.Sprite(markCache[k]); s.scale.set(0.32, 0.32, 1); return s;
    }
    var catM = std(0xe8a33d, { metalness: 0.15, roughness: 0.3 }), anM = std(0x39b36b, { metalness: 0.15, roughness: 0.3 });
    var catHi = std(0xe8a33d, { emissive: 0xffc20e, emissiveIntensity: 0.6 }), anHi = std(0x39b36b, { emissive: 0xffc20e, emissiveIntensity: 0.6 });
    var nbrM = std(0xffffff, { emissive: 0x88aaff, emissiveIntensity: 0.5 });

    /* generic player: time slider, play, speed, autoplay, progress */
    function Player(v, p, o) {
      var P = { t: 0, playing: true, speed: 1, auto: true, idle: 0, clock: 0 }, sl = $('#' + p + 'Tt'), out = $('#' + p + 'Out'), pb = $('#' + p + 'Play'), lp = -1, lb = '';
      P.restart = function () { P.t = 0; P.playing = true; P.idle = 0; };
      P.manual = function () { if (P.auto) { P.auto = false; toggle($('#' + p + 'Auto'), false, 'Autoplay'); v.prog(0); } };
      v.tick = function (dt) {
        P.clock += dt;
        if (P.playing) { P.t += dt * P.speed / o.dur(); if (P.t >= 1) { P.t = 1; P.playing = false; } }
        o.apply(P.t, dt, P.clock);
        var pc = Math.round(P.t * 100); if (pc !== lp) { lp = pc; sl.value = pc; fillRange(sl); out.textContent = pc + '%'; }
        var b = P.playing ? '⏸ Pause' : P.t >= 1 ? '↺ Replay' : '▶ Play'; if (b !== lb) { lb = b; pb.textContent = b; }
        if (P.auto) { v.prog(P.t); if (P.t >= 1) { P.idle += dt; if (P.idle > 3) { P.idle = 0; o.next(); } } }
      };
      pb.onclick = function () { if (P.playing) P.playing = false; else { if (P.t >= 1) P.t = 0; P.playing = true; } };
      $('#' + p + 'Re').onclick = function () { P.restart(); };
      $('#' + p + 'Auto').onclick = function () { P.auto = !P.auto; toggle(this, P.auto, 'Autoplay'); P.idle = 0; if (!P.auto) v.prog(0); };
      $('#' + p + 'Speed').onchange = function () { P.speed = +this.value; };
      sl.oninput = function () { P.playing = false; P.manual(); P.t = this.value / 100; fillRange(sl); };
      fillRange(sl); return P;
    }

    var rhombG = new T.OctahedronGeometry(0.7, 0), grainG = new T.IcosahedronGeometry(1, 0), cylG = new T.CylinderGeometry(1, 1, 1, 24), cylO = new T.CylinderGeometry(1, 1, 1, 24, 1, true);
    function openBin(v, x, y, w, h, d) { var m = std(0x2f3b49, { roughness: 0.6, metalness: 0.3 }), f = mesh(v, box, m, V(x, y + 0.03, 0)); f.scale.set(w, 0.06, d); [[w, 0.06, 0, d / 2], [w, 0.06, 0, -d / 2]].forEach(function (a) { var s = mesh(v, box, m, V(x, y + h / 2, a[3])); s.scale.set(a[0], h, 0.06); }); [-w / 2, w / 2].forEach(function (dx) { var s = mesh(v, box, m, V(x + dx, y + h / 2, 0)); s.scale.set(0.06, h, d); }); }
    function bench(v, w, d, y) { var s = mesh(v, box, std(0x39414d, { roughness: 0.45, metalness: 0.15 }), V(0, y, 0)); s.scale.set(w, 0.2, d); s.receiveShadow = true; var e = mesh(v, box, std(0x232932, { roughness: 0.6 }), V(0, y - 0.12, 0)); e.scale.set(w + 0.1, 0.06, d + 0.1); return s; }
    function lathe(v, pts, mat, x, y, z, seg) { var m = new T.Mesh(new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 40), mat); m.position.set(x, y, z); v.group.add(m); return m; }
    function cyl(v, mat, x, y, z, rx, h, rz, open) { var m = new T.Mesh(open ? cylO : cylG, mat); m.scale.set(rx, h, rz == null ? rx : rz); m.position.set(x, y, z); v.group.add(m); return m; }
    function liquid(v, col, op, x, y, z, r, h, emi) { var m = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: col, roughness: 0.06, transparent: true, opacity: op, depthWrite: false, emissive: emi || 0x000000, emissiveIntensity: emi ? 0.6 : 0, envMapIntensity: 1.2 })); m.scale.set(r, h, r); m.position.set(x, y, z); v.group.add(m); return m; }
    function tube(v, pts, r, mat) { var m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, r, 12, false), mat); v.group.add(m); return m; }
    function sprite(v, col, sc, add) { var s = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: col, transparent: true, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false, opacity: 0 })); s.scale.setScalar(sc); s.visible = false; v.group.add(s); return s; }
    function flameSet(v, x, y, z, k) { var a = [0xff7a1a, 0xffb43a, 0x57a6ff].map(function (c, i) { var g = sprite(v, c, 1, true); g.position.set(x, y + i * 0.1, z); return g; }); return { a: a, set: function (inten, clock) { a.forEach(function (g, i) { g.visible = inten > 0.02; g.scale.setScalar((1.0 - i * 0.25) * k * (0.8 + 0.2 * inten) * (0.92 + 0.08 * Math.sin(clock * 21 + i * 2))); g.material.opacity = (i ? 0.65 : 0.85) * inten; }); } }; }
    function burner(v, x, y, z) { cyl(v, dark, x, y - 0.3, z, 0.34, 0.12, 0.34); cyl(v, steel, x, y - 0.05, z, 0.1, 0.5, 0.1); var br = cyl(v, std(0x3a424d, { metalness: 0.7, roughness: 0.4 }), x, y + 0.3, z, 0.13, 0.4, 0.13); br.castShadow = true; return flameSet(v, x, y + 0.65, z, 0.9); }
    function wisps(v, n, col, op, grow) { var a = []; for (var i = 0; i < n; i++) { var s = sprite(v, col, 0.4, false); a.push({ s: s, seed: i / n, rx: Math.sin(i * 7.3), rz: Math.cos(i * 5.1) }); } return { a: a, op: op, update: function (o, dir, len, spread, on, clock, speed) { a.forEach(function (w) { var u = (clock * (speed || 0.35) + w.seed) % 1; w.s.visible = on > 0.02; w.s.position.set(o.x + dir.x * u * len + w.rx * spread * u, o.y + dir.y * u * len, o.z + dir.z * u * len + w.rz * spread * u * 0.6); w.s.scale.setScalar(0.25 + grow * u); w.s.material.opacity = op * on * Math.sin(Math.PI * Math.min(1, u * 1.05)); }); } }; }
    function sparkSys(v, n, col, size) {
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
      var pts = new T.Points(geo, new T.PointsMaterial({ color: col, size: size || 0.1, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); pts.frustumCulled = false; v.group.add(pts);
      var r = seeded(5), P = []; for (var i = 0; i < n; i++) P.push({ vx: (r() - 0.5) * 3.6, vy: 1.2 + r() * 3.8, vz: (r() - 0.5) * 2.4, off: r() * 1.4 });
      return { pts: pts, update: function (o, on, clock, op) { var a = geo.attributes.position.array; pts.material.opacity = op * on; for (var i = 0; i < n; i++) { var p = P[i], age = (clock * 1.0 + p.off) % 1.4; a[i * 3] = o.x + p.vx * age * 0.6; a[i * 3 + 1] = o.y + p.vy * age - 3.6 * age * age; a[i * 3 + 2] = o.z + p.vz * age * 0.6; } geo.attributes.position.needsUpdate = true; pts.visible = on > 0.02; } };
    }
    var pdark = std(0x1d1d24, { metalness: 0.7, roughness: 0.35, flatShading: true }), ptan = [0xc9b48f, 0xb09a78, 0xd6c6a6].map(function (c) { return std(c, { roughness: 0.9, flatShading: true }); }), pgold = std(0xc49a3a, { metalness: 0.95, roughness: 0.28, flatShading: true }), predm = std(0x5a2a24, { metalness: 0.4, roughness: 0.5, flatShading: true });
    function grain(v, mat, s) { var m = new T.Mesh(grainG, mat); m.scale.setScalar(s); m.castShadow = true; v.group.add(m); return m; }
    function finishAt(p, a, b) { return p < a ? 0 : p > b ? 1 : (p - a) / (b - a); }

    /* ═══ dark-lab helpers ═══ */
    (function () {
      var dk = document.createElement('style');
      dk.textContent = '.visual{background:radial-gradient(ellipse at 50% 30%,#1f2f52 0%,#101a30 55%,#070c18 100%)!important;border:1px solid #1d2c4a!important}' +
        '.v-tools button{background:#16233bf2!important;color:#e8f0ff!important;border-color:#2c4068!important}.v-tools button[aria-pressed=true]{background:#ffc20e!important;color:#002147!important;border-color:#ffc20e!important}' +
        '.v-info{background:#0d1730d9!important;border:1px solid #2c4068;color:#dbe7ff!important}.v-cap{background:#0d1730ee!important;border:1px solid #2c4068;color:#f2f6ff!important;box-shadow:0 10px 30px #00000066!important}' +
        '.nolab .v-key{display:none!important}.v-key{background:#0d1730d9!important;color:#e8f0ff!important;border:1px solid #2c4068}.v-bar{background:#ffffff14!important}';
      document.head.appendChild(dk);
    })();
    function lt(fg) { var c = new T.Color(fg || '#002147'); c.lerp(new T.Color(0xffffff), 0.74); return '#' + c.getHexString(); }
    function plate(t, w, fg) {
      var c = document.createElement('canvas'); c.width = 512; c.height = 96; var g = c.getContext('2d'), fs = 54; g.font = '800 54px system-ui';
      while (g.measureText(t).width > 490 && fs > 20) { fs -= 2; g.font = '800 ' + fs + 'px system-ui'; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#0a1226'; g.lineJoin = 'round'; g.strokeText(t, 256, 50); g.fillStyle = lt(fg); g.fillText(t, 256, 50);
      var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(w, w * 96 / 512, 1); s.renderOrder = 10; s.userData.label = true; return s;
    }
    function wplate(t, w, fg) {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 96; var g = c.getContext('2d'), fs = 54; g.font = '800 54px system-ui';
      while (g.measureText(t).width > 990 && fs > 20) { fs -= 2; g.font = '800 ' + fs + 'px system-ui'; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#0a1226'; g.lineJoin = 'round'; g.strokeText(t, 512, 50); g.fillStyle = lt(fg); g.fillText(t, 512, 50);
      var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(w, w * 96 / 1024, 1); s.renderOrder = 10; s.userData.label = true; return s;
    }
    function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
    function lay(v, y) { v.clear(); v.group.position.set(0, 0.1, 0); v.group.rotation.set(0, 0, 0); v.setFloor(y == null ? -3 : y); }
    var GL = new T.MeshPhysicalMaterial({ color: 0x9cc4ee, roughness: 0.03, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.8 });
    function tubePts(R, top) { var p = [], n = 10, i; for (i = 0; i <= n; i++) { var q = i / n * Math.PI / 2; p.push([R * Math.sin(q), R * 0.18 - R * 0.18 * Math.cos(q)]); } p.push([R, top]); p.push([R + 0.05, top + 0.04]); return p; }
    function beaker(v, x, yb, R, h, lc, lo, lf) {
      var gl = lathe(v, tubePts(R, h), GL, x, yb, 0, 40); gl.renderOrder = 3; var lh = h * lf, liq = liquid(v, lc, lo, x, yb + 0.06 + lh / 2, 0, R * 0.965, lh); liq.renderOrder = 2;
      return { liq: liq, R: R, h: h, x: x, yb: yb, lh: lh, top: yb + 0.06 + lh, bot: yb + 0.06 };
    }
    function PSet(v, geo, N, mat) {
      var m = new T.InstancedMesh(geo, mat, N); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; v.group.add(m);
      var d = new T.Object3D(), c = new T.Color(), k; for (k = 0; k < N; k++) { c.setHex(0xffffff); m.setColorAt(k, c); }
      return { m: m, N: N, set: function (i, p, s, sy, rot) { d.position.copy(p); d.scale.set(s, sy == null ? s : sy, s); d.rotation.set(rot ? rot.x : 0, rot ? rot.y : 0, rot ? rot.z : 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }, col: function (i, hex) { c.setHex(hex); m.setColorAt(i, c); }, done: function () { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
    }

    /* ═══ particle lens: a magnifying glass showing atoms and molecules ═══ */
    var ATOM = { H: { c: 0xf4f4f4, r: 0.11 }, O: { c: 0xe5484d, r: 0.19 }, C: { c: 0x4a566f, r: 0.2 }, N: { c: 0x4f7cff, r: 0.18 }, Na: { c: 0xb07be8, r: 0.2 }, Cl: { c: 0x3bb273, r: 0.24 }, Cu: { c: 0xe08a3c, r: 0.22 }, Zn: { c: 0xb9c7dd, r: 0.22 }, Au: { c: 0xf6c630, r: 0.25 }, Fe: { c: 0x9aa3b2, r: 0.23 }, S: { c: 0xe8d33a, r: 0.22 }, Ar: { c: 0x7fd6c8, r: 0.2 }, grain: { c: 0x9a6a36, r: 0.34 }, chalk: { c: 0xf2f2ea, r: 0.3 }, oil: { c: 0xf2c14a, r: 0.3 }, sugar: { c: 0xffe3a0, r: 0.3 } };
    var MOLD = { H2O: [['O', 0, 0.04, 0], ['H', -0.3, -0.17, 0], ['H', 0.3, -0.17, 0]], CO2: [['C', 0, 0, 0], ['O', -0.42, 0, 0], ['O', 0.42, 0, 0]], O2: [['O', -0.2, 0, 0], ['O', 0.2, 0, 0]], N2: [['N', -0.17, 0, 0], ['N', 0.17, 0, 0]], NaCl: [['Na', -0.22, 0, 0], ['Cl', 0.22, 0, 0]] };
    function molDef(k) { return MOLD[k] || [[k, 0, 0, 0]]; }
    function Lens(v, cx, cy, sc) {
      var g = new T.Group(); g.position.set(cx, cy, 0); g.scale.setScalar(sc); v.group.add(g);
      var glass = new T.Mesh(new T.SphereGeometry(2.0, 40, 28), new T.MeshPhysicalMaterial({ color: 0xcfe3ff, roughness: 0.02, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 2.2, side: T.DoubleSide })); glass.renderOrder = 4; g.add(glass);
      var ring = new T.Mesh(new T.TorusGeometry(2.03, 0.1, 16, 72), new T.MeshStandardMaterial({ color: 0xc3cfe4, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 })); g.add(ring);
      var hd = new T.Mesh(new T.CylinderGeometry(0.13, 0.18, 2.3, 18), new T.MeshStandardMaterial({ color: 0x2f416a, roughness: 0.45, metalness: 0.3 })); hd.position.set(2.32, -2.32, 0); hd.rotation.z = -3 * Math.PI / 4; g.add(hd);
      var st = { mols: [], A: null, B: null, dim: -1, limit: [], nA: 0 }, geoS = new T.SphereGeometry(1, 18, 12), geoB = new T.CylinderGeometry(1, 1, 1, 8, 1), Y = V(0, 1, 0), d = new T.Object3D(), cc = new T.Color();
      var api = { g: g, st: st };
      api.set = function (spec, arr, seed) {
        [st.A, st.B].forEach(function (m) { if (m) { g.remove(m); m.dispose(); } });
        var rr = rnd(seed || 7), Rin = 1.4, placed = [], mols = [];
        function insp() { var p; do { p = V((rr() * 2 - 1) * Rin, (rr() * 2 - 1) * Rin, (rr() * 2 - 1) * Rin); } while (p.length() > Rin); return p; }
        function ok(p) { for (var i = 0; i < placed.length; i++) if (placed[i].distanceTo(p) < 0.54) return false; return true; }
        function place(gen) { var p, k = 0; do { p = gen(); k++; } while (!ok(p) && k < 80); placed.push(p); return p; }
        var cl = [V(0.7, 0.5, 0.3), V(-0.7, -0.2, 0.5), V(0.1, -0.7, -0.6)];
        var order = spec.map(function (s, i) { return i; }); if (arr === 'clump') order = order.slice(1).concat([0]);
        order.forEach(function (ci) {
          var s = spec[ci], j;
          for (j = 0; j < s.n; j++) {
            var p;
            if (arr === 'layers') p = place(function () { var q; do { q = insp(); } while (ci % 2 ? q.y < 0.18 : q.y > -0.1); return q; });
            else if (arr === 'clump' && ci > 0) p = place(function () { var q = cl[j % 3].clone().add(V((rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9)); if (q.length() > Rin) q.setLength(Rin); return q; });
            else if (arr === 'patch') p = place(function () { var q, k = 0; do { q = insp(); k++; } while (((Math.sin(2.2 * q.x + 0.5) + Math.sin(2.0 * q.y + 1) + Math.sin(2.4 * q.z)) > 0) !== (ci % 2 === 0) && k < 200); return q; });
            else p = place(insp);
            var ax = V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), q0 = new T.Quaternion().setFromAxisAngle(V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), rr() * 6.28);
            var def = molDef(s.k), pos0 = def.map(function (a) { return V(a[1], a[2], a[3]); }), bd = [];
            if (s.k !== 'NaCl') { var a1, a2; for (a1 = 0; a1 < def.length; a1++) for (a2 = a1 + 1; a2 < def.length; a2++) if (pos0[a1].distanceTo(pos0[a2]) < ATOM[def[a1][0]].r + ATOM[def[a2][0]].r + 0.12) bd.push([a1, a2]); }
            mols.push({ ci: ci, idx: j, k: s.k, c: p, ax: ax, q: q0, rate: 0.4 + rr() * 0.9, s: rr() * 6, def: def, bd: bd });
          }
        });
        st.mols = mols; var nA = 0, nB = 0; mols.forEach(function (m) { nA += m.def.length; nB += m.bd.length; });
        st.A = new T.InstancedMesh(geoS, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.1, envMapIntensity: 1.3 }), nA); st.B = new T.InstancedMesh(geoB, new T.MeshStandardMaterial({ color: 0xd5dcea, roughness: 0.4 }), Math.max(1, nB));
        [st.A, st.B].forEach(function (m) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; g.add(m); }); st.A.userData.info = 'A magnified view of the particles in the sample.'; st.nA = nA; api.recolor();
      };
      api.recolor = function () { var i = 0; st.mols.forEach(function (m) { m.def.forEach(function (a) { cc.setHex(ATOM[a[0]].c); if (st.dim >= 0 && m.ci !== st.dim) cc.lerp(new T.Color(0x1a2542), 0.82); st.A.setColorAt(i++, cc); }); }); if (st.A.instanceColor) st.A.instanceColor.needsUpdate = true; };
      api.setDim = function (ci) { if (st.dim !== ci) { st.dim = ci; api.recolor(); } };
      api.update = function (clock, grow) {
        var ia = 0, ib = 0, qa = new T.Quaternion(), qr = new T.Quaternion();
        st.mols.forEach(function (m, mi) {
          var lim = st.limit[m.ci], vis = lim == null ? 1 : clamp(lim - m.idx, 0, 1), gs = ease(grow * 1.4 - (mi % 17) * 0.02) * vis;
          var cen = m.c.clone().add(V(Math.sin(clock * 0.9 + m.s) * 0.05, Math.cos(clock * 1.1 + m.s * 2) * 0.05, Math.sin(clock * 0.7 + m.s * 3) * 0.05));
          qr.setFromAxisAngle(m.ax, clock * m.rate); qa.copy(qr).multiply(m.q);
          var ps = m.def.map(function (a) { return V(a[1], a[2], a[3]).applyQuaternion(qa).add(cen); });
          m.def.forEach(function (a, k) { d.position.copy(ps[k]); d.quaternion.set(0, 0, 0, 1); d.scale.setScalar(Math.max(0.0001, ATOM[a[0]].r * gs)); d.updateMatrix(); st.A.setMatrixAt(ia++, d.matrix); });
          m.bd.forEach(function (b) { var p1 = ps[b[0]], p2 = ps[b[1]], dir = p2.clone().sub(p1), len = dir.length(); d.position.copy(p1).addScaledVector(dir, 0.5); d.quaternion.setFromUnitVectors(Y, dir.normalize()); d.scale.set(0.05 * gs, Math.max(0.0001, len * gs), 0.05 * gs); d.updateMatrix(); st.B.setMatrixAt(ib++, d.matrix); });
        });
        st.A.instanceMatrix.needsUpdate = true; st.B.instanceMatrix.needsUpdate = true;
      };
      return api;
    }
    views.zo = new View('zo'); views.sz = new View('sz'); views.rx = new View('rx'); views.gs = new View('gs'); views.ch = new View('ch');
    function ph(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
    function sm(x) { return x * x * (3 - 2 * x); }
    function setLive(v, s) { var e = v.key.querySelector('.live'); if (e && e._s !== s) { e._s = s; e.textContent = s; } }
    function hexc(h) { return '#' + new T.Color(h).getHexString(); }
    var lowS = new T.IcosahedronGeometry(1, 1);
    var ASPH = new T.SphereGeometry(1, 48, 32), BONDM = new T.MeshPhysicalMaterial({ color: 0xdfe6f5, roughness: 0.25, metalness: 0.6, clearcoat: 0.6, envMapIntensity: 0.9 });
    var AT = { H: { c: 0xf2f4f8, r: 0.2, n: 'hydrogen', m: 1 }, He: { c: 0x8fe6ee, r: 0.32, n: 'helium', m: 4 }, C: { c: 0x6b7690, r: 0.3, n: 'carbon', m: 12 }, N: { c: 0x4f7cff, r: 0.28, n: 'nitrogen', m: 14 }, O: { c: 0xe5484d, r: 0.28, n: 'oxygen', m: 16 }, Ne: { c: 0xf08fc0, r: 0.32, n: 'neon', m: 20 }, Ar: { c: 0x9d8cf0, r: 0.34, n: 'argon', m: 40 }, Cu: { c: 0xd9803c, r: 0.4, n: 'copper', m: 63.5, metal: 1 }, Au: { c: 0xf2c230, r: 0.4, n: 'gold', m: 197, metal: 1 }, Al: { c: 0xc3cfe0, r: 0.4, n: 'aluminium', m: 27, metal: 1 } };
    var AM = {}; function atomMat(el) { if (AM[el]) return AM[el]; var a = AT[el], col = new T.Color(a.c).multiplyScalar(a.metal ? 0.85 : 0.72);
      return AM[el] = new T.MeshPhysicalMaterial(a.metal ? { color: col, metalness: 0.5, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 1.0 } : { color: col, metalness: 0.0, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.0 }); }
    var MD = {
      He: { n: 'Helium', a: [['He', 0, 0, 0]], b: [], f: 'He' }, Ne: { n: 'Neon', a: [['Ne', 0, 0, 0]], b: [], f: 'Ne' }, Ar: { n: 'Argon', a: [['Ar', 0, 0, 0]], b: [], f: 'Ar' }, C: { n: 'Carbon', a: [['C', 0, 0, 0]], b: [], f: 'C' }, Cu: { n: 'Copper', a: [['Cu', 0, 0, 0]], b: [], f: 'Cu' },
      H2: { n: 'Hydrogen', a: [['H', -0.3, 0, 0], ['H', 0.3, 0, 0]], b: [[0, 1, 1]], f: 'H\u2082' },
      O2: { n: 'Oxygen', a: [['O', -0.33, 0, 0], ['O', 0.33, 0, 0]], b: [[0, 1, 2]], f: 'O\u2082' },
      N2: { n: 'Nitrogen', a: [['N', -0.31, 0, 0], ['N', 0.31, 0, 0]], b: [[0, 1, 3]], f: 'N\u2082' },
      H2O: { n: 'Water', a: [['O', 0, 0.14, 0], ['H', 0.5, -0.27, 0], ['H', -0.5, -0.27, 0]], b: [[0, 1, 1], [0, 2, 1]], f: 'H\u2082O' },
      CO2: { n: 'Carbon dioxide', a: [['C', 0, 0, 0], ['O', -0.78, 0, 0], ['O', 0.78, 0, 0]], b: [[0, 1, 2], [0, 2, 2]], f: 'CO\u2082' },
      NH3: { n: 'Ammonia', a: [['N', 0, 0.18, 0], ['H', 0.55, -0.06, 0], ['H', -0.275, -0.06, 0.476], ['H', -0.275, -0.06, -0.476]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], f: 'NH\u2083' },
      CH4: { n: 'Methane', a: [['C', 0, 0, 0], ['H', 0.4, 0.4, 0.4], ['H', 0.4, -0.4, -0.4], ['H', -0.4, 0.4, -0.4], ['H', -0.4, -0.4, 0.4]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], f: 'CH\u2084' }
    };
    function molMass(k) { return MD[k].a.reduce(function (s, q) { return s + AT[q[0]].m; }, 0); }
    function bondTo(m, a, b, r) { var d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, Math.max(l, 1e-4), r); if (l > 1e-5) m.quaternion.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / l)); }
    function bondOffs(order, k) { return (k - (order - 1) / 2) * 0.12; }
    var SYM = {};
    function symSprite(s, size) { var tx = SYM[s]; if (!tx) { var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'); g.font = '800 ' + (s.length > 1 ? 70 : 88) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#0a1226'; g.strokeText(s, 64, 70); g.fillStyle = '#ffffff'; g.fillText(s, 64, 70); tx = SYM[s] = new T.CanvasTexture(c); }
      var sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.scale.setScalar(size); sp.renderOrder = 11; sp.userData.label = true; return sp; }
    /* a ball-and-stick molecule that vibrates; optional atom symbols */
    function molBuild(key, sc, sym) {
      var d = MD[key], g = new T.Group(), base = d.a.map(function (q) { return V(q[1], q[2], q[3]).multiplyScalar(sc); }), cen = V(0, 0, 0), M = { g: g, key: key, atoms: [], bonds: [], pos: base.map(function (p) { return p.clone(); }) }, k;
      base.forEach(function (p) { cen.add(p); }); cen.multiplyScalar(1 / base.length);
      d.a.forEach(function (q, j) { var m = new T.Mesh(ASPH, atomMat(q[0])); m.scale.setScalar(AT[q[0]].r * sc); m.castShadow = true; g.add(m); var dir = base[j].clone().sub(cen); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 0); else dir.normalize(); var o = { m: m, dir: dir, ph: j * 2.1 + 0.7 }; if (sym) { o.s = symSprite(q[0], AT[q[0]].r * sc * 1.9); g.add(o.s); } M.atoms.push(o); });
      d.b.forEach(function (bd) { for (k = 0; k < bd[2]; k++) { var m = new T.Mesh(cylG, BONDM); m.castShadow = true; g.add(m); M.bonds.push({ m: m, a: bd[0], b: bd[1], order: bd[2], q: k }); } });
      var R = 0; base.forEach(function (p, j) { R = Math.max(R, p.length() + AT[d.a[j][0]].r * sc); }); M.R = R + 0.05; M.sc = sc;
      M.vib = function (t, amp) { var j, p = M.pos; for (j = 0; j < base.length; j++) { var o = M.atoms[j], dd = Math.sin(t * 9 + o.ph) * amp * sc; p[j].copy(base[j]).addScaledVector(o.dir, dd); o.m.position.copy(p[j]); if (o.s) o.s.position.copy(p[j]); }
        M.bonds.forEach(function (B) { var a = p[B.a], b = p[B.b], ax = b.clone().sub(a).normalize(), pr = Math.abs(ax.z) < 0.9 ? V(0, 0, 1) : V(0, 1, 0), off = ax.clone().cross(pr).normalize().multiplyScalar(bondOffs(B.order, B.q) * sc); bondTo(B.m, a.clone().add(off), b.clone().add(off), 0.045 * sc); }); };
      M.vib(0, 0); return M;
    }
    function kindsOf(key) { var s = {}; MD[key].a.forEach(function (q) { s[q[0]] = 1; }); return Object.keys(s); }
    function legendHTML(keys, title, extra) { var s = {}; keys.forEach(function (k) { kindsOf(k).forEach(function (e) { s[e] = 1; }); });
      return '<div style="font-size:15px;color:#fff">' + title + '</div>' + Object.keys(s).map(function (e) { return '<div><i style="background:' + hexc(AT[e].c) + '"></i>' + e + ' \u2013 ' + AT[e].n + ' atom</div>'; }).join('') + (extra || '') + '<div class="live" style="margin-top:4px;color:#9fd0ff"></div>'; }
    function mlabel(key, w) { var l = wplate(MD[key].f + ' \u00b7 ' + MD[key].n, w || 2.4, '#ffd166'); return l; }
    function glowAt(v, col, sc, op) { var s = sprite(v, col, sc, true); s.visible = true; s.material.opacity = op; return s; }
    /* deterministic rigid-molecule gas simulation, stored per step so it can be scrubbed */
    function simGas(bodies, bounds, steps, dt, seed) {
      var rr = rnd(seed), out = [], i, j, s, n = bodies.length;
      for (s = 0; s < steps; s++) { var fr = new Float32Array(n * 3);
        for (i = 0; i < n; i++) { var b = bodies[i]; b.p.addScaledVector(b.v, dt);
          ['x', 'y', 'z'].forEach(function (ax, k) { var lo = bounds.lo[ax] + b.R, hi = bounds.hi[ax] - b.R; if (b.p[ax] > hi) { b.p[ax] = hi; b.v[ax] = -Math.abs(b.v[ax]); } if (b.p[ax] < lo) { b.p[ax] = lo; b.v[ax] = Math.abs(b.v[ax]); } }); }
        for (i = 0; i < n; i++) for (j = 0; j < i; j++) { var A = bodies[i], B = bodies[j], dv = A.p.clone().sub(B.p), dist = dv.length(), mn = (A.R + B.R) * 0.9;
          if (dist < mn && dist > 1e-5) { var nn = dv.multiplyScalar(1 / dist), vr = A.v.dot(nn) - B.v.dot(nn); if (vr < 0) { var mu = 2 * vr / (A.m + B.m); A.v.addScaledVector(nn, -mu * B.m); B.v.addScaledVector(nn, mu * A.m); } var push = (mn - dist) / 2; A.p.addScaledVector(nn, push); B.p.addScaledVector(nn, -push); } }
        for (i = 0; i < n; i++) { fr[i * 3] = bodies[i].p.x; fr[i * 3 + 1] = bodies[i].p.y; fr[i * 3 + 2] = bodies[i].p.z; } out.push(fr); }
      return out;
    }
    function sampleSim(sim, i, ts, dt, out) { var f = clamp(ts / dt, 0, sim.length - 1.001), k = Math.floor(f), u = f - k, a = sim[k], b = sim[k + 1]; return out.set(a[i * 3] + (b[i * 3] - a[i * 3]) * u, a[i * 3 + 1] + (b[i * 3 + 1] - a[i * 3 + 1]) * u, a[i * 3 + 2] + (b[i * 3 + 2] - a[i * 3 + 2]) * u); }
    function spinQ(axis, rate, t, q0) { return new T.Quaternion().setFromAxisAngle(axis, rate * t).multiply(q0); }
    /* ═══ 1. ZOOM INTO MATTER ═══ */
    var ZOV = views.zo, ZO = { q: 0, S: null, P: null, T: 300 }, ZOD = 32;
    var ZEL = [
      { el: 'Au', n: 'Gold', what: 'a gold ring', obj: 'Gold ring', d: 0.288, box: 0xe9b93a },
      { el: 'Cu', n: 'Copper', what: 'a copper wire', obj: 'Copper wire', d: 0.256, box: 0xcf6f38 },
      { el: 'Al', n: 'Aluminium', what: 'a sheet of aluminium foil', obj: 'Aluminium foil', d: 0.286, box: 0xb7c3d6 }];
    function buildZo() {
      var v = ZOV, E = ZEL[ZO.q], el = E.el, NX = 8, NY = 3, NZ = 4, N = NX * NY * NZ, i, j, k;
      v.clear(); lay(v, -2.45); v.group.position.y = 0; v.elev(0.3); v.size(6.0);
      /* layer 1: the object */
      var objM = new T.MeshPhysicalMaterial({ color: E.box, metalness: 0.6, roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.08, envMapIntensity: 1.2, transparent: true });
      var og = new T.Group(), base = V(0, 0, 0), F = V(0, 0, 0), geo; v.group.add(og);
      if (ZO.q === 0) { geo = new T.TorusGeometry(1.45, 0.4, 48, 120); base.set(0, -2.4 + 0.4, 0); F.set(0, 0.4, 1.45); }
      else if (ZO.q === 1) { geo = new T.CylinderGeometry(0.5, 0.5, 4.6, 56); geo.rotateZ(Math.PI / 2); base.set(0, -2.4 + 0.5, 0); F.set(0, 0.5, 0); }
      else { geo = new T.BoxGeometry(4.4, 0.07, 3.0); base.set(0, -2.4 + 0.035, 0); F.set(0, 0.035, 0.5); }
      var om = new T.Mesh(geo, objM); om.castShadow = true; if (ZO.q === 0) om.rotation.x = Math.PI / 2; og.add(om);
      if (ZO.q === 1) { for (i = -4; i <= 4; i++) { var rg = new T.Mesh(new T.TorusGeometry(0.52, 0.025, 8, 40), objM); rg.rotation.y = Math.PI / 2; rg.position.x = i * 0.5; og.add(rg); } }
      var shine = glowAt(v, 0xfff0c0, 1.0, 0.0);
      /* layer 2: a tiny block of metal that becomes atoms */
      var boxM = new T.MeshPhysicalMaterial({ color: E.box, metalness: 0.5, roughness: 0.3, clearcoat: 0.6, envMapIntensity: 1.0, transparent: true, opacity: 0 }), bx = new T.Mesh(new T.BoxGeometry(1, 1, 1), boxM); bx.castShadow = true; v.group.add(bx);
      var ps = PSet(v, ASPH, N, atomMat(el)), P = [], hi = 0, bd = 1e9, ph0 = [];
      for (i = 0; i < NX; i++) for (j = 0; j < NY; j++) for (k = 0; k < NZ; k++) { P.push(V(i - (NX - 1) / 2, j - (NY - 1) / 2, k - (NZ - 1) / 2)); ph0.push(V(Math.random() * 6, Math.random() * 6, Math.random() * 6)); }
      for (i = 0; i < N; i++) ps.col(i, 0xffffff); ps.done();
      P.forEach(function (p, q) { var dd = p.distanceTo(V(0, 0, (NZ - 1) / 2)); if (dd < bd) { bd = dd; hi = q; } });
      var syms = []; P.forEach(function (p, q) { if (p.z > (NZ - 1) / 2 - 0.1) { var sy = symSprite(el, 1); sy.userData.q = q; v.group.add(sy); syms.push(sy); } });
      var ring = new T.Mesh(new T.TorusGeometry(1, 0.03, 8, 64), new T.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0 })); ring.userData.ring = true; v.group.add(ring);
      var halo = glowAt(v, 0xffe9a0, 2.4, 0);
      var L = [E.obj + ': smooth and solid', 'A tiny piece of the metal, magnified', E.n + ' atoms packed in rows', 'One ' + E.n.toLowerCase() + ' atom (' + el + ')'].map(function (t, q) { var s = wplate(t, q === 3 ? 7.0 : 7.4, q === 3 ? '#ffd166' : '#ffffff'); s.position.set(0, 2.55, 0.5); s.material.opacity = 0; v.group.add(s); return s; });
      var bar = new T.Mesh(new T.BoxGeometry(1, 0.05, 0.05), new T.MeshBasicMaterial({ color: 0x9fd0ff })); v.group.add(bar);
      var cap1 = new T.Mesh(new T.BoxGeometry(0.04, 0.3, 0.05), bar.material), cap2 = cap1.clone(); v.group.add(cap1); v.group.add(cap2); var barL = wplate('1 nm  (about 3 atoms)', 2.6, '#9fd0ff'); v.group.add(barL);
      var flash = sprite(v, 0xffe1a0, 6, true);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Zooming into ' + E.what + '</div><div><i style="background:' + hexc(E.box) + '"></i>The metal as you see it</div><div><i style="background:' + hexc(AT[el].c) + '"></i>' + E.n + ' atoms</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Atoms shown fewer and larger than in real life</div>';
      text('zoName', E.n + ' (' + el + ')'); text('zoSize', 'About ' + E.d + ' nm across (0.' + String(E.d).split('.')[1] + ' billionths of a metre)'); text('zoCount', 'About ' + Math.round(1e6 / E.d / 1e5) / 10 + ' million atoms side by side across 1 mm'); text('zoWhy', 'Every piece of ' + E.n.toLowerCase() + ' is made of identical ' + E.n.toLowerCase() + ' atoms. The atom is the smallest unit that still behaves as ' + E.n.toLowerCase() + '.'); pressed('zo', String(ZO.q));
      var STG = ['Stage 1 of 4: the object you can see', 'Stage 2 of 4: a tiny piece of the metal', 'Stage 3 of 4: atoms packed in rows', 'Stage 4 of 4: one atom'];
      return { upd: function (t, clock) {
        var z1 = sm(ph(t, 0.1, 0.36)), sO = Math.exp(Math.log(9) * z1), spin = clock * 0.55 * (1 - sm(ph(t, 0.04, 0.12)));
        og.rotation.y = spin; var Fw = F.clone().applyAxisAngle(V(0, 1, 0), spin), Pc = V(0, -0.1, 0.4), pf = Fw.clone().add(base).lerp(Pc, z1);
        og.position.copy(pf).addScaledVector(Fw.clone().multiplyScalar(-1), sO); og.scale.setScalar(sO);
        var obA = 1 - sm(ph(t, 0.3, 0.4)); objM.opacity = obA; og.visible = obA > 0.01;
        var shA = Math.sin(Math.PI * ph(t, 0.0, 0.1)) * 0.6; shine.position.set(1.2, 0.5, 1.2); shine.scale.setScalar(2.2); shine.material.opacity = shA * (1 - z1);
        var sB = Math.exp(Math.log(0.42) + (Math.log(1.45) - Math.log(0.42)) * sm(ph(t, 0.46, 0.9))), fade = sm(ph(sB, 0.78, 1.18)), bIn = sm(ph(t, 0.3, 0.4)), dy = -2.4 + NY * sB / 2;
        boxM.opacity = bIn * (1 - fade); bx.visible = boxM.opacity > 0.01; bx.scale.set(NX * sB, NY * sB, NZ * sB); bx.position.set(0, dy, 0);
        var amp = 0.045 * Math.sqrt(ZO.T / 300) * (0.35 + 0.65 * fade), q = V(0, 0, 0);
        for (i = 0; i < N; i++) { var p = P[i], pp = ph0[i], sc = AT[el].r * sB * (0.0001 + fade * 0.9999 * (fade < 0.02 ? 0 : 1)); if (i === hi) sc *= 1 + 0.2 * sm(ph(t, 0.88, 0.95)) * (0.75 + 0.25 * Math.sin(clock * 5));
          q.set(p.x * sB + Math.sin(clock * 11 + pp.x) * amp * sB, p.y * sB + Math.sin(clock * 12 + pp.y) * amp * sB + dy, p.z * sB + Math.sin(clock * 10 + pp.z) * amp * sB); ps.set(i, q, sc); } ps.done();
        syms.forEach(function (sy) { var p = P[sy.userData.q]; sy.position.set(p.x * sB, p.y * sB + dy, p.z * sB + AT[el].r * sB * 0.95); sy.scale.setScalar(AT[el].r * sB * 1.7); sy.material.opacity = sm(ph(fade, 0.5, 1)) * 0.95; });
        var ap = P[hi].clone().multiplyScalar(sB); ap.y += dy; var ra = AT[el].r * sB * 1.45, on = sm(ph(t, 0.88, 0.96));
        ring.position.copy(ap); ring.scale.setScalar(ra * (1 + 0.04 * Math.sin(clock * 4))); ring.material.opacity = 0.95 * on; halo.position.copy(ap); halo.scale.setScalar(ra * 3.2); halo.material.opacity = 0.5 * on;
        var fl = Math.sin(Math.PI * ph(t, 0.34, 0.5)); flash.visible = fl > 0.01; flash.material.opacity = 0.8 * fl; flash.position.set(0, -0.3, 0.6); flash.scale.setScalar(4 + 3 * fl);
        var stage = t < 0.34 ? 0 : t < 0.48 ? 1 : t < 0.86 ? 2 : 3, ops = [1 - sm(ph(t, 0.3, 0.36)), sm(ph(t, 0.36, 0.42)) * (1 - sm(ph(t, 0.5, 0.56))), sm(ph(t, 0.52, 0.6)) * (1 - sm(ph(t, 0.84, 0.88))), sm(ph(t, 0.88, 0.94))];
        L.forEach(function (s, qq) { s.material.opacity = ops[qq]; s.visible = ops[qq] > 0.02; if (qq === 3) s.position.set(ap.x, ap.y + ra + 0.55, ap.z + 0.3); });
        var onb = sm(ph(fade, 0.4, 0.9)), bl = sB / E.d; bar.visible = cap1.visible = cap2.visible = barL.visible = onb > 0.05; var by = dy - NY * sB / 2 + 0.0 - 0.0; bar.scale.x = bl; bar.position.set(0, -2.28, 2.2 * sB * 0.6 + 0.8); cap1.position.set(-bl / 2, -2.28, bar.position.z); cap2.position.set(bl / 2, -2.28, bar.position.z); barL.position.set(0, -2.0, bar.position.z); barL.material.opacity = onb;
        var mag = Math.pow(10, 8 * sm(ph(t, 0.1, 0.9))), wid = Math.pow(10, -1 - 8 * sm(ph(t, 0.1, 0.9)));
        function fmt(m) { return m >= 1e-2 ? (m * 100).toFixed(0) + ' cm' : m >= 1e-3 ? (m * 1e3).toFixed(0) + ' mm' : m >= 1e-6 ? (m * 1e6).toFixed(0) + ' \u00b5m' : (m * 1e9).toFixed(m >= 1e-8 ? 0 : 1) + ' nm'; }
        setLive(v, 'Width of view: ' + fmt(wid) + '  \u00b7  Magnified \u00d7' + (mag >= 1e6 ? (mag / 1e6).toFixed(0) + ' million' : Math.round(mag).toLocaleString('en-IN')));
        text('zoStage', STG[stage]); return stage;
      } };
    }
    function loadZo() { ZO.S = buildZo(); }
    ZO.P = Player(ZOV, 'zo', { dur: function () { return ZOD; }, apply: function (t, dt, cl) { ZO.S.upd(t, cl); ZOV.group.rotation.set(0.02, 0.06 * Math.sin(cl * 0.25), 0);
        ZOV.cap(t < 0.1 ? 'This looks like one smooth, solid piece of metal. What is it really made of?' : t < 0.34 ? 'Zoom in on the surface. We magnify it more and more.' : t < 0.48 ? 'At very high magnification the smooth metal begins to show its structure.' : t < 0.7 ? 'It is made of tiny round particles packed in neat rows. These are atoms.' : t < 0.86 ? 'All the atoms in this metal are the same kind. Together they make the whole piece. See how they vibrate.' : 'One atom: the smallest unit of the element that still keeps its identity.'); },
      next: function () { ZO.P.restart(); } });
    $$('[data-zo]').forEach(function (b) { b.onclick = function () { ZO.P.manual(); ZO.q = +b.dataset.zo; loadZo(); ZO.P.restart(); }; });
    $('#zoT').oninput = function () { ZO.T = +this.value; text('zoTOut', ZO.T + ' K'); fillRange(this); }; fillRange($('#zoT'));
    ZOV.setIntro('Drag to rotate · scroll or pinch to zoom · press play to zoom into the metal');
    ZOV.lazy = loadZo;
    /* ═══ 2. HOW SMALL IS AN ATOM ═══ */
    var SZV = views.sz, SZ = { sel: -1, S: null, P: null }, SZD = 30;
    var SZI = [
      { n: 'Human hair', sz: '50 \u00b5m wide', cnt: '170,000', note: 'A hair is about 50 millionths of a metre wide. About 170,000 atoms side by side would span its width.', col: '#d9b38c' },
      { n: 'Red blood cell', sz: '7 \u00b5m wide', cnt: '24,000', note: 'A red blood cell is about 7 millionths of a metre across. About 24,000 atoms fit across it.', col: '#ff8a8a' },
      { n: 'Bacterium', sz: '2 \u00b5m long', cnt: '7,000', note: 'A typical bacterium is about 2 millionths of a metre long. About 7,000 atoms fit along it.', col: '#8fe58f' },
      { n: 'Virus', sz: '100 nm wide', cnt: '350', note: 'A virus is about 100 billionths of a metre across. Only about 350 atoms fit across it.', col: '#c4b0ff' },
      { n: 'DNA helix', sz: '2 nm wide', cnt: '7', note: 'The DNA double helix is about 2 billionths of a metre wide. Only about 7 atoms fit across it.', col: '#9fd0ff' },
      { n: 'An atom', sz: '0.3 nm wide', cnt: '1', note: 'An atom is about 0.3 billionths of a metre (3 \u00d7 10\u207b\u00b9\u2070 m) across. It is the basic unit of matter.', col: '#ffd166' }];
    function szModel(k) {
      var g = new T.Group(), i;
      if (k === 0) { var h = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 2.0, 24), new T.MeshPhysicalMaterial({ color: 0x4a3322, roughness: 0.35, clearcoat: 0.8, envMapIntensity: 0.8 })); h.rotation.z = Math.PI / 2; h.castShadow = true; g.add(h); for (i = -3; i <= 3; i++) { var sc = new T.Mesh(new T.TorusGeometry(0.175, 0.012, 6, 24), new T.MeshBasicMaterial({ color: 0x6a4a30 })); sc.rotation.y = Math.PI / 2; sc.position.x = i * 0.3; g.add(sc); } g.userData.r = 1.0; }
      else if (k === 1) { var r = new T.Mesh(new T.LatheGeometry([[0, -0.1], [0.22, -0.13], [0.45, -0.22], [0.68, -0.28], [0.85, -0.2], [0.92, -0.08], [0.92, 0.0], [0.92, 0.08], [0.85, 0.2], [0.68, 0.28], [0.45, 0.22], [0.22, 0.13], [0, 0.1]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 48), new T.MeshPhysicalMaterial({ color: 0xb01d28, roughness: 0.3, clearcoat: 1, envMapIntensity: 0.9, side: T.DoubleSide })); r.rotation.x = 0.5; r.castShadow = true; g.add(r); g.userData.r = 0.9; }
      else if (k === 2) { var m = new T.MeshPhysicalMaterial({ color: 0x3fae4a, roughness: 0.3, clearcoat: 0.8, envMapIntensity: 0.8 }), c = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 1.0, 32), m); c.rotation.z = Math.PI / 2; c.castShadow = true; g.add(c); [-0.5, 0.5].forEach(function (x) { var s = new T.Mesh(ASPH, m); s.scale.setScalar(0.3); s.position.x = x; g.add(s); });
        var pts = []; for (i = 0; i <= 20; i++) pts.push(V(0.75 + i * 0.05, Math.sin(i * 0.6) * 0.12, Math.cos(i * 0.6) * 0.12)); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.025, 6), m)); g.userData.r = 1.0; }
      else if (k === 3) { var vm = new T.MeshPhysicalMaterial({ color: 0x8366e8, roughness: 0.3, clearcoat: 0.8, envMapIntensity: 0.9 }), ic = new T.IcosahedronGeometry(0.5, 1), core = new T.Mesh(ic, vm); core.castShadow = true; g.add(core);
        var ico = new T.IcosahedronGeometry(1, 0), pa = ico.attributes.position; for (i = 0; i < pa.count; i += 1) { var d = V(pa.getX(i), pa.getY(i), pa.getZ(i)).normalize(); if (g.children.some(function (q) { return q.userData.dir && q.userData.dir.distanceTo(d) < 0.01; })) continue; var sp = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.4, 8), BONDM); sp.userData.dir = d; sp.position.copy(d).multiplyScalar(0.65); sp.quaternion.setFromUnitVectors(V(0, 1, 0), d); g.add(sp); var tip = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xffd166, roughness: 0.3, clearcoat: 0.8 })); tip.scale.setScalar(0.1); tip.position.copy(d).multiplyScalar(0.86); g.add(tip); } g.userData.r = 0.95; }
      else if (k === 4) { var ma = new T.MeshPhysicalMaterial({ color: 0x4f9dff, roughness: 0.25, clearcoat: 1 }), mb = new T.MeshPhysicalMaterial({ color: 0xff7a7a, roughness: 0.25, clearcoat: 1 });
        for (i = 0; i < 26; i++) { var a = i * 0.62, y = -1.0 + i * 0.08, p1 = V(Math.cos(a) * 0.32, y, Math.sin(a) * 0.32), p2 = V(Math.cos(a + Math.PI) * 0.32, y, Math.sin(a + Math.PI) * 0.32), s1 = new T.Mesh(ASPH, ma), s2 = new T.Mesh(ASPH, mb); s1.scale.setScalar(0.075); s2.scale.setScalar(0.075); s1.position.copy(p1); s2.position.copy(p2); g.add(s1); g.add(s2); if (i % 2 === 0) { var rg = new T.Mesh(cylG, BONDM); bondTo(rg, p1, p2, 0.02); g.add(rg); } } g.userData.r = 1.05; }
      else { var am = new T.Mesh(ASPH, atomMat('Au')); am.scale.setScalar(0.5); am.castShadow = true; g.add(am); var gg = sprite({ group: g }, 0xffd166, 2.2, true); gg.visible = true; gg.material.opacity = 0.4; g.userData.r = 0.55; }
      return g;
    }
    function buildSz() {
      var v = SZV, i, X = [-3.7, 0, 3.7, -3.7, 0, 3.7], Z = [1.5, 1.5, 1.5, -1.9, -1.9, -1.9], items = [];
      v.clear(); lay(v, -2.3); v.group.position.y = 0; v.elev(0.5); v.size(6.0);
      SZI.forEach(function (it, k) {
        var ped = new T.Mesh(new T.CylinderGeometry(0.95, 1.05, 0.34, 48), new T.MeshPhysicalMaterial({ color: 0x182544, metalness: 0.7, roughness: 0.25, clearcoat: 0.6, emissive: 0x000000, envMapIntensity: 1.0 })); ped.position.set(X[k], -2.12, Z[k]); ped.castShadow = true; v.group.add(ped);
        var mod = szModel(k); mod.position.set(X[k], -0.85, Z[k]); mod.scale.setScalar(1.05); v.group.add(mod); var pick = new T.Mesh(new T.SphereGeometry(1.1, 8, 6), new T.MeshBasicMaterial({ visible: false })); pick.position.set(X[k], -0.85, Z[k]); pick.userData.info = it.n + ': ' + it.sz; pick.userData.idx = k; v.group.add(pick);
        var n1 = wplate((k + 1) + ' · ' + it.n, 3.0, '#ffffff'); n1.position.set(X[k], -2.25, Z[k] + 1.3); v.group.add(n1); var n2 = wplate(it.sz, 4.4, it.col); n2.position.set(X[k], -2.52, Z[k] + 1.3); v.group.add(n2);
        var n3 = wplate(k === 5 ? '1 atom' : '\u2248 ' + it.cnt + ' atoms across', 4.4, '#9fd0ff'); n3.position.set(X[k], -2.79, Z[k] + 1.3); v.group.add(n3);
        var gl = glowAt(v, new T.Color(it.col).getHex(), 2.6, 0); gl.position.set(X[k], -0.85, Z[k] - 0.4);
        items.push({ ped: ped, mod: mod, gl: gl, n: [n1, n2, n3], x: X[k], z: Z[k] });
      });
      var scan = new T.Mesh(new T.TorusGeometry(1.2, 0.035, 8, 64), new T.MeshBasicMaterial({ color: 0xffd166 })); scan.userData.ring = true; v.group.add(scan);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">From a hair to an atom</div><div style="font-size:12px;color:#ffd166">Tap any object to read about it</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      v.onTap = function (o) { if (o.userData.idx != null) { SZ.P.manual(); SZ.P.playing = false; SZ.sel = o.userData.idx; } };
      return { items: items, scan: scan, cur: -1, upd: function (t, clock) {
        var k = SZ.sel >= 0 ? SZ.sel : Math.min(5, Math.floor(t * 6 * 0.999)), self = this;
        items.forEach(function (it, q) { var on = q === k; it.mod.rotation.y = clock * 0.6 + q; it.mod.rotation.x = q === 4 ? 0 : Math.sin(clock * 0.5 + q) * 0.12; var tgt = on ? 1.4 : 1.05; it.mod.scale.x += (tgt - it.mod.scale.x) * 0.12; it.mod.scale.setScalar(it.mod.scale.x); it.mod.position.y = -0.85 + (on ? 0.12 + 0.06 * Math.sin(clock * 2.2) : 0); it.gl.material.opacity += ((on ? 0.55 : 0) - it.gl.material.opacity) * 0.12; it.ped.material.emissive.setHex(on ? 0x203a78 : 0x000000); it.n.forEach(function (s, si) { s.material.opacity += ((on ? 1 : si ? 0 : 0.6) - s.material.opacity) * 0.15; }); });
        scan.position.set(items[k].x, -0.85, items[k].z + 0.1); scan.scale.setScalar(1 + 0.05 * Math.sin(clock * 4)); scan.material.opacity = 1;
        if (self.cur !== k) { self.cur = k; var it = SZI[k]; text('szName', it.n); text('szSize', it.sz); text('szCount', k === 5 ? 'This is one atom' : 'About ' + it.cnt + ' atoms side by side'); text('szNote', it.note); }
        setLive(v, SZI[k].n + ' \u00b7 ' + SZI[k].sz);
      } };
    }
    function loadSz() { SZ.S = buildSz(); }
    SZ.P = Player(SZV, 'sz', { dur: function () { return SZD; }, apply: function (t, dt, cl) { if (SZ.sel >= 0 && SZ.P.playing) SZ.sel = -1; SZ.S.upd(t, cl); SZV.group.rotation.set(0.02, 0.04 * Math.sin(cl * 0.3), 0);
        var k = SZ.sel >= 0 ? SZ.sel : Math.min(5, Math.floor(t * 6 * 0.999)); SZV.cap(k === 5 ? 'Atoms are far smaller than anything we can see. All matter is built from them.' : 'Each step is much smaller than the one before. But even the smallest of these is made of many atoms.'); },
      next: function () { SZ.P.restart(); } });
    SZV.setIntro('Tap an object to learn about it · drag to rotate · press play for a tour');
    SZV.lazy = loadSz;
    /* ═══ 3. ATOMS IN A CHEMICAL REACTION (conservation of mass) ═══ */
    var RXV = views.rx, RX = { q: 0, T: 300, S: null, P: null }, RXD = 30;
    var RXR = [
      { n: 'Hydrogen + oxygen \u2192 water', eq: '2 H\u2082 + O\u2082 \u2192 2 H\u2082O', re: ['H2', 'H2', 'O2'], pr: ['H2O', 'H2O'], law: 'Water always has hydrogen and oxygen in the mass ratio 1 : 8 (2 u of H to 16 u of O in each molecule).', why: 'The hydrogen and oxygen atoms are only rearranged into new groups. No atom is made or lost, so 4 H and 2 O are present before and after.' },
      { n: 'Carbon + oxygen \u2192 carbon dioxide', eq: 'C + O\u2082 \u2192 CO\u2082', re: ['C', 'O2'], pr: ['CO2'], law: 'Carbon dioxide always has carbon and oxygen in the mass ratio 3 : 8 (12 u of C to 32 u of O).', why: 'The two oxygen atoms leave each other and join the carbon atom. The same 1 C and 2 O are present before and after.' },
      { n: 'Nitrogen + hydrogen \u2192 ammonia', eq: 'N\u2082 + 3 H\u2082 \u2192 2 NH\u2083', re: ['N2', 'H2', 'H2', 'H2'], pr: ['NH3', 'NH3'], law: 'Ammonia always has nitrogen and hydrogen in the mass ratio 14 : 3 (14 u of N to 3 u of H in each molecule).', why: 'The nitrogen atoms and hydrogen atoms regroup into ammonia. The same 2 N and 6 H are present before and after.' }
    ];
    function countStr(keys) { var c = {}, o = []; keys.forEach(function (k) { MD[k].a.forEach(function (q) { c[q[0]] = (c[q[0]] || 0) + 1; }); }); Object.keys(c).forEach(function (e) { o.push(c[e] + ' ' + e); }); return o.join(', ') + ' (' + Object.keys(c).reduce(function (s, e) { return s + c[e]; }, 0) + ' atoms)'; }
    function massOf(keys) { return keys.reduce(function (s, k) { return s + molMass(k); }, 0); }
    function molR(key, K) { var R = 0; MD[key].a.forEach(function (q) { R = Math.max(R, V(q[1], q[2], q[3]).length() * K + AT[q[0]].r * K); }); return R + 0.08; }
    function buildRx() {
      var v = RXV, R = RXR[RX.q], rr = rnd(2203 + RX.q * 11), K = 1.1, i, j, nr = R.re.length, np = R.pr.length, TA = 0.38, T0 = 0.5, T1 = 0.64, T2 = 0.72, DT = 1 / 40, C0 = V(0, -0.1, 0);
      v.clear(); lay(v, -2.4); v.group.position.y = 0; v.elev(0.26); v.size(6.0);
      /* balance */
      var bal = new T.Mesh(new T.BoxGeometry(9.2, 0.42, 4.0), new T.MeshPhysicalMaterial({ color: 0x1c2638, metalness: 0.8, roughness: 0.3, clearcoat: 0.6, envMapIntensity: 1.0 })); bal.position.set(0, -2.17, 0); bal.castShadow = true; v.group.add(bal);
      var dc = document.createElement('canvas'); dc.width = 512; dc.height = 128; var dg = dc.getContext('2d'), mass = massOf(R.re); dg.fillStyle = '#05140d'; dg.fillRect(0, 0, 512, 128); dg.fillStyle = '#6fe69a'; dg.font = '700 30px monospace'; dg.fillText('TOTAL MASS', 22, 40); dg.font = '800 62px monospace'; dg.textAlign = 'right'; dg.fillText(mass + ' u', 490, 105);
      var disp = new T.Mesh(new T.PlaneGeometry(2.9, 0.34 * 0.97), new T.MeshBasicMaterial({ map: new T.CanvasTexture(dc) })); disp.position.set(0, -2.17, 2.011); v.group.add(disp);
      var W = 3.5, Y0 = -1.95, Y1 = 1.5, Dz = 1.55, lo = { x: -W, y: Y0, z: -Dz }, hi = { x: W, y: Y1, z: Dz };
      var cg = new T.BoxGeometry(2 * W, Y1 - Y0, 2 * Dz), ves = new T.Mesh(cg, new T.MeshPhysicalMaterial({ color: 0x9cc4ee, transparent: true, opacity: 0.07, roughness: 0.02, depthWrite: false, envMapIntensity: 1.5, side: T.DoubleSide })); ves.position.set(0, (Y0 + Y1) / 2, 0); ves.renderOrder = 1; v.group.add(ves);
      var ve = new T.LineSegments(new T.EdgesGeometry(cg), new T.LineBasicMaterial({ color: 0x7fb0ff })); ve.position.copy(ves.position); v.group.add(ve);
      var lid = new T.Mesh(new T.BoxGeometry(2 * W + 0.3, 0.14, 2 * Dz + 0.3), new T.MeshPhysicalMaterial({ color: 0xaecbe8, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false })); lid.position.set(0, Y1 + 0.07, 0); v.group.add(lid);
      /* molecules */
      var rm = [], pm = [], atoms = [], bonds = [], ax = function () { return V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(); };
      R.re.forEach(function (key) { var m = { key: key, R: molR(key, K), mass: molMass(key), q0: new T.Quaternion().setFromEuler(new T.Euler(rr() * 6, rr() * 6, rr() * 6)), axis: ax(), rate: 0.8 + rr() * 1.4, atoms: [] }; rm.push(m); });
      /* sim A (reactants) */
      var bodies = [], tries;
      rm.forEach(function (m, mi) { var p, ok; for (tries = 0; tries < 200; tries++) { p = V(lo.x + m.R + rr() * (2 * W - 2 * m.R), lo.y + m.R + rr() * (Y1 - Y0 - 2 * m.R), (rr() - 0.5) * 2 * Math.max(0, Dz - m.R)); ok = bodies.every(function (b) { return b.p.distanceTo(p) > b.R + m.R + 0.1; }); if (ok) break; }
        var sp = 1.55 * Math.sqrt(16 / m.mass); bodies.push({ p: p, v: ax().multiplyScalar(sp), R: m.R, m: m.mass }); });
      var simA = simGas(bodies, { lo: lo, hi: hi }, 40 * 26, DT, 5);
      /* meeting points */
      rm.forEach(function (m, mi) { var a = mi / nr * 6.283 + 0.5, rad = nr === 1 ? 0 : 1.15; m.meet = V(Math.cos(a) * rad * 1.15, C0.y + Math.sin(a) * rad * 0.8, Math.sin(a * 2) * 0.3); });
      R.pr.forEach(function (key, mi) { var a = mi / np * 6.283 + 1.6, rad = np === 1 ? 0 : 0.95; pm.push({ key: key, R: molR(key, K), mass: molMass(key), meet: V(Math.cos(a) * rad * 1.2, C0.y + Math.sin(a) * rad * 0.8, Math.sin(a) * 0.2), q0: new T.Quaternion().setFromEuler(new T.Euler(0.3 + mi, 0.6, 0.2)), axis: ax(), rate: 0.7 + rr() * 0.8, atoms: [] }); });
      var bodiesB = pm.map(function (m) { var d = m.meet.clone().sub(C0); if (d.lengthSq() < 0.01) d.set(1, 0.2, 0); d.normalize(); return { p: m.meet.clone(), v: d.multiplyScalar(1.4).add(ax().multiplyScalar(0.5)), R: m.R, m: m.mass }; });
      var simB = simGas(bodiesB, { lo: lo, hi: hi }, 40 * 18, DT, 9);
      /* atoms */
      function mkAtom(el, mol) { var m = new T.Mesh(ASPH, atomMat(el)); m.scale.setScalar(AT[el].r * K); m.castShadow = true; v.group.add(m); var s = symSprite(el, AT[el].r * K * 1.9); v.group.add(s); return { el: el, mesh: m, sym: s, mol: mol, pos: V(0, 0, 0) }; }
      rm.forEach(function (mol) { MD[mol.key].a.forEach(function (q, a) { var A = mkAtom(q[0], mol); A.loc = V(q[1], q[2], q[3]).multiplyScalar(K); mol.atoms.push(A); atoms.push(A); }); });
      var used = {}; pm.forEach(function (pmo) { MD[pmo.key].a.forEach(function (q, b) { var best = -1, bd = 1e9; atoms.forEach(function (A, ai) { if (!used[ai] && A.el === q[0]) { var d = A.mol.meet.distanceTo(pmo.meet); if (d < bd) { bd = d; best = ai; } } }); used[best] = 1; atoms[best].pm = pmo; atoms[best].ploc = V(q[1], q[2], q[3]).multiplyScalar(K); pmo.atoms[b] = atoms[best]; }); });
      function mkBonds(mol, kind) { MD[mol.key].b.forEach(function (bd) { for (var q = 0; q < bd[2]; q++) { var m = new T.Mesh(cylG, BONDM); m.castShadow = true; m.visible = false; v.group.add(m); bonds.push({ m: m, kind: kind, mol: mol, a: bd[0], b: bd[1], order: bd[2], q: q }); } }); }
      rm.forEach(function (m) { mkBonds(m, 0); }); pm.forEach(function (m) { mkBonds(m, 1); });
      /* labels */
      rm.forEach(function (m) { m.lab = mlabel(m.key, 3.4); v.group.add(m.lab); }); pm.forEach(function (m) { m.lab = mlabel(m.key, 3.4); m.lab.material.opacity = 0; v.group.add(m.lab); });
      var eq = wplate(R.eq, 6.4, '#ffffff'); eq.position.set(0, 2.55, 0.5); v.group.add(eq); var sl = wplate('Sealed chamber on a balance: nothing can enter or leave', 6.4, '#9fd0ff'); sl.position.set(0, -2.95, 2.0); v.group.add(sl);
      /* effects */
      var flash = sprite(v, 0xffd27a, 3, true), flash2 = sprite(v, 0xff8a3a, 5, true); flash.position.copy(C0); flash2.position.copy(C0);
      var shock = new T.Mesh(new T.RingGeometry(0.92, 1.0, 72), new T.MeshBasicMaterial({ color: 0xffa95a, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })); shock.userData.ring = true; shock.position.copy(C0); v.group.add(shock);
      var NS = 44, sp = PSet(v, lowS, NS, new T.MeshBasicMaterial({ color: 0xffb060 })), SD = []; sp.m.castShadow = false; for (i = 0; i < NS; i++) { sp.col(i, i % 3 ? 0xffb060 : 0xffe9a0); SD.push({ d: ax(), s: 1.8 + rr() * 3.2 }); } sp.done();
      var pl = new T.PointLight(0xffa040, 0, 12); pl.position.copy(C0); v.group.add(pl);
      v.key.innerHTML = legendHTML(R.re.concat(R.pr), 'Atoms in a chemical reaction', '<div style="font-size:12px;color:#ffd166;margin-top:3px">' + R.eq + '</div>');
      text('rxName', R.n); text('rxBefore', countStr(R.re)); text('rxAfter', countStr(R.pr)); text('rxMass', 'Before: ' + massOf(R.re) + ' u  \u00b7  After: ' + massOf(R.pr) + ' u'); text('rxLaw', R.law); text('rxWhy', R.why); pressed('rx', String(RX.q));
      var tmp = V(0, 0, 0), qa = new T.Quaternion();
      function rPose(mi, t, clock) { var m = rm[mi], k = Math.sqrt(RX.T / 300), te = Math.min(t, T0), tsim = t * RXD * k, c = V(0, 0, 0);
        if (te <= TA) sampleSim(simA, mi, te * RXD * k, DT, c); else { var c0 = V(0, 0, 0); sampleSim(simA, mi, TA * RXD * k, DT, c0); c.copy(c0).lerp(m.meet, sm(ph(te, TA, T0))); }
        c.y += 0.0; return { c: c, q: spinQ(m.axis, m.rate * (1 + 2.5 * sm(ph(te, TA, T0))), Math.min(tsim, T0 * RXD * k), m.q0) }; }
      function pPose(mi, t) { var m = pm[mi], k = Math.sqrt(RX.T / 300), ts = Math.max(0, (t - T2)) * RXD * k, c = V(0, 0, 0); sampleSim(simB, mi, ts, DT, c); return { c: c, q: spinQ(m.axis, m.rate, ts, m.q0) }; }
      return { upd: function (t, clock) {
        var ai, bump = Math.sin(Math.PI * ph(t, T0 - 0.05, T2)), jit = 0.015 + 0.2 * Math.sin(Math.PI * ph(t, T0 - 0.07, T0 + 0.13));
        var rp = rm.map(function (m, mi) { return rPose(mi, Math.min(t, T0), clock); }), p0 = rm.map(function (m, mi) { return rPose(mi, T0, clock); });
        atoms.forEach(function (A, ai2) {
          var pos, mi = rm.indexOf(A.mol);
          if (t <= T0) pos = A.loc.clone().applyQuaternion(rp[mi].q).add(rp[mi].c);
          else { var pi = pm.indexOf(A.pm), P0 = A.loc.clone().applyQuaternion(p0[mi].q).add(p0[mi].c), Qp = A.ploc.clone().applyQuaternion(A.pm.q0).add(A.pm.meet), u = sm(ph(t, T0 + 0.03, T1));
            if (t >= T2) { var pp = pPose(pi, t); pos = A.ploc.clone().applyQuaternion(pp.q).add(pp.c); }
            else { pos = P0.lerp(Qp, u); pos.y += Math.sin(u * Math.PI) * 0.7; pos.z += Math.sin(u * Math.PI) * (ai2 % 2 ? 0.45 : -0.45); } }
          pos.x += Math.sin(clock * 53 + ai2 * 1.7) * jit; pos.y += Math.sin(clock * 47 + ai2 * 2.3) * jit; pos.z += Math.sin(clock * 61 + ai2) * jit * 0.6;
          A.pos.copy(pos); A.mesh.position.copy(pos); A.sym.position.copy(pos);
        });
        bonds.forEach(function (B) {
          var f = B.kind === 0 ? (t < T0 ? 1 : 1 - sm(ph(t, T0, T0 + 0.07))) : sm(ph(t, T1 - 0.02, T2 - 0.01)); B.m.visible = f > 0.02; if (!B.m.visible) return;
          var a = B.mol.atoms[B.a].pos, b = B.mol.atoms[B.b].pos, axv = b.clone().sub(a).normalize(), pr = Math.abs(axv.z) < 0.9 ? V(0, 0, 1) : V(0, 1, 0), off = axv.clone().cross(pr).normalize().multiplyScalar(bondOffs(B.order, B.q) * K);
          bondTo(B.m, a.clone().add(off), b.clone().add(off), 0.045 * K * f); });
        rm.forEach(function (m, mi) { var o = 1 - sm(ph(t, T0 - 0.1, T0 - 0.04)); m.lab.visible = o > 0.02; m.lab.material.opacity = o; m.lab.position.copy(rp[mi].c).add(V(0, m.R + 0.5, 0)); });
        pm.forEach(function (m, mi) { var o = sm(ph(t, T2 + 0.03, T2 + 0.09)), pp = pPose(mi, Math.max(t, T2)); m.lab.visible = o > 0.02; m.lab.material.opacity = o; m.lab.position.copy(pp.c).add(V(0, m.R + 0.5, 0)); });
        flash.material.opacity = 0.9 * bump; flash2.material.opacity = 0.5 * bump; flash.visible = flash2.visible = bump > 0.02; flash.scale.setScalar(2 + 2.5 * bump); flash2.scale.setScalar(3.5 + 3 * bump); pl.intensity = 5 * bump;
        var su = ph(t, T1 - 0.03, T2 + 0.12); shock.scale.setScalar(0.6 + 3.4 * sm(su)); shock.material.opacity = su > 0 && su < 1 ? 0.8 * (1 - su) : 0; shock.visible = shock.material.opacity > 0.01;
        var ts = (t - (T0 + 0.02)) * RXD; for (ai = 0; ai < NS; ai++) { var d = SD[ai], r = d.s * (1 - Math.exp(-Math.max(ts, 0) * 1.1)), s = ts > 0 && ts < 5 ? 0.075 * (1 - ts / 5) : 0.0001; tmp.copy(C0).addScaledVector(d.d, r); tmp.x = clamp(tmp.x, -W + 0.1, W - 0.1); tmp.y = clamp(tmp.y, Y0 + 0.1, Y1 - 0.1); tmp.z = clamp(tmp.z, -Dz + 0.1, Dz - 0.1); sp.set(ai, tmp, s); } sp.done();
        ve.material.color.setRGB(0.5 + 0.5 * bump, 0.69 - 0.15 * bump, 1 - 0.6 * bump);
        var cnt = {}; atoms.forEach(function (A) { cnt[A.el] = (cnt[A.el] || 0) + 1; }); var s2 = Object.keys(cnt).map(function (e) { return e + ' ' + cnt[e]; }).join(' \u00b7 ');
        setLive(v, (t < TA ? 'Molecules move and collide' : t < T0 ? 'Molecules gather and collide' : t < T1 ? 'Bonds break, atoms move' : t < T2 ? 'New bonds form' : 'New molecules formed') + '  \u00b7  Atoms: ' + atoms.length + ' (' + s2 + ')  \u00b7  Mass: ' + mass + ' u');
      } };
    }
    function loadRx() { RX.S = buildRx(); }
    RX.P = Player(RXV, 'rx', { dur: function () { return RXD; }, apply: function (t, dt, cl) { RX.S.upd(t, cl); RXV.group.rotation.set(0.02, 0.04 * Math.sin(cl * 0.25), 0);
        RXV.cap(t < 0.36 ? 'The reactant molecules move at random and bounce off each other and the walls.' : t < 0.5 ? 'The molecules gather and collide with enough energy to react.' : t < 0.62 ? 'The old bonds break. The atoms themselves do not change.' : t < 0.72 ? 'The same atoms join in a new way. New bonds form and energy is released.' : 'New molecules have formed. Count the atoms and read the balance: nothing was created or lost.'); },
      next: function () { RX.P.restart(); } });
    $$('[data-rx]').forEach(function (b) { b.onclick = function () { RX.P.manual(); RX.q = +b.dataset.rx; loadRx(); RX.P.restart(); }; });
    $('#rxT').oninput = function () { RX.T = +this.value; text('rxTOut', RX.T + ' K'); fillRange(this); }; fillRange($('#rxT'));
    RXV.setIntro('Drag to rotate · scroll or pinch to zoom · press play to watch the atoms regroup');
    RXV.lazy = loadRx;
    /* ═══ shared quiz helper for the lens tabs ═══ */
    function LensQuiz(o) {
      var Q = { i: 0, ans: false, wrong: false, done: 0, first: 0, auto: true, since: 0, hold: 0, shake: 0, clock: 0 };
      Q.cur = function () { return o.list[(Q.i * o.stride) % o.list.length]; };
      Q.read = function () { var s = Q.cur(); o.reads(s, Q); text(o.id + 'Score', Q.done ? Q.first + ' of ' + Q.done + ' right on the first try' : 'No sample finished yet'); text(o.id + 'Why', Q.ans ? s.why : 'Shown after you answer'); };
      Q.build = function () { Q.ans = false; Q.wrong = false; Q.since = 0; Q.hold = 0; o.build(Q.cur(), Q); $$('[data-' + o.attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); text(o.id + 'Res', o.prompt); Q.read(); };
      Q.reveal = function (byUser) { if (Q.ans) return; Q.ans = true; Q.hold = 0; Q.done++; if (byUser && !Q.wrong) Q.first++; var s = Q.cur(), b = $$('[data-' + o.attr + ']')[s.a]; if (b) b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', byUser ? (Q.wrong ? 'Correct, after a retry: ' + o.names[s.a].toLowerCase() + '.' : 'Correct! The answer: ' + o.names[s.a].toLowerCase() + '.') : 'The answer: ' + o.names[s.a].toLowerCase() + '.'); Q.read(); o.after && o.after(s, Q); };
      Q.next = function () { Q.i++; Q.build(); };
      Q.man = function () { Q.auto = false; toggle($('#' + o.id + 'Auto'), false, 'Demo'); };
      $$('[data-' + o.attr + ']').forEach(function (b, k) { b.onclick = function () { Q.man(); if (Q.ans) return; if (k === Q.cur().a) Q.reveal(true); else { Q.wrong = true; Q.shake = 1; b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', 'That is not the right choice here. Think again and try another one.'); } }; });
      $('#' + o.id + 'Next').onclick = function () { Q.man(); if (!Q.ans) Q.done++; Q.next(); };
      $('#' + o.id + 'Show').onclick = function () { Q.man(); Q.reveal(false); };
      $('#' + o.id + 'Auto').onclick = function () { Q.auto = !Q.auto; toggle(this, Q.auto, 'Demo'); Q.since = 0; };
      Q.step = function (dt, v) {
        Q.clock += dt; Q.since += dt; Q.shake = Math.max(0, Q.shake - dt * 2.2); if (Q.ans) Q.hold += dt;
        if (Q.auto) { if (!Q.ans && Q.since > 7) Q.reveal(false); else if (Q.ans && Q.hold > 5) Q.next(); v.prog(Q.ans ? Q.hold / 5 : Q.since / 7); } else v.prog(0);
        v.group.position.set(Q.shake * 0.16 * Math.sin(Q.clock * 45), 0.1, 0);
      };
      return Q;
    }
    /* ═══ 4. ATOMS AND MOLECULES IN A GAS ═══ */
    var GSV = views.gs, GS = { q: 0, T: 300, sel: 0, trail: true, S: null }, GSL = [
      { k: 'He', unit: 'Single atoms', kind: 'Element' }, { k: 'O2', unit: 'Molecules of 2 atoms', kind: 'Element' }, { k: 'H2', unit: 'Molecules of 2 atoms', kind: 'Element' },
      { k: 'H2O', unit: 'Molecules of 3 atoms', kind: 'Compound' }, { k: 'CO2', unit: 'Molecules of 3 atoms', kind: 'Compound' }, { k: 'NH3', unit: 'Molecules of 4 atoms', kind: 'Compound' }];
    function composition(key) { var c = {}, o = []; MD[key].a.forEach(function (q) { c[q[0]] = (c[q[0]] || 0) + 1; }); Object.keys(c).forEach(function (e) { o.push(c[e] + ' ' + AT[e].n + (c[e] > 1 ? ' atoms' : ' atom')); }); return o.join(' + '); }
    function buildGs() {
      var v = GSV, L = GSL[GS.q], key = L.k, rr = rnd(3301 + GS.q * 13), i, N = 14, HX = 3.1, HY = 1.75, HZ = 1.55, sc = 1.1, DT = 1 / 40; lay(v, -2.4); v.group.position.y = 0; v.elev(0.22); v.size(6.0);
      var cg = new T.BoxGeometry(2 * HX, 2 * HY, 2 * HZ), box = new T.Mesh(cg, new T.MeshPhysicalMaterial({ color: 0x9cc4ee, transparent: true, opacity: 0.06, roughness: 0.02, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.5 })); box.position.y = -0.55; box.renderOrder = 1; v.group.add(box);
      var edges = new T.LineSegments(new T.EdgesGeometry(cg), new T.LineBasicMaterial({ color: 0x7fb0ff })); edges.position.y = -0.55; v.group.add(edges);
      var sup = new T.Mesh(new T.BoxGeometry(2 * HX + 0.5, 0.2, 2 * HZ + 0.5), new T.MeshPhysicalMaterial({ color: 0x1c2638, metalness: 0.8, roughness: 0.3, clearcoat: 0.6 })); sup.position.y = -0.55 - HY - 0.1; sup.castShadow = true; v.group.add(sup);
      var M = [], mass = molMass(key), cy = -0.55, speed = 1.9 * Math.sqrt(4 / mass) * 0.9 + 0.5;
      var bodies = []; for (i = 0; i < N; i++) { var m = molBuild(key, sc, true), R = m.R, p, t2; for (t2 = 0; t2 < 100; t2++) { p = V((rr() * 2 - 1) * (HX - R), cy + (rr() * 2 - 1) * (HY - R), (rr() * 2 - 1) * Math.max(0.001, HZ - R)); if (bodies.every(function (b) { return b.p.distanceTo(p) > b.R + R; })) break; }
        bodies.push({ p: p, v: V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize().multiplyScalar(speed), R: R, m: mass }); m.g.userData.R = R; v.group.add(m.g);
        var pick = new T.Mesh(new T.SphereGeometry(R, 10, 8), new T.MeshBasicMaterial({ visible: false })); pick.userData.info = MD[key].f + ' \u00b7 ' + MD[key].n + ': ' + composition(key); pick.userData.mi = i; v.group.add(pick);
        M.push({ m: m, pick: pick, q: new T.Quaternion().setFromEuler(new T.Euler(rr() * 6, rr() * 6, rr() * 6)), ax: V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), w: 0.6 + rr() * 1.4, ph: rr() * 6 }); }
      var bnd = { lo: { x: -HX, y: cy - HY, z: -HZ }, hi: { x: HX, y: cy + HY, z: HZ } }, sim = simGas(bodies, bnd, 40 * 60, DT, 77);
      var TN = 120, tp = new Float32Array(TN * 3), tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setDrawRange(0, 0);
      var trail = new T.Line(tg, new T.LineBasicMaterial({ color: 0xffd166 })); trail.frustumCulled = false; v.group.add(trail);
      var halo = glowAt(v, 0xffd166, 3, 0.55), tag = mlabel(key, 3.8); v.group.add(tag);
      var kinds = kindsOf(key).length;
      v.key.innerHTML = legendHTML([key], MD[key].f + ' \u00b7 ' + MD[key].n + ' gas', '<div style="font-size:11px;opacity:.85">Tap a molecule to select it</div>');
      text('gsName', MD[key].n + ' (' + MD[key].f + ')'); text('gsKind', L.kind + (L.kind === 'Element' ? ': one kind of atom only' : ': different kinds of atoms joined')); text('gsUnit', L.unit); pressed('gs', String(GS.q));
      v.onTap = function (o) { if (o.userData.mi != null) GS.sel = o.userData.mi; };
      var tc = 0, tsAcc = 0, lastSel = -1, pp = V(0, 0, 0), clock = 0, ts0 = 0;
      return { upd: function (dt) {
        clock += dt; ts0 += dt * Math.sqrt(GS.T / 300); var i2, tmp = V(0, 0, 0);
        for (i2 = 0; i2 < N; i2++) { var o = M[i2]; sampleSim(sim, i2, ts0 % (40 * 58 * DT), DT, tmp); o.m.g.position.copy(tmp); o.q.premultiply(new T.Quaternion().setFromAxisAngle(o.ax, o.w * dt)); o.m.g.quaternion.copy(o.q); o.m.vib(clock + o.ph, 0.1 * Math.sqrt(GS.T / 300)); o.pick.position.copy(tmp); }
        sampleSim(sim, GS.sel, ts0 % (40 * 58 * DT), DT, pp); halo.position.copy(pp); halo.scale.setScalar(M[GS.sel].m.R * 3.0 * (1 + 0.05 * Math.sin(clock * 4))); tag.position.copy(pp).add(V(0, M[GS.sel].m.R + 0.55, 0));
        if (lastSel !== GS.sel) { lastSel = GS.sel; tc = 0; tg.setDrawRange(0, 0); text('gsSel', MD[key].f + ' molecule: ' + composition(key)); text('gsMass', 'Mass of one molecule: ' + mass + ' u'); }
        if (GS.trail) { tsAcc += dt; if (tsAcc > 0.03) { tsAcc = 0; if (tc < TN) { tp[tc * 3] = pp.x; tp[tc * 3 + 1] = pp.y; tp[tc * 3 + 2] = pp.z; tc++; } else { tp.copyWithin(0, 3); tp[(TN - 1) * 3] = pp.x; tp[(TN - 1) * 3 + 1] = pp.y; tp[(TN - 1) * 3 + 2] = pp.z; } tg.attributes.position.needsUpdate = true; tg.setDrawRange(0, tc); } trail.visible = true; } else { trail.visible = false; tc = 0; tg.setDrawRange(0, 0); }
        var vm = Math.sqrt(8 * 8.314 * GS.T / (Math.PI * mass / 1000)); text('gsSpeed', 'Average speed of a molecule at ' + GS.T + ' K: about ' + Math.round(vm).toLocaleString('en-IN') + ' m/s');
        setLive(v, 'Temperature: ' + GS.T + ' K  \u00b7  ' + N + ' molecules  \u00b7  ' + N * MD[key].a.length + ' atoms'); } };
    }
    function loadGs() { GS.sel = 0; GS.S = buildGs(); }
    $$('[data-gs]').forEach(function (b) { b.onclick = function () { GS.q = +b.dataset.gs; loadGs(); }; });
    $('#gsT').oninput = function () { GS.T = +this.value; text('gsTOut', GS.T + ' K'); fillRange(this); }; fillRange($('#gsT'));
    $('#gsTrail').onclick = function () { GS.trail = !GS.trail; toggle(this, GS.trail, 'Path trace'); };
    GSV.tick = function (dt) { if (!GS.S) return; GS.S.upd(dt); GSV.group.rotation.set(0, 0, 0); GSV.cap('Each molecule flies in a straight line until it hits a wall or another molecule, then bounces. Tap one to follow it.'); GSV.prog(0); };
    GSV.setIntro('Tap a molecule to select it · drag to rotate · scroll or pinch to zoom');
    GSV.lazy = loadGs;
    /* ═══ 5. CHOOSE ═══ */
    var NM5 = ['Atoms of one element', 'Molecules of an element', 'Molecules of a compound'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'Helium gas in a balloon', k: 'He', a: 0, kinds: 1, why: 'Each particle is one helium atom, and there are no bonds between particles. This is a sample of atoms of one element.' },
      { n: 'A piece of copper wire', k: 'Cu', lat: true, a: 0, kinds: 1, why: 'The wire is made of copper atoms only, packed in rows. This is atoms of one element.' },
      { n: 'Neon gas in a sign', k: 'Ne', a: 0, kinds: 1, why: 'Each particle is a single neon atom. This is atoms of one element.' },
      { n: 'Oxygen gas we breathe', k: 'O2', a: 1, kinds: 1, why: 'Each particle has 2 oxygen atoms joined together. All the atoms are of one element, so these are molecules of an element.' },
      { n: 'Nitrogen gas in air', k: 'N2', a: 1, kinds: 1, why: 'Each particle has 2 nitrogen atoms joined together. These are molecules of an element.' },
      { n: 'Hydrogen gas', k: 'H2', a: 1, kinds: 1, why: 'Each particle has 2 hydrogen atoms joined together. These are molecules of an element.' },
      { n: 'Water vapour', k: 'H2O', a: 2, kinds: 2, why: 'Each particle has 2 hydrogen atoms and 1 oxygen atom joined together. Two kinds of atoms make a compound.' },
      { n: 'Carbon dioxide gas', k: 'CO2', a: 2, kinds: 2, why: 'Each particle has 1 carbon atom and 2 oxygen atoms joined together. Two kinds of atoms make a compound.' },
      { n: 'Ammonia gas', k: 'NH3', a: 2, kinds: 2, why: 'Each particle has 1 nitrogen atom and 3 hydrogen atoms. Two kinds of atoms make a compound.' },
      { n: 'Methane gas', k: 'CH4', a: 2, kinds: 2, why: 'Each particle has 1 carbon atom and 4 hydrogen atoms. Two kinds of atoms make a compound.' }
    ];
    function vigMol(v, s, rr) {
      var i, items = [], G = new T.Group(); v.group.add(G);
      if (s.lat) { var ms = []; for (var x = 0; x < 4; x++) for (var y = 0; y < 3; y++) for (var z = 0; z < 3; z++) { var m = new T.Mesh(ASPH, atomMat('Cu')); m.scale.setScalar(0.4); m.castShadow = true; var b = V((x - 1.5) * 0.85, (y - 1) * 0.85, (z - 1) * 0.85); m.position.copy(b); G.add(m); ms.push([m, b, rr() * 6]); var sy = symSprite('Cu', 0.62); sy.position.copy(b); G.add(sy); ms[ms.length - 1].push(sy); } G.position.y = 0.1;
        return { upd: function (clock) { G.rotation.y = clock * 0.35; ms.forEach(function (q) { q[0].position.set(q[1].x + Math.sin(clock * 9 + q[2]) * 0.03, q[1].y + Math.sin(clock * 10 + q[2]) * 0.03, q[1].z); q[3].position.copy(q[0].position); }); } }; }
      var N = 6, g, a;
      for (i = 0; i < N; i++) { g = molBuild(s.k, 1.3, true); var R = g.R, rad = Math.max(2.0, R * 2.5); a = i / N * 6.283 + 0.4; g.g.position.set(Math.cos(a) * rad, (i % 2 - 0.5) * 0.9, Math.sin(a) * rad); g.g.rotation.set(rr() * 6, rr() * 6, rr() * 6); G.add(g.g); items.push({ g: g, p: g.g.position.clone(), o: rr() * 6, w: V(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(1.2) }); }
      return { upd: function (clock, dt) { G.rotation.y = clock * 0.15; items.forEach(function (q) { q.g.g.position.set(q.p.x + Math.sin(clock * 0.9 + q.o) * 0.2, q.p.y + Math.cos(clock * 0.7 + q.o) * 0.25, q.p.z + Math.sin(clock * 0.8 + q.o * 2) * 0.18); q.g.g.rotation.x += q.w.x * dt; q.g.g.rotation.y += q.w.y * dt; q.g.g.rotation.z += q.w.z * dt; q.g.vib(clock + q.o, 0.12); }); } };
    }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Look at the particles and choose what the sample is made of.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', s.kinds + (s.kinds === 1 ? ' kind' : ' kinds') + ' of atom in the picture'); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) { var v = CV, rr = rnd(17 + Q.i * 5); lay(v, -2.45); v.size(6.4); v.elev(0.32); CC.S = vigMol(v, s, rr); v.key.innerHTML = legendHTML([s.k], s.n); } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.cap(Q5.ans ? Q5.cur().why : 'Look at how the atoms are grouped. What is this sample made of?'); };
    CV.setIntro('Drag to rotate · scroll or pinch to zoom · choose what the sample is made of');
    CV.lazy = function () { Q5.build(); };

    window.labOpen = function () { };
    open(active);
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      var av = views[active]; if (av.lazy) { var lz = av.lazy; av.lazy = null; lz(); } av.frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
