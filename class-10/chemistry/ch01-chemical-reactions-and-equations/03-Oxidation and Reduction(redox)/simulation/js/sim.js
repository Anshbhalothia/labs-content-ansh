/* Redox lab. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var base = document.currentScript.src.replace(/[^/]*$/, ''), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent = '.visual{position:relative;height:clamp(340px,66vh,620px);min-height:0;padding:0;overflow:hidden;position:sticky;top:8px;align-self:start}.visual canvas{position:absolute;inset:0;width:100%;height:100%;min-height:0;touch-action:none}' +
    '.v-top{position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;font-weight:800;color:#002147;pointer-events:none}.v-key{position:absolute;left:10px;bottom:8px;font-size:12px;font-weight:700;pointer-events:none}.v-key i{display:inline-block;width:11px;height:11px;border-radius:50%;margin:0 4px 0 10px;border:1px solid #64748b}' +
    '.counts table{width:100%;border-collapse:collapse;font-size:.86rem}.counts td,.counts th{padding:6px 3px;border-bottom:1px solid #dce4ee;text-align:left}.counts .ok{color:#117a4f}.counts .no{color:#dc143c}.counts i{display:block;height:6px;border-radius:3px;background:#14508f;transition:width .5s}.counts p{margin-top:8px}' +
    '.molecule-list{margin-bottom:10px}.coef{display:flex;align-items:center;gap:8px;margin-top:6px}.coef span{flex:1;font-weight:700}.coef button{width:40px;height:40px;margin:0}.q{margin:0 0 14px}.q input{width:52px;min-height:36px;margin:0 3px;text-align:center}.q .btn{margin:4px 6px 0 0}@media(max-width:780px){.visual{position:relative;top:0;height:clamp(300px,52vh,460px)}}';
  css.textContent += '.v-tools{position:absolute;right:10px;bottom:10px;display:flex;gap:6px}.v-tools button{min-width:42px;height:42px;padding:0 10px;border:1px solid #c7d2e0;border-radius:11px;background:#fffffff0;color:#002147;font-weight:800;cursor:pointer}.v-tools button[aria-pressed=true]{background:#002147;color:#fff}' +
    '.v-info{position:absolute;left:10px;top:10px;width:max-content;max-width:calc(100% - 20px);padding:7px 12px;border-radius:10px;background:#002147e8;color:#fff;font-size:12.5px;pointer-events:none}.v-top{top:62px;left:16px;right:16px}.v-key{bottom:60px;line-height:1.8;color:#002147}.visual canvas{cursor:grab}.visual canvas:active{cursor:grabbing}' +
    '.coef{padding:6px 10px;border:1px solid #e4ebf3;background:#f7f9fc;border-radius:11px}.coef .btn{padding:0;font-size:1.2rem}.coef b{min-width:1.5em;text-align:center;font-size:1.15rem;color:#dc143c}.q{padding:12px;border:1px solid #e4ebf3;background:#f7f9fc;border-radius:11px}.q .molecule-list{margin:8px 0 0}@media(max-width:520px){.v-key{font-size:11px}.v-tools button{min-width:38px;height:38px;padding:0 8px}}';
  document.head.appendChild(css);

  var NAME = { H: 'Hydrogen', C: 'Carbon', O: 'Oxygen', Mg: 'Magnesium', Cu: 'Copper', Zn: 'Zinc' };
  var MASS = { H: 1, C: 12, O: 16, Mg: 24, Cu: 63.5, Zn: 65 };
  var COL = { H: '#e8eef5', C: '#3b4452', O: '#d93a3a', Mg: '#3f9e6a', Cu: '#c8743c', Zn: '#8793a8' };
  var RAD = { H: .32, C: .5, O: .48, Mg: .66, Cu: .62, Zn: .62 };
  function one(e) { return { a: [[e, 0, 0, 0]], b: [] }; }
  function two(a, b, d, o) { return { a: [[a, -d / 2, 0, 0], [b, d / 2, 0, 0]], b: [[0, 1, o]] }; }
  // bond order 0 = ionic attraction
  var MOL = { Cu: one('Cu'), Zn: one('Zn'), Mg: one('Mg'), C: one('C'), 'O₂': two('O', 'O', 1.21, 2), 'H₂': two('H', 'H', .74, 1), CO: two('C', 'O', 1.13, 3),
    CuO: two('Cu', 'O', 1.9, 0), ZnO: two('Zn', 'O', 1.9, 0), MgO: two('Mg', 'O', 2.1, 0), 'H₂O': { a: [['O', 0, .25, 0], ['H', .76, -.34, 0], ['H', -.76, -.34, 0]], b: [[0, 1, 1], [0, 2, 1]] } };
  // e: [electron donor, electron acceptor, electrons per donor atom]
  var RX = [
    { l: [[2, 'Cu'], [1, 'O₂']], rt: [[2, 'CuO']], e: ['Cu', 'O', 2], ox: 'Cu', red: 'O₂', why: 'Copper gains oxygen and is oxidised to black copper(II) oxide. Oxygen gains electrons and is reduced.' },
    { l: [[1, 'CuO'], [1, 'H₂']], rt: [[1, 'Cu'], [1, 'H₂O']], e: ['H', 'Cu', 1], ox: 'H₂', red: 'CuO', why: 'Hydrogen gains oxygen and is oxidised to water. Copper oxide loses oxygen and is reduced to copper. This needs heat.' },
    { l: [[1, 'ZnO'], [1, 'C']], rt: [[1, 'Zn'], [1, 'CO']], e: ['C', 'Zn', 2], ox: 'C', red: 'ZnO', why: 'Carbon gains oxygen and is oxidised. Zinc oxide loses oxygen and is reduced to zinc. This needs strong heat.' },
    { l: [[2, 'Mg'], [1, 'O₂']], rt: [[2, 'MgO']], e: ['Mg', 'O', 2], ox: 'Mg', red: 'O₂', why: 'Magnesium burns, gaining oxygen: it is oxidised. Each Mg gives 2 electrons to an O atom, so oxygen is reduced.' }];
  var r = 0, page = 'learn', stage = 0, playing = false, stepping = false, wait = 0, p = 0, target = 0;
  var T, scene, cam, renderer, orbit, group, atoms = [], bonds = [], pairs = [], electrons = [], halfW = 6, halfH = 4;
  var M, geo, floor, grid, info, goal = null, showLabels = true, touched = false, texts = {}, K = 1.4;
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an atom or bond';
  function text(list) { return list.map(function (x) { return (x[0] > 1 ? x[0] : '') + x[1]; }).join(' + '); }
  function label(t) {
    if (!texts[t]) {
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
      g.font = '800 72px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(t, 64, 68); g.fillStyle = '#002147'; g.fillText(t, 64, 68);
      texts[t] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false });
    }
    var sp = new T.Sprite(texts[t]); sp.scale.set(.6, .6, 1); return sp;
  }
  function build() {
    atoms = []; bonds = []; pairs = []; electrons = [];
    if (!group) return;
    scene.remove(group); group = new T.Group(); scene.add(group);
    function add(g, m, v) { var x = new T.Mesh(g, m); x.position.copy(v); x.castShadow = true; group.add(x); return x; }
    function side(list, sx, right) {
      var all = []; list.forEach(function (x) { for (var i = 0; i < x[0]; i++) all.push(x[1]); });
      var out = [];
      all.forEach(function (f, k) {
        var y = ((all.length - 1) / 2 - k) * 2.6, mol = MOL[f];
        var ms = mol.a.map(function (a) {
          var v = new T.Vector3(sx + a[1] * K, y + a[2] * K, a[3] * K), m = add(geo.ball, M[a[0]], v), t = label(a[0]);
          m.scale.setScalar(RAD[a[0]]); m.userData = { tag: t, right: right, info: NAME[a[0]] + ' (' + a[0] + ') in ' + f }; t.userData.right = right; t.position.copy(v); group.add(t);
          out.push({ e: a[0], m: m, v: v }); if (right) bonds.push(m, t); return m;
        });
        mol.b.forEach(function (b) {
          var u = ms[b[0]].position, v = ms[b[1]].position, d = v.clone().sub(u), axis = d.clone().normalize(), up = new T.Vector3(0, 1, 0);
          var n = Math.max(1, b[2]), sd = up.clone().addScaledVector(axis, -axis.y).normalize();
          for (var j = 0; j < n; j++) {
            var at = u.clone().add(v).multiplyScalar(.5).addScaledVector(sd, (j - (n - 1) / 2) * .34), c = add(geo.rod, M.bond, at);
            c.scale.set(b[2] ? .085 : .04, d.length(), b[2] ? .085 : .04); c.quaternion.setFromUnitVectors(up, axis);
            c.userData = { right: right, info: b[2] ? 'Covalent bond' : 'Ionic attraction between oppositely charged ions' }; bonds.push(c);
          }
        });
      });
      return out;
    }
    var R = side(RX[r].rt, 4.4, true), L = side(RX[r].l, -4.4, false), pool = {};
    R.forEach(function (a) { (pool[a.e] = pool[a.e] || []).push(a.v); });
    L.forEach(function (a) { atoms.push({ m: a.m, e: a.e, from: a.v, to: pool[a.e].shift() }); });
    var e = RX[r].e, don = atoms.filter(function (a) { return a.e === e[0]; }), acc = atoms.filter(function (a) { return a.e === e[1]; });
    var total = don.length * e[2], per = total / acc.length;
    for (var i = 0; i < total; i++) electrons.push({ m: add(eGeo(), M.e1, new T.Vector3()), from: don[Math.floor(i / e[2])].m, to: acc[Math.floor(i / per)].m });
    group.add(new T.ArrowHelper(new T.Vector3(1, 0, 0), new T.Vector3(-1, 0, 0), 2, 0xdc143c, .65, .55));
    halfW = 7.2; halfH = Math.max(atoms.length > 3 ? 4 : 2.8, 2.8);
    floor.position.y = -halfH - .2; grid.position.y = -halfH - .21; touched = false; info.textContent = INTRO; fit();
  }
  var eg; function eGeo() { return eg || (eg = new T.SphereGeometry(.2, 18, 14)); }
  function fit() {
    if (!cam) return;
    var el = renderer.domElement.parentNode, w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    var t = Math.tan(cam.fov * Math.PI / 360);
    if (!touched) reset();
  }
  function reset() {
    var t = Math.tan(cam.fov * Math.PI / 360);
    cam.position.set(.04, .16, 1).setLength(Math.max(halfH / t, halfW / (t * cam.aspect)) + 1.5); orbit.target.set(0, 0, 0); goal = null; touched = false; orbit.update();
  }
  function zoom(f) { touched = true; goal = LAB.clamp((goal || cam.position.length()) * f, 6, 80); }
  function tools(v) {
    var bar = document.createElement('div'); bar.className = 'v-tools';
    [['+', 'Zoom in', function () { zoom(.8); }], ['−', 'Zoom out', function () { zoom(1.25); }], ['Reset', 'Reset view', reset],
      ['Spin', 'Auto-rotate', function () { return (orbit.autoRotate = !orbit.autoRotate); }, false],
      ['Labels', 'Atom labels', function () { return (showLabels = !showLabels); }, true]].forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = d[0]; b.setAttribute('aria-label', d[1]);
      if (d[3] !== undefined) b.setAttribute('aria-pressed', String(d[3]));
      b.onclick = function () { var on = d[2](); if (d[3] !== undefined) b.setAttribute('aria-pressed', String(on)); };
      bar.appendChild(b);
    });
    v.appendChild(bar);
  }

  function go(n) {
    var x = RX[r], e = x.e; stage = n; wait = 0; target = [0, .35, .7, 1][n];
    var t = ['Reactants: ' + text(x.l) + '. Press Play or Step.', x.why,
      'Electron bookkeeping: each ' + NAME[e[0]] + ' atom loses ' + e[2] + ' electron(s), and ' + NAME[e[1]] + ' gains them.' + (r === 1 || r === 2 ? ' Where bonds are covalent, this is a model of electron shift.' : ''),
      'Oxidised: ' + x.ox + ' (reducing agent). Reduced: ' + x.red + ' (oxidising agent).'][n];
    $$('.note').forEach(function (q) { q.textContent = t; });
  }
  function start() {
    var x = RX[r]; playing = stepping = false; p = 0; go(0); build();
    $$('.pick button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.r === r)); });
    $$('.eqn').forEach(function (q) { q.textContent = text(x.l) + ' → ' + text(x.rt); });
    var n = x.e[2];
    $('.counts').innerHTML = '<table><tr><th>Element</th><th>Electrons</th><th>Change</th></tr><tr><th>' + NAME[x.e[0]] + '</th><td>loses ' + n + ' per atom</td><td class="no">Oxidised</td></tr><tr><th>' + NAME[x.e[1]] + '</th><td>gains ' + (r === 1 ? 2 : 2) + ' per atom</td><td class="ok">Reduced</td></tr></table>';
    var names = x.l.map(function (s) { return s[1]; });
    $('#ask').innerHTML = ['is oxidised', 'is reduced', 'is the oxidising agent', 'is the reducing agent'].map(function (q, i) {
      var ans = i === 0 || i === 3 ? x.ox : x.red;
      return '<div class="q"><b>Which reactant ' + q + '?</b><div class="molecule-list">' + names.map(function (m) { return '<button data-ok="' + (m === ans ? 1 : 0) + '">' + m + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>';
    }).join('');
  }
  $$('.tabs [data-page]').forEach(function (t) {
    t.addEventListener('click', function () {
      page = t.dataset.page;
      $$('.tabs [data-page]').forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
      $$('.lab').forEach(function (s) { s.hidden = s.id !== page; });
      if (renderer) $('#' + page + ' .visual').prepend(renderer.domElement, $('.v-top'), $('.v-key'), $('.v-info'), $('.v-tools'));
      start();
    });
  });
  var QZ = [['Gain of oxygen is called', ['Oxidation', 'Reduction'], 0], ['Loss of electrons is', ['Reduction', 'Oxidation'], 1], ['In CuO + H₂ → Cu + H₂O, the oxidising agent is', ['H₂', 'CuO', 'Cu'], 1], ['In MnO₂ + 4HCl → MnCl₂ + 2H₂O + Cl₂, what is oxidised?', ['MnO₂', 'HCl'], 1], ['Can oxidation occur without reduction?', ['Yes', 'No'], 1]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.r) { r = +d.r; start(); }
    if (d.ok) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (d.q && !(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'reset') start();
    if (d.c === 'pause') { playing = stepping = false; }
    if (d.c === 'play') { if (p >= 1) start(); playing = true; }
    if (d.c === 'step' && stage < 3) { playing = false; stepping = true; go(stage + 1); }
  });
  score(); start();
  // ── 3D ──
  function load(file, next) { var s = document.createElement('script'); s.src = base + 'vendor/' + file; s.onload = next; s.onerror = fail; document.head.appendChild(s); }
  function fail() { $$('.visual').forEach(function (v) { v.innerHTML = '<p>The 3D view could not start. Check that js/vendor is present and WebGL is enabled.</p>'; }); }
  load('three.min.js', function () { load('OrbitControls.js', function () { try { init(); } catch (e) { console.error(e); fail(); } }); });
  function init() {
    T = window.THREE; renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    $$('.visual canvas').forEach(function (c) { c.remove(); });
    var v = $('#' + page + ' .visual');
    v.appendChild(renderer.domElement);
    v.insertAdjacentHTML('beforeend', '<div class="v-top"><span>Reactants</span><span>Products</span></div><div class="v-key">' + Object.keys(NAME).map(function (e) { return '<i style="background:' + COL[e] + '"></i>' + e + ' ' + NAME[e]; }).join('') + '<br>&nbsp;Large gold dots: electrons transferred. Solids are shown as single units of a larger structure.</div>');
    var std = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .32, metalness: .08 }, o)); };
    M = { H: std(0xf4f7fb), Cu: std(0xc8743c, { metalness: .45 }), Zn: std(0x8793a8, { metalness: .45 }), Mg: std(0x3f9e6a), C: std(0x35404f), N: std(0x2f5fd0), O: std(0xd93a3a), bond: std(0x93a3b8), e1: std(0xf5a300, { emissive: 0x6b4300 }), e2: std(0x1f74d6, { emissive: 0x0b3566 }) };
    geo = { ball: new T.SphereGeometry(1, 40, 28), dot: new T.SphereGeometry(.1, 14, 10), rod: new T.CylinderGeometry(1, 1, 1, 18) };
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(38, 1, .1, 300); group = new T.Group(); scene.add(group);
    scene.add(new T.HemisphereLight(0xffffff, 0x8092aa, .75));
    var sun = new T.DirectionalLight(0xffffff, .75); sun.position.set(6, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 60 }); scene.add(sun);
    floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .14 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    grid = new T.GridHelper(28, 20, 0xc3cfdf, 0xdbe3ee); scene.add(grid);
    orbit = new T.OrbitControls(cam, renderer.domElement); orbit.enableDamping = true; orbit.dampingFactor = .08; orbit.enablePan = false; orbit.enableZoom = true; orbit.autoRotateSpeed = .8;
    orbit.minDistance = 6; orbit.maxDistance = 80; orbit.addEventListener('start', function () { touched = true; goal = null; });
    info = document.createElement('div'); info.className = 'v-info'; v.appendChild(info); tools(v);
    var ray = new T.Raycaster(), down = null, el = renderer.domElement;
    el.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', function (e) {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      var b = el.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
      var hit = ray.intersectObjects(group.children).filter(function (h) { return h.object.visible && h.object.userData.info; })[0];
      info.textContent = hit ? hit.object.userData.info : INTRO;
    });
    if (window.ResizeObserver) { var ro = new ResizeObserver(fit); $$('.visual').forEach(function (x) { ro.observe(x); }); }
    build();
    var last = 0, time = 0;
    renderer.setAnimationLoop(function (ts) {
      var dt = Math.min((ts - last) / 1000, .05); last = ts;
      if (playing && p >= target) { if (stage < 3) { if ((wait += dt) > 1.6) go(stage + 1); } else playing = false; }
      if (p < target && (playing || stepping)) p = Math.min(target, p + dt / (calm ? .05 : 7));
      var s = p * p * (3 - 2 * p);
      atoms.forEach(function (a, i) { a.m.visible = true; if (a.to) { a.m.position.lerpVectors(a.from, a.to, s); a.m.position.z += Math.sin(s * Math.PI) * ((i % 3) - 1) * 1.2; } });
      bonds.forEach(function (b) { b.visible = b.userData.right ? p === 0 || p === 1 : p === 0; });
      if (p === 1) atoms.forEach(function (a) { a.m.visible = false; });
      atoms.forEach(function (a) { a.m.userData.tag.position.copy(a.m.position); a.m.userData.tag.visible = showLabels && a.m.visible; });
      bonds.forEach(function (b) { if (b.isSprite) b.visible = b.visible && showLabels; });
      var k = LAB.clamp((p - .15) / .7, 0, 1);
      electrons.forEach(function (q, i) { q.m.visible = p > 0 && p < 1; q.m.position.lerpVectors(q.from.position, q.to.position, k); q.m.position.z += .9 + (i % 2) * .5; q.m.position.y += Math.sin(k * Math.PI) * .8; });
      time += dt * (calm ? .2 : 1);
      pairs.forEach(function (q) {
        var a = time * 2.4 + q.phase;
        q.a.position.copy(q.at).addScaledVector(q.u, Math.cos(a) * .17).addScaledVector(q.v, Math.sin(a) * .17);
        q.b.position.copy(q.at).multiplyScalar(2).sub(q.a.position);
      });
      if (goal) { var n = cam.position.length(); n += (goal - n) * Math.min(1, dt * 10); cam.position.setLength(n); if (Math.abs(n - goal) < .05) goal = null; }
      orbit.update();
      renderer.render(scene, cam);
    });
  }
})();
