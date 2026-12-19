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

  var views = {}, active = 'crust';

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

    views.crust = new View('crust'); views.ore = new View('ore'); views.react = new View('react'); views.ident = new View('ident');
    var hitMat = new T.MeshBasicMaterial({ visible: false });
    function lumpy(geo, amt, seed) { var p = geo.attributes.position, r = seeded(seed), v = new T.Vector3(); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var k = 1 + (r() - 0.5) * amt; p.setXYZ(i, v.x * k, v.y * k, v.z * k); } geo.computeVertexNormals(); return geo; }
    var G = { cube: new T.BoxGeometry(0.85, 0.85, 0.85), ico: new T.IcosahedronGeometry(0.6, 0), rhomb: new T.OctahedronGeometry(0.7, 0), tetra: new T.TetrahedronGeometry(0.78, 0), nugget: lumpy(new T.IcosahedronGeometry(0.62, 1), 0.5, 5), cluster: new T.IcosahedronGeometry(0.58, 1), dodec: new T.DodecahedronGeometry(0.7, 0) };
    var ORE = {
      bauxite: { n: 'Bauxite', f: 'Al₂O₃', m: 'Aluminium', type: 'oxide', pc: 52.9, col: 0xb5603a, metal: 0.1, rough: 0.8, shape: 'cluster' },
      haematite: { n: 'Haematite', f: 'Fe₂O₃', m: 'Iron', type: 'oxide', pc: 69.9, col: 0x6b2b2b, metal: 0.8, rough: 0.3, shape: 'ico' },
      cinnabar: { n: 'Cinnabar', f: 'HgS', m: 'Mercury', type: 'sulphide', pc: 86.2, col: 0xd62828, metal: 0.2, rough: 0.35, shape: 'rhomb' },
      galena: { n: 'Galena', f: 'PbS', m: 'Lead', type: 'sulphide', pc: 86.6, col: 0x9aa3b0, metal: 0.95, rough: 0.25, shape: 'cube' },
      zincblende: { n: 'Zinc blende', f: 'ZnS', m: 'Zinc', type: 'sulphide', pc: 67.1, col: 0xb59a4a, metal: 0.3, rough: 0.35, shape: 'tetra' },
      malachite: { n: 'Malachite', f: 'CuCO₃·Cu(OH)₂', m: 'Copper', type: 'carbonate', pc: 57.4, col: 0x2fa36b, metal: 0.1, rough: 0.5, shape: 'cluster' },
      rocksalt: { n: 'Rock salt', f: 'NaCl', m: 'Sodium', type: 'chloride', pc: 39.3, col: 0xf2f2ee, metal: 0, rough: 0.4, shape: 'cube' },
      gold: { n: 'Native gold', f: 'Au', m: 'Gold', type: 'native', pc: 100, col: 0xffc933, metal: 1, rough: 0.22, shape: 'nugget' },
      sea: { n: 'Sea water', f: 'NaCl, MgCl₂', m: 'Sodium and magnesium', type: 'chloride', pc: 0, col: 0x3d8fd6, metal: 0, rough: 0.3, shape: 'cube' }
    };
    var TYPEN = { native: 'Free (native) metal', oxide: 'Oxide', sulphide: 'Sulphide', carbonate: 'Carbonate', chloride: 'Chloride' };
    var METALCOL = { Aluminium: 0xc3c8d0, Iron: 0x8d949e, Mercury: 0xd9dde4, Lead: 0x7b8594, Zinc: 0xa8b4c4, Copper: 0xc77c4a, Sodium: 0xe3e6ec, Gold: 0xffc933, Silver: 0xe8ecf1 };
    function cluster(o, n, spread, size, rnd) {
      var g = new T.Group(), mat = std(o.col, { metalness: o.metal, roughness: o.rough, flatShading: true }), geo = G[o.shape];
      for (var i = 0; i < n; i++) {
        var m = new T.Mesh(geo, mat), a = rnd() * 6.283, r = Math.sqrt(rnd()) * spread, s = size * (0.55 + rnd() * 0.9);
        m.position.set(Math.cos(a) * r, (rnd() - 0.3) * spread * 0.9, Math.sin(a) * r * 0.7); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); m.scale.setScalar(s); m.castShadow = true; g.add(m);
      }
      return g;
    }

    /* ═══ 1. METALS IN THE CRUST ═══ */
    var CV = views.crust, C = { deps: [], ft: 'all', sel: -1, list: [], cur: -2, dots: [] };
    var CD = [
      ['gold', -4.3, -0.05, 'Gold is so unreactive that it is found free, as nuggets, in rocks and river sand.'],
      ['bauxite', -2.8, 0.75, 'Aluminium is very reactive, so it occurs combined, as aluminium oxide in bauxite.'],
      ['zincblende', -2.8, -1.65, 'Zinc occurs combined, as zinc sulphide in zinc blende.'],
      ['haematite', -1.2, -0.65, 'Iron occurs combined, as iron oxide in haematite.'],
      ['malachite', 0.2, 0.15, 'Copper occurs as a carbonate in malachite, and also as sulphides.'],
      ['rocksalt', -0.6, -1.65, 'Sodium is very reactive. It is found as sodium chloride in rock salt.'],
      ['galena', 1.3, -1.65, 'Lead occurs combined, as lead sulphide in galena.'],
      ['cinnabar', 1.5, -0.65, 'Mercury occurs combined, as mercury sulphide in cinnabar.'],
      ['sea', 3.8, 0.85, 'Sea water holds dissolved salts such as sodium chloride and magnesium chloride.']
    ];
    function buildCrust() {
      var v = CV, rnd = seeded(7); v.clear(); C.deps = []; C.dots = []; v.group.position.set(0, -0.1, 0); v.setFloor(-2.3); v.size(5.8);
      function layer(x0, x1, y0, y1, col) { var m = mesh(v, box, std(col, { roughness: 0.92 }), V((x0 + x1) / 2, (y0 + y1) / 2, 0)); m.scale.set(x1 - x0, y1 - y0, 3.4); m.castShadow = m.receiveShadow = true; return m; }
      var LY = [[-2.2, -1.1, 0xa88e7e], [-1.1, -0.3, 0xcbc3ad], [-0.3, 0.5, 0xd5b585], [0.5, 1.0, 0xa6774c], [1.0, 1.25, 0x5f8f3c]];
      LY.forEach(function (l, i) { layer(-5, 2.6, l[0], l[1], l[2]); if (i < 3) layer(2.6, 5, l[0], l[1], l[2]); });
      for (var i = 0; i < 150; i++) { var y = -2.15 + rnd() * 3.35, x = -4.9 + rnd() * 9.8; if (x > 2.6 && y > 0.45) continue; var s = 0.05 + rnd() * 0.07, m = mesh(v, box, std(0x000000, { roughness: 1 }), V(x, y, 1.7)); m.material.color.setHSL(0.08, 0.2, 0.3 + rnd() * 0.45); m.scale.set(s * 1.6, s, 0.05); }
      var sea = mesh(v, box, new T.MeshPhysicalMaterial({ color: 0x3d8fd6, roughness: 0.05, transparent: true, opacity: 0.38, depthWrite: false, envMapIntensity: 1.4 }), V(3.8, 0.875, 0)); sea.scale.set(2.4, 0.75, 3.4);
      for (i = 0; i < 28; i++) { var d = mesh(v, sphere, std(i % 2 ? 0x39b36b : 0xe8a33d, { roughness: 0.3 }), V(0, 0, 0), 0.075); d.userData.base = V(2.9 + rnd() * 1.8, 0.62 + rnd() * 0.5, (rnd() - 0.5) * 3); d.userData.ph = rnd() * 6; C.dots.push(d); }
      CD.forEach(function (c, k) {
        var o = ORE[c[0]], g = new T.Group(), D = { key: c[0], o: o, cap: c[3], g: g, y: c[2], s: 1 };
        if (c[0] === 'sea') { g.position.set(c[1], c[2], 1.0); } else { g.position.set(c[1], c[2], 1.62); g.add(cluster(o, c[0] === "gold" ? 4 : 9, 0.4, 0.3, seeded(k + 3))); }
        D.glow = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: 0xffe08a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); D.glow.scale.setScalar(1.9); D.glow.visible = false; D.glow.position.z = 0.2; g.add(D.glow);
        var pl = plate(o.n, 1.45); pl.position.set(0, 0.62, 0.1); pl.userData.label = true; g.add(pl);
        v.group.add(g);
        var h = new T.Mesh(sphere, hitMat); h.position.set(c[1], c[2], c[0] === 'sea' ? 1.0 : 1.62); h.scale.setScalar(c[0] === 'sea' ? 1.1 : 0.62); h.userData.info = o.n + ' · ' + o.f; h.userData.dep = k; v.group.add(h);
        C.deps.push(D);
      });
      setCList();
    }
    function setCList() { C.list = []; C.deps.forEach(function (D, i) { if (C.ft === 'all' || D.o.type === C.ft) C.list.push(i); }); }
    CV.onTap = function (o) { if (o.userData.dep === undefined) return; CP.manual(); C.sel = o.userData.dep; };
    var CP = Player(CV, 'cr', {
      dur: function () { return Math.max(1, C.list.length) * 3.6; }, next: function () { CP.restart(); },
      apply: function (t, dt, clock) {
        var N = C.list.length, cur = C.sel >= 0 ? C.sel : (N ? C.list[Math.min(N - 1, Math.floor(t * N * 0.9999))] : -1);
        C.deps.forEach(function (D, i) {
          var inl = C.list.indexOf(i) >= 0, hi = i === cur, tg = !inl ? 0.5 : hi ? 1.3 : 1, pulse = hi ? 0.5 + 0.25 * Math.sin(clock * 5) : 0;
          D.s += (tg - D.s) * Math.min(1, dt * 6); D.g.scale.setScalar(D.s); D.glow.visible = pulse > 0.02; D.glow.material.opacity = pulse;
        });
        C.dots.forEach(function (d) { var b = d.userData.base, p = d.userData.ph; d.position.set(b.x + 0.1 * Math.sin(clock * 1.1 + p), b.y + 0.06 * Math.sin(clock * 1.7 + p), b.z + 0.1 * Math.cos(clock * 0.9 + p)); });
        if (cur >= 0) {
          var D = C.deps[cur]; CV.cap(D.cap);
          if (cur !== C.cur) { C.cur = cur; text('cName', D.o.n); text('cForm', D.o.f); text('cMetal', D.o.m); text('cType', TYPEN[D.o.type]); }
        }
      }
    });
    $$('[data-ft]').forEach(function (b) { b.onclick = function () { C.ft = b.dataset.ft; pressed('ft', C.ft); C.sel = -1; C.cur = -2; setCList(); CP.t = 0; CP.playing = true; }; });
    CV.setIntro('Drag to rotate · scroll or pinch to zoom · tap a deposit to read about it');
    buildCrust();

    /* ═══ 2. MINERAL, ORE AND GANGUE ═══ */
    var OV = views.ore, O = { key: 'bauxite', pct: 40, N: 150, g: [], hull: null, hammer: null, seq: 0, plates: [], perm: [], gm: [] };
    var OSEQ = [['bauxite', 40], ['bauxite', 10], ['haematite', 40], ['cinnabar', 35], ['galena', 40], ['malachite', 40]];
    var GANGUE = [0xb9a58a, 0x9c8f7c, 0xc8bfae, 0x8a8173, 0xa89577], ORE_MIN = 20;
    function buildOre() {
      var v = OV, o = ORE[O.key], rnd = seeded(11); v.clear(); O.g = []; v.group.position.set(0, -0.2, 0); v.setFloor(-1.95); v.size(5.3);
      var tb = mesh(v, box, std(0x7a5c3e, { roughness: 0.8 }), V(0, -1.95, 0)); tb.scale.set(9.4, 0.16, 3.8); tb.receiveShadow = true;
      [-3, 3].forEach(function (x) {
        var b = new T.Mesh(new T.CylinderGeometry(1.3, 1.0, 0.4, 28, 1, true), std(0xaab4c2, { metalness: 0.8, roughness: 0.35, side: T.DoubleSide })); b.position.set(x, -1.7, 0); v.group.add(b);
        var bt = new T.Mesh(new T.CylinderGeometry(1.0, 1.0, 0.06, 28), steel); bt.position.set(x, -1.86, 0); v.group.add(bt);
      });
      O.hull = new T.Mesh(lumpy(new T.IcosahedronGeometry(1, 2), 0.18, 9), std(0x8a7f70, { flatShading: true, roughness: 0.95, transparent: true, opacity: 0.3, depthWrite: false })); O.hull.scale.set(1.85, 1.3, 1.3); O.hull.position.set(0, -0.5, 0); v.group.add(O.hull);
      var hg = new T.Group(); hg.position.set(2.2, 1.6, 0); var rod = new T.Mesh(box, std(0x8b5a2b)); rod.scale.set(0.12, 2.3, 0.12); rod.position.y = -1.15; hg.add(rod);
      var head = new T.Mesh(box, metalMat(0x7e8794, 0.3)); head.scale.set(0.9, 0.5, 0.5); head.position.y = -2.3; hg.add(head); head.castShadow = true; v.group.add(hg); O.hammer = hg;
      O.perm = []; for (var i = 0; i < O.N; i++) O.perm.push(i); for (i = O.N - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), q = O.perm[i]; O.perm[i] = O.perm[j]; O.perm[j] = q; }
      O.oreMat = std(o.col, { metalness: o.metal, roughness: o.rough, flatShading: true });
      O.gm = GANGUE.map(function (c) { return std(c, { roughness: 0.95, flatShading: true }); });
      O.oreGeo = G[o.shape === 'cluster' ? 'ico' : o.shape];
      for (i = 0; i < O.N; i++) {
        var a = rnd() * 6.283, u = rnd() * 2 - 1, r = Math.cbrt(rnd()), sr = Math.sqrt(1 - u * u), s = 0.13 + rnd() * 0.06, gr = { s: s, gi: Math.floor(rnd() * 5), rot: [rnd() * 3, rnd() * 3, rnd() * 3], lump: V(r * sr * Math.cos(a) * 1.5, r * u * 1.0 - 0.5, r * sr * Math.sin(a) * 1.0), tray: V(-2.3 + (i % 15) * 0.33 + (rnd() - 0.5) * 0.12, -1.8 + s * 0.4, -1.25 + Math.floor(i / 15) * 0.27 + (rnd() - 0.5) * 0.1) };
        gr.m = new T.Mesh(G.dodec, O.gm[gr.gi]); gr.m.castShadow = true; gr.m.rotation.set(gr.rot[0], gr.rot[1], gr.rot[2]); gr.m.scale.setScalar(s * 1.2); v.group.add(gr.m); O.g.push(gr);
      }
      O.plates = [[-3, 'Ore mineral'], [3, 'Gangue']].map(function (p) { var pl = plate(p[1], 1.9); pl.position.set(p[0], -0.55, 0); pl.userData.label = true; v.group.add(pl); return pl; });
      assignOre();
    }
    function assignOre() {
      var cnt = Math.round(O.N * O.pct / 100), oi = 0, gi = 0, rank = []; O.perm.forEach(function (idx, k) { rank[idx] = k; });
      O.g.forEach(function (gr, i) {
        gr.ore = rank[i] < cnt; var k = gr.ore ? oi++ : gi++, cx = gr.ore ? -3 : 3, layer = Math.floor(k / 48), kk = k % 48, r = 0.14 * Math.sqrt(kk), a = kk * 2.4;
        gr.pile = V(cx + r * Math.cos(a), -1.72 + layer * 0.24 + Math.max(0, 0.22 - 0.15 * r) + gr.s * 0.5, r * Math.sin(a));
        gr.m.geometry = gr.ore ? O.oreGeo : G.dodec; gr.m.material = gr.ore ? O.oreMat : O.gm[gr.gi]; gr.m.scale.setScalar(gr.s * (gr.ore ? 1.25 : 1.2));
      });
      var o = ORE[O.key], isOre = O.pct >= ORE_MIN;
      text('oMin', o.n + ' · ' + o.f); text('oMetal', o.pc.toFixed(1) + '% ' + o.m.toLowerCase() + ' by mass'); text('oGangue', 'Sand and earthy matter');
      text('oVerdict', isOre ? 'Ore: the metal can be obtained profitably' : 'Mineral only: too little for profitable extraction');
      var sl = $('#oreRich'); sl.value = O.pct; fillRange(sl); text('oreRichOut', O.pct + '%'); pressed('ore', O.key);
    }
    var OP = Player(OV, 'or', {
      dur: function () { return 10; },
      next: function () { O.seq = (O.seq + 1) % OSEQ.length; var q = OSEQ[O.seq]; if (q[0] !== O.key) { O.key = q[0]; O.pct = q[1]; buildOre(); } else { O.pct = q[1]; assignOre(); } OP.restart(); },
      apply: function (t, dt, clock) {
        var a = ease((t - 0.22) / 0.25), b = ease((t - 0.58) / 0.3), th = clock * 0.5 * (1 - a), c = Math.cos(th), s = Math.sin(th);
        O.hull.rotation.y = th; O.hull.material.opacity = 0.3 * (1 - a); O.hull.visible = a < 0.98;
        var hs = clamp((t - 0.12) / 0.14, 0, 1); O.hammer.visible = t < 0.3; O.hammer.rotation.z = hs > 0 && hs < 1 ? Math.abs(Math.sin(hs * 9.42)) * 0.9 : 0.9;
        O.g.forEach(function (gr) {
          var lx = gr.lump.x * c + gr.lump.z * s, lz = -gr.lump.x * s + gr.lump.z * c, x = lx * (1 - a) + gr.tray.x * a, y = gr.lump.y * (1 - a) + gr.tray.y * a, z = lz * (1 - a) + gr.tray.z * a;
          var X = x * (1 - b) + gr.pile.x * b, Y = y * (1 - b) + gr.pile.y * b + Math.sin(b * Math.PI) * 0.9, Z = z * (1 - b) + gr.pile.z * b; gr.m.position.set(X, Y, Z);
        });
        O.plates.forEach(function (p) { p.visible = b > 0.6; });
        OV.cap(t < 0.2 ? 'A rock from the crust: grains of the mineral are mixed with earthy matter.' : t < 0.55 ? 'The rock is crushed into small pieces.' : t < 0.9 ? 'The mineral grains are separated from the gangue.' : (O.pct >= ORE_MIN ? 'Enough metal compound: this mineral is an ore. The rest is gangue.' : 'Very little mineral: not enough to be an ore.'));
      }
    });
    $$('[data-ore]').forEach(function (b) { b.onclick = function () { OP.manual(); O.key = b.dataset.ore; buildOre(); OP.restart(); }; });
    $('#oreRich').oninput = function () { OP.manual(); O.pct = +this.value; assignOre(); OP.playing = false; OP.t = 1; };
    OV.setIntro('Drag to rotate · scroll or pinch to zoom · move the slider to change how much mineral the rock holds');
    buildOre();

    /* ═══ 3. REACTIVITY AND OCCURRENCE ═══ */
    var RV = views.react, R = { items: [], f: 'all', sel: -1, cur: -2 };
    var RM = [
      ['K', 'Potassium', 1.0, 0, 'Combined only: chloride and other salts', 'Salt beds and sea water (KCl)', 0xd7dbe2, 0xe9e4d3],
      ['Na', 'Sodium', 0.95, 0, 'Combined only: chloride', 'Rock salt and sea water (NaCl)', 0xd7dbe2, 0xf2f2ee],
      ['Ca', 'Calcium', 0.88, 0, 'Combined only: carbonate and sulphate', 'Limestone and marble (CaCO₃)', 0xd7dbe2, 0xe8e6df],
      ['Mg', 'Magnesium', 0.8, 0, 'Combined only: carbonate and chloride', 'Magnesite (MgCO₃) and sea water', 0xd7dbe2, 0xdcdcd4],
      ['Al', 'Aluminium', 0.72, 0, 'Combined only: oxide', 'Bauxite (Al₂O₃)', 0xc3c8d0, 0xb5603a],
      ['Zn', 'Zinc', 0.6, 0, 'Combined: sulphide and carbonate', 'Zinc blende (ZnS)', 0xa8b4c4, 0xc5b667],
      ['Fe', 'Iron', 0.5, 0, 'Combined: oxide', 'Haematite (Fe₂O₃)', 0x8d949e, 0x7a3a2e],
      ['Pb', 'Lead', 0.42, 0, 'Combined: sulphide', 'Galena (PbS)', 0x7b8594, 0x6e7886],
      ['Cu', 'Copper', 0.2, 1, 'Mostly combined (sulphide, carbonate), a little free', 'Copper pyrites and malachite', 0xc77c4a, 0x2fa36b],
      ['Ag', 'Silver', 0.1, 1, 'Mostly combined (sulphide), a little free', 'Argentite (Ag₂S)', 0xe8ecf1, 0x4a4a55],
      ['Au', 'Gold', 0, 2, 'Free (native) metal', 'Nuggets and river sand', 0xffc933, 0xffffff]
    ];
    function buildReact() {
      var v = RV; v.clear(); R.items = []; v.group.position.set(0, -0.2, 0); v.setFloor(-1.9); v.size(5.6);
      var base = mesh(v, box, dark, V(0, -1.95, 0)); base.scale.set(12.4, 0.2, 2.2); base.receiveShadow = true;
      RM.forEach(function (m, i) {
        var x = (i - 5) * 1.05, h = 0.6 + m[2] * 2.6, top = -1.85 + h, col = new T.Color(0xf2b01e).lerp(new T.Color(0xd64545), m[2]);
        var pm = std(col.getHex(), { roughness: 0.5, transparent: true }), pil = mesh(v, box, pm, V(x, -1.85 + h / 2, 0)); pil.scale.set(0.8, h, 0.8); pil.castShadow = true;
        var mm = std(m[6], { metalness: 1, roughness: 0.25, envMapIntensity: 1.3 }), sp = new T.Mesh(sphere, mm); sp.position.set(x, top + 0.42, 0); sp.scale.setScalar(0.34); sp.castShadow = true; sp.userData.info = m[1] + ' · ' + m[4]; sp.userData.rx = i; v.group.add(sp);
        var shell = new T.Mesh(sphere, new T.MeshPhysicalMaterial({ color: m[7], roughness: 0.6, transparent: true, opacity: 0, depthWrite: false })); shell.position.copy(sp.position); shell.scale.setScalar(0.47); v.group.add(shell);
        var gl = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: 0xfff0a0, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); gl.position.copy(sp.position); gl.scale.setScalar(1.7); gl.visible = false; v.group.add(gl);
        var pl = plate(m[0], 0.9); pl.position.set(x, -2.35, 0.9); pl.userData.label = true; v.group.add(pl);
        R.items.push({ m: m, sp: sp, mm: mm, shell: shell, gl: gl, pm: pm, y0: top + 0.42, s: 1, mcol: new T.Color(m[6]), ccol: new T.Color(m[7]), op: 1 });
      });
      var a = plate('Most reactive', 1.9); a.position.set(-5.2, 3.0, 0); a.userData.label = true; v.group.add(a);
      var b = plate('Least reactive', 1.9); b.position.set(5.2, 1.0, 0); b.userData.label = true; v.group.add(b);
    }
    function inFilter(i) { var f = RM[i][3]; return R.f === 'all' || (R.f === 'free' ? f > 0 : f < 2); }
    RV.onTap = function (o) { if (o.userData.rx === undefined) return; RP.manual(); R.sel = o.userData.rx; };
    var RP = Player(RV, 'rx', {
      dur: function () { return 14; }, next: function () { RP.restart(); },
      apply: function (t, dt, clock) {
        var list = []; RM.forEach(function (m, i) { if (inFilter(i)) list.push(i); });
        var cur = R.sel >= 0 ? R.sel : list[Math.min(list.length - 1, Math.floor(t * list.length * 0.9999))], tt = t * 1.25;
        R.items.forEach(function (it, i) {
          var react = it.m[2], sh = react < 0.05 ? 0 : clamp((tt - (1 - react) * 1.1) / 0.25, 0, 1), hi = i === cur, vis = inFilter(i);
          it.shell.material.opacity = 0.78 * sh * (vis ? 1 : 0.3); it.mm.color.copy(it.mcol).lerp(it.ccol, sh * 0.55);
          it.s += ((hi ? 1.3 : 1) - it.s) * Math.min(1, dt * 6); it.sp.scale.setScalar(0.34 * it.s); it.shell.scale.setScalar(0.47 * it.s);
          it.op += ((vis ? 1 : 0.25) - it.op) * Math.min(1, dt * 6); it.pm.opacity = it.op;
          var pulse = hi ? 0.45 + 0.2 * Math.sin(clock * 5) : (it.m[3] === 2 ? 0.25 + 0.2 * Math.sin(clock * 3 + i) : 0); it.gl.visible = pulse > 0.02 && vis; it.gl.material.opacity = pulse;
        });
        var it = R.items[cur], m = it.m; RV.cap(m[1] + ': ' + m[4].toLowerCase() + '.');
        if (cur !== R.cur) { R.cur = cur; text('rName', m[1] + ' (' + m[0] + ')'); text('rRank', 'Position ' + (cur + 1) + ' of 11'); text('rForm', m[4]); text('rWhere', m[5]); }
      }
    });
    $$('[data-rf]').forEach(function (b) { b.onclick = function () { R.f = b.dataset.rf; pressed('rf', R.f); R.sel = -1; R.cur = -2; RP.t = 0; RP.playing = true; }; });
    RV.setIntro('Drag to rotate · scroll or pinch to zoom · tap a metal · the time slider shows how long it has spent in the crust');
    buildReact();

    /* ═══ 4. IDENTIFY THE ORE ═══ */
    var IV = views.ident, I = { keys: ['bauxite', 'haematite', 'cinnabar', 'galena', 'zincblende', 'malachite', 'rocksalt'], qi: -1, key: null, correct: '', score: 0, asked: 0, tried: false, done: false, auto: true, hold: 0, grp: null, ingot: null, spin: 0, ing: 0 };
    var POOL = ['Aluminium', 'Iron', 'Mercury', 'Lead', 'Zinc', 'Copper', 'Sodium', 'Gold', 'Silver'];
    function newQ() {
      I.qi = (I.qi + 1) % I.keys.length; I.key = I.keys[I.qi]; var o = ORE[I.key]; I.correct = o.m; I.tried = false; I.done = false; I.hold = 0; I.ing = 0;
      var rnd = seeded(I.qi * 7 + I.asked * 13 + 3), opts = [o.m], pool = POOL.filter(function (x) { return x !== o.m; });
      while (opts.length < 4) opts.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
      for (var i = 3; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), q = opts[i]; opts[i] = opts[j]; opts[j] = q; }
      $('#idQ').textContent = 'Which metal can be obtained from ' + o.n.toLowerCase() + '?';
      $('#idOpts').innerHTML = opts.map(function (m) { return '<button class="btn" data-ans="' + m + '">' + m + '</button>'; }).join(' ');
      $$('[data-ans]').forEach(function (b) { b.onclick = function () { if (I.auto) { I.auto = false; toggle($('#idAuto'), false, 'Autoplay demo'); } answer(b.dataset.ans); }; });
      text('idFb', 'Look at the crystal and choose the metal.'); text('idType', '—'); text('idForm', '—'); text('idUse', '—'); I.asked++;
      buildIdent();
    }
    function buildIdent() {
      var v = IV, o = ORE[I.key]; v.clear(); v.group.position.set(0, -0.2, 0); v.setFloor(-1.7); v.size(4.3);
      var ped = new T.Mesh(new T.CylinderGeometry(1.7, 1.9, 0.5, 40), std(0x2b3440, { metalness: 0.5, roughness: 0.4 })); ped.position.set(-1.2, -1.45, 0); ped.receiveShadow = true; v.group.add(ped);
      I.grp = new T.Group(); I.grp.position.set(-1.2, -0.7, 0); v.group.add(I.grp); I.grp.add(cluster(o, 16, 0.9, 0.5, seeded(21 + I.qi)));
      var pl = plate(o.n, 2.3); pl.position.set(-1.2, 1.35, 0); pl.userData.label = true; v.group.add(pl);
      var im = std(METALCOL[o.m] || 0xcccccc, { metalness: 1, roughness: 0.25, envMapIntensity: 1.3 }); I.ingot = new T.Mesh(box, im); I.ingot.position.set(2.1, -1.0, 0); I.ingot.scale.set(0.001, 0.001, 0.001); I.ingot.castShadow = true; v.group.add(I.ingot);
      I.ipl = plate(o.m, 1.7); I.ipl.position.set(2.1, 0.1, 0); I.ipl.visible = false; v.group.add(I.ipl);
    }
    function answer(m) {
      if (I.done) return; var o = ORE[I.key];
      $$('[data-ans]').forEach(function (b) { if (b.dataset.ans === m) b.setAttribute('aria-pressed', m === I.correct ? 'true' : 'false'); });
      if (m === I.correct) {
        I.done = true; I.hold = 0; if (!I.tried) I.score++; text('idScore', I.score + ' of ' + I.asked);
        text('idFb', '✓ Correct. ' + o.n + ' is a' + (o.type === 'oxide' ? 'n ' : ' ') + TYPEN[o.type].toLowerCase() + ' ore of ' + o.m.toLowerCase() + '.'); text('idType', TYPEN[o.type]); text('idForm', o.f); text('idUse', o.m); I.ipl.visible = true;
      } else { I.tried = true; text('idFb', '✗ Not that one. Hint: ' + o.n + ' is ' + (o.type === 'oxide' ? 'an ' : 'a ') + TYPEN[o.type].toLowerCase() + ' ore.'); }
    }
    IV.tick = function (dt) {
      I.spin += dt; I.grp.rotation.y = I.spin * 0.6; I.hold += dt;
      if (I.auto) { if (!I.done && I.hold > 2.6) { answer(I.correct); } else if (I.done && I.hold > 3.8) newQ(); }
      I.ing += ((I.done ? 1 : 0) - I.ing) * Math.min(1, dt * 5); I.ingot.scale.set(1.3 * I.ing + 0.001, 0.4 * I.ing + 0.001, 0.7 * I.ing + 0.001);
      IV.cap(I.done ? ORE[I.key].n + ' (' + ORE[I.key].f + ') gives ' + ORE[I.key].m.toLowerCase() + '.' : 'Which metal is found in this ore?');
    };
    $('#idNext').onclick = function () { if (I.auto) { I.auto = false; toggle($('#idAuto'), false, 'Autoplay demo'); } newQ(); };
    $('#idAuto').onclick = function () { I.auto = !I.auto; toggle(this, I.auto, 'Autoplay demo'); I.hold = 0; };
    IV.setIntro('Drag to rotate · scroll or pinch to zoom · choose the metal that the ore gives');
    text('idScore', '0 of 0'); newQ();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
