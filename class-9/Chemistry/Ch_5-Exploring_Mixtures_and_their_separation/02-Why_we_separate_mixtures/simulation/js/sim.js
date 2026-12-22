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

  var views = {}, active = 'rm';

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
      var r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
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
    views.rm = new View('rm'); views.us = new View('us'); views.pr = new View('pr'); views.wy = new View('wy');
    function hexc(h) { return '#' + new T.Color(h).getHexString(); }
    function trayMesh(v, x, z) { var m = new T.Mesh(new T.BoxGeometry(2.1, 0.1, 1.7), std(0x3b4d73, { metalness: 0.6, roughness: 0.35 })); m.position.set(x, -2.45, z); m.receiveShadow = true; v.group.add(m); return m; }
    function dishMesh(v, x, R) {
      var dg = new T.Mesh(new T.CylinderGeometry(R, R * 0.88, 0.5, 56, 1, true), GL); dg.position.set(x, -2.24, 0); dg.renderOrder = 3; v.group.add(dg);
      var db = new T.Mesh(new T.CircleGeometry(R * 0.88, 56), GL); db.rotation.x = -Math.PI / 2; db.position.set(x, -2.49, 0); v.group.add(db);
    }

    /* ═══ 1. REMOVE THE UNWANTED ═══ */
    var RMS = [
      { n: 'Rice with stones', k: 'rice', what: 'stones', info: 'A small stone. It is not wanted in rice. Tap to take it out.', why: 'Stones in rice are unwanted. They can break teeth, so they are taken out before the rice is cooked.' },
      { n: 'Muddy water', k: 'water', what: 'bits of mud', info: 'A bit of mud. It is not wanted in drinking water. Tap to take it out.', why: 'Mud and dirt in water are unwanted and can carry germs. They are removed so that the water is safe to use.' },
      { n: 'Wheat with husk', k: 'wheat', what: 'pieces of husk', info: 'A piece of husk. It is not eaten. Tap to take it out.', why: 'The husk is not eaten. It is taken out to get clean grain that can be made into flour.' }
    ], RV = views.rm, RM = { q: 0, items: [], left: 0, total: 0, auto: true, since: 0, hold: 0, clock: 0, liq: null };
    function rmRead() {
      var c = RMS[RM.q]; text('rmName', c.n); text('rmLeft', RM.left + ' of ' + RM.total + ' left'); text('rmState', RM.left ? 'Not fit to use yet' : 'Clean and fit to use');
      text('rmWhy', RM.left ? 'Tap each unwanted part to take it out.' : c.why); pressed('rm', String(RM.q));
    }
    function rmRemove(o) {
      if (!o || o.userData.gone) return; o.userData.gone = 1; var k = RM.total - RM.left;
      o.userData.to = V(2.7 + (k % 4) * 0.42, -2.3 + Math.floor(k / 6) * 0.2, -0.5 + (k % 3) * 0.5); o.userData.info = 'Removed from the mixture.'; RM.left--; RM.since = 0; rmRead();
    }
    function buildRm() {
      var v = RV, c = RMS[RM.q], rr = rnd(41 + RM.q * 5), i, cx = -0.9, n = c.k === 'water' ? 9 : 8; lay(v, -2.5); v.group.position.y = 0; RM.items = []; RM.since = 0; RM.hold = 0; RM.liq = null;
      trayMesh(v, 3.4, 0);
      var geo = c.k === 'rice' ? new T.IcosahedronGeometry(0.23, 0) : c.k === 'water' ? new T.IcosahedronGeometry(0.22, 1) : new T.BoxGeometry(0.5, 0.05, 0.24);
      var mat = std(c.k === 'rice' ? 0x3d424c : c.k === 'water' ? 0x24140a : 0xf3ecd2, { roughness: 0.9 });
      if (c.k === 'water') {
        var b = beaker(v, cx, -2.56, 1.6, 3.4, 0x6fb3e8, 0.55, 0.62); RM.liq = b.liq;
        for (i = 0; i < n; i++) { var a = rr() * 6.28, r = Math.sqrt(rr()) * 1.15, m = new T.Mesh(geo, mat); m.position.set(cx + Math.cos(a) * r, b.bot + 0.3 + rr() * (b.lh - 0.6), Math.sin(a) * r); m.scale.set(0.8 + rr() * 0.8, 0.8 + rr() * 0.6, 0.8 + rr() * 0.8); m.userData.home = m.position.clone(); m.userData.ph = rr() * 6; RM.items.push(m); }
      } else {
        dishMesh(v, cx, 2.35);
        var ps = PSet(v, sphere, 170, std(0xffffff, { roughness: 0.5 })), col = c.k === 'rice' ? 0xf4efe0 : 0xc98a2b;
        for (i = 0; i < 170; i++) { var a2 = rr() * 6.28, r2 = Math.sqrt(rr()) * 1.95; ps.col(i, col); ps.set(i, V(cx + Math.cos(a2) * r2, -2.4 + rr() * 0.12, Math.sin(a2) * r2), 0.12, 0.06, V(0, rr() * 3, 0)); }
        ps.done();
        for (i = 0; i < n; i++) { var a3 = rr() * 6.28, r3 = Math.sqrt(rr()) * 1.7, m2 = new T.Mesh(geo, mat); m2.position.set(cx + Math.cos(a3) * r3, c.k === 'rice' ? -2.2 : -2.25, Math.sin(a3) * r3); m2.rotation.y = rr() * 3; m2.scale.setScalar(0.8 + rr() * 0.6); m2.userData.home = m2.position.clone(); RM.items.push(m2); }
      }
      RM.items.forEach(function (m) { m.castShadow = true; m.userData.info = c.info; m.userData.rm = 1; v.group.add(m); });
      RM.total = RM.left = RM.items.length;
      var tl = wplate('Removed parts', 2.4, '#9fb2d6'); tl.position.set(3.4, -1.7, 0); v.group.add(tl);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff;margin-bottom:3px">' + c.n + '</div><div><i style="background:' + (c.k === 'rice' ? '#4a505c' : c.k === 'water' ? '#6b4a2b' : '#f3ecd2') + '"></i>Unwanted: ' + c.what + '</div><div style="color:#9fb2d6;font-weight:600">Tap them to remove</div>';
      v.size(4.0); v.elev(c.k === 'water' ? 0.3 : 1.15); rmRead();
    }
    RV.onTap = function (o) { if (o.userData.rm && !o.userData.gone) { RM.auto = false; toggle($('#rmAuto'), false, 'Autoplay'); rmRemove(o); } };
    RV.tick = function (dt) {
      RM.clock += dt; RM.since += dt; var c = RMS[RM.q];
      if (RM.auto) {
        if (RM.left > 0) { if (RM.since > 1.6) { RM.since = 0; rmRemove(RM.items.filter(function (m) { return !m.userData.gone; })[0]); } }
        else { RM.hold += dt; if (RM.hold > 4.5) { RM.q = (RM.q + 1) % RMS.length; buildRm(); } }
        RV.prog((RM.total - RM.left) / RM.total);
      } else RV.prog(0);
      RM.items.forEach(function (m, i) { if (!m.userData.gone) { if (c.k === 'water') m.position.y = m.userData.home.y + Math.sin(RM.clock * 0.9 + m.userData.ph) * 0.06; m.rotation.y += dt * 0.3; } else m.rotation.x += dt * 2; });
      if (RM.liq) { var d = RM.left / RM.total; RM.liq.material.color.setHex(0x6fb3e8).lerp(new T.Color(0x4a2a0e), 0.9 * d); RM.liq.material.opacity = 0.5 + 0.35 * d; }
      RV.group.rotation.set(0.06, 0.15 * Math.sin(RM.clock * 0.35), 0);
      RV.cap(RM.left ? (RM.auto ? 'Watch the unwanted ' + c.what + ' being taken out.' : 'Tap the unwanted ' + c.what + ' to take them out. ' + RM.left + ' left.') : 'All the unwanted parts are removed. Now it is fit to use.');
    };
    $$('[data-rm]').forEach(function (b) { b.onclick = function () { RM.q = +b.dataset.rm; buildRm(); }; });
    $('#rmRe').onclick = function () { buildRm(); };
    $('#rmAuto').onclick = function () { RM.auto = !RM.auto; toggle(this, RM.auto, 'Autoplay'); RM.since = 0; };
    RV.setIntro('Drag to rotate · scroll or pinch to zoom · tap an unwanted part to remove it');
    buildRm();

    /* ═══ 2. HOW USEFUL SUBSTANCES ARE SEPARATED (real processes) ═══ */
    function ph(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
    function sm(x) { return x * x * (3 - 2 * x); }
    function link(v, a, b, r, mat) { var d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true; v.group.add(m); return m; }
    function polyPos(P, L, d) { var i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; } var k = L[i] ? clamp(d / L[i], 0, 1) : 0, a = P[i], b = P[Math.min(i + 1, P.length - 1)]; return V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); }
    function gradTex() { var c = document.createElement('canvas'); c.width = 8; c.height = 128; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#3b82f6'); gr.addColorStop(0.5, '#f5c542'); gr.addColorStop(1, '#ef4444'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128); return new T.CanvasTexture(c); }
    var DUR = 24, FRN = 721;
    function keyUs(c) {
      return '<div style="font-size:15px;color:#fff">' + c.n + '</div><div style="color:#ffd166;font-weight:700;margin-bottom:3px">Method: ' + c.m + '</div>' + c.parts.map(function (p, k) { return '<div><i style="background:' + hexc(p.col) + '"></i>' + p.n + '</div><div class="u' + k + '" style="opacity:0;margin:0 0 3px 15px;color:#8fe9bd;font-weight:600">Used for: ' + p.use + '</div>'; }).join('') + '<div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
    }
    function useFade(v, c, t) { c.parts.forEach(function (p, k) { var e = v.key.querySelector('.u' + k); if (e) { e.style.display = t > 0.9 ? '' : 'none'; e.style.opacity = sm(ph(t, 0.9 + k * 0.03, 0.98)); } }); }
    function setLive(v, s) { var e = v.key.querySelector('.live'); if (e && e._s !== s) { e._s = s; e.textContent = s; } }

    /* ── A. evaporation of sea water ── */
    function scEvap(v, c) {
      var rr = rnd(5), i, y0 = -0.9, h0 = 0.62, TB = 0.78;
      lay(v, -2.5); v.group.position.y = 0; v.elev(0.85); v.size(2.7);
      cyl(v, dark, 0, -2.42, 0, 0.6, 0.16, 0.6); cyl(v, steel, 0, -2.05, 0, 0.1, 0.62, 0.1); cyl(v, std(0x3a424d, { metalness: 0.7, roughness: 0.4 }), 0, -1.7, 0, 0.16, 0.2, 0.16, false);
      var fl = flameSet(v, 0, -1.5, 0, 1.15), steelM = std(0x8791a1, { metalness: 0.9, roughness: 0.4 });
      for (i = 0; i < 3; i++) { var an = i * 2.094 + 0.5; link(v, V(Math.cos(an) * 1.5, -2.48, Math.sin(an) * 1.5), V(Math.cos(an) * 1.1, -0.98, Math.sin(an) * 1.1), 0.045, steelM); }
      var ringM = new T.Mesh(new T.TorusGeometry(1.1, 0.05, 10, 48), steelM); ringM.rotation.x = Math.PI / 2; ringM.position.y = -0.98; v.group.add(ringM);
      var gz = new T.Mesh(new T.CircleGeometry(1.1, 36), new T.MeshBasicMaterial({ color: 0xaab4c4, wireframe: true, transparent: true, opacity: 0.55 })); gz.rotation.x = -Math.PI / 2; gz.position.y = -0.97; v.group.add(gz);
      var IN = [[0, 0.05], [0.7, 0.05], [0.95, 0.1], [1.15, 0.22], [1.33, 0.42], [1.46, 0.62], [1.52, 0.78]];
      function rin(y) { for (var k = 0; k < IN.length - 1; k++) if (y <= IN[k + 1][1]) { var f = (y - IN[k][1]) / (IN[k + 1][1] - IN[k][1] || 1); return IN[k][0] + (IN[k + 1][0] - IN[k][0]) * clamp(f, 0, 1); } return IN[IN.length - 1][0]; }
      function yat(r) { for (var k = 0; k < IN.length - 1; k++) if (r <= IN[k + 1][0]) { var f = (r - IN[k][0]) / (IN[k + 1][0] - IN[k][0] || 1); return IN[k][1] + (IN[k + 1][1] - IN[k][1]) * clamp(f, 0, 1); } return 0.78; }
      var dpts = IN.concat([[1.55, 0.8], [1.6, 0.78], [1.5, 0.5], [1.2, 0.17], [0.8, -0.02], [0, -0.03]]);
      var dish = lathe(v, dpts, std(0x4a5466, { roughness: 0.45, metalness: 0.15, envMapIntensity: 0.5 }), 0, y0, 0, 56); dish.material.side = T.DoubleSide; dish.castShadow = true;
      var wmat = new T.MeshPhysicalMaterial({ color: 0x2f86d8, roughness: 0.05, transparent: true, opacity: 0.78, depthWrite: false, envMapIntensity: 0.9 }), water = new T.Mesh(new T.BufferGeometry(), wmat), lastH = -1; water.position.y = y0; water.renderOrder = 2; v.group.add(water);
      function setWater(h) { if (Math.abs(h - lastH) < 0.004) return; lastH = h; var pts = [], k; for (k = 0; k < IN.length; k++) if (IN[k][1] < h) pts.push(new T.Vector2(IN[k][0], IN[k][1])); pts.push(new T.Vector2(rin(h), h)); pts.push(new T.Vector2(0, h)); water.geometry.dispose(); water.geometry = new T.LatheGeometry(pts, 40); water.visible = h > 0.012; }
      var K = 400, Tt = [], C = [0], Tm = function (t) { return 25 + 75 * sm(ph(t, 0.03, 0.28)); };
      for (i = 0; i <= K; i++) { var t = i / K; Tt.push(Tm(t)); if (i) { var q = Math.max(0, (Tm(t) - 40) / 60); C.push(C[i - 1] + Math.pow(q, 1.6) * (t < TB * 1.4 ? 1 : 0)); } }
      var cn = C[Math.round(TB * K)]; for (i = 0; i <= K; i++) C[i] = Math.min(1, C[i] / cn);
      function E(t) { var f = clamp(t, 0, 1) * K, k = Math.floor(f); return k >= K ? C[K] : C[k] + (C[k + 1] - C[k]) * (f - k); }
      function Hh(t) { return h0 * (1 - E(t)); }
      function tOf(e) { var k = 0; while (k < K && C[k] < e) k++; return k / K; }
      var NS = 70, steam = [], sg = new T.Group(); v.group.add(sg);
      for (i = 0; i < NS; i++) { var s = sprite(v, 0xffffff, 0.4, false); steam.push({ s: s, te: tOf((i + 0.5) / NS * 0.985), a: rr() * 6.28, r: Math.sqrt(rr()), ph: rr() * 6.28 }); }
      var salt = PSet(v, sphere, 64, std(0xffffff, { roughness: 0.3 })), crys = PSet(v, new T.BoxGeometry(1, 1, 1), 64, std(0xffffff, { roughness: 0.25 })), SP = [];
      for (i = 0; i < 64; i++) { var u = rr(); SP.push({ u1: rr(), a: rr() * 6.28, u3: rr(), tc: tOf(clamp(1 - (0.2 + u * 0.28) / h0, 0, 1) * 0.98 + 0.0) , rc: Math.sqrt(rr()) * 1.0, ac: rr() * 6.28, sz: 0.15 + rr() * 0.1, ro: rr() * 3 }); salt.col(i, 0xdfe9f7); crys.col(i, 0xffffff); } salt.done(); crys.done();
      var bub = PSet(v, sphere, 26, std(0xffffff, { roughness: 0.1, transparent: true, opacity: 0.55 })); bub.m.castShadow = false; var BP = []; for (i = 0; i < 26; i++) { BP.push({ a: rr() * 6.28, r: Math.sqrt(rr()), per: 0.8 + rr() * 0.8, off: rr() * 3 }); bub.col(i, 0xffffff); } bub.done();
      v.key.innerHTML = keyUs(c);
      return { upd: function (t, clock) {
        var Tc = Tm(t), h = Hh(t), e = E(t), boil = ph(Tc, 90, 99);
        setWater(Math.max(h, 0)); wmat.color.setHex(0x2f86d8).lerp(new T.Color(0x6fb0d8), e * 0.5); wmat.opacity = 0.78 - 0.15 * e;
        fl.set(t < TB + 0.02 ? sm(ph(t, 0.02, 0.07)) : 1 - sm(ph(t, TB + 0.02, TB + 0.07)), clock);
        steam.forEach(function (S) {
          var age = (t - S.te) * DUR, life = 3.6;
          if (age < 0 || age > life) { S.s.visible = false; return; }
          var hs = Hh(S.te), x = Math.cos(S.a) * S.r * rin(Math.max(hs, 0.05)) * 0.8 + Math.sin(age * 1.6 + S.ph) * 0.1 * age + 0.06 * age, z = Math.sin(S.a) * S.r * rin(Math.max(hs, 0.05)) * 0.8 + Math.cos(age * 1.3 + S.ph) * 0.08 * age;
          S.s.visible = true; S.s.position.set(x, y0 + hs + 0.12 + 0.85 * age + 0.04 * age * age, z); S.s.scale.setScalar(0.45 + 0.4 * age); S.s.material.opacity = 0.55 * (1 - age / life) * sm(Math.min(1, age * 3));
        });
        SP.forEach(function (P, k) {
          var a = P.a + clock * (0.25 + P.u1 * 0.4) * (1 - e * 0.6), hq = Math.max(h, 0.06), dis = 1 - sm(ph(t, P.tc, P.tc + 0.04)), cr = sm(ph(t, P.tc, P.tc + 0.05));
          salt.set(k, V(Math.cos(a) * Math.sqrt(P.u1) * rin(hq) * 0.86, y0 + 0.07 + P.u3 * Math.max(0.01, hq - 0.12), Math.sin(a) * Math.sqrt(P.u1) * rin(hq) * 0.86), 0.05 * dis + 0.0001);
          var rc = P.rc * 0.95; crys.set(k, V(Math.cos(P.ac) * rc, y0 + yat(rc) + P.sz * 0.35, Math.sin(P.ac) * rc), P.sz * cr + 0.0001, null, V(P.ro, P.ac, P.ro * 0.5));
        }); salt.done(); crys.done();
        BP.forEach(function (B, k) { var u = ((clock / B.per + B.off) % 1), on = boil * (h > 0.12 ? 1 : 0); bub.set(k, V(Math.cos(B.a) * B.r * rin(Math.max(h * u, 0.1)) * 0.8, y0 + 0.06 + u * Math.max(h - 0.06, 0), Math.sin(B.a) * B.r * rin(Math.max(h * u, 0.1)) * 0.8), (0.035 + 0.03 * u) * on + 0.0001); }); bub.done();
        setLive(v, 'Temperature: ' + Math.round(Tc) + ' °C · Water left: ' + Math.round((1 - e) * 100) + ' %'); useFade(v, c, t);
      } };
    }

    /* ── B. centrifuge separating cream from milk ── */
    function scCent(v, c) {
      var rr = rnd(21), i, k, RP = 1.45, ry = 0.15, WM = 1, TBL = [0], dtT = 1 / 720;
      lay(v, -2.5); v.group.position.y = 0; v.elev(0.85); v.size(3.6);
      cyl(v, dark, 0, -2.44, 0, 3.0, 0.1, 3.0); cyl(v, std(0x5a6577, { metalness: 0.7, roughness: 0.35 }), 0, -1.2, 0, 0.42, 2.5, 0.42);
      var rot = new T.Group(); rot.position.y = ry; v.group.add(rot); var hub = new T.Mesh(cylG, std(0x9aa4b2, { metalness: 0.9, roughness: 0.3 })); hub.scale.set(0.55, 0.14, 0.55); rot.add(hub);
      function ws(t) { return sm(ph(t, 0.1, 0.22)) * (1 - sm(ph(t, 0.74, 0.88))); }
      for (i = 1; i <= 720; i++) TBL.push(TBL[i - 1] + ws(i / 720) * 9 * 24 * dtT);
      function theta(t) { var f = clamp(t, 0, 1) * 720, q = Math.floor(f); return q >= 720 ? TBL[720] : TBL[q] + (TBL[q + 1] - TBL[q]) * (f - q); }
      var tubes = [], sims = [], NT = 70, CMAX = 0.4, dc = CMAX / NT, tubePts2 = [[0.27, 0.3], [0.27, -1.55], [0.24, -1.68], [0.15, -1.78], [0, -1.82]];
      for (k = 0; k < 4; k++) {
        var arm = new T.Group(); arm.rotation.y = k * Math.PI / 2; rot.add(arm);
        var ab = new T.Mesh(new T.BoxGeometry(RP, 0.1, 0.2), std(0x9aa4b2, { metalness: 0.9, roughness: 0.3 })); ab.position.set(RP / 2, 0, 0); arm.add(ab);
        var piv = new T.Group(); piv.position.set(RP, 0, 0); arm.add(piv);
        var bk = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 8, 24), dark); bk.rotation.x = Math.PI / 2; bk.position.y = 0.1; piv.add(bk);
        var gl = new T.Mesh(new T.LatheGeometry(tubePts2.map(function (p) { return new T.Vector2(p[0], p[1]); }), 24), GL); gl.renderOrder = 3; piv.add(gl);
        var skim = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0xe6edf6, roughness: 0.1, transparent: true, opacity: 0.88, depthWrite: false })), cream = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0xffd66b, roughness: 0.35, transparent: true, opacity: 0.97 }));
        skim.renderOrder = 2; piv.add(skim); piv.add(cream);
        var ps = PSet(v, sphere, NT, std(0xffffff, { roughness: 0.3 })); piv.add(ps.m);
        // simulation of the fat droplets in this tube
        var S = [], arr = []; for (i = 0; i < NT; i++) { var rv = rr(); S.push({ s: 0.15 + rr() * 1.35, v: 0.006 + 0.008 * rv * rv, lx: 0, lz: 0, tm: 9, sz: 0.04 + 0.025 * rv }); var a = rr() * 6.28, q = Math.sqrt(rr()) * 0.2; S[i].lx = Math.cos(a) * q; S[i].lz = Math.sin(a) * q; ps.col(i, 0xffe08a); }
        ps.done(); var cc = 0, traj = new Float32Array(NT * 721), cl = new Float32Array(721), step;
        for (step = 0; step <= 720; step++) {
          var tt = step / 720, w = ws(tt), ge = 1 + 28 * w * w * (0.75 + 0.25 * Math.random());
          for (i = 0; i < NT; i++) { var P = S[i]; if (P.tm < 9) { traj[step * NT + i] = -1; continue; } P.s -= P.v * ge * 24 * dtT; if (P.s <= cc + 0.02) { P.tm = tt; cc += dc; traj[step * NT + i] = -1; } else traj[step * NT + i] = P.s; }
          cl[step] = cc;
        }
        tubes.push({ piv: piv, skim: skim, cream: cream, ps: ps, S: S, traj: traj, cl: cl });
      }
      v.key.innerHTML = keyUs(c);
      return { upd: function (t, clock) {
        var w = ws(t), phi = 1.5 * Math.pow(w, 1.3), f = clamp(t, 0, 1) * 720, q = Math.min(719, Math.floor(f)), fr = f - q; rot.rotation.y = theta(t);
        tubes.forEach(function (Tb) {
          Tb.piv.rotation.z = phi; var cth = Tb.cl[q] + (Tb.cl[q + 1] - Tb.cl[q]) * fr;
          Tb.cream.scale.set(0.245, Math.max(cth, 0.0001), 0.245); Tb.cream.position.y = -0.05 - cth / 2; var sh = 1.55 - cth; Tb.skim.scale.set(0.245, sh, 0.245); Tb.skim.position.y = -0.05 - cth - sh / 2; Tb.skim.material.opacity = 0.9 - 0.3 * (cth / CMAX);
          for (var i = 0; i < NT; i++) { var P = Tb.S[i], a = Tb.traj[q * NT + i], b = Tb.traj[(q + 1) * NT + i], s = a < 0 ? -1 : (b < 0 ? a : a + (b - a) * fr), sc = s < 0 ? Math.max(0, 1 - (t - P.tm) * 40) * P.sz : P.sz; if (s < 0) s = Math.max(P.s, 0.02); Tb.ps.set(i, V(P.lx, -0.05 - s, P.lz), Math.max(sc, 0.0001)); } Tb.ps.done();
        });
        setLive(v, 'Spin speed: ' + Math.round(w * 100) + ' % · Cream layer: ' + Math.round(tubes[0].cl[q] / CMAX * 100) + ' %'); useFade(v, c, t);
      } };
    }

    /* ── C. fractional distillation of crude oil ── */
    function scDist(v, c) {
      var rr = rnd(33), i, k, xc = 0.9, R = 0.85, yTop = 2.5, TY = [-0.5, 0.7, 1.9], XJ = [-1.6, -2.6, -3.6], COL = [0x8f4a1c, 0xf08a24, 0xf5d86a], KO = [2, 1, 0];
      lay(v, -2.9); v.group.position.y = -0.4; v.elev(0.35); v.size(5.9);
      var gm = std(0x9aa4b2, { metalness: 0.9, roughness: 0.35 });
      var col = new T.Mesh(new T.CylinderGeometry(R, R, yTop + 2.3, 40, 1, true), new T.MeshPhysicalMaterial({ color: 0xb9d2ee, roughness: 0.05, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 })); col.position.set(xc, (yTop - 2.3) / 2, 0); col.renderOrder = 3; v.group.add(col);
      cyl(v, dark, xc, -2.38, 0, R + 0.12, 0.12, R + 0.12); var topc = new T.Mesh(new T.SphereGeometry(R, 32, 12, 0, 6.2832, 0, 1.2), gm); topc.position.set(xc, yTop, 0); v.group.add(topc);
      [-1.0, 0.1, 1.3, 2.4].forEach(function (y) { var rg = new T.Mesh(new T.TorusGeometry(R + 0.01, 0.025, 8, 40), gm); rg.rotation.x = Math.PI / 2; rg.position.set(xc, y, 0); v.group.add(rg); });
      var pool = liquid(v, 0x1c1308, 0.97, xc, -2.0, 0, R * 0.97, 0.6), pg = pool.material; pg.emissive = new T.Color(0xff4a10); pg.emissiveIntensity = 0;
      var pools = [], pipes = [], jars = [], PPts = [], PLen = [];
      for (k = 0; k < 3; k++) {
        var y = TY[k], tr = new T.Mesh(new T.RingGeometry(0.22, R - 0.01, 40), new T.MeshStandardMaterial({ color: 0x7c8797, metalness: 0.9, roughness: 0.4, side: T.DoubleSide })); tr.rotation.x = -Math.PI / 2; tr.position.set(xc, y, 0); v.group.add(tr);
        var ch = cyl(v, gm, xc, y + 0.1, 0, 0.22, 0.22, 0.22, true); ch.material = new T.MeshStandardMaterial({ color: 0x7c8797, metalness: 0.9, roughness: 0.4, side: T.DoubleSide });
        var pl = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: COL[k], roughness: 0.1, transparent: true, opacity: 0, depthWrite: false })); pl.scale.set(R * 0.93, 0.05, R * 0.93); pl.position.set(xc, y + 0.03, 0); pl.renderOrder = 2; v.group.add(pl); pools.push(pl);
        var pts = [V(xc - R + 0.02, y + 0.07, 0), V(xc - R - 0.25, y + 0.07, 0), V(XJ[k], y + 0.07, 0), V(XJ[k], -1.05, 0)]; PPts.push(pts); var Ls = [], tot = 0; for (i = 0; i < 3; i++) { var l = pts[i].distanceTo(pts[i + 1]); Ls.push(l); tot += l; } PLen.push({ L: Ls, tot: tot });
        var tb = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([pts[0], V(pts[0].x - 0.2, pts[0].y, 0), pts[1], V(pts[2].x + 0.2, pts[2].y, 0), pts[2], V(pts[2].x, pts[2].y - 0.2, 0), pts[3]], false, 'catmullrom', 0.1), 60, 0.075, 10, false), GL); tb.renderOrder = 3; v.group.add(tb);
        var jar = lathe(v, tubePts(0.46, 1.3), GL, XJ[k], -2.5, 0, 36); jar.renderOrder = 3; var jl = liquid(v, COL[k], 0.88, XJ[k], -2.4, 0, 0.44, 0.02); jars.push(jl);
      }
      // furnace and feed pipe
      var fx = xc + 3.15, fb = new T.Mesh(new T.BoxGeometry(1.7, 1.25, 1.3), std(0x4b5563, { metalness: 0.5, roughness: 0.6 })); fb.position.set(fx, -1.82, 0); fb.castShadow = true; v.group.add(fb);
      var fm = new T.Mesh(new T.PlaneGeometry(1.0, 0.5), new T.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0 })); fm.position.set(fx, -1.85, 0.66); v.group.add(fm); var fl = flameSet(v, fx, -1.95, 0.55, 1.0);
      var feed = tube(v, [V(fx - 0.85, -2.0, 0), V(xc + R + 0.4, -2.0, 0), V(xc + R, -2.0, 0)], 0.1, new T.MeshStandardMaterial({ color: 0x555d6b, metalness: 0.8, roughness: 0.4, emissive: 0xff3a00, emissiveIntensity: 0 }));
      var gb = new T.Mesh(new T.PlaneGeometry(0.22, 4.7), new T.MeshBasicMaterial({ map: gradTex() })); gb.position.set(xc + 1.25, -0.05, 0); v.group.add(gb); var hl = wplate('Hotter', 1.4, '#ff9a8a'), cl = wplate('Cooler', 1.4, '#9fc4ff'); hl.position.set(xc + 1.25, -2.55, 0.2); cl.position.set(xc + 1.25, 2.4, 0.2); v.group.add(hl); v.group.add(cl);
      var N = 33, comp = [], pset = PSet(v, sphere, 99, std(0xffffff, { roughness: 0.3 })), dd = 0;
      for (k = 0; k < 3; k++) for (i = 0; i < N; i++) {
        var u = rr(), kk = KO[k], y1 = -1.75, yc = TY[k] + 0.4 + rr() * 0.25, vy = 1.0 + 0.35 * rr(), ts = (0.08 + 0.04 * (2 - k) + u * 0.3) * DUR, a0 = rr() * 6.28, r0 = Math.sqrt(rr()) * 0.5, a1 = rr() * 6.28;
        var tr1 = ts + 0.6 + (yc - y1) / vy, tc1 = tr1 + 0.5, sp = V(xc - 0.3 - rr() * 0.4, TY[k] + 0.09, (rr() - 0.5) * 0.5), ts1 = tc1 + sp.distanceTo(PPts[k][0]) / 0.8, tp1 = ts1 + PLen[k].tot / 1.9, tf1 = tp1 + 0.35;
        comp.push({ k: k, a0: a0, r0: r0, a1: a1, ts: ts, y1: y1, yc: yc, vy: vy, tr1: tr1, tc1: tc1, sp: sp, ts1: ts1, tp1: tp1, tf1: tf1 }); pset.col(dd++, COL[k]);
      } pset.done();
      v.key.innerHTML = keyUs(c);
      var arrive = [[], [], []]; comp.forEach(function (P) { arrive[P.k].push(P.tf1); }); arrive.forEach(function (a) { a.sort(function (x, y) { return x - y; }); });
      return { upd: function (t, clock) {
        var tau = t * DUR, heat = sm(ph(t, 0.02, 0.1)), nk = [0, 0, 0], ntr = [0, 0, 0];
        fl.set(heat, clock); fm.material.opacity = heat * 0.9; feed.material.emissiveIntensity = heat * 1.1; pg.emissiveIntensity = heat * 0.9;
        comp.forEach(function (P, j) {
          var pos, s = 0.075;
          if (tau < P.ts) { var a = P.a0 + clock * 0.8; pos = V(xc + Math.cos(a) * P.r0, -1.95 + Math.sin(clock * 3 + j) * 0.03, Math.sin(a) * P.r0); s = 0.0001 + (tau > P.ts - 0.3 ? 0.06 : 0.0001); }
          else if (tau < P.tr1) { var d = tau - P.ts, e0 = sm(Math.min(1, d / 0.6)), yy = d < 0.6 ? P.y1 + 0.25 * e0 : P.y1 + 0.25 + P.vy * (d - 0.6), lane = Math.min(1, (yy - P.y1) / 0.5), rad = (1 - lane) * P.r0 + lane * 0.12, an = P.a0 + P.a1 * lane + clock * 1.3;
            pos = V(xc + Math.cos(an) * rad + Math.sin(clock * 5 + j) * 0.03, Math.min(yy, P.yc), Math.sin(an) * rad); s = 0.05; }
          else if (tau < P.tc1) { var e = sm((tau - P.tr1) / 0.5); pos = V(xc + 0.12 + (P.sp.x - xc - 0.12) * e, P.yc + (P.sp.y - P.yc) * e * e, P.sp.z * e); s = 0.05 + 0.035 * e; }
          else if (tau < P.ts1) { var f = (tau - P.tc1) / (P.ts1 - P.tc1), o = PPts[P.k][0]; pos = V(P.sp.x + (o.x - P.sp.x) * f, P.sp.y, P.sp.z * (1 - f)); s = 0.085; ntr[P.k] = 1; }
          else if (tau < P.tp1) { pos = polyPos(PPts[P.k], PLen[P.k].L, (tau - P.ts1) * 1.9); s = 0.085; }
          else if (tau < P.tf1) { var g = tau - P.tp1, pe = PPts[P.k][3]; pos = V(pe.x, pe.y - 0.5 * 6 * g * g - 0.3 * g, 0); s = 0.085 * (1 - g / 0.35 * 0.2); }
          else { pos = V(XJ[P.k], -2.2, 0); s = 0.0001; nk[P.k]++; }
          pset.set(j, pos, s);
        }); pset.done();
        for (var k = 0; k < 3; k++) { var h = 0.02 + 1.0 * nk[k] / N; jars[k].scale.y = h; jars[k].position.y = -2.44 + h / 2; var seen = tau > comp.filter(function (P) { return P.k === k; }).reduce(function (m, P) { return Math.min(m, P.tc1); }, 99); pools[k].material.opacity = seen ? 0.85 : 0; }
        setLive(v, 'Furnace: ' + Math.round(heat * 350) + ' °C · Collected: petrol ' + nk[2] + ', kerosene ' + nk[1] + ', diesel ' + nk[0] + ' of ' + N); useFade(v, c, t);
      } };
    }

    /* ── D. gold panning (density separation) ── */
    function scPan(v, c) {
      var rr = rnd(55), i, R = 1.7, NS = 110, NG = 16, N = NS + NG, FR = 721, dt = DUR / 720, yw = 0.42, g = 7;
      lay(v, -2.5); v.group.position.y = 0; v.elev(0.75); v.size(3.3);
      function yf(r) { return 0.08 + 0.42 * (r / R) * (r / R); }
      var pts = []; for (i = 0; i <= 10; i++) { var r = R * i / 10; pts.push([r, yf(r)]); } pts.push([R + 0.07, yf(R) + 0.07]); pts.push([R + 0.13, yf(R) + 0.02]); pts.push([R + 0.04, yf(R) - 0.02]);
      var pan = new T.Group(); pan.position.y = -1.95; v.group.add(pan);
      var pm = new T.Mesh(new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), 60), std(0x2f3745, { metalness: 0.6, roughness: 0.6, side: T.DoubleSide })); pm.castShadow = true; pan.add(pm);
      var rw = R * Math.sqrt((yw - 0.08) / 0.42), wat = new T.Mesh(new T.CircleGeometry(rw, 48), new T.MeshPhysicalMaterial({ color: 0x2f86d8, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.5 })); wat.rotation.x = -Math.PI / 2; wat.position.y = yw; wat.renderOrder = 2; pan.add(wat);
      var tray = new T.Mesh(new T.BoxGeometry(3.6, 0.1, 1.5), std(0x3b4d73, { metalness: 0.6, roughness: 0.35 })); tray.position.set(0, -2.45, 2.2); tray.receiveShadow = true; v.group.add(tray);
      var tw = wplate('Washed-away sand', 2.4, '#9fb2d6'); tw.position.set(0, -1.85, 2.2); v.group.add(tw);
      var stream = new T.Mesh(new T.CylinderGeometry(0.07, 0.05, 2.4, 10), new T.MeshPhysicalMaterial({ color: 0x9fd2ff, transparent: true, opacity: 0.6, roughness: 0.05 })); stream.position.set(0, -0.2, -0.3); v.group.add(stream); var spout = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.35, 12), steel); spout.position.set(0, 1.1, -0.3); v.group.add(spout);
      // physics: precomputed trajectories
      var type = [], rad = [], X = new Float32Array(FR * N * 3), O = new Uint8Array(FR * N), st = [];
      for (i = 0; i < N; i++) { var gold = i >= NS, a0 = rr() * 6.28, r0 = Math.sqrt(rr()) * R * 0.7; type.push(gold); rad.push(gold ? 0.05 : 0.055 + rr() * 0.03); st.push({ x: Math.cos(a0) * r0, y: yw - 0.02 - rr() * 0.12, z: Math.sin(a0) * r0, vx: 0, vz: 0, out: 0, ox: 0, oy: 0, oz: 0, ovx: 0, ovz: 0, ph: rr() * 6.28, gx: (rr() - 0.5) * 2.6, gz: 2.0 + rr() * 0.4 }); }
      function swirl(t) { return sm(ph(t, 0.1, 0.18)) * (1 - sm(ph(t, 0.8, 0.88))); }
      function outf(t) { return sm(ph(t, 0.5, 0.58)) * (1 - sm(ph(t, 0.84, 0.9))); }
      var f, left = 0, goldIn = 0;
      for (f = 0; f < FR; f++) {
        var t = f / 720, s = swirl(t), of = outf(t);
        for (i = 0; i < N; i++) {
          var P = st[i], gold = type[i], idx = (f * N + i) * 3;
          if (P.out) { P.ovx *= 0.995; P.oy += 0; P.ovy -= g * dt; P.ox += P.ovx * dt; P.oz += P.ovz * dt; P.oy += P.ovy * dt; var gy = -2.34 + rad[i]; if (P.oz > 2.9) P.ovz = -Math.abs(P.ovz) * 0.3; if (P.oy < gy) { P.oy = gy; P.ovy = 0; P.ovx = 0; P.ovz = 0; } X[idx] = P.ox; X[idx + 1] = P.oy; X[idx + 2] = P.oz; O[f * N + i] = 1; continue; }
          var r = Math.hypot(P.x, P.z) + 1e-6, fl = yf(r), ux = s * 1.5 * (-P.z), uz = s * 1.5 * P.x, wgt = clamp((P.y - fl - rad[i]) / 0.22, 0, 1);
          uz += of * 1.7 * (0.35 + 0.65 * wgt); ux += of * 0.2 * Math.sin(P.ph + t * 8);
          var mob = gold ? 0.1 : 1, kdr = 3.2 * mob; P.vx += (ux - P.vx) * Math.min(1, kdr * dt); P.vz += (uz - P.vz) * Math.min(1, kdr * dt);
          var onBed = P.y <= fl + rad[i] + 0.012, vt = gold ? 1.5 : 0.2, lift = (gold ? 0.14 : 1.1) * s * (0.6 + 0.4 * Math.sin(f * 0.17 + P.ph * 3)) * (0.5 + Math.min(1, Math.hypot(ux, uz) / 1.2));
          if (onBed) { var sp = Math.hypot(P.vx, P.vz), thr = gold ? 0.5 : 0.1; if (sp < thr * 0.4 && of < 0.3) { P.vx *= 0.3; P.vz *= 0.3; } if (gold) { P.vx -= P.x / r * 2.6 * dt * 3; P.vz -= P.z / r * 2.6 * dt * 3; P.vx *= 0.97; P.vz *= 0.97; } else { P.vx -= P.x / r * 0.6 * dt * 3 * (1 - of) * (1 - 0.85 * s); P.vz -= P.z / r * 0.6 * dt * 3 * (1 - of) * (1 - 0.85 * s); } }
          P.y += (-vt + lift * 2.2) * dt; P.x += P.vx * dt; P.z += P.vz * dt;
          var nr = Math.hypot(P.x, P.z), fl2 = yf(nr) + rad[i]; if (P.y < fl2) P.y = fl2; if (P.y > yw - 0.02) P.y = yw - 0.02;
          if (nr > R * 0.96) { var front = P.z / nr > 0.35 && of > 0.05; if (front && !gold) { P.out = 1; P.ox = P.x * 1.0 + 0; P.oy = -1.95 + P.y + 0.02; P.oz = P.z; P.ovx = P.vx * 0.5; P.ovz = Math.max(P.vz, 0.8) * 0.8; P.ovy = 0; } else { P.x *= R * 0.96 / nr; P.z *= R * 0.96 / nr; P.vx *= -0.2; P.vz *= -0.2; } }
          X[idx] = P.x; X[idx + 1] = P.y; X[idx + 2] = P.z; O[f * N + i] = P.out;
        }
      }
      var sandIn = PSet(v, sphere, NS, std(0xffffff, { roughness: 0.9 })), sandOut = PSet(v, sphere, NS, std(0xffffff, { roughness: 0.9 })), gold = PSet(v, sphere, NG, std(0xffffff, { metalness: 0.95, roughness: 0.22, envMapIntensity: 2 }));
      pan.add(sandIn.m); pan.add(gold.m);
      var sc = [0x7a5530, 0x6a4826, 0x8a6338, 0x5e4020]; for (i = 0; i < NS; i++) { var cc = sc[i % 4]; sandIn.col(i, cc); sandOut.col(i, cc); } for (i = 0; i < NG; i++) gold.col(i, 0xffb000); sandIn.done(); sandOut.done(); gold.done();
      v.key.innerHTML = keyUs(c);
      return { upd: function (t, clock) {
        var s = swirl(t), of = outf(t), fq = clamp(t, 0, 1) * 720, q = Math.min(719, Math.floor(fq)), fr = fq - q, a = clock * 5.2 * s;
        pan.position.x = Math.cos(a) * 0.2 * s; pan.position.z = Math.sin(a) * 0.2 * s; pan.rotation.x = 0.04 * s + 0.2 * of; pan.rotation.z = Math.sin(clock * 1.3) * 0.02 * s;
        stream.visible = spout.visible = t < 0.1 || (t > 0.1 && t < 0.88); stream.material.opacity = 0.6 * (1 - sm(ph(t, 0.12, 0.2))) + 0.18;
        var cs = 0, cg = 0, gl = 0;
        for (var i = 0; i < N; i++) {
          var i0 = (q * N + i) * 3, i1 = ((q + 1) * N + i) * 3, o0 = O[q * N + i], x = X[i0] + (X[i1] - X[i0]) * fr, y = X[i0 + 1] + (X[i1 + 1] - X[i0 + 1]) * fr, z = X[i0 + 2] + (X[i1 + 2] - X[i0 + 2]) * fr;
          if (i < NS) { if (o0) { sandIn.set(i, V(0, 0, 0), 0.0001); sandOut.set(i, V(x, y, z), rad[i]); cs++; } else { sandIn.set(i, V(x, y, z), rad[i]); sandOut.set(i, V(0, 0, 0), 0.0001); } }
          else { gold.set(i - NS, V(x, y, z), 0.12, 0.04); cg++; }
        }
        sandIn.done(); sandOut.done(); gold.done();
        setLive(v, 'Sand washed away: ' + Math.round(cs / NS * 100) + ' % · Gold flakes in the pan: ' + cg + ' of ' + NG); useFade(v, c, t);
      } };
    }

    var USC = [
      { n: 'Sea water', m: 'Evaporation', build: scEvap, why: 'Water turns into vapour on heating. Salt does not, so the vapour leaves and the salt is left behind.',
        parts: [{ n: 'Salt (left in the dish)', col: 0xf4f6fa, use: 'Table salt for food and for chemicals' }, { n: 'Water (leaves as vapour)', col: 0xbfe3ff, use: 'Drinking water, when the vapour is cooled' }],
        cap: [[0.1, 'Sea water is salt dissolved in water. The dish is heated on a burner.'], [0.55, 'As the temperature rises, water turns into vapour and rises. The salt does not.'], [0.78, 'Less water is left, so the salt becomes more and more concentrated.'], [1.01, 'All the water has gone. The salt is left behind as crystals.']] },
      { n: 'Milk', m: 'Centrifugation', build: scCent, why: 'A spinning tube makes the heavier liquid move outward. The lighter fat droplets move toward the centre and gather as cream.',
        parts: [{ n: 'Cream (fat droplets)', col: 0xffd66b, use: 'Butter and ghee' }, { n: 'Skimmed milk', col: 0xe6edf6, use: 'Low-fat milk and curd' }],
        cap: [[0.1, 'Milk has tiny fat droplets spread in a watery liquid. It is poured into tubes.'], [0.22, 'The machine starts to spin and the tubes swing outward.'], [0.74, 'The heavier liquid is thrown outward. The lighter fat droplets move inward and join as cream.'], [0.88, 'The machine slows down and stops.'], [1.01, 'The cream is now a layer at the top. The skimmed milk is below.']] },
      { n: 'Crude oil', m: 'Fractional distillation', build: scDist, why: 'Each part of crude oil has its own boiling point. In the tall column the vapours cool as they rise, and each one condenses at the level where it turns back to liquid.',
        parts: [{ n: 'Petrol (top)', col: 0xf5d86a, use: 'Fuel for cars and scooters' }, { n: 'Kerosene (middle)', col: 0xf08a24, use: 'Fuel for stoves and aeroplanes' }, { n: 'Diesel (lower)', col: 0x8f4a1c, use: 'Fuel for buses and trucks' }],
        cap: [[0.1, 'Crude oil is a mixture of many parts. It is heated in a furnace until it turns to vapour.'], [0.45, 'The hot vapours rise up the column. It is hottest at the bottom and cooler near the top.'], [0.8, 'Each vapour condenses where the temperature drops to its boiling point: diesel low, kerosene in the middle, petrol high.'], [1.01, 'The liquids flow out through pipes into separate jars.']] },
      { n: 'Gold ore', m: 'Panning (using density)', build: scPan, why: 'Gold is much denser than sand. In moving water the gold sinks and stays in the pan, while the lighter sand is carried away.',
        parts: [{ n: 'Gold (stays in the pan)', col: 0xffc92e, use: 'Jewellery and electronics' }, { n: 'Sand (washed away)', col: 0x8a6a3c, use: 'Material for building' }],
        cap: [[0.1, 'The ore is mixed with sand. It is put in a pan with water.'], [0.5, 'The pan is swirled. Gold is very dense, so it sinks. The lighter sand is lifted by the moving water.'], [0.8, 'The pan is tilted. The water carries the lighter sand over the rim.'], [1.01, 'The heavy gold flakes stay behind in the pan.']] }
    ], UV = views.us, US = { q: 0, S: null, P: null };
    function loadUs() {
      var c = USC[US.q]; UV.clear(); US.S = c.build(UV, c);
      text('usName', c.n); text('usMethod', c.m); text('usWhy', c.why); text('usParts', c.parts.map(function (p) { return p.n; }).join(', ')); text('usUse', c.parts.map(function (p) { return p.use; }).join('; ')); pressed('us', String(US.q));
    }
    $$('[data-us]').forEach(function (b) { b.onclick = function () { US.P.manual(); US.q = +b.dataset.us; loadUs(); US.P.restart(); }; });
    US.P = Player(UV, 'us', { dur: function () { return DUR; }, apply: function (t, dt, cl) { US.S.upd(t, cl); UV.group.rotation.set(0.04, 0.12 * Math.sin(cl * 0.3), 0); var c = USC[US.q], k = 0; while (k < c.cap.length - 1 && t >= c.cap[k][0]) k++; UV.cap(c.cap[k][1]); },
      next: function () { US.q = (US.q + 1) % USC.length; loadUs(); US.P.restart(); } });
    UV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture and press play');
    loadUs();

    /* ═══ 3. PURITY MATTERS ═══ */
    var PRS = [
      { n: 'Drinking water', liq: 0x6fb3e8, op: 0.38, main: 0xcfe9ff, mainN: 'Water particles', imp: 0xd23b2e, impn: 'Harmful germs and chemicals', w1: 'Even a small amount of a harmful impurity can make the water unsafe to drink.', w2: 'The water is heavily contaminated. Drinking it can cause serious illness.' },
      { n: 'Petrol', liq: 0xe8b23a, op: 0.55, main: 0xffe9b0, mainN: 'Petrol particles', imp: 0x3d9bff, impn: 'Water droplets', w1: 'Water in petrol makes an engine run badly. Fuel must be free of water.', w2: 'Too much water in petrol can stop the engine completely.' },
      { n: 'Medicine solution', liq: 0xdfe9f2, op: 0.3, main: 0xffffff, mainN: 'Medicine particles', imp: 0xd9822b, impn: 'Unwanted particles', w1: 'Impurities in a medicine can harm the patient. A medicine must be pure.', w2: 'The medicine is badly contaminated and must not be used at all.' }
    ], PV = views.pr, PR = { q: 0, k: 0, auto: true, tm: 0, clock: 0, S: null, last: -1 };
    function buildPr() {
      var v = PV, c = PRS[PR.q], rr = rnd(91 + PR.q * 4), i; lay(v, -2.5); v.group.position.y = 0;
      var b = beaker(v, 0, -2.56, 1.7, 3.5, c.liq, c.op, 0.62), ring = new T.Mesh(new T.TorusGeometry(2.45, 0.045, 12, 96), new T.MeshBasicMaterial({ color: 0x36d68a, transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.set(0, -2.45, 0); v.group.add(ring);
      var M = PSet(v, sphere, 80, std(0xffffff, { roughness: 0.3, transparent: true, opacity: 0.85 })), I = PSet(v, sphere, 30, std(0xffffff, { roughness: 0.35 })), PM = [], PI = [];
      for (i = 0; i < 80; i++) { M.col(i, c.main); PM.push({ a: rr() * 6.28, r1: rr(), r2: rr(), r3: rr() }); } M.done();
      for (i = 0; i < 30; i++) { I.col(i, c.imp); PI.push({ a: rr() * 6.28, r1: rr(), r2: rr(), r3: rr() }); } I.done();
      v.key.innerHTML = '<div style="font-size:15px;color:#fff;margin-bottom:3px">' + c.n + '</div><div><i style="background:' + hexc(c.main) + '"></i>' + c.mainN + '</div><div><i style="background:' + hexc(c.imp) + '"></i>Impurity: ' + c.impn + '</div><div class="prs" style="margin-top:5px;font-size:13px"></div>';
      v.size(4.6); PR.last = -1;
      PR.S = { b: b, ring: ring, M: M, I: I, PM: PM, PI: PI, st: v.key.querySelector('.prs') }; prRead();
    }
    function prRead() {
      var c = PRS[PR.q], k = Math.round(PR.k), pc = k / (80 + k) * 100, s = k === 0 ? 0 : k <= 5 ? 1 : 2;
      text('prName', c.n); text('prCnt', k + ' impurity particles with 80 particles of the main substance'); text('prPct', pc.toFixed(0) + ' percent of the particles are impurity');
      text('prState', ['Pure and fit for use', 'Impure and not safe to use', 'Heavily contaminated'][s]); text('prWhy', s === 0 ? 'Only one substance is present, so it is pure. It is fit for use.' : s === 1 ? c.w1 : c.w2); pressed('pr', String(PR.q));
      if (PR.S) { PR.S.st.textContent = ['Pure: fit for use', 'Impure: not safe', 'Heavily contaminated'][s]; PR.S.st.style.color = ['#5fe3a1', '#ffb347', '#ff6b6b'][s]; PR.S.ring.material.color.setHex([0x36d68a, 0xffb347, 0xff5a5a][s]); }
    }
    $$('[data-pr]').forEach(function (b) { b.onclick = function () { PR.q = +b.dataset.pr; buildPr(); }; });
    $('#prAmt').oninput = function () { PR.auto = false; toggle($('#prAuto'), false, 'Autoplay'); PR.k = +this.value; prRead(); };
    $('#prAuto').onclick = function () { PR.auto = !PR.auto; toggle(this, PR.auto, 'Autoplay'); PR.tm = 0; };
    PV.tick = function (dt) {
      PR.clock += dt; var S = PR.S, c = PRS[PR.q], b = S.b, i, cl = PR.clock;
      if (PR.auto) { PR.tm += dt; PR.k = 12 + 12 * Math.sin(PR.tm * 0.4 - 1.6); $('#prAmt').value = Math.round(PR.k); prRead(); PV.prog((Math.sin(PR.tm * 0.4 - 1.6) + 1) / 2); } else PV.prog(0);
      for (i = 0; i < 80; i++) { var P = S.PM[i], a = P.a + cl * (0.5 + P.r1 * 0.6), r = Math.sqrt(P.r2) * 1.4; S.M.set(i, V(Math.cos(a) * r, b.bot + 0.15 + P.r3 * (b.lh - 0.3) + Math.sin(cl + P.a) * 0.05, Math.sin(a) * r), 0.075); } S.M.done();
      for (i = 0; i < 30; i++) { var Q = S.PI[i], a2 = Q.a + cl * (0.4 + Q.r1 * 0.5), r2 = Math.sqrt(Q.r2) * 1.35, sc = 0.17 * clamp(PR.k - i, 0, 1); S.I.set(i, V(Math.cos(a2) * r2, b.bot + 0.2 + Q.r3 * (b.lh - 0.4) + Math.sin(cl * 1.3 + Q.a) * 0.06, Math.sin(a2) * r2), Math.max(sc, 0.0001)); } S.I.done();
      S.ring.scale.setScalar(1 + (PR.k > 0 ? 0.025 * Math.sin(cl * 4) : 0));
      PV.group.rotation.set(0.06, 0.15 * Math.sin(cl * 0.35), 0);
      PV.cap('Change the amount of impurity and watch whether the sample is still fit for use.');
    };
    PV.setIntro('Drag to rotate · scroll or pinch to zoom · change the amount of impurity');
    $('#prAmt').value = 0; buildPr();

    /* ═══ shared quiz helper for the lens tabs ═══ */
    function LensQuiz(o) {
      var Q = { i: 0, ans: false, wrong: false, done: 0, first: 0, auto: true, since: 0, hold: 0, shake: 0, clock: 0 };
      Q.cur = function () { return o.list[(Q.i * o.stride) % o.list.length]; };
      Q.read = function () { var s = Q.cur(); o.reads(s, Q); text(o.id + 'Score', Q.done ? Q.first + ' of ' + Q.done + ' right on the first try' : 'No sample finished yet'); text(o.id + 'Why', Q.ans ? s.why : 'Shown after you answer'); };
      Q.build = function () { Q.ans = false; Q.wrong = false; Q.since = 0; Q.hold = 0; o.build(Q.cur(), Q); $$('[data-' + o.attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); text(o.id + 'Res', o.prompt); Q.read(); };
      Q.reveal = function (byUser) { if (Q.ans) return; Q.ans = true; Q.hold = 0; Q.done++; if (byUser && !Q.wrong) Q.first++; var s = Q.cur(), b = $$('[data-' + o.attr + ']')[s.a]; if (b) b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', byUser ? (Q.wrong ? 'Correct, after a retry. The reason: ' + o.names[s.a].toLowerCase() + '.' : 'Correct! The reason: ' + o.names[s.a].toLowerCase() + '.') : 'The reason: ' + o.names[s.a].toLowerCase() + '.'); Q.read(); o.after && o.after(s, Q); };
      Q.next = function () { Q.i++; Q.build(); };
      Q.man = function () { Q.auto = false; toggle($('#' + o.id + 'Auto'), false, 'Demo'); };
      $$('[data-' + o.attr + ']').forEach(function (b, k) { b.onclick = function () { Q.man(); if (Q.ans) return; if (k === Q.cur().a) Q.reveal(true); else { Q.wrong = true; Q.shake = 1; b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', 'That is not the reason here. Think again and try another choice.'); } }; });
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
    /* ═══ 4. WHY SEPARATE? ═══ */
    var WV = views.wy, W = { S: null }, NM4 = ['Remove an unwanted part', 'Obtain a useful substance', 'Get a pure substance'];
    var S4 = [
      { n: 'Stones in rice', comp: 'Rice and small stones', col: 0xe9e4d4, op: 0.06, c1: 0xf4efe0, c2: 0x3d424c, n2: 8, settle: 1, a: 0, why: 'Stones are not wanted in rice and can harm the teeth. They are removed: an unwanted part is taken out.' },
      { n: 'Salt from sea water', comp: 'Salt and water', col: 0x4fa3e0, op: 0.5, c1: 0x9fd4ff, c2: 0xf4f6fa, n2: 12, a: 1, why: 'Sea water contains salt, which is a useful substance. Separating it gives salt for food and industry.' },
      { n: 'Petrol from crude oil', comp: 'Petrol, kerosene, diesel and others', col: 0x3a2d1e, op: 0.9, c1: 0x8f4a1c, c2: 0xf5d86a, n2: 14, a: 1, why: 'Crude oil is a mixture of useful fuels. Separating it gives petrol, diesel and kerosene.' },
      { n: 'Cream from milk', comp: 'Cream and skimmed milk', col: 0xf6f1e4, op: 0.85, c1: 0xffffff, c2: 0xffdf8a, n2: 12, a: 1, why: 'Cream is a useful part of milk. It is separated to make butter and ghee.' },
      { n: 'Husk with wheat grain', comp: 'Wheat grain and husk', col: 0xe9dcae, op: 0.06, c1: 0xd9a441, c2: 0xe9dcae, n2: 9, settle: 1, a: 0, why: 'The husk is not eaten. It is taken out so that only clean grain is used.' },
      { n: 'Water for injections', comp: 'Water with dissolved substances', col: 0xcfe3f5, op: 0.3, c1: 0xcfe9ff, c2: 0x6b3f26, n2: 6, a: 2, why: 'Medicines must not contain any other substance. A pure substance is needed.' },
      { n: 'Mud in drinking water', comp: 'Water and mud', col: 0x8a6a3c, op: 0.6, c1: 0xcfe9ff, c2: 0x5b4126, n2: 12, settle: 1, a: 0, why: 'Mud and germs can make people ill. These unwanted parts are removed from the water.' },
      { n: 'Metal from its ore', comp: 'Metal and rock', col: 0xffffff, op: 0.04, c1: 0x8b8f98, c2: 0xe0a33a, n2: 10, settle: 1, a: 1, why: 'The metal in an ore is useful. It is separated from the rock to make tools, wires and utensils.' },
      { n: 'Chemicals for medicines', comp: 'A chemical with impurities', col: 0xe8eef5, op: 0.25, c1: 0xffffff, c2: 0x7a4a2a, n2: 7, a: 2, why: 'Impurities would spoil a medicine, so every chemical used to make it must be a pure substance.' },
      { n: 'Silicon for computer chips', comp: 'Silicon with other substances', col: 0xb8c0cc, op: 0.1, c1: 0xb8c0cc, c2: 0xd05a3a, n2: 6, settle: 1, a: 2, why: 'Even tiny amounts of other substances spoil a chip. Silicon is made very pure for this use.' }
    ];
    var Q4 = LensQuiz({ id: 'wy', attr: 'wy', list: S4, stride: 3, names: NM4, prompt: 'Think about why this mixture is separated, then choose the reason.',
      reads: function (s, Q) { text('wyName', s.n); text('wyComp', s.comp); text('wyReason', Q.ans ? NM4[s.a] : 'Choose below'); },
      build: function (s, Q) {
        var v = WV, rr = rnd(13 + Q.i * 7), i; lay(v, -2.45);
        var b = beaker(v, 0, -2.6, 1.7, 3.5, s.col, s.op, 0.62), M = PSet(v, sphere, 60, std(0xffffff, { roughness: 0.35 })), O = PSet(v, sphere, s.n2, std(0xffffff, { roughness: 0.4 })), PM = [], PO = [];
        for (i = 0; i < 60; i++) { M.col(i, s.c1); PM.push({ a: rr() * 6.28, r1: rr(), r2: rr(), r3: rr() }); } M.done();
        for (i = 0; i < s.n2; i++) { O.col(i, s.c2); PO.push({ a: rr() * 6.28, r1: rr(), r2: rr(), r3: rr() }); } O.done();
        W.S = { b: b, M: M, O: O, PM: PM, PO: PO, s: s };
        v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + s.n + '</div><div>' + s.comp + '</div>'; v.size(4.6);
      } });
    WV.tick = function (dt) {
      Q4.step(dt, WV); var S = W.S, b = S.b, cl = Q4.clock, i;
      for (i = 0; i < 60; i++) { var P = S.PM[i], a = P.a + cl * (0.4 + P.r1 * 0.5), r = Math.sqrt(P.r2) * 1.4; S.M.set(i, V(Math.cos(a) * r, b.bot + 0.15 + P.r3 * (b.lh - 0.3) + Math.sin(cl + P.a) * 0.05, Math.sin(a) * r), 0.075); } S.M.done();
      for (i = 0; i < S.s.n2; i++) { var Q = S.PO[i], a2 = Q.a + cl * (0.3 + Q.r1 * 0.4), r2 = Math.sqrt(Q.r2) * 1.3, y = S.s.settle ? b.bot + 0.16 + Q.r3 * 0.25 : b.bot + 0.2 + Q.r3 * (b.lh - 0.4) + Math.sin(cl * 1.3 + Q.a) * 0.06; S.O.set(i, V(Math.cos(a2) * (S.s.settle ? r2 * (0.5 + 0.5 * Q.r1) : r2), y, Math.sin(a2) * (S.s.settle ? r2 * (0.5 + 0.5 * Q.r1) : r2)), 0.17); } S.O.done();
      WV.group.rotation.set(0.06, 0.2 * Math.sin(cl * 0.35), 0);
      WV.cap(Q4.ans ? Q4.cur().why : 'Why is this mixture separated?');
    };
    WV.setIntro('Drag to rotate · scroll or pinch to zoom · choose the reason for separating');
    Q4.build();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
