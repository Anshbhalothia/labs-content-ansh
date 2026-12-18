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
  var halfW = 7, halfH = 5, elev = .16, page = 'salt', p = 0, target = 0, playing = false, cellOn = false, volt = 4, phenOn = false, cellQ = 0, prod = 'naoh', testK = 'pop', phv = 7, phShown = 7;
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
    return { set: function (a, b) { var s = a + '|' + b; if (s === last) return; last = s; cx.fillStyle = '#17352a'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#b8ffd0'; cx.font = '800 ' + Math.round(cv.height * .42) + 'px system-ui'; cx.textBaseline = 'middle'; cx.fillText(a, 14, cv.height * .3); cx.fillText(b, 14, cv.height * .74); tex.needsUpdate = true; } };
  }
  // ── 1 · dissolving common salt ──
  SC.salt = function () {
    halfW = 7.2; halfH = 6.0; elev = .17; floorY = -3.7; camY = .6; var by = floorY, i, j, k, R = 2.7;
    var lm = liqMat(0xbfe0f3, .38); beaker(0, by, R, 5.4, 4.5, lm, 'Beaker of water'); put(geo.box, B.shelf, V(0, by - .08, 0), null).scale.set(6.4, .16, 4.4);
    var ions = [], sp = .86, ws = [];
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) for (k = -1; k <= 1; k++) {
      var isNa = (i + j + k + 3) % 2 === 0, g = ion(isNa ? 'na' : 'cl', group), n = ions.length, start = V(i * sp, by + 1.5 + j * sp * .0 + (j + 1) * sp * .86, k * sp), a = n * 2.399, rr = 1.0 + 1.25 * ((n * 5) % 7) / 7;
      g.scale.setScalar(.5); g.position.copy(start); g.userData.info = isNa ? 'Sodium ion, Na⁺' : 'Chloride ion, Cl⁻';
      ions.push({ g: g, start: start, end: V(Math.cos(a) * rr, by + 1.0 + ((n * 3) % 9) * .38, Math.sin(a) * rr), d: Math.hypot(i, j - .0, k), n: n, na: isNa });
    }
    ions.sort(function (x, y) { return y.d - x.d || x.n - y.n; }); ions.forEach(function (q, o) { q.t0 = .1 + .68 * o / 27; });
    for (i = 0; i < 24; i++) { var w = waterMol(V(0, 0, 0), group, .36); w.userData.q = ions[i]; w.userData.k = i; ws.push(w); }
    call('Sodium chloride crystal', V(-4.3, by + 2.8), V(-.8, by + 2.0)); call('Water', V(4.0, by + 4.9), V(1.8, by + 3.9)); var tNa = call('Na⁺ ion (surrounded by water)', V(-4.2, by + 5.9), V(-1.0, by + 3.2)), tCl = call('Cl⁻ ion (surrounded by water)', V(4.3, by + 1.0), V(1.4, by + 1.9));
    var key = $('.v-key'); if (key) key.textContent = 'Violet: Na⁺ · Green: Cl⁻ · Red/white: water';
    return function (t, time) {
      var free = 0; ions.forEach(function (q, o) {
        var s = smooth(seg(t, q.t0, q.t0 + .16)), pos = q.start.clone().lerp(q.end, s); if (s > .98) free++;
        pos.add(V(Math.sin(time * 1.1 + o) * .1 * s, Math.sin(time * 1.3 + o * 2) * .1 * s, Math.cos(time + o * 1.4) * .1 * s)); q.g.position.copy(pos); q.g.rotation.y = time * .4 + o; q.free = s;
      });
      ws.forEach(function (w) { var q = w.userData.q, a = time * .9 + w.userData.k * 1.7, s = q.free; w.visible = s > .8; w.position.set(q.g.position.x + Math.cos(a) * .62, q.g.position.y + Math.sin(a * .7) * .3, q.g.position.z + Math.sin(a) * .62); w.rotation.z = Math.sin(a) * .5; w.rotation.y = a; });
      SALT.free = free; lm.color.copy(mixc('#bfe0f3', '#cfe9f5', t)); tNa.show(free > 6); tCl.show(free > 10);
    };
  };
  var SALT = { free: 0 };

  // ── 2 · the chlor-alkali cell (interactive) ──
  var CELL = { gh: 0, gc: 0, pink: 0, on: false };
  SC.cell = function () {
    halfW = 8.4; halfH = 5.6; elev = .15; floorY = -4.0; camY = .8; var by = floorY, i, TW = 9.4, TD = 3.2, LH = 4.0, ay = by + .3;
    put(geo.box, B.shelf, V(0, by + .1, 0), 'Bench').scale.set(10.4, .2, 4.2);
    var tank = put(geo.box, glass(), V(0, ay + 2.5, 0), 'Glass tank (electrolysis cell)'); tank.scale.set(TW, 5, TD); tank.renderOrder = 2; tank.castShadow = false;
    put(geo.box, A.base, V(0, ay + .06, 0), null).scale.set(TW + .2, .12, TD + .2);
    var lmL = liqMat(0xcfe9f5, .32), lmR = liqMat(0xcfe9f5, .32), liqL = put(geo.box, lmL, V(-TW / 4 - .03, ay + .12 + LH / 2, 0), 'Brine (sodium chloride solution)'), liqR = put(geo.box, lmR, V(TW / 4 + .03, ay + .12 + LH / 2, 0), 'Brine near the cathode'); [liqL, liqR].forEach(function (l) { l.scale.set(TW / 2 - .1, LH, TD - .12); l.renderOrder = 1; l.castShadow = false; });
    var mem = put(geo.box, mat(0xe9d9a8, { transparent: true, opacity: .55, roughness: .8, clearcoat: 0, depthWrite: false }), V(0, ay + .12 + LH / 2, 0), 'Membrane (lets Na⁺ pass, keeps Cl₂ and NaOH apart)'); mem.scale.set(.08, LH, TD - .1);
    var xa = -3.0, xc = 3.0, ey = ay + 2.3;
    var anode = put(geo.box, mat(0xb9c2cc, { metalness: .5, roughness: .3, clearcoat: 0 }), V(xa, ey, 0), 'Anode (+), titanium'), cath = put(geo.box, mat(0x5b6470, { metalness: .5, roughness: .4, clearcoat: 0 }), V(xc, ey, 0), 'Cathode (−), steel'); [anode, cath].forEach(function (e) { e.scale.set(.9, 2.6, .14); });
    var gasHm = liqMat(0xf2f8ff, .55), gasCm = liqMat(0xc7e357, .6), tubes = [];
    [[xa, gasCm], [xc, gasHm]].forEach(function (c) {
      var x = c[0], g = new T.Group(); g.position.set(x, ay + .9, 0); group.add(g); g.userData.info = x < 0 ? 'Collecting tube for chlorine gas' : 'Collecting tube for hydrogen gas';
      var sv = group; group = g; lathe([[1.0, 0], [1.05, 0], [1.05, 3.6], [.9, 3.95], [.5, 4.1], [0, 4.15], [0, 4.05], [.45, 4.0], [.86, 3.85], [.98, 3.5], [1.0, 0]], glass(), V(0, 0, 0), g.userData.info); group = sv;
      var gm = put(new T.CylinderGeometry(.96, .96, 1, 36), c[1], V(0, 0, 0), 'Gas collected'); g.add(gm); gm.renderOrder = 1; gm.castShadow = false; tubes.push({ g: g, gm: gm, x: x });
    });
    // rods and wires to the supply
    [xa, xc].forEach(function (x) { put(new T.CylinderGeometry(.06, .06, 3.2, 12), A.steel, V(x, ay + 4.4, 0), null); });
    // power supply with clickable switch
    var ps = new T.Group(); ps.position.set(0, ay + 7.0, -.2); group.add(ps); ps.userData.info = 'DC power supply';
    put(geo.box, A.base, V(0, 0, 0), 'DC power supply', ps).scale.set(3.8, 1.5, 1.1); var lc = lcd(1.3, .8, ps, V(-.85, .1, .56));
    var lev = new T.Group(); lev.position.set(1.1, -.1, .56); ps.add(lev); put(new T.CylinderGeometry(.22, .22, .14, 24), A.steel, V(0, 0, 0), null, lev).rotation.x = Math.PI / 2; var lv = put(geo.rod, A.red, V(0, .32, .1), null, lev); lv.scale.set(.1, .66, .1);
    lev.userData.click = function () { cellOn = !cellOn; refreshCell(); }; lev.userData.info = 'Switch: click to turn the cell on or off';
    [-1.4, 1.4].forEach(function (x, j) { put(new T.CylinderGeometry(.14, .14, .3, 16), j ? A.black : A.red, V(x, .8, 0), null, ps); });
    sweep([V(-1.4, ay + 7.9, -.2), V(-2.3, ay + 8.3, -.2), V(xa - .3, ay + 7.4, 0), V(xa, ay + 6.2, 0)], function () { return .05; }, A.red, group, 'Red wire (to the anode, +)');
    sweep([V(1.4, ay + 7.9, -.2), V(2.3, ay + 8.3, -.2), V(xc + .3, ay + 7.4, 0), V(xc, ay + 6.2, 0)], function () { return .05; }, A.black, group, 'Black wire (to the cathode, −)');
    // particles
    var cl = [], na = [], oh = [], bc = [], bh = [];
    for (i = 0; i < 9; i++) { var c1 = ion('cl', group); c1.scale.setScalar(.4); c1.userData = { u: rnd(i + 1), y: ay + .9 + rnd(i * 3 + 2) * 2.8, z: -.9 + rnd(i * 7) * 1.8 }; cl.push(c1); var n1 = ion('na', group); n1.scale.setScalar(.4); n1.userData = { u: rnd(i + 20), y: ay + .9 + rnd(i * 5 + 4) * 2.8, z: -.9 + rnd(i * 11) * 1.8 }; na.push(n1); }
    for (i = 0; i < 10; i++) { var o = new T.Group(); group.add(o); atom('O', V(0, 0, 0), o); atom('H', V(.5, .35, 0), o); rod(V(0, 0, 0), V(.5, .35, 0), .06, A.bond, o); o.scale.setScalar(.45); o.userData = { x: 3.5 + rnd(i * 3) * 1.1, y: ay + .8 + rnd(i * 7) * 2.9, z: -.9 + rnd(i * 5 + 1) * 1.8, ph: i * 2 }; var hl = glowSprite('70,140,255', V(0, 0, 0), 2.2, o); hl.visible = false; o.userData.hl = hl; oh.push(o); }
    var bm1 = mat(0xdff3a0, { transparent: true, opacity: .75, roughness: .1, clearcoat: .8 }), bm2 = mat(0xffffff, { transparent: true, opacity: .7, roughness: .1, clearcoat: .8 });
    for (i = 0; i < 16; i++) { var b1 = put(geo.ball, bm1, V(0, 0, 0), 'Chlorine gas bubble, Cl₂'); b1.scale.setScalar(.1 + .05 * rnd(i)); b1.userData = { u: rnd(i * 13), dx: (rnd(i * 5 + 1) - .5) * .8, dz: (rnd(i * 9) - .5) * .5 }; bc.push(b1); var b2 = put(geo.ball, bm2, V(0, 0, 0), 'Hydrogen gas bubble, H₂'); b2.scale.setScalar(.1 + .05 * rnd(i + 7)); b2.userData = { u: rnd(i * 17), dx: (rnd(i * 3 + 2) - .5) * .8, dz: (rnd(i * 11) - .5) * .5 }; bh.push(b2); }
    call('Anode (+): Cl⁻ → Cl₂', V(-6.2, ay + 4.7), V(xa - .4, ay + 3.2)); call('Cathode (−): H₂ and NaOH', V(6.2, ay + 4.7), V(xc + .4, ay + 3.2)); call('Membrane', V(0, ay - .7), V(0, ay + 1.2)); call('Chlorine gas, Cl₂', V(-6.3, ay + 6.5), V(xa, ay + 4.6)); call('Hydrogen gas, H₂', V(6.3, ay + 6.5), V(xc, ay + 4.6)); call('Brine: NaCl solution', V(-5.8, ay + 1.0), V(-4.0, ay + 1.6)); var tOH = call('NaOH forms here', V(5.8, ay + 1.0), V(4.0, ay + 1.8)), tNa = call('Na⁺ moves through', V(0, ay + 5.6), V(0, ay + 3.4));
    var key = $('.v-key'); if (key) key.textContent = 'Violet: Na⁺ · Green: Cl⁻ · Blue glow: OH⁻';
    var ph = 0, tp = 0; function bubbles(list, x, rate, topY, time) { list.forEach(function (b, j) { var u = b.userData, f = ((u.u + time * (.25 + .2 * rate)) % 1); b.visible = rate > .02; b.position.set(x + u.dx * (.4 + f * .5), ay + .9 + f * (topY - ay - .9), u.dz); }); }
    return function (t, time) {
      var dt = Math.min(.05, Math.max(0, time - tp)); tp = time; var vOk = volt >= 2.2, rate = cellOn && vOk && cellQ < 20 ? Math.min(1, (volt - 2.0) / 3.5) : 0; cellQ = Math.min(20, cellQ + rate * 3.2 * dt); ph += dt * rate;
      var cur = rate * 0.45 * 1; lc.set(volt.toFixed(1) + ' V', cellOn && vOk ? (cur).toFixed(2) + ' A' : '0.00 A'); lev.rotation.z = cellOn ? -.55 : .55;
      var gl = 2.5 * cellQ / 20, top = ay + .9 + 4.05;
      tubes.forEach(function (tb) { tb.gm.scale.y = Math.max(.001, gl); tb.gm.position.y = 4.0 - gl / 2; tb.gm.visible = gl > .02; });
      bubbles(bc, xa, rate, top - gl, time); bubbles(bh, xc, rate, top - gl, time);
      cl.forEach(function (c, j) { var u = c.userData, f = (u.u + ph * .35) % 1; c.position.set(-.8 - f * 1.6, u.y, u.z); c.scale.setScalar(.4 * Math.max(.01, Math.sin(Math.PI * Math.min(1, f * 1.0)))); c.rotation.y = time + j; });
      na.forEach(function (n, j) { var u = n.userData, f = (u.u + ph * .3) % 1; n.position.set(-2.0 + f * 4.4, u.y, u.z); n.scale.setScalar(.4 * Math.max(.01, Math.sin(Math.PI * f))); n.rotation.y = time + j; });
      var nO = Math.round(10 * cellQ / 20); oh.forEach(function (o, j) { var u = o.userData; o.visible = j < nO; o.position.set(u.x + Math.sin(time + u.ph) * .1, u.y + Math.sin(time * 1.2 + u.ph) * .1, u.z); o.userData.hl.visible = o.visible; o.userData.hl.material.opacity = .4; });
      var pk = phenOn ? Math.min(1, cellQ / 8) : 0; lmR.color.copy(mixc('#cfe9f5', '#f0489e', pk)); lmR.opacity = .32 + .3 * pk; lmL.color.copy(mixc('#cfe9f5', '#e5f1b0', Math.min(1, cellQ / 20) * .6)); lmL.opacity = .32 + .1 * Math.min(1, cellQ / 20);
      CELL.gh = 20 * gl / 2.5; CELL.on = cellOn; CELL.rate = rate; tOH.show(cellQ > 1); tNa.show(rate > 0);
    };
  };
  function refreshCell() { $$('[data-c=sw]').forEach(function (b) { b.setAttribute('aria-pressed', String(cellOn)); b.textContent = cellOn ? '⏻ Switch OFF' : '⏻ Switch ON'; }); $$('[data-c=phen]').forEach(function (b) { b.setAttribute('aria-pressed', String(phenOn)); }); }

  // ── 3 · products and their uses ──
  var PRODS = {
    naoh: ['Sodium hydroxide, NaOH', 'Soap and detergents, paper making, textiles and artificial fibres, cleaning products', '70,140,255'],
    cl2: ['Chlorine, Cl₂', 'Bleaching powder, PVC plastic, disinfecting drinking water and swimming pools', '190,230,70'],
    h2: ['Hydrogen, H₂', 'Fuel, margarine from vegetable oils, ammonia for fertilisers', '235,240,255']
  };
  var ITEMS3 = {
    naoh: [['Soap', 'Soap: fats and oils are boiled with sodium hydroxide', function (g) { var b = put(geo.box, B.soap, V(0, .22, 0), null, g); b.scale.set(1.2, .42, .78); b.rotation.y = .3;[[.4, .75, .2, .18], [-.3, .95, .1, .24], [.1, 1.15, -.1, .14], [-.5, .6, .2, .12]].forEach(function (q) { put(geo.ball, B.bubble, V(q[0], q[1], q[2]), null, g).scale.setScalar(q[3]); }); }],
      ['Paper', 'Paper making: sodium hydroxide helps separate fibres from wood', function (g) { put(new T.CylinderGeometry(.55, .55, 1.0, 36), B.white, V(0, .5, 0), null, g); put(new T.CylinderGeometry(.18, .18, 1.02, 20), A.ink, V(0, .5, 0), null, g); var s = put(geo.box, B.white, V(.2, .02, .75), null, g); s.scale.set(.95, .03, .9); }],
      ['Detergent', 'Detergents and cleaners contain sodium hydroxide', function (g) { lathe([[0, 0], [.5, 0], [.55, .1], [.55, 1.0], [.4, 1.3], [.2, 1.45], [.2, 1.6], [0, 1.6]], B.blueP, V(0, 0, 0), null, g); put(new T.CylinderGeometry(.24, .24, .22, 20), B.white, V(0, 1.7, 0), null, g); var l = put(geo.box, B.white, V(0, .6, .55), null, g); l.scale.set(.6, .5, .03); }]],
    cl2: [['Bleaching powder', 'Bleaching powder is made from chlorine and slaked lime', function (g) { lathe([[0, 0], [.65, 0], [.7, .1], [.7, 1.15], [.62, 1.25], [.62, 1.35]], glass(), V(0, 0, 0), null, g); var m = put(geo.ball, B.powder, V(0, .55, 0), null, g); m.scale.set(.62, .5, .62); put(new T.CylinderGeometry(.66, .66, .16, 28), A.steel, V(0, 1.45, 0), null, g); }],
      ['PVC pipe', 'PVC plastic is made using chlorine', function (g) { var m = mat(0xdfe3e8, { roughness: .4 }); put(new T.CylinderGeometry(.38, .38, 1.6, 28), m, V(-.4, .8, 0), null, g); var h = put(new T.CylinderGeometry(.38, .38, 1.2, 28), m, V(.2, 1.6, 0), null, g); h.rotation.z = Math.PI / 2; put(geo.ball, m, V(-.4, 1.6, 0), null, g).scale.setScalar(.4); var d = put(new T.CylinderGeometry(.27, .27, .02, 24), A.ink, V(-.4, .01, 0), null, g); put(new T.CylinderGeometry(.27, .27, .02, 24), A.ink, V(.8, 1.6, 0), null, g).rotation.z = Math.PI / 2; }],
      ['Clean water', 'Chlorine kills germs in drinking water and swimming pools', function (g) { lathe([[0, 0], [.5, 0], [.64, 1.3], [.6, 1.3], [.47, .1], [0, .1]], glass(), V(0, 0, 0), null, g); lathe([[0, .12], [.45, .12], [.56, 1.0], [0, 1.0]], liqMat(0x8fd1f2, .6), V(0, 0, 0), null, g).renderOrder = 1; }]],
    h2: [['Balloon', 'Hydrogen is a very light gas and a clean fuel (used in rockets)', function (g) { var b = put(geo.ball, mat(0xe23b3b, { roughness: .15, clearcoat: 1 }), V(0, 1.45, 0), null, g); b.scale.set(.68, .82, .68); put(new T.ConeGeometry(.1, .2, 12), A.red, V(0, .62, 0), null, g).rotation.x = Math.PI; rod(V(0, .6, 0), V(0, .08, 0), .012, A.ink, g); put(new T.CylinderGeometry(.18, .18, .1, 16), A.ink, V(0, .05, 0), null, g); }],
      ['Margarine', 'Hydrogen turns vegetable oils into solid fat (margarine)', function (g) { put(new T.CylinderGeometry(.72, .66, .6, 36), mat(0xf4d03f, { roughness: .4 }), V(0, .3, 0), null, g); put(new T.CylinderGeometry(.74, .74, .14, 36), B.white, V(0, .67, 0), null, g); }],
      ['Fertiliser', 'Hydrogen is used to make ammonia for fertilisers', function (g) { var s = put(geo.box, mat(0xd9c8a0, { roughness: .9, clearcoat: 0 }), V(0, .7, 0), null, g); s.scale.set(1.1, 1.4, .62); var l = put(geo.box, mat(0x3f9d3a), V(0, .75, .32), null, g); l.scale.set(.8, .6, .02); put(geo.box, mat(0xc7b68a, { roughness: .9, clearcoat: 0 }), V(0, 1.44, 0), null, g).scale.set(1.1, .1, .62); }]]
  };
  SC.uses = function () {
    halfW = 9.4; halfH = 4.7; elev = .2; floorY = -4.0; camY = -.2; var by = floorY, cols = [], keys = ['naoh', 'cl2', 'h2'], xs = [-6.2, 0, 6.2];
    keys.forEach(function (k, ci) {
      var cg = new T.Group(); cg.position.set(xs[ci], 0, 0); group.add(cg); var tm = mat(0xf7f9fc, { roughness: .5, clearcoat: .4 });
      put(new T.CylinderGeometry(3.0, 3.1, .3, 56), tm, V(0, by + .15, 0), PRODS[k][0], cg);
      var mol = new T.Group(); mol.position.set(0, by + 5.3, 0); cg.add(mol); mol.userData.info = PRODS[k][0];
      if (k === 'naoh') { var n = ion('na', mol); n.position.x = -.8; n.scale.setScalar(1.0); var o = ionGroup('OH'); mol.add(o); o.position.x = .9; o.scale.setScalar(1.1); }
      else if (k === 'cl2') { atom('Cl', V(-.5, 0, 0), mol, 1); atom('Cl', V(.5, 0, 0), mol, 1); }
      else { mol.scale.setScalar(2.1); atom('H', V(-.2, 0, 0), mol, 1.4); atom('H', V(.2, 0, 0), mol, 1.4); }
      var gl = glowSprite(PRODS[k][2], V(0, by + 5.3, -.2), 4.2, cg); tagSprite(PRODS[k][0], cg, V(0, by + 7.0, .2), .9);
      var items = ITEMS3[k].map(function (it, j) { var ig = new T.Group(); ig.position.set(-1.85 + j * 1.85, by + .3, .1); cg.add(ig); it[2](ig); ig.userData.info = it[1]; tagSprite(it[0], cg, V(-1.85 + j * 1.85, by - .75, 1.4), .62); return ig; });
      cols.push({ k: k, g: cg, mol: mol, gl: gl, items: items, tm: tm, h: 0 });
    });
    var key = $('.v-key'); if (key) key.textContent = 'Tap an object to read what it is used for';
    var lt = 0;
    return function (t, time) {
      var dt = Math.min(.05, Math.max(0, time - lt)); lt = time;
      cols.forEach(function (c, ci) {
        var on = c.k === prod ? 1 : 0; c.h += (on - c.h) * Math.min(1, dt * 6); c.g.scale.setScalar(.88 + .12 * c.h); c.g.position.y = c.h * .15; c.tm.color.copy(mixc('#dbe2ec', '#fff0b8', c.h));
        c.mol.rotation.y = time * (.5 + .8 * c.h); c.mol.position.y = by + 5.3 + Math.sin(time * 1.4 + ci) * .15; c.gl.material.opacity = .15 + .55 * c.h; c.gl.visible = true;
        c.items.forEach(function (ig, j) { ig.rotation.y = on ? time * .7 + j : ig.rotation.y * .92; ig.position.y = by + .3 + (on ? .08 + Math.sin(time * 2 + j) * .05 : 0); });
      });
    };
  };

  // ── 4 · tests for the products ──
  function flameSprite(parent, pos) { var g = glowSprite('255,150,40', pos, 1.3, parent); return g; }
  SC.test = function () {
    halfW = 7.2; halfH = 6.0; elev = .15; floorY = -4.0; camY = .8; var by = floorY, i;
    put(geo.box, B.shelf, V(0, by + .1, 0), 'Bench').scale.set(10.5, .2, 4);
    var stand = function (x) { put(geo.box, A.base, V(x, by + .3, -.3), 'Stand base').scale.set(2.4, .2, 1.6); put(new T.CylinderGeometry(.09, .09, 8, 14), A.steel, V(x - .8, by + 4.3, -.3), 'Stand rod'); };
    if (testK === 'pop') {
      stand(-1.5); put(geo.box, A.steel, V(-.4, by + 6.0, -.3), 'Clamp arm').scale.set(2.2, .12, .2);
      var tb = new T.Group(); tb.position.set(0, by + 3.2, 0); group.add(tb); tb.userData.info = 'Test tube full of hydrogen gas';
      var sv = group; group = tb; var tp = tubeProfile(.8, 3.6); lathe(tp, glass(), V(0, 0, 0), 'Test tube of hydrogen'); group = sv; tb.rotation.x = Math.PI; tb.position.y = by + 6.7;
      var gas = put(new T.CylinderGeometry(.7, .7, 3.4, 28), liqMat(0xeaf4ff, .45), V(0, by + 5.0, 0), 'Hydrogen gas'); gas.renderOrder = 1;
      var sp = new T.Group(); group.add(sp); sp.userData.info = 'Burning splint'; var st = put(new T.CylinderGeometry(.05, .05, 3, 10), A.wood, V(0, -1.5, 0), null, sp); var fl = glowSprite('255,150,40', V(0, .2, 0), 1.2, sp); var fl2 = put(geo.ball, mat(0xffb030, { emissive: 0xff7a10, roughness: .6 }), V(0, .1, 0), null, sp); fl2.scale.set(.1, .22, .1);
      var flash = glowSprite('255,240,160', V(0, by + 2.6, 0), 1, group); flash.visible = false;
      call('Test tube of hydrogen (mouth down)', V(-4.2, by + 4.0), V(-.7, by + 4.6)); call('Burning splint', V(4.0, by + 1.0), V(.9, by + 1.4)); var tP = call('“Pop” sound: hydrogen burns', V(4.4, by + 5.6), V(0, by + 2.6));
      return function (t) { var a = smooth(seg(t, .15, .5)), x = 2.6 - 2.6 * a; var y = by + 0.6 + 1.8 * a; sp.position.set(a < 1 ? x * 0.9 : 0, y, 0); sp.rotation.z = -.5 + .5 * a; var pop = seg(t, .5, .62); flash.visible = pop > 0 && pop < 1; flash.scale.setScalar(1 + 6 * pop); flash.material.opacity = 1 - pop; gas.visible = t < .55; gas.material.opacity = .45 * (1 - seg(t, .5, .6)); fl.scale.setScalar(1.2 + .2 * Math.sin(t * 90)); tP.show(t > .5); TST.res = t > .55 ? 'Burns with a pop sound: hydrogen' : '—'; };
    }
    if (testK === 'bleach') {
      var jar = new T.Group(); jar.position.set(0, by + .2, 0); group.add(jar); jar.userData.info = 'Gas jar of chlorine';
      var sv2 = group; group = jar; lathe([[0, 0], [1.3, 0], [1.35, .1], [1.35, 3.8], [1.45, 3.85], [1.45, 3.95], [1.25, 3.95], [1.25, .15], [0, .15]], glass(), V(0, 0, 0), 'Gas jar of chlorine'); group = sv2;
      var cg = put(new T.CylinderGeometry(1.24, 1.24, 3.6, 36), liqMat(0xc4e04a, .5), V(0, by + 2.1, 0), 'Chlorine gas (greenish-yellow)'); cg.renderOrder = 1;
      var lid = put(new T.CylinderGeometry(1.5, 1.5, .1, 36), A.steel, V(0, by + 4.3, 0), 'Lid'); lid.visible = true; lid.position.set(2.4, by + .3, 0); lid.rotation.x = .1;
      var strip = new T.Group(); group.add(strip); strip.userData.info = 'Damp blue litmus paper'; var sm = mat(0x3a5bd0, { roughness: .9, clearcoat: 0 }); var sb = put(geo.box, sm, V(0, -1.0, 0), null, strip); sb.scale.set(.4, 2.2, .03); put(geo.box, A.wood, V(0, .6, 0), null, strip).scale.set(.1, 1.6, .1);
      call('Gas jar of chlorine (greenish-yellow gas)', V(-4.2, by + 3.8), V(-1.1, by + 3.0)); call('Damp blue litmus paper', V(4.2, by + 6.4), V(.3, by + 5.6)); var tB = call('Turns red, then is bleached white', V(4.4, by + 2.2), V(0, by + 3.3));
      return function (t) { var a = smooth(seg(t, .12, .42)); strip.position.set(0, by + 7.3 - 3.0 * a, 0); sm.color.copy(t < .45 ? mixc('#3a5bd0', '#d83a3a', seg(t, .4, .55)) : mixc('#d83a3a', '#f6f3ea', seg(t, .62, .85))); lid.visible = t < .1; cg.material.opacity = .5; tB.show(t > .6); TST.res = t > .85 ? 'Litmus turns red, then white: chlorine bleaches' : t > .5 ? 'Litmus turns red…' : '—'; };
    }
    var bk = new T.Group(); bk.position.set(0, by + .2, 0); group.add(bk); var lm = liqMat(0xe7f1f7, .4), sv3 = group; group = bk; var L = beaker(0, 0, 2.0, 4.2, 3.0, lm, 'Beaker of sodium hydroxide solution'); group = sv3;
    var dr = new T.Group(); group.add(dr); dr.userData.info = 'Dropper with phenolphthalein'; lathe([[0, 0], [.04, 0], [.1, .35], [.16, .5], [.16, 2.0], [0, 2.0]], A.glassRod, V(0, 0, 0), null, dr); put(geo.ball, B.cap, V(0, 2.45, 0), null, dr).scale.set(.3, .46, .3);
    var drops = []; for (i = 0; i < 3; i++) { var d = put(geo.ball, mat(0xf0489e, { transparent: true, opacity: .9, roughness: .1 }), V(0, 0, 0), 'Drop of phenolphthalein'); d.scale.setScalar(.12); drops.push(d); }
    call('Sodium hydroxide solution (colourless)', V(-4.0, by + 1.0), V(-1.5, by + 1.6)); call('Dropper: phenolphthalein indicator', V(4.2, by + 6.4), V(.4, by + 6.0)); var tPk = call('Turns pink: the solution is basic', V(4.2, by + 2.0), V(1.0, by + 2.4));
    return function (t, time) { var sq = Math.sin(Math.PI * seg(t, .1, .22)); dr.position.set(0, by + 5.0 + .2 * sq, 0); dr.children[1].scale.y = .46 - .1 * sq; drops.forEach(function (d, j) { var q = seg(t, .12 + j * .06, .26 + j * .06); d.visible = q > 0 && q < 1; d.position.set(0, by + 4.9 - q * q * 1.6, 0); }); var c = seg(t, .3, .6); lm.color.copy(mixc('#e7f1f7', '#f0489e', c)); lm.opacity = .4 + .3 * c; tPk.show(t > .6); TST.res = t > .6 ? 'Pink colour: NaOH is a base' : '—'; };
  };
  var TST = { res: '—' };
  SC['quiz-tab'] = function () {
    halfW = 6.2; halfH = 5.0; elev = .22; floorY = -3.4; var lat = new T.Group(), i, j, k; group.add(lat);
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) for (k = -1; k <= 1; k++) { var isNa = (i + j + k + 3) % 2 === 0, a = atom(isNa ? 'Na' : 'Cl', V(i * 1.35, j * 1.35, k * 1.35), lat, isNa ? .78 : .95); a.userData.info = isNa ? 'Sodium ion, Na⁺' : 'Chloride ion, Cl⁻'; }
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) for (k = -1; k <= 1; k++) [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (d) { if (i + d[0] > 1 || j + d[1] > 1 || k + d[2] > 1) return; rod(V(i * 1.35, j * 1.35, k * 1.35), V((i + d[0]) * 1.35, (j + d[1]) * 1.35, (k + d[2]) * 1.35), .05, A.bond, lat); });
    call('Common salt: NaCl crystal', V(0, 3.9), V(0, 2.4)); call('Chlor-alkali process: NaCl + water → NaOH + Cl₂ + H₂', V(0, -3.9), V(0, -2.2));
    return function (t, time) { lat.rotation.y = time * .35; lat.rotation.x = .35 + Math.sin(time * .3) * .1; };
  };

  var TITLES = { salt: 'Common salt dissolving in water', cell: 'The chlor-alkali cell: make NaOH', uses: 'Products of brine and their uses', test: 'Testing the products', 'quiz-tab': 'Common salt, NaCl' };
  var DUR = { salt: 16, test: 12 };
  var SALTN = ['A crystal of common salt is a lattice of Na⁺ and Cl⁻ ions.', 'In water, water molecules pull on the outer ions.', 'The ions leave the crystal one by one.', 'Each free ion is surrounded by water molecules.', 'Salt dissolved in water is called brine. It is the raw material for the chlor-alkali process.'];
  var TESTN = {
    pop: ['A test tube of hydrogen is held mouth down.', 'A burning splint is brought to the mouth.', 'The splint reaches the gas.', 'The gas burns with a pop sound.', 'The pop test shows the gas is hydrogen.'],
    bleach: ['A gas jar of greenish-yellow chlorine gas.', 'Damp blue litmus paper is lowered in.', 'The paper turns red because chlorine forms an acid with water.', 'Then the colour is bleached away.', 'Bleaching of damp litmus shows the gas is chlorine.'],
    phen: ['A colourless solution of sodium hydroxide.', 'Drops of phenolphthalein are added.', 'The drops mix in.', 'The solution turns pink.', 'Pink phenolphthalein shows that the solution is basic.']
  };
  var TESTH = { pop: ['Hydrogen, H₂', 'Burning splint (pop test)'], bleach: ['Chlorine, Cl₂', 'Damp litmus paper'], phen: ['Sodium hydroxide, NaOH', 'Phenolphthalein indicator'] };
  function note() {
    var t = '', i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4;
    if (page === 'salt') { t = SALTN[i]; setText('#sFree', SALT.free + ' of 27 ions free'); }
    else if (page === 'cell') {
      var vOk = volt >= 2.2, full = cellQ >= 20;
      t = !cellOn ? (cellQ > 0 ? 'The cell is off. The products stay in the tubes. Press Reset cell to start again.' : 'Switch the power on (or click the switch in the 3D view). The cell needs about 2.2 V or more.') : !vOk ? 'The voltage is too low. Nothing is formed. Turn it up to at least 2.2 V.' : full ? 'The collecting tubes are full. Press Reset cell to run it again.' : 'Cl⁻ ions go to the anode and form Cl₂. Water at the cathode gives H₂ and OH⁻. Na⁺ moves through the membrane, so NaOH builds up on the cathode side.';
      setText('#cH', (CELL.gh || 0).toFixed(1) + ' mL'); setText('#cCl', (CELL.gh || 0).toFixed(1) + ' mL'); setText('#cNaOH', (2 * cellQ / 24).toFixed(2) + ' mmol'); setText('#cState', cellOn && vOk && !full ? 'Running' : full ? 'Tubes full' : cellOn ? 'Voltage too low' : 'Off'); setText('#voltOut', volt.toFixed(1) + ' V');
    } else if (page === 'uses') { var P = PRODS[prod]; t = 'Tap an object in the 3D view to see what it is used for.'; setText('#uName', P[0]); setText('#uUses', P[1]); }
    else if (page === 'test') { t = TESTN[testK][i]; setText('#tGas', TESTH[testK][0]); setText('#tTest', TESTH[testK][1]); setText('#tRes', TST.res); }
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
    [['p', prod], ['t', testK]].forEach(function (q) { $$('[data-' + q[0] + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + q[0]) === q[1])); }); });
    refreshCell(); var vs = $('#volt'); if (vs) vs.value = volt;
  }
  function start(auto) {
    var hasTimeline = page === 'salt' || page === 'test';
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
  $('#volt').addEventListener('input', function () { volt = +this.value; });
  var QZ = [['Common salt is made of', ['Na⁺ and Cl⁻ ions', 'Na and Cl molecules', 'H⁺ and OH⁻ ions'], 0], ['A solution of common salt in water is called', ['brine', 'lime water', 'alkali'], 0], ['Passing electricity through brine is called the', ['chlor-alkali process', 'neutralisation', 'rusting'], 0], ['Which gas forms at the anode?', ['Hydrogen', 'Chlorine', 'Oxygen'], 1], ['Which gas forms at the cathode?', ['Chlorine', 'Hydrogen', 'Nitrogen'], 1], ['The base formed in the process is', ['sodium hydroxide', 'calcium hydroxide', 'ammonia'], 0], ['Sodium hydroxide is used to make', ['soap and paper', 'bleaching powder', 'margarine'], 0], ['Hydrogen burns with a', ['pop sound', 'green flame only', 'no reaction'], 0], ['Damp litmus paper is bleached by', ['chlorine', 'hydrogen', 'sodium hydroxide'], 0]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.p) { prod = d.p; refresh(); }
    if (d.t) { testK = d.t; start(); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'sw') { cellOn = !cellOn; refreshCell(); }
    if (d.c === 'phen') { phenOn = !phenOn; refreshCell(); }
    if (d.c === 'creset') { cellQ = 0; cellOn = false; refreshCell(); }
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
