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

  var views = {}, active = 'fl';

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
      try { var pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(envScene(), 0.02).texture; pm.dispose(); } catch (e) { console.warn(e); }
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
    views.fl = new View('fl'); views.ev = new View('ev'); views.sd = new View('sd'); views.ch = new View('ch');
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
    /* ═══ 1. FILTRATION ═══ */
    function weaveTex() { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.strokeStyle = '#d9c9a0'; g.lineWidth = 5; for (var k = 4; k < 64; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 64); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(64, k); g.stroke(); } var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(10, 3); return t; }
    var FM = [
      { n: 'Muddy water', col: 0x5a3d20, op: 0.85, sol: 'Mud', scol: 0x5a3d1f, N: 90, vis: 0.07, size: 0.05, passTint: 0x6a4a2a },
      { n: 'Sand and water', col: 0x6fb3e8, op: 0.45, sol: 'Sand', scol: 0xc2a06a, N: 70, vis: 0.12, size: 0.12, passTint: 0xc2a06a },
      { n: 'Chalk and water', col: 0xeef2f6, op: 0.9, sol: 'Chalk powder', scol: 0xf4f4ee, N: 150, vis: 0.045, size: 0.03, passTint: 0xeef2f6 },
      { n: 'Salt solution', col: 0x6fb3e8, op: 0.42, sol: 'Salt (dissolved)', scol: 0xdfe9f7, N: 90, vis: 0.03, size: 0.001, dissolved: 1, passTint: 0x6fb3e8 }
    ], FF = [{ n: 'Cloth strainer', pore: 0.09, rate: 2.0 }, { n: 'Filter paper', pore: 0.018, rate: 1.0 }], FV = views.fl, FL = { q: 0, f: 1, S: null, P: null };
    function buildFl() {
      var v = FV, m = FM[FL.q], fl = FF[FL.f], rr = rnd(11 + FL.q * 5 + FL.f * 3), i, fx = 1.0, Hf = 1.5, Rf = 1.35, ytip = 0.25, Rs = 1.0, Hs = 2.0;
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.45); v.size(4.4);
      // stand
      var rod = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4.6, 12), steelM); rod.position.set(fx + 2.4, -0.2, 0); v.group.add(rod); var bs = new T.Mesh(new T.BoxGeometry(1.7, 0.12, 1.2), std(0x39414d, { metalness: 0.5, roughness: 0.5 })); bs.position.set(fx + 2.1, -2.44, 0); v.group.add(bs);
      var ringR = 0.1 + (Rf - 0.1) * (0.7 / Hf) + 0.03, ring = new T.Mesh(new T.TorusGeometry(ringR, 0.045, 10, 48), steelM); ring.rotation.x = Math.PI / 2; ring.position.set(fx, 0.95, 0); v.group.add(ring); link(v, V(fx + 2.4, 0.95, 0), V(fx + ringR, 0.95, 0), 0.05, steelM);
      // funnel + filter
      var fun = lathe(v, [[0.11, -0.85], [0.11, 0], [Rf, Hf], [Rf + 0.05, Hf + 0.04]], GL, fx, ytip, 0, 40); fun.material = GL.clone(); fun.material.side = T.DoubleSide; fun.renderOrder = 3;
      var pmat = FL.f ? new T.MeshStandardMaterial({ color: 0xf2ecd9, roughness: 0.9, side: T.DoubleSide, transparent: true, opacity: 0.92 }) : new T.MeshStandardMaterial({ map: weaveTex(), transparent: true, side: T.DoubleSide, roughness: 0.9, alphaTest: 0.2 });
      var paper = lathe(v, [[0.03, 0.05], [Rf - 0.07, Hf - 0.03]], pmat, fx, ytip, 0, 40); paper.renderOrder = 2;
      function rg(y) { return 0.1 + (Rf - 0.1) * (y / Hf) - 0.075; }
      var fwater = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: m.col, roughness: 0.05, transparent: true, opacity: m.op, depthWrite: false, envMapIntensity: 1.2 })); fwater.position.set(fx, ytip, 0); fwater.renderOrder = 2; v.group.add(fwater); var lastH = -1;
      function setFw(h) { if (Math.abs(h - lastH) < 0.01) return; lastH = h; fwater.visible = h > 0.08; if (h <= 0.08) return; fwater.geometry.dispose(); fwater.geometry = new T.LatheGeometry([new T.Vector2(0, 0.07), new T.Vector2(rg(0.07), 0.07), new T.Vector2(rg(h), h), new T.Vector2(0, h)], 36); }
      // collector
      var coll = lathe(v, tubePts(1.1, 2.1), GL, fx, -2.5, 0, 36); coll.renderOrder = 3; var cl = liquid(v, 0x8fc8f2, 0.6, fx, -2.4, 0, 1.06, 0.02), clm = cl.material;
      // source beaker (tilting)
      var SB = TiltBeaker(v, Rs, Hs, m.col, m.op), V0 = Math.PI * Rs * Rs * 1.5;
      var lipRest = V(-2.0, -0.5, 0), lipPose = V(0.1, 2.4, 0), tipPt = V(fx, ytip - 0.85, 0);
      function pose(t) { var e1 = sm(ph(t, 0.03, 0.09)) * (1 - sm(ph(t, 0.6, 0.67))); return { lip: lipRest.clone().lerp(lipPose, e1), a: (sm(ph(t, 0.09, 0.2)) * 0.95 + 0.5 * sm(ph(t, 0.2, 0.44))) * (1 - sm(ph(t, 0.5, 0.6))) }; }
      // precompute: spill, funnel volume, filtrate
      var yS = new Float32Array(FRN), spill = new Float32Array(FRN), cumS = new Float32Array(FRN), dtf = DUR / 720, Vs = V0, cs = 0, f, c0 = 10;
      for (f = 0; f < FRN; f++) { var t = f / 720, pz = pose(t), ys = surfY(Rs, Hs, pz.a, pz.lip.y, Vs), dep = Math.max(0, ys - pz.lip.y), q = pz.a > 0.2 ? Math.min(0.85, c0 * Math.pow(dep, 1.5)) : 0, dv = Math.min(q * dtf, Math.max(0, Vs - 0.25)); Vs -= dv; cs += dv; yS[f] = ys; cumS[f] = cs; spill[f] = dv / dtf; }
      var totalS = cumS[720], NW = 150, TF = 0.55, yEnd = 1.45, wd = [];
      function tOfCum(c) { var k = 0; while (k < 720 && cumS[k] < c) k++; return k / 720 * DUR; }
      var conv = 0.75 / totalS, inflow = new Float32Array(FRN);
      for (i = 0; i < NW; i++) { var te = tOfCum((i + 0.5) / NW * totalS), tt = te / DUR, pz2 = pose(tt), ex = fx + (rr() - 0.5) * 0.5, ez = (rr() - 0.5) * 0.4, y0 = pz2.lip.y, Tf = Math.sqrt(2 * (y0 - yEnd) / 7); wd.push({ te: te, x0: pz2.lip.x, y0: y0, ex: ex, ez: ez, Tf: Tf, tl: te + Tf }); var fi = Math.min(719, Math.floor((te + Tf) / DUR * 720)); inflow[fi] += conv * totalS / NW; }
      var vf = new Float32Array(FRN), outf = new Float32Array(FRN), cumO = new Float32Array(FRN), vcur = 0, co = 0;
      for (f = 0; f < FRN; f++) { vcur += inflow[f] / dtf * dtf; var hh = Hf * Math.cbrt(clamp(vcur, 0, 1)), o = 0.05 * fl.rate * Math.sqrt(clamp(hh / Hf, 0, 1)) * dtf; if (vcur < 0.004) o = Math.min(o, vcur); o = Math.min(o, vcur); vcur -= o; co += o; vf[f] = vcur; cumO[f] = co; outf[f] = o; }
      var totalO = co, ND = 44, dr = [];
      function tOfO(c) { var k = 0; while (k < 720 && cumO[k] < c) k++; return k / 720 * DUR; }
      for (i = 0; i < ND; i++) { var td = tOfO((i + 0.5) / ND * totalO); dr.push({ t0: td, T: 0, x: (rr() - 0.5) * 0.04 }); }
      // particles
      var N = m.N, ps = PSet(v, sphere, N, std(0xffffff, { roughness: 0.6 })), P = [], retained = m.size > fl.pore, order = []; for (i = 0; i < N; i++) order.push(i); for (i = N - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
      for (i = 0; i < N; i++) {
        ps.col(i, m.scol === 0xf4f4ee || m.scol === 0xdfe9f7 ? m.scol : dk(m.scol)); var te2 = tOfCum((order[i] + 0.5) / N * totalS * 0.98), tt2 = te2 / DUR, pz3 = pose(tt2), ex2 = fx + (rr() - 0.5) * 0.45, ez2 = (rr() - 0.5) * 0.4, y02 = pz3.lip.y, Tf2 = Math.sqrt(2 * (y02 - yEnd) / 7), a = rr() * 6.28, yl = 0.12 + 0.75 * Math.pow(rr(), 1.7), slide = 0.8 + rr() * 1.2;
        P.push({ te: te2, bx: (rr() * 1.5 - 0.7) * Rs, by: 0.3 + rr() * 0.9, bz: (rr() - 0.5) * 1.1, ph: rr() * 6, ex: ex2, ez: ez2, Tf: Tf2, a: a, yl: yl, slide: slide, tl: te2 + Tf2, x0: pz3.lip.x, y0: y02, ts: te2 + Tf2 + slide, fall: 0.5 + rr() * 0.2 });
      } ps.done();
      var wps = PSet(v, sphere, NW, std(0x9fd2ff, { roughness: 0.05, transparent: true, opacity: 0.7 })), dps = PSet(v, sphere, ND, std(0x9fd2ff, { roughness: 0.05, transparent: true, opacity: 0.75 })); wps.m.castShadow = dps.m.castShadow = false; for (i = 0; i < NW; i++) wps.col(i, m.dissolved ? 0x9fd2ff : (m.col === 0xeef2f6 ? 0xdfe8f2 : m.col === 0x5a3d20 ? 0x6a4a2a : 0x9fd2ff)); for (i = 0; i < ND; i++) dps.col(i, 0xaad6ff); wps.done(); dps.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Filter: ' + fl.n + '</div><div><i style="background:' + hexc(m.scol) + '"></i>' + m.sol + '</div><div><i style="background:#9fd2ff"></i>Water</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var passN = retained ? 0 : N, filtrateTxt = m.dissolved ? 'Clear water that still has salt dissolved in it' : retained ? 'Clear water' : 'Cloudy water: ' + m.sol.toLowerCase() + ' passed through', residueTxt = retained ? m.sol + ' stays on the ' + fl.n.toLowerCase() : 'Nothing is left on the ' + fl.n.toLowerCase();
      var why = m.dissolved ? 'Dissolved particles are far smaller than the holes in any filter, so they pass through with the water.' : retained ? 'The ' + m.sol.toLowerCase() + ' particles are bigger than the holes in the ' + fl.n.toLowerCase() + ', so they are held back.' : 'The ' + m.sol.toLowerCase() + ' particles are smaller than the holes in the ' + fl.n.toLowerCase() + ', so they pass through with the water.';
      text('flName', m.n); text('flFilter', fl.n); text('flResidue', residueTxt); text('flFiltrate', filtrateTxt); text('flWhy', why); pressed('fm', String(FL.q)); pressed('ff', String(FL.f));
      var passTint = new T.Color(m.passTint);
      return { total: totalO, upd: function (t, clock) {
        var tau = t * DUR, q0 = Math.min(719, Math.floor(clamp(t, 0, 1) * 720)), fr = clamp(t, 0, 1) * 720 - q0, pz = pose(t), ysN = yS[q0] + (yS[q0 + 1] - yS[q0]) * fr, vfN = vf[q0] + (vf[q0 + 1] - vf[q0]) * fr, cN = cumO[q0] + (cumO[q0 + 1] - cumO[q0]) * fr, i;
        SB.set(pz.lip, pz.a, ysN, true); setFw(Hf * Math.cbrt(clamp(vfN, 0, 1)));
        // solid particles
        var passed = 0;
        for (i = 0; i < N; i++) {
          var p = P[i], pos, sc = m.vis;
          if (tau < p.te - 0.6) { var inn = SB.toWorld(V(p.bx + Math.sin(clock * 0.8 + p.ph) * 0.05, p.by + Math.sin(clock + p.ph) * 0.04, p.bz), pz.lip, pz.a); pos = inn; }
          else if (tau < p.te) { var e = sm((tau - (p.te - 0.6)) / 0.6), inn2 = SB.toWorld(V(p.bx, p.by, p.bz), pz.lip, pz.a); pos = inn2.lerp(V(pz.lip.x, pz.lip.y, 0), e); }
          else if (tau < p.tl) { var u = (tau - p.te) / p.Tf; pos = V(p.x0 + (p.ex - p.x0) * u, p.y0 - (p.y0 - yEnd) * u * u, p.ez * u); }
          else if (tau < p.ts) { var u2 = sm((tau - p.tl) / p.slide), r1 = p.a, ex = p.ex - fx; if (retained) { var rp = Math.max(0.02, rg(p.yl) - 0.03) , tx = Math.cos(p.a) * rp, tz = Math.sin(p.a) * rp; pos = V(fx + ex + (tx - ex) * u2, ytip + yEnd - ytip - (yEnd - ytip - p.yl) * u2, p.ez + (tz - p.ez) * u2); } else pos = V(fx + ex * (1 - u2), ytip + (yEnd - ytip) - (yEnd - ytip - 0.1) * u2, p.ez * (1 - u2)); }
          else if (retained) { var rp2 = Math.max(0.02, rg(p.yl) - 0.03); pos = V(fx + Math.cos(p.a) * rp2, ytip + p.yl, Math.sin(p.a) * rp2); }
          else { var g = tau - p.ts, ly = -2.4 + clamp(cN * 1.5, 0, 1.15); var yy = ytip + 0.1 - 0.3 * g - 3.5 * g * g; if (yy < ly) { pos = V(fx, ly, 0); sc = 0.0001; passed++; } else pos = V(fx + (rr() - 0.5) * 0.0, yy, 0); }
          if (tau < p.te - 0.6 || tau < p.te) sc = m.vis;
          ps.set(i, pos, Math.max(sc, 0.0001));
        } ps.done();
        // water drops from the lip and from the funnel tip
        for (i = 0; i < NW; i++) { var w = wd[i], pw, sw = 0.05; if (tau < w.te || tau > w.tl) { pw = V(0, -9, 0); sw = 0.0001; } else { var uw = (tau - w.te) / w.Tf; pw = V(w.x0 + (w.ex - w.x0) * uw, w.y0 - (w.y0 - yEnd) * uw * uw, w.ez * uw); } wps.set(i, pw, sw); } wps.done();
        for (i = 0; i < ND; i++) { var d = dr[i], pd, sd = 0.05, g2 = tau - d.t0, y1 = tipPt.y; if (g2 < 0) { pd = V(0, -9, 0); sd = 0.0001; } else { var yy2 = y1 - 0.5 * 7 * g2 * g2 - 0.1 * g2, lv = -2.4 + clamp(cN * 1.5, 0, 1.15); if (yy2 < lv) { pd = V(0, -9, 0); sd = 0.0001; } else pd = V(fx + d.x, yy2, 0); } dps.set(i, pd, sd); } dps.done();
        // collector liquid
        var lh = 0.02 + clamp(cN * 1.5, 0, 1.15); cl.scale.y = lh; cl.position.y = -2.44 + lh / 2; cl.visible = lh > 0.08; var pf = passN ? clamp(passed / N, 0, 1) : 0; clm.color.setHex(0x8fc8f2).lerp(passTint, m.dissolved ? 0 : pf * 0.85); clm.opacity = 0.6 + (m.dissolved ? 0 : pf * 0.3);
        setLive(v, 'Filtered: ' + Math.round(cN / totalO * 100) + ' % of the water');
      } };
    }
    function loadFl() { FL.S = buildFl(); }
    $$('[data-fm]').forEach(function (b) { b.onclick = function () { FL.P.manual(); FL.q = +b.dataset.fm; loadFl(); FL.P.restart(); }; });
    $$('[data-ff]').forEach(function (b) { b.onclick = function () { FL.P.manual(); FL.f = +b.dataset.ff; loadFl(); FL.P.restart(); }; });
    FL.P = Player(FV, 'fl', { dur: function () { return DUR; }, apply: function (t, dt, cl) { FL.S.upd(t, cl); FV.group.rotation.set(0.03, 0.1 * Math.sin(cl * 0.3), 0);
        FV.cap(t < 0.06 ? 'A mixture of ' + FM[FL.q].sol.toLowerCase() + ' and water, and a ' + FF[FL.f].n.toLowerCase() + ' in a funnel.' : t < 0.5 ? 'The mixture is poured into the funnel. The water runs through. Watch the solid particles.' : t < 0.9 ? 'The liquid that passes through is the filtrate. What stays behind is the residue.' : 'Filtration is finished.'); },
      next: function () { FL.q = (FL.q + 1) % FM.length; loadFl(); FL.P.restart(); } });
    FV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture and a filter');
    loadFl();

    /* ═══ 2. EVAPORATION (live physics) ═══ */
    var EV = { vessel: 0, T: 70, fan: true, auto: true, run: true, speed: 1, Vl: 1, Vr: 1, time: 0, tl: 0, tr: 0, hold: 0, S: null, ai: 0, clock: 0 }, EVV = views.ev,
      EPRE = [{ T: 25, fan: false, vessel: 0 }, { T: 60, fan: false, vessel: 0 }, { T: 60, fan: true, vessel: 0 }, { T: 100, fan: false, vessel: 0 }, { T: 60, fan: false, vessel: 1 }];
    function gT(T) { return Math.pow(2, (T - 25) / 20) * (T >= 95 ? 1.5 : 1); }
    function evRate(T, vessel, fan) { return 0.025 * (vessel ? 0.25 : 1) * gT(T) * (1 + 2.2 * (fan ? 1 : 0)); }
    function mkStation(v, x, vessel, rr) {
      var R = vessel ? 0.72 : 1.45, Hh = vessel ? 2.3 : 0.75, d0 = vessel ? 1.77 : 0.5, rl = R * 0.95, base = -2.36, i;
      cyl(v, dark, x, -2.45, 0, R + 0.28, 0.1, R + 0.28);
      var coilM = new T.MeshStandardMaterial({ color: 0x552200, emissive: 0xff4a10, emissiveIntensity: 0, roughness: 0.5 }), coil = new T.Mesh(new T.TorusGeometry(R * 0.72, 0.045, 8, 48), coilM); coil.rotation.x = Math.PI / 2; coil.position.set(x, -2.38, 0); v.group.add(coil);
      var gl = lathe(v, [[0, 0.04], [R * 0.9, 0.04], [R, 0.2], [R, Hh], [R + 0.04, Hh + 0.03]], GL, x, base, 0, 48); gl.renderOrder = 3;
      var wm = new T.MeshPhysicalMaterial({ color: 0x2f86d8, roughness: 0.05, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 1 }), w = new T.Mesh(cylG, wm); w.renderOrder = 2; v.group.add(w);
      var NS = 56, salt = PSet(v, sphere, NS, std(0xffffff, { roughness: 0.3 })), crys = PSet(v, new T.BoxGeometry(1, 1, 1), NS, std(0xffffff, { roughness: 0.25 })), SP = [];
      for (i = 0; i < NS; i++) { SP.push({ a: rr() * 6.28, u1: rr(), u3: rr(), thr: 0.05 + rr() * 0.3, rc: Math.sqrt(rr()) * R * 0.9, ac: rr() * 6.28, sz: (vessel ? 0.09 : 0.13) * (0.7 + rr() * 0.6), ro: rr() * 3 }); salt.col(i, 0xdfe9f7); crys.col(i, 0xffffff); } salt.done(); crys.done();
      var bub = PSet(v, sphere, 22, std(0xffffff, { roughness: 0.1, transparent: true, opacity: 0.55 })); bub.m.castShadow = false; var BP = []; for (i = 0; i < 22; i++) { BP.push({ a: rr() * 6.28, r: Math.sqrt(rr()), per: 0.7 + rr() * 0.7, off: rr() * 3 }); bub.col(i, 0xffffff); } bub.done();
      var st = []; for (i = 0; i < 34; i++) st.push({ s: sprite(v, 0xffffff, 0.4, false), age: -1, x: 0, z: 0, ph: rr() * 6, y0: 0 }); var acc = 0;
      return { x: x, R: R, upd: function (F, T, rate, clock, dt, wind, boilOn) {
        var dep = Math.max(0, d0 * F); w.visible = dep > 0.02; w.scale.set(rl, Math.max(dep, 0.001), rl); w.position.set(x, base + 0.05 + dep / 2, 0); wm.opacity = 0.62 - 0.12 * (1 - F); coilM.emissiveIntensity = clamp((T - 30) / 70, 0, 1) * 1.2;
        SP.forEach(function (P, k) { var a = P.a + clock * 0.3, dis = F > P.thr ? 1 : 1 - sm(ph(F, P.thr, P.thr - 0.06)), cr = F > P.thr ? 0 : sm(ph(P.thr - F, 0, 0.06)); salt.set(k, V(x + Math.cos(a) * Math.sqrt(P.u1) * rl * 0.9, base + 0.1 + P.u3 * Math.max(0.01, dep - 0.14), Math.sin(a) * Math.sqrt(P.u1) * rl * 0.9), 0.05 * dis + 0.0001); crys.set(k, V(x + Math.cos(P.ac) * P.rc, base + 0.1 + P.sz * 0.3, Math.sin(P.ac) * P.rc), P.sz * cr + 0.0001, null, V(P.ro, P.ac, P.ro * 0.5)); }); salt.done(); crys.done();
        BP.forEach(function (B, k) { var u = ((clock / B.per + B.off) % 1), on = boilOn && F > 0.08 ? 1 : 0; bub.set(k, V(x + Math.cos(B.a) * B.r * rl * 0.8, base + 0.1 + u * Math.max(dep - 0.1, 0), Math.sin(B.a) * B.r * rl * 0.8), (0.035 + 0.03 * u) * on + 0.0001); }); bub.done();
        acc += rate * 60 * dt * (F > 0.01 ? 1 : 0);
        while (acc > 1) { acc -= 1; var free = st.filter(function (s) { return s.age < 0; })[0]; if (free) { var a2 = Math.random() * 6.28, r2 = Math.sqrt(Math.random()) * rl * 0.8; free.age = 0; free.x = Math.cos(a2) * r2; free.z = Math.sin(a2) * r2; free.y0 = base + 0.1 + dep; } }
        st.forEach(function (s) { if (s.age < 0) { s.s.visible = false; return; } s.age += dt; var life = 3.2; if (s.age > life) { s.age = -1; s.s.visible = false; return; } s.s.visible = true; s.s.position.set(x + s.x + Math.sin(s.age * 1.5 + s.ph) * 0.08 * s.age + wind * 1.3 * s.age * s.age, s.y0 + 0.12 + 0.8 * s.age, s.z + Math.cos(s.age * 1.2 + s.ph) * 0.06 * s.age); s.s.scale.setScalar(0.4 + 0.35 * s.age); s.s.material.opacity = 0.5 * (1 - s.age / life) * sm(Math.min(1, s.age * 3)); });
      } };
    }
    function buildEv() {
      var v = EVV, rr = rnd(63); v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.55); v.size(4.5);
      var A = mkStation(v, -1.9, EV.vessel, rr), B = mkStation(v, 2.5, EV.vessel, rr);
      // fan
      var fan = new T.Group(); fan.position.set(-4.6, -1.35, 0); v.group.add(fan); var mot = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.5, 20), dark); mot.rotation.z = Math.PI / 2; fan.add(mot);
      var blades = new T.Group(); blades.position.x = 0.32; fan.add(blades); for (var k = 0; k < 4; k++) { var bl = new T.Mesh(new T.BoxGeometry(0.04, 0.8, 0.28), std(0xb7c4d8, { metalness: 0.5, roughness: 0.4 })); bl.position.y = 0.45; bl.rotation.x = 0.35; var bg = new T.Group(); bg.rotation.x = k * Math.PI / 2; bg.add(bl); blades.add(bg); }
      var gd = new T.Mesh(new T.TorusGeometry(0.95, 0.03, 8, 40), steelM); gd.rotation.y = Math.PI / 2; gd.position.x = 0.5; fan.add(gd); link(v, V(-4.6, -1.35, 0), V(-4.6, -2.45, 0), 0.07, steelM); cyl(v, dark, -4.6, -2.45, 0, 0.5, 0.08, 0.5);
      var air = []; for (k = 0; k < 14; k++) { var as = sprite(v, 0xbfd8ff, 0.3, true); air.push({ s: as, off: k / 14, y: -1.35 + (Math.random() - 0.5) * 1.3, z: (Math.random() - 0.5) * 1.2 }); }
      var lbA = wplate('Your setup', 3.6, '#ffd166'), lbB = wplate('Room, no fan', 3.6, '#9fb2d6'); lbA.position.set(-1.9, 0.55 + (EV.vessel ? 1.5 : 0), 0); lbB.position.set(2.5, 0.55 + (EV.vessel ? 1.5 : 0), 0); v.group.add(lbA); v.group.add(lbB);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Salt solution</div><div><i style="background:#2f86d8"></i>Water</div><div><i style="background:#f4f6fa"></i>Salt (stays behind)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      EV.S = { A: A, B: B, fan: fan, blades: blades, air: air }; EV.Vl = EV.Vr = 1; EV.time = 0; EV.tl = EV.tr = 0; EV.hold = 0; EV.spin = 0; evRead(true);
    }
    function evRead(force) {
      var rl = evRate(EV.T, EV.vessel, EV.fan), rr0 = evRate(25, EV.vessel, false), pc = function (x) { return Math.round(x * 100) + ' %'; };
      text('evL', pc(EV.Vl) + (EV.tl ? ' · dry after ' + EV.tl.toFixed(0) + ' s' : '')); text('evR', pc(EV.Vr) + (EV.tr ? ' · dry after ' + EV.tr.toFixed(0) + ' s' : '')); text('evTime', EV.time.toFixed(0) + ' s'); text('evRate', (rl / rr0).toFixed(1) + ' times faster than room conditions');
      var why = []; if (EV.T > 30) why.push('a higher temperature gives the particles more energy, so more of them escape'); if (EV.vessel === 0) why.push('a wide dish has a large surface, so many particles can escape at once'); if (EV.fan) why.push('moving air carries the vapour away');
      text('evWhy', (why.length ? 'Evaporation is faster when ' + why.join(', and ') + '.' : 'At room temperature in still air, evaporation is slow.') + (EV.vessel ? ' A narrow vessel has a small surface, so fewer particles escape and it is slower.' : ''));
      $('#evTOut').textContent = EV.T + ' °C'; $('#evT').value = EV.T; pressed('ev', String(EV.vessel)); toggle($('#evFan'), EV.fan, 'Fan');
    }
    $('#evT').oninput = function () { EV.auto = false; toggle($('#evAuto'), false, 'Autoplay'); EV.T = +this.value; buildEv(); };
    $$('[data-ev]').forEach(function (b) { b.onclick = function () { EV.auto = false; toggle($('#evAuto'), false, 'Autoplay'); EV.vessel = +b.dataset.ev; buildEv(); }; });
    $('#evFan').onclick = function () { EV.auto = false; toggle($('#evAuto'), false, 'Autoplay'); EV.fan = !EV.fan; buildEv(); };
    $('#evRe').onclick = function () { buildEv(); EV.run = true; };
    $('#evPlay').onclick = function () { EV.run = !EV.run; this.textContent = EV.run ? '⏸ Pause' : '▶ Play'; };
    $('#evAuto').onclick = function () { EV.auto = !EV.auto; toggle(this, EV.auto, 'Autoplay'); };
    $('#evSpeed').onchange = function () { EV.speed = +this.value; };
    EVV.tick = function (dt) {
      EV.clock += dt; var S = EV.S, sdt = EV.run ? dt * EV.speed : 0, rl = evRate(EV.T, EV.vessel, EV.fan), rr0 = evRate(25, EV.vessel, false);
      EV.Vl = Math.max(0, EV.Vl - rl * sdt); EV.Vr = Math.max(0, EV.Vr - rr0 * sdt); if (sdt > 0 && (EV.Vl > 0 || EV.Vr > 0)) EV.time += sdt; if (EV.Vl <= 0 && !EV.tl) EV.tl = EV.time; if (EV.Vr <= 0 && !EV.tr) EV.tr = EV.time;
      EV.spin += (EV.fan ? 22 : 0) * dt; S.blades.rotation.x = EV.spin; S.air.forEach(function (a) { var u = ((EV.clock * 0.5 + a.off) % 1); a.s.visible = EV.fan; a.s.position.set(-4.0 + u * 4.2, a.y, a.z); a.s.material.opacity = 0.35 * Math.sin(u * 3.14); });
      S.A.upd(EV.Vl, EV.T, rl, EV.clock, sdt, EV.fan ? 1 : 0.1, EV.T >= 95); S.B.upd(EV.Vr, 25, rr0, EV.clock, sdt, 0.1, false);
      evRead(false); setLive(EVV, 'Time: ' + EV.time.toFixed(0) + ' s · yours ' + Math.round(EV.Vl * 100) + ' % · room ' + Math.round(EV.Vr * 100) + ' %');
      if (EV.auto) { if (EV.Vl <= 0 && EV.Vr <= 0) { EV.hold += dt; EVV.prog(1); if (EV.hold > 3.5) { EV.ai = (EV.ai + 1) % EPRE.length; var p = EPRE[EV.ai]; EV.T = p.T; EV.fan = p.fan; EV.vessel = p.vessel; buildEv(); } } else EVV.prog(Math.max(1 - EV.Vl, 0)); } else EVV.prog(0);
      EVV.group.rotation.set(0.03, 0.1 * Math.sin(EV.clock * 0.3), 0);
      EVV.cap(EV.Vl <= 0 ? (EV.Vr > 0 ? 'Your dish is dry first. The salt is left behind. The other still has water.' : 'Both are dry. The salt is left behind.') : 'Water evaporates from the surface of the solution. The salt does not.');
    };
    EVV.setIntro('Drag to rotate · scroll or pinch to zoom · change the temperature, vessel and fan');
    (function () { var p = EPRE[2]; EV.T = p.T; EV.fan = p.fan; EV.vessel = p.vessel; EV.ai = 2; })(); buildEv();

    /* ═══ 3. SEDIMENTATION AND DECANTATION ═══ */
    var SDM = [
      { n: 'Sand and water', tur: { col: 0xb59a6a, k: 0.25 }, pops: [{ n: 'Sand', col: 0xc2a06a, N: 150, d: [0.1, 0.14], vis: 0.07 }], note: 'Sand grains are heavy, so they settle within seconds.', why: 'Heavy particles are pulled down by gravity and settle quickly. The clear water above can be poured off.' },
      { n: 'Mud and water', tur: { col: 0x7a5a34, k: 0.9 }, pops: [{ n: 'Sand', col: 0xb89560, N: 40, d: [0.09, 0.12], vis: 0.07 }, { n: 'Silt', col: 0x8a6a3c, N: 100, d: [0.05, 0.07], vis: 0.05 }, { n: 'Fine clay', col: 0x6b4f2d, N: 70, d: [0.016, 0.026], vis: 0.035 }], note: 'The big grains settle first. The finest clay stays floating for a long time.', why: 'Bigger and heavier particles settle faster. Very fine particles settle so slowly that the water stays cloudy.' },
      { n: 'Chalk powder and water', tur: { col: 0xf1f1ea, k: 0.95 }, pops: [{ n: 'Chalk powder', col: 0xf4f4ee, N: 200, d: [0.042, 0.056], vis: 0.045 }], note: 'Fine chalk powder settles slowly, so the water is milky for a while.', why: 'Chalk particles are small and light, so they take longer to settle than sand. In the end they form a layer at the bottom.' },
      { n: 'River water', tur: { col: 0x8a7a55, k: 0.8 }, pops: [{ n: 'Sand', col: 0xc2a06a, N: 50, d: [0.1, 0.13], vis: 0.07 }, { n: 'Silt', col: 0x8a6a3c, N: 90, d: [0.05, 0.07], vis: 0.05 }, { n: 'Fine clay', col: 0x6b4f2d, N: 80, d: [0.015, 0.025], vis: 0.035 }], note: 'Different particles settle at different speeds.', why: 'Sedimentation removes the heavier particles. The finest ones stay behind in the water, so another method is needed to clean it fully.' }
    ], SV = views.sd, SD = { q: 0, S: null, P: null };
    function buildSd() {
      var v = SV, m = SDM[SD.q], rr = rnd(29 + SD.q * 11), i, R = 1.4, H = 3.0, Hw = 2.3, ts = 2.9, VK = 75, Hbed = 0.5, Rr = 1.3, Hr = 2.4;
      v.clear(); lay(v, -2.5); v.group.position.y = 0; v.elev(0.4); v.size(4.4);
      var SB = TiltBeaker(v, R, H, 0x6fb3e8, 0.4), V0 = Math.PI * R * R * Hw, recv = lathe(v, tubePts(Rr, Hr), GL, 1.9, -2.5, 0, 40); recv.renderOrder = 3;
      var rl = liquid(v, 0x8fc8f2, 0.55, 1.9, -2.4, 0, Rr * 0.96, 0.02), rlm = rl.material;
      var lipRest = V(-2.6 + R, -2.5 + H, 0), lipPose = V(0.35, 0.9, 0);
      function pose(t) { var e1 = sm(ph(t, 0.66, 0.72)) * (1 - sm(ph(t, 0.96, 0.995))); return { lip: lipRest.clone().lerp(lipPose, e1), a: (sm(ph(t, 0.72, 0.82)) * 0.55 + 0.25 * sm(ph(t, 0.82, 0.92))) * (1 - sm(ph(t, 0.93, 0.975))) }; }
      var yS = new Float32Array(FRN), cumS = new Float32Array(FRN), dtf = DUR / 720, Vs = V0, cs = 0, f, c0 = 9, Vmin = Math.PI * R * R * 0.42;
      for (f = 0; f < FRN; f++) { var t = f / 720, pz = pose(t), ys = surfY(R, H, pz.a, pz.lip.y, Vs), dep = Math.max(0, ys - pz.lip.y), q = pz.a > 0.15 ? Math.min(2.3, c0 * Math.pow(dep, 1.5)) : 0, dv = Math.min(q * dtf, Math.max(0, Vs - Vmin)); Vs -= dv; cs += dv; yS[f] = ys; cumS[f] = cs; }
      var totalS = Math.max(cumS[720], 0.01), NW = 110, wd = [], yEnd = -1.3;
      function tOfCum(c) { var k = 0; while (k < 720 && cumS[k] < c) k++; return k / 720 * DUR; }
      // particles
      var N = 0, P = []; m.pops.forEach(function (pp, pi) { N += pp.N; });
      var ps = PSet(v, sphere, N, std(0xffffff, { roughness: 0.7 })); SB.inner.add(ps.m); var k = 0, wsum = 0;
      m.pops.forEach(function (pp) { for (i = 0; i < pp.N; i++) { var d = pp.d[0] + rr() * (pp.d[1] - pp.d[0]), r0 = Math.sqrt(rr()) * (R * 0.9 - 0.08), y0 = 0.1 + rr() * (Hw - 0.2); P.push({ d: d, v: VK * d * d, vis: pp.vis, r0: r0, a0: rr() * 6.28, y0: y0, w: 1.4 + rr() * 1.4, ph: rr() * 6, rest: 0, arr: 0 }); ps.col(k++, pp.col === 0xf4f4ee ? pp.col : dk(pp.col)); } });
      var order = P.map(function (p, ix) { return ix; }).sort(function (a, b) { return (P[a].y0 / P[a].v) - (P[b].y0 / P[b].v); });
      order.forEach(function (ix, rk) { var p = P[ix]; p.rest = 0.1 + (rk + 0.5) / N * Hbed; p.arr = ts + Math.max(0, p.y0 - p.rest) / p.v; }); ps.done();
      var rod = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 3.6, 10), GL), rodG = new T.Group(); rodG.add(rod); rod.position.y = 1.5; SB.inner.add(rodG);
      for (i = 0; i < NW; i++) { var te = tOfCum((i + 0.5) / NW * totalS), pz2 = pose(te / DUR), ex = 1.9 + (rr() - 0.5) * 1.2, ez = (rr() - 0.5) * 0.8, Tf = Math.sqrt(2 * (pz2.lip.y - yEnd) / 7); wd.push({ te: te, x0: pz2.lip.x, y0: pz2.lip.y, ex: ex, ez: ez, Tf: Tf }); }
      var wps = PSet(v, sphere, NW, std(0x9fd2ff, { roughness: 0.05, transparent: true, opacity: 0.7 })); wps.m.castShadow = false; for (i = 0; i < NW; i++) wps.col(i, 0xaad6ff); wps.done();
      var clear = new T.Color(0x6fb3e8), tcol = new T.Color(m.tur.col === 0xf1f1ea ? m.tur.col : dk(m.tur.col));
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + m.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: Sedimentation, then decantation</div>' + m.pops.map(function (pp) { return '<div><i style="background:' + hexc(pp.col) + '"></i>' + pp.n + '</div>'; }).join('') + '<div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('sdName', m.n); text('sdNote', m.note); text('sdWhy', m.why); pressed('sm', String(SD.q));
      var lastFs = 1;
      return { upd: function (t, clock) {
        var tau = t * DUR, q0 = Math.min(719, Math.floor(clamp(t, 0, 1) * 720)), fr = clamp(t, 0, 1) * 720 - q0, pz = pose(t), ysN = yS[q0] + (yS[q0 + 1] - yS[q0]) * fr, cN = cumS[q0] + (cumS[q0 + 1] - cumS[q0]) * fr, floating = 0, i, stir = 1 - sm(ph(tau, ts - 0.8, ts));
        for (i = 0; i < N; i++) {
          var p = P[i], y, a, r = p.r0, sc = p.vis;
          if (tau < ts) { a = p.a0 + clock * p.w * 0.5 * (0.3 + 0.7 * ph(tau, 0, 1.2)); y = p.y0 + Math.sin(clock * 2 + p.ph) * 0.1 * (0.3 + 0.7 * stir); floating++; }
          else { var s = tau - ts; a = p.a0 + ts * 0.3 * p.w * 0.5 + p.w * 0.5 * 0.9 * (1 - Math.exp(-s / 1.0)); y = Math.max(p.rest, p.y0 - p.v * s); if (tau < p.arr) { floating++; r += Math.sin(clock * 1.7 + p.ph) * 0.012 / (p.d * 12); } }
          ps.set(i, V(Math.cos(a) * r, y + 0.07, Math.sin(a) * r), sc);
        } ps.done();
        var fs = floating / N; lastFs = fs; var rv = (1 - sm(ph(tau, ts + 0.3, ts + 0.8))) * sm(ph(tau, 0.2, 0.6)); rodG.visible = tau < ts + 0.8; rodG.position.set(Math.cos(clock * 5) * 0.5 * stir, 0.1 + 2 * (1 - stir), Math.sin(clock * 5) * 0.5 * stir); rodG.rotation.z = Math.cos(clock * 5) * 0.06 * stir;
        SB.mat.color.copy(clear).lerp(tcol, Math.pow(fs, 0.45)); SB.mat.opacity = 0.3 + 0.6 * m.tur.k * Math.pow(fs, 0.6); SB.surf.material.color.copy(SB.mat.color); SB.surf.material.opacity = Math.min(0.9, SB.mat.opacity + 0.1);
        SB.set(pz.lip, pz.a, ysN, true);
        for (i = 0; i < NW; i++) { var w = wd[i], pw, sw = 0.09; if (tau < w.te || tau > w.te + w.Tf) { pw = V(0, -9, 0); sw = 0.0001; } else { var u = (tau - w.te) / w.Tf; pw = V(w.x0 + (w.ex - w.x0) * u, w.y0 - (w.y0 - yEnd) * u * u, w.ez * u); } wps.set(i, pw, sw); wps.col(i, 0xffffff); } wps.done();
        var lh = 0.02 + cN / (Math.PI * Rr * Rr) * 0.95; rl.scale.y = lh; rl.position.y = -2.44 + lh / 2; rl.visible = lh > 0.08; rlm.color.copy(clear).lerp(tcol, Math.pow(Math.max(fs, 0), 0.45) * 0.8 * (cN > 0 ? 1 : 0)); rlm.opacity = 0.5 + 0.35 * m.tur.k * Math.pow(fs, 0.7);
        setLive(v, fs > 0.02 ? 'Still floating: ' + Math.round(fs * 100) + ' %' : 'Everything has settled'); text('sdTurb', fs > 0.6 ? 'Cloudy, particles are still floating' : fs > 0.25 ? 'Clearing as particles settle' : fs > 0.04 ? 'Mostly clear, a few fine particles are floating' : 'Clear water above the sediment');
      } };
    }
    function loadSd() { SD.S = buildSd(); }
    $$('[data-sm]').forEach(function (b) { b.onclick = function () { SD.P.manual(); SD.q = +b.dataset.sm; loadSd(); SD.P.restart(); }; });
    SD.P = Player(SV, 'sd', { dur: function () { return DUR; }, apply: function (t, dt, cl) { SD.S.upd(t, cl); SV.group.rotation.set(0.03, 0.08 * Math.sin(cl * 0.3), 0);
        SV.cap(t < 0.12 ? 'The mixture is stirred, so the solid particles are spread through the water.' : t < 0.66 ? 'The stirring stops. Gravity pulls the particles down. Heavy particles settle first. This is sedimentation.' : t < 0.94 ? 'The clear liquid is poured off carefully, and the sediment stays behind. This is decantation.' : 'The liquid has been separated from the sediment.'); },
      next: function () { SD.q = (SD.q + 1) % SDM.length; loadSd(); SD.P.restart(); } });
    SV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture and press play');
    loadSd();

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
    var NM5 = ['Filtration', 'Evaporation', 'Sedimentation'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'Tea leaves in tea', comp: 'Tea leaves and liquid tea', k: 0, a: 0, why: 'A strainer holds back the large tea leaves while the liquid passes through. This is filtration.' },
      { n: 'Salt from salt solution', comp: 'Salt dissolved in water', k: 1, a: 1, why: 'When the water is heated it evaporates and leaves the salt behind. This is evaporation.' },
      { n: 'Sand in a jar of water', comp: 'Sand and water', k: 2, a: 2, why: 'The heavy sand sinks to the bottom under gravity and the water above becomes clear. This is sedimentation.' },
      { n: 'Mud in water, poured through filter paper', comp: 'Mud and water', k: 0, a: 0, why: 'The holes in the filter paper are smaller than the mud particles, so the mud is held back. This is filtration.' },
      { n: 'Salt from sea water in shallow pans', comp: 'Salt dissolved in sea water', k: 1, a: 1, why: 'The Sun warms the water, which evaporates from the pans. The salt is left behind. This is evaporation.' },
      { n: 'Mud at the bottom of a still pond', comp: 'Mud and pond water', k: 2, a: 2, why: 'In still water the mud particles settle to the bottom under gravity. This is sedimentation.' },
      { n: 'Coffee grounds in a coffee filter', comp: 'Coffee grounds and hot coffee', k: 0, a: 0, why: 'The filter paper lets the liquid coffee through and holds back the grounds. This is filtration.' },
      { n: 'Dissolved solid from a clear solution', comp: 'A solid dissolved in water', k: 1, a: 1, why: 'The solution is heated until the water evaporates. The dissolved solid is left in the dish. This is evaporation.' },
      { n: 'Chalk powder left overnight in water', comp: 'Chalk powder and water', k: 2, a: 2, why: 'Left standing, the chalk particles slowly settle at the bottom. This is sedimentation.' },
      { n: 'Dust in water, passed through a cloth', comp: 'Dust particles and water', k: 0, a: 0, why: 'The cloth holds back the larger dust particles and lets the water pass through. This is filtration.' }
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
    function vigEva(v, rr) { var s = mkStation(v, 0, 0, rr); return { upd: function (clock, dt) { s.upd(0.3 + 0.2 * Math.sin(clock * 0.2) * 0, 70, 0.12, clock, dt, 0.1, false); } }; }
    function vigSed(v, rr) {
      var R = 1.4, H = 3.0, i, b = beaker(v, 0, -2.56, R, H, 0x6fb3e8, 0.4, 0.78), bed = PSet(v, sphere, 110, std(0xffffff, { roughness: 0.8 })), fall = PSet(v, sphere, 60, std(0xffffff, { roughness: 0.8 }));
      for (i = 0; i < 110; i++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * R * 0.88; bed.col(i, 0x7a5a34); bed.set(i, V(Math.cos(a) * r, b.bot + 0.08 + Math.pow(rr(), 1.5) * 0.35, Math.sin(a) * r), 0.075); } bed.done();
      var FP = []; for (i = 0; i < 60; i++) { FP.push({ a: rr() * 6.28, r: Math.sqrt(rr()) * R * 0.85, off: rr(), sp: 0.12 + rr() * 0.12 }); fall.col(i, 0x7a5a34); }
      return { upd: function (clock) { for (var i = 0; i < 60; i++) { var p = FP[i], u = (clock * p.sp + p.off) % 1; fall.set(i, V(Math.cos(p.a) * p.r, b.top - u * (b.top - b.bot - 0.4) - 0.1, Math.sin(p.a) * p.r), 0.06 * (u > 0.97 ? 0.01 : 1)); } fall.done(); } };
    }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Look at the situation and choose the method that separates it.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', s.comp); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) {
        var v = CV, rr = rnd(17 + Q.i * 5); lay(v, -2.45); v.size(s.k === 1 ? 3.6 : 4.8); v.elev(0.45);
        CC.S = (s.k === 0 ? vigFil : s.k === 1 ? vigEva : vigSed)(v, rr); CC.dt = 0;
        v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + s.n + '</div><div>' + s.comp + '</div>';
      } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.group.rotation.set(0.04, 0.12 * Math.sin(Q5.clock * 0.3), 0); CV.cap(Q5.ans ? Q5.cur().why : 'Which method separates this mixture?'); };
    CV.setIntro('Drag to rotate · scroll or pinch to zoom · choose the method');
    Q5.build();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
