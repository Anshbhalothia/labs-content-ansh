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

  var views = {}, active = 'enrich';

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

    views.enrich = new View('enrich'); views.reduce = new View('reduce'); views.refine = new View('refine'); views.route = new View('route');
    var EV = views.enrich, RDV = views.reduce, FV = views.refine, TV = views.route;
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

    var EN = { scene: 'wash', S: null, seq: ['wash', 'mag', 'froth', 'leach'], q: 0 }, ES = {};
    var EINFO = {
      wash: ['Hydraulic washing', 'Difference in density (weight)', 'Oxide ores such as haematite and tin stone', 'The heavy ore particles settle behind the riffles while a stream of water carries the lighter gangue particles away. This works when the ore is much denser than the gangue.'],
      mag: ['Magnetic separation', 'One of the substances is magnetic', 'Magnetic ores such as magnetite, separated from non-magnetic gangue', 'The crushed ore passes over a belt moving round a magnetic roller. Magnetic particles cling to the roller and fall close to it, while non-magnetic gangue is thrown further away.'],
      froth: ['Froth flotation', 'Sulphide ores are wetted by oil, not by water', 'Sulphide ores such as zinc blende, galena and copper glance', 'The powdered ore is mixed with water and pine oil, and air is blown through. Ore particles stick to the bubbles and rise in the froth, which is skimmed off. The gangue wets with water and sinks.'],
      leach: ['Leaching', 'The ore dissolves in a chemical, the gangue does not', 'Bauxite treated with sodium hydroxide solution', 'In the Bayer process, hot concentrated sodium hydroxide dissolves aluminium oxide from bauxite, forming a soluble compound. The impurities do not dissolve and are filtered off as a residue.']
    };
    function loadEn() {
      EN.S = ES[EN.scene](); EP.t = 0; var i = EINFO[EN.scene]; text('eMethod', i[0]); text('eWhy', i[1]); text('eUse', i[2]); text('eNote', i[3]); pressed('en', EN.scene);
    }
    var ENP = null;

    /* ── hydraulic washing ── */
    ES.wash = function () {
      var v = EV; v.clear(); v.group.position.set(0, -0.2, 0); v.setFloor(-1.9); v.size(4.7); bench(v, 11, 4.2, -1.9);
      var al = 0.2, ca = Math.cos(al), sa = Math.sin(al), P0 = V(-3.0, 1.1, 0), L = 5.5, D = V(ca, -sa, 0), Nn = V(sa, ca, 0);
      var tg = new T.Group(); tg.position.copy(P0); tg.rotation.z = -al; v.group.add(tg);
      var tm = std(0x8a949f, { metalness: 0.85, roughness: 0.35 });
      var b = new T.Mesh(box, tm); b.scale.set(L, 0.08, 1.6); b.position.set(L / 2, 0, 0); b.receiveShadow = true; tg.add(b);
      [-0.8, 0.8].forEach(function (z) { var w = new T.Mesh(box, tm); w.scale.set(L, 0.36, 0.07); w.position.set(L / 2, 0.18, z); w.castShadow = true; tg.add(w); });
      for (var i = 0; i < 6; i++) { var rf = new T.Mesh(box, tm); rf.scale.set(0.07, 0.15, 1.5); rf.position.set(0.9 + i * 0.78, 0.1, 0); rf.castShadow = true; tg.add(rf); }
      var wc = document.createElement('canvas'); wc.width = 128; wc.height = 32; var g = wc.getContext('2d'); g.fillStyle = '#7fb4e6'; g.fillRect(0, 0, 128, 32); for (i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.3 * ((i * 37) % 10) / 10) + ')'; g.fillRect((i * 29) % 128, (i * 13) % 32, 22 + (i % 3) * 14, 2); }
      var wt = new T.CanvasTexture(wc); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(4, 1);
      var wm = new T.MeshPhysicalMaterial({ map: wt, color: 0xa9d2f5, roughness: 0.05, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 1.3 }), wat = new T.Mesh(box, wm); wat.scale.set(L - 0.1, 0.05, 1.45); wat.position.set(L / 2, 0.12, 0); tg.add(wat);
      var hop = lathe(v, [[0.12, 0], [0.62, 0.9], [0.67, 0.9]], std(0xb9c2cc, { metalness: 0.8, roughness: 0.35, side: T.DoubleSide }), -2.3, 2.35, 0); hop.castShadow = true;
      var pipe = cyl(v, steel, -3.5, 2.05, 0, 0.1, 1.4, 0.1); pipe.rotation.z = 1.2; var fall = cyl(v, new T.MeshBasicMaterial({ color: 0xa9d2f5, transparent: true, opacity: 0 }), -2.95, 1.55, 0, 0.05, 1.0, 0.05); fall.visible = false;
      openBin(v, 3.4, -1.8, 2.0, 0.6, 1.9); var wl = new T.Mesh(box, new T.MeshStandardMaterial({ color: 0x6e8196, transparent: true, opacity: 0.7, roughness: 0.2 })); wl.scale.set(1.85, 0.3, 1.75); wl.position.set(3.4, -1.6, 0); v.group.add(wl);
      var p1 = plate('Ore settles here', 1.8); p1.position.set(-0.5, 1.7, 0.9); p1.userData.label = true; v.group.add(p1); var p2 = plate('Gangue', 1.1); p2.position.set(3.4, -0.4, 0); p2.userData.label = true; v.group.add(p2);
      var rnd = seeded(31), G = []; for (i = 0; i < 70; i++) { var ore = i < 30; G.push({ ore: ore, ts: rnd() * 0.42, z: (rnd() - 0.5) * 1.15, s: 0.07 + rnd() * 0.05, stop: 0.9 + rnd() * 2.1, dx: rnd() - 0.5, m: grain(v, ore ? predm : ptan[i % 3], 1) }); G[i].m.scale.setScalar(G[i].s * 1.4); }
      var E = P0.clone().add(D.clone().multiplyScalar(L));
      return {
        dur: 12, apply: function (t, dt, clock) {
          var flow = ease(t / 0.06); wm.opacity = 0.5 * flow; wt.offset.x = -clock * 0.9; fall.visible = flow > 0.1; fall.material.opacity = 0.6 * flow;
          G.forEach(function (q) {
            var u = (t - q.ts) / 0.4, p = q.m.position;
            if (u < 0) { q.m.visible = false; return; } q.m.visible = true;
            if (u < 0.08) { var f = u / 0.08; p.set(-2.3 + (0.35 - 0) * f, 2.35 - (2.35 - (1.1 - 0.35 * 0.2 + 0.2)) * f * f, q.z * 0.4); return; }
            var uu = u - 0.08, s0 = 0.4, s;
            if (q.ore) { s = s0 + (q.stop - s0) * ease(uu / 0.35); } else { s = s0 + (L - s0) * Math.min(1, ease(uu / 0.4) * 1.0); }
            if (!q.ore && s >= L - 0.02) { var tau = (uu - 0.4) * 5; if (tau > 0) { p.set(E.x + 0.2 + q.dx * 0.6 + tau * 0.8 * 0.6, Math.max(-1.7 + q.s + (q.dx + 0.5) * 0.15, E.y - 0.9 * tau * tau), q.z * 0.9 + 0 ); if (p.x > 4.2) p.x = 4.2; return; } }
            var base = P0.clone().add(D.clone().multiplyScalar(s)).add(Nn.clone().multiplyScalar(0.12)); p.set(base.x, base.y, q.z);
            if (q.ore && u - 0.08 > 0.35) { /* settled */ }
          });
          EV.cap(t < 0.1 ? 'Crushed ore mixed with gangue is fed in at the top while water flows down the trough.' : t < 0.55 ? 'Heavy ore particles settle behind the riffles. Lighter gangue is carried along by the water.' : t < 0.9 ? 'The gangue is washed into the waste tank.' : 'The ore is left behind in the trough: it is now enriched.');
        }
      };
    };

    /* ── magnetic separation ── */
    ES.mag = function () {
      var v = EV; v.clear(); v.group.position.set(0, -0.1, 0); v.setFloor(-1.9); v.size(4.7); bench(v, 11, 4.2, -1.9);
      var R = 0.5, C = V(1.5, -0.2, 0), beltM = std(0x23272e, { roughness: 0.8 });
      var bc = document.createElement('canvas'); bc.width = 64; bc.height = 16; var g = bc.getContext('2d'); g.fillStyle = '#2b3038'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#3d4552'; for (var i = 0; i < 4; i++) g.fillRect(i * 16, 0, 5, 16);
      var bt = new T.CanvasTexture(bc); bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(8, 1); var bm = std(0xffffff, { map: bt, roughness: 0.85 });
      var topB = mesh(v, box, bm, V(-0.95, 0.31 - 0.03, 0)); topB.scale.set(5.0, 0.06, 1.7); var botB = mesh(v, box, bm, V(-0.95, -0.7 - 0.03, 0)); botB.scale.set(5.0, 0.06, 1.7);
      var rl = cyl(v, std(0x6f7782, { metalness: 0.8, roughness: 0.35 }), -3.45, -0.2, 0, 0.5, 1.7, 0.5); rl.rotation.x = Math.PI / 2;
      var mg = cyl(v, std(0xb02a2a, { metalness: 0.5, roughness: 0.4 }), C.x, C.y, 0, R, 1.7, R); mg.rotation.x = Math.PI / 2;
      var mg2 = cyl(v, std(0x2c5fa8, { metalness: 0.5, roughness: 0.4 }), C.x, C.y, 0, R * 0.55, 1.74, R * 0.55); mg2.rotation.x = Math.PI / 2;
      [-2.2, 0.5].forEach(function (x) { var l = mesh(v, box, dark, V(x, -1.2, 0.95)); l.scale.set(0.12, 1.4, 0.12); var l2 = mesh(v, box, dark, V(x, -1.2, -0.95)); l2.scale.set(0.12, 1.4, 0.12); });
      var rings = [0.8, 1.1, 1.4].map(function (r, i) { var m = new T.Mesh(new T.TorusGeometry(r, 0.012, 6, 60), new T.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); m.position.copy(C); v.group.add(m); return m; });
      var hop = lathe(v, [[0.12, 0], [0.62, 0.9], [0.67, 0.9]], std(0xb9c2cc, { metalness: 0.8, roughness: 0.35, side: T.DoubleSide }), -2.8, 1.5, 0);
      openBin(v, 1.85, -1.8, 1.0, 0.45, 1.9); openBin(v, 3.0, -1.8, 1.2, 0.45, 1.9); var sp = mesh(v, box, steel, V(2.45, -1.0, 0)); sp.scale.set(0.05, 1.0, 1.9);
      var p1 = plate('Magnet roller', 1.6); p1.position.set(1.5, 0.9, 0); p1.userData.label = true; v.group.add(p1);
      var p2 = plate('Magnetic ore', 1.5); p2.position.set(1.85, -0.75, 1.0); p2.userData.label = true; v.group.add(p2); var p3 = plate('Gangue', 1.2); p3.position.set(3.1, -0.75, 1.0); p3.userData.label = true; v.group.add(p3);
      var rnd = seeded(8), Gs = []; for (i = 0; i < 70; i++) { var ore = i % 7 < 3; Gs.push({ ore: ore, sd: 0.25 + rnd() * 0.5 * 11 * 0.37 / 1, z: (rnd() - 0.5) * 1.3, s: 0.07 + rnd() * 0.04, vx: 1.7 + rnd() * 0.7, sx: rnd(), m: grain(v, ore ? pdark : ptan[i % 3], 1) }); Gs[i].m.scale.setScalar(Gs[i].s * 1.4); }
      var vb = 1.05, dur = 12, fall = 0;
      return {
        dur: dur, apply: function (t, dt, clock) {
          var sec = t * dur, mv = Math.min(1, sec / 0.5); bt.offset.x = -clock * vb / 5.0 * 8 * 0.4; rl.rotation.y = 0; mg.rotation.y = 0;
          rings.forEach(function (r, i) { r.material.opacity = 0.18 + 0.15 * Math.sin(clock * 3 + i); r.scale.setScalar(1 + 0.03 * Math.sin(clock * 3 + i)); });
          Gs.forEach(function (q, i) {
            var s0 = 0.3 + (i / Gs.length) * 7.2, ts = sec - s0, p = q.m.position;
            if (ts < 0) { q.m.visible = false; return; } q.m.visible = true;
            if (ts < 0.35) { var f = ts / 0.35; p.set(-2.8 + q.z * 0.1, 1.6 - 1.15 * f * f, q.z * 0.5); return; }
            var tb = ts - 0.35, x = -2.8 + vb * tb;
            if (x < C.x) { p.set(x, 0.31 + q.s * 0.7, q.z); return; }
            var tx = tb - (C.x + 2.8) / vb;
            if (q.ore) {
              var ph = (vb * tx) / R; if (ph < 1.9) { var a = Math.PI / 2 - ph; p.set(C.x + (R + q.s * 0.5) * Math.cos(a), C.y + (R + q.s * 0.5) * Math.sin(a), q.z); }
              else { var f2 = tx - 1.9 * R / vb, y0 = C.y + (R + q.s * 0.5) * Math.sin(Math.PI / 2 - 1.9); p.set(C.x + (R + q.s * 0.5) * Math.cos(Math.PI / 2 - 1.9) + 0.0, Math.max(-1.7 + q.s + q.sx * 0.12, y0 - 4.9 * f2 * f2), q.z * 0.9); }
            } else {
              p.set(Math.min(3.5, C.x + q.vx * tx), Math.max(-1.7 + q.s + q.sx * 0.12, 0.31 + q.s * 0.7 - 4.9 * tx * tx), q.z * 0.9);
            }
          });
          EV.cap(t < 0.12 ? 'Powdered ore is fed on to a moving belt.' : t < 0.7 ? 'At the magnetic roller, magnetic particles cling to the roller and drop close to it. Non-magnetic gangue is thrown further.' : 'Two separate heaps: the magnetic ore and the gangue.');
        }
      };
    };

    /* ── froth flotation ── */
    ES.froth = function () {
      var v = EV; v.clear(); v.group.position.set(-0.4, -0.2, 0); v.setFloor(-1.9); v.size(5.0); bench(v, 11, 4.2, -1.9);
      var TY0 = -1.7, TY1 = 1.45, WL = 1.05, rnd = seeded(17), i;
      var tm = new T.MeshPhysicalMaterial({ color: 0xcfe7ff, roughness: 0.03, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
      var tank = mesh(v, box, tm, V(0, (TY0 + TY1) / 2, 0)); tank.scale.set(3.4, TY1 - TY0, 2.2);
      var fl = new T.MeshStandardMaterial({ color: 0x6fa7bf, transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false }), pulp = mesh(v, box, fl, V(0, (TY0 + WL) / 2, 0)); pulp.scale.set(3.3, WL - TY0, 2.1);
      var frame = std(0x59626e, { metalness: 0.8, roughness: 0.4 }); [[-1.7, -1.1], [1.7, -1.1], [-1.7, 1.1], [1.7, 1.1]].forEach(function (c) { var p = mesh(v, box, frame, V(c[0], (TY0 + TY1) / 2, c[1])); p.scale.set(0.07, TY1 - TY0 + 0.07, 0.07); });
      [-1.1, 1.1].forEach(function (z) { var r = mesh(v, box, frame, V(0, TY1, z)); r.scale.set(3.5, 0.07, 0.07); });
      var la = mesh(v, box, std(0x59626e, { metalness: 0.7, roughness: 0.4 }), V(2.2, 0.55, 0)); la.scale.set(1.2, 0.08, 2.2); [-1.1, 1.1].forEach(function (z) { var w = mesh(v, box, frame, V(2.2, 0.8, z)); w.scale.set(1.2, 0.5, 0.06); }); var lw = mesh(v, box, frame, V(2.8, 0.8, 0)); lw.scale.set(0.06, 0.5, 2.2);
      var lp = plate('Concentrate', 1.5); lp.position.set(2.3, 1.45, 0); lp.userData.label = true; v.group.add(lp); var tp = plate('Gangue sinks', 1.6); tp.position.set(0, -2.2, 1.2); tp.userData.label = true; v.group.add(tp); var ap = plate('Air + pine oil', 1.6); ap.position.set(-2.5, -1.35, 0); ap.userData.label = true; v.group.add(ap);
      var shaft = cyl(v, steel, -0.5, 0.35, 0, 0.05, 2.9, 0.05), imp = new T.Group(); imp.position.set(-0.5, -1.25, 0); v.group.add(imp); for (i = 0; i < 4; i++) { var bl = new T.Mesh(box, steel); bl.scale.set(0.5, 0.2, 0.04); bl.position.x = 0; bl.rotation.y = i * Math.PI / 2; bl.position.set(Math.cos(i * Math.PI / 2) * 0.25, 0, -Math.sin(i * Math.PI / 2) * 0.25); imp.add(bl); }
      var motor = mesh(v, box, std(0x3b5b8c, { roughness: 0.4 }), V(-0.5, 1.85, 0)); motor.scale.set(0.5, 0.4, 0.5);
      var pad = new T.Group(); pad.position.set(0.7, 1.2, 0); v.group.add(pad); var psh = new T.Mesh(cylG, steel); psh.scale.set(0.04, 0.6, 0.04); psh.position.y = 0.3; pad.add(psh); for (i = 0; i < 4; i++) { var pb = new T.Mesh(box, std(0x39a0ed, { roughness: 0.5 })); pb.scale.set(0.8, 0.12, 0.08); pb.position.set(Math.cos(i * Math.PI / 2) * 0.4, 0, Math.sin(i * Math.PI / 2) * 0.4); pb.rotation.y = -i * Math.PI / 2; pad.add(pb); }
      var bubM = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.45, depthWrite: false, envMapIntensity: 1.5 });
      var air = []; for (i = 0; i < 70; i++) { var b = new T.Mesh(sphere, bubM); b.scale.setScalar(0.045 + rnd() * 0.04); b.visible = false; v.group.add(b); air.push({ m: b, x: (rnd() - 0.5) * 2.8, z: (rnd() - 0.5) * 1.6, seed: rnd(), ph: rnd() * 6 }); }
      var froth = []; for (i = 0; i < 46; i++) { var fb = new T.Mesh(sphere, bubM); var s = 0.1 + rnd() * 0.09; fb.scale.setScalar(s); fb.visible = false; v.group.add(fb); froth.push({ m: fb, x0: (rnd() - 0.5) * 2.9, z0: (rnd() - 0.5) * 1.8, y0: WL + 0.02 + s * 0.5 + rnd() * 0.08, s: s, th: 0.62 + rnd() * 0.14, ph: rnd() * 6 }); }
      var parts = []; for (i = 0; i < 56; i++) { var ore = i < 26, s2 = 0.06 + rnd() * 0.04, gm = grain(v, ore ? pgold : ptan[i % 3], s2 * 1.3), ab = null; if (ore) { ab = new T.Mesh(sphere, bubM); ab.scale.setScalar(s2 * 3.0); ab.visible = false; v.group.add(ab); }
        parts.push({ ore: ore, m: gm, ab: ab, x0: (rnd() - 0.5) * 2.7, z0: (rnd() - 0.5) * 1.6, y0: -1.5 + rnd() * 2.4, ta: 0.22 + rnd() * 0.22, tk: 0.62 + rnd() * 0.16, ph: rnd() * 6, s: s2, lx: 2.0 + rnd() * 0.7, lz: (rnd() - 0.5) * 1.5, yf: WL + 0.15 + rnd() * 0.1, drop: rnd() }); }
      return {
        dur: 14, apply: function (t, dt, clock) {
          imp.rotation.y = clock * 8 * Math.min(1, t * 8); pad.rotation.y = -clock * 2.4 * ease((t - 0.55) / 0.08);
          var airOn = ease((t - 0.2) / 0.08);
          air.forEach(function (a) { var u = (clock * 0.55 + a.seed) % 1; a.m.visible = airOn > 0.02; a.m.position.set(a.x + 0.08 * Math.sin(clock * 3 + a.ph), TY0 + 0.3 + u * (WL - TY0 - 0.2), a.z + 0.08 * Math.cos(clock * 2.6 + a.ph)); });
          froth.forEach(function (f) { var on = ease((t - 0.35) / 0.2), sk = ease((t - f.th) / 0.1); f.m.visible = on > 0.02 && sk < 0.98; f.m.scale.setScalar(f.s * on * (1 - sk * 0.4)); f.m.position.set(f.x0 + sk * (2.3 - f.x0) + 0.02 * Math.sin(clock * 2 + f.ph), f.y0 - sk * 0.35, f.z0 * (1 - sk * 0.7)); });
          parts.forEach(function (q) {
            var p = q.m.position, ph = q.ph, jit = function (a) { return a * Math.sin(clock * 2.2 + ph) };
            if (!q.ore) { var sink = ease((t - 0.3) / 0.35); var sw = 1 - sink * 0.9; p.set(q.x0 + 0.35 * Math.sin(clock * 1.4 + ph) * sw, Math.max(-1.62 + q.s * 0.6 + q.drop * 0.08, q.y0 * (1 - sink) + (-1.62) * sink + 0.25 * Math.sin(clock * 1.9 + ph) * sw), q.z0 + 0.3 * Math.cos(clock * 1.7 + ph) * sw); return; }
            var rise = ease((t - q.ta) / 0.2), sk = ease((t - q.tk) / 0.14), drop = ease((t - q.tk - 0.16) / 0.08), sw = 1 - rise;
            var x = q.x0 + 0.3 * Math.sin(clock * 1.4 + ph) * sw, y = q.y0 * (1 - rise) + q.yf * rise + 0.2 * Math.sin(clock * 1.9 + ph) * sw, z = q.z0 + 0.25 * Math.cos(clock * 1.7 + ph) * sw;
            x = x * (1 - sk) + q.lx * sk; y = y * (1 - sk) + (0.62 + q.s + q.drop * 0.1 + 0.15) * sk; z = z * (1 - sk) + q.lz * sk;
            p.set(x, y, z); q.ab.visible = rise > 0.05 && drop < 0.5; q.ab.position.set(x, y + q.s * 1.0, z); q.ab.scale.setScalar(q.s * 3.0 * (1 - drop));
          });
          EV.cap(t < 0.2 ? 'Powdered ore, water and pine oil are stirred together in the tank.' : t < 0.55 ? 'Air is blown in. Ore particles stick to the air bubbles and rise. Gangue particles are wetted by water and sink.' : t < 0.9 ? 'A paddle skims the ore-rich froth into the collecting channel.' : 'The froth carried the ore away. The gangue stays at the bottom.');
        }
      };
    };

    /* ── leaching ── */
    ES.leach = function () {
      var v = EV; v.clear(); v.group.position.set(0, -0.6, 0); v.setFloor(-2.0); v.size(4.6); bench(v, 9, 3.6, -2.0);
      var rnd = seeded(23), i, TX = -2.1, TB = 0.35, TH = 2.1, TR = 1.0;
      var gl = new T.MeshPhysicalMaterial({ color: 0x86b6e0, roughness: 0.03, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
      lathe(v, [[0, TB], [TR, TB + 0.02], [TR, TB + TH]], gl, TX, 0, 0);
      var rim = mesh(v, new T.TorusGeometry(TR, 0.03, 8, 40), std(0xe8f2fb, { transparent: true, opacity: 0.7 }), V(TX, TB + TH, 0)); rim.rotation.x = Math.PI / 2;
      [0, 1, 2].forEach(function (k) { var l = mesh(v, box, dark, V(TX + Math.cos(k * 2.094) * 0.8, TB - 0.45, Math.sin(k * 2.094) * 0.8)); l.scale.set(0.09, 0.9, 0.09); }); var st = cyl(v, dark, TX, TB - 0.1, 0, 1.15, 0.12, 1.15);
      var liq = liquid(v, 0xd9967c, 0.8, TX, TB + 0.05, 0, TR * 0.96, 0.1);
      var motor = mesh(v, box, std(0x3b5b8c, { roughness: 0.4 }), V(TX, 3.0, 0)); motor.scale.set(0.5, 0.45, 0.5); var shaft = cyl(v, steel, TX, 2.1, 0, 0.04, 1.8, 0.04); var padl = new T.Group(); padl.position.set(TX, 0.75, 0); v.group.add(padl); [0, 1].forEach(function (k) { var b = new T.Mesh(box, steel); b.scale.set(1.1, 0.25, 0.05); b.rotation.y = k * Math.PI / 2; padl.add(b); });
      var bot = new T.Group(); bot.position.set(-3.4, 3.2, 0); v.group.add(bot); var bb = lathe(v, [[0.001, 0], [0.45, 0.02], [0.45, 0.7], [0.18, 0.95], [0.18, 1.1]], std(0x8fb8e8, { roughness: 0.1, metalness: 0, transparent: true, opacity: 0.6, side: T.DoubleSide }), 0, 0, 0); v.group.remove(bb); bot.add(bb);
      var bl = liquid(v, 0xc4dcf5, 0.85, 0, 0.38, 0, 0.4, 0.6); v.group.remove(bl); bot.add(bl); var bp = plate('NaOH solution', 1.5); bp.position.set(-3.4, 2.5, 0); bp.userData.label = true; v.group.add(bp);
      var pour = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xe8f2fb, transparent: true, opacity: 0.55 })); pour.scale.set(0.05, 1.0, 0.05); v.group.add(pour);
      var path = [V(TX, TB + 0.05, 0), V(TX, -0.15, 0), V(-1.6, -0.35, 0), V(1.5, -0.35, 0), V(1.5, 0.05, 0)];
      var pm = std(0xb9c2cc, { metalness: 0.9, roughness: 0.3 }); [[V(TX, TB, 0), V(TX, -0.35, 0)], [V(TX, -0.35, 0), V(1.5, -0.35, 0)], [V(1.5, -0.35, 0), V(1.5, 0.1, 0)]].forEach(function (s) { var d = s[1].clone().sub(s[0]), m = new T.Mesh(cylG, pm); m.scale.set(0.07, d.length(), 0.07); m.position.copy(s[0]).add(s[1]).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); v.group.add(m); });
      var vh = cyl(v, std(0xd93a3a), -0.3, -0.35, 0.3, 0.05, 0.4, 0.05); var vk = new T.Mesh(box, std(0xd93a3a)); vk.scale.set(0.4, 0.07, 0.07); vk.position.set(-0.3, -0.12, 0.3); v.group.add(vk);
      var fn = lathe(v, [[0.07, -0.9], [0.1, -0.7], [0.85, 0], [0.9, 0.05]], gl, 1.5, 0, 0), flask = lathe(v, [[0.001, 0], [0.85, 0.02], [0.14, 1.05], [0.14, 1.35], [0.19, 1.4]], gl, 1.5, -1.95, 0);
      var paper = lathe(v, [[0.02, -0.82], [0.8, -0.02]], std(0xffffff, { transparent: true, opacity: 0.8, side: T.DoubleSide }), 1.5, 0, 0);
      var resid = cyl(v, std(0x7a3a2e, { roughness: 0.95 }), 1.5, -0.66, 0, 0.3, 0.02, 0.3), fliq = liquid(v, 0xdfeaf2, 0.55, 1.5, -1.9, 0, 0.8, 0.02); fliq.scale.set(0.72, 0.02, 0.72);
      var drop = new T.Mesh(sphere, std(0xdfeaf2, { transparent: true, opacity: 0.8 })); drop.scale.setScalar(0.05); v.group.add(drop);
      var p1 = plate('Residue', 1.2); p1.position.set(1.5, 0.95, 0); p1.userData.label = true; v.group.add(p1); var p2 = plate('Solution', 1.3); p2.position.set(2.9, -1.0, 0.5); p2.userData.label = true; v.group.add(p2);
      var parts = []; for (i = 0; i < 60; i++) { var white = i < 30, s = 0.06 + rnd() * 0.04, m = grain(v, white ? std(0xf0dfd8, { roughness: 0.8, flatShading: true }) : predm, s * 1.4), r = Math.sqrt(rnd()) * 0.8, a = rnd() * 6.28; parts.push({ white: white, m: m, r: r, a: a, y: rnd(), s: s, th: 0.2 + rnd() * 0.25, ph: rnd() * 6, tt: 0.62 + rnd() * 0.22, w: 0.95 + rnd() * 0.5 }); }
      var tmpv = V(0, 0, 0), lens = [], tot = 0; for (i = 0; i + 1 < path.length; i++) { lens.push(path[i + 1].clone().sub(path[i]).length()); tot += lens[i]; }
      function along(u, out) { var s = u * tot, q = 0; while (q < lens.length - 1 && s > lens[q]) { s -= lens[q]; q++; } return out.copy(path[q]).lerp(path[q + 1], clamp(s / lens[q], 0, 1)); }
      return {
        dur: 15, apply: function (t, dt, clock) {
          var fill = ease(t / 0.16), stir = ease((t - 0.1) / 0.06) * (1 - ease((t - 0.5) / 0.06)), diss = ease((t - 0.18) / 0.3), valve = ease((t - 0.6) / 0.03), drain = ease((t - 0.62) / 0.3), lv = 0.1 + 1.55 * fill * (1 - drain * 0.88);
          liq.scale.y = lv; liq.position.y = TB + 0.05 + lv / 2; liq.material.color.setRGB(0.85 - 0.3 * diss, 0.59 + 0.22 * diss, 0.49 + 0.38 * diss); liq.material.opacity = 0.82 - 0.35 * diss;
          padl.rotation.y = clock * 6 * stir; bot.rotation.z = -0.8 * ease(t / 0.04) * (1 - ease((t - 0.14) / 0.04)); bot.position.set(-3.4 + 1.3 * ease(t / 0.04) * (1 - ease((t - 0.14) / 0.04)), 3.2 - 0.6 * ease(t / 0.04) * (1 - ease((t - 0.14) / 0.04)), 0);
          pour.visible = t > 0.04 && t < 0.15; pour.scale.set(0.05, Math.max(0.01, 3.2 - 0.6 - (TB + TH + 0.1)), 0.05); pour.position.set(-2.15, (3.2 - 0.6 + TB + TH + 0.1) / 2 - 0.1, 0); pour.position.x = -2.1; pour.scale.y = 3.2 - 0.6 - (TB + 0.05 + lv); pour.position.y = TB + 0.05 + lv + pour.scale.y / 2;
          vk.rotation.z = valve * 1.57; resid.scale.y = 0.02 + 0.5 * ease((t - 0.62) / 0.3); resid.position.y = -0.66 + resid.scale.y / 2 - 0.02;
          fliq.scale.y = 0.02 + 1.0 * drain * 0.9; fliq.position.y = -1.93 + fliq.scale.y / 2; var dr = drain > 0.02 && drain < 0.99, dd = (clock * 1.6) % 1; drop.visible = dr; drop.position.set(1.5, -0.95 - dd * dd * 0.75, 0);
          parts.forEach(function (q) {
            var p = q.m.position, sw = Math.sin(clock * 2 + q.ph);
            if (q.white) {
              var d = ease((t - q.th) / 0.18); q.m.visible = d < 0.99; q.m.scale.setScalar(q.s * 1.4 * (1 - d)); var up = stir * 0.5 + 0.1, ang = q.a + clock * (1.2 * stir + 0.15); p.set(TX + Math.cos(ang) * q.r * 0.9, TB + 0.1 + q.y * 1.3 * fill * (0.4 + stir * 0.6) + 0.04 * sw, Math.sin(ang) * q.r * 0.9);
            } else {
              var ang2 = q.a + clock * (1.0 * stir + 0.05), settle = ease((t - 0.5) / 0.1), lift = (1 - settle) * q.y * 1.0 * fill * stir * 1.4 + 0.02;
              if (t < q.tt) { p.set(TX + Math.cos(ang2) * q.r * 0.9, TB + 0.1 + lift + settle * 0 + q.s, Math.sin(ang2) * q.r * 0.9); q.m.visible = fill > 0.02; }
              else { var u = clamp((t - q.tt) / 0.1, 0, 1), pp = along(ease(u), tmpv); if (u >= 1) pp.set(1.5 + Math.cos(q.a) * q.r * 0.3, -0.62 + q.s + q.y * 0.2, Math.sin(q.a) * q.r * 0.3); p.copy(pp); }
            }
          });
          EV.cap(t < 0.14 ? 'Concentrated sodium hydroxide solution is added to powdered bauxite.' : t < 0.5 ? 'Stirring: aluminium oxide dissolves. Iron oxide and silica do not.' : t < 0.62 ? 'The undissolved impurities are ready to be filtered off.' : t < 0.92 ? 'Filtering: the solution passes through, the residue stays on the paper.' : 'The solution holds the aluminium compound. The impurities are removed.');
        }
      };
    };
    $$('[data-en]').forEach(function (b) { b.onclick = function () { ENP.manual(); EN.scene = b.dataset.en; loadEn(); ENP.restart(); }; });
    ENP = Player(EV, 'en', {
      dur: function () { return EN.S ? EN.S.dur : 12; }, apply: function (t, dt, c) { EN.S.apply(t, dt, c); },
      next: function () { EN.q = (EN.q + 1) % EN.seq.length; EN.scene = EN.seq[EN.q]; loadEn(); ENP.restart(); }
    });
    var EP = ENP;
    EV.setIntro('Drag to rotate · scroll or pinch to zoom · each method plays by itself');
    loadEn();

    /* ═══ 2. OBTAINING THE METAL ═══ */
    var RD = { scene: 'heat', S: null, seq: ['heat', 'roast', 'thermite', 'elec'], q: 0 }, RS = {}, RP = null;
    var RINFO = {
      heat: ['Low in the series: mercury', '2HgS + 3O₂ → 2HgO + 2SO₂, then 2HgO → 2Hg + O₂', 'Oxygen is lost from mercury oxide on heating', 'Mercury is an unreactive metal. Cinnabar, HgS, is heated in air, which turns it to mercury oxide. Further heating decomposes the oxide to mercury vapour, which is cooled and collected as liquid metal.'],
      roast: ['Middle of the series: zinc', '2ZnS + 3O₂ → 2ZnO + 2SO₂, then ZnO + C → Zn + CO', 'Zinc oxide is reduced by carbon', 'Sulphide ores are first roasted in excess air to change them to oxides. The oxide is then reduced by heating strongly with carbon. A carbonate ore would be heated in limited air to give the oxide, which is called calcination.'],
      thermite: ['Middle of the series: iron', 'Fe₂O₃ + 2Al → Al₂O₃ + 2Fe + heat', 'Iron oxide is reduced by aluminium', 'Aluminium is more reactive than iron, so it displaces iron from its oxide. The reaction gives out so much heat that the iron is produced molten. It is used to join railway tracks and cracked machine parts.'],
      elec: ['Top of the series: sodium', 'At the cathode Na⁺ + e⁻ → Na. At the anode 2Cl⁻ → Cl₂ + 2e⁻', 'Sodium ions are reduced at the cathode', 'Sodium is so reactive that carbon cannot reduce its compound. The molten chloride is electrolysed: the metal is deposited at the negative cathode and chlorine is released at the positive anode. Aluminium is obtained the same way from molten aluminium oxide.']
    };
    function loadRd() { RD.S = RS[RD.scene](); RP.t = 0; var i = RINFO[RD.scene]; text('rGroup', i[0]); text('rEq', i[1]); text('rRedox', i[2]); text('rNote', i[3]); pressed('rd', RD.scene); }

    function wireSeg(v, a, b, mat) { var d = b.clone().sub(a), m = new T.Mesh(cylG, mat); m.scale.set(0.035, d.length(), 0.035); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); v.group.add(m); return m; }
    function addLight(v, col) { var l = new T.PointLight(col, 0, 9, 1.6); v.group.add(l); return l; }
    var clayM = std(0x8f6a4a, { roughness: 0.9 }), brickM = std(0x6e3328, { roughness: 0.95 }), potM = std(0x7b6a5c, { roughness: 0.8, side: T.DoubleSide });

    /* ── heating alone: mercury from cinnabar ── */
    RS.heat = function () {
      var v = RDV; v.clear(); v.group.position.set(0, -0.2, 0); v.setFloor(-1.9); v.size(5.0); bench(v, 10, 4, -1.9);
      var gm = new T.MeshPhysicalMaterial({ color: 0x86b6e0, roughness: 0.03, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
      [0, 1, 2].forEach(function (k) { var l = mesh(v, box, dark, V(-2.7 + Math.cos(k * 2.094) * 0.55, -1.2, Math.sin(k * 2.094) * 0.55)); l.scale.set(0.06, 1.3, 0.06); }); var tri = mesh(v, new T.TorusGeometry(0.62, 0.04, 8, 30), dark, V(-2.7, -0.55, 0)); tri.rotation.x = Math.PI / 2;
      var fl = lathe(v, [[0.001, 0], [0.7, 0.03], [0.78, 0.5], [0.2, 1.05], [0.17, 1.4]], gm, -2.7, -0.5, 0, 32); var cr = []; var rnd = seeded(4); for (var i = 0; i < 16; i++) { var c = new T.Mesh(rhombG, std(0xd62828, { metalness: 0.2, roughness: 0.3, flatShading: true, emissive: 0xff4010, emissiveIntensity: 0 })); c.position.set((rnd() - 0.5) * 0.7, 0.12 + rnd() * 0.15, (rnd() - 0.5) * 0.6); c.scale.setScalar(0.1 + rnd() * 0.06); c.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); fl.add(c); cr.push(c); }
      var fire = burner(v, -2.7, -1.35, 0); var stR = cyl(v, steel, -0.2, -0.2, -0.6, 0.04, 3.4, 0.04); var stB = mesh(v, box, dark, V(-0.2, -1.78, -0.6)); stB.scale.set(1.0, 0.1, 0.6); var cl1 = mesh(v, box, steel, V(0.2, 0.52, -0.3)); cl1.scale.set(0.9, 0.05, 0.05); cl1.rotation.y = 0.0; cl1.position.set(0.15, 0.52, -0.3);
      var path = [V(-2.7, 0.88, 0), V(-2.7, 1.15, 0), V(-2.3, 1.35, 0), V(-1.0, 1.0, 0), V(0.2, 0.55, 0), V(1.6, 0.15, 0), V(2.3, -0.25, 0)];
      tube(v, path, 0.075, gm); var cp = path.map(function (p) { return p.clone(); }), curve = new T.CatmullRomCurve3(cp);
      var jacket = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 2.2, 24, 1, true), gm), jc = curve.getPoint(0.62); jacket.position.copy(jc); jacket.rotation.z = Math.PI / 2 - 0.27; v.group.add(jacket);
      var cw = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 2.1, 24), new T.MeshStandardMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false })); cw.position.copy(jc); cw.rotation.z = jacket.rotation.z; v.group.add(cw);
      var wp = plate('Cold water', 1.3); wp.position.set(0.2, 1.3, 0.3); wp.userData.label = true; v.group.add(wp); var vp = plate('Cinnabar, HgS', 1.7); vp.position.set(-2.7, 1.75, 0); vp.userData.label = true; v.group.add(vp); var rp = plate('Mercury', 1.2); rp.position.set(2.5, -0.8, 0.9); rp.userData.label = true; v.group.add(rp);
      var rec = lathe(v, [[0.001, 0], [0.5, 0.02], [0.5, 0.55]], gm, 2.5, -1.8, 0, 28); var pool = new T.Mesh(cylG, std(0xdfe5ec, { metalness: 1, roughness: 0.08, envMapIntensity: 1.6 })); pool.position.set(2.5, -1.78, 0); pool.scale.set(0.05, 0.02, 0.05); v.group.add(pool);
      var bead = new T.Mesh(sphere, std(0xe9eef4, { metalness: 1, roughness: 0.06, envMapIntensity: 1.8 })); bead.scale.setScalar(0.06); v.group.add(bead);
      var vap = wisps(v, 14, 0xc4ccd6, 0.5, 0.2), so2 = wisps(v, 10, 0xd9d46a, 0.32, 0.5), pts = [];
      var vapPts = []; for (i = 0; i < 18; i++) { var s = sprite(v, 0xdfe5ec, 0.2, false); vapPts.push({ s: s, seed: i / 18 }); }
      return {
        dur: 14, apply: function (t, dt, clock) {
          var heat = ease(t / 0.15) * (1 - ease((t - 0.9) / 0.08)), vapor = ease((t - 0.28) / 0.1), cond = ease((t - 0.5) / 0.1);
          fire.set(heat, clock); cr.forEach(function (c, i) { c.material.emissiveIntensity = heat * 1.1; c.scale.setScalar((0.1 + (i % 3) * 0.02) * (1 - 0.7 * ease((t - 0.25) / 0.6))); });
          so2.update(V(-2.7, 1.4, 0), V(0.05, 1, 0), 1.2, 0.5, vapor * (1 - ease((t - 0.8) / 0.1)), clock, 0.3); vap.a.forEach(function (w) { w.s.visible = false; });
          vapPts.forEach(function (q) { var u = (clock * 0.28 + q.seed) % 1, p = curve.getPoint(u * 0.62); q.s.visible = vapor > 0.02 && cond < 0.99 || (vapor > 0.02 && u < 0.62); q.s.position.copy(p); q.s.scale.setScalar(0.12 + 0.1 * Math.sin(u * 3.14)); q.s.material.opacity = 0.55 * vapor * (u < 0.55 ? 1 : 1 - (u - 0.55) / 0.07); });
          var dd = (clock * 0.9) % 1, drip = cond > 0.05; bead.visible = drip; bead.position.set(2.3, -0.3 - dd * dd * 1.3, 0); bead.scale.setScalar(0.04 + 0.04 * Math.min(1, dd * 3));
          pool.scale.set(0.06 + 0.42 * cond * (0.3 + 0.7 * ease((t - 0.5) / 0.45)), 0.02 + 0.2 * ease((t - 0.5) / 0.45), 0.06 + 0.42 * cond * (0.3 + 0.7 * ease((t - 0.5) / 0.45))); pool.position.y = -1.78 + pool.scale.y / 2; pool.visible = cond > 0.02; cw.material.opacity = 0.28 + 0.06 * Math.sin(clock * 3);
          RDV.cap(t < 0.25 ? 'Cinnabar, mercury sulphide, is heated in air in a furnace.' : t < 0.5 ? 'Heating turns the sulphide to mercury oxide, which decomposes. Sulphur dioxide escapes and mercury vapour forms.' : t < 0.9 ? 'The vapour is cooled in the condenser and liquid mercury drips into the receiver.' : 'Silvery liquid mercury has been collected. No other reducing agent was needed.');
        }
      };
    };

    /* ── roasting then carbon reduction: zinc ── */
    RS.roast = function () {
      var v = RDV; v.clear(); v.group.position.set(0, -0.1, 0); v.setFloor(-1.9); v.size(5.0); bench(v, 10, 4, -1.9);
      var lt = addLight(v, 0xff8a30); lt.position.set(0, -0.3, 1.2);
      var wallM = brickM; var back = mesh(v, box, wallM, V(0, -0.35, -0.85)); back.scale.set(3.4, 2.6, 0.3); [-1.6, 1.6].forEach(function (x) { var w = mesh(v, box, wallM, V(x, -0.35, 0)); w.scale.set(0.3, 2.6, 2.0); }); var bt = mesh(v, box, wallM, V(0, -1.55, 0)); bt.scale.set(3.4, 0.3, 2.0); var tp = mesh(v, box, wallM, V(0, 0.95, 0)); tp.scale.set(3.4, 0.3, 2.0);
      var glowBack = new T.Mesh(box, new T.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0 })); glowBack.scale.set(2.9, 2.2, 0.02); glowBack.position.set(0, -0.35, -0.68); v.group.add(glowBack);
      var ch = cyl(v, std(0x6a3028, { roughness: 0.9 }), -0.9, 1.8, -0.2, 0.22, 1.7, 0.22, false);
      var cru = lathe(v, [[0.001, 0], [0.5, 0.02], [0.62, 0.9]], potM, 0, -1.35, 0, 30), cl = new T.Mesh(new T.CylinderGeometry(0.66, 0.66, 0.08, 30), potM); cl.position.set(0, 3, 0); v.group.add(cl);
      var rnd = seeded(12), zn = [], cokes = [], i;
      for (i = 0; i < 26; i++) { var a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.42; var g = new T.Mesh(grainG, std(0xc9a63a, { roughness: 0.5, flatShading: true })); g.scale.setScalar(0.11 + rnd() * 0.05); g.position.set(Math.cos(a) * r, -1.3 + 0.12 + rnd() * 0.12, Math.sin(a) * r); v.group.add(g); zn.push(g); }
      for (i = 0; i < 18; i++) { var cg = new T.Mesh(box, std(0x15151a, { roughness: 0.4, metalness: 0.2 })); cg.scale.set(0.1 + rnd() * 0.06, 0.08 + rnd() * 0.06, 0.1 + rnd() * 0.06); cg.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); cg.visible = false; v.group.add(cg); cokes.push({ m: cg, a: rnd() * 6.28, r: Math.sqrt(rnd()) * 0.4, ts: 0.38 + rnd() * 0.1, y: rnd() * 0.15 }); }
      var pipeP = [V(0.55, -0.6, 0.2), V(1.4, -0.5, 0.4), V(2.1, -0.7, 0.6), V(2.6, -1.0, 0.7)]; var gp = new T.MeshPhysicalMaterial({ color: 0x86b6e0, roughness: 0.03, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false });
      tube(v, pipeP, 0.07, std(0x7e8691, { metalness: 0.8, roughness: 0.4 }));
      var pan = lathe(v, [[0.001, 0], [0.55, 0.02], [0.6, 0.3]], gm0(), 2.9, -1.8, 0.7, 28); function gm0() { return new T.MeshStandardMaterial({ color: 0x6a7480, metalness: 0.7, roughness: 0.4, side: T.DoubleSide }); }
      var zp = new T.Mesh(cylG, std(0xdfe5ec, { metalness: 1, roughness: 0.1, envMapIntensity: 1.5 })); zp.position.set(2.9, -1.78, 0.7); zp.scale.set(0.05, 0.02, 0.05); v.group.add(zp);
      var coFl = flameSet(v, 2.6, -0.75, 0.75, 0.5); coFl.a.forEach(function (g) { g.material.color.setHex(0x4a9aff); });
      var so2 = wisps(v, 12, 0xd9d46a, 0.4, 0.6), ar = plate('Air in', 1.0); ar.position.set(-2.3, -1.2, 0.9); ar.userData.label = true; v.group.add(ar); var p1 = plate('Zinc sulphide ZnS', 1.9); p1.position.set(0, -0.2, 1.05); p1.userData.label = true; v.group.add(p1); var p2 = plate('Zinc', 1.0); p2.position.set(2.9, -1.1, 1.3); p2.userData.label = true; v.group.add(p2);
      var ac = [0, 1, 2].map(function (k) { var s = sprite(v, 0x9fd4ff, 0.45, true); return s; }), ox = new T.Color(0xc9a63a), wh = new T.Color(0xf4f1ea);
      return {
        dur: 16, apply: function (t, dt, clock) {
          var heat = ease(t / 0.1), strong = ease((t - 0.5) / 0.08), roast = ease((t - 0.1) / 0.28), lid = ease((t - 0.46) / 0.06), red = ease((t - 0.58) / 0.34), condn = ease((t - 0.62) / 0.3);
          var gl = 0.25 * heat + 0.35 * strong; glowBack.material.opacity = gl; lt.intensity = 0.9 * heat + 0.9 * strong; lt.color.setHSL(0.07, 1, 0.55 + 0.1 * strong);
          cl.position.set(0, 3 - lid * (3 - (-1.35 + 0.9)), 0); cl.visible = lid > 0.01;
          zn.forEach(function (g) { g.material.color.copy(ox).lerp(wh, roast); g.scale.setScalar(g.scale.x); var sh = 1 - red * 0.8; g.visible = red < 0.95; g.material.emissiveIntensity = 0; });
          cokes.forEach(function (c) { var f = ease((t - c.ts) / 0.07); c.m.visible = f > 0.01 && red < 0.9; var y = 1.2 - f * (1.2 - (-1.05 + c.y)); c.m.position.set(Math.cos(c.a) * c.r, y, Math.sin(c.a) * c.r); });
          so2.update(V(0, -0.2, 0), V(-0.05, 1, 0), 2.3, 0.5, roast * (1 - lid), clock, 0.3);
          ac.forEach(function (s, k) { var u = (clock * 0.35 + k / 3) % 1; s.visible = t < 0.46 && t > 0.05; s.position.set(-2.3 + u * 1.5, -1.0 + 0.2 * Math.sin(u * 6), 0.7); s.material.opacity = 0.4 * Math.sin(u * 3.14); });
          coFl.set(strong * red * 0.9, clock); zp.scale.set(0.06 + 0.5 * condn, 0.02 + 0.2 * condn, 0.06 + 0.5 * condn); zp.position.y = -1.78 + zp.scale.y / 2; zp.visible = condn > 0.02;
          RDV.cap(t < 0.1 ? 'Zinc blende, ZnS, is placed in the furnace in a plentiful supply of air.' : t < 0.44 ? 'Roasting: the sulphide changes to white zinc oxide and sulphur dioxide gas escapes.' : t < 0.58 ? 'Carbon in the form of coke is added and the furnace is closed.' : t < 0.92 ? 'At a high temperature carbon removes oxygen from the oxide. Zinc vapour condenses and carbon monoxide burns.' : 'Zinc metal is collected: the oxide has been reduced by carbon.');
        }
      };
    };

    /* ── thermite: iron by displacement ── */
    RS.thermite = function () {
      var v = RDV; v.clear(); v.group.position.set(0, -0.35, 0); v.setFloor(-1.9); v.size(5.0);
      var ground = mesh(v, box, std(0x57534e, { roughness: 1 }), V(0, -1.85, 0)); ground.scale.set(10, 0.25, 4); ground.receiveShadow = true;
      var lt = addLight(v, 0xffa24a); lt.position.set(0, 0.4, 1.5);
      for (var i = -4; i <= 4; i++) { var sl = mesh(v, box, std(0x3a2a20, { roughness: 0.9 }), V(i * 1.0, -1.62, 0)); sl.scale.set(0.35, 0.2, 1.8); sl.castShadow = sl.receiveShadow = true; }
      var rm = std(0x8f969f, { metalness: 0.9, roughness: 0.35 });
      function rail(x0, x1) { var cx = (x0 + x1) / 2, w = x1 - x0; [[0, -1.46, 0.0, 0.62, 0.08], [0, -1.12, 0, 0.1, 0.6], [0, -0.75, 0, 0.34, 0.16]].forEach(function (a) { var b = mesh(v, box, rm, V(cx, a[1], 0)); b.scale.set(w, a[4], a[3]); b.castShadow = true; }); }
      rail(-4.5, -0.32); rail(0.32, 4.5);
      var hot = new T.MeshStandardMaterial({ color: 0xffd6a0, emissive: 0xff8a20, emissiveIntensity: 0, metalness: 0.6, roughness: 0.4 }), weld = mesh(v, box, hot, V(0, -1.0, 0)); weld.scale.set(0.64, 0.01, 0.4); weld.visible = false;
      [-1, 1].forEach(function (z) { var m = mesh(v, box, clayM, V(0, -1.27, z * 0.55)); m.scale.set(1.5, 0.5, 0.3); }); var mb = mesh(v, box, clayM, V(0, -1.55, 0)); mb.scale.set(1.5, 0.15, 1.3);
      [-1, 1].forEach(function (x) { var m = mesh(v, box, clayM, V(x * 0.7, -1.2, 0)); m.scale.set(0.25, 0.65, 1.4); });
      [-1.3, 1.3].forEach(function (x) { var l = mesh(v, box, dark, V(x, 0.0, -0.4)); l.scale.set(0.08, 3.5, 0.08); }); var rg = mesh(v, new T.TorusGeometry(0.72, 0.05, 8, 32), dark, V(0, 1.75, 0)); rg.rotation.x = Math.PI / 2; var ar = mesh(v, box, dark, V(0, 1.75, -0.4)); ar.scale.set(2.6, 0.06, 0.06);
      var cg = new T.Group(); cg.position.set(0, 1.35, 0); v.group.add(cg); var cm = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.18, 0.02], [0.62, 0.85], [0.66, 0.85]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 30), std(0x6b5a4c, { roughness: 0.85, side: T.DoubleSide })); cg.add(cm);
      var chg = new T.Mesh(cylG, std(0x6a625e, { roughness: 0.9 })); chg.scale.set(0.58, 0.04, 0.58); chg.position.y = 0.62; cg.add(chg);
      var mix = new T.Mesh(cylG, new T.MeshStandardMaterial({ color: 0x8a5a48, emissive: 0xffa040, emissiveIntensity: 0, roughness: 0.8 })); mix.scale.set(0.5, 0.45, 0.5); mix.position.y = 0.4; cg.add(mix);
      var slag = new T.Mesh(cylG, new T.MeshStandardMaterial({ color: 0xe9e5dc, emissive: 0xffb060, emissiveIntensity: 0, roughness: 0.6 })); slag.scale.set(0.58, 0.02, 0.58); slag.position.y = 0.66; slag.visible = false; cg.add(slag);
      var rib = mesh(v, box, std(0xf2f2f2, { emissive: 0xffffff, emissiveIntensity: 0 }), V(0, 2.4, 0)); rib.scale.set(0.03, 0.6, 0.03);
      var stream = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xffd9a0 })); stream.scale.set(0.07, 1, 0.07); v.group.add(stream);
      var pool = mesh(v, box, new T.MeshStandardMaterial({ color: 0xffd6a0, emissive: 0xff8a20, emissiveIntensity: 1.2, roughness: 0.4 }), V(0, -1.3, 0)); pool.scale.set(0.6, 0.01, 0.4); pool.visible = false;
      var flash = sprite(v, 0xffffff, 3.6, true), glw = sprite(v, 0xff9a40, 4.6, true), gl2 = sprite(v, 0xffd9a0, 2.2, true), sp = sparkSys(v, 160, 0xffc470, 0.085), sp2 = sparkSys(v, 90, 0xffffff, 0.07), smoke = wisps(v, 16, 0xdad6d0, 0.5, 1.4);
      var p1 = plate('Thermite mixture', 1.9); p1.position.set(1.9, 2.4, 0); p1.userData.label = true; v.group.add(p1); var p2 = plate('Rails to be joined', 2.0); p2.position.set(-2.4, -0.7, 0.9); p2.userData.label = true; v.group.add(p2); var p3 = plate('Fe₂O₃ + Al', 1.3); p3.position.set(0, 2.9, 0.2); p3.userData.label = true; v.group.add(p3);
      var cool = new T.Color(0x9aa0a8), hotC = new T.Color(0xfff0c0), red = new T.Color(0xc03a10);
      return {
        dur: 16, apply: function (t, dt, clock) {
          var ign = ease((t - 0.12) / 0.04), burn = ease((t - 0.2) / 0.03) * (1 - ease((t - 0.62) / 0.1)), tap = ease((t - 0.38) / 0.04) * (1 - ease((t - 0.58) / 0.03)), fill = ease((t - 0.4) / 0.18), cooling = ease((t - 0.6) / 0.35), mag = t > 0.1 && t < 0.2 ? 1 : 0;
          rib.material.emissiveIntensity = mag * 3; rib.scale.y = t < 0.2 ? 0.6 - 0.5 * ease((t - 0.1) / 0.1) : 0.01; rib.position.y = 2.1 + rib.scale.y / 2; rib.visible = t < 0.205;
          flash.visible = t > 0.19 && t < 0.3; flash.position.set(0, 2.15, 0); flash.material.opacity = t > 0.19 ? 0.9 * (1 - ease((t - 0.2) / 0.1)) : 0;
          var big = burn; glw.visible = big > 0.02; glw.position.set(0, 2.1, 0); glw.scale.setScalar(4.2 + 0.4 * Math.sin(clock * 30)); glw.material.opacity = 0.75 * big; gl2.visible = big > 0.02; gl2.position.set(0, 2.1, 0.1); gl2.material.opacity = 0.9 * big;
          mix.material.emissiveIntensity = 1.6 * burn + 0.4 * (1 - ease((t - 0.62) / 0.2)) * (t > 0.2 ? 1 : 0); mix.material.color.setHex(t > 0.2 ? 0xffb068 : 0x8a5a48); mix.scale.y = 0.45 - 0.12 * ease((t - 0.38) / 0.2); mix.position.y = 0.4 - 0.06 * ease((t - 0.38) / 0.2);
          slag.visible = t > 0.25; slag.scale.y = 0.03 + 0.1 * ease((t - 0.25) / 0.05); slag.position.y = 0.43 + slag.scale.y / 2 + (0.2 - 0.12 * ease((t - 0.38) / 0.2)) * 0.0; slag.material.emissiveIntensity = 1.0 * burn; chg.visible = t < 0.2;
          lt.intensity = 6 * burn + 3 * tap + 1.6 * (1 - cooling) * fill; sp.update(V(0, 2.15, 0), burn > 0.02 ? 1 : 0, clock, 0.95); sp2.update(V(0, 2.3, 0), burn > 0.02 ? 1 : 0, clock * 1.3, 0.8);
          smoke.update(V(0, 2.2, 0), V(0.1, 1, 0), 2.0, 0.9, ease((t - 0.22) / 0.05) * (1 - ease((t - 0.8) / 0.15)), clock, 0.18);
          stream.visible = tap > 0.02; var top = 1.35 + 0.1, bot = -1.32 + 0.4 * fill; stream.scale.set(0.07 * tap, top - bot, 0.07 * tap); stream.position.set(0, (top + bot) / 2, 0);
          pool.visible = fill > 0.01; pool.scale.set(0.62, 0.05 + 0.55 * fill, 0.42); pool.position.y = -1.55 + pool.scale.y / 2; var pc = hotC.clone().lerp(red, clamp(cooling * 1.6, 0, 1)).lerp(cool, clamp((cooling - 0.5) * 2, 0, 1)); pool.material.color.copy(pc); pool.material.emissiveIntensity = 1.3 * (1 - cooling);
          weld.visible = false;
          RDV.cap(t < 0.1 ? 'A mixture of iron oxide and aluminium powder is packed in a crucible above the gap between two rails.' : t < 0.2 ? 'A burning magnesium ribbon ignites the mixture.' : t < 0.4 ? 'Aluminium takes oxygen from iron oxide with a great release of heat.' : t < 0.6 ? 'The iron is formed molten and runs down into the gap.' : t < 0.95 ? 'The molten iron cools and joins the rails together.' : 'The rails are welded. Aluminium oxide slag is left behind.');
        }
      };
    };

    /* ── electrolytic reduction: sodium ── */
    RS.elec = function () {
      var v = RDV; v.clear(); v.group.position.set(0, -0.25, 0); v.setFloor(-1.9); v.size(5.0); bench(v, 10, 4, -1.9);
      var lt = addLight(v, 0xff8a30); lt.position.set(0, 0.0, 1.5); lt.intensity = 1.2;
      var vessel = lathe(v, [[0.001, 0], [1.45, 0.03], [1.5, 1.9], [1.6, 1.95]], new T.MeshPhysicalMaterial({ color: 0xb6c2d0, metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.4 }), 0, -1.6, 0, 40), melt = liquid(v, 0xff9a3a, 0.5, 0, -0.9, 0, 1.42, 1.25, 0xff5a00);
      var rnd = seeded(41), i; var anode = cyl(v, std(0x1a1a1f, { roughness: 0.6, metalness: 0.2 }), 0.8, 0.45, 0, 0.12, 3.0, 0.12), cathode = cyl(v, std(0x9aa4b2, { metalness: 0.95, roughness: 0.28 }), -0.8, 0.45, 0, 0.1, 3.0, 0.1);
      var hood = lathe(v, [[0.12, 0], [0.7, -0.85]], new T.MeshPhysicalMaterial({ color: 0x86b6e0, roughness: 0.03, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false }), 0.8, 0.15, 0, 24); hood.scale.y = -1; hood.position.y = -0.3; hood.rotation.x = 0;
      var cgas = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xc8e24a, transparent: true, opacity: 0.0, depthWrite: false })); cgas.scale.set(0.36, 0.01, 0.36); v.group.add(cgas);
      var wm = std(0xc9762f, { metalness: 0.9, roughness: 0.3 }), pts = [V(0.8, 1.95, 0), V(0.8, 2.6, 0), V(0.25, 2.6, 0), V(-0.25, 2.6, 0), V(-0.8, 2.6, 0), V(-0.8, 1.95, 0)];
      wireSeg(v, pts[0], pts[1], wm); wireSeg(v, pts[1], pts[2], wm); wireSeg(v, pts[3], pts[4], wm); wireSeg(v, pts[4], pts[5], wm);
      var batt = mesh(v, box, std(0x1b6fd1, { roughness: 0.4 }), V(0, 2.6, 0)); batt.scale.set(0.5, 0.6, 0.35); var pp = plate('+', 0.4); pp.position.set(0.55, 2.95, 0); v.group.add(pp); var pm = plate('−', 0.4); pm.position.set(-0.55, 2.95, 0); v.group.add(pm);
      var cp = plate('Cathode (−)', 1.5); cp.position.set(-1.8, 2.0, 0); cp.userData.label = true; v.group.add(cp); var ap = plate('Anode (+)', 1.4); ap.position.set(1.8, 2.0, 0); ap.userData.label = true; v.group.add(ap); var mp = plate('Molten NaCl', 1.5); mp.position.set(0, -0.2, 1.7); mp.userData.label = true; v.group.add(mp);
      var cl1 = std(0xe8a33d, { roughness: 0.3 }), cl2 = std(0x39b36b, { roughness: 0.3 }), ions = [];
      for (i = 0; i < 44; i++) { var na = i % 2 === 0, m = new T.Mesh(sphere, na ? cl1 : cl2); m.scale.setScalar(na ? 0.11 : 0.17); v.group.add(m); ions.push({ m: m, na: na, x: (rnd() - 0.5) * 2.4, y: -1.4 + rnd() * 1.1, z: (rnd() - 0.5) * 1.6, ph: rnd() * 6, sp: 0.5 + rnd() * 0.4 }); }
      var metal = new T.MeshStandardMaterial({ color: 0xe9eef4, metalness: 1, roughness: 0.08, envMapIntensity: 1.8 }), nad = []; for (i = 0; i < 14; i++) { var d = new T.Mesh(sphere, metal); d.scale.setScalar(0.06 + rnd() * 0.03); d.visible = false; v.group.add(d); nad.push({ m: d, seed: i / 14, ph: rnd() * 6 }); }
      var blob = new T.Mesh(sphere, metal); blob.position.set(-0.8, -0.34, 0); blob.scale.set(0.01, 0.01, 0.01); v.group.add(blob);
      var bub = []; for (i = 0; i < 16; i++) { var b = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0xd2ec5a, transparent: true, opacity: 0.55, depthWrite: false })); b.scale.setScalar(0.06); b.visible = false; v.group.add(b); bub.push({ m: b, seed: i / 16 }); }
      var dots = []; for (i = 0; i < 12; i++) { var dd = new T.Mesh(sphere, M.eC); dd.scale.setScalar(0.07); dd.visible = false; v.group.add(dd); dots.push(dd); }
      var lens = [], tot = 0; for (i = 0; i + 1 < pts.length; i++) { lens.push(pts[i + 1].clone().sub(pts[i]).length()); tot += lens[i]; }
      var fx = sprite(v, 0xff8a30, 3.4, true);
      return {
        dur: 15, apply: function (t, dt, clock) {
          var on = ease((t - 0.1) / 0.05), prog = ease((t - 0.15) / 0.8); lt.intensity = 1.2 + 0.4 * Math.sin(clock * 5) * on;
          melt.material.emissiveIntensity = 0.28 + 0.08 * Math.sin(clock * 2); fx.visible = true; fx.position.set(0, -0.9, 0.9); fx.material.opacity = 0.18 + 0.05 * Math.sin(clock * 3);
          ions.forEach(function (I) {
            var tgx = I.na ? -0.8 : 0.8, tx = I.x;
            if (on > 0.02) { I.x += (I.na ? -1 : 1) * dt * 0.45 * I.sp * on; var r = I.na ? -0.8 : 0.8; if ((I.na && I.x < r + 0.14) || (!I.na && I.x > r - 0.2)) { I.x = (I.na ? 1 : -1) * (0.9 + rnd() * 0.8) * (rnd() > 0.5 ? 1 : 1); I.y = -1.4 + rnd() * 1.1; I.z = (rnd() - 0.5) * 1.4; } }
            I.m.position.set(I.x + 0.05 * Math.sin(clock * 2 + I.ph), I.y + 0.05 * Math.sin(clock * 2.4 + I.ph), I.z + 0.05 * Math.cos(clock * 2.1 + I.ph));
          });
          nad.forEach(function (n) { var u = (clock * 0.3 + n.seed) % 1; n.m.visible = on > 0.4; n.m.position.set(-0.8 + 0.18 * Math.sin(n.ph + u * 6), -1.2 + u * 0.88, 0.18 * Math.cos(n.ph + u * 6)); });
          blob.scale.set(0.18 * prog + 0.01, 0.06 * prog + 0.01, 0.18 * prog + 0.01); blob.position.y = -0.31;
          bub.forEach(function (b) { var u = (clock * 0.35 + b.seed) % 1; b.m.visible = on > 0.4 && u < 0.9; b.m.position.set(0.8 + 0.12 * Math.sin(u * 14 + b.seed * 9), -1.1 + u * 1.0, 0.12 * Math.cos(u * 11 + b.seed * 5)); });
          cgas.material.opacity = 0.5 * prog; cgas.scale.y = 0.02 + 0.6 * prog; cgas.position.set(0.8, -0.2 + cgas.scale.y / 2, 0);
          dots.forEach(function (d, i) { d.visible = on > 0.02; if (on < 0.02) return; var s = (((i / dots.length) + clock * 0.25) % 1) * tot, q = 0; while (q < lens.length - 1 && s > lens[q]) { s -= lens[q]; q++; } d.position.copy(pts[q]).lerp(pts[q + 1], clamp(s / lens[q], 0, 1)); });
          RDV.cap(t < 0.1 ? 'Sodium chloride is melted so that its ions can move.' : t < 0.4 ? 'Current is passed. Sodium ions move to the negative cathode and chloride ions to the positive anode.' : t < 0.8 ? 'At the cathode, sodium ions gain electrons: they are reduced to sodium metal. Chlorine gas forms at the anode.' : 'Silvery sodium metal collects at the cathode and chlorine gas at the anode.');
        }
      };
    };
    $$('[data-rd]').forEach(function (b) { b.onclick = function () { RP.manual(); RD.scene = b.dataset.rd; loadRd(); RP.restart(); }; });
    RP = Player(RDV, 'rd', {
      dur: function () { return RD.S ? RD.S.dur : 14; }, apply: function (t, dt, c) { RD.S.apply(t, dt, c); },
      next: function () { RD.q = (RD.q + 1) % RD.seq.length; RD.scene = RD.seq[RD.q]; loadRd(); RP.restart(); }
    });
    RDV.setIntro('Drag to rotate · scroll or pinch to zoom · each route plays by itself');
    loadRd();

    /* ═══ 3. ELECTROLYTIC REFINING OF COPPER ═══ */
    var FP = null, FU = { ions: true };
    (function () {
      var v = FV; v.group.position.set(0, -0.3, 0); v.setFloor(-1.9); v.size(5.0); bench(v, 10, 4, -1.9);
      var gl = new T.MeshPhysicalMaterial({ color: 0xc9e3f7, roughness: 0.03, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
      var tank = mesh(v, box, gl, V(0, -0.25, 0)); tank.scale.set(5.0, 2.7, 2.3);
      var sol = mesh(v, box, new T.MeshPhysicalMaterial({ color: 0x2f86d8, roughness: 0.05, transparent: true, opacity: 0.26, depthWrite: false, envMapIntensity: 1.2 }), V(0, -0.45, 0)); sol.scale.set(4.9, 2.3, 2.2);
      [[-2.5, -1.15], [2.5, -1.15], [-2.5, 1.15], [2.5, 1.15]].forEach(function (c) { var p = mesh(v, box, steel, V(c[0], -0.25, c[1])); p.scale.set(0.07, 2.74, 0.07); });
      [-1.15, 1.15].forEach(function (z) { var r = mesh(v, box, steel, V(0, 1.1, z)); r.scale.set(5.06, 0.07, 0.07); [-2.5, 2.5].forEach(function (x) { var t = mesh(v, box, steel, V(x, -1.6, z)); t.scale.set(0.07, 0.07, 0.07); }); });
      var AX = -1.35, CX = 1.35, copperI = std(0x8c4a2b, { metalness: 0.7, roughness: 0.55 }), copperP = std(0xe0875f, { metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });
      var anode = mesh(v, box, copperI, V(AX, 0.0, 0)); anode.scale.set(0.6, 2.2, 1.6); anode.castShadow = true; var cath = mesh(v, box, copperP, V(CX, 0.0, 0)); cath.scale.set(0.12, 2.2, 1.6); cath.castShadow = true;
      var rnd = seeded(61), specks = []; for (var i = 0; i < 26; i++) { var sg = new T.Mesh(grainG, std(i % 2 ? 0xd8d8e0 : 0xffd24a, { metalness: 1, roughness: 0.25 })); sg.scale.setScalar(0.035 + rnd() * 0.02); var fx = rnd() < 0.5 ? -1 : 1; sg.userData = { y: -0.9 + rnd() * 1.9, z: (rnd() - 0.5) * 1.4, side: fx, depth: rnd() }; v.group.add(sg); specks.push(sg); }
      var hk = mesh(v, box, std(0xc9762f, { metalness: 0.9, roughness: 0.3 }), V(AX, 1.1, 0)); hk.scale.set(0.12, 0.05, 2.2); var hk2 = mesh(v, box, std(0xc9762f, { metalness: 0.9, roughness: 0.3 }), V(CX, 1.1, 0)); hk2.scale.set(0.12, 0.05, 2.2);
      var wm = std(0xc9762f, { metalness: 0.9, roughness: 0.3 }), pts = [V(AX, 1.15, 1.1), V(AX, 2.2, 1.1), V(-0.3, 2.2, 1.1), V(0.3, 2.2, 1.1), V(CX, 2.2, 1.1), V(CX, 1.15, 1.1)];
      wireSeg(v, pts[0], pts[1], wm); wireSeg(v, pts[1], pts[2], wm); wireSeg(v, pts[3], pts[4], wm); wireSeg(v, pts[4], pts[5], wm);
      var ps = mesh(v, box, std(0x24324a, { roughness: 0.4, metalness: 0.3 }), V(0, 2.2, 1.1)); ps.scale.set(0.8, 0.55, 0.5); var led = mesh(v, box, new T.MeshBasicMaterial({ color: 0x3ddc84 }), V(0, 2.27, 1.36)); led.scale.set(0.5, 0.12, 0.02);
      var pp = plate('+', 0.45); pp.position.set(-0.7, 2.6, 1.1); v.group.add(pp); var pm = plate('−', 0.45); pm.position.set(0.7, 2.6, 1.1); v.group.add(pm);
      var al = plate('Impure Cu (+)', 1.8); al.position.set(AX - 0.2, 1.65, 0); al.userData.label = true; v.group.add(al); var cl = plate('Pure Cu (−)', 1.6); cl.position.set(CX + 0.2, 1.65, 0); cl.userData.label = true; v.group.add(cl);
      var sl = plate('CuSO₄ solution', 1.7); sl.position.set(0, -1.75, 1.3); sl.userData.label = true; v.group.add(sl); var ml = plate('Anode mud', 1.3); ml.position.set(AX, -1.55, 0.95); ml.userData.label = true; v.group.add(ml);
      var mud = new T.Mesh(sphere, std(0x6e6a64, { roughness: 0.95 })); mud.position.set(AX, -1.55, 0); mud.scale.set(0.01, 0.01, 0.01); v.group.add(mud);
      var mdots = []; for (i = 0; i < 10; i++) { var md = new T.Mesh(grainG, std(i % 2 ? 0xd8d8e0 : 0xffd24a, { metalness: 1, roughness: 0.25 })); md.scale.setScalar(0.04); md.visible = false; v.group.add(md); mdots.push({ m: md, seed: i / 10, z: (rnd() - 0.5) * 1.3, dx: (rnd() - 0.5) * 0.5 }); }
      var ci = new T.MeshStandardMaterial({ color: 0x7fd0ff, emissive: 0x2d8cff, emissiveIntensity: 0.6, roughness: 0.2 }), ions = []; for (i = 0; i < 40; i++) { var m = new T.Mesh(sphere, ci); m.scale.setScalar(0.085); v.group.add(m); ions.push({ m: m, seed: i / 40, y: -1.1 + rnd() * 2.0, z: (rnd() - 0.5) * 1.5, ph: rnd() * 6 }); }
      var dots = [], lens = [], tot = 0; for (i = 0; i < 12; i++) { var dd = new T.Mesh(sphere, M.eC); dd.scale.setScalar(0.07); v.group.add(dd); dots.push(dd); } for (i = 0; i + 1 < pts.length; i++) { lens.push(pts[i + 1].clone().sub(pts[i]).length()); tot += lens[i]; }
      var ion = $('#rfIons'); ion.onclick = function () { FU.ions = !FU.ions; toggle(this, FU.ions, 'Show ions'); };
      FP = Player(FV, 'rf', {
        dur: function () { return 18; }, next: function () { FP.restart(); },
        apply: function (t, dt, clock) {
          var on = ease(t / 0.04), aw = 0.6 - 0.48 * t, cw = 0.12 + 0.52 * t * 0.96;
          anode.scale.x = aw; cath.scale.x = cw; led.material.color.setHex(on > 0.5 ? 0x3ddc84 : 0x555555);
          specks.forEach(function (s) { var d = s.userData, xs = AX + d.side * (aw / 2 + 0.01); s.position.set(xs, d.y, d.z); var gone = t > d.depth * 0.85 + 0.1; s.visible = !gone; });
          ions.forEach(function (I) { var u = (clock * 0.12 + I.seed) % 1; I.m.visible = FU.ions && on > 0.02; I.m.position.set(AX + aw / 2 + u * (CX - cw / 2 - AX - aw / 2), I.y + 0.06 * Math.sin(clock * 2 + I.ph), I.z); I.m.scale.setScalar(0.085 * Math.sin(Math.PI * Math.min(1, u * 1.0 + 0.0)) * 0.6 + 0.04); });
          dots.forEach(function (d, i) { d.visible = on > 0.02; var s = (((i / dots.length) + clock * 0.25) % 1) * tot, q = 0; while (q < lens.length - 1 && s > lens[q]) { s -= lens[q]; q++; } d.position.copy(pts[q]).lerp(pts[q + 1], clamp(s / lens[q], 0, 1)); });
          mud.scale.set(0.5 * t + 0.01, 0.12 * t + 0.01, 0.4 * t + 0.01); mud.position.y = -1.58 + mud.scale.y * 0.6;
          mdots.forEach(function (m) { var u = (clock * 0.25 + m.seed) % 1; m.m.visible = on > 0.1 && t < 0.97; m.m.position.set(AX + m.dx * 0.5, 0.9 - u * 2.4, m.z); if (m.m.position.y < -1.5) m.m.visible = false; });
          text('fAnode', Math.round(100 - 100 * t) + '% of the copper left'); text('fCath', '+' + Math.round(96 * t) + ' units of pure copper'); text('fMud', Math.round(4 * t) + ' units of mud');
          FV.cap(t < 0.05 ? 'The current is switched on.' : t < 0.8 ? 'Copper dissolves from the anode as Cu²⁺ ions, which travel through the solution and are deposited on the cathode as pure copper.' : 'The anode has almost gone and the cathode has grown thick. Impurities lie below as anode mud.');
        }
      });
    })();
    FV.setIntro('Drag to rotate · scroll or pinch to zoom · the electrodes change as time passes');

    /* ═══ 4. CHOOSE THE ROUTE ═══ */
    var RTS = {
      Na: { n: 'Sodium', ore: 'Rock salt (NaCl)', col: 0xf2f2ee, st: [1, 0, 1, 0], lab: ['Washing', '', 'Electrolysis of molten NaCl', ''], eq: 'Na⁺ + e⁻ → Na at the cathode', why: 'Sodium is at the top of the series. Its compounds are too stable for carbon to reduce, so the molten chloride is electrolysed.', steps: 'Enrichment, then electrolytic reduction', el: true },
      Al: { n: 'Aluminium', ore: 'Bauxite (Al₂O₃)', col: 0xb5603a, st: [1, 0, 1, 0], lab: ['Leaching with NaOH', '', 'Electrolysis of molten alumina', ''], eq: 'Al³⁺ + 3e⁻ → Al at the cathode', why: 'Aluminium is very reactive and holds oxygen too strongly for carbon. Pure alumina is dissolved, then electrolysed in molten form.', steps: 'Enrichment, then electrolytic reduction', el: true },
      Zn: { n: 'Zinc', ore: 'Zinc blende (ZnS)', col: 0xb59a4a, st: [1, 1, 1, 1], lab: ['Froth flotation', 'Roasting in air', 'Reduction with carbon', 'Electrolytic refining'], eq: '2ZnS + 3O₂ → 2ZnO + 2SO₂, then ZnO + C → Zn + CO', why: 'Zinc is in the middle of the series. The sulphide is first changed to oxide, which carbon can reduce.', steps: 'Enrichment, roasting, reduction, refining', el: false },
      Fe: { n: 'Iron', ore: 'Haematite (Fe₂O₃)', col: 0x6b2b2b, st: [1, 0, 1, 0], lab: ['Hydraulic washing', '', 'Reduction by aluminium (thermite)', ''], eq: 'Fe₂O₃ + 2Al → Al₂O₃ + 2Fe + heat', why: 'The oxide ore is already an oxide, so it can be reduced directly. A more reactive metal such as aluminium displaces the iron.', steps: 'Enrichment, then reduction', el: false },
      Cu: { n: 'Copper', ore: 'Copper glance (Cu₂S)', col: 0x4a5a58, st: [1, 1, 1, 1], lab: ['Froth flotation', 'Roasting in air', 'Self-reduction by heating', 'Electrolytic refining'], eq: '2Cu₂S + 3O₂ → 2Cu₂O + 2SO₂, then 2Cu₂O + Cu₂S → 6Cu + SO₂', why: 'Copper is low in the series, so heating the oxide with the remaining sulphide is enough. The impure copper is then refined by electrolysis.', steps: 'Enrichment, roasting, reduction, refining', el: false },
      Hg: { n: 'Mercury', ore: 'Cinnabar (HgS)', col: 0xd62828, st: [1, 0, 1, 0], lab: ['Froth flotation', '', 'Heating in air', ''], eq: '2HgS + 3O₂ → 2HgO + 2SO₂, then 2HgO → 2Hg + O₂', why: 'Mercury is very unreactive. Heating the sulphide in air changes it to the oxide, which then breaks up to give the metal.', steps: 'Enrichment, then heating', el: false }
    };
    var RTM = ['Ore', 'Enrichment', 'Roasting', 'Reduction', 'Refining'], TR = { key: 'Na', seq: ['Na', 'Al', 'Zn', 'Fe', 'Cu', 'Hg'], q: 0, S: null }, TP = null;
    var TOFF = [-4.4, -2.2, 0, 2.2, 4.4];
    function buildRoute() {
      var v = TV, r = RTS[TR.key]; v.clear(); v.group.position.set(0, -0.2, 0); v.setFloor(-1.7); v.size(5.0); bench(v, 12.5, 3.4, -1.7);
      var lt = addLight(v, 0xff9a40); lt.position.set(0, 1.3, 1.4); var st = { r: r, parts: {} }, rnd = seeded(71), i;
      var rail = mesh(v, box, std(0x232932, { roughness: 0.5 }), V(0, -1.45, 0)); rail.scale.set(10.4, 0.05, 0.5);
      for (i = 0; i < 5; i++) {
        var on = i === 0 || r.st[i - 1] === 1, x = TOFF[i], ped = cyl(v, std(on ? 0x39414d : 0x2a2f37, { roughness: 0.5, metalness: 0.2 }), x, -1.5, 0, 0.8, 0.3, 0.8); ped.receiveShadow = true;
        var pl = plate(RTM[i], 2.0); pl.position.set(x, 1.7, 0); pl.userData.label = true; v.group.add(pl); var sub = plate(r.lab[i === 0 ? 0 : i - 1 >= 0 ? (i === 1 ? 0 : i === 2 ? 1 : i === 3 ? 2 : 3) : 0] || '', 2.0); sub.visible = false;
        if (i === 0) { for (var k = 0; k < 34; k++) { var rr = Math.sqrt(rnd()) * 0.55, a = rnd() * 6.28, h = Math.max(0.02, 0.6 - rr * 0.9), g = new T.Mesh(grainG, std(r.col, { metalness: TR.key === 'Hg' ? 0.2 : 0.35, roughness: 0.5, flatShading: true })); g.scale.setScalar(0.1 + rnd() * 0.06); g.position.set(x + Math.cos(a) * rr, -1.3 + h * rnd() + 0.06, Math.sin(a) * rr); g.castShadow = true; v.group.add(g); } }
        if (i === 1) { var tk = mesh(v, box, new T.MeshPhysicalMaterial({ color: 0x86b6e0, roughness: 0.03, transparent: true, opacity: on ? 0.4 : 0.15, side: T.DoubleSide, depthWrite: false }), V(x, -0.55, 0)); tk.scale.set(1.3, 1.6, 1.0); var pr = new T.Group(); pr.position.set(x, -0.6, 0); v.group.add(pr); [0, 1].forEach(function (q) { var b = new T.Mesh(box, steel); b.scale.set(0.8, 0.1, 0.04); b.rotation.y = q * Math.PI / 2; pr.add(b); }); st.parts.prop = pr; var sh = cyl(v, steel, x, 0.2, 0, 0.03, 1.4, 0.03); st.parts.bubs = []; for (k = 0; k < 14; k++) { var bb = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); bb.scale.setScalar(0.05); bb.visible = on; v.group.add(bb); st.parts.bubs.push({ m: bb, x: x, s: k / 14 }); } }
        if (i === 2) { var fb = mesh(v, box, brickM, V(x, -0.6, 0)); fb.scale.set(1.5, 1.4, 1.2); var door = mesh(v, box, new T.MeshStandardMaterial({ color: 0x1b1b20, emissive: 0xff6a1a, emissiveIntensity: 0 }), V(x, -0.75, 0.62)); door.scale.set(0.8, 0.55, 0.04); st.parts.door = door; var chm = cyl(v, std(0x6a3028, { roughness: 0.9 }), x + 0.45, 0.3, -0.1, 0.12, 1.0, 0.12); st.parts.smoke = wisps(v, 8, 0xd9d46a, 0.35, 0.4); st.parts.smokeO = V(x + 0.45, 0.85, -0.1); }
        if (i === 3) { var cr = lathe(v, [[0.001, 0], [0.4, 0.02], [0.55, 0.65]], std(0x6b5a4c, { roughness: 0.85, side: T.DoubleSide }), x, -1.3, 0, 28), mt = liquid(v, 0xffa040, 0.9, x, -1.02, 0, 0.42, 0.18, 0xff5a00); st.parts.melt = mt; if (r.el) { [-0.2, 0.2].forEach(function (dx, q) { var e = cyl(v, q ? dark : steel, x + dx, -0.25, 0, 0.05, 1.5, 0.05); }); } st.parts.fl = flameSet(v, x, -1.45, 0.45, 0.8); st.parts.sp = sparkSys(v, 40, 0xffc470, 0.06); st.parts.spO = V(x, -0.8, 0); }
        if (i === 4) { var tk2 = mesh(v, box, new T.MeshPhysicalMaterial({ color: 0x2f86d8, roughness: 0.05, transparent: true, opacity: on ? 0.4 : 0.15, depthWrite: false }), V(x, -0.9, 0)); tk2.scale.set(1.5, 1.0, 1.0); [-0.45, 0.45].forEach(function (dx, q) { var e = mesh(v, box, std(q ? 0xe0875f : 0x8c4a2b, { metalness: 0.8, roughness: 0.35 }), V(x + dx, -0.85, 0)); e.scale.set(q ? 0.08 : 0.16, 0.9, 0.7); }); var ing = mesh(v, box, std(r.col === 0xf2f2ee ? 0xd8dde4 : 0xd8dde4, { metalness: 1, roughness: 0.2, envMapIntensity: 1.5 }), V(x, -1.2, 0)); ing.visible = false; ing.scale.set(0.0, 0.0, 0.0); st.parts.refine = tk2; }
        if (!on) { var vl = mesh(v, box, new T.MeshBasicMaterial({ color: 0xaab3be, transparent: true, opacity: 0.62, depthWrite: false }), V(x, -0.5, 0)); vl.scale.set(1.8, 2.3, 1.5); }
        st['on' + i] = on;
      }
      st.ball = new T.Mesh(sphere, std(r.col, { metalness: 0.3, roughness: 0.3, emissive: r.col, emissiveIntensity: 0.15 })); st.ball.scale.setScalar(0.3); st.ball.castShadow = true; v.group.add(st.ball); st.bg = sprite(v, 0xffe08a, 1.2, true); st.lt = lt;
      st.ingot = mesh(v, box, std(METALCOL2[TR.key] || 0xd0d6dd, { metalness: 1, roughness: 0.18, envMapIntensity: 1.7 }), V(5.5, -1.3, 0)); st.ingot.scale.set(0.01, 0.01, 0.01); st.ip = plate(r.n, 1.3); st.ip.position.set(5.5, -0.5, 0); st.ip.visible = false; v.group.add(st.ip);
      var times = [0.1]; var seq = [[TOFF[0], 0.1]]; var tt = 0; var used = [true, !!r.st[1], !!r.st[2], !!r.st[2] || true, !!r.st[3]]; // placeholder replaced below
      return st;
    }
    var METALCOL2 = { Na: 0xdfe3ea, Al: 0xc9ced6, Zn: 0xaab4c2, Fe: 0x8f969f, Cu: 0xd98a5a, Hg: 0xdfe5ec };
    function routeStations() { var r = RTS[TR.key].st; return [true, r[0] === 1, r[1] === 1, r[2] === 1, r[3] === 1]; }
    TR.S = null;
    function loadRt() {
      var r = RTS[TR.key]; TR.S = buildRoute(); TP.t = 0; text('tOre', r.ore); text('tSteps', r.steps); text('tEq', r.eq); text('tWhy', r.why); pressed('rt', TR.key);
    }
    $$('[data-rt]').forEach(function (b) { b.onclick = function () { TP.manual(); TR.key = b.dataset.rt; loadRt(); TP.restart(); }; });
    TP = Player(TV, 'rt', {
      dur: function () { return 16; }, next: function () { TR.q = (TR.q + 1) % TR.seq.length; TR.key = TR.seq[TR.q]; loadRt(); TP.restart(); },
      apply: function (t, dt, clock) {
        var S = TR.S, r = RTS[TR.key], used = routeStations(), keys = [], pos = 0, i;
        // timeline: dwell at used stations, short pause at unused ones
        var segs = [], total = 0; for (i = 0; i < 5; i++) { var dwell = used[i] ? 1.0 : 0.15; segs.push({ x0: TOFF[i], dwell: dwell, i: i }); total += dwell; if (i < 4) total += 0.55; }
        var u = t * total, x = TOFF[0], cur = -1, f = 0, acc = 0;
        for (i = 0; i < 5; i++) { var sg = segs[i]; if (u < acc + sg.dwell) { x = TOFF[i]; cur = i; f = (u - acc) / sg.dwell; break; } acc += sg.dwell; if (i < 4) { if (u < acc + 0.55) { x = TOFF[i] + (TOFF[i + 1] - TOFF[i]) * ease((u - acc) / 0.55); cur = -1; break; } acc += 0.55; } if (i === 4) { x = TOFF[4]; cur = 4; f = 1; } }
        var fin = t > 0.97 ? 1 : 0, final = u >= total - 0.001;
        S.ball.position.set(x, -0.95 + (cur === 3 ? 0.0 : 0) + 0.15 * Math.sin(clock * 4) * 0.2, 0.0); S.ball.position.y = cur === 0 ? -0.95 : cur === 1 ? -0.4 : cur === 2 ? -0.55 : cur === 3 ? -0.75 : cur === 4 ? -0.85 : -0.9;
        var prog = clamp((x - TOFF[0]) / (TOFF[4] - TOFF[0]), 0, 1); S.ball.material.color.setHex(r.col).lerp(new T.Color(METALCOL2[TR.key]), clamp((prog - 0.4) * 2, 0, 1)); S.ball.material.emissive.copy(S.ball.material.color); S.ball.material.metalness = 0.3 + 0.7 * clamp((prog - 0.4) * 2, 0, 1);
        S.bg.visible = true; S.bg.position.copy(S.ball.position); S.bg.material.opacity = 0.35 + 0.15 * Math.sin(clock * 6);
        var a1 = cur === 1 && used[1], a2 = cur === 2 && used[2], a3 = cur === 3 && used[3];
        if (S.parts.prop) { S.parts.prop.rotation.y = clock * (a1 ? 9 : 1.5); S.parts.bubs.forEach(function (b) { var q = (clock * 0.5 + b.s) % 1; b.m.visible = a1; b.m.position.set(b.x + 0.4 * Math.sin(q * 9 + b.s * 20) * 0.5, -1.15 + q * 1.2, 0.25 * Math.cos(q * 7 + b.s * 11)); }); }
        if (S.parts.door) { S.parts.door.material.emissiveIntensity = a2 ? 2.0 : 0; S.parts.smoke.update(S.parts.smokeO, V(0.05, 1, 0), 1.0, 0.3, a2 ? 1 : 0, clock, 0.3); }
        if (S.parts.melt) { S.parts.melt.material.emissiveIntensity = a3 ? 1.0 + 0.3 * Math.sin(clock * 6) : 0.0; S.parts.melt.visible = used[2] || a3; S.parts.fl.set(a3 && !r.el ? 0.8 : 0, clock); S.parts.sp.update(S.parts.spO, a3 && TR.key === 'Fe' ? 1 : 0, clock, 0.9); }
        S.lt.intensity = (a2 ? 1.6 : 0) + (a3 ? 1.8 : 0);
        if (S.parts.refine) { S.parts.refine.material.opacity = (cur === 4 && used[4]) ? 0.55 : (used[4] ? 0.4 : 0.15); }
        S.ingot.visible = final; var fe = ease((u - (total - 0.9)) / 0.5); S.ingot.visible = fe > 0.01; S.ingot.scale.set(0.9 * fe + 0.01, 0.3 * fe + 0.01, 0.5 * fe + 0.01); S.ingot.position.set(5.5, -1.45 + 0.15 * fe, 0); S.ip.visible = fe > 0.3;
        var msg = cur === 0 ? 'Ore: ' + r.ore + '.' : cur === 1 ? (r.lab[0] + ' removes the gangue.') : cur === 2 ? (used[2] ? r.lab[1] + ' changes the sulphide ore to the oxide.' : 'No roasting is needed for this metal.') : cur === 3 ? (r.lab[2] + '.') : cur === 4 ? (used[4] ? r.lab[3] + ' gives the pure metal.' : 'No separate refining step is shown for this metal.') : 'The ore moves to the next stage.';
        TV.cap(final ? 'Pure ' + r.n.toLowerCase() + ' obtained: ' + r.steps.toLowerCase() + '.' : msg);
      }
    });
    TV.setIntro('Drag to rotate · scroll or pinch to zoom · stations that are not needed stay dark');
    loadRt();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
