/* Equation writing and balancing lab. */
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

  var MASS = { H: 1, C: 12, N: 14, O: 16 }, NAME = { H: 'Hydrogen', C: 'Carbon', N: 'Nitrogen', O: 'Oxygen' };
  var COL = { H: '#e8eef5', C: '#3b4452', N: '#2f5fd0', O: '#d93a3a' }, RAD = { H: .3, C: .5, N: .48, O: .46 };
  function ring(n, len, angle) { // n hydrogens around the y axis, with H–X–H = angle
    var t = angle * Math.PI / 180, s = n === 2 ? Math.sin(t / 2) : 2 * Math.sin(t / 2) / Math.sqrt(3), out = [];
    for (var i = 0; i < n; i++) { var a = i * 2 * Math.PI / n; out.push(['H', len * s * Math.cos(a), -len * Math.sqrt(1 - s * s), len * s * Math.sin(a)]); }
    return out;
  }
  function pair(e, d, order) { return { a: [[e, -d / 2, 0, 0], [e, d / 2, 0, 0]], b: [[0, 1, order]] }; }
  // bond lengths in units of 100 pm
  var MOL = { 'H₂': pair('H', .74, 1), 'O₂': pair('O', 1.21, 2), 'N₂': pair('N', 1.10, 3), 'C': { a: [['C', 0, 0, 0]], b: [] },
    'H₂O': { a: [['O', 0, .25, 0]].concat(ring(2, .96, 104.5).map(function (p) { p[2] += .25; return p; })), b: [[0, 1, 1], [0, 2, 1]] },
    'NH₃': { a: [['N', 0, .2, 0]].concat(ring(3, 1.01, 107).map(function (p) { p[2] += .2; return p; })), b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
    'CO₂': { a: [['C', 0, 0, 0], ['O', -1.16, 0, 0], ['O', 1.16, 0, 0]], b: [[0, 1, 2], [0, 2, 2]] } };
  var RX = [
    { words: 'Hydrogen + Oxygen → Water', f: ['H₂', 'O₂', 'H₂O'], n: 2, ans: [2, 1, 2], steps: [
      [[1, 1, 1], 'Step 1: count atoms. Oxygen is 2 on the left but 1 on the right, so the equation is unbalanced.'],
      [[1, 1, 2], 'Step 2: put 2 before H₂O to give 2 oxygen atoms on the right. This also makes 4 hydrogen atoms there.'],
      [[2, 1, 2], 'Step 3: put 2 before H₂ to supply 4 hydrogen atoms on the left.']] },
    { words: 'Nitrogen + Hydrogen → Ammonia', f: ['N₂', 'H₂', 'NH₃'], n: 2, ans: [1, 3, 2], steps: [
      [[1, 1, 1], 'Step 1: count atoms. N is 2 and 1; H is 2 and 3. Both are unequal.'],
      [[1, 1, 2], 'Step 2: put 2 before NH₃ to balance nitrogen. The right side now has 6 H.'],
      [[1, 3, 2], 'Step 3: put 3 before H₂ to supply 6 H on the left.']] },
    { words: 'Carbon + Oxygen → Carbon dioxide', f: ['C', 'O₂', 'CO₂'], n: 2, ans: [1, 1, 1], steps: [
      [[1, 1, 1], 'Step 1: count atoms. C is 1 and 1; O is 2 and 2. It is already balanced, so no coefficient needs to change.']] }];
  RX.forEach(function (r) { r.steps.push([r.ans, 'Final balanced equation. The bonds break and the same atoms rearrange into products. No atom is added or lost.']); });

  var r = 0, co = [1, 1, 1], page = 'learn', step = 0, playing = false, wait = 0, p = 0, target = 0, form = 0;
  function atomsOf(f) { var o = {}; MOL[f].a.forEach(function (a) { o[a[0]] = (o[a[0]] || 0) + 1; }); return o; }
  function side(from, to) { var o = {}; for (var i = from; i < to; i++) { var m = atomsOf(RX[r].f[i]); for (var e in m) o[e] = (o[e] || 0) + m[e] * co[i]; } return o; }
  function balanced() { var a = side(0, 2), b = side(2, 3); return Object.keys(a).every(function (e) { return a[e] === b[e]; }); }
  function eq(c) { var f = RX[r].f.map(function (x, i) { return (c && c[i] > 1 ? c[i] : '') + x; }); return f[0] + ' + ' + f[1] + ' → ' + f[2]; }

  function counts() {
    var a = side(0, 2), b = side(2, 3), ma = 0, mb = 0;
    var rows = Object.keys(a).map(function (e) {
      ma += a[e] * MASS[e]; mb += b[e] * MASS[e]; var ok = a[e] === b[e], max = Math.max(a[e], b[e]);
      return '<tr><th>' + NAME[e] + '</th><td>' + a[e] + '<i style="width:' + a[e] / max * 100 + '%"></i></td><td>' + b[e] + '<i style="width:' + b[e] / max * 100 + '%"></i></td><td class="' + (ok ? 'ok">✓ Balanced' : 'no">✗ Unbalanced') + '</td></tr>';
    }).join('');
    $$('.counts').forEach(function (c) { c.innerHTML = '<table><tr><th>Element</th><th>Reactants</th><th>Products</th><th>Status</th></tr>' + rows + '</table><p><b>Relative mass:</b> ' + ma + ' u → ' + mb + ' u ' + (ma === mb ? '(conserved)' : '(unequal: the equation is missing or inventing atoms on paper)') + '</p>'; });
  }

  var T, scene, cam, renderer, orbit, group, atoms = [], bonds = [], pairs = [], halfW = 6, halfH = 4;
  var M, geo, floor, grid, info, goal = null, showLabels = true, touched = false, texts = {}, K = 1.4;
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an atom or bond';
  function label(t) {
    if (!texts[t]) {
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
      g.font = '800 72px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(t, 64, 68); g.fillStyle = '#002147'; g.fillText(t, 64, 68);
      texts[t] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false });
    }
    var sp = new T.Sprite(texts[t]); sp.scale.set(.6, .6, 1); return sp;
  }
  function build() {
    p = 0; target = 0; atoms = []; bonds = []; pairs = [];
    if (!group) return;
    scene.remove(group); group = new T.Group(); scene.add(group);
    var max = Math.max(co[0] + co[1], co[2]), rows = Math.min(4, max), gapY = 2.5;
    function place(list, sx) {
      var out = [], cols = Math.ceil(list.length / 4);
      list.forEach(function (f, k) {
        var c = Math.floor(k / 4), inCol = Math.min(4, list.length - c * 4);
        var x = sx + (c - (cols - 1) / 2) * 4, y = ((inCol - 1) / 2 - k % 4) * gapY;
        out.push(MOL[f].a.map(function (a) { return { e: a[0], v: new T.Vector3(x + a[1] * K, y + a[2] * K, a[3] * K) }; }));
      });
      return out;
    }
    var left = [], right = []; RX[r].f.forEach(function (f, i) { for (var n = 0; n < co[i]; n++) (i < 2 ? left : right).push(f); });
    var L = place(left, -5.4), R = place(right, 5.4), ok = balanced(), pool = {};
    function add(geom, mat, v) { var m = new T.Mesh(geom, mat); m.position.copy(v); m.castShadow = true; group.add(m); return m; }
    function ball(e, v) {
      var m = add(geo.ball, M[e], v); m.scale.setScalar(RAD[e] * 1.12); m.userData.info = NAME[e] + ' atom (' + e + '), relative atomic mass ' + MASS[e] + ' u';
      var t = label(e); t.position.copy(v); group.add(t); m.userData.tag = t; return m;
    }
    function link(list, mols, isRight) {
      mols.forEach(function (m, k) { MOL[list[k]].b.forEach(function (b) {
        var u = m[b[0]].v, v = m[b[1]].v, d = v.clone().sub(u), axis = d.clone().normalize();
        var side = new T.Vector3(0, 1, 0).addScaledVector(axis, -axis.y).normalize(), other = axis.clone().cross(side);
        for (var j = 0; j < b[2]; j++) {
          var at = u.clone().add(v).multiplyScalar(.5).addScaledVector(side, (j - (b[2] - 1) / 2) * .34);
          var c = add(geo.rod, M.bond, at); c.scale.set(.085, d.length(), .085); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
          c.userData.right = isRight; c.userData.info = ['Single', 'Double', 'Triple'][b[2] - 1] + ' covalent bond: ' + b[2] + ' shared electron pair' + (b[2] > 1 ? 's' : ''); bonds.push(c);
          var e1 = add(geo.dot, M.e1, at), e2 = add(geo.dot, M.e2, at); e1.userData.right = e2.userData.right = isRight; bonds.push(e1, e2);
          pairs.push({ a: e1, b: e2, at: at, u: side, v: other, phase: pairs.length });
        }
      }); });
    }
    R.forEach(function (m) { m.forEach(function (a) { (pool[a.e] = pool[a.e] || []).push(a.v); }); });
    L.forEach(function (m) { m.forEach(function (a) { atoms.push({ m: ball(a.e, a.v), from: a.v, to: ok ? pool[a.e].shift() : null }); }); });
    // products stay visible as a comparison until the rearrangement starts
    R.forEach(function (m) { m.forEach(function (a) { var g = ball(a.e, a.v); g.userData.right = true; g.userData.tag.userData.right = true; bonds.push(g, g.userData.tag); }); });
    link(left, L, false); link(right, R, true);
    var arrow = new T.ArrowHelper(new T.Vector3(1, 0, 0), new T.Vector3(-1, 0, 0), 2, 0xdc143c, .65, .55); group.add(arrow);
    halfW = 5.4 + Math.ceil(max / 4) * 2 + .2; halfH = rows * gapY / 2 + 1.4;
    floor.position.y = -halfH - .2; grid.position.y = -halfH - .21; touched = false; info.textContent = INTRO;
    fit();
  }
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

  function update() {
    var ok = balanced(), least = String(co) === String(RX[r].ans);
    $$('.pick button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.r === r)); });
    $('#balEq').textContent = $('#stepEq').textContent = eq(co);
    $('#eqText').textContent = form === 0 ? RX[r].words : form === 1 ? eq() : eq(RX[r].ans);
    $('#formNote').textContent = ['Word equation: substances are named.', 'Skeletal equation: each name becomes its correct formula.' + (r === 2 ? ' This one is already balanced.' : ' Atoms are not yet balanced.'), 'Balanced equation: coefficients make the atom counts equal.'][form];
    $('#coefs').innerHTML = RX[r].f.map(function (f, i) { return '<div class="coef"><span>' + (i < 2 ? 'Reactant ' : 'Product ') + f + '</span><button class="btn" data-i="' + i + '" data-d="-1" aria-label="Decrease ' + f + '">−</button><b>' + co[i] + '</b><button class="btn" data-i="' + i + '" data-d="1" aria-label="Increase ' + f + '">+</button></div>'; }).join('');
    $('#fb').textContent = !ok ? 'Not balanced yet. Compare the atom counts.' : least ? '✓ Balanced, with the smallest whole numbers.' : 'Atoms are equal. Now reduce to the smallest whole numbers.';
    $('#rxNote').textContent = ok ? 'Press Play to move the reactant atoms into the product molecules.' : 'The reaction can play once the atoms are balanced.';
    counts();
  }
  function setStep(n) { var s = RX[r].steps; step = n; co = s[n][0].slice(); $('#stepNote').textContent = s[n][1]; update(); build(); wait = 0; }
  function start(id) { // reset whatever the current page shows
    playing = false; subText(''); form = 0;
    if (id === 'steps') setStep(0); else { co = id === 'learn' ? RX[r].ans.slice() : [1, 1, 1]; update(); build(); }
  }
  function subText(t) { $('#subNote').textContent = t; }

  $$('.tabs [data-page]').forEach(function (t) {
    t.addEventListener('click', function () {
      page = t.dataset.page;
      $$('.tabs [data-page]').forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
      $$('.lab').forEach(function (s) { s.hidden = s.id !== page; });
      if (renderer) $('#' + page + ' .visual').prepend(renderer.domElement, $('.v-top'), $('.v-key'), $('.v-info'), $('.v-tools'));
      start(page);
    });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.r) { r = +d.r; start(page); }
    if (d.d) { co[+d.i] = LAB.clamp(co[+d.i] + +d.d, 1, 8); playing = false; update(); build(); }
    if (d.c === 'reset') start(page);
    if (d.c === 'pause') playing = false;
    if (d.c === 'play') { playing = true; if (page === 'balance') { if (p >= 1) p = 0; target = balanced() ? 1 : 0; } }
    if (d.c === 'step') {
      playing = false;
      if (page === 'steps' && step < RX[r].steps.length - 1) setStep(step + 1);
      else if (balanced()) { target = 1; p = Math.min(1, p + .25); }
    }
  });
  $('#conv').onclick = function () { form = (form + 1) % 3; co = form === 2 ? RX[r].ans.slice() : [1, 1, 1]; update(); build(); };
  $('#sub').onclick = function () { subText('A subscript is part of the substance’s identity. H₂O is water, but H₂O₂ is hydrogen peroxide. Changing it would describe a different reaction. A coefficient only changes how many molecules take part.'); };

  // ── practice and quiz ──
  var EX = [['Mg + O₂ → MgO', [2, 1, 2]], ['Na + Cl₂ → NaCl', [2, 1, 2]], ['Al + O₂ → Al₂O₃', [4, 3, 2]]];
  $('#ex').innerHTML = EX.map(function (x, i) { var t = x[0].split(/ (\+|→) /); return '<div class="q">' + t.map(function (s) { return s === '+' || s === '→' ? ' ' + s + ' ' : '<input type="number" min="1" aria-label="Coefficient of ' + s + '">' + s; }).join('') + ' <button class="btn" data-x="' + i + '">Check</button><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  $$('[data-x]').forEach(function (b) { b.onclick = function () {
    var v = $$('#ex .q')[+b.dataset.x].querySelectorAll('input'), a = EX[+b.dataset.x][1], k = v[0].value / a[0];
    var same = a.every(function (n, i) { return +v[i].value === n * k; });
    b.nextElementSibling.textContent = same && k === 1 ? '✓ Correct.' : same && k > 1 && k % 1 === 0 ? 'Balanced, but divide to the smallest whole numbers.' : 'Count each element on both sides again. Enter all three numbers.';
  }; });
  var QZ = [['Where are reactants written?', ['Left of the arrow', 'Right of the arrow'], 0], ['How many O atoms are in 3CO₂?', ['3', '5', '6'], 2], ['What may you change to balance?', ['Subscripts', 'Coefficients'], 1], ['4 g of H₂ reacts completely with 32 g of O₂. Mass of water formed?', ['18 g', '36 g', '34 g'], 1], ['Which is a skeletal equation that is not balanced?', ['N₂ + 3H₂ → 2NH₃', 'Nitrogen + Hydrogen → Ammonia', 'N₂ + H₂ → NH₃'], 2]];
  var done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-a="' + j + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  $$('[data-q]').forEach(function (b) { b.onclick = function () { var i = b.dataset.q, q = QZ[i], ok = +b.dataset.a === q[2]; if (!(i in done)) done[i] = ok; b.closest('.q').querySelector('.feedback').textContent = ok ? '✓ Correct.' : 'Not quite. Try another option.'; score(); }; });
  score(); start('learn');

  // ── 3D ──
  function load(file, next) { var s = document.createElement('script'); s.src = base + 'vendor/' + file; s.onload = next; s.onerror = fail; document.head.appendChild(s); }
  function fail() { $$('.visual').forEach(function (v) { v.innerHTML = '<p>The 3D view could not start. Check that js/vendor is present and WebGL is enabled.</p>'; }); }
  load('three.min.js', function () { load('OrbitControls.js', function () { try { init(); } catch (e) { console.error(e); fail(); } }); });
  function init() {
    T = window.THREE; renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    $$('.visual canvas').forEach(function (c) { c.remove(); });
    var v = $('#' + page + ' .visual');
    v.appendChild(renderer.domElement);
    v.insertAdjacentHTML('beforeend', '<div class="v-top"><span>Reactants</span><span>Products</span></div><div class="v-key">' + Object.keys(NAME).map(function (e) { return '<i style="background:' + COL[e] + '"></i>' + e + ' ' + NAME[e]; }).join('') + '<br>&nbsp;Gold and blue dots: shared electrons. Carbon is a solid, shown here as single atoms.</div>');
    var std = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .32, metalness: .08 }, o)); };
    M = { H: std(0xf4f7fb), C: std(0x35404f), N: std(0x2f5fd0), O: std(0xd93a3a), bond: std(0x93a3b8), e1: std(0xf5a300, { emissive: 0x6b4300 }), e2: std(0x1f74d6, { emissive: 0x0b3566 }) };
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
      if (playing && page === 'steps') {
        if (step === RX[r].steps.length - 1) target = 1;
        else if ((wait += dt) > 4) setStep(step + 1);
      }
      if (playing && p < target) p = Math.min(1, p + dt / (calm ? .01 : 3.5));
      var s = p * p * (3 - 2 * p);
      atoms.forEach(function (a, i) { a.m.visible = true; if (a.to) { a.m.position.lerpVectors(a.from, a.to, s); a.m.position.z += Math.sin(s * Math.PI) * ((i % 3) - 1) * 1.2; } });
      bonds.forEach(function (b) { b.visible = b.userData.right ? p === 0 || p === 1 : p === 0; });
      if (p === 1) atoms.forEach(function (a) { a.m.visible = false; });
      atoms.forEach(function (a) { a.m.userData.tag.position.copy(a.m.position); a.m.userData.tag.visible = showLabels && a.m.visible; });
      bonds.forEach(function (b) { if (b.isSprite) b.visible = b.visible && showLabels; });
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
