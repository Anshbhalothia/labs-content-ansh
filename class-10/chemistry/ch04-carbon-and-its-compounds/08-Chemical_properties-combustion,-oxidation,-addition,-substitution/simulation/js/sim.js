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

  var views = {}, active = 'combust';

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
      Cl: { r: 0.6, c: 0x3bb273, n: 'Chlorine atom: it forms one bond.' }
    };
    function blen(a, b, o) { var s = [a, b].sort().join('-'); if (s === 'C-C') return o === 3 ? 1.22 : o === 2 ? 1.36 : 1.5; if (s === 'C-H') return 1.05; if (s === 'C-O') return o === 2 ? 1.24 : 1.38; if (s === 'H-O') return 0.98; if (s === 'C-Cl') return 1.8; return 1.4; }
    function Nd(e, o, k, opt) { var n = { e: e, o: o, k: k || [] }; if (opt) for (var q in opt) n[q] = opt[q]; return n; }
    /* Build the 3D coordinates of a molecule from a small tree. withG = false leaves out the functional-group atoms. */
    function gtree(root, withG) {
      var atoms = [], bonds = [];
      function walk(node, id, pos, a, side, po, planarPar, par) {
        var kids = []; (node.k || []).forEach(function (c, i) { if (withG || !c.grp) kids.push({ n: c, i: i }); });
        var e = node.e, used = po; kids.forEach(function (c) { used += c.n.o; });
        atoms.push({ id: id, e: e, p: pos.clone(), hl: !!node.hl, g: !!node.grp, par: par });
        var slots = [], pri = [], planar = false, nH = 0, i;
        if (e === 'C') {
          nH = 4 - used; var dbl = po === 2 || kids.some(function (c) { return c.n.o === 2; }), trp = po === 3 || kids.some(function (c) { return c.n.o === 3; });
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
      g.font = '800 54px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText(t, 512, 50); g.fillStyle = fg || '#002147'; g.fillText(t, 512, 50);
      var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false })); sp.scale.set(w, w * 96 / 1024, 1); sp.userData.label = true; return sp;
    }
    function fitSz(ex, minS) { return clamp(Math.max(ex.w * 0.45 + 1.1, ex.h * 0.5 + 3.0), minS || 4.2, 9); }
    function aOrAn(w) { return /^[aeiou]/i.test(w) ? 'an ' : 'a '; }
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
      Br: { r: 0.68, c: 0x9a3b26, n: 'Bromine atom: it forms one bond.' }
    };
    function blen(a, b, o) { var s = [a, b].sort().join('-'); if (s === 'C-C') return o === 3 ? 1.22 : o === 2 ? 1.36 : 1.5; if (s === 'C-H') return 1.05; if (s === 'C-O') return o === 2 ? 1.24 : 1.38; if (s === 'H-O') return 0.98; if (s === 'C-Cl') return 1.8; if (s === 'Br-C') return 1.95; if (s === 'H-H') return 0.9; if (s === 'Cl-Cl') return 2.0; if (s === 'Br-Br') return 2.3; if (s === 'Cl-H') return 1.3; if (s === 'O-O') return 1.25; return 1.4; }
    function Nd(e, o, k, opt) { var n = { e: e, o: o, k: k || [] }; if (opt) for (var q in opt) n[q] = opt[q]; return n; }
    /* Build the 3D coordinates of a molecule from a small tree. withG = false leaves out the functional-group atoms. */
    function gtree(root, withG) {
      var atoms = [], bonds = [];
      function walk(node, id, pos, a, side, po, planarPar, par) {
        var kids = []; (node.k || []).forEach(function (c, i) { if (withG || !c.grp) kids.push({ n: c, i: i }); });
        var e = node.e, used = po; kids.forEach(function (c) { used += c.n.o; });
        atoms.push({ id: id, e: e, p: pos.clone(), hl: !!node.hl, g: !!node.grp, par: par });
        var slots = [], pri = [], planar = false, nH = 0, i;
        if (e === 'C') {
          nH = 4 - used; var dbl = po === 2 || kids.some(function (c) { return c.n.o === 2; }), trp = po === 3 || kids.some(function (c) { return c.n.o === 3; });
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
      g.font = '800 54px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText(t, 512, 50); g.fillStyle = fg || '#002147'; g.fillText(t, 512, 50);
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
      var map = [], usedP = {}, es = ['C', 'H', 'O', 'Cl', 'Br'];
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
    var RXN = {
      combust: [
        { name: 'Methane', R: ['CH4', 'O2', 'O2'], P: ['CO2', 'H2O', 'H2O'], eq: 'CH₄ + 2O₂ → CO₂ + 2H₂O', cond: 'burn in air', kind: 'burn', type: 'Combustion', obs: 'Blue flame; heat and light given out', why: 'A carbon compound burns in oxygen to form carbon dioxide and water, and releases heat and light.' },
        { name: 'Ethanol', R: ['C2H5OH', 'O2', 'O2', 'O2'], P: ['CO2', 'CO2', 'H2O', 'H2O', 'H2O'], eq: 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O', cond: 'burn in air', kind: 'burn', type: 'Combustion', obs: 'Pale blue flame; heat and light given out', why: 'Ethanol burns in oxygen to form carbon dioxide and water, with heat and light.' },
        { name: 'Propane (LPG)', R: ['C3H8', 'O2', 'O2', 'O2', 'O2', 'O2'], P: ['CO2', 'CO2', 'CO2', 'H2O', 'H2O', 'H2O', 'H2O'], eq: 'C₃H₈ + 5O₂ → 3CO₂ + 4H₂O', cond: 'burn in air', kind: 'burn', type: 'Combustion', obs: 'Clean blue flame; a lot of heat', why: 'Propane in LPG burns completely in plenty of oxygen to give carbon dioxide and water.' }
      ],
      oxid: [
        { name: 'Alkaline KMnO₄', R: ['C2H5OH', 'O', 'O'], P: ['CH3COOH', 'H2O'], eq: 'C₂H₅OH + 2[O] → CH₃COOH + H₂O', cond: 'alkaline KMnO₄, heat', type: 'Oxidation', beaker: { c0: 0x7b1fa2, c1: 0xcdb892, o0: 0.85, o1: 0.35, label: 'Purple colour fades' }, obs: 'Purple colour of KMnO₄ disappears', why: 'Ethanol gains oxygen from the oxidising agent and becomes ethanoic acid. Gain of oxygen is oxidation.' },
        { name: 'Acidified K₂Cr₂O₇', R: ['C2H5OH', 'O', 'O'], P: ['CH3COOH', 'H2O'], eq: 'C₂H₅OH + 2[O] → CH₃COOH + H₂O', cond: 'acidified K₂Cr₂O₇, warm', type: 'Oxidation', beaker: { c0: 0xf08a00, c1: 0x2f8f4a, o0: 0.85, o1: 0.85, label: 'Orange turns green' }, obs: 'Orange colour changes to green', why: 'The oxidising agent supplies oxygen, so ethanol is oxidised to ethanoic acid and the orange dichromate turns green.' }
      ],
      addn: [
        { name: 'Ethene + hydrogen', R: ['C2H4', 'H2'], P: ['C2H6'], eq: 'C₂H₄ + H₂ → C₂H₆', cond: 'Ni catalyst', cat: 'Ni catalyst', type: 'Addition', obs: 'Unsaturated ethene becomes saturated ethane', why: 'Hydrogen is added across the double bond. The double bond becomes a single bond, so the product is saturated.' },
        { name: 'Ethene + bromine', R: ['C2H4', 'Br2'], P: ['C2H4Br2'], eq: 'C₂H₄ + Br₂ → C₂H₄Br₂', cond: 'bromine water', type: 'Addition', beaker: { c0: 0xd2691e, c1: 0xdbeaf2, o0: 0.85, o1: 0.3, label: 'Bromine water decolourised' }, obs: 'Brown bromine water is decolourised', why: 'Bromine adds across the double bond, so the brown colour disappears. This is a test for unsaturation.' },
        { name: 'Propene + hydrogen', R: ['C3H6', 'H2'], P: ['C3H8'], eq: 'C₃H₆ + H₂ → C₃H₈', cond: 'Ni catalyst', cat: 'Ni catalyst', type: 'Addition', obs: 'Propene becomes propane', why: 'Hydrogen adds to the carbon-carbon double bond, giving the saturated compound propane.' }
      ],
      subst: [
        { name: 'Methane + chlorine', R: ['CH4', 'Cl2'], P: ['CH3Cl', 'HCl'], eq: 'CH₄ + Cl₂ → CH₃Cl + HCl', cond: 'sunlight', kind: 'sun', type: 'Substitution', obs: 'One H replaced by Cl; HCl formed', why: 'A chlorine atom takes the place of a hydrogen atom of methane. Hydrogen chloride is also formed.' },
        { name: 'Chloromethane + chlorine', R: ['CH3Cl', 'Cl2'], P: ['CH2Cl2', 'HCl'], eq: 'CH₃Cl + Cl₂ → CH₂Cl₂ + HCl', cond: 'sunlight', kind: 'sun', type: 'Substitution', obs: 'Second H replaced by Cl', why: 'The substitution can continue: another hydrogen atom is replaced by chlorine.' },
        { name: 'Ethane + chlorine', R: ['C2H6', 'Cl2'], P: ['C2H5Cl', 'HCl'], eq: 'C₂H₆ + Cl₂ → C₂H₅Cl + HCl', cond: 'sunlight', kind: 'sun', type: 'Substitution', obs: 'One H replaced by Cl; HCl formed', why: 'In a saturated compound, a hydrogen atom is replaced by chlorine in the presence of sunlight.' }
      ]
    };
    var TYPES = ['Combustion', 'Oxidation', 'Addition', 'Substitution'];
    var TYPE_NOTE = { Combustion: 'a carbon compound burns in oxygen, giving CO₂, H₂O, heat and light', Oxidation: 'the compound gains oxygen from an oxidising agent', Addition: 'atoms add across a double or triple bond of an unsaturated compound', Substitution: 'an atom of a saturated compound is replaced by another atom' };
    function lay(v) { v.clear(); v.group.position.set(0, 0.2, 0); v.group.rotation.set(0, 0, 0); v.setFloor(-3.4); }
    function phaseCap(sp, t) {
      var names = sp.R.map(function (k) { return MOLS[k][0]; }).join(' + ');
      return t < 0.14 ? 'The reactant molecules appear: ' + names + '.' : t < 0.3 ? 'Condition: ' + sp.cond + '. ' + sp.type + ' reaction.' : t < 0.42 ? 'The old bonds are breaking.' : t < 0.7 ? 'Atoms move and join in new ways.' : t < 0.82 ? 'New bonds form: ' + sp.P.map(function (k) { return MOLS[k][0]; }).join(' + ') + '.' : sp.obs + '. ' + sp.why;
    }
    function mkRx(key, vid, pf, attr) {
      var v = views[key], list = RXN[key], st = { q: 0, S: null, P: null };
      function load() { lay(v); var sp = list[st.q]; st.S = RXscene(v, sp); pressed(attr, String(st.q)); text(pf + 'Type', sp.type + ' · ' + TYPE_NOTE[sp.type]); text(pf + 'Eq', sp.eq); text(pf + 'Cond', sp.cond); text(pf + 'Obs', sp.obs); }
      $$('[data-' + attr + ']').forEach(function (b) { b.onclick = function () { st.P.manual(); st.q = +b.getAttribute('data-' + attr); load(); st.P.restart(); }; });
      st.P = Player(v, pf, { dur: function () { return 16; }, apply: function (t, dt, c) { st.S.upd(t, c); v.group.rotation.set(0.08, 0.22 * Math.sin(c * 0.45), 0); v.cap(phaseCap(list[st.q], t)); }, next: function () { st.q = (st.q + 1) % list.length; load(); st.P.restart(); } });
      v.setIntro('Drag to rotate · scroll or pinch to zoom · choose a reaction and press play');
      load(); return st;
    }
    views.combust = new View('combust'); views.oxid = new View('oxid'); views.addn = new View('addn'); views.subst = new View('subst'); views.which = new View('which');
    mkRx('combust', 'combust', 'cb', 'cb'); mkRx('oxid', 'oxid', 'ox', 'ox'); mkRx('addn', 'addn', 'ad', 'ad'); mkRx('subst', 'subst', 'sb', 'sb');

    /* ═══ 5. WHICH TYPE ═══ */
    var ALLR = []; ['combust', 'oxid', 'addn', 'subst'].forEach(function (k) { RXN[k].forEach(function (r) { ALLR.push(r); }); });
    var WV = views.which, WG = { i: 0, ans: false, wrong: false, done: 0, first: 0, auto: true, since: 0, clock: 0, S: null, shake: 0, hold: 0 };
    function wsp() { return ALLR[(WG.i * 5) % ALLR.length]; }
    function buildWhich() {
      lay(WV); var sp = wsp(), hid = { name: sp.name, R: sp.R, P: sp.P, eq: sp.eq, cond: sp.cond, kind: sp.kind, cat: sp.cat, beaker: sp.beaker, hideEq: 1 }; WG.S = RXscene(WV, hid);
      RXscene.reveal = false; WG.ans = false; WG.wrong = false; WG.since = 0; $$('[data-wt]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); wRead(); text('wRes', 'Watch the reaction, then choose its type.');
    }
    function wRead() { text('wScore', WG.done ? WG.first + ' of ' + WG.done + ' right on the first try' : 'No reaction finished yet'); text('wWhy', WG.ans ? wsp().why : 'Shown after you answer'); }
    function wReveal(byUser) { if (WG.ans) return; WG.ans = true; RXscene.reveal = true; WG.hold = 0; WG.done++; if (byUser && !WG.wrong) WG.first++; $$('[data-wt]').forEach(function (b) { if (b.getAttribute('data-wt') === wsp().type) b.setAttribute('aria-pressed', 'true'); }); wRead(); text('wRes', byUser ? (WG.wrong ? 'Correct, after a retry: ' + wsp().type + '.' : 'Correct! It is ' + wsp().type.toLowerCase() + '.') : 'The answer: ' + wsp().type + '.'); }
    function wNext() { WG.i++; buildWhich(); }
    function wManual() { WG.auto = false; toggle($('#wAuto'), false, 'Demo'); }
    $$('[data-wt]').forEach(function (b) { b.onclick = function () { wManual(); if (WG.ans) return; if (b.getAttribute('data-wt') === wsp().type) wReveal(true); else { WG.wrong = true; WG.shake = 1; b.setAttribute('aria-pressed', 'true'); text('wRes', 'Not ' + b.getAttribute('data-wt').toLowerCase() + '. Look at what happens to the atoms and try again.'); } }; });
    $('#wNext').onclick = function () { wManual(); if (!WG.ans) WG.done++; wNext(); };
    $('#wShow').onclick = function () { wManual(); wReveal(false); };
    $('#wAuto').onclick = function () { WG.auto = !WG.auto; toggle(this, WG.auto, 'Demo'); WG.since = 0; };
    WV.tick = function (dt) {
      WG.clock += dt; WG.since += dt; WG.shake = Math.max(0, WG.shake - dt * 2.2); if (WG.ans) WG.hold += dt;
      var t = clamp(WG.since / 11, 0, 1); WG.S.upd(t, WG.clock);
      if (WG.auto) { if (!WG.ans && WG.since > 12) wReveal(false); else if (WG.ans && WG.hold > 5) wNext(); WV.prog(WG.ans ? WG.hold / 5 : WG.since / 12); } else WV.prog(0);
      WV.group.position.set(WG.shake * 0.16 * Math.sin(WG.clock * 45), 0.2, 0); WV.group.rotation.set(0.08, 0.22 * Math.sin(WG.clock * 0.45), 0);
      WV.cap(WG.ans ? wsp().why : t < 0.14 ? 'A new reaction is starting…' : 'What type of reaction is this? Watch how the atoms change partners.');
    };
    WV.setIntro('Drag to rotate · scroll or pinch to zoom · choose the type of reaction');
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
