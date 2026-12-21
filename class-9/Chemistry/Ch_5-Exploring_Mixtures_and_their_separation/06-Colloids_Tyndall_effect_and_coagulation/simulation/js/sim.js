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

  var views = {}, active = 'cl';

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
    views.cl = new View('cl'); views.ty = new View('ty'); views.co = new View('co'); views.ch = new View('ch');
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
    /* ═══ 1. THREE KINDS OF MIXTURE ═══ */
    var CLS = [
      { s: 'Salt solution', c: 'Milk', u: 'Sand in water', sc: 0x6fb3e8, cc: 0xe9ebee, uc: 0xb89560 },
      { s: 'Sugar solution', c: 'Starch in water', u: 'Chalk in water', sc: 0x6fb3e8, cc: 0xdfe3e8, uc: 0xe5e8e4 },
      { s: 'Copper sulphate solution', c: 'Gelatin in water', u: 'Muddy water', sc: 0x2a78e0, cc: 0xe6d2a8, uc: 0x8a6a3c }
    ], CLV = views.cl, CL = { q: 0, S: null, P: null }, CLD = 20;
    function buildCl() {
      var v = CLV, m = CLS[CL.q], rr = rnd(701 + CL.q * 7), i, X = [-3.2, 0, 3.2], R = 1.05, H = 2.3, yb = -2.5, parts = [];
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.3); v.size(4.9);
      var cols = [[m.sc, 0.3], [dk(m.cc), 0.7], [dk(m.uc), 0.7]];
      X.forEach(function (x, k) { var gl = lathe(v, tubePts(R, H), GL, x, yb, 0, 32); gl.renderOrder = 4; var l = liquid(v, cols[k][0], cols[k][1], x, yb + 0.05, 0, R * 0.96, 1.9); l.scale.y = 1.9; l.position.y = yb + 0.06 + 0.95; l.material.envMapIntensity = 0.25; });
      var nm = ['True solution', 'Colloid', 'Suspension'], nms = [m.s, m.c, m.u];
      X.forEach(function (x, k) { var lb = wplate(nm[k], 2.4, ['#8fd0ff', '#ffd166', '#ff9d7a'][k]); lb.position.set(x, 0.9, 0); v.group.add(lb); });
      var cnt = [70, 80, 36], sz = [0.022, 0.055, 0.12], pcol = [m.sc === 0x2a78e0 ? 0x1b5bc4 : 0xdfeaf6, m.cc, m.uc], tot = 186, ps = PSet(v, lowS, tot, std(0xffffff, { roughness: 0.8, envMapIntensity: 0.3 })), n = 0;
      for (var k2 = 0; k2 < 3; k2++) for (i = 0; i < cnt[k2]; i++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * R * 0.82; parts.push({ k: k2, x: X[k2] + Math.cos(a) * r, z: Math.sin(a) * r, y: yb + 0.2 + rr() * 1.7, ph: rr() * 6, ph2: rr() * 6, v: 0.18 + rr() * 0.22, s: sz[k2] * (0.8 + rr() * 0.4), jit: [0.07, 0.035, 0.012][k2] }); ps.col(n, k2 === 0 ? pcol[0] : dk(pcol[k2])); n++; } ps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Particle size decides the kind of mixture</div><div><i style="background:' + hexc(m.sc) + '"></i>' + m.s + ': smaller than 1 nm</div><div><i style="background:' + hexc(m.cc) + '"></i>' + m.c + ': 1 to 1000 nm</div><div><i style="background:' + hexc(m.uc) + '"></i>' + m.u + ': bigger than 1000 nm</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('clSol', m.s + ': the particles are so small that you cannot see them. They never settle and pass through filter paper.'); text('clCol', m.c + ': the particles are bigger but still too small to settle. They stay spread out and pass through filter paper, but they scatter light.'); text('clSus', m.u + ': the particles are big. They settle when left to stand and are held back by filter paper.');
      text('clWhy', 'The three mixtures differ only in particle size. Very small particles stay dissolved, medium particles stay spread through the liquid, and big particles sink.'); pressed('cl', String(CL.q));
      return { upd: function (t, clock) {
        var tau = t * CLD, i, settled = 0;
        for (i = 0; i < parts.length; i++) {
          var p = parts[i], y = p.y, j = p.jit;
          if (p.k === 2) { var d = p.v * 0.9 * Math.max(0, tau - 1.5); y = Math.max(yb + 0.1 + p.s * 0.5 + (i % 5) * 0.03, p.y - d); if (y <= yb + 0.5) settled++; }
          var jj = tau > 1 ? j : 0;
          ps.set(i, V(p.x + Math.sin(clock * 2.1 + p.ph) * jj + Math.sin(clock * 5.3 + p.ph2) * jj * 0.5, y + Math.cos(clock * 1.7 + p.ph2) * jj * (p.k === 2 ? 0.2 : 1), p.z + Math.cos(clock * 2.6 + p.ph) * jj), p.s);
        } ps.done();
        setLive(v, 'After ' + Math.round(tau) + ' s: the suspension has settled ' + Math.round(settled / 36 * 100) + ' % · the colloid and solution have not settled');
      } };
    }
    function loadCl() { CL.S = buildCl(); }
    $$('[data-cl]').forEach(function (b) { b.onclick = function () { CL.P.manual(); CL.q = +b.dataset.cl; loadCl(); CL.P.restart(); }; });
    CL.P = Player(CLV, 'cl', { dur: function () { return CLD; }, apply: function (t, dt, cl) { CL.S.upd(t, cl); CLV.group.rotation.set(0.02, 0.05 * Math.sin(cl * 0.3), 0);
        CLV.cap(t < 0.07 ? 'Three mixtures have just been stirred. Their particles are spread evenly.' : t < 0.75 ? 'The big particles of the suspension sink. The colloid particles keep moving and stay spread out. The solution particles are too small to see.' : 'The suspension has separated. The colloid and the solution stay the same.'); },
      next: function () { CL.q = (CL.q + 1) % CLS.length; loadCl(); CL.P.restart(); } });
    CLV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a set of mixtures');
    CLV.lazy = loadCl;

    /* ═══ 2. TYNDALL EFFECT ═══ */
    var TYP = [{ n: 'Salt solution', nm: 0.5 }, { n: 'Starch solution', nm: 40 }, { n: 'Milk in water', nm: 250 }, { n: 'Muddy water', nm: 4000 }], TYV = views.ty, TY = { q: 0, lg: Math.log10(0.5), S: null, P: null, last: -9 }, TYD = 20;
    function kindOf(nm) { return nm < 1 ? 'true solution' : nm < 1000 ? 'colloid' : 'suspension'; }
    function buildTy() {
      var v = TYV, rr = rnd(801), i, R = 1.35, H = 2.7, yb = -2.5, yL = 2.2, yBeam = -1.35, N = 150, parts = [];
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.3); v.size(5.0);
      var gl = lathe(v, tubePts(R, H), GL, 0, yb, 0, 36); gl.renderOrder = 5;
      var lq = liquid(v, 0x7fb2e0, 0.3, 0, yb + 0.06, 0, R * 0.96, 1); lq.scale.y = yL; lq.position.y = yb + 0.06 + yL / 2; lq.renderOrder = 2; lq.material.envMapIntensity = 0.25;
      // torch
      var tc = new T.Mesh(new T.CylinderGeometry(0.28, 0.2, 1.2, 18), std(0x3a424d, { metalness: 0.7, roughness: 0.35 })); tc.rotation.z = Math.PI / 2; tc.position.set(-3.7, yBeam, 0); v.group.add(tc); var lens = new T.Mesh(new T.CircleGeometry(0.27, 20), new T.MeshBasicMaterial({ color: 0xfff2c4 })); lens.rotation.y = Math.PI / 2; lens.position.set(-3.09, yBeam, 0); v.group.add(lens);
      var airB = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1, 8), new T.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false })); airB.rotation.z = Math.PI / 2; airB.position.set(-1.7, yBeam, 0); airB.scale.set(1, 3.2, 1); v.group.add(airB);
      var bm = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1, 14), new T.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); bm.rotation.z = Math.PI / 2; bm.position.set(0, yBeam, 0); bm.scale.set(1, R * 1.92, 1); bm.renderOrder = 6; v.group.add(bm);
      var bg = sprite(v, 0xffe9a0, 1.6, true); bg.position.set(0, yBeam, 0.2); bg.material.opacity = 0;
      var scr = new T.Mesh(new T.PlaneGeometry(2.4, 2.6), std(0x2b323f, { roughness: 0.9 })); scr.rotation.y = -Math.PI * 0.32; scr.position.set(3.9, yBeam + 0.3, 0); v.group.add(scr); var spot = new T.Mesh(new T.CircleGeometry(0.55, 24), new T.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); spot.rotation.y = -Math.PI * 0.32; spot.position.set(3.88, yBeam, 0); v.group.add(spot); var sb = lathe(v, [[0, 0], [0.2, 0], [0.2, 2.0]], std(0x39414d, { metalness: 0.5, roughness: 0.5 }), 3.95, yb, 0, 10); sb.visible = false;
      var ps = PSet(v, lowS, N, std(0xdfe6f2, { roughness: 0.8, envMapIntensity: 0.3 })), lit = PSet(v, lowS, N, new T.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); lit.m.castShadow = false;
      for (i = 0; i < N; i++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * R * 0.84; parts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: yb + 0.25 + rr() * (yL - 0.35), ph: rr() * 6, ph2: rr() * 6, v: 0.5 + rr() * 0.8 }); ps.col(i, 0xdfe6f2); lit.col(i, 0xfff2c4); } ps.done(); lit.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff" class="tyk"></div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var kt = v.key.querySelector('.tyk'), lastTxt = '';
      return { upd: function (t, clock) {
        var nm = Math.pow(10, TY.lg), lg = TY.lg, bright = Math.pow(clamp((lg - 0.2) / 1.9, 0, 1), 1.4), turb = clamp((lg - 0.3) / 3.0, 0, 1), trans = nm > 1000 ? 0.18 : clamp(1 - bright * 0.4, 0, 1), on = sm(ph(t, 0.06, 0.14)) * (1 - sm(ph(t, 0.93, 0.98))), i, tau = t * TYD;
        lq.material.opacity = 0.25 + 0.55 * turb; lq.material.color.setHex(0x6aa0d0).lerp(new T.Color(nm > 1000 ? 0x7a6040 : 0xb8bcc4), clamp((lg - 0.3) / 2.2, 0, 1)); lens.material.color.setHex(on > 0.1 ? 0xfff2c4 : 0x555555);
        bm.material.opacity = bright * on * 0.8 * (nm > 1000 ? 0.9 : 1); bm.scale.y = R * 1.92 * (nm > 1000 ? 0.7 : 1) * clamp(1.0 - (nm > 1000 ? 0.0 : 0), 0, 1); bm.position.x = nm > 1000 ? -R * 0.25 : 0; bg.material.opacity = bright * on * 0.35; airB.material.opacity = 0.03 * on;
        spot.material.opacity = trans * on * 0.9; spot.scale.setScalar(1 + (1 - trans) * 0.0);
        var pr = 0.018 + 0.06 * clamp((lg + 0.3) / 3.8, 0, 1), sv = nm >= 600 ? clamp((nm - 400) / 3000, 0, 1) * 0.28 : 0;
        for (i = 0; i < N; i++) { var p = parts[i], y = p.y, jit = 0.07 / (1 + nm * 0.02), fl = Math.max(yb + 0.15 + pr, p.y - sv * p.v * Math.max(0, tau - 1) * (nm >= 600 ? 1 : 0)); y = fl; var pos = V(p.x + Math.sin(clock * 2.3 + p.ph) * jit, y + Math.cos(clock * 1.9 + p.ph2) * jit, p.z + Math.cos(clock * 2.7 + p.ph) * jit), inB = Math.abs(pos.y - yBeam) < 0.12 && Math.abs(pos.z) < 0.14 && pos.x > -R * 0.9 && pos.x < R * 0.9;
          ps.set(i, pos, nm < 1 ? 0.0001 : pr); lit.set(i, pos, inB && bright > 0.05 ? pr * (1.5 + bright * 1.6) * on + 0.0001 : 0.0001); } ps.done(); lit.done();
        var tx = TY.name + ' · ' + nm.toFixed(nm < 10 ? 1 : 0) + ' nm · ' + kindOf(nm); if (tx !== lastTxt) { lastTxt = tx; kt.textContent = tx; }
        setLive(v, bright * on > 0.15 ? 'The beam is visible inside the liquid: the particles scatter the light' : on > 0.15 ? 'The beam passes through without being seen' : 'The torch is off');
        if (TY.last !== TY.q + lg * 1000) { TY.last = TY.q + lg * 1000; text('tyName', TY.name); text('tySize', nm.toFixed(nm < 10 ? 1 : 0) + ' nm (' + kindOf(nm) + ')'); text('tyBeam', bright > 0.15 ? 'The beam is clearly visible as a bright path' : 'The beam cannot be seen inside the liquid'); text('tyScreen', trans > 0.8 ? 'A bright spot on the screen' : nm > 1000 ? 'Very little light reaches the screen' : 'A dimmer spot on the screen');
          text('tyWhy', nm < 1 ? 'The particles are much smaller than the wavelength of light, so they do not scatter it. The beam passes straight through.' : nm < 1000 ? 'The particles are big enough to scatter light in all directions, so the path of the beam shows up. This is the Tyndall effect.' : 'The particles are big, so they scatter and block the light. The liquid is cloudy and the particles slowly settle.'); $('#tyOut').textContent = nm.toFixed(nm < 10 ? 1 : 0) + ' nm'; }
      } };
    }
    function loadTy() { TY.name = TYP[TY.q].n; TY.S = buildTy(); }
    TY.name = TYP[0].n;
    function tyPreset(k) { TY.q = k; TY.name = TYP[k].n; TY.lg = Math.log10(TYP[k].nm); $('#tySize').value = Math.round(TY.lg * 100); pressed('ty', String(k)); }
    $$('[data-ty]').forEach(function (b) { b.onclick = function () { TY.P.manual(); tyPreset(+b.dataset.ty); TY.P.restart(); }; });
    $('#tySize').oninput = function () { TY.lg = +this.value / 100; TY.name = 'Your mixture'; TY.q = -1; $$('[data-ty]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); };
    TY.P = Player(TYV, 'ty', { dur: function () { return TYD; }, apply: function (t, dt, cl) { TY.S.upd(t, cl); TYV.group.rotation.set(0.02, 0.04 * Math.sin(cl * 0.3), 0);
        var nm = Math.pow(10, TY.lg); TYV.cap(t < 0.06 ? 'A torch is placed beside a beaker in a dark room.' : t < 0.93 ? (nm < 1 ? 'The light passes through. The particles are too small to scatter it, so no beam is seen in the liquid.' : nm < 1000 ? 'The particles scatter the light, so the path of the beam shows up in the liquid. This is the Tyndall effect.' : 'The big particles scatter and block the light. The liquid is cloudy and the particles slowly sink.') : 'The torch is switched off.'); },
      next: function () { var k = (Math.max(TY.q, 0) + 1) % TYP.length; tyPreset(k); TY.P.restart(); } });
    TYV.setIntro('Drag to rotate · scroll or pinch to zoom · move the particle size slider');
    TYV.lazy = function () { tyPreset(0); loadTy(); };

    /* ═══ 3. COAGULATION ═══ */
    var COM = [
      { n: 'Muddy water', pc: 0x8a6a42, lc: 0x7c6240, lo: 0.6, st: [0, 0.55, 1, 0.35] },
      { n: 'Milk', pc: 0xe4dfd2, lc: 0xcfccc4, lo: 0.88, st: [0, 0.2, 0.55, 1] },
      { n: 'Iron hydroxide sol', pc: 0xa04420, lc: 0xa86a3c, lo: 0.5, st: [0, 0.75, 1, 0.2] }
    ], COA = [{ n: 'Nothing added (water)', col: 0x9fd2ff, ion: 'no ions' }, { n: 'Table salt solution', col: 0xf4f4f4, ion: 'Na⁺ and Cl⁻ ions' }, { n: 'Alum solution', col: 0xdfe8f0, ion: 'Al³⁺ and SO₄²⁻ ions' }, { n: 'Lemon juice', col: 0xf0d84a, ion: 'H⁺ and citrate ions' }],
    COV = views.co, CO = { q: 0, a: 2, S: null, P: null }, COD = 26;
    function buildCo() {
      var v = COV, m = COM[CO.q], ag = COA[CO.a], S = m.st[CO.a], rr = rnd(901 + CO.q * 7 + CO.a * 3), i, R = 1.4, H = 3.0, yb = -2.5, yL = 2.4, N = 130, K = 14, parts = [], cl = [];
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.28); v.size(4.9);
      var gl = lathe(v, tubePts(R, H), GL, 0, yb, 0, 36); gl.renderOrder = 5;
      var lq = liquid(v, m.lc, m.lo, 0, yb + 0.06, 0, R * 0.96, 1); lq.scale.y = yL; lq.position.y = yb + 0.06 + yL / 2; lq.renderOrder = 2; lq.material.envMapIntensity = 0.25; var lcol = new T.Color(m.lc), clear = new T.Color(0x8fc4f0);
      // dropper
      var dg = new T.Group(); v.group.add(dg); var db = new T.Mesh(sphere, std(0xc0392b, { roughness: 0.6 })); db.scale.set(0.2, 0.3, 0.2); db.position.y = 1.0; dg.add(db); var dt = new T.Mesh(new T.CylinderGeometry(0.1, 0.03, 1.3, 12), GL.clone()); dt.position.y = 0.2; dg.add(dt); var dl = new T.Mesh(new T.CylinderGeometry(0.08, 0.025, 0.9, 10), new T.MeshBasicMaterial({ color: ag.col })); dl.position.y = 0.0; dg.add(dl); dg.position.set(-0.2, yb + H + 0.9, 0);
      var ND = 9, dps = PSet(v, lowS, ND, new T.MeshBasicMaterial({ color: ag.col })); dps.m.castShadow = false; for (i = 0; i < ND; i++) dps.col(i, ag.col); dps.done();
      for (k = 0; k < K; k++) cl.push({ x: (rr() - 0.5) * 1.5, z: (rr() - 0.5) * 1.5, y0: yb + 0.5 + rr() * (yL - 0.7), fy: yb + 0.12 + (k % 4) * 0.1 + rr() * 0.03, ts: 0.4 + rr() * 0.12, te: 0.78 + rr() * 0.12, r: 0.1 + rr() * 0.05 }); var k;
      var ps = PSet(v, lowS, N, std(0xffffff, { roughness: 0.8, envMapIntensity: 0.3 })), hs = PSet(v, lowS, N, new T.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.22, depthWrite: false })); hs.m.castShadow = false; var pcol = m.pc === 0xe4dfd2 ? m.pc : dk(m.pc) === 0 ? m.pc : m.pc;
      for (i = 0; i < N; i++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * R * 0.8, join = rr() < S; parts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: yb + 0.3 + rr() * (yL - 0.5), ph: rr() * 6, ph2: rr() * 6, k: Math.floor(rr() * K), join: join, ox: (rr() - 0.5) * 0.28, oy: (rr() - 0.5) * 0.18, oz: (rr() - 0.5) * 0.28, td: rr() * 0.06 }); ps.col(i, pcol); hs.col(i, 0xff6b6b); } ps.done(); hs.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Added: ' + ag.n + '</div><div><i style="background:#ff6b6b"></i>Electric charge on the particles</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var res = S === 0 ? 'Nothing happens. The colloid stays spread out.' : S < 0.4 ? 'Only a little clumping. The mixture stays cloudy.' : S < 0.8 ? 'Clumping and settling. Most of the liquid clears.' : 'Fast, strong coagulation. The liquid becomes clear and a layer of clumps settles at the bottom.';
      text('coName', m.n); text('coAgent', ag.n + ' (' + ag.ion + ')'); text('coRes', res);
      text('coWhy', S === 0 ? 'Without an added substance the particles keep their electric charge. Charges of the same kind repel, so the particles stay apart and stay spread out.' : 'The ions added neutralise the charge on the particles. Without the repulsion, the particles collide and stick into bigger clumps. Heavy clumps settle. This is coagulation.'); pressed('cm', String(CO.q)); pressed('ca', String(CO.a));
      return { upd: function (t, clock) {
        var add = ph(t, 0.12, 0.2), neu = S > 0 ? sm(ph(t, 0.18, 0.3)) : 0, co = S > 0 ? sm(ph(t, 0.26, 0.42)) : 0, i, free = 0, down = 0;
        dg.position.y = yb + H + 0.9 - 0.5 * sm(ph(t, 0.06, 0.12)) * (1 - sm(ph(t, 0.2, 0.26))) + 0.0; dl.scale.y = 1 - 0.7 * add; dl.position.y = -0.0 - 0.3 * add;
        for (i = 0; i < ND; i++) { var u = (t - 0.12 - i * 0.008) / 0.05, y = yb + H + 0.3 - 6 * u * u * 0.5; dps.set(i, V(-0.2, Math.max(y, yb + yL), 0), u > 0 && y > yb + yL ? 0.05 : 0.0001); } dps.done();
        for (i = 0; i < N; i++) {
          var p = parts[i], c = cl[p.k], bx = p.x + Math.sin(clock * 1.3 + p.ph) * 0.07, by = p.y + Math.cos(clock * 1.1 + p.ph2) * 0.06, bz = p.z + Math.cos(clock * 1.5 + p.ph) * 0.07, pos, sc = 0.07;
          if (p.join && co > 0) { var set = sm(ph(t, c.ts + p.td, c.te)), cy = c.y0 + (c.fy - c.y0) * set, e = co; pos = V(bx + (c.x + p.ox - bx) * e, by + (cy + p.oy - by) * e, bz + (c.z + p.oz - bz) * e); sc = 0.07 + 0.015 * e; if (set > 0.97) down++; else free++; }
          else { pos = V(bx, by, bz); free++; }
          ps.set(i, pos, sc); hs.set(i, pos, 0.13 * (1 - neu) + 0.0001);
        } ps.done(); hs.done();
        var clearF = clamp(down / N / Math.max(S, 0.001), 0, 1) * (S > 0 ? 1 : 0), fr = S === 0 ? 1 : 1 - S * sm(ph(t, 0.42, 0.88)); lq.material.opacity = m.lo * (0.12 + 0.88 * fr * fr); lq.material.color.copy(lcol).lerp(clear, 1 - fr);
        setLive(v, t < 0.12 ? 'The particles are spread out and have the same charge, so they repel' : t < 0.26 ? ag.n + ' is added' : S === 0 ? 'The particles still repel each other and stay spread out' : t < 0.42 ? 'The charges are neutralised and the particles clump together' : 'Settled: ' + Math.round(100 * down / N / Math.max(S, 0.001) > 100 ? 100 : 100 * down / N / Math.max(S, 0.001)) + ' % of the clumps'); void clearF;
      } };
    }
    function loadCo() { CO.S = buildCo(); }
    $$('[data-cm]').forEach(function (b) { b.onclick = function () { CO.P.manual(); CO.q = +b.dataset.cm; loadCo(); CO.P.restart(); }; });
    $$('[data-ca]').forEach(function (b) { b.onclick = function () { CO.P.manual(); CO.a = +b.dataset.ca; loadCo(); CO.P.restart(); }; });
    CO.P = Player(COV, 'co', { dur: function () { return COD; }, apply: function (t, dt, cl) { CO.S.upd(t, cl); COV.group.rotation.set(0.02, 0.05 * Math.sin(cl * 0.3), 0);
        var S0 = COM[CO.q].st[CO.a]; COV.cap(t < 0.12 ? 'A colloid. The particles carry the same electric charge, so they repel each other and stay spread out.' : t < 0.26 ? COA[CO.a].n + ' is added drop by drop.' : t < 0.42 ? (S0 > 0 ? 'The added ions cancel the charge on the particles. They start to stick together.' : 'The water does not cancel the charge. The particles stay apart.') : t < 0.9 ? (S0 > 0 ? 'The clumps are heavy, so they sink to the bottom. This is coagulation.' : 'The colloid stays the same.') : 'The clumps are at the bottom and the liquid above is clearer.'); },
      next: function () { CO.a = (CO.a + 1) % COA.length; loadCo(); CO.P.restart(); } });
    COV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a colloid and what to add');
    COV.lazy = loadCo;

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
    var NM5 = ['True solution', 'Colloid (Tyndall effect)', 'Suspension', 'Coagulation'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'Salt water in a beam of light', comp: 'The beam passes through and its path cannot be seen in the liquid', k: 0, a: 0, why: 'The particles are too small to scatter light, so the beam cannot be seen inside the liquid. This is a true solution.' },
      { n: 'Milk in a beam of light', comp: 'The path of the beam shows up as a bright line', k: 1, a: 1, why: 'The particles are big enough to scatter light, so the beam is visible. The Tyndall effect shows this is a colloid.' },
      { n: 'Muddy water left to stand', comp: 'The water is cloudy and the particles sink to the bottom', k: 2, a: 2, why: 'The particles are big and heavy, so they settle. This is a suspension.' },
      { n: 'Alum added to muddy water', comp: 'The tiny clay particles stick together and sink, and the water clears', k: 3, a: 3, why: 'Alum neutralises the charge on the clay particles. They clump and sink. This is coagulation.' },
      { n: 'Sugar solution in a beam of light', comp: 'No beam can be seen in the liquid', k: 0, a: 0, why: 'Sugar dissolves into very small particles that do not scatter light. This is a true solution.' },
      { n: 'Starch solution in a beam of light', comp: 'A bright path appears inside the liquid', k: 1, a: 1, why: 'Starch particles are colloid-sized and scatter the light. This is a colloid.' },
      { n: 'Chalk powder in water', comp: 'The particles settle when the water is left to stand', k: 2, a: 2, why: 'The chalk particles are big enough to settle, so this is a suspension.' },
      { n: 'Lemon juice added to milk', comp: 'Lumps form and separate from the liquid', k: 3, a: 3, why: 'The acid removes the charge on the milk particles. They stick together into curds. This is coagulation.' },
      { n: 'Sunlight through a foggy forest', comp: 'Beams of light are visible in the air', k: 1, a: 1, why: 'Tiny water droplets in fog are colloid-sized, so they scatter sunlight and the beams are visible.' },
      { n: 'Alum applied to a small cut', comp: 'The blood particles clump and the bleeding slows', k: 3, a: 3, why: 'Alum makes the charged particles in blood clump together, so the blood clots. This is coagulation.' }
    ];
    function vigBeam(v, rr, kind) { var R = 1.3, i, g = lathe(v, tubePts(R, 2.5), GL, 0, -2.5, 0, 32), col = [0x7fb2e0, 0xe8eaee, 0xa88c64][kind], l = liquid(v, col, [0.3, 0.7, 0.8][kind], 0, -2.44, 0, R * 0.96, 2); l.scale.y = 2; l.position.y = -2.44 + 1;
      var bm = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1, 12), new T.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: kind ? 0.7 : 0.0, blending: T.AdditiveBlending, depthWrite: false })); bm.rotation.z = Math.PI / 2; bm.position.set(0, -1.4, 0); bm.scale.set(1, R * 1.9, 1); v.group.add(bm);
      var tc = new T.Mesh(new T.CylinderGeometry(0.28, 0.2, 1.2, 16), std(0x3a424d, { metalness: 0.7, roughness: 0.35 })); tc.rotation.z = Math.PI / 2; tc.position.set(-3.2, -1.4, 0); v.group.add(tc);
      var ps = PSet(v, lowS, 60, std(0xdfe6f2, { roughness: 0.8 })), P = []; for (i = 0; i < 60; i++) { var a = rr() * 6.28; P.push({ a: a, r: Math.sqrt(rr()) * 1.0, y: -2.3 + rr() * 1.8, ph: rr() * 6 }); ps.col(i, kind === 2 ? 0x6a5030 : 0xdfe6f2); }
      return { upd: function (clock) { for (var j = 0; j < 60; j++) { var p = P[j]; ps.set(j, V(Math.cos(p.a) * p.r + Math.sin(clock * 2 + p.ph) * 0.03, p.y - (kind === 2 ? Math.min(1.2, (clock * 0.05) % 1.4 * 1) : 0) * 0 + Math.cos(clock * 1.7 + p.ph) * 0.03, Math.sin(p.a) * p.r), kind === 0 ? 0.0001 : kind === 1 ? 0.05 : 0.1); } ps.done(); } }; }
    function vigCoag(v, rr) { var R = 1.3, i, g = lathe(v, tubePts(R, 2.5), GL, 0, -2.5, 0, 32), l = liquid(v, 0xb89a6c, 0.5, 0, -2.44, 0, R * 0.96, 2); l.scale.y = 2; l.position.y = -1.44; var ps = PSet(v, lowS, 70, std(0xffffff, { roughness: 0.8 })), P = [], K = 8, C = []; for (i = 0; i < K; i++) C.push({ x: (rr() - 0.5) * 1.2, z: (rr() - 0.5) * 1.2, y0: -2.3 + rr() * 1.6, o: rr() * 0.1 });
      for (i = 0; i < 70; i++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * 1.0; P.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: -2.3 + rr() * 1.7, k: i % K, ph: rr() * 6, ox: (rr() - 0.5) * 0.25, oy: (rr() - 0.5) * 0.12, oz: (rr() - 0.5) * 0.25 }); ps.col(i, 0x9b7b52); }
      return { upd: function (clock) { var u = (clock * 0.07) % 1, co = sm(ph(u, 0.15, 0.35)), set = sm(ph(u, 0.4, 0.85)), out = 1 - sm(ph(u, 0.93, 1)); for (var j = 0; j < 70; j++) { var p = P[j], c = C[p.k], cy = c.y0 + (-2.3 - c.y0) * set; ps.set(j, V(p.x + (c.x + p.ox - p.x) * co + Math.sin(clock * 2 + p.ph) * 0.03 * (1 - co), p.y + (cy + p.oy - p.y) * co, p.z + (c.z + p.oz - p.z) * co), 0.07 * out + 0.0001); } ps.done(); l.material.opacity = 0.5 * (1 - 0.7 * set); } }; }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Look at the situation and choose what it shows.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', s.comp); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) {
        var v = CV, rr = rnd(17 + Q.i * 5); lay(v, -2.45); v.size(4.9); v.elev(0.35);
        CC.S = s.k === 3 ? vigCoag(v, rr) : vigBeam(v, rr, s.k === 2 ? 2 : s.k);
        v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + s.n + '</div><div>' + s.comp + '</div>';
      } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.group.rotation.set(0.04, 0.12 * Math.sin(Q5.clock * 0.3), 0); CV.cap(Q5.ans ? Q5.cur().why : 'What does this show?'); };
    CV.setIntro('Drag to rotate · scroll or pinch to zoom · choose an answer');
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
