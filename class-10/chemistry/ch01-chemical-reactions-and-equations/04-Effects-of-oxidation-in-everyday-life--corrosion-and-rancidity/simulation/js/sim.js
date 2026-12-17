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

  var T, scene, cam, renderer, orbit, group, anim, geo, M, floor, grid, info, goal = null, showLabels = true, touched = false, texts = {};
  var halfW = 6, halfH = 4, elev = .3, page = 'rust', p = 0, target = 0, playing = false, coat = 'none';
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an object';
  var NOTES = {
    rust: ['A water drop with dissolved oxygen rests on iron.', 'Iron atoms lose electrons (oxidation) and enter the water as Fe²⁺ ions.', 'Electrons travel through the metal to the edge of the drop.', 'Oxygen and water gain the electrons (reduction) and form OH⁻ ions.', 'Fe²⁺ and OH⁻ meet; more oxygen turns the product into flaky rust.'],
    tubes: ['Three identical clean nails. Press Play or move the days slider.', 'Day by day, watch which nail changes.', 'Tube A is rusting. B and C are unchanged.', 'Only the nail with both air and water has rusted.', 'Only the nail with both air and water has rusted.'],
    ran: ['A fat molecule has carbon chains, some with a C=C double bond.', 'Oxygen approaches the carbon next to the double bond.', 'Oxygen joins the chain, forming an unstable peroxide.', 'The chain breaks apart.', 'Small molecules such as aldehydes escape: the rancid smell.'],
    pro: ['Iron bar in moist air. Press Play.', 'Water and oxygen reach the surface.', '', '', ''] };
  function note() {
    var i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4, t = NOTES[page][i];
    if (page === 'ran' && i > 0 && $('#n2').checked) t = 'Nitrogen has replaced oxygen. N₂ is unreactive, so the fat is not oxidised.';
    else if (page === 'ran' && i > 1 && $('#anti').checked) t = 'The antioxidant reacts first and stops the chain reaction, so the fat lasts longer.';
    if (page === 'pro' && i > 1) t = coat === 'none' ? 'Bare iron rusts.' : coat === 'paint' ? ($('#scratch').checked ? 'Iron rusts where the paint is scratched.' : 'Paint keeps air and water away: no rust.') : ($('#scratch').checked ? 'Zinc is oxidised instead of the exposed iron (sacrificial protection).' : 'The zinc coat keeps air and water off the iron.');
    var el = $('#' + page + ' .note'); if (el && el.textContent !== t) el.textContent = t;
  }
  function label(t) {
    if (!texts[t]) {
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
      g.font = '800 54px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(t, 64, 68); g.fillStyle = '#002147'; g.fillText(t, 64, 68);
      texts[t] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false });
    }
    var sp = new T.Sprite(texts[t]); sp.scale.set(.8, .8, 1); return sp;
  }
  var V = function (x, y, z) { return new T.Vector3(x, y, z || 0); };
  function seg(t, a, b) { return LAB.clamp((t - a) / (b - a), 0, 1); }
  function mesh(g, m, pos, sx, sy, sz, info_) { var x = new T.Mesh(g, m); x.position.copy(pos); x.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); x.castShadow = !m.transparent; if (info_) x.userData.info = info_; group.add(x); return x; }
  function ball(m, pos, rad, info_, tag) {
    var x = mesh(geo.ball, m, pos, rad, rad, rad, info_);
    if (tag) { var l = label(tag); l.position.set(0, 0, 0); l.scale.set(.8 / rad, .8 / rad, 1); l.visible = showLabels; x.add(l); }
    return x;
  }
  function rod(a, b, rad, m) { var d = b.clone().sub(a), x = mesh(geo.rod, m || M.bond, a.clone().add(b).multiplyScalar(.5), rad, d.length(), rad); x.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return x; }
  function mol(list, pos) { // small rigid molecule as one group
    var g = new T.Group(); g.position.copy(pos); group.add(g);
    list.forEach(function (a) { var x = ball(M[a[0]], V(a[1], a[2]), a[0] === 'H' ? .2 : .34, a[0] + ' atom', a[0]); g.add(x); }); return g;
  }
  function path(o, t, pts) { var n = pts.length - 1, k = Math.min(n - 1, Math.floor(t * n)); o.position.lerpVectors(pts[k], pts[k + 1], t * n - k); }
  var O2 = [['O', -.3, 0], ['O', .3, 0]], N2 = [['N', -.3, 0], ['N', .3, 0]], H2O = [['O', 0, 0], ['H', -.36, -.26], ['H', .36, -.26]], OH = [['O', 0, 0], ['H', .38, .1]];
  var SC = {
    rust: function () {
      halfW = 5; halfH = 3; elev = .42;
      var an = [];
      for (var x = -4; x <= 4; x++) for (var y = 0; y < 3; y++) for (var z = -2; z <= 2; z++) {
        var b = ball(M.Fe, V(x * .86, -y * .86, z * .86), .43, 'Iron atom in the solid metal');
        if (y === 0 && z === 2 && (x === -1 || x === 0)) an.push(b);
      }
      mesh(new T.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.water, V(0, .4), 3.6, 2.5, 2.8).raycast = function () {};
      var ions = an.map(function (a) { var l = label('Fe²⁺'); l.visible = false; group.add(l); return { m: a, from: a.position.clone(), to: V(a.position.x, 1.5, 1.7), tag: l }; });
      var es = [0, 1, 2, 3].map(function (i) { return ball(M.e, V(0, 0), .17, 'Electron', 'e⁻'); });
      var o2 = mol(O2, V(4.5, 3, 1.8)), w = [mol(H2O, V(2.2, 1.3, 2)), mol(H2O, V(3.2, 1.2, 1.6))];
      var oh = [0, 1, 2, 3].map(function (i) { return mol(OH, V(2 + i % 2 * .8, .8 + (i > 1) * .6, 2)); });
      var o2b = mol(O2, V(-4.5, 3.2, 1.8)), flakes = [];
      for (var i = 0; i < 40; i++) flakes.push(ball(M.rust, V(Math.sin(i * 2.4) * (.4 + i % 7 * .24) - .4, .5 + (i % 3) * .14, 1.2 + Math.cos(i * 1.7) * 1), .16 + (i % 4) * .05, 'Rust: hydrated iron(III) oxide'));
      return function (t, time) {
        ions.forEach(function (q) { var k = seg(t, .03, .25); q.m.position.lerpVectors(q.from, q.to, k); q.m.material = k > 0 ? M.ion : M.Fe; q.m.scale.setScalar(.43 - .1 * k); q.tag.visible = showLabels && k > 0 && t < .9; q.tag.position.copy(q.m.position).z += .4; q.m.visible = t < .9; });
        es.forEach(function (e, i) { var k = seg(t, .25 + i * .02, .5 + i * .02), a = ions[i % 2].from; e.visible = k > 0 && t < .62; path(e, k, [a, V(a.x, -.45, 2.2), V(2.5, -.45, 2.2), V(2.4 + i * .2, .7, 2.2)]); });
        o2.position.lerpVectors(V(4.5, 3, 1.8), V(2.7, .9, 2), seg(t, .35, .55));
        o2.visible = w[0].visible = w[1].visible = t < .62;
        oh.forEach(function (g, i) { g.visible = t >= .62 && t < .9; g.position.lerpVectors(V(2 + i % 2 * .8, .8 + (i > 1) * .6, 2), V(ions[i < 2 ? 0 : 1].to.x + (i % 2 ? .6 : -.6), 1.5 + (i % 2) * .2, 1.8), seg(t, .72, .88)); });
        o2b.position.lerpVectors(V(-4.5, 3.2, 1.8), V(-.4, 1.6, 1.8), seg(t, .78, .9)); o2b.visible = t < .9;
        flakes.forEach(function (f, i) { var k = seg(t, .88 + i * .002, .91 + i * .002); f.visible = k > 0; f.scale.setScalar(k * (.16 + (i % 4) * .05)); });
      };
    },
    tubes: function () {
      halfW = 6; halfH = 3.6; elev = .18;
      var spots = [], nails = [];
      [-3.8, 0, 3.8].forEach(function (x, n) {
        var glass = new T.CylinderGeometry(1.2, 1.2, 5.4, 36, 1, true);
        var g = mesh(glass, M.glass, V(x, .2), 1); g.material.side = T.DoubleSide; g.raycast = function () {};
        ball(M.glass, V(x, -2.5), 1.2).raycast = function () {};
        if (n < 2) mesh(geo.rod, M.water, V(x, -1.3), 1.15, 2.4, 1.15, n ? 'Boiled water: dissolved air removed' : 'Water with dissolved air');
        if (n === 1) mesh(geo.rod, M.oil, V(x, .15), 1.16, .45, 1.16, 'Oil layer keeps air out');
        if (n === 2) for (var i = 0; i < 18; i++) ball(M.white, V(x + Math.sin(i * 2.4) * .8, -2.6 + (i % 3) * .28, Math.cos(i * 2.4) * .7), .24, 'Anhydrous calcium chloride absorbs moisture');
        if (n) mesh(geo.rod, M.C, V(x, 3.05), 1.25, .45, 1.25, 'Cork');
        var a = V(x - .5, -1.8), b = V(x + .4, .7 - (n === 1) * 1.1);
        rod(a, b, .14, M.Fe).userData.info = 'Iron nail'; var h = rod(b.clone().add(V(-.03, -.08)), b.clone().add(V(.03, .08)), .34, M.Fe); h.userData.info = 'Iron nail';
        if (!n) for (var j = 0; j < 45; j++) spots.push(ball(M.rust, a.clone().lerp(b, (j * .618) % 1).add(V(Math.sin(j * 2.4) * .13, 0, Math.cos(j * 2.4) * .14)), .1, 'Rust'));
        var l = label('ABC'[n]); l.position.set(x, 3.9, 0); l.scale.set(1.3, 1.3, 1); group.add(l);
      });
      return function (t) {
        spots.forEach(function (s, i) { var k = seg(t, i / 60, i / 60 + .25); s.visible = k > 0; s.scale.setScalar(.14 * k); });
        var d = Math.round(t * 7); $('#days').value = d; $('#daysOut').textContent = d;
      };
    },
    ran: function () {
      halfW = 7; halfH = 3.4; elev = .12;
      var halves = [new T.Group(), new T.Group()]; halves.forEach(function (h) { group.add(h); });
      var pos = []; for (var i = 0; i < 10; i++) pos.push(V((i - 4.5) * 1.05, i % 2 ? .35 : -.35));
      pos.forEach(function (c, i) {
        var h = halves[i < 4 ? 0 : 1], up = i % 2 ? 1 : -1;
        h.add(ball(M.C, c, .4, 'Carbon atom in the fat chain', 'C'));
        var count = i === 0 || i === 9 ? 3 : i === 4 || i === 5 ? 1 : 2;
        for (var k = 0; k < count; k++) { var q = c.clone().add(V(count === 3 && k === 2 ? (i ? .8 : -.8) : 0, up * .75, count === 1 ? 0 : k === 0 ? .6 : k === 1 ? -.6 : 0)); h.add(rod(c, q, .07)); h.add(ball(M.H, q, .23, 'Hydrogen atom', 'H')); }
        if (i < 9 && i !== 3) { h.add(rod(c, pos[i + 1], .09)); if (i === 4) h.add(rod(c.clone().add(V(0, .3)), pos[5].clone().add(V(0, .3)), .09)); }
      });
      var link = rod(pos[3], pos[4], .09), blocked = $('#n2').checked;
      var gas = [0, 1, 2, 3, 4].map(function (i) { return mol(blocked ? N2 : O2, V(-5 + i * 2.5, 2.6, (i % 2) - .5)); });
      var anti = $('#anti').checked ? ball(M.anti, V(-5, -2.4), .6, 'Antioxidant molecule', 'AO') : null;
      return function (t, time) {
        var stop = blocked || anti, br = stop ? 0 : seg(t, .55, .9);
        gas.forEach(function (g, i) { g.position.set(-5 + i * 2.5 + Math.sin(time + i) * .3, 2.6 + Math.cos(time * 1.3 + i) * .25, (i % 2) - .5); });
        if (!blocked) gas[1].position.lerp(anti ? V(-2, -1.9) : pos[3].clone().add(V(0, 1.2)).add(halves[0].position), seg(t, .05, anti ? .3 : .5));
        if (anti) anti.position.lerpVectors(V(-5, -2.4), V(-2.6, -2), seg(t, .1, .4));
        halves[0].position.set(-br * 1.3, br * .5, 0); halves[1].position.set(br * 1.3, -br * .5, 0); link.visible = br === 0;
      };
    },
    pro: function () {
      halfW = 5; halfH = 3; elev = .5;
      var scr = $('#scratch').checked;
      mesh(geo.box, M.Fe, V(0, -.8), 8, 1.2, 3, 'Iron bar');
      if (coat !== 'none') {
        var cm = coat === 'paint' ? M.paint : M.zn, ci = coat === 'paint' ? 'Paint layer' : 'Zinc layer';
        if (scr) [-2.2, 2.2].forEach(function (x) { mesh(geo.box, cm, V(x, -.08), 3.6, .24, 3.02, ci); }); else mesh(geo.box, cm, V(0, -.08), 8.02, .24, 3.02, ci);
      }
      var drops = [], spots = [];
      for (var i = 0; i < 8; i++) drops.push(mol(i % 2 ? O2 : H2O, V(0, 0)));
      var rusts = coat === 'none' || (coat === 'paint' && scr), white = coat === 'zinc' && scr;
      if (rusts || white) for (var j = 0; j < 50; j++) spots.push(ball(white ? M.white : M.rust, V(white ? (j % 2 ? 1 : -1) * (.5 + (j % 5) * .1) : Math.sin(j * 2.4) * (coat === 'none' ? 3.6 : .35), coat === 'none' ? -.2 : white ? .06 : -.18, Math.cos(j * 1.3) * 1.3), .2, white ? 'Corroded zinc' : 'Rust'));
      return function (t, time) {
        drops.forEach(function (d, i) { var k = (time * .25 + i / 8) % 1; d.position.set((i - 3.5) * (scr ? .25 + k * .1 : 1), 3 - k * 2.6, (i % 3 - 1) * .8); d.visible = t > 0; });
        spots.forEach(function (s, i) { var k = seg(t, .2 + i / 80, .35 + i / 80); s.visible = k > 0; s.scale.setScalar(k * (.14 + (i % 4) * .04)); });
      };
    }
  };
  var TOP = { rust: 'Water drop on iron', tubes: 'A: air + water · B: boiled water + oil · C: dry air', ran: 'Fat chain', pro: 'Iron in moist air' };
  function build() {
    anim = null; if (!group) return;
    scene.remove(group); group = new T.Group(); scene.add(group);
    anim = SC[page]();
    $('.v-top').textContent = TOP[page]; $('.v-key').textContent = page === 'rust' ? 'Grey: Fe · Green: Fe²⁺ · Gold: electrons · Brown: rust' : '';
    floor.position.y = -halfH - .4; grid.position.y = -halfH - .41; touched = false; info.textContent = INTRO; fit();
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
    cam.position.set(.04, elev, 1).setLength(Math.max(halfH / t, halfW / (t * cam.aspect)) + 1.5); orbit.target.set(0, 0, 0); goal = null; touched = false; orbit.update();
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

  function start() {
    p = target = 0; playing = false; build(); note();
    $$('[data-coat]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.coat === coat)); });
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
  ['n2', 'anti', 'cold', 'scratch'].forEach(function (id) { $('#' + id).addEventListener('change', function () { if (id !== 'cold') start(); }); });
  $('#days').addEventListener('input', function () { p = target = this.value / 7; });
  var QZ = [['Rusting of iron needs', ['Only water', 'Only oxygen', 'Both oxygen and water'], 2], ['Chips packets are flushed with', ['Nitrogen', 'Oxygen'], 0], ['Galvanising coats iron with', ['Copper', 'Zinc', 'Tin'], 1], ['Rancidity is caused mainly by', ['Reduction', 'Oxidation'], 1], ['The black coat on silver is', ['Ag₂O', 'Ag₂S'], 1]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.coat) { coat = d.coat; start(); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'reset') start();
    if (d.c === 'pause') { target = p; playing = false; }
    if (d.c === 'play') { if (p >= 1) start(); target = 1; playing = true; }
    if (d.c === 'step') { target = Math.min(1, (Math.floor(p * 4 + .01) + 1) / 4); }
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
    v.insertAdjacentHTML('beforeend', '<div class="v-top"></div><div class="v-key"></div>');
    var std = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .32, metalness: .08 }, o)); };
    var mk = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .35, metalness: .08 }, o)); };
    M = { H: mk(0xf4f7fb), C: mk(0x35404f), O: mk(0xd93a3a), N: mk(0x2f5fd0), Fe: mk(0x8d99a8, { metalness: .5 }), ion: mk(0x6fbf73), e: mk(0xffc20e, { emissive: 0x8a5a00 }), rust: mk(0xa9481c, { roughness: .95 }), zn: mk(0xc3ccd8, { metalness: .5 }), white: mk(0xf1efe6), paint: mk(0x1f74d6), bond: mk(0x93a3b8), anti: mk(0x2e9e5b), oil: mk(0xf2c233, { transparent: true, opacity: .55 }), water: mk(0x4aa8ff, { transparent: true, opacity: .22, depthWrite: false }), glass: mk(0xbfd8ee, { transparent: true, opacity: .2, depthWrite: false }) };
    geo = { ball: new T.SphereGeometry(1, 32, 22), rod: new T.CylinderGeometry(1, 1, 1, 24), box: new T.BoxGeometry(1, 1, 1) };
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
      var dt = Math.min((ts - last) / 1000, .05); last = ts; time += dt * (calm ? .2 : 1);
      var slow = page === 'ran' && $('#cold').checked ? .3 : 1;
      if (p < target) p = Math.min(target, p + dt * slow / (calm ? 1 : 12)); else playing = false;
      if (anim) anim(p, time);
      note();
      if (goal) { var n = cam.position.length(); n += (goal - n) * Math.min(1, dt * 10); cam.position.setLength(n); if (Math.abs(n - goal) < .05) goal = null; }
      orbit.update(); renderer.render(scene, cam);
    });
  }
})();
