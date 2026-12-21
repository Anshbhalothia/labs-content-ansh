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

  var views = {}, active = 'ho';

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
      var r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); r.localClippingEnabled = true;
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      var scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
      scene.add(new T.HemisphereLight(0xb7c8f0, 0x1a2238, 0.7));
      var sun = new T.DirectionalLight(0xfff3e0, 1.25); sun.position.set(4, 8, 6); sun.castShadow = true;
      sun.shadow.mapSize.set(512, 512);
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
      scene.add(sun); var rimL = new T.DirectionalLight(0x6f9bff, 0.9); rimL.position.set(-6, 4, -5); scene.add(rimL); var fillL = new T.PointLight(0x7fb0ff, 0.5, 40); fillL.position.set(0, 3, 9); scene.add(fillL); sun.shadow.bias = -0.0005;
      var envDone = false; function ensureEnv() { if (envDone) return; envDone = true; try { var pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(envScene(), 0.02).texture; pm.dispose(); } catch (e) { console.warn(e); } }
      this.setFloor = function (y) { floor.position.y = y + 0.002; stage.position.y = y - 0.01; rim.position.y = y; rim2.position.y = y; };
      var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.45 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -3; floor.receiveShadow = true; scene.add(floor);
      var grid = { position: { y: 0 } };
      var stage = new T.Mesh(new T.CircleGeometry(4.7, 72), new T.MeshStandardMaterial({ color: 0x0b1426, roughness: 0.3, metalness: 0.55, transparent: true, opacity: 0.95 })); stage.rotation.x = -Math.PI / 2; stage.receiveShadow = true; scene.add(stage);
      var rim = new T.Mesh(new T.RingGeometry(4.7, 4.76, 96), new T.MeshBasicMaterial({ color: 0x5b8cf0, transparent: true, opacity: 0.8 })); rim.rotation.x = -Math.PI / 2; scene.add(rim);
      var rim2 = new T.Mesh(new T.RingGeometry(3.2, 3.23, 96), new T.MeshBasicMaterial({ color: 0x35508a, transparent: true, opacity: 0.45 })); rim2.rotation.x = -Math.PI / 2; scene.add(rim2);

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
          if (o.userData.label) o.visible = labels;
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
    views.ho = new View('ho'); views.wa = new View('wa'); views['in'] = new View('in'); views.ch = new View('ch');
    function ph(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
    function sm(x) { return x * x * (3 - 2 * x); }
    function hexc(h) { return '#' + new T.Color(h).getHexString(); }
    function link(v, a, b, r, mat) { var d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true; v.group.add(m); return m; }
    function dk(c) { return new T.Color(c).multiplyScalar(0.5).getHex(); }
    var DUR = 24, FRN = 721, steelM = std(0x8791a1, { metalness: 0.9, roughness: 0.4 });
    function setLive(v, s) { var e = v.key.querySelector('.live'); if (e && e._s !== s) { e._s = s; e.textContent = s; } }

    /* ═══ a beaker that can be tilted, with a physically clipped liquid ═══ */
    function surfY(R, H, alpha, lipY, V0) {
      /* world height of the horizontal liquid surface (relative to the lip) holding volume V0, beaker tilted by alpha about its lip */
      var sa = Math.sin(alpha), ca = Math.cos(alpha), lo = lipY - H - R, hi = lipY + H + R, k, s, m, n = 24, vol;
      for (k = 0; k < 22; k++) {
        m = (lo + hi) / 2; vol = 0;
        for (s = 0; s < n; s++) { var sb = (s + 0.5) / n * H, yc = lipY + R * sa + (sb - H) * ca, u = clamp((m - yc) / (R * sa + 1e-4), -1, 1); vol += (Math.acos(-u) + u * Math.sqrt(1 - u * u)) / Math.PI * (H / n); }
        if (vol > V0) hi = m; else lo = m;
      }
      return (lo + hi) / 2;
    }
    function TiltBeaker(v, R, H, lc, lo) {
      var g = new T.Group(); v.group.add(g); var inner = new T.Group(); inner.position.set(-R, -H, 0); g.add(inner);
      var gl = lathe(v, tubePts(R, H), GL, 0, 0, 0, 40); v.group.remove(gl); inner.add(gl); gl.renderOrder = 3;
      var plane = new T.Plane(V(0, -1, 0), 0), mat = new T.MeshPhysicalMaterial({ color: lc, roughness: 0.2, transparent: true, opacity: lo, depthWrite: false, side: T.DoubleSide, clippingPlanes: [plane], envMapIntensity: 0.3 });
      var body = new T.Mesh(new T.CylinderGeometry(R * 0.965, R * 0.965, H * 0.97, 40, 1, true), mat); body.position.y = H * 0.485 + 0.06; body.renderOrder = 2; inner.add(body);
      var cap = new T.Mesh(new T.CircleGeometry(R * 0.965, 40), mat); cap.rotation.x = -Math.PI / 2; cap.position.y = 0.065; cap.renderOrder = 2; inner.add(cap);
      var sg = new T.BufferGeometry(), NSEG = 40, pos = new Float32Array((NSEG + 2) * 3), idx = [], i; for (i = 0; i < NSEG; i++) idx.push(0, i + 1, i + 2); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); sg.setIndex(idx);
      var surf = new T.Mesh(sg, new T.MeshPhysicalMaterial({ color: lc, roughness: 0.2, transparent: true, opacity: Math.min(1, lo + 0.15), depthWrite: false, side: T.DoubleSide, envMapIntensity: 0.3 })); surf.frustumCulled = false; surf.renderOrder = 2; inner.add(surf);
      return { g: g, inner: inner, mat: mat, surf: surf, body: body, cap: cap, set: function (lip, alpha, yS, show) {
        g.position.copy(lip); g.rotation.z = -alpha; var sa = Math.sin(alpha), ca = Math.max(Math.cos(alpha), 0.05), p = pos, k;
        plane.constant = yS; body.visible = cap.visible = surf.visible = show;
        p[0] = 0; p[1] = clamp(H + (yS - lip.y - R * sa) / ca, 0.06, H * 0.97); p[2] = 0;
        for (k = 0; k <= NSEG; k++) {
          var phi = k / NSEG * Math.PI * 2, rho = R * 0.965 * Math.cos(phi), s = clamp(H + (yS - lip.y - (R - rho) * sa) / ca, 0.06, H * 0.97);
          p[(k + 1) * 3] = rho; p[(k + 1) * 3 + 1] = s; p[(k + 1) * 3 + 2] = R * 0.965 * Math.sin(phi);
        }
        sg.attributes.position.needsUpdate = true;
      }, toWorld: function (pB, lip, alpha) { var x = pB.x - R, y = pB.y - H, ca = Math.cos(alpha), sa = Math.sin(alpha); return V(lip.x + x * ca + y * sa, lip.y - x * sa + y * ca, pB.z); } };
    }
    var lowS = new T.IcosahedronGeometry(1, 1);
    /* ═══ 1. AT HOME ═══ */
    var HOS = ['Straining tea', 'Sieving flour (atta)', 'Winnowing grain'], HOV = views.ho, HO = { q: 0, S: null, P: null }, HOD = 16;
    var HOT = [
      { m: 'Filtration with a strainer', part: 'Tea leaves are held back by the strainer, and the liquid tea passes through', why: 'The holes of the strainer are smaller than the tea leaves but much bigger than the particles of the liquid, so the leaves are separated from the tea.' },
      { m: 'Sieving', part: 'Fine flour falls through, and the bran stays on the sieve', why: 'The holes of the sieve are bigger than the flour particles and smaller than the bran pieces, so the two are separated by size.' },
      { m: 'Winnowing', part: 'Heavy grains fall near the farmer, and the light husk is blown further away', why: 'The wind carries the light husk further than the heavy grain. Winnowing separates by the difference in weight.' }
    ];
    function armTo(m, a, b) { var d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
    function hoTea(v, rr) {
      /* slow-motion pour: g is scaled so that the fall of a few centimetres is easy to watch */
      var i, G = 7, TB = -2.5, cupH = 1.5, rimY = TB + cupH, ys = rimY + 0.04, xs = 0, bowlR = 1.0, bowlD = 0.52, NDROP = 230, NL = 30;
      // cup standing on the table
      var cup = lathe(v, [[0, 0.04], [0.7, 0.04], [0.78, 0.2], [1.1, cupH], [1.14, cupH + 0.04], [1.06, cupH], [0.7, 0.16], [0, 0.1]], GL, xs, TB, 0, 40); cup.material = GL.clone(); cup.material.side = T.DoubleSide; cup.renderOrder = 4;
      var tea = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0x4a2606, roughness: 0.15, transparent: true, opacity: 0.92, depthWrite: false, envMapIntensity: 0.05 })); tea.renderOrder = 2; v.group.add(tea);
      // strainer resting on the rim of the cup
      var ring = new T.Mesh(new T.TorusGeometry(1.2, 0.05, 8, 48), steelM); ring.rotation.x = Math.PI / 2; ring.position.set(xs, ys, 0); v.group.add(ring);
      var bowl = new T.Mesh(new T.SphereGeometry(bowlR, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), new T.MeshBasicMaterial({ color: 0xcfd6e2, wireframe: true, transparent: true, opacity: 0.6 })); bowl.scale.set(1.2, bowlD / bowlR, 1.2); bowl.position.set(xs, ys, 0); v.group.add(bowl);
      var hd = new T.Mesh(new T.BoxGeometry(1.8, 0.06, 0.14), steelM); hd.position.set(xs - 2.1, ys + 0.03, 0); v.group.add(hd);
      function bowlY(r) { var q = r / (bowlR * 1.2); return ys - bowlD * Math.sqrt(Math.max(0, 1 - q * q)); }
      // teapot
      var pot = new T.Group(), potMat = std(0x7a3b2e, { roughness: 0.4, metalness: 0.1, envMapIntensity: 0.3 }); v.group.add(pot);
      var body = new T.Mesh(new T.LatheGeometry([[0, 0], [0.55, 0.02], [0.85, 0.3], [0.92, 0.7], [0.8, 1.1], [0.5, 1.32], [0.32, 1.38], [0, 1.38]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 36), potMat); body.castShadow = true; pot.add(body);
      var lid = new T.Mesh(new T.SphereGeometry(0.34, 14, 8, 0, 6.283, 0, 1.3), std(0x5a2b20, { roughness: 0.4 })); lid.position.y = 1.36; pot.add(lid); var knob = new T.Mesh(sphere, std(0x3a1d16, { roughness: 0.5 })); knob.scale.setScalar(0.09); knob.position.y = 1.72; pot.add(knob);
      var spL = V(-0.8, 0.55, 0), tipL = V(-1.55, 1.12, 0), spAxis = tipL.clone().sub(spL), spout = new T.Mesh(new T.CylinderGeometry(0.1, 0.19, spAxis.length(), 14), potMat); spout.position.copy(spL).addScaledVector(spAxis, 0.5); spout.quaternion.setFromUnitVectors(V(0, 1, 0), spAxis.clone().normalize()); spout.castShadow = true; pot.add(spout);
      var hnd = new T.Mesh(new T.TorusGeometry(0.42, 0.065, 8, 20, Math.PI * 1.15), std(0x3a2a24, { roughness: 0.6 })); hnd.position.set(0.85, 0.75, 0); hnd.rotation.z = -Math.PI * 0.58; pot.add(hnd); var handL = V(1.25, 0.72, 0);
      var hand = new T.Mesh(sphere, std(0xe0ac84, { roughness: 0.7 })); hand.scale.setScalar(0.2); v.group.add(hand); var arm = new T.Mesh(new T.CylinderGeometry(0.13, 0.15, 1, 10), std(0xe0ac84, { roughness: 0.7 })); v.group.add(arm); var sleeve = new T.Mesh(new T.CylinderGeometry(0.2, 0.22, 1, 10), std(0x1f3f66, { roughness: 0.9, envMapIntensity: 0.1 })); v.group.add(sleeve);
      var PIV = V(0.3, 0.6, 0), tipDir = spAxis.clone().normalize();
      function rot(p, a) { var c = Math.cos(a), s = Math.sin(a); return V(c * p.x - s * p.y, s * p.x + c * p.y, 0); }
      function potPose(a, px, py) { var tl = rot(tipL.clone().sub(PIV), a).add(PIV), hl = rot(handL.clone().sub(PIV), a).add(PIV), dd = rot(tipDir, a); return { tip: V(px + tl.x, py + tl.y, 0), hand: V(px + hl.x, py + hl.y, 0), dir: dd }; }
      // ---- pre-compute the pour (flow rate depends on how far the pot is tilted and how much tea is left) ----
      var D = HOD, FR = 721, dtf = D / 720, V0 = 1, Vp = V0, th = new Float32Array(FR), flow = new Float32Array(FR), Vpot = new Float32Array(FR), f, emit = [], carry = 0, dropVol = V0 * 0.9 / NDROP, th0 = 0.62, thMax = 1.5;
      function thetaC(Vr) { return th0 + (thMax - th0) * Math.pow(1 - Vr / V0, 0.85); }
      var potX0 = 3.4, potY0 = TB, tX = new Float32Array(FR), tY = new Float32Array(FR), thetaPrev = 0;
      for (f = 0; f < FR; f++) {
        var t = f / 720, pourOn = ph(t, 0.12, 0.2) * (1 - ph(t, 0.7, 0.78)), tgt = pourOn > 0 ? thetaC(Vp) + 0.1 * Math.min(1, ph(t, 0.18, 0.3) * 1.2) : 0;
        var ang = thetaPrev + (tgt - thetaPrev) * Math.min(1, dtf * 3.2); if (t > 0.2 && t < 0.7 && Vp > V0 * 0.03) ang = Math.max(ang, thetaC(Vp) + 0.02); if (Vp <= V0 * 0.03) ang = thetaPrev + (0 - thetaPrev) * Math.min(1, dtf * 3); thetaPrev = ang; th[f] = ang;
        var d = Math.max(0, ang - thetaC(Vp)) * 3.2, q = Vp > 0.0005 ? 1.4 * Math.pow(d, 1.5) : 0, dv = Math.min(q * dtf, Vp); flow[f] = dv / dtf; Vp -= dv; Vpot[f] = Vp;
        // pot raised by hand and moved over the strainer
        var lift = sm(ph(t, 0.05, 0.13)) * (1 - sm(ph(t, 0.74, 0.84))); tY[f] = potY0 + 2.35 * lift;
        var psn = potPose(ang, 0, tY[f]), vsp = 0.7 + 2.6 * Math.sqrt(d), vx = psn.dir.x * vsp, vy = psn.dir.y * vsp, dy = psn.tip.y - (ys + 0.1), Tl = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(dy, 0.01))) / G, land = psn.tip.x + vx * Tl;
        var want = xs + 0.1 - land; tX[f] = potX0 + (want - potX0) * sm(ph(t, 0.05, 0.14)) * (1 - sm(ph(t, 0.74, 0.84)));
        carry += dv / dropVol; while (carry >= 1) { carry -= 1; emit.push({ f: f, t: t * D, vsp: vsp }); }
      }
      var ND = emit.length, arr = [], cum = 0, lvl = new Float32Array(FR);
      // trajectory of every drop
      var DP = [], k, q2 = 0;
      for (i = 0; i < ND; i++) {
        var e = emit[i], psn2 = potPose(th[e.f], tX[e.f], tY[e.f]), vx0 = psn2.dir.x * e.vsp + (rr() - 0.5) * 0.05, vy0 = psn2.dir.y * e.vsp, vz0 = (rr() - 0.5) * 0.06, leaf = (i % Math.max(1, Math.floor(ND / NL)) === 3) && DP.filter(function (d) { return d.leaf; }).length < NL;
        var x0 = psn2.tip.x, y0 = psn2.tip.y, dy2 = y0 - ys, Tl2 = (vy0 + Math.sqrt(vy0 * vy0 + 2 * G * Math.max(dy2, 0.01))) / G, xl = x0 + vx0 * Tl2, zl = vz0 * Tl2, rl = Math.sqrt((xl - xs) * (xl - xs) + zl * zl);
        DP.push({ leaf: leaf, te: e.t, x0: x0, y0: y0, vx: vx0, vy: vy0, vz: vz0, Tl: Tl2, xl: xl, zl: zl, rl: rl, hit: rl < 1.2, a: Math.atan2(zl, xl - xs), fr: rr() * 0.35, sl: 1.0 + rr() * 0.8 });
      }
      // tea arrival in the cup (after passing through the mesh)
      var arrT = []; DP.forEach(function (d) { if (!d.leaf) { var vyl = d.vy - G * d.Tl, drop = (ys - 0.15) - (TB + 0.35 + 0.9 * 0.5), T2 = (-vyl * 0.6 + Math.sqrt(vyl * vyl * 0.36 + 2 * G * Math.max(drop, 0.05))) / G; d.T2 = T2; d.ta = d.te + d.Tl + T2; arrT.push(d.ta); } }); arrT.sort(function (a, b) { return a - b; });
      var nTea = arrT.length; var pe = new T.Color(0x000000);
      var NP = ND, ps = PSet(v, lowS, NP, std(0xffffff, { roughness: 0.4, envMapIntensity: 0.4 }));
      DP.forEach(function (d, j) { ps.col(j, d.leaf ? 0x2f5a1f : 0xb06a1c); }); ps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Straining tea</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Filtration</div><div><i style="background:#2f5a1f"></i>Tea leaves (stay on the strainer)</div><div><i style="background:#b06a1c"></i>Liquid tea (passes through)</div><div style="font-size:11px;opacity:.8">Shown in slow motion</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var lastN = 0;
      return { upd: function (t, clock) {
        var tau = t * D, q0 = Math.min(719, Math.floor(clamp(t, 0, 1) * 720)), fr2 = clamp(t, 0, 1) * 720 - q0, ang = th[q0] + (th[q0 + 1] - th[q0]) * fr2, px = tX[q0] + (tX[q0 + 1] - tX[q0]) * fr2, py = tY[q0] + (tY[q0 + 1] - tY[q0]) * fr2, i;
        pot.position.set(px + PIV.x - Math.cos(ang) * PIV.x + Math.sin(ang) * PIV.y, py + PIV.y - Math.sin(ang) * PIV.x - Math.cos(ang) * PIV.y, 0); pot.rotation.z = ang;
        var psn = potPose(ang, px, py); hand.position.copy(psn.hand); armTo(arm, psn.hand, psn.hand.clone().add(V(2.6, 1.0, 0.2))); armTo(sleeve, psn.hand.clone().add(V(1.3, 0.5, 0.1)), psn.hand.clone().add(V(4.2, 1.6, 0.3)));
        var done = 0, cupN = 0, leaves = 0;
        for (i = 0; i < NP; i++) { var d = DP[i], g2 = tau - d.te, pos, sc = d.leaf ? 0.09 : 0.052, sy = d.leaf ? 0.03 : null;
          if (g2 < 0) { pos = V(0, -9, 0); sc = 0.0001; }
          else if (g2 < d.Tl) { pos = V(d.x0 + d.vx * g2, d.y0 + d.vy * g2 - 0.5 * G * g2 * g2, d.vz * g2); sy = d.leaf ? 0.05 : 0.052 * (1 + Math.min(1.8, Math.abs(d.vy - G * g2) * 0.12)); }
          else if (d.leaf && d.hit) { var s2 = g2 - d.Tl, r0 = Math.min(d.rl, 1.15), r1 = d.fr * 0.9, rr1 = r1 + (r0 - r1) * Math.exp(-s2 / d.sl), by = bowlY(rr1) + 0.04 + (i % 4) * 0.012; pos = V(xs + Math.cos(d.a) * rr1, by, Math.sin(d.a) * rr1); if (s2 > 1.8) leaves++; }
          else if (d.leaf) { var s3 = g2 - d.Tl; pos = V(d.xl, Math.max(TB + 0.05, ys - 0.5 * G * s3 * s3), d.zl); }
          else if (!d.hit) { var s4 = g2 - d.Tl; pos = V(d.xl, Math.max(TB + 0.03, ys - 0.5 * G * s4 * s4 * 0.6), d.zl); sc = s4 > 0.5 ? 0.0001 : 0.052; }
          else { var s5 = g2 - d.Tl; if (s5 < 0.05) { pos = V(d.xl, ys - 0.02, d.zl); } else { var vyl2 = (d.vy - G * d.Tl) * 0.6, yy = ys - 0.15 + vyl2 * (s5 - 0.05) - 0.5 * G * (s5 - 0.05) * (s5 - 0.05), top = TB + 0.1 + 0.9 * clamp(lastN / Math.max(1, nTea), 0, 1); if (yy <= top) { pos = V(0, -9, 0); sc = 0.0001; cupN++; } else pos = V(d.xl * 0.55 + (d.x0 + d.vx * d.Tl - d.xl) * 0, yy, d.zl * 0.55); sy = 0.052 * (1 + Math.min(1.6, Math.abs(vyl2 - G * (s5 - 0.05)) * 0.1)); } }
          ps.set(i, pos, sc, sy); }
        ps.done(); lastN = cupN; var fill = clamp(cupN / Math.max(1, nTea), 0, 1), h = 0.03 + 0.9 * fill, r = 0.74 + 0.3 * (h / 1.5); tea.scale.set(r, h, r); tea.position.set(xs, TB + 0.1 + h / 2, 0); tea.visible = h > 0.06;
        setLive(v, 'Tea left in the pot: ' + Math.round(clamp(Vpot[q0] / V0, 0, 1) * 100) + ' % · Leaves on the strainer: ' + leaves + ' · Tea in the cup: ' + Math.round(fill * 100) + ' %');
      } };
    }
    function hoSieve(v, rr) {
      var i, ys = 0.1, Rs = 1.7, hole = 0.15, cls = [{ n: 'Flour', d: 0.07, N: 170, col: 0xf1ead8 }, { n: 'Bran', d: 0.2, N: 30, col: 0x7a5028 }], parts = [], yt = -2.3;
      var tray = lathe(v, [[0, 0.04], [2.2, 0.04], [2.35, 0.55], [2.4, 0.58], [2.3, 0.48], [2.15, 0.0], [0, 0]], std(0x2c3442, { roughness: 0.55, metalness: 0.5, envMapIntensity: 0.4 }), 0, -2.5, 0, 48); tray.material.side = T.DoubleSide;
      var sv = new T.Group(); v.group.add(sv); var fr = new T.Mesh(new T.TorusGeometry(Rs, 0.09, 10, 48), std(0x5a3a1c, { roughness: 0.8, envMapIntensity: 0.2 })); fr.rotation.x = Math.PI / 2; sv.add(fr); var lv = [], x; for (x = -Rs; x <= Rs; x += hole + 0.04) { var hh = Math.sqrt(Math.max(0, Rs * Rs - x * x)); lv.push(x, 0, -hh, x, 0, hh, -hh, 0, x, hh, 0, x); } var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lv, 3)); sv.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xdfe6f0 }))); sv.position.y = ys; var HS = [-1, 1].map(function (sd) { var h = new T.Mesh(new T.BoxGeometry(0.5, 0.12, 0.2), std(0x5a3a1c, { roughness: 0.8 })); sv.add(h); h.position.set(sd * (Rs + 0.3), 0.02, 0); var hm = new T.Mesh(sphere, std(0xe0ac84, { roughness: 0.7 })); hm.scale.setScalar(0.2); v.group.add(hm); var am = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 1, 10), std(0xe0ac84, { roughness: 0.7 })); v.group.add(am); var sl = new T.Mesh(new T.CylinderGeometry(0.19, 0.21, 1, 10), std(0x1f3f66, { roughness: 0.9, envMapIntensity: 0.1 })); v.group.add(sl); return { s: sd, h: hm, a: am, sl: sl }; });
      var tot = 200, ps = PSet(v, lowS, tot, std(0xffffff, { roughness: 0.9, envMapIntensity: 0.3 })), n = 0;
      cls.forEach(function (c) { for (var k = 0; k < c.N; k++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * (Rs - 0.25), la = rr() * 6.28; parts.push({ c: c, a: a, r: r, ly: (1 - r / Rs) * 0.5 * rr() + 0.02, t0: rr() * 0.3, tf: 0.1 + rr() * 0.52, pass: c.d < hole, la: la, lr: Math.sqrt(rr()) * 1.7, lh: (1 - Math.sqrt(rr()) ) * 0.3 * rr(), ph: rr() * 6 }); ps.col(n, c.col === 0xf1ead8 ? c.col : dk(c.col)); n++; } }); ps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Sieving flour (atta)</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Sieving</div><div><i style="background:#f1ead8"></i>Fine flour (passes through)</div><div><i style="background:#7a5028"></i>Bran (stays on the sieve)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      return { upd: function (t, clock) {
        var tau = t * HOD, shake = sm(ph(t, 0.12, 0.17)) * (1 - sm(ph(t, 0.74, 0.8))), sx = Math.sin(clock * 17) * 0.07 * shake, sz = Math.cos(clock * 13) * 0.05 * shake, i, passed = 0, g = 9;
        sv.position.set(sx, ys + Math.abs(Math.sin(clock * 17)) * 0.03 * shake, sz); HS.forEach(function (H) { var hp = V(H.s * (Rs + 0.45) + sx, ys + 0.1, sz); H.h.position.copy(hp); armTo(H.a, hp, V(H.s * (Rs + 2.1), ys + 1.1, 0.3)); armTo(H.sl, V(H.s * (Rs + 1.3), ys + 0.7, 0.2), V(H.s * (Rs + 3.0), ys + 1.6, 0.4)); });
        for (i = 0; i < parts.length; i++) {
          var p = parts[i], pos, sc = p.c.d / 2, flat = 1 - 0.8 * sm(ph(t, 0.12, 0.6)), yrest = ys + sc + p.ly * flat, ax = Math.cos(p.a) * p.r, az = Math.sin(p.a) * p.r;
          if (t < 0.12) { var u = clamp((t - p.t0 * 0.25) / 0.06, 0, 1); pos = V(ax * (0.4 + 0.6 * u), yrest + 3 * (1 - u) * (1 - u), az * (0.4 + 0.6 * u)); }
          else { var tfall = 0.12 + p.tf;
            if (p.pass && t >= tfall) { var gt = (t - tfall) * HOD, y0 = ys + sc, yl = yt + sc + p.lh, T0 = Math.sqrt(2 * (y0 - yl) / g), k = clamp(gt / T0, 0, 1); if (gt < T0) pos = V(ax + (Math.cos(p.la) * p.lr - ax) * k + sx, y0 - 0.5 * g * gt * gt, az + (Math.sin(p.la) * p.lr - az) * k + sz); else { pos = V(Math.cos(p.la) * p.lr, yl, Math.sin(p.la) * p.lr); passed++; } }
            else pos = V(ax + sx + Math.sin(clock * 11 + p.ph) * shake * 0.05, yrest + Math.abs(Math.sin(clock * 17 + p.ph)) * 0.04 * shake, az + sz + Math.cos(clock * 9 + p.ph) * shake * 0.05); }
          ps.set(i, pos, sc); } ps.done();
        setLive(v, 'Flour in the tray: ' + passed + ' of 170 · Bran left on the sieve: 30');
      } };
    }
    function hoWin(v, rr) {
      var i, ys = -2.5, N = 150, parts = [], w = 1.7, g = 9, bx = -1.4, by = -0.4;
      var bk = lathe(v, [[0, 0.03], [0.9, 0.03], [1.05, 0.14], [1.1, 0.16]], std(0x8a6a3a, { roughness: 0.8, envMapIntensity: 0.2 }), 0, 0, 0, 32); bk.material.side = T.DoubleSide; var bg = new T.Group(); v.group.add(bg); bg.add(bk);
      var skin = std(0xe0ac84, { roughness: 0.7 }), cloth = std(0x2f4f80, { roughness: 0.9, envMapIntensity: 0.1 }), fz = -1.0;
      function limb(m, r1, r2, c) { var q = new T.Mesh(new T.CylinderGeometry(r1, r2, 1, 10), c); v.group.add(q); return q; }
      var torso = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 1.5, 14), cloth); torso.position.set(bx, -1.0, fz); v.group.add(torso); var head = new T.Mesh(sphere, skin); head.scale.setScalar(0.34); head.position.set(bx, 0.1, fz); v.group.add(head); var turban = new T.Mesh(new T.SphereGeometry(0.37, 14, 8, 0, 6.283, 0, 1.2), std(0xe8e0d0, { roughness: 0.9, envMapIntensity: 0.1 })); turban.position.set(bx, 0.17, fz); v.group.add(turban);
      [-0.2, 0.2].forEach(function (dx) { var lg = limb(0, 0.17, 0.15, cloth); armTo(lg, V(bx + dx, -1.6, fz), V(bx + dx, -2.46, fz)); });
      var hands = [-1, 1].map(function (sd) { var h = new T.Mesh(sphere, skin); h.scale.setScalar(0.17); v.group.add(h); var ar = limb(0, 0.1, 0.12, skin), sl = limb(0, 0.14, 0.17, cloth); return { s: sd, h: h, a: ar, sl: sl }; });
      var NS = 36, sk = []; for (i = 0; i < NS; i++) { var sg = new T.Mesh(new T.BoxGeometry(1, 0.012, 0.03), new T.MeshBasicMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false })); sg.userData = { x: -5 + rr() * 11, y: -2.2 + rr() * 3, z: (rr() - 0.5) * 3, s: 2.4 + rr() * 1.6, l: 0.5 + rr() * 0.9 }; v.group.add(sg); sk.push(sg); }
      var TS = [0.08, 0.3, 0.52], ps = PSet(v, lowS, N, std(0xffffff, { roughness: 0.9, envMapIntensity: 0.3 }));
      function basketY(t) { for (var j = 0; j < 3; j++) { var u = (t - TS[j]) / 0.1; if (u >= 0 && u <= 1) return by + 0.9 * Math.sin(u * Math.PI); } return by; }
      for (i = 0; i < N; i++) { var grain = i < 70, k = grain ? 0.5 : 5.5, vy0 = 4.5 + rr() * 1.6, vx0 = 0.4 * (rr() - 0.4), j = i % 3, a = rr() * 6.28, r = Math.sqrt(rr()) * 0.8, sx0 = bx + Math.cos(a) * r * 0.9, sz0 = Math.sin(a) * r * 0.9, sy0 = by + 0.1, tl = TS[j] * HOD + 0.35 + rr() * 0.2, mass = grain ? 1 : 0.4;
        var tm = 0, xx, yy; for (var q = 0; q < 400; q++) { tm = q * 0.02; yy = sy0 + (vy0 + g / k) * (1 - Math.exp(-k * tm)) / k - g * tm / k; if (q > 3 && yy <= ys + 0.05) break; } var Tl = tm; var lx = sx0 + w * Tl + (vx0 - w) * (1 - Math.exp(-k * Tl)) / k;
        parts.push({ grain: grain, k: k, vy0: vy0, vx0: vx0, sx0: sx0, sy0: sy0, sz0: sz0, tl: tl, Tl: Tl, lx: lx, lz: sz0 + (rr() - 0.5) * 0.5, ly: ys + 0.05 + (grain ? rr() * 0.12 * Math.max(0, 1 - Math.abs(lx - 0) / 2) : rr() * 0.03), a: a, r: r, ph: rr() * 6 }); ps.col(i, grain ? 0x8f5f1c : 0x7a7050); } ps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Winnowing grain</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Winnowing</div><div><i style="background:#b0792a"></i>Grain (heavy, falls near)</div><div><i style="background:#a89d72"></i>Husk (light, blown away)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      return { upd: function (t, clock) {
        var tau = t * HOD, bY = basketY(t), i, nG = 0, nH = 0; bg.position.set(bx, bY, 0); hands.forEach(function (H) { var hp = V(bx + H.s * 1.02, bY - 0.05, 0), sh = V(bx + H.s * 0.5, -0.45, fz); H.h.position.copy(hp); armTo(H.a, sh, hp); armTo(H.sl, sh, sh.clone().lerp(hp, 0.45)); });
        for (i = 0; i < parts.length; i++) { var p = parts[i], pos, sc = p.grain ? 0.07 : 0.1, sy = p.grain ? null : 0.035;
          if (tau < p.tl) { pos = V(bx + Math.cos(p.a) * p.r * 0.9, bY + 0.08 + (p.grain ? 0 : 0.02), Math.sin(p.a) * p.r * 0.9); }
          else { var tm = tau - p.tl; if (tm < p.Tl) { var e = 1 - Math.exp(-p.k * tm); pos = V(p.sx0 + w * tm + (p.vx0 - w) * e / p.k, p.sy0 + (p.vy0 + g / p.k) * e / p.k - g * tm / p.k, p.sz0); } else { pos = V(p.lx, p.ly, p.lz); if (p.grain) nG++; else nH++; } }
          ps.set(i, pos, sc, sy, p.grain ? null : V(p.ph, p.ph * 2, 0)); } ps.done();
        sk.forEach(function (s) { var d = s.userData, x = ((d.x + 5 + clock * d.s) % 11) - 5; s.position.set(x, d.y, d.z); s.scale.x = d.l; s.material.opacity = 0.35 * sm(ph(t, 0.04, 0.1)) * (1 - sm(ph(t, 0.85, 0.95))); });
        setLive(v, 'Grain on the ground: ' + nG + ' of 70 · Husk on the ground: ' + nH + ' of 80');
      } };
    }
    function buildHo() { var v = HOV, rr = rnd(1001 + HO.q * 7); v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(HO.q === 2 ? 0.25 : HO.q === 0 ? 0.28 : 0.4); v.size(HO.q === 2 ? 5.2 : HO.q === 0 ? 5.6 : 4.6);
      var s = [hoTea, hoSieve, hoWin][HO.q](v, rr); text('hoName', HOS[HO.q]); text('hoMethod', HOT[HO.q].m); text('hoPart', HOT[HO.q].part); text('hoWhy', HOT[HO.q].why); pressed('ho', String(HO.q)); return s; }
    function loadHo() { HO.S = buildHo(); }
    $$('[data-ho]').forEach(function (b) { b.onclick = function () { HO.P.manual(); HO.q = +b.dataset.ho; loadHo(); HO.P.restart(); }; });
    HO.P = Player(HOV, 'ho', { dur: function () { return HOD; }, apply: function (t, dt, cl) { HO.S.upd(t, cl); HOV.group.rotation.set(0.02, 0.05 * Math.sin(cl * 0.3), 0);
        HOV.cap(HO.q === 0 ? (t < 0.2 ? 'Tea is about to be poured through a strainer.' : t < 0.7 ? 'The liquid passes through the holes. The leaves are too big and stay on the strainer.' : 'The leaves are on the strainer and the tea is in the cup.') : HO.q === 1 ? (t < 0.12 ? 'Flour with bran in it is put in a sieve.' : t < 0.75 ? 'The sieve is shaken. The fine flour falls through the holes.' : 'The bran, which is bigger than the holes, stays on the sieve.') : (t < 0.08 ? 'Wheat mixed with husk is in a winnowing basket and the wind is blowing.' : t < 0.7 ? 'The mixture is tossed into the wind. The light husk is blown away and the heavy grain falls down.' : 'The grain is in a heap near the farmer. The husk is further away.')); },
      next: function () { HO.q = (HO.q + 1) % 3; loadHo(); HO.P.restart(); } });
    HOV.setIntro('Drag to rotate · scroll or pinch to zoom · choose an everyday example');
    HOV.lazy = loadHo;

    /* ═══ 2. WATER TREATMENT (gravity cascade) ═══ */
    var WAV = views.wa, WA = { S: null, P: null }, WAD = 32;
    function buildWa() {
      var v = WAV, rr = rnd(1101), i, G = 9, X = [-4.2, -1.4, 1.4, 4.2], R = 0.95, Yb = [0.1, -0.7, -1.5, -2.5], Ht = [1.5, 1.5, 1.5, 1.0], LV = [1.2, 1.2, 1.2, 0.8];
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.22); v.size(5.9);
      var nm = ['1 Mixing tank', '2 Settling tank', '3 Sand filter', '4 Chlorine tank'], lq = [];
      function lvl(k) { return Yb[k] + 0.06 + LV[k]; }
      X.forEach(function (x, k) {
        var gl = lathe(v, tubePts(R, Ht[k]), GL, x, Yb[k], 0, 28); gl.renderOrder = 5; var l = liquid(v, [0x8a6a3c, 0x8a7a5a, 0x6aa0cc, 0x6fb3e8][k], 0.6, x, Yb[k], 0, R * 0.96, 1); l.material.envMapIntensity = 0.25; l.renderOrder = 2; l.scale.y = LV[k]; l.position.y = Yb[k] + 0.06 + LV[k] / 2; lq.push(l);
        var lb = wplate(nm[k], 3.0, '#ffd166'); lb.position.set(x, Yb[k] + Ht[k] + 0.45, 0); v.group.add(lb);
        if (Yb[k] > -2.4) { var pl = new T.Mesh(new T.BoxGeometry(2.0, Yb[k] + 2.5, 1.6), std(0x39414d, { metalness: 0.4, roughness: 0.7, envMapIntensity: 0.2 })); pl.position.set(x, -2.5 + (Yb[k] + 2.5) / 2 - 0.0, 0); pl.scale.y = 1; v.group.add(pl); pl.position.y = -2.5 + (Yb[k] + 2.5) / 2; }
      });
      // chutes (overflow lips) and the drain of the filter
      var lip = [], land = [];
      for (i = 0; i < 3; i++) { var a = i < 2 ? V(X[i] + R + 0.1, lvl(i) - 0.02, 0) : V(X[2] + R + 0.55, Yb[2] + 0.12, 0), b = V(X[i + 1] - 0.5, lvl(i + 1), 0); lip.push(a); land.push(b); var ch = new T.Mesh(new T.BoxGeometry(i < 2 ? 0.5 : 0.7, 0.07, 0.3), i < 2 ? std(0x8a95a6, { metalness: 0.6, roughness: 0.4 }) : GL.clone()); ch.position.set(a.x - (i < 2 ? 0.15 : 0.35), a.y - 0.05, 0); v.group.add(ch); }
      var dr = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 1, 10), GL.clone()); dr.rotation.z = Math.PI / 2; dr.scale.y = 1.1; dr.position.set(X[2] + R + 0.0, Yb[2] + 0.12, 0); v.group.add(dr);
      var inlet = V(X[0] - 0.15, 2.2, 0), inlandY = lvl(0); var pipeIn = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 2.2, 10), steelM); pipeIn.rotation.z = Math.PI / 2; pipeIn.position.set(X[0] - 1.25, 2.2, 0); v.group.add(pipeIn);
      // sand filter layers
      [[0xb89560, 0.5, 0.3], [0x7a7f8a, 0.3, 0.0]].forEach(function (L) { var c = new T.Mesh(cylG, std(L[0], { roughness: 0.95 })); c.scale.set(R * 0.95, L[1], R * 0.95); c.position.set(X[2], Yb[2] + 0.06 + L[2] + L[1] / 2, 0); v.group.add(c); });
      var sandTop = Yb[2] + 0.06 + 0.8;
      function mkDrop(col, y) { var g = new T.Group(); v.group.add(g); var db = new T.Mesh(sphere, std(col, { roughness: 0.6 })); db.scale.set(0.18, 0.26, 0.18); db.position.y = 0.8; g.add(db); var dt = new T.Mesh(new T.CylinderGeometry(0.09, 0.03, 1.1, 10), GL.clone()); dt.position.y = 0.15; g.add(dt); return g; }
      var dprA = mkDrop(0xc0392b), dprD = mkDrop(0x2f9e44);
      // flowing water: continuous streams
      var SD = 36, sPS = PSet(v, lowS, SD * 4, new T.MeshBasicMaterial({ color: 0x9fd0f4, transparent: true, opacity: 0.85 })); sPS.m.castShadow = false; for (i = 0; i < SD * 4; i++) sPS.col(i, 0x9fd0f4); sPS.done();
      var TJ = []; for (i = 0; i < 3; i++) { var dy = lip[i].y - land[i].y, Tj = Math.sqrt(2 * Math.max(dy, 0.05) / G) * 1.0 + 0.0, vx = (land[i].x - lip[i].x) / Math.max(Tj, 0.1), vy0 = (land[i].y - lip[i].y + 0.5 * G * Tj * Tj) / Tj; TJ.push({ Tj: Tj, vx: vx, vy: vy0 }); }
      var NM = 60, NG = 20, NT = NM + NG, ps = PSet(v, lowS, NT, std(0xffffff, { roughness: 0.8, envMapIntensity: 0.3 })), dead = PSet(v, lowS, NG, std(0x6a7078, { roughness: 0.9 })), ND = 12, dps = PSet(v, lowS, ND, new T.MeshBasicMaterial({ color: 0xf0f0e0 })), cps = PSet(v, lowS, ND, new T.MeshBasicMaterial({ color: 0xd4e84a })), P = [];
      dps.m.castShadow = cps.m.castShadow = false; for (i = 0; i < ND; i++) { dps.col(i, 0xf0f0e0); cps.col(i, 0xd4e84a); } dps.done(); cps.done();
      function inTank(k, rad, y) { var a = rr() * 6.28, r = Math.sqrt(rr()) * R * rad; return V(X[k] + Math.cos(a) * r, y, Math.sin(a) * r); }
      function jumpSeg(k, t0, zz) { var Tt = TJ[k].Tj / WAD; return { t0: t0, t1: t0 + Tt, f: function (u) { var s = u * TJ[k].Tj; return V(lip[k].x + TJ[k].vx * s, lip[k].y + TJ[k].vy * s - 0.5 * G * s * s, zz * u); } }; }
      function lerpSeg(t0, t1, a, b, ease) { return { t0: t0, t1: t1, f: function (u) { return a.clone().lerp(b, ease ? sm(u) : u); } }; }
      function wob(k, y, ph) { return V(0, 0, 0); }
      for (i = 0; i < NT; i++) {
        var mud = i < NM, segs = [], ph0 = rr() * 6, A = inTank(0, 0.78, Yb[0] + 0.3 + rr() * 0.9);
        if (mud) {
          var tc = 0.2 + rr() * 0.08, clump = V(X[0] + (rr() - 0.5) * 0.8, Yb[0] + 0.5 + rr() * 0.6, (rr() - 0.5) * 0.8), cl = clump.clone().add(V((rr() - 0.5) * 0.28, (rr() - 0.5) * 0.18, (rr() - 0.5) * 0.28)), fine = rr() < 0.22, tj = 0.34 + rr() * 0.06;
          var lipIn0 = V(lip[0].x - 0.12, lip[0].y, 0), J0 = jumpSeg(0, tj, 0), Bl = J0.f(1), Bf = V(X[1] + (rr() - 0.5) * 1.3, Yb[1] + 0.1 + rr() * 0.15, (rr() - 0.5) * 1.1), tset = tj + 0.01 + 0.2 + rr() * 0.05;
          segs.push(lerpSeg(tc, tc + 0.07, A, cl, true), lerpSeg(tj - 0.05, tj, cl, lipIn0, true), J0);
          if (!fine) segs.push(lerpSeg(J0.t1, tset + 0.04, Bl, Bf, true));
          else { var Bm = V(X[1] + (rr() - 0.5) * 1.0, Yb[1] + 0.35 + rr() * 0.6, (rr() - 0.5) * 1.0), tj2 = 0.6 + rr() * 0.04, lipB = V(lip[1].x - 0.12, lip[1].y, 0), J1 = jumpSeg(1, tj2, 0), Cl = J1.f(1), Cs = V(X[2] + (rr() - 0.5) * 1.3, sandTop + 0.05, (rr() - 0.5) * 1.0); segs.push(lerpSeg(J0.t1, tj2 - 0.06, Bl, Bm, true), lerpSeg(tj2 - 0.06, tj2, Bm, lipB, true), J1, lerpSeg(J1.t1, J1.t1 + 0.1, Cl, Cs, true)); }
          ps.col(i, 0x8a6a3c); P.push({ mud: true, A: A, segs: segs, ph: ph0, sz: 0.075, tcl: tc });
        } else {
          var tj0 = 0.3 + rr() * 0.12, Jg0 = jumpSeg(0, tj0, 0), Bg = V(X[1] + (rr() - 0.5) * 1.2, Yb[1] + 0.3 + rr() * 0.8, (rr() - 0.5) * 1.0), tj1 = 0.55 + rr() * 0.05, Jg1 = jumpSeg(1, tj1, 0), Cg = V(X[2] + (rr() - 0.5) * 1.2, Yb[2] + 0.9 + rr() * 0.3, (rr() - 0.5) * 1.0), tdn = 0.62 + rr() * 0.04, Cb = V(X[2] + (rr() - 0.5) * 0.4, Yb[2] + 0.12, 0), tdr = tdn + 0.12, pipeEnd = V(lip[2].x - 0.3, lip[2].y, 0), Jg2 = jumpSeg(2, tdr + 0.05, 0), Dg = V(X[3] + (rr() - 0.5) * 1.2, Yb[3] + 0.2 + rr() * 0.4, (rr() - 0.5) * 1.0);
          segs.push(lerpSeg(tj0 - 0.05, tj0, A, V(lip[0].x - 0.12, lip[0].y, 0), true), Jg0, lerpSeg(Jg0.t1, tj1 - 0.05, Jg0.f(1), Bg, true), lerpSeg(tj1 - 0.05, tj1, Bg, V(lip[1].x - 0.12, lip[1].y, 0), true), Jg1, lerpSeg(Jg1.t1, tdn, Jg1.f(1), Cg, true), lerpSeg(tdn, tdn + 0.1, Cg, Cb, true), lerpSeg(tdn + 0.1, tdr + 0.05, Cb, pipeEnd, true), Jg2, lerpSeg(Jg2.t1, Jg2.t1 + 0.04, Jg2.f(1), Dg, true));
          ps.col(i, 0x3dbb4a); P.push({ mud: false, A: A, segs: segs, ph: ph0, sz: 0.1, die: 0.88 + rr() * 0.06, Dg: Dg });
        }
      } ps.done(); for (i = 0; i < NG; i++) dead.col(i, 0x6a7078); dead.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Water treatment plant</div><div><i style="background:#8a6a3c"></i>Mud and clay particles</div><div><i style="background:#3dbb4a"></i>Germs</div><div style="font-size:11px;opacity:.8">Water flows downhill from tank to tank</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('waName', 'River water to drinking water'); text('waStep1', 'Alum is added. It makes the tiny mud particles clump together (coagulation).'); text('waStep2', 'The heavy clumps sink to the bottom of the tank (sedimentation). The water on top is clearer.'); text('waStep3', 'The water trickles through sand and gravel (filtration). The fine particles that remain are held back.'); text('waStep4', 'Chlorine is added. It kills the germs. The germs are too small for the filter to stop.');
      function posAt(P0, t, clock) { var s = P0.segs, j; if (t < s[0].t0) return V(P0.A.x + Math.sin(clock * 1.3 + P0.ph) * 0.06, P0.A.y + Math.cos(clock * 1.1 + P0.ph) * 0.05, P0.A.z + Math.cos(clock + P0.ph) * 0.04); for (j = 0; j < s.length; j++) { if (t <= s[j].t1) { if (t >= s[j].t0) return s[j].f(clamp((t - s[j].t0) / Math.max(1e-6, s[j].t1 - s[j].t0), 0, 1)); return j ? s[j - 1].f(1) : P0.A; } } var e = s[s.length - 1].f(1); return V(e.x + Math.sin(clock * 1.2 + P0.ph) * 0.05, e.y + (P0.mud ? 0 : Math.cos(clock + P0.ph) * 0.04), e.z); }
      return { upd: function (t, clock) {
        var i, killed = 0;
        dprA.position.set(X[0] - 0.2, Yb[0] + Ht[0] + 0.9 - 0.4 * sm(ph(t, 0.08, 0.14)) * (1 - sm(ph(t, 0.22, 0.28))), 0); dprD.position.set(X[3] - 0.2, Yb[3] + Ht[3] + 0.9 - 0.4 * sm(ph(t, 0.76, 0.8)) * (1 - sm(ph(t, 0.9, 0.94))), 0);
        for (i = 0; i < NT; i++) { var p = P[i], pos = posAt(p, t, clock), sc = p.sz;
          if (!p.mud) { var dd = t > p.die; sc = dd ? 0.0001 : p.sz; if (dd) killed++; dead.set(i - NM, pos, dd ? 0.09 : 0.0001); }
          ps.set(i, pos, sc); } ps.done(); dead.done();
        // water streams: drops follow the same ballistic arcs
        for (i = 0; i < 3; i++) for (var j = 0; j < SD; j++) { var uu = ((clock * 1.2 + j / SD) % 1) * TJ[i].Tj, idx = i * SD + j, on = t > 0.02 ? 1 : 0; sPS.set(idx, V(lip[i].x + TJ[i].vx * uu, lip[i].y + TJ[i].vy * uu - 0.5 * G * uu * uu, 0), 0.04 * on); }
        for (j = 0; j < SD; j++) { var u0 = ((clock * 1.4 + j / SD) % 1), yy = inlet.y - (inlet.y - inlandY) * u0 * u0; sPS.set(3 * SD + j, V(inlet.x, yy, 0), 0.04); } sPS.done();
        for (i = 0; i < ND; i++) { var u6 = (t - 0.1 - i * 0.006) / 0.05, y6 = Yb[0] + Ht[0] + 0.3 - 6 * u6 * u6 * 0.5, u7 = (t - 0.78 - i * 0.006) / 0.05, y7 = Yb[3] + Ht[3] + 0.3 - 6 * u7 * u7 * 0.5; dps.set(i, V(X[0] - 0.2, Math.max(y6, lvl(0)), 0), u6 > 0 && y6 > lvl(0) ? 0.05 : 0.0001); cps.set(i, V(X[3] - 0.2, Math.max(y7, lvl(3)), 0), u7 > 0 && y7 > lvl(3) ? 0.05 : 0.0001); } dps.done(); cps.done();
        lq[0].material.opacity = 0.65 * (1 - sm(ph(t, 0.3, 0.42)) * 0.85) + 0.08; lq[1].material.opacity = 0.2 + 0.5 * (sm(ph(t, 0.34, 0.4)) * (1 - sm(ph(t, 0.5, 0.64)))); lq[2].material.opacity = 0.3 + 0.2 * sm(ph(t, 0.55, 0.7)); lq[3].material.opacity = 0.3 + 0.15 * sm(ph(t, 0.7, 0.85));
        setLive(v, t < 0.2 ? 'River water with mud and germs' : t < 0.34 ? 'Alum added: the mud particles clump' : t < 0.58 ? 'Clumps settle in the tank' : t < 0.8 ? 'Filtering through sand and gravel' : t < 0.9 ? 'Chlorine is added to the water' : 'Clean water. Germs killed: ' + Math.round(killed / NG * 100) + ' %');
      } };
    }
    function loadWa() { WA.S = buildWa(); }
    WA.P = Player(WAV, 'wa', { dur: function () { return WAD; }, apply: function (t, dt, cl) { WA.S.upd(t, cl); WAV.group.rotation.set(0.02, 0.04 * Math.sin(cl * 0.3), 0);
        WAV.cap(t < 0.1 ? 'River water with mud, clay and germs flows into the plant. Each tank is lower than the one before, so gravity moves the water along.' : t < 0.3 ? 'Alum is added. It makes the tiny clay particles clump together. This is coagulation.' : t < 0.6 ? 'In the settling tank the heavy clumps sink. This is sedimentation.' : t < 0.78 ? 'The water passes through sand and gravel. This is filtration. Germs are too small to be stopped.' : t < 0.92 ? 'Chlorine is added to kill the germs.' : 'The water is clear and safe to drink.'); },
      next: function () { WA.P.restart(); } });
    WAV.setIntro('Drag to rotate · scroll or pinch to zoom · press play to follow the water');
    WAV.lazy = loadWa;

    /* ═══ 3. INDUSTRY ═══ */
    var INS = ['Magnetic separation of iron ore', 'Cream separator (centrifuge)', 'Salt from sea water'], INV = views['in'], IN = { q: 0, S: null, P: null }, IND = 20;
    var INT = [
      { m: 'Magnetic separation', part: 'The magnetic iron ore sticks to the drum and is carried round. The waste rock is not attracted and falls off the end.', why: 'Iron ore is attracted by the magnet inside the drum and the waste rock is not, so the two fall in different places.' },
      { m: 'Centrifugation', part: 'The lighter cream collects near the centre and leaves by one spout. The heavier skim milk is thrown outward and leaves by the other.', why: 'The spinning bowl makes the heavier part of the milk move outward faster than the lighter cream, so the two are separated.' },
      { m: 'Evaporation', part: 'Sunshine evaporates the water from the shallow pans, and the salt is left behind as crystals.', why: 'Water evaporates easily from the large surface of a shallow pan. The dissolved salt cannot evaporate, so it stays and forms crystals.' }
    ];
    function inMag(v, rr) {
      var i, spd = 0.9, bx0 = -3.4, cx = 0.9, cy = -1.45, Rd = 0.75, yTop = cy + Rd, parts = [], g = 9, N = 100, NI = 45;
      var belt = new T.Mesh(new T.BoxGeometry(cx - bx0, 0.1, 1.4), std(0x1f242c, { roughness: 0.9 })); belt.position.set((bx0 + cx) / 2, yTop - 0.06, 0); v.group.add(belt); var stripes = []; for (i = 0; i < 12; i++) { var sp = new T.Mesh(new T.BoxGeometry(0.06, 0.012, 1.38), new T.MeshBasicMaterial({ color: 0x59606c })); sp.position.y = yTop; v.group.add(sp); stripes.push(sp); }
      var roll = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 1.5, 16), steelM); roll.rotation.x = Math.PI / 2; roll.position.set(bx0, yTop - 0.3, 0); v.group.add(roll); link(v, V(bx0, yTop - 0.3, 0.6), V(bx0, -2.5, 0.6), 0.06, steelM); link(v, V(bx0, yTop - 0.3, -0.6), V(bx0, -2.5, -0.6), 0.06, steelM); link(v, V(cx, cy, 0.7), V(cx, -2.5, 0.7), 0.06, steelM); link(v, V(cx, cy, -0.7), V(cx, -2.5, -0.7), 0.06, steelM);
      var drum = new T.Mesh(new T.CylinderGeometry(Rd, Rd, 1.4, 32), std(0x4a5666, { metalness: 0.7, roughness: 0.4 })); drum.rotation.x = Math.PI / 2; drum.position.set(cx, cy, 0); v.group.add(drum); var mk = new T.Mesh(new T.BoxGeometry(0.5, 0.3, 1.45), std(0xd7263d, { roughness: 0.4 })); mk.position.set(cx, cy + 0.2, 0); v.group.add(mk);
      var hop = new T.Mesh(new T.CylinderGeometry(0.7, 0.2, 0.9, 4, 1, true), std(0x6b7380, { roughness: 0.6, side: T.DoubleSide })); hop.position.set(bx0 + 0.9, yTop + 1.1, 0); hop.rotation.y = Math.PI / 4; v.group.add(hop); link(v, V(bx0 + 0.9, yTop + 0.6, 0.3), V(bx0 + 0.9, yTop + 0.0, 0.3), 0.01, steelM);
      [[2.7, 0xb89560, 'Waste rock'], [-0.2, 0x4a2a22, 'Iron ore']].forEach(function (b) { var bn = lathe(v, tubePts(0.85, 1.2), GL, b[0], -2.5, 0, 24); bn.renderOrder = 4; var lb = wplate(b[2], 2.0, '#ffffff'); lb.position.set(b[0], -1.0, 0.9); v.group.add(lb); });
      var ps = PSet(v, lowS, N, std(0xffffff, { roughness: 0.9, envMapIntensity: 0.3 }));
      for (i = 0; i < N; i++) { var iron = i < NI, te = (0.06 + 0.5 * rr()) * IND, zz = (rr() - 0.5) * 1.0, arr = te + 0.5 + (cx - 0.25 - (bx0 + 0.9)) / spd; parts.push({ iron: iron, te: te, z: zz, arr: arr, sc: iron ? 0.075 : 0.08, lx: iron ? -0.2 + (rr() - 0.5) * 0.8 : 2.7 + (rr() - 0.5) * 0.9, lz: (rr() - 0.5) * 0.6, ly: -2.4 + rr() * 0.3, ph: rr() * 6 }); ps.col(i, iron ? 0x2a1d1a : 0xb89560); } ps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Magnetic separation of iron ore</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Magnetic separation</div><div><i style="background:#2a1d1a"></i>Iron ore (magnetic)</div><div><i style="background:#b89560"></i>Waste rock (not magnetic)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      return { upd: function (t, clock) {
        var tau = t * IND, i, a = 0, b2 = 0, w = spd / Rd; drum.rotation.y = 0; mk.position.set(cx + Math.sin(tau * w * 0) * 0, cy + 0.2, 0);
        stripes.forEach(function (s, k) { s.position.x = bx0 + (((k / 12) * (cx - bx0) + tau * spd) % (cx - bx0)); });
        for (i = 0; i < N; i++) { var p = parts[i], pos;
          if (tau < p.te) { pos = V(0, -9, 0); }
          else if (tau < p.te + 0.5) { var u = (tau - p.te) / 0.5; pos = V(bx0 + 0.9, yTop + 0.9 - (0.9 - 0.06) * u * u + 0 - 0.0, p.z); }
          else if (tau < p.arr) pos = V(bx0 + 0.9 + (tau - p.te - 0.5) * spd, yTop + 0.05, p.z);
          else { var s = tau - p.arr; if (p.iron) { var psi = w * s, rel = 3.9; if (psi < rel) { var ang = Math.PI / 2 - psi; pos = V(cx + (Rd + 0.04) * Math.cos(ang), cy + (Rd + 0.04) * Math.sin(ang), p.z); } else { var ang2 = Math.PI / 2 - rel, x0 = cx + (Rd + 0.04) * Math.cos(ang2), y0 = cy + (Rd + 0.04) * Math.sin(ang2), gt = (s - rel / w), yl = p.ly, T0 = Math.sqrt(2 * Math.max(y0 - yl, 0.01) / g), k = clamp(gt / T0, 0, 1); pos = V(x0 + (p.lx - x0) * k, y0 - 0.5 * g * Math.min(gt, T0) * Math.min(gt, T0) * (y0 - yl) / (0.5 * g * T0 * T0), p.z + (p.lz - p.z) * k); if (k >= 1) a++; } }
            else { var x0g = cx - 0.25, y0g = yTop + 0.05, gt2 = s, yl2 = p.ly, T1 = Math.sqrt(2 * (y0g - yl2) / g), k2 = clamp(gt2 / T1, 0, 1); pos = V(x0g + spd * Math.min(gt2, T1) + (p.lx - (x0g + spd * T1)) * k2 * k2 * 0 , y0g - 0.5 * g * Math.min(gt2, T1) * Math.min(gt2, T1), p.z + (p.lz - p.z) * k2); if (k2 >= 1) { pos = V(p.lx, yl2, p.lz); b2++; } } }
          ps.set(i, pos, p.sc); } ps.done();
        setLive(v, 'Iron ore in its bin: ' + a + ' of ' + NI + ' · Waste rock in its bin: ' + b2 + ' of ' + (N - NI));
      } };
    }
    function inCream(v, rr) {
      var i, N = 120, NF = 50, parts = [], bowlX = 0, bowlY = -0.7, R = 1.15;
      var base = new T.Mesh(new T.CylinderGeometry(1.3, 1.5, 0.9, 24), std(0x39414d, { metalness: 0.5, roughness: 0.5 })); base.position.set(bowlX, -2.0, 0); v.group.add(base);
      var bowl = new T.Group(); bowl.position.set(bowlX, bowlY, 0); v.group.add(bowl); var shell = new T.Mesh(new T.CylinderGeometry(R, R * 0.8, 1.7, 36, 1, true), new T.MeshPhysicalMaterial({ color: 0xcfe0f5, roughness: 0.1, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false })); shell.renderOrder = 4; bowl.add(shell);
      for (i = 0; i < 6; i++) { var cone = new T.Mesh(new T.ConeGeometry(0.95 - i * 0.04, 0.22, 24, 1, true), new T.MeshBasicMaterial({ color: 0x8794a8, wireframe: true, transparent: true, opacity: 0.4 })); cone.position.y = -0.55 + i * 0.22; bowl.add(cone); }
      var tank = new T.Mesh(new T.CylinderGeometry(0.55, 0.4, 0.8, 16), std(0xb8c4d6, { metalness: 0.4, roughness: 0.4 })); tank.position.set(0, 1.6, 0); v.group.add(tank);
      var j1 = lathe(v, tubePts(0.6, 1.2), GL, -2.8, -2.5, 0, 24), j2 = lathe(v, tubePts(0.6, 1.2), GL, 2.8, -2.5, 0, 24); j1.renderOrder = j2.renderOrder = 4; var l1 = liquid(v, 0xe8b830, 0.8, -2.8, -2.44, 0, 0.58, 1), l2 = liquid(v, 0xdfe3ea, 0.85, 2.8, -2.44, 0, 0.58, 1); l1.material.envMapIntensity = l2.material.envMapIntensity = 0.3;
      var lb1 = wplate('Cream', 1.4, '#ffd166'), lb2 = wplate('Skim milk', 1.8, '#ffffff'); lb1.position.set(-2.8, -0.9, 0); lb2.position.set(2.8, -0.9, 0); v.group.add(lb1); v.group.add(lb2);
      link(v, V(-0.25, bowlY + 0.9, 0), V(-2.8, -0.8, 0), 0.05, steelM); link(v, V(0.35, bowlY + 0.9, 0), V(2.8, -0.8, 0), 0.05, steelM);
      var ps = PSet(v, lowS, N, std(0xffffff, { roughness: 0.5, envMapIntensity: 0.3 })), ND = 40, dc = PSet(v, lowS, ND, new T.MeshBasicMaterial({ color: 0xe8b830 })), dk2 = PSet(v, lowS, ND, new T.MeshBasicMaterial({ color: 0xe9edf2 })), g = 9; dc.m.castShadow = dk2.m.castShadow = false;
      for (i = 0; i < N; i++) { var fat = i < NF, a = rr() * 6.28; parts.push({ fat: fat, a: a, r0: 0.2 + rr() * 0.8, y: bowlY - 0.5 + rr() * 1.0, ph: rr() * 6, w: 2 + rr() }); ps.col(i, fat ? 0xe8b830 : 0xdfe3ea); } ps.done(); for (i = 0; i < ND; i++) { dc.col(i, 0xe8b830); dk2.col(i, 0xe9edf2); } dc.done(); dk2.done();
      var td = []; for (i = 0; i < ND; i++) td.push([(0.42 + 0.5 * i / ND) * IND, (0.42 + 0.5 * i / ND) * IND + 0.04]);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Cream separator</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Centrifugation</div><div><i style="background:#e8b830"></i>Cream (lighter)</div><div><i style="background:#dfe3ea"></i>Skim milk (heavier)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      return { upd: function (t, clock) {
        var tau = t * IND, spin = sm(ph(t, 0.05, 0.3)), ang = clock * 9 * spin, i, mig = sm(ph(t, 0.25, 0.5)); bowl.rotation.y = ang;
        for (i = 0; i < N; i++) { var p = parts[i], r = p.fat ? p.r0 + (0.12 - p.r0) * mig : p.r0 + (0.95 - p.r0) * mig * 0.8, aa = p.a + ang * (0.6 + 0.3 * p.w / 3) * 0 + clock * 6 * spin * (p.fat ? 1 : 1), sc = 0.06; ps.set(i, V(bowlX + Math.cos(aa) * r, p.y + Math.sin(clock + p.ph) * 0.03, Math.sin(aa) * r), sc); } ps.done();
        var nC = 0, nS = 0; for (i = 0; i < ND; i++) { var d = td[i], g1 = tau - d[0], hC = -0.8 - 4.5 * g1 * g1 * 0.0, y1 = -0.15 - 0.5 * g * g1 * g1; var cOn = g1 > 0 && y1 > -2.3 + l1.scale.y * 0.5; dc.set(i, V(-2.8 + (-0.25 - -2.8) * Math.max(0, 1 - g1 * 3) * 0, cOn ? y1 : -9, 0), cOn ? 0.05 : 0.0001); if (g1 > 0.3) nC++; var y2 = -0.15 - 0.5 * g * g1 * g1, sOn = g1 > 0 && y2 > -2.3 + l2.scale.y * 0.5; dk2.set(i, V(2.8, sOn ? y2 : -9, 0), sOn ? 0.05 : 0.0001); if (g1 > 0.3) nS++; } dc.done(); dk2.done();
        var fc = clamp(nC / ND, 0, 1) * 0.5, fs = clamp(nS / ND, 0, 1) * 0.9; l1.scale.set(0.6, Math.max(fc, 0.001), 0.6); l1.position.set(-2.8, -2.44 + fc / 2, 0); l1.visible = fc > 0.04; l2.scale.set(0.6, Math.max(fs, 0.001), 0.6); l2.position.set(2.8, -2.44 + fs / 2, 0); l2.visible = fs > 0.04;
        setLive(v, t < 0.25 ? 'The bowl is speeding up' : t < 0.5 ? 'The cream moves to the centre and the skim milk moves outward' : 'Cream collected: ' + Math.round(clamp(nC / ND, 0, 1) * 100) + ' % · Skim milk collected: ' + Math.round(clamp(nS / ND, 0, 1) * 100) + ' %');
      } };
    }
    function inSalt(v, rr) {
      var i, X = [-3.0, 0, 3.0], W = 1.25, N = 50, cr = [], lq = [], pans = [];
      X.forEach(function (x, k) { var pn = new T.Mesh(new T.BoxGeometry(W * 2, 0.22, 1.9), std(0x4a3a2a, { roughness: 0.9, envMapIntensity: 0.2 })); pn.position.set(x, -2.4, 0); v.group.add(pn); var l = new T.Mesh(new T.BoxGeometry(W * 1.9, 1, 1.75), new T.MeshPhysicalMaterial({ color: [0x4f9ad0, 0x3d8aa8, 0x3a8a8a][k], roughness: 0.1, transparent: true, opacity: 0.75, depthWrite: false, envMapIntensity: 0.3 })); l.renderOrder = 2; v.group.add(l); lq.push(l); var lb = wplate(['Pan 1', 'Pan 2', 'Pan 3'][k], 1.2, '#ffd166'); lb.position.set(x, -1.2, 1.1); v.group.add(lb); });
      var sun = sprite(v, 0xffd35a, 4.0, true); sun.position.set(-3.6, 2.6, -1); var sun2 = sprite(v, 0xfff3b0, 1.6, true); sun2.position.set(-3.6, 2.6, -1);
      var NC = 70, cs = PSet(v, new T.BoxGeometry(1, 1, 1), NC, std(0xf2f4f8, { roughness: 0.3, envMapIntensity: 0.4 })); for (i = 0; i < NC; i++) { cr.push({ x: (rr() - 0.5) * 2.1, z: (rr() - 0.5) * 1.5, s: 0.07 + rr() * 0.07, r: V(rr() * 3, rr() * 3, rr() * 3), d: rr() * 0.3 }); cs.col(i, 0xf2f4f8); } cs.done();
      var NV = 36, vp = PSet(v, lowS, NV, std(0xffffff, { roughness: 0.2, transparent: true, opacity: 0.4 })); vp.m.castShadow = false; var VP = []; for (i = 0; i < NV; i++) { VP.push({ k: i % 3, x: (rr() - 0.5) * 2, z: (rr() - 0.5) * 1.3, o: rr(), s: 0.12 + rr() * 0.1 }); vp.col(i, 0xffffff); } vp.done();
      var rays = []; for (i = 0; i < 8; i++) { var rm = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 7, 5), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false })); rm.position.set(-3.6 + 1.6 + i * 0.2, 0.3 - i * 0.05, -1); rm.rotation.z = -1.0 + i * 0.04; v.group.add(rm); rays.push(rm); }
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Salt from sea water</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Evaporation</div><div><i style="background:#4f9ad0"></i>Sea water (water with dissolved salt)</div><div><i style="background:#f2f4f8"></i>Salt crystals</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      return { upd: function (t, clock) {
        var i, lev = [0.55 - 0.05 * t * 3, 0.55 - 0.3 * sm(ph(t, 0.1, 0.55)), 0.5 - 0.46 * sm(ph(t, 0.2, 0.9))], crt = sm(ph(t, 0.6, 0.97));
        lq.forEach(function (l, k) { var h = Math.max(lev[k], 0.001); l.scale.y = h; l.position.set(X[k], -2.29 + h / 2, 0); l.visible = h > 0.02; });
        for (i = 0; i < NC; i++) { var c = cr[i]; cs.set(i, V(X[2] + c.x, -2.29 + c.s * 0.5, c.z), c.s * clamp((crt * 1.3 - c.d), 0, 1) + 0.0001, null, c.r); } cs.done();
        for (i = 0; i < NV; i++) { var q = VP[i], u = (clock * q.s + q.o) % 1, act = 0.5 + 0.5 * sm(ph(t, 0.05, 0.3)); vp.set(i, V(X[q.k] + q.x + u * 0.4, -2.0 + u * 2.4, q.z), (0.05 + 0.1 * u) * act * (u > 0.97 ? 0.01 : 1) * (q.k === 2 && t > 0.9 ? 0.2 : 1)); } vp.done();
        sun.material.opacity = 0.55 + 0.1 * Math.sin(clock * 2); rays.forEach(function (r, k) { r.material.opacity = 0.1 + 0.05 * Math.sin(clock * 1.5 + k); });
        setLive(v, t < 0.5 ? 'The Sun warms the water and it evaporates' : 'Water left in pan 3: ' + Math.round(clamp((lev[2] / 0.5), 0, 1) * 100) + ' % · Salt is crystallising');
      } };
    }
    function buildIn() { var v = INV, rr = rnd(1201 + IN.q * 7); v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.32); v.size(IN.q === 1 ? 5.0 : IN.q === 0 ? 5.2 : 5.6);
      var s = [inMag, inCream, inSalt][IN.q](v, rr); text('inName', INS[IN.q]); text('inMethod', INT[IN.q].m); text('inPart', INT[IN.q].part); text('inWhy', INT[IN.q].why); pressed('in', String(IN.q)); return s; }
    function loadIn() { IN.S = buildIn(); }
    $$('[data-in]').forEach(function (b) { b.onclick = function () { IN.P.manual(); IN.q = +b.dataset.in; loadIn(); IN.P.restart(); }; });
    IN.P = Player(INV, 'in', { dur: function () { return IND; }, apply: function (t, dt, cl) { IN.S.upd(t, cl); INV.group.rotation.set(0.02, 0.04 * Math.sin(cl * 0.3), 0);
        INV.cap(IN.q === 0 ? (t < 0.1 ? 'Crushed ore is fed onto a belt that carries it to a magnetic drum.' : t < 0.7 ? 'The drum contains a strong magnet. The iron ore sticks to the drum, and the waste rock falls straight off.' : 'The iron ore is dropped into its own bin when it leaves the magnet.') : IN.q === 1 ? (t < 0.25 ? 'Milk is poured into a bowl, which starts to spin very fast.' : t < 0.5 ? 'The heavier skim milk is thrown outward. The lighter cream stays near the centre.' : 'Cream leaves by one spout and skim milk by the other.') : (t < 0.5 ? 'Sea water flows into shallow pans. The Sun warms it and the water evaporates.' : 'The water in the last pan nearly disappears and the salt is left as crystals.')); },
      next: function () { IN.q = (IN.q + 1) % 3; loadIn(); IN.P.restart(); } });
    INV.setIntro('Drag to rotate · scroll or pinch to zoom · choose an industry example');
    INV.lazy = loadIn;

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
    /* ═══ 4. CHOOSE ═══ */
    var NM5 = ['Filtration', 'Sieving', 'Winnowing', 'Evaporation', 'Centrifugation', 'Magnetic separation'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'Straining tea', comp: 'Tea leaves in tea', k: 0, a: 0, why: 'The strainer has holes that let the liquid through but stop the leaves. This is filtration.' },
      { n: 'Sifting flour', comp: 'Fine flour and big pieces of bran', k: 1, a: 1, why: 'The holes of the sieve are smaller than the bran pieces and bigger than the flour particles. This is sieving.' },
      { n: 'Separating husk from wheat', comp: 'Heavy grain and light husk, in the wind', k: 2, a: 2, why: 'The wind blows the light husk away while the heavy grain falls down. This is winnowing.' },
      { n: 'Making salt from sea water', comp: 'Salt dissolved in sea water in shallow pans', k: 3, a: 3, why: 'The Sun makes the water evaporate and the salt is left behind. This is evaporation.' },
      { n: 'Taking cream out of milk', comp: 'Cream and skim milk', k: 4, a: 4, why: 'A spinning bowl throws the heavier skim milk outward and the cream stays near the centre. This is centrifugation.' },
      { n: 'Removing iron from ore', comp: 'Iron ore and waste rock on a belt', k: 5, a: 5, why: 'A magnet attracts the iron ore and not the waste rock. This is magnetic separation.' },
      { n: 'Removing coffee grounds', comp: 'Coffee grounds and liquid coffee, in filter paper', k: 0, a: 0, why: 'The filter paper lets the liquid coffee pass and holds back the grounds. This is filtration.' },
      { n: 'Separating pebbles from sand', comp: 'Sand and larger pebbles', k: 1, a: 1, why: 'Sand falls through the holes of a sieve and the bigger pebbles stay on it. This is sieving.' },
      { n: 'Drying clothes in the Sun', comp: 'Water leaves the wet clothes', k: 3, a: 3, why: 'The water on the clothes turns to vapour in the warm air. This is evaporation.' },
      { n: 'Separating blood cells in a laboratory', comp: 'Blood cells and plasma in a tube', k: 4, a: 4, why: 'A laboratory centrifuge spins the tubes so the heavy cells are thrown to the bottom. This is centrifugation.' }
    ];
    function vigFil(v, rr) {
      var fx = 0, Hf = 1.5, Rf = 1.35, ytip = 0.4, i;
      var rod = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4.4, 12), steelM); rod.position.set(2.4, -0.3, 0); v.group.add(rod); link(v, V(2.4, 1.0, 0), V(0.75, 1.0, 0), 0.05, steelM);
      var fun = lathe(v, [[0.11, -0.85], [0.11, 0], [Rf, Hf], [Rf + 0.05, Hf + 0.04]], GL, fx, ytip, 0, 40); fun.material = GL.clone(); fun.material.side = T.DoubleSide;
      lathe(v, [[0.03, 0.05], [Rf - 0.07, Hf - 0.03]], new T.MeshStandardMaterial({ color: 0xf2ecd9, roughness: 0.9, side: T.DoubleSide, transparent: true, opacity: 0.92 }), fx, ytip, 0, 40);
      var coll = lathe(v, tubePts(1.1, 2.1), GL, fx, -2.5, 0, 36); coll.renderOrder = 3; var cl = liquid(v, 0x8fc8f2, 0.6, fx, -2.2, 0, 1.06, 0.7);
      var res = PSet(v, sphere, 70, std(0xffffff, { roughness: 0.7 })), dr = PSet(v, sphere, 12, std(0x9fd2ff, { roughness: 0.05, transparent: true, opacity: 0.75 })), sw = PSet(v, sphere, 40, std(0x9fd2ff, { roughness: 0.05, transparent: true, opacity: 0.7 }));
      for (i = 0; i < 70; i++) { var a = rr() * 6.28, yl = 0.1 + 0.7 * Math.pow(rr(), 1.6), rp = 0.1 + (Rf - 0.1) * (yl / Hf) - 0.11; res.col(i, 0x4a3118); res.set(i, V(Math.cos(a) * rp, ytip + yl, Math.sin(a) * rp), 0.07); } res.done(); for (i = 0; i < 12; i++) dr.col(i, 0xaad6ff); for (i = 0; i < 40; i++) sw.col(i, 0xaad6ff); dr.done(); sw.done();
      var fw = liquid(v, 0x7a5a34, 0.6, fx, ytip + 0.45, 0, 0.62, 0.8);
      return { upd: function (clock) { for (var i = 0; i < 12; i++) { var u = (clock * 0.9 + i / 12) % 1; dr.set(i, V(0, ytip - 0.85 - u * 1.3, 0), 0.05 * (u < 0.98 ? 1 : 0.001)); } dr.done(); for (i = 0; i < 40; i++) { var q = (clock * 0.5 + i / 40) % 1, ang = i * 2.4; sw.set(i, V(Math.cos(ang) * (0.7 - 0.6 * q) * 0.9, ytip + 1.45 - q * 1.2, Math.sin(ang) * (0.7 - 0.6 * q) * 0.9), 0.035 * (q < 0.95 ? 1 : 0.01)); } sw.done(); } };
    }
    function vigSieve(v, rr) { var i, ps = PSet(v, sphere, 60, std(0xffffff, { roughness: 0.8 })), P = [], sv = new T.Group(); v.group.add(sv); sv.position.y = 0;
      var fr = new T.Mesh(new T.TorusGeometry(1.6, 0.09, 10, 48), std(0x8a5a2b, { roughness: 0.7 })); fr.rotation.x = Math.PI / 2; sv.add(fr); var lv = [], x; for (x = -1.6; x <= 1.6; x += 0.2) { var hh = Math.sqrt(Math.max(0, 2.56 - x * x)); lv.push(x, 0, -hh, x, 0, hh, -hh, 0, x, hh, 0, x); } var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lv, 3)); sv.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xdfe6f0 })));
      for (i = 0; i < 60; i++) { var big = i < 15; P.push({ a: rr() * 6.28, r: Math.sqrt(rr()) * 1.3, o: rr(), big: big, s: 0.2 + rr() * 0.2 }); ps.col(i, big ? 0x6e7076 : 0x7a5a34); }
      return { upd: function (clock) { sv.position.x = Math.sin(clock * 15) * 0.05; for (var j = 0; j < 60; j++) { var p = P[j], u = (clock * p.s + p.o) % 1; if (p.big) ps.set(j, V(Math.cos(p.a) * p.r + sv.position.x, 0.2 + Math.abs(Math.sin(clock * 15 + j)) * 0.03, Math.sin(p.a) * p.r), 0.14); else ps.set(j, V(Math.cos(p.a) * p.r, 0.05 - u * 2.1, Math.sin(p.a) * p.r), 0.06 * (u > 0.96 ? 0.01 : 1)); } ps.done(); } }; }
    function vigWin(v, rr) { var i, ps = PSet(v, lowS, 60, std(0xffffff, { roughness: 0.9 })), P = []; for (i = 0; i < 60; i++) { var g = i < 30; P.push({ g: g, o: rr(), s: 0.25 + rr() * 0.1, z: (rr() - 0.5) * 1.6 }); ps.col(i, g ? 0xb0792a : 0xa89d72); }
      return { upd: function (clock) { for (var j = 0; j < 60; j++) { var p = P[j], u = (clock * p.s + p.o) % 1, x = p.g ? -0.5 + u * 0.9 : -0.5 + u * 3.5, y = 0.6 + 2.0 * u * (1 - u) * (p.g ? 1.0 : 0.8) - u * (p.g ? 2.9 : 2.3) * 0.0 - (p.g ? 3.0 : 2.9) * u * u * 0.5 * 2 + (p.g ? 0 : 0.0); ps.set(j, V(x, Math.max(-2.4, y - 0.0), p.z), 0.07); } ps.done(); } }; }
    function vigEvap(v, rr) { var i, d = lathe(v, [[0, 0.05], [1.2, 0.1], [1.7, 0.6], [1.75, 0.65], [1.65, 0.5], [1.1, 0.04], [0, 0]], std(0x2a3140, { roughness: 0.6, envMapIntensity: 0.3 }), 0, -2.0, 0, 40); d.material.side = T.DoubleSide; var l = liquid(v, 0x4f9ad0, 0.7, 0, -1.9, 0, 1.3, 0.3), fl = flameSet(v, 0, -2.2, 0, 1.0), ps = PSet(v, lowS, 30, std(0xffffff, { roughness: 0.2, transparent: true, opacity: 0.4 })), P = []; for (i = 0; i < 30; i++) { P.push({ a: rr() * 6.28, r: rr() * 0.9, o: rr(), s: 0.1 + rr() * 0.1 }); ps.col(i, 0xffffff); } ps.castShadow = false;
      return { upd: function (clock) { fl.set(1, clock); for (var j = 0; j < 30; j++) { var p = P[j], u = (clock * p.s + p.o) % 1; ps.set(j, V(Math.cos(p.a) * p.r, -1.6 + u * 2.4, Math.sin(p.a) * p.r), (0.05 + 0.12 * u) * (u > 0.97 ? 0.01 : 1)); } ps.done(); } }; }
    function vigCen(v, rr) {
      var cg = new T.Group(); v.group.add(cg); var b0 = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 0.1, 40), dark); b0.position.y = -2.44; v.group.add(b0); var col = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 2.3, 20), std(0x5a6577, { metalness: 0.7, roughness: 0.4 })); col.position.y = -1.3; v.group.add(col);
      cg.position.y = -0.7; var k, tubes = []; for (k = 0; k < 2; k++) { var arm = new T.Group(); arm.rotation.y = k * Math.PI; cg.add(arm); var ab = new T.Mesh(new T.BoxGeometry(1.4, 0.1, 0.2), std(0x9aa4b2, { metalness: 0.9, roughness: 0.3 })); ab.position.x = 0.7; arm.add(ab); var piv = new T.Group(); piv.position.x = 1.4; piv.rotation.z = 1.3; arm.add(piv); var t = new T.Mesh(new T.LatheGeometry([[0.27, 0.3], [0.27, -1.55], [0.15, -1.78], [0, -1.82]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 20), GL); t.renderOrder = 4; piv.add(t); var lq = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0xf0d27a, transparent: true, opacity: 0.8, roughness: 0.1 })); lq.scale.set(0.24, 1.1, 0.24); lq.position.y = -0.95; piv.add(lq); var dd = new T.Mesh(cylG, std(0xb01818, { roughness: 0.4 })); dd.scale.set(0.24, 0.45, 0.24); dd.position.y = -1.55; piv.add(dd); }
      return { upd: function (clock) { cg.rotation.y = clock * 6; } };
    }
    function vigMag(v, rr) { var i, ps = PSet(v, sphere, 70, std(0xffffff, { roughness: 0.7, metalness: 0.2 })), P = [], d = lathe(v, [[0, 0.03], [1.8, 0.03], [1.9, 0.25], [1.8, 0], [0, 0]], std(0x2c3442, { roughness: 0.55, metalness: 0.5 }), 0, -2.5, 0, 40); d.material.side = T.DoubleSide;
      var mg = new T.Group(); v.group.add(mg); var nb = new T.Mesh(new T.BoxGeometry(0.5, 0.8, 0.5), std(0xd7263d, { roughness: 0.4 })), sb = new T.Mesh(new T.BoxGeometry(0.5, 0.8, 0.5), std(0x2f6fdd, { roughness: 0.4 })); nb.position.y = 0.4; sb.position.y = -0.4; mg.add(nb); mg.add(sb); mg.position.y = -0.9;
      for (i = 0; i < 70; i++) { P.push({ a: rr() * 6.28, r: Math.sqrt(rr()) * 1.4, o: rr(), mag: i < 30, lr: 0.3 * Math.sqrt(rr()) }); ps.col(i, i < 30 ? 0x2b2f38 : 0xb89560); }
      return { upd: function (clock) { var cyc = (clock * 0.1) % 1, lift = sm(ph(cyc, 0.1, 0.4)) * (1 - sm(ph(cyc, 0.8, 0.9))); mg.position.x = Math.sin(clock * 0.6) * 0.5; for (var j = 0; j < 70; j++) { var p = P[j], x = Math.cos(p.a) * p.r, z = Math.sin(p.a) * p.r, y = -2.4; if (p.mag) { var u = lift * clamp(1.1 - Math.abs(x - mg.position.x) * 0.5, 0, 1); x += (mg.position.x + Math.cos(p.a) * p.lr - x) * u * u; y += (-1.38 - y) * u * u; z += (Math.sin(p.a) * p.lr - z) * u * u; } ps.set(j, V(x, y, z), 0.06); } ps.done(); } }; }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Look at the situation and choose the method used.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', s.comp); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) {
        var v = CV, rr = rnd(17 + Q.i * 5); lay(v, -2.45); v.size(s.k === 4 ? 4.4 : 4.8); v.elev(0.42);
        CC.S = [vigFil, vigSieve, vigWin, vigEvap, vigCen, vigMag][s.k](v, rr);
        v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + s.n + '</div><div>' + s.comp + '</div>';
      } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.group.rotation.set(0.04, 0.12 * Math.sin(Q5.clock * 0.3), 0); CV.cap(Q5.ans ? Q5.cur().why : 'Which method is used here?'); };
    CV.setIntro('Drag to rotate · scroll or pinch to zoom · choose the method');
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
