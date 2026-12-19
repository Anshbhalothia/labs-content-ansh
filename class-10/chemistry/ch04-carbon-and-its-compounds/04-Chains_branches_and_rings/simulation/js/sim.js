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

  var views = {}, active = 'chain';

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

    views.chain = new View('chain'); views.branch = new View('branch'); views.ring = new View('ring'); views.cmp = new View('cmp');
    var CHV = views.chain, BRV = views.branch, RGV = views.ring, CMV = views.cmp;
    var KS = 1, CL = 1.5, HL = 1.05, RC = 0.46, RH = 0.3, BRAD = 0.11, TCOS = -1 / 3, TSIN = Math.sqrt(8) / 3;
    var cMat = std(0x2d3643, { roughness: 0.35, metalness: 0.25, envMapIntensity: 1.2 }), hMat = std(0x7fa6e0, { roughness: 0.3, metalness: 0.05 }), bMat = std(0xa4b0c0, { roughness: 0.4, metalness: 0.5, envMapIntensity: 1.2 });
    var ZZ = V(0, 0, 1), YY = V(0, 1, 0);
    function tetra(a, N, phi0) {
      var u = N.clone().addScaledVector(a, -N.dot(a)); if (u.lengthSq() < 0.01) u = V(1, 0, 0).addScaledVector(a, -a.x);
      u.normalize(); var w = a.clone().cross(u), out = [], k;
      for (k = 0; k < 3; k++) { var ph = phi0 + k * 2.0944; out.push(a.clone().multiplyScalar(TCOS).addScaledVector(u, Math.cos(ph) * TSIN).addScaledVector(w, Math.sin(ph) * TSIN)); }
      return out;
    }
    function chainPar(n) { var p = [-1], i; for (i = 1; i < n; i++) p.push(i - 1); return p; }
    function layoutTree(par, N) {
      var n = par.length, kids = [], i, pos = [V(0, 0, 0)], hs = [], bonds = [];
      for (i = 0; i < n; i++) kids.push([]); for (i = 1; i < n; i++) kids[par[i]].push(i);
      function sz(i) { var s = 1; kids[i].forEach(function (k) { s += sz(k); }); return s; }
      function place(i, a) {
        var c0 = tetra(a, N, Math.PI / 2), c1 = tetra(a, N, 3 * Math.PI / 2), dirs = c0[0].x >= c1[0].x ? c0 : c1;
        var ks = kids[i].slice().sort(function (p, q) { return sz(q) - sz(p) || p - q; }), idx;
        ks.forEach(function (k, ix) { var d = dirs[ix]; pos[k] = pos[i].clone().addScaledVector(d, CL * KS); bonds.push([i, k, 1]); place(k, d.clone().negate()); });
        for (idx = ks.length; idx < 3; idx++) hs.push({ c: i, d: dirs[idx] });
        if (i === 0) hs.push({ c: 0, d: a });
      }
      var perp = V(1, 0, 0).cross(N); place(0, V(-0.8165, 0, 0).addScaledVector(perp, 0.5774));
      var cen = V(0, 0, 0); pos.forEach(function (p) { cen.add(p); }); cen.multiplyScalar(1 / n); pos.forEach(function (p) { p.sub(cen); });
      return { c: pos, bonds: bonds, h: hs, N: N };
    }
    function ringLayout(n, benz) {
      var R = (benz ? 1.45 : { 3: 0.866, 4: 1.06, 5: 1.276, 6: 1.414 }[n]) * KS, c = [], h = [], bonds = [], i;
      for (i = 0; i < n; i++) {
        var th = Math.PI * 2 * i / n, s = i % 2 ? -1 : 1, zo = (n === 6 && !benz) ? 0.25 * s * KS : 0, o = V(Math.cos(th), 0, Math.sin(th));
        c.push(V(R * o.x, zo, R * o.z));
        if (benz) h.push({ c: i, d: o.clone() });
        else if (n === 6) { h.push({ c: i, d: V(0, s, 0) }); h.push({ c: i, d: o.clone().multiplyScalar(0.943).addScaledVector(YY, -0.333 * s) }); }
        else { h.push({ c: i, d: o.clone().multiplyScalar(0.58).addScaledVector(YY, 0.81) }); h.push({ c: i, d: o.clone().multiplyScalar(0.58).addScaledVector(YY, -0.81) }); }
        bonds.push([i, (i + 1) % n, benz ? (i % 2 === 0 ? 2 : 1) : 1]);
      }
      return { c: c, bonds: bonds, h: h, N: YY };
    }
    function extent(L) { var a = V(1e9, 1e9, 1e9), b = V(-1e9, -1e9, -1e9); L.c.forEach(function (p) { a.min(p); b.max(p); }); return { w: b.x - a.x + 2.2 * KS, h: b.y - a.y + 2.2 * KS, d: b.z - a.z + 2.2 * KS }; }
    function setBond(m, p, q, w, o, k) {
      var d = q.clone().sub(p), len = d.length(); m.visible = w > 0.04 && len > 0.01; if (!m.visible) return;
      m.position.copy(p).add(q).multiplyScalar(0.5); if (o) m.position.add(o); m.quaternion.setFromUnitVectors(YY, d.multiplyScalar(1 / len)); m.scale.set(BRAD * (k || 1) * w, len, BRAD * (k || 1) * w);
    }
    function Mol(v, A, B, off, id) {
      var k = KS, n = B.c.length, cm = [], bs = [], hA = [], hB = [], i, map = {}, P = [], S = [], tag = function (m) { if (id !== undefined) m.userData.model = id; return m; };
      for (i = 0; i < n; i++) { var m = new T.Mesh(sphere, cMat); m.castShadow = true; m.userData.info = 'Carbon atom: it forms four bonds.'; v.group.add(tag(m)); cm.push(m); }
      function rodM(info, w) { var r = new T.Mesh(rod, bMat); r.castShadow = true; r.userData.info = info; v.group.add(tag(r)); return r; }
      function reg(L, k) { L.bonds.forEach(function (b) { var a = Math.min(b[0], b[1]), z = Math.max(b[0], b[1]), key = a + '-' + z; map[key] = map[key] || { i: a, j: z, a: 0, b: 0 }; map[key][k] = b[2]; }); }
      if (A) reg(A, 'a'); reg(B, 'b');
      Object.keys(map).forEach(function (k) { var e = map[k]; e.r1 = rodM('Covalent bond: a pair of electrons shared between two atoms.'); e.r2 = rodM('Double bond: two shared pairs of electrons.'); bs.push(e); });
      function hs(L, arr) { if (!L) return; L.h.forEach(function (o) { var m = new T.Mesh(sphere, hMat); m.castShadow = true; m.userData.info = 'Hydrogen atom: it forms one bond.'; v.group.add(tag(m)); arr.push({ m: m, r: rodM('Covalent bond: a pair of electrons shared between two atoms.'), c: o.c, d: o.d.clone().normalize() }); }); }
      hs(A, hA); hs(B, hB);
      function showH(arr, h) { arr.forEach(function (o) { var q = clamp(h * 1.4 - 0.4 * (o.c / Math.max(1, n - 1)), 0, 1), e = ease(q), p = P[o.c], hp = p.clone().addScaledVector(o.d, HL * k * e); o.m.visible = e > 0.02; o.m.position.copy(hp); o.m.scale.setScalar(RH * k * Math.max(e, 0.001)); setBond(o.r, p, hp, e * 0.8, null, k); }); }
      return {
        n: n, cm: cm, P: P,
        update: function (o) {
          var mm = o.mm == null ? 1 : o.mm, e = ease(mm), i;
          for (i = 0; i < n; i++) { var p = A ? A.c[i].clone().lerp(B.c[i], e) : B.c[i].clone(); p.add(off); P[i] = p; S[i] = A ? 1 : ease(clamp((o.ap == null ? 1 : o.ap) * n - i, 0, 1)); cm[i].position.copy(p); cm[i].scale.setScalar(RC * k * Math.max(S[i], 0.001)); cm[i].visible = S[i] > 0.02; }
          var fa = A ? 1 - clamp((mm - 0.4) / 0.15, 0, 1) : 0, fb = A ? clamp((mm - 0.45) / 0.15, 0, 1) : 1;
          bs.forEach(function (b) {
            var w1 = Math.min(1, (b.a ? fa : 0) + (b.b ? fb : 0)), w2 = Math.min(1, (b.a === 2 ? fa : 0) + (b.b === 2 ? fb : 0)), sc = Math.min(S[b.i], S[b.j]), dbl = b.a === 2 || b.b === 2;
            var ax = P[b.j].clone().sub(P[b.i]), pr = ax.clone().cross(B.N).normalize().multiplyScalar(0.14 * k * w2);
            setBond(b.r1, P[b.i], P[b.j], w1 * sc, dbl ? pr : null, k); setBond(b.r2, P[b.i], P[b.j], w2 * sc, dbl ? pr.clone().negate() : null, k);
          });
          showH(hA, o.hA || 0); showH(hB, o.hB || 0);
        }
      };
    }
    function capFit(v, w, h) { v.size(clamp(Math.max(w * 0.5, h * 0.6) + 1.0, 3.6, 9)); }
    function nameTags(v, name, formula, y1, y2) {
      var a = plate(name, Math.min(3.2, 0.34 * name.length + 0.9)), b = plate(formula, Math.min(2.2, 0.3 * formula.length + 0.8), '#7a3e00'); a.position.set(0, y1, 0); b.position.set(0, y2, 0); a.userData.label = b.userData.label = true; v.group.add(a); v.group.add(b); return [a, b];
    }
    var SUBN = ['', '₁', '₂', '₃', '₄', '₅', '₆'];
    var ALK = ['', ['Methane', 'CH₄', 'CH₄'], ['Ethane', 'C₂H₆', 'CH₃–CH₃'], ['Propane', 'C₃H₈', 'CH₃–CH₂–CH₃'], ['Butane', 'C₄H₁₀', 'CH₃–CH₂–CH₂–CH₃'], ['Pentane', 'C₅H₁₂', 'CH₃–CH₂–CH₂–CH₂–CH₃'], ['Hexane', 'C₆H₁₄', 'CH₃–CH₂–CH₂–CH₂–CH₂–CH₃']];

    /* ═══ 1. STRAIGHT CHAINS ═══ */
    var CHS = { n: 3, S: null, q: 2 }, CHP = null;
    function buildChain(n) {
      var v = CHV; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-2.5);
      var B = layoutTree(chainPar(n), ZZ), mol = Mol(v, null, B, V(0, 0, 0)), ex = extent(B), nt = nameTags(v, ALK[n][0], ALK[n][1], 2.75, 2.2);
      capFit(v, ex.w, 6.0);
      return {
        dur: 12, apply: function (t, dt, clock) {
          mol.update({ ap: clamp((t - 0.04) / 0.46, 0, 1), hB: clamp((t - 0.55) / 0.3, 0, 1) });
          v.group.rotation.set(0.18, 0.3 * Math.sin(clock * 0.5), 0); nt.forEach(function (p) { p.material.opacity = ease((t - 0.82) / 0.12); });
          CHV.cap(t < 0.55 ? (n === 1 ? 'A single carbon atom is the starting point.' : 'Carbon atoms join one after another and form a chain.') : t < 0.85 ? 'Each carbon atom forms four bonds. The bonds left over are filled by hydrogen atoms.' : ALK[n][0] + ' has ' + n + ' carbon and ' + (2 * n + 2) + ' hydrogen atoms: ' + ALK[n][1] + '.');
        }
      };
    }
    function loadChain() { var i = ALK[CHS.n]; CHS.S = buildChain(CHS.n); CHP.t = 0; text('chName', i[0]); text('chForm', i[1]); text('chCount', CHS.n + ' carbon, ' + (2 * CHS.n + 2) + ' hydrogen'); text('chStr', i[2]); pressed('ch', String(CHS.n)); }
    $$('[data-ch]').forEach(function (b) { b.onclick = function () { CHP.manual(); CHS.n = +b.dataset.ch; loadChain(); CHP.restart(); }; });
    CHP = Player(CHV, 'ch', { dur: function () { return CHS.S ? CHS.S.dur : 12; }, apply: function (t, dt, c) { CHS.S.apply(t, dt, c); }, next: function () { CHS.n = CHS.n % 6 + 1; loadChain(); CHP.restart(); } });
    CHV.setIntro('Drag to rotate · scroll or pinch to zoom · dark balls are carbon, light blue balls are hydrogen');
    loadChain();

    /* ═══ 2. BRANCHED CHAINS ═══ */
    var BRI = {
      but: { n: 4, par: [-1, 0, 1, 1], from: 'Butane', to: 'Isobutane', iupac: '2-methylpropane', f: 'C₄H₁₀', fs: 'CH₃–CH₂–CH₂–CH₃', ts: 'CH₃–CH(CH₃)–CH₃', same: '4 carbon atoms and 10 hydrogen atoms', note: 'Butane and isobutane both have the formula C₄H₁₀, but the carbon atoms are joined in different ways. Compounds with the same molecular formula but different structures are called structural isomers.' },
      pen1: { n: 5, par: [-1, 0, 1, 2, 1], from: 'Pentane', to: 'Isopentane', iupac: '2-methylbutane', f: 'C₅H₁₂', fs: 'CH₃–CH₂–CH₂–CH₂–CH₃', ts: 'CH₃–CH(CH₃)–CH₂–CH₃', same: '5 carbon atoms and 12 hydrogen atoms', note: 'Pentane, C₅H₁₂, has three structural isomers. One is a straight chain and the other two are branched chains. Isopentane has one branch of a single carbon atom.' },
      pen2: { n: 5, par: [-1, 0, 1, 1, 1], from: 'Pentane', to: 'Neopentane', iupac: '2,2-dimethylpropane', f: 'C₅H₁₂', fs: 'CH₃–CH₂–CH₂–CH₂–CH₃', ts: 'CH₃–C(CH₃)₂–CH₃', same: '5 carbon atoms and 12 hydrogen atoms', note: 'In neopentane one carbon atom is joined to four other carbon atoms. It still has the formula C₅H₁₂, so it is another structural isomer of pentane.' }
    };
    var BRS = { key: 'but', seq: ['but', 'pen1', 'pen2'], q: 0, S: null }, BRP = null;
    function buildBranch(key) {
      var v = BRV, c = BRI[key]; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-2.5);
      var A = layoutTree(chainPar(c.n), ZZ), B = layoutTree(c.par, ZZ), mol = Mol(v, A, B, V(0, 0, 0)), e1 = extent(A), e2 = extent(B), t1 = nameTags(v, c.from, c.f, 2.75, 2.2), t2 = nameTags(v, c.to, c.f, 2.75, 2.2);
      capFit(v, Math.max(e1.w, e2.w), Math.max(e1.h, e2.h) + 3.0);
      return {
        dur: 13, apply: function (t, dt, clock) {
          mol.update({ hA: 1 - ease((t - 0.2) / 0.12), mm: clamp((t - 0.33) / 0.3, 0, 1), hB: ease((t - 0.64) / 0.18) });
          v.group.rotation.set(0.18, 0.3 * Math.sin(clock * 0.5), 0);
          t1.forEach(function (p) { p.material.opacity = ease((t - 0.02) / 0.1) * (1 - ease((t - 0.2) / 0.08)); }); t2.forEach(function (p) { p.material.opacity = ease((t - 0.84) / 0.1); });
          BRV.cap(t < 0.2 ? c.from + ': a straight chain. No carbon atom has more than two carbon neighbours.' : t < 0.33 ? 'The hydrogen atoms are set aside so that the carbon skeleton can be seen.' : t < 0.64 ? 'One carbon atom moves from the end of the chain to a carbon in the middle. This makes a branch.' : t < 0.84 ? 'Hydrogen atoms fill all the remaining bonds.' : c.to + ' (' + c.iupac + ') has the same formula, ' + c.f + ', but a different structure. They are isomers.');
        }
      };
    }
    function loadBranch() { var c = BRI[BRS.key]; BRS.S = buildBranch(BRS.key); BRP.t = 0; text('brFrom', c.from + ': ' + c.fs); text('brTo', c.to + ' (' + c.iupac + '): ' + c.ts); text('brForm', c.f); text('brSame', c.same); text('brNote', c.note); pressed('br', BRS.key); }
    $$('[data-br]').forEach(function (b) { b.onclick = function () { BRP.manual(); BRS.key = b.dataset.br; loadBranch(); BRP.restart(); }; });
    BRP = Player(BRV, 'br', { dur: function () { return BRS.S ? BRS.S.dur : 13; }, apply: function (t, dt, c) { BRS.S.apply(t, dt, c); }, next: function () { BRS.q = (BRS.q + 1) % 3; BRS.key = BRS.seq[BRS.q]; loadBranch(); BRP.restart(); } });
    BRV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a molecule to see its branched isomer form');
    loadBranch();

    /* ═══ 3. RINGS ═══ */
    var RGI = {
      '3': { n: 3, name: 'Cyclopropane', f: 'C₃H₆', from: 'Propane, C₃H₈', bonds: '3 single bonds in the ring', note: 'The ends of a propane chain join to form a triangle of carbon atoms. Two hydrogen atoms are lost, so the formula changes from C₃H₈ to C₃H₆.' },
      '4': { n: 4, name: 'Cyclobutane', f: 'C₄H₈', from: 'Butane, C₄H₁₀', bonds: '4 single bonds in the ring', note: 'The two ends of a butane chain join to make a ring of four carbon atoms. A ring has two hydrogen atoms fewer than the chain with the same number of carbon atoms.' },
      '5': { n: 5, name: 'Cyclopentane', f: 'C₅H₁₀', from: 'Pentane, C₅H₁₂', bonds: '5 single bonds in the ring', note: 'Five carbon atoms form a ring and every carbon atom is joined to two hydrogen atoms. The formula is C₅H₁₀.' },
      '6': { n: 6, name: 'Cyclohexane', f: 'C₆H₁₂', from: 'Hexane, C₆H₁₄', bonds: '6 single bonds in the ring', note: 'Cyclohexane has six carbon atoms in a ring, joined only by single bonds. Each carbon atom is also bonded to two hydrogen atoms, so the formula is C₆H₁₂.' },
      b: { n: 6, name: 'Benzene', f: 'C₆H₆', from: 'Cyclohexane, C₆H₁₂', bonds: '3 double and 3 single bonds, alternating', note: 'Benzene is a ring of six carbon atoms with alternate single and double bonds. Each carbon atom is joined to only one hydrogen atom, and the formula is C₆H₆. Rings that contain double bonds are called unsaturated.' }
    };
    var RGS = { key: '6', seq: ['3', '4', '5', '6', 'b'], q: 3, S: null }, RGP = null;
    function buildRing(key) {
      var v = RGV, c = RGI[key], benz = key === 'b'; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-1.6);
      var A = benz ? ringLayout(6, false) : layoutTree(chainPar(c.n), YY), B = ringLayout(c.n, benz), mol = Mol(v, A, B, V(0, 0, 0)), e1 = extent(A), t1 = nameTags(v, benz ? 'Cyclohexane' : c.from.split(',')[0], benz ? 'C₆H₁₂' : c.from.split(', ')[1], 2.6, 2.05), t2 = nameTags(v, c.name, c.f, 2.6, 2.05);
      capFit(v, 8.5, 8.5);
      return {
        dur: 14, apply: function (t, dt, clock) {
          mol.update({ hA: 1 - ease((t - 0.2) / 0.12), mm: clamp((t - 0.33) / 0.3, 0, 1), hB: ease((t - 0.64) / 0.18) });
          v.group.rotation.set(0.05, 0.3 * Math.sin(clock * 0.5), 0);
          t1.forEach(function (p) { p.material.opacity = ease((t - 0.02) / 0.1) * (1 - ease((t - 0.2) / 0.08)); }); t2.forEach(function (p) { p.material.opacity = ease((t - 0.84) / 0.1); });
          RGV.cap(benz ? (t < 0.2 ? 'Cyclohexane: a ring of six carbon atoms with only single bonds.' : t < 0.33 ? 'The hydrogen atoms are removed, leaving the ring of carbon atoms.' : t < 0.64 ? 'The ring flattens and alternate single and double bonds form.' : t < 0.84 ? 'Each carbon atom takes one hydrogen atom.' : 'Benzene, C₆H₆: a flat ring with alternate double and single bonds.')
            : (t < 0.2 ? c.from + ': an open chain of ' + c.n + ' carbon atoms.' : t < 0.33 ? 'The hydrogen atoms are set aside so that the chain can bend.' : t < 0.64 ? 'The chain bends and its two ends join to make a ring.' : t < 0.84 ? 'Hydrogen atoms fill the remaining bonds. Two hydrogen atoms are lost in all.' : c.name + ', ' + c.f + ': carbon atoms joined in a ring.'));
        }
      };
    }
    function loadRing() { var c = RGI[RGS.key]; RGS.S = buildRing(RGS.key); RGP.t = 0; text('rgName', c.name); text('rgForm', c.f); text('rgFrom', c.from); text('rgBond', c.bonds); text('rgNote', c.note); pressed('rg', RGS.key); }
    $$('[data-rg]').forEach(function (b) { b.onclick = function () { RGP.manual(); RGS.key = b.dataset.rg; loadRing(); RGP.restart(); }; });
    RGP = Player(RGV, 'rg', { dur: function () { return RGS.S ? RGS.S.dur : 14; }, apply: function (t, dt, c) { RGS.S.apply(t, dt, c); }, next: function () { RGS.q = (RGS.q + 1) % 5; RGS.key = RGS.seq[RGS.q]; loadRing(); RGP.restart(); } });
    RGV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a ring to see a chain close up');
    loadRing();

    /* ═══ 4. COMPARE THE SHAPES ═══ */
    var CMI = {
      '4': [['Butane', 'C₄H₁₀', 'Straight chain', 'CH₃–CH₂–CH₂–CH₃', function () { return layoutTree(chainPar(4), ZZ); }], ['Isobutane', 'C₄H₁₀', 'Branched chain (2-methylpropane)', 'CH₃–CH(CH₃)–CH₃', function () { return layoutTree([-1, 0, 1, 1], ZZ); }], ['Cyclobutane', 'C₄H₈', 'Ring', 'Four carbon atoms in a ring, each with two hydrogen atoms', function () { return ringLayout(4, false); }]],
      '5': [['Pentane', 'C₅H₁₂', 'Straight chain', 'CH₃–CH₂–CH₂–CH₂–CH₃', function () { return layoutTree(chainPar(5), ZZ); }], ['Isopentane', 'C₅H₁₂', 'Branched chain (2-methylbutane)', 'CH₃–CH(CH₃)–CH₂–CH₃', function () { return layoutTree([-1, 0, 1, 2, 1], ZZ); }], ['Cyclopentane', 'C₅H₁₀', 'Ring', 'Five carbon atoms in a ring, each with two hydrogen atoms', function () { return ringLayout(5, false); }]],
      '6': [['Hexane', 'C₆H₁₄', 'Straight chain', 'CH₃–CH₂–CH₂–CH₂–CH₂–CH₃', function () { return layoutTree(chainPar(6), ZZ); }], ['Isohexane', 'C₆H₁₄', 'Branched chain (2-methylpentane)', 'CH₃–CH(CH₃)–CH₂–CH₂–CH₃', function () { return layoutTree([-1, 0, 1, 2, 3, 1], ZZ); }], ['Cyclohexane', 'C₆H₁₂', 'Ring, single bonds only', 'Six carbon atoms in a ring, each with two hydrogen atoms', function () { return ringLayout(6, false); }], ['Benzene', 'C₆H₆', 'Ring with alternate double bonds', 'Six carbon atoms in a ring, each with one hydrogen atom', function () { return ringLayout(6, true); }]]
    };
    var CMN = { '4': 'Butane and isobutane have the same formula, C₄H₁₀, but different structures, so they are isomers. Cyclobutane is a ring and has two hydrogen atoms fewer, C₄H₈.', '5': 'Pentane and isopentane both have the formula C₅H₁₂ but different structures, so they are isomers. The ring, cyclopentane, has two hydrogen atoms fewer, C₅H₁₀.', '6': 'Hexane and isohexane both have the formula C₆H₁₄ but different structures. Cyclohexane, C₆H₁₂, is a ring with single bonds. Benzene, C₆H₆, is a ring with alternate double bonds.' };
    var CMS = { key: '4', seq: ['4', '5', '6'], q: 0, sel: 0, S: null }, CMP = null;
    function readCm() { var m = CMI[CMS.key][CMS.sel]; text('cName', m[0]); text('cForm', m[1]); text('cType', m[2]); text('cStr', m[3]); text('cNote', 'Compounds with the same molecular formula but different structures are called structural isomers. ' + CMN[CMS.key]); }
    function buildCmp(key) {
      var v = CMV, set = CMI[key]; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-2.6); KS = 0.7;
      var L = set.map(function (m) { return m[4](); }), ex = L.map(extent), rows = set.length > 3 ? [[0, 1], [2, 3]] : [[0, 1], [2]], mols = [], tags = [], hl = [], maxW = 0;
      rows.forEach(function (row, ri) {
        var tot = 0; row.forEach(function (k) { tot += ex[k].w + 0.9; }); tot -= 0.9; maxW = Math.max(maxW, tot); var x = -tot / 2, y0 = ri ? -2.15 : 1.6;
        row.forEach(function (k) {
          var m = set[k], cx = x + ex[k].w / 2, mol = Mol(v, null, L[k], V(cx, y0, 0), k), a = plate(m[0], Math.min(3.0, 0.36 * m[0].length + 1.1)), b = plate(m[1], 1.8, '#7a3e00');
          a.position.set(cx, y0 + 1.6, 0); b.position.set(cx, y0 + 1.05, 0); a.userData.label = b.userData.label = true; v.group.add(a); v.group.add(b); tags[k] = [a, b];
          var g = sprite(v, 0x4ea1ff, Math.max(ex[k].w, 3.0) * 1.15, true); g.position.set(cx, y0, -1.4); hl[k] = g;
          var hb = new T.Mesh(box, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.scale.set(ex[k].w, 2.8, 2.4); hb.position.set(cx, y0, 0); hb.userData.info = m[0] + ' (' + m[1] + '): ' + m[2].toLowerCase() + '.'; hb.userData.model = k; v.group.add(hb);
          mols[k] = { mol: mol, s: 0.03 + k * 0.15 }; x += ex[k].w + 0.9;
        });
      });
      KS = 1; v.size(clamp(maxW * 0.42 + 1.5, 4.6, 10));
      return {
        dur: 13, apply: function (t, dt, clock) {
          mols.forEach(function (o, k) { o.mol.update({ ap: clamp((t - o.s) / 0.2, 0, 1), hB: clamp((t - o.s - 0.18) / 0.2, 0, 1) }); var ok = ease((t - o.s - 0.35) / 0.1); tags[k][0].material.opacity = tags[k][1].material.opacity = ok; hl[k].visible = CMS.sel === k && ok > 0.5; hl[k].material.opacity = 0.35 + 0.1 * Math.sin(clock * 3); });
          v.group.rotation.set(0.12, 0.12 * Math.sin(clock * 0.5), 0);
          CMV.cap(t < 0.8 ? 'Each structure is built from carbon atoms joined together, with hydrogen atoms on the remaining bonds.' : CMN[key]);
        }
      };
    }
    function loadCmp() { CMS.S = buildCmp(CMS.key); CMP.t = 0; readCm(); pressed('cm', CMS.key); }
    $$('[data-cm]').forEach(function (b) { b.onclick = function () { CMP.manual(); CMS.key = b.dataset.cm; CMS.sel = 0; loadCmp(); CMP.restart(); }; });
    CMV.onTap = function (o) { if (o.userData.model === undefined) return; CMP.manual(); CMS.sel = o.userData.model; readCm(); };
    CMP = Player(CMV, 'cm', { dur: function () { return CMS.S ? CMS.S.dur : 13; }, apply: function (t, dt, c) { CMS.S.apply(t, dt, c); }, next: function () { CMS.q = (CMS.q + 1) % 3; CMS.key = CMS.seq[CMS.q]; CMS.sel = 0; loadCmp(); CMP.restart(); } });
    CMV.setIntro('Drag to rotate · tap a molecule to read about it · compare chains, branches and rings');
    loadCmp();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
