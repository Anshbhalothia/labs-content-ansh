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



    views.explore = new View('explore'); views.classify = new View('classify'); views.react = new View('react');
    function text(id, t) { $('#' + id).textContent = t; }
    function sub(n) { return n === 1 ? '' : String(n).replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[d]; }); }
    function pressed(attr, val) { $$('[data-' + attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + attr) === val)); }); }
    var roots = ['', '', 'Eth', 'Prop', 'But', 'Pent', 'Hex'], endings = ['', 'ane', 'ene', 'yne'];

    /* directions of the atoms on one end (s = -1 or 1) of a C–C bond */
    function ends(order, s) {
      if (order === 3) return [V(s, 0, 0)];
      if (order === 2) return [V(s * 0.5, 0.866, 0), V(s * 0.5, -0.866, 0)];
      return [0, 1, 2].map(function (k) { var a = (k * 120 + (s > 0 ? 60 : 0)) * Math.PI / 180; return V(s / 3, 0.943 * Math.cos(a), 0.943 * Math.sin(a)); });
    }
    /* two carbons; extra lists atoms that replace the usual H in the last positions */
    function pairMol(v, order, extra, fly) {
      v.clear(); v.group.position.set(0, 0, 0);
      var x = [0, 0.95, 0.85, 0.75][order], c = [V(-x, 0, 0), V(x, 0, 0)], used = 0;
      c.forEach(function (p) { atom(v, 'C', p); });
      bond(v, c[0], c[1], order, true);
      var slots = 4 - order, plain = slots - extra.length / 2;
      c.forEach(function (p, i) {
        ends(order, i ? 1 : -1).forEach(function (d, k) {
          var el = k < plain ? 'H' : extra[used++], q = p.clone().addScaledVector(d, el === 'H' ? 1.45 : 1.75);
          atom(v, el, q, null, fly && k === slots - 1 ? q.clone().add(V(0, 3, 0)) : null); bond(v, p, q, 1);
        });
      });
    }
    function chain(v, n, order) {
      if (n === 2) { pairMol(v, order, []); v.size(3.4); return; }
      v.clear();
      var pos = [V(0, 0, 0)], angle = 0, turn = 1, i;
      for (i = 1; i < n; i++) {
        if (i > 1 && !(order === 3 && i === 2)) { angle += turn * (order > 1 && turn === 1 && i < 4 ? 1.047 : 1.23); turn = -turn; }
        pos.push(pos[i - 1].clone().add(V(Math.cos(angle) * 1.55, Math.sin(angle) * 1.55, 0)));
      }
      var mid = pos.reduce(function (s, p) { return s.add(p); }, V(0, 0, 0)).divideScalar(n), far = 0;
      pos.forEach(function (p, i) {
        atom(v, 'C', p); far = Math.max(far, p.distanceTo(mid));
        if (i) bond(v, pos[i - 1], p, i === 1 ? order : 1, true);
        var near = [pos[i - 1], pos[i + 1]].filter(Boolean).map(function (q) { return q.clone().sub(p).normalize(); });
        var multiple = i < 2 ? order : 1, count = 4 - near.length - (multiple - 1), dirs;
        var back = near.reduce(function (s, d) { return s.sub(d); }, V(0, 0, 0)).normalize(), side = sides(V(0, 0, 0), back);
        if (count < 1) return;
        if (count === 1) dirs = [back];
        else if (count === 2 && multiple === 2) { var across = V(-near[0].y, near[0].x, 0); dirs = [-1, 1].map(function (k) { return near[0].clone().multiplyScalar(-0.5).addScaledVector(across, 0.866 * k); }); }
        else if (count === 2) { var normal = near[0].clone().cross(near[1]).normalize(); dirs = [-1, 1].map(function (k) { return back.clone().multiplyScalar(0.58).addScaledVector(normal, 0.82 * k); }); }
        else dirs = [0, 1, 2].map(function (k) { var a = k * 2.094; return back.clone().multiplyScalar(0.333).addScaledVector(side.u, 0.943 * Math.cos(a)).addScaledVector(side.v, 0.943 * Math.sin(a)); });
        dirs.forEach(function (d) { var q = p.clone().addScaledVector(d, 1.15); atom(v, 'H', q); bond(v, p, q, 1); });
      });
      v.group.position.copy(mid).negate(); v.size(Math.max(3.4, far + 1.8));
    }

    /* 1: explore */
    var family = 1;
    function explore() {
      var n = +$('#length').value, h = 2 * n + 4 - 2 * family;
      chain(views.explore, n, family);
      text('lengthOut', n); text('name', roots[n] + endings[family]); text('formula', 'C' + sub(n) + 'H' + sub(h));
      text('general', ['CₙH₂ₙ₊₂', 'CₙH₂ₙ', 'CₙH₂ₙ₋₂'][family - 1]); text('type', family === 1 ? 'Saturated' : 'Unsaturated');
      text('note', family === 1 ? 'Every C–C bond is single, so each carbon holds as many hydrogens as it can.' :
        'The ' + (family === 2 ? 'double' : 'triple') + ' bond uses extra carbon bonds, leaving room for fewer hydrogens.');
      pressed('family', String(family));
    }
    $('#length').oninput = explore;
    $$('[data-family]').forEach(function (b) { b.onclick = function () { family = +b.dataset.family; explore(); }; });

    /* 2: classify */
    var questions = [[2, 2], [3, 1], [4, 3], [2, 1], [5, 2], [4, 1], [3, 3], [6, 1]], q = 0, right = 0, tried = 0, done;
    function ask() { done = false; chain(views.classify, questions[q][0], questions[q][1]); text('feedback', 'Which is it?'); }
    function answer(saturated) {
      if (done) return;
      var n = questions[q][0], order = questions[q][1], ok = saturated === (order === 1);
      done = true; tried++; if (ok) right++;
      text('feedback', (ok ? '✓ Correct. ' : '✗ Not quite. ') + 'This is ' + (roots[n] + endings[order]).toLowerCase() + ', which is ' + (order === 1 ? 'saturated.' : 'unsaturated.'));
      text('score', 'Score ' + right + ' of ' + tried);
    }
    $('#sat').onclick = function () { answer(true); };
    $('#unsat').onclick = function () { answer(false); };
    $('#nextQ').onclick = function () { q = (q + 1) % questions.length; ask(); };

    /* 3: addition */
    var start = 2, order, extra;
    function show(fly, message, colour) {
      pairMol(views.react, order, extra, fly); views.react.size(3.6);
      var br = extra.filter(function (e) { return e === 'Br'; }).length, h = 8 - 2 * order - br;
      text('product', 'C₂' + (h ? 'H' + sub(h) : '') + (br ? 'Br' + sub(br) : ''));
      text('result', message); text('colour', colour); spawn();
    }
    function reset() { order = start; extra = []; pressed('start', String(start)); show(false, 'Choose what to add.', 'Not added'); }
    function add(el) {
      if (order === 1) {
        var none = start === 1;
        return show(false, none ? 'No addition reaction: ethane is saturated.' : 'No more can be added: the product is now saturated.',
          el === 'Br' ? 'Stays orange-brown' : $('#colour').textContent);
      }
      order--; extra.push(el, el);
      show(true, el === 'H' ? 'Hydrogen adds across the carbon–carbon bond.' : 'Bromine adds across the carbon–carbon bond.',
        el === 'Br' ? 'Decolourises' : $('#colour').textContent);
    }
    $('#h2').onclick = function () { add('H'); };
    $('#br2').onclick = function () { add('Br'); };
    $('#again').onclick = reset;
    $$('[data-start]').forEach(function (b) { b.onclick = function () { start = +b.dataset.start; reset(); }; });

    /* tap a C–C bond to count its pairs */
    ['explore', 'classify'].forEach(function (id) {
      var v = views[id];
      v.onTap = function (o) {
        if (!o.userData.order) return;
        v.group.children.forEach(function (m) { if (m.userData.order) m.material = m.position.distanceTo(o.position) < 0.8 ? M.pick : M.bond; });
      };
    });

    /* drag a reagent onto the molecule */
    function spawn() {
      ['H', 'Br'].forEach(function (el, i) {
        var g = new T.Group(), r = el === 'H' ? 0.32 : 0.45;
        [-1, 1].forEach(function (s) { var m = new T.Mesh(sphere, M[el]); m.scale.setScalar(r); m.position.x = s * r * 0.85; g.add(m); });
        var t = label(el + '₂'); t.position.y = 0.75; g.add(t);
        g.position.set(i ? 1.7 : -1.7, 2.6, 0); g.userData.reagent = el; views.react.group.add(g);
      });
    }
    (function () {
      var v = views.react, el = v.box.querySelector('canvas'), ray = new T.Raycaster(), plane = new T.Plane(), held = null, home;
      function aim(e) { var b = el.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, v.cam); }
      v.box.addEventListener('pointerdown', function (e) {
        if (e.target !== el || held) return;
        aim(e);
        var hit = ray.intersectObjects(v.group.children.filter(function (o) { return o.userData.reagent; }), true)[0];
        if (!hit) return;
        held = hit.object.parent; home = held.position.clone(); v.ctl.enabled = false;
        plane.setFromNormalAndCoplanarPoint(v.cam.getWorldDirection(V(0, 0, 0)), home);
        el.setPointerCapture(e.pointerId);
      }, true);
      el.addEventListener('pointermove', function (e) { if (held) { aim(e); var p = ray.ray.intersectPlane(plane, V(0, 0, 0)); if (p) held.position.copy(p); } });
      function drop(e) {
        if (!held) return;
        var b = el.getBoundingClientRect(), a = held.position.clone().project(v.cam), c = V(0, 0, 0).project(v.cam);
        var near = e.type === 'pointerup' && Math.hypot((a.x - c.x) * b.width / 2, (a.y - c.y) * b.height / 2) < 90;
        var type = held.userData.reagent; if (!near) held.position.copy(home);
        held = null; v.ctl.enabled = true; if (near) add(type);
      }
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    })();

    /* flame test */
    views.burn = new View('burn');
    var fuel = 1, lit = false, flames = [];
    var puff = function (c, o) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); };
    var blue = puff(0x2f7bff, 0.45), yellow = puff(0xffa31a, 0.55), soot = puff(0x222222, 0.6);
    function burnScene() {
      var v = views.burn, dirty = lit && (fuel > 1 || $('#lowAir').checked);
      pairMol(v, fuel, []); v.size(4.2); flames = [];
      if (lit) for (var i = 0; i < (dirty ? 100 : 70); i++) {
        var smoke = dirty && i >= 70, m = mesh(v, dot, smoke ? soot : dirty ? yellow : blue, V(0, 0, 0));
        flames.push({ m: m, smoke: smoke, t: Math.random(), a: Math.random() * 6.28, r: Math.random() });
      }
      text('flameNote', !lit ? 'Choose a fuel and light it.' : !dirty ? 'Clean blue flame: the saturated fuel burns completely in enough air.' :
        fuel > 1 ? 'Yellow flame with black soot: this unsaturated compound does not burn completely in ordinary air.' :
        'Yellow, sooty flame: with too little air, even a saturated fuel burns incompletely.');
      pressed('fuel', String(fuel)); $('#ignite').textContent = lit ? 'Put out the flame' : 'Light the flame';
    }
    views.burn.tick = function (dt) {
      flames.forEach(function (f) {
        f.t = (f.t + dt * (f.smoke ? 0.35 : 0.9)) % 1;
        var w = f.smoke ? 0.4 + f.t : (1 - f.t) * f.r * 0.8;
        f.m.position.set(Math.cos(f.a) * w, (f.smoke ? 2.6 : 1) + f.t * 2.2, Math.sin(f.a) * w);
        f.m.scale.setScalar(f.smoke ? 0.8 + f.t : 3.2 * (1 - f.t) + 0.3);
      });
    };
    $$('[data-fuel]').forEach(function (b) { b.onclick = function () { fuel = +b.dataset.fuel; burnScene(); }; });
    $('#ignite').onclick = function () { lit = !lit; burnScene(); };
    $('#lowAir').onchange = burnScene;

    explore(); ask(); reset(); burnScene();
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      views[active].frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
