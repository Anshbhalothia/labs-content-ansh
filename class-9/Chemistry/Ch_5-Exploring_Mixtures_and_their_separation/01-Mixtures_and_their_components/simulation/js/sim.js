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

  var views = {}, active = 'mix';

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
    views.mix = new View('mix'); views.lens = new View('lens'); views.sol = new View('sol'); views.pure = new View('pure');
    var GREEN = '#2f9e6d', AMBER = '#d98a00';

    /* ═══ 1. MAKING MIXTURES ═══ */
    var MX = [
      { n: 'Sugar + water', a: 'Sugar (solid)', b: 'Water (liquid)', mode: 'dissolve', sets: [{ col: 0xfff1c8, size: 0.17, N: 70, shape: 'cube' }], het: 0, type: 'Homogeneous mixture (a solution)', look: 'Clear and the same everywhere. Sugar cannot be seen.', end: 'The sugar dissolves. The liquid is clear and the same throughout: a homogeneous mixture.' },
      { n: 'Salt + water', a: 'Salt (solid)', b: 'Water (liquid)', mode: 'dissolve', sets: [{ col: 0xe6f0ff, size: 0.15, N: 70, shape: 'cube' }], het: 0, type: 'Homogeneous mixture (a solution)', look: 'Clear and the same everywhere. Salt cannot be seen.', end: 'The salt dissolves and its particles spread through the water: a homogeneous mixture.' },
      { n: 'Blue ink + water', a: 'Ink (liquid)', b: 'Water (liquid)', mode: 'diffuse', sets: [{ col: 0x3d6bf0, size: 0.06, N: 120, shape: 'sphere' }], tint: { col: 0x2f5be0, op: 0.72, k: 1 }, het: 0, type: 'Homogeneous mixture (a solution)', look: 'The same blue colour in every part of the liquid.', end: 'The ink spreads and colours all of the water evenly: a homogeneous mixture.' },
      { n: 'Sand + water', a: 'Sand (solid)', b: 'Water (liquid)', mode: 'sink', sets: [{ col: 0xb58d55, size: 0.1, N: 150, shape: 'sphere' }], het: 1, type: 'Heterogeneous mixture', look: 'Sand settles at the bottom. Both parts can be seen.', end: 'The sand sinks to the bottom. Both components can be seen: a heterogeneous mixture.' },
      { n: 'Chalk powder + water', a: 'Chalk powder (solid)', b: 'Water (liquid)', mode: 'suspend', sets: [{ col: 0xf6f6ee, size: 0.055, N: 260, shape: 'sphere' }], tint: { col: 0xeef2f6, op: 0.84, k: 0.9 }, het: 1, type: 'Heterogeneous mixture', look: 'Cloudy at first. The powder slowly settles down.', end: 'The liquid turns milky, and the powder slowly settles. It is not the same throughout: a heterogeneous mixture.' },
      { n: 'Oil + water', a: 'Oil (liquid)', b: 'Water (liquid)', mode: 'layer', sets: [{ col: 0xf3c63f, size: 0.2, N: 44, shape: 'sphere' }], het: 1, type: 'Heterogeneous mixture', look: 'Two separate layers. Oil floats on water.', end: 'The oil does not mix. It rises and forms its own layer above the water: a heterogeneous mixture.' },
      { n: 'Iron filings + sulphur', a: 'Iron filings (solid)', b: 'Sulphur powder (solid)', mode: 'solid', dish: 1, sets: [{ col: 0x77808d, size: 0.075, N: 110, shape: 'cube' }, { col: 0xe7d233, size: 0.075, N: 110, shape: 'sphere' }], het: 1, type: 'Heterogeneous mixture', look: 'Grey grains and yellow grains can be seen side by side.', end: 'The grains are mixed, but each kind can still be seen: a heterogeneous mixture.' }
    ];
    var MV = views.mix, MS = { q: 0, S: null, P: null }, cubeG = new T.BoxGeometry(1, 1, 1);
    function buildMix(q) {
      var v = MV, c = MX[q]; lay(v, -2.5); v.group.position.y = 0; var bk, i, R, rr = rnd(31 + q * 7);
      if (!c.dish) { bk = beaker(v, 0, -2.56, 1.75, 3.5, 0x6fb3e8, 0.36, 0.6); }
      else {
        var dg = new T.Mesh(new T.CylinderGeometry(2.1, 1.85, 0.55, 48, 1, true), GL); dg.position.set(0, -2.24, 0); dg.renderOrder = 3; v.group.add(dg);
        var db = new T.Mesh(new T.CircleGeometry(1.85, 48), GL); db.rotation.x = -Math.PI / 2; db.position.set(0, -2.5, 0); v.group.add(db);
        bk = { R: 1.85, top: -2.18, bot: -2.46, lh: 0.4, liq: null };
      }
      R = bk.R;
      var tray = new T.Mesh(new T.BoxGeometry(1.5, 0.08, 1.0), std(0xaab6c8, { metalness: 0.9, roughness: 0.3 })); tray.position.set(2.5, 2.4, 0); v.group.add(tray);
      var layer = c.mode === 'layer' ? liquid(v, 0xf3c63f, 0, 0, bk.top + 0.2, 0, R * 0.965, 0.38) : null;
      var rod = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 3.6, 12), GL); rod.visible = false; v.group.add(rod);
      var sets = c.sets.map(function (s) {
        var ps = PSet(v, s.shape === 'cube' ? cubeG : sphere, s.N, std(0xffffff, { roughness: 0.35 })), P = [], k;
        for (k = 0; k < s.N; k++) { P.push({ a: rr() * 6.28, a2: rr() * 6.28, r1: rr(), r2: rr(), r3: rr(), r4: rr(), r5: rr(), r6: rr(), r7: rr(), yy: rr() }); ps.col(k, s.col); }
        ps.done(); ps.m.userData.info = 'Particles of ' + c.a.toLowerCase() + '.'; return { s: s, ps: ps, P: P };
      });
      var colHex = function (h) { return '#' + new T.Color(h).getHexString(); }, badge = null;
      v.key.innerHTML = '<div style="font-size:15px;color:#fff;margin-bottom:3px">' + c.n + '</div><div><i style="background:' + colHex(c.sets[0].col) + '"></i>A: ' + c.a + '</div><div><i style="background:' + colHex(c.sets[1] ? c.sets[1].col : 0x6fb3e8) + '"></i>B: ' + c.b + '</div><div class="mxBadge" style="margin-top:5px;font-size:13px;opacity:0;color:' + (c.het ? '#ffb347' : '#5fe3a1') + '">' + c.type + '</div>';
      badge = v.key.querySelector('.mxBadge'); v.size(4.2);
      text('mxA', c.a); text('mxB', c.b); text('mxType', c.type); text('mxLook', c.look); pressed('mx', String(q));
      return { upd: function (t, clock) {
        sets.forEach(function (S) {
          var s = S.s, N = s.N, i, ps = S.ps;
          for (i = 0; i < N; i++) {
            var P = S.P[i], u = i / N, sp = V(2.15 + P.r1 * 0.7, 2.55 + P.r2 * 0.22, (P.r3 - 0.5) * 0.7);
            var lr = Math.sqrt(P.r4) * R * 0.7, land = V(Math.cos(P.a) * lr, bk.top + 0.2, Math.sin(P.a) * lr), p = sp.lerp(land, ease((t - 0.06 - u * 0.17) / 0.12));
            var swR = Math.sqrt(P.r5) * R * 0.82, ang = P.a2 + 14 * t * (1.2 - swR / R * 0.5), y = c.dish ? bk.bot + 0.1 + P.yy * 0.22 : bk.bot + 0.12 + P.yy * (bk.lh - 0.3);
            p.lerp(V(Math.cos(ang) * swR, y, Math.sin(ang) * swR), ease((t - 0.24) / 0.08));
            var F, fr = Math.sqrt(P.r6) * R * 0.88, sz = s.size, sy = null;
            if (c.mode === 'sink' || c.mode === 'solid') F = V(Math.cos(P.a) * fr, bk.bot + sz * 0.6 + P.r7 * (c.dish ? 0.1 : 0.2), Math.sin(P.a) * fr);
            else if (c.mode === 'layer') F = V(Math.cos(P.a) * fr * 0.95, bk.top + 0.05 + P.r7 * 0.26, Math.sin(P.a) * fr * 0.95);
            else { var af = P.a2 + 14 * 0.55 * (1.2 - swR / R * 0.5) + clock * 0.12, yy = y + Math.sin(clock * 0.8 + P.a) * 0.04; if (c.mode === 'suspend') yy -= (yy - (bk.bot + 0.12)) * 0.5 * ease((t - 0.8) / 0.2); F = V(Math.cos(af) * swR, yy, Math.sin(af) * swR); }
            var w2 = ease((t - 0.5) / 0.2); p.lerp(F, w2);
            var sc = sz; if (c.mode === 'dissolve') sc = sz * (1 - 0.7 * ease((t - 0.42) / 0.25)); if (c.mode === 'layer') { sc = sz * (1 - 0.35 * ease((t - 0.85) / 0.15)); sy = sc * (1 - 0.55 * w2); }
            ps.set(i, p, sc, sy, s.shape === 'cube' ? V(P.a * 3 + t * 2, P.a2 * 2 + t * 3, 0) : null);
          }
          ps.done();
        });
        tray.rotation.z = 0.5 * ease((t - 0.03) / 0.1); var tv = 1 - ease((t - 0.3) / 0.06); tray.scale.setScalar(Math.max(0.001, tv)); tray.visible = tv > 0.01;
        var rv = ease((t - 0.25) / 0.04) * (1 - ease((t - 0.56) / 0.04)), ra = 14 * t * 1.0;
        rod.visible = rv > 0.01; rod.scale.setScalar(Math.max(0.001, rv)); rod.position.set(Math.cos(ra) * 0.5, bk.bot + 1.55, Math.sin(ra) * 0.5); rod.rotation.set(Math.sin(ra) * 0.12, 0, -Math.cos(ra) * 0.12);
        if (bk.liq && c.tint) { var k = c.tint.k * ease((t - 0.3) / 0.25); if (c.mode === 'suspend') k *= 1 - 0.15 * ease((t - 0.85) / 0.15); bk.liq.material.color.setHex(0x6fb3e8).lerp(new T.Color(c.tint.col), k); bk.liq.material.opacity = 0.36 + (c.tint.op - 0.36) * k; }
        if (layer) layer.material.opacity = 0.78 * ease((t - 0.72) / 0.2);
        if (badge) badge.style.opacity = ease((t - 0.82) / 0.1);
      } };
    }
    function loadMix() { MS.S = buildMix(MS.q); }
    $$('[data-mx]').forEach(function (b) { b.onclick = function () { MS.P.manual(); MS.q = +b.dataset.mx; loadMix(); MS.P.restart(); }; });
    MS.P = Player(MV, 'mx', { dur: function () { return 22; }, apply: function (t, dt, cl) { MS.S.upd(t, cl); MV.group.rotation.set(0.06, 0.2 * Math.sin(cl * 0.35), 0); var c = MX[MS.q];
      MV.cap(t < 0.06 ? 'Two components: ' + c.a.toLowerCase() + ' and ' + c.b.toLowerCase() + '.' : t < 0.26 ? 'Component A is added to component B.' : t < 0.55 ? 'Stir the two components together.' : t < 0.8 ? 'Wait and watch what happens to the components.' : c.end); },
      next: function () { MS.q = (MS.q + 1) % MX.length; loadMix(); MS.P.restart(); } });
    MV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a mixture and press play');
    loadMix();

    /* ═══ shared quiz helper for the lens tabs ═══ */
    function LensQuiz(o) {
      var Q = { i: 0, ans: false, wrong: false, done: 0, first: 0, auto: true, since: 0, hold: 0, shake: 0, clock: 0 };
      Q.cur = function () { return o.list[(Q.i * o.stride) % o.list.length]; };
      Q.read = function () { var s = Q.cur(); o.reads(s, Q); text(o.id + 'Score', Q.done ? Q.first + ' of ' + Q.done + ' right on the first try' : 'No sample finished yet'); text(o.id + 'Why', Q.ans ? s.why : 'Shown after you answer'); };
      Q.build = function () { Q.ans = false; Q.wrong = false; Q.since = 0; Q.hold = 0; o.build(Q.cur(), Q); $$('[data-' + o.attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); text(o.id + 'Res', o.prompt); Q.read(); };
      Q.reveal = function (byUser) { if (Q.ans) return; Q.ans = true; Q.hold = 0; Q.done++; if (byUser && !Q.wrong) Q.first++; var s = Q.cur(), b = $$('[data-' + o.attr + ']')[s.a]; if (b) b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', byUser ? (Q.wrong ? 'Correct, after a retry: ' + o.names[s.a] + '.' : 'Correct! It is ' + o.names[s.a].toLowerCase() + '.') : 'The answer: ' + o.names[s.a].toLowerCase() + '.'); Q.read(); o.after && o.after(s, Q); };
      Q.next = function () { Q.i++; Q.build(); };
      Q.man = function () { Q.auto = false; toggle($('#' + o.id + 'Auto'), false, 'Demo'); };
      $$('[data-' + o.attr + ']').forEach(function (b, k) { b.onclick = function () { Q.man(); if (Q.ans) return; if (k === Q.cur().a) Q.reveal(true); else { Q.wrong = true; Q.shake = 1; b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', 'Not ' + o.names[k].toLowerCase() + '. Look closely at the particles and try again.'); } }; });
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
    function mixSpec(list) { return list.map(function (x) { return { k: x[0], n: x[1] }; }); }

    /* ═══ 2. PARTICLE LENS ═══ */
    var MC = {
      liq: function (v, x, s) { var b = beaker(v, x, -2.5, 1.3, 2.9, s.col || 0x6fb3e8, s.op || 0.36, 0.62), bub = null; if (s.bub) { bub = PSet(v, sphere, 26, std(0xffffff, { roughness: 0.1, transparent: true, opacity: 0.6 })); bub.m.castShadow = false; } return { u: function (c) { if (bub) { var r = rnd(5), i; for (i = 0; i < 26; i++) { var a = r() * 6.28, rd = Math.sqrt(r()) * 1.0, u0 = r(), y = b.bot + 0.1 + ((u0 + c * 0.22) % 1) * (b.lh - 0.1); bub.set(i, V(x + Math.cos(a) * rd, y, Math.sin(a) * rd), 0.05 + r() * 0.04); } bub.done(); } } }; },
      air: function (v, x, s) { beaker(v, x, -2.5, 1.3, 2.9, 0x000000, 0, 0.001); var ps = PSet(v, sphere, 70, std(0xffffff, { roughness: 0.3, transparent: true, opacity: 0.75 })), cols = [0x4f7cff, 0xe5484d, 0x7fd6c8], i, r = rnd(9), P = []; for (i = 0; i < 70; i++) { ps.col(i, i < 50 ? cols[0] : i < 66 ? cols[1] : cols[2]); P.push([r() * 6.28, r() * 6.28, r(), r()]); } ps.done(); return { u: function (c) { P.forEach(function (q, k) { ps.set(k, V(x + Math.sin(c * 0.6 + q[0] * 3) * 0.95 * q[2], -2.3 + 0.2 + (0.5 + 0.5 * Math.sin(c * 0.5 + q[1])) * 2.3, Math.cos(c * 0.7 + q[1] * 2) * 0.95 * q[3]), 0.07); }); ps.done(); } }; },
      alloy: function (v, x, s) { var m = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 0.34, 56), std(0xd9ac3f, { metalness: 1, roughness: 0.28, envMapIntensity: 1.6 })); m.rotation.x = Math.PI / 2; m.position.set(x, -0.6, 0); m.castShadow = true; m.userData.info = 'A piece of brass, an alloy of copper and zinc.'; v.group.add(m); return { u: function (c) { m.rotation.set(Math.PI / 2, 0, c * 0.6); m.rotation.y = Math.sin(c * 0.5) * 0.5; } }; },
      mud: function (v, x, s) { var b = beaker(v, x, -2.5, 1.3, 2.9, 0x7c5a2e, 0.8, 0.62); liquid(v, 0x4f3820, 1, x, b.bot + 0.14, 0, 1.25, 0.28); return { u: function () { } }; },
      layers: function (v, x, s) { var b = beaker(v, x, -2.5, 1.3, 2.9, 0x6fb3e8, 0.38, 0.4); liquid(v, 0xf3c63f, 0.78, x, b.top + 0.32, 0, 1.25, 0.62); return { u: function () { } }; },
      milky: function (v, x, s) { var b = beaker(v, x, -2.5, 1.3, 2.9, 0xeef2f6, 0.88, 0.62); liquid(v, 0xdfe3e0, 1, x, b.bot + 0.07, 0, 1.25, 0.14); return { u: function () { } }; },
      dish: function (v, x, s) { var dg = new T.Mesh(new T.CylinderGeometry(1.7, 1.5, 0.5, 40, 1, true), GL); dg.position.set(x, -2.3, 0); v.group.add(dg); var db = new T.Mesh(new T.CircleGeometry(1.5, 40), GL); db.rotation.x = -Math.PI / 2; db.position.set(x, -2.54, 0); v.group.add(db); var ps = PSet(v, sphere, 150, std(0xffffff, { roughness: 0.5 })), r = rnd(4), i; for (i = 0; i < 150; i++) { var a = r() * 6.28, rd = Math.sqrt(r()) * 1.35, zone = Math.sin(a * 2 + rd * 3) > 0.1; ps.col(i, zone ? 0xb58d55 : 0x8b95a5); ps.set(i, V(x + Math.cos(a) * rd, -2.58 + r() * 0.12, Math.sin(a) * rd), 0.085); } ps.done(); return { u: function () { } }; }
    };
    var S2 = [
      { n: 'Salt solution', m: 'liq', mo: {}, comp: 'Salt and water', look: 'Clear liquid. No salt can be seen.', spec: [['H2O', 40], ['NaCl', 10]], arr: 'mix', a: 0, why: 'The salt particles are spread evenly through the water, so every part has the same composition. It is a homogeneous mixture.' },
      { n: 'Soda water', m: 'liq', mo: { bub: 1 }, comp: 'Carbon dioxide and water', look: 'Clear liquid with a few bubbles.', spec: [['H2O', 40], ['CO2', 10]], arr: 'mix', a: 0, why: 'The dissolved carbon dioxide is spread evenly in the water, so it is a homogeneous mixture.' },
      { n: 'Air', m: 'air', mo: {}, comp: 'Nitrogen, oxygen, argon and other gases', look: 'A colourless gas. The gases are mixed evenly.', spec: [['N2', 26], ['O2', 8], ['Ar', 2]], arr: 'mix', a: 0, why: 'The gases are completely mixed and have the same composition throughout, so air is a homogeneous mixture.' },
      { n: 'Brass', m: 'alloy', mo: {}, comp: 'Copper and zinc', look: 'A shiny yellow metal that looks the same everywhere.', spec: [['Cu', 30], ['Zn', 14]], arr: 'mix', a: 0, why: 'The copper and zinc atoms are mixed evenly in the solid, so brass is a homogeneous mixture, called an alloy.' },
      { n: 'Muddy water', m: 'mud', mo: {}, comp: 'Soil particles and water', look: 'Brown liquid with mud settling at the bottom.', spec: [['H2O', 40], ['grain', 8]], arr: 'clump', a: 1, why: 'The soil particles are gathered in clumps and are not spread evenly. The composition changes from place to place, so it is heterogeneous.' },
      { n: 'Oil and water', m: 'layers', mo: {}, comp: 'Oil and water', look: 'Two layers that do not mix.', spec: [['H2O', 34], ['oil', 22]], arr: 'layers', a: 1, why: 'The oil and the water form separate layers. Each layer has a different composition, so it is heterogeneous.' },
      { n: 'Chalk powder and water', m: 'milky', mo: {}, comp: 'Chalk powder and water', look: 'Milky liquid with powder settling.', spec: [['H2O', 40], ['chalk', 9]], arr: 'clump', a: 1, why: 'The chalk particles stay in clumps and settle. The mixture is not the same in every part, so it is heterogeneous.' },
      { n: 'Sand and iron filings', m: 'dish', mo: {}, comp: 'Sand and iron filings', look: 'Brown and grey grains lying in patches.', spec: [['grain', 20], ['Fe', 20]], arr: 'patch', a: 1, why: 'The two kinds of grains lie in separate patches. Different parts have different composition, so it is heterogeneous.' }
    ];
    var LV = views.lens, LL = { lens: null, mac: null }, NM2 = ['Homogeneous', 'Heterogeneous'];
    var Q2 = LensQuiz({ id: 'ls', attr: 'hc', list: S2, stride: 3, names: NM2, prompt: 'Look at the particles, then choose the type of mixture.',
      reads: function (s, Q) { text('lsName', s.n); text('lsComp', s.comp); text('lsLook', s.look); text('lsType', Q.ans ? NM2[s.a] + ' mixture' : 'Choose below'); },
      build: function (s, Q) { var v = LV; lay(v, -2.42); LL.mac = MC[s.m](v, -2.9, s.mo); v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + s.n + '</div><div>' + s.comp + '</div>'; LL.lens = Lens(v, 2.0, 0.7, 1.0); LL.lens.set(mixSpec(s.spec), s.arr, 3 + Q.i * 5); v.size(4.9); } });
    LV.tick = function (dt) { Q2.step(dt, LV); LL.lens.update(Q2.clock, clamp(Q2.since / 1.3, 0, 1)); LL.mac.u(Q2.clock); LV.group.rotation.set(0.06, 0.2 * Math.sin(Q2.clock * 0.35), 0);
      LV.cap(Q2.ans ? Q2.cur().why : 'Is the mixture the same throughout, or does it have parts that are different from each other'.replace('Is ', 'Check: is ') + '. Magnify the particles.'); };
    LV.setIntro('Drag to rotate · scroll or pinch to zoom · the lens shows the particles of the sample');
    Q2.build();

    /* ═══ 3. SOLUTE AND SOLVENT ═══ */
    var SO = [
      { n: 'Sugar in water', solute: 'Sugar', solvent: 'Water', sk: 'sugar', vk: 'H2O', look: 'Clear and uniform' },
      { n: 'Salt in water', solute: 'Salt', solvent: 'Water', sk: 'NaCl', vk: 'H2O', look: 'Clear and uniform' },
      { n: 'Soda water', solute: 'Carbon dioxide (gas)', solvent: 'Water', sk: 'CO2', vk: 'H2O', look: 'Clear, with a few bubbles' },
      { n: 'Brass (an alloy)', solute: 'Zinc', solvent: 'Copper', sk: 'Zn', vk: 'Cu', look: 'Shiny yellow metal, uniform' }
    ], SV = views.sol, SL = { q: 0, L: null, k: 12, auto: true, clock: 0, since: 0, hl: 0, tm: 0 };
    function buildSol() {
      var v = SV, c = SO[SL.q]; lay(v, -2.75); SL.L = Lens(v, -0.3, 0.8, 1.15); SL.L.set([{ k: c.vk, n: 40 }, { k: c.sk, n: 30 }], 'mix', 11 + SL.q * 3); SL.L.st.limit[1] = SL.k; SL.L.setDim(SL.hl === 1 ? 1 : SL.hl === 2 ? 0 : -1);
      v.size(4.5); SL.since = 0;
      var colOf = function (k) { return '#' + new T.Color(ATOM[molDef(k)[0][0]].c).getHexString(); };
      v.key.innerHTML = '<div style="font-size:15px;color:#fff;margin-bottom:3px">' + c.n + '</div><div><i style="background:' + colOf(c.sk) + '"></i>Solute: ' + c.solute + '</div><div><i style="background:' + colOf(c.vk) + '"></i>Solvent: ' + c.solvent + '</div>';
      text('soSolute', c.solute); text('soSolvent', c.solvent); text('soLook', c.look); pressed('so', String(SL.q)); soRead();
    }
    function soRead() { var k = Math.round(SL.k), pct = k / (40 + k) * 100; text('soAmtR', k + ' solute particles with 40 solvent particles'); text('soPct', pct.toFixed(0) + ' percent of the particles are solute'); $('#soAmt').value = k; $('#soAmtOut').textContent = String(k); }
    $$('[data-so]').forEach(function (b) { b.onclick = function () { SL.q = +b.dataset.so; buildSol(); }; });
    $$('[data-sh]').forEach(function (b) { b.onclick = function () { SL.hl = +b.dataset.sh; pressed('sh', String(SL.hl)); SL.L.setDim(SL.hl === 1 ? 1 : SL.hl === 2 ? 0 : -1); }; });
    $('#soAmt').oninput = function () { SL.auto = false; toggle($('#soAuto'), false, 'Autoplay'); SL.k = +this.value; SL.L.st.limit[1] = SL.k; soRead(); };
    $('#soAuto').onclick = function () { SL.auto = !SL.auto; toggle(this, SL.auto, 'Autoplay'); SL.tm = 0; };
    SV.tick = function (dt) {
      SL.clock += dt; SL.since += dt;
      if (SL.auto) { SL.tm += dt; SL.k = 15 + 15 * Math.sin(SL.tm * 0.45 - 1.4); SL.L.st.limit[1] = SL.k; soRead(); SV.prog((Math.sin(SL.tm * 0.45 - 1.4) + 1) / 2); } else SV.prog(0);
      SL.L.update(SL.clock, clamp(SL.since / 1.3, 0, 1)); SV.group.rotation.set(0.06, 0.25 * Math.sin(SL.clock * 0.35), 0);
      SV.cap('A solution has a solvent, which is present in the larger amount, and a solute, which dissolves in it. The amount of solute can change without changing the kind of mixture.');
    };
    SV.setIntro('Drag to rotate · scroll or pinch to zoom · change the amount of solute');
    $('#soAmt').value = SL.k; buildSol();

    /* ═══ 4. PURE OR MIXTURE ═══ */
    var P4 = [
      { n: 'Distilled water', spec: [['H2O', 50]], arr: 'mix', a: 0, why: 'Only one kind of particle is present: water molecules. A pure substance (a compound).' },
      { n: 'Gold', spec: [['Au', 50]], arr: 'mix', a: 0, why: 'Only gold atoms are present. A pure substance (an element).' },
      { n: 'Table salt (sodium chloride)', spec: [['NaCl', 50]], arr: 'mix', a: 0, why: 'Only sodium chloride particles are present. A pure substance (a compound).' },
      { n: 'Oxygen gas', spec: [['O2', 40]], arr: 'mix', a: 0, why: 'Only oxygen molecules are present. A pure substance (an element).' },
      { n: 'Carbon dioxide', spec: [['CO2', 36]], arr: 'mix', a: 0, why: 'Only carbon dioxide molecules are present. A pure substance (a compound).' },
      { n: 'Iron', spec: [['Fe', 50]], arr: 'mix', a: 0, why: 'Only iron atoms are present. A pure substance (an element).' },
      { n: 'Sea water', spec: [['H2O', 40], ['NaCl', 10]], arr: 'mix', a: 1, why: 'Water and dissolved salts are present together. Two or more substances are mixed: a mixture.' },
      { n: 'Air', spec: [['N2', 26], ['O2', 8], ['Ar', 2]], arr: 'mix', a: 1, why: 'Nitrogen, oxygen and argon are mixed. Several kinds of particles are present: a mixture.' },
      { n: 'Brass', spec: [['Cu', 30], ['Zn', 14]], arr: 'mix', a: 1, why: 'Copper and zinc atoms are mixed in one solid. An alloy is a mixture.' },
      { n: 'Soda water', spec: [['H2O', 38], ['CO2', 10]], arr: 'mix', a: 1, why: 'Carbon dioxide is dissolved in water. Two substances are mixed: a mixture.' },
      { n: 'Iron and sulphur powder', spec: [['Fe', 24], ['S', 24]], arr: 'patch', a: 1, why: 'Grains of iron and of sulphur lie together. Two substances are mixed: a mixture.' },
      { n: 'Muddy water', spec: [['H2O', 40], ['grain', 8]], arr: 'clump', a: 1, why: 'Soil particles and water are present together. Two substances are mixed: a mixture.' }
    ], PV = views.pure, PL = { lens: null };
    var NM4 = ['Pure substance', 'Mixture'];
    var Q4 = LensQuiz({ id: 'pu', attr: 'pm', list: P4, stride: 5, names: NM4, prompt: 'Count the kinds of particles, then choose pure substance or mixture.',
      reads: function (s, Q) { text('puName', s.n); },
      build: function (s, Q) { var v = PV; lay(v, -2.75); PL.lens = Lens(v, -0.3, 0.8, 1.15); PL.lens.set(mixSpec(s.spec), s.arr, 5 + Q.i * 3); v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + s.n + '</div>'; v.size(4.5); } });
    PV.tick = function (dt) { Q4.step(dt, PV); PL.lens.update(Q4.clock, clamp(Q4.since / 1.3, 0, 1)); PV.group.rotation.set(0.06, 0.25 * Math.sin(Q4.clock * 0.35), 0); PV.cap(Q4.ans ? Q4.cur().why : 'How many kinds of particles can you find in the lens'.replace('How', 'Check how') + '.'); };
    PV.setIntro('Drag to rotate · scroll or pinch to zoom · decide from the particles');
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
