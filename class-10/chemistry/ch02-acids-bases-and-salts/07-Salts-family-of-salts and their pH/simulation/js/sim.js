/* Strength of acid and base solutions – the pH scale. */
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

  var T, scene, cam, renderer, orbit, group, anim, geo, A, floor, grid, info, goal = null, tags = [], layer, wires, showLabels = true, touched = false, texts = {}, glows = {}, bulbLight, floorY = -4.4, lastTime = 0, camY = 0;
  var halfW = 7, halfH = 5, elev = .16, page = 'fam', p = 0, target = 0, playing = false, famK = 'na', saltK = 'nacl', rackK = 'nacl', rackSel = 7, phv = 7, phShown = 7;
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an object';
  var CPK = { H: [0xf7f9fc, .24], O: [0xe8332b, .4], Cl: [0x35c26b, .62], Na: [0x7b61e8, .56], C: [0x454d5b, .36], S: [0xe8c52a, .55], N: [0x3b6fe0, .46], K: [0xc050d8, .74], Cu: [0xcf7a3a, .55], Mg: [0x9fb0c4, .5] };
  var ENAME = { H: 'Hydrogen', O: 'Oxygen', Cl: 'Chlorine', Na: 'Sodium', C: 'Carbon', S: 'Sulfur', N: 'Nitrogen', K: 'Potassium', Cu: 'Copper', Mg: 'Magnesium' };
  var PHC = ['#d7191c', '#e0242e', '#e8412b', '#ee6a28', '#f48f22', '#f8b91e', '#f2de1c', '#4fb848', '#2fae8a', '#2a95c4', '#2f6fcf', '#4a4fc3', '#6a3cb5', '#7e2fa3', '#8c2a96'];
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

  function lin(h) { var c = new T.Color(h); if (c.convertSRGBToLinear && !(T.ColorManagement && T.ColorManagement.enabled)) c.convertSRGBToLinear(); return c; }
  function mat(c, o) {
    o = o || {}; var m = new T.MeshPhysicalMaterial(Object.assign({ roughness: .35, metalness: 0, clearcoat: .35, clearcoatRoughness: .18 }, o));
    m.color.copy(lin(c)); if (o.emissive !== undefined) m.emissive.copy(lin(o.emissive)); return m;
  }
  function liqMat(c, op) { return mat(c, { transparent: true, opacity: op, depthWrite: false, roughness: .05, clearcoat: 0, side: T.DoubleSide }); }
  var V = function (x, y, z) { return new T.Vector3(x, y, z || 0); };
  function seg(t, a, b) { return LAB.clamp((t - a) / (b - a), 0, 1); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function rnd(i) { var x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); }
  function setText(sel_, t) { var e = $(sel_); if (e && e.textContent !== t) e.textContent = t; }
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c] || c; }).join(''); }
  function phColor(v) { var i = Math.min(13, Math.max(0, Math.floor(v))), f = LAB.clamp(v - i, 0, 1); return new T.Color(PHC[i]).lerp(new T.Color(PHC[i + 1]), f); }

  function labelMat(t) {
    if (!texts[t]) {
      var c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '800 58px system-ui';
      var w = Math.max(128, Math.ceil(g.measureText(t).width) + 36); c.width = w; c.height = 128; g = c.getContext('2d');
      g.font = '800 58px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText(t, w / 2, 68); g.fillStyle = '#002147'; g.fillText(t, w / 2, 68);
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
      texts[t] = { m: new T.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false }), w: w / 128 };
    }
    return texts[t];
  }
  function tagSprite(t, parent, pos, s) { var e = labelMat(t), sp = new T.Sprite(e.m); sp.scale.set(s * e.w, s, 1); sp.position.copy(pos); sp.renderOrder = 6; (parent || group).add(sp); return sp; }
  function glowSprite(rgb, pos, s, parent) {
    if (!glows[rgb]) {
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(.35, 'rgba(' + rgb + ',.33)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      glows[rgb] = new T.CanvasTexture(c);
    }
    var sp = new T.Sprite(new T.SpriteMaterial({ map: glows[rgb], blending: T.NormalBlending, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    sp.position.copy(pos); sp.scale.set(s, s, 1); sp.renderOrder = 4; sp.userData.glow = true; (parent || group).add(sp); return sp;
  }
  function put(geom, m, pos, what, parent) { var x = new T.Mesh(geom, m); if (pos) x.position.copy(pos); x.castShadow = !m.transparent; if (what) x.userData.info = what; (parent || group).add(x); return x; }
  function rod(a, b, r, m, parent) { var d = b.clone().sub(a), x = put(geo.rod, m || A.bond, a.clone().add(b).multiplyScalar(.5), null, parent); x.scale.set(r, d.length(), r); x.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return x; }
  function glass() {
    return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 n;varying vec3 v;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-abs(dot(N,V)),2.2);float s=pow(abs(dot(N,normalize(vec3(-.55,.35,.75)))),60.);float s2=pow(abs(dot(N,normalize(vec3(.7,.2,.6)))),90.)*.6;gl_FragColor=vec4(mix(vec3(.5,.67,.82),vec3(.16,.32,.5),f)+s+s2,.07+f*.6+(s+s2)*.7);}' });
  }
  function lathe(pts, m, pos, what, parent) { var x = put(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), 72), m, pos, what, parent); x.renderOrder = m.transparent ? 2 : 0; return x; }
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
  // test tube profile: round bottom, thick rim
  function tubeProfile(R, H) {
    var a, o = [], n = [];
    for (a = 0; a <= 10; a++) { var t = a / 10 * Math.PI / 2; o.push([R * Math.sin(t), R * (1 - Math.cos(t))]); }
    o.push([R, H]); o.push([R + .08, H + .05]); o.push([R + .04, H + .1]); o.push([R - .07, H + .02]);
    for (a = 10; a >= 0; a--) { var u = a / 10 * Math.PI / 2, r2 = R - .07; n.push([r2 * Math.sin(u), .07 + r2 * (1 - Math.cos(u))]); }
    return o.concat(n);
  }
  function call(text, at, to) {
    var el = document.createElement('span'); el.className = 'tag3d'; el.textContent = text; layer.appendChild(el);
    var line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); wires.appendChild(line);
    var t = { el: el, line: line, at: at, to: to, on: true }; tags.push(t);
    return { show: function (v) { t.on = v; }, text: function (s) { if (el.textContent !== s) el.textContent = s; } };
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
  // ── atoms and molecules (ball-and-stick, CPK colours) ──
  function atom(e, pos, parent, k) { var d = CPK[e], m = put(geo.ball, A[e], pos, ENAME[e] + ' atom (' + e + ')', parent); m.scale.setScalar(d[1] * (k || 1)); return m; }
  function waterMol(pos, parent, s) {
    var g = new T.Group(); g.position.copy(pos); g.scale.setScalar(s || 1); (parent || group).add(g);
    atom('O', V(0, 0, 0), g); [[-.6, -.466], [.6, -.466]].forEach(function (h) { atom('H', V(h[0], h[1], 0), g); rod(V(0, 0, 0), V(h[0], h[1], 0), .07, A.bond, g); });
    g.userData.info = 'Water molecule, H₂O'; return g;
  }
  function h3oMol(pos, parent) {
    var g = new T.Group(); g.position.copy(pos); (parent || group).add(g); atom('O', V(0, 0, 0), g);
    for (var i = 0; i < 3; i++) { var a = i * 2.0944 + .4, h = V(.62 * Math.cos(a), -.43, .62 * Math.sin(a)); atom('H', h, g); rod(V(0, 0, 0), h, .07, A.bond, g); }
    return g;
  }
  function ionGroup(kind) {
    var g = new T.Group(), top = .9; group.add(g);
    if (kind === 'H') { atom('H', V(0, 0, 0), g, 1.7); top = .55; }
    else if (kind === 'Cl') atom('Cl', V(0, 0, 0), g);
    else if (kind === 'Na') atom('Na', V(0, 0, 0), g);
    else if (kind === 'OH') { atom('O', V(0, 0, 0), g); atom('H', V(.52, .36, 0), g); rod(V(0, 0, 0), V(.52, .36, 0), .06, A.bond, g); top = .8; }
    else if (kind === 'SO4') { atom('S', V(0, 0, 0), g); [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].forEach(function (d) { var q = V(d[0] * .46, d[1] * .46, d[2] * .46); atom('O', q, g, .85); rod(V(0, 0, 0), q, .06, A.bond, g); }); top = 1.15; }
    g.userData.top = top; return g;
  }
  function beaker(x, y0, r, h, level, lm, what) {
    lathe([[0, 0], [r * .93, 0], [r, .13], [r, h], [r + .07, h + .06], [r + .03, h + .1], [r - .06, h + .02], [r - .06, .17], [0, .17]], glass(), V(x, y0, 0), what || 'Glass beaker');
    var L = lathe([[0, 0], [r - .062, 0], [r - .062, 1], [r - .1, 1.02], [0, 1.02]], lm, V(x, y0 + .18, 0), 'Solution'); L.renderOrder = 1; L.scale.y = Math.max(.01, level - .18);
    for (var i = 1; i <= 4; i++) { var m = put(geo.box, A.ink, V(x + Math.sin(-.35) * (r + .012), y0 + .6 + i * (h - 1) / 5, Math.cos(-.35) * (r + .012)), null); m.scale.set(i % 2 ? .45 : .28, .03, .012); m.rotation.y = -.35; m.castShadow = false; }
    return L;
  }
  function wobble(g, time, i, a) { g.position.y = g.userData.y0 + Math.sin(time * 1.4 + i * 1.7) * a; g.rotation.z = Math.sin(time * 1.1 + i) * .35; g.rotation.y = Math.sin(time * .8 + i * 2) * .4; }

  var SC = {}, B = {};
  function extras() {
    B.meter = mat(0xe9eef5, { roughness: .4 }); B.lemon = mat(0xf2d21b, { roughness: .5, clearcoat: .25 }); B.leaf = mat(0x3f9d3a, { roughness: .6, clearcoat: .1 });
    B.tomato = mat(0xd7261e, { roughness: .28, clearcoat: .8 }); B.white = mat(0xf6f7f9, { roughness: .35, clearcoat: .5 }); B.blueP = mat(0x2a6fd6, { roughness: .4 });
    B.drop = liqMat(0x6ec0f0, .78); B.blood = liqMat(0xb3121f, .92); B.soap = mat(0x6fd1c1, { roughness: .3, clearcoat: .7 }); B.bubble = mat(0xdff6ff, { transparent: true, opacity: .45, roughness: .05, clearcoat: 0, depthWrite: false });
    B.powder = mat(0xf2efe8, { roughness: .95, clearcoat: 0 }); B.cap = mat(0xd22b2b, { roughness: .4 }); B.juice = liqMat(0xdfe27a, .7); B.shelf = mat(0xf1f4f8, { roughness: .5, clearcoat: .3 });
    B.enamel = mat(0xf7f2e4, { roughness: .22, clearcoat: .85 }); B.root = mat(0xe3cf9f, { roughness: .5, clearcoat: .2 }); B.gum = mat(0xe58a93, { roughness: .45, clearcoat: .5 });
    B.cavity = mat(0x4a2a14, { roughness: .8, clearcoat: 0 }); B.plaque = mat(0xc9d27a, { roughness: .7, clearcoat: 0, transparent: true, opacity: .75 }); B.germ = mat(0x7bb43a, { roughness: .4 });
    B.paste = mat(0xdff1ff, { roughness: .25, clearcoat: .9 }); B.sugar = mat(0xffffff, { roughness: .6, clearcoat: .2 });
    B.soil = mat(0x6b4426, { roughness: .95, clearcoat: 0 }); B.soilD = mat(0x4e3019, { roughness: .95, clearcoat: 0 }); B.wood2 = mat(0xb98a55, { roughness: .7, clearcoat: .1 });
    B.marble = mat(0xeeeeea, { roughness: .35, clearcoat: .4 }); B.cloud = mat(0xaab2bd, { roughness: .9, clearcoat: 0 }); B.concrete = mat(0x9aa3ad, { roughness: .8, clearcoat: 0 });
    B.fish = mat(0xf08a2c, { roughness: .35, clearcoat: .6 }); B.pond = mat(0x3d8fd0, { transparent: true, opacity: .8, roughness: .1, clearcoat: .3 }); B.lime = mat(0xffffff, { roughness: .95, clearcoat: 0 });
    B.stem = mat(0x4a8c2a, { roughness: .6, clearcoat: .1 });
  }
  // ── digital pH meter with a glass probe on a cable ──
  function pHMeter(x, z, to, depth) {
    var g = new T.Group(); g.position.set(x, floorY, z); group.add(g);
    put(geo.box, B.meter, V(0, 1.3, 0), 'Digital pH meter', g).scale.set(1.9, 2.5, .75);
    put(geo.box, A.base, V(0, .1, 0), null, g).scale.set(2.2, .2, 1.05);
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; var cx = cv.getContext('2d'), tex = new T.CanvasTexture(cv), last = null;
    var scr = new T.Mesh(new T.PlaneGeometry(1.55, .8), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 1.85, .385); g.add(scr);
    [-.45, 0, .45].forEach(function (o) { put(new T.CylinderGeometry(.14, .14, .08, 20), A.blue, V(o, .85, .39), null, g).rotation.x = Math.PI / 2; });
    var top = V(x, floorY + 2.55, z);
    sweep([top, V(x * .8 + to.x * .2, floorY + 3.2, z * .7), V(x * .4 + to.x * .6, to.y + .6, to.z * .5), V(to.x, to.y + .35, to.z)], function () { return .05; }, A.black, group, 'Probe cable');
    var pr = new T.Group(); pr.position.copy(to); group.add(pr); pr.userData.info = 'Glass electrode (pH probe)';
    put(new T.CylinderGeometry(.17, .17, .4, 24), A.steel, V(0, .2, 0), null, pr); put(new T.CylinderGeometry(.09, .09, depth, 20), A.glassRod, V(0, -depth / 2, 0), null, pr); put(geo.ball, A.glassRod, V(0, -depth, 0), null, pr).scale.setScalar(.17);
    return { set: function (s) { if (s === last) return; last = s; cx.fillStyle = '#17352a'; cx.fillRect(0, 0, 256, 128); cx.fillStyle = '#b8ffd0'; cx.font = '700 30px system-ui'; cx.fillText('pH', 14, 44); cx.font = '800 62px system-ui'; cx.textAlign = 'right'; cx.fillText(s, 242, 104); cx.textAlign = 'left'; tex.needsUpdate = true; } };
  }
  function fmtPh(v) { return v.toFixed(1); }
  function mixc(a, b, f) { var c = new T.Color(a).lerp(new T.Color(b), f); return lin('#' + c.getHexString()); }
  function hush(e) { e.scale.setScalar(0.0001); e.visible = false; }


  // ── ions ──
  var IONN = { na: ['Sodium ion, Na⁺', 'Na⁺'], k: ['Potassium ion, K⁺', 'K⁺'], mg: ['Magnesium ion, Mg²⁺', 'Mg²⁺'], cu: ['Copper(II) ion, Cu²⁺', 'Cu²⁺'], cl: ['Chloride ion, Cl⁻', 'Cl⁻'], no3: ['Nitrate ion, NO₃⁻', 'NO₃⁻'], so4: ['Sulfate ion, SO₄²⁻', 'SO₄²⁻'], nh4: ['Ammonium ion, NH₄⁺', 'NH₄⁺'], ac: ['Ethanoate ion, CH₃COO⁻', 'CH₃COO⁻'], co3: ['Carbonate ion, CO₃²⁻', 'CO₃²⁻'] };
  var ION_W = { na: 1.1, k: 1.4, mg: 1.2, cu: 1.2, cl: 1.3, no3: 1.8, so4: 2.1, nh4: 1.9, ac: 2.2, co3: 1.9 };
  function ion(kind, parent) {
    var g = new T.Group(); (parent || group).add(g);
    if (kind === 'na' || kind === 'k' || kind === 'mg' || kind === 'cu' || kind === 'cl') atom({ na: 'Na', k: 'K', mg: 'Mg', cu: 'Cu', cl: 'Cl' }[kind], V(0, 0, 0), g, kind === 'k' ? 1 : kind === 'cl' ? 1 : 1.1);
    else if (kind === 'so4') { atom('S', V(0, 0, 0), g); [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].forEach(function (d) { var q = V(d[0] * .5, d[1] * .5, d[2] * .5); atom('O', q, g, .85); rod(V(0, 0, 0), q, .06, A.bond, g); }); }
    else if (kind === 'nh4') { atom('N', V(0, 0, 0), g, .95); [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].forEach(function (d) { var q = V(d[0] * .5, d[1] * .5, d[2] * .5); atom('H', q, g); rod(V(0, 0, 0), q, .06, A.bond, g); }); }
    else if (kind === 'no3' || kind === 'co3') { atom(kind === 'no3' ? 'N' : 'C', V(0, 0, 0), g, .9); for (var i = 0; i < 3; i++) { var a = i * 2.0944 + .5, q = V(.82 * Math.cos(a), .82 * Math.sin(a), 0); atom('O', q, g, .88); rod(V(0, 0, 0), q, .06, A.bond, g); } g.rotation.x = -.5; }
    else if (kind === 'ac') { var c1 = V(-.75, -.05, 0), c2 = V(0, 0, 0), o1 = V(.28, .68, 0), o2 = V(.42, -.62, 0); atom('C', c1, g); atom('C', c2, g); atom('O', o1, g, .95); atom('O', o2, g, .95); rod(c1, c2, .06, A.bond, g); rod(c2, o2, .06, A.bond, g); rod(c2, o1, .06, A.bond, g); [[-1.15, .38, .3], [-1.2, -.45, .1], [-.95, -.1, -.62]].forEach(function (d) { var q = V(d[0], d[1], d[2]); atom('H', q, g, .85); rod(c1, q, .05, A.bond, g); }); g.scale.setScalar(.8); }
    g.userData.info = IONN[kind][0]; return g;
  }

  // ── 1 · family of salts ──
  var SALTS = [
    { id: 'nacl', f: 'NaCl', n: 'Sodium chloride', c: ['na'], a: ['cl'] }, { id: 'kcl', f: 'KCl', n: 'Potassium chloride', c: ['k'], a: ['cl'] },
    { id: 'mgcl2', f: 'MgCl₂', n: 'Magnesium chloride', c: ['mg'], a: ['cl', 'cl'] }, { id: 'na2so4', f: 'Na₂SO₄', n: 'Sodium sulfate', c: ['na', 'na'], a: ['so4'] },
    { id: 'k2so4', f: 'K₂SO₄', n: 'Potassium sulfate', c: ['k', 'k'], a: ['so4'] }, { id: 'cuso4', f: 'CuSO₄', n: 'Copper sulfate', c: ['cu'], a: ['so4'] },
    { id: 'nano3', f: 'NaNO₃', n: 'Sodium nitrate', c: ['na'], a: ['no3'] }, { id: 'kno3', f: 'KNO₃', n: 'Potassium nitrate', c: ['k'], a: ['no3'] }
  ];
  var FAM = { na: ['Sodium salts', 'na', 'All contain the sodium ion, Na⁺. They are made from sodium hydroxide, NaOH.'], k: ['Potassium salts', 'k', 'All contain the potassium ion, K⁺. They are made from potassium hydroxide, KOH.'], cl: ['Chlorides', 'cl', 'All contain the chloride ion, Cl⁻. They are made from hydrochloric acid, HCl.'], so4: ['Sulfates', 'so4', 'All contain the sulfate ion, SO₄²⁻. They are made from sulfuric acid, H₂SO₄.'], no3: ['Nitrates', 'no3', 'All contain the nitrate ion, NO₃⁻. They are made from nitric acid, HNO₃.'] };
  function famMembers(k) { return SALTS.filter(function (s) { return s.c.concat(s.a).indexOf(FAM[k][1]) >= 0; }); }
  var FS = { h: {} };
  SC.fam = function () {
    halfW = 8.6; halfH = 6.6; elev = .12; floorY = -8.5; var xs = [-6.1, -2.0, 2.1, 6.2], rows = [2.6, -2.5], tiles = [];
    SALTS.forEach(function (s, k) {
      var col = k % 4, row = Math.floor(k / 4), x = xs[col], y = rows[row], tm = mat(0xf7f9fc, { roughness: .5, clearcoat: .4 });
      var tile = put(geo.box, tm, V(x, y - .55, 0), s.n + ': ' + s.f); tile.scale.set(3.9, .3, 2.3);
      var list = s.c.map(function (c) { return [c, 'c']; }).concat(s.a.map(function (a) { return [a, 'a']; })), tot = list.reduce(function (t, q) { return t + ION_W[q[0]] * .8; }, 0) + .15 * (list.length - 1), cur = -tot / 2, ug = new T.Group(); ug.position.set(x, y + .35, 0); group.add(ug); ug.userData.info = s.n + ', ' + s.f;
      var ions = [];
      list.forEach(function (q, j) { var w = ION_W[q[0]] * .8, g = ion(q[0], ug); g.scale.setScalar(.8); g.position.x = cur + w / 2; g.userData.y0 = 0; var gl = glowSprite('255,194,14', V(cur + w / 2, 0, .2), 2.5, ug); gl.visible = false; var lb = tagSprite(IONN[q[0]][1], ug, V(cur + w / 2, 1.3, .3), .56); ions.push({ g: g, kind: q[0], gl: gl, lb: lb }); cur += w + .15; });
      tagSprite(s.f, group, V(x, y - 1.2, 1.3), .72); tagSprite(s.n, group, V(x, y - 1.8, 1.3), .5);
      tiles.push({ s: s, tile: tile, tm: tm, ug: ug, ions: ions, h: 0, x: x, y: y });
    });
    var key = $('.v-key'); if (key) key.textContent = 'Positive ions (cations) are on the left of each formula, negative ions (anions) on the right';
    return function (t, time) {
      var dt = Math.min(.05, Math.max(0, time - lastTime)); lastTime = time; var mem = famMembers(famK).map(function (s) { return s.id; }), fi = FAM[famK][1];
      tiles.forEach(function (T2, k) {
        var on = mem.indexOf(T2.s.id) >= 0 ? 1 : 0; T2.h += (on - T2.h) * Math.min(1, dt * 6);
        T2.ug.position.y = T2.y + .35 + T2.h * .3 + (on ? Math.sin(time * 2 + k) * .05 : 0); T2.tile.position.y = T2.y - .55 + T2.h * .3; T2.ug.scale.setScalar(.88 + .12 * T2.h);
        T2.tm.color.copy(mixc('#dbe2ec', '#fff0b8', T2.h));
        T2.ions.forEach(function (q, j) { q.g.rotation.y = time * .5 + j; var hit = on && q.kind === fi; q.gl.visible = hit; q.gl.material.opacity = hit ? .75 * T2.h : 0; });
      });
    };
  };

  // ── 2 · parent acid + parent base → salt → pH ──
  var SALTF = {
    nacl: { f: 'NaCl', n: 'Sodium chloride', acid: 'HCl (strong acid)', base: 'NaOH (strong base)', c: 'na', a: 'cl', nc: 1, ph: 7.0, type: 'neutral', hyd: null, ac: '#f3c4b8', bc: '#b8c6f3' },
    kno3: { f: 'KNO₃', n: 'Potassium nitrate', acid: 'HNO₃ (strong acid)', base: 'KOH (strong base)', c: 'k', a: 'no3', nc: 1, ph: 7.0, type: 'neutral', hyd: null, ac: '#f3d4b8', bc: '#c8b8f3' },
    nh4cl: { f: 'NH₄Cl', n: 'Ammonium chloride', acid: 'HCl (strong acid)', base: 'NH₃ solution (weak base)', c: 'nh4', a: 'cl', nc: 1, ph: 5.1, type: 'acidic', hyd: 'nh4', ac: '#f3c4b8', bc: '#c9e3f0' },
    ch3coona: { f: 'CH₃COONa', n: 'Sodium ethanoate', acid: 'CH₃COOH (weak acid)', base: 'NaOH (strong base)', c: 'na', a: 'ac', nc: 1, ph: 8.9, type: 'basic', hyd: 'ac', ac: '#f3e6b8', bc: '#b8c6f3' },
    na2co3: { f: 'Na₂CO₃', n: 'Sodium carbonate', acid: 'H₂CO₃ (weak acid)', base: 'NaOH (strong base)', c: 'na', a: 'co3', nc: 2, ph: 11.6, type: 'basic', hyd: 'co3', ac: '#f3e6b8', bc: '#b8c6f3' }
  };
  function burette(x, by, colour, label) {
    var g = new T.Group(); g.position.set(x, by + 5.1, 0); group.add(g); g.userData.info = label;
    lathe([[0, 0], [.05, 0], [.09, .45], [.3, .65], [.3, 2.5], [.35, 2.56], [.3, 2.6]], glass(), V(0, 0, 0), label, g);
    var lq = lathe([[0, 0], [.27, 0], [.27, 1], [0, 1]], liqMat(colour, .8), V(0, .66, 0), label, g); lq.renderOrder = 1;
    put(geo.box, A.steel, V(0, .45, 0), null, g).scale.set(.2, .1, .44); put(geo.box, A.red, V(.2, .45, 0), null, g).scale.set(.28, .1, .12);
    put(geo.box, A.steel, V(0, 2.1, -.45), null, g).scale.set(.5, .22, .3);
    return { lq: lq, set: function (len) { lq.scale.y = Math.max(.001, len); lq.visible = len > .02; } };
  }
  function hydro(kind, root) {
    var P0, site, Ow, Ha, Hb, g = root, dh, bond, up = {};
    function wat(o, h1, h2, skip) { atom('O', o, g); atom('H', h2, g); rod(o, h2, .07, A.bond, g); if (!skip) { var d = atom('H', h1, g); var b = rod(o, h1, .07, A.bond, g); return [d, b]; } }
    if (kind === 'nh4') {
      atom('N', V(0, 0, 0), g, .95); [[1, -1, -1], [-1, 1, -1], [-1, -1, 1]].forEach(function (d) { var q = V(d[0] * .5, d[1] * .5, d[2] * .5); atom('H', q, g); rod(V(0, 0, 0), q, .06, A.bond, g); });
      P0 = V(.5, .5, .5); dh = atom('H', P0.clone(), g); bond = rod(V(0, 0, 0), P0, .06, A.bond, g); Ow = V(1.9, .95, 0); site = V(1.28, 1.05, 0); wat(Ow, V(0, 0, 0), V(2.35, .55, 0), true); atom('H', V(2.4, 1.35, 0), g); rod(Ow, V(2.4, 1.35, 0), .07, A.bond, g); up.col = '255,70,60'; up.txt = 'H₃O⁺ formed';
    } else if (kind === 'ac') {
      var e = ion('ac', g); e.userData.info = 'Ethanoate ion, CH₃COO⁻'; Ow = V(2.3, -.45, 0); P0 = V(1.7, -.5, 0); site = V(.8, -.56, 0); wat(Ow, V(0, 0, 0), V(2.75, -.1, 0), true); dh = atom('H', P0.clone(), g); bond = rod(Ow, P0, .07, A.bond, g); up.col = '70,140,255'; up.txt = 'OH⁻ formed';
    } else {
      atom('C', V(0, 0, 0), g, .9); [[.82, 0], [-.41, .71], [-.41, -.71]].forEach(function (d) { var q = V(d[0], d[1], 0); atom('O', q, g, .88); rod(V(0, 0, 0), q, .06, A.bond, g); });
      Ow = V(2.7, 0, 0); P0 = V(2.1, 0, 0); site = V(1.4, 0, 0); wat(Ow, V(0, 0, 0), V(3.15, .4, 0), true); dh = atom('H', P0.clone(), g); bond = rod(Ow, P0, .07, A.bond, g); up.col = '70,140,255'; up.txt = 'OH⁻ formed';
    }
    var halo = glowSprite(up.col, Ow, 2.2, g); halo.visible = false;
    return { txt: up.txt, at: Ow, update: function (k) { var e = smooth(seg(k, .1, .9)); dh.position.copy(P0).lerp(site, e); dh.position.y += .35 * Math.sin(Math.PI * e); bond.visible = k < .25; halo.visible = k > .55; halo.material.opacity = .6 * seg(k, .55, .95); } };
  }
  SC.form = function () {
    halfW = 8.4; halfH = 6.0; elev = .14; floorY = -3.9; camY = 1.7; var by = floorY, S = SALTF[saltK], i, ctr = V(0, by, 0);
    put(geo.box, A.base, V(-4.0, by + .08, 0), 'Stand base').scale.set(2.2, .16, 1.6); put(new T.CylinderGeometry(.09, .09, 7.8, 16), A.steel, V(-4.0, by + 4.0, -.2), 'Stand rod'); put(geo.box, A.steel, V(-1.9, by + 7.3, -.2), 'Clamp arm').scale.set(4.3, .14, .2);
    var b1 = burette(-1.0, by, S.ac, 'Burette with ' + S.acid), b2 = burette(1.0, by, S.bc, 'Burette with ' + S.base);
    var lm = liqMat(0xcfe9f5, .45), R = 2.0, Lq = beaker(0, by, R, 4.2, 2.9, lm, 'Beaker for the salt solution'); put(geo.box, B.shelf, V(0, by - .08, 0), null).scale.set(5, .16, 3.4);
    var sA = put(geo.rod, liqMat(S.ac, .85), V(-1, 0, 0), null), sB = put(geo.rod, liqMat(S.bc, .85), V(1, 0, 0), null); sA.scale.set(.05, 1, .05); sB.scale.set(.05, 1, .05);
    var meter = pHMeter(6.6, -.4, V(0, by + 5.3, 0), 2.4);
    // contents
    var ionsAll = [], nc = 3 * S.nc, na = 3;
    for (i = 0; i < nc + na; i++) { var isC = i < nc, kind = isC ? S.c : S.a, a = i * 2.399, rad = .35 + 1.1 * ((i * 7) % 9) / 9, g = ion(kind, group); g.scale.setScalar(.58); g.userData.base = V(Math.cos(a) * rad * 1.05, by + .8 + (i % 5) * .5, -.35 - Math.abs(Math.sin(a)) * rad * .8); g.userData.i = i; g.userData.t0 = .42 + .012 * i; ionsAll.push(g); }
    var ws = []; for (i = 0; i < 4; i++) { var w = waterMol(V(0, 0, 0), group, .55); w.userData.base = V(-1.2 + (i % 3) * 1.2, by + 1.1 + (i % 2) * 1.3, -1.1); w.userData.i = i; ws.push(w); }
    var hy = null, hroot = null;
    if (S.hyd) { hroot = new T.Group(); hroot.position.set(-1.35, by + 1.7, .75); hroot.scale.setScalar(.82); group.add(hroot); hy = hydro(S.hyd, hroot); }
    var tHy = hy ? call(hy.txt, V(1.8, by + 4.6), V(.9, by + 2.2)) : call('Ions do not react with water', V(1.8, by + 4.8), V(0, by + 2.2));
    call('Parent acid: ' + S.acid, V(-4.4, by + 8.4), V(-1.0, by + 7.0)); call('Parent base: ' + S.base, V(4.4, by + 8.4), V(1.0, by + 7.0)); call(S.n + ' solution', V(-4.3, by + 1.2), V(-1.7, by + 1.4)); call('pH meter', V(6.6, floorY + 3.7), V(6.6, floorY + 2.5));
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var pour = seg(t, .1, .5), lvl = .18 + 2.7 * smooth(pour); Lq.scale.y = Math.max(.01, lvl - .18); Lq.visible = pour > .01; var top = by + lvl + .02;
      var open = t > .1 && t < .5; b1.set(1.7 - 1.2 * pour); b2.set(1.7 - 1.2 * pour);
      [sA, sB].forEach(function (s, j) { s.visible = open; var y0 = by + 5.1, len = Math.max(.01, y0 - top); s.scale.y = len; s.position.set(j ? 1 : -1, y0 - len / 2, 0); });
      var ind = seg(t, .78, .92), fin = '#' + phColor(S.ph).getHexString(), mixc0 = mixc(S.ac, S.bc, .5); var base = new T.Color('#cfe9f5');
      lm.color.copy(pour < .5 ? mixc(S.ac, S.bc, pour) : mixc('#cfe9f5', fin, ind)); if (pour >= .5 && ind === 0) lm.color.copy(lin('#cfe9f5')); lm.opacity = .3 + .3 * ind;
      ionsAll.forEach(function (g) { var u = g.userData, k = smooth(seg(t, u.t0, u.t0 + .08)); g.visible = k > .01; g.scale.setScalar(.58 * Math.max(.001, k)); g.position.set(u.base.x + Math.sin(time * 1.1 + u.i * 1.3) * .14, u.base.y + Math.sin(time * 1.3 + u.i) * .1, u.base.z + Math.cos(time * 1.2 + u.i) * .1); g.rotation.y = time * .4 + u.i; });
      ws.forEach(function (w) { var u = w.userData, k = smooth(seg(t, .45, .55)); w.visible = k > .01; w.scale.setScalar(.55 * Math.max(.001, k)); w.position.set(u.base.x + Math.sin(time + u.i) * .1, u.base.y + Math.sin(time * 1.2 + u.i * 2) * .1, u.base.z); w.rotation.z = Math.sin(time + u.i) * .3; });
      if (hy) { var k = smooth(seg(t, .58, .8)); hroot.visible = t > .45; hy.update(k); tHy.show(k > .6); } else tHy.show(t > .62);
      var rv = t < .8 ? null : 7 + (S.ph - 7) * smooth(seg(t, .8, .95)); meter.set(rv === null ? '-.-' : fmtPh(rv)); FORM.t = t;
    };
  };
  var FORM = { t: 0 };

  // ── 3 · pH of salt solutions ──
  var RS = [
    { id: 'cuso4', f: 'CuSO₄', n: 'Copper sulfate', ph: 4.0, type: 'Acidic', par: 'H₂SO₄ (strong acid) + Cu(OH)₂ (weak base)' },
    { id: 'nh4cl', f: 'NH₄Cl', n: 'Ammonium chloride', ph: 5.1, type: 'Acidic', par: 'HCl (strong acid) + NH₃ solution (weak base)' },
    { id: 'nacl', f: 'NaCl', n: 'Sodium chloride', ph: 7.0, type: 'Neutral', par: 'HCl (strong acid) + NaOH (strong base)' },
    { id: 'kno3', f: 'KNO₃', n: 'Potassium nitrate', ph: 7.0, type: 'Neutral', par: 'HNO₃ (strong acid) + KOH (strong base)' },
    { id: 'na2so4', f: 'Na₂SO₄', n: 'Sodium sulfate', ph: 7.0, type: 'Neutral', par: 'H₂SO₄ (strong acid) + NaOH (strong base)' },
    { id: 'nahco3', f: 'NaHCO₃', n: 'Sodium hydrogencarbonate', ph: 8.3, type: 'Basic', par: 'H₂CO₃ (weak acid) + NaOH (strong base)' },
    { id: 'ch3coona', f: 'CH₃COONa', n: 'Sodium ethanoate', ph: 8.9, type: 'Basic', par: 'CH₃COOH (weak acid) + NaOH (strong base)' },
    { id: 'na2co3', f: 'Na₂CO₃', n: 'Sodium carbonate', ph: 11.6, type: 'Basic', par: 'H₂CO₃ (weak acid) + NaOH (strong base)' }
  ];
  function rsOf(id) { return RS.filter(function (r) { return r.id === id; })[0] || RS[2]; }
  SC.rack = function () {
    halfW = 8.2; halfH = 6.4; elev = .14; floorY = -3.9; camY = .9; var by = floorY + .35, R = .55, H = 3.7, i, sel = rsOf(rackK), x0 = -5.4, dx = 1.55;
    put(geo.box, A.wood, V(0, floorY + .17, 0), 'Test-tube rack').scale.set(12.8, .34, 1.7); put(geo.box, A.wood, V(0, by + 1.5, 0), 'Rack plate').scale.set(12.8, .2, 1.4);
    var tubes = [];
    RS.forEach(function (r, k) {
      var x = x0 + k * dx, tg = new T.Group(); tg.position.set(x, by, 0); group.add(tg); tg.userData.info = r.n + ', ' + r.f + ': pH about ' + r.ph;
      var sv = group; group = tg; lathe(tubeProfile(R, H), glass(), V(0, 0, 0), r.n + ' solution'); var Ri = R - .07, pts = [[0, .07]], j; for (j = 0; j <= 10; j++) { var a = j / 10 * Math.PI / 2; pts.push([Ri * Math.sin(a), .07 + Ri * (1 - Math.cos(a))]); } pts.push([Ri, 2.5]); pts.push([Ri - .04, 2.515]); pts.push([0, 2.515]);
      var lm = liqMat(0xcfe9f5, .45), lq = lathe(pts, lm, V(0, 0, 0), r.n + ' solution'); lq.renderOrder = 1; group = sv;
      tagSprite(r.f, group, V(x, floorY - .45, .9), .62); tubes.push({ g: tg, lm: lm, r: r, x: x });
    });
    var zones = [[0, 1, '#f48f22', 'Acidic salts'], [2, 4, '#4fb848', 'Neutral salts'], [5, 7, '#4a4fc3', 'Basic salts']];
    zones.forEach(function (z) { var xa = x0 + z[0] * dx - .7, xb = x0 + z[1] * dx + .7; put(geo.box, mat(z[2], { roughness: .5 }), V((xa + xb) / 2, floorY - .12, 1.0), z[3]).scale.set(xb - xa, .14, .4); call(z[3], V((xa + xb) / 2, floorY - 2.1)); });
    var sw = [], cx0 = -4.9, cyy = by + 6.2; put(geo.box, A.card, V(0, cyy, -.6), 'Colour chart card').scale.set(10.8, 1.35, .12);
    for (i = 0; i <= 14; i++) { var s = put(geo.box, mat(PHC[i], { roughness: .4, clearcoat: .6 }), V(cx0 + i * .7, cyy - .1, -.48), 'Universal indicator colour for pH ' + i); s.scale.set(.6, .72, .12); sw.push(s); tagSprite(String(i), group, V(cx0 + i * .7, cyy + .62, -.3), .5); }
    var ptr = put(new T.ConeGeometry(.28, .6, 24), A.red, V(0, cyy - .7, -.3), 'Matching colour'); ptr.rotation.z = Math.PI; call('Universal indicator colour chart', V(-4.4, cyy + 1.7), V(cx0 + .2, cyy + .3));
    var dr = new T.Group(); group.add(dr); dr.userData.info = 'Dropper with universal indicator'; lathe([[0, 0], [.04, 0], [.1, .35], [.16, .5], [.16, 2.0], [0, 2.0]], A.glassRod, V(0, 0, 0), null, dr); put(geo.ball, B.cap, V(0, 2.45, 0), null, dr).scale.set(.3, .46, .3);
    var tD = call('Universal indicator is added to every tube', V(5.4, by + 5.0), V(3.0, by + 4.2));
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var dp = seg(t, .1, .58); dr.position.set(x0 + dp * 7 * dx, by + 4.6 + .12 * Math.sin(time * 6), .0); dr.visible = t < .62; dr.children[1].scale.y = .46 - .06 * Math.sin(time * 9);
      tubes.forEach(function (tb, k) { var c = smooth(seg(t, .12 + k / 7 * .46, .2 + k / 7 * .46)); tb.lm.color.copy(mixc('#cfe9f5', '#' + phColor(tb.r.ph).getHexString(), c)); tb.lm.opacity = .45 + .4 * c; var on = tb.r.id === sel.id; tb.g.position.y = by + (on ? .35 + Math.sin(time * 3) * .04 : 0); });
      tD.show(t > .1 && t < .6);
      var pm = seg(t, .7, .85); ptr.visible = pm > 0; ptr.position.set(cx0 + sel.ph * .7, cyy - .72 + Math.sin(time * 3) * .05, -.3); sw.forEach(function (s, j) { var on = pm > 0 && Math.abs(j - sel.ph) < .5; s.position.z = on ? -.3 : -.48; s.scale.y = on ? .9 : .72; });
      RK.t = t;
    };
  };
  var RK = { t: 0 };
  SC['quiz-tab'] = function () {
    halfW = 6.2; halfH = 5.0; elev = .22; floorY = -3.4; var lat = new T.Group(), i, j, k; group.add(lat);
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) for (k = -1; k <= 1; k++) { var isNa = (i + j + k + 3) % 2 === 0, a = atom(isNa ? 'Na' : 'Cl', V(i * 1.35, j * 1.35, k * 1.35), lat, isNa ? .78 : .95); a.userData.info = isNa ? 'Sodium ion, Na⁺ (in the NaCl crystal)' : 'Chloride ion, Cl⁻ (in the NaCl crystal)'; }
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) for (k = -1; k <= 1; k++) [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (d) { if (i + d[0] > 1 || j + d[1] > 1 || k + d[2] > 1) return; rod(V(i * 1.35, j * 1.35, k * 1.35), V((i + d[0]) * 1.35, (j + d[1]) * 1.35, (k + d[2]) * 1.35), .05, A.bond, lat); });
    call('Sodium ion, Na⁺', V(-3.6, 3.5), V(-1.35, 1.35)); call('Chloride ion, Cl⁻', V(3.6, 3.5), V(0, 1.35)); call('Sodium chloride crystal', V(0, -3.9), V(0, -2.2));
    return function (t, time) { lat.rotation.y = time * .35; lat.rotation.x = .35 + Math.sin(time * .3) * .1; };
  };

  var TITLES = { fam: 'Family of salts', form: 'From acid and base to salt', rack: 'pH of salt solutions', 'quiz-tab': 'A salt crystal: NaCl' };
  var DUR = { form: 22, rack: 14 };
  function natureOf(v) { return v < 6.9 ? 'Acidic' : v <= 7.1 ? 'Neutral' : 'Basic'; }
  var TYPEN = {
    neutral: ['The salt is made from a strong acid and a strong base.', 'The two solutions are mixed in the beaker.', 'The salt gives its two ions in water.', 'Neither ion reacts with water. The numbers of H₃O⁺ and OH⁻ stay equal.', 'The pH is 7. The salt solution is neutral.'],
    acidic: ['The salt is made from a strong acid and a weak base.', 'The two solutions are mixed in the beaker.', 'The salt gives NH₄⁺ and Cl⁻ ions in water.', 'NH₄⁺ gives an H⁺ to water and forms H₃O⁺. Cl⁻ does not react.', 'There is extra H₃O⁺, so the pH is below 7. The solution is acidic.'],
    basic: ['The salt is made from a weak acid and a strong base.', 'The two solutions are mixed in the beaker.', 'The salt gives its two ions in water.', 'The negative ion takes an H⁺ from water and leaves extra OH⁻.', 'There is extra OH⁻, so the pH is above 7. The solution is basic.']
  };
  var RACKN = ['Eight salt solutions in test tubes.', 'Universal indicator is added to each tube.', 'Each solution turns a different colour.', 'Match each colour with the chart.', 'Acidic, neutral and basic salts: the parent acid and base decide which.'];
  function note() {
    var t = '', i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4;
    if (page === 'fam') {
      var F = FAM[famK]; t = F[2] + ' Salts with the same positive or negative ion form a family.';
      setText('#fName', F[0]); setText('#fMem', famMembers(famK).map(function (s) { return s.f; }).join(', ')); setText('#fIon', IONN[F[1]][1]);
    } else if (page === 'form') {
      var S = SALTF[saltK]; t = TYPEN[S.type][i]; if (i === 3 && S.type === 'acidic') t = TYPEN.acidic[3]; if (i === 2) t = S.n + ' (' + S.f + ') gives ' + IONN[S.c][1] + ' and ' + IONN[S.a][1] + ' ions in water.';
      setText('#sName', S.n + ', ' + S.f); setText('#sPar', S.acid + ' + ' + S.base); setText('#sPh', p > .85 ? S.ph.toFixed(1) : '—'); setText('#sNat', p > .85 ? natureOf(S.ph) : '—');
    } else if (page === 'rack') {
      var r = rsOf(rackK); t = RACKN[i]; var done = p > .7; setText('#rName', r.n + ', ' + r.f); setText('#rPar', r.par); setText('#rPh', done ? r.ph.toFixed(1) : '—'); setText('#rNat', done ? r.type : '—');
    } else return;
    var el = $('#' + page + ' .note'); if (el && el.textContent !== t) el.textContent = t;
  }
  function build() {
    anim = null; tags = []; if (!group) return;
    layer.querySelectorAll('.tag3d').forEach(function (e) { e.remove(); }); wires.textContent = '';
    scene.remove(group); group = new T.Group(); scene.add(group);
    bulbLight.intensity = 0; lastTime = 0; phShown = phv;
    camY = 0; $('.v-key').textContent = ''; anim = SC[page]();
    $('.v-top').textContent = TITLES[page];
    floor.position.y = floorY; grid.position.y = floorY - .01; touched = false; info.textContent = INTRO;
    if (renderer.domElement.clientWidth < 500) halfW *= 1.12;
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
    cam.position.set(.04, elev, 1).setLength(Math.max(halfH / t, halfW / (t * cam.aspect)) + 1.5); cam.position.y += camY; orbit.target.set(0, camY, 0); goal = null; touched = false; orbit.update();
  }
  function zoom(f) { touched = true; goal = LAB.clamp((goal || cam.position.distanceTo(orbit.target)) * f, 6, 80); }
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

  function refresh() {
    [['f', famK], ['s', saltK], ['r', rackK]].forEach(function (q) { $$('[data-' + q[0] + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + q[0]) === q[1])); }); });
  }
  function start(auto) {
    var hasTimeline = page === 'form' || page === 'rack';
    p = 0; playing = hasTimeline && auto !== false; target = playing ? 1 : 0; build(); refresh(); note();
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
  var QZ = [['Salts with the same positive ion belong to the same', ['family', 'acid', 'indicator'], 0], ['NaCl and Na₂SO₄ are both', ['chlorides', 'sodium salts', 'nitrates'], 1], ['NaCl, KCl and MgCl₂ are all', ['sulfates', 'potassium salts', 'chlorides'], 2], ['A salt of a strong acid and a strong base has a pH of about', ['3', '7', '11'], 1], ['NH₄Cl, from HCl and NH₃ solution, is', ['acidic', 'neutral', 'basic'], 0], ['CH₃COONa, from CH₃COOH and NaOH, is', ['acidic', 'neutral', 'basic'], 2], ['Which salt solution has the highest pH among these?', ['NaCl', 'NH₄Cl', 'Na₂CO₃'], 2], ['In sodium chloride the positive ion is', ['Cl⁻', 'Na⁺', 'H⁺'], 1], ['The pH of KNO₃ solution is', ['below 7', '7', 'above 7'], 1]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.f) { famK = d.f; refresh(); }
    if (d.s) { saltK = d.s; start(); }
    if (d.r) { rackK = d.r; start(); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'reset') start(false);
    if (d.c === 'pause') { target = p; playing = false; }
    if (d.c === 'play') { if (p >= 1) start(); target = 1; playing = true; }
    if (d.c === 'step') { playing = false; target = Math.min(1, (Math.floor(p * 4 + .01) + 1) / 4); }
  });
  score();
  // ── 3D ──
  function load(file, next) { var s = document.createElement('script'); s.src = base + 'vendor/' + file; s.onload = next; s.onerror = fail; document.head.appendChild(s); }
  function fail() { $$('.visual').forEach(function (v) { v.innerHTML = '<p>The 3D view could not start. Check that js/vendor is present and WebGL is enabled.</p>'; }); }
  load('three.min.js', function () { load('OrbitControls.js', function () { try { init(); } catch (e) { console.error(e); fail(); } }); });
  function init() {
    T = window.THREE; renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; renderer.outputEncoding = T.sRGBEncoding;
    renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    $$('.visual canvas').forEach(function (c) { c.remove(); });
    var v = $('#' + page + ' .visual'); v.appendChild(renderer.domElement);
    v.insertAdjacentHTML('beforeend', '<div class="v-tags"><svg></svg></div><div class="v-top"></div><div class="v-key"></div>');
    layer = $('.v-tags'); wires = layer.querySelector('svg');
    // materials: glossy clear-coated atoms, brushed metals, dull plastics
    A = {}; Object.keys(CPK).forEach(function (e) { A[e] = mat(CPK[e][0], { roughness: .22, clearcoat: .9, clearcoatRoughness: .08 }); });
    A.bond = mat(0xc4ccd8, { metalness: .3, roughness: .3, clearcoat: 0 }); A.ink = mat(0x1d2733, { roughness: .5, clearcoat: 0 });
    A.wood = mat(0x8a5a33, { roughness: .65, clearcoat: .15 }); A.graphite = mat(0x2d3038, { roughness: .45, metalness: .1, clearcoat: 0 });
    A.steel = mat(0xd4dae3, { metalness: .5, roughness: .28, clearcoat: 0 }); A.brass = mat(0xc9a24a, { metalness: .45, roughness: .32, clearcoat: 0 });
    A.red = mat(0xc62828, { roughness: .45 }); A.black = mat(0x1b2028, { roughness: .45 });
    A.cellBody = mat(0x2b3039, { roughness: .35, metalness: .2 }); A.cellBand = mat(0xd89a2b, { roughness: .32, metalness: .35 });
    A.filament = mat(0x666666, { emissive: 0xffb84a, metalness: .3, roughness: .4, clearcoat: 0 }); A.filament.emissiveIntensity = .03;
    A.base = mat(0x2d3743, { roughness: .5 }); A.blue = mat(0x1f74d6, { roughness: .3 }); A.cork = mat(0xb58a5a, { roughness: .9, clearcoat: 0 });
    A.glassRod = mat(0xcfe8f5, { transparent: true, opacity: .45, roughness: .05, clearcoat: 0, depthWrite: false });
    A.hg = mat(0xe02b2b, { emissive: 0x5a0808, roughness: .2 }); A.card = mat(0xf7f9fc, { roughness: .6, clearcoat: 0 });
    A.hyd = mat(0xf0463c, { roughness: .2, clearcoat: .9, emissive: 0x4a0d0a }); A.hyx = mat(0x3d82f0, { roughness: .2, clearcoat: .9, emissive: 0x0b2350 });
    geo = { ball: new T.SphereGeometry(1, 48, 32), rod: new T.CylinderGeometry(1, 1, 1, 28), box: new T.BoxGeometry(1, 1, 1) };
    extras();
    scene = new T.Scene(); cam = new T.PerspectiveCamera(36, 1, .1, 300); group = new T.Group(); scene.add(group);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a9bb3, .62));
    var fill = new T.DirectionalLight(0xdce9ff, .55); fill.position.set(-9, 6, 7); scene.add(fill); var rim = new T.DirectionalLight(0xffffff, .5); rim.position.set(0, 8, -12); scene.add(rim);
    var sun = new T.DirectionalLight(0xffffff, 1.0); sun.position.set(6, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 60 }); scene.add(sun);
    bulbLight = new T.PointLight(0xffc870, 0, 14, 2); scene.add(bulbLight);
    floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .16 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    grid = new T.GridHelper(28, 20, 0xc3cfdf, 0xdbe3ee); scene.add(grid);
    orbit = new T.OrbitControls(cam, renderer.domElement); orbit.enableDamping = true; orbit.dampingFactor = .08; orbit.enablePan = false; orbit.enableZoom = true; orbit.autoRotateSpeed = .8;
    orbit.minDistance = 6; orbit.maxDistance = 80; orbit.addEventListener('start', function () { touched = true; goal = null; });
    info = document.createElement('div'); info.className = 'v-info'; v.appendChild(info); tools(v);
    var ray = new T.Raycaster(), down = null, el = renderer.domElement;
    el.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', function (e) {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      var b = el.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
      var hit = ray.intersectObjects(group.children, true).filter(function (h) { var o = h.object; while (o && !o.userData.info) o = o.parent; return h.object.visible && o; })[0];
      if (hit) { var o = hit.object; while (o && !o.userData.info) o = o.parent; info.textContent = o.userData.info; } else info.textContent = INTRO;
    });
    if (window.ResizeObserver) { var ro = new ResizeObserver(fit); $$('.visual').forEach(function (x) { ro.observe(x); }); }
    start();
    if (/debug/.test(location.search)) window.__dbg = function (x) { p = target = x; playing = false; };
    var last = 0, time = 0;
    renderer.setAnimationLoop(function (ts) {
      var dt = Math.min((ts - last) / 1000, .05); last = ts; time += dt * (calm ? .2 : 1);
      if (p < target) p = Math.min(target, p + dt / (calm ? 1 : (DUR[page] || 12))); else playing = false;
      if (anim) anim(p, time);
      group.traverse(function (o) { if (o.isSprite && !o.userData.glow) o.visible = showLabels && o.userData.want !== false; });
      note();
      if (goal) { var n = cam.position.distanceTo(orbit.target); n += (goal - n) * Math.min(1, dt * 10); cam.position.sub(orbit.target).setLength(n).add(orbit.target); if (Math.abs(n - goal) < .05) goal = null; }
      orbit.update(); renderer.render(scene, cam); placeTags();
    });
  }
})();
