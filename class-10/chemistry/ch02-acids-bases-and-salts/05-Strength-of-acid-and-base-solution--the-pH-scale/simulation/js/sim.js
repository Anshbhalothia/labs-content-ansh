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
  var halfW = 7, halfH = 5, elev = .16, page = 'str', p = 0, target = 0, playing = false, pair = 'acid', phv = 2.2, phShown = 2.2, tool = 'ind', msel = 2.2, lifeK = 'tooth', lastRead = 7;
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an object';
  var CPK = { H: [0xf7f9fc, .24], O: [0xe8332b, .4], Cl: [0x35c26b, .62], Na: [0x7b61e8, .56], C: [0x454d5b, .36], S: [0xe8c52a, .55], N: [0x3b6fe0, .46] };
  var ENAME = { H: 'Hydrogen', O: 'Oxygen', Cl: 'Chlorine', Na: 'Sodium', C: 'Carbon', S: 'Sulfur', N: 'Nitrogen' };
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

  // ── 1 · strong and weak, side by side ──
  var UN = {
    hcl: { lab: 'Hydrochloric acid, HCl: strong acid', ph: 1.0, col: '#d7191c' }, ch3cooh: { lab: 'Ethanoic acid, CH₃COOH: weak acid', ph: 2.9, col: '#ee6a28' },
    naoh: { lab: 'Sodium hydroxide, NaOH: strong base', ph: 13.0, col: '#7e2fa3' }, nh3: { lab: 'Ammonia solution, NH₃: weak base', ph: 11.1, col: '#4a4fc3' }
  };
  var PAIRS = { acid: ['hcl', 'ch3cooh'], base: ['naoh', 'nh3'] };
  function unit(kind, i, split, root) {
    var halo = null, ax = V(1, 0, 0), up = {};
    if (kind === 'hcl') {
      atom('Cl', V(0, 0, 0), root, .78); up.h = atom('H', V(.82, 0, 0), root); up.hb = rod(V(0, 0, 0), V(.82, 0, 0), .06, A.bond, root);
      up.hy = h3oMol(V(0, 0, 0), root); up.hy.scale.setScalar(.01); up.hy.visible = false; halo = glowSprite('255,70,60', V(0, 0, 0), 1.8, root); halo.visible = false;
      return function (k) { up.h.visible = up.hb.visible = k < .2; up.h.position.x = .82 + k * 1.1; up.hy.visible = k > .15; var s = .8 * smooth(seg(k, .15, .55)); up.hy.scale.setScalar(Math.max(.01, s)); up.hy.position.set(.95 + .8 * k, .3 * k, .25); halo.visible = k > .45; halo.position.copy(up.hy.position); halo.material.opacity = .55 * seg(k, .45, .9); };
    }
    if (kind === 'naoh') {
      up.na = atom('Na', V(0, 0, 0), root, .82); up.oh = ionGroup('OH'); root.add(up.oh); up.oh.scale.setScalar(.9); halo = glowSprite('70,140,255', V(1, 0, 0), 1.8, root); halo.visible = false;
      return function (k) { up.na.position.x = -.55 * k; up.oh.position.set(1.0 + .8 * k, .3 * k, .1); up.oh.rotation.z = k * 1.2; halo.visible = k > .4; halo.position.copy(up.oh.position); halo.material.opacity = .5 * seg(k, .4, .9); };
    }
    if (kind === 'ch3cooh') {
      var c1 = V(-.75, -.05, 0), c2 = V(0, 0, 0), o1 = V(.28, .68, 0), o2 = V(.42, -.62, 0), hA = V(.95, -.7, 0), e = new T.Group(); e.scale.setScalar(.62); e.rotation.y = 0; root.add(e);
      atom('C', c1, e); atom('C', c2, e); atom('O', o1, e, .95); atom('O', o2, e, .95); rod(c1, c2, .06, A.bond, e); rod(c2, o2, .06, A.bond, e); [-.045, .045].forEach(function (d) { rod(V(c2.x, c2.y, d), V(o1.x, o1.y, d), .04, A.bond, e); });
      [[-1.15, .38, .3], [-1.2, -.45, .1], [-.95, -.1, -.62]].forEach(function (d) { var q = V(d[0], d[1], d[2]); atom('H', q, e, .85); rod(c1, q, .05, A.bond, e); });
      up.h = atom('H', hA, e); up.hb = rod(o2, hA, .06, A.bond, e); e.userData.info = 'Ethanoic acid molecule, CH₃COOH';
      if (!split) return function () { };
      up.hy = h3oMol(V(0, 0, 0), root); up.hy.visible = false; halo = glowSprite('255,70,60', V(0, 0, 0), 1.8, root); halo.visible = false;
      return function (k) { up.h.visible = up.hb.visible = k < .2; up.hy.visible = k > .15; var s = .8 * smooth(seg(k, .15, .55)); up.hy.scale.setScalar(Math.max(.01, s)); up.hy.position.set(.8 + .8 * k, -.5 + .3 * k, .3); halo.visible = k > .45; halo.position.copy(up.hy.position); halo.material.opacity = .55 * seg(k, .45, .9); };
    }
    // ammonia, NH3
    var n = atom('N', V(0, 0, 0), root, .85); [[.62, -.38, .2], [-.45, -.38, .55], [-.4, -.38, -.56]].forEach(function (d) { var q = V(d[0], d[1], d[2]); atom('H', q, root); rod(V(0, 0, 0), q, .06, A.bond, root); });
    n.userData.info = 'Ammonia molecule, NH₃';
    if (!split) return function () { };
    up.h4 = atom('H', V(.1, .78, 0), root); up.b4 = rod(V(0, 0, 0), V(.1, .78, 0), .06, A.bond, root); up.oh = ionGroup('OH'); root.add(up.oh); up.oh.scale.setScalar(.9); halo = glowSprite('70,140,255', V(0, 0, 0), 1.8, root); halo.visible = false;
    return function (k) { up.h4.visible = up.b4.visible = k > .2; up.oh.visible = k > .1; up.oh.position.set(.9 + .8 * k, .9 + .3 * k, .1); halo.visible = k > .4; halo.position.copy(up.oh.position); halo.material.opacity = .5 * seg(k, .4, .9); };
  }
  SC.str = function () {
    halfW = 8.4; halfH = 5.6; elev = .14; floorY = -3.7;
    var ks = PAIRS[pair], by = floorY, R = 2.25, H = 5.2, xs = [-2.95, 2.95], meters = [], liqs = [], units = [], tg = [];
    ks.forEach(function (kind, bi) {
      var x = xs[bi], U = UN[kind], strong = bi === 0, lm = liqMat(0x9fd0ee, .5);
      liqs.push(beaker(x, by, R, H, 4.6, lm, U.lab)); put(geo.box, B.shelf, V(x, by - .08, 0), null).scale.set(5.4, .16, 3.6);
      var sgn = bi === 0 ? -1 : 1;
      meters.push(pHMeter(sgn * 6.6, -.4, V(x, by + 6.0, 0), 4.5));
      call(U.lab, V(x, by - .75), V(x, by + .1));
      var list = [];
      for (var i = 0; i < 10; i++) {
        var ang = i * 2.399, rad = .35 + .95 * ((i * 3) % 5) / 4, px = x + Math.cos(ang) * rad, pz = Math.sin(ang) * rad, py = by + .95 + (i % 5) * .72;
        var root = new T.Group(); root.position.set(px, py, pz); root.scale.setScalar(1.3); group.add(root);
        var dx = x - px, dz = 0 - pz; root.rotation.y = -Math.atan2(dz, dx);
        var split = strong || i === 3;
        list.push({ root: root, x: px, y: py, z: pz, up: unit(kind, i, split, root), split: split, t0: strong ? .12 + i * .045 : .34, i: i });
      }
      units.push(list);
      tg.push([call(strong ? (pair === 'acid' ? 'H₃O⁺ ion' : 'OH⁻ ion') : (pair === 'acid' ? 'Un-ionised acid molecule' : 'Un-ionised NH₃ molecule'), V(x + (strong ? -1.7 : 1.7), by + 5.6), V(x + (strong ? -.2 : .3), by + 3.9)), strong]);
    });
    call('pH meter', V(-6.6, floorY + 3.55), V(-6.6, floorY + 2.5)); call('pH meter', V(6.6, floorY + 3.55), V(6.6, floorY + 2.5));
    var key = $('.v-key'); if (key) key.textContent = pair === 'acid' ? 'Red glow: H₃O⁺ · Green: Cl · Grey: C · Red: O · White: H' : 'Blue glow: OH⁻ · Violet: Na · Blue: N · Red: O · White: H';
    return function (t, time) {
      units.forEach(function (list, bi) {
        list.forEach(function (u) { var k = u.split ? smooth(seg(t, u.t0, u.t0 + .2)) : 0; u.up(k); var j = Math.sin(time * 1.3 + u.i * 1.9) * .07; u.root.position.set(u.x + j, u.y + Math.sin(time * 1.1 + u.i) * .09, u.z + Math.cos(time * 1.2 + u.i * 1.3) * .06); });
        var U = UN[ks[bi]], c = seg(t, .55, .78), v = 7 + (U.ph - 7) * smooth(seg(t, .62, .92));
        liqs[bi].material.color.copy(mixc('#9fd0ee', U.col, c)); liqs[bi].material.opacity = .5 + .08 * c; meters[bi].set(t < .6 ? '7.0' : fmtPh(v)); tg[bi][0].show(t > .4);
        STR.v[bi] = v;
      });
    };
  };
  var STR = { v: [7, 7] };

  // ── 2 · the pH scale with everyday substances ──
  function dropProfile(s) { var o = [[0, -.65 * s]], i, a; for (i = 1; i <= 14; i++) { a = -Math.PI / 2 + i / 14 * (Math.PI * .98); o.push([.55 * s * Math.cos(a), (-.1 + .55 * Math.sin(a)) * s]); } o.push([.18 * s, .5 * s]); o.push([.06 * s, .8 * s]); o.push([0, .98 * s]); return o; }
  var ITEMS = [
    ['Stomach acid', 1.2, function (g) { lathe([[0, 0], [.72, 0], [.78, .1], [.3, .95], [.22, 1.3], [.3, 1.38], [.2, 1.42], [.15, 1.32], [.16, 1.0]], glass(), V(0, 0, 0), 'Gastric juice, pH about 1.2', g); lathe([[0, .04], [.68, .04], [.74, .1], [.52, .5], [0, .5]], B.juice, V(0, 0, 0), 'Gastric juice, pH about 1.2', g).renderOrder = 1; }],
    ['Lemon juice', 2.2, function (g) { var pts = [], i; for (i = 0; i <= 16; i++) { var t = i / 16; pts.push([Math.max(.05, .56 * Math.pow(Math.sin(Math.PI * t), .6)), -.64 + 1.28 * t]); } var m = lathe(pts, B.lemon, V(0, .56, 0), 'Lemon, juice pH about 2.2', g); m.rotation.z = Math.PI / 2 - .25; var l = put(geo.ball, B.leaf, V(.66, .88, 0), null, g); l.scale.set(.28, .05, .14); l.rotation.z = .5; }],
    ['Tomato juice', 4.1, function (g) { var t = put(geo.ball, B.tomato, V(0, .56, 0), 'Tomato, juice pH about 4.1', g); t.scale.set(.68, .58, .68); for (var i = 0; i < 5; i++) { var a = i * 1.2566, l = put(geo.ball, B.leaf, V(Math.cos(a) * .2, 1.0, Math.sin(a) * .2), null, g); l.scale.set(.27, .045, .09); l.rotation.y = -a; l.rotation.z = .12; } put(new T.CylinderGeometry(.04, .05, .2, 12), B.stem, V(0, 1.1, 0), null, g); }],
    ['Milk', 6.5, function (g) { put(geo.box, B.white, V(0, .5, 0), 'Milk, pH about 6.5', g).scale.set(.85, 1, .85); var rf = put(geo.box, B.white, V(0, 1.0, 0), null, g); rf.scale.set(.6, .6, .85); rf.rotation.z = Math.PI / 4; put(geo.box, B.blueP, V(0, .5, .43), null, g).scale.set(.6, .42, .02); put(geo.box, B.blueP, V(0, 1.1, 0), null, g).scale.set(.1, .12, .86); }],
    ['Pure water', 7.0, function (g) { lathe(dropProfile(1), B.drop, V(0, .72, 0), 'Pure water, pH 7', g); }],
    ['Blood', 7.4, function (g) { lathe(dropProfile(1), B.blood, V(0, .72, 0), 'Blood, pH about 7.4', g); }],
    ['Baking soda', 8.3, function (g) { lathe([[0, 0], [.38, 0], [.72, .2], [.86, .62], [.9, .66], [.82, .63], [.64, .3], [0, .24]], B.white, V(0, 0, 0), 'Baking soda, pH about 8.3', g); var m = put(geo.ball, B.powder, V(0, .55, 0), null, g); m.scale.set(.74, .36, .74); }],
    ['Soap', 10, function (g) { var b = put(geo.box, B.soap, V(0, .22, 0), 'Soap, pH about 10', g); b.scale.set(1.15, .4, .72); b.rotation.y = .35; [[.4, .8, .2, .2], [-.3, 1.0, .1, .26], [.1, 1.2, -.1, .16], [-.55, .62, .2, .14], [.62, 1.1, -.2, .12]].forEach(function (q) { var s = put(geo.ball, B.bubble, V(q[0], q[1], q[2]), null, g); s.scale.setScalar(q[3]); }); }],
    ['NaOH solution', 13.5, function (g) { lathe([[0, 0], [.5, 0], [.53, .05], [.53, .9], [.42, 1.12], [.22, 1.24], [.22, 1.34]], B.white, V(0, 0, 0), 'Sodium hydroxide solution, pH about 13.5', g); put(new T.CylinderGeometry(.25, .25, .24, 24), B.cap, V(0, 1.42, 0), null, g); put(new T.CylinderGeometry(.54, .54, .42, 32), A.ink, V(0, .5, 0), null, g); var d = put(geo.box, B.lemon, V(0, .5, .53), null, g); d.scale.set(.2, .2, .02); d.rotation.z = Math.PI / 4; }]
  ];
  function xOf(v) { return -6.65 + v * .95; }
  SC.scale = function () {
    halfW = 8.2; halfH = 6.9; elev = .17; floorY = -5.0; camY = .4; var i;
    put(geo.box, A.base, V(0, -.75, 0), 'Base of the pH scale').scale.set(15.6, .3, 1.5);
    var sw = [], nums = [];
    for (i = 0; i <= 14; i++) {
      var s = put(geo.box, mat(PHC[i], { roughness: .35, clearcoat: .7 }), V(xOf(i), 0, 0), 'pH ' + i + ' on the universal indicator scale'); s.scale.set(.93, .9, 1); sw.push(s);
      tagSprite(String(i), group, V(xOf(i), 0, .62), .56);
    }
    put(geo.box, B.shelf, V(0, 1.95, -.2), 'Display shelf').scale.set(15.6, .22, 1.3);
    var items = ITEMS.map(function (it, k) {
      var gx = -6.7 + k * 1.675, g = new T.Group(); g.position.set(gx, 2.06, 0); group.add(g); it[2](g); g.userData.y0 = 2.06; g.userData.info = it[0] + ': pH about ' + it[1];
      rod(V(gx, 1.9, 0), V(xOf(it[1]), .5, 0), .012, A.ink); call(it[0], V(gx, k % 2 ? 4.7 : 5.5), V(gx, 3.3)); return g;
    });
    var mk = new T.Group(); group.add(mk); var cone = put(new T.ConeGeometry(.3, .62, 28), mat(0xdc143c), V(0, 0, 0), 'pH marker', mk); cone.rotation.x = Math.PI; put(geo.ball, A.red, V(0, .5, 0), null, mk).scale.setScalar(.2);
    var mg = glowSprite('255,194,14', V(0, .5, .2), 1.6, mk);
    // magnifier: glass sphere showing the ions at the chosen pH
    var lens = new T.Group(); group.add(lens); lens.userData.info = 'Magnified view of the solution';
    put(new T.SphereGeometry(1.5, 48, 32), glass(), V(0, 0, 0), 'Magnified view of the solution', lens).renderOrder = 2;
    [-1, 1].forEach(function (sd) { rod(V(sd * .42, 2.65, 0), V(sd * 1.14, .98, 0), .03, A.ink, lens); });
    var hs = [], os = [];
    for (i = 0; i < 34; i++) { var d = put(geo.ball, A.hyd, V(0, 0, 0), 'H₃O⁺ ion', lens); d.scale.setScalar(.14); d.userData = { u: rnd(i * 3 + 1), v: rnd(i * 5 + 2), w: rnd(i * 7 + 3), ph: i * 1.7 }; hs.push(d); }
    for (i = 0; i < 34; i++) { var e = put(geo.ball, A.hyx, V(0, 0, 0), 'OH⁻ ion', lens); e.scale.setScalar(.14); e.userData = { u: rnd(i * 11 + 1), v: rnd(i * 13 + 2), w: rnd(i * 17 + 3), ph: i * 2.3 }; os.push(e); }
    var lt = V(0, -4.3, 0); call('Magnified: ions in the solution', lt, V(0, -3.55, 0));
    call('Stronger acid ←', V(xOf(1.3), -1.2)); call('Acidic · pH below 7', V(xOf(3.6), -1.2)); call('Neutral', V(xOf(7), -1.2)); call('Basic · pH above 7', V(xOf(10.4), -1.2)); call('→ Stronger base', V(xOf(12.7), -1.2));
    var key = $('.v-key'); if (key) key.textContent = 'Red: H₃O⁺ · Blue: OH⁻';
    return function (t, time) {
      var dt = Math.min(.05, Math.max(0, time - lastTime)); lastTime = time; phShown += (phv - phShown) * Math.min(1, dt * 5);
      var v = phShown, x = xOf(v), col = phColor(v);
      mk.position.set(x, 1.0 + Math.sin(time * 3) * .06, .1); cone.material.color.copy(lin('#' + col.getHexString())); mg.material.opacity = .5;
      sw.forEach(function (s, j) { var on = Math.abs(j - v) < .5; s.position.z = on ? .22 : 0; s.scale.y = on ? 1.08 : .9; });
      items.forEach(function (g, k) { var on = Math.abs(ITEMS[k][1] - v) < .55; g.position.y = g.userData.y0 + (on ? .22 + Math.sin(time * 3) * .05 : 0); g.rotation.y = on ? time * .9 : g.rotation.y * .9; });
      lens.position.set(x * .55, -3.05, .3); lt.set(x * .55, -4.75, 0);
      var a = LAB.clamp((7 - v) / 6, -1, 1), nH = a > 0 ? Math.round(3 + 31 * a) : Math.round(Math.max(0, 3 + 3 * a)), nO = a < 0 ? Math.round(3 + 31 * -a) : Math.round(Math.max(0, 3 - 3 * a));
      function place(list, n) { list.forEach(function (d, j) { var u = d.userData; d.visible = j < n; var th = u.u * 6.283 + time * .15, ph = Math.acos(2 * u.v - 1), r = 1.12 * Math.cbrt(u.w); d.position.set(r * Math.sin(ph) * Math.cos(th) + Math.sin(time * 1.1 + u.ph) * .07, r * Math.cos(ph) + Math.sin(time * 1.3 + u.ph) * .07, r * Math.sin(ph) * Math.sin(th)); }); }
      place(hs, nH); place(os, nO);
    };
  };

  // ── 3 · measuring pH ──
  var MS = [[2.2, 'Lemon juice'], [4.1, 'Tomato juice'], [7, 'Pure water'], [8.3, 'Baking soda solution'], [10, 'Soap solution'], [13.5, 'NaOH solution']];
  var CN = ['red', 'red', 'red', 'orange-red', 'orange', 'yellow-orange', 'yellow', 'green', 'blue-green', 'blue', 'blue', 'indigo', 'violet', 'purple', 'purple'];
  var TN = { ind: 'Universal indicator', paper: 'pH paper', meter: 'pH meter' };
  function msName(v) { var n = ''; MS.forEach(function (m) { if (Math.abs(m[0] - v) < .05) n = m[1]; }); return n; }
  var MEAS = { v: null };
  SC.meas = function () {
    halfW = 7.6; halfH = 6.3; elev = .15; floorY = -3.9; camY = .3; var by = floorY, v = msel, col = phColor(v), i, colL = lin('#' + col.getHexString());
    var lift = new T.Group(); group.add(lift); var sv = group; group = lift;
    put(geo.box, A.steel, V(0, by + .12, 0), 'Platform').scale.set(4.2, .24, 3.4);
    var lm = liqMat(0xcfe9f5, .4), L = beaker(0, by + .24, 1.9, 4.3, 3.3, lm, 'Beaker with ' + msName(v).toLowerCase()); group = sv;
    put(geo.box, A.base, V(0, by - .02, 0), 'Lab jack').scale.set(4.8, .12, 3.8);
    var sw = [], x0 = -4.9; put(geo.box, A.card, V(0, by + 6.9, -.6), 'Colour chart card').scale.set(10.8, 1.35, .12);
    for (i = 0; i <= 14; i++) { var s = put(geo.box, mat(PHC[i], { roughness: .4, clearcoat: .6 }), V(x0 + i * .7, by + 6.8, -.48), 'Universal indicator colour for pH ' + i); s.scale.set(.6, .72, .12); sw.push(s); tagSprite(String(i), group, V(x0 + i * .7, by + 7.55, -.3), .5); }
    var ptr = put(new T.ConeGeometry(.28, .6, 24), A.red, V(0, by + 6.1, -.3), 'Matching colour'); ptr.rotation.z = Math.PI;
    call('Universal indicator colour chart', V(-4.2, by + 8.45), V(x0 + .2, by + 7.1));
    var dropper = null, drops = [], strip = null, meter = null, wet = null;
    if (tool === 'ind') {
      dropper = new T.Group(); dropper.position.set(0, by + 5.5, 0); group.add(dropper); dropper.userData.info = 'Dropper with universal indicator';
      lathe([[0, 0], [.04, 0], [.1, .35], [.16, .5], [.16, 2.1], [0, 2.1]], A.glassRod, V(0, 0, 0), null, dropper); put(geo.ball, B.cap, V(0, 2.55, 0), null, dropper).scale.set(.3, .46, .3);
      for (i = 0; i < 3; i++) { var d = put(geo.ball, mat(col.getHex(), { transparent: true, opacity: .9, roughness: .1 }), V(0, 0, 0), 'Drop of universal indicator'); d.scale.setScalar(.12); d.material.color.copy(colL); drops.push(d); }
      call('Dropper with universal indicator', V(3.6, by + 6.0), V(.3, by + 7.0));
    } else if (tool === 'paper') {
      strip = new T.Group(); group.add(strip); strip.userData.info = 'pH paper strip';
      put(geo.box, mat(0xf3edd6, { roughness: .9, clearcoat: 0 }), V(0, 0, 0), null, strip).scale.set(.34, 2.6, .03); wet = put(geo.box, mat(0xf3edd6, { roughness: .9, clearcoat: 0 }), V(0, -1.35, .02), null, strip); wet.scale.set(.34, 1.0, .03);
      call('pH paper strip', V(3.6, by + 5.2), V(.1, by + 5.0)); call('Wet end changes colour', V(-3.6, by + 5.2), V(0, by + 4.0));
    } else {
      meter = pHMeter(5.0, -.4, V(0, by + 5.4, 0), 1.5); call('Digital pH meter', V(5.0, floorY + 3.7), V(5.0, floorY + 2.5)); call('Glass electrode', V(-3.0, by + 5.5), V(0, by + 4.9));
    }
    call((msName(v) || 'Solution') + ' being tested', V(0, by - .85), V(0, by + .6));
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var lf = tool === 'meter' ? 1.05 * smooth(seg(t, .06, .26)) : 0; lift.position.y = lf;
      var c = tool === 'ind' ? seg(t, .3, .62) : tool === 'paper' ? 0 : 0; lm.color.copy(mixc('#cfe9f5', '#' + col.getHexString(), c)); lm.opacity = .4 + .22 * c;
      if (tool === 'paper') { var y = t < .35 ? by + 6.6 - 2.0 * smooth(seg(t, .06, .3)) : t < .55 ? by + 4.6 + 1.3 * smooth(seg(t, .35, .55)) : by + 5.9; var xx = t < .55 ? 0 : 3.2 * smooth(seg(t, .55, .72)); strip.position.set(xx, y, .1); strip.rotation.z = -.05 * smooth(seg(t, .55, .72)); wet.material.color.copy(mixc('#f3edd6', '#' + col.getHexString(), seg(t, .2, .42))); }
      if (tool === 'ind') { var sq = Math.sin(Math.PI * seg(t, .08, .22)); dropper.position.set(0, by + 5.5 + .2 * sq, 0); dropper.children[1].scale.y = .46 - .1 * sq; for (var j = 0; j < 3; j++) { var q = seg(t, .12 + j * .06, .24 + j * .06); drops[j].visible = q > 0 && q < 1; drops[j].position.set(0, by + 5.45 - q * q * 1.9, 0); } }
      var lastRead = 7, txt = ''; if (tool === 'meter') { var rv = t < .32 ? null : v + (7.3 - v) * (1 - smooth(seg(t, .32, .78))) * (t < .78 ? 1 : 0); txt = rv === null ? '-.-' : fmtPh(rv + (t < .78 ? Math.sin(time * 9) * .06 * (1 - seg(t, .5, .78)) : 0)); meter.set(txt); }
      MEAS.t = t; MEAS.txt = txt;
      var pm = tool === 'meter' ? seg(t, .8, .9) : seg(t, .78, .9); ptr.visible = pm > 0; ptr.position.set(x0 + v * .7, by + 6.15 + Math.sin(time * 3) * .05, -.3);
      sw.forEach(function (s, j) { var on = pm > 0 && Math.abs(j - v) < .5; s.position.z = on ? -.3 : -.48; s.scale.y = on ? .9 : .72; });
    };
  };

  // ── 4 · pH in everyday life ──
  function molar(x, sc, roots) {
    var g = new T.Group(); g.position.set(x, 0, 0); g.scale.setScalar(sc); group.add(g);
    var sg = new T.SphereGeometry(1, 72, 52), pa = sg.attributes.position, i, ep = .62;
    for (i = 0; i < pa.count; i++) { var px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i), th = Math.atan2(pz, px);
      px = Math.sign(px) * Math.pow(Math.abs(px), ep); pz = Math.sign(pz) * Math.pow(Math.abs(pz), ep); var r2 = px * px + pz * pz;
      if (py > 0) py = py * .72 + .17 * Math.pow(Math.abs(Math.cos(2 * th + .5)), 1.2) * Math.min(1, py * 1.6) * Math.sqrt(r2) - .16 * Math.exp(-r2 * 6) * py; else py *= .75;
      pa.setXYZ(i, px, py, pz); }
    sg.computeVertexNormals(); var cr = put(sg, B.enamel, V(0, 1.0, 0), 'Tooth enamel (the hard outer layer)', g); cr.scale.set(1.5, 1.25, 1.35);
    if (roots) [-1, 1].forEach(function (sd) { sweep([V(sd * .62, -.1, 0), V(sd * .7, -1.0, 0), V(sd * .62, -2.0, 0), V(sd * .45, -3.0, 0)], function (u) { return .55 - .4 * u; }, B.root, g, 'Root of the tooth'); });
    return { g: g, crown: cr, geom: sg };
  }
  function toothScene() {
    halfW = 8.8; halfH = 6.0; elev = .14; floorY = -4.2; var by = floorY, i, ty = by + 4.1, cx = 1.4, S = 1.3;
    var gumT = mat(0xe58a93, { transparent: true, opacity: .5, depthWrite: false, roughness: .45, clearcoat: .5 });
    var gm = put(geo.box, gumT, V(1.4, ty - 1.3, 0), 'Gum and jaw bone'); gm.scale.set(12.4, 3.0, 3.6); gm.renderOrder = 1;
    var m1 = molar(-3.3, 1.0, false), m3 = molar(6.1, 1.0, false), m2 = molar(cx, S, true); [m1.g, m3.g, m2.g].forEach(function (g) { g.position.y = ty; });
    var topY = ty + 1.0 * S + 1.25 * S * .95, cav = put(geo.ball, B.cavity, V(cx + .35, topY - .12, .1), 'Cavity (tooth decay)'); cav.scale.setScalar(.001);
    var pl = [], bac = [], N = 12, pa = m2.geom.attributes.position, nn = m2.geom.attributes.normal, picks = [];
    for (i = 0; i < pa.count; i++) if (pa.getY(i) > .25 && i % 41 === 0) picks.push(i);
    for (i = 0; i < N; i++) { var vi = picks[Math.floor(i / N * picks.length)], pos = V(cx + pa.getX(vi) * 1.5 * S, ty + 1.0 * S + pa.getY(vi) * 1.25 * S, pa.getZ(vi) * 1.35 * S), dir = V(nn.getX(vi), nn.getY(vi), nn.getZ(vi)).normalize();
      var b = put(geo.ball, B.plaque, pos.clone().addScaledVector(dir, .03), 'Plaque: a film of bacteria'); b.scale.setScalar(.22 + .08 * rnd(i)); b.userData = { base: pos, dir: dir, s: .22 + .08 * rnd(i) }; pl.push(b);
      var g2 = put(geo.ball, B.germ, pos.clone().addScaledVector(dir, .25), 'Bacterium'); g2.scale.set(.15, .08, .08); g2.userData.i = i; bac.push(g2); }
    var cubes = []; for (i = 0; i < 3; i++) { var cb = put(geo.box, B.sugar, V(cx - .8 + i * .8, by + 11, .2), 'Sugar cube'); cb.scale.setScalar(.38); cb.rotation.set(.5 * i, .4, .2); cubes.push(cb); }
    var ions = [], oh = []; for (i = 0; i < 16; i++) { var h = put(geo.ball, A.hyd, V(0, 0, 0), 'H₃O⁺ ion (acid made by bacteria)'); h.scale.setScalar(.17); h.userData = { k: i % N, ph: i * 1.9 }; ions.push(h); }
    for (i = 0; i < 12; i++) { var o2 = put(geo.ball, A.hyx, V(0, 0, 0), 'OH⁻ ion (from toothpaste)'); o2.scale.setScalar(.17); o2.userData = { k: i % N, ph: i * 2.3 }; oh.push(o2); }
    var brush = new T.Group(); group.add(brush); brush.userData.info = 'Toothbrush with toothpaste';
    put(geo.box, B.white, V(0, .62, 0), null, brush).scale.set(2.2, .24, .78); var hd = put(geo.box, A.blue, V(3.4, .95, 0), null, brush); hd.scale.set(4.6, .3, .42); hd.rotation.z = .1;
    for (i = 0; i < 14; i++) for (var jz = 0; jz < 3; jz++) put(geo.box, mat(0xbfe3ff, { roughness: .6, clearcoat: 0 }), V(-.95 + i * .146, .3, -.26 + jz * .26), null, brush).scale.set(.06, .5, .06);
    var pst = put(geo.ball, B.paste, V(0, .06, 0), 'Toothpaste (a mild base)', brush); pst.scale.set(1.0, .14, .36);
    var gx = -7.2, gy = by + 1.2, gs = [], yOf = function (v) { return gy + (v - 4) / .5 * .62; };
    for (i = 0; i < 8; i++) { var vv = 7.5 - i * .5, bb = put(geo.box, mat('#' + phColor(vv).getHexString(), { roughness: .4, clearcoat: .6 }), V(gx, yOf(vv), 0), 'Mouth pH ' + vv.toFixed(1)); bb.scale.set(.85, .58, .6); }
    var crit = put(geo.box, A.red, V(gx + .35, yOf(5.5) - .31, .1), 'Critical pH 5.5'); crit.scale.set(1.7, .06, .7);
    var gm2 = put(new T.ConeGeometry(.26, .55, 24), A.ink, V(gx + 1.15, gy, .1), 'Mouth pH now'); gm2.rotation.z = Math.PI / 2;
    [7.5, 6, 5.5, 4].forEach(function (v) { tagSprite(v.toFixed(1), group, V(gx - .95, yOf(v), .3), .42); });
    var tCrit = call('Critical pH 5.5', V(gx + 1.2, yOf(5.5) - 1.0), V(gx + .4, yOf(5.5) - .31)), tTeeth = call('Mouth pH', V(gx, yOf(7.5) + 1.2), V(gx, yOf(7.5) + .4));
    var tE = call('Enamel', V(5.0, ty + 4.9), V(cx + 1.8, topY - .3)), tP = call('Plaque (bacteria)', V(-1.4, ty + 5.3), V(cx - 1.0, topY - .1)), tA = call('Acid, H₃O⁺', V(5.5, ty + 6.0), V(cx + 2.1, topY + .3)), tC = call('Cavity', V(-1.0, ty + 3.9), V(cx + .35, topY - .12)), tR = call('Root', V(5.6, ty - 2.4), V(cx + .9, ty - 1.9)), tGum = call('Gum', V(-1.0, ty - 2.6), V(-.4, ty - 1.0)), tT = call('Toothpaste (basic)', V(4.8, topY + 3.2), V(cx, topY + .5));
    var key = $('.v-key'); if (key) key.textContent = 'Red: H₃O⁺ · Blue: OH⁻ · Green: bacteria';
    return function (t, time) {
      var mouth = t < .22 ? 7.2 : t < .55 ? 7.2 - 2.4 * smooth(seg(t, .22, .55)) : t < .66 ? 4.8 : 4.8 + 2.6 * smooth(seg(t, .66, .92)); LIFE.ph = mouth; LIFE.t = t;
      cubes.forEach(function (c, j) { var q = seg(t, .04 + j * .03, .17 + j * .03); c.position.y = by + 11 + (topY + .2 - by - 11) * q * q; c.rotation.x += .03; var s = (1 - seg(t, .2, .3 + j * .02)) * .38; c.scale.setScalar(Math.max(.001, s)); c.visible = s > .01; });
      var pr = seg(t, .24, .5); pl.forEach(function (b) { b.scale.setScalar(b.userData.s * (1 + .7 * pr)); });
      bac.forEach(function (b) { var q = b.userData.i, u = pl[q].userData; b.position.copy(u.base).addScaledVector(u.dir, .22 + .06 * Math.sin(time * 3 + q)); b.rotation.z = time * 2 + q; });
      var nI = Math.round(16 * seg(t, .26, .5) * (1 - seg(t, .68, .86)));
      ions.forEach(function (h, j) { h.visible = j < nI; var u = pl[h.userData.k].userData, a = h.userData.ph, w = .5 + .35 * Math.sin(time * 1.5 + a); h.position.copy(u.base).addScaledVector(u.dir, w).add(V(Math.sin(time + a) * .2, Math.cos(time * 1.2 + a) * .15, Math.sin(time * .9 + a) * .15)); });
      var nO = Math.round(12 * seg(t, .72, .92));
      oh.forEach(function (h, j) { h.visible = j < nO; var u = pl[h.userData.k].userData, a = h.userData.ph; h.position.copy(u.base).addScaledVector(u.dir, .8 + .2 * Math.sin(time * 1.4 + a)).add(V(Math.cos(time + a) * .18, Math.sin(time * 1.1 + a) * .2, 0)); });
      var gr = smooth(seg(t, .3, .64)); cav.scale.setScalar(Math.max(.001, .55 * gr)); cav.visible = gr > .02;
      var bq = smooth(seg(t, .6, .72)), out = smooth(seg(t, .94, 1)), sc2 = t < .72 ? 0 : Math.sin(time * 8) * .55 * (1 - out);
      brush.position.set(cx - .2 + sc2 + 3.0 * out, topY + .05 + 6.0 * (1 - bq) + 3 * out, .1); brush.rotation.z = -.04 - .1 * (1 - bq); brush.visible = t > .59;
      pst.scale.x = 1.0 * (1 - .5 * seg(t, .8, .95));
      gm2.position.y = yOf(mouth); gm2.material.color.copy(lin('#' + phColor(mouth).getHexString()));
      tP.show(t > .22 && t < .95); tA.show(nI > 2); tC.show(gr > .3); tT.show(t > .62 && t < .93); tE.show(true); tCrit.show(true); tGum.show(true); tR.show(true);
    };
  }
  var LIFE = { ph: 7, t: 0 };
  function soilScene() {
    halfW = 8.2; halfH = 6.0; elev = .2; floorY = -3.6; camY = .7; var by = floorY, i, bx = [-5.0, 0, 5.0], ph0 = [4.5, 6.8, 8.8], beds = [], tags = [];
    function fh(v) { return LAB.clamp(1 - Math.abs(v - 6.8) / 3.1, .12, 1); }
    bx.forEach(function (x, k) {
      put(geo.box, B.soil, V(x, by + .55, 0), 'Soil').scale.set(3.9, 1.1, 3.0); put(geo.box, B.soilD, V(x, by + .08, 0), null).scale.set(3.9, .2, 3.0);
      [[0, 1.53, 4.1, .16, .2], [0, -1.53, 4.1, .16, .2]].forEach(function (b) { put(geo.box, B.wood2, V(x + b[0], by + .9, b[1]), 'Wooden bed').scale.set(b[2], .5, b[3]); }); [-2, 2].forEach(function (s) { put(geo.box, B.wood2, V(x + s, by + .9, 0), null).scale.set(.16, .5, 3.0); });
      for (i = 0; i < 14; i++) { var st = put(geo.ball, B.concrete, V(x - 1.6 + rnd(i + k * 20) * 3.2, by + 1.1, -1.2 + rnd(i * 3 + k) * 2.4), null); st.scale.setScalar(.06 + .05 * rnd(i + 5)); }
      var pg = new T.Group(); pg.position.set(x, by + 1.1, 0); group.add(pg); pg.userData.info = 'Tomato plant'; var stem = put(new T.CylinderGeometry(.07, .12, 1, 14), B.stem, V(0, .5, 0), null, pg), leaves = [], fr = [];
      for (i = 0; i < 8; i++) { var l = put(geo.ball, B.leaf, V(0, 0, 0), null, pg); l.userData = { a: i * 2.4, h: (i + 1) / 8 }; leaves.push(l); }
      for (i = 0; i < 3; i++) { var f = put(geo.ball, B.tomato, V(0, 0, 0), 'Tomato (fruit)', pg); fr.push(f); }
      beds.push({ pg: pg, stem: stem, leaves: leaves, fr: fr, x: x, pH: ph0[k], lc: new T.Color() });
      var sg = put(geo.box, B.wood2, V(x - 1.55, by + 1.7, 1.55), 'Soil sign', null); sg.scale.set(.08, 1.2, .08); put(geo.box, A.card, V(x - 1.55, by + 2.5, 1.58), null).scale.set(1.0, .55, .06);
      tags.push(call('', V(x, by + 5.8), V(x, by + 4.8)));
    });
    var lime = [], man = [];
    for (i = 0; i < 24; i++) { var q = put(geo.ball, B.lime, V(0, -20, 0), 'Slaked lime (a base)'); q.scale.setScalar(.09 + .05 * rnd(i)); q.userData = { u: rnd(i * 3), v: rnd(i * 5), s: i / 24 }; lime.push(q); }
    for (i = 0; i < 18; i++) { var q2 = put(geo.ball, B.soilD, V(0, -20, 0), 'Organic manure (slightly acidic)'); q2.scale.setScalar(.11 + .06 * rnd(i + 9)); q2.userData = { u: rnd(i * 7), v: rnd(i * 11), s: i / 18 }; man.push(q2); }
    var tl = call('Slaked lime (base) neutralises acidic soil', V(-5, by + 8.0), V(-5, by + 5.6)), tm = call('Organic manure lowers a high pH', V(5.2, by + 8.0), V(5.2, by + 5.6));
    function pH(k, t) { var s = smooth(seg(t, .55, .85)); return k === 0 ? 4.5 + 2.1 * s : k === 2 ? 8.8 - 1.6 * s : 6.8; }
    return function (t, time) {
      var grow = smooth(seg(t, .02, .45)), txt = [];
      beds.forEach(function (b, k) {
        var v = pH(k, t), f = fh(v), h = (.15 + 2.8 * f) * (.25 + .75 * grow); b.cur = f; b.pH = v; txt.push(v.toFixed(1));
        b.stem.scale.set(1, h, 1); b.stem.position.y = h / 2; b.stem.rotation.z = (1 - f) * .12 * Math.sin(time * .8) * 0;
        b.lc.set('#b4a24a').lerp(new T.Color('#3f9d3a'), smooth(f)); 
        b.leaves.forEach(function (l, j) { var u = l.userData, y = h * (.25 + .75 * u.h), sz = (.35 + .5 * f) * (.4 + .6 * grow), dr = (1 - f) * 1.0; var r = .12 + sz * .75; l.position.set(Math.cos(u.a) * r, y - dr * .15, Math.sin(u.a) * r); l.scale.set(sz, .06, sz * .42); l.rotation.set(0, -u.a, -(.25 + dr) * 1.0 + Math.sin(time * 1.1 + j) * .03); l.material = b.mat || (b.mat = B.leaf.clone()); l.material.color.copy(lin('#' + b.lc.getHexString())); });
        b.fr.forEach(function (fr, j) { var on = f > .85 && grow > .9 ? seg(t, .86, 1) + (t < .6 ? 1 : 0) : 0; fr.visible = on > .01 || (k === 1 && grow > .7); var s = (k === 1 ? smooth(seg(grow, .7, 1)) : on) * .3; fr.scale.setScalar(Math.max(.001, s)); fr.position.set(.55 * Math.cos(j * 2.1 + .5), h * (.4 + .12 * j), .55 * Math.sin(j * 2.1 + .5)); });
        tags[k].text((k === 0 ? 'Acidic soil' : k === 1 ? 'Ideal soil' : 'Basic soil') + ' · pH ' + v.toFixed(1));
      });
      lime.forEach(function (q) { var u = q.userData, s = seg(t, .5 + u.s * .08, .66 + u.s * .08); q.visible = s > 0 && s < 1; q.position.set(bx[0] - 1.2 + 2.4 * u.u, by + 7.6 - 6.4 * s * s, -1 + 2 * u.v); });
      man.forEach(function (q) { var u = q.userData, s = seg(t, .5 + u.s * .08, .66 + u.s * .08); q.visible = s > 0 && s < 1; q.position.set(bx[2] - 1.2 + 2.4 * u.u, by + 7.6 - 6.4 * s * s, -1 + 2 * u.v); });
      tl.show(t > .45 && t < .9); tm.show(t > .45 && t < .9); LIFE.soil = txt.join(' · '); LIFE.t = t;
    };
  }
  function rainScene() {
    halfW = 8.4; halfH = 6.6; elev = .16; floorY = -3.7; camY = 1.0; var by = floorY, i;
    var gnd = put(geo.box, mat(0x6fae4a, { roughness: .9, clearcoat: 0 }), V(0, by - .1, 0), 'Ground'); gnd.scale.set(18, .3, 7);
    put(geo.box, B.concrete, V(-6.2, by + 1.2, -.4), 'Factory building').scale.set(3.4, 2.4, 2.6); [-6.9, -5.7].forEach(function (x) { var c = put(new T.CylinderGeometry(.28, .36, 3.0, 24), B.concrete, V(x, by + 3.7, -.4), 'Chimney'); c.castShadow = true; });
    var smoke = []; for (i = 0; i < 14; i++) { var s = glowSprite('110,115,125', V(0, 0, 0), 1.2); smoke.push(s); }
    var cl = []; for (i = 0; i < 9; i++) { var cc = put(geo.ball, B.cloud, V(-2.2 + (i % 5) * .95 + (i > 4 ? .5 : 0), by + 8.1 + (i > 4 ? .5 : 0) + Math.sin(i * 1.7) * .15, 0), 'Cloud'); cc.scale.set(.95 + .15 * rnd(i), .7, .8); cl.push(cc); }
    var rain = []; for (i = 0; i < 90; i++) { var r = put(new T.CylinderGeometry(.022, .022, .6, 6), mat(0x9bd0f2, { transparent: true, opacity: .75, roughness: .1, clearcoat: 0 }), V(0, 0, 0), null); r.userData = { x: -4.0 + rnd(i * 3) * 9.5, z: -1.5 + rnd(i * 7) * 3, s: rnd(i * 13), }; rain.push(r); r.castShadow = false; }
    var col = new T.Group(); col.position.set(-1.6, by, .6); group.add(col); col.userData.info = 'Marble monument';
    put(geo.box, B.marble, V(0, .25, 0), null, col).scale.set(1.8, .5, 1.8); put(geo.box, B.marble, V(0, .65, 0), null, col).scale.set(1.4, .3, 1.4); var cy = put(new T.CylinderGeometry(.5, .56, 2.8, 36), B.marble, V(0, 2.2, 0), null, col); put(geo.box, B.marble, V(0, 3.75, 0), null, col).scale.set(1.5, .3, 1.5); put(geo.box, B.marble, V(0, 4.05, 0), null, col).scale.set(1.9, .24, 1.9);
    var pits = []; for (i = 0; i < 26; i++) { var a = i * 2.4, pt = put(geo.ball, B.cavity, V(Math.cos(a) * .53, .95 + rnd(i * 5) * 2.4, Math.sin(a) * .53), null, col); pt.scale.setScalar(.001); pt.userData.s = .04 + .05 * rnd(i + 2); pits.push(pt); }
    var pond = put(new T.CylinderGeometry(2.6, 2.6, .28, 56), B.pond, V(4.3, by + .1, .4), 'Lake'); pond.renderOrder = 2; var pm = pond.material;
    var fish = []; for (i = 0; i < 4; i++) { var f = new T.Group(); group.add(f); f.userData.info = 'Fish'; var bd = put(geo.ball, B.fish, V(0, 0, 0), null, f); bd.scale.set(.42, .2, .16); var tl2 = put(new T.ConeGeometry(.16, .3, 4), B.fish, V(-.48, 0, 0), null, f); tl2.rotation.z = Math.PI / 2; f.userData = { a: i * 1.6, r: .9 + .4 * (i % 2), die: .5 + i * .1 }; fish.push(f); }
    var trees = [[.4, 2.6], [-3.9, 2.0]].map(function (q) { var g = new T.Group(); g.position.set(q[0], by, -1.4); group.add(g); g.userData.info = 'Tree'; put(new T.CylinderGeometry(.14, .2, q[1] * .6, 14), B.wood2, V(0, q[1] * .3, 0), null, g); var cn = put(new T.ConeGeometry(.9, q[1] * .9, 24), mat(0x2f8a3a, { roughness: .8, clearcoat: 0 }), V(0, q[1] * .8, 0), null, g); return cn; });
    var tF = call('Factory: SO₂ and NO₂ gases', V(-6.4, by + 6.2), V(-6.3, by + 5.2)), tC = call('Acid rain, pH below 5.6', V(-3.0, by + 10.6), V(-1.2, by + 8.5)), tM = call('Marble monument being eaten away', V(-3.0, by + 6.6), V(-1.6, by + 3.2)), tL = call('Lake: fish cannot live in acidic water', V(5.0, by + 3.4), V(4.3, by + .7)), tT = call('Trees damaged', V(1.2, by + 5.6), V(.4, by + 3.4));
    var key = $('.v-key'); if (key) key.textContent = '';
    return function (t, time) {
      var gas = seg(t, .02, .2), rainK = seg(t, .22, .4), dam = seg(t, .35, 1), rph = 5.6 - 1.4 * smooth(seg(t, .2, .9)); LIFE.ph = t < .22 ? 5.6 : rph; LIFE.t = t;
      smoke.forEach(function (s, j) { var u = (time * .3 + j / 14) % 1, side = j % 2 ? -5.7 : -6.9; s.visible = gas > 0; s.position.set(side + u * (4 + 1.4 * (j % 3)) * .6 - 0 + u * u * 3, by + 5.2 + u * 3.2 + (side + 6.3) * 0, -.4 + Math.sin(j) * .2); s.scale.setScalar(.9 + u * 1.8); s.material.opacity = Math.max(0, .6 * (1 - u) * gas); });
      var dark = mixc('#aab2bd', '#4f5662', seg(t, .1, .4)); cl.forEach(function (c) { c.material.color.copy(dark); });
      rain.forEach(function (r) { var u = r.userData, y = by + 8 - (((time * 3.6 + u.s * 8) % 8) / 8) * 7.6; r.visible = rainK > .02; r.position.set(u.x, y, u.z); r.material.opacity = .75 * rainK; });
      cy.material.color.copy(mixc('#eeeeea', '#a79f86', dam * .9)); pits.forEach(function (p2) { p2.scale.setScalar(Math.max(.001, p2.userData.s * smooth(seg(dam, p2.userData.s * 6, p2.userData.s * 6 + .4)))); });
      pm.color.copy(mixc('#3d8fd0', '#5d7a52', dam)); pm.opacity = .8 + .1 * dam;
      fish.forEach(function (f) { var u = f.userData, ang = time * .5 + u.a, k = 1 - smooth(seg(dam, u.die, u.die + .2)); f.position.set(4.3 + Math.cos(ang) * u.r, by + .3 + (1 - k) * .1, .4 + Math.sin(ang) * u.r * .6); f.rotation.y = -ang + Math.PI; f.rotation.x = (1 - k) * 3.1; f.scale.setScalar(k > .02 ? .9 : .001); });
      trees.forEach(function (c) { c.material.color.copy(lin('#' + new T.Color('#2f8a3a').lerp(new T.Color('#9a8a3c'), dam).getHexString())); });
      tF.show(gas > .3); tC.show(rainK > .3); tM.show(dam > .5); tL.show(dam > .3); tT.show(dam > .6);
    };
  }
  SC.life = function () { return (lifeK === 'soil' ? soilScene : lifeK === 'rain' ? rainScene : toothScene)(); };
  SC['quiz-tab'] = function () {
    halfW = 6.4; halfH = 4.6; elev = .38; floorY = -2.2; var i, ring = new T.Group(); group.add(ring);
    for (i = 0; i <= 14; i++) { var a = i / 15 * Math.PI * 2, s = put(geo.box, mat(PHC[i], { roughness: .35, clearcoat: .7 }), V(Math.sin(a) * 3.6, 0, Math.cos(a) * 3.6), 'pH ' + i); s.scale.set(.95, 1.1, .5); s.rotation.y = a; }
    var h3 = h3oMol(V(0, 0, 0), group); h3.scale.setScalar(1.7); var g1 = glowSprite('255,70,60', V(0, 0, 0), 3.6); g1.position.y = 0; call('Lower pH: more H₃O⁺', V(-3.4, 3.2), V(-1, .8)); call('Higher pH: more OH⁻', V(3.4, 3.2), V(2.6, 1.2));
    return function (t, time) { ring.rotation.y = time * .25; h3.rotation.y = time * .7; h3.position.y = Math.sin(time * 1.2) * .15; g1.material.opacity = .28 + .08 * Math.sin(time * 2); };
  };

  var TITLES = { str: 'Equal concentrations: strong and weak', scale: 'The pH scale and everyday substances', meas: 'Measuring pH', life: 'pH in everyday life', 'quiz-tab': 'The pH scale at a glance' };
  var DUR = { str: 22, meas: 13, life: 22 };
  var STRN = {
    acid: ['Two beakers hold the same concentration (0.1 mol/L) of different acids.', 'In hydrochloric acid every HCl molecule gives its H to water. H₃O⁺ and Cl⁻ ions are formed.', 'In ethanoic acid only a few molecules give up H⁺. Most stay as molecules.', 'Universal indicator and a pH meter show the result: more H₃O⁺ means lower pH.', 'HCl (pH 1) is a strong acid. Ethanoic acid (pH about 3) is a weak acid.'],
    base: ['Two beakers hold the same concentration (0.1 mol/L) of different bases.', 'Sodium hydroxide separates completely into Na⁺ and OH⁻ ions.', 'In ammonia solution only a few NH₃ molecules take H from water to form OH⁻.', 'Universal indicator and a pH meter show the result: more OH⁻ means higher pH.', 'NaOH (pH 13) is a strong base. Ammonia solution (pH about 11) is a weak base.']
  };
  var STRI = { acid: ['100% ionised', 'About 1 in 100 ionised'], base: ['100% ionised', 'About 1 in 100 ionised'] };
  var STRL = { acid: ['HCl', 'CH₃COOH'], base: ['NaOH', 'NH₃'] };
  var MEASN = {
    ind: ['A beaker of the test solution and a bottle of universal indicator.', 'Add a few drops of universal indicator to the solution.', 'The colour of the solution changes.', 'Compare it with the colour chart.', 'The matching colour gives the pH.'],
    paper: ['A beaker of the test solution and a strip of pH paper.', 'Dip the end of the strip in the solution.', 'The wet end changes colour.', 'Hold it next to the colour chart.', 'The matching colour gives the pH.'],
    meter: ['A digital pH meter and the test solution.', 'The beaker is raised so the glass electrode dips into the solution.', 'The reading settles on a steady value.', 'Compare with the colour chart.', 'A pH meter gives a precise value, such as 4.1.']
  };
  var LIFEN = {
    tooth: ['Sugar from food reaches the plaque on the teeth.', 'Bacteria in the plaque turn sugar into acid. The mouth pH falls.', 'Below pH 5.5 the enamel starts to dissolve and a cavity forms.', 'Brushing with toothpaste, which is basic, neutralises the acid.', 'The pH rises again and decay is stopped. Brush after meals.'],
    soil: ['Plants grow best in soil with a pH close to neutral.', 'Plants in very acidic or basic soil grow poorly.', 'Acidic soil is treated with slaked lime, a base.', 'Basic soil is treated with organic manure, which makes it more acidic.', 'With the pH corrected, the plants recover.'],
    rain: ['Factories release gases such as SO₂ and NO₂.', 'The gases dissolve in cloud water to form acids.', 'Rain with pH below 5.6 is called acid rain.', 'Acid rain eats away marble, damages trees and acidifies lakes.', 'When the pH of a lake falls, fish cannot survive.']
  };
  var LIFES = { tooth: 'Mouth pH', soil: 'Soil pH', rain: 'Rain pH' };
  function stateTooth() { return LIFE.ph < 5.5 ? 'Enamel is dissolving' : LIFE.t > .7 ? 'Enamel is safe' : 'Enamel is safe'; }
  function note() {
    var t = '', i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4;
    if (page === 'str') {
      t = STRN[pair][i]; var kk = PAIRS[pair];
      setText('#la', STRL[pair][0]); setText('#lb', STRL[pair][1]); setText('#pa', fmtPh(STR.v[0])); setText('#pb', fmtPh(STR.v[1])); setText('#ia', p > .35 ? STRI[pair][0] : '—'); setText('#ib', p > .35 ? STRI[pair][1] : '—');
    } else if (page === 'scale') {
      var v = phv, d = 7 - v; t = v < 6.9 ? 'More H₃O⁺ ions than OH⁻ ions: the solution is acidic. Each unit lower is 10 times more H₃O⁺.' : v <= 7.1 ? 'Equal numbers of H₃O⁺ and OH⁻ ions: the solution is neutral.' : 'More OH⁻ ions than H₃O⁺ ions: the solution is basic. Each unit higher is 10 times more OH⁻.';
      setText('#sPh', v.toFixed(1)); setText('#sNature', natureOf(v)); setText('#sH', hconcOf(v)); setText('#sOH', hconcOf(14 - v));
      setText('#sX', Math.abs(d) < .05 ? 'Same as pure water' : Math.round(Math.pow(10, Math.abs(d))).toLocaleString('en-IN') + '× ' + (d > 0 ? 'more H₃O⁺' : 'more OH⁻') + ' than pure water');
    } else if (page === 'meas') {
      t = MEASN[tool][i]; setText('#mTool', TN[tool]); setText('#mName', msName(msel));
      var done = p > (tool === 'meter' ? .78 : .62), ci = CN[Math.round(msel)];
      setText('#mVal', !done ? '—' : tool === 'meter' ? msel.toFixed(1) : 'Colour: ' + ci + ' → pH ≈ ' + Math.round(msel));
    } else if (page === 'life') {
      t = LIFEN[lifeK][i]; setText('#lWhat', LIFES[lifeK]);
      if (lifeK === 'soil') { setText('#lPh', LIFE.soil || '—'); setText('#lState', p < .5 ? 'Poor growth in the acidic and basic beds' : p < .85 ? 'Treating the soil…' : 'All three beds are healthy'); }
      else if (lifeK === 'tooth') { setText('#lPh', LIFE.ph.toFixed(1)); setText('#lState', stateTooth()); }
      else { setText('#lPh', LIFE.ph.toFixed(1)); setText('#lState', LIFE.ph < 5.6 ? 'Acid rain' : 'Normal rain (pH about 5.6)'); }
    } else return;
    var el = $('#' + page + ' .note'); if (el && el.textContent !== t) el.textContent = t;
  }
  function natureOf(v) { return v < 3 ? 'Strongly acidic' : v < 6.9 ? 'Weakly acidic' : v <= 7.1 ? 'Neutral' : v <= 11 ? 'Weakly basic' : 'Strongly basic'; }
  function hconcOf(v) { var val = Math.pow(10, -v), e = Math.floor(Math.log10(val) + 1e-9), m = val / Math.pow(10, e); return m.toFixed(1) + ' × 10' + sup(e) + ' mol/L'; }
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
    [['g', pair], ['t', tool], ['l', lifeK]].forEach(function (q) { $$('[data-' + q[0] + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + q[0]) === q[1])); }); });
    $$('[data-x]').forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.x - phv) < .05)); });
    $$('[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.m - msel) < .05)); });
    $('#phs').value = phv; setText('#phOut', phv.toFixed(1));
  }
  function start(auto) {
    var hasTimeline = page === 'str' || page === 'meas' || page === 'life';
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
  $('#phs').addEventListener('input', function () { phv = +this.value; refresh(); });
  var QZ = [['The pH scale usually runs from', ['0 to 14', '1 to 10', '7 to 14'], 0], ['A solution of pH 3 has how many times more H₃O⁺ than a solution of pH 5?', ['2 times', '20 times', '100 times'], 2], ['Two acids have the same concentration. The one with the lower pH is', ['the weaker acid', 'the stronger acid', 'a base'], 1], ['A strong acid in water', ['stays as molecules', 'ionises almost completely', 'gives OH⁻ ions'], 1], ['Blood has a pH of about 7.4. It is', ['slightly basic', 'strongly acidic', 'neutral'], 0], ['Tooth enamel starts to dissolve when the mouth pH falls below', ['7.0', '5.5', '2.0'], 1], ['Which substance is used to treat acidic soil?', ['Vinegar', 'Slaked lime', 'Common salt'], 1], ['Rain is called acid rain when its pH is below', ['5.6', '7.0', '8.5'], 0], ['A bee sting is acidic. Which gives relief?', ['Vinegar', 'Baking soda paste', 'Lemon juice'], 1]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.g) { pair = d.g; start(); }
    if (d.t) { tool = d.t; start(); }
    if (d.m) { msel = +d.m; start(); }
    if (d.l) { lifeK = d.l; start(); }
    if (d.x) { phv = +d.x; refresh(); }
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
