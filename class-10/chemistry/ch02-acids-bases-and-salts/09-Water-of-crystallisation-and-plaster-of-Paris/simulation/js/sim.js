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
  var halfW = 7, halfH = 5, elev = .16, page = 'heat', p = 0, target = 0, playing = false, saltK = 'cuso4', popK = 'make', exK = 'hyd', exSel = 0, tempV = 25, tempShown = 25, phv = 7, phShown = 7;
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


  function lcd(w, h, parent, pos) {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); var cx = cv.getContext('2d'), tex = new T.CanvasTexture(cv), last = null;
    var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.copy(pos); (parent || group).add(m);
    return { set: function (a, b) { var s = a + '|' + b; if (s === last) return; last = s; cx.fillStyle = '#17352a'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#b8ffd0'; cx.font = '800 ' + Math.round(cv.height * (b ? .4 : .6)) + 'px system-ui'; cx.textBaseline = 'middle'; cx.fillText(a, 14, b ? cv.height * .3 : cv.height * .52); if (b) cx.fillText(b, 14, cv.height * .74); tex.needsUpdate = true; } };
  }
  function bunsen(x, by, parent) {
    var g = new T.Group(); g.position.set(x, by, 0); (parent || group).add(g); g.userData.info = 'Bunsen burner';
    var sv = group; group = g; lathe([[0, 0], [1.0, 0], [1.0, .12], [.6, .25], [.18, .5], [.16, .6], [0, .6]], A.base, V(0, 0, 0), 'Bunsen burner'); group = sv;
    put(new T.CylinderGeometry(.14, .14, 1.9, 20), A.steel, V(0, 1.5, 0), null, g); put(new T.CylinderGeometry(.23, .23, .4, 20), A.brass, V(0, .85, 0), null, g); put(new T.CylinderGeometry(.24, .24, .06, 20), A.ink, V(0, .85, 0), null, g).scale.set(1, 1, 1);
    var fo = new T.Mesh(new T.ConeGeometry(.34, 1.5, 28, 1, true), new T.MeshBasicMaterial({ color: 0xffa83a, transparent: true, opacity: .72, toneMapped: false, side: T.DoubleSide, depthWrite: false })), fi = new T.Mesh(new T.ConeGeometry(.15, .75, 20, 1, true), new T.MeshBasicMaterial({ color: 0x5ab0ff, transparent: true, opacity: .9, toneMapped: false, side: T.DoubleSide, depthWrite: false }));
    g.add(fo); g.add(fi); var gl = glowSprite('255,170,70', V(0, 3.3, 0), 2.6, g); gl.userData.glow = true;
    return { g: g, set: function (i, time) { var s = Math.max(.001, i), fl = 1 + .06 * Math.sin(time * 22) + .04 * Math.sin(time * 37); fo.visible = fi.visible = i > .02; gl.visible = i > .05; fo.scale.set(1, s * fl, 1); fo.position.y = 2.45 + .75 * s * fl; fi.scale.set(1, s, 1); fi.position.y = 2.45 + .37 * s; gl.material.opacity = .5 * i; bunsenLight.intensity = 0; } };
  }
  var bunsenLight = { intensity: 0 };
  function dropper(parent) { var g = new T.Group(); (parent || group).add(g); g.userData.info = 'Dropper with water'; lathe([[0, 0], [.04, 0], [.1, .35], [.16, .5], [.16, 2.0], [0, 2.0]], A.glassRod, V(0, 0, 0), null, g); put(geo.ball, B.cap, V(0, 2.45, 0), null, g).scale.set(.3, .46, .3); lathe([[0, .55], [.13, .55], [.13, 1.2], [0, 1.2]], liqMat(0x6ec0f0, .8), V(0, 0, 0), null, g); return g; }
  var HEAT = { st: '', wa: '' };
  var SALTH = {
    cuso4: { f: 'CuSO₄·5H₂O', n: 'Copper sulfate crystals', a: 'CuSO₄', hyd: '#2a7fd6', anh: '#eef0f3', blue: true },
    na2co3: { f: 'Na₂CO₃·10H₂O', n: 'Washing soda crystals', a: 'Na₂CO₃', hyd: '#e3eff6', anh: '#f6f6f2', blue: false }
  };
  // ── 1 · heating hydrated crystals ──
  SC.heat = function () {
    halfW = 6.4; halfH = 5.7; elev = .2; floorY = -4.0; camY = .9; var by = floorY, S = SALTH[saltK], i, xb = 1.4, yb = by + 3.3, R = .62, H = 4.1;
    put(geo.box, B.shelf, V(0, by + .1, 0), 'Bench').scale.set(10.5, .2, 4); put(geo.box, A.base, V(-3.6, by + .3, -.2), 'Stand base').scale.set(2.2, .22, 1.5); put(new T.CylinderGeometry(.09, .09, 8.4, 16), A.steel, V(-3.6, by + 4.4, -.2), 'Stand rod');
    var armX = (-3.6 + xb - .8) / 2; put(geo.box, A.steel, V(armX, yb + 2.5, -.1), 'Clamp arm').scale.set(Math.abs(xb - .8 + 3.6), .12, .22); put(geo.box, A.steel, V(xb - .72, yb + 2.5, -.1), 'Clamp').scale.set(.35, .5, .5);
    var tg = new T.Group(); tg.position.set(xb, yb, 0); tg.rotation.z = .32; group.add(tg); tg.userData.info = 'Boiling tube';
    var sv = group; group = tg; lathe(tubeProfile(R, H), glass(), V(0, 0, 0), 'Boiling tube'); group = sv;
    var cr = [], drops = [], mouth = V(xb - Math.sin(.32) * H, yb + Math.cos(.32) * H, 0);
    for (i = 0; i < 13; i++) { var cm = mat(S.hyd, { roughness: .15, clearcoat: .9, transparent: true, opacity: .95 }), c = put(geo.box, cm, V((rnd(i * 3) - .5) * .55, .22 + .2 * (i % 3), (rnd(i * 5) - .5) * .5), S.n, tg); var s = .24 + .09 * rnd(i); c.scale.set(s, s * .85, s * 1.1); c.rotation.set(rnd(i) * 2, rnd(i + 3) * 2, rnd(i + 7) * 2); cr.push({ m: c, cm: cm }); }
    var dm = liqMat(0x8fd1f2, .85); for (i = 0; i < 14; i++) { var d = put(geo.ball, dm, V(0, 0, 0), 'Water droplet (water of crystallisation)', tg); d.scale.setScalar(.05 + .03 * rnd(i)); d.userData = { th: .5 + rnd(i * 7) * 2.2, y: 2.2 + 1.7 * rnd(i * 3), i: i }; drops.push(d); }
    var steam = []; for (i = 0; i < 7; i++) { var sp = glowSprite('245,248,252', V(0, 0, 0), 1, null); steam.push(sp); }
    var bn = bunsen(xb, by, null), dr = dropper(); var wd = []; for (i = 0; i < 4; i++) { var w = put(geo.ball, liqMat(0x6ec0f0, .9), V(0, 0, 0), 'Drop of water'); w.scale.setScalar(.12); wd.push(w); }
    var hglow = glowSprite('255,160,60', V(xb, yb + .3, .2), 2.2, null); hglow.visible = false;
    call('Boiling tube', V(-1.9, by + 8.3), V(xb - .7, yb + 3.2)); call(S.n + ', ' + S.f, V(4.6, by + 6.9), V(xb + .1, yb + .5)); var tD = call('Water droplets: the water of crystallisation', V(-3.6, by + 9.2), V(xb - .8, yb + 2.6)), tW = call('White powder: ' + S.a, V(4.6, by + 5.6), V(xb + .1, yb + .4)); call('Bunsen burner', V(4.3, by + 1.3), V(xb + .3, by + 1.0)); var tDr = call('Dropper: a few drops of water', V(-3.6, by + 11.0), V(mouth.x, mouth.y + 1.4));
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var fI = t < .08 ? 0 : t < .13 ? seg(t, .08, .13) : t < .54 ? 1 : seg(t, .54, .6) > 0 ? 1 - seg(t, .54, .6) : 0; bn.set(fI, time);
      var dehMax = 0, rehMax = 0; cr.forEach(function (c, j) { var dh = seg(t, .14 + .012 * j, .42 + .012 * j), rh = seg(t, .84 + .006 * j, .92 + .006 * j), f = dh * (1 - rh); c.cm.color.copy(mixc(S.hyd, S.anh, f)); c.cm.opacity = S.blue ? .95 : .95 - .25 * f; var sc = 1 - (S.blue ? .12 : .35) * f; c.m.scale.y = (.24 + .09 * rnd(j)) * .85 * sc; dehMax = Math.max(dehMax, dh); rehMax = Math.max(rehMax, rh); });
      var nd = Math.round(14 * seg(t, .16, .45)), slide = seg(t, .5, .8); drops.forEach(function (d, j) { var u = d.userData; d.visible = j < nd && t < .9; var y = u.y - slide * (u.y - 1.4) * (.4 + .6 * rnd(j)); d.position.set(.55 * Math.cos(u.th), y, .55 * Math.sin(u.th)); });
      var st = (t > .16 && t < .62) ? 1 : 0; steam.forEach(function (s, j) { var u = (time * .3 + j / 7) % 1; s.visible = st > 0; s.position.set(mouth.x - u * .9, mouth.y + .3 + u * 2.2, 0); s.scale.setScalar(.5 + u * 1.3); s.material.opacity = .55 * (1 - u) * seg(t, .16, .24) * (1 - seg(t, .55, .62)); });
      var dp = seg(t, .62, .7), dpo = seg(t, .88, .95); dr.visible = t > .6 && t < .97; dr.position.set(mouth.x - .15, mouth.y + 2.6 - 1.2 * smooth(dp) * (1 - smooth(dpo)) + 1.2 * 0, 0); dr.rotation.z = 0;
      wd.forEach(function (w, j) { var q = seg(t, .72 + j * .035, .82 + j * .035); w.visible = q > 0 && q < 1; w.position.set(mouth.x - .15, mouth.y + 1.3 - q * q * 1.5, 0); });
      var hg = seg(t, .84, .88) * (1 - seg(t, .9, .98)); hglow.visible = hg > .01; hglow.material.opacity = .65 * hg; if (S.blue === false) hglow.visible = false;
      tD.show(nd > 3 && t < .9); tW.show(t > .5 && t < .82); tDr.show(t > .62 && t < .93);
      HEAT.st = t < .14 ? S.n + ' (' + S.f + ')' : t < .5 ? 'Heating: water is driven off' : t < .84 ? 'Anhydrous ' + S.a + (S.blue ? ' (white powder)' : ' (white powder)') : S.blue ? 'Blue again: ' + S.f : 'Water added';
      HEAT.wa = t < .14 ? (S.blue ? '5' : '10') + ' H₂O per formula unit' : t < .5 ? 'Losing water…' : t < .84 ? '0 H₂O' : 'Water taken back';
    };
  };

  // ── 2 · inside the crystal (slider driven) ──
  var INS = { n: 5, T: 25 };
  var WPA = [[-1.7, .9, .4], [-1.7, -.9, -.4], [.2, 1.8, .3], [.2, -1.8, -.3], [2.7, -2.3, 0]], WTH = [150, 190, 90, 105, 60];
  SC.inside = function () {
    halfW = 7.6; halfH = 5.0; elev = .1; floorY = -4.6; camY = 0; var i, cuM = mat('#2a7fd6', { roughness: .2, clearcoat: .9 }), U = new T.Group(); U.scale.setScalar(1.25); U.position.set(-1.0, 0, 0); group.add(U);
    var cu = put(geo.ball, cuM, V(0, 0, 0), 'Copper(II) ion, Cu²⁺', U); cu.scale.setScalar(.85); var so = ion('so4', U); so.position.set(2.7, 0, 0); so.scale.setScalar(1.1);
    var ws = [], bonds = [], steam = [];
    WPA.forEach(function (q, j) {
      var bp = V(q[0], q[1], q[2]), w = waterMol(bp.clone(), U, 1), center = j === 4 ? V(2.7, 0, 0) : V(0, 0, 0), dirOut = bp.clone().sub(center).normalize(); w.quaternion.setFromUnitVectors(V(0, -1, 0), j === 4 ? dirOut.clone().negate() : dirOut); w.userData.info = 'Water of crystallisation, H₂O'; w.userData.base = bp; w.userData.out = bp.clone().normalize();
      ws.push(w); steam.push(glowSprite('235,243,250', bp.clone(), 1.6, U));
      bonds.push(j < 4 ? rod(V(0, 0, 0), bp.clone().multiplyScalar(.78), .035, A.bond, U) : null);
    });
    var mc = new T.Group(); mc.position.set(6.2, -1.6, 0); group.add(mc); mc.userData.info = 'The crystal you can see'; var mcm = mat('#2a7fd6', { roughness: .15, clearcoat: .9, transparent: true, opacity: .95 });
    [[0, 0, 0, 1.0], [.7, -.4, .3, .7], [-.6, -.5, -.2, .6]].forEach(function (q, j) { var c = put(geo.box, mcm, V(q[0], q[1], q[2]), null, mc); c.scale.set(q[3], q[3] * .85, q[3] * 1.1); c.rotation.set(.4 + j, .5 + j * .6, .2 * j); });
    call('Cu²⁺ ion', V(-3.2, 3.7), V(-1.0, .9)); call('SO₄²⁻ ion', V(3.4, 3.7), V(2.4, .9)); var tW = call('Water of crystallisation, H₂O', V(-5.2, -3.0), V(-3.0, -1.2)), tS = call('Steam leaving the crystal', V(-4.6, 4.2), V(-2.0, 2.2)); call('The crystal you can see', V(6.2, 2.4), V(6.2, -.2));
    var key = $('.v-key'); if (key) key.textContent = 'Blue: Cu²⁺ · Yellow/red: SO₄²⁻ · Red/white: H₂O';
    var tp = 0; var ks = [];
    return function (t, time) {
      var dt = Math.min(.05, Math.max(0, time - tp)); tp = time; tempShown += (tempV - tempShown) * Math.min(1, dt * 3); var T0 = tempShown, left = 0;
      ws.forEach(function (w, j) { var k = smooth(seg(T0, WTH[j], WTH[j] + 45)); ks[j] = k; var b = w.userData.base, o = w.userData.out; w.position.set(b.x + o.x * k * 5, b.y + o.y * k * 5 + k * 2.2, b.z + o.z * k * 5); w.visible = k < .98; w.scale.setScalar(1 - .35 * k); if (k < .5) left++; if (bonds[j]) bonds[j].visible = k < .08; var s = steam[j]; s.visible = k > .02 && k < .98; s.position.copy(w.position); s.material.opacity = .6 * Math.sin(Math.PI * k); w.rotation.y = time * .3 * k; });
      var f = 1 - left / 5, col = mixc('#2a7fd6', '#e6e9ee', f); cuM.color.copy(col); mcm.color.copy(col); mc.rotation.y = time * .4; mc.scale.setScalar(1.45 * (1 - .25 * f));
      INS.n = left; INS.T = T0; tW.show(left > 1); tS.show(ks.some(function (k) { return k > .05 && k < .9; }));
    };
  };

  // ── 3 · plaster of Paris: make it, then set it ──
  var POPS = { st: '', T: '25 °C' };
  function makeScene() {
    halfW = 6.4; halfH = 5.0; elev = .36; floorY = -4.0; camY = 1.2; var by = floorY, i, dy = by + 4.28;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(10.5, .2, 4);
    var ring = put(new T.TorusGeometry(1.8, .07, 12, 48), A.steel, V(0, by + 4.2, 0), 'Tripod stand'); ring.rotation.x = Math.PI / 2;
    [0, 2.094, 4.188].forEach(function (a) { rod(V(Math.cos(a + .5) * 1.8, by + 4.2, Math.sin(a + .5) * 1.8), V(Math.cos(a + .5) * 2.3, by + .2, Math.sin(a + .5) * 2.3), .07, A.steel); });
    put(new T.CylinderGeometry(1.75, 1.75, .03, 40), mat(0x8a929c, { roughness: .6, clearcoat: 0 }), V(0, by + 4.22, 0), 'Wire gauze');
    var dish = lathe([[0, 0], [.9, 0], [1.4, .35], [1.55, .65], [1.6, .7], [1.5, .72], [1.35, .5], [.85, .1], [0, .1]], B.white, V(0, dy, 0), 'China dish');
    var lumps = []; for (i = 0; i < 7; i++) { var l = put(new T.DodecahedronGeometry(1, 0), mat(0xe9e7e0, { roughness: .6, clearcoat: .2 }), V((rnd(i * 3) - .5) * 1.5, dy + .45 + .12 * (i % 2), (rnd(i * 5) - .5) * 1.0), 'Gypsum lump, CaSO₄·2H₂O'); l.scale.setScalar(.34 + .12 * rnd(i)); l.rotation.set(rnd(i), rnd(i + 2) * 3, 0); lumps.push(l); }
    var pw = put(geo.ball, mat(0xe9dcb8, { roughness: .95, clearcoat: 0 }), V(0, dy + .2, 0), 'Plaster of Paris powder, CaSO₄·½H₂O'); pw.scale.set(.001, .001, .001);
    var steam = []; for (i = 0; i < 8; i++) steam.push(glowSprite('150,175,200', V(0, 0, 0), 1, null));
    var bn = bunsen(0, by, null), box = put(geo.box, A.base, V(5.0, by + 1.0, 0), 'Digital thermometer'); box.scale.set(1.9, 1.7, .8); var lc = lcd(1.7, .9, null, V(5.0, by + 1.2, .42)); put(new T.CylinderGeometry(.06, .06, 1, 12), A.steel, V(1.4, dy + .6, 0), null);
    sweep([V(4.1, by + 1.7, 0), V(3.0, by + 2.8, .2), V(1.9, dy + 2.2, .2), V(.9, dy + .9, .1)], function () { return .04; }, A.black, group, 'Thermometer cable'); put(new T.CylinderGeometry(.07, .07, 1.6, 12), A.glassRod, V(.9, dy + .15, .1), 'Probe');
    call('China dish', V(-3.2, by + 3.0), V(-1.4, dy + .3)); var tG = call('Gypsum, CaSO₄·2H₂O', V(-4.4, by + 7.4), V(-.5, dy + .8)), tP = call('Plaster of Paris, CaSO₄·½H₂O', V(-4.6, by + 9.0), V(0, dy + .5)), tS = call('Steam (the water that is driven off)', V(4.4, by + 8.6), V(.6, dy + 2.4)); call('Tripod stand and gauze', V(-4.4, by + 5.4), V(-1.8, by + 3.0)); call('Bunsen burner', V(-4.0, by + 1.2), V(-.6, by + 1.0)); call('Digital thermometer', V(5.0, by + 4.0), V(5.0, by + 2.0));
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var heat = t < .06 ? 0 : t < .08 ? seg(t, .06, .08) : t < .7 ? 1 : 1 - seg(t, .7, .76), T0 = 25 + 75 * smooth(seg(t, .06, .5)) - 20 * seg(t, .76, 1), conv = smooth(seg(t, .38, .68));
      bn.set(heat, time); lumps.forEach(function (l, j) { var s0 = .34 + .12 * rnd(j); l.scale.setScalar(Math.max(.001, s0 * (1 - conv))); l.visible = conv < .98; }); pw.scale.set(1.15 * conv + .001, .5 * conv + .001, .9 * conv + .001);
      var st = seg(t, .3, .4) * (1 - seg(t, .72, .8)); steam.forEach(function (s, j) { var u = (time * .3 + j / 8) % 1; s.visible = st > .02; s.position.set(Math.sin(j * 2) * .5 + u * .3, dy + 1.2 + u * 3.2, 0); s.scale.setScalar(1.2 + u * 2.2); s.material.opacity = .85 * (1 - u) * st; });
      lc.set(Math.round(T0) + ' °C'); POPS.T = Math.round(T0) + ' °C'; tG.show(conv < .6); tP.show(conv > .7); tS.show(st > .3);
      POPS.st = t < .08 ? 'Gypsum, CaSO₄·2H₂O' : conv < .1 ? 'Heating gypsum…' : conv < .95 ? 'Water leaves as steam' : 'Plaster of Paris, CaSO₄·½H₂O';
    };
  }
  function castScene() {
    halfW = 7.4; halfH = 4.2; elev = .26; floorY = -3.9; camY = -.8; var by = floorY, i;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(14, .2, 4.5);
    var bx = -5.2, bowl = lathe([[0, 0], [1.1, 0], [1.9, .8], [2.05, 1.5], [2.1, 1.55], [1.95, 1.57], [1.8, 1.2], [1.05, .15], [0, .15]], B.white, V(bx, by + .2, 0), 'Mixing bowl');
    var mound = put(geo.ball, mat(0xe9dcb8, { roughness: .95, clearcoat: 0 }), V(bx, by + .55, 0), 'Plaster of Paris powder'); mound.scale.set(1.2, .5, 1.2);
    var pm = mat(0xe3d09a, { roughness: .35, clearcoat: .5, transparent: true, opacity: .0, depthWrite: false }), paste = put(new T.CylinderGeometry(1.5, 1.2, 1, 36), pm, V(bx, by + .55, 0), 'Plaster paste'); paste.scale.y = .001;
    var jug = new T.Group(); jug.position.set(bx - 1.0, by + 4.6, 0); group.add(jug); jug.userData.info = 'Jug of water'; var sv = group; group = jug; lathe([[0, 0], [.7, 0], [.8, .1], [.8, 1.7], [.9, 1.8], [.8, 1.78], [0, 1.78]], glass(), V(0, 0, 0), 'Jug of water'); group = sv; lathe([[0, .05], [.66, .05], [.74, .12], [.74, 1.2], [0, 1.2]], liqMat(0x8fd1f2, .75), V(0, 0, 0), null, jug).renderOrder = 1;
    var stream = put(geo.rod, liqMat(0x8fd1f2, .8), V(0, 0, 0), null); stream.scale.set(.06, 1, .06);
    var stir = put(geo.rod, A.steel, V(bx, by + 2.0, 0), 'Stirring rod'); stir.scale.set(.06, 2.4, .06);
    // limb with a fractured bone
    var lx = 2.6, ly = by + 1.15, limb = put(new T.CylinderGeometry(.8, .8, 6.6, 36), mat(0xd98f78, { transparent: true, opacity: .38, roughness: .5, clearcoat: .2, depthWrite: false }), V(lx, ly, 0), 'Arm with a broken bone'); limb.rotation.z = Math.PI / 2; limb.renderOrder = 1;
    var boneM = mat(0xfaf6e8, { roughness: .35, clearcoat: .4 }), bA = new T.Group(), bB = new T.Group(); bA.position.set(lx - 1.5, ly, 0); bB.position.set(lx + 1.7, ly, 0); group.add(bA); group.add(bB); bA.userData.info = bB.userData.info = 'Broken bone';
    var a1 = put(new T.CylinderGeometry(.24, .24, 3.0, 20), boneM, V(0, 0, 0), null, bA); a1.rotation.z = Math.PI / 2; put(geo.ball, boneM, V(-1.5, 0, 0), null, bA).scale.set(.38, .38, .38); var b1 = put(new T.CylinderGeometry(.24, .24, 3.0, 20), boneM, V(0, 0, 0), null, bB); b1.rotation.z = Math.PI / 2; put(geo.ball, boneM, V(1.5, 0, 0), null, bB).scale.set(.38, .38, .38);
    var rings = []; for (i = 0; i < 9; i++) { var rm = mat(0xf1e8cf, { roughness: .6, clearcoat: .1 }), r = put(new T.TorusGeometry(.9, .13, 12, 40), rm, V(lx - 2.3 + i * .55, ly, 0), 'Plaster bandage'); r.rotation.y = Math.PI / 2; rings.push({ m: r, rm: rm }); }
    var cm = mat(0xf1e8cf, { roughness: .55, clearcoat: .1 }), cast = put(new T.CylinderGeometry(1.02, 1.02, 5.1, 40), cm, V(lx, ly, 0), 'Plaster cast (gypsum)'); cast.rotation.z = Math.PI / 2; cast.scale.set(.001, 1, .001);
    var warm = glowSprite('255,150,70', V(lx, ly + .2, .4), 3.6, null); warm.visible = false;
    call('Plaster of Paris powder', V(-6.6, by + 3.6), V(bx - .6, by + .9)); var tWt = call('Water poured in', V(-1.3, by + 6.8), V(bx - .6, by + 4.8)), tPs = call('Thick paste', V(-6.8, by + 2.0), V(bx, by + 1.0)); var tB = call('Broken bone', V(1.0, by + 5.4), V(lx - 1.5, ly + .2)), tR = call('Plaster-soaked bandage', V(5.0, by + 5.4), V(lx + 1.2, ly + 1.0)), tC = call('Hard cast: gypsum, CaSO₄·2H₂O', V(5.4, by + .9), V(lx + 1.5, ly - .8)), tH = call('Sets slightly warm', V(2.2, by + 6.3), V(lx, ly + 1.1));
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var pour = seg(t, .1, .3), tilt = smooth(seg(t, .08, .14)) * (1 - smooth(seg(t, .28, .34))); jug.rotation.z = -1.05 * tilt; jug.position.set(bx - 1.0 + .35 * tilt, by + 4.6 - .35 * tilt, 0); var lip = V(jug.position.x + 1.0 * Math.cos(1.05 * tilt) * .0 + .7 + .1, jug.position.y + 1.6 - 1.2 * tilt, 0);
      var top = by + .55; var open = t > .13 && t < .3; stream.visible = open; if (open) { var y0 = by + 3.1, len = Math.max(.05, y0 - top - .3); stream.scale.y = len; stream.position.set(bx - .3, y0 - len / 2, 0); }
      var mix = smooth(seg(t, .12, .38)); mound.scale.set(1.2 * (1 - mix * .85) + .001, .5 * (1 - mix * .9) + .001, 1.2 * (1 - mix * .85) + .001); paste.scale.y = Math.max(.001, .9 * smooth(seg(t, .14, .34))); paste.position.y = by + .5 + paste.scale.y / 2; pm.opacity = .97 * smooth(seg(t, .16, .3));
      var st = seg(t, .3, .42) * (1 - seg(t, .42, .46)); stir.position.set(bx + Math.cos(time * 5) * .7 * st, by + 1.9, Math.sin(time * 5) * .5 * st); stir.rotation.z = Math.cos(time * 5) * .12 * st; stir.visible = t > .28 && t < .46;
      var align = smooth(seg(t, .44, .56)); bB.position.set(lx + 1.7 - .0 * align, ly + .55 * (1 - align), 0); bB.rotation.z = .22 * (1 - align);
      rings.forEach(function (r, j) { var q = seg(t, .46 + j * .02, .52 + j * .02), done = smooth(seg(t, .7, .76)); r.m.visible = q > 0 && done < 1; r.m.scale.setScalar(.001 + q * 1); r.m.scale.x = q > 0 ? 1 : .001; });
      var cv = smooth(seg(t, .66, .76)); cast.scale.set(cv + .001, 1, cv + .001); cast.visible = cv > .01; var hard = smooth(seg(t, .72, .92)); cm.color.copy(mixc('#e8dcba', '#fbfaf6', hard)); cm.roughness = .6 - .25 * hard;
      var wm = seg(t, .72, .84) * (1 - seg(t, .86, .97)); warm.visible = wm > .01; warm.material.opacity = .55 * wm;
      tWt.show(open); tPs.show(t > .32 && t < .48); tB.show(t < .6); tR.show(t > .5 && t < .72); tC.show(t > .9); tH.show(wm > .2);
      POPS.st = t < .1 ? 'Dry plaster of Paris powder' : t < .32 ? 'Adding water' : t < .46 ? 'Stirring into a paste' : t < .7 ? 'Wrapping the broken bone' : t < .9 ? 'Setting (hardening)' : 'Hard cast of gypsum'; POPS.T = '—';
    };
  }
  SC.pop = function () { return popK === 'set' ? castScene() : makeScene(); };

  // ── 4 · examples and uses ──
  var EXH = [
    ['Blue vitriol', 'CuSO₄·5H₂O', 'Copper sulfate crystals have 5 water molecules for every CuSO₄. They are bright blue. Used in fungicide sprays and in electroplating.', 5],
    ['Washing soda', 'Na₂CO₃·10H₂O', 'Sodium carbonate crystals hold 10 water molecules per formula unit. They look colourless to pale. Used to soften hard water and wash clothes.', 10],
    ['Gypsum', 'CaSO₄·2H₂O', 'Gypsum is a soft white mineral with 2 waters per CaSO₄. Heating it gently gives plaster of Paris. Also used in cement and as a soil conditioner.', 2],
    ['Plaster of Paris', 'CaSO₄·½H₂O', 'One water molecule is shared between two CaSO₄ units. A white fine powder. It sets hard when mixed with water.', .5]
  ];
  var EXP = [
    ['Fracture cast', 'Plaster-soaked bandage sets hard and holds the broken bone in place so it can heal.'],
    ['Toys and statues', 'The wet paste is poured into a mould. It sets into a smooth hard shape.'],
    ['Ceiling decoration', 'Moulded plaster ornaments and cornices are fixed on ceilings and walls.'],
    ['Smooth walls', 'A thin layer fills cracks and gives a smooth surface before painting.'],
    ['Storage jar', 'POP absorbs moisture from air and slowly sets, so it is kept in a moisture-proof container.']
  ];
  var EXI = { name: '', formula: '', info: '' };
  var _ped; function PED() { return _ped || (_ped = mat(0x7f93ad, { roughness: .45, clearcoat: .3 })); }
  function pedestal(x, parent) { var g = new T.Group(); g.position.set(x, floorY, 0); (parent || group).add(g); lathe([[0, 0], [1.5, 0], [1.5, .12], [1.2, .2], [0, .2]], PED(), V(0, 0, 0), null, g); return g; }
  function crystalCluster(g, color, n, size) { var m = mat(color, { roughness: .12, clearcoat: .9, transparent: true, opacity: .93 }); for (var i = 0; i < n; i++) { var c = put(geo.box, m, V((rnd(i * 3) - .5) * 1.4, .55 + (rnd(i * 7)) * .35, (rnd(i * 5) - .5) * 1.0), null, g); c.scale.set(size * (.6 + rnd(i)), size * (.5 + rnd(i + 3) * .7), size * (.6 + rnd(i + 5))); c.rotation.set(rnd(i + 1), rnd(i + 2) * 3, rnd(i + 4)); } }
  SC.uses = function () {
    var grp = exK, items = [], cnt = grp === 'hyd' ? 4 : 5, sp = grp === 'hyd' ? 3.6 : 3.3, i;
    halfW = grp === 'hyd' ? 8.2 : 8.6; halfH = 3.9; elev = .16; floorY = -3.5; camY = -.6; exSel = Math.min(exSel, cnt - 1);
    put(geo.box, B.wood2, V(0, floorY - .12, 0), 'Display shelf').scale.set(grp === 'hyd' ? 17 : 18, .24, 4.2);
    for (i = 0; i < cnt; i++) {
      (function (i) {
        var x = (i - (cnt - 1) / 2) * sp, ped = pedestal(x), it = new T.Group(); it.position.y = .2; ped.add(it); items.push(it); var nm = grp === 'hyd' ? EXH[i][0] : EXP[i][0];
        it.userData.click = function () { exSel = i; refresh(); note(); }; it.userData.info = nm + ' (tap to select)';
        if (grp === 'hyd') {
          if (i === 0) crystalCluster(it, 0x2a7fd6, 7, .55);
          else if (i === 1) crystalCluster(it, 0xdfeef5, 7, .5);
          else if (i === 2) { var gm = mat(0xf4f1ea, { roughness: .55, clearcoat: .15 }); for (var k = 0; k < 4; k++) { var s = put(new T.DodecahedronGeometry(1, 0), gm, V((k - 1.5) * .45, .55 + (k % 2) * .25, (k % 2) * .2), null, it); s.scale.set(.5, .7 + .15 * k % 2, .5); s.rotation.set(k, k * 2, 0); } }
          else { put(geo.ball, B.powder, V(0, .35, 0), null, it).scale.set(1.2, .55, 1.0); put(geo.ball, B.powder, V(.5, .3, .4), null, it).scale.set(.6, .35, .5); }
        } else if (i === 0) { var r = put(new T.CylinderGeometry(.55, .55, 2.2, 30), mat(0xf5f1e6, { roughness: .5 }), V(0, .95, 0), null, it); r.rotation.z = Math.PI / 2; r.rotation.y = .4; [-.8, 0, .8].forEach(function (o) { put(new T.TorusGeometry(.56, .09, 10, 30), mat(0xe9e2cf, { roughness: .6 }), V(o, .95, 0), null, it).rotation.y = Math.PI / 2; }); }
        else if (i === 1) { var tm = mat(0xfaf8f2, { roughness: .35, clearcoat: .5 }); put(geo.ball, tm, V(0, .75, 0), null, it).scale.set(.7, .75, .6); put(geo.ball, tm, V(0, 1.7, 0), null, it).scale.setScalar(.5); [-.22, .22].forEach(function (o) { var e = put(geo.ball, tm, V(o, 2.35, 0), null, it); e.scale.set(.14, .45, .12); e.rotation.z = -o * 1.2; put(geo.ball, A.ink, V(o * .9, 1.8, .44), null, it).scale.setScalar(.06); }); }
        else if (i === 2) { var cm = mat(0xf7f3e8, { roughness: .45, clearcoat: .2 }); put(geo.box, cm, V(0, .35, 0), null, it).scale.set(2.3, .7, .9); for (var q = -2; q <= 2; q++) put(geo.ball, cm, V(q * .42, .85, .05), null, it).scale.set(.2, .26, .2); put(geo.box, cm, V(0, 1.15, 0), null, it).scale.set(2.3, .1, .9); }
        else if (i === 3) { put(geo.box, mat(0xf4f2ec, { roughness: .8, clearcoat: 0 }), V(0, 1.0, 0), null, it).scale.set(2.3, 2.0, .15); var tr = put(geo.box, A.steel, V(.5, 1.0, .18), null, it); tr.scale.set(1.0, .22, .05); put(geo.box, A.wood, V(.5, 1.18, .2), null, it).scale.set(.15, .2, .08); }
        else { lathe([[0, 0], [.9, 0], [1.0, .1], [1.0, 1.5], [.7, 1.7], [0, 1.7]], mat(0x5aa3d8, { roughness: .3, clearcoat: .8 }), V(0, 0, 0), 'Moisture-proof jar', it); put(new T.CylinderGeometry(.78, .78, .3, 32), A.red, V(0, 1.85, 0), null, it); put(geo.box, A.card, V(0, .85, .98), null, it).scale.set(.9, .6, .02); put(geo.ball, B.powder, V(0, .6, 0), null, it).scale.set(.6, .01, .6); }
        call(nm, V(x, floorY + (grp === 'hyd' ? 5.9 : 5.6)), V(x, floorY + 1.6));
      })(i);
    }
    var orb = new T.Group(), ow = []; group.add(orb); for (i = 0; i < 10; i++) { var w = waterMol(V(0, 0, 0), orb, .5); ow.push(w); }
    var key = $('.v-key'); if (key) key.textContent = grp === 'hyd' ? 'Orbiting water molecules = water of crystallisation per formula unit' : 'Tap an item to read about it';
    var tw = call('Water of crystallisation', V(0, floorY + 7.8), V(0, floorY + 4.2)), cur = 0;
    return function (t, time) {
      cur += (exSel - cur) * .12; var s = exSel, n = grp === 'hyd' ? EXH[s][3] : 0, x = (s - (cnt - 1) / 2) * sp;
      items.forEach(function (it, j) { var on = j === s; it.scale.setScalar(on ? 1.3 : 1); it.rotation.y = on ? time * .5 : Math.sin(time * .3 + j) * .15; });
      orb.position.set(x, floorY + 2.6, 0); orb.visible = grp === 'hyd';
      ow.forEach(function (w, j) { var show = grp === 'hyd' && (n >= 1 ? j < n : j < 1), a = time * .9 + j / Math.max(1, Math.max(n, 1)) * 6.283, R = 2.0; w.visible = show; w.position.set(Math.cos(a) * R, Math.sin(time * 1.2 + j) * .35 + .9, Math.sin(a) * R * .7); w.scale.setScalar(n === .5 ? .55 : .75); w.rotation.z = a; });
      tw.show(grp === 'hyd');
      if (grp === 'hyd') { EXI.name = EXH[s][0]; EXI.formula = EXH[s][1]; EXI.info = EXH[s][2]; } else { EXI.name = EXP[s][0]; EXI.formula = 'CaSO₄·½H₂O + 1½H₂O → CaSO₄·2H₂O'; EXI.info = EXP[s][1]; }
    };
  };

  // ── 5 · quiz scene ──
  SC['quiz-tab'] = function () {
    halfW = 5.6; halfH = 5.0; elev = .2; floorY = -3.6; camY = 0; var g = new T.Group(), i; group.add(g);
    var cm = mat(0x2a7fd6, { roughness: .12, clearcoat: .9, transparent: true, opacity: .95 }); var c = put(geo.box, cm, V(0, 0, 0), 'Blue crystal, CuSO₄·5H₂O', g); c.scale.set(2.4, 1.9, 2.0); c.rotation.set(.3, .5, .15);
    var ws = []; for (i = 0; i < 5; i++) ws.push(waterMol(V(0, 0, 0), g, .62));
    call('Hydrated copper sulfate, CuSO₄·5H₂O', V(0, floorY + 9.2), V(0, 1.4)); call('Water of crystallisation', V(-3.8, floorY + 1.6), V(-2.2, -1.0));
    return function (t, time) { g.rotation.y = time * .35; g.rotation.x = .12; ws.forEach(function (w, j) { var a = time * .8 + j * 1.2566, r = 2.9; w.position.set(Math.cos(a) * r, Math.sin(time + j) * .5 - .8, Math.sin(a) * r * .8); w.rotation.z = a; }); };
  };

  var TITLES = { heat: 'Heating hydrated crystals', inside: 'Inside a hydrated crystal', pop: 'Plaster of Paris', uses: 'Examples and uses', 'quiz-tab': 'Water of crystallisation' };
  var DUR = { heat: 22, pop: 18 };
  var HEATN = ['Blue crystals of hydrated copper sulfate in a boiling tube.', 'The burner is lit and the crystals start to heat.', 'Water vapour comes off and condenses as droplets on the cooler wall of the tube.', 'The crystals lose their water and turn into a white powder.', 'Cool the tube and add a few drops of water. The colour comes back.'];
  var HEATN2 = ['Crystals of washing soda, Na₂CO₃·10H₂O, in a boiling tube.', 'The burner is lit.', 'Water is driven off and condenses on the tube wall.', 'The crystals crumble to a white powder. There is no big colour change.', 'Adding water gives the crystals back. This salt is hydrated again.'];
  var MAKEN = ['Gypsum lumps, CaSO₄·2H₂O, in a china dish on a tripod.', 'Heat gently. Keep the temperature near 100 °C (373 K).', 'Steam leaves the gypsum. The lumps turn to powder.', 'Do not overheat. Too much heat drives off all the water.', 'Plaster of Paris, CaSO₄·½H₂O, a fine white powder.'];
  var SETN = ['Dry plaster of Paris powder in a bowl.', 'Water is added.', 'Stir into a smooth paste, then wrap it around the injured part.', 'The paste takes up water and starts to set. It warms slightly.', 'It has set into hard gypsum, CaSO₄·2H₂O. The bone is held still.'];
  function note() {
    var t = '', i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4;
    if (page === 'heat') { t = (saltK === 'cuso4' ? HEATN : HEATN2)[i]; setText('#hState', HEAT.st); setText('#hWater', HEAT.wa); }
    else if (page === 'inside') {
      var n = INS.n, f = n === 5 ? 'CuSO₄·5H₂O' : n === 0 ? 'CuSO₄ (anhydrous)' : 'CuSO₄·' + n + 'H₂O';
      t = n === 5 ? 'All 5 waters are in place. The crystal is blue. Drag the temperature slider up.' : n === 0 ? 'All the water has gone. The salt is white. Press Add water to bring it back.' : 'Water molecules are leaving the crystal one by one. The blue colour fades as they go.';
      setText('#iT', Math.round(INS.T) + ' °C'); setText('#iF', f); setText('#iCol', n === 5 ? 'Blue' : n === 0 ? 'White' : 'Pale blue'); setText('#tOut', Math.round(tempV) + ' °C');
    } else if (page === 'pop') { t = popK === 'make' ? MAKEN[i] : SETN[i]; setText('#pState', POPS.st); setText('#pTemp', POPS.T); }
    else if (page === 'uses') { t = 'Tap an object in the 3D view, or use the buttons.'; setText('#eName', EXI.name); setText('#eFormula', EXI.formula); setText('#eInfo', EXI.info); }
    else return;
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
    [['s', saltK], ['m', popK], ['g', exK], ['e', String(exSel)]].forEach(function (q) { $$('[data-' + q[0] + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + q[0]) === q[1])); }); });
    var tp = $('#temp'); if (tp) tp.value = tempV;
    $$('[data-e]').forEach(function (b) { var i = +b.dataset.e; b.hidden = i >= (exK === 'hyd' ? 4 : 5); b.textContent = exK === 'hyd' ? (EXH[i] ? EXH[i][0] : '') : EXP[i][0]; });
    var eq = $('#pEq'); if (eq) eq.textContent = popK === 'make' ? 'CaSO₄·2H₂O → CaSO₄·½H₂O + 1½H₂O' : 'CaSO₄·½H₂O + 1½H₂O → CaSO₄·2H₂O';
    var he = $('#hEq'); if (he) he.textContent = saltK === 'cuso4' ? 'CuSO₄·5H₂O ⇌ CuSO₄ + 5H₂O' : 'Na₂CO₃·10H₂O ⇌ Na₂CO₃ + 10H₂O';
  }
  function start(auto) {
    var hasTimeline = page === 'heat' || page === 'pop';
    p = 0; playing = hasTimeline && auto !== false; target = playing ? 1 : 0; tempShown = tempV; build(); refresh(); note();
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
  $('#temp').addEventListener('input', function () { tempV = +this.value; });
  var QZ = [
    ['Water of crystallisation is', ['water chemically held in the crystal', 'water on the surface of the crystal', 'water dissolved in the air'], 0],
    ['Hydrated copper sulfate is', ['blue', 'white', 'green'], 0],
    ['Heating blue copper sulfate crystals gives', ['white anhydrous CuSO₄', 'black copper oxide', 'copper metal'], 0],
    ['The formula of washing soda is', ['Na₂CO₃·10H₂O', 'NaHCO₃', 'CaCO₃'], 0],
    ['Gypsum has the formula', ['CaSO₄·2H₂O', 'CaSO₄·½H₂O', 'CaCO₃'], 0],
    ['Plaster of Paris is made by heating gypsum at about', ['100 °C (373 K)', '25 °C', '1000 °C'], 0],
    ['The formula of plaster of Paris is', ['CaSO₄·½H₂O', 'CaSO₄·2H₂O', 'CaSO₄'], 0],
    ['When plaster of Paris is mixed with water it', ['sets into hard gypsum', 'dissolves completely', 'burns'], 0],
    ['Plaster of Paris is stored in a moisture-proof container because', ['moisture would make it set', 'it is poisonous', 'it catches fire'], 0],
    ['One use of plaster of Paris is', ['casts for fractured bones', 'making vinegar', 'purifying water'], 0]
  ];
  var done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  QZ.forEach(function (q) { var c = q[1][q[2]], a = q[1].slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd(q[0].length * 7 + i) * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } q[1] = a; q[2] = a.indexOf(c); });
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.s) { saltK = d.s; start(); }
    if (d.m) { popK = d.m; start(); }
    if (d.g) { exK = d.g; exSel = 0; start(false); }
    if (d.e !== undefined) { exSel = +d.e; refresh(); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'water') { tempV = 25; refresh(); }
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
      if (hit) { var o = hit.object, c = hit.object; while (c && !c.userData.click) c = c.parent; if (c) { c.userData.click(); } while (o && !o.userData.info) o = o.parent; info.textContent = o.userData.info; } else info.textContent = INTRO;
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
