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
  var halfW = 7, halfH = 5, elev = .16, page = 'oxy', p = 0, target = 0, playing = false, oxyK = 'mg', watK = 'na', phOn = false, acidSel = 0, popOn = false, dispK = 'fe_cu', serI = 0, serZ = 'cu', phv = 7, phShown = 7;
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

  // ── shared materials ──
  var MM = {};
  function MT(k) {
    if (MM[k]) return MM[k];
    var d = { fe: [0x8e959e, { roughness: .28, clearcoat: .7 }], cu: [0xc8763f, { roughness: .24, clearcoat: .8 }], al: [0xd3d9df, { roughness: .26, clearcoat: .7 }], zn: [0xb5bcc5, { roughness: .3, clearcoat: .6 }], mg: [0xd6dbe0, { roughness: .22, clearcoat: .8 }],
      au: [0xe2b43a, { roughness: .2, clearcoat: .9 }], na: [0xc9cdd3, { roughness: .35, clearcoat: .4 }], ca: [0xd8d5cb, { roughness: .5, clearcoat: .2 }], ag: [0xe3e6ea, { roughness: .15, clearcoat: .9 }], wood: [0xb98a55, { roughness: .7, clearcoat: .1 }] }[k];
    return MM[k] = mat(d[0], d[1]);
  }
  function bubbleMat() { return MM.bub || (MM.bub = mat(0xffffff, { transparent: true, opacity: .9, roughness: .05, clearcoat: 0, depthWrite: false })); }
  function tubeLiq(x, y0, R, top, lm, parent) {
    var r = R - .1, g = new T.Group(); g.position.set(x, y0, 0); (parent || group).add(g);
    var bot = put(geo.ball, lm, V(0, R, 0), 'Solution', g); bot.scale.set(r, R - .03, r); bot.renderOrder = 1; var cyl = put(new T.CylinderGeometry(r, r, 1, 32), lm, V(0, 0, 0), 'Solution', g); cyl.renderOrder = 1;
    g.userData.set = function (t) { var h = Math.max(.01, t - R); cyl.scale.y = h; cyl.position.y = R + h / 2; }; g.userData.set(top); return g;
  }
  function boil(x, y0, R, H, parent) { lathe(tubeProfile(R, H), glass(), V(x, y0, 0), 'Test tube', parent); }

  // ── 1 · reaction with oxygen ──
  var OXY = {
    mg: { n: 'Magnesium ribbon', c: 'mg', end: 0xf4f2ea, glow: '255,255,255', flame: 1, prod: 'White powder: magnesium oxide, MgO', eq: '2Mg + O₂ → 2MgO', obs: ['A strip of magnesium ribbon is held with tongs.', 'It is held in the burner flame and heats up.', 'It catches fire and burns with a dazzling white flame.', 'The ribbon has turned into a white powder.', 'Magnesium oxide, MgO, is a basic oxide.'] },
    cu: { n: 'Copper foil', c: 'cu', end: 0x17181b, glow: null, flame: 0, prod: 'Black coating: copper(II) oxide, CuO', eq: '2Cu + O₂ → 2CuO', obs: ['A piece of copper foil is held with tongs.', 'It is heated in the flame.', 'It does not burn, but the surface glows red.', 'A black coating forms on the surface.', 'Copper(II) oxide, CuO, is black.'] },
    al: { n: 'Aluminium strip', c: 'al', end: 0xc3c8ce, glow: null, flame: 0, prod: 'Thin protective layer: Al₂O₃', eq: '4Al + 3O₂ → 2Al₂O₃', obs: ['An aluminium strip is held in tongs.', 'It is heated in the flame.', 'It does not burn.', 'Its surface is covered by a very thin oxide layer.', 'The layer of Al₂O₃ protects the metal underneath. It forms even in air.'] },
    na: { n: 'Sodium (small piece)', c: 'na', end: 0xf0e7c4, glow: '255,196,40', flame: 1, prod: 'White/yellowish solid: sodium oxide, Na₂O', eq: '4Na + O₂ → 2Na₂O', obs: ['A small piece of sodium (kept in kerosene) is wiped dry.', 'It is lit.', 'It burns with a bright yellow flame.', 'A white solid remains.', 'Sodium reacts so easily that it is stored under kerosene.'] },
    au: { n: 'Gold strip', c: 'au', end: 0xe2b43a, glow: null, flame: 0, prod: 'No change', eq: 'Au + O₂ → no reaction', obs: ['A gold strip is held in tongs.', 'It is heated in the flame.', 'Nothing happens.', 'It stays bright and shiny.', 'Gold does not react with oxygen, even when heated.'] }
  };
  var OXI = { st: '', pr: '' };
  SC.oxy = function () {
    var K = OXY[oxyK], by = -3.6, i; halfW = 4.9; halfH = 3.5; elev = .22; floorY = by; camY = -.9;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(14, .2, 4.5); var bn = bunsen(0, by, null), py = by + 3.5;
    var pm = mat(new T.Color(MT(K.c).color).getHex(), { roughness: .25, clearcoat: .7 }), pc = new T.Color(); pm.emissive = new T.Color(0xff3300); pm.emissiveIntensity = 0;
    var piece = put(geo.box, pm, V(0, py, 0), K.n, group); var mgR = oxyK === 'mg';
    if (oxyK === 'mg') piece.scale.set(2.2, .05, .4); else if (oxyK === 'na') piece.scale.set(.6, .6, .6); else piece.scale.set(1.7, .07, .8);
    var layer = put(geo.box, mat(0xffffff, { transparent: true, opacity: 0, depthWrite: false }), V(0, py, 0), 'Thin oxide layer', group); layer.scale.copy(piece.scale).multiplyScalar(1.12);
    var tg = new T.Group(); group.add(tg); tg.userData.info = 'Tongs'; var tl = put(geo.box, A.steel, V(3.6, py, 0), null, tg); tl.scale.set(6.4, .1, .22); var tl2 = put(geo.box, A.steel, V(1.6, py + .12, 0), null, tg); tl2.scale.set(2.2, .08, .2); tl2.rotation.z = -.05; put(geo.box, A.black, V(6.4, py, 0), null, tg).scale.set(1.4, .22, .3);
    var gl = glowSprite(K.glow || '255,255,255', V(0, py + .2, .5), 1, null); gl.material.blending = T.AdditiveBlending; gl.visible = false; var gl2 = glowSprite(K.glow || '255,255,255', V(0, py + .2, .5), 1, null); gl2.material.blending = T.AdditiveBlending; gl2.visible = false;
    var ash = []; for (i = 0; i < 8; i++) { var a = put(geo.ball, mat(oxyK === 'mg' ? 0xe6e1d0 : K.end, { roughness: .9, clearcoat: 0 }), V(0, 0, 0), 'Product', group); a.scale.setScalar(.14 + .08 * rnd(i)); a.visible = false; ash.push(a); }
    call('Tongs', V(5.2, by + 7.2), V(4.6, py)); call('Bunsen burner', V(-4.4, by + 1.2), V(-.6, by + 1.0)); call(K.n, V(-4.6, by + 7.0), V(-.4, py)); var tP = call(K.prod.split(':')[0], V(-4.6, by + 5.2), V(.2, py - .3)); tP.show(false); var tF = call(oxyK === 'na' ? 'Bright yellow flame' : 'Dazzling white flame', V(4.4, by + 8.4), V(.5, py + .8)); tF.show(false);
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var ig = seg(t, .04, .12) * (1 - seg(t, .82, .9)); bn.set(ig, time); var heat = seg(t, .12, .35), r = seg(t, .35, .7), bright = K.flame ? Math.sin(Math.PI * seg(t, .35, .75)) : 0;
      pc.set(MT(K.c).color); var endC = new T.Color(K.end); pm.color.copy(pc.clone().lerp(endC, oxyK === 'au' ? 0 : r)); pm.emissiveIntensity = oxyK === 'au' || oxyK === 'al' ? .0 : (K.flame ? 0 : .8 * heat * (1 - seg(t, .8, .95))) * (oxyK === 'cu' ? 1 : 0);
      if (oxyK === 'al') { layer.material.opacity = .45 * r; } else layer.visible = false;
      var sh = K.flame && oxyK === 'mg' ? 1 - .12 * r : 1; piece.scale.x = (oxyK === 'mg' ? 2.2 : oxyK === 'na' ? .6 : 1.7) * sh; if (oxyK === 'na') piece.scale.setScalar(.6 * (1 - .15 * r));
      gl.visible = gl2.visible = K.flame && bright > .02; gl.scale.setScalar(2.4 + 2 * bright + .2 * Math.sin(time * 40)); gl2.scale.setScalar(4.5 * bright + 1); gl.material.opacity = .9 * bright; gl2.material.opacity = .22 * bright; gl.position.y = gl2.position.y = py + .2;
      ash.forEach(function (a, j) { var u = seg(t, .55 + j * .02, .75 + j * .02); a.visible = (oxyK === 'mg' || oxyK === 'na') && u > 0; a.position.set((rnd(j) - .5) * 4.4, py - u * (py - by - .4) * (1 - .0) + .0, (rnd(j + 4) - .5) * .5); });
      tP.show(r > .6 && oxyK !== 'au'); tF.show(bright > .3);
      OXI.st = t < .1 ? K.n + ' held in the tongs' : t < .35 ? 'Heating…' : t < .7 ? (oxyK === 'au' || oxyK === 'al' ? 'No burning' : oxyK === 'cu' ? 'Surface glowing and blackening' : 'Burning') : 'Finished'; OXI.pr = t < .65 ? '—' : K.prod;
    };
  };

  // ── 2 · reaction with water ──
  var WAT = {
    na: { n: 'Sodium', c: 'na', rate: 36, eq: '2Na + 2H₂O → 2NaOH + H₂', rt: 'Very fast', sol: 'Sodium hydroxide (a base)', obs: ['A small piece of sodium is dropped into cold water.', 'It floats and darts about the surface.', 'It fizzes and melts into a ball. Hydrogen gas is released.', 'The reaction gives out so much heat that the hydrogen can catch fire.', 'A basic solution of sodium hydroxide, NaOH, is left.'] },
    ca: { n: 'Calcium', c: 'ca', rate: 16, eq: 'Ca + 2H₂O → Ca(OH)₂ + H₂', rt: 'Steady', sol: 'Calcium hydroxide (a base)', obs: ['A piece of calcium is dropped into cold water.', 'It sinks at first.', 'Hydrogen bubbles stick to it and make it float.', 'It reacts less violently than sodium and the hydrogen does not catch fire.', 'Calcium hydroxide, Ca(OH)₂, is formed. The water turns milky.'] },
    mg: { n: 'Magnesium', c: 'mg', rate: 6, eq: 'Mg + 2H₂O → Mg(OH)₂ + H₂', rt: 'Slow', sol: 'Magnesium hydroxide (a weak base)', obs: ['A piece of magnesium ribbon is put in hot water.', 'It does not react with cold water. In hot water it reacts slowly.', 'A few hydrogen bubbles stick to the ribbon.', 'The bubbles make it float.', 'Magnesium hydroxide, Mg(OH)₂, is formed.'] },
    cu: { n: 'Copper', c: 'cu', rate: 0, eq: 'Cu + H₂O → no reaction', rt: 'None', sol: 'Water stays neutral', obs: ['A piece of copper is put in water.', 'It is left for a while.', 'Nothing is seen.', 'No bubbles form.', 'Copper does not react with water, hot or cold. The same is true of silver and gold.'] }
  };
  var WI = { st: '', rt: '', sol: '' };
  SC.water = function () {
    var K = WAT[watK], by = -3.6, i, hot = watK === 'mg'; halfW = 5.2; halfH = 4.0; elev = .5; floorY = by; camY = -.6;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(12, .2, 4.5);
    var lm = liqMat(0x9fd3f2, .6), top = by + 4.6; var R = 3.0; var L = beaker(0, by + .2, R, 4.9, 4.5, lm, 'Beaker of water'); var surf = by + .2 + 4.5;
    var pm = MT(K.c), pcs = put(geo.ball, pm, V(0, surf, 0), K.n, group); pcs.scale.set(.5, .4, .5);
    var fire = glowSprite('255,190,50', V(0, surf, 0), 1.6, null); fire.visible = false;
    var bubs = []; for (i = 0; i < 40; i++) { var b = put(geo.ball, bubbleMat(), V(0, 0, 0), 'Hydrogen bubble', group); b.renderOrder = 3; b.scale.setScalar(.15 + .1 * rnd(i)); b.visible = false; bubs.push(b); }
    var steam = []; if (hot) for (i = 0; i < 6; i++) steam.push(glowSprite('160,185,205', V(0, 0, 0), 1, null));
    var tp = call(K.n, V(-4.6, by + 8.0), V(0, surf)), tH = call('Hydrogen bubbles', V(4.6, by + 7.2), V(.5, surf - 1.0)); call('Beaker of ' + (hot ? 'hot ' : '') + 'water', V(-4.4, by + 2.2), V(-R, by + 2.0)); var tFr = call('Hydrogen catches fire', V(4.4, by + 9.0), V(0, surf + .4)); tFr.show(false);
    var key = $('.v-key'); if (key) key.textContent = phOn ? 'Pink colour = phenolphthalein shows a base' : '';
    var clean = new T.Color(0x9fd3f2), pink = new T.Color(0xe2569b), milk = new T.Color(0xe4eef5);
    return function (t, time) {
      var r = seg(t, .12, .85), act = K.rate > 0 ? Math.min(1, seg(t, .1, .2)) * (1 - seg(t, .88, 1)) : 0, x = 0, y = surf, z = 0, shrink = 1;
      if (watK === 'na') { var a = time * 1.6; x = Math.cos(a * 1.7) * 1.7 * Math.sin(a * .6 + 1); z = Math.sin(a * 1.3) * 1.1; y = surf + .1; shrink = 1 - .85 * seg(t, .5, .95); pcs.rotation.y = time * 5; }
      else if (watK === 'ca') { var sink = 1 - seg(t, .2, .45); y = surf - 3.2 * sink + .1 * Math.sin(time * 3); x = Math.sin(time * .3) * .5; shrink = 1 - .4 * seg(t, .5, 1); }
      else if (watK === 'mg') { x = Math.sin(time * .5) * .8; y = surf - 2.0 * (1 - seg(t, .3, .6)) - 0; shrink = 1 - .15 * seg(t, .4, 1); }
      else { y = by + .9; x = .0; }
      var base = watK === 'mg' ? V(1.3, .12, .35) : V(.5, .4, .5); pcs.scale.set(base.x * shrink, base.y * shrink, base.z * shrink); pcs.position.set(x, y, z); if (watK === 'ca') pcs.position.y = y;
      var n = Math.round(40 * Math.min(1, K.rate / 36)) * (act > 0 ? 1 : 0); bubs.forEach(function (b, j) { var on = j < n && act > 0; b.visible = on; if (on) { var u = (time * (.5 + .4 * rnd(j)) + j / 40) % 1; var y0b = Math.min(pcs.position.y, surf - 1.6); b.position.set(pcs.position.x + (rnd(j * 3) - .5) * .9 * (1 + u), y0b + u * (surf + .1 - y0b), pcs.position.z + (rnd(j * 5) - .5) * .9); } });
      var fl = watK === 'na' && t > .3 && t < .75; fire.visible = fl; if (fl) { fire.position.set(pcs.position.x, pcs.position.y + .35, pcs.position.z); fire.material.opacity = .85 * (.6 + .4 * Math.sin(time * 30)); fire.scale.setScalar(1.3 + .2 * Math.sin(time * 25)); } tFr.show(fl);
      steam.forEach(function (s, j) { var u = (time * .25 + j / 6) % 1; s.position.set(Math.sin(j * 2 + time * .5) * 1.4, surf + .3 + u * 1.8, 0); s.scale.setScalar(1 + u * 1.5); s.material.opacity = .45 * (1 - u); });
      var eff = K.rate > 0 ? r : 0; if (phOn && K.rate > 0) lm.color.copy(clean.clone().lerp(pink, Math.min(1, eff * 1.5))); else lm.color.copy(clean.clone().lerp(watK === 'ca' ? milk : clean, eff));
      tH.show(n > 0 && act > 0); tp.show(true);
      WI.st = t < .1 ? 'Metal ready' : t < .88 ? (K.rate ? 'Reacting' : 'Nothing happens') : 'Finished'; WI.rt = K.rt; WI.sol = (t < .5 || K.rate === 0) ? (K.rate === 0 ? K.sol : 'Water') : K.sol;
    };
  };

  // ── 3 · reaction with dilute acid ──
  var ACID = [['Magnesium', 'mg', 40, 'Very fast', 'Mg + 2HCl → MgCl₂ + H₂'], ['Zinc', 'zn', 16, 'Steady', 'Zn + 2HCl → ZnCl₂ + H₂'], ['Iron', 'fe', 6, 'Slow', 'Fe + 2HCl → FeCl₂ + H₂'], ['Copper', 'cu', 0, 'None', 'Cu + HCl → no reaction']];
  var AI = { st: '', rate: '', pop: '', eq: '' };
  SC.acid = function () {
    var by = -3.6, i, xs = [-4.5, -1.5, 1.5, 4.5]; halfW = 7.2; halfH = 4.3; elev = .2; floorY = by; camY = -.2;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(16, .2, 4.5); var R = .8, H = 5.2;
    put(geo.box, A.wood, V(0, by + 1.55, 0), 'Test-tube rack').scale.set(12.4, .25, 2.2); put(geo.box, A.wood, V(0, by + .6, 0), null).scale.set(12.6, .2, 2.4); [-6.1, 6.1].forEach(function (x) { put(geo.box, A.wood, V(x, by + 1.05, 0), null).scale.set(.2, 1.6, 2.2); });
    var lms = [], strips = [], bub = [], liq = [];
    xs.forEach(function (x, k) {
      var y0 = by + 1.7; boil(x, y0, R, H); var lm = liqMat(0xcfe8f5, .6); lms.push(lm); liq.push(tubeLiq(x, y0 + .02, R, 3.7, lm));
      var st = put(geo.box, MT(ACID[k][1]), V(x, y0 + 1.6, 0), ACID[k][0] + ' strip', group); st.scale.set(.18, 1.9, .5); strips.push(st);
      var bs = []; for (i = 0; i < 24; i++) { var b = put(geo.ball, bubbleMat(), V(x, y0, 0), 'Hydrogen bubble', group); b.renderOrder = 3; b.scale.setScalar(.1 + .07 * rnd(i + k * 7)); b.visible = false; bs.push(b); } bub.push(bs);
      var tg = call(ACID[k][0], V(x, by + 8.4), V(x, y0 + 2.2)); st.userData.click = function () { acidSel = k; refresh(); }; st.userData.info = ACID[k][0] + ' in dilute HCl (tap to select)';
    });
    var sp = new T.Group(); group.add(sp); sp.userData.info = 'Burning splint'; var spr = put(geo.rod, A.wood, V(0, 0, 0), null, sp); spr.scale.set(.05, 2.8, .05); spr.rotation.z = .6; spr.position.set(.7, .8, 0); var fl = glowSprite('255,170,50', V(0, 0, 0), 1.3, sp); fl.position.set(0, 0, 0); var pop = glowSprite('255,240,160', V(0, 0, 0), 3.2, null); pop.material.blending = T.AdditiveBlending; pop.visible = false; var tPop = call('Pop sound: hydrogen!', V(5.0, by + 9.2), V(0, by + 7.0)); tPop.show(false);
    var key = $('.v-key'); if (key) key.textContent = 'Tap a strip to choose the tube for the pop test';
    return function (t, time) {
      var r = seg(t, .08, .3), ph = 0;
      ACID.forEach(function (A_, k) {
        var rate = A_[2], act = rate > 0 ? r : 0, x = xs[k], y0 = by + 1.7; strips[k].scale.y = 1.9 * (1 - (rate > 20 ? .4 : rate > 10 ? .2 : .06) * seg(t, .3, 1)); strips[k].position.y = y0 + 1.6 + (1.9 - strips[k].scale.y) / 2 * 0;
        var n = Math.round(24 * Math.min(1, rate / 40) + (rate > 0 ? 3 : 0)); bub[k].forEach(function (b, j) { var on = j < n && act > 0; b.visible = on; if (on) { var u = (time * (.5 + .5 * rnd(j)) * (.5 + rate / 40) + j / 24) % 1; b.position.set(x + (rnd(j * 3) - .5) * .7 * (1 - u * .3), y0 + .5 + u * 3.3, (rnd(j * 5) - .5) * .4); } });
        lms[k].color.copy(new T.Color(0xcfe8f5).lerp(new T.Color(k === 2 ? 0xc9dfae : 0xdcecf4), act * seg(t, .4, 1)));
      });
      var a = ACID[acidSel], tx = xs[acidSel]; sp.visible = popOn; if (popOn) { var arr = seg(t, .35, .55), px = tx + 2.6 * (1 - arr), py = by + 7.4 + 1.3 * (1 - arr); sp.position.set(px, py, 0); fl.material.opacity = .9; fl.scale.setScalar(1.0 + .2 * Math.sin(time * 28)); var bang = a[2] > 0 && t > .55 && t < .7; pop.visible = bang; if (bang) { pop.position.set(tx, by + 7.2, 0.4); pop.scale.setScalar(2 + 4 * seg(t, .55, .62)); pop.material.opacity = 1 - seg(t, .6, .7); } tPop.show(bang); ph = a[2] > 0 ? (t > .55 ? 2 : 1) : (t > .55 ? 3 : 1); } else tPop.show(false);
      AI.st = t < .08 ? 'Strips placed in dilute HCl' : t < .3 ? 'Reacting…' : 'Compare the bubbling'; AI.rate = a[0] + ': ' + a[3]; AI.pop = !popOn ? 'Not tested' : ph === 2 ? 'Pop! Gas is hydrogen' : ph === 3 ? 'No gas, no pop' : 'Bringing the splint…'; AI.eq = a[4];
    };
  };

  // ── 4 · displacement ──
  var DSP = {
    fe_cu: { m: 'Iron nail', mk: 'fe', s: 'Copper sulfate solution', c0: 0x3b8fe0, c1: 0xc9e3b8, i0: [0x1a5fb4, 'Cu²⁺'], i1: [0x7fc257, 'Fe²⁺'], dep: 0xb0612f, eq: 'Fe + CuSO₄ → FeSO₄ + Cu', obs: 'Brown copper coats the iron. The blue solution turns pale green.', ok: true },
    zn_cu: { m: 'Zinc strip', mk: 'zn', s: 'Copper sulfate solution', c0: 0x3b8fe0, c1: 0xeaf4f8, i0: [0x1a5fb4, 'Cu²⁺'], i1: [0xa6a4c8, 'Zn²⁺'], dep: 0xb0612f, eq: 'Zn + CuSO₄ → ZnSO₄ + Cu', obs: 'Brown copper coats the zinc. The blue colour fades to colourless.', ok: true },
    cu_fe: { m: 'Copper strip', mk: 'cu', s: 'Iron(II) sulfate solution', c0: 0xc9e3b8, c1: 0xc9e3b8, i0: [0x7fc257, 'Fe²⁺'], i1: [0xb0612f, 'Cu²⁺'], dep: 0x8e959e, eq: 'Cu + FeSO₄ → no reaction', obs: 'Nothing happens. Copper is less reactive than iron.', ok: false },
    cu_ag: { m: 'Copper strip', mk: 'cu', s: 'Silver nitrate solution', c0: 0xeaf4f8, c1: 0x7fb8ea, i0: [0xcdd3da, 'Ag⁺'], i1: [0x1a5fb4, 'Cu²⁺'], dep: 0xeef1f4, eq: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag', obs: 'Shiny silver crystals form on the copper. The solution turns blue.', ok: true }
  };
  var DI = { st: '', ob: '', eq: '' };
  SC.disp = function () {
    var K = DSP[dispK], by = -3.6, i, R = 2.6; halfW = 4.9; halfH = 4.0; elev = .2; floorY = by; camY = -.7;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(12, .2, 4.5); var lm = liqMat(K.c0, .62); beaker(0, by + .2, R, 5.0, 4.2, lm, 'Beaker of ' + K.s.toLowerCase()); var surf = by + .2 + 4.2;
    put(geo.rod, A.steel, V(-3.4, by + 4.4, 0), 'Stand rod', group).scale.set(.1, 8.4, .1); put(geo.box, A.base, V(-3.4, by + .3, 0), 'Stand base').scale.set(1.6, .2, 1.4); var arm = put(geo.rod, A.steel, V(-1.6, by + 8.4, 0), 'Clamp arm', group); arm.rotation.z = Math.PI / 2; arm.scale.set(.08, 3.6, .08);
    var holder = new T.Group(); group.add(holder); var th = rod(V(0, 0, 0), V(0, 3.2, 0), .035, A.black, holder), strip = put(geo.box, MT(K.mk), V(0, -1.4, 0), K.m, holder); strip.scale.set(.3, 2.8, 1.3); holder.position.set(0, by + 8.4 - 3.2, 0);
    var dm = mat(K.dep, { roughness: .55, clearcoat: .1 }), nods = []; for (i = 0; i < 18; i++) { var n = put(geo.ball, dm, V(0, 0, 0), 'Metal deposit', holder); n.scale.setScalar(.14 + .08 * rnd(i)); n.visible = false; n.position.set((rnd(i) > .5 ? 1 : -1) * .2, -.7 - rnd(i + 3) * 2.2, (rnd(i + 5) - .5) * 1.0); nods.push(n); }
    var m0 = mat(K.i0[0], { roughness: .15, clearcoat: .9 }), m1 = mat(K.i1[0], { roughness: .15, clearcoat: .9 }), ions0 = [], ions1 = [], N = 14;
    for (i = 0; i < N; i++) { var a = put(geo.ball, m0, V(0, 0, 0), K.i0[1] + ' ion', group); a.scale.setScalar(.2); ions0.push(a); var b = put(geo.ball, m1, V(0, 0, 0), K.i1[1] + ' ion', group); b.scale.setScalar(.2); b.visible = false; ions1.push(b); }
    call(K.m, V(-4.0, by + 8.6), V(-.1, by + 7.4)); var tN = tags[tags.length - 1]; call(K.s, V(4.6, by + 1.4), V(R, by + 1.8)); var tI0 = call(K.i0[1] + ' ions', V(-4.8, by + 3.6), V(-1.4, by + 2.6)), tI1 = call(K.i1[1] + ' ions', V(4.4, by + 6.0), V(1.2, by + 3.4)), tD = call(K.ok ? (K.mk === 'cu' ? 'Silver deposit' : 'Copper deposit') : 'No deposit', V(-4.0, by + 6.8), V(.2, by + 5.0)), tDt = tags[tags.length - 1];
    var key = $('.v-key'); if (key) key.textContent = '';
    var c0 = new T.Color(K.c0), c1 = new T.Color(K.c1);
    return function (t, time) {
      var dip = smooth(seg(t, .08, .22)), r = K.ok ? seg(t, .25, .92) : 0; holder.position.y = by + 8.4 - 3.2 + 0 - dip * 2.2 + (1 - dip) * 1.2; var depth = surf - (holder.position.y - 2.4);
      lm.color.copy(c0.clone().lerp(c1, r)); var nR = Math.round(r * N);
      ions0.forEach(function (a, j) { var u = j < nR ? 0 : 1; a.visible = u > 0; var ph = time * (.4 + .3 * rnd(j)) + j * 2.3; a.position.set(Math.cos(ph) * (R - .6) * (.4 + .6 * rnd(j + 2)), by + .9 + (rnd(j + 6)) * 3.0 + Math.sin(ph * 1.7) * .2, Math.sin(ph * 1.2) * (R - .8) * .6); });
      ions1.forEach(function (b, j) { var u = j < nR; b.visible = u; var ph = time * (.4 + .3 * rnd(j + 11)) + j * 1.7; b.position.set(Math.cos(ph) * (R - .8) * (.3 + .7 * rnd(j + 12)), by + .9 + rnd(j + 16) * 3.0 + Math.sin(ph * 1.5) * .2, Math.sin(ph) * (R - .8) * .6); });
      nods.forEach(function (n, j) { n.visible = K.ok && j < Math.round(r * 18) && dip > .9; });
      strip.scale.x = .2 + (K.ok ? .06 * r : 0); tI1.show(nR > 3); tD.show(K.ok && r > .3); tI0.show(nR < N - 2 || !K.ok); tN.to = V(0, holder.position.y - .4, 0); tDt.to = V(.25, holder.position.y - 1.6, 0);
      DI.st = t < .08 ? 'Strip ready, solution in the beaker' : t < .25 ? 'Lowering the strip into the solution' : t < .92 ? (K.ok ? 'Reacting…' : 'Waiting… nothing happens') : 'Finished'; DI.ob = t < .85 ? '—' : K.obs; DI.eq = K.eq;
    };
  };

  // ── 5 · reactivity series ──
  var SER = [
    ['K', 'Potassium', 0xc9ccd4, 'Burns very vigorously. Stored under kerosene.', 'Reacts violently with cold water.', 'Reacts violently (dangerous).'],
    ['Na', 'Sodium', 0xc7cbd1, 'Burns very vigorously. Stored under kerosene.', 'Reacts violently with cold water.', 'Reacts violently (dangerous).'],
    ['Ca', 'Calcium', 0xd5d2c8, 'Burns easily.', 'Reacts with cold water, less violently.', 'Reacts vigorously.'],
    ['Mg', 'Magnesium', 0xd0d6dc, 'Burns with a dazzling white flame.', 'Reacts with hot water.', 'Reacts vigorously.'],
    ['Al', 'Aluminium', 0xd3d9df, 'Protective oxide layer; burns as powder.', 'Reacts with steam.', 'Reacts steadily.'],
    ['Zn', 'Zinc', 0xb5bcc5, 'Burns on strong heating.', 'Reacts with steam.', 'Reacts steadily.'],
    ['Fe', 'Iron', 0x8e959e, 'Burns as a fine powder.', 'Reacts with steam.', 'Reacts slowly.'],
    ['Pb', 'Lead', 0x6c737c, 'Forms an oxide on heating.', 'No reaction.', 'Reacts very slowly.'],
    ['H', 'Hydrogen (reference)', 0xe8eef7, 'A gas, not a metal. It is put in the series for comparison.', 'Metals above H can displace hydrogen from dilute acids.', 'Metals below H cannot.'],
    ['Cu', 'Copper', 0xc8763f, 'Forms black CuO on heating.', 'No reaction.', 'No reaction.'],
    ['Hg', 'Mercury', 0xd6dce3, 'Forms an oxide on heating (poisonous).', 'No reaction.', 'No reaction.'],
    ['Ag', 'Silver', 0xe3e6ea, 'No reaction.', 'No reaction.', 'No reaction.'],
    ['Au', 'Gold', 0xe2b43a, 'No reaction.', 'No reaction.', 'No reaction (dissolves only in aqua regia).']
  ];
  var ZSET = { cu: 9, fe: 6, zn: 5, ag: 11, mg: 3 }, RS = { name: '', air: '', wat: '', acid: '', verd: '' };
  SC.series = function () {
    var by = -3.6, i, cnt = SER.length; halfW = 8.2; halfH = 4.6; elev = .2; floorY = by; camY = -.2; put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(17, .2, 4.2);
    var ps = [], sx = 1.22; SER.forEach(function (S, k) {
      var h = .7 + (cnt - 1 - k) * .42, x = (k - 6) * sx, pm = mat(S[2], { roughness: .3, clearcoat: .6 }); pm.emissive = new T.Color(0xffd23a); pm.emissiveIntensity = 0;
      var pl = put(geo.box, pm, V(x, by + .2 + h / 2, 0), S[1], group); pl.scale.set(1.0, h, 1.0); pl.userData.click = function () { serI = k; refresh(); }; pl.userData.info = S[1] + ' (tap to select)'; ps.push({ m: pl, pm: pm, h: h, x: x });
      var sp = tagSprite(S[0], group, V(x, by + .2 + h + .6, 0), .9); sp.userData.keep = true;
    });
    var key = $('.v-key'); if (key) key.textContent = 'Most reactive on the left · least reactive on the right';
    var ax = new T.Group(); group.add(ax); var am = mat(0x2e9b45, { roughness: .4 }), rm = mat(0xd22b2b, { roughness: .4 }), sh = put(geo.rod, am, V(0, 0, 0), null, ax), hd = put(new T.ConeGeometry(.22, .55, 16), am, V(0, 0, 0), null, ax);
    var tA = call('Most reactive', V(-7.0, by + 8.4), V(ps[0].x, by + ps[0].h + 1.0)), tB = call('Least reactive', V(7.0, by + 8.4), V(ps[12].x, by + ps[12].h + 1.0));
    return function (t, time) {
      ps.forEach(function (q, k) { q.pm.emissiveIntensity = k === serI ? .5 + .2 * Math.sin(time * 4) : (k === ZSET[serZ] ? .25 : 0); q.m.scale.x = q.m.scale.z = k === serI || k === ZSET[serZ] ? 1.12 : 1; });
      var a = ps[serI], b = ps[ZSET[serZ]], S = SER[serI], ok = serI < ZSET[serZ] && serI !== 8 && ZSET[serZ] !== 8, same = serI === ZSET[serZ];
      var p0 = V(a.x, by + .2 + a.h + 1.2, .8), p1 = V(b.x, by + .2 + b.h + 1.2, .8), mid = p0.clone().add(p1).multiplyScalar(.5); mid.y += 1.2; var d = p1.clone().sub(p0), L = d.length(); ax.visible = !same; ax.position.copy(p0); ax.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); sh.material = hd.material = ok ? am : rm; sh.scale.set(.07, Math.max(.1, L - .55), .07); sh.position.set(0, (L - .55) / 2, 0); hd.position.set(0, L - .275, 0);
      RS.name = S[1] + ' (' + S[0] + ')'; RS.air = S[3]; RS.wat = S[4]; RS.acid = S[5];
      var ZN = SER[ZSET[serZ]][1]; RS.verd = same ? 'Same metal: no change.' : serI === 8 || ZSET[serZ] === 8 ? 'Pick a metal (not hydrogen).' : ok ? S[1] + ' is above ' + ZN.toLowerCase() + ', so it displaces ' + ZN.toLowerCase() + ' from its salt solution.' : S[1] + ' is below ' + ZN.toLowerCase() + ', so there is no reaction.';
    };
  };
  // ── 6 · quiz scene ──
  SC['quiz-tab'] = function () {
    halfW = 5.6; halfH = 4.6; elev = .22; floorY = -3.4; camY = 0; var g = new T.Group(), i; group.add(g); boil(0, -2.2, 1.0, 4.6, g); var lm = liqMat(0x3b8fe0, .55); tubeLiq(0, -2.2, 1.0, 2.6, lm, g);
    var nl = put(geo.rod, MT('fe'), V(.1, .2, 0), 'Iron nail', g); nl.scale.set(.1, 3.0, .1); nl.rotation.z = .12; var bs = []; for (i = 0; i < 10; i++) { var b = put(geo.ball, bubbleMat(), V(0, 0, 0), 'Bubble', g); b.renderOrder = 3; b.scale.setScalar(.1); bs.push(b); }
    call('Metals react with oxygen, water, acids and salt solutions', V(0, 4.0), V(0, 2.6)); call('A more reactive metal displaces a less reactive one', V(0, -3.9), V(0, -1.6));
    return function (t, time) { g.rotation.y = time * .35; bs.forEach(function (b, j) { var u = (time * .4 + j / 10) % 1; b.position.set(Math.sin(j * 3) * .4, -1.2 + u * 2.4, Math.cos(j * 2) * .3); b.material.opacity = .8 * (1 - u * .4); }); };
  };

  var TITLES = { oxy: 'Metals with oxygen', water: 'Metals with water', acid: 'Metals with dilute acid', disp: 'Metals with salt solutions', series: 'The reactivity series', 'quiz-tab': 'Chemical properties of metals' };
  var DUR = { oxy: 18, water: 18, acid: 16, disp: 18 };
  var NWAT = null;
  function note() {
    var t = '', i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4;
    if (page === 'oxy') { t = OXY[oxyK].obs[i]; setText('#oState', OXI.st); setText('#oProd', OXI.pr); }
    else if (page === 'water') { t = WAT[watK].obs[i]; setText('#wState', WI.st); setText('#wRate', WI.rt); setText('#wSol', WI.sol); }
    else if (page === 'acid') { t = ['Four metal strips are placed in dilute hydrochloric acid.', 'Bubbles of hydrogen start to form.', 'Magnesium bubbles fastest. Copper does not bubble.', 'Compare how quickly each metal reacts.', 'More reactive metals give bubbles faster. Try the pop test.'][i]; setText('#aState', AI.st); setText('#aRate', AI.rate); setText('#aPop', AI.pop); setText('#aEq', AI.eq); }
    else if (page === 'disp') { t = ['A metal strip is held above a solution of a salt.', 'The strip is lowered into the solution.', 'Look at the strip and the colour of the solution.', 'Ions in the solution change.', DSP[dispK].obs][i]; setText('#dState', DI.st); setText('#dObs', DI.ob); setText('#dEq', DI.eq); }
    else if (page === 'series') { t = 'Tap a pillar or a button to pick a metal. Then choose a salt solution.'; setText('#rName', RS.name); setText('#rAir', RS.air); setText('#rWat', RS.wat); setText('#rAcid', RS.acid); setText('#rVerd', RS.verd); }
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

  var SERB = [['K', 0], ['Na', 1], ['Ca', 2], ['Mg', 3], ['Al', 4], ['Zn', 5], ['Fe', 6], ['Pb', 7], ['Cu', 9], ['Hg', 10], ['Ag', 11], ['Au', 12]];
  function refresh() {
    [['o', oxyK], ['w', watK], ['a', String(acidSel)], ['d', dispK], ['r', String(serI)], ['z', serZ]].forEach(function (q) { $$('[data-' + q[0] + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + q[0]) === q[1])); }); });
    var oe = $('#oEq'); if (oe) oe.textContent = OXY[oxyK].eq; var we = $('#wEq'); if (we) we.textContent = WAT[watK].eq;
    var ph = $('[data-c=phen]'); if (ph) ph.setAttribute('aria-pressed', String(phOn)); var po = $('[data-c=pop]'); if (po) po.setAttribute('aria-pressed', String(popOn));
  }
  function start(auto) {
    var hasTimeline = page !== 'series' && page !== 'quiz-tab';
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
  var QZ = [
    ['Magnesium ribbon burns in air with', ['a dazzling white flame', 'a green flame', 'no flame'], 0],
    ['Heated copper becomes coated with a black substance. It is', ['copper(II) oxide', 'copper sulfate', 'carbon'], 0],
    ['Sodium is stored under kerosene because it', ['reacts very easily with air and water', 'is a gas', 'is radioactive'], 0],
    ['Which metal does NOT react with water at all?', ['Copper', 'Sodium', 'Calcium'], 0],
    ['Sodium and water form hydrogen and', ['sodium hydroxide', 'sodium oxide', 'sodium chloride'], 0],
    ['A metal reacts with a dilute acid to give', ['a salt and hydrogen', 'a salt and water', 'a salt and carbon dioxide'], 0],
    ['Which gas burns with a pop sound?', ['Hydrogen', 'Oxygen', 'Carbon dioxide'], 0],
    ['Which metal reacts fastest with dilute HCl?', ['Magnesium', 'Iron', 'Zinc'], 0],
    ['An iron nail in copper sulfate solution becomes coated with a', ['brown deposit of copper', 'black deposit of carbon', 'white deposit of zinc'], 0],
    ['A more reactive metal ... a less reactive metal from its salt solution.', ['displaces', 'cannot displace', 'dissolves in'], 0],
    ['Which metal is the most reactive?', ['Potassium', 'Gold', 'Copper'], 0],
    ['Which metal is the least reactive?', ['Gold', 'Zinc', 'Iron'], 0]
  ];
  var done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  QZ.forEach(function (q) { var c = q[1][q[2]], a = q[1].slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd(q[0].length * 7 + i) * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } q[1] = a; q[2] = a.indexOf(c); });
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  $('#serBtns').innerHTML = SERB.map(function (s) { return '<button data-r="' + s[1] + '">' + s[0] + '</button>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.o) { oxyK = d.o; start(); }
    if (d.w) { watK = d.w; start(); }
    if (d.a !== undefined) { acidSel = +d.a; refresh(); }
    if (d.d) { dispK = d.d; start(); }
    if (d.r !== undefined) { serI = +d.r; refresh(); }
    if (d.z) { serZ = d.z; refresh(); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'phen') { phOn = !phOn; refresh(); }
    if (d.c === 'pop') { popOn = !popOn; if (popOn) { p = 0; target = 1; playing = true; } refresh(); }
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
