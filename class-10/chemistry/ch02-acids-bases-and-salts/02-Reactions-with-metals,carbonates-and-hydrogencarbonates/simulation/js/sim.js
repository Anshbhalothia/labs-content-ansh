/* Reactions of acids lab. */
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

  var T, scene, cam, renderer, orbit, group, anim, geo, M, floor, grid, info, goal = null, tags = [], showLabels = true, touched = false, texts = {};
  var halfW = 6, halfH = 4, elev = .3, page = 'metal', p = 0, target = 0, playing = false;
  var metal = 'Zn', acid = 'HCl', salt = 'c', kind = 'metal';
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an object';
  function notes() {
    if (page === 'metal') return metal === 'Cu' ? ['Copper pieces are placed in dilute acid.', 'Watch for bubbles.', 'No bubbles appear.', 'No hydrogen is formed.', 'No reaction: copper cannot displace hydrogen from this acid.'] :
      ['Metal pieces are placed in dilute acid. Press Play.', 'Bubbles of hydrogen form on the metal.' + (metal === 'Mg' ? ' Magnesium reacts faster than zinc.' : ''), 'The gas passes through the delivery tube.', 'Gas-filled bubbles rise from the soap solution.', 'A burning candle near a bubble gives a pop: the gas is hydrogen.'];
    if (page === 'carb') return ['Dilute HCl is added to the solid. Press Play.', 'Brisk effervescence: carbon dioxide is released.', 'The gas reaches the limewater.', 'Limewater turns milky: white CaCO₃ forms.', $('#excess').checked ? 'Excess CO₂ forms soluble Ca(HCO₃)₂, so the milkiness disappears.' : 'The milky limewater confirms CO₂.'];
    if (page === 'micro') return kind === 'metal' ? ['A zinc atom sits among H⁺ and Cl⁻ ions.', 'Two H⁺ ions approach the zinc.', 'Zinc gives two electrons and becomes Zn²⁺.', 'Each H⁺ gains an electron; the two H atoms join.', 'H₂ gas escapes. Zn²⁺ and Cl⁻ remain as zinc chloride.'] :
      ['The ' + (kind === 'c' ? 'carbonate ion CO₃²⁻ needs two H⁺.' : 'hydrogen carbonate ion HCO₃⁻ needs one H⁺.'), 'H⁺ from the acid approaches.', 'Carbonic acid, H₂CO₃, forms for a moment.', 'It splits apart.', 'Water and CO₂ are formed. Na⁺ and Cl⁻ stay dissolved.'];
    return ['', '', '', '', ''];
  }
  function note() {
    var i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4, t = notes()[i];
    var el = $('#' + page + ' .note'); if (el && el.textContent !== t) el.textContent = t;
  }
  function equation() {
    var hcl = acid === 'HCl';
    if (page === 'metal') return metal === 'Cu' ? 'Cu + dilute ' + (hcl ? 'HCl' : 'H₂SO₄') + ' → no reaction' : metal + (hcl ? ' + 2HCl → ' + metal + 'Cl₂ + H₂' : ' + H₂SO₄ → ' + metal + 'SO₄ + H₂');
    var k = page === 'carb' ? salt : kind;
    return k === 'metal' ? 'Zn + 2H⁺ → Zn²⁺ + H₂' : page === 'micro' ? (k === 'c' ? 'CO₃²⁻ + 2H⁺ → H₂O + CO₂' : 'HCO₃⁻ + H⁺ → H₂O + CO₂') : k === 'c' ? 'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂' : 'NaHCO₃ + HCl → NaCl + H₂O + CO₂';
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
  var H2 = [['H', -.2, 0], ['H', .2, 0]], CO2 = [['O', -.6, 0], ['C', 0, 0], ['O', .6, 0]], H2O = [['O', 0, 0], ['H', -.36, -.26], ['H', .36, -.26]];
  function tube(x, liquid, what) {
    var g = mesh(new T.CylinderGeometry(1.25, 1.25, 4.4, 40, 1, true), M.glass, V(x, -.2), 1); g.material.side = T.DoubleSide; g.raycast = function () {};
    mesh(new T.SphereGeometry(1.25, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.glass, V(x, -2.4), 1).raycast = function () {};
    return mesh(geo.rod, liquid, V(x, -1.45), 1.18, 1.9, 1.18, what);
  }
  function apparatus(soap, liquidB) {
    halfW = renderer && renderer.domElement.clientWidth < 500 ? 8.3 : 7.3; halfH = 4.5; elev = .2;
    tube(-3.2, M.water, 'Dilute acid');
    var b = tube(2.8, liquidB, soap ? 'Soap solution' : 'Limewater, Ca(OH)₂ solution');
    mesh(geo.rod, M.C, V(-3.2, 2.1), 1.3, .45, 1.3, 'Cork');
    var way = [V(-3.2, 2.1), V(-3.2, 3.3), V(2.8, 3.3), V(2.8, -1.8)];
    for (var i = 0; i < 3; i++) { rod(way[i], way[i + 1], .11).userData.info = 'Delivery tube'; ball(M.bond, way[i + 1], .11); }
    return { b: b, way: [V(-3.2, -.5)].concat(way) };
  }
  function bubbles(n, rad) { var a = []; for (var i = 0; i < n; i++) a.push(ball(M.white, V(0, 0), rad * (1 + i % 3 * .3), 'Gas bubble')); return a; }
  // on: whether the reaction is producing gas
  function flow(list, way, t, time, on, speed) {
    list.forEach(function (q, i) {
      var k = (time * speed + i / list.length) % 1; q.visible = on && t > 0;
      if (k < .25) q.position.set(-3.2 + Math.sin(i * 2.4) * .8, -2.3 + k * 7.2, Math.cos(i * 2.4) * .8);
      else if (k < .75 && t > .3) path(q, (k - .25) * 2, way);
      else if (k >= .75 && t > .45) q.position.set(2.8 + Math.sin(i * 1.7) * (k - .75) * 3, -1.8 + (k - .75) * 9, Math.cos(i * 1.7) * .6);
      else q.visible = false;
    });
  }
  // callout: a pill-shaped name tag with a leader line to the part it names
  function call(text, at, to) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), F = '700 44px system-ui';
    g.font = F; c.width = Math.ceil(g.measureText(text).width) + 44; c.height = 72;
    g.font = F; g.fillStyle = '#002147'; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, c.width, 72, 20); else g.rect(0, 0, c.width, 72); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 38);
    var tex = new T.CanvasTexture(c); tex.minFilter = T.LinearFilter;
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false })); var k = LAB.clamp(620 / (renderer ? renderer.domElement.clientWidth || 620 : 620), 1, 1.4); sp.scale.set(c.width / 130 * k, 72 / 130 * k, 1); sp.position.copy(at); sp.renderOrder = 5; group.add(sp);
    var parts = [sp];
    if (to) { var line = rod(at, to, .018, M.C), dot = ball(M.e, to, .08); line.castShadow = dot.castShadow = false; parts.push(line, dot); }
    tags.push(parts);
    return { show: function (v) { parts.forEach(function (o) { o.userData.off = !v; }); } };
  }
  // thistle funnel with drops of acid falling into the flask
  function funnel() {
    rod(V(-3.9, -.2), V(-3.9, 3.6), .09, M.bond); mesh(new T.CylinderGeometry(.55, .1, .7, 30, 1, true), M.bond, V(-3.9, 3.9), 1).material.side = T.DoubleSide;
    var drops = [0, 1, 2].map(function () { return ball(M.ion, V(-3.9, 0), .11); });
    return function (time) { drops.forEach(function (d, i) { var k = (time * .9 + i / 3) % 1; d.position.y = -.2 - k * k * 1.2; }); };
  }
  var SC = {
    metal: function () {
      var a = apparatus(true, M.water), on = metal !== 'Cu', mm = metal === 'Cu' ? M.rust : metal === 'Mg' ? M.white : M.zn, bits = [];
      for (var i = 0; i < 12; i++) { var x = mesh(geo.box, mm, V(-3.2 + Math.sin(i * 2.4) * .75, -2.3 + i % 3 * .22, Math.cos(i * 2.4) * .7), .4, .28, .34, metal + ' pieces'); x.rotation.set(i, i * 2, 0); bits.push(x); }
      var gas = bubbles(44, .11), pour = funnel();
      var soap = []; for (var j = 0; j < 14; j++) soap.push(ball(M.white.clone(), V(2.8, -.4), .2 + j % 3 * .08)); soap.forEach(function (q) { q.material.transparent = true; q.material.opacity = .6; });
      call('Thistle funnel', V(-5.9, 4), V(-4.4, 3.9)); call('Dilute ' + (acid === 'HCl' ? 'HCl' : 'H₂SO₄'), V(-6, -.6), V(-4.2, -1)); call({ Zn: 'Zinc granules', Mg: 'Magnesium ribbon pieces', Cu: 'Copper pieces' }[metal], V(-5.4, -3.4), V(-3.8, -2.3));
      call('Delivery tube', V(-.2, 4.1), V(-.2, 3.3)); call('Soap solution', V(.4, -2.4), V(2, -1.6)); call('Burning candle', V(5.6, -3), V(5.4, -1.8));
      var h2 = on ? call('Bubbles filled with H₂', V(5.3, 2), V(3.2, .4)) : null, hb = on ? call('H₂ gas', V(-1, 1.4), V(-3.1, .6)) : null;
      mesh(geo.rod, M.paint, V(5.4, -1.4), .25, 2, .25, 'Candle');
      var flame = ball(M.e, V(5.4, -.1), .2, 'Flame'); flame.scale.y = .4;
      var pop = ball(M.e.clone(), V(4, .7), .1, 'Pop!'); pop.material.transparent = true;
      var word = label('POP'); group.add(word); word.position.set(4, 2, 0); word.scale.set(2, 2, 1);
      return function (t, time) {
        pour(time); flow(gas, a.way, t, time, on, metal === 'Mg' ? .42 : .22);
        soap.forEach(function (q, i) { var k = (time * .18 + i / 14) % 1; q.visible = on && t > .45; q.position.set(2.8 + Math.sin(i * 2.4) * (.3 + k), -.4 + k * 2.6, Math.cos(i * 2.4) * (.3 + k * .6)); });
        if (h2) { h2.show(t > .5); hb.show(t > .1); }
        bits.forEach(function (x) { x.scale.set(.4, .28, .34).multiplyScalar(on ? 1 - .45 * t : 1); });
        flame.scale.set(.18, .4 + Math.sin(time * 12) * .05, .18);
        var k = on ? seg(t, .8, 1) : 0; pop.visible = k > 0 && k < 1; pop.scale.setScalar(.1 + k * 1.3); pop.material.opacity = 1 - k; word.visible = on && t > .85 && Math.sin(time * 5) > -.4;
      };
    },
    carb: function () {
      var milk = M.white.clone(); milk.color.set(0xe6e3d3); milk.emissive.set(0x3c3b34); milk.transparent = true; milk.depthWrite = false; milk.opacity = .08;
      var a = apparatus(false, M.water), powder = [];
      mesh(geo.rod, milk, V(2.8, -1.45), 1.15, 1.86, 1.15).raycast = function () {};
      for (var i = 0; i < 60; i++) powder.push(ball(M.white, V(-3.2 + Math.sin(i * 2.4) * (i % 9) * .11, -2.45 + i % 4 * .1, Math.cos(i * 2.4) * (i % 7) * .12), .14, salt === 'c' ? 'Sodium carbonate' : 'Sodium hydrogen carbonate'));
      var gas = bubbles(48, .12), extra = $('#excess').checked, pour = funnel();
      call('Thistle funnel', V(-5.9, 4), V(-4.4, 3.9)); call('Dilute HCl', V(-6, -.6), V(-4.2, -1)); call(salt === 'c' ? 'Sodium carbonate' : 'Sodium hydrogen carbonate', V(-4.8, -3.5), V(-3.4, -2.35));
      call('Delivery tube', V(-.2, 4.1), V(-.2, 3.3)); var co = call('CO₂ gas', V(-1, 1.4), V(-3.1, .6));
      var lw = call('Limewater', V(5.4, -.8), V(3.6, -1.4)), mk = call('Milky: CaCO₃ formed', V(5.6, -.8), V(3.6, -1.4)), cl = call('Clear again: Ca(HCO₃)₂', V(5.8, -.8), V(3.6, -1.4));
      return function (t, time) {
        pour(time); flow(gas, a.way, t, time, true, .3); co.show(t > .1);
        var cleared = extra && t > .92, cloudy = t > .55 && !cleared; lw.show(!cloudy && !cleared); mk.show(cloudy); cl.show(cleared);
        powder.forEach(function (x, i) { x.visible = i / 60 > t * .9; });
        milk.opacity = .08 + .82 * seg(t, .45, .72) * (extra ? 1 - seg(t, .78, 1) : 1);
      };
    },
    micro: function () {
      halfW = 5.6; halfH = 3.2; elev = .12;
      function ion(m, tag, pos, rad) { return ball(m, pos, rad, tag + ' ion', tag); }
      var spect = [ion(M.ion, kind === 'metal' ? 'Cl⁻' : 'Na⁺', V(-4.4, -2), .5), ion(M.ion, kind === 'metal' ? 'Cl⁻' : kind === 'c' ? 'Na⁺' : 'Cl⁻', V(4.4, -2), .5)];
      var drift = function (time) { spect.forEach(function (q, i) { q.position.y = -2 + Math.sin(time + i * 2) * .25; }); };
      if (kind === 'metal') {
        var zn = ball(M.zn, V(0, -1), 1, 'Zinc atom', 'Zn'), zl = label('Zn²⁺'); group.add(zl); zl.scale.set(1.2, 1.2, 1);
        var hs = [-1, 1].map(function (d) { return ion(M.H, 'H⁺', V(d * 4, 1.6), .4); });
        var es = [-1, 1].map(function (d) { return ball(M.e, V(0, -1), .18, 'Electron', 'e⁻'); });
        var h2 = mol(H2, V(0, 1.4)), l1 = call('Hydrogen gas, H₂', V(3, 2.6)), l2 = call('Zinc chloride stays as ions', V(0, -3));
        return function (t, time) {
          drift(time); l1.show(t > .8); l2.show(t > .7);
          hs.forEach(function (h, i) { var d = i ? 1 : -1; h.position.lerpVectors(V(d * 4, 1.6), V(d * .9, .5), seg(t, .02, .4)); h.visible = t < .75; });
          es.forEach(function (e, i) { var k = seg(t, .45, .65); e.visible = t > .42 && t < .75; e.position.lerpVectors(V(i ? .6 : -.6, -.6, 1), hs[i].position.clone().add(V(0, 0, .5)), k); });
          h2.visible = t >= .75; h2.scale.setScalar(1.6); h2.position.set(0, .6 + seg(t, .76, 1) * 2.2, 0);
          zn.children[0].visible = showLabels && t <= .65; zn.scale.setScalar(t > .65 ? .75 : 1); zl.visible = showLabels && t > .65; zl.position.set(0, -2.2, .5);
        };
      }
      var two = kind === 'c';
      var c = ball(M.C, V(0, 0), .5, 'Carbon atom', 'C'), os = [V(0, 1.25), V(-1.1, -.65), V(1.1, -.65)].map(function (v) { return ball(M.O, v.clone(), .48, 'Oxygen atom', 'O'); });
      var bonds = os.map(function (o) { return rod(V(0, 0), o.position, .1); });
      var own = two ? null : ball(M.H, V(1.9, -1), .3, 'Hydrogen already in HCO₃⁻', 'H');
      var hs = (two ? [V(-4.2, 0), V(4.2, 0)] : [V(-4.2, 0)]).map(function (v) { return { m: ion(M.H, 'H⁺', v, .34), from: v }; });
      var w = call('Water, H₂O', V(-3.3, -2.9)), g2 = call('Carbon dioxide, CO₂', V(1.8, 3));
      var ends = two ? [V(-1.9, -1), V(1.9, -1)] : [V(-1.9, -1)];
      return function (t, time) {
        drift(time);
        hs.forEach(function (h, i) { h.m.position.lerpVectors(h.from, ends[i], seg(t, .02, .45)); });
        w.show(t > .85); g2.show(t > .85);
        var k = seg(t, .6, .95), shift = V(-2.3 * k, -.4 * k), up = V(1.4 * k, 1.2 * k);
        // the left oxygen leaves with both hydrogens as water; the rest becomes linear CO₂
        os[1].position.set(-1.1, -.65, 0).add(shift);
        os[0].position.set(0, 1.25, 0).lerp(V(-1.25, 0), k).add(up); os[2].position.set(1.1, -.65, 0).lerp(V(1.25, 0), k).add(up); c.position.copy(up);
        if (k > 0) { hs[0].m.position.copy(ends[0]).add(shift); var other = two ? hs[1].m : own; other.position.copy(ends[1] || V(1.9, -1)).lerp(V(-.9, -1.5), k).add(shift.clone().multiplyScalar(k)); }
        else if (own) own.position.set(1.9, -1, 0);
        bonds.forEach(function (b, i) { var d = os[i].position.clone().sub(c.position); b.visible = !(i === 1 && k > 0); b.position.copy(c.position).addScaledVector(d, .5); b.scale.y = d.length(); b.quaternion.setFromUnitVectors(V(0, 1), d.normalize()); });
      };
    },
    'quiz-tab': function () {
      halfW = 5; halfH = 2.5; elev = .12;
      var list = [[H2, -3.4, 'H₂'], [CO2, 0, 'CO₂'], [H2O, 3.4, 'H₂O']].map(function (d) { var g = mol(d[0], V(d[1], 0)), l = label(d[2]); g.scale.setScalar(1.5); group.add(l); l.position.set(d[1], -1.8, 0); l.scale.set(1.5, 1.5, 1); return g; });
      return function (t, time) { list.forEach(function (g) { g.rotation.y = time * .6; }); };
    }
  };
  function build() {
    anim = null; tags = []; if (!group) return;
    scene.remove(group); group = new T.Group(); scene.add(group);
    anim = SC[page]();
    $('.v-top').textContent = { metal: 'Acid + metal', carb: 'Acid + carbonate → limewater', micro: 'Particle view (not to scale)', 'quiz-tab': 'The products' }[page];
    $('.v-key').textContent = page === 'micro' ? 'Green: spectator ions · Gold: electrons' : '';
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
    p = 0; target = 1; playing = true; build(); note();
    $$('.eqn').forEach(function (q) { if (q.closest('.lab').id === page) q.textContent = equation(); });
    var cur = { m: metal, a: acid, s: salt, k: kind };
    Object.keys(cur).forEach(function (k) { $$('[data-' + k + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + k) === cur[k])); }); });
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
  $('#excess').addEventListener('change', start);
  var QZ = [['Gas released when zinc reacts with dilute HCl', ['Oxygen', 'Hydrogen', 'CO₂'], 1], ['Gas that turns limewater milky', ['CO₂', 'H₂'], 0], ['NaHCO₃ + HCl gives', ['NaCl + H₂', 'NaCl + H₂O + CO₂'], 1], ['The milkiness is due to', ['CaCO₃', 'Ca(HCO₃)₂'], 0], ['Which metal does not react with dilute HCl?', ['Magnesium', 'Zinc', 'Copper'], 2]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.m || d.a || d.s || d.k) { metal = d.m || metal; acid = d.a || acid; salt = d.s || salt; kind = d.k || kind; start(); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'reset') start();
    if (d.c === 'pause') { target = p; playing = false; }
    if (d.c === 'play') { if (p >= 1) start(); target = 1; playing = true; }
    if (d.c === 'step') target = Math.min(1, (Math.floor(p * 4 + .01) + 1) / 4);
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
      var slow = 1;
      if (p < target) p = Math.min(target, p + dt * slow / (calm ? 1 : 12)); else playing = false;
      if (anim) anim(p, time);
      tags.forEach(function (list) { list.forEach(function (o) { o.visible = showLabels && !o.userData.off; }); });
      note();
      if (goal) { var n = cam.position.length(); n += (goal - n) * Math.min(1, dt * 10); cam.position.setLength(n); if (Math.abs(n - goal) < .05) goal = null; }
      orbit.update(); renderer.render(scene, cam);
    });
  }
})();
