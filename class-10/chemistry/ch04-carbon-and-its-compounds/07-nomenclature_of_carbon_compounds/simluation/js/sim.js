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

  var views = {}, active = 'roots';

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
    views.roots = new View('roots'); views.steps = new View('steps'); views.bonds = new View('bonds'); views.pick = new View('pick');
    var RV = views.roots, NV = views.steps, UV = views.bonds, PV = views.pick;
    function lay(v, y) { v.clear(); v.group.position.set(0, 0.45, 0); v.setFloor(y || -2.6); }

    /* ═══ 1. COUNT THE CARBON ATOMS ═══ */
    var RT = { n: 1, auto: true, timer: 0, clock: 0, since: 0, G: null, pl: null };
    function buildRoots() {
      var v = RV, n = RT.n; lay(v); var B = gtree(chainTree(n, 'ane', true), true), s = n > 8 ? 0.55 : n > 6 ? 0.7 : n > 4 ? 0.85 : 1, f = formulaOf(B);
      RT.G = GMol(v, null, B, { s: s }); var ex = RT.G.ext;
      RT.pl = [nmPlate(STEM[n - 1], ex.top + 1.5, '#002147'), nmPlate(STEM[n - 1] + 'ane', ex.top + 0.85, '#4a5a70'), nmPlate(f.f, ex.bot - 0.8, '#7a3e00')]; RT.pl.forEach(function (p) { p.material.opacity = 0; v.group.add(p); });
      v.size(clamp(Math.max(ex.w * 0.42 + 1.2, ex.h * 0.5 + 3.0), 4.4, 9)); RT.since = 0;
      text('rN', String(n)); text('rRoot', '“' + STEM[n - 1] + '”'); text('rName', capF(STEM[n - 1] + 'ane')); text('rForm', f.f); text('rList', STEM.slice(0, n).join(', '));
    }
    function rtSet(n, manual) { if (manual) { RT.auto = false; toggle($('#rAuto'), false, 'Autoplay'); } RT.n = clamp(n, 1, 10); buildRoots(); }
    $('#rAdd').onclick = function () { rtSet(RT.n + 1, true); }; $('#rRem').onclick = function () { rtSet(RT.n - 1, true); };
    $('#rAuto').onclick = function () { RT.auto = !RT.auto; toggle(this, RT.auto, 'Autoplay'); RT.timer = 0; };
    RV.tick = function (dt) {
      RT.clock += dt; RT.since += dt;
      if (RT.auto) { RT.timer += dt; if (RT.timer > 4) { RT.timer = 0; rtSet(RT.n >= 10 ? 1 : RT.n + 1, false); } RV.prog(RT.timer / 4); } else RV.prog(0);
      RT.G.update({ g: clamp(RT.since / 1.2, 0, 1), m: 1, hl: RT.n > 1 ? ease((RT.since - 1.2) / 0.4) : 0, clock: RT.clock });
      RT.pl[0].material.opacity = ease((RT.since - 0.9) / 0.4); RT.pl[1].material.opacity = ease((RT.since - 1.2) / 0.4); RT.pl[2].material.opacity = ease((RT.since - 1.4) / 0.4);
      RV.group.rotation.set(0.1, 0.3 * Math.sin(RT.clock * 0.5), 0);
      RV.cap(RT.n === 1 ? 'One carbon atom: the root is “meth”, and with single bonds the name is methane.' : RT.n + ' carbon atoms: the root is “' + STEM[RT.n - 1] + '”. The newest carbon (amber) was added to the chain, and the name is ' + STEM[RT.n - 1] + 'ane.');
    };
    RV.setIntro('Drag to rotate · scroll or pinch to zoom · add a carbon atom with the + button');
    buildRoots();

    /* ═══ 2. NAME STEP BY STEP ═══ */
    var NS = [{ n: 2, g: 'alcohol' }, { n: 2, g: 'halo' }, { n: 3, g: 'aldehyde' }, { n: 3, g: 'ketone' }, { n: 2, g: 'acid' }, { n: 4, g: 'alcohol' }, { n: 4, g: 'acid' }, { n: 4, g: 'ketone' }];
    var ENDS = { alcohol: 'ol', aldehyde: 'al', ketone: 'one', acid: 'oic acid' };
    var NT = { q: 0, S: null }, NP = null;
    function cid(i) { var s = 'c0', k; for (k = 0; k < i; k++) s += '.0'; return s; }
    function buildSteps(q) {
      var v = NV, d = NS[q], n = d.n, g = d.g, gi = GINFO[g], root = STEM[n - 1], pre = g === 'halo', end = pre ? 'chloro' : ENDS[g]; lay(v);
      var B = gtree(compTree(n, g), true), G = GMol(v, null, B, { s: n > 3 ? 0.85 : 1 }), ex = G.ext, f = formulaOf(B), name = cName(n, g); G.update({ g: 1, m: 1, hl: 0, clock: 0 });
      var nums = [], i; for (i = 0; i < n; i++) { var p = plate(String(i + 1), 0.8, '#b35c00'); p.position.copy(G.at[cid(i)].pos).add(V(0, 0.8, 0.4)); p.userData.label = true; p.material.opacity = 0; v.group.add(p); nums.push(p); }
      var y = ex.top + 1.3, wd = function (t) { return 0.25 * t.length + 0.05; };
      var mp = function (t, c) { var p = plate(t, 5.2, c); p.userData.label = true; return p; }, parts = { root: mp(root, '#002147'), ane: mp('ane', '#4a5a70'), an: mp('an', '#4a5a70'), end: mp(end, pre ? '#2a7d4a' : '#b35c00') };
      Object.keys(parts).forEach(function (k) { var p = parts[k]; p.material.opacity = 0; p.position.y = y; v.group.add(p); });
      function row(list) { var tot = 0, xs = []; list.forEach(function (t) { tot += wd(t); }); var x = -tot / 2; list.forEach(function (t) { xs.push(x + wd(t) / 2); x += wd(t); }); return xs; }
      var rA = row([root, 'ane']), rB = row([root, 'an', end]), rC = row([end, root, 'ane']);
      var fp = nmPlate(f.f + ' · ' + f.m, ex.bot - 0.8, '#7a3e00'); fp.material.opacity = 0; v.group.add(fp);
      var gp = gPlates(v, G, g, 1.5); gp.forEach(function (p) { p.position.y -= 0.0; });
      v.size(clamp(Math.max(ex.w * 0.45 + 1.1, ex.h * 0.5 + 3.4), 4.6, 9));
      text('nsGroup', gi[1] + ' · ' + gi[2] + ' → ' + gi[0]); text('nsChain', n + ' carbon atoms' + (g === 'aldehyde' || g === 'acid' || g === 'ketone' ? ' (the carbon of the group counts)' : '')); text('nsRoot', '“' + root + '” + “ane” = ' + root + 'ane');
      text('nsEnd', pre ? 'Prefix “chloro” before ' + root + 'ane' : 'Drop the e, add “' + end + '”'); text('nsName', name);
      pressed('nc', String(q));
      return {
        dur: 22, apply: function (t, dt, clock) {
          G.update({ g: clamp(t / 0.14, 0, 1), m: 1, hl: ease((t - 0.14) / 0.08) * (1 - ease((t - 0.5) / 0.08)) + 0.6 * ease((t - 0.86) / 0.08), clock: clock });
          setOp(gp, ease((t - 0.16) / 0.08) * (1 - ease((t - 0.3) / 0.06)));
          nums.forEach(function (p, i) { p.material.opacity = ease((t - 0.3 - i * 0.04) / 0.04) * (1 - ease((t - 0.5) / 0.06)); });
          var a3 = ease((t - 0.5) / 0.08), k4 = ease((t - 0.64) / 0.12), c4 = ease((t - 0.64) / 0.1);
          parts.root.material.opacity = a3; parts.ane.material.opacity = a3 * (pre ? 1 : 1 - c4);
          parts.an.material.opacity = pre ? 0 : c4; parts.end.material.opacity = c4;
          if (pre) { parts.end.position.x = rC[0]; parts.root.position.x = rA[0] + (rC[1] - rA[0]) * k4; parts.ane.position.x = rA[1] + (rC[2] - rA[1]) * k4; }
          else { parts.root.position.x = rA[0] + (rB[0] - rA[0]) * k4; parts.an.position.x = rB[1]; parts.ane.position.x = rA[1] + (rB[1] - rA[1]) * k4; parts.end.position.x = rB[2]; }
          fp.material.opacity = ease((t - 0.88) / 0.1);
          var shift = ease((t - 0.84) / 0.1); Object.keys(parts).forEach(function (k) { parts[k].position.y = y - 0.0 * shift; });
          v.group.rotation.set(0.1, 0.3 * Math.sin(clock * 0.5), 0);
          v.cap(t < 0.14 ? 'The compound is built: ' + cCond(n, g) + '.' : t < 0.3 ? 'Step 1: find the functional group. Here it is ' + gi[1] + ', so the compound is ' + aOrAn(gi[0]) + gi[0].toLowerCase() + '.' : t < 0.5 ? 'Step 2: count the carbon atoms in the longest chain' + (g === 'aldehyde' || g === 'acid' || g === 'ketone' ? ' (the carbon of the group counts)' : '') + '. There are ' + n + '.' : t < 0.64 ? 'Step 3: ' + n + ' carbon atoms give the root “' + root + '”. With single bonds the chain is ' + root + 'ane.' : t < 0.84 ? (pre ? 'Step 4: the group is shown by the prefix “chloro”, written before ' + root + 'ane. Nothing is dropped.' : 'Step 4: the group is shown by the ending “' + end + '”. The e of ' + root + 'ane is dropped because “' + end + '” starts with a vowel.') : 'The name is ' + name + '.');
        }
      };
    }
    function loadSteps() { NT.S = buildSteps(NT.q); NP.t = 0; }
    $$('[data-nc]').forEach(function (b) { b.onclick = function () { NP.manual(); NT.q = +b.dataset.nc; loadSteps(); NP.restart(); }; });
    NP = Player(NV, 'nm', { dur: function () { return NT.S ? NT.S.dur : 22; }, apply: function (t, dt, c) { NT.S.apply(t, dt, c); }, next: function () { NT.q = (NT.q + 1) % NS.length; loadSteps(); NP.restart(); } });
    NV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a compound and follow the four steps');
    loadSteps();

    /* ═══ 3. ANE, ENE, YNE ═══ */
    var UBN = { ane: ['single bonds only', 'alkane'], ene: ['one double bond', 'alkene'], yne: ['one triple bond', 'alkyne'] };
    var UB = { n: 2, b: 'ane', auto: true, timer: 0, clock: 0, since: 0, G: null, q: 0, combos: [[2, 'ane'], [2, 'ene'], [2, 'yne'], [3, 'ane'], [3, 'ene'], [3, 'yne'], [4, 'ane'], [4, 'ene'], [4, 'yne']] };
    function buildBonds() {
      var v = UV, n = UB.n, b = UB.b; lay(v); var B = gtree(chainTree(n, b, false, b !== 'ane'), true), f = formulaOf(B), name = capF(STEM[n - 1] + b);
      UB.G = GMol(v, null, B, { s: n > 3 ? 0.9 : 1 }); var ex = UB.G.ext;
      UB.pl = [nmPlate(name, ex.top + 1.4, '#002147'), nmPlate(f.f, ex.top + 0.8, '#7a3e00'), nmPlate('Ending “' + b + '”', ex.bot - 0.95, b === 'ane' ? '#4a5a70' : '#b35c00')]; UB.pl.forEach(function (p) { p.material.opacity = 0; v.group.add(p); });
      v.size(fitSz(ex, 4.4)); UB.since = 0;
      text('uName', name); text('uForm', f.f); text('uBond', UBN[b][0] + ' · ' + UBN[b][1]); text('uEnd', '“' + STEM[n - 1] + '” + “' + b + '”'); pressed('ub', b); pressed('un', String(n));
    }
    function ubSet(n, b, manual) { if (manual) { UB.auto = false; toggle($('#uAuto'), false, 'Autoplay'); } UB.n = n; UB.b = b; buildBonds(); }
    $$('[data-un]').forEach(function (x) { x.onclick = function () { ubSet(+x.dataset.un, UB.b, true); }; });
    $$('[data-ub]').forEach(function (x) { x.onclick = function () { ubSet(UB.n, x.dataset.ub, true); }; });
    $('#uAuto').onclick = function () { UB.auto = !UB.auto; toggle(this, UB.auto, 'Autoplay'); UB.timer = 0; };
    UV.tick = function (dt) {
      UB.clock += dt; UB.since += dt;
      if (UB.auto) { UB.timer += dt; if (UB.timer > 5) { UB.timer = 0; UB.q = (UB.q + 1) % UB.combos.length; ubSet(UB.combos[UB.q][0], UB.combos[UB.q][1], false); } UV.prog(UB.timer / 5); } else UV.prog(0);
      UB.G.update({ g: clamp(UB.since / 1.4, 0, 1), m: 1, hl: UB.b === 'ane' ? 0 : ease((UB.since - 1.4) / 0.4), clock: UB.clock });
      UB.pl[0].material.opacity = ease((UB.since - 1.0) / 0.4); UB.pl[1].material.opacity = ease((UB.since - 1.3) / 0.4); UB.pl[2].material.opacity = ease((UB.since - 1.6) / 0.4);
      UV.group.rotation.set(0.1, 0.3 * Math.sin(UB.clock * 0.5), 0);
      UV.cap(UB.b === 'ane' ? capF(STEM[UB.n - 1] + 'ane') + ': only single bonds between carbon atoms, so the ending is “ane”.' : capF(STEM[UB.n - 1] + UB.b) + ': ' + (UB.b === 'ene' ? 'a double bond' : 'a triple bond') + ' (amber carbons) changes the ending “ane” to “' + UB.b + '”.');
    };
    UV.setIntro('Drag to rotate · scroll or pinch to zoom · choose the number of carbon atoms and the type of bond');
    buildBonds();

    /* ═══ 4. PICK THE NAME ═══ */
    var PQ = [
      { mk: function () { return compTree(2, 'alcohol'); }, ans: 'Ethanol', op: ['Methanol', 'Ethanal', 'Ethane'], why: 'Two carbon atoms give “eth”, and the –OH group gives the ending “ol”: ethanol.' },
      { mk: function () { return compTree(3, 'ketone'); }, ans: 'Propanone', op: ['Propanal', 'Propanol', 'Butanone'], why: 'Three carbon atoms give “prop”. The C=O is inside the chain, so it is a ketone and the ending is “one”.' },
      { mk: function () { return compTree(2, 'acid'); }, ans: 'Ethanoic acid', op: ['Methanoic acid', 'Ethanol', 'Propanoic acid'], why: 'The carbon of –COOH counts, so there are two carbon atoms: “eth” + “oic acid”.' },
      { mk: function () { return compTree(2, 'halo'); }, ans: 'Chloroethane', op: ['Chloromethane', 'Ethanol', 'Chloropropane'], why: 'Two carbon atoms give ethane, and the chlorine is a prefix: chloroethane.' },
      { mk: function () { return compTree(3, 'aldehyde'); }, ans: 'Propanal', op: ['Propanone', 'Ethanal', 'Propanol'], why: 'The –CHO group is at the end of a three-carbon chain, so the ending is “al”: propanal.' },
      { mk: function () { return compTree(4, 'alcohol'); }, ans: 'Butanol', op: ['Propanol', 'Butanal', 'Pentanol'], why: 'Four carbon atoms give “but”, and the –OH group gives “ol”: butanol.' },
      { mk: function () { return chainTree(3, 'ene'); }, ans: 'Propene', op: ['Propane', 'Propyne', 'Ethene'], why: 'Three carbon atoms give “prop”. One double bond changes “ane” to “ene”: propene.' },
      { mk: function () { return compTree(1, 'acid'); }, ans: 'Methanoic acid', op: ['Ethanoic acid', 'Methanol', 'Methanal'], why: 'One carbon atom (the carbon of –COOH) gives “meth”, and the ending is “oic acid”.' },
      { mk: function () { return chainTree(2, 'yne'); }, ans: 'Ethyne', op: ['Ethene', 'Ethane', 'Propyne'], why: 'Two carbon atoms give “eth”. A triple bond changes “ane” to “yne”: ethyne.' },
      { mk: function () { return compTree(4, 'acid'); }, ans: 'Butanoic acid', op: ['Propanoic acid', 'Butanol', 'Butanal'], why: 'The chain has four carbon atoms including the carbon of –COOH: “but” + “oic acid”.' }
    ];
    var PG = { i: 0, ans: false, wrong: false, done: 0, first: 0, auto: true, since: 0, clock: 0, hlT: 0, shake: 0, G: null, pl: null, order: [] };
    function buildPick() {
      var v = PV, q = PQ[PG.i % PQ.length], B = gtree(q.mk(), true); lay(v); PG.G = GMol(v, null, B, { s: 1.05 }); var ex = PG.G.ext;
      PG.pl = nmPlate(q.ans, ex.top + 1.3, '#002147'); PG.pl.material.opacity = 0; v.group.add(PG.pl);
      v.size(clamp(Math.max(ex.w * 0.45 + 1.2, ex.h * 0.5 + 2.6), 4.4, 8.5));
      var opts = q.op.slice(), pos = PG.i % 4; opts.splice(pos, 0, q.ans); PG.order = opts; PG.right = pos;
      $$('[data-pn]').forEach(function (b, k) { b.textContent = opts[k]; b.setAttribute('aria-pressed', 'false'); });
      PG.ans = false; PG.wrong = false; PG.since = 0; PG.hlT = 0; pickRead(); text('pRes', 'Count the carbon atoms, find the group, then choose the name.');
    }
    function pickRead() { text('pScore', PG.done ? PG.first + ' of ' + PG.done + ' right on the first try' : 'No compound finished yet'); text('pWhy', PG.ans ? PQ[PG.i % PQ.length].why : 'Shown after you answer'); }
    function pickReveal(byUser) { if (PG.ans) return; PG.ans = true; PG.hlT = 0; PG.done++; if (byUser && !PG.wrong) PG.first++; var b = $$('[data-pn]')[PG.right]; if (b) b.setAttribute('aria-pressed', 'true'); pickRead(); text('pRes', byUser ? (PG.wrong ? 'Correct, after a retry.' : 'Correct!') : 'The answer: ' + PQ[PG.i % PQ.length].ans + '.'); }
    function pickNext() { PG.i++; buildPick(); }
    $$('[data-pn]').forEach(function (b, k) { b.onclick = function () { PG.auto = false; toggle($('#pAuto'), false, 'Demo'); if (PG.ans) return; if (k === PG.right) pickReveal(true); else { PG.wrong = true; PG.shake = 1; b.setAttribute('aria-pressed', 'true'); text('pRes', 'Not ' + b.textContent.toLowerCase() + '. Check the number of carbon atoms and the group, then try again.'); } }; });
    $('#pNext').onclick = function () { PG.auto = false; toggle($('#pAuto'), false, 'Demo'); if (!PG.ans) PG.done++; pickNext(); };
    $('#pShow').onclick = function () { PG.auto = false; toggle($('#pAuto'), false, 'Demo'); pickReveal(false); };
    $('#pAuto').onclick = function () { PG.auto = !PG.auto; toggle(this, PG.auto, 'Demo'); PG.since = PG.ans ? 3.4 : 0; };
    PV.tick = function (dt) {
      PG.clock += dt; PG.since += dt; if (PG.ans) PG.hlT += dt; PG.shake = Math.max(0, PG.shake - dt * 2.2);
      if (PG.auto) { if (!PG.ans && PG.since > 3.6) pickReveal(false); else if (PG.ans && PG.since > 8) pickNext(); PV.prog(clamp(PG.since / 8, 0, 1)); } else PV.prog(0);
      PG.G.update({ g: clamp(PG.since / 1.4, 0, 1), m: 1, hl: 0, clock: PG.clock }); PG.pl.material.opacity = PG.ans ? ease(PG.hlT / 0.4) : 0;
      PV.group.position.set(PG.shake * 0.16 * Math.sin(PG.clock * 45), 0.45, 0); PV.group.rotation.set(0.1, 0.3 * Math.sin(PG.clock * 0.5), 0);
      PV.cap(PG.ans ? PQ[PG.i % PQ.length].why : PG.since < 1.4 ? 'A new compound is being built…' : 'What is the name of this compound? Choose one of the four names.');
    };
    PV.setIntro('Drag to rotate · scroll or pinch to zoom · choose the correct name');
    buildPick();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
