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

  var views = {}, active = 'valency';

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
      Cl: std(0x2e9e5b), O: std(0xd93a3a), pick: std(0xffc20e), ghost: std(0xdc143c, { transparent: true, opacity: 0.28 }), bad: std(0xdc143c) };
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
        if (hit && self.onTap) self.onTap(hit.object);
      });

      this.group = new T.Group(); scene.add(this.group);
      this.pairs = []; this.box = box;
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
        r.render(scene, cam);
      };
    }

    function mesh(v, geo, mat, pos, s) {
      var m = new T.Mesh(geo, mat); m.position.copy(pos); if (s) m.scale.setScalar(s); v.group.add(m); return m;
    }
    function atom(v, el, pos, mat, from) {
      var m = mesh(v, sphere, mat || M[el], from || pos, el === 'C' ? 0.55 : el === 'H' ? 0.36 : 0.52);
      m.castShadow = mat !== M.ghost;
      m.userData.info = el === 'C' ? 'Carbon: electrons 2,4. It needs 4 shared pairs to complete its octet.' : el === 'H' ? 'Hydrogen forms one bond.' : el === 'Cl' ? 'Chlorine forms one bond.' : 'Oxygen forms two bonds.';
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


    var tet = [V(0, 1, 0), V(0.943, -0.333, 0), V(-0.471, -0.333, 0.816), V(-0.471, -0.333, -0.816)];
    views.valency = new View('valency'); views.chain = new View('chain'); views.build = new View('build');
    views.valency.box.insertAdjacentHTML('beforeend', '<div class="v-key"><i style="background:#f5a300"></i>Electron from carbon<br><i style="background:#1f74d6"></i>Electron from partner</div>');
    function pressed(attr, val) { $$('[data-' + attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + attr) === val)); }); }
    function text(id, t) { $('#' + id).textContent = t; }
    function sub(n) { return n === 1 ? '' : String(n).replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[d]; }); }

    /* ── 1: tetravalency ── */
    var compounds = {
      ch4: [['H', 'H', 'H', 'H'], '4 H', '4 single', 'Tetrahedral', 'Four hydrogens sit as far apart as possible, about 109.5° from each other.'],
      ccl4: [['Cl', 'Cl', 'Cl', 'Cl'], '4 Cl', '4 single', 'Tetrahedral', 'Carbon also bonds with chlorine. Each chlorine shares one pair.'],
      ch3cl: [['Cl', 'H', 'H', 'H'], '3 H, 1 Cl', '4 single', 'Tetrahedral', 'One hydrogen is replaced by chlorine. Carbon still has four bonds.'],
      co2: [['O', 'O'], '2 O', '2 double', 'Linear', 'Only two atoms are attached, yet two double bonds still use all four of carbon’s bonds.']
    };
    function valency(key) {
      var v = views.valency, c = compounds[key], o = V(0, 0, 0), two = key === 'co2';
      v.clear(); atom(v, 'C', o);
      c[0].forEach(function (el, i) {
        var p = two ? V(i ? 2 : -2, 0, 0) : tet[i].clone().multiplyScalar(1.9);
        atom(v, el, p); bond(v, o, p, two ? 2 : 1);
      });
      text('partners', c[1]); text('kinds', c[2]); text('used', '4 of 4'); text('shape', c[3]); text('valencyNote', c[4]);
      pressed('compound', key);
    }
    $$('[data-compound]').forEach(function (b) { b.onclick = function () { valency(b.dataset.compound); }; });

    /* ── 2: catenation ── */
    function hydrogens(v, i, pos, links) {
      var p = pos[i], n = links[i].map(function (j) { return pos[j].clone().sub(p).normalize(); }), dirs = [];
      var back = n.reduce(function (s, d) { return s.sub(d); }, V(0, 0, 0)).normalize();
      if (!n.length) dirs = tet;
      else if (n.length === 1) {
        var s = sides(V(0, 0, 0), back);
        dirs = [0, 1, 2].map(function (k) { var a = k * 2.094; return back.clone().multiplyScalar(0.333).addScaledVector(s.u, 0.943 * Math.cos(a)).addScaledVector(s.v, 0.943 * Math.sin(a)); });
      } else if (n.length === 2) {
        var side = n[0].clone().cross(n[1]).normalize();
        dirs = [-1, 1].map(function (k) { return back.clone().multiplyScalar(0.58).addScaledVector(side, 0.82 * k); });
      } else if (n.length === 3) dirs = [back];
      dirs.forEach(function (d) { var q = p.clone().addScaledVector(d, 1.05); atom(v, 'H', q); stick(v, p, q); });
      return dirs.length;
    }
    function stick(v, a, b) {
      var d = b.clone().sub(a), m = mesh(v, rod, M.bond, a.clone().add(b).multiplyScalar(0.5));
      m.scale.set(0.085, d.length(), 0.085); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true;
    }
    function skeleton(v, pos, links) {
      var cc = 0, ch = 0, mid = pos.reduce(function (s, p) { return s.add(p); }, V(0, 0, 0)).divideScalar(pos.length), far = 0;
      var atoms = pos.map(function (p, i) {
        var m = atom(v, 'C', p); m.userData.index = i; far = Math.max(far, p.distanceTo(mid));
        links[i].forEach(function (j) { if (j > i) { stick(v, p, pos[j]); cc++; } });
        ch += hydrogens(v, i, pos, links); return m;
      });
      v.group.position.copy(mid).negate();
      return { atoms: atoms, cc: cc, ch: ch, far: far };
    }
    var shape = 'straight';
    function chain() {
      var input = $('#length'), least = { straight: 1, branched: 4, ring: 3 }[shape];
      input.min = least; var n = Math.max(least, +input.value); input.value = n;
      var pos = [], links = [], v = views.chain, i;
      var join = function (a, b) { links[a].push(b); links[b].push(a); };
      var main = shape === 'branched' ? n - 1 : n, R = 0.7 / Math.sin(Math.PI / n);
      for (i = 0; i < n; i++) links.push([]);
      for (i = 0; i < main; i++) {
        var a = i / n * Math.PI * 2;
        pos.push(shape === 'ring' ? V(R * Math.cos(a), R * Math.sin(a), 0) : V(i * 1.15, i % 2 ? 0.8 : 0, 0));
        if (i) join(i - 1, i);
      }
      if (shape === 'ring') join(n - 1, 0);
      if (shape === 'branched') { pos.push(pos[1].clone().add(V(0, 0.8, 1.15))); join(1, n - 1); }
      v.clear(); var s = skeleton(v, pos, links); v.size(Math.max(3, s.far + 1.6));
      text('lengthOut', n); text('cc', s.cc); text('ch', s.ch);
      text('chainFormula', 'C' + sub(n) + 'H' + sub(s.ch) + (shape === 'ring' ? ' · ring' : ''));
      text('chainNote', shape === 'ring' ? 'The ends of the chain join to close a ring. This uses one more C–C bond, so there are two fewer hydrogens.' :
        shape === 'branched' ? 'A branch has the same formula as the straight chain with as many carbons, but a different structure. These are isomers.' :
        'Catenation is carbon’s ability to bond with other carbon atoms. C–C bonds are strong, so long chains stay stable.');
      pressed('shape', shape);
    }
    $('#length').oninput = chain;
    $$('[data-shape]').forEach(function (b) { b.onclick = function () { shape = b.dataset.shape; chain(); }; });

    /* ── 3: builder on a diamond lattice, so every angle is tetrahedral ── */
    var cells, sel;
    var steps = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    function near(c) { return steps.map(function (d) { return d.map(function (x, k) { return c.p[k] + (c.odd ? -x : x); }); }); }
    function at(p) { return cells.findIndex(function (c) { return String(c.p) === String(p); }); }
    function links() { return cells.map(function (c) { return near(c).map(at).filter(function (j) { return j >= 0; }); }); }
    function draw(refit) {
      var v = views.build, pos = cells.map(function (c) { return V(c.p[0], c.p[1], c.p[2]).multiplyScalar(0.8); });
      v.clear(); var s = skeleton(v, pos, links()); s.atoms[sel].material = M.pick;
      if (refit) v.size(Math.max(3, s.far + 1.6));
      text('buildFormula', 'C' + sub(cells.length) + 'H' + sub(s.ch));
    }
    function restart() { cells = [{ p: [0, 0, 0], odd: false }]; sel = 0; draw(true); text('feedback', 'Build the structure, then check it.'); }
    views.build.onTap = function (o) { if (o.userData.index !== undefined) { sel = o.userData.index; draw(); } };
    $('#add').onclick = function () {
      if (cells.length >= 10) return text('feedback', 'The builder holds up to 10 carbons.');
      var free = near(cells[sel]).filter(function (p) {
        return at(p) < 0 && near({ p: p, odd: !cells[sel].odd }).filter(function (q) { return at(q) >= 0; }).length === 1;
      });
      if (!free.length) return text('feedback', 'No room here. Tap a different carbon.');
      cells.push({ p: free[0], odd: !cells[sel].odd }); draw(true); text('feedback', 'Carbon added to the selected atom.');
    };
    $('#undo').onclick = function () { if (cells.length > 1) { cells.pop(); sel = Math.min(sel, cells.length - 1); draw(true); } };
    $('#clear').onclick = restart;
    $('#challenge').onchange = restart;
    $('#check').onclick = function () {
      var want = { butane: [4, 2], isobutane: [4, 3], neo: [5, 4] }[$('#challenge').value];
      var most = Math.max.apply(null, links().map(function (l) { return l.length; }));
      text('feedback', cells.length !== want[0] ? '✗ This needs ' + want[0] + ' carbons. You have ' + cells.length + '.' :
        most !== want[1] ? '✗ Right number of carbons, but check how they branch.' : '✓ Correct. Every carbon has four bonds.');
    };

    valency('ch4'); chain(); restart();
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
