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

  var views = {}, active = 'series';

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

    var CHV;
    var KS = 1, CL = 1.5, HL = 1.05, RC = 0.46, RH = 0.3, BRAD = 0.11, TCOS = -1 / 3, TSIN = Math.sqrt(8) / 3;
    var cMat = std(0x2d3643, { roughness: 0.35, metalness: 0.25, envMapIntensity: 1.2 }), hMat = std(0x7fa6e0, { roughness: 0.3, metalness: 0.05 }), bMat = std(0xa4b0c0, { roughness: 0.4, metalness: 0.5, envMapIntensity: 1.2 });
    var ZZ = V(0, 0, 1), YY = V(0, 1, 0);
    function tetra(a, N, phi0) {
      var u = N.clone().addScaledVector(a, -N.dot(a)); if (u.lengthSq() < 0.01) u = V(1, 0, 0).addScaledVector(a, -a.x);
      u.normalize(); var w = a.clone().cross(u), out = [], k;
      for (k = 0; k < 3; k++) { var ph = phi0 + k * 2.0944; out.push(a.clone().multiplyScalar(TCOS).addScaledVector(u, Math.cos(ph) * TSIN).addScaledVector(w, Math.sin(ph) * TSIN)); }
      return out;
    }
    function extent(L) { var a = V(1e9, 1e9, 1e9), b = V(-1e9, -1e9, -1e9); L.c.forEach(function (p) { a.min(p); b.max(p); }); return { w: b.x - a.x + 2.2 * KS, h: b.y - a.y + 2.2 * KS, d: b.z - a.z + 2.2 * KS }; }
    function setBond(m, p, q, w, o, k) {
      var d = q.clone().sub(p), len = d.length(); m.visible = w > 0.04 && len > 0.01; if (!m.visible) return;
      m.position.copy(p).add(q).multiplyScalar(0.5); if (o) m.position.add(o); m.quaternion.setFromUnitVectors(YY, d.multiplyScalar(1 / len)); m.scale.set(BRAD * (k || 1) * w, len, BRAD * (k || 1) * w);
    }

    var cTint = std(0xf0a030, { roughness: 0.35, metalness: 0.2, emissive: 0x5a3000, emissiveIntensity: 0.5 }), hTint = std(0xf7c46b, { roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.4 }), oMat = std(0xd93a3a, { roughness: 0.3, metalness: 0.1 });
    var SB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
    function sb(n) { return String(n).split('').map(function (c) { return SB[c] || c; }).join(''); }
    function layoutGen(n, orders, oh) {
      var pos = [V(0, 0, 0)], dirs = [], i, turn = [], sgn = 1;
      for (i = 1; i < n - 1; i++) { var o1 = orders[i - 1], o2 = orders[i], mx = Math.max(o1, o2); turn[i] = mx === 3 ? 0 : mx === 2 ? 1.0472 : 1.2310; }
      var ang = n > 2 ? -0.5 * turn[1] : 0; if (n > 2 && turn[1] === 0) ang = 0;
      for (i = 0; i < n - 1; i++) {
        dirs.push(V(Math.cos(ang), Math.sin(ang), 0)); pos.push(pos[i].clone().addScaledVector(dirs[i], CL * KS * [1, 1, 0.9, 0.8][orders[i]]));
        if (i + 1 < n - 1) { ang += sgn * turn[i + 1]; if (turn[i + 1] > 0) sgn = -sgn; }
      }
      var h = [], x = [], bonds = [];
      for (i = 0; i < n - 1; i++) bonds.push([i, i + 1, orders[i]]);
      for (i = 0; i < n; i++) {
        var nb = [], used = 0, a;
        if (i > 0) { nb.push(dirs[i - 1].clone().negate()); used += orders[i - 1]; } if (i < n - 1) { nb.push(dirs[i].clone()); used += orders[i]; }
        var hasO = oh && i === n - 1, nH = 4 - used - (hasO ? 1 : 0), slots = [];
        if (nb.length === 0) { a = V(-1, 0, 0); slots = [a].concat(tetra(a, ZZ, Math.PI / 2)); }
        else if (nb.length === 1) {
          a = nb[0];
          if (nH + (hasO ? 1 : 0) === 3) slots = tetra(a, ZZ, Math.PI / 2);
          else if (nH === 2) { var c = Math.cos(2.0944), s2 = Math.sin(2.0944); slots = [V(a.x * c - a.y * s2, a.x * s2 + a.y * c, 0), V(a.x * c + a.y * s2, -a.x * s2 + a.y * c, 0)]; }
          else slots = [a.clone().negate()];
        } else {
          var b = nb[0].clone().add(nb[1]).negate().normalize();
          if (nH === 2) slots = [b.clone().multiplyScalar(0.577).addScaledVector(ZZ, 0.816), b.clone().multiplyScalar(0.577).addScaledVector(ZZ, -0.816)]; else if (nH === 1) slots = [b]; else slots = [];
        }
        var si = 0;
        if (hasO) { var dO = slots[si++].clone().normalize(); x.push({ c: i, d: dO, d2: dO.clone().multiplyScalar(0.25).addScaledVector(ZZ, 0.8).addScaledVector(V(0, dO.y >= 0 ? 1 : -1, 0), 0.4).normalize() }); }
        for (; si < slots.length; si++) h.push({ c: i, d: slots[si].clone().normalize() });
      }
      var cen = V(0, 0, 0); pos.forEach(function (p) { cen.add(p); }); cen.multiplyScalar(1 / n); pos.forEach(function (p) { p.sub(cen); });
      return { c: pos, bonds: bonds, h: h, x: x, N: ZZ };
    }
    function Mol(v, A, B, off, id, opt) {
      opt = opt || {}; var k = KS, n = B.c.length, cm = [], bs = [], hA = [], hB = [], xB = [], i, map = {}, P = [], S = [], tint = opt.tint || [], tag = function (m) { if (id !== undefined) m.userData.model = id; return m; };
      for (i = 0; i < n; i++) { var m = new T.Mesh(sphere, tint.indexOf(i) >= 0 ? cTint : cMat); m.castShadow = true; m.userData.info = 'Carbon atom: it forms four bonds.'; v.group.add(tag(m)); cm.push(m); }
      function rodM(info) { var r = new T.Mesh(rod, bMat); r.castShadow = true; r.userData.info = info; v.group.add(tag(r)); return r; }
      function reg(L, kk) { L.bonds.forEach(function (b) { var a = Math.min(b[0], b[1]), z = Math.max(b[0], b[1]), key = a + '-' + z; map[key] = map[key] || { i: a, j: z, a: 0, b: 0 }; map[key][kk] = b[2]; }); }
      if (A) reg(A, 'a'); reg(B, 'b');
      Object.keys(map).forEach(function (kk) { var e = map[kk]; e.r1 = rodM('Covalent bond: a pair of electrons shared between two atoms.'); e.r2 = rodM('Double bond: two shared pairs of electrons.'); e.r3 = rodM('Triple bond: three shared pairs of electrons.'); bs.push(e); });
      function hs(L, arr) { if (!L) return; var cnt = {}; L.h.forEach(function (o) { cnt[o.c] = (cnt[o.c] || 0) + 1; var tt = tint.indexOf(o.c) >= 0 && cnt[o.c] <= 2, m = new T.Mesh(sphere, tt ? hTint : hMat); m.castShadow = true; m.userData.info = 'Hydrogen atom: it forms one bond.'; v.group.add(tag(m)); arr.push({ m: m, r: rodM('Covalent bond: a pair of electrons shared between two atoms.'), c: o.c, d: o.d.clone().normalize(), tt: tint.indexOf(o.c) >= 0, tc: tt }); }); }
      hs(A, hA); hs(B, hB);
      (B.x || []).forEach(function (o) {
        var om = new T.Mesh(sphere, oMat); om.castShadow = true; om.userData.info = 'Oxygen atom of the hydroxyl group, –OH.'; v.group.add(tag(om));
        var hm = new T.Mesh(sphere, hMat); hm.castShadow = true; hm.userData.info = 'Hydrogen atom of the hydroxyl group.'; v.group.add(tag(hm));
        xB.push({ om: om, hm: hm, r1: rodM('Covalent bond: a pair of electrons shared between two atoms.'), r2: rodM('Covalent bond: a pair of electrons shared between two atoms.'), c: o.c, d: o.d.clone(), d2: o.d2.clone() });
      });
      var tg = 1;
      function showH(arr, h) { arr.forEach(function (o) { var q = clamp(h * 1.4 - 0.4 * (o.c / Math.max(1, n - 1)), 0, 1), e = ease(q); if (o.tt) e = Math.min(e, ease(tg)); var p = P[o.c], hp = p.clone().addScaledVector(o.d, HL * k * e); o.m.visible = e > 0.02; o.m.position.copy(hp); o.m.scale.setScalar(RH * k * Math.max(e, 0.001)); setBond(o.r, p, hp, e * 0.8, null, k); }); }
      function showX(h) { xB.forEach(function (o) { var q = clamp(h * 1.4 - 0.4 * (o.c / Math.max(1, n - 1)), 0, 1), e = ease(q); if (tint.indexOf(o.c) >= 0) e = Math.min(e, ease(tg)); var p = P[o.c], op = p.clone().addScaledVector(o.d, 1.3 * HL * k * e), hp = op.clone().addScaledVector(o.d2, 0.9 * HL * k * e); o.om.visible = o.hm.visible = e > 0.02; o.om.position.copy(op); o.om.scale.setScalar(0.43 * k * Math.max(e, 0.001)); o.hm.position.copy(hp); o.hm.scale.setScalar(RH * k * Math.max(e, 0.001)); setBond(o.r1, p, op, e * 0.8, null, k); setBond(o.r2, op, hp, e * 0.8, null, k); }); }
      return {
        n: n, cm: cm, P: P,
        update: function (o) {
          var mm = o.mm == null ? 1 : o.mm, e = ease(mm), i; tg = o.tg == null ? 1 : o.tg;
          for (i = 0; i < n; i++) { var p = A ? A.c[i].clone().lerp(B.c[i], e) : B.c[i].clone(); p.add(off); P[i] = p; S[i] = A ? 1 : ease(clamp((o.ap == null ? 1 : o.ap) * n - i, 0, 1)); if (tint.indexOf(i) >= 0) S[i] = Math.min(S[i], ease(tg)); cm[i].position.copy(p); cm[i].scale.setScalar(RC * k * Math.max(S[i], 0.001)); cm[i].visible = S[i] > 0.02; }
          var fa = A ? 1 - clamp((mm - 0.4) / 0.15, 0, 1) : 0, fb = A ? clamp((mm - 0.45) / 0.15, 0, 1) : 1;
          bs.forEach(function (b) {
            var w1 = Math.min(1, (b.a ? fa : 0) + (b.b ? fb : 0)), w2 = Math.min(1, (b.a === 2 ? fa : 0) + (b.b === 2 ? fb : 0)), sc = Math.min(S[b.i], S[b.j]), dbl = b.a === 2 || b.b === 2, tr = b.b === 3 || b.a === 3, w3 = tr ? Math.min(1, (b.a === 3 ? fa : 0) + (b.b === 3 ? fb : 0)) : 0;
            var ax = P[b.j].clone().sub(P[b.i]), pr = ax.clone().cross(B.N).normalize().multiplyScalar(0.16 * k * (w2 + w3)), two = dbl || tr;
            if (tr) { setBond(b.r1, P[b.i], P[b.j], w1 * sc, null, k); setBond(b.r2, P[b.i], P[b.j], w3 * sc, pr, k); setBond(b.r3, P[b.i], P[b.j], w3 * sc, pr.clone().negate(), k); }
            else { setBond(b.r1, P[b.i], P[b.j], w1 * sc, dbl ? pr.clone().multiplyScalar(0.875) : null, k); setBond(b.r2, P[b.i], P[b.j], w2 * sc, dbl ? pr.clone().multiplyScalar(-0.875) : null, k); if (b.r3) b.r3.visible = false; }
          });
          showH(hA, o.hA || 0); showH(hB, o.hB == null ? 0 : o.hB); showX(o.hB == null ? 0 : o.hB);
        }
      };
    }
    function capFit(v, w, h) { v.size(clamp(Math.max(w * 0.5, h * 0.6) + 1.0, 3.6, 9)); }
    function nameTags(v, name, formula, y1, y2) {
      var a = plate(name, Math.min(3.2, 0.34 * name.length + 0.9)), b = plate(formula, Math.min(2.2, 0.3 * formula.length + 0.8), '#7a3e00'); a.position.set(0, y1, 0); b.position.set(0, y2, 0); a.userData.label = b.userData.label = true; v.group.add(a); v.group.add(b); return [a, b];
    }
    function mix(a, b, k) { return a + (b - a) * k; }
    var GL = new T.MeshPhysicalMaterial({ color: 0x6fa3d6, roughness: 0.03, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
    function tubePts(R, top, closed) { var p = [], n = 10, i; for (i = 0; i <= n; i++) { var a = i / n * Math.PI / 2; p.push([R * Math.sin(a), R - R * Math.cos(a)]); } p.push([R, top]); if (closed) { p.push([R * 0.5, top]); p.push([0, top]); } else p.push([R + 0.05, top + 0.04]); return p; }
    views.series = new View('series'); views.step = new View('step'); views.trend = new View('trend'); views.react = new View('react');
    var SRV = views.series, STV = views.step, TRV = views.trend, RXV = views.react;
    var ONES = function (n) { var a = [], i; for (i = 0; i < n; i++) a.push(1); return a; };
    var FAM = {
      alkane: { name: 'Alkanes', gen: 'CₙH₂ₙ₊₂', n0: 1, ord: function (n) { return ONES(n - 1); }, oh: false, names: ['Methane', 'Ethane', 'Propane', 'Butane', 'Pentane', 'Hexane', 'Heptane', 'Octane'], form: function (n) { return n === 1 ? 'CH₄' : 'C' + sb(n) + 'H' + sb(2 * n + 2); }, mass: function (n) { return 14 * n + 2; }, tint: function (n) { return n - 1; }, bond: 'single bonds only' },
      alkene: { name: 'Alkenes', gen: 'CₙH₂ₙ', n0: 2, ord: function (n) { return [2].concat(ONES(n - 2)); }, oh: false, names: ['', 'Ethene', 'Propene', 'Butene', 'Pentene', 'Hexene', 'Heptene', 'Octene'], form: function (n) { return 'C' + sb(n) + 'H' + sb(2 * n); }, mass: function (n) { return 14 * n; }, tint: function (n) { return n - 1; }, bond: 'one double bond' },
      alkyne: { name: 'Alkynes', gen: 'CₙH₂ₙ₋₂', n0: 2, ord: function (n) { return [3].concat(ONES(n - 2)); }, oh: false, names: ['', 'Ethyne', 'Propyne', 'Butyne', 'Pentyne', 'Hexyne', 'Heptyne', 'Octyne'], form: function (n) { return 'C' + sb(n) + 'H' + sb(2 * n - 2); }, mass: function (n) { return 14 * n - 2; }, tint: function (n) { return n - 1; }, bond: 'one triple bond' },
      alcohol: { name: 'Alcohols', gen: 'CₙH₂ₙ₊₁OH', n0: 1, ord: function (n) { return ONES(n - 1); }, oh: true, names: ['Methanol', 'Ethanol', 'Propanol', 'Butanol', 'Pentanol', 'Hexanol', 'Heptanol', 'Octanol'], form: function (n) { return n === 1 ? 'CH₃OH' : 'C' + sb(n) + 'H' + sb(2 * n + 1) + 'OH'; }, mass: function (n) { return 14 * n + 18; }, tint: function (n) { return 0; }, bond: 'the –OH group' }
    };
    function famName(f, n) { return FAM[f].names[f === 'alkane' || f === 'alcohol' ? n - 1 : n - 1]; }
    function famLayout(f, n) { return layoutGen(n, FAM[f].ord(n), FAM[f].oh); }

    /* ═══ 1. MEMBERS OF A SERIES ═══ */
    var SRS = { key: 'alkane', seq: ['alkane', 'alkene', 'alkyne', 'alcohol'], q: 0, S: null }, SRP = null;
    function buildSeries(key) {
      var v = SRV, f = FAM[key]; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-2.4); KS = 0.8;
      var ns = [0, 1, 2, 3].map(function (i) { return f.n0 + i; }), L = ns.map(function (n) { return famLayout(key, n); }), ex = L.map(extent), tot = 0, mols = [], tags = [], arrows = [], i;
      ex.forEach(function (e) { tot += e.w + 1.1; }); tot -= 1.1; var x = -tot / 2;
      ns.forEach(function (n, k) {
        var cx = x + ex[k].w / 2, mol = Mol(v, null, L[k], V(cx, 0, 0), k, { tint: k > 0 ? [f.tint(n)] : [] }), a = plate(famName(key, n), Math.min(3.0, 0.4 * famName(key, n).length + 1.2)), b = plate(f.form(n), Math.min(2.6, 0.34 * f.form(n).length + 1.1), '#7a3e00'), c = plate('Mass ' + f.mass(n) + ' u', 2.0, '#4a5a70');
        a.position.set(cx, 1.9, 0); b.position.set(cx, -1.6, 0); c.position.set(cx, -2.05, 0); [a, b, c].forEach(function (p) { p.userData.label = true; v.group.add(p); }); tags.push([a, b, c]);
        mols.push({ mol: mol, s: 0.03 + k * 0.2 });
        if (k > 0) { var ar = plate('+ CH₂', 1.6, '#b36b00'); ar.position.set(x - 0.55, 0.1, 0); ar.userData.label = true; v.group.add(ar); arrows.push({ p: ar, s: 0.03 + k * 0.2 + 0.06 }); }
        x += ex[k].w + 1.1;
      });
      KS = 1; v.size(clamp(tot * 0.44 + 1.3, 4.2, 11));
      return {
        dur: 13, apply: function (t, dt, clock) {
          mols.forEach(function (o, k) { o.mol.update({ ap: clamp((t - o.s) / 0.17, 0, 1), hB: clamp((t - o.s - 0.15) / 0.17, 0, 1) }); var ok = ease((t - o.s - 0.3) / 0.1); tags[k].forEach(function (p) { p.material.opacity = ok; }); });
          arrows.forEach(function (a) { a.p.material.opacity = ease((t - a.s) / 0.1); });
          v.group.rotation.set(0.12, 0.12 * Math.sin(clock * 0.5), 0);
          SRV.cap(t < 0.85 ? f.name + ': the first four members are built one after another.' : 'Each member has one CH₂ unit more than the one before (amber). The mass goes up by 14 u each time.');
        }
      };
    }
    function loadSeries() { var f = FAM[SRS.key], ns = [0, 1, 2, 3].map(function (i) { return f.n0 + i; }); SRS.S = buildSeries(SRS.key); SRP.t = 0; text('sName', f.name + ' (' + f.bond + ')'); text('sGen', f.gen); text('sForms', ns.map(function (n) { return f.form(n); }).join(', ')); text('sMass', ns.map(function (n) { return f.mass(n); }).join(', ') + ' u'); pressed('fa', SRS.key); }
    $$('[data-fa]').forEach(function (b) { b.onclick = function () { SRP.manual(); SRS.key = b.dataset.fa; loadSeries(); SRP.restart(); }; });
    SRP = Player(SRV, 'se', { dur: function () { return SRS.S ? SRS.S.dur : 13; }, apply: function (t, dt, c) { SRS.S.apply(t, dt, c); }, next: function () { SRS.q = (SRS.q + 1) % 4; SRS.key = SRS.seq[SRS.q]; loadSeries(); SRP.restart(); } });
    SRV.setIntro('Drag to rotate · scroll or pinch to zoom · amber atoms show the CH₂ unit added each time');
    loadSeries();

    /* ═══ 2. ADD A CH2 UNIT ═══ */
    var ST = { fam: 'alkane', n: 1, auto: true, timer: 0, clock: 0, since: 0, tg: 1, mol: null, tags: null };
    function buildStep() {
      var v = STV, f = FAM[ST.fam]; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-2.4); KS = ST.n > 5 ? 0.75 : 0.95;
      var B = famLayout(ST.fam, ST.n), ex = extent(B), tint = ST.n > f.n0 ? [f.tint(ST.n)] : [];
      ST.mol = Mol(v, null, B, V(0, 0, 0), undefined, { tint: tint }); KS = 1;
      var nm = famName(ST.fam, ST.n), fm = f.form(ST.n), a = plate(nm, Math.min(3.2, 0.34 * nm.length + 0.9)), b = plate(fm, Math.min(2.4, 0.3 * fm.length + 0.8), '#7a3e00'); a.position.set(0, 2.55, 0); b.position.set(0, 2.0, 0); a.userData.label = b.userData.label = true; v.group.add(a); v.group.add(b);
      v.size(clamp(Math.max(ex.w * 0.5, 3.4) + 1.2, 4.0, 8));
    }
    function stRead() {
      var f = FAM[ST.fam], n = ST.n, m = f.mass(n); text('stN', String(n)); text('stName', famName(ST.fam, n)); text('stForm', f.form(n)); text('stMass', m + ' u');
      text('stDiff', n > f.n0 ? 'Plus one CH₂ unit: ' + f.mass(n - 1) + ' u to ' + m + ' u, an increase of 14 u' : 'First member of the series');
      text('stNote', 'The general formula of the ' + f.name.toLowerCase() + ' is ' + f.gen + '. Putting n = ' + n + ' gives ' + f.form(n) + '. Each time n goes up by one, one carbon atom and two hydrogen atoms are added, which is a CH₂ unit with a mass of 14 u.');
      pressed('sf', ST.fam);
    }
    function stLoad(grow) { buildStep(); ST.since = grow ? 0 : 0; ST.tg = grow ? 0 : 1; ST.apT = grow ? 1 : 0; stRead(); }
    function stStep(d) { var f = FAM[ST.fam], n = ST.n + d; if (n < f.n0 || n > 8) return; ST.n = n; buildStep(); ST.tg = d > 0 ? 0 : 1; ST.apT = 1; stRead(); }
    $('#stAdd').onclick = function () { ST.auto = false; toggle($('#stAuto'), false, 'Autoplay'); stStep(1); };
    $('#stRem').onclick = function () { ST.auto = false; toggle($('#stAuto'), false, 'Autoplay'); stStep(-1); };
    $('#stAuto').onclick = function () { ST.auto = !ST.auto; toggle(this, ST.auto, 'Autoplay'); ST.timer = 0; };
    $$('[data-sf]').forEach(function (b) { b.onclick = function () { ST.auto = false; toggle($('#stAuto'), false, 'Autoplay'); ST.fam = b.dataset.sf; ST.n = FAM[ST.fam].n0; buildStep(); ST.tg = 1; ST.apT = 0; ST.since = 0; stRead(); }; });
    STV.tick = function (dt) {
      ST.clock += dt; ST.since += dt; ST.tg = Math.min(1, ST.tg + dt / 0.9);
      if (ST.auto) { ST.timer += dt; if (ST.timer > 3.2) { ST.timer = 0; var f = FAM[ST.fam]; if (ST.n >= 7) { ST.n = f.n0; buildStep(); ST.tg = 1; ST.apT = 1; stRead(); } else stStep(1); } }
      ST.mol.update({ ap: ST.apT ? clamp(ST.since / 1.2, 0, 1) : 1, hB: ST.apT ? clamp((ST.since - 0.9) / 0.6, 0, 1) : 1, tg: ST.tg });
      STV.group.rotation.set(0.15, 0.3 * Math.sin(ST.clock * 0.5), 0);
      STV.cap(ST.n > FAM[ST.fam].n0 ? 'One more CH₂ unit (amber) makes ' + famName(ST.fam, ST.n).toLowerCase() + ', ' + FAM[ST.fam].form(ST.n) + '.' : 'The first member of the series: ' + famName(ST.fam, ST.n).toLowerCase() + ', ' + FAM[ST.fam].form(ST.n) + '.');
      toggle($('#stAuto'), ST.auto, 'Autoplay'); if (ST.auto) STV.prog((ST.timer) / 3.2); else STV.prog(0);
    };
    STV.setIntro('Drag to rotate · scroll or pinch to zoom · press + CH₂ to build the next member');
    ST.apT = 1; ST.since = 0; buildStep(); stRead();

    /* ═══ 3. PHYSICAL PROPERTIES ═══ */
    var TRD = {
      alk: { name: 'Alkanes', names: ['Methane', 'Ethane', 'Propane', 'Butane', 'Pentane', 'Hexane', 'Heptane', 'Octane'], fam: 'alkane', n0: 1, bp: [-162, -89, -42, -1, 36, 69, 98, 126], note: 'The boiling points of the alkanes rise steadily as the chain gets longer. The first four are gases at room temperature, and the longer ones are liquids.' },
      alc: { name: 'Alcohols', names: ['Methanol', 'Ethanol', 'Propanol', 'Butanol', 'Pentanol', 'Hexanol'], fam: 'alcohol', n0: 1, bp: [65, 78, 97, 118, 138, 157], note: 'The boiling points of the alcohols also rise step by step with the molecular mass. All of these alcohols are liquids at room temperature.' }
    };
    var TRS = { key: 'alk', sel: 3, q: 0, S: null }, TRP = null;
    function neg(x) { return (x < 0 ? '−' : '') + Math.abs(x); }
    function readTr() { var d = TRD[TRS.key], i = TRS.sel, f = FAM[d.fam], n = d.n0 + i, bp = d.bp[i]; text('tName', d.names[i]); text('tForm', f.form(n)); text('tMass', f.mass(n) + ' u'); text('tBp', neg(bp) + ' °C'); text('tState', bp < 25 ? 'Gas' : 'Liquid'); pressed('tf', TRS.key); }
    function buildTrend(key) {
      var v = TRV, d = TRD[key], n = d.names.length; v.clear(); v.group.position.set(0, 0.3, 0); v.setFloor(-2.1); v.size(5.8);
      var y0 = -2, sp = 1.0, x0 = -(n - 1) / 2 * sp, sc = 0.016, bars = [], vals = [], i, base = mesh(v, box, std(0x39414d, { roughness: 0.5 }), V(0, y0 - 0.05, 0)); base.scale.set(n * sp + 0.8, 0.1, 1.4);
      var rt = mesh(v, box, new T.MeshBasicMaterial({ color: 0xd95d39, transparent: true, opacity: 0.55 }), V(0, y0 + (25 + 180) * sc, -0.55)); rt.scale.set(n * sp + 0.8, 0.03, 0.03);
      var rp = plate('Room temp 25 °C', 2.4, '#b34a20'); rp.position.set(-(n * sp + 0.8) / 2 - 1.0, y0 + (25 + 180) * sc + 0.1, -0.55); rp.userData.label = true; v.group.add(rp);
      d.names.forEach(function (nm, k) {
        var bp = d.bp[k], h = Math.max(0.08, (bp + 180) * sc), gas = bp < 25, b = mesh(v, box, std(gas ? 0x5b9bd5 : 0xe8903a, { roughness: 0.4, metalness: 0.1, emissive: 0x000000 }), V(x0 + k * sp, y0 + h / 2, 0)); b.scale.set(0.62, h, 0.62); b.castShadow = true;
        b.userData.info = nm + ': boiling point ' + neg(bp) + ' °C. Tap to select.'; b.userData.bar = k; var f = FAM[d.fam], n2 = d.n0 + k;
        var vp = plate(neg(bp) + ' °C', 1.5, '#7a3e00'), fp = plate(f.form(n2), 1.3); vp.position.set(x0 + k * sp, y0 + h + 0.3, 0); fp.position.set(x0 + k * sp, y0 - 0.38, 0.4); vp.userData.label = fp.userData.label = true; v.group.add(vp); v.group.add(fp); bars.push({ m: b, h: h, vp: vp, y0: y0, fp: fp });
      });
      var ax = plate('Longer chain →', 2.6, '#4a5a70'); ax.position.set(0, y0 - 0.85, 0.4); ax.userData.label = true; v.group.add(ax);
      var l1 = mesh(v, box, std(0x5b9bd5), V(n * sp / 2 + 0.2, 2.9, 0), 1); l1.scale.set(0.25, 0.25, 0.25); var lp1 = plate('Gas at 25 °C', 1.9); lp1.position.set(n * sp / 2 + 1.5, 2.9, 0);
      var l2 = mesh(v, box, std(0xe8903a), V(n * sp / 2 + 0.2, 2.5, 0), 1); l2.scale.set(0.25, 0.25, 0.25); var lp2 = plate('Liquid at 25 °C', 2.2); lp2.position.set(n * sp / 2 + 1.7, 2.5, 0); [lp1, lp2].forEach(function (p) { p.userData.label = true; v.group.add(p); });
      return {
        dur: 12, bars: bars, apply: function (t, dt, clock) {
          bars.forEach(function (b, k) { var g = ease((t - 0.06 - k * 0.07) / 0.22), h = Math.max(0.001, b.h * g); b.m.scale.y = h; b.m.position.y = b.y0 + h / 2; b.vp.position.y = b.y0 + h + 0.3; b.vp.material.opacity = ease((t - 0.12 - k * 0.07) / 0.15); b.m.material.emissive.setHex(TRS.sel === k ? 0x553300 : 0x000000); b.m.material.emissiveIntensity = TRS.sel === k ? 0.6 + 0.3 * Math.sin(clock * 4) : 0; });
          if (TRP.auto) { var s2 = Math.floor(clamp((t - 0.6) / 0.38, 0, 0.999) * bars.length); if (t > 0.6 && s2 !== TRS.sel) { TRS.sel = s2; readTr(); } }
          v.group.rotation.set(0.05, 0.18 * Math.sin(clock * 0.4), 0);
          TRV.cap(t < 0.7 ? 'Each bar shows the boiling point of one member. The molecules get larger from left to right.' : d.name + ': the boiling point rises gradually along the series.');
        }
      };
    }
    function loadTrend() { TRS.S = buildTrend(TRS.key); TRP.t = 0; TRS.sel = Math.min(TRS.sel, TRD[TRS.key].names.length - 1); readTr(); }
    $$('[data-tf]').forEach(function (b) { b.onclick = function () { TRP.manual(); TRS.key = b.dataset.tf; TRS.sel = 0; loadTrend(); TRP.restart(); }; });
    TRV.onTap = function (o) { if (o.userData.bar === undefined) return; TRP.manual(); TRS.sel = o.userData.bar; readTr(); };
    TRP = Player(TRV, 'tr', { dur: function () { return TRS.S ? TRS.S.dur : 12; }, apply: function (t, dt, c) { TRS.S.apply(t, dt, c); }, next: function () { TRS.key = TRS.key === 'alk' ? 'alc' : 'alk'; TRS.sel = 0; loadTrend(); TRP.restart(); } });
    TRV.setIntro('Drag to rotate · tap a bar to read about that member · the orange line is room temperature');
    loadTrend();

    var rxBub = new T.MeshBasicMaterial({ color: 0x6aa5e8, transparent: true, opacity: 0.85 });
    function flameMesh(v, x, y) {
      var g = new T.Group(); g.position.set(x, y, 0); v.group.add(g);
      var o = new T.Mesh(new T.ConeGeometry(0.5, 1.5, 20, 1, true), new T.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false })), i = new T.Mesh(new T.ConeGeometry(0.3, 0.95, 20, 1, true), new T.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false })), bl = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0x4f86ff, transparent: true, opacity: 0.75, depthWrite: false }));
      o.position.y = 0.75; i.position.y = 0.5; bl.scale.set(0.45, 0.2, 0.45); bl.position.y = 0.05; g.add(o); g.add(i); g.add(bl); g.visible = false;
      return { g: g, set: function (k, clock) { g.visible = k > 0.03; var f = k * (0.9 + 0.1 * Math.sin(clock * 20) + 0.05 * Math.sin(clock * 33)); g.scale.set(0.8 + 0.2 * f, Math.max(0.01, f * 1.2), 0.8 + 0.2 * f); g.rotation.y = clock * 2; } };
    }
    /* ═══ 4. CHEMICAL PROPERTIES ═══ */
    var RXE = { burn: ['2CH₃OH + 3O₂ → 2CO₂ + 4H₂O + heat', 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O + heat', '2C₃H₇OH + 9O₂ → 6CO₂ + 8H₂O + heat', 'C₄H₉OH + 6O₂ → 4CO₂ + 5H₂O + heat'], na: ['2CH₃OH + 2Na → 2CH₃ONa + H₂', '2C₂H₅OH + 2Na → 2C₂H₅ONa + H₂', '2C₃H₇OH + 2Na → 2C₃H₇ONa + H₂', '2C₄H₉OH + 2Na → 2C₄H₉ONa + H₂'] };
    var RXS = { key: 'burn', sel: 1, q: 0, S: null }, RXP = null, RXN = ['Methanol', 'Ethanol', 'Propanol', 'Butanol'];
    function readRx() { var f = FAM.alcohol; text('rName', RXN[RXS.sel] + ', ' + f.form(RXS.sel + 1)); text('rEq', RXE[RXS.key][RXS.sel]); text('rGroup', 'Every alcohol contains the –OH group'); text('rSame', RXS.key === 'burn' ? 'All four burn in oxygen to give carbon dioxide, water and heat' : 'All four react with sodium and give off hydrogen gas'); pressed('rx', RXS.key); }
    function buildReact(key) {
      var v = RXV; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-1.9); v.size(6.0); bench(v, 13.5, 4.2, -1.9);
      var XS = [-4.5, -1.5, 1.5, 4.5], items = [], rnd = seeded(17), k, i, hl = [];
      XS.forEach(function (x, q) {
        var nm = plate(RXN[q], 2.4), fp = plate(FAM.alcohol.form(q + 1), 1.8, '#7a3e00'); nm.position.set(x, key === 'burn' ? 2.0 : 2.3, 0); fp.position.set(x, key === 'burn' ? 1.5 : 1.8, 0); nm.userData.label = fp.userData.label = true; v.group.add(nm); v.group.add(fp);
        var g = sprite(v, 0x4ea1ff, 3.0, true); g.position.set(x, -1.0, -0.8); hl.push(g);
        var hb = new T.Mesh(box, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.scale.set(2.4, 3.6, 2.2); hb.position.set(x, 0.0, 0); hb.userData.info = RXN[q] + ' (' + FAM.alcohol.form(q + 1) + '). Tap to see its equation.'; hb.userData.alc = q; v.group.add(hb);
        var it = { x: x };
        if (key === 'burn') {
          var dish = lathe(v, [[0, 0], [0.5, 0.02], [0.9, 0.2], [1.0, 0.45], [1.06, 0.5]], std(0xf4f3ee, { roughness: 0.35, side: T.DoubleSide }), x, -1.8, 0, 36); dish.castShadow = true;
          it.liq = liquid(v, 0xcfe4f5, 0.75, x, -1.62, 0, 0.9, 0.2, 0x000000); it.fl = flameMesh(v, x, -1.35); it.w = wisps(v, 7, 0xd8dde3, 0.3, 1.0);
        } else {
          var rk = mesh(v, box, std(0x5b4636, { roughness: 0.7 }), V(x, -1.7, 0)); rk.scale.set(1.5, 0.2, 1.5);
          var gl = lathe(v, tubePts(0.62, 3.0, false), GL, x, -1.6, 0, 32); gl.renderOrder = 3; lathe(v, tubePts(0.59, 1.9, true), new T.MeshPhysicalMaterial({ color: 0xdcebf8, roughness: 0.05, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false }), x, -1.57, 0, 32);
          it.na = mesh(v, box, std(0xd4d8de, { metalness: 0.8, roughness: 0.25, emissive: 0x222222 }), V(x, 4, 0)); it.na.scale.set(0.3, 0.22, 0.26); it.bubs = []; for (i = 0; i < 14; i++) { var b = new T.Mesh(bub, rxBub); b.scale.setScalar(0.7 + rnd() * 0.6); b.visible = false; v.group.add(b); it.bubs.push({ m: b, s: rnd(), dx: (rnd() - 0.5) * 0.5, dz: (rnd() - 0.5) * 0.5 }); }
          it.fz = sprite(v, 0xffffff, 1.4, true); it.fz.position.set(x, -0.9, 0);
        }
        items.push(it);
      });
      return {
        dur: 14, apply: function (t, dt, clock) {
          hl.forEach(function (g, q) { g.visible = RXS.sel === q; g.material.opacity = 0.3 + 0.08 * Math.sin(clock * 3); });
          items.forEach(function (it, q) {
            if (key === 'burn') {
              var on = ease((t - 0.14) / 0.12) * (1 - ease((t - 0.8) / 0.14)), fl = on * (0.88 + 0.12 * Math.sin(clock * 9 + q));
              it.fl.set(fl, clock); it.liq.scale.y = Math.max(0.02, 0.2 * (1 - 0.8 * ease((t - 0.18) / 0.62))); it.liq.position.y = -1.72 + it.liq.scale.y / 2;
              it.w.update(V(it.x, -0.2, 0), V(0, 1, 0), 2.0, 0.5, on, clock, 0.22);
            } else {
              var drop = ease((t - 0.1) / 0.14), act = ease((t - 0.24) / 0.1) * (1 - ease((t - 0.82) / 0.14)), nx = it.x + 0.12 * Math.sin(clock * 3 + q) * act;
              it.na.position.set(nx, mix(3.4, -1.0 + 0.05 * Math.sin(clock * 11 + q), drop), 0.08 * Math.cos(clock * 2.4 + q) * act); it.na.rotation.set(clock * 2 * act, clock * 3 * act, 0); it.na.scale.setScalar(1 - 0.5 * ease((t - 0.3) / 0.55)); it.na.visible = t > 0.06;
              it.bubs.forEach(function (b) { var u = (clock * 0.55 + b.s) % 1; b.m.visible = act > 0.05; b.m.position.set(it.x + b.dx * (0.3 + u) * 0.8, -0.95 + u * 1.3, b.dz * (0.3 + u) * 0.8); });
              it.fz.visible = act > 0.05; it.fz.material.opacity = 0.35 * act;
            }
          });
          RXV.cap(key === 'burn' ? (t < 0.14 ? 'Four alcohols are placed in dishes. Every one of them contains the –OH group.' : t < 0.3 ? 'A flame is brought near. All four alcohols catch fire.' : t < 0.8 ? 'Each alcohol burns in oxygen and forms carbon dioxide and water, and gives out heat.' : 'All members of the series burn in the same way.')
            : (t < 0.12 ? 'Four alcohols are placed in test tubes.' : t < 0.3 ? 'A small piece of sodium is dropped into each tube.' : t < 0.82 ? 'Bubbles of hydrogen gas rise from every tube. All four alcohols react with sodium in the same way.' : 'The same functional group gives the same reaction.'));
        }
      };
    }
    function loadReact() { RXS.S = buildReact(RXS.key); RXP.t = 0; readRx(); }
    $$('[data-rx]').forEach(function (b) { b.onclick = function () { RXP.manual(); RXS.key = b.dataset.rx; loadReact(); RXP.restart(); }; });
    RXV.onTap = function (o) { if (o.userData.alc === undefined) return; RXP.manual(); RXS.sel = o.userData.alc; readRx(); };
    RXP = Player(RXV, 'rx', { dur: function () { return RXS.S ? RXS.S.dur : 14; }, apply: function (t, dt, c) { RXS.S.apply(t, dt, c); }, next: function () { RXS.key = RXS.key === 'burn' ? 'na' : 'burn'; RXS.sel = (RXS.sel + 1) % 4; loadReact(); RXP.restart(); } });
    RXV.setIntro('Drag to rotate · tap a vessel to see its equation · choose a reaction');
    loadReact();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
