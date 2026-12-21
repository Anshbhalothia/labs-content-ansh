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

  var views = {}, active = 'sf';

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
      r.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.5 : 2));
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      var scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
      scene.add(new T.HemisphereLight(0xb7c8f0, 0x1a2238, 0.7));
      var sun = new T.DirectionalLight(0xfff3e0, 1.25); sun.position.set(4, 8, 6); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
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
    views.sf = new View('sf'); views.sb = new View('sb'); views.cf = new View('cf'); views.ch = new View('ch');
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
    /* ═══ 1. SEPARATING FUNNEL ═══ */
    var PF = [[0.07, 0], [0.07, 0.55], [0.1, 0.8], [0.35, 1.15], [0.9, 1.55], [1.2, 2.1], [1.25, 2.45], [1.05, 2.95], [0.45, 3.45], [0.25, 3.75], [0.25, 4.0]], YT = 0.55, FH = 4.0;
    function rF(y) { for (var k = 0; k < PF.length - 1; k++) if (y <= PF[k + 1][1]) { var f = (y - PF[k][1]) / (PF[k + 1][1] - PF[k][1] || 1); return PF[k][0] + (PF[k + 1][0] - PF[k][0]) * clamp(f, 0, 1); } return 0.25; }
    var VT = (function () { var a = [0], k, n = 400; for (k = 1; k <= n; k++) { var y = k / n * FH, r = rF(y - FH / n / 2); a.push(a[k - 1] + Math.PI * r * r * FH / n); } return a; })();
    function volOf(y) { var f = clamp(y / FH, 0, 1) * 400, k = Math.min(399, Math.floor(f)); return VT[k] + (VT[k + 1] - VT[k]) * (f - k); }
    function yOfVol(vol) { var lo = 0, hi = FH, k; for (k = 0; k < 24; k++) { var m = (lo + hi) / 2; if (volOf(m) > vol) hi = m; else lo = m; } return (lo + hi) / 2; }
    function lathePart(ya, yb) { var pts = [new T.Vector2(0, ya)], k; pts.push(new T.Vector2(Math.max(rF(ya) - 0.02, 0.01), ya)); for (k = 0; k < PF.length; k++) if (PF[k][1] > ya && PF[k][1] < yb) pts.push(new T.Vector2(Math.max(PF[k][0] - 0.02, 0.01), PF[k][1])); pts.push(new T.Vector2(Math.max(rF(yb) - 0.02, 0.01), yb)); pts.push(new T.Vector2(0, yb)); return new T.LatheGeometry(pts, 40); }
    var SFM = [
      { n: 'Oil and water', up: { n: 'Oil', col: 0xe8c23a, op: 0.7, rho: 0.9 }, lo: { n: 'Water', col: 0x3f8fe0, op: 0.6, rho: 1.0 }, fa: 0.45, why: 'Oil does not mix with water and is lighter than water, so it floats as the upper layer. The denser water forms the lower layer.' },
      { n: 'Kerosene and water', up: { n: 'Kerosene', col: 0xf3a23a, op: 0.6, rho: 0.8 }, lo: { n: 'Water', col: 0x3f8fe0, op: 0.6, rho: 1.0 }, fa: 0.4, why: 'Kerosene does not mix with water and is lighter than water, so it forms the upper layer.' },
      { n: 'Water and chloroform', up: { n: 'Water', col: 0x3f8fe0, op: 0.6, rho: 1.0 }, lo: { n: 'Chloroform', col: 0xcfd9a8, op: 0.55, rho: 1.5 }, fa: 0.5, why: 'Chloroform does not mix with water, but it is denser. So here the chloroform is the lower layer and the water is the upper layer.' }
    ], SFV = views.sf, SF = { q: 0, S: null, P: null }, SFD = 28;
    function buildSf() {
      var v = SFV, m = SFM[SF.q], rr = rnd(71 + SF.q * 3), i, fx = 0.6, ytip = -1.35, yp = 1.6, Rb = 0.95;
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.35); v.size(4.7);
      var rod = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 5.2, 12), steelM); rod.position.set(fx - 2.1, 0.1, 0); v.group.add(rod); var bs = new T.Mesh(new T.BoxGeometry(1.8, 0.12, 1.3), std(0x39414d, { metalness: 0.5, roughness: 0.5 })); bs.position.set(fx - 2.0, -2.44, 0); v.group.add(bs);
      var ringR = 0.98, ring = new T.Mesh(new T.TorusGeometry(ringR, 0.045, 10, 48), steelM); ring.rotation.x = Math.PI / 2; ring.position.set(fx, ytip + yp, 0); v.group.add(ring); link(v, V(fx - 2.1, ytip + yp, 0), V(fx - ringR, ytip + yp, 0), 0.05, steelM);
      var fg = new T.Group(); fg.position.set(fx, ytip + yp, 0); v.group.add(fg); var fi = new T.Group(); fi.position.y = -yp; fg.add(fi);
      var glass = new T.Mesh(new T.LatheGeometry(PF.map(function (p) { return new T.Vector2(p[0], p[1]); }), 48), GL.clone()); glass.material.side = T.DoubleSide; glass.renderOrder = 4; fi.add(glass);
      var stopper = new T.Mesh(new T.CylinderGeometry(0.3, 0.2, 0.3, 16), std(0x2b2f36, { roughness: 0.8 })); stopper.position.y = FH + 0.05; fi.add(stopper);
      var barrel = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.5, 16), std(0x2b2f36, { roughness: 0.5 })); barrel.rotation.z = Math.PI / 2; barrel.position.y = YT; fi.add(barrel); var hg = new T.Group(); hg.position.set(0.27, YT, 0); fi.add(hg); var hb = new T.Mesh(new T.BoxGeometry(0.12, 0.5, 0.1), std(0xe5484d, { roughness: 0.5 })); hb.position.y = 0.25; hg.add(hb);
      var VA = m.fa * (volOf(2.6) - volOf(YT)), VB0 = (1 - m.fa) * (volOf(2.6) - volOf(YT)) + volOf(YT), VAt = VA;
      var yInt0 = yOfVol(VB0), yTop0 = yOfVol(VB0 + VA);
      // materials
      function lm(c, o) { return new T.MeshPhysicalMaterial({ color: c, roughness: 0.08, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, envMapIntensity: 0.5 }); }
      var mLo = new T.Mesh(new T.BufferGeometry(), lm(m.lo.col, m.lo.op)), mUp = new T.Mesh(new T.BufferGeometry(), lm(m.up.col, m.up.op)), mEm = new T.Mesh(new T.BufferGeometry(), lm(new T.Color(m.lo.col).lerp(new T.Color(m.up.col), 0.5).lerp(new T.Color(0xffffff), 0.45).getHex(), 0)); [mLo, mUp, mEm].forEach(function (x) { x.renderOrder = 3; fi.add(x); });
      var last = { lo: [-1, -1], up: [-1, -1], em: [-1, -1] };
      function setPart(mesh, key, ya, yb, show) { mesh.visible = show && yb - ya > 0.02; if (!mesh.visible) return; var l = last[key]; if (Math.abs(l[0] - ya) < 0.008 && Math.abs(l[1] - yb) < 0.008) return; l[0] = ya; l[1] = yb; mesh.geometry.dispose(); mesh.geometry = lathePart(ya, yb); }
      // beakers on a slide
      var b1 = new T.Group(), b2 = new T.Group(); v.group.add(b1); v.group.add(b2); [b1, b2].forEach(function (g) { var gl = lathe(v, tubePts(Rb, 1.7), GL, 0, -2.5, 0, 36); v.group.remove(gl); gl.renderOrder = 5; g.add(gl); });
      var l1 = new T.Mesh(cylG, lm(m.lo.col, m.lo.op + 0.1)), l2 = new T.Mesh(cylG, lm(m.up.col, m.up.op + 0.1)); b1.add(l1); b2.add(l2); l1.renderOrder = l2.renderOrder = 3;
      // timeline
      var T0 = { shake0: 0.07, shake1: 0.2, settle1: 0.5, stop0: 0.51, tap0: 0.55, tap1: 0.57, swap0: 0.76, swap1: 0.82, tap2: 0.84, end: 0.97 };
      // drain simulation (volumes)
      var FR = 721, dtf = SFD / 720, VB = new Float32Array(FR), VAr = new Float32Array(FR), cum1 = new Float32Array(FR), cum2 = new Float32Array(FR), tapO = new Float32Array(FR), vb = VB0, va = VA, c1 = 0, c2 = 0, f, mode = 0, kq = 1.2;
      for (f = 0; f < FR; f++) {
        var t = f / 720, open = 0;
        if (t >= T0.tap0 && mode === 0) { open = sm(ph(t, T0.tap0, T0.tap1)); var yi = yOfVol(vb), yt = yOfVol(vb + va); if (yi <= YT + 0.04) mode = 1; else { var head = yi + (m.up.rho / m.lo.rho) * (yt - yi), q = kq * open * Math.sqrt(head) * 0.5, dv = Math.min(q * dtf, vb - volOf(YT + 0.02)); vb -= dv; c1 += dv; } }
        else if (mode === 1) { open = 1 - sm(ph(t, T0.tap1 + 0.0, T0.swap0 - 0.02)); open = t < T0.swap0 - 0.04 ? Math.max(0, 1 - sm(ph(t, T0.swap0 - 0.06, T0.swap0 - 0.03))) : 0; }
        if (t >= T0.tap2 && mode >= 1) { open = sm(ph(t, T0.tap2, T0.tap2 + 0.02)); var yt2 = yOfVol(Math.max(vb, 0) + va), head2 = Math.max(0.1, (yt2 - 0.1) * 0.9), q2 = kq * open * Math.sqrt(head2) * 0.55, dv2 = Math.min(q2 * dtf, va); va -= dv2; c2 += dv2; if (va < 0.01 && t > T0.tap2 + 0.05) { open *= 1 - sm(ph(t, T0.tap2 + 0.05, T0.tap2 + 0.07)); } }
        VB[f] = vb; VAr[f] = va; cum1[f] = c1; cum2[f] = c2; tapO[f] = open;
      }
      var tot1 = Math.max(cum1[720], 0.001), tot2 = Math.max(cum2[720], 0.001);
      function tOfC(arr, c) { var k = 0; while (k < 720 && arr[k] < c) k++; return k / 720 * SFD; }
      var ND1 = 90, ND2 = 70, dr = [];
      for (i = 0; i < ND1; i++) dr.push({ b: 1, t0: tOfC(cum1, (i + 0.5) / ND1 * tot1 * 0.995), dx: (rr() - 0.5) * 0.03 });
      for (i = 0; i < ND2; i++) dr.push({ b: 2, t0: tOfC(cum2, (i + 0.5) / ND2 * tot2 * 0.995), dx: (rr() - 0.5) * 0.03 });
      var dps = PSet(v, sphere, dr.length, std(0xffffff, { roughness: 0.1, transparent: true, opacity: 0.85 })); dps.m.castShadow = false; dr.forEach(function (d, k) { dps.col(k, d.b === 1 ? m.lo.col : m.up.col); }); dps.done();
      // emulsion droplets
      var NA = 70, NBd = 70, N = NA + NBd, eps = PSet(v, sphere, N, std(0xffffff, { roughness: 0.3, transparent: true, opacity: 0.9 })); fi.add(eps.m); eps.m.castShadow = false; var E = [];
      for (i = 0; i < N; i++) { var isA = i < NA, d = 0.5 + rr() * 0.8, y0 = 0.9 + rr() * (yTop0 - 1.0), right = isA ? y0 > yInt0 : y0 < yInt0, v0 = 0.45 * d * d, tarr = right ? 0.2 + rr() * 3.5 : Math.abs(y0 - yInt0) / v0 + 0.2 + rr(); E.push({ isA: isA, d: d, y0: y0, a: rr() * 6.28, r: Math.sqrt(rr()), ph: rr() * 6, tarr: tarr, v: v0 }); eps.col(i, isA ? m.up.col : m.lo.col); } eps.done();
      var b1x0 = fx, b2x0 = fx + 2.6;
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Separating funnel</div><div><i style="background:' + hexc(m.up.col) + '"></i>Upper layer: ' + m.up.n + '</div><div><i style="background:' + hexc(m.lo.col) + '"></i>Lower layer: ' + m.lo.n + '</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('sfName', m.n); text('sfUp', m.up.n + ' (density ' + m.up.rho + ' g per cm³)'); text('sfLo', m.lo.n + ' (density ' + m.lo.rho + ' g per cm³)'); text('sfWhy', m.why); pressed('sm', String(SF.q));
      var tipW = V(fx, ytip - 0.06, 0);
      return { upd: function (t, clock) {
        var tau = t * SFD, q0 = Math.min(719, Math.floor(clamp(t, 0, 1) * 720)), fr = clamp(t, 0, 1) * 720 - q0, vbN = VB[q0] + (VB[q0 + 1] - VB[q0]) * fr, vaN = VAr[q0] + (VAr[q0 + 1] - VAr[q0]) * fr, c1N = cum1[q0] + (cum1[q0 + 1] - cum1[q0]) * fr, c2N = cum2[q0] + (cum2[q0 + 1] - cum2[q0]) * fr, tapN = tapO[q0] + (tapO[q0 + 1] - tapO[q0]) * fr, i;
        var shake = sm(ph(t, T0.shake0, T0.shake0 + 0.03)) * (1 - sm(ph(t, T0.shake1 - 0.03, T0.shake1))); fg.rotation.z = (1.1 * shake + Math.sin(clock * 14) * 0.12 * shake); fg.position.x = fx + Math.sin(clock * 11) * 0.06 * shake;
        var emul = sm(ph(t, T0.shake0, T0.shake0 + 0.04)), settleP = ph(tau, T0.shake1 * SFD, T0.settle1 * SFD), remain = 0;
        for (i = 0; i < N; i++) {
          var e = E[i], pos, sc = 0.07 * e.d, ys;
          if (t < T0.shake0 || tau - T0.shake1 * SFD > e.tarr) { sc = 0.0001; pos = V(0, 0, 0); }
          else {
            var yA = yOfVol(vaN + vbN + 0.0), yb = Math.max(yOfVol(VB0), 0.9);
            if (t < T0.shake1) { var h = 0.9 + (0.5 + 0.5 * Math.sin(clock * 3 + e.ph * 2)) * (yTop0 - 0.9); pos = V(Math.cos(e.a + clock * 4) * e.r * rF(h) * 0.85, h, Math.sin(e.a + clock * 4) * e.r * rF(h) * 0.85); remain++; sc *= emul; }
            else { var s = tau - T0.shake1 * SFD, hs = e.isA ? Math.min(e.y0 + e.v * s, yInt0 + 0.05) : Math.max(e.y0 - e.v * s, yInt0 - 0.05); if (s > e.tarr - 0.6) sc *= clamp((e.tarr - s) / 0.6, 0, 1); pos = V(Math.cos(e.a) * e.r * rF(hs) * 0.85, hs, Math.sin(e.a) * e.r * rF(hs) * 0.85); remain++; }
          }
          eps.set(i, pos, Math.max(sc, 0.0001));
        } eps.done();
        var rem = remain / N, yi = yOfVol(vbN), yt = yOfVol(vbN + vaN), showLayers = t < T0.shake0 + 0.02 || t > T0.shake1;
        var layerOp = t < T0.shake0 ? 1 : t < T0.shake1 ? 1 - emul : clamp(1 - rem * 1.0, 0, 1) * 0.8 + 0.2 * (t > T0.settle1 ? 1 : 0); var emOp = t < T0.shake0 ? 0 : t < T0.shake1 ? emul : clamp(rem * 1.2, 0, 1);
        setPart(mLo, 'lo', 0.02, yi, true); setPart(mUp, 'up', yi, yt, vaN > 0.02); setPart(mEm, 'em', 0.02, yt, true);
        mLo.material.opacity = m.lo.op * clamp(layerOp, 0, 1); mUp.material.opacity = m.up.op * clamp(layerOp, 0, 1); mEm.material.opacity = 0.85 * emOp;
        var tipL = (m.lo.col, 0); stopper.position.set(Math.sin(sm(ph(t, T0.stop0 - 0.01, T0.stop0 + 0.03)) * 1.2) * 0.8, FH + 0.05 + sm(ph(t, T0.stop0 - 0.01, T0.stop0 + 0.03)) * 0.9, 0); stopper.rotation.z = -sm(ph(t, T0.stop0 - 0.01, T0.stop0 + 0.03)) * 0.6;
        hg.rotation.x = tapN * Math.PI / 2; fg.visible = true;
        // beakers
        var sw = sm(ph(t, T0.swap0, T0.swap1)), arc = Math.sin(sw * Math.PI); b1.position.set(b1x0 + (b2x0 - b1x0) * sw, 0, 1.35 * arc); b2.position.set(b2x0 + (b1x0 - b2x0) * sw, 0, -1.35 * arc);
        var h1 = 0.02 + c1N / (Math.PI * Rb * Rb) * 1.0, h2 = 0.02 + c2N / (Math.PI * Rb * Rb) * 1.0; l1.scale.set(Rb * 0.96, h1, Rb * 0.96); l1.position.set(0, -2.44 + h1 / 2, 0); l2.scale.set(Rb * 0.96, h2, Rb * 0.96); l2.position.set(0, -2.44 + h2 / 2, 0); l1.visible = h1 > 0.06; l2.visible = h2 > 0.06;
        // stream drops
        for (i = 0; i < dr.length; i++) { var d = dr[i], g = tau - d.t0, pd, sd = 0.055; if (g < 0 || g > 0.9) { pd = V(0, -9, 0); sd = 0.0001; } else { var bx = d.b === 1 ? b1.position.x : b2.position.x, bz = d.b === 1 ? b1.position.z : b2.position.z, lv = -2.44 + (d.b === 1 ? h1 : h2), yy = tipW.y - 0.5 * 9 * g * g; if (Math.abs(bx - fx) > 0.5 || yy < lv) { pd = V(0, -9, 0); sd = 0.0001; } else pd = V(fx + d.dx, yy, 0); } dps.set(i, pd, sd); } dps.done();
        setLive(v, t < T0.shake0 ? 'Two layers: the lighter liquid is on top' : t < T0.shake1 ? 'Shaking: the liquids are mixed into tiny drops' : t < T0.tap0 ? 'Standing: the drops join up and the layers form again' : t < T0.swap0 ? 'Lower liquid collected: ' + Math.round(c1N / tot1 * 100) + ' %' : 'Upper liquid collected: ' + Math.round(c2N / tot2 * 100) + ' %'); void tipL;
      } };
    }
    function loadSf() { SF.S = buildSf(); }
    $$('[data-sm]').forEach(function (b) { b.onclick = function () { SF.P.manual(); SF.q = +b.dataset.sm; loadSf(); SF.P.restart(); }; });
    SF.P = Player(SFV, 'sf', { dur: function () { return SFD; }, apply: function (t, dt, cl) { SF.S.upd(t, cl); SFV.group.rotation.set(0.03, 0.08 * Math.sin(cl * 0.3), 0);
        SFV.cap(t < 0.07 ? 'The two liquids do not mix. The lighter one floats on top of the denser one.' : t < 0.2 ? 'The funnel is shaken. Each liquid breaks into tiny drops spread through the other.' : t < 0.5 ? 'The funnel stands still. The drops join up and rise or sink until two clear layers form.' : t < 0.55 ? 'The stopper is taken out so that air can enter.' : t < 0.76 ? 'The tap is opened. The lower layer runs out into a beaker. The tap is closed when the layer is gone.' : t < 0.84 ? 'A clean beaker is placed under the funnel.' : 'The tap is opened again and the upper layer runs into the second beaker.'); },
      next: function () { SF.q = (SF.q + 1) % SFM.length; loadSf(); SF.P.restart(); } });
    SFV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a pair of liquids and press play');
    SFV.lazy = loadSf;

    /* ═══ 2. SUBLIMATION ═══ */
    var SBM = [
      { n: 'Ammonium chloride and sand', sub: { n: 'Ammonium chloride', col: 0xf4f4f4, vcol: 0xdfe6ee }, res: { n: 'Sand', col: 0x8a6a3c, cube: 0 }, why: 'Ammonium chloride changes directly from a solid to a vapour on heating. Sand does not, so it stays in the dish.' },
      { n: 'Camphor and common salt', sub: { n: 'Camphor', col: 0xf2ebc0, vcol: 0xf0ead0 }, res: { n: 'Common salt', col: 0xb6c4d8, cube: 1 }, why: 'Camphor turns directly into vapour on gentle heating. Common salt does not, so it is left behind.' },
      { n: 'Naphthalene and sand', sub: { n: 'Naphthalene', col: 0xf0f2f6, vcol: 0xe8ecf4 }, res: { n: 'Sand', col: 0x8a6a3c, cube: 0 }, why: 'Naphthalene easily changes from a solid to a vapour. The vapour cools on the funnel and becomes a solid again.' },
      { n: 'Iodine and sand', sub: { n: 'Iodine', col: 0x55307a, vcol: 0x9b3ee0 }, res: { n: 'Sand', col: 0x8a6a3c, cube: 0 }, why: 'Iodine changes directly from a solid to a purple vapour. The vapour turns back to shiny crystals on the cooler glass.' }
    ], SBV = views.sb, SB = { q: 0, heat: 1, S: null, P: null };
    function buildSb() {
      var v = SBV, m = SBM[SB.q], rr = rnd(97 + SB.q * 5), i, y0 = -0.9, heat = [0.7, 1, 1.4][SB.heat], ym = 0.1, Rm = 1.85, NS = 64, NR = 100;
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.4); v.size(4.7);
      cyl(v, dark, 0, -2.42, 0, 0.6, 0.16, 0.6); cyl(v, steel, 0, -2.05, 0, 0.1, 0.62, 0.1); cyl(v, std(0x3a424d, { metalness: 0.7, roughness: 0.4 }), 0, -1.7, 0, 0.16, 0.2, 0.16);
      var fl = flameSet(v, 0, -1.5, 0, 1.15);
      for (i = 0; i < 3; i++) { var an = i * 2.094 + 0.5; link(v, V(Math.cos(an) * 1.5, -2.48, Math.sin(an) * 1.5), V(Math.cos(an) * 1.1, -0.98, Math.sin(an) * 1.1), 0.045, steelM); }
      var ringM = new T.Mesh(new T.TorusGeometry(1.1, 0.05, 10, 48), steelM); ringM.rotation.x = Math.PI / 2; ringM.position.y = -0.98; v.group.add(ringM);
      var gz = new T.Mesh(new T.CircleGeometry(1.1, 36), new T.MeshBasicMaterial({ color: 0xaab4c4, wireframe: true, transparent: true, opacity: 0.55 })); gz.rotation.x = -Math.PI / 2; gz.position.y = -0.97; v.group.add(gz);
      var IN = [[0, 0.05], [0.7, 0.05], [0.95, 0.1], [1.15, 0.22], [1.33, 0.42], [1.46, 0.62], [1.52, 0.78]], dpts = IN.concat([[1.55, 0.8], [1.6, 0.78], [1.5, 0.5], [1.2, 0.17], [0.8, -0.02], [0, -0.03]]);
      var dish = lathe(v, dpts, std(0x4a5466, { roughness: 0.45, metalness: 0.15, envMapIntensity: 0.5 }), 0, y0, 0, 56); dish.material.side = T.DoubleSide; dish.castShadow = true;
      function yAtR(r) { for (var k = 0; k < IN.length - 1; k++) if (r <= IN[k + 1][0]) { var f = (r - IN[k][0]) / (IN[k + 1][0] - IN[k][0] || 1); return IN[k][1] + (IN[k + 1][1] - IN[k][1]) * clamp(f, 0, 1); } return 0.78; }
      // inverted funnel
      var fun = new T.Mesh(new T.LatheGeometry([new T.Vector2(Rm, 0), new T.Vector2(Rm + 0.04, 0.03), new T.Vector2(0.15, 2.2), new T.Vector2(0.15, 3.3)].reverse().reverse(), 56), GL.clone()); fun.material.side = T.DoubleSide; fun.position.y = ym; fun.renderOrder = 4; v.group.add(fun);
      var cotton = new T.Mesh(new T.SphereGeometry(0.2, 14, 10), std(0xf4f1ea, { roughness: 1 })); cotton.position.set(0, ym + 3.05, 0); cotton.scale.y = 1.2; v.group.add(cotton);
      function rw(h) { return Rm + (0.15 - Rm) * clamp(h / 2.2, 0, 1); }
      var sol = PSet(v, sphere, NS, std(0xffffff, { roughness: 0.4, metalness: m.sub.n === 'Iodine' ? 0.6 : 0 })), res = PSet(v, m.res.cube ? new T.BoxGeometry(1, 1, 1) : sphere, NR, std(0xffffff, { roughness: 0.9 })), P = [];
      for (i = 0; i < NR; i++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * 1.0; res.col(i, m.res.col === 0x8a6a3c ? dk(m.res.col) : m.res.col); res.set(i, V(Math.cos(a) * r, y0 + yAtR(r) + 0.05 + rr() * 0.05, Math.sin(a) * r), m.res.cube ? 0.1 : 0.075, null, V(a, r, 0)); } res.done();
      for (i = 0; i < NS; i++) { var u = rr(), a0 = rr() * 6.28, r0 = Math.sqrt(rr()) * 1.0, h1 = 0.25 + 1.7 * Math.pow(rr(), 0.9); P.push({ a0: a0, r0: r0, ts: (0.1 + 0.45 * Math.pow(u, 0.9)) / heat * DUR, Tf: 1.6 + rr() * 1.2, a1: a0 + (rr() - 0.5) * 2.2, h1: h1, ph: rr() * 6, ld: 1 + rr() }); sol.col(i, m.sub.col); } sol.done();
      var glow = [], gcol = new T.Color(m.sub.vcol); for (i = 0; i < 7; i++) { var g = sprite(v, m.sub.vcol, 1.5, m.sub.n === 'Iodine'); g.position.set((rr() - 0.5) * 1.2, y0 + 0.5 + i * 0.28, (rr() - 0.5) * 0.8); glow.push(g); }
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Sublimation</div><div><i style="background:' + hexc(m.sub.col) + '"></i>' + m.sub.n + ' (sublimes)</div><div><i style="background:' + hexc(m.res.col) + '"></i>' + m.res.n + ' (stays behind)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('sbName', m.n); text('sbSub', m.sub.n + ': changes from solid to vapour and back to solid'); text('sbRes', m.res.n + ': stays in the dish'); text('sbWhy', m.why); pressed('sb', String(SB.q)); pressed('sh', String(SB.heat));
      return { upd: function (t, clock) {
        var tau = t * DUR, h = sm(ph(t, 0.02, 0.12)), gas = 0, dep = 0, left = 0, i;
        fl.set(t < 0.9 ? h : 1 - sm(ph(t, 0.9, 0.95)), clock);
        for (i = 0; i < NS; i++) {
          var p = P[i], pos, sc = 0.085, sy = null, g = tau - p.ts;
          if (g < 0) { var a = p.a0, r = p.r0; pos = V(Math.cos(a) * r, y0 + yAtR(r) + 0.06, Math.sin(a) * r); sc = 0.09; left++; }
          else if (g < p.Tf) { var u = g / p.Tf, e = 1 - (1 - u) * (1 - u), rEnd = rw(p.h1) - 0.04, rr1 = p.r0 + (rEnd - p.r0) * u * u, aa = p.a0 + (p.a1 - p.a0) * u + Math.sin(clock * 2 + p.ph) * 0.1, ys = y0 + yAtR(p.r0) + 0.06, ye = ym + p.h1; pos = V(Math.cos(aa) * rr1 + Math.sin(clock * 5 + p.ph) * 0.03, ys + (ye - ys) * e + Math.sin(clock * 3 + p.ph) * 0.05, Math.sin(aa) * rr1); sc = 0.05 + 0.02 * (1 - u); gas++; }
          else { var rd = rw(p.h1) - 0.045; pos = V(Math.cos(p.a1) * rd, ym + p.h1, Math.sin(p.a1) * rd); var gr = sm(Math.min(1, (g - p.Tf) / 1.0)); sc = 0.05 + 0.04 * gr; sy = sc * 0.55; dep++; }
          sol.set(i, pos, sc, sy);
        } sol.done();
        glow.forEach(function (gs, k) { var on = clamp(gas / 18, 0, 1); gs.visible = on > 0.03 && m.sub.n === 'Iodine' || (on > 0.2 && m.sub.n !== 'Iodine'); gs.material.opacity = (m.sub.n === 'Iodine' ? 0.28 : 0.1) * on * (0.7 + 0.3 * Math.sin(clock + k)); gs.scale.setScalar(1.6 + 0.2 * Math.sin(clock * 0.8 + k)); gs.position.y = y0 + 0.5 + k * 0.28 + Math.sin(clock * 0.6 + k) * 0.05; });
        setLive(v, 'Solid left in the dish: ' + Math.round(left / NS * 100) + ' % · Vapour: ' + Math.round(gas / NS * 100) + ' % · Solid on the funnel: ' + Math.round(dep / NS * 100) + ' %');
      } };
    }
    function loadSb() { SB.S = buildSb(); }
    $$('[data-sb]').forEach(function (b) { b.onclick = function () { SB.P.manual(); SB.q = +b.dataset.sb; loadSb(); SB.P.restart(); }; });
    $$('[data-sh]').forEach(function (b) { b.onclick = function () { SB.P.manual(); SB.heat = +b.dataset.sh; loadSb(); SB.P.restart(); }; });
    SB.P = Player(SBV, 'sb', { dur: function () { return DUR; }, apply: function (t, dt, cl) { SB.S.upd(t, cl); SBV.group.rotation.set(0.03, 0.08 * Math.sin(cl * 0.3), 0);
        SBV.cap(t < 0.05 ? 'The mixture is in a dish. An inverted funnel with a cotton plug is placed over it.' : t < 0.55 ? 'The dish is heated. One solid turns straight into vapour, without becoming a liquid. The other stays in the dish.' : t < 0.85 ? 'The vapour rises to the cooler funnel wall and turns straight back into a solid.' : 'Sublimation is complete. The pure solid is on the funnel and the other solid is in the dish.'); },
      next: function () { SB.q = (SB.q + 1) % SBM.length; loadSb(); SB.P.restart(); } });
    SBV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture and the heating');
    SBV.lazy = loadSb;

    /* ═══ 3. CENTRIFUGATION (live physics) ═══ */
    var CFM = [
      { n: 'Blood', liq: 0xf0d27a, op: 0.8, heavy: [{ n: 'Red blood cells', col: 0xb01818, N: 70, v: 1.0, th: 0.45, vis: 0.06 }, { n: 'White cells', col: 0xf1f1f1, N: 14, v: 0.45, th: 0.07, vis: 0.07 }], light: null, liqn: 'Plasma', why: 'The red cells are the densest, so they are thrown to the outer end first. The white cells form a thin layer above them. The watery plasma stays on top.' },
      { n: 'Chalk and water', liq: 0xdfe8f1, op: 0.7, heavy: [{ n: 'Chalk powder', col: 0xf4f4ee, N: 90, v: 0.6, th: 0.4, vis: 0.045 }], light: null, liqn: 'Water', why: 'Chalk particles settle very slowly under gravity. When spun, the particles feel a much bigger outward force, so they settle in seconds.' },
      { n: 'Milk', liq: 0xeef2f7, op: 0.88, heavy: [], light: { n: 'Cream', col: 0xffd66b, N: 60, v: 0.7, th: 0.3, vis: 0.06 }, liqn: 'Skimmed milk', why: 'The fat droplets in cream are lighter than the watery part of milk. In the spinning tube the heavier liquid moves outward and the lighter cream is pushed toward the centre.' },
      { n: 'Muddy water', liq: 0x9cc3e6, op: 0.55, heavy: [{ n: 'Sand', col: 0xb89560, N: 30, v: 1.3, th: 0.12, vis: 0.07 }, { n: 'Silt', col: 0x8a6a3c, N: 60, v: 0.6, th: 0.22, vis: 0.05 }, { n: 'Fine clay', col: 0x6b4f2d, N: 60, v: 0.25, th: 0.2, vis: 0.035 }], light: null, liqn: 'Water', why: 'Larger, heavier particles reach the outer end first. Spinning also brings down the very fine particles that gravity alone would take hours to settle.' }
    ], CFV = views.cf, CF = { q: 0, bal: true, auto: true, speed: 0, w: 0, theta: 0, clock: 0, tm: 0, S: null, spin: false };
    function TubeSys(v, parent, mix, rr) {
      var ZS = 1.5, YB = -1.55, i, k, types = mix.heavy.map(function (t) { return Object.assign({}, t); }).concat(mix.light ? [Object.assign({ isL: true }, mix.light)] : []), parts = [], N = 0;
      var gl = new T.Mesh(new T.LatheGeometry([[0.27, 0.3], [0.27, -1.55], [0.24, -1.68], [0.15, -1.78], [0, -1.82]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 24), GL); gl.renderOrder = 4; parent.add(gl);
      var plasma = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: mix.liq, roughness: 0.1, transparent: true, opacity: mix.op, depthWrite: false, envMapIntensity: 0.6 })); plasma.renderOrder = 2; parent.add(plasma);
      var segs = types.map(function (t) { var s = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: t.col, roughness: 0.4, transparent: true, opacity: 0.97, envMapIntensity: 0.5 })); s.renderOrder = 3; parent.add(s); return s; });
      types.forEach(function (t, ti) { t.cnt = 0; for (i = 0; i < t.N; i++) { var a = rr() * 6.28, q = Math.sqrt(rr()) * 0.2; parts.push({ t: ti, z: 0.12 + rr() * (ZS - 0.25), lx: Math.cos(a) * q, lz: Math.sin(a) * q, v: t.v * (0.75 + 0.5 * rr()), merged: false, mt: 0, light: !!t.isL }); N++; } });
      var ps = PSet(v, sphere, N, std(0xffffff, { roughness: 0.4 })); parent.add(ps.m); parts.forEach(function (p, k) { ps.col(k, types[p.t].col === 0xf4f4ee || types[p.t].col === 0xf1f1f1 ? types[p.t].col : dk(types[p.t].col) === 0 ? types[p.t].col : types[p.t].col); }); ps.done();
      var heavyN = mix.heavy.length;
      function hOf(t) { return t.cnt * t.th / t.N; }
      function heavyTop(ti) { var s = 0, j; for (j = 0; j <= ti; j++) s += hOf(types[j]); return s; }
      function lightH() { var h = 0; types.forEach(function (t) { if (t.isL) h += hOf(t); }); return h; }
      return { N: N, step: function (dt, geff, K) {
        parts.forEach(function (p) {
          if (p.merged) return; var dz = p.v * K * geff * dt;
          if (p.light) { p.z += dz; if (p.z >= ZS - lightH() - 0.02) { p.merged = true; p.mt = 0; types[p.t].cnt++; } }
          else { p.z -= dz; if (p.z <= heavyTop(p.t) + 0.02) { p.merged = true; p.mt = 0; types[p.t].cnt++; } }
        });
      }, render: function (dt) {
        var base = 0, hl = lightH(), j;
        types.forEach(function (t, ti) { var h = hOf(t), s = segs[ti]; if (t.isL) { s.scale.set(0.245, Math.max(h, 0.0001), 0.245); s.position.y = YB + ZS - h / 2; s.visible = h > 0.004; } else { s.scale.set(0.245, Math.max(h, 0.0001), 0.245); s.position.y = YB + base + h / 2; s.visible = h > 0.004; base += h; } });
        var ph0 = ZS - base - hl; plasma.scale.set(0.245, Math.max(ph0, 0.001), 0.245); plasma.position.y = YB + base + ph0 / 2;
        parts.forEach(function (p, k) { var sc = types[p.t].vis; if (p.merged) { p.mt += dt; sc *= Math.max(0, 1 - p.mt * 6); } ps.set(k, V(p.lx, YB + p.z, p.lz), Math.max(sc, 0.0001)); }); ps.done();
      }, settled: function () { var c = 0; types.forEach(function (t) { c += t.cnt; }); return c / N; }, reset: function () { } };
    }
    function buildCf() {
      var v = CFV, m = CFM[CF.q], rr = rnd(131 + CF.q * 7), cx = 1.5, RP = 1.2, ry = 0.15, i, k;
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.8); v.size(4.7); CF.w = 0; CF.theta = 0; CF.tm = 0;
      // gravity tube (rack)
      var rk = new T.Mesh(new T.BoxGeometry(1.1, 0.16, 0.9), std(0x39414d, { metalness: 0.5, roughness: 0.5 })); rk.position.set(-3.1, -1.72, 0); v.group.add(rk); [-0.45, 0.45].forEach(function (dx) { var lg = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.8, 8), steelM); lg.position.set(-3.1 + dx, -2.1, 0); v.group.add(lg); });
      var gg = new T.Group(); gg.position.set(-3.1, ry, 0); v.group.add(gg); var GS = TubeSys(v, gg, m, rr);
      var lg1 = wplate('Gravity only', 2.6, '#9fb2d6'); lg1.position.set(-3.1, 0.9, 0); v.group.add(lg1); var lg2 = wplate('In the centrifuge', 3.0, '#ffd166'); lg2.position.set(cx, 1.25, 0); v.group.add(lg2);
      // centrifuge
      var cg = new T.Group(); cg.position.set(cx, 0, 0); v.group.add(cg);
      var b0 = new T.Mesh(new T.CylinderGeometry(2.7, 2.7, 0.1, 48), dark); b0.position.y = -2.44; cg.add(b0); var col = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2.5, 24), std(0x5a6577, { metalness: 0.7, roughness: 0.35 })); col.position.y = -1.2; cg.add(col);
      var rot = new T.Group(); rot.position.y = ry; cg.add(rot); var hub = new T.Mesh(cylG, std(0x9aa4b2, { metalness: 0.9, roughness: 0.3 })); hub.scale.set(0.55, 0.14, 0.55); rot.add(hub);
      var arms = [], sys = [];
      for (k = 0; k < 2; k++) {
        var arm = new T.Group(); arm.rotation.y = k * Math.PI; rot.add(arm); var ab = new T.Mesh(new T.BoxGeometry(RP, 0.1, 0.2), std(0x9aa4b2, { metalness: 0.9, roughness: 0.3 })); ab.position.set(RP / 2, 0, 0); arm.add(ab);
        var piv = new T.Group(); piv.position.set(RP, 0, 0); arm.add(piv); var bk = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 8, 24), dark); bk.rotation.x = Math.PI / 2; bk.position.y = 0.1; piv.add(bk); arms.push(piv);
        sys.push(TubeSys(v, piv, m, rnd(200 + k * 17 + CF.q)));
      }
      var cg2 = null;
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Centrifugation</div>' + m.heavy.map(function (t) { return '<div><i style="background:' + hexc(t.col) + '"></i>' + t.n + ' (denser)</div>'; }).join('') + (m.light ? '<div><i style="background:' + hexc(m.light.col) + '"></i>' + m.light.n + ' (lighter)</div>' : '') + '<div><i style="background:' + hexc(m.liq) + '"></i>' + m.liqn + '</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('cfName', m.n); text('cfWhy', m.why); pressed('cm', String(CF.q));
      return { cg: cg, rot: rot, arms: arms, sys: sys, GS: GS, upd: function (dt, clock) {
        var tgt = CF.auto ? CF.scr : CF.speed / 100; CF.w += (tgt - CF.w) * Math.min(1, dt * 1.4); var w = CF.w; CF.theta += w * 9 * dt; rot.rotation.y = CF.theta;
        var phi = 1.5 * Math.pow(w, 1.3), gC = 1 + 24 * w * w, bal = CF.bal, K = 0.045;
        arms[0].rotation.z = phi; arms[1].rotation.z = phi; sys[1].visible = bal; arms[1].children.forEach(function (c) { if (c.isMesh === undefined) return; });
        arms[1].children.forEach(function (c) { c.visible = bal; });
        var amp = bal ? 0 : 0.28 * w * w; rot.position.x = Math.cos(CF.theta * 1.0) * amp; rot.position.z = Math.sin(CF.theta * 1.0) * amp; rot.rotation.x = Math.sin(CF.theta) * amp * 0.25; rot.rotation.z = Math.cos(CF.theta) * amp * 0.25; cg.position.x = cx + Math.sin(clock * 38) * amp * 0.12; cg.position.z = Math.cos(clock * 33) * amp * 0.1;
        var sub = 2, s; for (s = 0; s < sub; s++) { GS.step(dt / sub, 1, K); sys[0].step(dt / sub, gC, K); if (bal) sys[1].step(dt / sub, gC, K); }
        GS.render(dt); sys[0].render(dt); if (bal) sys[1].render(dt);
        return { g: GS.settled(), c: sys[0].settled(), w: w, amp: amp };
      } };
    }
    function loadCf() { CF.S = buildCf(); }
    CF.scr = 0;
    $$('[data-cm]').forEach(function (b) { b.onclick = function () { CF.q = +b.dataset.cm; loadCf(); }; });
    $('#cfSpeed').oninput = function () { CF.auto = false; toggle($('#cfAuto'), false, 'Autoplay'); CF.speed = +this.value; $('#cfSpeedOut').textContent = this.value + ' %'; };
    $('#cfBal').onclick = function () { CF.bal = !CF.bal; toggle(this, CF.bal, 'Balanced tubes'); };
    $('#cfRe').onclick = function () { loadCf(); };
    $('#cfAuto').onclick = function () { CF.auto = !CF.auto; toggle(this, CF.auto, 'Autoplay'); CF.tm = 0; if (CF.auto) loadCf(); };
    CFV.tick = function (dt) {
      dt = Math.min(dt, 0.05); CF.clock += dt;
      if (CF.auto) { CF.tm += dt; var t = CF.tm; CF.scr = t < 3 ? 0 : t < 7 ? 0.9 * sm((t - 3) / 4) : t < 20 ? 0.9 : t < 24 ? 0.9 * (1 - sm((t - 20) / 4)) : 0; CFV.prog(Math.min(1, t / 30)); if (t > 30) { CF.q = (CF.q + 1) % CFM.length; loadCf(); } } else CFV.prog(0);
      var r = CF.S.upd(dt, CF.clock);
      text('cfGrav', Math.round(r.g * 100) + ' % settled'); text('cfCent', Math.round(r.c * 100) + ' % separated'); text('cfSpd', Math.round(r.w * 100) + ' % of full speed'); text('cfBalR', CF.bal ? 'Balanced: two tubes opposite each other' : 'Not balanced: one tube only');
      setLive(CFV, CF.bal ? 'Speed: ' + Math.round(r.w * 100) + ' % · gravity ' + Math.round(r.g * 100) + ' % · centrifuge ' + Math.round(r.c * 100) + ' %' : (r.w > 0.25 ? 'WARNING: unbalanced. The machine shakes!' : 'Not balanced: do not spin fast'));
      CFV.group.rotation.set(0.02, 0.06 * Math.sin(CF.clock * 0.3), 0);
      CFV.cap(!CF.bal && r.w > 0.25 ? 'The rotor is not balanced, so it wobbles and shakes. Always put tubes of equal mass opposite each other.' : r.w < 0.05 ? (r.c > 0.9 ? 'The mixture has separated into layers.' : 'Both tubes have the same mixture. Only the right one is spun.') : r.w > 0.5 ? 'The spinning gives a very large outward force. The denser parts are thrown to the outer end.' : 'The centrifuge is speeding up. The tubes swing outward.');
    };
    $('#cfSpeedOut').textContent = '0 %';
    CFV.setIntro('Drag to rotate · scroll or pinch to zoom · change the speed and the balance');
    CFV.lazy = loadCf;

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
    /* ═══ 4. CHOOSE THE METHOD ═══ */
    var NM5 = ['Separating funnel', 'Sublimation', 'Centrifugation'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'Oil and water', comp: 'Two liquids that do not mix', k: 0, a: 0, why: 'Oil and water form two separate layers. The lower layer is run out through the tap of a separating funnel.' },
      { n: 'Camphor and common salt', comp: 'Two solids, one of which turns to vapour on heating', k: 1, a: 1, why: 'Camphor changes directly from a solid to a vapour on heating. Salt does not. This is sublimation.' },
      { n: 'Cream from milk', comp: 'Fat droplets spread in watery milk', k: 2, a: 2, why: 'The tiny fat droplets do not rise quickly by themselves. Spinning in a centrifuge pushes the lighter cream to the centre and separates it.' },
      { n: 'Kerosene and water', comp: 'Two liquids that do not mix', k: 0, a: 0, why: 'Kerosene floats on water as a separate layer. A separating funnel lets the water run out first.' },
      { n: 'Ammonium chloride and sand', comp: 'Two solids, one of which turns to vapour on heating', k: 1, a: 1, why: 'Ammonium chloride sublimes on heating and sand does not. The vapour turns back to a solid on the cool funnel.' },
      { n: 'Blood cells from plasma', comp: 'Tiny cells spread in a liquid', k: 2, a: 2, why: 'The cells are very small and settle very slowly. A centrifuge flings the heavier cells to the bottom of the tube.' },
      { n: 'Naphthalene and sand', comp: 'Two solids, one of which turns to vapour on heating', k: 1, a: 1, why: 'Naphthalene sublimes easily, and the vapour turns back to a solid on the cool funnel. Sand stays in the dish.' },
      { n: 'Water and chloroform', comp: 'Two liquids that do not mix', k: 0, a: 0, why: 'The two liquids make two layers. The denser chloroform is the lower layer and is run out first.' },
      { n: 'Very fine clay in water', comp: 'Particles that stay floating for hours', k: 2, a: 2, why: 'Very fine particles settle extremely slowly. Spinning in a centrifuge makes them settle in a short time.' },
      { n: 'Iodine and sand', comp: 'Two solids, one of which gives a purple vapour', k: 1, a: 1, why: 'Iodine changes directly from a solid to a purple vapour. The vapour cools into shiny crystals on the funnel.' }
    ];
    function vigSfn(v, rr) {
      var Rb = 1.3, b = beaker(v, 0, -2.56, Rb, 2.4, 0x3f8fe0, 0.45, 0.45), b2 = null, bd = PSet(v, sphere, 40, std(0xffffff, { roughness: 0.3, transparent: true, opacity: 0.9 })), i, D = [];
      for (i = 0; i < 40; i++) { D.push({ a: rr() * 6.28, r: Math.sqrt(rr()) * 1.0, o: rr(), s: 0.15 + rr() * 0.2, up: i < 20 }); bd.col(i, i < 20 ? 0xe8c23a : 0x3f8fe0); }
      return { upd: function (clock) { for (var j = 0; j < 40; j++) { var d = D[j], u = (clock * d.s + d.o) % 1, y = d.up ? -0.6 + u * 1.0 : -0.6 - u * 1.0; bd.set(j, V(Math.cos(d.a + clock * 0.3) * d.r, y, Math.sin(d.a + clock * 0.3) * d.r), 0.075 * (u > 0.95 ? 0.01 : 1)); } bd.done(); } };
    }
    function vigSub(v, rr) {
      var i, ps = PSet(v, sphere, 40, std(0xffffff, { roughness: 0.4 })), P = [];
      var dish = lathe(v, [[0, 0.05], [1.5, 0.3], [1.9, 1.0], [1.95, 1.05], [1.9, 0.9], [1.4, 0.15], [0, -0.03]], std(0x2a3140, { roughness: 0.6, envMapIntensity: 0.3 }), 0, -1.6, 0, 48); dish.material.side = T.DoubleSide;
      var fun = new T.Mesh(new T.LatheGeometry([new T.Vector2(1.9, 0), new T.Vector2(1.95, 0.03), new T.Vector2(0.15, 2.2), new T.Vector2(0.15, 3.0)], 40), GL.clone()); fun.material.side = T.DoubleSide; fun.position.y = -0.55; v.group.add(fun);
      var fl = flameSet(v, 0, -2.2, 0, 1.0); for (i = 0; i < 40; i++) { P.push({ a: rr() * 6.28, o: rr(), s: 0.1 + rr() * 0.1 }); ps.col(i, 0xe9edf4); }
      return { upd: function (clock) { fl.set(1, clock); for (var j = 0; j < 40; j++) { var p = P[j], u = (clock * p.s + p.o) % 1, r = 0.9 * (1 - u) + 0.3 * u; ps.set(j, V(Math.cos(p.a) * r, -1.5 + u * 2.3, Math.sin(p.a) * r), 0.07 * (u > 0.97 ? 0.01 : 1)); } ps.done(); } };
    }
    function vigCen(v, rr) {
      var cg = new T.Group(); v.group.add(cg); var b0 = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 0.1, 40), dark); b0.position.y = -2.44; v.group.add(b0); var col = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 2.3, 20), std(0x5a6577, { metalness: 0.7, roughness: 0.4 })); col.position.y = -1.3; v.group.add(col);
      cg.position.y = -0.7; var k, tubes = []; for (k = 0; k < 2; k++) { var arm = new T.Group(); arm.rotation.y = k * Math.PI; cg.add(arm); var ab = new T.Mesh(new T.BoxGeometry(1.4, 0.1, 0.2), std(0x9aa4b2, { metalness: 0.9, roughness: 0.3 })); ab.position.x = 0.7; arm.add(ab); var piv = new T.Group(); piv.position.x = 1.4; piv.rotation.z = 1.3; arm.add(piv); var t = new T.Mesh(new T.LatheGeometry([[0.27, 0.3], [0.27, -1.55], [0.15, -1.78], [0, -1.82]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 20), GL); t.renderOrder = 4; piv.add(t); var lq = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0xf0d27a, transparent: true, opacity: 0.8, roughness: 0.1 })); lq.scale.set(0.24, 1.1, 0.24); lq.position.y = -0.95; piv.add(lq); var dd = new T.Mesh(cylG, std(0xb01818, { roughness: 0.4 })); dd.scale.set(0.24, 0.45, 0.24); dd.position.y = -1.55; piv.add(dd); }
      return { upd: function (clock) { cg.rotation.y = clock * 6; } };
    }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Look at the situation and choose the method that separates it.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', s.comp); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) {
        var v = CV, rr = rnd(17 + Q.i * 5); lay(v, -2.45); v.size(s.k === 2 ? 4.4 : 4.8); v.elev(0.45);
        CC.S = (s.k === 0 ? vigSfn : s.k === 1 ? vigSub : vigCen)(v, rr);
        v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + s.n + '</div><div>' + s.comp + '</div>';
      } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.group.rotation.set(0.04, 0.12 * Math.sin(Q5.clock * 0.3), 0); CV.cap(Q5.ans ? Q5.cur().why : 'Which method separates this mixture?'); };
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
