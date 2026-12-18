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
  var halfW = 7, halfH = 5, elev = .16, page = 'look', p = 0, target = 0, playing = false, grpK = 'metal', selI = 0, shapeS = 'cu', shapeM = 'mall', condM = 'heat', condS = 'cu', swOn = false, excK = 'hg', lampV = 50, sndOn = false, phv = 7, phShown = 7;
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


  // ── materials, samples and the 'look' scene ──
  var MM = {};
  function MT(k) {
    if (MM[k]) return MM[k];
    var d = {
      fe: [0x8e959e, { roughness: .28, clearcoat: .7, metalness: .25 }], cu: [0xc8763f, { roughness: .24, clearcoat: .8, metalness: .25 }], al: [0xd3d9df, { roughness: .26, clearcoat: .7, metalness: .2 }],
      au: [0xe2b43a, { roughness: .2, clearcoat: .9, metalness: .25 }], su: [0xe4cf35, { roughness: .85, clearcoat: 0 }], c: [0x24262b, { roughness: .8, clearcoat: 0 }], i2: [0x34244a, { roughness: .18, clearcoat: .9 }],
      hg: [0xd6dce3, { roughness: .04, clearcoat: 1, metalness: .3 }], na: [0xc7cbd1, { roughness: .35, clearcoat: .4 }], gr: [0x4b4e57, { roughness: .3, clearcoat: .6 }], wood: [0xb98a55, { roughness: .7, clearcoat: .1 }],
      ped: [0x7f93ad, { roughness: .45, clearcoat: .3 }], dia: [0xdff4ff, { roughness: .02, clearcoat: 1, transparent: true, opacity: .55, depthWrite: false }]
    }[k];
    return MM[k] = mat(d[0], d[1]);
  }
  var LOOK = {
    fe: ['Iron', 'Fe', 'Metal', 'Shiny (lustrous)', 'Hard and strong', 'Solid', '1538 °C', '7.9 g/cm³'],
    cu: ['Copper', 'Cu', 'Metal', 'Shiny, reddish-brown', 'Fairly hard', 'Solid', '1085 °C', '9.0 g/cm³'],
    al: ['Aluminium', 'Al', 'Metal', 'Shiny, silvery', 'Fairly soft, light', 'Solid', '660 °C', '2.7 g/cm³'],
    au: ['Gold', 'Au', 'Metal', 'Shiny, yellow', 'Soft', 'Solid', '1064 °C', '19.3 g/cm³'],
    su: ['Sulfur', 'S', 'Non-metal', 'Dull', 'Soft and brittle', 'Solid', '115 °C', '2.1 g/cm³'],
    c: ['Carbon (coal)', 'C', 'Non-metal', 'Dull, black', 'Brittle', 'Solid', 'Very high', '1.3–1.8 g/cm³'],
    i2: ['Iodine', 'I', 'Non-metal', 'Shiny (an exception)', 'Brittle crystals', 'Solid', '114 °C', '4.9 g/cm³'],
    o2: ['Oxygen', 'O', 'Non-metal', 'No lustre (colourless gas)', 'Not applicable', 'Gas', '−219 °C', '0.0014 g/cm³']
  };
  var GROUPS = { metal: ['fe', 'cu', 'al', 'au'], nonmetal: ['su', 'c', 'i2', 'o2'] };
  var LK = { name: '', kind: '', lustre: '', hard: '', state: '', mp: '', dens: '' };
  function pedestal(x, parent) { var g = new T.Group(); g.position.set(x, floorY, 0); (parent || group).add(g); lathe([[0, 0], [1.5, 0], [1.5, .12], [1.2, .2], [0, .2]], MT('ped'), V(0, 0, 0), null, g); return g; }
  function ingot(g, k, pos, s) { var x = put(new T.CylinderGeometry(.62, .9, .5, 4, 1), MT(k), pos, LOOK[k] ? LOOK[k][0] + ' bar' : null, g); x.rotation.y = Math.PI / 4; x.scale.set(1.5 * (s || 1), s || 1, .85 * (s || 1)); return x; }
  function makeItem(k, g) {
    var i, m;
    if (k === 'fe') { ingot(g, 'fe', V(-.2, .35, 0)); [0, 1, 2].forEach(function (j) { var n = put(geo.rod, MT('fe'), V(.35 + j * .12, .65 + j * .0, .55 - j * .45), 'Iron nails', g); n.scale.set(.05, 1.3, .05); n.rotation.z = 1.45 + j * .05; n.rotation.y = j * .6; put(geo.ball, MT('fe'), V(-.28 + .35 + j * .12, .65, .55 - j * .45), null, g).scale.set(.1, .05, .1); }); }
    else if (k === 'cu') { ingot(g, 'cu', V(-.3, .35, 0)); for (i = 0; i < 6; i++) { var r = put(new T.TorusGeometry(.5, .06, 10, 32), MT('cu'), V(.65, .1 + i * .13, .35), 'Copper wire coil', g); r.rotation.x = Math.PI / 2; r.rotation.z = i * .3; } }
    else if (k === 'al') { var rl = lathe([[.45, 0], [.5, .02], [.5, 1.3], [.45, 1.32], [.4, 1.3], [.4, .02]], MT('al'), V(-.6, 0, 0), 'Aluminium foil roll', g); rl.rotation.z = 0; var fb = put(new T.IcosahedronGeometry(.5, 1), MT('al'), V(.6, .5, .1), 'Crumpled aluminium foil', g); fb.material = mat(0xd3d9df, { roughness: .3, clearcoat: .6, flatShading: true }); }
    else if (k === 'au') { ingot(g, 'au', V(-.2, .3, 0), .9); for (i = 0; i < 3; i++) { var cn = put(new T.CylinderGeometry(.34, .34, .06, 28), MT('au'), V(.75, .1 + i * .08, .5 - i * .1), 'Gold coins', g); cn.rotation.y = i; } }
    else if (k === 'su') { for (i = 0; i < 6; i++) { var s = put(new T.DodecahedronGeometry(1, 0), MT('su'), V((rnd(i * 3) - .5) * 1.2, .3 + .1 * (i % 2), (rnd(i * 5) - .5) * .9), 'Sulfur lumps', g); s.scale.setScalar(.28 + .16 * rnd(i)); s.rotation.set(rnd(i), rnd(i + 2) * 3, 0); } }
    else if (k === 'c') { for (i = 0; i < 5; i++) { var cl = put(new T.DodecahedronGeometry(1, 0), MT('c'), V((rnd(i * 3 + 1) - .5) * 1.2, .35 + .12 * (i % 2), (rnd(i * 5) - .5) * .8), 'Coal (carbon)', g); cl.scale.set(.4, .32 + .12 * rnd(i), .36); cl.rotation.set(rnd(i), rnd(i + 2) * 3, rnd(i + 4)); } }
    else if (k === 'i2') { lathe([[0, 0], [.9, 0], [1.0, .08], [1.0, .12], [.95, .12], [.88, .04], [0, .04]], A.glassRod, V(0, .02, 0), 'Watch glass', g); for (i = 0; i < 7; i++) { var f = put(geo.box, MT('i2'), V((rnd(i * 3) - .5) * 1.0, .2 + .06 * (i % 3), (rnd(i * 7) - .5) * .8), 'Iodine crystals', g); f.scale.set(.32, .08, .22); f.rotation.set(rnd(i) * .6, rnd(i + 2) * 3, rnd(i + 4) * .6); } }
    else if (k === 'o2') { lathe([[0, 0], [.55, 0], [.55, .1], [.6, .15], [.6, 1.7], [.64, 1.75], [.64, 1.85], [0, 1.85]], glass(), V(0, 0, 0), 'Gas jar of oxygen', g); put(geo.ball, mat(0xcfe7f7, { transparent: true, opacity: .12, depthWrite: false }), V(0, .95, 0), null, g).scale.set(.58, .85, .58); for (i = 0; i < 4; i++) { var mo = new T.Group(); mo.position.set((rnd(i) - .5) * .6, .4 + i * .35, (rnd(i + 5) - .5) * .5); g.add(mo); var a1 = atom('O', V(-.12, 0, 0), mo, .5), a2 = atom('O', V(.12, 0, 0), mo, .5); mo.userData.info = 'Oxygen molecule, O₂'; mo.userData.f = i; }
    }
  }
  SC.look = function () {
    var keys = GROUPS[grpK], cnt = 4, sp = 3.7, i, items = [];
    halfW = 6.8; halfH = 3.3; elev = .17; floorY = -3.4; camY = -1.5; selI = Math.min(selI, 3);
    put(geo.box, B.wood2, V(0, floorY - .12, 0), 'Display shelf').scale.set(17, .24, 4.2);
    keys.forEach(function (k, i) {
      var x = (i - 1.5) * sp, ped = pedestal(x), it = new T.Group(); it.position.y = .2; ped.add(it); items.push(it); makeItem(k, it);
      it.userData.click = function () { selI = i; refresh(); }; it.userData.info = LOOK[k][0] + ' (tap to select)';
      call(LOOK[k][0], V(x, floorY + 4.9), V(x, floorY + 1.8));
    });
    var glint = glowSprite('255,255,255', V(0, 0, 1), 2.0, null); glint.userData.glow = true; glint.material.blending = T.AdditiveBlending;
    var key = $('.v-key'); if (key) key.textContent = 'Move the lamp slider to see how light is reflected';
    return function (t, time) {
      var k = keys[selI], metal = grpK === 'metal', x = (selI - 1.5) * sp;
      items.forEach(function (it, j) { var on = j === selI; it.scale.setScalar(on ? 1.6 : 1.3); it.rotation.y = on ? time * .5 : 0; });
      var gx = x + (lampV - 50) / 50 * 1.1; glint.position.set(gx, floorY + 1.3 + .3 * Math.sin(lampV / 14), 1.1); var near = 1 - Math.min(1, Math.abs(lampV - 50) / 55);
      glint.material.opacity = (k === 'o2' ? 0 : metal || k === 'i2' ? .95 : .12) * (.25 + .75 * near);
      var L = LOOK[k]; LK.name = L[0] + ' (' + L[1] + ')'; LK.kind = L[2]; LK.lustre = L[3]; LK.hard = L[4]; LK.state = L[5]; LK.mp = L[6]; LK.dens = L[7];
    };
  };

  // ── 2 · hammering and drawing ──
  var SHP = { st: '', res: '' };
  var SHK = { cu: ['Copper', 'cu'], al: ['Aluminium', 'al'], su: ['Sulfur', 'su'] };
  function shards(g, k, n) { var a = []; for (var i = 0; i < n; i++) { var s = put(new T.DodecahedronGeometry(1, 0), MT(k), V(0, 0, 0), 'Broken piece', g); s.scale.setScalar(.2 + .16 * rnd(i + 9)); s.visible = false; s.userData.v = V((rnd(i) - .5) * 5, 2 + rnd(i + 3) * 3, (rnd(i + 7) - .5) * 3); a.push(s); } return a; }
  SC.shape = function () {
    var key = shapeS, metal = key !== 'su', by = -3.6, i; halfW = 7.0; halfH = 4.4; elev = .22; floorY = by; camY = -.3;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(16, .2, 4.5);
    var nm = SHK[key][0];
    if (shapeM === 'mall') {
      put(geo.box, A.base, V(0, by + .62, 0), 'Anvil base').scale.set(3.0, .9, 1.7); put(geo.box, A.steel, V(0, by + 1.35, 0), 'Anvil').scale.set(4.0, .5, 2.0);
      var h0 = 1.2, blk = put(geo.box, MT(key), V(0, by + 1.6 + h0 / 2, 0), nm + ' block', group);
      var P = V(3.8, by + 3.6, 0), L = 4.0, hm = new T.Group(); hm.position.copy(P); group.add(hm); hm.userData.info = 'Hammer';
      var hd = put(geo.rod, A.wood, V(-L / 2, 0, 0), null, hm); hd.rotation.z = Math.PI / 2; hd.scale.set(.12, L, .12); put(geo.box, A.steel, V(-L, 0, 0), null, hm).scale.set(.8, 1.1, .9);
      var sh = shards(group, 'su', 10);
      var tB = call('Hammer', V(5.2, by + 6.2), V(3.4, by + 3.6)), tA = call('Anvil', V(-4.8, by + 2.4), V(-1.6, by + 1.35)), tK = call(nm + ' block', V(-4.8, by + 5.4), V(-.5, by + 2.6)), tS = call(metal ? 'Beaten into a thin sheet: malleable' : 'Shattered into pieces: brittle', V(-4.8, by + 7.2), V(0, by + 2.2));
      return function (t, time) {
        var f = 0; for (var j = 0; j < 4; j++) f += smooth(seg(t, .1 + .17 * (j + 1) - .02, .1 + .17 * (j + 1))); var h = metal ? h0 - .9 * f / 4 : h0, bt = metal ? 1 : (t < .27 ? 1 : 0), top = by + 1.6 + (metal ? h : 0);
        blk.visible = metal || t < .27; blk.scale.set(Math.sqrt(h0 / h) * 1.6, h, Math.sqrt(h0 / h) * 1.6); blk.position.y = by + 1.6 + h / 2;
        var th = Math.asin(Math.max(-1, Math.min(1, (top + .55 - P.y) / L))), u = (t - .1) / .17, ang;
        if (t < .1) ang = .9; else if (t < .78) ang = th + 1.0 * Math.sin(Math.PI * (u - Math.floor(u))); else ang = th + (.9 - th) * smooth(seg(t, .82, .92));
        hm.rotation.z = -ang;
        var tau = Math.max(0, (t - .27) * 6), mv = Math.min(1, tau / 1.2); sh.forEach(function (s, j) { s.visible = !metal && t > .27; s.position.set((rnd(j) - .5) * 6.4 * mv, by + .45 + Math.max(0, Math.sin(Math.min(1, tau / 1.2) * Math.PI)) * (1.6 + rnd(j + 5)), (rnd(j + 3) - .5) * 2.6 * mv + .6); s.rotation.set(tau * 2, tau * 3, 0); });
        tS.show(t > .85); tK.show(t < .85);
        SHP.st = t < .1 ? 'Block ready on the anvil' : t < .78 ? 'Hammering…' : 'Finished'; SHP.res = t < .85 ? '—' : metal ? 'Flat sheet, no cracks: malleable' : 'Broke into pieces: brittle';
      };
    }
    // drawing a wire
    var y = by + 2.6; put(geo.box, A.base, V(0, by + 1.2, 0), 'Stand').scale.set(.8, 2.4, 2.4);
    var die = put(geo.box, A.steel, V(0, y, 0), metal ? 'Drawing die (a plate with a hole)' : 'No die needed: it simply snaps', group); die.scale.set(.35, 2.6, 2.6); die.visible = metal;
    var thick = put(geo.rod, MT(key), V(0, y, 0), nm + ' rod', group), thin = put(geo.rod, MT(key), V(0, y, 0), nm + ' wire', group), pl = put(geo.box, A.steel, V(0, y, 0), 'Pliers (pulling)', group); pl.scale.set(.5, .5, .5);
    var pl2 = put(geo.box, A.steel, V(0, y, 0), 'Pliers (holding)', group); pl2.scale.set(.5, .5, .5); var sh2 = shards(group, 'su', 8);
    var tR = call(nm + ' rod', V(-5.2, by + 6.2), V(-3.2, y)), tW = call(metal ? 'Thin wire: ductile' : 'Snapped: brittle', V(3.6, by + 6.2), V(4.2, y)), tD = call('Drawing die', V(0, by + 7.4), V(0, y + 1.3)), tP = call('Pliers', V(5.2, by + 1.6), V(5.0, y));
    tD.show(metal);
    return function (t, time) {
      var q = smooth(seg(t, .12, .85));
      if (metal) {
        var lt = 4.4 * (1 - q), lw = 7.0 * q; thick.visible = lt > .05; thick.rotation.z = Math.PI / 2; thick.scale.set(.6, lt, .6); thick.position.set(-.2 - lt / 2, y, 0);
        thin.visible = lw > .05; thin.rotation.z = Math.PI / 2; thin.scale.set(.12, lw, .12); thin.position.set(.2 + lw / 2, y, 0); pl.position.set(.2 + lw + .3, y, 0); pl2.position.set(-4.7, y, 0); pl.visible = true; sh2.forEach(function (s) { s.visible = false; });
        tW.show(q > .7); tR.show(q < .5); tP.show(true);
      } else {
        var sn = t > .45, gap = sn ? smooth(seg(t, .45, .8)) * 3.0 : 0, stretch = .06 * Math.min(t, .45) / .45, len = 4.8;
        thick.visible = thin.visible = true; thick.rotation.z = thin.rotation.z = Math.PI / 2; thick.scale.set(.5, len / 2, .5); thin.scale.set(.5, len / 2, .5);
        thick.position.set(-len / 4 - gap - .0, y, 0); thin.position.set(len / 4 + gap, y, 0); thin.rotation.x = sn ? .25 * Math.min(1, gap) : 0; pl2.position.set(-len / 2 - gap - .3, y, 0); pl.position.set(len / 2 + gap + .3, y, 0);
        sh2.forEach(function (s, j) { s.visible = sn; var tau = Math.max(0, (t - .45) * 8); s.position.set((rnd(j) - .5) * 1.2 + (j - 4) * .08, Math.max(by + .35, y - tau * tau * 1.4), (rnd(j + 3) - .5) * 1.2); });
        tW.show(sn); tR.show(!sn);
      }
      SHP.st = t < .12 ? 'Rod gripped and ready' : t < .85 ? (metal ? 'Pulling through the die…' : 'Pulling the rod apart…') : 'Finished'; SHP.res = t < .85 ? '—' : metal ? 'Long thin wire, still in one piece: ductile' : 'Snapped into two pieces: brittle';
    };
  };

  // ── 3 · conduction: heat, electricity, sound ──
  var CD = { a: '', b: '', c: '' };
  var AC = null;
  function ring(k) {
    if (!sndOn) return; try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var o = AC.currentTime;
      if (k === 'm') [880, 1320, 2210].forEach(function (f, i) { var s = AC.createOscillator(), g = AC.createGain(); s.frequency.value = f; g.gain.setValueAtTime(.14 / (i + 1), o); g.gain.exponentialRampToValueAtTime(.0001, o + 1.6); s.connect(g); g.connect(AC.destination); s.start(o); s.stop(o + 1.7); });
      else { var s2 = AC.createOscillator(), g2 = AC.createGain(); s2.frequency.setValueAtTime(140, o); s2.frequency.exponentialRampToValueAtTime(60, o + .12); g2.gain.setValueAtTime(.3, o); g2.gain.exponentialRampToValueAtTime(.0001, o + .14); s2.connect(g2); g2.connect(AC.destination); s2.start(o); s2.stop(o + .2); }
    } catch (e) { }
  }
  var RODS = [['cu', 'Copper', 1], ['al', 'Aluminium', .6], ['fe', 'Iron', .25], ['su', 'Sulfur', 0]];
  function heatScene() {
    var by = -3.4, i, j; halfW = 7.4; halfH = 4.6; elev = .6; floorY = by; camY = -.1;
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(16, .2, 7.6); var zs = [-2.7, -.9, .9, 2.7], ry = by + 1.7;
    [-3.2, 5.2].forEach(function (x) { put(geo.box, A.base, V(x, by + .85, 0), 'Support').scale.set(.3, 1.3, 7.6); });
    var hm = mat(0x6b2a22, { roughness: .5, emissive: 0xff3c10 }); hm.emissiveIntensity = 0; var hb = put(geo.box, hm, V(-4.3, by + 1.4, 0), 'Heater (hot plate)'); hb.scale.set(1.0, 1.7, 7.6);
    var hg = glowSprite('255,120,50', V(-4.3, by + 2.3, 1), 3.2, null); hg.userData.glow = true;
    var pins = [], cnt = [0, 0, 0, 0];
    RODS.forEach(function (R, r) {
      var rd = put(geo.rod, MT(R[0]), V(.9, ry, zs[r]), R[1] + ' rod', group); rd.rotation.z = Math.PI / 2; rd.scale.set(.3, 9.2, .3);
      for (i = 0; i < 6; i++) { var x = -2.0 + 1.2 * i, w = put(geo.ball, mat(0xf3efe0, { roughness: .6 }), V(x, ry - .42, zs[r]), 'Wax-stuck pin', group); w.scale.setScalar(.16); put(geo.ball, mat(0xf3efe0, { roughness: .6 }), V(x, ry - .26, zs[r]), null, group).scale.set(.12, .08, .12); var thr = R[2] > 0 ? .1 + ((i + 1) / 6) * .78 / Math.sqrt(R[2]) : 9; pins.push({ m: w, x: x, y: ry - .42, z: zs[r], thr: thr, r: r }); }
      call(R[1] + ' rod', V(7.0, by + 2.0 + (3 - r) * .9 + 1.0), V(5.4, ry, zs[r]));
    });
    call('Heater (one end)', V(-5.6, by + 6.6), V(-4.3, by + 2.3)); call('Wax-stuck pins (they fall when the wax melts)', V(0, by + 7.6), V(.4, ry - .4));
    var key = $('.v-key'); if (key) key.textContent = 'Heat travels along the rod and melts the wax';
    return function (t, time) {
      hm.emissiveIntensity = .9 * smooth(seg(t, .02, .2)); hg.visible = t > .03; hg.material.opacity = .7 * smooth(seg(t, .02, .2)); cnt = [0, 0, 0, 0];
      pins.forEach(function (q) { var tau = Math.max(0, (t - q.thr) * 9), fell = t > q.thr; if (fell) cnt[q.r]++; q.m.position.y = fell ? Math.max(by + .32, q.y - tau * tau * 2.0) : q.y; });
      CD.a = 'Copper ' + cnt[0] + '/6 · Aluminium ' + cnt[1] + '/6'; CD.b = 'Iron ' + cnt[2] + '/6 · Sulfur ' + cnt[3] + '/6'; CD.c = t < .05 ? 'Heater off' : 'Heating one end…';
    };
  }
  function circuitKey() { return condS; }
  function circuit(key, onClick) {
    var by = floorY, y0 = by + 1.0, y1 = by + 5.2, x0 = -4.2, x1 = 4.2, W = (x1 - x0), H = (y1 - y0), i;
    var wm = mat(0xb87333, { roughness: .35, clearcoat: .5 });
    [[V(x0, y0, 0), V(x1, y0, 0)], [V(x1, y0, 0), V(x1, y1, 0)], [V(x1, y1, 0), V(x0, y1, 0)], [V(x0, y1, 0), V(x0, y0, 0)]].forEach(function (s) { rod(s[0], s[1], .07, wm, group); });
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(12, .2, 4);
    var bat = new T.Group(); bat.position.set(x0, (y0 + y1) / 2, 0); group.add(bat); bat.userData.info = 'Battery (cell)'; put(new T.CylinderGeometry(.55, .55, 1.7, 28), A.cellBody, V(0, 0, 0), null, bat); put(new T.CylinderGeometry(.56, .56, .45, 28), A.cellBand, V(0, .2, 0), null, bat); put(new T.CylinderGeometry(.2, .2, .22, 16), A.steel, V(0, .95, 0), null, bat);
    var bulb = new T.Group(); bulb.position.set(0, y1, 0); group.add(bulb); bulb.userData.info = 'Bulb';
    put(geo.ball, mat(0xfff7d8, { transparent: true, opacity: .45, roughness: .05, clearcoat: .9, depthWrite: false }), V(0, .7, 0), null, bulb).scale.setScalar(.7); put(new T.CylinderGeometry(.3, .26, .5, 20), A.steel, V(0, 0, 0), null, bulb);
    var fil = put(geo.ball, A.filament, V(0, .75, 0), null, bulb); fil.scale.set(.18, .18, .18); var bg = glowSprite('255,220,120', V(0, y1 + .75, .3), 3.6, null); bg.userData.glow = true;
    var sw = new T.Group(); sw.position.set(x1, (y0 + y1) / 2, 0); group.add(sw); sw.userData.click = onClick; sw.userData.info = 'Switch: click to open or close the circuit';
    put(geo.box, A.base, V(0, 0, 0), null, sw).scale.set(.9, 1.7, .5); put(geo.ball, A.brass, V(0, -.6, .3), null, sw).scale.setScalar(.14); put(geo.ball, A.brass, V(0, .6, .3), null, sw).scale.setScalar(.14); var lev = new T.Group(); lev.position.set(0, -.6, .3); sw.add(lev); put(geo.box, A.red, V(0, .6, 0), null, lev).scale.set(.12, 1.2, .08);
    var sm = new T.Group(); sm.position.set(0, y0, 0); group.add(sm); sm.userData.info = 'The sample being tested';
    [-1.5, 1.5].forEach(function (x) { put(geo.box, A.steel, V(x, 0, 0), 'Clip', sm).scale.set(.5, .6, .5); });
    var sp = put(geo.rod, MT(key), V(0, 0, 0), 'Sample: ' + key, sm); sp.rotation.z = Math.PI / 2; sp.scale.set(.28, 2.8, .28); sp.userData.info = 'The sample being tested';
    var dots = []; var dm = mat(0xffd23a, { emissive: 0xffa800, roughness: .3 }); for (i = 0; i < 26; i++) { var d = put(geo.ball, dm, V(0, 0, 0), 'Moving charge', group); d.scale.setScalar(.1); dots.push(d); }
    var per = 2 * (W + H);
    function pt(s) { s = ((s % per) + per) % per; if (s < W) return V(x0 + s, y0, .12); s -= W; if (s < H) return V(x1, y0 + s, .12); s -= H; if (s < W) return V(x1 - s, y1, .12); s -= W; return V(x0, y1 - s, .12); }
    return { sm: sm, update: function (on, cond, time) { var cur = on && cond; lev.rotation.z = on ? 0 : -.9; fil.material.emissiveIntensity = cur ? 1.6 : .03; fil.material.emissive.setHex(cur ? 0xffd070 : 0xffb84a); bg.visible = cur; bg.material.opacity = cur ? .8 : 0; dots.forEach(function (d, j) { d.visible = cur; if (cur) d.position.copy(pt(j * per / 26 + time * 2.4)); }); } };
  }
  var CIRC = { sw: '', bulb: '' };
  function elecScene() {
    halfW = 6.4; halfH = 4.4; elev = .12; floorY = -3.4; camY = -.4; var key = condS, cond = key !== 'su', C = circuit(key, function () { swOn = !swOn; refresh(); });
    var nm = { cu: 'Copper', al: 'Aluminium', su: 'Sulfur', gr: 'Graphite' }[key];
    call('Battery', V(-5.6, floorY + 7.4), V(-4.0, floorY + 3.4)); call('Bulb', V(0, floorY + 8.3), V(0, floorY + 6.4)); call('Switch (tap it)', V(5.4, floorY + 7.4), V(4.1, floorY + 3.4)); call('Sample: ' + nm, V(-3.0, floorY + 1.0), V(-1.4, floorY + 1.1)); call('Moving charge (current)', V(3.2, floorY + 0.2), V(2.6, floorY + 1.1)).show(true);
    return function (t, time) { C.update(swOn, cond, time); CIRC.sw = swOn ? 'Closed' : 'Open'; CIRC.bulb = swOn && cond ? 'Glowing: the sample conducts' : swOn ? 'Off: the sample does not conduct' : 'Off: switch is open'; };
  }
  function soundScene() {
    var by = -3.4; halfW = 7.0; halfH = 4.4; elev = .12; floorY = by; camY = -.3; put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(15, .2, 4);
    var topY = by + 6.4; [-5.0, 5.0].forEach(function (x) { put(geo.rod, A.steel, V(x, (by + topY) / 2, 0), 'Frame post', group).scale.set(.12, topY - by, .12); }); var bar = put(geo.rod, A.steel, V(0, topY, 0), 'Frame bar', group); bar.rotation.z = Math.PI / 2; bar.scale.set(.12, 10, .12);
    var items = [], mal = [], rings = [], xs = [-2.6, 2.6], kinds = ['m', 'n'];
    xs.forEach(function (x, i) {
      var g = new T.Group(); g.position.set(x, by + 3.3, 0); group.add(g); items.push(g); [-.9, .9].forEach(function (o) { rod(V(x + o, topY, 0), V(x + o, by + 3.3 + .1, 0), .02, A.black, group); });
      if (i === 0) { var d = put(new T.CylinderGeometry(1.4, 1.4, .18, 48), MT('cu'), V(0, 0, 0), 'Copper plate (a metal)', g); d.rotation.x = Math.PI / 2; } else { put(geo.box, MT('c'), V(0, 0, 0), 'Coal slab (a non-metal)', g).scale.set(2.5, 2.2, .5); }
      var m = new T.Group(); m.position.set(x + 1.9, by + 3.3 + 2.2, 0); group.add(m); m.userData.info = 'Mallet'; var hd = put(geo.rod, A.wood, V(0, -1.1, 0), null, m); hd.scale.set(.07, 2.2, .07); put(geo.box, A.steel, V(0, -2.2, 0), null, m).scale.set(.5, .6, .5); mal.push(m);
      for (var k = 0; k < 3; k++) { var rm = new T.MeshBasicMaterial({ color: 0x4a8fd6, transparent: true, opacity: 0, depthWrite: false }), tr = new T.Mesh(new T.TorusGeometry(1, .03, 8, 56), rm); tr.position.set(x, by + 3.3, .2); group.add(tr); rings.push({ m: tr, i: i, k: k }); }
    });
    var S = [[.12, .4], [.62, .88]]; call('Copper plate (metal)', V(-4.6, by + 7.8), V(-2.6, by + 3.3)); call('Coal slab (non-metal)', V(4.6, by + 7.8), V(2.6, by + 3.3)); var tR = call('Rings of sound: it rings', V(-4.8, by + .6), V(-2.6, by + 4.8)), tN = call('Only a dull thud', V(4.6, by + .6), V(2.6, by + 2.4));
    var prev = 0, key = $('.v-key'); if (key) key.textContent = 'Turn Sound on to hear the difference';
    return function (t, time) {
      var snd = ''; if (t < prev) prev = 0; S.forEach(function (arr, i) { arr.forEach(function (ts) { if (prev < ts && t >= ts) ring(kinds[i]); }); }); prev = t;
      mal.forEach(function (m, i) { var a = .9; S[i].forEach(function (ts) { a = Math.min(a, .9 * Math.min(1, Math.abs(t - ts) / .08)); }); m.rotation.z = a; });
      items.forEach(function (g, i) { var last = -1; S[i].forEach(function (ts) { if (t >= ts) last = ts; }); var tau = last < 0 ? 99 : (t - last) * 14; g.rotation.y = Math.sin(tau * 9) * Math.exp(-tau * (i === 0 ? .9 : 7)) * (i === 0 ? .22 : .06); });
      rings.forEach(function (r) { var last = -1; S[r.i].forEach(function (ts) { if (t >= ts) last = ts; }); var tau = last < 0 ? 99 : (t - last) * 6 - r.k * .45, v = tau > 0 && tau < 3 && r.i === 0; r.m.visible = v; if (v) { r.m.scale.setScalar(1.6 + tau * 1.1); r.m.material.opacity = .65 * (1 - tau / 3); } });
      tR.show(t > .15 && t < .6); tN.show(t > .65); CD.a = t < .1 ? 'Waiting' : t < .6 ? 'Metal: long clear ringing' : 'Non-metal: short dull thud'; CD.b = ''; CD.c = '';
    };
  }
  SC.cond = function () { return condM === 'heat' ? heatScene() : condM === 'elec' ? elecScene() : soundScene(); };

  // ── 4 · exceptions ──
  var EXI = { name: '', rule: '', fact: '' };
  var EXC = {
    hg: ['Mercury (a metal)', 'Most metals are solid.', 'Mercury is a liquid at room temperature. It is used in some thermometers (take care: its vapour is poisonous).'],
    na: ['Sodium (a metal)', 'Most metals are hard.', 'Sodium is so soft that it can be cut with a knife. The cut face is shiny, but it quickly dulls in air. Sodium is kept under oil.'],
    gr: ['Graphite (a non-metal)', 'Non-metals do not conduct electricity.', 'Graphite, a form of carbon, conducts electricity. The bulb glows when it is in the circuit.'],
    di: ['Diamond (a non-metal)', 'Non-metals are soft or brittle.', 'Diamond is the hardest natural substance. It can scratch glass. It is also very shiny.'],
    i2: ['Iodine (a non-metal)', 'Non-metals have no lustre.', 'Iodine crystals are shiny and dark purple. On warming they turn straight into violet vapour.']
  };
  SC.exc = function () {
    var by = -3.4, k = excK, i; halfW = 5.4; halfH = 3.5; elev = .26; floorY = by; camY = -1.2; var e = EXC[k]; EXI.name = e[0]; EXI.rule = e[1]; EXI.fact = e[2];
    var key = $('.v-key'); if (key) key.textContent = 'Usual rule: ' + e[1];
    if (k === 'gr') {
      var C = circuit('gr', function () { swOn = !swOn; refresh(); }); halfW = 6.4; halfH = 4.4; camY = -.4; call('Graphite rod (a non-metal)', V(-3.4, by + 0.6), V(-1.2, by + 1.1)); call('Bulb', V(0, by + 8.3), V(0, by + 6.4)); call('Switch (tap it)', V(5.4, by + 7.4), V(4.1, by + 3.4)); call('Battery', V(-5.6, by + 7.4), V(-4.0, by + 3.4));
      return function (t, time) { C.update(swOn, true, time); };
    }
    put(geo.box, B.wood2, V(0, by + .1, 0), 'Bench').scale.set(14, .2, 4.5);
    if (k === 'hg') {
      lathe([[0, 0], [2.4, 0], [2.7, .25], [2.7, .3], [2.55, .3], [2.3, .12], [0, .12]], glass(), V(0, by + .2, 0), 'Watch glass', group); var beads = [];
      for (i = 0; i < 4; i++) { var b = put(geo.ball, MT('hg'), V(0, by + .5, 0), 'Mercury (liquid metal)', group); b.userData.s = [.7, .4, .3, .22][i]; beads.push(b); }
      call('Mercury: a liquid metal', V(-3.6, by + 5.0), V(0, by + .8)); call('Watch glass', V(3.6, by + 3.0), V(2.3, by + .5));
      return function (t, time) { beads.forEach(function (b, j) { var s = b.userData.s; b.scale.set(s * (1 + .08 * Math.sin(time * 2 + j)), s * .62, s * (1 - .08 * Math.sin(time * 2 + j))); b.position.set(Math.cos(time * .5 + j * 1.9) * (j === 0 ? .4 : 1.3 + .1 * j), by + .32 + s * .62, Math.sin(time * .5 + j * 1.9) * (j === 0 ? .3 : .9)); }); };
    }
    if (k === 'na') {
      put(geo.box, A.card, V(0, by + .35, 0), 'Tile').scale.set(4.2, .3, 2.8); var nb = put(geo.box, MT('na'), V(0, by + 1.15, 0), 'Sodium block', group); nb.scale.set(1.6, 1.3, 1.6);
      var kn = new T.Group(); group.add(kn); kn.userData.info = 'Knife'; var bl = put(geo.box, A.steel, V(0, 0, 0), null, kn); bl.scale.set(.06, 1.8, 2.6); put(geo.box, A.wood, V(0, 1.5, 0), null, kn).scale.set(.22, 1.2, .5);
      var cf = mat(0xe9edf1, { roughness: .12, clearcoat: .9 }), cut = put(geo.box, cf, V(0, by + 1.15, .81), 'Freshly cut face (shiny)', group); cut.scale.set(1.6, 1.3, .02); cut.visible = false;
      call('Sodium block (a soft metal)', V(-3.6, by + 5.4), V(-.6, by + 1.6)); var tK = call('Knife cuts it easily', V(3.6, by + 6.6), V(0, by + 2.8)); var tC = call('Shiny cut face, then dull in air', V(3.4, by + 1.6), V(.0, by + 1.4));
      return function (t, time) {
        var c = (time % 9) / 9, down = smooth(seg(c, .1, .45)), up = smooth(seg(c, .55, .7)); var y = 4.0 - 2.4 * down + 2.6 * up; kn.position.set(.1, by + y, 0); nb.position.x = 0; var split = down * (1 - up) * .02;
        cut.visible = c > .45; cut.material.color.copy(mixc('#eef1f5', '#a4a7ad', seg(c, .6, 1))); tK.show(c < .6); tC.show(c > .5);
      };
    }
    if (k === 'di') {
      var gem = new T.Group(); gem.position.set(-1.8, by + 2.2, 0); group.add(gem); gem.userData.info = 'Diamond (cut gem)';
      var dpts = [[0, .6], [.55, .6], [1.15, .05], [1.0, -.0], [0, -1.15]].map(function (q) { return new T.Vector2(q[0], q[1]); }), dmat = mat(0xd4f0ff, { roughness: .02, clearcoat: 1, flatShading: true, transparent: true, opacity: .82, side: T.DoubleSide }); var dm2 = put(new T.LatheGeometry(dpts, 8), dmat, V(0, 0, 0), 'Diamond', gem); dm2.scale.setScalar(1.4);
      var gl = []; for (i = 0; i < 4; i++) { var s = glowSprite('255,255,255', V(0, 0, 0), 1.3, null); s.material.blending = T.AdditiveBlending; gl.push(s); }
      var plate = put(geo.box, mat(0xcfe8f5, { transparent: true, opacity: .55, roughness: .05, clearcoat: .9, depthWrite: false }), V(3.0, by + .5, 0), 'Glass plate', group); plate.scale.set(3.4, .16, 2.6);
      var ct = new T.Group(); group.add(ct); ct.userData.info = 'Diamond-tipped glass cutter'; put(geo.rod, A.steel, V(0, .8, 0), null, ct).scale.set(.1, 1.6, .1); put(geo.ball, MT('dia'), V(0, 0, 0), null, ct).scale.setScalar(.14); var sc = put(geo.box, A.black, V(3.0, by + .6, 0), 'Scratch line', group); sc.scale.set(.02, .02, .01); sc.position.set(3.0, by + .6, .02);
      call('Diamond: hardest natural substance', V(-3.8, by + 6.6), V(-1.8, by + 3.4)); call('Glass plate', V(4.2, by + 3.8), V(3.6, by + .7)); var tS = call('Scratch cut into the glass', V(4.0, by + 1.4), V(3.0, by + .62));
      return function (t, time) {
        gem.rotation.y = time * .7; gl.forEach(function (s, j) { var a = time * 1.3 + j * 1.6; s.position.set(-1.8 + Math.cos(a) * 1.0, by + 2.4 + Math.sin(a * 1.3) * .9, .9); s.material.opacity = Math.max(0, Math.sin(a * 2)) * .9; });
        var c = (time % 6) / 6, q = smooth(seg(c, .15, .7)); ct.position.set(1.4 + 3.2 * q, by + .75 + 0, 0); ct.rotation.z = -.35; sc.scale.x = .02 + 3.1 * q * (c > .15 ? 1 : 0); sc.position.x = 1.45 + 1.55 * q + .02; sc.visible = c > .15; tS.show(c > .5);
      };
    }
    // iodine
    lathe([[0, 0], [2.0, 0], [2.3, .25], [2.3, .3], [2.15, .3], [1.9, .12], [0, .12]], glass(), V(0, by + .2, 0), 'Watch glass', group); var fl = [];
    for (i = 0; i < 9; i++) { var f = put(geo.box, MT('i2'), V((rnd(i * 3) - .5) * 1.8, by + .5 + .08 * (i % 3), (rnd(i * 7) - .5) * 1.3), 'Iodine crystal (shiny)', group); f.scale.set(.45, .12, .3); f.rotation.set(rnd(i) * .5, rnd(i + 2) * 3, rnd(i + 4) * .5); }
    var va = []; for (i = 0; i < 9; i++) { var v = glowSprite('150,70,200', V(0, 0, 0), 1.2, null); va.push(v); }
    call('Iodine: a shiny non-metal', V(-3.4, by + 5.0), V(-.4, by + .8)); var tV = call('Violet vapour (sublimation)', V(3.4, by + 6.4), V(.6, by + 3.2)); call('Watch glass', V(3.6, by + 1.4), V(2.1, by + .5));
    return function (t, time) { va.forEach(function (v, j) { var u = (time * .22 + j / 9) % 1; v.position.set(Math.sin(j * 2 + time * .6) * .5, by + 1.0 + u * 3.4, 0); v.scale.setScalar(.8 + u * 1.6); v.material.opacity = .5 * (1 - u); }); tV.show(true); };
  };

  // ── 5 · quiz scene ──
  SC['quiz-tab'] = function () {
    halfW = 5.6; halfH = 4.6; elev = .22; floorY = -3.4; camY = 0; var g = new T.Group(), i; group.add(g);
    ingot(g, 'cu', V(-1.6, 0, 0), 1.7); ingot(g, 'au', V(1.5, .9, 0), 1.3); for (i = 0; i < 5; i++) { var s = put(new T.DodecahedronGeometry(1, 0), MT('su'), V(.3 + (rnd(i) - .5) * 1.8, -1.3 + .1 * (i % 2), (rnd(i + 3) - .5) * 1.2), 'Sulfur', g); s.scale.setScalar(.34 + .12 * rnd(i)); }
    call('Metals: shiny, hard, conduct heat and electricity', V(0, 3.9), V(-.2, 1.3)); call('Non-metals: dull, brittle, poor conductors', V(0, -3.9), V(.3, -1.5));
    return function (t, time) { g.rotation.y = time * .35; g.rotation.x = .2; };
  };

  var TITLES = { look: 'Metals and non-metals: how they look and feel', shape: 'Hammering and drawing', cond: 'Conducting heat, electricity and sound', exc: 'Exceptions to the rules', 'quiz-tab': 'Physical properties' };
  var DUR = { shape: 16, cond: 16 };
  var NMALL = ['A block of the sample sits on the anvil.', 'The hammer comes down on it.', 'Each blow changes the shape.', 'Keep hammering.', 'Finished. See what happened to the sample.'];
  var NDUCT = ['A rod of the sample is gripped by pliers.', 'The rod starts to be pulled.', 'It is pulled through a hole in a steel plate.', 'It gets longer and thinner.', 'Finished. See what happened to the sample.'];
  var NHEAT = ['Four rods of equal size, each with 6 wax-stuck pins.', 'The heater warms one end of every rod.', 'Heat travels along the rods. The wax melts and pins fall.', 'Copper passes heat on fastest.', 'Sulfur does not pass heat on. Its pins stay on.'];
  var NSND = ['A copper plate (metal) and a coal slab (non-metal) hang from a frame.', 'The mallet strikes the metal plate.', 'The metal rings. The sound lasts.', 'The mallet strikes the coal slab.', 'The coal makes only a dull thud. Metals are sonorous.'];
  function note() {
    var t = '', i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4;
    if (page === 'look') {
      t = grpK === 'metal' ? 'Metals are shiny, hard solids with high melting points and high density. Tap one to compare.' : 'Non-metals are dull and brittle. Many are gases. Tap one to compare.';
      setText('#lName', LK.name); setText('#lKind', LK.kind); setText('#lLustre', LK.lustre); setText('#lHard', LK.hard); setText('#lState', LK.state); setText('#lMp', LK.mp); setText('#lDens', LK.dens); setText('#lampOut', lampV + '%');
    } else if (page === 'shape') { t = (shapeM === 'mall' ? NMALL : NDUCT)[i]; setText('#sState', SHP.st); setText('#sRes', SHP.res); }
    else if (page === 'cond') {
      if (condM === 'elec') { t = swOn ? 'The circuit is closed. If the sample conducts, the bulb lights.' : 'Close the switch (button or the 3D switch) to complete the circuit.'; setText('#cSw', CIRC.sw); setText('#cBulb', CIRC.bulb); }
      else { t = (condM === 'heat' ? NHEAT : NSND)[i]; setText('#cA', CD.a); setText('#cB', CD.b); setText('#cC', CD.c); }
    } else if (page === 'exc') { t = 'Tap Play or watch the model. Compare it with the general rule.'; setText('#xName', EXI.name); setText('#xRule', EXI.rule); setText('#xFact', EXI.fact); }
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
    [['g', grpK], ['i', String(selI)], ['h', shapeS], ['w', shapeM], ['m', condM], ['k', condS], ['x', excK]].forEach(function (q) { $$('[data-' + q[0] + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + q[0]) === q[1])); }); });
    $$('[data-i]').forEach(function (b) { var k = GROUPS[grpK][+b.dataset.i]; b.textContent = LOOK[k][0]; });
    var lp = $('#lamp'); if (lp) lp.value = lampV;
    var ce = condM === 'elec'; var a = $('#condCtl'), b = $('#elecCtl'); if (a) a.hidden = ce; if (b) b.hidden = !ce;
    var sw = $('[data-c=sw]'); if (sw) { sw.setAttribute('aria-pressed', String(swOn)); sw.textContent = swOn ? '⏻ Switch OFF' : '⏻ Switch ON'; }
    var sd = $('[data-c=snd]'); if (sd) { sd.setAttribute('aria-pressed', String(sndOn)); sd.textContent = sndOn ? '🔊 Sound on' : '🔈 Sound off'; }
    var ca = $('#condA'), cb = $('#condB'); if (ca) ca.hidden = condM === 'elec'; if (cb) cb.hidden = condM !== 'elec';
  }
  function start(auto) {
    var hasTimeline = page === 'shape' || (page === 'cond' && condM !== 'elec');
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
  $('#lamp').addEventListener('input', function () { lampV = +this.value; });
  var QZ = [
    ['The shine of a metal is called', ['lustre', 'ductility', 'sonority'], 0],
    ['Beating a metal into thin sheets shows that it is', ['malleable', 'brittle', 'sonorous'], 0],
    ['Drawing a metal into wires shows that it is', ['ductile', 'brittle', 'dull'], 0],
    ['Which metal is liquid at room temperature?', ['Mercury', 'Iron', 'Sodium'], 0],
    ['Which metal is so soft that it can be cut with a knife?', ['Sodium', 'Iron', 'Copper'], 0],
    ['Which is a good conductor of electricity?', ['Copper', 'Sulfur', 'Wood'], 0],
    ['Which non-metal conducts electricity?', ['Graphite', 'Sulfur', 'Iodine'], 0],
    ['Which non-metal is the hardest natural substance?', ['Diamond', 'Coal', 'Sulfur'], 0],
    ['A metal that makes a ringing sound when struck is called', ['sonorous', 'brittle', 'malleable'], 0],
    ['Which non-metal is shiny?', ['Iodine', 'Sulfur', 'Oxygen'], 0],
    ['Lumps of sulfur broken by a hammer show that sulfur is', ['brittle', 'malleable', 'ductile'], 0]
  ];
  var done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  QZ.forEach(function (q) { var c = q[1][q[2]], a = q[1].slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd(q[0].length * 7 + i) * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } q[1] = a; q[2] = a.indexOf(c); });
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.g) { grpK = d.g; selI = 0; start(false); }
    if (d.i !== undefined) { selI = +d.i; refresh(); }
    if (d.h) { shapeS = d.h; start(); }
    if (d.w) { shapeM = d.w; start(); }
    if (d.m) { condM = d.m; start(); }
    if (d.k) { condS = d.k; start(false); }
    if (d.x) { excK = d.x; start(false); }
    if (d.q) { b.closest('.q').querySelector('.feedback').textContent = d.ok === '1' ? '✓ Correct.' : 'Not quite. Try again.'; if (!(d.q in done)) done[d.q] = d.ok === '1'; score(); }
    if (d.c === 'sw') { swOn = !swOn; refresh(); }
    if (d.c === 'snd') { sndOn = !sndOn; refresh(); }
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
