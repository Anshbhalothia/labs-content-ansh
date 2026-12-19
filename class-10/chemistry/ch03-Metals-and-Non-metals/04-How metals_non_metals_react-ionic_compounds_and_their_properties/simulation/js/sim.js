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

  var views = {}, active = 'form';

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



    views.form = new View('form'); views.lattice = new View('lattice'); views.props = new View('props'); views.build = new View('build');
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

    /* ═══ 1. FORMING IONIC COMPOUNDS ═══ */
    var EL = { Na: { n: 'Sodium', sh: [2, 8, 1], q: 1, col: 0xd5d8de }, Mg: { n: 'Magnesium', sh: [2, 8, 2], q: 2, col: 0xc7cbd1 }, Cl: { n: 'Chlorine', sh: [2, 8, 7], q: -1, col: 0x39b36b }, O: { n: 'Oxygen', sh: [2, 6], q: -2, col: 0xd93a3a } };
    var COMP = { NaCl: ['Na', 'Cl', 1, 1, 'NaCl'], MgCl2: ['Mg', 'Cl', 1, 2, 'MgCl₂'], Na2O: ['Na', 'O', 2, 1, 'Na₂O'], MgO: ['Mg', 'O', 1, 1, 'MgO'] };
    var COMPS = ['NaCl', 'MgCl2', 'Na2O', 'MgO'], TILT = [[0, 0], [0.9, 0.3], [-0.7, 0.8], [0.4, -0.9]];
    var SHR = function (k) { return 0.55 + 0.45 * k; }, cfg = function (a) { return a.join(','); };
    
    function glowless(c) { return new T.SpriteMaterial({ map: GLOW, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }); }
    var greenC = new T.Color(0x2bbf6a), blueC = new T.Color(0x3d618c);
    var F = { atoms: [], elec: [], bonds: [], name: 'NaCl', vac: [] }, FV = views.form;
    function orbBase(s) { return s * 1.3; } function orbW(s) { return (s % 2 ? -1 : 1) * 1.1 / Math.pow(s + 1, 0.6); }
    function orb(A, s, slot, N, clock) {
      var sh = A.shells[s], a = orbBase(s) + orbW(s) * clock + 6.2832 * slot / N;
      return new T.Vector3(Math.cos(a) * sh.r, Math.sin(a) * sh.r, 0).applyEuler(sh.sg.rotation).add(A.pos);
    }
    function makeAtom(v, L) {
      var def = EL[L[0]], A = { sym: L[0], def: def, role: L[1], x0: L[2], x1: L[3], pos: V(L[2], 0, 0), g: new T.Group(), shells: [], form: 0, tform: 0.5, inc: 0 };
      v.group.add(A.g);
      var nuc = new T.Mesh(sphere, std(def.col, { metalness: 0.4, roughness: 0.35 })); nuc.scale.setScalar(0.34); nuc.castShadow = true; A.g.add(nuc);
      def.sh.forEach(function (n, s) {
        var r = SHR(s + 1), sg = new T.Group(); sg.rotation.set(TILT[s][0], TILT[s][1], 0); A.g.add(sg);
        var rm = new T.MeshBasicMaterial({ color: 0x3d618c, transparent: true, opacity: 0.6 }); sg.add(new T.Mesh(new T.TorusGeometry(r, 0.016, 8, 80), rm));
        var sph = new T.Mesh(sphere, shellMat); sph.scale.setScalar(r); A.g.add(sph); A.shells.push({ sg: sg, rm: rm, sph: sph, r: r, n: n });
      });
      var last = def.sh.length - 1, Nlast = L[1] === 'n' ? 8 : def.sh[last];
      A.last = last; A.Nlast = Nlast; A.elec = [];
      def.sh.forEach(function (n, s) {
        for (var j = 0; j < n; j++) {
          var e = mesh(v, dot, L[1] === 'm' ? M.eC : M.eH, V(0, 0, 0), 1.25); e.castShadow = false;
          var el = { m: e, A: A, s: s, slot: j, N: s === last ? Nlast : n, tr: null }; A.elec.push(el); F.elec.push(el);
        }
      });
      A.halo = new T.Sprite(glowless(def.q > 0 ? 0xff3b5c : 0x3b7bff)); A.halo.scale.setScalar(3.4); v.group.add(A.halo);
      A.l0 = plate(L[0], 1.2); A.l1 = plate(ionSym(L[0], def.q), 1.5); A.l1.visible = false; v.group.add(A.l0); v.group.add(A.l1);
      return A;
    }
    function buildForm(name) {
      var v = FV; v.clear(); F.name = name; F.atoms = []; F.elec = []; F.bonds = []; F.vac = [];
      var c = COMP[name], Mx = EL[c[0]], Nx = EL[c[1]], nm = c[2], nn = c[3];
      var d1 = SHR(Mx.sh.length - 1) + SHR(Nx.sh.length), d0 = d1 + 4.4, lay;
      if (nm === 1 && nn === 1) lay = [[c[0], 'm', -d0 / 2, -d1 / 2], [c[1], 'n', d0 / 2, d1 / 2]];
      else if (nn === 2) lay = [[c[0], 'm', 0, 0], [c[1], 'n', -d0, -d1], [c[1], 'n', d0, d1]];
      else lay = [[c[1], 'n', 0, 0], [c[0], 'm', -d0, -d1], [c[0], 'm', d0, d1]];
      lay.forEach(function (L) { F.atoms.push(makeAtom(v, L)); });
      var ms = F.atoms.filter(function (a) { return a.role === 'm'; }), ns = F.atoms.filter(function (a) { return a.role === 'n'; });
      var give = [], vac = [];
      ms.forEach(function (A) { A.elec.filter(function (e) { return e.s === A.last; }).forEach(function (e) { give.push(e); }); });
      ns.forEach(function (B) { for (var sl = B.def.sh[B.last]; sl < 8; sl++) vac.push({ B: B, slot: sl }); });
      give.forEach(function (e, i) {
        var q = vac[i]; e.tr = { B: q.B, slot: q.slot, st: 0.34 + 0.08 * i }; q.B.inc++; e.A.tform = Math.max(e.A.tform, e.tr.st + 0.2); q.B.tform = Math.max(q.B.tform, e.tr.st + 0.2);
        var vm = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: 0x30d0ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.7 })); vm.scale.setScalar(0.4); v.group.add(vm); q.vm = vm; q.e = e; F.vac.push(q);
      });
      var bm = new T.MeshStandardMaterial({ color: 0xffc20e, emissive: 0xffa800, emissiveIntensity: 0.8, transparent: true, opacity: 0 });
      ms.forEach(function (A) { ns.forEach(function (B) { if (Math.abs(A.x1 - B.x1) < d1 + 0.1) { var r = mesh(v, rod, bm, V((A.x1 + B.x1) / 2, 0, 0)); r.rotation.z = Math.PI / 2; r.scale.set(0.09, Math.abs(A.x1 - B.x1), 0.09); F.bonds.push(r); } }); });
      F.bm = bm; F.d1 = d1;
      var W = d0 * (nm === 1 && nn === 1 ? 1 : 2) + 4; v.size(Math.max(4.2, W * 0.34));
      var mn = Mx.n, nnm = Nx.n, nA = nm === 1 ? '' : nm + ' ';
      text('fMetal', mn + ': ' + cfg(Mx.sh) + ' → ' + ionSym(c[0], Mx.q) + ': ' + cfg(Mx.sh.slice(0, -1)));
      text('fNon', nnm + ': ' + cfg(Nx.sh) + ' → ' + ionSym(c[1], Nx.q) + ': ' + cfg(Nx.sh.slice(0, -1).concat([8])));
      text('fIons', (nm > 1 ? nm + ' ' : '') + ionSym(c[0], Mx.q) + ' and ' + (nn > 1 ? nn + ' ' : '') + ionSym(c[1], Nx.q)); text('fFormula', c[4]);
      pressed('comp', name);
    }
    function formCaption(t) {
      var c = COMP[F.name], Mx = EL[c[0]], Nx = EL[c[1]], k = Math.abs(Nx.q) * c[3];
      if (t < 0.3) return Mx.n + ' atoms have the electron arrangement ' + cfg(Mx.sh) + '. ' + Nx.n + ' atoms have ' + cfg(Nx.sh) + '. They move together.';
      if (t < 0.6) return Mx.n + ' gives ' + (Mx.q * c[2] > 1 ? Mx.q * c[2] + ' electrons' : 'its outer electron') + ' to ' + Nx.n.toLowerCase() + '. The electron moves into the nearly full outer shell.';
      if (t < 0.78) return 'Both atoms now have a full outer shell. ' + ionSym(c[0], Mx.q) + ' has ' + cfg(Mx.sh.slice(0, -1)) + ' and ' + ionSym(c[1], Nx.q) + ' has ' + cfg(Nx.sh.slice(0, -1).concat([8])) + '.';
      return 'Opposite charges attract. This strong electrostatic attraction is the ionic bond, and the compound is ' + c[4] + '.';
    }
    var FP = Player(FV, 'form', {
      dur: function () { return 11; },
      next: function () { buildForm(COMPS[(COMPS.indexOf(F.name) + 1) % 4]); FP.restart(); },
      apply: function (t, dt, clock) {
        var ap = ease(t / 0.3);
        F.atoms.forEach(function (A) {
          A.pos.x = A.x0 + (A.x1 - A.x0) * ap; A.g.position.copy(A.pos);
          var pulse = t > 0.78 ? 1 + 0.025 * Math.sin(clock * 5) : 1; A.g.scale.setScalar(pulse);
        });
        F.elec.forEach(function (e) {
          var p = orb(e.A, e.s, e.slot, e.N, clock);
          if (e.tr) {
            var u = clamp((t - e.tr.st) / 0.2, 0, 1);
            if (u > 0) { var to = orb(e.tr.B, e.tr.B.last, e.tr.slot, 8, clock); p = p.lerp(to, ease(u)); p.y += Math.sin(Math.PI * u) * 0.9; }
            e.u = u;
          }
          e.m.position.copy(p);
        });
        F.vac.forEach(function (q) { var p = orb(q.B, q.B.last, q.slot, 8, clock); q.vm.position.copy(p); q.vm.visible = q.e.u < 1; q.vm.material.opacity = 0.35 + 0.35 * Math.sin(clock * 5); });
        F.atoms.forEach(function (A) {
          var f = ease((t - A.tform) / 0.12); A.form = f;
          var top = A.shells[A.last].r + 0.55;
          A.l0.position.set(A.pos.x, top, 0); A.l1.position.set(A.pos.x, top, 0); A.l0.visible = f < 0.5; A.l1.visible = f >= 0.5;
          A.halo.position.copy(A.pos); A.halo.material.opacity = 0.55 * f; A.halo.scale.setScalar(3.3 + 0.2 * Math.sin(clock * 3));
          if (A.role === 'm') {
            var o = A.shells[A.last]; o.sg.scale.setScalar(Math.max(0.001, 1 - f)); o.sph.scale.setScalar(Math.max(0.001, o.r * (1 - f))); o.sg.visible = f < 0.99; o.sph.visible = f < 0.99;
            A.shells[A.last - 1].rm.color.copy(blueC).lerp(greenC, f);
          } else A.shells[A.last].rm.color.copy(blueC).lerp(greenC, f);
        });
        var bo = ease((t - 0.74) / 0.12); F.bm.opacity = bo * (0.65 + 0.2 * Math.sin(clock * 4)); F.bonds.forEach(function (b) { b.visible = bo > 0.01; });
        FV.cap(formCaption(t));
      }
    });
    $$('[data-comp]').forEach(function (b) { b.onclick = function () { FP.manual(); buildForm(b.dataset.comp); FP.restart(); }; });
    FV.setIntro('Drag to rotate · scroll or pinch to zoom · amber electrons come from the metal');
    FV.key.innerHTML = '<i style="background:#f5a300"></i>Electron from the metal<br><i style="background:#1f74d6"></i>Electron of the non-metal<br><i style="background:#30d0ff"></i>Space for one more electron'; FV.key.style.display = '';
    buildForm('NaCl');

    /* ═══ 2. THE CRYSTAL LATTICE ═══ */
    var LV = views.lattice, L = { n: 4, ions: [], sel: -1, ch: false, bd: true, slice: 4, expl: 0, pairs: [], lines: null, d: 0.95 };
    function buildLat() {
      var v = LV, n = L.n, d = L.d; v.clear(); L.ions = []; L.sel = -1; L.pairs = []; var rnd = seeded(5 + n);
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) for (var k = 0; k < n; k++) {
        var odd = (i + j + k) % 2, m = mesh(v, sphere, odd ? anM : catM, V(0, 0, 0), odd ? 0.45 : 0.3); m.castShadow = true; m.userData.lat = L.ions.length;
        m.userData.info = odd ? 'Chloride ion, Cl⁻: negative charge, larger than the sodium ion.' : 'Sodium ion, Na⁺: positive charge, smaller than the chloride ion.';
        var mk = mark(odd ? '−' : '+', odd ? '#0b3d91' : '#b3001f'); v.group.add(mk); mk.visible = false;
        L.ions.push({ m: m, i: i, j: j, k: k, odd: odd, mk: mk, base: odd ? anM : catM, bs: odd ? 0.45 : 0.3, home: V((i - (n - 1) / 2) * d, (j - (n - 1) / 2) * d, (k - (n - 1) / 2) * d), src: V(rnd() * 16 - 8, rnd() * 9 - 1, rnd() * 16 - 8), delay: rnd() * 0.45 });
      }
      function id(i, j, k) { return (i * n + j) * n + k; }
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) for (k = 0; k < n; k++) { if (i + 1 < n) L.pairs.push([id(i, j, k), id(i + 1, j, k)]); if (j + 1 < n) L.pairs.push([id(i, j, k), id(i, j + 1, k)]); if (k + 1 < n) L.pairs.push([id(i, j, k), id(i, j, k + 1)]); }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(L.pairs.length * 6), 3));
      L.lines = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x6f86a3, transparent: true, opacity: 0.75 })); L.lines.frustumCulled = false; v.group.add(L.lines);
      L.slice = n; var sl = $('#latSlice'); sl.max = n; sl.value = n; fillRange(sl); text('latSliceOut', n);
      v.size(Math.max(5.2, n * d * 1.7)); text('lIons', n * n * n + ' ions (' + n * n * n / 2 + ' Na⁺ and ' + n * n * n / 2 + ' Cl⁻)'); text('lRatio', '1 : 1'); text('lSel', 'Tap an ion'); text('lNeigh', '—');
    }
    function nbrs(ion) {
      var n = L.n, out = []; [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (s) {
        var a = ion.i + s[0], b = ion.j + s[1], c = ion.k + s[2]; if (a >= 0 && a < n && b >= 0 && b < n && c >= 0 && c < n) out.push((a * n + b) * n + c);
      }); return out;
    }
    LV.onTap = function (o) {
      if (o.userData.lat === undefined) return; L.sel = o.userData.lat; var s = L.ions[L.sel], nb = nbrs(s);
      text('lSel', (s.odd ? 'Cl⁻' : 'Na⁺') + ' at position ' + (s.i + 1) + ',' + (s.j + 1) + ',' + (s.k + 1)); text('lNeigh', nb.length + ' of 6' + (nb.length < 6 ? ' (on the surface)' : ' (inside the crystal)'));
    };
    var LP = Player(LV, 'lat', {
      dur: function () { return 6.5; }, next: function () { LP.restart(); },
      apply: function (t, dt, clock) {
        var ex = 1 + L.expl, pos = [], nb = L.sel >= 0 ? nbrs(L.ions[L.sel]) : [];
        L.ions.forEach(function (I, q) {
          var u = ease(clamp((t - I.delay) / 0.5, 0, 1)), p = I.src.clone().lerp(I.home.clone().multiplyScalar(ex), u);
          I.m.position.copy(p); pos.push(p); var vis = I.j < L.slice; I.m.visible = vis; I.mk.visible = vis && L.ch && u > 0.95; I.mk.position.copy(p);
          var sel = q === L.sel, isN = nb.indexOf(q) >= 0; I.m.material = sel ? (I.odd ? anHi : catHi) : isN ? nbrM : I.base; I.m.scale.setScalar(I.bs * (sel ? 1.25 : isN ? 1.12 : 1));
        });
        var arr = L.lines.geometry.attributes.position.array;
        L.pairs.forEach(function (pr, q) { var a = pos[pr[0]], b = pos[pr[1]], ok = L.ions[pr[0]].j < L.slice && L.ions[pr[1]].j < L.slice; arr[q * 6] = a.x; arr[q * 6 + 1] = a.y; arr[q * 6 + 2] = a.z; arr[q * 6 + 3] = ok ? b.x : a.x; arr[q * 6 + 4] = ok ? b.y : a.y; arr[q * 6 + 5] = ok ? b.z : a.z; });
        L.lines.geometry.attributes.position.needsUpdate = true; L.lines.visible = L.bd && t > 0.7;
        LV.cap(t < 0.12 ? 'Sodium and chloride ions are scattered, like the loose ions of molten salt.' : t < 0.85 ? 'Opposite charges pull the ions together. Each ion settles between ions of the opposite charge.' : 'A regular crystal: each Na⁺ has Cl⁻ neighbours on all sides, and each Cl⁻ has Na⁺ neighbours. Tap an ion to see them.');
      }
    });
    $('#latSize').oninput = function () { L.n = 2 * +this.value; text('latSizeOut', L.n * L.n * L.n + ' ions'); fillRange(this); buildLat(); LP.restart(); };
    $('#latSlice').oninput = function () { L.slice = +this.value; text('latSliceOut', this.value); fillRange(this); };
    $('#latExp').oninput = function () { L.expl = this.value * 0.012; text('latExpOut', this.value + '%'); fillRange(this); };
    $('#latCh').onclick = function () { L.ch = !L.ch; toggle(this, L.ch, 'Charges'); };
    $('#latBd').onclick = function () { L.bd = !L.bd; toggle(this, L.bd, 'Bonds'); };
    $('#latSp').onclick = function () { LV.ctl.autoRotate = !LV.ctl.autoRotate; toggle(this, LV.ctl.autoRotate, 'Spin'); var sb = LV.box.querySelector('.v-tools button[title="Auto-rotate"]'); if (sb) sb.setAttribute('aria-pressed', String(LV.ctl.autoRotate)); };
    LV.setIntro('Drag to rotate · scroll or pinch to zoom · tap an ion to see its neighbours');
    LV.ctl.autoRotate = true; (function () { var sb = LV.box.querySelector('.v-tools button[title="Auto-rotate"]'); if (sb) sb.setAttribute('aria-pressed', 'true'); })();
    LV.key.innerHTML = '<i style="background:#e8a33d"></i>Na⁺ (positive, small)<br><i style="background:#39b36b"></i>Cl⁻ (negative, large)'; LV.key.style.display = '';
    text('latSizeOut', '64 ions'); buildLat();

    /* ═══ 3. PROPERTIES ═══ */
    var PV = views.props, PR = { scene: 'brit', mp: 'NaCl', cs: 'solid', wm: true, S: null };
    var MPD = { NaCl: [1074, 1686, 'Sodium chloride'], MgCl2: [981, 1685, 'Magnesium chloride'], CaCl2: [1045, 1900, 'Calcium chloride'], LiCl: [887, 1600, 'Lithium chloride'], CaO: [2850, 3120, 'Calcium oxide'] };
    function ionAt(v, par, odd, sc) { var m = new T.Mesh(sphere, odd ? anM : catM); m.scale.setScalar((odd ? 0.45 : 0.3) * sc); m.castShadow = true; par.add(m); return m; }
    function tabletop(v, w, d, y) { var s = mesh(v, box, std(0x4a3a2e, { roughness: 0.8, metalness: 0 }), V(0, y, 0)); s.scale.set(w, 0.2, d); s.receiveShadow = true; return s; }
    var spark = glowless(0xff3b3b);

    /* A: hardness and brittleness */
    function sceneBrit() {
      var v = PV; v.clear(); v.group.position.set(0, -0.7, 0); v.setFloor(-1.4); v.size(5.4); tabletop(v, 9, 3.4, -0.58);
      var d = 0.62, top = new T.Group(), bot = new T.Group(); v.group.add(top); v.group.add(bot);
      for (var i = 0; i < 8; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 2; k++) {
        var m = ionAt(v, j < 2 ? bot : top, (i + j + k) % 2, 0.66); m.position.set((i - 3.5) * d, -0.1 + j * d, (k - 0.5) * d);
      }
      var hm = new T.Group(); v.group.add(hm); hm.position.set(-4.5, 3.6, 0.0);
      var h1 = new T.Mesh(rod, std(0x7a5230, { roughness: 0.7 })); h1.scale.set(0.07, 2.8, 0.07); h1.position.y = -1.4; hm.add(h1);
      var h2 = new T.Mesh(box, steel); h2.scale.set(0.5, 0.75, 0.55); h2.position.y = -2.8; h2.castShadow = true; hm.add(h2);
      var marks = []; for (i = 0; i < 16; i++) { var s = new T.Sprite(spark); s.scale.setScalar(0.7); s.position.set(((i >> 1) - 3.5) * d, -0.1 + 1.5 * d, ((i & 1) - 0.5) * d); s.visible = false; v.group.add(s); marks.push(s); }
      var flash = glow(0xffffff, v); flash.position.set(-2.55, 1.46, 0);
      return {
        dur: 8, data: 'Hard but brittle', note: 'The ions sit in neat layers held by strong attractions, so the crystal is hard. A hard blow slides one layer by one ion. Then ions of the same charge face each other, repel, and the crystal splits. That is why ionic solids are brittle.',
        apply: function (t, dt, clock) {
          var sh = ease((t - 0.27) / 0.18), sp = ease((t - 0.62) / 0.25), th = t < 0.12 ? -0.7 + 0.03 * Math.sin(clock * 3) : -0.7 + 1.398 * ease((t - 0.12) / 0.13);
          if (t >= 0.25) th = 0.698 + 0.342 * sh; if (t > 0.5) th += (0.1 - th) * ease((t - 0.5) / 0.2);
          hm.rotation.z = th; top.position.set(sh * d + sp * 0.5, sp * 0.4, sp * 0.1); top.rotation.z = -sp * 0.06;
          var rv = ease((t - 0.46) / 0.08) * (1 - ease((t - 0.64) / 0.2)); marks.forEach(function (q, i) { q.visible = rv > 0.02; q.position.x = ((i >> 1) - 3.5) * d + sh * d * 0.5; q.material.opacity = rv * (0.6 + 0.4 * Math.sin(clock * 14 + i)); });
          var fl = clamp(1 - Math.abs(t - 0.28) / 0.04, 0, 1); flash.visible = fl > 0; flash.material.opacity = fl; flash.scale.setScalar(1 + fl);
          PV.cap(t < 0.12 ? 'A crystal of an ionic compound: positive and negative ions alternate in neat layers.' : t < 0.3 ? 'A hammer strikes the crystal and pushes the top layers sideways.' : t < 0.62 ? 'The top layers slide by one ion. Now ions with the SAME charge face each other across the gap.' : 'Like charges repel strongly, so the crystal cracks and splits. Ionic compounds are hard but brittle.');
        }
      };
    }

    /* B: melting point */
    function sceneMelt() {
      var v = PV, mp = MPD[PR.mp]; v.clear(); v.group.position.set(0, 0.3, 0); v.setFloor(-1.6); v.size(5.2);
      var dish = new T.Mesh(new T.CylinderGeometry(1.7, 1.45, 0.75, 32, 1, true), std(0xb8c0cc, { metalness: 0.9, roughness: 0.35, side: T.DoubleSide })); dish.position.set(0, -0.15, 0); v.group.add(dish);
      mesh(v, new T.CylinderGeometry(1.45, 1.45, 0.06, 32), steel, V(0, -0.52, 0));
      var ring0 = mesh(v, new T.TorusGeometry(1.75, 0.05, 8, 40), dark, V(0, -0.62, 0)); ring0.rotation.x = Math.PI / 2;
      for (var a = 0; a < 3; a++) { var lg = mesh(v, rod, dark, V(Math.cos(a * 2.094) * 1.55, -1.1, Math.sin(a * 2.094) * 1.55)); lg.scale.set(0.05, 1.0, 0.05); }
      mesh(v, new T.CylinderGeometry(0.28, 0.34, 0.5, 20), dark, V(0, -1.35, 0));
      var flames = [0xff7a1a, 0xffb43a, 0x57a6ff].map(function (c) { var g = glow(c, v); g.position.set(0, -1.0, 0); return g; });
      mesh(v, new T.CylinderGeometry(0.12, 0.12, 3.2, 16, 1, true), tubeGlass, V(3.1, 0, 0)); mesh(v, sphere, std(0xff3030, { emissive: 0x801010 }), V(3.1, -1.5, 0), 0.2);
      var col = mesh(v, box, std(0xff3030, { emissive: 0x801010 }), V(3.1, -1.5, 0)); col.scale.set(0.07, 1, 0.07);
      var ions = [], rnd = seeded(3);
      for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) {
        var m = ionAt(v, v.group, (i + j + k) % 2, 0.62), r = Math.sqrt(rnd()) * 1.2, an = rnd() * 6.28, home = V((i - 1.5) * 0.6, -0.2 + j * 0.6, (k - 1.5) * 0.6);
        ions.push({ m: m, home: home, pool: V(Math.cos(an) * r, -0.3 + rnd() * 0.45, Math.sin(an) * r), thr: rnd() * 0.9, ph: rnd() * 6 });
      }
      var tmax = mp[0] * 1.08;
      return {
        dur: 13, data: mp[2] + ': m.p. ' + mp[0] + ' K (' + (mp[0] - 273) + ' °C), b.p. ' + mp[1] + ' K', note: 'Strong electrostatic attractions between the oppositely charged ions need a lot of heat energy to overcome. So ionic compounds have high melting and boiling points. For comparison, water melts at 273 K and boils at 373 K.',
        apply: function (t, dt, clock) {
          var temp = t < 0.55 ? 298 + (mp[0] - 298) * t / 0.55 : t < 0.8 ? mp[0] : mp[0] + (tmax - mp[0]) * (t - 0.8) / 0.2, f = clamp((t - 0.55) / 0.25, 0, 1);
          var vib = 0.012 + 0.06 * Math.pow(clamp((temp - 298) / (mp[0] - 298), 0, 1), 2);
          ions.forEach(function (I) {
            var u = ease(clamp((f - I.thr * 0.8) / 0.2, 0, 1)), p = I.home.clone().lerp(I.pool, u), am = u > 0 ? 0.11 : vib;
            p.x += Math.sin(clock * (u > 0 ? 3 : 14) + I.ph) * am; p.y += Math.sin(clock * (u > 0 ? 2.4 : 13) + I.ph * 1.7) * am; p.z += Math.cos(clock * (u > 0 ? 2.8 : 15) + I.ph) * am; I.m.position.copy(p);
          });
          var fi = 0.35 + 0.6 * ease(t / 0.5); flames.forEach(function (g, q) { g.visible = true; g.position.y = -1.0 + q * 0.12; g.scale.setScalar((1.1 - q * 0.25) * (0.9 + 0.1 * Math.sin(clock * 20 + q))); g.material.opacity = fi * (q === 2 ? 0.6 : 0.9); });
          var h = 0.25 + 2.8 * clamp((temp - 298) / (tmax - 298), 0, 1); col.scale.y = h; col.position.y = -1.5 + h / 2;
          text('pTemp', Math.round(temp) + ' K (' + Math.round(temp - 273) + ' °C)');
          PV.cap(t < 0.55 ? 'Heating ' + mp[2].toLowerCase() + ': the ions vibrate faster but stay locked in the lattice.' : t < 0.8 ? 'The crystal melts at ' + mp[0] + ' K. The temperature stays at the melting point while the lattice breaks down.' : 'Molten ' + mp[2].toLowerCase() + ': the ions now move freely past each other.');
        }
      };
    }

    /* C: solubility */
    function sceneSol() {
      var v = PV; v.clear(); v.group.position.set(0, 0, 0); v.setFloor(-1.2); v.size(5.4);
      var wmols = [], rnd = seeded(9);
      function beaker(x, liqCol, liqOp) {
        mesh(v, new T.CylinderGeometry(1.2, 1.1, 2.6, 36, 1, true), glass, V(x, 0.1, 0)); mesh(v, new T.CylinderGeometry(1.1, 1.1, 0.08, 36), glass, V(x, -1.2, 0));
        mesh(v, new T.CylinderGeometry(1.16, 1.07, 1.8, 36), new T.MeshStandardMaterial({ color: liqCol, transparent: true, opacity: liqOp, roughness: 0.08, depthWrite: false }), V(x, -0.3, 0));
        var rm = mesh(v, new T.TorusGeometry(1.2, 0.04, 8, 40), std(0xe8f2fb, { transparent: true, opacity: 0.8 }), V(x, 1.4, 0)); rm.rotation.x = Math.PI / 2;
      }
      beaker(-2.4, 0x7bb8ff, 0.5); beaker(2.4, 0xf0dc7a, 0.5);
      var p1 = plate('Water', 1.6); p1.position.set(-2.4, 2.1, 0); v.group.add(p1); var p2 = plate('Kerosene', 1.9); p2.position.set(2.4, 2.1, 0); v.group.add(p2);
      var cols = [];
      [-2.4, 2.4].forEach(function (bx) {
        var g = new T.Group(); v.group.add(g); var arr = [];
        for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) {
          var m = ionAt(v, g, (i + j + k) % 2, 0.52), home = V(bx + (i - 1) * 0.5, -0.95 + j * 0.5, (k - 1) * 0.5), dist = Math.hypot(i - 1, j - 1, k - 1) / 1.74;
          var an = rnd() * 6.28, rr = Math.sqrt(rnd()) * 0.85; arr.push({ m: m, home: home, tg: V(bx + Math.cos(an) * rr, -1.0 + rnd() * 1.5, Math.sin(an) * rr), thr: 0.3 + 0.4 * (1 - dist) + rnd() * 0.1, ph: rnd() * 6 });
        }
        cols.push({ g: g, arr: arr });
      });
      for (var q = 0; q < 28; q++) {
        var w = new T.Group(), O = new T.Mesh(sphere, std(0xd93a3a)); O.scale.setScalar(0.09); w.add(O);
        [-1, 1].forEach(function (s) { var H = new T.Mesh(sphere, std(0xffffff)); H.scale.setScalar(0.055); H.position.set(s * 0.11, 0.07, 0); w.add(H); });
        v.group.add(w); var an2 = rnd() * 6.28, rr2 = Math.sqrt(rnd()) * 0.95; wmols.push({ g: w, b: V(-2.4 + Math.cos(an2) * rr2, -1.0 + rnd() * 1.5, Math.sin(an2) * rr2), ph: rnd() * 6 });
      }
      return {
        dur: 12, data: 'Soluble in water, insoluble in kerosene', note: 'Water molecules are polar. They pull on the positive and negative ions and separate them from the crystal, so ionic compounds dissolve in water. Kerosene and petrol are non-polar and cannot pull the ions apart, so ionic compounds do not dissolve in them.',
        apply: function (t, dt, clock) {
          var fall = ease((t - 0.08) / 0.2);
          cols.forEach(function (C, ci) {
            C.g.position.y = (1 - fall) * 3.2;
            C.arr.forEach(function (I) {
              var u = ci === 0 ? ease(clamp((t - I.thr) / 0.15, 0, 1)) : 0, p = I.home.clone().lerp(I.tg, u), a = u > 0 ? 0.1 * u : 0.012;
              p.x += Math.sin(clock * 2.2 + I.ph) * a; p.y += Math.sin(clock * 2.6 + I.ph * 1.3) * a; p.z += Math.cos(clock * 2.4 + I.ph) * a; I.m.position.copy(p);
            });
          });
          wmols.forEach(function (w) { w.g.visible = PR.wm; w.g.position.set(w.b.x + Math.sin(clock * 1.3 + w.ph) * 0.12, w.b.y + Math.sin(clock * 1.7 + w.ph * 1.4) * 0.1, w.b.z + Math.cos(clock * 1.5 + w.ph) * 0.12); w.g.rotation.z = Math.sin(clock + w.ph); });
          PV.cap(t < 0.08 ? 'The same salt crystal is about to go into water and into kerosene.' : t < 0.3 ? 'The crystals sink to the bottom of each beaker.' : t < 0.8 ? 'In water, the ions are pulled away from the crystal one by one. In kerosene, nothing happens.' : 'The crystal has dissolved in water, leaving separate ions in solution. In kerosene it is unchanged.');
        }
      };
    }

    /* D: conductivity */
    function sceneCond() {
      var v = PV, st = PR.cs; v.clear(); v.group.position.set(0, -1.1, 0); v.setFloor(-2.5); v.size(5.4);
      var rnd = seeded(21), liqCol = st === 'melt' ? 0xff8a2a : 0x7bb8ff, liqOp = st === 'melt' ? 0.8 : 0.5;
      mesh(v, new T.CylinderGeometry(1.35, 1.3, 2.8, 36, 1, true), glass, V(0, 0, 0)); mesh(v, new T.CylinderGeometry(1.3, 1.3, 0.08, 36), glass, V(0, -1.4, 0));
      if (st !== 'solid') mesh(v, new T.CylinderGeometry(1.3, 1.25, 1.8, 36), new T.MeshStandardMaterial({ color: liqCol, emissive: st === 'melt' ? 0xff5a00 : 0x000000, emissiveIntensity: 0.5, transparent: true, opacity: liqOp, roughness: 0.08, depthWrite: false }), V(0, -0.5, 0));
      var rm = mesh(v, new T.TorusGeometry(1.35, 0.045, 8, 40), std(0xe8f2fb, { transparent: true, opacity: 0.8 }), V(0, 1.4, 0)); rm.rotation.x = Math.PI / 2;
      var gm = std(0x3a3f46, { metalness: 0.3, roughness: 0.6 });
      [-0.85, 0.85].forEach(function (x) { var e = mesh(v, rod, gm, V(x, 0.65, 0)); e.scale.set(0.07, 4.1, 0.07); });
      var wmat = std(0xc9762f, { metalness: 0.9, roughness: 0.3 }), path = [V(0.85, 2.7, 0), V(0.85, 4.0, 0), V(0.3, 4.0, 0), V(-0.3, 4.0, 0), V(-0.85, 4.0, 0), V(-0.85, 3.6, 0), V(-0.85, 3.0, 0), V(-0.85, 2.7, 0)];
      function wire(a, b) { var m = mesh(v, rod, wmat, a.clone().add(b).multiplyScalar(0.5)); var d = b.clone().sub(a); m.scale.set(0.035, d.length(), 0.035); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
      for (var q = 0; q + 1 < path.length; q++) if (q !== 2 && q !== 5) wire(path[q], path[q + 1]);
      wire(V(0.3, 4.0, 0), V(0.12, 4.0, 0)); wire(V(-0.12, 4.0, 0), V(-0.3, 4.0, 0)); wire(V(-0.85, 3.6, 0), V(-0.85, 3.55, 0)); wire(V(-0.85, 3.05, 0), V(-0.85, 3.0, 0));
      var batt = mesh(v, box, std(0x1b6fd1, { roughness: 0.4 }), V(-0.85, 3.3, 0)); batt.scale.set(0.45, 0.5, 0.3);
      var bp = label('+'); bp.position.set(-1.35, 3.55, 0); v.group.add(bp); var bn = label('−'); bn.position.set(-1.35, 3.05, 0); v.group.add(bn);
      var bulbM = std(0xdfe6ee, { emissive: 0xffd24a, emissiveIntensity: 0, transparent: true, opacity: 0.9 }); mesh(v, sphere, bulbM, V(0, 4.0, 0), 0.3);
      var base = mesh(v, box, dark, V(0, 3.68, 0)); base.scale.set(0.3, 0.14, 0.3);
      var bg = glow(0xffd24a, v); bg.position.set(0, 4.0, 0);
      var lev = mesh(v, box, std(0xd93a3a), V(0.85, 3.2, 0)); lev.scale.set(0.05, 0.5, 0.05); var lp = plate('Switch', 1.0); lp.position.set(1.7, 3.2, 0); v.group.add(lp);
      var cp = plate('Cathode −', 1.5); cp.position.set(-1.9, 2.2, 0); v.group.add(cp); var ap = plate('Anode +', 1.4); ap.position.set(1.9, 2.2, 0); v.group.add(ap);
      var dots = []; for (q = 0; q < 12; q++) { var dd = mesh(v, dot, M.eC, V(0, 0, 0), 0.8); dd.visible = false; dots.push(dd); }
      var fl = [0xff7a1a, 0xffb43a].map(function (c, i) { var g = glow(c, v); g.position.set(0, -1.9 + i * 0.15, 0); g.scale.setScalar(1.8); return g; });
      var ions = [], i, j, k, m;
      if (st === 'solid') {
        for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { m = ionAt(v, v.group, (i + j + k) % 2, 0.52); ions.push({ m: m, x: (i - 1) * 0.5, y: -1.1 + j * 0.5, z: (k - 1) * 0.5, odd: (i + j + k) % 2, ph: rnd() * 6, free: false }); }
      } else for (i = 0; i < 40; i++) { m = ionAt(v, v.group, i % 2, 0.42); ions.push({ m: m, x: (rnd() - 0.5) * 1.4, y: -1.2 + rnd() * 1.5, z: (rnd() - 0.5) * 1.5, odd: i % 2, ph: rnd() * 6, free: true }); }
      var lens = [], tot = 0; for (q = 0; q + 1 < path.length; q++) { lens.push(path[q + 1].clone().sub(path[q]).length()); tot += lens[q]; }
      var names = { solid: 'Solid sodium chloride', water: 'Sodium chloride dissolved in water', melt: 'Molten sodium chloride' };
      return {
        dur: 9, data: names[st] + (st === 'solid' ? ': bulb stays off' : ': bulb glows'), note: 'To carry current, charged particles must be free to move. In the solid, the ions are held in fixed positions, so it does not conduct. In water or when molten, the ions are free: positive ions move towards the negative electrode and negative ions towards the positive electrode, so the circuit conducts.',
        apply: function (t, dt, clock) {
          var closed = t > 0.15, on = closed && st !== 'solid', sw = ease((t - 0.12) / 0.06); lev.rotation.z = (1 - sw) * 0.7; lev.material.color.setHex(closed ? 0x2bbf6a : 0xd93a3a);
          bulbM.emissiveIntensity = on ? 1.4 : 0; bulbM.color.setHex(on ? 0xfff3b0 : 0xdfe6ee); bg.visible = on; bg.material.opacity = on ? 0.9 : 0; bg.scale.setScalar(1.9 + 0.1 * Math.sin(clock * 20));
          ions.forEach(function (I) {
            if (!I.free) { var a = 0.012; I.m.position.set(I.x + Math.sin(clock * 12 + I.ph) * a, I.y + Math.sin(clock * 11 + I.ph) * a, I.z); return; }
            if (on) { I.x += (I.odd ? 1 : -1) * dt * (st === 'melt' ? 0.5 : 0.38); if ((I.odd && I.x > 0.7) || (!I.odd && I.x < -0.7)) { I.x = (rnd() - 0.5) * 0.6; I.y = -1.2 + rnd() * 1.5; } }
            I.m.position.set(I.x + Math.sin(clock * 2 + I.ph) * 0.05, I.y + Math.sin(clock * 2.4 + I.ph) * 0.05, I.z + Math.cos(clock * 2.2 + I.ph) * 0.05);
          });
          dots.forEach(function (d, i) {
            d.visible = on; if (!on) return; var s = (((i / dots.length) + clock * 0.22) % 1) * tot, q = 0; while (q < lens.length - 1 && s > lens[q]) { s -= lens[q]; q++; }
            d.position.copy(path[q]).lerp(path[q + 1], clamp(s / lens[q], 0, 1));
          });
          fl.forEach(function (g, i) { g.visible = st === 'melt'; g.material.opacity = (i ? 0.6 : 0.85) * (0.9 + 0.1 * Math.sin(clock * 18 + i)); });
          PV.cap(!closed ? names[st] + '. The switch is open, so the circuit is not yet complete.' : st === 'solid' ? 'The switch is closed but the bulb stays off. The ions are locked in the crystal and cannot move.' : 'The bulb glows. The free ions move: positive ions towards the negative electrode, negative ions towards the positive one.');
        }
      };
    }

    var SCN = { brit: sceneBrit, melt: sceneMelt, sol: sceneSol, cond: sceneCond }, SEQ = [['brit'], ['melt', 'NaCl'], ['sol'], ['cond', 'solid'], ['cond', 'water'], ['cond', 'melt']], sq = 0;
    var PP = Player(PV, 'pr', {
      dur: function () { return PR.S ? PR.S.dur : 10; },
      apply: function (t, dt, clock) { PR.S.apply(t, dt, clock); },
      next: function () { sq = (sq + 1) % SEQ.length; var s = SEQ[sq]; PR.scene = s[0]; if (s[0] === 'melt') PR.mp = s[1]; if (s[0] === 'cond') PR.cs = s[1]; loadScene(); PP.restart(); }
    });
    function loadScene() {
      PR.S = SCN[PR.scene](); PP.t = 0; text('pData', PR.S.data); text('pNote', PR.S.note); if (PR.scene !== 'melt') text('pTemp', '—');
      text('pObs', { brit: 'The crystal cracks instead of bending.', melt: 'It must be heated strongly to melt.', sol: 'Dissolves in water only.', cond: PR.cs === 'solid' ? 'No current in the solid.' : 'Current flows, the bulb glows.' }[PR.scene]);
      pressed('prop', PR.scene); pressed('mp', PR.mp); pressed('cs', PR.cs); toggle($('#wmBtn'), PR.wm, 'Water molecules');
      $('#grpMp').hidden = PR.scene !== 'melt'; $('#grpCs').hidden = PR.scene !== 'cond'; $('#grpWm').hidden = PR.scene !== 'sol';
    }
    $$('[data-prop]').forEach(function (b) { b.onclick = function () { PP.manual(); PR.scene = b.dataset.prop; loadScene(); PP.restart(); }; });
    $$('[data-mp]').forEach(function (b) { b.onclick = function () { PP.manual(); PR.mp = b.dataset.mp; PR.scene = 'melt'; loadScene(); PP.restart(); }; });
    $$('[data-cs]').forEach(function (b) { b.onclick = function () { PP.manual(); PR.cs = b.dataset.cs; PR.scene = 'cond'; loadScene(); PP.restart(); }; });
    $('#wmBtn').onclick = function () { PR.wm = !PR.wm; toggle(this, PR.wm, 'Water molecules'); };
    PV.setIntro('Drag to rotate · scroll or pinch to zoom · each test plays by itself');
    loadScene();

    /* ═══ 4. BALANCE THE CHARGES ═══ */
    var BV = views.build;
    var BMET = { Na: ['Na', 1, 0xe8a33d, 0.34], Mg: ['Mg', 2, 0xf29a4a, 0.36], Ca: ['Ca', 2, 0xd6b25e, 0.4], Al: ['Al', 3, 0x9fb7d6, 0.32] }, BNON = { Cl: ['Cl', -1, 0x39b36b, 0.5], O: ['O', -2, 0xd93a3a, 0.42] };
    var BSEQ = [['Na', 'Cl'], ['Mg', 'Cl'], ['Na', 'O'], ['Mg', 'O'], ['Al', 'Cl'], ['Al', 'O'], ['Ca', 'Cl']];
    var B = { m: 'Na', n: 'Cl', cm: 1, cn: 1, built: 0, auto: true, seq: 0, timer: 0, hold: 0, target: null, angle: 0, ok: false, beam: null, pans: [], ions: [[], []], prev: [0, 0] };
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    function ratio() { var qm = BMET[B.m][1], qn = -BNON[B.n][1], L = qm * qn / gcd(qm, qn); return [L / qm, L / qn]; }
    function formula() { var r = ratio(); return BMET[B.m][0] + subs(r[0]) + BNON[B.n][0] + subs(r[1]); }
    function buildBal() {
      var v = BV; v.clear(); B.ions = [[], []]; v.group.position.set(0, -0.7, 0); v.setFloor(-2.3); v.size(5.3);
      var base = mesh(v, box, dark, V(0, -2.2, 0)); base.scale.set(2.4, 0.25, 1.4); base.receiveShadow = true; var pil = mesh(v, rod, steel, V(0, 0, -0.1)); pil.scale.set(0.12, 4.4, 0.12);
      B.beam = new T.Group(); B.beam.position.set(0, 2.0, 0); v.group.add(B.beam);
      var bm = new T.Mesh(box, metalMat(0xb8c0cc, 0.3)); bm.scale.set(5.4, 0.14, 0.3); bm.castShadow = true; B.beam.add(bm); var pv = mesh(v, sphere, steel, V(0, 2.0, 0), 0.16);
      B.pans = [-1, 1].map(function (s) {
        var g = new T.Group(); g.position.set(s * 2.6, 0, 0); B.beam.add(g);
        var str = new T.Mesh(rod, std(0x555d68)); str.scale.set(0.02, 1.7, 0.02); str.position.y = -0.85; g.add(str);
        var pan = new T.Mesh(new T.CylinderGeometry(1.5, 1.35, 0.1, 32), metalMat(s < 0 ? 0xd98c8c : 0x8ca4d9, 0.35)); pan.position.y = -1.7; pan.castShadow = true; g.add(pan);
        var lab = mark(s < 0 ? '+' : '−', s < 0 ? '#b3001f' : '#0b3d91'); lab.scale.set(0.6, 0.6, 1); lab.position.set(0, 0.45, 0); g.add(lab); return g;
      });
      B.fp = plate('', 3.0); B.sp = glow(0x2bbf6a, v); B.sp.position.set(0, 2.9, 0); B.sp.scale.setScalar(2.6); B.prev = [0, 0];
      B.fpl = null; B.ready = true; syncBal();
    }
    function syncBal() {
      var v = BV; if (!B.ready) return;
      var sides = [[B.cm, BMET[B.m], 0], [B.cn, BNON[B.n], 1]];
      sides.forEach(function (S, si) {
        var arr = B.ions[si]; while (arr.length > S[0]) { var o = arr.pop(); o.m.parent.remove(o.m); o.mk.parent.remove(o.mk); }
        arr.forEach(function (o) { o.m.material.color.setHex(S[1][2]); o.m.userData.r = S[1][3]; });
        while (arr.length < S[0]) {
          var k = arr.length, m = new T.Mesh(sphere, std(S[1][2], { metalness: 0.15, roughness: 0.3 })); m.castShadow = true; m.scale.setScalar(0.001);
          var q = Math.abs(S[1][1]), mk = mark((S[1][1] > 0 ? '+' : '−') + (q > 1 ? q : ''), S[1][1] > 0 ? '#b3001f' : '#0b3d91'); mk.scale.set(0.38, 0.38, 1);
          B.pans[si].add(m); B.pans[si].add(mk); arr.push({ m: m, mk: mk, k: k });
        }
        arr.forEach(function (o, k) { o.m.userData.r = S[1][3]; o.tx = ((k % 3) - 1) * 0.95; o.tz = (Math.floor(k / 3) % 2 - 0.5) * 0.0; o.ty = -1.65 + S[1][3] + Math.floor(k / 3) * 0.95; });
      });
      var P = B.cm * BMET[B.m][1], N = B.cn * -BNON[B.n][1];
      text('mCount', String(B.cm)); text('nCount', String(B.cn));
      text('netEq', 'Positive: +' + P + ' · Negative: −' + N + ' · Net: ' + (P - N > 0 ? '+' : P - N < 0 ? '−' : '') + Math.abs(P - N));
      pressed('bm', B.m); pressed('bn', B.n); B.ok = P === N;
    }
    BV.tick = function (dt) {
      B.hold += dt;
      if (B.target) { B.timer += dt; if (B.timer > 0.55) { B.timer = 0; if (B.cm !== B.target[0]) B.cm += B.cm < B.target[0] ? 1 : -1; else if (B.cn !== B.target[1]) B.cn += B.cn < B.target[1] ? 1 : -1; else { B.target = null; B.hold = 0; B.doneAt = true; bCheck(true); } syncBal(); } }
      else if (B.auto && B.doneAt && B.hold > 3.2) { B.doneAt = false; B.seq = (B.seq + 1) % BSEQ.length; B.m = BSEQ[B.seq][0]; B.n = BSEQ[B.seq][1]; B.cm = 1; B.cn = 1; buildBal(); B.hold = 0; B.timer = 0; B.target = ratio(); text('bFb', 'Watch how the numbers of ions change until the charges balance.'); }
      var P = B.cm * BMET[B.m][1], N = B.cn * -BNON[B.n][1], goal = clamp((P - N) * 0.09, -0.42, 0.42); B.angle += (goal - B.angle) * Math.min(1, dt * 4);
      B.beam.rotation.z = B.angle; B.pans.forEach(function (g) { g.rotation.z = -B.angle; });
      B.ions.forEach(function (arr, si) { arr.forEach(function (o) { var tr = o.m.userData.r, s = o.m.scale.x + (tr - o.m.scale.x) * Math.min(1, dt * 8); o.m.scale.setScalar(s); o.m.position.set(o.tx, o.ty, 0); o.mk.position.set(o.tx, o.ty + tr + 0.3, 0.05); }); });
      var good = B.ok && B.cm === ratio()[0] && B.cn === ratio()[1]; B.sp.visible = good; B.sp.material.opacity = good ? 0.5 + 0.3 * Math.sin(B.hold * 6) : 0;
      BV.cap(B.target ? 'Adding ions one at a time until the positive and negative charges are equal…' : B.ok ? (good ? 'Balanced with the simplest ratio: the formula is ' + formula() + '.' : 'The charges balance, but this is not the simplest ratio of ions.') : P > N ? 'Too much positive charge: the scale tips to the metal side.' : 'Too much negative charge: the scale tips to the non-metal side.');
    };
    function bCheck(fromDemo) {
      var P = B.cm * BMET[B.m][1], N = B.cn * -BNON[B.n][1], r = ratio(), mn = BMET[B.m], nn = BNON[B.n];
      if (P !== N) text('bFb', P > N ? '✗ Not balanced. The positive charge (+' + P + ') is more than the negative charge (−' + N + '). Add more ' + ionSym(nn[0], nn[1]) + ' ions or use fewer ' + ionSym(mn[0], mn[1]) + ' ions.' : '✗ Not balanced. The negative charge (−' + N + ') is more than the positive charge (+' + P + '). Add more ' + ionSym(mn[0], mn[1]) + ' ions or use fewer ' + ionSym(nn[0], nn[1]) + ' ions.');
      else if (B.cm !== r[0] || B.cn !== r[1]) text('bFb', 'The charges balance, but ' + B.cm + ' : ' + B.cn + ' is not the simplest ratio. Reduce it to ' + r[0] + ' : ' + r[1] + '.');
      else { text('bFb', '✓ Neutral compound with the simplest ratio: ' + r[0] + ' ' + ionSym(mn[0], mn[1]) + ' and ' + r[1] + ' ' + ionSym(nn[0], nn[1]) + ' give ' + formula() + '.'); if (!fromDemo && !B.counted) { B.built++; text('bScore', 'Compounds built: ' + B.built); } if (!fromDemo) B.counted = true; }
    }
    function bManual() { if (B.auto) { B.auto = false; toggle($('#bAuto'), false, 'Autoplay demo'); } B.target = null; B.counted = false; }
    $$('[data-bm]').forEach(function (b) { b.onclick = function () { bManual(); B.m = b.dataset.bm; B.cm = 1; B.cn = 1; buildBal(); text('bFb', 'Now balance the charges.'); }; });
    $$('[data-bn]').forEach(function (b) { b.onclick = function () { bManual(); B.n = b.dataset.bn; B.cm = 1; B.cn = 1; buildBal(); text('bFb', 'Now balance the charges.'); }; });
    [['mPlus', 'cm', 1], ['mMinus', 'cm', -1], ['nPlus', 'cn', 1], ['nMinus', 'cn', -1]].forEach(function (a) { $('#' + a[0]).onclick = function () { bManual(); B[a[1]] = clamp(B[a[1]] + a[2], 1, 6); syncBal(); }; });
    $('#bCheck').onclick = function () { bManual(); bCheck(false); };
    $('#bShow').onclick = function () { bManual(); B.cm = 1; B.cn = 1; syncBal(); B.target = ratio(); B.timer = 0; B.doneAt = false; text('bFb', 'Watch the ions being added.'); };
    $('#bAuto').onclick = function () { B.auto = !B.auto; toggle(this, B.auto, 'Autoplay demo'); B.hold = 0; if (B.auto) { B.cm = 1; B.cn = 1; syncBal(); B.target = ratio(); B.doneAt = false; } };
    BV.setIntro('Drag to rotate · scroll or pinch to zoom · the scale tips towards the larger charge');
    buildBal(); B.target = ratio(); text('bFb', 'Watch how the numbers of ions change until the charges balance.');

    window.labOpen = function () { };
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
