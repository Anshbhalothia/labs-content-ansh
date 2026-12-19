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

  var views = {}, active = 'rust';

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

    views.rust = new View('rust'); views.mech = new View('mech'); views.protect = new View('protect'); views.alloy = new View('alloy');
    var RUV = views.rust, MCV = views.mech, PTV = views.protect, ALV = views.alloy;
    var GL = new T.MeshPhysicalMaterial({ color: 0x6fa3d6, roughness: 0.03, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
    function mix(a, b, k) { return a + (b - a) * k; }
    function tubePts(R, top, closed) { var p = [], n = 10, i; for (i = 0; i <= n; i++) { var a = i / n * Math.PI / 2; p.push([R * Math.sin(a), R - R * Math.cos(a)]); } p.push([R, top]); if (closed) { p.push([R * 0.5, top]); p.push([0, top]); } else p.push([R + 0.05, top + 0.04]); return p; }
    var crustG = (function () { var g = new T.CylinderGeometry(1, 1, 1, 9, 16), p = g.attributes.position, r = seeded(9); for (var i = 0; i < p.count; i++) { var k = 1 + (r() - 0.5) * 0.5, y = p.getY(i); if (Math.abs(y) < 0.5) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } g.computeVertexNormals(); return g; })();
    var rustC1 = new T.Color(0xb5562a), rustC2 = new T.Color(0x8a3515), steelC = new T.Color(0x6d7783), rustDark = new T.Color(0x6d3418);

    /* ═══ 1. RUSTING EXPERIMENT ═══ */
    var RU = { salt: false, S: null }, RUP = null;
    function makeNail(v, x, y, z, tilt) {
      var g = new T.Group(); g.position.set(x, y, z); g.rotation.z = tilt; v.group.add(g);
      var m = std(0x6d7783, { metalness: 0.9, roughness: 0.3, envMapIntensity: 1.4 });
      var sh = new T.Mesh(cylG, m); sh.scale.set(0.06, 1.8, 0.06); sh.castShadow = true; g.add(sh);
      var hd = new T.Mesh(cylG, m); hd.scale.set(0.14, 0.07, 0.14); hd.position.y = 0.9; g.add(hd);
      var tip = new T.Mesh(new T.ConeGeometry(1, 1, 12), m); tip.scale.set(0.06, 0.28, 0.06); tip.position.y = -1.04; g.add(tip);
      var cm = std(0xb5562a, { roughness: 0.95, flatShading: true, transparent: true, opacity: 0 }), cr = new T.Mesh(crustG, cm); cr.scale.set(0.06, 1.9, 0.06); cr.position.y = -0.02; g.add(cr);
      var ch = new T.Mesh(crustG, cm); ch.scale.set(0.15, 0.1, 0.15); ch.position.y = 0.9; g.add(ch);
      return { g: g, m: m, cm: cm, cr: cr, ch: ch, set: function (k) { m.color.copy(steelC).lerp(rustDark, k * 0.8); m.metalness = mix(0.9, 0.3, k); m.roughness = mix(0.28, 0.8, k); cm.opacity = Math.min(1, k * 1.5); cm.color.copy(rustC1).lerp(rustC2, k * 0.6); var w = 0.06 + 0.05 * k; cr.scale.x = cr.scale.z = w; ch.scale.x = ch.scale.z = 0.15 + 0.03 * k; } };
    }
    function buildRust() {
      var v = RUV; v.clear(); v.group.position.set(0, -0.35, 0); v.setFloor(-1.9); v.size(5.3); bench(v, 11.5, 4.2, -1.9);
      var rk = mesh(v, box, std(0x5b4636, { roughness: 0.7 }), V(0, -1.55, 0)); rk.scale.set(8.6, 0.5, 1.7); rk.receiveShadow = true;
      var Y0 = -1.3, R = 0.62, H = 3.6, XS = [-2.8, 0, 2.8], i, j, rnd = seeded(12), S = { tubes: [] };
      var tcol = [0xbfdcf4, 0xbfdcf4, 0xbfdcf4];
      XS.forEach(function (x, n) {
        var gl = lathe(v, tubePts(R, H, false), GL, x, Y0, 0, 36); gl.renderOrder = 3;
        var ttl = plate(['A  Dry air', 'B  Boiled water', 'C  Plain water'][n], 1.9); ttl.position.set(x, Y0 + H + 0.95, 0); ttl.userData.label = true; v.group.add(ttl);
        var sub = plate(['CaCl₂ dries air', 'Oil blocks air', 'Air dissolved'][n], 1.7, '#5a6b82'); sub.position.set(x, Y0 + H + 0.55, 0); sub.userData.label = true; v.group.add(sub);
      });
      /* A: granules + cork */
      var wm = std(0xf4f4ef, { roughness: 0.85, flatShading: true });
      for (i = 0; i < 26; i++) { var q = rnd() * 6.283, rr = Math.sqrt(rnd()) * 0.42, gr = mesh(v, pebble, wm, V(XS[0] + Math.cos(q) * rr, Y0 + 0.14 + rnd() * 0.22, Math.sin(q) * rr), 0.09 + rnd() * 0.04); gr.castShadow = true; }
      var cork = cyl(v, std(0xb98a57, { roughness: 0.9 }), XS[0], Y0 + H + 0.02, 0, 0.6, 0.4, 0.6); cork.castShadow = true;
      /* B, C: water */
      var lvl = 2.8, wB = new T.MeshPhysicalMaterial({ color: 0xbfdcf4, roughness: 0.05, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.2 });
      var wC = wB.clone(); lathe(v, tubePts(R - 0.03, lvl, true), wB, XS[1], Y0 + 0.03, 0, 36); lathe(v, tubePts(R - 0.03, lvl, true), wC, XS[2], Y0 + 0.03, 0, 36);
      var oil = cyl(v, new T.MeshPhysicalMaterial({ color: 0xe2b630, roughness: 0.1, transparent: true, opacity: 0.7, depthWrite: false }), XS[1], Y0 + lvl + 0.12, 0, R - 0.04, 0.2, R - 0.04);
      var nails = [makeNail(v, XS[0] + 0.05, Y0 + 1.5, 0.02, 0.1), makeNail(v, XS[1] + 0.05, Y0 + 1.35, 0.02, 0.1), makeNail(v, XS[2] + 0.05, Y0 + 1.35, 0.02, 0.1)];
      /* air dots */
      var airM = std(0x6fa8e0, { roughness: 0.3, emissive: 0x22406a, emissiveIntensity: 0.5 }), dots = [];
      function addDots(cx, y1, y2, n, rad) { for (var k = 0; k < n; k++) { var d = mesh(v, sphere, airM, V(cx, y1, 0), 0.06); dots.push({ m: d, cx: cx, y1: y1, y2: y2, rad: rad, s: rnd() * 10, a: rnd() * 6.283, b: rnd() }); } }
      addDots(XS[0], Y0 + 0.7, Y0 + H - 0.1, 9, 0.38); addDots(XS[2], Y0 + lvl + 0.15, Y0 + H - 0.1, 5, 0.38); addDots(XS[2], Y0 + 0.5, Y0 + lvl - 0.1, 8, 0.36);
      /* flakes, cloud, salt */
      var flakes = []; for (i = 0; i < 16; i++) { var fm = mesh(v, box, std(i % 2 ? 0xa8481f : 0x8a3a18, { roughness: 0.95, flatShading: true }), V(0, 0, 0)); fm.visible = false; flakes.push({ m: fm, y: -0.2 + rnd() * 1.9, th: 0.35 + i * 0.035, ex: (rnd() - 0.5) * 0.7, ez: (rnd() - 0.5) * 0.7, sz: 0.06 + rnd() * 0.06, ry: rnd() * 3 }); }
      var cloud = sprite(v, 0xd9792e, 2.0, false); cloud.position.set(XS[2] + 0.05, Y0 + 1.4, 0.05);
      var salts = []; for (i = 0; i < 14; i++) { var sm = mesh(v, box, std(0xffffff, { roughness: 0.3 }), V(XS[2] + (rnd() - 0.5) * 0.7, Y0 + 0.14 + rnd() * 0.1, (rnd() - 0.5) * 0.6), 0.08); sm.rotation.set(rnd(), rnd(), rnd()); salts.push(sm); }
      var tint = new T.Color(), tc0 = new T.Color(0xbfdcf4), tc1 = new T.Color(0xd8a36c);
      return {
        dur: 14, apply: function (t, dt, clock) {
          var day = t * 7, rate = RU.salt ? 2.3 : 1, kC = ease(clamp((day - 0.3) * rate / 6.8, 0, 1));
          nails[0].set(0); nails[1].set(0); nails[2].set(kC);
          flakes.forEach(function (f, n) { var u = ease((kC - f.th) / 0.22 * 1.0); f.m.visible = u > 0.01; var nx = XS[2] + 0.05 + (f.y + 0.9) * 0.0, ny = Y0 + 1.35 + f.y * 0.5; f.m.position.set(mix(nx + 0.1, XS[2] + f.ex, u), mix(ny, Y0 + 0.2 + (n % 3) * 0.05, u), mix(0.02, f.ez, u)); f.m.scale.setScalar(f.sz * Math.min(1, u * 3)); f.m.rotation.set(f.ry + u * 3, f.ry * 2 + u * 4, 0); });
          tint.copy(tc0).lerp(tc1, kC * 0.9); wC.color.copy(tint); wC.opacity = 0.5 + 0.12 * kC;
          cloud.visible = kC > 0.05; cloud.material.opacity = 0.45 * kC;
          salts.forEach(function (s) { s.visible = RU.salt; s.scale.setScalar(0.08 * mix(1, 0.3, ease(day / 3))); });
          dots.forEach(function (d) { var a = d.a + clock * 0.6 + d.s, yy = d.y1 + (d.y2 - d.y1) * (0.5 + 0.5 * Math.sin(clock * 0.5 + d.s)); d.m.position.set(d.cx + Math.cos(a) * d.rad * d.b, yy, Math.sin(a * 1.3) * d.rad * d.b); });
          var dd = Math.floor(day); text('ruDay', 'Day ' + (day >= 6.95 ? 7 : dd) + ' of 7');
          text('ruA', 'No rust: air is present but no water.'); text('ruB', 'No rust: water is present but no air.');
          text('ruC', kC < 0.08 ? 'Nail still bright' : kC < 0.6 ? 'Reddish-brown rust forming' : 'Heavy rust: air and water are both present');
          RUV.cap(day < 0.4 ? 'Day 0: three clean, bright iron nails are set up in three different conditions.' : kC < 0.25 ? 'The nail in tube C starts to dull. Tubes A and B stay bright.' : kC < 0.85 ? 'Reddish-brown rust builds up on the nail in tube C only.' : (RU.salt ? 'Only the nail with air and water has rusted, and salt made it happen faster.' : 'After a week only the nail with both air and water has rusted.'));
        }
      };
    }
    function loadRust() { RU.S = buildRust(); RUP.t = 0; }
    $('#ruSalt').onclick = function () { RUP.manual(); RU.salt = !RU.salt; toggle(this, RU.salt, 'Salt in tube C'); loadRust(); RUP.restart(); };
    toggle($('#ruSalt'), false, 'Salt in tube C');
    RUP = Player(RUV, 'ru', { dur: function () { return RU.S ? RU.S.dur : 14; }, apply: function (t, dt, c) { RU.S.apply(t, dt, c); }, next: function () { RU.salt = !RU.salt; toggle($('#ruSalt'), RU.salt, 'Salt in tube C'); loadRust(); RUP.restart(); } });
    RUV.setIntro('Drag to rotate · scroll or pinch to zoom · move the time slider to jump to any day');
    loadRust();

    /* ═══ 2. CORROSION OF DIFFERENT METALS ═══ */
    var MCI = {
      Fe: { n: 'Iron', sym: 'Fe', base: 0x8d939b, cols: [0x9c4a22, 0x823a19, 0xa9562b], th: 0.55, rough: 0.95, met: 0.1, gases: ['O2', 'H2O'], pl: 'Rust', prod: 'Rust (hydrated iron(III) oxide)', form: 'Fe₂O₃·xH₂O', colour: 'Reddish-brown and flaky', eff: 'Rust is porous and flakes off, so fresh iron below is attacked again and again.', note: 'Iron rusts in moist air. The rust is porous and flaky, so it does not protect the iron beneath it. Rusting keeps going until the iron is eaten away.' },
      Al: { n: 'Aluminium', sym: 'Al', base: 0xc3cad3, cols: [0xdcecf8, 0xcfe4f4, 0xe6f1fa], th: 0.07, rough: 0.2, met: 0.2, gases: ['O2'], pl: 'Thin Al₂O₃ film', prod: 'Aluminium oxide', form: 'Al₂O₃', colour: 'A thin, colourless layer', eff: 'The thin layer sticks firmly and stops oxygen reaching the metal, so corrosion stops.', note: 'The oxide layer on aluminium is very thin but tough. It protects the metal underneath, so aluminium does not corrode deeply. This layer can be made thicker by anodising.', film: true },
      Cu: { n: 'Copper', sym: 'Cu', base: 0xb87333, cols: [0x3a9477, 0x2c8066, 0x4aa386], th: 0.2, rough: 0.7, met: 0.2, gases: ['O2', 'H2O', 'CO2'], pl: 'Green coating', prod: 'Basic copper carbonate', form: 'CuCO₃·Cu(OH)₂', colour: 'Green coating', eff: 'The green coating covers the copper surface and slows down further corrosion.', note: 'Copper slowly reacts with moist carbon dioxide in the air and gets a green coat. This coating covers the surface of the metal.' },
      Ag: { n: 'Silver', sym: 'Ag', base: 0xdde0e6, cols: [0x25252c, 0x34343d, 0x1c1c22], th: 0.09, rough: 0.35, met: 0.6, gases: ['H2S'], pl: 'Black Ag₂S', prod: 'Silver sulphide', form: 'Ag₂S', colour: 'Black tarnish', eff: 'Only the surface is affected. Silver articles turn dull and black over time.', note: 'Silver reacts with sulphur in the air and becomes coated with black silver sulphide. This is why silver articles become black after some time.' }
    };
    var MGAS = { O2: ['Oxygen', 0xe0584e], H2O: ['Water vapour', 0x4a90d9], CO2: ['Carbon dioxide', 0x8c929c], H2S: ['Sulphur gas', 0xd8c23a] };
    function molecule(v, kind) {
      var g = new T.Group(), r = MGAS[kind][1], mm = std(r, { roughness: 0.3, metalness: 0.1 }), wm2 = std(0xffffff, { roughness: 0.3 }), a;
      function sp(m, x, y, s) { var q = new T.Mesh(sphere, m); q.position.set(x, y, 0); q.scale.setScalar(s); g.add(q); }
      if (kind === 'O2') { sp(mm, -0.085, 0, 0.09); sp(mm, 0.085, 0, 0.09); }
      else if (kind === 'CO2') { sp(std(0x555b66), 0, 0, 0.1); sp(std(0xe0584e), -0.18, 0, 0.09); sp(std(0xe0584e), 0.18, 0, 0.09); }
      else { sp(mm, 0, 0, kind === 'H2S' ? 0.11 : 0.1); sp(wm2, -0.11, -0.08, 0.055); sp(wm2, 0.11, -0.08, 0.055); }
      v.group.add(g); return g;
    }
    var MC = { key: 'Fe', seq: ['Fe', 'Al', 'Cu', 'Ag'], q: 0, S: null }, MCP = null;
    function buildMech(key) {
      var v = MCV, c = MCI[key]; v.clear(); v.group.position.set(0, -0.2, 0); v.setFloor(-1.9); v.size(4.4); bench(v, 11, 4.4, -1.9);
      var topY = -0.7, blk = mesh(v, box, std(c.base, { metalness: 0.9, roughness: 0.32, envMapIntensity: 1.3 }), V(0, -1.25, 0)); blk.scale.set(4.0, 1.1, 2.6); blk.castShadow = blk.receiveShadow = true;
      var cm = c.cols.map(function (h) { return std(h, { roughness: c.rough, metalness: c.met, flatShading: !c.film, transparent: !!c.film, opacity: c.film ? 0.55 : 1, emissive: c.film ? 0x9cc4e4 : 0x000000, emissiveIntensity: c.film ? 0.35 : 0, depthWrite: !c.film }); });
      var NX = 8, NZ = 5, cw = 4.0 / NX, cd = 2.6 / NZ, rnd = seeded(40 + key.charCodeAt(0)), cells = [], pits = [], i, j;
      for (i = 0; i < NX; i++) for (j = 0; j < NZ; j++) {
        var m = new T.Mesh(box, cm[(i + j * 3) % 3]); m.castShadow = true; v.group.add(m);
        var cx = (i - (NX - 1) / 2) * cw, cz = (j - (NZ - 1) / 2) * cd, fe = key === 'Fe';
        var pit = mesh(v, sphere, std(0x4c4f56, { roughness: 0.8 }), V(cx, topY + 0.01, cz), 1); pit.scale.set(cw * 0.3, 0.02, cd * 0.3); pit.visible = false;
        cells.push({ m: m, cx: cx, cz: cz, h: c.th * (c.film ? 1 : 0.6 + 0.8 * rnd()), s: rnd() * 0.35, tf: 0.62 + rnd() * 0.3, lx: cx + (rnd() - 0.5) * 1.6, lz: (cz >= 0 ? 1 : -1) * (1.7 + rnd() * 0.8) * 1.0, rx: rnd() * 4, rz: rnd() * 4, pit: pit, sx: cw * 0.98, sz: cd * 0.98 });
      }
      var mols = [], n = 26, k;
      for (k = 0; k < n; k++) { var kind = c.gases[k % c.gases.length], g = molecule(v, kind); mols.push({ g: g, x0: (rnd() - 0.5) * 3.6, z0: (rnd() - 0.5) * 2.2, s: rnd(), w: rnd() * 6 }); }
      c.gases.forEach(function (kd, q) { var lg = molecule(v, kd); lg.position.set(-3.3 + q * 2.1, 2.55, 0); lg.scale.setScalar(1.3); var pp = plate(MGAS[kd][0], 1.5); pp.position.set(-2.4 + q * 2.1, 2.55, 0); pp.userData.label = true; v.group.add(pp); });
      var nm = plate(c.n + '  (' + c.sym + ')', 1.8); nm.position.set(0, -1.25, 1.45); nm.userData.label = true; v.group.add(nm);
      var pl = plate(c.pl, 1.9, '#7a2f12'); pl.position.set(0, 0.35, 1.0); pl.userData.label = true; v.group.add(pl);
      return {
        dur: 12, apply: function (t, dt, clock) {
          cells.forEach(function (q) {
            var g = ease((t - q.s) / 0.5), m = q.m, fe = key === 'Fe', u = fe ? (t - q.tf) / 0.2 : -1;
            if (u > 0) { var uu = Math.min(1, u); m.position.set(mix(q.cx, q.lx, ease(uu)), mix(topY + q.h / 2, -1.75 + 0.07, uu * uu), mix(q.cz, q.lz, ease(uu))); m.rotation.set(q.rx * uu, 0, q.rz * uu); m.scale.set(q.sx * mix(1, 0.8, uu), Math.min(q.h, 0.14), q.sz * mix(1, 0.8, uu)); m.visible = true; q.pit.visible = true; q.pit.scale.set(q.sx * 0.38 * uu, 0.02, q.sz * 0.38 * uu); }
            else { m.rotation.set(0, 0, 0); var hh = Math.max(0.002, q.h * g); m.scale.set(q.sx, hh, q.sz); m.position.set(q.cx, topY + hh / 2, q.cz); m.visible = g > 0.01; }
          });
          mols.forEach(function (o) { var u = (clock * 0.14 + o.s) % 1, yE = topY + c.th * 0.5 * ease(t * 1.6) + 0.1; o.g.position.set(o.x0 + 0.25 * Math.sin(u * 8 + o.w), mix(2.9, yE, Math.pow(u, 1.1)), o.z0 + 0.2 * Math.cos(u * 7 + o.w)); o.g.rotation.set(clock * 1.3 + o.w, clock + o.w, 0); o.g.scale.setScalar(u > 0.9 ? Math.max(0.01, (1 - u) * 10) : 1); });
          pl.material.opacity = ease((t - 0.3) / 0.2);
          MCV.cap(key === 'Fe' ? (t < 0.2 ? 'Iron is in moist air. Oxygen and water vapour keep touching the surface.' : t < 0.6 ? 'A reddish-brown layer of rust builds up. Rust is porous.' : 'The flaky rust falls off and the fresh iron below starts to rust as well.')
            : key === 'Al' ? (t < 0.3 ? 'Aluminium reacts with oxygen in the air at once.' : 'A very thin, tough oxide layer forms and stops any further corrosion.')
            : key === 'Cu' ? (t < 0.3 ? 'Copper slowly reacts with moist air that contains carbon dioxide.' : 'A green coating of basic copper carbonate forms on the surface.')
            : (t < 0.3 ? 'Silver reacts with sulphur in the air.' : 'A black coating of silver sulphide forms and the silver tarnishes.'));
        }
      };
    }
    function loadMech() { var c = MCI[MC.key]; MC.S = buildMech(MC.key); MCP.t = 0; text('mProd', c.prod); text('mForm', c.form); text('mColour', c.colour); text('mEffect', c.eff); text('mNote', c.note); pressed('mt', MC.key); }
    $$('[data-mt]').forEach(function (b) { b.onclick = function () { MCP.manual(); MC.key = b.dataset.mt; loadMech(); MCP.restart(); }; });
    MCP = Player(MCV, 'mt', { dur: function () { return MC.S ? MC.S.dur : 12; }, apply: function (t, dt, c) { MC.S.apply(t, dt, c); }, next: function () { MC.q = (MC.q + 1) % MC.seq.length; MC.key = MC.seq[MC.q]; loadMech(); MCP.restart(); } });
    MCV.setIntro('Drag to rotate · scroll or pinch to zoom · choose a metal to compare');
    loadMech();

    /* ═══ 3. PREVENTING CORROSION ═══ */
    var PTI = [
      { n: 'Bare iron', m: 'No protection (bare iron)', how: 'Air and moisture touch the iron directly, so it rusts all over.', use: 'Not suitable for use outdoors', scr: 'Already unprotected: it rusts everywhere.', tap: 'Bare iron: nothing keeps air and water away, so it rusts.' },
      { n: 'Painted', m: 'Painting', how: 'A layer of paint keeps air and moisture away from the iron.', use: 'Bridges, gates, railings, car bodies', scr: 'Where the paint is scratched, air and water reach the iron and rust starts.', tap: 'Painting: paint keeps air and moisture away from the iron.' },
      { n: 'Greased', m: 'Oiling and greasing', how: 'A film of oil or grease keeps air and moisture away from the iron.', use: 'Machine parts, tools, cycle chains, hinges', scr: 'Where the film is rubbed off, the iron is exposed and rust starts.', tap: 'Oiling and greasing: a film of oil stops air and water reaching iron.' },
      { n: 'Galvanised', m: 'Galvanising (zinc coating)', how: 'A thin layer of zinc covers the iron. Zinc is more reactive, so it is attacked first.', use: 'Iron pipes, buckets, roofing sheets, bridges', scr: 'Even when the zinc is scratched the iron stays protected, because the zinc around it reacts first.', tap: 'Galvanising: the zinc coat protects iron even if it is broken.' },
      { n: 'Chrome plated', m: 'Chromium plating (electroplating)', how: 'A shiny layer of chromium is deposited on the iron by electroplating.', use: 'Car bumpers, taps, bicycle handlebars', scr: 'If the chromium layer is broken, the iron below rusts.', tap: 'Chromium plating: a shiny coat that keeps air and water away.' },
      { n: 'Stainless steel', m: 'Alloying (stainless steel)', how: 'Iron mixed with carbon, nickel and chromium does not rust.', use: 'Cutlery, kitchen sinks, utensils, surgical tools', scr: 'It does not rust even when scratched, because the whole metal is the alloy.', tap: 'Stainless steel: an alloy of iron with nickel and chromium that does not rust.' }
    ];
    var PT = { sel: 3, scratch: false, scr: 0, q: 0, S: null }, PTP = null;
    function readPt() { var i = PTI[PT.sel]; text('pMeth', i.m); text('pHow', i.how); text('pUse', i.use); text('pScr', i.scr); }
    function buildProtect() {
      var v = PTV; v.clear(); v.group.position.set(0, -0.2, 0); v.setFloor(-1.9); v.size(5.6); bench(v, 13, 4.2, -1.9);
      var rnd = seeded(77), i, n, rm = [0xb5562a, 0x9a4420, 0xc4663a].map(function (h) { return std(h, { roughness: 0.95, flatShading: true }); }), zm = [0xe6ecee, 0xd5dde0].map(function (h) { return std(h, { roughness: 0.9, flatShading: true }); });
      var ironC = new T.Color(0x9097a0), rustTone = new T.Color(0x84492e);
      var bodyMats = [std(0x9097a0, { metalness: 0.85, roughness: 0.38 }), std(0x9097a0, { metalness: 0.85, roughness: 0.38 }), std(0x9097a0, { metalness: 0.85, roughness: 0.38 }), std(0x9097a0, { metalness: 0.85, roughness: 0.38 }), std(0x9097a0, { metalness: 0.85, roughness: 0.38 }), std(0x9aa2ab, { metalness: 0.95, roughness: 0.22, envMapIntensity: 1.5 })];
      var coats = [null, std(0x1f4f8f, { roughness: 0.25, metalness: 0.1 }), new T.MeshPhysicalMaterial({ color: 0x9c7424, roughness: 0.15, transparent: true, opacity: 0.7, clearcoat: 1, depthWrite: false }), std(0x8f9ba6, { metalness: 0.95, roughness: 0.4, envMapIntensity: 1.4 }), std(0xa4adb7, { metalness: 1, roughness: 0.08, envMapIntensity: 2 }), null];
      var S = { strips: [], hit: [], drops: [], mists: [] };
      PTI.forEach(function (info, k) {
        var x = -4.75 + k * 1.9, g = new T.Group(); g.position.set(x, -0.45, 0); v.group.add(g);
        var body = new T.Mesh(box, bodyMats[k]); body.scale.set(0.95, 2.7, 0.14); body.castShadow = true; g.add(body);
        if (coats[k]) { var ct = new T.Mesh(box, coats[k]); ct.scale.set(0.99, 2.74, 0.19); ct.castShadow = true; g.add(ct); if (k === 2) ct.renderOrder = 2; }
        var foot = mesh(v, box, std(0x232932, { roughness: 0.6 }), V(x, -1.72, 0)); foot.scale.set(1.15, 0.12, 0.5);
        var pt = plate(info.n, 1.7); pt.position.set(x, 1.3 + 0.55 + 0.1, 0); pt.position.y = 1.35 + 0.4; pt.userData.label = true; v.group.add(pt);
        var th = 0.55, scr = new T.Mesh(box, std(0xdfe5ea, { metalness: 1, roughness: 0.25, emissive: 0x555a60, emissiveIntensity: 0.3 })); scr.scale.set(0.035, 0.01, 0.012); scr.rotation.z = th; scr.position.set(0, 0.15, 0.1); scr.visible = false; if (k !== 0) g.add(scr);
        var patches = [], np = k === 0 ? 17 : k === 3 ? 6 : 8;
        for (i = 0; i < np; i++) {
          var p = new T.Mesh(sphere, (k === 3 ? zm : rm)[i % (k === 3 ? 2 : 3)]), pos;
          if (k === 0) pos = [(rnd() - 0.5) * 0.7, (rnd() - 0.5) * 2.3]; else { var s = (rnd() - 0.5) * 1.25; pos = [-Math.sin(th) * s + (rnd() - 0.5) * 0.12, 0.15 + Math.cos(th) * s + (rnd() - 0.5) * 0.12]; }
          p.position.set(pos[0], pos[1], k === 0 ? 0.075 : 0.095); p.visible = false; g.add(p);
          patches.push({ m: p, d: k === 0 ? 0.04 + rnd() * 0.55 : 0.2 + rnd() * 0.4, sz: k === 0 ? 0.12 + rnd() * 0.12 : k === 3 ? 0.07 + rnd() * 0.07 : 0.09 + rnd() * 0.1 });
        }
        var hb = new T.Mesh(box, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.scale.set(1.5, 3.1, 0.6); hb.position.set(x, -0.45, 0); hb.userData.info = info.tap; hb.userData.strip = k; v.group.add(hb);
        var hl = mesh(v, box, new T.MeshBasicMaterial({ color: 0x4ea1ff, transparent: true, opacity: 0.0, depthWrite: false }), V(x, -0.45, -0.2)); hl.scale.set(1.5, 3.2, 0.03);
        S.strips.push({ g: g, body: body, scr: scr, patches: patches, hl: hl, k: k, th: th });
      });
      for (i = 0; i < 40; i++) { var d = mesh(v, sphere, new T.MeshPhysicalMaterial({ color: 0xa9d2f5, roughness: 0.05, transparent: true, opacity: 0.75 }), V(0, 0, 0), 0.045); S.drops.push({ m: d, x: (rnd() - 0.5) * 10.6, z: (rnd() - 0.5) * 1.1 + 0.2, s: rnd(), v: 0.5 + rnd() * 0.5 }); }
      for (i = 0; i < 16; i++) { var mt = sprite(v, 0xffffff, 1.8 + rnd(), false); mt.visible = true; S.mists.push({ s: mt, x: (rnd() - 0.5) * 11, y: -1.2 + rnd() * 3.5, z: (rnd() - 0.5) * 1.2 + 0.5, p: rnd() * 6 }); }
      S.dur = 11;
      S.apply = function (t, dt, clock) {
        PT.scr += ((PT.scratch ? 1 : 0) - PT.scr) * Math.min(1, dt * 4);
        var fall = clock;
        S.drops.forEach(function (d) { var u = (clock * 0.28 * d.v + d.s) % 1; d.m.position.set(d.x, 3.2 - u * 5.0, d.z); });
        S.mists.forEach(function (m) { m.s.position.set(m.x + Math.sin(clock * 0.15 + m.p) * 0.6, m.y + Math.sin(clock * 0.2 + m.p * 2) * 0.2, m.z); m.s.material.opacity = 0.1 + 0.04 * Math.sin(clock * 0.5 + m.p); });
        S.strips.forEach(function (st) {
          var k = st.k, sc = PT.scr;
          st.scr.visible = k !== 0 && sc > 0.02; st.scr.scale.y = Math.max(0.01, 1.4 * sc);
          st.patches.forEach(function (p) {
            var e = ease((t - p.d) / 0.3), vis = k === 0 ? 1 : (k === 5 ? 0 : sc);
            var s = e * p.sz * vis; p.m.visible = s > 0.006; p.m.scale.set(s, s * 1.15, 0.035);
          });
          if (k === 0) st.body.material.color.copy(ironC).lerp(rustTone, 0.55 * ease(t * 1.2));
          st.hl.material.opacity = PT.sel === k ? 0.28 + 0.1 * Math.sin(clock * 3) : 0;
        });
        var nr = PT.scratch;
        PTV.cap(!nr ? (t < 0.2 ? 'Six iron strips stand in damp air. Moisture and oxygen reach every surface.' : 'Only the bare iron strip rusts. The coatings and the stainless steel keep air and water away.')
          : (t < 0.2 ? 'The coatings have been scratched, so the iron below is exposed.' : 'Scratched paint, grease and chrome let the iron rust. Zinc is attacked first, so galvanised iron stays safe.'));
      };
      return S;
    }
    function loadPt() { PT.S = buildProtect(); PTP.t = 0; readPt(); }
    $('#ptScratch').onclick = function () { PTP.manual(); PT.scratch = !PT.scratch; toggle(this, PT.scratch, 'Scratch the coatings'); PTP.restart(); };
    toggle($('#ptScratch'), false, 'Scratch the coatings');
    PTV.onTap = function (o) { if (o.userData.strip === undefined) return; PTP.manual(); PT.sel = o.userData.strip; readPt(); };
    PTP = Player(PTV, 'pt', { dur: function () { return PT.S ? PT.S.dur : 11; }, apply: function (t, dt, c) { PT.S.apply(t, dt, c); },
      next: function () { PT.q++; PT.scratch = PT.q % 2 === 1; if (!PT.scratch) PT.sel = (PT.sel + 1) % 6; toggle($('#ptScratch'), PT.scratch, 'Scratch the coatings'); readPt(); PTP.restart(); } });
    PTV.setIntro('Drag to rotate · tap a strip to read about it · press the button to scratch the coatings');
    loadPt();

    /* ═══ 4. ALLOYS ═══ */
    var ALI = {
      steel: { pure: 'Pure iron', name: 'Steel', bn: 'Iron atoms', base: 0x5d6b7d, br: 0.27, fo: [{ c: 0x15151a, r: 0.16, t: 'int', n: 'Carbon atoms' }], hb: 0.55, comp: 'Iron with a small amount of carbon', prop: 'Much harder and stronger than pure iron', use: 'Buildings, bridges, machines, tools, railway tracks', note: 'Iron is never used in its pure state because it is very soft and stretches easily when hot. When it is mixed with a small amount of carbon (about 0.05 %), it becomes hard and strong. An alloy is a homogeneous mixture of two or more metals, or of a metal and a non-metal.' },
      stainless: { pure: 'Pure iron', name: 'Stainless steel', bn: 'Iron atoms', base: 0x5d6b7d, br: 0.27, fo: [{ c: 0x4fc3b5, r: 0.25, t: 'sub', n: 'Chromium' }, { c: 0xe0c068, r: 0.29, t: 'sub', n: 'Nickel' }], hb: 0.5, comp: 'Iron with nickel and chromium', prop: 'Hard, shiny and does not rust', use: 'Cutlery, kitchen sinks, utensils, surgical tools', note: 'When iron is mixed with nickel and chromium, we get stainless steel. It is hard and does not rust. Alloys are often stronger and more resistant to corrosion than the pure metals.' },
      brass: { pure: 'Pure copper', name: 'Brass', bn: 'Copper atoms', base: 0xb5662c, br: 0.27, fo: [{ c: 0xb4c0cc, r: 0.23, t: 'sub', n: 'Zinc atoms' }], hb: 0.4, comp: 'Copper and zinc', prop: 'Harder than copper, with a golden-yellow colour', use: 'Utensils, taps, door fittings, musical instruments', note: 'Brass is an alloy of copper and zinc. The zinc atoms are a different size from the copper atoms, so the layers cannot slide easily.' },
      bronze: { pure: 'Pure copper', name: 'Bronze', bn: 'Copper atoms', base: 0xb5662c, br: 0.27, fo: [{ c: 0xe3e6ea, r: 0.33, t: 'sub', n: 'Tin atoms' }], hb: 0.5, comp: 'Copper and tin', prop: 'Harder and stronger than copper', use: 'Statues, medals, bells, ship fittings', note: 'Bronze is an alloy of copper and tin. The larger tin atoms block the layers of copper atoms from sliding, so bronze is harder than copper.' },
      solder: { pure: 'Pure lead', name: 'Solder', bn: 'Lead atoms', base: 0x4c545f, br: 0.29, fo: [{ c: 0xe3e8ed, r: 0.22, t: 'sub', n: 'Tin atoms' }], hb: 0.25, comp: 'Lead and tin', prop: 'Melts at a low temperature', use: 'Joining electrical wires and metal parts together', note: 'Solder is an alloy of lead and tin. It has a low melting point, so it melts easily and is used for welding electrical wires together. The melting point of an alloy is usually lower than that of the pure metals.' }
    };
    var AL = { key: 'steel', seq: ['steel', 'stainless', 'brass', 'bronze', 'solder'], q: 0, pct: 20, S: null }, ALP = null;
    function alHf() { var c = ALI[AL.key]; return clamp(c.hb * (0.5 + AL.pct / 40), 0.1, 0.93); }
    function readAl() { var c = ALI[AL.key], h = alHf(); text('aComp', c.comp); text('aProp', c.prop); text('aUse', c.use); text('aNote', c.note); text('aHard', (h < 0.35 ? 'Slightly harder' : h < 0.55 ? 'Harder' : h < 0.75 ? 'Much harder' : 'Very hard') + ' than the pure metal (' + AL.pct + '% other atoms)'); }
    function buildAlloy(key) {
      var v = ALV, c = ALI[key]; v.clear(); v.group.position.set(0, -0.2, 0); v.setFloor(-1.0); v.size(5.0);
      var rnd = seeded(7), order = []; for (var q = 0; q < 45; q++) order.push(q); for (q = 44; q > 0; q--) { var r2 = Math.floor(rnd() * (q + 1)), tmp = order[q]; order[q] = order[r2]; order[r2] = tmp; }
      var baseM = std(c.base, { metalness: 0.75, roughness: 0.28, envMapIntensity: 1.4 }), foM = c.fo.map(function (f) { return std(f.c, { metalness: 0.6, roughness: 0.3, envMapIntensity: 1.2 }); });
      function lattice(side) {
        var g = new T.Group(); g.position.set(side ? 3.0 : -3.0, 0, 0); v.group.add(g); var top = new T.Group(); g.add(top);
        var sl = new T.Mesh(box, std(0x2a313b, { roughness: 0.5, metalness: 0.4 })); sl.scale.set(3.6, 0.14, 2.5); sl.position.set(0, -0.82, 0); sl.receiveShadow = true; g.add(sl);
        var L = { g: g, top: top, atoms: [], holes: [] }, idx = 0;
        for (var j = 0; j < 3; j++) for (var i = 0; i < 5; i++) for (var k = 0; k < 3; k++) {
          var m = new T.Mesh(sphere, baseM), x = (i - 2) * 0.7 + (j % 2) * 0.35 - 0.175 + 0.175 * (j === 2 ? 0 : 0), y = -0.4 + j * 0.606, z = (k - 1) * 0.72;
          m.position.set(x, y, z); m.scale.setScalar(c.br); m.castShadow = true; (j === 2 ? top : g).add(m);
          L.atoms.push({ m: m, x: x, y: y, z: z, ph: rnd() * 6.28, rank: order[idx++] });
        }
        if (side) { var hi = 0; for (j = 0; j < 2; j++) for (i = 0; i < 4; i++) for (k = 0; k < 3; k++) { var hm = new T.Mesh(sphere, foM[0]); hm.position.set((i - 2) * 0.7 + (j % 2) * 0.35 - 0.175 + 0.35, -0.4 + j * 0.606 + 0.202, (k - 1) * 0.72); hm.scale.setScalar(0.13); hm.visible = false; (j === 1 ? top : g).add(hm); L.holes.push({ m: hm, rank: order[(hi * 7) % 45], x: hm.position.x, y: hm.position.y, z: hm.position.z, ph: rnd() * 6.28 }); hi++; } }
        return L;
      }
      var LP = lattice(0), LA = lattice(1);
      function setAmt(p) {
        var n = Math.round(p / 100 * 45), nh = Math.min(30, Math.round(p / 100 * 45 * 0.7));
        LA.atoms.forEach(function (a) { var f = a.rank < n && c.fo[0].t === 'sub', fi = c.fo.length > 1 ? a.rank % 2 : 0; a.m.material = f ? foM[fi] : baseM; a.m.scale.setScalar(f ? c.fo[fi].r : c.br); });
        LA.holes.forEach(function (h, hi) { h.m.visible = c.fo[0].t === 'int' && h.rank % 24 < nh * 24 / 30; });
      }
      setAmt(AL.pct);
      function arrow(L) { var a = new T.Group(); a.position.set(-1.7, -0.4 + 2 * 0.606, 0); L.g.add(a); var am = new T.MeshBasicMaterial({ color: 0xe0453a }); var sh = new T.Mesh(cylG, am); sh.scale.set(0.05, 0.7, 0.05); sh.rotation.z = Math.PI / 2; sh.position.x = -0.5; a.add(sh); var hd = new T.Mesh(new T.ConeGeometry(1, 1, 16), am); hd.scale.set(0.13, 0.28, 0.13); hd.rotation.z = -Math.PI / 2; hd.position.x = -0.1; a.add(hd); var fp = plate('Force', 0.9, '#b3261e'); fp.position.set(-0.7, 0.3, 0); fp.userData.label = true; a.add(fp); a.visible = false; return a; }
      var arP = arrow(LP), arA = arrow(LA);
      function tt(txt, x, y, w) { var p = plate(txt, w || 1.8); p.position.set(x, y, 0); p.userData.label = true; v.group.add(p); return p; }
      tt(c.pure, -3.0, 2.15, 2.0); tt(c.name, 3.0, 2.15, 2.0);
      function lg(col, name, x, y) { var s = mesh(v, sphere, std(col, { metalness: 0.6, roughness: 0.3 }), V(x - 0.55, y, 1.6), 0.13); var p = plate(name, 1.9); p.position.set(x + 0.6, y, 1.6); p.userData.label = true; v.group.add(p); }
      lg(c.base, c.bn, -3.0, -1.35); lg(c.base, c.bn.split(' ')[0] + '', 1.1, -1.35); c.fo.forEach(function (f, k) { lg(f.c, f.n, 1.1 + 1.55 * (k + 1), -1.35); });
      return {
        setAmt: setAmt, dur: 12, apply: function (t, dt, clock) {
          var p = ease((t - 0.25) / 0.4), hf = alHf(), dxP = 1.4 * p, dxA = 1.4 * (1 - hf) * p;
          LP.top.position.x = dxP; LA.top.position.x = dxA;
          [LP, LA].forEach(function (L) { L.atoms.forEach(function (a) { a.m.position.set(a.x + 0.012 * Math.sin(clock * 5 + a.ph), a.y + 0.012 * Math.cos(clock * 4 + a.ph), a.z + 0.012 * Math.sin(clock * 3 + a.ph * 2)); }); L.holes.forEach(function (h) { h.m.position.set(h.x + 0.01 * Math.sin(clock * 5 + h.ph), h.y, h.z); }); });
          var on = t > 0.2 && t < 0.88; arP.visible = arA.visible = on; arP.position.x = -1.7 + dxP + 0.12 * Math.sin(clock * 8); arA.position.x = -1.7 + dxA + 0.12 * Math.sin(clock * 8);
          ALV.cap(t < 0.2 ? 'Atoms in a pure metal are all the same size and sit in neat layers. The alloy has atoms of another element mixed in.' : t < 0.88 ? 'A force pushes the top layer. In the pure metal the layers slide easily. In the alloy the different atoms block the sliding.' : 'The pure metal has changed shape. The alloy has hardly moved, so it is harder.');
        }
      };
    }
    function loadAl() { AL.S = buildAlloy(AL.key); ALP.t = 0; readAl(); pressed('al', AL.key); }
    $$('[data-al]').forEach(function (b) { b.onclick = function () { ALP.manual(); AL.key = b.dataset.al; loadAl(); ALP.restart(); }; });
    $('#alAmt').oninput = function () { ALP.manual(); fillRange(this); AL.pct = +this.value; text('alAmtOut', this.value); AL.S.setAmt(AL.pct); readAl(); ALP.restart(); };
    ALP = Player(ALV, 'al', { dur: function () { return AL.S ? AL.S.dur : 12; }, apply: function (t, dt, c) { AL.S.apply(t, dt, c); }, next: function () { AL.q = (AL.q + 1) % AL.seq.length; AL.key = AL.seq[AL.q]; loadAl(); ALP.restart(); } });
    ALV.setIntro('Drag to rotate · scroll or pinch to zoom · choose an alloy and change how many other atoms it has');
    fillRange($('#alAmt'));
    loadAl();

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
