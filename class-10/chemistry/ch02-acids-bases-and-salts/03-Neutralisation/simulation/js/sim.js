/* Neutralisation lab. */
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
  css.textContent += '.v-tags,.v-tags svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden}.v-tags path{stroke:#002147;stroke-width:1.2;fill:#ffc20e}.tag3d{position:absolute;left:0;top:0;z-index:1;white-space:nowrap;padding:4px 9px;border-radius:7px;background:#002147;color:#fff;font:700 12px/1.35 system-ui;box-shadow:0 2px 8px #0021473a}@media(max-width:520px){.tag3d{font-size:10px;padding:3px 6px}}';
  document.head.appendChild(css);

  var T, scene, cam, renderer, orbit, group, anim, geo, M, floor, grid, info, goal = null, tags = [], layer, wires, showLabels = true, touched = false, texts = {};
  var halfW = 7, halfH = 4.5, elev = .2, page = 'mix', p = 0, target = 0, playing = false, use = 'antacid', extra = 0;
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an object';
  var NOTES = {
    micro: ['NaOH solution holds Na⁺ and OH⁻ ions.', 'HCl solution brings H⁺ and Cl⁻ ions.', 'H⁺ and OH⁻ move together.', 'They join to form water molecules.', 'Water is formed. Na⁺ and Cl⁻ remain: a salt solution.'],
    antacid: ['Too much hydrochloric acid in the stomach causes pain.', 'An antacid, a mild base, is taken.', 'Magnesium hydroxide meets the extra acid.', 'The acid is being neutralised.', 'Salt and water form, and the pain eases.'],
    soil: ['The soil is too acidic and the plants are weak.', 'The farmer adds lime (a base).', 'Lime mixes into the soil.', 'The extra acid is neutralised.', 'The plants grow better.'],
    sting: ['An ant sting injects methanoic acid into the skin.', 'Baking soda paste is applied.', 'The mild base spreads over the sting.', 'The acid is neutralised.', 'The burning feeling reduces.'] };
  function solution() { // 10 mL of 0.1 M NaOH plus v mL of 0.1 M HCl
    var v = Math.round(p * 40) / 2, base = 10 + extra, c = (base - v) * .1 / (base + v);
    return { v: v, base: base, ph: c > 0 ? 14 + Math.log10(c) : c < 0 ? -Math.log10(-c) : 7 };
  }
  function note() {
    var t;
    if (page === 'mix') {
      var q = solution(), v = q.v;
      t = v === 0 ? 'NaOH with phenolphthalein is pink.' : v < q.base ? 'H⁺ is using up OH⁻. Base is still left, so it stays pink.' : v === q.base ? 'Neutralised: the pink colour has just disappeared.' : 'Extra acid: still colourless. Phenolphthalein cannot show this change, but the pH can.';
      $('#vol').value = v; $('#volOut').textContent = v + ' mL'; $('#ph').textContent = q.ph.toFixed(1); $('#nature').textContent = v < q.base ? 'Basic' : v === q.base ? 'Neutral' : 'Acidic';
    } else if (page === 'quiz-tab') return;
    else t = NOTES[page === 'life' ? use : page][p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4];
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
  function call(text, at, to) {
    var el = document.createElement('span'); el.className = 'tag3d'; el.textContent = text; layer.appendChild(el);
    var line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); wires.appendChild(line);
    var t = { el: el, line: line, at: at, to: to, on: true }; tags.push(t);
    return { show: function (v) { t.on = v; } };
  }
  function placeTags() {
    if (!layer) return;
    var W = layer.clientWidth, H = layer.clientHeight, used = [];
    function px(v) { var q = v.clone().project(cam); return [(q.x + 1) * W / 2, (1 - q.y) * H / 2]; }
    tags.forEach(function (t) {
      var vis = showLabels && t.on; t.el.style.display = vis ? '' : 'none'; t.line.style.display = vis && t.to ? '' : 'none'; if (!vis) return;
      var a = px(t.at), w = t.el.offsetWidth, h = t.el.offsetHeight;
      var x = LAB.clamp(a[0] - w / 2, 6, W - w - 6), y = LAB.clamp(a[1] - h / 2, 92, H - h - 92);
      for (var n = 0; n < 8; n++) used.forEach(function (u) { if (x < u[0] + u[2] + 4 && x + w + 4 > u[0] && y < u[1] + u[3] + 4 && y + h + 4 > u[1]) y = u[1] + u[3] + 5; });
      used.push([x, y, w, h]); t.el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      if (t.to) { var b = px(t.to); t.line.setAttribute('d', 'M' + (x + w / 2) + ' ' + (y + h / 2) + 'L' + b[0] + ' ' + b[1] + 'm-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0'); }
    });
  }
  // ── geometry helpers ──
  function std(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .45, metalness: .05 }, o)); }
  function put(geom, mat, pos, what, parent) { var m = new T.Mesh(geom, mat); if (pos) m.position.copy(pos); m.castShadow = !mat.transparent; if (what) m.userData.info = what; (parent || group).add(m); return m; }
  function glass() {
    return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 n;varying vec3 v;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-abs(dot(N,V)),2.2);float s=pow(abs(dot(N,normalize(vec3(-.55,.35,.75)))),60.);gl_FragColor=vec4(mix(vec3(.45,.62,.78),vec3(.16,.32,.5),f)+s,.07+f*.6+s*.7);}' });
  }
  function lathe(pts, mat, pos, what, parent) { var m = put(new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), 64), mat, pos, what, parent); m.renderOrder = mat.transparent ? 2 : 0; return m; }
  function sweep(pts, radius, mat, parent, what, ridges) {
    var curve = new T.CatmullRomCurve3(pts), N = 60, S = 48, fr = curve.computeFrenetFrames(N, false), pos = [], idx = [];
    for (var i = 0; i <= N; i++) {
      var u = i / N, c = curve.getPointAt(u), r = radius(u);
      for (var j = 0; j <= S; j++) {
        var a = j / S * Math.PI * 2, k = r * (1 + (ridges || 0) * Math.sin(a * 11 + Math.sin(u * 9) * 2));
        var q = c.clone().addScaledVector(fr.normals[i], Math.cos(a) * k).addScaledVector(fr.binormals[i], Math.sin(a) * k); pos.push(q.x, q.y, q.z);
        if (i < N && j < S) { var p0 = i * (S + 1) + j, p1 = p0 + S + 1; idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1); }
      }
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return put(g, mat, null, what, parent);
  }
  function oval(mat, x, y, z, sx, sy, sz, parent, what) { var m = put(geo.ball, mat, V(x, y, z), what, parent); m.scale.set(sx, sy, sz); return m; }
  function bumpy(w, h, d, fn) { var g = new T.BoxGeometry(w, h, d, 60, 4, 30), p = g.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) > h / 2 - .01) p.setY(i, h / 2 + fn(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g; }
  function rnd(i) { var x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); }
  var skin, H2O = [['O', 0, 0], ['H', -.36, -.26], ['H', .36, -.26]];
  function liquid(color, op) { var m = M.water.clone(); m.color.set(color); m.opacity = op; return m; }
  function cyl(r1, r2, h, mat, pos, what) { var x = mesh(new T.CylinderGeometry(r1, r2, h, 40, 1, mat.transparent), mat, pos, 1, 1, 1, what); if (mat.transparent) x.material.side = T.DoubleSide; return x; }
  var SC = {
    mix: function () {
      halfW = 5.2; halfH = 6; elev = .2;
      var iron = std(0x39424f, { metalness: .7, roughness: .35 }), steel = std(0xc6cfda, { metalness: .85, roughness: .25 }), white = std(0xffffff, { roughness: .2 });
      put(new T.BoxGeometry(3.4, .28, 2.4), iron, V(-2.6, -4.3), 'Stand base'); rod(V(-3.5, -4.2), V(-3.5, 4.3), .11, steel);
      [3.3, 1.5].forEach(function (y) { rod(V(-3.5, y), V(-.45, y), .07, steel); put(new T.BoxGeometry(.4, .4, .4), iron, V(-3.5, y)); var c = put(new T.TorusGeometry(.4, .07, 12, 32), iron, V(0, y), 'Clamp'); c.rotation.x = Math.PI / 2; });
      put(new T.BoxGeometry(4.4, .12, 3), white, V(.2, -4.34), 'White tile: makes the colour change easy to see');
      lathe([[.09, .42], [.16, .75], [.34, 1], [.34, 4.6], [.42, 4.68]], glass(), V(0, 0), 'Burette');
      var acid = put(new T.CylinderGeometry(.29, .29, 1, 40), std(0x58b7ff, { transparent: true, opacity: .55, depthWrite: false }), V(0, 2), 'Dilute HCl');
      for (var i = 0; i <= 20; i++) { var g = put(new T.TorusGeometry(.345, i % 5 ? .006 : .014, 6, 40, i % 5 ? 1.2 : 2.6), iron, V(0, 1.2 + i * .16)); g.rotation.set(Math.PI / 2, 0, i % 5 ? 1 : .3); }
      var tap = std(0x1f74d6, { roughness: .3 }); put(new T.CylinderGeometry(.17, .17, .5, 24), tap, V(0, .28), 'Stopcock').rotation.z = Math.PI / 2;
      var handle = put(new T.BoxGeometry(.14, .62, .14), tap, V(.34, .28), 'Stopcock handle');
      lathe([[.035, -.55], [.085, .1]], glass(), V(0, 0), 'Nozzle');
      lathe([[0, -4.26], [1.72, -4.26], [1.86, -4.2], [1.9, -4.05], [1.82, -3.8], [.62, -1.75], [.52, -1.55], [.52, -.95], [.62, -.85]], glass(), V(0, 0), 'Conical flask');
      var sol = std(0xff2f92, { transparent: true, opacity: .72, depthWrite: false, roughness: .15 });
      var liq = lathe([[0, -4.2], [1.68, -4.2], [1.8, -4.08], [1.74, -3.84], [1.2, -2.95], [0, -2.95]], sol, V(0, 0), 'NaOH solution with phenolphthalein');
      var drop = lathe([[0, -.13], [.09, -.09], [.11, -.02], [.06, .09], [0, .2]], std(0x58b7ff, { roughness: .1 }), V(0, -.7), 'Drop of acid');
      var rings = [0, 1].map(function () { var r = put(new T.TorusGeometry(1, .025, 8, 64), white, V(0, -2.93)); r.rotation.x = Math.PI / 2; return r; });
      call('Burette with dilute HCl', V(2.8, 3.4), V(.34, 2.8)); call('Stopcock', V(2.4, .4), V(.45, .28)); call('Clamp stand', V(-3.2, -1.2), V(-3.5, -.4)); call('Conical flask', V(2.8, -1.6), V(.55, -1.4)); call('White tile', V(2.8, -5), V(1.8, -4.34));
      var pink = call('Pink: basic', V(3.1, -3), V(1.3, -3.4)), clear = call('Colourless: neutral', V(3.1, -3), V(1.3, -3.4)), ac = call('Colourless: acidic', V(3.1, -3), V(1.3, -3.4));
      return function (t, time) {
        var q = solution(), v = q.v, flowing = playing && t < 1, k = (time * 1.4) % 1;
        var h = 3.3 * (1 - .8 * t); acid.scale.y = h; acid.position.y = 1.05 + h / 2;
        handle.rotation.x = flowing ? Math.PI / 2 : 0; drop.visible = flowing && k < .7; drop.position.y = -.65 - k * k * 4.6;
        rings.forEach(function (r, i) { var w = (k + i * .25) % 1; r.visible = flowing; r.scale.setScalar(.1 + w * 1.05); });
        var fade = 1 - seg(q.ph, 8.2, 11);
        sol.color.set(0xff2f92).lerp(new T.Color(0x8fcaff), fade); sol.opacity = .72 - .42 * fade; liq.rotation.y = time;
        pink.show(v < q.base); clear.show(v === q.base); ac.show(v > q.base);
      };
    },
    micro: function () {
      halfW = 6.4; halfH = 3.8; elev = .15;
      function ion(m, tag, v) { return ball(m, v, .48, tag + ' ion', tag); }
      var sets = [-1, 0, 1].map(function (n) {
        var y = n * 1.7;
        return { y: y, h: ion(M.H, 'H⁺', V(-3.2, y)), oh: ion(M.O, 'OH⁻', V(3.2, y)), w: mol(H2O, V(0, y)) };
      });
      var sp = [[M.ion, 'Cl⁻', -5.2, 1], [M.ion, 'Cl⁻', -5.2, -1.4], [M.paint, 'Na⁺', 5.2, 1.4], [M.paint, 'Na⁺', 5.2, -1], [M.ion, 'Cl⁻', -5.2, -.2], [M.paint, 'Na⁺', 5.2, .2]].map(function (d) { return { m: ion(d[0], d[1], V(d[2], d[3])), x: d[2], y: d[3] }; });
      call('From the acid', V(-4.2, 3.3)); call('From the base', V(4.2, 3.3)); var w = call('Water, H₂O', V(0, -3.3), V(0, -2));
      return function (t, time) {
        var k = seg(t, .25, .75);
        sets.forEach(function (q, i) {
          var j = Math.sin(time * 2 + i * 2) * .15 * (1 - k);
          q.h.position.set(-3.2 + 2.8 * k, q.y + j, 0); q.oh.position.set(3.2 - 2.8 * k, q.y - j, 0);
          q.h.visible = q.oh.visible = k < 1; q.w.visible = k === 1; q.w.scale.setScalar(1.3); q.w.rotation.z = Math.sin(time + i) * .25;
        });
        sp.forEach(function (q, i) { q.m.position.set(q.x + Math.sin(time + i * 2) * .25, q.y + Math.cos(time * 1.2 + i) * .25, 0); });
        w.show(k === 1);
      };
    },
    life: function () {
      halfW = 5.6; halfH = 3.8; elev = use === 'antacid' ? .06 : .5;
      var acid = [], base = [], plants = [], sore = null, bump = null, added, i;
      if (use === 'antacid') {
        var path_ = [V(-.9, 2.6), V(-.8, 1.6), V(.5, 1.2), V(1.1, 0), V(.7, -1.3), V(-.6, -1.8), V(-1.9, -1.35), V(-2.6, -1.5), V(-3, -2.4), V(-2.6, -3.2)];
        var width = function (u) { var k = [.3, .36, 1.35, 1.75, 1.6, 1.25, .62, .36, .4, .36], x = u * 9, n = Math.min(8, Math.floor(x)), f = x - n; return k[n] + (k[n + 1] - k[n]) * f * f * (3 - 2 * f); };
        var cut = [new T.Plane(new T.Vector3(0, 0, -1), 0)];
        var inner = std(0xd9707a, { side: T.DoubleSide, roughness: .4, clippingPlanes: cut, clipShadows: true }), outer = std(0xf0a0a0, { transparent: true, opacity: .18, depthWrite: false, roughness: .25, side: T.DoubleSide, clippingPlanes: cut });
        var rim = std(0xf6d2c8, { roughness: .6 });
        sweep(path_, function (u) { return width(u) * .96; }, inner, null, 'Inner lining with folds', .09); sweep(path_, function (u) { return width(u) * 1.07; }, outer, null, null).renderOrder = 3;
        skin = inner;
        call('Food pipe (oesophagus)', V(-3.4, 2.7), V(-1.1, 2.4)); call('Stomach lining', V(3.8, 1), V(2.1, .3)); call('Small intestine', V(-4, -.2), V(-2.8, -2)); added = call('Antacid: Mg(OH)₂', V(1.6, 3.2), V(-.8, 1.8));
      } else if (use === 'soil') {
        var soil = put(bumpy(10, 1.6, 5, function (x, z) { return Math.sin(x * 2.3 + z) * .07 + Math.cos(z * 3.1 - x) * .06 + rnd(x * 7 + z * 13) * .07; }), std(0x6b4228, { roughness: 1 }), V(0, -2.3), 'Soil');
        for (i = 0; i < 90; i++) oval(std(i % 3 ? 0x8a6446 : 0x9b9285, { roughness: 1 }), rnd(i) * 9.6 - 4.8, -1.48, rnd(i + 7) * 4.6 - 2.3, .05 + rnd(i + 3) * .09, .05, .08);
        var leaf = new T.Shape(); leaf.moveTo(0, 0); leaf.bezierCurveTo(.25, .5, .9, .45, 1.3, 0); leaf.bezierCurveTo(.9, -.45, .25, -.5, 0, 0);
        var lg = new T.ShapeGeometry(leaf, 24), lp = lg.attributes.position; for (i = 0; i < lp.count; i++) { var lx = lp.getX(i), ly = lp.getY(i); lp.setXYZ(i, lx, Math.abs(ly) * .35 + Math.sin(lx * 2.2) * .18, ly); } lg.computeVertexNormals();
        var green = std(0xb7a63b, { side: T.DoubleSide, roughness: .6 }), stem = std(0x4f8a35);
        for (i = 0; i < 5; i++) {
          var g = new T.Group(); g.position.set(-4 + i * 2, -1.5, i % 2 ? -.7 : .5); group.add(g); plants.push(g);
          sweep([V(0, 0), V(.08, .6), V(-.04, 1.2), V(.05, 1.85)], function (u) { return .09 * (1 - u * .7); }, stem, g);
          for (var j = 0; j < 6; j++) { var l = put(lg, green, V(0, .4 + j * .28), 'Leaf', g); l.rotation.y = j * 2.4 + i; l.rotation.z = .25; l.scale.setScalar(.9 - j * .07); }
        }
        skin = green; added = call('Lime (a base) added', V(2.6, 3), V(1, 2)); call('Acidic soil', V(-3.6, -3.6), V(-3, -2.4)); call('Crop plants', V(-3.4, 1.6), V(-4, .2));
      } else {
        var flesh = std(0xd89b76, { roughness: .75 });
        put(bumpy(10, 1, 5, function (x, z) { return Math.exp(-((x - 1) * (x - 1) + z * z) * 1.6) * .5 + rnd(x * 31 + z * 17) * .025; }), flesh, V(0, -2.1), 'Skin');
        sore = oval(std(0xe0453c, { transparent: true, opacity: .75 }), 1, -1.2, 0, .75, .2, .75, null, 'Swollen sting');
        for (i = 0; i < 26; i++) { var hx = rnd(i) * 9 - 4.5, hz = rnd(i + 40) * 4.4 - 2.2; rod(V(hx, -1.62, hz), V(hx + .12, -1.25, hz), .009, std(0x6b4a36)); }
        var body = std(0x6e2416, { roughness: .25, metalness: .25 }), dark = std(0x2a100b, { roughness: .3, metalness: .3 }), ant = new T.Group(); group.add(ant); bump = ant;
        oval(body, -1.25, .1, 0, .85, .55, .55, ant, 'Abdomen'); oval(body, -.3, 0, 0, .16, .2, .18, ant); oval(body, .15, .08, 0, .45, .28, .27, ant, 'Thorax'); oval(body, .82, .2, 0, .4, .36, .38, ant, 'Head');
        [-1, 1].forEach(function (d) {
          oval(dark, 1.02, .34, d * .3, .12, .12, .09, ant, 'Eye');
          sweep([V(1.1, .42, d * .14), V(1.45, .95, d * .4), V(2, .7, d * .7)], function () { return .032; }, dark, ant);
          sweep([V(1.15, .08, d * .16), V(1.45, -.04, d * .2), V(1.55, -.1, d * .04)], function (u) { return .07 * (1 - u * .8); }, dark, ant);
          [[.4, 1.25, 1.7], [.15, .1, .1], [-.05, -1.05, -1.6]].forEach(function (f) { sweep([V(f[0], -.05, d * .2), V(f[1] * .75, .42, d * .75), V(f[1], -.35, d * 1.05), V(f[2], -.75, d * 1.3)], function (u) { return .075 * (1 - u * .72); }, dark, ant); });
        });
        ant.position.set(-2.2, -.85, 0); ant.rotation.z = -.04;
        call('Ant', V(-4, .8), V(-3.3, -.6)); call('Sting injects methanoic acid', V(.6, 1.2), V(1, -1.2)); added = call('Baking soda paste', V(3.6, 2.4), V(1.4, .6));
      }
      var spread = use === 'antacid' ? [1.15, .75, -.6] : use === 'soil' ? [4.6, .15, -1.25] : [.8, .15, -1.05];
      for (i = 0; i < 24; i++) {
        var at = V(Math.sin(i * 2.4) * spread[0] * (.4 + i % 5 * .15), spread[2] + Math.cos(i * 1.7) * spread[1], (use === 'soil' ? 1.9 * Math.cos(i * 2.9) : use === 'antacid' ? -.7 * Math.abs(Math.cos(i * 2.9)) - .1 : .7 * Math.cos(i * 2.9)));
        acid.push({ m: ball(M.O, at, .2, 'Acid: H⁺', i % 6 ? null : 'H⁺'), at: at });
        base.push(ball(M.white, V(0, 0), .22, 'Base particle'));
      }
      var ok = call('Neutralised: salt + water', V(0, -3.9));
      return function (t, time) {
        acid.forEach(function (a, i) {
          var k = seg(t, .15 + i * .02, .4 + i * .02), from = use === 'antacid' ? V(-.9 + Math.sin(i) * .1, 2.6) : V(a.at.x * .6 + .8, 3.6);
          a.m.position.copy(a.at).add(V(0, Math.sin(time * 2 + i) * .08));
          var hit = seg(t, .4 + i * .02, .52 + i * .02);
          base[i].position.lerpVectors(from, a.m.position, k); base[i].visible = k > 0 && hit < 1;
          a.m.material = hit >= 1 ? M.ion : M.O; if (a.m.children[0]) a.m.children[0].visible = showLabels && hit < 1;
        });
        var done_ = seg(t, .45, 1); added.show(t > .08 && t < .6);
        if (use === 'antacid') skin.color.set(0xc93f4a).lerp(new T.Color(0xe59a9c), done_);
        else if (use === 'soil') { skin.color.set(0xb7a63b).lerp(new T.Color(0x2e9140), done_); plants.forEach(function (g, i) { g.scale.setScalar(.7 + .4 * done_); g.rotation.z = Math.sin(time * 1.3 + i) * .04 + (1 - done_) * .12; }); }
        else { sore.scale.set(.75 - .4 * done_, .2 - .14 * done_, .75 - .4 * done_); bump.position.x = -2.2 - 1.2 * seg(t, .1, .5); bump.position.y = -.85 + Math.abs(Math.sin(t * 60)) * .05 * (t < .5 ? 1 : 0); }
        ok.show(t > .9);
      };
    },
    'quiz-tab': function () {
      halfW = 5; halfH = 2.6; elev = .12;
      var w = mol(H2O, V(-2, 0)); w.scale.setScalar(2);
      var na = ball(M.paint, V(1.6, 0), .7, 'Na⁺ ion', 'Na⁺'), cl = ball(M.ion, V(3.1, 0), .9, 'Cl⁻ ion', 'Cl⁻');
      call('Water', V(-2, -2)); call('Salt', V(2.4, -2));
      return function (t, time) { w.rotation.y = Math.sin(time) * .7; na.position.y = cl.position.y = Math.sin(time * 1.5) * .15; };
    }
  };
  function build() {
    anim = null; tags = []; if (!group) return;
    layer.querySelectorAll('.tag3d').forEach(function (e) { e.remove(); }); wires.textContent = '';
    scene.remove(group); group = new T.Group(); scene.add(group);
    anim = SC[page]();
    if (renderer.domElement.clientWidth < 500) halfW *= 1.12;
    $('.v-top').textContent = { mix: 'Titration: HCl into NaOH', micro: 'Particle view (not to scale)', life: use === 'antacid' ? 'Stomach, cut open to show the inside' : 'Simplified model', 'quiz-tab': 'The products' }[page];
    $('.v-key').textContent = page === 'life' ? 'Red: acid · White: base · Green: neutralised' : '';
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

  function start(auto) {
    p = 0; extra = 0; playing = auto !== false; target = playing ? 1 : 0; build(); note();
    $$('[data-u]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.u === use)); });
  }
  $$('.tabs [data-page]').forEach(function (t) {
    t.addEventListener('click', function () {
      page = t.dataset.page;
      $$('.tabs [data-page]').forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
      $$('.lab').forEach(function (s) { s.hidden = s.id !== page; });
      if (renderer) $('#' + page + ' .visual').prepend(renderer.domElement, layer, $('.v-top'), $('.v-key'), $('.v-info'), $('.v-tools'));
      start();
    });
  });
  function setVol(v) { playing = false; p = target = LAB.clamp(v, 0, 20) / 20; note(); }
  $('#vol').addEventListener('input', function () { setVol(+this.value); });
  $('#back').onclick = function () { extra += 2; playing = false; target = p; note(); };
  var QZ = [['Acid + base gives', ['Salt and water', 'Salt and hydrogen'], 0], ['Phenolphthalein in NaOH is', ['Colourless', 'Pink'], 1], ['The ions that form water are', ['Na⁺ and Cl⁻', 'H⁺ and OH⁻'], 1], ['Which is used as an antacid?', ['Mg(OH)₂', 'HCl'], 0], ['KOH + HNO₃ gives the salt', ['K₂SO₄', 'KCl', 'KNO₃'], 2]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.u) { use = d.u; start(); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'reset') start(false);
    if (d.c === 'pause') { target = p; playing = false; }
    if (d.c === 'play') { if (p >= 1) start(); target = 1; playing = true; }
    if (d.c === 'step') { playing = false; target = Math.min(1, (Math.floor(p * 4 + .01) + 1) / 4); }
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
    v.insertAdjacentHTML('beforeend', '<div class="v-tags"><svg></svg></div><div class="v-top"></div><div class="v-key"></div>');
    var std = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .32, metalness: .08 }, o)); };
    var mk = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .35, metalness: .08 }, o)); };
    M = { H: mk(0xf4f7fb), C: mk(0x35404f), O: mk(0xd93a3a), N: mk(0x2f5fd0), Fe: mk(0x8d99a8, { metalness: .5 }), ion: mk(0x6fbf73), e: mk(0xffc20e, { emissive: 0x8a5a00 }), rust: mk(0xa9481c, { roughness: .95 }), zn: mk(0xc3ccd8, { metalness: .5 }), white: mk(0xf1efe6), paint: mk(0x1f74d6), bond: mk(0x93a3b8), anti: mk(0x2e9e5b), oil: mk(0xf2c233, { transparent: true, opacity: .55 }), water: mk(0x4aa8ff, { transparent: true, opacity: .22, depthWrite: false }), glass: mk(0xbfd8ee, { transparent: true, opacity: .2, depthWrite: false }) };
    geo = { ball: new T.SphereGeometry(1, 32, 22), rod: new T.CylinderGeometry(1, 1, 1, 24), box: new T.BoxGeometry(1, 1, 1) };
    renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    layer = $('.v-tags'); wires = layer.querySelector('svg');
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
      var slow = 1;
      if (p < target) p = Math.min(target, p + dt * slow / (calm ? 1 : page === 'mix' ? 26 : 12)); else playing = false;
      if (anim) anim(p, time);
      group.traverse(function (o) { if (o.isSprite) o.visible = showLabels && !o.userData.off; });
      note();
      if (goal) { var n = cam.position.length(); n += (goal - n) * Math.min(1, dt * 10); cam.position.setLength(n); if (Math.abs(n - goal) < .05) goal = null; }
      orbit.update(); renderer.render(scene, cam); placeTags();
    });
  }
})();
