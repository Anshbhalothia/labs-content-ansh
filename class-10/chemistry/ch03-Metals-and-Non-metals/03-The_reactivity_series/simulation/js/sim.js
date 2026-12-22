/* 3D covalent bonding lab. Drives the existing HTML without altering its structure. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var base = document.currentScript.src.replace(/[^/]*$/, '');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent = '.visual{position:relative;height:clamp(340px,66vh,640px);min-height:0;padding:0;overflow:hidden;align-self:start;background:radial-gradient(ellipse at 50% 42%,#1b3050 0%,#0c1829 60%,#060d18 100%);border-color:#1d3352}' +
    '.visual canvas{position:absolute;inset:0;width:100%;height:100%;min-height:0;touch-action:none;cursor:grab}.visual canvas:active{cursor:grabbing}' +
    '.v-tools{position:absolute;right:10px;bottom:10px;display:flex;gap:6px}.v-tools button{min-width:42px;height:42px;padding:0 10px;border:1px solid #c7d2e0;border-radius:11px;background:#fffffff0;color:#002147;font-weight:800;cursor:pointer}.v-tools button[aria-pressed=true]{background:#002147;color:#fff}' +
    '.v-info{position:absolute;left:10px;top:10px;right:10px;width:max-content;max-width:calc(100% - 20px);padding:7px 12px;border-radius:10px;background:#002147e8;border:1px solid #ffffff2e;color:#fff;font-size:12.5px;pointer-events:none}' +
    '.v-key{position:absolute;left:10px;bottom:60px;font-size:12px;font-weight:700;color:#002147;pointer-events:none;line-height:1.7}.v-key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}' +
    '.hero .eyebrow{white-space:normal}@media(max-width:780px){.visual{height:clamp(320px,58vh,480px)}}';
  css.textContent = css.textContent.replace('left:10px;bottom:60px;', 'left:10px;top:50px;') +
    '.v-key:empty{display:none}.v-key{background:#ffffffe6;padding:6px 10px;border-radius:10px}.v-cap{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);width:max-content;max-width:min(640px,calc(100% - 20px));padding:10px 16px;border-radius:12px;background:#002147ec;border:1px solid #ffffff2e;color:#fff;font-size:14px;line-height:1.4;text-align:center;pointer-events:none;box-shadow:0 8px 24px #00214740}.v-cap:empty{display:none}.v-cap.pop{animation:capin .35s ease}@keyframes capin{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}' +
    '.v-bar{position:absolute;left:0;right:0;top:0;height:4px;background:#ffffff1f}.v-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffc20e,#dc143c)}' +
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
        g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#06101f'; g.strokeText(text, 64, 68); g.fillStyle = '#fff'; g.fillText(text, 64, 68);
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
      var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.4 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -3; floor.receiveShadow = true; scene.add(floor);
      var grid = new T.GridHelper(14, 14, 0x3d5878, 0x22364f); grid.position.y = -3.01; scene.add(grid);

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



    views.series = new View('series'); views.displace = new View('displace'); views.predict = new View('predict');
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
      g.font = '800 54px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#06101f'; g.strokeText(t, 256, 50); g.fillStyle = fg || '#fff'; g.fillText(t, 256, 50);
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
    var glass = new T.MeshPhysicalMaterial({ color: 0x9fc4e8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false, envMapIntensity: 0.6 });
    var tubeGlass = new T.MeshPhysicalMaterial({ color: 0xb4d2ee, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.0 });
    var steel = std(0x9aa4b2, { metalness: 0.9, roughness: 0.35 }), dark = std(0x66768c, { metalness: 0.6, roughness: 0.45 });
    var box = new T.BoxGeometry(1, 1, 1), pebble = new T.SphereGeometry(1, 20, 14), bub = new T.SphereGeometry(0.11, 10, 8);
    var bubMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });

    var ME = [['K', 'Potassium', 0xcfd3da, 12, 1], ['Na', 'Sodium', 0xd5d8de, 11, 1], ['Ca', 'Calcium', 0xc2c6cc, 10, 2], ['Mg', 'Magnesium', 0xc7cbd1, 9, 2],
      ['Al', 'Aluminium', 0xb9c0c9, 8, 3], ['Zn', 'Zinc', 0xa5adb8, 7, 2], ['Fe', 'Iron', 0x7b8089, 6, 2], ['Pb', 'Lead', 0x6c7380, 5, 2],
      ['Cu', 'Copper', 0xc9762f, 4, 2], ['Hg', 'Mercury', 0xdfe5ec, 3, 2], ['Ag', 'Silver', 0xe3e7ec, 2, 1], ['Au', 'Gold', 0xe0b33a, 1, 3]]
      .map(function (a, i) { return { s: a[0], name: a[1], col: a[2], lv: a[3], val: a[4], i: i }; });
    function metal(s) { return ME.filter(function (m) { return m.s === s; })[0]; }

    /* ═══ 1. THE SERIES: a rack of 12 test tubes ═══ */
    var MODES = ['cold', 'hot', 'acid', 'air'], LIM = { cold: 2, hot: 6, acid: 7, air: 8 };
    var MNAME = { cold: 'Cold water', hot: 'Hot water and steam', acid: 'Dilute hydrochloric acid', air: 'Heating in air' };
    var FL = { K: 0xb58cff, Na: 0xffc21f, Ca: 0xff6030, Mg: 0xffffff, Al: 0xd8e4ff, Zn: 0xb8ffe6, Fe: 0xff9a2a, Pb: 0x9fb0d8, Cu: 0x37e0b0 };
    var OX = { K: 0xe6e6e6, Na: 0xf0f0f0, Ca: 0xf2f2f2, Mg: 0xf5f5f5, Al: 0xeceff4, Zn: 0xe9eef0, Fe: 0x6a3b22, Pb: 0x7f8b92, Cu: 0x14110f };
    var LIQ = { cold: [0x6fb7ff, 0.55], hot: [0x7ec0ff, 0.55], acid: [0xd7e86a, 0.55] };
    var CAP = {
      cold: ['Cold water: all twelve metals drop in together. Potassium and sodium race across the surface and burst into flame.', 'Only K, Na and Ca react with cold water, giving a hydroxide and hydrogen gas. Magnesium and the metals below show no reaction.'],
      hot: ['Hot water and steam: now magnesium reacts too, and aluminium, zinc and iron join in with steam. The reactions are gentler.', 'Metals down to iron react with hot water or steam, forming a metal oxide or hydroxide and hydrogen. Lead, copper, silver and gold stay unchanged.'],
      acid: ['Dilute acid: every metal above hydrogen displaces it. The hydrogen shows up as bubbles.', 'The more reactive the metal, the faster the fizz. Magnesium is quick, zinc and iron steady, lead very slow. Copper, silver and gold do not react.'],
      air: ['Heating in air: reactive metals burn or tarnish into oxides. Notice the flame colours.', 'Most metals form oxides when heated in air. Copper turns black, magnesium burns with a dazzling white flame, silver and gold stay shiny.']
    };
    var S = { mode: 'cold', tm: 0, auto: true, pick: 0, tubes: [], idle: 0 }, SV = views.series;
    function rateOf(i, mode) {
      if (i > LIM[mode]) return 0;
      if (mode === 'cold') return [1, 0.85, 0.4][i];
      return 0.2 + 0.8 * (LIM[mode] - i) / LIM[mode];
    }
    function tierOf(i) { return { x: ((i % 6) - 2.5) * 1.3, oy: i < 6 ? 3.3 : 0 }; }
    function buildSeries() {
      var v = SV, liq = S.mode !== 'air', air = !liq; v.clear(); S.tm = 0; S.idle = 0; S.tubes = []; S.trays = [];
      [0, 3.3].forEach(function (oy) {
        var slab = mesh(v, box, std(0x4a3527, { roughness: 0.8, metalness: 0 }), V(0, -2.875 + oy, 0)); slab.scale.set(8.6, 0.25, 1.5); slab.receiveShadow = true;
        var bar = mesh(v, box, dark, V(0, -1.0 + oy, -0.43)); bar.scale.set(8.2, 0.14, 0.12);
        var tray = mesh(v, box, steel, V(0, 0.4 + oy, 0)); tray.scale.set(7.9, 0.06, 0.5); S.trays.push(tray);
      });
      [-4.2, 4.2].forEach(function (x) { var p = mesh(v, box, dark, V(x, 0.15, -0.43)); p.scale.set(0.16, 5.8, 0.16); });
      var tubeGeo = new T.CylinderGeometry(0.32, 0.32, 2.1, 24, 1, true), capGeo = new T.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rim = new T.TorusGeometry(0.32, 0.026, 8, 28);
      var lg = new T.CylinderGeometry(0.285, 0.285, 1.45, 20), lcap = new T.SphereGeometry(0.285, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      ME.forEach(function (m, i) {
        var P = tierOf(i), x = P.x, oy = P.oy, rate = rateOf(i, S.mode), tb = { x: x, oy: oy, rate: rate, m: m, bub: [], steam: [] };
        var a = mesh(v, tubeGeo, tubeGlass, V(x, -1.38 + oy, 0)); a.userData.tube = i; a.userData.info = m.name + ' (' + m.s + '): number ' + (i + 1) + ' of 12 in the series.';
        mesh(v, capGeo, tubeGlass, V(x, -2.43 + oy, 0)); var rm = mesh(v, rim, tubeGlass, V(x, -0.33 + oy, 0)); rm.rotation.x = Math.PI / 2;
        if (liq) {
          tb.liqMat = new T.MeshStandardMaterial({ color: LIQ[S.mode][0], transparent: true, opacity: LIQ[S.mode][1], roughness: 0.2, depthWrite: false, envMapIntensity: 0.45 });
          mesh(v, lg, tb.liqMat, V(x, -1.705 + oy, 0)); mesh(v, lcap, tb.liqMat, V(x, -2.43 + oy, 0));
        }
        tb.float = liq && i <= 1; tb.floor = i <= 2 ? 0 : 0.4;
        tb.mat = metalMat(m.col, i <= 2 ? 0.5 : m.s === 'Hg' ? 0.05 : 0.3);
        tb.c0 = new T.Color(m.col); tb.c1 = new T.Color(OX[m.s] || 0x8c8f94);
        tb.piece = mesh(v, pebble, tb.mat, V(x, 0.58 + oy, 0)); tb.piece.castShadow = true; tb.piece.userData.tube = i; tb.piece.userData.info = a.userData.info;
        var lb = label(m.s); lb.position.set(x, -3.45 + oy, 0.3); lb.scale.set(0.7, 0.7, 1); v.group.add(lb);
        if (liq) for (var j = 0; j < 10; j++) { var b = mesh(v, bub, bubMat, V(x, -2 + oy, 0)); b.visible = false; tb.bub.push(b); }
        if (S.mode === 'hot') for (var k = 0; k < 2; k++) tb.steam.push(glow(0xffffff, v));
        tb.flame = FL[m.s] && rate && (air || i <= 1) ? rate : 0;
        if (tb.flame) { tb.fg = glow(FL[m.s], v); tb.fc = glow(0xffffff, v); }
        if (air) tb.heat = glow(0xff7a1a, v);
        S.tubes.push(tb);
      });
      var lead = plate('Most reactive', 2.4, '#ff8a96'); lead.position.set(-3.0, 4.15, 0.5); v.group.add(lead);
      var tail = plate('Least reactive', 2.4, '#8fc1ff'); tail.position.set(3.0, -3.95, 0.5); v.group.add(tail);
      S.ring = mesh(v, new T.TorusGeometry(0.44, 0.03, 8, 40), M.pick, V(0, -2.74, 0)); S.ring.rotation.x = Math.PI / 2;
      v.group.position.y = 0.35; v.setFloor(-2.65); v.size(5.5);
      pressed('test', S.mode); seriesReadout();
    }
    function seriesReadout() {
      var m = ME[S.pick], r = rateOf(S.pick, S.mode), mode = S.mode;
      var res = r ? { cold: 'Reacts with cold water, giving a hydroxide and hydrogen gas.', hot: S.pick <= 3 ? 'Reacts with hot water, giving hydrogen gas.' : 'Reacts with steam, giving an oxide and hydrogen gas.', acid: 'Reacts with dilute acid, giving a salt and hydrogen gas.', air: 'Forms an oxide when heated in air.' }[mode]
        : { cold: 'No reaction with cold water.', hot: 'No reaction with hot water or steam.', acid: 'No reaction with dilute acid.', air: 'Does not react with oxygen, even when heated.' }[mode];
      text('mName', m.name + ' (' + m.s + ')'); text('mPos', (S.pick + 1) + ' of 12'); text('mCount', (LIM[mode] + 1) + ' of 12');
      text('mRes', res); text('mRate', r > 0.75 ? 'Very vigorous' : r > 0.5 ? 'Vigorous' : r > 0.3 ? 'Steady' : r > 0 ? 'Slow' : 'None');
      S.ring.position.set(S.tubes[S.pick].x, -2.74 + S.tubes[S.pick].oy, 0);
    }
    SV.onTap = function (o) { if (o.userData.tube !== undefined) { S.pick = o.userData.tube; seriesReadout(); } };
    SV.setIntro('Drag to rotate · scroll or pinch to zoom · tap a test tube to inspect its metal');
    SV.tick = function (dt) {
      S.tm += dt; var tm = S.tm, liq = S.mode !== 'air', air = !liq;
      var out = ease((tm - 0.05) / 0.35);
      S.trays.forEach(function (tr, q) { var oy = q ? 3.3 : 0; tr.position.z = -out * 1.6; tr.position.y = 0.4 + oy - out * 0.25; tr.visible = out < 0.98; });
      S.tubes.forEach(function (tb, i) {
        var oy = tb.oy, top = -1.0 + oy, s0 = 0.45 + i * 0.09, f = clamp((tm - s0) / 0.5, 0, 1), landed = f >= 1, rest = (tb.float ? -0.93 : -2.57) + oy, y0 = 0.58 + oy;
        var y = y0 + (rest - y0) * f * f, c = tb.rate ? clamp((tm - s0 - 0.5) * tb.rate / 4.5, 0, 1) : 0;
        var k = Math.max(tb.floor, 1 - c * (1 - tb.floor)), wx = 0, wz = 0;
        if (landed && tb.float && c < 1) { wx = 0.1 * Math.sin(tm * 2.7 + i * 2) * Math.min(1, tb.rate * 2); wz = 0.08 * Math.cos(tm * 3.1 + i); tb.piece.rotation.y += dt * 4 * tb.rate; }
        tb.piece.position.set(tb.x + wx, y, wz);
        if (tb.m.s !== 'Hg') tb.piece.scale.set(0.2 * k, 0.13 * k, 0.2 * k); else tb.piece.scale.set(0.15 * k, 0.1 * k, 0.15 * k);
        tb.piece.visible = k > 0.04;
        if (air) tb.mat.color.lerpColors(tb.c0, tb.c1, c);
        if (liq && tb.m.s === 'Ca' && S.mode !== 'acid') { tb.liqMat.color.setHex(LIQ[S.mode][0]).lerp(new T.Color(0xffffff), c); tb.liqMat.opacity = LIQ[S.mode][1] + 0.45 * c; }
        var n = liq && landed && k > 0.04 ? Math.ceil(tb.rate * 10) : 0;
        tb.bub.forEach(function (b, j) {
          b.visible = j < n; if (j >= n) return;
          var u = (tm * (0.5 + tb.rate * 1.3) + j / n + i * 0.07) % 1, by = Math.min(top - 0.02, y + 0.1 + u * (top - y - 0.1));
          b.position.set(tb.x + Math.sin(u * 9 + j * 1.7) * 0.08, by, Math.cos(j * 2.1) * 0.05); b.scale.setScalar((0.5 + 0.15 * (j % 3)) * (1 - u * 0.3) * (0.7 + tb.rate * 0.5));
        });
        tb.steam.forEach(function (sp, j) {
          var u = (tm * 0.3 + j * 0.5 + i * 0.11) % 1; sp.visible = tm > 0.8; sp.position.set(tb.x + Math.sin(u * 5 + j) * 0.08, -0.9 + oy + u * 1.1, 0); sp.scale.setScalar(0.35 + u * 0.6); sp.material.opacity = 0.28 * (1 - u);
        });
        if (tb.fg) {
          var on = landed && c < 0.98, fk = tb.flame * (0.8 + 0.2 * Math.sin(tm * 29 + i * 5) + 0.1 * Math.sin(tm * 47 + i)), fade = 1 - Math.max(0, c - 0.85) / 0.15;
          tb.fg.visible = tb.fc.visible = on;
          if (on) {
            var fy = tb.float ? -0.7 + oy : y + 0.35; tb.fg.position.set(tb.x, fy, 0.05); tb.fc.position.set(tb.x, fy, 0.05);
            tb.fg.scale.setScalar(0.35 + fk * 0.95); tb.fc.scale.setScalar(0.14 + fk * 0.3);
            tb.fg.material.opacity = Math.min(1, fk * 1.1) * fade; tb.fc.material.opacity = Math.min(1, fk) * 0.9 * fade;
          }
        }
        if (tb.heat) { tb.heat.visible = tm > 0.3; tb.heat.position.set(tb.x, -2.95 + oy, 0.1); tb.heat.scale.setScalar(1.1 + 0.08 * Math.sin(tm * 12 + i)); tb.heat.material.opacity = 0.55 + 0.1 * Math.sin(tm * 9 + i * 2); }
      });
      var idx = MODES.indexOf(S.mode);
      SV.cap(tm < 0.45 ? MNAME[S.mode] + ': twelve metal samples are about to go in.' : tm < 5.5 ? CAP[S.mode][0] : CAP[S.mode][1]);
      if (S.auto) { SV.prog(tm / 15.5); if (tm > 15.5) { S.mode = MODES[(idx + 1) % 4]; buildSeries(); } } else SV.prog(0);
    };
    $$('[data-test]').forEach(function (b) { b.onclick = function () { S.mode = b.dataset.test; buildSeries(); }; });
    $('#runS').onclick = buildSeries;
    $('#autoS').onclick = function () { S.auto = !S.auto; toggle(this, S.auto, 'Autoplay'); };
    buildSeries();

    /* ═══ 2 & 3. DISPLACEMENT BEAKER ═══ */
    var COLS = { Cu: [0x2f80ff, 0.55], Fe: [0x9fd89b, 0.4] }, NAMES = { Cu: 'blue', Fe: 'pale green' }, CLEAR = [0xa9d2ee, 0.3];
    var SALTS = { CuSO4: ['Cu', 'CuSO₄', 'SO₄²⁻'], FeSO4: ['Fe', 'FeSO₄', 'SO₄²⁻'], ZnSO4: ['Zn', 'ZnSO₄', 'SO₄²⁻'], MgSO4: ['Mg', 'MgSO₄', 'SO₄²⁻'], AgNO3: ['Ag', 'AgNO₃', 'NO₃⁻'] };
    var ION = { Cu: 'Cu²⁺', Fe: 'Fe²⁺', Zn: 'Zn²⁺', Mg: 'Mg²⁺', Ag: 'Ag⁺' }, ICOL = { Cu: 0x2f80ff, Fe: 0x4fbf5a, Zn: 0xa08cf2, Mg: 0xf29a4a, Ag: 0xdfe6ee };
    var DEP = { Cu: 0xb5651d, Ag: 0xe3e7ec, Fe: 0x4a4e55, Zn: 0xa5adb8 };
    var sc = function (s) { return COLS[s] || CLEAR; }, cname = function (s) { return NAMES[s] || 'colourless'; };
    function equation(m, key) {
      var s = SALTS[key], d = metal(s[0]), L = 1, k = function (n) { return n > 1 ? n : ''; };
      for (; L % m.val || L % d.val; L++);
      return k(L / m.val) + m.s + ' + ' + k(L / d.val) + s[1] + ' → ' + k(L / m.val) + m.s + (s[2].indexOf('SO') === 0 ? 'SO₄' : '(NO₃)₂') + ' + ' + k(L / d.val) + d.s;
    }
    var CY0 = 2.05, CY1 = -0.15, ARM = 3.3;
    function Rig(v, ladder) {
      var R = { v: v, t: 0, playing: false, speed: 1, ions: false, clock: 0, hint: false, lock: false, ph: null };
      var strip, slab, slabM, wire, liqM, deps, flakes, A, B, SP, chips, sA = new T.Color(), sB = new T.Color();
      var slabGeo = new T.BoxGeometry(0.4, 2.3, 0.08);
      R.set = function (ms, key) {
        v.clear(); R.t = 0; R.playing = false; R.ph = null; R.key = key; R.clock = 0;
        var m = R.m = metal(ms), d = R.d = metal(SALTS[key][0]); R.react = m.lv > d.lv;
        var rnd = seeded(11 + m.i * 7 + d.i * 13), c0 = sc(d.s), c1 = R.react ? sc(m.s) : c0;
        R.c0 = new T.Color(c0[0]); R.c1 = new T.Color(c1[0]); R.o0 = c0[1]; R.o1 = c1[1];
        liqM = new T.MeshStandardMaterial({ color: c0[0], transparent: true, opacity: c0[1], roughness: 0.2, depthWrite: false, envMapIntensity: 0.45 });
        mesh(v, new T.CylinderGeometry(1.45, 1.35, 3, 40, 1, true), glass, V(0, -0.2, 0));
        mesh(v, new T.CylinderGeometry(1.35, 1.35, 0.1, 40), glass, V(0, -1.65, 0));
        mesh(v, new T.CylinderGeometry(1.38, 1.3, 2, 40), liqM, V(0, -0.7, 0));
        var rm = mesh(v, new T.TorusGeometry(1.45, 0.05, 8, 48), std(0xe8f2fb, { transparent: true, opacity: 0.8, roughness: 0.1 }), V(0, 1.3, 0)); rm.rotation.x = Math.PI / 2;
        var sf = mesh(v, new T.CircleGeometry(1.38, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }), V(0, 0.302, 0)); sf.rotation.x = -Math.PI / 2;
        [-1.2, -0.7, -0.2, 0.3].forEach(function (y, q) { var t = mesh(v, box, std(0xffffff, { transparent: true, opacity: 0.7 }), V(0.5, y, 1.42)); t.scale.set(q % 2 ? 0.3 : 0.5, 0.012, 0.012); });
        var base = mesh(v, box, dark, V(3.2, -1.6, 0)); base.scale.set(2.4, 0.2, 1.6); base.receiveShadow = true;
        var rd = mesh(v, rod, steel, V(3.2, 0.95, 0)); rd.scale.set(0.07, 5.1, 0.07);
        var arm = mesh(v, rod, steel, V(1.6, ARM, 0)); arm.rotation.z = Math.PI / 2; arm.scale.set(0.05, 3.2, 0.05);
        var cl = mesh(v, box, dark, V(3.2, ARM, 0)); cl.scale.set(0.3, 0.3, 0.3);
        wire = mesh(v, rod, std(0xa9b6c6), V(0, 2, 0)); wire.scale.set(0.012, 1, 0.012);
        strip = new T.Group(); v.group.add(strip);
        slabM = metalMat(m.col, 0.28); slab = new T.Mesh(slabGeo, slabM); slab.castShadow = true; strip.add(slab);
        var clip = new T.Mesh(box, dark); clip.scale.set(0.46, 0.18, 0.14); clip.position.y = 1.2; strip.add(clip);
        slab.userData.info = m.name + ' strip: drag it down into the beaker.'; R.slab = slab;
        sA.setHex(m.col); sB.setHex(DEP[d.s] || d.col);
        var depM = metalMat(DEP[d.s] || d.col, 0.45); deps = [];
        for (var k = 0; k < 70; k++) { var q = new T.Mesh(bub, depM); q.position.set((rnd() - 0.5) * 0.34, -1.1 + rnd() * 1.5, (rnd() < 0.5 ? -1 : 1) * (0.045 + rnd() * 0.04)); q.userData.base = 0.45 + rnd() * 0.5; q.userData.thr = 0.04 + 0.88 * k / 70; q.scale.setScalar(0.001); strip.add(q); deps.push(q); }
        flakes = [];
        for (k = 0; k < 36; k++) { var f = new T.Mesh(bub, depM); f.userData = { thr: 0.25 + 0.6 * k / 36, x0: (rnd() - 0.5) * 0.3, y0: -0.7 + rnd() * 0.8, ex: (rnd() - 0.5) * 2.1, ez: (rnd() - 0.5) * 1.7, s: 0.5 + rnd() * 0.4 }; f.visible = false; v.group.add(f); flakes.push(f); }
        function ions(n, mat, size, ex) {
          var out = [];
          for (var i = 0; i < n; i++) {
            var x, z, a, rr; do { a = rnd() * 6.28; rr = Math.sqrt(rnd()) * 1.12; x = Math.cos(a) * rr; z = Math.sin(a) * rr; } while (Math.abs(x) < 0.4 && Math.abs(z) < 0.3);
            var s = mesh(v, sphere, mat, V(x, 0, z), size); s.visible = false; s.castShadow = false;
            out.push({ m: s, h: [x, -1.45 + rnd() * 1.6, z], thr: 0.05 + 0.85 * (i + 0.5) / n, tx: (rnd() - 0.5) * 0.3, ty: -1.0 + rnd() * 1.3, tz: (rnd() < 0.5 ? -1 : 1) * 0.12, ph: rnd() * 6 });
          }
          return out;
        }
        A = ions(16, std(ICOL[d.s], { emissive: ICOL[d.s], emissiveIntensity: 0.25 }), 0.12);
        B = R.react ? ions(16, std(ICOL[m.s], { emissive: ICOL[m.s], emissiveIntensity: 0.25 }), 0.12) : [];
        SP = ions(16, std(0x8a96a6, { transparent: true, opacity: 0.75 }), 0.09);
        chips = [];
        var cx = 0, wide = 5.9;
        if (ladder) {
          var pole = mesh(v, rod, steel, V(-3.6, 1.0, -0.12)); pole.scale.set(0.04, 5.2, 0.04);
          ME.forEach(function (mm, i) {
            var cm = std(mm.col, { metalness: 0.9, roughness: 0.3, emissive: 0x000000 }), c = mesh(v, box, cm, V(-3.6, 3.1 - i * 0.409, 0)); c.scale.set(1.2, 0.3, 0.14);
            var t = label(mm.s); t.position.set(-3.6, 3.1 - i * 0.409, 0.2); t.scale.set(0.45, 0.45, 1); v.group.add(t); chips.push(c);
          });
          var hi = plate('▲ Most reactive', 2.1, '#ff8a96'); hi.position.set(-3.6, 3.75, 0); v.group.add(hi);
          var lo = plate('▼ Least reactive', 2.1, '#8fc1ff'); lo.position.set(-3.6, -1.95, 0); v.group.add(lo);
          cx = -0.1; wide = 7.6;
        } else cx = 1.75;
        v.group.position.set(-cx, -0.35, 0); v.setFloor(-2.07); v.size(ladder ? 5.6 : 4.0);
        R.legend(); R.mark(); R.apply();
      };
      R.legend = function () {
        if (!R.d) return;
        v.key.innerHTML = '<i style="background:#' + hex(ICOL[R.d.s]) + '"></i>' + ION[R.d.s] + ' in solution<br>' + (R.react ? '<i style="background:#' + hex(ICOL[R.m.s]) + '"></i>' + ION[R.m.s] + ' formed<br>' : '') + '<i style="background:#8a96a6"></i>' + SALTS[R.key][2] + ' (spectator)';
        v.key.style.display = R.ions ? '' : 'none';
      };
      R.mark = function () {
        chips.forEach(function (c, i) {
          var on = R.hint && (i === R.m.i || i === R.d.i), col = i === R.m.i ? 0xffc20e : 0x1fc8e8;
          c.material.emissive.setHex(on ? col : 0x000000); c.material.emissiveIntensity = on ? 0.7 : 0; c.scale.set(on ? 1.45 : 1.2, on ? 0.36 : 0.3, 0.14);
        });
      };
      R.play = function () { if (R.t >= 1) R.t = 0; R.playing = true; };
      R.apply = function () {
        var t = R.t, dip = ease(t / 0.1), r = clamp((t - 0.1) / 0.9, 0, 1), cy = CY0 + (CY1 - CY0) * dip;
        strip.position.y = cy; wire.position.set(0, (ARM + cy + 1.2) / 2, 0); wire.scale.y = ARM - (cy + 1.2);
        var rr = R.react ? r : 0;
        slab.scale.set(1 - 0.4 * rr, 1, 1 - 0.55 * rr); slabM.color.lerpColors(sA, sB, rr * 0.55);
        liqM.color.lerpColors(R.c0, R.c1, rr); liqM.opacity = (R.o0 + (R.o1 - R.o0) * rr) * (R.ions ? 0.5 : 1);
        deps.forEach(function (q) { var s = R.react ? clamp((r - q.userData.thr) / 0.12, 0, 1) : 0; q.visible = s > 0; q.scale.setScalar(Math.max(0.001, q.userData.base * s)); });
        flakes.forEach(function (f) { var u = R.react ? clamp((r - f.userData.thr) / 0.25, 0, 1) : 0, e = f.userData; f.visible = u > 0; f.position.set(e.x0 + (e.ex - e.x0) * u, e.y0 + (-1.58 - e.y0) * u, 0.1 + (e.ez - 0.1) * u); f.scale.setScalar(e.s * (0.4 + 0.6 * u)); });
        var cl = R.clock;
        function dr(h, ph) { return [h[0] + Math.sin(cl * 0.9 + ph) * 0.07, h[1] + Math.sin(cl * 1.1 + ph * 1.7) * 0.06, h[2] + Math.cos(cl * 0.8 + ph) * 0.07]; }
        SP.forEach(function (o) { o.m.visible = R.ions; if (R.ions) { var p = dr(o.h, o.ph); o.m.position.set(p[0], p[1], p[2]); } });
        A.forEach(function (o) {
          if (!R.ions) { o.m.visible = false; return; }
          var u = R.react && r > o.thr ? (r - o.thr) / 0.08 : 0, p = dr(o.h, o.ph);
          if (u >= 1) { o.m.visible = false; return; }
          o.m.visible = true; o.m.position.set(p[0] + (o.tx - p[0]) * ease(u), p[1] + (CY1 + o.ty - p[1]) * ease(u), p[2] + (o.tz - p[2]) * ease(u)); o.m.scale.setScalar(0.12 * (1 - 0.5 * u));
        });
        B.forEach(function (o) {
          if (!R.ions || r <= o.thr) { o.m.visible = false; return; }
          var u = clamp((r - o.thr) / 0.12, 0, 1), p = dr(o.h, o.ph + 2), e = ease(u);
          o.m.visible = true; o.m.position.set(o.tx + (p[0] - o.tx) * e, CY1 + o.ty + (p[1] - CY1 - o.ty) * e, o.tz + (p[2] - o.tz) * e); o.m.scale.setScalar(0.12 * (0.5 + 0.5 * e));
        });
        var ph = t <= 0 ? 'ready' : t < 0.1 ? 'lower' : r < 1 ? 'react' : 'done';
        if (ph !== R.ph) { R.ph = ph; if (R.onPhase) R.onPhase(ph); }
        if (R.onTime) R.onTime(t);
      };
      v.tick = function (dt) {
        R.clock += dt;
        if (R.playing) { R.t += dt * R.speed / (R.react ? 10 : 5); if (R.t >= 1) { R.t = 1; R.playing = false; } }
        R.apply(); if (R.extra) R.extra(dt);
      };
      var el = v.box.querySelector('canvas'), ray = new T.Raycaster(), plane = new T.Plane(), held = false;
      function aim(e) { var b = el.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, v.cam); }
      v.box.addEventListener('pointerdown', function (e) {
        if (e.target !== el || R.lock || R.t > 0.1 || R.playing || !slab) return;
        aim(e); if (!ray.intersectObject(slab).length) return;
        held = true; v.ctl.enabled = false; plane.setFromNormalAndCoplanarPoint(v.cam.getWorldDirection(V(0, 0, 0)), slab.getWorldPosition(V(0, 0, 0))); el.setPointerCapture(e.pointerId);
      }, true);
      el.addEventListener('pointermove', function (e) {
        if (!held) return; aim(e); var q = ray.ray.intersectPlane(plane, V(0, 0, 0)); if (!q) return;
        var wy = q.y - v.group.position.y; R.t = clamp((CY0 - wy) / (CY0 - CY1), 0, 1) * 0.1;
      });
      function drop() { if (!held) return; held = false; v.ctl.enabled = true; if (R.t > 0.05) { R.playing = true; if (R.onDrop) R.onDrop(); } else R.t = 0; }
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
      return R;
    }
    function describe(R, ph) {
      var m = R.m, d = R.d, mn = m.name, dn = d.name.toLowerCase(), eq = equation(m, R.key), salt = SALTS[R.key][1];
      if (ph === 'ready') return ['Waiting for the strip to be dipped.', 'The ' + mn.toLowerCase() + ' strip hangs above the ' + salt + ' solution. Press Play, or drag the strip down into the beaker.'];
      if (ph === 'lower') return ['The strip is being lowered.', 'Lowering the ' + mn.toLowerCase() + ' strip into the solution…'];
      if (ph === 'react') return R.react ? ['Deposit is forming and the colour is changing.', R.ions ? mn + ' atoms give up electrons and become ' + ION[m.s] + ' ions. ' + ION[d.s] + ' ions take them and settle on the strip as ' + dn + ' atoms.' : mn + ' is above ' + dn + ' in the reactivity series, so it pushes ' + d.s + ' out of solution. Watch ' + dn + ' build up on the strip.']
        : ['Nothing visible is happening.', mn + ' is below ' + dn + ' in the series, so it cannot push ' + d.s + ' out of the solution. Watch closely: nothing changes.'];
      if (!R.react) return ['No change. The solution and strip stay as they were.', 'No reaction. ' + mn + ' is less reactive than ' + dn + ', so the series says nothing happens.'];
      var a = cname(d.s), b = cname(m.s);
      return [d.name + ' coats the strip' + (a !== b ? '. The solution changes from ' + a + ' to ' + b + '.' : '. The solution stays ' + a + '.'), 'Displacement complete: ' + eq + '. ' + d.name + ' has been pushed out of solution.'];
    }

    /* tab 2 */
    var R1 = Rig(views.displace, false), D = { ms: 'Zn', ss: 'CuSO4', auto: true, idle: 0, n: 0, wait: 0.6, pending: false };
    var DEMO = [['Zn', 'CuSO4'], ['Fe', 'CuSO4'], ['Cu', 'ZnSO4'], ['Cu', 'AgNO3'], ['Mg', 'FeSO4']];
    R1.onPhase = function (ph) { var s = describe(R1, ph); text('dObs', s[0]); R1.v.cap(s[1]); };
    var lastP = -1;
    R1.onTime = function (t) {
      var p = Math.round(t * 100); if (p === lastP) return; lastP = p;
      var tt = $('#tt'); if (+tt.value !== p) { tt.value = p; fillRange(tt); } text('ttOut', p + '%');
      var b = $('#play'); b.textContent = R1.playing ? '⏸ Pause' : t >= 1 ? '↺ Replay' : '▶ Play';
    };
    function setupD(play) {
      R1.set(D.ms, D.ss); var m = R1.m, d = R1.d; lastP = -1; D.idle = 0;
      text('dPred', m.s === d.s ? 'Same metal: nothing to displace' : m.s + ' is ' + (R1.react ? 'more' : 'less') + ' reactive than ' + d.s);
      text('dEq', R1.react ? equation(m, D.ss) : 'No reaction'); pressed('metal', D.ms); pressed('salt', D.ss);
      if (play) R1.play();
    }
    R1.extra = function (dt) {
      $('#play').textContent = R1.playing ? '⏸ Pause' : R1.t >= 1 ? '↺ Replay' : '▶ Play';
      if (!D.auto) return;
      if (R1.t === 0 && !R1.playing && !R1.v.ctl.enabled === false) { D.wait -= dt; if (D.wait <= 0) { D.wait = 0.6; R1.play(); } }
      if (R1.t >= 1) { D.idle += dt; if (D.idle > 3) { D.n = (D.n + 1) % DEMO.length; D.ms = DEMO[D.n][0]; D.ss = DEMO[D.n][1]; setupD(false); D.wait = 0.5; } }
      R1.v.prog(D.auto ? (D.n + R1.t) / DEMO.length : 0);
    };
    function manual() { if (D.auto) { D.auto = false; toggle($('#autoD'), false, 'Autoplay demo'); R1.v.prog(0); } }
    $$('[data-metal]').forEach(function (b) { b.onclick = function () { manual(); D.ms = b.dataset.metal; setupD(true); }; });
    $$('[data-salt]').forEach(function (b) { b.onclick = function () { manual(); D.ss = b.dataset.salt; setupD(true); }; });
    $('#play').onclick = function () { if (R1.playing) { R1.playing = false; } else { R1.play(); } };
    $('#dReset').onclick = function () { setupD(true); };
    $('#ionBtn').onclick = function () { R1.ions = !R1.ions; this.setAttribute('aria-pressed', String(R1.ions)); this.textContent = 'Particle view: ' + (R1.ions ? 'on' : 'off'); R1.legend(); R1.onPhase(R1.ph); };
    $('#autoD').onclick = function () { D.auto = !D.auto; toggle(this, D.auto, 'Autoplay demo'); D.idle = 0; if (!D.auto) R1.v.prog(0); };
    $('#speed').onchange = function () { R1.speed = +this.value; };
    $('#tt').oninput = function () { R1.playing = false; manual(); R1.t = this.value / 100; fillRange(this); };
    R1.onDrop = manual;
    R1.v.setIntro('Drag to rotate · scroll or pinch to zoom · drag the strip down into the beaker');
    fillRange($('#tt')); setupD(false);

    /* tab 3 */
    var R2 = Rig(views.predict, true), P = { i: 0, right: 0, tried: 0, streak: 0, answered: false };
    var Q = [['Zn', 'CuSO4'], ['Cu', 'ZnSO4'], ['Fe', 'CuSO4'], ['Cu', 'AgNO3'], ['Ag', 'CuSO4'], ['Mg', 'FeSO4'], ['Fe', 'ZnSO4'], ['Zn', 'MgSO4'], ['Mg', 'ZnSO4'], ['Zn', 'FeSO4'], ['Cu', 'FeSO4'], ['Fe', 'AgNO3']];
    Q.sort(function () { return Math.random() - 0.5; });
    R2.onPhase = function (ph) { if (!P.answered) { R2.v.cap('Look at the ladder on the left. Will the ' + R2.m.name.toLowerCase() + ' strip push ' + R2.d.name.toLowerCase() + ' out of the solution?'); return; } R2.v.cap(describe(R2, ph)[1]); };
    function ask() {
      P.answered = false; R2.lock = true; R2.hint = false; toggle($('#hint'), false, 'Hint'); R2.set(Q[P.i][0], Q[P.i][1]); R2.onPhase('ready');
      text('pq', 'Question ' + (P.i + 1) + ' of ' + Q.length + ': will ' + R2.m.name.toLowerCase() + ' displace ' + R2.d.name.toLowerCase() + ' from ' + SALTS[Q[P.i][1]][1] + ' solution?'); text('pf', 'Make your prediction.');
    }
    function guess(yes) {
      if (P.answered) return; P.answered = true; P.tried++;
      var ok = yes === R2.react; if (ok) { P.right++; P.streak++; } else P.streak = 0;
      text('pf', (ok ? '✓ Correct. ' : '✗ Not quite. ') + (R2.react ? R2.m.name + ' is higher in the series than ' + R2.d.name.toLowerCase() + ', so it displaces it. ' + equation(R2.m, R2.key) : R2.m.name + ' is lower than ' + R2.d.name.toLowerCase() + ', so nothing happens.'));
      text('pScore', 'Score ' + P.right + ' of ' + P.tried + ' · streak ' + P.streak); R2.hint = true; R2.mark(); R2.lock = false; R2.play();
    }
    $('#yes').onclick = function () { guess(true); };
    $('#no').onclick = function () { guess(false); };
    $('#pNext').onclick = function () { P.i = (P.i + 1) % Q.length; ask(); };
    $('#replay').onclick = function () { if (!P.answered) return; R2.t = 0; R2.play(); };
    $('#hint').onclick = function () { R2.hint = !R2.hint; toggle(this, R2.hint, 'Hint'); R2.mark(); };
    R2.v.setIntro('Drag to rotate · scroll or pinch to zoom · the ladder lists metals from most to least reactive');
    ask();

    window.labOpen = function (id) { if (id === 'displace' && D.auto && R1.t === 0) D.wait = 0.5; };

    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
