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
  document.head.appendChild(css);

  var views = {}, active = 'explore';

  /* ── tabs ── */
  var tabs = $$('.tabs [data-page]');
  function open(id) {
    active = id;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.page === id)); });
    $$('.lab').forEach(function (s) { s.hidden = s.id !== id; });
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
      ghost: std(0xdc143c, { transparent: true, opacity: 0.28 }), bad: std(0xdc143c) };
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

    function View(id) {
      var canvas = $('#' + id + ' canvas'), box = canvas.parentNode, self = this;
      var r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.5 : 2));
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      var scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
      scene.add(new T.HemisphereLight(0xffffff, 0x8092aa, 0.75));
      var sun = new T.DirectionalLight(0xffffff, 0.75); sun.position.set(4, 8, 6); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
      scene.add(sun);
      var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.14 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -3; floor.receiveShadow = true; scene.add(floor);
      var grid = new T.GridHelper(14, 14, 0xc3cfdf, 0xdbe3ee); grid.position.y = -3.01; scene.add(grid);

      var ctl = new T.OrbitControls(cam, canvas);
      ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 4; ctl.maxDistance = 30;
      ctl.screenSpacePanning = true; ctl.autoRotate = !calm; ctl.autoRotateSpeed = 0.8;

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
      var ray = new T.Raycaster(), down = null;
      canvas.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
      canvas.addEventListener('pointerup', function (e) {
        if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
        var b = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
        var hit = ray.intersectObjects(self.group.children).filter(function (h) { return h.object.userData.info; })[0];
        info.textContent = hit ? hit.object.userData.info : intro;
      });

      this.group = new T.Group(); scene.add(this.group);
      this.pairs = []; this.box = box;
      this.clear = function () { scene.remove(self.group); self.group = new T.Group(); scene.add(self.group); self.pairs = []; };
      var w = 0, h = 0, time = 0;
      this.frame = function (dt) {
        var nw = box.clientWidth, nh = box.clientHeight;
        if (nw !== w || nh !== h) {
          w = nw; h = nh; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
          fit = clamp(3.6 / Math.sin(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect));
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
        r.render(scene, cam);
      };
    }

    function mesh(v, geo, mat, pos, s) {
      var m = new T.Mesh(geo, mat); m.position.copy(pos); if (s) m.scale.setScalar(s); v.group.add(m); return m;
    }
    function atom(v, el, pos, mat, from) {
      var m = mesh(v, sphere, mat || M[el], from || pos, el === 'C' ? 0.55 : 0.36);
      m.castShadow = mat !== M.ghost;
      m.userData.info = el === 'C' ? 'Carbon: electrons 2,4. It needs 4 shared pairs to complete its octet.' : 'Hydrogen: 1 electron. It forms one bond to reach 2 electrons.';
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
        if (cc) v.pairs[v.pairs.length - 1].b.material = M.eC;
      }
    }

    /* ── molecule geometry ── */
    var tet = [V(0, 1, 0), V(0.943, -0.333, 0), V(-0.471, -0.333, 0.816), V(-0.471, -0.333, -0.816)];
    function molecule(name) {
      var order = { methane: 0, ethane: 1, ethene: 2, ethyne: 3 }[name];
      if (!order) return { c: [V(0, 0, 0)], h: tet.map(function (d) { return [d.clone().multiplyScalar(1.8), 0]; }), order: 0 };
      var x = [0, 1.05, 0.95, 0.85][order], c = [V(-x, 0, 0), V(x, 0, 0)], h = [];
      c.forEach(function (p, i) {
        var s = i ? 1 : -1, dirs;
        if (order === 3) dirs = [V(s, 0, 0)];
        else if (order === 2) dirs = [V(s * 0.5, 0.866, 0), V(s * 0.5, -0.866, 0)];
        else dirs = [0, 1, 2].map(function (k) { var a = (k * 120 + i * 60) * Math.PI / 180; return V(s / 3, 0.943 * Math.cos(a), 0.943 * Math.sin(a)); });
        dirs.forEach(function (d) { h.push([p.clone().addScaledVector(d, 1.55), i]); });
      });
      return { c: c, h: h, order: order };
    }

    views.explore = new View('explore'); views.compare = new View('compare'); views.build = new View('build');
    views.explore.box.insertAdjacentHTML('beforeend', '<div class="v-key"><i style="background:#f5a300"></i>Electron from carbon<br><i style="background:#1f74d6"></i>Electron from hydrogen</div>');

    /* ── 1: electron shells ── */
    function shell(v, p, radius) {
      mesh(v, sphere, shellMat, p, radius);
      mesh(v, ring, ringMat, p, radius).userData.ring = true;
    }
    function explore() {
      var v = views.explore, n = +$('#bonds').value, o = V(0, 0, 0);
      v.clear(); atom(v, 'C', o); shell(v, o, 0.85); shell(v, o, 1.6);
      [-1, 1].forEach(function (s) { mesh(v, dot, M.eC, V(s * 0.85, 0, 0)); });
      tet.forEach(function (d, i) {
        var mid = d.clone().multiplyScalar(1.45);
        if (i >= n) { mesh(v, dot, M.eC, d.clone().multiplyScalar(1.6), 1.3); return; }
        var p = d.clone().multiplyScalar(2.25);
        atom(v, 'H', p); shell(v, p, 0.95); pair(v, mid, o, p);
      });
      $('#bondsOut').textContent = n;
      $('#pairCount').textContent = n + (n > 1 ? ' pairs' : ' pair');
      $('#shellStatus').textContent = 'C: ' + (4 + n) + ' · H: 2';
    }
    $('#bonds').addEventListener('input', explore);

    /* ── 2: compare ── */
    var facts = {
      methane: ['No C–C bond', '—', 'CH₄', 'A single covalent bond is one shared pair. Methane’s carbon forms four single bonds, one to each hydrogen.'],
      ethane: ['Single (C—C)', '1 pair', 'C₂H₆', 'The two carbons share one pair, leaving each carbon three bonds for hydrogen.'],
      ethene: ['Double (C=C)', '2 pairs', 'C₂H₄', 'A double bond is two shared pairs. The whole molecule lies flat in one plane.'],
      ethyne: ['Triple (C≡C)', '3 pairs', 'C₂H₂', 'A triple bond is three shared pairs. The four atoms lie in a straight line.']
    };
    function compare(name) {
      var v = views.compare, m = molecule(name), f = facts[name];
      v.clear();
      m.c.forEach(function (p) { atom(v, 'C', p); });
      m.h.forEach(function (h) { atom(v, 'H', h[0]); bond(v, m.c[h[1]], h[0], 1); });
      if (m.order) bond(v, m.c[0], m.c[1], m.order, true);
      ['bondType', 'sharedPairs', 'formula', 'bondInsight'].forEach(function (id, i) { $('#' + id).textContent = f[i]; });
      $('#valency').textContent = '4 covalent bonds';
      $$('[data-molecule]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.molecule === name)); });
    }
    $$('[data-molecule]').forEach(function (b) { b.addEventListener('click', function () { compare(b.dataset.molecule); }); });

    /* ── 3: build ── */
    function build(checked) {
      var v = views.build, name = $('#challenge').value, m = molecule(name), pick = $('input[name=answer]:checked');
      var n = pick ? +pick.value : 0, need = m.h.length;
      v.clear();
      m.c.forEach(function (p) { atom(v, 'C', p); });
      if (m.order) bond(v, m.c[0], m.c[1], m.order, true);
      m.h.forEach(function (h, i) {
        if (i < n) { atom(v, 'H', h[0], null, checked ? null : h[0].clone().multiplyScalar(2.2)); bond(v, m.c[h[1]], h[0], 1); }
        else if (checked) atom(v, 'H', h[0], M.ghost);
      });
      for (var k = need; k < n; k++) atom(v, 'H', V((k - need - (n - need - 1) / 2) * 1.1, 2.7, 0), M.bad);
      var msg = 'Pick an answer, watch the atoms attach, then check your reasoning.';
      if (checked) msg = !n ? 'Choose a number of hydrogen atoms first.' : n === need ? '✓ Correct. Every carbon now has four bonds.' :
        n < need ? '✗ Not yet. The faded red atoms show bonding places still empty.' : '✗ Too many. The red atoms have no free carbon bond.';
      $('#feedback').textContent = msg;
    }
    $('#challenge').addEventListener('change', function () { $$('input[name=answer]').forEach(function (r) { r.checked = false; }); build(); });
    $$('input[name=answer]').forEach(function (r) { r.addEventListener('change', function () { build(); }); });
    $('#check').addEventListener('click', function () { build(true); });

    explore(); compare('methane'); build();
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
