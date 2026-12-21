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

  var views = {}, active = 'sz';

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
    views.sz = new View('sz'); views.so = new View('so'); views.bp = new View('bp'); views.mg = new View('mg'); views.ch = new View('ch');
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
    /* ═══ 1. SIZE (sieving) ═══ */
    var SZM = [
      { n: 'Sand and pebbles', cls: [{ n: 'Sand', d: 0.09, N: 150, col: 0xb89560 }, { n: 'Pebbles', d: 0.24, N: 26, col: 0x6e7076 }] },
      { n: 'Flour and bran', cls: [{ n: 'Flour', d: 0.07, N: 170, col: 0xf1ead8 }, { n: 'Bran', d: 0.2, N: 30, col: 0x7a5028 }] },
      { n: 'Sand, gravel and stones', cls: [{ n: 'Sand', d: 0.09, N: 110, col: 0xb89560 }, { n: 'Gravel', d: 0.2, N: 40, col: 0x7c6a58 }, { n: 'Stones', d: 0.36, N: 14, col: 0x5a5d66 }] }
    ], SZH = [{ n: 'Fine mesh', h: 0.15 }, { n: 'Coarse mesh', h: 0.28 }], SZV = views.sz, SZ = { q: 0, k: 0, S: null, P: null }, SZD = 20;
    function buildSz() {
      var v = SZV, m = SZM[SZ.q], mh = SZH[SZ.k], rr = rnd(301 + SZ.q * 7 + SZ.k * 3), i, ys = 0.1, Rs = 1.75, yt = -2.3, parts = [];
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.45); v.size(4.1);
      var tray = lathe(v, [[0, 0.04], [2.2, 0.04], [2.35, 0.55], [2.4, 0.58], [2.3, 0.48], [2.15, 0.0], [0, 0]], std(0x2c3442, { roughness: 0.55, metalness: 0.5, envMapIntensity: 0.4 }), 0, -2.5, 0, 56); tray.material.side = T.DoubleSide; tray.receiveShadow = true;
      var sv = new T.Group(); v.group.add(sv); sv.position.y = ys;
      var fr = new T.Mesh(new T.TorusGeometry(Rs, 0.09, 12, 64), std(0x5a3a1c, { roughness: 0.8, envMapIntensity: 0.2 })); fr.rotation.x = Math.PI / 2; sv.add(fr); fr.castShadow = true;
      var fr2 = new T.Mesh(new T.CylinderGeometry(Rs + 0.05, Rs + 0.05, 0.28, 64, 1, true), std(0x6a4624, { roughness: 0.8, envMapIntensity: 0.2 })); fr2.position.y = -0.1; fr2.material.side = T.DoubleSide; sv.add(fr2);
      var sp = mh.h + 0.04, lv = [], zz, xx; for (xx = -Rs; xx <= Rs; xx += sp) { var hh = Math.sqrt(Math.max(0, Rs * Rs - xx * xx)); lv.push(xx, 0, -hh, xx, 0, hh, -hh, 0, xx, hh, 0, xx); }
      var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lv, 3)); var wire = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xdfe6f0 })); wire.position.y = -0.02; sv.add(wire);
      var gp = new T.Mesh(new T.CircleGeometry(Rs - 0.04, 48), new T.MeshBasicMaterial({ color: 0xaeb9ca, transparent: true, opacity: 0.1, side: T.DoubleSide })); gp.rotation.x = -Math.PI / 2; gp.position.y = -0.02; sv.add(gp);
      [-1, 1].forEach(function (s) { var h = new T.Mesh(new T.BoxGeometry(0.5, 0.12, 0.2), std(0x8a5a2b, { roughness: 0.7 })); h.position.set(s * (Rs + 0.3), 0.02, 0); sv.add(h); });
      var tot = 0; m.cls.forEach(function (c) { c.pass = c.d < mh.h; c.cnt = 0; tot += c.N; });
      var ps = PSet(v, sphere, tot, std(0xffffff, { roughness: 0.85 })), n = 0;
      m.cls.forEach(function (c, ci) { for (var k = 0; k < c.N; k++) {
        var a = rr() * 6.28, r = Math.sqrt(rr()) * (Rs - 0.25), lay0 = (1 - r / Rs) * 0.5 * rr() + 0.02, pc = c.pass;
        var P = { c: c, a: a, r: r, ly: lay0, ph: rr() * 6, t0: rr() * 0.3, tf: 0.1 + rr() * 0.52, d: c.d, la: rr() * 6.28, lr: Math.sqrt(rr()) * 1.7, lh: 0, pc: pc };
        P.lh = (1 - P.lr / 2.0) * 0.35 * rr(); parts.push(P); ps.col(n, c.col === 0xf1ead8 ? c.col : dk(c.col)); n++; } });
      ps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">' + mh.n + ' (holes ' + Math.round(mh.h * 100) + ' units)</div>' + m.cls.map(function (c) { return '<div><i style="background:' + hexc(c.col) + '"></i>' + c.n + ' (size ' + Math.round(c.d * 100) + ')</div>'; }).join('') + '<div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var passN = m.cls.filter(function (c) { return c.pass; }).map(function (c) { return c.n; }), stayN = m.cls.filter(function (c) { return !c.pass; }).map(function (c) { return c.n; });
      text('szName', m.n); text('szMesh', mh.n + ': holes of size ' + Math.round(mh.h * 100)); text('szPass', passN.length ? passN.join(', ') + ' (smaller than the holes)' : 'Nothing passes through'); text('szStay', stayN.length ? stayN.join(', ') + ' (bigger than the holes)' : 'Nothing stays on the sieve');
      text('szWhy', stayN.length && passN.length ? 'Particles smaller than the holes fall through. Particles bigger than the holes stay on the sieve, so the two sizes are separated.' : stayN.length ? 'Every particle is bigger than the holes, so nothing passes.' : 'Every particle is smaller than the holes, so everything passes. Try the fine mesh.'); pressed('sz', String(SZ.q)); pressed('sk', String(SZ.k));
      return { upd: function (t, clock) {
        var tau = t * SZD, shake = sm(ph(t, 0.12, 0.17)) * (1 - sm(ph(t, 0.74, 0.8))), sx = Math.sin(clock * 17) * 0.07 * shake, sz = Math.cos(clock * 13) * 0.05 * shake, i, passed = 0, onS = 0, g = 9;
        sv.position.set(sx, ys + Math.abs(Math.sin(clock * 17)) * 0.03 * shake, sz);
        for (i = 0; i < parts.length; i++) {
          var p = parts[i], pos, sc = p.d / 2, flat = 1 - 0.8 * sm(ph(t, 0.12, 0.6)), yrest = ys + sc + p.ly * flat, ax = Math.cos(p.a) * p.r, az = Math.sin(p.a) * p.r;
          if (t < 0.12) { var u = clamp((t - p.t0 * 0.25) / 0.06, 0, 1), hd = 3 * (1 - u) * (1 - u); pos = V(ax * (0.4 + 0.6 * u), yrest + hd, az * (0.4 + 0.6 * u)); onS++; }
          else {
            var tfall = 0.12 + p.tf;
            if (p.pc && t >= tfall) {
              var gt = (t - tfall) * SZD, y0 = ys + sc, yl = yt + sc + p.lh, T0 = Math.sqrt(2 * (y0 - yl) / g), fx = ax + (Math.cos(p.la) * p.lr - ax) * clamp(gt / T0, 0, 1);
              if (gt < T0) pos = V(fx + sx, y0 - 0.5 * g * gt * gt, (Math.sin(p.a) * p.r + (Math.sin(p.la) * p.lr - Math.sin(p.a) * p.r) * clamp(gt / T0, 0, 1)) + sz); else { pos = V(Math.cos(p.la) * p.lr, yl, Math.sin(p.la) * p.lr); passed++; }
            } else { var jj = shake * 0.05; pos = V(ax + sx + Math.sin(clock * 11 + p.ph) * jj, yrest + Math.abs(Math.sin(clock * 17 + p.ph)) * 0.04 * shake, az + sz + Math.cos(clock * 9 + p.ph) * jj); onS++; }
          }
          ps.set(i, pos, sc);
        } ps.done();
        var tp = parts.filter(function (p) { return p.pc; }).length;
        setLive(v, t < 0.12 ? 'The mixture is poured onto the sieve' : 'On the sieve: ' + onS + ' · In the tray: ' + passed + (tp ? ' of ' + tp + ' small particles' : ''));
      } };
    }
    function loadSz() { SZ.S = buildSz(); }
    $$('[data-sz]').forEach(function (b) { b.onclick = function () { SZ.P.manual(); SZ.q = +b.dataset.sz; loadSz(); SZ.P.restart(); }; });
    $$('[data-sk]').forEach(function (b) { b.onclick = function () { SZ.P.manual(); SZ.k = +b.dataset.sk; loadSz(); SZ.P.restart(); }; });
    SZ.P = Player(SZV, 'sz', { dur: function () { return SZD; }, apply: function (t, dt, cl) { SZ.S.upd(t, cl); SZV.group.rotation.set(0.03, 0.1 * Math.sin(cl * 0.3), 0);
        SZV.cap(t < 0.12 ? 'A mixture of particles of different sizes is poured onto a sieve.' : t < 0.75 ? 'The sieve is shaken. Particles smaller than the holes fall through into the tray.' : 'Particles bigger than the holes are left on the sieve.'); },
      next: function () { SZ.q = (SZ.q + 1) % SZM.length; loadSz(); SZ.P.restart(); } });
    SZV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture and a mesh');
    SZV.lazy = loadSz;

    /* ═══ 2. SOLUBILITY (dissolve, filter, evaporate) ═══ */
    var SOM = [
      { n: 'Salt and sand', sol: { n: 'Salt', col: 0xe9edf4 }, ins: { n: 'Sand', col: 0xb89560 }, tint: 0x6fb3e8, ts: 0.0 },
      { n: 'Sugar and chalk powder', sol: { n: 'Sugar', col: 0xf4f0e6 }, ins: { n: 'Chalk powder', col: 0xe2e6e0 }, tint: 0x6fb3e8, ts: 0.0 },
      { n: 'Copper sulphate and sand', sol: { n: 'Copper sulphate', col: 0x2f7fe0 }, ins: { n: 'Sand', col: 0xb89560 }, tint: 0x2a6ee0, ts: 1.0 }
    ], SOV = views.so, SO = { q: 0, S: null, P: null }, SOD = 32;
    function buildSo() {
      var v = SOV, m = SOM[SO.q], rr = rnd(601 + SO.q * 13), i, fx = 0.8, Hf = 1.5, Rf = 1.35, ytip = 0.25, Rs = 1.0, Hs = 2.0, bx = 3.9;
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.42); v.size(5.9);
      var rod = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4.6, 12), steelM); rod.position.set(fx, -0.2, -1.9); v.group.add(rod); var bs = new T.Mesh(new T.BoxGeometry(1.5, 0.12, 1.2), std(0x39414d, { metalness: 0.5, roughness: 0.5 })); bs.position.set(fx, -2.44, -1.9); v.group.add(bs);
      var ringR = 0.1 + (Rf - 0.1) * (0.7 / Hf) + 0.03, ring = new T.Mesh(new T.TorusGeometry(ringR, 0.045, 10, 48), steelM); ring.rotation.x = Math.PI / 2; ring.position.set(fx, 0.95, 0); v.group.add(ring); link(v, V(fx, 0.95, -1.9), V(fx, 0.95, -ringR), 0.05, steelM);
      var fun = lathe(v, [[0.11, -0.85], [0.11, 0], [Rf, Hf], [Rf + 0.05, Hf + 0.04]], GL, fx, ytip, 0, 40); fun.material = GL.clone(); fun.material.side = T.DoubleSide; fun.renderOrder = 3;
      var paper = lathe(v, [[0.03, 0.05], [Rf - 0.07, Hf - 0.03]], new T.MeshStandardMaterial({ color: 0xf2ecd9, roughness: 0.9, side: T.DoubleSide, transparent: true, opacity: 0.92 }), fx, ytip, 0, 40); paper.renderOrder = 2;
      function rg(y) { return 0.1 + (Rf - 0.1) * (y / Hf) - 0.075; }
      var sol0 = new T.Color(m.tint), clear = new T.Color(0x6fb3e8), solCol = clear.clone().lerp(sol0, m.ts);
      var fwater = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: 0x6fb3e8, roughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false, envMapIntensity: 0.5 })); fwater.position.set(fx, ytip, 0); fwater.renderOrder = 2; v.group.add(fwater); var lastH = -1;
      function setFw(h) { if (Math.abs(h - lastH) < 0.01) return; lastH = h; fwater.visible = h > 0.08; if (h <= 0.08) return; fwater.geometry.dispose(); fwater.geometry = new T.LatheGeometry([new T.Vector2(0, 0.07), new T.Vector2(rg(0.07), 0.07), new T.Vector2(rg(h), h), new T.Vector2(0, h)], 36); }
      // basin that slides to the burner
      var basin = new T.Group(); v.group.add(basin); var bw = lathe(v, [[0, 0.04], [0.8, 0.07], [1.2, 0.36], [1.28, 0.45], [1.2, 0.4], [0.78, 0.0], [0, 0]], GL.clone(), 0, 0, 0, 40); v.group.remove(bw); bw.material.side = T.DoubleSide; bw.renderOrder = 4; basin.add(bw);
      var bl = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: solCol.getHex(), roughness: 0.1, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 0.4 })); bl.renderOrder = 3; basin.add(bl);
      function bpos(t) { var e = sm(ph(t, 0.66, 0.74)); return V(fx + (bx - fx) * e, -2.48 + 0.85 * e, 0); }
      // burner and tripod
      cyl(v, dark, bx, -2.42, 0, 0.5, 0.16, 0.5); cyl(v, steel, bx, -2.1, 0, 0.09, 0.5, 0.09); var fl = flameSet(v, bx, -1.88, 0, 1.0);
      for (i = 0; i < 3; i++) { var an = i * 2.094 + 0.5; link(v, V(bx + Math.cos(an) * 1.2, -2.48, Math.sin(an) * 1.2), V(bx + Math.cos(an) * 0.95, -1.58, Math.sin(an) * 0.95), 0.04, steelM); }
      var gz = new T.Mesh(new T.CircleGeometry(1.0, 30), new T.MeshBasicMaterial({ color: 0xaab4c4, wireframe: true, transparent: true, opacity: 0.5 })); gz.rotation.x = -Math.PI / 2; gz.position.set(bx, -1.57, 0); v.group.add(gz);
      // stirring rod
      var srod = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 2.6, 8), GL.clone()); v.group.add(srod);
      // source beaker
      var SB = TiltBeaker(v, Rs, Hs, solCol.getHex(), 0.4), V0 = Math.PI * Rs * Rs * 1.5;
      var lipRest = V(-2.6, -0.5, 0), lipPose = V(fx - 0.9, 2.4, 0), tipPt = V(fx, ytip - 0.85, 0);
      function pose(t) { var e1 = sm(ph(t, 0.26, 0.31)) * (1 - sm(ph(t, 0.6, 0.66))); return { lip: lipRest.clone().lerp(lipPose, e1), a: (sm(ph(t, 0.31, 0.38)) * 0.95 + 0.5 * sm(ph(t, 0.38, 0.52))) * (1 - sm(ph(t, 0.56, 0.62))) }; }
      var yS = new Float32Array(FRN), cumS = new Float32Array(FRN), dtf = SOD / 720, Vs = V0, cs = 0, f, c0 = 10;
      for (f = 0; f < FRN; f++) { var t = f / 720, pz = pose(t), ys = surfY(Rs, Hs, pz.a, pz.lip.y, Vs), dep = Math.max(0, ys - pz.lip.y), q = pz.a > 0.2 ? Math.min(0.85, c0 * Math.pow(dep, 1.5)) : 0, dv = Math.min(q * dtf, Math.max(0, Vs - 0.25)); Vs -= dv; cs += dv; yS[f] = ys; cumS[f] = cs; }
      var totalS = cumS[720], NW = 150, yEnd = 1.45, wd = [];
      function tOfCum(c) { var k = 0; while (k < 720 && cumS[k] < c) k++; return k / 720 * SOD; }
      var conv = 0.75 / totalS, inflow = new Float32Array(FRN);
      for (i = 0; i < NW; i++) { var te = tOfCum((i + 0.5) / NW * totalS), pz2 = pose(te / SOD), ex = fx + (rr() - 0.5) * 0.5, ez = (rr() - 0.5) * 0.4, y0 = pz2.lip.y, Tf = Math.sqrt(2 * (y0 - yEnd) / 7); wd.push({ te: te, x0: pz2.lip.x, y0: y0, ex: ex, ez: ez, Tf: Tf, tl: te + Tf }); var fi = Math.min(719, Math.floor((te + Tf) / SOD * 720)); inflow[fi] += conv * totalS / NW; }
      var vf = new Float32Array(FRN), cumO = new Float32Array(FRN), vcur = 0, co = 0;
      for (f = 0; f < FRN; f++) { vcur += inflow[f]; var hh = Hf * Math.cbrt(clamp(vcur, 0, 1)), o = 0.06 * Math.sqrt(clamp(hh / Hf, 0, 1)) * dtf; o = Math.min(o, vcur); vcur -= o; co += o; vf[f] = vcur; cumO[f] = co; }
      var totalO = co, ND = 44, dr = [];
      function tOfO(c) { var k = 0; while (k < 720 && cumO[k] < c) k++; return k / 720 * SOD; }
      for (i = 0; i < ND; i++) dr.push({ t0: tOfO((i + 0.5) / ND * totalO), x: (rr() - 0.5) * 0.04 });
      // particles: insoluble (carried to the paper) and soluble (dissolve, then ride with the water)
      var NI = 70, NS = 60, N = NI + NS, ps = PSet(v, sphere, N, std(0xffffff, { roughness: 0.6 })), P = [], order = []; for (i = 0; i < NI; i++) order.push(i); for (i = NI - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
      var order2 = []; for (i = 0; i < NS; i++) order2.push(i); for (i = NS - 1; i > 0; i--) { var j2 = Math.floor(rr() * (i + 1)), t2 = order2[i]; order2[i] = order2[j2]; order2[j2] = t2; }
      for (i = 0; i < N; i++) {
        var ins = i < NI, k2 = ins ? i : i - NI, ordv = ins ? order[k2] : order2[k2], tot = ins ? NI : NS, te2 = tOfCum((ordv + 0.5) / tot * totalS * 0.98), pz3 = pose(te2 / SOD), y02 = pz3.lip.y, Tf2 = Math.sqrt(2 * (y02 - yEnd) / 7);
        ps.col(i, ins ? (m.ins.col === 0xe2e6e0 ? m.ins.col : dk(m.ins.col)) : (m.sol.col === 0x2f7fe0 ? 0x2f7fe0 : m.sol.col));
        P.push({ ins: ins, te: te2, bx: (rr() * 1.5 - 0.7) * Rs, by: 0.12 + rr() * 0.1, bz: (rr() - 0.5) * 1.1, bwy: 0.3 + rr() * 1.0, ph: rr() * 6, ex: fx + (rr() - 0.5) * 0.45, ez: (rr() - 0.5) * 0.4, Tf: Tf2, a: rr() * 6.28, yl: 0.12 + 0.75 * Math.pow(rr(), 1.7), slide: 0.8 + rr() * 1.2, tl: te2 + Tf2, x0: pz3.lip.x, y0: y02, ts: te2 + Tf2 + 0.8 + rr() * 1.2, la: rr() * 6.28, lr: Math.sqrt(rr()) * 0.85, dis: 0.06 + rr() * 0.12, sz: ins ? 0.06 : 0.07, fall: rr() });
      } ps.done();
      var wps = PSet(v, sphere, NW, std(0x9fd2ff, { roughness: 0.05, transparent: true, opacity: 0.7 })), dps = PSet(v, sphere, ND, std(0x9fd2ff, { roughness: 0.05, transparent: true, opacity: 0.75 })); wps.m.castShadow = dps.m.castShadow = false; for (i = 0; i < NW; i++) wps.col(i, solCol.getHex()); for (i = 0; i < ND; i++) dps.col(i, solCol.getHex()); wps.done(); dps.done();
      var NST = 26, st = PSet(v, sphere, NST, std(0xffffff, { roughness: 0.2, transparent: true, opacity: 0.45 })); st.m.castShadow = false; var STP = []; for (i = 0; i < NST; i++) { STP.push({ a: rr() * 6.28, r: rr() * 0.8, o: rr(), s: 0.12 + rr() * 0.1 }); st.col(i, 0xffffff); } st.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Solvent: water</div><div><i style="background:' + hexc(m.sol.col) + '"></i>' + m.sol.n + ' (dissolves)</div><div><i style="background:' + hexc(m.ins.col) + '"></i>' + m.ins.n + ' (does not dissolve)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('soName', m.n); text('soDis', m.sol.n + ' dissolves in water'); text('soNot', m.ins.n + ' does not dissolve in water'); text('soRes', m.ins.n + ' stays on the filter paper'); text('soEnd', m.sol.n + ' is left in the dish when the water evaporates');
      text('soWhy', 'The two solids differ in solubility. One dissolves in water and the other does not. Filtering removes the solid that did not dissolve, and evaporating the water leaves the dissolved solid.'); pressed('so', String(SO.q));
      var evA = 0.74, evB = 0.97, cleaf = 0;
      return { upd: function (t, clock) {
        var tau = t * SOD, q0 = Math.min(719, Math.floor(clamp(t, 0, 1) * 720)), fr = clamp(t, 0, 1) * 720 - q0, pz = pose(t), ysN = yS[q0] + (yS[q0 + 1] - yS[q0]) * fr, vfN = vf[q0] + (vf[q0 + 1] - vf[q0]) * fr, cN = cumO[q0] + (cumO[q0 + 1] - cumO[q0]) * fr, i;
        var dis = sm(ph(t, 0.06, 0.2)), tintN = clear.clone().lerp(solCol, dis); SB.mat.color.copy(tintN); SB.surf.material.color.copy(tintN); SB.set(pz.lip, pz.a, ysN, true); setFw(Hf * Math.cbrt(clamp(vfN, 0, 1)));
        var stir = sm(ph(t, 0.04, 0.08)) * (1 - sm(ph(t, 0.2, 0.24))), sa = clock * 7, c0x = lipRest.x - Rs;
        srod.visible = stir > 0.01; srod.position.set(c0x + Math.cos(sa) * 0.35 * stir, -0.9 + (1 - stir) * 1.4, Math.sin(sa) * 0.35 * stir); srod.rotation.z = -Math.cos(sa) * 0.12 * stir; srod.rotation.x = Math.sin(sa) * 0.12 * stir;
        var passed = 0, onP = 0;
        for (i = 0; i < N; i++) {
          var p = P[i], pos, sc = p.sz, local = tau < p.te - 0.6, bxw, a = tau;
          if (!p.ins) {
            // dissolving crystal -> tiny dot carried with the water
            var dd = sm(clamp((t - 0.06 - p.dis) / 0.1, 0, 1)); sc = p.sz * (1 - dd) + 0.026 * dd;
            if (local) { var bb = V(p.bx * (1 - dd) + p.bx * 0.8 * dd + Math.sin(clock * 0.9 + p.ph) * 0.1 * dd + Math.cos(sa + p.ph) * 0.3 * stir * dd, p.by + (p.bwy - p.by) * dd + Math.sin(clock + p.ph) * 0.04 * dd, p.bz * (1 - dd) + p.bz * 0.8 * dd + Math.sin(sa + p.ph) * 0.3 * stir * dd); pos = SB.toWorld(bb, pz.lip, pz.a); }
            else if (tau < p.te) { var e = sm((tau - (p.te - 0.6)) / 0.6); pos = SB.toWorld(V(p.bx * 0.8, p.bwy, p.bz * 0.8), pz.lip, pz.a).lerp(V(pz.lip.x, pz.lip.y, 0), e); }
            else if (tau < p.tl) { var u = (tau - p.te) / p.Tf; pos = V(p.x0 + (p.ex - p.x0) * u, p.y0 - (p.y0 - yEnd) * u * u, p.ez * u); }
            else if (tau < p.ts) { var u2 = sm((tau - p.tl) / (p.ts - p.tl)); pos = V(fx + (p.ex - fx) * (1 - u2), ytip + (yEnd - ytip) - (yEnd - ytip - 0.1) * u2, p.ez * (1 - u2)); }
            else { var g = tau - p.ts, bP = bpos(t), lvB = bP.y + 0.05 + 0.42 * clamp(cN / totalO, 0, 1) * (1 - sm(ph(t, evA, evB))), yy = ytip + 0.1 - 0.3 * g - 3.5 * g * g, fl0 = bP.y + 0.09, yb;
              if (t > 0.74) yb = bP.y + 0.06; else yb = -2.5 + 0.07;
              var lx = Math.cos(p.la) * p.lr, lz = Math.sin(p.la) * p.lr, lvl = Math.min(lvB, fl0 + 0.3), cry = ph(t, evA + 0.04, evB);
              if (t < 0.66) { if (yy < -2.43 + 0.45 * clamp(cN / totalO, 0, 1) + 0.04) { pos = V(fx + lx * 0.8 * clamp(g * 3, 0, 1), -2.43 + 0.45 * clamp(cN / totalO, 0, 1) - p.fall * 0.2 * (0.0), lz * 0.8 * clamp(g * 3, 0, 1)); passed++; sc = 0.026; } else pos = V(fx, yy, 0), sc = 0.026; }
              else { var surf = bP.y + 0.05 + 0.4 * (1 - sm(ph(t, evA, evB))), restY = bP.y + 0.08 + p.fall * 0.02; pos = V(bP.x + lx, Math.max(restY, Math.min(surf - 0.04 - p.fall * 0.25, surf)), lz); sc = 0.026 + (0.075 - 0.026) * cry * cry; if (cry > 0.6) pos.y = restY + 0.01 * p.fall; passed++; } }
          } else {
            // insoluble particle
            if (local) { var wob = Math.sin(sa + p.ph) * 0.3 * stir * (1 - sm(ph(t, 0.18, 0.24))); var settle = (1 - sm(ph(t, 0.18, 0.26))); pos = SB.toWorld(V(p.bx + wob, p.by + (stir * 0.5 * Math.abs(Math.sin(clock * 2 + p.ph)) * settle), p.bz + wob * 0.5), pz.lip, pz.a); }
            else if (tau < p.te) { var e2 = sm((tau - (p.te - 0.6)) / 0.6); pos = SB.toWorld(V(p.bx, p.by, p.bz), pz.lip, pz.a).lerp(V(pz.lip.x, pz.lip.y, 0), e2); }
            else if (tau < p.tl) { var u3 = (tau - p.te) / p.Tf; pos = V(p.x0 + (p.ex - p.x0) * u3, p.y0 - (p.y0 - yEnd) * u3 * u3, p.ez * u3); }
            else if (tau < p.ts) { var u4 = sm((tau - p.tl) / p.slide), rp = Math.max(0.02, rg(p.yl) - 0.03), tx = Math.cos(p.a) * rp, tz = Math.sin(p.a) * rp, exx = p.ex - fx; pos = V(fx + exx + (tx - exx) * u4, ytip + yEnd - ytip - (yEnd - ytip - p.yl) * u4, p.ez + (tz - p.ez) * u4); }
            else { var rp2 = Math.max(0.02, rg(p.yl) - 0.03); pos = V(fx + Math.cos(p.a) * rp2, ytip + p.yl, Math.sin(p.a) * rp2); onP++; }
          }
          ps.set(i, pos, Math.max(sc, 0.0001));
        } ps.done();
        for (i = 0; i < NW; i++) { var w = wd[i], pw, sw = 0.05; if (tau < w.te || tau > w.tl) { pw = V(0, -9, 0); sw = 0.0001; } else { var uw = (tau - w.te) / w.Tf; pw = V(w.x0 + (w.ex - w.x0) * uw, w.y0 - (w.y0 - yEnd) * uw * uw, w.ez * uw); } wps.set(i, pw, sw); } wps.done();
        var fillB = clamp(cN / totalO, 0, 1), lvlB = 0.02 + 0.42 * fillB * (1 - sm(ph(t, evA, evB)));
        for (i = 0; i < ND; i++) { var d = dr[i], pd, sd = 0.05, g2 = tau - d.t0, y1 = tipPt.y; if (g2 < 0 || t > 0.66) { pd = V(0, -9, 0); sd = 0.0001; } else { var yy2 = y1 - 0.5 * 7 * g2 * g2 - 0.1 * g2, lv = -2.43 + lvlB; if (yy2 < lv) { pd = V(0, -9, 0); sd = 0.0001; } else pd = V(fx + d.x, yy2, 0); } dps.set(i, pd, sd); } dps.done();
        var bP2 = bpos(t); basin.position.copy(bP2); bl.scale.set(0.62 + 0.4 * (lvlB / 0.45), Math.max(lvlB, 0.001), 0.62 + 0.4 * (lvlB / 0.45)); bl.position.y = 0.05 + lvlB / 2; bl.visible = lvlB > 0.04;
        var on = sm(ph(t, 0.7, 0.76)) * (1 - sm(ph(t, 0.96, 0.99))); fl.set(on, clock);
        for (i = 0; i < NST; i++) { var s = STP[i], u5 = (clock * s.s + s.o) % 1, act = on * (1 - sm(ph(t, 0.93, 0.97))) * (t > 0.74 ? 1 : 0); st.set(i, V(bP2.x + Math.cos(s.a + clock * 0.3) * s.r * (1 + u5 * 0.4), bP2.y + 0.5 + u5 * 1.6, Math.sin(s.a + clock * 0.3) * s.r * (1 + u5 * 0.4)), (0.06 + 0.12 * u5) * act + 0.0001); } st.done();
        setLive(v, t < 0.24 ? 'Dissolving: ' + m.sol.n.toLowerCase() + ' disappears into the water' : t < 0.64 ? 'Filtering: ' + m.ins.n.toLowerCase() + ' stays on the paper' : t < 0.74 ? 'The filtrate is moved to a dish for heating' : 'Evaporating: ' + Math.round(sm(ph(t, evA, evB)) * 100) + ' % of the water gone'); void onP; void passed; void a;
      } };
    }
    function loadSo() { SO.S = buildSo(); }
    $$('[data-so]').forEach(function (b) { b.onclick = function () { SO.P.manual(); SO.q = +b.dataset.so; loadSo(); SO.P.restart(); }; });
    SO.P = Player(SOV, 'so', { dur: function () { return SOD; }, apply: function (t, dt, cl) { SO.S.upd(t, cl); SOV.group.rotation.set(0.02, 0.05 * Math.sin(cl * 0.3), 0); var m = SOM[SO.q];
        SOV.cap(t < 0.04 ? 'A mixture of two solids in water. One solid dissolves in water and the other does not.' : t < 0.24 ? 'Stirring. The ' + m.sol.n.toLowerCase() + ' dissolves in the water. The ' + m.ins.n.toLowerCase() + ' does not.' : t < 0.64 ? 'The mixture is filtered. The ' + m.ins.n.toLowerCase() + ' stays on the filter paper and the solution passes through.' : t < 0.74 ? 'The clear solution is moved to a china dish over a burner.' : t < 0.97 ? 'The water evaporates. The dissolved ' + m.sol.n.toLowerCase() + ' is left behind as crystals.' : 'Both solids have been separated.'); },
      next: function () { SO.q = (SO.q + 1) % SOM.length; loadSo(); SO.P.restart(); } });
    SOV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture');
    SOV.lazy = loadSo;

    /* ═══ 3. BOILING POINT (simple distillation) ═══ */
    var BPM = [
      { n: 'Ethanol and water', a: { n: 'Ethanol', bp: 78, col: 0xb38cf0 }, b: { n: 'Water', bp: 100, col: 0x4fa6f2 }, fa: 0.4 },
      { n: 'Acetone and water', a: { n: 'Acetone', bp: 56, col: 0xf3a23a }, b: { n: 'Water', bp: 100, col: 0x4fa6f2 }, fa: 0.4 },
      { n: 'Methanol and water', a: { n: 'Methanol', bp: 65, col: 0x58d68d }, b: { n: 'Water', bp: 100, col: 0x4fa6f2 }, fa: 0.4 }
    ], BPV = views.bp, BP = { q: 0, S: null, P: null }, BPD = 36;
    function buildBp() {
      var v = BPV, m = BPM[BP.q], rr = rnd(401 + BP.q * 9), i, FXc = -2.6, R = 1.0, YC = -0.45, mix = new T.Color(m.a.col).lerp(new T.Color(m.b.col), 0.6).getHex();
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.35); v.size(5.3);
      // burner + tripod
      cyl(v, dark, FXc, -2.42, 0, 0.5, 0.16, 0.5); cyl(v, steel, FXc, -2.05, 0, 0.09, 0.6, 0.09); var fl = flameSet(v, FXc, -1.78, 0, 1.0);
      for (i = 0; i < 3; i++) { var an = i * 2.094 + 0.5; link(v, V(FXc + Math.cos(an) * 1.0, -2.48, Math.sin(an) * 1.0), V(FXc + Math.cos(an) * 0.8, -1.5, Math.sin(an) * 0.8), 0.04, steelM); }
      var gz = new T.Mesh(new T.CircleGeometry(0.82, 30), new T.MeshBasicMaterial({ color: 0xaab4c4, wireframe: true, transparent: true, opacity: 0.5 })); gz.rotation.x = -Math.PI / 2; gz.position.set(FXc, -1.5, 0); v.group.add(gz);
      // flask
      var fp = [], th; for (th = -90; th <= 62; th += 8) fp.push(new T.Vector2(Math.cos(th * Math.PI / 180) * R, Math.sin(th * Math.PI / 180) * R)); fp.push(new T.Vector2(0.22, 1.1), new T.Vector2(0.22, 1.55), new T.Vector2(0.27, 1.6));
      var flask = new T.Mesh(new T.LatheGeometry(fp, 40), GL.clone()); flask.material.side = T.DoubleSide; flask.position.set(FXc, YC, 0); flask.renderOrder = 4; v.group.add(flask);
      var stopper = new T.Mesh(new T.CylinderGeometry(0.28, 0.2, 0.3, 16), std(0x2b2f36, { roughness: 0.8 })); stopper.position.set(FXc, YC + 1.7, 0); v.group.add(stopper);
      var sideArm = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1.3, 10), GL.clone()); sideArm.rotation.z = Math.PI / 2; sideArm.position.set(FXc + 0.65, YC + 1.25, 0); v.group.add(sideArm);
      // thermometer
      var tg = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 2.4, 10), GL.clone()); tg.position.set(FXc, YC + 1.0, 0); v.group.add(tg); var hg = new T.Mesh(cylG, new T.MeshStandardMaterial({ color: 0xe5303a, roughness: 0.3, emissive: 0x551010 })); hg.scale.set(0.022, 1, 0.022); v.group.add(hg);
      var bulb = new T.Mesh(sphere, hg.material); bulb.scale.setScalar(0.07); bulb.position.set(FXc, YC - 0.2, 0); v.group.add(bulb);
      // liquid in flask
      var lq = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: mix, roughness: 0.1, transparent: true, opacity: 0.7, depthWrite: false, envMapIntensity: 0.4 })); lq.position.set(FXc, YC, 0); lq.renderOrder = 3; v.group.add(lq); var lastL = -9;
      function setL(y) { if (Math.abs(y - lastL) < 0.012) return; lastL = y; lq.visible = y > -R + 0.05; if (!lq.visible) return; var pts = [new T.Vector2(0, -R * 0.96)], a, r0 = R * 0.96; for (a = -80; a <= 90; a += 6) { var yy = Math.sin(a * Math.PI / 180) * r0; if (yy > y) break; pts.push(new T.Vector2(Math.cos(a * Math.PI / 180) * r0, yy)); } var rr1 = Math.sqrt(Math.max(r0 * r0 - y * y, 0.001)); pts.push(new T.Vector2(rr1, y), new T.Vector2(0, y)); lq.geometry.dispose(); lq.geometry = new T.LatheGeometry(pts, 36); }
      // condenser
      var C0 = V(FXc + 1.3, YC + 1.25, 0), C1 = V(1.7, -0.3, 0), cd = C1.clone().sub(C0), cl = cd.length();
      var jacket = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, cl * 0.82, 20, 1, true), new T.MeshPhysicalMaterial({ color: 0x6fb3ff, roughness: 0.1, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide })); jacket.position.copy(C0).addScaledVector(cd, 0.5); jacket.quaternion.setFromUnitVectors(V(0, 1, 0), cd.clone().normalize()); v.group.add(jacket);
      var inner = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, cl, 12), GL.clone()); inner.position.copy(jacket.position); inner.quaternion.copy(jacket.quaternion); v.group.add(inner);
      var cstand = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 4.3, 10), steelM); cstand.position.set(0.3, -0.35, -0.8); v.group.add(cstand); link(v, V(0.3, 0.3, -0.8), V(0.3, 0.3 - 0.05, 0), 0.04, steelM); var cb = new T.Mesh(new T.BoxGeometry(1.5, 0.12, 1.2), std(0x39414d, { metalness: 0.5, roughness: 0.5 })); cb.position.set(0.3, -2.44, -0.8); v.group.add(cb);
      // receivers on a rail
      var rail = new T.Group(); v.group.add(rail); var RX = [C1.x + 0.1, C1.x + 1.5], rb = [];
      RX.forEach(function (x, k) { var g = new T.Group(); g.position.x = x; rail.add(g); var gl = lathe(v, tubePts(0.62, 1.5), GL, 0, -2.5, 0, 28); v.group.remove(gl); gl.renderOrder = 4; g.add(gl); var l = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: dk(k ? m.b.col : m.a.col), roughness: 0.1, transparent: true, opacity: 0.8, envMapIntensity: 0.3, depthWrite: false })); l.renderOrder = 3; g.add(l); rb.push({ g: g, l: l }); });
      // vapour / drip particles
      var PATH = [V(FXc, YC + 0.4, 0), V(FXc, YC + 1.25, 0), C0, C1], PL = [], tl = 0, k; for (k = 1; k < PATH.length; k++) { tl += PATH[k].distanceTo(PATH[k - 1]); PL.push(tl); } var totalL = tl;
      function pathAt(s) { s = clamp(s, 0, totalL); var j = 0; while (j < PL.length - 1 && s > PL[j]) j++; var a0 = j ? PL[j - 1] : 0, u = (s - a0) / (PL[j] - a0); return PATH[j].clone().lerp(PATH[j + 1], u); }
      var NA = 46, NB = 60, vp = PSet(v, sphere, NA + NB, std(0xffffff, { roughness: 0.2, transparent: true, opacity: 0.85 })); vp.m.castShadow = false;
      var t1a = 0.22, t1b = 0.52, t2a = 0.62, t2b = 0.92, VP = [], speed = 1.6, spC = Math.sqrt(0.2 * 2);
      for (i = 0; i < NA + NB; i++) { var isA = i < NA, f = isA ? (i + 0.5) / NA : (i + 0.5) / NB, te = (isA ? t1a + (t1b - t1a) * f : t2a + (t2b - t2a) * f) * BPD, tc = te + (totalL * 0.45) / speed, tl2 = tc + (totalL * 0.55) / (speed * 0.8); VP.push({ isA: isA, te: te, tin: tc, tout: tl2, ox: (rr() - 0.5) * 0.1, oz: (rr() - 0.5) * 0.1 }); vp.col(i, isA ? m.a.col : m.b.col); }
      vp.done();
      var NBb = 36, bub = PSet(v, sphere, NBb, std(0xffffff, { roughness: 0.1, transparent: true, opacity: 0.5 })); bub.m.castShadow = false; var BB = []; for (i = 0; i < NBb; i++) BB.push({ a: rr() * 6.28, r: Math.sqrt(rr()) * 0.6, o: rr(), s: 0.5 + rr() * 0.6 }); for (i = 0; i < NBb; i++) bub.col(i, 0xffffff); bub.done();
      var WP = PSet(v, sphere, 14, std(0x9fd4ff, { roughness: 0.1, transparent: true, opacity: 0.8 })); WP.m.castShadow = false; for (i = 0; i < 14; i++) WP.col(i, 0x9fd4ff); WP.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Distillation</div><div><i style="background:' + hexc(m.a.col) + '"></i>' + m.a.n + ' boils at ' + m.a.bp + ' °C</div><div><i style="background:' + hexc(m.b.col) + '"></i>' + m.b.n + ' boils at ' + m.b.bp + ' °C</div><div style="font-size:11px;opacity:.8">Colours show which liquid is which</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('bpName', m.n); text('bpLow', m.a.n + ' boils at ' + m.a.bp + ' °C and distils first'); text('bpHigh', m.b.n + ' boils at ' + m.b.bp + ' °C and distils second');
      text('bpWhy', 'The two liquids boil at different temperatures. The one with the lower boiling point turns to vapour first, is cooled in the condenser and is collected. The other is left behind until the temperature reaches its boiling point.');
      function Temp(t) { var Ta = m.a.bp, Tb = m.b.bp; if (t < t1a) return 25 + (Ta - 25) * sm(t / t1a); if (t < t1b) return Ta + 1.5 * ph(t, t1a, t1b); if (t < t2a) return Ta + 1.5 + (Tb - Ta - 1.5) * sm(ph(t, t1b, t2a)); return Tb + 0.3 * ph(t, t2a, t2b); }
      var dstA = new T.Vector3();
      return { upd: function (t, clock) {
        var tau = t * BPD, T_ = Temp(t), f1 = ph(t, t1a, t1b), f2 = ph(t, t2a, t2b), level = 1 - m.fa * f1 * 0.98 - (1 - m.fa) * f2 * 0.98, i;
        fl.set(t > 0.01 && t < 0.95 ? 1 : 0, clock); setL(-R + 2 * R * (0.62 * level)); var mixN = new T.Color(m.a.col).lerp(new T.Color(m.b.col), 0.6 * (1 - f1 * 0.9) + 0.4 * f1 * 0 + (f1 > 0 ? 0.4 * f1 : 0)); lq.material.color.copy(mixN).lerp(new T.Color(m.b.col), f1);
        var hgH = 0.2 + (T_ - 20) / 100 * 1.6; hg.scale.y = hgH; hg.position.set(FXc, YC - 0.2 + hgH / 2, 0);
        var boil = (t > t1a - 0.02 && t < t1b) || (t > t2a - 0.02 && t < t2b) ? 1 : 0, ly = YC - R * 0.96 + 2 * R * 0.62 * level * 0.96;
        for (i = 0; i < NBb; i++) { var b = BB[i], u = (clock * b.s + b.o) % 1; bub.set(i, V(FXc + Math.cos(b.a) * b.r * (1 - u * 0.2), YC - 0.85 + u * (ly - (YC - 0.85)), Math.sin(b.a) * b.r * (1 - u * 0.2)), 0.045 * boil * (0.5 + u * 0.5) + 0.0001); } bub.done();
        for (i = 0; i < VP.length; i++) { var q = VP[i], pos, sc = 0.05; if (tau < q.te) { pos = V(0, -9, 0); sc = 0.0001; } else if (tau < q.tin) { var s0 = (tau - q.te) * speed; pos = pathAt(s0); pos.x += q.ox; pos.z += q.oz; sc = 0.045; }
          else if (tau < q.tout) { var s1 = totalL * 0.45 + (tau - q.tin) * speed * 0.8; pos = pathAt(s1); pos.y -= 0.0; pos.x += q.ox * 0.2; sc = 0.045 - 0.0; }
          else { var g = tau - q.tout, ri = (q.isA ? 0 : 1) , rcx = rail.position.x + RX[ri] + 0, tip = C1.clone(); var yy = tip.y - 0.1 - 4 * g * g; var recvTop = -2.44 + (ri ? 0 : 0); var lvl = -2.4 + (q.isA ? (m.fa * 1.0 * ph(tau / BPD, t1a, t1b)) : 1.0 * 0); void rcx; void lvl; var under = Math.abs(rail.position.x + RX[q.isA ? 0 : 1] - tip.x) < 0.5; if (!under || yy < -2.2) { pos = V(0, -9, 0); sc = 0.0001; } else pos = V(tip.x + q.ox, yy, 0); sc = 0.05; }
          vp.set(i, pos, sc); } vp.done();
        var shift = sm(ph(t, 0.54, 0.6)); rail.position.x = -(RX[1] - RX[0]) * shift;
        var fa = m.fa * 1.55 * f1, fb = (1 - m.fa) * 1.55 * f2; rb[0].l.scale.set(0.6, Math.max(fa, 0.001), 0.6); rb[0].l.position.y = -2.44 + fa / 2; rb[0].l.visible = fa > 0.04; rb[1].l.scale.set(0.6, Math.max(fb, 0.001), 0.6); rb[1].l.position.y = -2.44 + fb / 2; rb[1].l.visible = fb > 0.04;
        for (i = 0; i < 14; i++) { var w = (clock * 0.5 + i / 14) % 1, ax = C0.clone().addScaledVector(cd, 0.1 + 0.8 * (1 - w)); WP.set(i, V(ax.x, ax.y - 0.1 + Math.sin(i * 3 + clock) * 0.04, 0.0 + Math.sin(i * 5) * 0.08), 0.03); } WP.done();
        setLive(v, 'Thermometer: ' + Math.round(T_) + ' °C · ' + (t < t1a ? 'Heating up' : t < t1b ? m.a.n + ' is boiling and distilling' : t < t2a ? 'Temperature rising again' : t < t2b ? m.b.n + ' is boiling and distilling' : 'Distillation finished'));
      } };
    }
    function loadBp() { BP.S = buildBp(); }
    $$('[data-bm]').forEach(function (b) { b.onclick = function () { BP.P.manual(); BP.q = +b.dataset.bm; loadBp(); BP.P.restart(); }; });
    BP.P = Player(BPV, 'bp', { dur: function () { return BPD; }, apply: function (t, dt, cl) { BP.S.upd(t, cl); BPV.group.rotation.set(0.02, 0.06 * Math.sin(cl * 0.3), 0);
        var m = BPM[BP.q]; BPV.cap(t < 0.22 ? 'The mixture is heated. The thermometer shows the temperature of the vapour.' : t < 0.52 ? m.a.n + ' has the lower boiling point. It boils first, its vapour is cooled in the condenser and the liquid drips into the first beaker.' : t < 0.62 ? 'Almost all of the ' + m.a.n.toLowerCase() + ' is gone. The temperature rises again and a clean beaker is put in place.' : t < 0.93 ? 'At ' + m.b.bp + ' °C the ' + m.b.n.toLowerCase() + ' boils and is collected in the second beaker.' : 'The two liquids have been separated.'); },
      next: function () { BP.q = (BP.q + 1) % BPM.length; loadBp(); BP.P.restart(); } });
    BPV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a pair of liquids');
    BPV.lazy = loadBp;

    /* ═══ 4. MAGNETISM ═══ */
    var MGM = [
      { n: 'Iron filings and sand', cls: [{ n: 'Iron filings', col: 0x4d5562, N: 70, mag: 1 }, { n: 'Sand', col: 0xb89560, N: 110, mag: 0 }] },
      { n: 'Iron filings and sulphur powder', cls: [{ n: 'Iron filings', col: 0x4d5562, N: 70, mag: 1 }, { n: 'Sulphur powder', col: 0xe3c82c, N: 110, mag: 0 }] },
      { n: 'Iron nails and sawdust', cls: [{ n: 'Iron nails', col: 0x626b79, N: 36, mag: 1, big: 1 }, { n: 'Sawdust', col: 0xd2a76a, N: 120, mag: 0 }] },
      { n: 'Sand and salt', cls: [{ n: 'Sand', col: 0xb89560, N: 100, mag: 0 }, { n: 'Common salt', col: 0xe9edf4, N: 100, mag: 0 }] }
    ], MGV = views.mg, MG = { q: 0, S: null, P: null }, MGD = 24;
    function buildMg() {
      var v = MGV, m = MGM[MG.q], rr = rnd(501 + MG.q * 11), i, TX = [-2.3, 2.3], ty = -2.5, gap = 0.45, parts = [], g = 9;
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.42); v.size(4.7);
      TX.forEach(function (x) { var d = lathe(v, [[0, 0.03], [1.5, 0.03], [1.6, 0.2], [1.64, 0.22], [1.56, 0.14], [1.45, 0], [0, 0]], std(0x2c3442, { roughness: 0.55, metalness: 0.5, envMapIntensity: 0.4 }), x, ty, 0, 48); d.material.side = T.DoubleSide; });
      var lt = wplate('Mixture', 1.9, '#ffffff'); lt.position.set(TX[0], -1.2, 1.9); v.group.add(lt); var lt2 = wplate('Empty tray', 2.1, '#ffffff'); lt2.position.set(TX[1], -1.2, 1.9); v.group.add(lt2);
      // magnet in a bag
      var mg = new T.Group(); v.group.add(mg); var bag = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 1.9, 20, 1, true), new T.MeshPhysicalMaterial({ color: 0xdde8f5, roughness: 0.1, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false })); bag.position.y = 0.95; mg.add(bag); var bagC = new T.Mesh(sphere, bag.material); bagC.scale.set(0.36, 0.2, 0.36); mg.add(bagC);
      var mag = new T.Group(); mg.add(mag); var nB = new T.Mesh(new T.BoxGeometry(0.5, 0.78, 0.5), std(0xd7263d, { roughness: 0.4, metalness: 0.4 })), sB = new T.Mesh(new T.BoxGeometry(0.5, 0.78, 0.5), std(0x2f6fdd, { roughness: 0.4, metalness: 0.4 })); nB.position.y = 1.2; sB.position.y = 0.42; mag.add(nB); mag.add(sB); sB.castShadow = nB.castShadow = true;
      var nl = wplate('N', 0.5, '#ffffff'); nl.position.set(0, 1.25, 0.3); mag.add(nl); var sl = wplate('S', 0.5, '#ffffff'); sl.position.set(0, 0.45, 0.3); mag.add(sl);
      function Pm(t) { var x, y, z = 0; if (t < 0.08) { x = TX[0]; y = ty + 3.4; } else if (t < 0.3) { x = TX[0]; y = ty + 3.4 + (gap - 3.4) * sm(ph(t, 0.08, 0.3)); } else if (t < 0.5) { var a = ph(t, 0.3, 0.5) * 6.283; x = TX[0] + 0.7 * Math.sin(a); z = 0.7 * (1 - Math.cos(a)) * 0.5 - 0.0; y = ty + gap + 0.04 * Math.sin(a * 2); z = 0.7 * Math.sin(a * 0.5) * Math.cos(a * 0.5) * 0; x = TX[0] + 0.75 * Math.sin(a); z = 0.75 * (Math.cos(a) - 1) * -0.0 + 0.6 * Math.sin(a * 2) * 0.0; z = 0.9 * Math.sin(a * 0.5) * Math.sin(a); }
        else if (t < 0.6) { x = TX[0]; y = ty + gap + (3.0 - gap) * sm(ph(t, 0.5, 0.6)); } else if (t < 0.72) { var e = sm(ph(t, 0.6, 0.68)); x = TX[0] + (TX[1] - TX[0]) * e; y = ty + 3.0 - 1.6 * sm(ph(t, 0.64, 0.72)); } else if (t < 0.9) { x = TX[1]; y = ty + 1.4; } else { x = TX[1]; y = ty + 1.4 + 2.2 * sm(ph(t, 0.9, 0.97)); }
        return V(x, y, z); }
      function slide(t) { return 1.5 * sm(ph(t, 0.76, 0.83)); }
      var tot = 0; m.cls.forEach(function (c) { tot += c.N; }); var ps = PSet(v, sphere, tot, std(0xffffff, { roughness: 0.9, metalness: 0, envMapIntensity: 0.3 })), n = 0, SC = 0.06;
      m.cls.forEach(function (c) { for (var k = 0; k < c.N; k++) {
        var a = rr() * 6.28, r = Math.sqrt(rr()) * 1.15, P = { c: c, rx: TX[0] + Math.cos(a) * r, rz: Math.sin(a) * r, ry: ty + 0.04 + rr() * 0.06, ra: rr() * 6.28, rrd: 0.3 * Math.sqrt(rr()), reach: 0.62 + rr() * 0.7, tl: -1, tr: -1, la: rr() * 6.28, lr: Math.sqrt(rr()) * 1.1, lh: rr() * 0.08, oy: rr() };
        if (c.mag) { var best = 9, tt, tf = -1; for (tt = 0.1; tt < 0.58; tt += 0.002) { var pm = Pm(tt), d = Math.sqrt(Math.pow(pm.x - P.rx, 2) + Math.pow(pm.y - P.ry, 2) + Math.pow(pm.z - P.rz, 2)); if (d < best) best = d; if (d < P.reach && tf < 0) tf = tt; } if (tf < 0) { P.reach = best + 0.02; for (tt = 0.1; tt < 0.58; tt += 0.002) { var pm2 = Pm(tt); if (Math.sqrt(Math.pow(pm2.x - P.rx, 2) + Math.pow(pm2.y - P.ry, 2) + Math.pow(pm2.z - P.rz, 2)) < P.reach) { tf = tt; break; } } } P.tl = tf; P.tr = 0.76 + (0.07) * rr() * 0.9 + 0.0; P.tr = (function (thr) { for (var q = 0.76; q < 0.84; q += 0.001) if (slide(q) > thr) return q; return 0.84; })(0.15 + rr() * 1.3); }
        parts.push(P); ps.col(n, c.mag || c.col === 0xe9edf4 || c.col === 0xe3c82c ? c.col : dk(c.col)); n++; } });
      ps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Magnetic separation</div>' + m.cls.map(function (c) { return '<div><i style="background:' + hexc(c.col) + '"></i>' + c.n + (c.mag ? ' (magnetic)' : ' (not magnetic)') + '</div>'; }).join('') + '<div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var magN = m.cls.filter(function (c) { return c.mag; }).map(function (c) { return c.n; }), notN = m.cls.filter(function (c) { return !c.mag; }).map(function (c) { return c.n; });
      text('mgName', m.n); text('mgMag', magN.length ? magN.join(', ') + ' (attracted to the magnet)' : 'Nothing is attracted'); text('mgNot', notN.join(', ') + ' (stays in the tray)'); text('mgWhy', magN.length ? 'Iron is a magnetic material, so the magnet attracts it. The other substance is not magnetic, so it is left behind.' : 'Neither sand nor salt is magnetic, so a magnet cannot separate this mixture. Another method is needed.'); pressed('mg', String(MG.q));
      return { upd: function (t, clock) {
        var pm = Pm(t), s = slide(t), i, held = 0, left = 0, moved = 0;
        mg.position.copy(pm); mag.position.y = 0.02 + s; if (t > 0.9) { mg.position.y = pm.y; } mg.visible = true;
        for (i = 0; i < parts.length; i++) {
          var p = parts[i], pos, sc = p.c.big ? SC * 1.3 : SC, sy = p.c.big ? SC * 3 : null, rot = null;
          if (!p.c.mag || t < p.tl) { pos = V(p.rx, p.ry, p.rz); if (p.c.mag) left++; }
          else if (t < p.tr) { var u = clamp((t - p.tl) / 0.035, 0, 1), at = V(pm.x + Math.cos(p.ra) * p.rrd, pm.y - 0.2 - (0.3 - p.rrd) * 0.5 * p.oy, pm.z + Math.sin(p.ra) * p.rrd); pos = V(p.rx, p.ry, p.rz).lerp(at, u * u); held++; if (p.c.big) { rot = V(0, 0, 0); sy = SC * 3; } }
          else { var pr = Pm(p.tr), a0 = V(pr.x + Math.cos(p.ra) * p.rrd, pr.y - 0.2 - (0.3 - p.rrd) * 0.5 * p.oy, pr.z + Math.sin(p.ra) * p.rrd), gt = (t - p.tr) * MGD, yl = ty + 0.05 + p.lh, T0 = Math.sqrt(2 * Math.max(a0.y - yl, 0.01) / g), uu = clamp(gt / T0, 0, 1), lx = TX[1] + Math.cos(p.la) * p.lr, lz = Math.sin(p.la) * p.lr; pos = V(a0.x + (lx - a0.x) * uu, a0.y - 0.5 * g * Math.min(gt, T0) * Math.min(gt, T0) * (a0.y - yl) / (0.5 * g * T0 * T0), a0.z + (lz - a0.z) * uu); if (uu >= 1) moved++; }
          ps.set(i, pos, sc, sy, rot);
        } ps.done();
        var mt = parts.filter(function (p) { return p.c.mag; }).length;
        setLive(v, mt ? 'On the magnet: ' + held + ' · Left in tray 1: ' + left + ' · In tray 2: ' + moved : 'Nothing sticks to the magnet');
      } };
    }
    function loadMg() { MG.S = buildMg(); }
    $$('[data-mgm]').forEach(function (b) { b.onclick = function () { MG.P.manual(); MG.q = +b.dataset.mgm; loadMg(); MG.P.restart(); }; });
    MG.P = Player(MGV, 'mg', { dur: function () { return MGD; }, apply: function (t, dt, cl) { MG.S.upd(t, cl); MGV.group.rotation.set(0.02, 0.06 * Math.sin(cl * 0.3), 0); var any = MGM[MG.q].cls.some(function (c) { return c.mag; });
        MGV.cap(t < 0.08 ? 'A magnet inside a thin bag is held above a mixture.' : t < 0.55 ? (any ? 'The magnet is brought close and moved over the mixture. Iron is attracted and jumps up to the bag.' : 'The magnet is moved over the mixture, but nothing is attracted.') : t < 0.74 ? 'The magnet is carried to a clean tray.' : t < 0.9 ? (any ? 'The magnet is slid out of the bag. With no magnet near, the iron falls off into the tray.' : 'There is nothing to release.') : 'Magnetic separation is finished.'); },
      next: function () { MG.q = (MG.q + 1) % MGM.length; loadMg(); MG.P.restart(); } });
    MGV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture');
    MGV.lazy = loadMg;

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
    /* ═══ 5. CHOOSE THE METHOD ═══ */
    var NM5 = ['Sieving (size)', 'Dissolving and filtering (solubility)', 'Distillation (boiling point)', 'Magnetic separation'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'Stones from rice', comp: 'Rice grains and larger stones', k: 0, a: 0, why: 'The stones are much bigger than the rice grains, so a sieve with the right holes lets the rice through and holds the stones back.' },
      { n: 'Iron nails from sawdust', comp: 'Iron nails and sawdust', k: 3, a: 3, why: 'Iron is attracted by a magnet and sawdust is not. A magnet pulls out the nails.' },
      { n: 'Salt and sand', comp: 'Common salt and sand', k: 1, a: 1, why: 'Salt dissolves in water and sand does not. Filtering removes the sand and evaporating the water gives back the salt.' },
      { n: 'Ethanol and water', comp: 'Two liquids that mix, with boiling points 78 °C and 100 °C', k: 2, a: 2, why: 'The two liquids mix completely, but their boiling points are different. Distillation separates them.' },
      { n: 'Flour and bran', comp: 'Fine flour and bigger bran pieces', k: 0, a: 0, why: 'The flour particles are small enough to pass through the holes of a sieve and the bran pieces are not.' },
      { n: 'Iron filings and sulphur', comp: 'Iron filings and yellow sulphur powder', k: 3, a: 3, why: 'Iron filings are magnetic and sulphur is not, so a magnet pulls the iron out.' },
      { n: 'Sugar and chalk powder', comp: 'Sugar and chalk powder', k: 1, a: 1, why: 'Sugar dissolves in water and chalk does not. Filtering takes out the chalk, and evaporating the water leaves the sugar.' },
      { n: 'Acetone and water', comp: 'Two liquids that mix, with boiling points 56 °C and 100 °C', k: 2, a: 2, why: 'Acetone boils at a much lower temperature than water. It turns to vapour first and is collected after cooling.' },
      { n: 'Gravel from sand', comp: 'Sand and bigger gravel pieces', k: 0, a: 0, why: 'The gravel pieces are bigger than the sand grains, so a sieve separates them by size.' },
      { n: 'Copper sulphate and sand', comp: 'Blue copper sulphate crystals and sand', k: 1, a: 1, why: 'Copper sulphate dissolves in water and sand does not. The sand is filtered off and the copper sulphate is recovered by evaporation.' }
    ];
    function vigSieve(v, rr) { var i, ps = PSet(v, sphere, 60, std(0xffffff, { roughness: 0.8 })), P = [], sv = new T.Group(); v.group.add(sv); sv.position.y = 0;
      var fr = new T.Mesh(new T.TorusGeometry(1.6, 0.09, 10, 48), std(0x8a5a2b, { roughness: 0.7 })); fr.rotation.x = Math.PI / 2; sv.add(fr); var lv = [], x; for (x = -1.6; x <= 1.6; x += 0.2) { var hh = Math.sqrt(Math.max(0, 2.56 - x * x)); lv.push(x, 0, -hh, x, 0, hh, -hh, 0, x, hh, 0, x); } var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lv, 3)); sv.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xdfe6f0 })));
      for (i = 0; i < 60; i++) { var big = i < 15; P.push({ a: rr() * 6.28, r: Math.sqrt(rr()) * 1.3, o: rr(), big: big, s: 0.2 + rr() * 0.2 }); ps.col(i, big ? 0x6e7076 : 0x7a5a34); }
      return { upd: function (clock) { sv.position.x = Math.sin(clock * 15) * 0.05; for (var j = 0; j < 60; j++) { var p = P[j], u = (clock * p.s + p.o) % 1; if (p.big) ps.set(j, V(Math.cos(p.a) * p.r + sv.position.x, 0.2 + Math.abs(Math.sin(clock * 15 + j)) * 0.03, Math.sin(p.a) * p.r), 0.14); else ps.set(j, V(Math.cos(p.a) * p.r, 0.05 - u * 2.1, Math.sin(p.a) * p.r), 0.06 * (u > 0.96 ? 0.01 : 1)); } ps.done(); } }; }
    function vigDis(v, rr) { var R = 1.3, b = lathe(v, tubePts(R, 2.4), GL, 0, -2.5, 0, 36), l = liquid(v, 0x6fb3e8, 0.4, 0, -2.44, 0, R * 0.96, 1.5), i, ps = PSet(v, sphere, 60, std(0xffffff, { roughness: 0.6 })), P = []; l.scale.y = 1.5; l.position.y = -2.44 + 0.75;
      for (i = 0; i < 60; i++) { var a = rr() * 6.28; P.push({ a: a, r: Math.sqrt(rr()) * 1.0, o: rr(), sol: i < 30, h: rr() }); ps.col(i, i < 30 ? 0xe9edf4 : 0x7a5a34); }
      return { upd: function (clock) { for (var j = 0; j < 60; j++) { var p = P[j], u = (clock * 0.12 + p.o) % 1; if (p.sol) ps.set(j, V(Math.cos(p.a + clock * 0.4) * p.r, -2.3 + p.h * 1.2, Math.sin(p.a + clock * 0.4) * p.r), 0.03 + 0.05 * (1 - Math.min(1, u * 1.5)) * (u < 0.6 ? 1 : 0.2)); else ps.set(j, V(Math.cos(p.a) * p.r, -2.4 + p.h * 0.15, Math.sin(p.a) * p.r), 0.07); } ps.done(); } }; }
    function vigDist(v, rr) { var R = 1.0, fp = [], th, i; for (th = -90; th <= 62; th += 8) fp.push(new T.Vector2(Math.cos(th * Math.PI / 180) * R, Math.sin(th * Math.PI / 180) * R)); fp.push(new T.Vector2(0.22, 1.1), new T.Vector2(0.22, 1.5));
      var fk = new T.Mesh(new T.LatheGeometry(fp, 36), GL.clone()); fk.material.side = T.DoubleSide; fk.position.set(-1.5, -1.2, 0); v.group.add(fk); var lq = liquid(v, 0x7fb6e8, 0.6, -1.5, -1.8, 0, 0.95, 0.9); lq.position.y = -1.9; lq.scale.set(0.8, 0.9, 0.8);
      var tb = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 3.0, 12), GL.clone()); tb.rotation.z = -1.25; tb.position.set(0.3, 0.45, 0); v.group.add(tb); var fl = flameSet(v, -1.5, -2.35, 0, 0.9); var ps = PSet(v, sphere, 24, std(0xffffff, { roughness: 0.2, transparent: true, opacity: 0.8 })); for (i = 0; i < 24; i++) ps.col(i, 0xe8f2ff);
      var rc = lathe(v, tubePts(0.6, 1.3), GL, 1.6, -2.5, 0, 28); return { upd: function (clock) { fl.set(1, clock); for (var j = 0; j < 24; j++) { var u = (clock * 0.25 + j / 24) % 1, x = u < 0.3 ? -1.5 : -1.5 + (u - 0.3) / 0.7 * 3.0; ps.set(j, V(x, u < 0.3 ? -0.7 + u / 0.3 * 1.6 : 0.9 - (u - 0.3) / 0.7 * 1.2, 0), 0.06); } ps.done(); } }; }
    function vigMag(v, rr) { var i, ps = PSet(v, sphere, 70, std(0xffffff, { roughness: 0.7, metalness: 0.2 })), P = [], d = lathe(v, [[0, 0.03], [1.8, 0.03], [1.9, 0.25], [1.8, 0], [0, 0]], std(0x2c3442, { roughness: 0.55, metalness: 0.5 }), 0, -2.5, 0, 40); d.material.side = T.DoubleSide;
      var mg = new T.Group(); v.group.add(mg); var nb = new T.Mesh(new T.BoxGeometry(0.5, 0.8, 0.5), std(0xd7263d, { roughness: 0.4 })), sb = new T.Mesh(new T.BoxGeometry(0.5, 0.8, 0.5), std(0x2f6fdd, { roughness: 0.4 })); nb.position.y = 0.4; sb.position.y = -0.4; mg.add(nb); mg.add(sb); mg.position.y = -0.9;
      for (i = 0; i < 70; i++) { P.push({ a: rr() * 6.28, r: Math.sqrt(rr()) * 1.4, o: rr(), mag: i < 30, lr: 0.3 * Math.sqrt(rr()) }); ps.col(i, i < 30 ? 0x2b2f38 : 0xb89560); }
      return { upd: function (clock) { var cyc = (clock * 0.1) % 1, lift = sm(ph(cyc, 0.1, 0.4)) * (1 - sm(ph(cyc, 0.8, 0.9))); mg.position.x = Math.sin(clock * 0.6) * 0.5; for (var j = 0; j < 70; j++) { var p = P[j], x = Math.cos(p.a) * p.r, z = Math.sin(p.a) * p.r, y = -2.4; if (p.mag) { var u = lift * clamp(1.1 - Math.abs(x - mg.position.x) * 0.5, 0, 1); x += (mg.position.x + Math.cos(p.a) * p.lr - x) * u * u; y += (-1.38 - y) * u * u; z += (Math.sin(p.a) * p.lr - z) * u * u; } ps.set(j, V(x, y, z), 0.06); } ps.done(); } }; }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Look at the situation and choose the method that separates it.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', s.comp); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) {
        var v = CV, rr = rnd(17 + Q.i * 5); lay(v, -2.45); v.size(4.9); v.elev(0.45);
        CC.S = [vigSieve, vigDis, vigDist, vigMag][s.k](v, rr);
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
