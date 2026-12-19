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

  var views = {}, active = 'mol';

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
      var s = new T.Scene(), g = new T.SphereGeometry(20, 24, 16), p = g.attributes.position, col = [], a = new T.Color(0x7d8ea6), b = new T.Color(0xf2f7ff), c = new T.Color();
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
      scene.add(new T.HemisphereLight(0xffffff, 0x8092aa, 0.35));
      var sun = new T.DirectionalLight(0xffffff, 0.9); sun.position.set(4, 8, 6); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
      scene.add(sun); sun.shadow.bias = -0.0005;
      try { var pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(envScene(), 0.02).texture; pm.dispose(); } catch (e) { console.warn(e); }
      this.setFloor = function (y) { floor.position.y = y; grid.position.y = y - 0.01; };
      var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.14 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -3; floor.receiveShadow = true; scene.add(floor);
      var grid = new T.GridHelper(14, 14, 0xc3cfdf, 0xdbe3ee); grid.position.y = -3.01; scene.add(grid);

      var ctl = new T.OrbitControls(cam, canvas);
      ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 4; ctl.maxDistance = 30;
      ctl.screenSpacePanning = true; ctl.autoRotate = false; ctl.autoRotateSpeed = 0.8;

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
      button('Labels', 'Atom labels', function () { return (labels = !labels); }, true);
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

    var ZZ = V(0, 0, 1), YY = V(0, 1, 0), TCOS = -1 / 3, TSIN = Math.sqrt(8) / 3, BRAD = 0.11;
    var bMat = std(0xa4b0c0, { roughness: 0.4, metalness: 0.5, envMapIntensity: 1.2 });
    function tetra(a, N, phi0) {
      var u = N.clone().addScaledVector(a, -N.dot(a)); if (u.lengthSq() < 0.01) u = V(1, 0, 0).addScaledVector(a, -a.x);
      u.normalize(); var w = a.clone().cross(u), out = [], k;
      for (k = 0; k < 3; k++) { var ph = phi0 + k * 2.0944; out.push(a.clone().multiplyScalar(TCOS).addScaledVector(u, Math.cos(ph) * TSIN).addScaledVector(w, Math.sin(ph) * TSIN)); }
      return out;
    }
    function setBond(m, p, q, w, o, k) {
      var d = q.clone().sub(p), len = d.length(); m.visible = w > 0.04 && len > 0.01; if (!m.visible) return;
      m.position.copy(p).add(q).multiplyScalar(0.5); if (o) m.position.add(o); m.quaternion.setFromUnitVectors(YY, d.multiplyScalar(1 / len)); m.scale.set(BRAD * (k || 1) * w, len, BRAD * (k || 1) * w);
    }
    var SB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
    function sb(n) { return String(n).split('').map(function (c) { return SB[c] || c; }).join(''); }
    function rot(a, ang) { var c = Math.cos(ang), s = Math.sin(ang); return V(a.x * c - a.y * s, a.x * s + a.y * c, 0); }
    var EL = {
      C: { r: 0.46, c: 0x2d3643, n: 'Carbon atom: it forms four bonds.' },
      H: { r: 0.3, c: 0x7fa6e0, n: 'Hydrogen atom: it forms one bond.' },
      O: { r: 0.44, c: 0xd93a3a, n: 'Oxygen atom: it forms two bonds.' },
      Cl: { r: 0.6, c: 0x3bb273, n: 'Chlorine atom: it forms one bond.' },
      Br: { r: 0.68, c: 0x9a3b26, n: 'Bromine atom: it forms one bond.' },
      S: { r: 0.58, c: 0xe3c32a, n: 'Sulphur atom: the centre of the sulphate group.' },
      Na: { r: 0.62, c: 0x9b6bd1, n: 'Sodium atom: a reactive metal.' }
    };
    function blen(a, b, o) { var s = [a, b].sort().join('-'); if (s === 'C-C') return o === 3 ? 1.22 : o === 2 ? 1.36 : 1.5; if (s === 'C-H') return 1.05; if (s === 'C-O') return o === 2 ? 1.24 : 1.38; if (s === 'H-O') return 0.98; if (s === 'C-Cl') return 1.8; if (s === 'Br-C') return 1.95; if (s === 'Na-O') return 1.95; if (s === 'O-S') return 1.5; if (s === 'C-S') return 1.8; if (s === 'H-H') return 0.9; if (s === 'Cl-Cl') return 2.0; if (s === 'Br-Br') return 2.3; if (s === 'Cl-H') return 1.3; if (s === 'O-O') return 1.25; return 1.4; }
    function Nd(e, o, k, opt) { var n = { e: e, o: o, k: k || [] }; if (opt) for (var q in opt) n[q] = opt[q]; return n; }
    /* Build the 3D coordinates of a molecule from a small tree. withG = false leaves out the functional-group atoms. */
    function gtree(root, withG) {
      var atoms = [], bonds = [];
      function walk(node, id, pos, a, side, po, planarPar, par) {
        var kids = []; (node.k || []).forEach(function (c, i) { if (withG || !c.grp) kids.push({ n: c, i: i }); });
        var e = node.e, used = po; kids.forEach(function (c) { used += c.n.o; });
        atoms.push({ id: id, e: e, p: pos.clone(), hl: !!node.hl, g: !!node.grp, par: par });
        var slots = [], pri = [], planar = false, nH = 0, i;
        if (e === 'C' || e === 'S') {
          nH = e === 'S' ? 0 : 4 - used; var dbl = e !== 'S' && (po === 2 || kids.some(function (c) { return c.n.o === 2; })), trp = po === 3 || kids.some(function (c) { return c.n.o === 3; });
          if (trp) { if (po === 0) { slots = [a.clone(), a.clone().negate()]; pri = [1, 0]; } else { slots = [a.clone().negate()]; pri = [0]; } }
          else if (!dbl) { var N = side > 0 ? ZZ : ZZ.clone().negate(), t = tetra(a, N, Math.PI / 2); if (po === 0) { slots = [a.clone()].concat(t); pri = [1, 2, 3, 0]; } else { slots = t; pri = [0, 1, 2]; } }
          else { planar = true; if (po === 0) { slots = [a.clone(), rot(a, -2.0944 * side), rot(a, 2.0944 * side)]; pri = [1, 2, 0]; } else { slots = [rot(a, -2.0944 * side), rot(a, 2.0944 * side)]; pri = [0, 1]; } }
        } else if (e === 'O' && po === 1) {
          nH = 2 - used;
          if (planarPar) slots = [rot(a, -1.83 * side)];
          else { var pp = rot(a, -1.5708 * side).multiplyScalar(0.4).addScaledVector(ZZ, 0.9 * side); pp.addScaledVector(a, -pp.dot(a)).normalize(); slots = [a.clone().multiplyScalar(-0.26).addScaledVector(pp, 0.966)]; }
          pri = [0];
        }
        var taken = {};
        kids.forEach(function (c, ki) {
          var si = pri[ki], d = slots[si].clone().normalize(); taken[si] = 1;
          var cid = id + '.' + c.i, cp = pos.clone().addScaledVector(d, blen(e, c.n.e, c.n.o));
          bonds.push({ a: id, b: cid, o: c.n.o });
          walk(c.n, cid, cp, d.clone().negate(), -side, c.n.o, planar, id);
        });
        var hc = 0;
        for (i = 0; i < slots.length && hc < nH; i++) {
          if (taken[i]) continue; hc++;
          var hid = id + 'h' + i, hp = pos.clone().addScaledVector(slots[i].clone().normalize(), blen(e, 'H', 1));
          atoms.push({ id: hid, e: 'H', p: hp, hl: !!node.hH, g: false, par: id }); bonds.push({ a: id, b: hid, o: 1 });
        }
      }
      var a0 = root.e === 'C' && !(root.k || []).some(function (c) { return c.o >= 2; }) ? V(-0.817, 0.577, 0) : V(-1, 0, 0);
      walk(root, 'c0', V(0, 0, 0), a0, 1, 0, false, null);
      return { atoms: atoms, bonds: bonds };
    }
    function formulaOf(B) {
      var c = { C: 0, H: 0, O: 0, Cl: 0 }; B.atoms.forEach(function (a) { c[a.e]++; });
      var s = 'C' + (c.C > 1 ? sb(c.C) : '') + 'H' + (c.H > 1 ? sb(c.H) : '') + (c.O ? 'O' + (c.O > 1 ? sb(c.O) : '') : '') + (c.Cl ? 'Cl' + (c.Cl > 1 ? sb(c.Cl) : '') : '');
      var m = 12 * c.C + c.H + 16 * c.O + 35.5 * c.Cl; return { f: s, m: (m % 1 ? m.toFixed(1) : String(m)) + ' u' };
    }
    function GMol(v, A, B, opt) {
      opt = opt || {}; var s = opt.s || 1, off = opt.off || V(0, 0, 0), tag = opt.tag, idsB = {}, idsA = {}, list = [], seen = {}, at = {}, bl = [], bk = {}, N, cen = V(0, 0, 0), cn = 0;
      if (A) A.atoms.forEach(function (a) { idsB[a.id] = a; }); B.atoms.forEach(function (a) { idsA[a.id] = a; });
      (A ? A.atoms : []).concat(B.atoms).forEach(function (a) { if (!seen[a.id]) { seen[a.id] = 1; list.push(a.id); } }); N = list.length;
      B.atoms.forEach(function (a) { if (a.e !== 'H') { cen.add(a.p); cn++; } }); cen.multiplyScalar(1 / cn);
      list.forEach(function (id, idx) {
        var a = idsA[id] || idsB[id], el = EL[a.e], m = new T.Mesh(sphere, std(el.c, { roughness: 0.32, metalness: a.e === 'C' ? 0.25 : 0.08, envMapIntensity: 1.2 }));
        m.castShadow = true; m.userData.info = el.n; if (tag !== undefined) m.userData.model = tag; v.group.add(m);
        var hs = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0xffb52e, transparent: true, opacity: 0, depthWrite: false })); hs.visible = false; v.group.add(hs);
        at[id] = { e: a.e, m: m, h: hs, b: idsB[id], a: idsA[id], idx: idx, par: a.par, p: V(0, 0, 0), f: 0, pos: V(0, 0, 0) };
      });
      function addB(b, k) { var key = b.a + '|' + b.b; if (bk[key]) { bk[key][k] = b.o; return; } var r = { a: b.a, b: b.b, o: b.o }; r[k] = b.o; r.r1 = new T.Mesh(rod, bMat); r.r2 = new T.Mesh(rod, bMat); r.r3 = new T.Mesh(rod, bMat); r.r3.userData.info = 'Triple bond: three shared pairs of electrons.'; r.r1.castShadow = true; r.r1.userData.info = 'Covalent bond: a pair of electrons shared between two atoms.'; r.r2.userData.info = 'Double bond: two shared pairs of electrons.'; if (tag !== undefined) r.r1.userData.model = r.r2.userData.model = r.r3.userData.model = tag; v.group.add(r.r1); v.group.add(r.r2); v.group.add(r.r3); bk[key] = r; bl.push(r); }
      if (A) A.bonds.forEach(function (b) { addB(b, 'ob'); }); B.bonds.forEach(function (b) { addB(b, 'oa'); });
      var mn = V(1e9, 1e9, 1e9), mx = V(-1e9, -1e9, -1e9); B.atoms.forEach(function (a) { var p = a.p.clone().sub(cen).multiplyScalar(s); mn.min(p); mx.max(p); });
      var hlc = V(0, 0, 0), hn = 0; B.atoms.forEach(function (a) { if (a.hl) { hlc.add(a.p); hn++; } }); if (hn) hlc.multiplyScalar(1 / hn); hlc.sub(cen).multiplyScalar(s).add(off);
      return {
        at: at, ext: { w: mx.x - mn.x, h: mx.y - mn.y, top: mx.y + off.y, bot: mn.y + off.y, left: mn.x + off.x, right: mx.x + off.x }, hlc: hlc, hasHl: hn > 0,
        update: function (o) {
          var g = o.g == null ? 1 : o.g, em = ease(o.m == null ? 1 : o.m), hl = o.hl || 0, lh = o.lh || 0, ck = o.clock || 0, stat = !A, pulse = Math.sin(ck * 4);
          list.forEach(function (id) {
            var q = at[id], pb = q.b ? q.b.p : null, pa = q.a ? q.a.p : null, gr = ease(clamp(g * (N + 4) - q.idx, 0, 1)), f;
            if (stat) { q.p.copy(pa); f = gr; }
            else if (pb && pa) { q.p.copy(pb).lerp(pa, em); f = gr; }
            else { var src = pb || pa, pm = (q.b ? idsB : idsA)[q.par], par = at[q.par], dir = src.clone().sub(pm.p), len = dir.length(); dir.multiplyScalar(1 / len);
              if (pb) { q.p.copy(par.p).addScaledVector(dir, len + em * 1.0); f = gr * (1 - em); } else { q.p.copy(par.p).addScaledVector(dir, len + (1 - em) * 1.0); f = em; } }
            q.f = f; q.pos.copy(q.p).sub(cen).multiplyScalar(s).add(off);
            var r = EL[q.e].r * s, hv = q.a && q.a.hl ? hl : 0, lv = (q.b && !q.a) ? lh : 0, mat = q.m.material;
            mat.emissive.setHex(0xf0a030); mat.emissiveIntensity = Math.min(1, hv * 0.55 + lv * (0.5 + 0.2 * pulse));
            q.m.position.copy(q.pos); q.m.scale.setScalar(Math.max(0.001, r * f * (1 + 0.07 * hv * pulse + 0.18 * lv))); q.m.visible = f > 0.02;
            q.h.position.copy(q.pos); q.h.scale.setScalar(Math.max(0.001, r * f * 1.7)); q.h.material.opacity = 0.3 * hv * (0.85 + 0.15 * pulse); q.h.visible = q.h.material.opacity > 0.01 && f > 0.02;
          });
          bl.forEach(function (b) {
            var a = at[b.a], c = at[b.b], w = clamp((Math.min(a.f, c.f) - 0.3) / 0.7, 0, 1), od = b.oa || b.ob, ax = c.pos.clone().sub(a.pos), pr = ax.clone().cross(ZZ); if (pr.lengthSq() < 1e-6) pr.set(0, 0, 1); pr.normalize().multiplyScalar(0.13 * s);
            if (od === 3) { setBond(b.r1, a.pos, c.pos, w * 0.8, null, s); setBond(b.r2, a.pos, c.pos, w * 0.8, pr.clone().multiplyScalar(1.5), s); setBond(b.r3, a.pos, c.pos, w * 0.8, pr.clone().multiplyScalar(-1.5), s); }
            else { setBond(b.r1, a.pos, c.pos, w * 0.8, od === 2 ? pr : null, s); if (od === 2) setBond(b.r2, a.pos, c.pos, w * 0.8, pr.clone().negate(), s); else b.r2.visible = false; b.r3.visible = false; }
          });
        }
      };
    }
    function capF(n) { return n.charAt(0).toUpperCase() + n.slice(1); }
    function compTree(n, g) {
      var c = [], i; for (i = 0; i < n; i++) c.push(Nd('C', i ? 1 : 0, [])); for (i = 0; i < n - 1; i++) c[i].k.push(c[i + 1]);
      var L = c[n - 1];
      if (g === 'alcohol') L.k.push(Nd('O', 1, [], { grp: 1, hl: 1, hH: 1 }));
      else if (g === 'halo') L.k.push(Nd('Cl', 1, [], { grp: 1, hl: 1 }));
      else if (g === 'aldehyde') { L.hl = 1; L.hH = 1; L.k.push(Nd('O', 2, [], { grp: 1, hl: 1 })); }
      else if (g === 'acid') { L.hl = 1; L.k.push(Nd('O', 2, [], { grp: 1, hl: 1 }), Nd('O', 1, [], { grp: 1, hl: 1, hH: 1 })); }
      else if (g === 'ketone') { c[1].hl = 1; c[1].k.push(Nd('O', 2, [], { grp: 1, hl: 1 })); }
      return c[0];
    }
    var STEM = ['meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'];
    function cName(n, g) { var s = STEM[n - 1]; return capF(g === 'alcohol' ? s + 'anol' : g === 'halo' ? 'chloro' + s + 'ane' : g === 'aldehyde' ? s + 'anal' : g === 'acid' ? s + 'anoic acid' : g === 'ketone' ? s + 'anone' : s + 'ane'); }
    function cCond(n, g) {
      var alk = n === 1 ? 'CH₃' : 'C' + sb(n) + 'H' + sb(2 * n + 1), pre = n === 2 ? 'CH₃' : 'C' + sb(n - 1) + 'H' + sb(2 * n - 1);
      if (g === 'alcohol') return alk + 'OH'; if (g === 'halo') return alk + 'Cl';
      if (g === 'aldehyde') return n === 1 ? 'HCHO' : pre + 'CHO'; if (g === 'acid') return n === 1 ? 'HCOOH' : pre + 'COOH';
      if (g === 'ketone') return n === 3 ? 'CH₃COCH₃' : 'CH₃COC₂H₅'; return n === 1 ? 'CH₄' : 'C' + sb(n) + 'H' + sb(2 * n + 2);
    }
    var GINFO = { alcohol: ['Alcohol', '–OH', 'Hydroxyl group'], halo: ['Haloalkane', '–Cl', 'Halogen group'], aldehyde: ['Aldehyde', '–CHO', 'Aldehyde group'], ketone: ['Ketone', '>C=O', 'Ketone group'], acid: ['Carboxylic acid', '–COOH', 'Carboxyl group'], none: ['Alkane', 'none', 'No functional group'] };
    function gPlates(v, G, g, dy) { var s = plate(GINFO[g][1], 3.4, '#b35c00'), n = plate(GINFO[g][2], 4.0, '#b35c00'); s.position.set(0, G.ext.bot - 0.7, 0.3); n.position.set(0, G.ext.bot - 1.25, 0.3); s.userData.label = n.userData.label = true; [s, n].forEach(function (p) { p.material.opacity = 0; v.group.add(p); }); return [s, n]; }
    function setOp(arr, o) { arr.forEach(function (p) { p.material.opacity = o; }); }
    function nmPlate(txt, y, col) { var p = plate(txt, 4.2, col); p.position.set(0, y, 0); p.userData.label = true; return p; }
    function chainTree(n, bond, hlLast, hlBond) {
      var c = [], i; for (i = 0; i < n; i++) c.push(Nd('C', i ? 1 : 0, [])); for (i = 0; i < n - 1; i++) c[i].k.push(c[i + 1]);
      if (bond === 'ene') c[1].o = 2; if (bond === 'yne') c[1].o = 3;
      if (hlLast) { c[n - 1].hl = 1; c[n - 1].hH = 1; } if (hlBond) { c[0].hl = 1; c[1].hl = 1; }
      return c[0];
    }
    function wplate(t, w, fg) {
      var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96; var g = cv.getContext('2d');
      var fs = 54; g.font = '800 54px system-ui'; while (g.measureText(t).width > 960 && fs > 20) { fs -= 2; g.font = '800 ' + fs + 'px system-ui'; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText(t, 512, 50); g.fillStyle = fg || '#002147'; g.fillText(t, 512, 50);
      var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false })); sp.scale.set(w, w * 96 / 1024, 1); sp.userData.label = true; return sp;
    }
    function fitSz(ex, minS) { return clamp(Math.max(ex.w * 0.45 + 1.1, ex.h * 0.5 + 3.0), minS || 4.2, 9); }
    function aOrAn(w) { return /^[aeiou]/i.test(w) ? 'an ' : 'a '; }

    var GL = new T.MeshPhysicalMaterial({ color: 0x86b6e0, roughness: 0.03, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
    function tubePts(R, top) { var p = [], n = 10, i; for (i = 0; i <= n; i++) { var q = i / n * Math.PI / 2; p.push([R * Math.sin(q), R - R * Math.cos(q)]); } p.push([R, top]); p.push([R + 0.05, top + 0.04]); return p; }
    function diat(e1, e2, o) { var L = blen(e1, e2, o); return { atoms: [{ id: 'a', e: e1, p: V(-L / 2, 0, 0) }, { id: 'b', e: e2, p: V(L / 2, 0, 0) }], bonds: [{ a: 'a', b: 'b', o: o }] }; }
    function Br2t() { return gtree(Nd('C', 0, [Nd('C', 1, [Nd('Br', 1, [])]), Nd('Br', 1, [])]), true); }
    var MOLS = {
      CH4: ['CH₄', function () { return gtree(chainTree(1, 'ane'), true); }], C2H6: ['C₂H₆', function () { return gtree(chainTree(2, 'ane'), true); }], C3H8: ['C₃H₈', function () { return gtree(chainTree(3, 'ane'), true); }],
      C2H4: ['C₂H₄', function () { return gtree(chainTree(2, 'ene'), true); }], C3H6: ['C₃H₆', function () { return gtree(chainTree(3, 'ene'), true); }],
      C2H5OH: ['C₂H₅OH', function () { return gtree(compTree(2, 'alcohol'), true); }], CH3COOH: ['CH₃COOH', function () { return gtree(compTree(2, 'acid'), true); }],
      CH3Cl: ['CH₃Cl', function () { return gtree(compTree(1, 'halo'), true); }], C2H5Cl: ['C₂H₅Cl', function () { return gtree(compTree(2, 'halo'), true); }],
      CH2Cl2: ['CH₂Cl₂', function () { return gtree(Nd('C', 0, [Nd('Cl', 1, []), Nd('Cl', 1, [])]), true); }], C2H4Br2: ['C₂H₄Br₂', Br2t],
      O2: ['O₂', function () { return diat('O', 'O', 2); }], H2: ['H₂', function () { return diat('H', 'H', 1); }], Br2: ['Br₂', function () { return diat('Br', 'Br', 1); }], Cl2: ['Cl₂', function () { return diat('Cl', 'Cl', 1); }], HCl: ['HCl', function () { return diat('H', 'Cl', 1); }],
      CO2: ['CO₂', function () { return { atoms: [{ id: 'c', e: 'C', p: V(0, 0, 0) }, { id: 'a', e: 'O', p: V(-1.24, 0, 0) }, { id: 'b', e: 'O', p: V(1.24, 0, 0) }], bonds: [{ a: 'c', b: 'a', o: 2 }, { a: 'c', b: 'b', o: 2 }] }; }],
      H2O: ['H₂O', function () { return { atoms: [{ id: 'o', e: 'O', p: V(0, 0.3, 0) }, { id: 'a', e: 'H', p: V(-0.8, -0.3, 0) }, { id: 'b', e: 'H', p: V(0.8, -0.3, 0) }], bonds: [{ a: 'o', b: 'a', o: 1 }, { a: 'o', b: 'b', o: 1 }] }; }],
      O: ['[O]', function () { return { atoms: [{ id: 'o', e: 'O', p: V(0, 0, 0) }], bonds: [] }; }]
    };
    function beaker(v, x, yb, R, h, c0, c1, op0, op1) {
      var gl = lathe(v, tubePts(R, h), GL, x, yb, 0, 32); gl.renderOrder = 3; var lh = h * 0.62, liq = liquid(v, c0, op0, x, yb + 0.05 + lh / 2, 0, R * 0.96, lh); liq.renderOrder = 2;
      var A = new T.Color(c0), B = new T.Color(c1);
      return { set: function (k) { liq.material.color.copy(A).lerp(B, k); liq.material.opacity = op0 + (op1 - op0) * k; } };
    }
    function RXscene(v, sp) {
      var rowsOf = function (keys, S) { var os = keys.map(function (k) { var m = MOLS[k][1](), c = V(0, 0, 0), mn = 1e9, mx = -1e9; m.atoms.forEach(function (q) { c.add(q.p); }); c.multiplyScalar(1 / m.atoms.length); m.atoms.forEach(function (q) { q.q = q.p.clone().sub(c).multiplyScalar(S); mn = Math.min(mn, q.q.x); mx = Math.max(mx, q.q.x); }); return { m: m, k: k, w: mx - mn + 1.5 }; }), tot = 0; os.forEach(function (o) { tot += o.w; }); return { os: os, tot: tot }; };
      var S = 0.85, rr = rowsOf(sp.R, S), pr = rowsOf(sp.P, S), mt = Math.max(rr.tot, pr.tot); if (mt > 10) { S = 0.85 * 10 / mt; rr = rowsOf(sp.R, S); pr = rowsOf(sp.P, S); mt = Math.max(rr.tot, pr.tot); }
      var offX = sp.beaker ? 1.7 : 0, atoms = [], rb = [], pb = [], plates = [], plus = [];
      function place(row, y, isR) {
        var x = -row.tot / 2 + offX, idxs = [];
        row.os.forEach(function (o, mi) {
          var cx = x + o.w / 2, base = atoms.length, map = {}, list = [];
          o.m.atoms.forEach(function (q) { var A = { e: q.e, w: q.q.clone().add(V(cx, y, 0)), isR: isR }; map[q.id] = list.length; list.push(A); });
          var bl = o.m.bonds.map(function (b) { return { a: map[b.a], b: map[b.b], o: b.o }; }); idxs.push({ list: list, bonds: bl, cx: cx, y: y, k: o.k, base: 0 }); x += o.w;
          var pl = plate(MOLS[o.k][0], 3.0, isR ? '#7a3e00' : '#0a5a2a'); pl.position.set(cx, isR ? y + 1.25 : y - 1.45, 0.3); pl.userData.label = true; pl.material.opacity = 0; v.group.add(pl); plates.push({ p: pl, isR: isR });
          if (mi > 0) { var pp = plate('+', 1.2, '#4a5a70'); pp.position.set(cx - o.w / 2, y, 0.3); pp.userData.label = true; pp.material.opacity = 0; v.group.add(pp); plates.push({ p: pp, isR: isR }); }
        });
        return idxs;
      }
      var RM = place(rr, 1.9, true), PM = place(pr, -1.9, false), R = [], P = [];
      RM.forEach(function (m) { m.base = R.length; m.list.forEach(function (a) { R.push(a); }); m.bonds.forEach(function (b) { rb.push({ a: m.base + b.a, b: m.base + b.b, o: b.o }); }); });
      var pbase = [];
      PM.forEach(function (m) { m.base = P.length; m.list.forEach(function (a) { P.push(a); }); m.bonds.forEach(function (b) { pbase.push({ a: m.base + b.a, b: m.base + b.b, o: b.o }); }); });
      var map = [], usedP = {}, es = ['C', 'H', 'O', 'Cl', 'Br', 'Na'];
      es.forEach(function (e) {
        var pairs = []; R.forEach(function (a, i) { if (a.e !== e) return; P.forEach(function (b, j) { if (b.e === e) pairs.push([i, j, a.w.distanceToSquared(b.w)]); }); }); pairs.sort(function (p, q) { return p[2] - q[2]; });
        var ur = {}; pairs.forEach(function (p) { if (ur[p[0]] === undefined && !usedP[p[1]]) { ur[p[0]] = p[1]; usedP[p[1]] = 1; map[p[0]] = p[1]; } });
      });
      var inv = []; map.forEach(function (j, i) { inv[j] = i; }); pbase.forEach(function (b) { pb.push({ a: inv[b.a], b: inv[b.b], o: b.o }); });
      var N = R.length, ms = [], seed = 3;
      R.forEach(function (a, i) {
        var el = EL[a.e], m = new T.Mesh(sphere, std(el.c, { roughness: 0.32, metalness: a.e === 'C' ? 0.25 : 0.08, envMapIntensity: 1.2 })); m.castShadow = true; m.userData.info = el.n; v.group.add(m);
        seed = (seed * 9301 + 49297) % 233280; var r1 = seed / 233280; seed = (seed * 9301 + 49297) % 233280; var r2 = seed / 233280;
        ms.push({ m: m, p0: a.w, p1: P[map[i]].w, r: el.r * S, dz: (r1 - 0.5) * 2.4, dy: (r2 - 0.5) * 1.2, e: a.e });
      });
      var rods = [];
      function mk(list, kind) { list.forEach(function (b) { var q = { a: b.a, b: b.b, o: b.o, kind: kind, r: [0, 1, 2].map(function () { var r = new T.Mesh(rod, bMat); r.castShadow = true; r.userData.info = 'Covalent bond: a pair of electrons shared between two atoms.'; v.group.add(r); return r; }) }; rods.push(q); }); }
      mk(rb, 'R'); mk(pb, 'P');
      var yEq = 3.8, eq = wplate(sp.eq, 8.6, '#002147'), ar = wplate('↓  ' + sp.cond, 7.2, '#b35c00'); eq.position.set(offX, yEq, 0); ar.position.set(offX, 0, 0.3); eq.material.opacity = 0; ar.material.opacity = 0; v.group.add(eq); v.group.add(ar);
      var ex = { orb: null, sun: null, bk: null, cat: null };
      if (sp.kind === 'burn') { ex.orb = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0, depthWrite: false })); ex.orb.scale.set(mt * 0.5 + 0.5, 0.9, 1.2); ex.orb.position.set(offX, 0, -0.3); v.group.add(ex.orb); ex.pl = wplate('Heat and light released', 5.4, '#c2410c'); ex.pl.position.set(offX, -0.8, 0.5); ex.pl.material.opacity = 0; v.group.add(ex.pl); }
      if (sp.kind === 'sun') { ex.sun = new T.Group(); ex.sun.position.set(offX + mt / 2 + 0.6, 2.7, -0.5); var sm = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0xffc933 })); sm.scale.setScalar(0.55); ex.sun.add(sm); var ri; for (ri = 0; ri < 8; ri++) { var rm = new T.Mesh(new T.BoxGeometry(0.07, 0.4, 0.07), new T.MeshBasicMaterial({ color: 0xffb21a })); rm.position.set(Math.cos(ri * 0.785) * 0.95, Math.sin(ri * 0.785) * 0.95, 0); rm.rotation.z = ri * 0.785 - 1.5708; ex.sun.add(rm); } ex.sun.scale.setScalar(0.001); v.group.add(ex.sun); ex.pl = wplate('Sunlight', 3.0, '#a16207'); ex.pl.position.set(offX + mt / 2 + 0.6, 1.75, 0.5); ex.pl.material.opacity = 0; v.group.add(ex.pl); }
      if (sp.cat) { ex.cat = wplate(sp.cat, 3.6, '#4a5a70'); ex.cat.position.set(offX + 2.7, 0.0, 0.5); ex.cat.material.opacity = 0; v.group.add(ex.cat); ar.position.x = offX - 0.8; }
      if (sp.beaker) { var bx = -mt / 2 - 0.9 + offX - 1.7; ex.bk = beaker(v, bx, -3.0, 1.05, 2.4, sp.beaker.c0, sp.beaker.c1, sp.beaker.o0 || 0.8, sp.beaker.o1 == null ? 0.8 : sp.beaker.o1); ex.bl = wplate(sp.beaker.label, 4.2, '#4a5a70'); ex.bl.position.set(bx, -3.5, 0.5); v.group.add(ex.bl); ex.bk.set(0); }
      v.size(clamp(Math.max(mt * 0.34 + 1.9 + (sp.beaker ? 1.2 : 0), 5.4) + 0.5, 5.9, 10));
      var xs = []; 
      return {
        upd: function (t, clock) {
          var g = clamp(t / 0.14, 0, 1), kb = ease((t - 0.3) / 0.1), mv = ease((t - 0.4) / 0.3), kf = ease((t - 0.7) / 0.1), act = Math.sin(Math.PI * clamp((t - 0.3) / 0.45, 0, 1)), gr = [];
          ms.forEach(function (a, k) {
            var q = ease(clamp(g * (N + 3) - k * 0.9, 0, 1)); gr[k] = q; var p = a.p0.clone().lerp(a.p1, mv), s = Math.sin(Math.PI * mv); p.z += s * a.dz; p.y += s * a.dy;
            if (kb > 0 && mv < 0.05) { p.x += Math.sin(clock * 55 + k * 1.7) * 0.05 * kb; p.y += Math.cos(clock * 47 + k) * 0.05 * kb; }
            a.cur = p; a.m.position.copy(p); a.m.scale.setScalar(Math.max(0.001, a.r * q)); a.m.visible = q > 0.02; a.m.material.emissive.setHex(0xf0a030); a.m.material.emissiveIntensity = 0.5 * act;
          });
          rods.forEach(function (b) {
            var A = ms[b.a], B = ms[b.b], w = Math.min(gr[b.a], gr[b.b]) * (b.kind === 'R' ? 1 - kb : kf), ax = B.cur.clone().sub(A.cur), pr = ax.clone().cross(ZZ); if (pr.lengthSq() < 1e-6) pr.set(0, 1, 0); pr.normalize().multiplyScalar(0.13 * S);
            if (b.o === 2) { setBond(b.r[0], A.cur, B.cur, w * 0.8, pr, S); setBond(b.r[1], A.cur, B.cur, w * 0.8, pr.clone().negate(), S); b.r[2].visible = false; } else { setBond(b.r[0], A.cur, B.cur, w * 0.8, null, S); b.r[1].visible = b.r[2].visible = false; }
          });
          plates.forEach(function (o) { o.p.material.opacity = o.isR ? ease((t - 0.08) / 0.1) : ease((t - 0.78) / 0.1); });
          var sh = sp.hideEq && !RXscene.reveal ? 0 : 1; eq.material.opacity = ease((t - 0.02) / 0.1) * sh; ar.material.opacity = ease((t - 0.14) / 0.1) * sh;
          if (ex.orb) { ex.orb.material.opacity = 0.2 * act * (0.8 + 0.2 * Math.sin(clock * 12)); ex.pl.material.opacity = ease((t - 0.45) / 0.1) * (1 - ease((t - 0.92) / 0.08) * 0); }
          if (ex.sun) { var sk = ease((t - 0.1) / 0.1) * (1 - ease((t - 0.85) / 0.1)); ex.sun.scale.setScalar(Math.max(0.001, sk)); ex.sun.rotation.z = clock * 0.8; ex.pl.material.opacity = sk; }
          if (ex.cat) ex.cat.material.opacity = ease((t - 0.14) / 0.1) * sh; if (ex.bl) ex.bl.material.opacity = sh; if (ex.pl) ex.pl.material.opacity *= sh;
          if (ex.bk) ex.bk.set(ease((t - 0.4) / 0.3));
        }
      };
    }
    function lay(v, y) { v.clear(); v.group.position.set(0, 0.2, 0); v.group.rotation.set(0, 0, 0); v.setFloor(y == null ? -3.3 : y); }
    function cid(i) { var s = 'c0', k; for (k = 0; k < i; k++) s += '.0'; return s; }
    function sbr(n) { return sb(n); }
    function soapTree(n, det) {
      var c = [], i; for (i = 0; i < n; i++) c.push(Nd('C', i ? 1 : 0, [])); for (i = 0; i < n - 1; i++) c[i].k.push(c[i + 1]);
      var L = c[n - 1];
      if (det) L.k.push(Nd('O', 1, [Nd('S', 1, [Nd('O', 2, [], { hl: 1 }), Nd('O', 2, [], { hl: 1 }), Nd('O', 1, [Nd('Na', 1, [], { hl: 1 })], { hl: 1 })], { hl: 1 })], { hl: 1 }));
      else { L.hl = 1; L.k.push(Nd('O', 2, [], { hl: 1 }), Nd('O', 1, [Nd('Na', 1, [], { hl: 1 })], { hl: 1 })); }
      return c[0];
    }
    views.mol = new View('mol'); views.clean = new View('clean'); views.hard = new View('hard'); views.which = new View('which');

    /* ═══ 1. MOLECULE ═══ */
    var MV = views.mol, MS = { det: 0, n: 10, G: null, since: 0, clock: 0, auto: true, timer: 0, pl: null };
    function buildMol() {
      var v = MV, n = MS.n, det = MS.det; lay(v); var B = gtree(soapTree(n, det), true), s = n > 10 ? 0.62 : 0.72;
      MS.G = GMol(v, null, B, { s: s }); var ex = MS.G.ext, at = MS.G.at, tail = at.c0.pos, hd = at[cid(n - 1)].pos;
      var m1 = wplate('Tail: hydrocarbon, hydrophobic', 5.6, '#7a3e00'), m2 = wplate(det ? 'Head: sulphonate, hydrophilic' : 'Head: carboxylate, hydrophilic', 5.6, '#1d4ed8');
      m1.position.set(tail.x + 0.5, ex.bot - 0.9, 0.4); m2.position.set(hd.x + 0.4, ex.top + 0.9, 0.4); m1.material.opacity = m2.material.opacity = 0; v.group.add(m1); v.group.add(m2);
      MS.pl = [m1, m2, nmPlate(det ? 'Detergent' : 'Soap', ex.top + 1.6, '#002147')]; MS.pl[2].material.opacity = 0; v.group.add(MS.pl[2]);
      v.size(clamp(ex.w * 0.43 + 1.6, 6, 9)); MS.since = 0;
      var c = n - (det ? 0 : 1);
      text('mName', det ? 'Sodium alkyl sulphate (a detergent)' : 'Sodium salt of a fatty acid (a soap)'); text('mHead', det ? '–OSO₃⁻ Na⁺ (sulphate)' : '–COO⁻ Na⁺ (carboxylate)'); text('mTail', 'Chain of ' + n + ' carbon atoms (long in real soaps)');
      text('mEx', det ? 'Sodium lauryl sulphate, C₁₂H₂₅OSO₃Na' : 'Sodium stearate, C₁₇H₃₅COONa'); text('mUse', det ? 'Shampoos, washing powders, toothpaste' : 'Bathing and washing clothes'); text('mNOut', String(n));
      pressed('mt', String(det));
    }
    function mSet(det, n, manual) { if (manual) { MS.auto = false; toggle($('#mAuto'), false, 'Autoplay'); } MS.det = det; MS.n = n; buildMol(); }
    $$('[data-mt]').forEach(function (b) { b.onclick = function () { mSet(+b.dataset.mt, MS.n, true); }; });
    $('#mN').oninput = function () { $('#mNOut').textContent = this.value; mSet(MS.det, +this.value, true); };
    $('#mAuto').onclick = function () { MS.auto = !MS.auto; toggle(this, MS.auto, 'Autoplay'); MS.timer = 0; };
    MV.tick = function (dt) {
      MS.clock += dt; MS.since += dt;
      if (MS.auto) { MS.timer += dt; if (MS.timer > 8) { MS.timer = 0; mSet(1 - MS.det, MS.n, false); } MV.prog(MS.timer / 8); } else MV.prog(0);
      MS.G.update({ g: clamp(MS.since / 1.4, 0, 1), m: 1, hl: ease((MS.since - 2.2) / 0.5), clock: MS.clock });
      MS.pl[2].material.opacity = ease((MS.since - 1.0) / 0.4); MS.pl[0].material.opacity = ease((MS.since - 1.8) / 0.4); MS.pl[1].material.opacity = ease((MS.since - 2.2) / 0.4);
      MV.group.rotation.set(0.1, 0.3 * Math.sin(MS.clock * 0.45), 0);
      MV.cap(MS.since < 1.6 ? 'The molecule is being built.' : MS.since < 3 ? 'A long hydrocarbon tail is joined to an ionic head.' : MS.det ? 'A detergent has a long hydrocarbon tail and a sulphate head. The tail mixes with oil and grease, and the head mixes with water.' : 'A soap is the sodium salt of a long-chain fatty acid. The tail mixes with oil and grease, and the ionic head (amber) mixes with water.');
    };
    MV.setIntro('Drag to rotate · scroll or pinch to zoom · tap an atom · change the chain length');
    buildMol();

    /* ═══ shared: tadpole molecules and tank ═══ */
    var TLM = std(0x6b4f2a, { roughness: 0.6 });
    function mkTP(v, headCol, sc) {
      var h = new T.Mesh(sphere, std(headCol, { roughness: 0.3 })), t = new T.Mesh(rod, TLM.clone()); h.userData.info = 'The ionic head of the molecule. It is attracted to water.'; t.userData.info = 'The hydrocarbon tail. It is attracted to oil and grease, not to water.'; h.castShadow = true; v.group.add(h); v.group.add(t);
      return { h: h, t: t, sc: sc || 1, set: function (p, dir, k, vis) {
        var q = vis == null ? 1 : vis, e = p.clone().addScaledVector(dir, 0.75 * this.sc * q); h.position.copy(p); h.scale.setScalar(Math.max(0.001, 0.17 * this.sc * q)); h.visible = q > 0.02; t.visible = q > 0.02;
        setBond(t, p.clone().addScaledVector(dir, 0.1 * this.sc), e, 1, null, 0.5 * this.sc * q);
      } };
    }
    function tank(v, w, h, d, y) {
      var m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: 0x7fb4e8, transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false, side: T.DoubleSide })); m.position.set(0, y, 0); m.renderOrder = 1; v.group.add(m);
      var top = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: 0xa8d2f5, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false })); top.rotation.x = -Math.PI / 2; top.position.set(0, y + h / 2, 0); v.group.add(top);
      return { top: top, m: m };
    }
    function fib(n) { var o = [], i, ga = Math.PI * (3 - Math.sqrt(5)); for (i = 0; i < n; i++) { var y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), th = ga * i; o.push(V(Math.cos(th) * r, y, Math.sin(th) * r)); } return o; }
    function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

    /* ═══ 2. CLEANSING ═══ */
    var CV = views.clean, CS = { S: null, P: null };
    function buildClean() {
      var v = CV; lay(v, -2.6); tank(v, 9, 5.0, 3.4, -0.1);
      var cloth = new T.Mesh(new T.BoxGeometry(4.2, 0.22, 2.4), std(0xeadfca, { roughness: 0.95 })); cloth.position.set(0, -2.48, 0); cloth.receiveShadow = true; v.group.add(cloth); cloth.userData.info = 'A piece of cloth with a greasy stain.';
      var k; for (k = -3; k <= 3; k++) { var st = new T.Mesh(new T.BoxGeometry(0.05, 0.03, 2.4), std(0xb9a98c, { roughness: 1 })); st.position.set(k * 0.55, -2.36, 0); v.group.add(st); }
      var stain = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.02, 32), std(0x8a6a2a, { roughness: 0.8, transparent: true, opacity: 0.55 })); stain.position.set(0, -2.355, 0); v.group.add(stain);
      var oil = new T.Mesh(sphere, std(0xe3b13a, { roughness: 0.15, transparent: true, opacity: 0.95 })); oil.scale.setScalar(0.62); oil.userData.info = 'A drop of oil or grease. It does not dissolve in water.'; v.group.add(oil);
      var N = 44, D = fib(N), R = 1.3, rr = rnd(11), tp = [], base = [], i;
      for (i = 0; i < N; i++) { tp.push(mkTP(v, 0xd9482e, 1)); base.push(V((rr() - 0.5) * 8, -1.9 + rr() * 3.8, (rr() - 0.5) * 2.4)); }
      var c1 = V(0, -2.36 + 0.5, 0), c2 = V(0, -0.2, 0);
      var pls = [wplate('Oil and grease do not dissolve in water', 7, '#7a3e00'), wplate('Tails dissolve in the oil, heads face the water', 7, '#1d4ed8'), wplate('The oil is trapped inside a micelle', 6, '#002147'), wplate('Rinsing washes the micelle away', 6, '#0a5a2a')];
      pls.forEach(function (p) { p.position.set(0, 2.95, 0.5); p.material.opacity = 0; v.group.add(p); });
      v.size(7.4);
      return { upd: function (t, clock) {
        var lift = ease((t - 0.62) / 0.18), rinse = ease((t - 0.82) / 0.18), ctr = c1.clone().lerp(c2, lift); ctr.x += rinse * 6.0;
        var shake = (t > 0.5 && t < 0.66) ? 0.07 * Math.sin(clock * 60) : 0;
        oil.position.copy(ctr); oil.position.x += shake; oil.scale.setScalar(0.62 * (1 - rinse * 0.0)); oil.material.opacity = 0.95 * (1 - 0.0 * rinse);
        stain.material.opacity = 0.55 * (1 - lift); cloth.material.color.setHex(0xeadfca);
        D.forEach(function (d, i) {
          var fa = ease((t - 0.02 - i * 0.0015) / 0.1), mv = ease((t - 0.14 - (i % 9) * 0.015) / 0.3), hidden = d.y < -0.4 ? 1 - ease((t - 0.62) / 0.1) * 0 : 0, vis = fa * (d.y < -0.4 ? ease((t - 0.66 - 0.02 * (i % 5)) / 0.1) : 1);
          var wob = V(Math.sin(clock * 1.3 + i) * 0.22, Math.cos(clock * 1.1 + i * 2) * 0.18, Math.sin(clock * 0.9 + i * 3) * 0.2), sc = base[i].clone().add(wob);
          var tgt = ctr.clone().addScaledVector(d, R); if (rinse > 0) tgt.x += 0; var p = sc.clone().lerp(tgt, mv);
          var rdir = V(Math.cos(clock * 0.8 + i * 1.7), Math.sin(clock * 0.7 + i), Math.sin(clock * 0.9 + i * 0.5)).normalize(), dir = rdir.clone().lerp(d.clone().negate(), mv).normalize();
          tp[i].set(p, dir, 1, vis * (1 - rinse * 0.0));
        });
        var op = ease((t - 0.02) / 0.08);
        pls[0].material.opacity = ease((t - 0.04) / 0.08) * (1 - ease((t - 0.2) / 0.06)); pls[1].material.opacity = ease((t - 0.3) / 0.08) * (1 - ease((t - 0.58) / 0.06));
        pls[2].material.opacity = ease((t - 0.7) / 0.08) * (1 - ease((t - 0.82) / 0.05)); pls[3].material.opacity = ease((t - 0.88) / 0.06);
      } };
    }
    function loadClean() { lay(CV, -2.6); CS.S = buildClean(); }
    CS.P = Player(CV, 'cl', { dur: function () { return 20; }, apply: function (t, dt, c) { CS.S.upd(t, c); CV.group.rotation.set(0.08, 0.18 * Math.sin(c * 0.4), 0);
      CV.cap(t < 0.14 ? 'Soap molecules dissolve in the water. A drop of oil is stuck to the cloth.' : t < 0.5 ? 'The oil-loving tails move into the oil. The water-loving heads stay in the water.' : t < 0.62 ? 'Rubbing or scrubbing shakes the oil loose from the cloth.' : t < 0.82 ? 'The oil is pulled off the cloth. Heads outside, tails inside: this ball is a micelle.' : 'The micelles float in the water and are rinsed away. The cloth is clean.'); },
      next: function () { loadClean(); CS.P.restart(); } });
    CV.setIntro('Drag to rotate · scroll or pinch to zoom · press play to watch the cleaning action');
    loadClean();
    text('clA', 'Heads are ionic and dissolve in water'); text('clB', 'Tails are hydrocarbon and dissolve in oil'); text('clC', 'A micelle is a cluster with tails inside and heads outside'); text('clD', 'The micelle is an emulsion that does not settle');

    /* ═══ 3. HARD WATER ═══ */
    var HV = views.hard, HM = [
      { n: 'Soap in soft water', type: 'Soap', hard: 0, res: 'Lather forms easily. The water is clear.', eq: 'Soap stays dissolved and works', why: 'Soft water has no calcium or magnesium salts, so soap molecules remain free and make a lather.' },
      { n: 'Soap in hard water', type: 'Soap', hard: 1, res: 'White scum forms; little lather', eq: '2C₁₇H₃₅COONa + CaCl₂ → (C₁₇H₃₅COO)₂Ca + 2NaCl', why: 'Calcium and magnesium ions react with soap to form an insoluble, sticky scum. The soap is used up before it can clean.' },
      { n: 'Detergent in hard water', type: 'Detergent', hard: 1, res: 'Lather forms; no scum', eq: 'The calcium salt of a detergent dissolves', why: 'The calcium and magnesium salts of detergents are soluble, so no scum forms and the detergent keeps working in hard water.' }
    ], HG = { q: 1, S: null, P: null };
    function buildHard(q) {
      var v = HV, d = HM[q]; lay(v, -2.6); tank(v, 8.4, 4.6, 3.2, -0.2); var surf = 2.1, rr = rnd(5), i, N = 16, tp = [], bs = [], ca = [], cbase = [];
      for (i = 0; i < N; i++) { tp.push(mkTP(v, d.type === 'Soap' ? 0xd9482e : 0x2f6fd1, 1.1)); bs.push(V((rr() - 0.5) * 7, -1.8 + rr() * 3.3, (rr() - 0.5) * 2.2)); }
      var nca = d.hard ? 8 : 0; for (i = 0; i < nca; i++) { var m = new T.Mesh(sphere, std(0x22b8a0, { roughness: 0.25, metalness: 0.1 })); m.scale.setScalar(0.3); m.userData.info = 'A calcium or magnesium ion, present in hard water.'; v.group.add(m); ca.push(m); cbase.push(V((rr() - 0.5) * 7, -1.8 + rr() * 3.3, (rr() - 0.5) * 2.2)); }
      var scum = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 0.12, 40), std(0xe0d5b4, { roughness: 0.9, transparent: true, opacity: 0 })); scum.position.set(0, surf + 0.05, 0); v.group.add(scum);
      var bub = [], bt = []; for (i = 0; i < 18; i++) { var b = new T.Mesh(sphere, std(0xeaf6ff, { roughness: 0.1, transparent: true, opacity: 0.0 })); var r0 = 0.2 + rr() * 0.22; b.userData.r = r0; b.position.set((rr() - 0.5) * 6.2, surf + r0 * 0.7, (rr() - 0.5) * 2.4); v.group.add(b); bub.push(b); }
      var lab = wplate(d.n, 5.4, '#002147'); lab.position.set(0, 3.15, 0.4); v.group.add(lab);
      var legend = wplate(d.type === 'Soap' ? 'Red heads: soap ions' : 'Blue heads: detergent ions', 5, '#4a5a70'); legend.position.set(-1.8, -3.0, 0.4); v.group.add(legend);
      if (d.hard) { var lg2 = wplate('Green: calcium ions', 4, '#0f766e'); lg2.position.set(3.2, -3.0, 0.4); v.group.add(lg2); }
      v.size(7.2);
      text('hType', d.n); text('hRes', d.res); text('hEq', d.eq); text('hWhy', d.why); pressed('hq', String(q));
      var bindT = []; for (i = 0; i < nca; i++) bindT.push(0.2 + i * 0.05);
      return { upd: function (t, clock) {
        var clumpOf = function (k) { return Math.floor(k / 2); };
        tp.forEach(function (o, k) {
          var fa = ease((t - 0.01 - k * 0.004) / 0.08), wob = V(Math.sin(clock * 1.2 + k) * 0.25, Math.cos(clock * 1.0 + k * 2) * 0.2, Math.sin(clock * 0.8 + k * 3) * 0.2), p = bs[k].clone().add(wob), dir = V(Math.cos(clock * 0.8 + k * 1.7), Math.sin(clock * 0.7 + k), Math.sin(clock * 0.9 + k * 0.5)).normalize(), white = 0;
          if (q === 1 && clumpOf(k) < nca) {
            var c = clumpOf(k), tb = bindT[c], mv = ease((t - tb) / 0.2), rise = ease((t - 0.6 - c * 0.02) / 0.25), cen = cbase[c].clone().add(V(Math.sin(clock * 1.2 + c) * 0.15, Math.cos(clock * 1.0 + c) * 0.12, 0));
            cen.lerp(V(cen.x * 0.9, surf - 0.2 + (c % 2) * 0.05, cen.z * 0.9), rise); var off = V((k % 2 ? 1 : -1) * 0.3, 0, 0); p = p.lerp(cen.clone().add(off), mv); dir = dir.lerp(V(k % 2 ? 1 : -1, 0, 0), mv).normalize(); white = mv;
            if (ca[c]) { ca[c].position.copy(cen); ca[c].scale.setScalar(0.3 * ease((t - 0.01) / 0.08)); }
          }
          o.h.material.color.setHex(q === 2 ? 0x2f6fd1 : 0xd9482e).lerp(new T.Color(0xd9ceac), white); o.t.material.color.setHex(0x6b4f2a).lerp(new T.Color(0xb8a97f), white); o.set(p, dir, 1, fa);
        });
        if (q !== 1) ca.forEach(function (m, c) { var fa = ease((t - 0.01) / 0.08); m.position.copy(cbase[c]).add(V(Math.sin(clock * 0.9 + c * 2) * 0.5, Math.cos(clock * 0.8 + c) * 0.4, Math.sin(clock + c) * 0.3)); m.scale.setScalar(0.3 * fa); });
        scum.material.opacity = q === 1 ? 0.9 * ease((t - 0.7) / 0.25) : 0;
        bub.forEach(function (b, k) { var on = q === 1 ? 0.15 : 1; b.material.opacity = 0.8 * on * ease((t - 0.35 - k * 0.012) / 0.12); b.scale.setScalar(Math.max(0.001, b.userData.r * ease((t - 0.35 - k * 0.012) / 0.12) * (q === 1 ? 0.6 : 1))); });
      } };
    }
    function loadHard() { HG.S = buildHard(HG.q); }
    $$('[data-hq]').forEach(function (b) { b.onclick = function () { HG.P.manual(); HG.q = +b.dataset.hq; loadHard(); HG.P.restart(); }; });
    HG.P = Player(HV, 'hw', { dur: function () { return 15; }, apply: function (t, dt, c) { HG.S.upd(t, c); HV.group.rotation.set(0.08, 0.18 * Math.sin(c * 0.4), 0);
      var q = HG.q; HV.cap(t < 0.2 ? 'Particles move in the water: ' + HM[q].n.toLowerCase() + '.' : q === 1 ? (t < 0.65 ? 'Calcium ions join with soap ions. The clumps are insoluble.' : 'The clumps rise as a white, sticky scum. Little lather forms.') : t < 0.5 ? (q === 2 ? 'Detergent ions stay free, even beside calcium ions.' : 'Soap ions stay free in soft water.') : 'Lather forms on the surface and no scum appears.'); },
      next: function () { HG.q = (HG.q + 1) % HM.length; loadHard(); HG.P.restart(); } });
    HV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a case and press play');
    loadHard();

    /* ═══ 4. WHICH ═══ */
    var PQ = [
      ['It is the sodium or potassium salt of a long-chain fatty acid.', 0, 'Soaps are sodium or potassium salts of long-chain carboxylic acids.'],
      ['It forms an insoluble scum with hard water.', 0, 'Calcium and magnesium ions give an insoluble salt with soap.'],
      ['It is made by heating fats or oils with sodium hydroxide, a reaction called saponification.', 0, 'Fats and oils are esters, and they react with sodium hydroxide to give soap and glycerol.'],
      ['It is a sodium salt of a sulphonic acid or an ammonium salt with a long hydrocarbon chain.', 1, 'Detergents are usually sulphonate or ammonium salts of long-chain compounds.'],
      ['It works well in hard water without forming scum.', 1, 'The calcium salts of detergents are soluble, so no scum forms.'],
      ['It is used in shampoos and washing powders for clothes.', 1, 'Detergents are used in shampoos, washing powders and many cleaning products.'],
      ['Its head is a carboxylate group, –COO⁻.', 0, 'The soap head is the carboxylate group of the fatty acid salt.'],
      ['Its head is a sulphate or sulphonate group.', 1, 'Detergents have a sulphate or sulphonate head that stays soluble with calcium ions.'],
      ['It is used for bathing and is made from natural fats and oils.', 0, 'Soaps are made from natural fats and oils and are used for bathing and washing.'],
      ['Some of them with branched chains are not easily broken down by bacteria.', 1, 'Detergents with branched chains can persist and pollute water, so straight chains are preferred.']
    ];
    var PV = views.which, PG = { i: 0, ans: false, wrong: false, done: 0, first: 0, auto: true, since: 0, clock: 0, hold: 0, shake: 0, A: null, B: null };
    function buildWhich() {
      var v = PV; lay(v); var A = gtree(soapTree(6, 0), true), B = gtree(soapTree(6, 1), true);
      PG.A = GMol(v, null, A, { s: 0.7, off: V(-3.4, 0, 0), tag: 0 }); PG.B = GMol(v, null, B, { s: 0.7, off: V(3.4, 0, 0), tag: 1 });
      PG.pa = nmPlate('Soap', PG.A.ext.top + 1.1, '#002147'); PG.pb = nmPlate('Detergent', PG.B.ext.top + 1.1, '#002147'); PG.pa.position.x = -3.4; PG.pb.position.x = 3.4; v.group.add(PG.pa); v.group.add(PG.pb);
      v.size(7.2); PG.ans = false; PG.wrong = false; PG.since = 0; PG.hold = 0; $$('[data-wp]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); wRead(); text('wRes', 'Choose soap or detergent.');
    }
    var NM = ['Soap', 'Detergent'];
    function cur() { return PQ[PG.i % PQ.length]; }
    function wRead() { text('wStat', cur()[0]); text('wScore', PG.done ? PG.first + ' of ' + PG.done + ' right on the first try' : 'No statement finished yet'); text('wWhy', PG.ans ? cur()[2] : 'Shown after you answer'); }
    function wReveal(byUser) { if (PG.ans) return; PG.ans = true; PG.hold = 0; PG.done++; if (byUser && !PG.wrong) PG.first++; var b = $$('[data-wp]')[cur()[1]]; if (b) b.setAttribute('aria-pressed', 'true'); wRead(); text('wRes', byUser ? (PG.wrong ? 'Correct, after a retry: ' + NM[cur()[1]].toLowerCase() + '.' : 'Correct! It is ' + NM[cur()[1]].toLowerCase() + '.') : 'The answer: ' + NM[cur()[1]].toLowerCase() + '.'); }
    function wNext() { PG.i++; buildWhich(); }
    function wMan() { PG.auto = false; toggle($('#wAuto'), false, 'Demo'); }
    function wWrong(k) { PG.wrong = true; PG.shake = 1; text('wRes', 'Not ' + NM[k].toLowerCase() + '. Think about the head group and about hard water, then try again.'); }
    $$('[data-wp]').forEach(function (b, k) { b.onclick = function () { wMan(); if (PG.ans) return; if (k === cur()[1]) wReveal(true); else { b.setAttribute('aria-pressed', 'true'); wWrong(k); } }; });
    PV.onTap = function (obj) { var t = obj && obj.userData && obj.userData.model; if (t === undefined) return; wMan(); if (PG.ans) return; if (t === cur()[1]) wReveal(true); else wWrong(t); };
    $('#wNext').onclick = function () { wMan(); if (!PG.ans) PG.done++; wNext(); };
    $('#wShow').onclick = function () { wMan(); wReveal(false); };
    $('#wAuto').onclick = function () { PG.auto = !PG.auto; toggle(this, PG.auto, 'Demo'); PG.since = 0; };
    PV.tick = function (dt) {
      PG.clock += dt; PG.since += dt; PG.shake = Math.max(0, PG.shake - dt * 2.2); if (PG.ans) PG.hold += dt;
      if (PG.auto) { if (!PG.ans && PG.since > 5) wReveal(false); else if (PG.ans && PG.hold > 5) wNext(); PV.prog(PG.ans ? PG.hold / 5 : PG.since / 5); } else PV.prog(0);
      var ok = PG.ans ? cur()[1] : -1;
      PG.A.update({ g: clamp(PG.since / 1.2, 0, 1), m: 1, hl: ok === 0 ? ease(PG.hold / 0.5) : 0, clock: PG.clock }); PG.B.update({ g: clamp(PG.since / 1.2, 0, 1), m: 1, hl: ok === 1 ? ease(PG.hold / 0.5) : 0, clock: PG.clock });
      PV.group.position.set(PG.shake * 0.16 * Math.sin(PG.clock * 45), 0.2, 0); PV.group.rotation.set(0.1, 0.25 * Math.sin(PG.clock * 0.5), 0);
      PV.cap(PG.ans ? cur()[2] : cur()[0]);
    };
    PV.setIntro('Drag to rotate · scroll or pinch to zoom · tap a molecule or choose a button');
    buildWhich();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
