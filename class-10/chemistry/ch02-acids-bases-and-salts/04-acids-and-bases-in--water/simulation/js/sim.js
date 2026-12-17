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

  var T, scene, cam, renderer, orbit, group, anim, geo, A, floor, grid, info, goal = null, tags = [], layer, wires, showLabels = true, touched = false, texts = {}, glows = {}, bulbLight, floorY = -4.4, lastTime = 0;
  var halfW = 7, halfH = 5, elev = .16, page = 'cond', p = 0, target = 0, playing = false, sel = 'hcl', dk = 'hcl', way = 'right', dilf = 1, phv = 1, phShown = 1;
  var INTRO = 'Drag to rotate · scroll or pinch to zoom · tap an object';
  var CPK = { H: [0xf7f9fc, .24], O: [0xe8332b, .4], Cl: [0x35c26b, .62], Na: [0x7b61e8, .56], C: [0x454d5b, .36], S: [0xe8c52a, .55] };
  var ENAME = { H: 'Hydrogen', O: 'Oxygen', Cl: 'Chlorine', Na: 'Sodium', C: 'Carbon', S: 'Sulfur' };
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

  var SC = {};
  var SUBS = {
    hcl: { name: 'Dilute hydrochloric acid', cat: 'H', an: 'Cl', cl: 'H⁺', al: 'Cl⁻', nc: 8, na: 8, cond: 1 },
    h2so4: { name: 'Dilute sulfuric acid', cat: 'H', an: 'SO4', cl: 'H⁺', al: 'SO₄²⁻', nc: 10, na: 5, cond: 1 },
    naoh: { name: 'Sodium hydroxide solution', cat: 'Na', an: 'OH', cl: 'Na⁺', al: 'OH⁻', nc: 8, na: 8, cond: 1 },
    glucose: { name: 'Glucose solution', mol: 'glucose', ml: 'C₆H₁₂O₆', n: 6, cond: 0 },
    ethanol: { name: 'Ethanol solution', mol: 'ethanol', ml: 'C₂H₅OH', n: 8, cond: 0 },
    water: { name: 'Distilled water', mol: 'water', ml: 'H₂O', n: 6, cond: 0 }
  };
  function glucoseMol(parent) {
    var g = new T.Group(), ring = []; parent.add(g);
    for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3, q = V(.42 * Math.cos(a), 0, .42 * Math.sin(a)); ring.push(q); atom(i === 5 ? 'O' : 'C', q, g, .62); if (i) rod(ring[i - 1], q, .05, A.bond, g); if (i < 5) { var o = V(.78 * Math.cos(a), i % 2 ? .22 : -.22, .78 * Math.sin(a)); atom('O', o, g, .5); rod(q, o, .05, A.bond, g); } }
    rod(ring[5], ring[0], .05, A.bond, g); return g;
  }
  function ethanolMol(parent) {
    var g = new T.Group(); parent.add(g); var c1 = V(-.62, -.1, 0), c2 = V(.12, .2, 0), o = V(.82, -.15, 0), h = V(1.3, .1, 0);
    atom('C', c1, g, .9); atom('C', c2, g, .9); atom('O', o, g, .85); atom('H', h, g, .9);
    [[c1, c2], [c2, o], [o, h]].forEach(function (b) { rod(b[0], b[1], .06, A.bond, g); });
    [[-1, .3, .5], [-1, -.5, .2], [-.4, -.55, -.5]].forEach(function (d) { var q = V(c1.x + d[0] * .5, c1.y + d[1] * .8, d[2] * .8); atom('H', q, g, .7); rod(c1, q, .05, A.bond, g); });
    return g;
  }
  SC.cond = function () {
    halfW = 7.4; halfH = 5.6; elev = .17; floorY = -4.4;
    var S = SUBS[sel], by = floorY, lx = -1.05, rx = 1.05, i;
    // beaker with solution
    beaker(0, by, 2.3, 4.2, 3.0, liqMat(0x9fd4ff, .3), S.name);
    // wooden lid bar and graphite electrodes
    put(geo.box, A.wood, V(0, by + 4.12, 0), 'Wooden support', null).scale.set(5.3, .26, .95);
    [lx, rx].forEach(function (x, k) {
      var e = put(geo.rod, A.graphite, V(x, by + 2.5, 0), 'Graphite electrode'); e.scale.set(.15, 5.3, .15);
      var clip = put(geo.rod, A.steel, V(x, by + 5.3, 0), 'Terminal clip'); clip.scale.set(.22, .5, .22);
    });
    // battery (left), bulb (right)
    var bx = -5.3, cell = put(geo.rod, A.cellBody, V(bx, by + .85, 0), 'Battery'); cell.scale.set(.58, 1.7, .58);
    var band = put(geo.rod, A.cellBand, V(bx, by + .85, 0), 'Battery'); band.scale.set(.6, .8, .6);
    var cap = put(geo.rod, A.steel, V(bx, by + 1.82, 0), 'Positive terminal'); cap.scale.set(.22, .24, .22);
    var plus = tagSprite('+', group, V(bx, by + 2.3, 0), .62);
    // wires
    var wr = function (pts, m) { return sweep(pts.map(function (q) { return V(q[0], q[1], q[2] || 0); }), function () { return .06; }, m, group, 'Copper wire'); };
    wr([[lx, by + 5.55], [lx, by + 6.5], [-2.4, by + 6.5]], A.red);
    wr([[-3.6, by + 6.5], [bx, by + 6.5], [bx, by + 1.95]], A.red);
    wr([[bx + .55, by + .3], [-4.5, by + .25, -.8], [-3.7, by + .25, -3], [3.7, by + .25, -3], [4.4, by + .25, -.8], [4.7, by + .3]], A.black);
    wr([[5.7, by + .3], [6.2, by + .35], [6.2, by + 6.0], [rx, by + 6.0], [rx, by + 5.55]], A.black);
    // switch
    [-2.4, -3.6].forEach(function (x) { var po = put(geo.rod, A.steel, V(x, by + 6.5, 0), 'Switch post'); po.scale.set(.14, .5, .14); put(geo.ball, A.steel, V(x, by + 6.8, 0), null).scale.setScalar(.17); });
    var lever = new T.Group(); lever.position.set(-3.6, by + 6.8, 0); group.add(lever);
    var lv = put(geo.rod, A.red, V(.6, 0, 0), 'Switch lever', lever); lv.scale.set(.07, 1.2, .07); lv.rotation.z = Math.PI / 2; put(geo.ball, A.black, V(1.15, .02, 0), null, lever).scale.setScalar(.15);
    // bulb
    var ux = 5.2, base = put(geo.rod, A.brass, V(ux, by + .35, 0), 'Bulb holder'); base.scale.set(.62, .7, .62);
    var ring_ = put(new T.TorusGeometry(.42, .06, 10, 28), A.brass, V(ux, by + .78, 0), null); ring_.rotation.x = Math.PI / 2;
    lathe([[0, 0], [.4, 0], [.42, .4], [.62, .85], [.98, 1.45], [1.08, 2.05], [.92, 2.62], [.5, 2.98], [0, 3.06]], glass(), V(ux, by + .78, 0), 'Glass bulb');
    [-.14, .14].forEach(function (d) { var pp = put(geo.rod, A.steel, V(ux + d, by + .78 + .75, 0), null); pp.scale.set(.025, 1.5, .025); });
    var pts = []; for (i = 0; i <= 44; i++) pts.push(V(ux - .26 + i * .0118, by + .78 + 1.52 + Math.sin(i * 1.3) * .05, Math.cos(i * 1.3) * .05));
    var fil = sweep(pts, function () { return .022; }, A.filament, group, 'Tungsten filament');
    var halo = glowSprite('255,190,80', V(ux, by + .78 + 1.55, 0), 1);
    bulbLight.position.set(ux, by + .78 + 1.6, 1.2);
    // tags
    call(S.name, V(0, by - .75), V(.3, by + 1.3)); call('Graphite electrode (+)', V(-4.1, by + 4.5), V(lx, by + 5.3)); call('Graphite electrode (−)', V(4.0, by + 4.5), V(rx, by + 5.3));
    call('Battery', V(bx, by - .8), V(bx, by + .4)); call('Switch', V(-3, by + 7.7), V(-3, by + 6.9)); call('Bulb', V(ux, by - .8), V(ux, by + .4)); call('Beaker', V(3.5, by + .5), V(2.3, by + 1.0));
    // contents
    var ions = [], mols = [], reg = { x: 1.55, y0: by + .65, y1: by + 2.55, z: .85 };
    function scatter(n, mk, dir, sym, nlab) {
      for (var k = 0; k < n; k++) {
        var g = mk(); g.scale.setScalar(.78); g.userData.dir = dir; g.userData.bx = (rnd(k * 7 + dir * 13 + 1) * 2 - 1) * reg.x; g.userData.by = reg.y0 + rnd(k * 5 + dir * 3 + 2) * (reg.y1 - reg.y0); g.userData.bz = (rnd(k * 3 + dir * 11 + 3) * 2 - 1) * reg.z; g.userData.ph = k * 1.7;
        if (k < nlab) tagSprite(sym, g, V(0, (g.userData.top || .6) + .12, 0), .62);
        ions.push(g);
      }
    }
    if (S.cat) { scatter(S.nc, function () { return ionGroup(S.cat); }, 1, S.cl, 2); scatter(S.na, function () { return ionGroup(S.an); }, -1, S.al, 2); }
    else for (i = 0; i < S.n; i++) {
      var mg = S.mol === 'glucose' ? glucoseMol(group) : S.mol === 'ethanol' ? ethanolMol(group) : waterMol(V(0, 0, 0), group, .8);
      mg.userData.bx = (rnd(i * 3 + 1) * 2 - 1) * reg.x; mg.userData.by = reg.y0 + rnd(i * 5 + 2) * (reg.y1 - reg.y0); mg.userData.bz = (rnd(i * 7 + 3) * 2 - 1) * reg.z; mg.userData.ph = i * 1.3; mols.push(mg);
      if (i < 2) tagSprite(S.ml, mg, V(0, .95, 0), .62);
    }
    return function (t, time) {
      var cur = S.cond * smooth(seg(t, .12, .3)), close = smooth(seg(t, .06, .12));
      lever.rotation.z = (1 - close) * .85;
      bulbLight.intensity = cur * 2.6; A.filament.emissiveIntensity = .03 + cur * 5; halo.material.opacity = cur * .6; halo.scale.set(1 + cur * 5.2, 1 + cur * 5.2, 1);
      ions.forEach(function (g) {
        var u = g.userData, x = u.bx + u.dir * time * .42 * cur; x = ((x + 1.6) % 3.2 + 3.2) % 3.2 - 1.6;
        g.position.set(x * (reg.x / 1.6) , u.by + Math.sin(time * 1.6 + u.ph) * .12, u.bz + Math.cos(time * 1.3 + u.ph) * .1);
      });
      mols.forEach(function (g) { var u = g.userData; g.position.set(u.bx + Math.sin(time * .7 + u.ph) * .28, u.by + Math.sin(time * 1.1 + u.ph) * .15, u.bz + Math.cos(time * .6 + u.ph) * .2); g.rotation.y = time * .5 + u.ph; g.rotation.z = Math.sin(time + u.ph) * .4; });
    };
  };

  function ethanoic(pos) { // CH₃COOH, acidic H kept separate so it can leave
    var g = new T.Group(); g.position.copy(pos); group.add(g);
    var c1 = V(-.75, -.05, 0), c2 = V(0, 0, 0), o1 = V(.28, .68, 0), o2 = V(.42, -.62, 0), hA = V(.95, -.7, 0);
    atom('C', c1, g); atom('C', c2, g); atom('O', o1, g, .95); atom('O', o2, g, .95);
    [[c1, c2], [c2, o2]].forEach(function (b) { rod(b[0], b[1], .06, A.bond, g); });
    [-.045, .045].forEach(function (d) { rod(V(c2.x, c2.y, d), V(o1.x, o1.y, d), .04, A.bond, g); });
    [[-1.15, .38, .3], [-1.2, -.45, .1], [-.95, -.1, -.62]].forEach(function (d) { var q = V(d[0], d[1], d[2]); atom('H', q, g, .85); rod(c1, q, .05, A.bond, g); });
    var h = atom('H', pos.clone().add(hA), group), st = rod(o2, hA, .06, A.bond, g);
    return { g: g, h: h, hl: hA, stick: st, o2: o2 };
  }
  var DK = {
    hcl: ['HCl molecules sit among water molecules.', 'A water molecule moves towards the H of each HCl.', 'The H leaves chlorine and joins the water.', 'H₃O⁺ and Cl⁻ ions are formed.', 'HCl is completely ionised in water: it is a strong acid.'],
    naoh: ['Solid NaOH is made of Na⁺ and OH⁻ ions held together.', 'Water molecules pull on the ions.', 'The ions come apart.', 'Free Na⁺ and OH⁻ ions move through the water.', 'A base that dissolves in water is called an alkali.'],
    ch3cooh: ['Ethanoic acid molecules in water.', 'A water molecule approaches one of them.', 'Only one molecule gives up its H.', 'Most molecules stay as they are.', 'Ethanoic acid is a weak acid: few H₃O⁺ ions are formed.']
  };
  var DEQ = { hcl: 'HCl + H₂O → H₃O⁺ + Cl⁻', naoh: 'NaOH → Na⁺ + OH⁻   (in water)', ch3cooh: 'CH₃COOH + H₂O ⇌ CH₃COO⁻ + H₃O⁺' };
  SC.diss = function () {
    halfW = 7.1; halfH = 4.5; elev = .1; floorY = -3.4;
    var kind = dk, i, bg = [];
    put(geo.box, A.base, V(0, -3.2, 0), 'Base').scale.set(12.6, .4, 4.6);
    put(geo.box, glass(), V(0, .1, 0), 'Glass tank').scale.set(12.2, 6.2, 3.9);
    var wt = put(geo.box, liqMat(0x8fd0ff, .16), V(0, 0, 0), 'Water'); wt.scale.set(12.1, 5.6, 3.8); wt.renderOrder = 1;
    for (var cx = 0; cx < 7; cx++) for (var cy = 0; cy < 3; cy++) for (var cz = 0; cz < 2; cz++) {
      var wm = waterMol(V(-5.1 + cx * 1.7 + (cy % 2) * .55 + cz * .85, -2.55 + cy * 2.6 + cz * .35, -1.5 - cz * .5), group, .78);
      wm.userData.y0 = wm.position.y; wm.traverse(function (o) { o.castShadow = false; }); bg.push(wm);
    }
    call('Water molecules, H₂O', V(-4.9, 4.2), V(-4.2, 2.9));
    var upd = [], spots = [[-4.2, 1.25], [1.4, 1.25], [-4.2, -1.35], [1.4, -1.35]];
    function ionLabel(s, pos) { var l = tagSprite(s, group, pos, .78); l.userData.want = false; return l; }
    if (kind === 'hcl') {
      call('Hydrogen chloride molecule', V(-2, 4.2), V(-3.5, 1.3));
      spots.forEach(function (c, k) {
        var x0 = c[0], y0 = c[1], cl = atom('Cl', V(x0, y0, 0), group), h = atom('H', V(x0 + .95, y0, 0), group), st = rod(V(x0, y0, 0), V(x0 + .95, y0, 0), .08, A.bond);
        var w = waterMol(V(x0 + 2.8, y0, 0), group, 1); w.rotation.z = Math.PI / 2;
        var h3 = V(0, .62, .35), rodH = rod(V(0, 0, 0), h3, .07, A.bond, w); rodH.visible = false; w.userData.y0 = y0;
        var lp = ionLabel('H₃O⁺', V(x0 + 2.35, y0 + 1.05, 0)), lc = ionLabel('Cl⁻', V(x0 - 1.1, y0 + 1.05, 0));
        var hp = glowSprite('255,70,60', V(0, 0, 0), 2.6), hc = glowSprite('60,230,120', V(0, 0, 0), 2.6); hp.visible = hc.visible = false;
        var a = .05 + k * .06;
        upd.push(function (t, time) {
          var k1 = smooth(seg(t, a, a + .22)), k2 = smooth(seg(t, a + .2, a + .38)), k3 = smooth(seg(t, a + .34, a + .6));
          var wx = x0 + 2.8 - .7 * k1; w.position.set(wx, y0 + Math.sin(time * 1.6 + k) * .05 * (1 - k3), 0);
          var jig = k1 < 1 ? Math.sin(time * 22 + k) * .025 * k1 : 0;
          var clx = x0 - 1.1 * k3 + jig; cl.position.set(clx, y0 + .04 * Math.sin(time * 1.3 + k) * k3, 0);
          var P0 = V(x0 + .95, y0, 0), P1 = V(wx - .55, y0 + .22, .5), P2 = V(wx - .62, y0, .35), e = k2;
          h.position.copy(P0).multiplyScalar((1 - e) * (1 - e)).add(P1.clone().multiplyScalar(2 * (1 - e) * e)).add(P2.clone().multiplyScalar(e * e));
          if (k2 === 0) h.position.x = x0 + .95 - k3 * 1.1 * 0 + jig;
          st.visible = k2 < .05; rodH.visible = k2 >= 1;
          if (st.visible) { st.position.set(x0 + .475 + jig / 2, y0, 0); }
          lp.userData.want = lc.userData.want = k3 > .7;
          lp.position.set(wx + .35, y0 + 1.05, 0); lc.position.set(clx, y0 + 1.1, 0);
          hp.visible = hc.visible = k3 > .1; hp.position.set(wx, y0, 0); hc.position.set(clx, y0, 0); hp.material.opacity = hc.material.opacity = .5 * k3 * (.75 + .25 * Math.sin(time * 3 + k));
        });
      });
    } else if (kind === 'naoh') {
      call('Sodium hydroxide (ionic solid)', V(-2.2, 4.2), V(-3.4, 1.3));
      spots.forEach(function (c, k) {
        var x0 = c[0], y0 = c[1], na = atom('Na', V(x0, y0, 0), group), oh = new T.Group(); oh.position.set(x0 + 1.05, y0, 0); group.add(oh);
        atom('O', V(0, 0, 0), oh); atom('H', V(.52, .36, 0), oh); rod(V(0, 0, 0), V(.52, .36, 0), .06, A.bond, oh);
        var ln = ionLabel('Na⁺', V(x0 - 1.3, y0 + 1.0, 0)), lo = ionLabel('OH⁻', V(x0 + 2.4, y0 + 1.0, 0));
        var hn = glowSprite('110,100,255', V(0, 0, 0), 2.6), ho = glowSprite('255,70,60', V(0, 0, 0), 2.6); hn.visible = ho.visible = false;
        var a = .06 + k * .05;
        upd.push(function (t, time) {
          var k3 = smooth(seg(t, a + .1, a + .55)), pre = seg(t, a, a + .1);
          var nx = x0 - 1.25 * k3 + Math.sin(time * 18 + k) * .03 * (1 - k3) * pre, ox = x0 + 1.05 + 1.35 * k3;
          na.position.set(nx, y0 + Math.sin(time * 1.5 + k) * .06 * k3, 0); oh.position.set(ox, y0 + Math.cos(time * 1.3 + k) * .06 * k3, 0); oh.rotation.z = Math.sin(time * 1.2 + k) * .5 * k3;
          ln.userData.want = lo.userData.want = k3 > .8; ln.position.set(nx, y0 + 1.0, 0); lo.position.set(ox + .1, y0 + 1.0, 0);
          hn.visible = ho.visible = k3 > .1; hn.position.set(nx, y0, 0); ho.position.set(ox, y0, 0); hn.material.opacity = ho.material.opacity = .5 * k3 * (.75 + .25 * Math.sin(time * 3 + k));
        });
      });
    } else {
      call('Ethanoic acid molecule', V(-1.4, 4.2), V(-4.2, 1.3));
      var P = [[-4.2, 1.3], [1.0, 1.3], [4.5, 1.3], [-4.2, -1.35], [1.0, -1.35], [4.5, -1.35]], mols = [];
      P.forEach(function (c, k) { var m = ethanoic(V(c[0], c[1], 0)); m.base = V(c[0], c[1], 0); mols.push(m); });
      var m0 = mols[0], w = waterMol(V(-1.3, .6, 0), group, 1); w.rotation.z = Math.PI / 2; w.userData.y0 = .6;
      var h3 = V(0, .62, .35), rodH = rod(V(0, 0, 0), h3, .07, A.bond, w); rodH.visible = false;
      var lp = ionLabel('H₃O⁺', V(-1.0, 1.65, 0)), la = ionLabel('CH₃COO⁻', V(-4.2, 2.35, 0));
      var hp = glowSprite('255,70,60', V(-1.3, .6, 0), 2.6), hc = glowSprite('60,160,255', V(-4.2, 1.3, 0), 3.2); hp.visible = hc.visible = false;
      upd.push(function (t, time) {
        var k1 = smooth(seg(t, .08, .35)), k2 = smooth(seg(t, .3, .55)), k3 = smooth(seg(t, .5, .75));
        mols.forEach(function (m, k) { var dx = Math.sin(time * .9 + k * 2) * .12, dy = Math.cos(time * 1.1 + k) * .1; m.g.position.set(m.base.x + dx, m.base.y + dy, 0); if (k) m.h.position.set(m.base.x + dx + m.hl.x, m.base.y + dy + m.hl.y, 0); });
        var wx = -1.3 - 1.3 * k1; w.position.set(wx, m0.base.y - .7 + Math.sin(time * 1.6) * .05 * (1 - k3), 0);
        var hs = V(m0.g.position.x + m0.hl.x, m0.g.position.y + m0.hl.y, 0), P1 = V(wx - .55, hs.y + .1, .5), P2 = V(wx - .62, w.position.y, .35), e = k2;
        m0.h.position.copy(hs).multiplyScalar((1 - e) * (1 - e)).add(P1.clone().multiplyScalar(2 * (1 - e) * e)).add(P2.clone().multiplyScalar(e * e));
        m0.stick.visible = k2 < .05; rodH.visible = k2 >= 1;
        lp.userData.want = la.userData.want = k3 > .7; lp.position.set(wx + .35, w.position.y + 1.05, 0); la.position.set(m0.g.position.x, m0.g.position.y + 1.3, 0);
        hp.visible = hc.visible = k3 > .1; hp.position.set(wx, w.position.y, 0); hc.position.set(m0.g.position.x - .3, m0.g.position.y, 0);
        hp.material.opacity = .5 * k3 * (.75 + .25 * Math.sin(time * 3)); hc.material.opacity = .4 * k3 * (.75 + .25 * Math.sin(time * 3));
      });
    }
    return function (t, time) {
      bg.forEach(function (w, i) { wobble(w, time, i, .06); });
      upd.forEach(function (f) { f(t, time); });
    };
  };

  var tempNow = 25;
  var DN = {
    right: ['Concentrated acid is added to water from a dropping funnel.', 'Add the acid slowly, drop by drop.', 'Stirring spreads the heat. The temperature rises.', 'Heat is released: dissolving is exothermic.', 'Safe: the acid is now diluted.'],
    wrong: ['Water is added to concentrated acid.', 'A large amount of heat appears at once.', 'The mixture heats up quickly and spurts out.', 'Acid splashes can burn skin and crack the glass.', 'Never add water to concentrated acid.']
  };
  function thermometer(x, by, z) {
    var g = new T.Group(); g.position.set(x, 0, z); g.rotation.z = -.05; group.add(g);
    var y0 = by + .5; lathe([[0, 0], [.1, 0], [.1, 4.2], [0, 4.2]], glass(), V(0, y0, 0), 'Thermometer', g);
    put(geo.ball, A.hg, V(0, y0 + .02, 0), 'Thermometer bulb', g).scale.setScalar(.2);
    var col = put(geo.rod, A.hg, V(0, y0, 0), 'Mercury-free thermometer liquid', g); col.scale.set(.036, 1, .036);
    for (var i = 0; i <= 8; i++) { var tk = put(geo.box, A.ink, V(.11, y0 + .3 + i * .45, 0), null, g); tk.scale.set(i % 2 ? .1 : .16, .02, .02); tk.castShadow = false; }
    return { g: g, set: function (T_) { var hgt = .3 + (T_ - 20) / 80 * 3.6; col.scale.y = hgt; col.position.y = y0 + hgt / 2; }, top: V(x, y0 + 4.2, z) };
  }
  function pourScene(wrong) {
    halfW = 6.4; halfH = 5.7; elev = .13; floorY = -4.3;
    var by = floorY, bx = .9, r = 2.1, h = 3.9, lvl0 = 1.9, i;
    var inCol = wrong ? 0xf1d34a : 0x9fd4ff, inOp = wrong ? .82 : .3, fCol = wrong ? 0x9fd4ff : 0xf1d34a, fOp = wrong ? .35 : .82;
    var liq = beaker(bx, by, r, h, lvl0, liqMat(inCol, inOp), wrong ? 'Beaker of concentrated acid' : 'Beaker of water');
    // retort stand and dropping funnel
    put(geo.box, A.base, V(-4.4, by + .15, 0), 'Stand base').scale.set(2.2, .3, 2); rod(V(-4.4, by + .3, 0), V(-4.4, by + 8.9, 0), .1, A.steel);
    var fy = by + 5.3, fx = bx;
    var arm = rod(V(-4.4, fy + 2.0, 0), V(fx - .55, fy + 2.0, 0), .07, A.steel), clamp = put(new T.TorusGeometry(.62, .07, 12, 36), A.base, V(fx, fy + 2.0, 0), 'Clamp'); clamp.rotation.x = Math.PI / 2;
    lathe([[0, 0], [.06, 0], [.09, .12], [.09, .9], [.2, 1.0], [.2, 1.45], [.65, 2.2], [.95, 3.1], [.9, 3.8], [.55, 4.2], [.26, 4.35], [.3, 4.4], [.3, 4.5]], glass(), V(fx, fy, 0), 'Dropping funnel');
    var fl = lathe([[0, 0], [.18, 0], [.6, .75], [.88, 1.65], [.84, 2.2], [0, 2.2]], liqMat(fCol, fOp), V(fx, fy + 1.55, 0), wrong ? 'Water' : 'Concentrated acid'); fl.renderOrder = 1;
    var tap = put(geo.rod, A.blue, V(fx, fy + .55, 0), 'Stopcock'); tap.scale.set(.17, .5, .17); tap.rotation.z = Math.PI / 2; var hd = put(geo.box, A.blue, V(fx + .34, fy + .55, 0), 'Stopcock handle'); hd.scale.set(.13, .6, .13);
    put(geo.rod, A.cork, V(fx, fy + 4.55, 0), 'Stopper').scale.set(.34, .3, .34);
    var th = thermometer(bx + 1.25, by, .55);
    var stir = null; if (!wrong) { stir = new T.Group(); stir.position.set(bx, 0, 0); group.add(stir); rod(V(.15, by + 4.5, 0), V(.8, by + .45, 0), .075, A.glassRod, stir).userData.info = 'Glass stirring rod'; }
    var drops = [0, 1, 2].map(function () { var d = put(geo.ball, liqMat(fCol, .9), V(fx, fy, 0), 'Drop'); d.scale.set(.1, .15, .1); return d; });
    var stream = put(geo.rod, liqMat(fCol, .8), V(fx, fy, 0), 'Stream'); stream.scale.set(.085, 1, .085);
    var heat = [], steam = [], spl = [];
    for (i = 0; i < 16; i++) heat.push(glowSprite('255,140,60', V(0, 0, 0), 1.2));
    for (i = 0; i < 10; i++) steam.push(glowSprite('225,235,245', V(0, 0, 0), 1.6));
    var splM = liqMat(0xf1d34a, .9); for (i = 0; i < 36; i++) { var sp = put(geo.ball, splM, V(0, 0, 0), 'Acid droplet'); sp.scale.setScalar(.07 + rnd(i) * .09); spl.push(sp); }
    call(wrong ? 'Water (added too fast)' : 'Concentrated acid', V(-3.3, fy + 3.6), V(fx - .8, fy + 2.8)); call('Dropping funnel', V(4.1, fy + 3.3), V(fx + .9, fy + 3.0)); call('Stopcock', V(3.6, fy + .8), V(fx + .4, fy + .55));
    call(wrong ? 'Concentrated acid' : 'Water', V(4.7, by + 1.7), V(bx + 1.6, by + 1.4)); var tt = call('Thermometer', V(4.9, by + 4.2), V(bx + 1.35, by + 4.0)); var warn = call(wrong ? 'Acid spurts out!' : 'Stir all the time', V(-3.2, by + 5.2), V(bx - .4, by + 3.0));
    return function (t, time) {
      var act = seg(t, .05, .9), on = t > .05 && t < .93, lvl = lvl0 + .55 * smooth(act), surf = by + lvl;
      liq.scale.y = lvl - .18; fl.scale.y = Math.max(.08, 1 - .85 * smooth(act));
      var heatK = wrong ? smooth(seg(t, .12, .4)) : smooth(seg(t, .1, .95)) * .5;
      tempNow = wrong ? 25 + 52 * smooth(seg(t, .12, .4)) : 25 + 12 * smooth(seg(t, .1, .95)); th.set(tempNow); tt.text('Thermometer: ' + Math.round(tempNow) + ' °C');
      liq.material.color.copy(lin(inCol)).lerp(lin(wrong ? 0xf7e69a : 0xdff0e0), smooth(act) * (wrong ? .5 : .25));
      hd.rotation.x = on ? Math.PI / 2 : 0;
      var k = (time * (wrong ? 1.0 : 1.05)) % 1, top = fy, len = top - surf;
      drops.forEach(function (d, j) { var u = (k + j / 3) % 1; d.visible = on && !wrong; d.position.y = top - u * u * len; });
      stream.visible = on && wrong; stream.scale.y = len; stream.position.y = top - len / 2; stream.scale.x = stream.scale.z = .09 + .02 * Math.sin(time * 18);
      if (stir) { stir.rotation.y = time * 3.2; }
      heat.forEach(function (s, j) { var u = (time * .4 + j / heat.length) % 1; s.visible = true; s.position.set(bx + (rnd(j) * 2 - 1) * r * .6, surf + u * 2.4, (rnd(j + 9) * 2 - 1) * r * .5); s.material.opacity = heatK * (1 - u) * .45; });
      steam.forEach(function (s, j) { var u = (time * .3 + j / steam.length) % 1, w = wrong ? smooth(seg(t, .25, .5)) : 0; s.position.set(bx + (rnd(j + 3) * 2 - 1) * r * .5 + Math.sin(time + j) * .3, surf + .3 + u * 3.2, (rnd(j + 5) * 2 - 1) * r * .4); s.scale.set(1.2 + u * 1.5, 1.2 + u * 1.5, 1); s.material.opacity = w * (1 - u) * .35; });
      spl.forEach(function (s, j) {
        var tau = (time * 1.5 + rnd(j + 20) * 3) % 2.4, a = rnd(j) * Math.PI * 2, sp_ = 1.6 + rnd(j + 40) * 3.2, vy = 4.2 + rnd(j + 60) * 4;
        var y = surf + vy * tau - 4.9 * tau * tau * .9; s.visible = wrong && t > .15 && t < .93 && y > surf - .02;
        s.position.set(bx + Math.cos(a) * sp_ * tau * .6, y, Math.sin(a) * sp_ * tau * .6);
      });
      warn.show(wrong ? t > .3 : t > .2);
      warn.text(wrong ? (t > .6 ? 'Acid spurts out!' : 'Heat builds up fast!') : 'Stir all the time');
    };
  }
  function diluteScene() {
    halfW = 5.2; halfH = 5.5; elev = .12; floorY = -4.3;
    var by = floorY, r = 2.4, h = 6.4, i;
    var lm = liqMat(0xf08a4b, .42), b = beaker(0, by, r, h, 2, lm, 'Beaker of acid solution'), dots = [];
    for (i = 0; i < 24; i++) { var d = h3oMol(V(0, 0, 0), group); d.scale.setScalar(.62); d.userData = { u: rnd(i * 3 + 1), v: rnd(i * 5 + 2), w: rnd(i * 7 + 3), ph: i * 1.3 }; dots.push(d); if (i < 2) tagSprite('H₃O⁺', d, V(0, .95, 0), .8); }
    call('Same 24 H₃O⁺ ions', V(-3.6, by + 5.4), V(-1.2, by + 2.6)); var vt = call('Volume ×1.0', V(3.6, by + 5.9), V(r, by + 2)); call('Beaker', V(3.7, by + .4), V(r, by + .9));
    return function (t, time) {
      var lvl = 1.4 * dilf + .35, surf = by + lvl; b.scale.y = lvl - .18;
      b.material.color.copy(lin(0xf08a4b)).lerp(lin(0xf6dc96), seg(dilf, 1, 4)); b.material.opacity = .46 - .16 * seg(dilf, 1, 4);
      dots.forEach(function (d, j) {
        var u = d.userData, rr = Math.sqrt(u.u) * (r - .85), th = u.v * 6.283 + time * .15;
        d.position.set(rr * Math.cos(th) + Math.sin(time * .9 + u.ph) * .12, by + .75 + u.w * Math.max(.3, lvl - 1.5) + Math.sin(time * 1.2 + u.ph) * .1, rr * Math.sin(th) * .8);
        d.rotation.y = time * .4 + u.ph;
      });
      vt.text('Volume ×' + dilf.toFixed(1));
    };
  }
  SC.dil = function () { return way === 'dilute' ? diluteScene() : pourScene(way === 'wrong'); };

  function natureOf(v) { return v < 3 ? 'Strongly acidic' : v < 6.9 ? 'Weakly acidic' : v <= 7.1 ? 'Neutral' : v <= 11 ? 'Weakly basic' : 'Strongly basic'; }
  function hconcOf(v) { var val = Math.pow(10, -v), e = Math.floor(Math.log10(val) + 1e-9), m = val / Math.pow(10, e); return m.toFixed(1) + ' × 10' + sup(e) + ' mol/L'; }
  SC.ph = function () {
    halfW = 6.3; halfH = 5.2; elev = .16; floorY = -3.9;
    var by = floorY + .35, R = .98, H = 5.1, i, lvl = 3.4;
    // wooden rack block and tube
    put(geo.box, A.wood, V(0, floorY + .17, 0), 'Test-tube rack').scale.set(3.4, .34, 2.2);
    var ringT = put(new T.TorusGeometry(R + .12, .07, 12, 40), A.base, V(0, by + 1.5, 0), 'Rack ring'); ringT.rotation.x = Math.PI / 2;
    lathe(tubeProfile(R, H), glass(), V(0, by, 0), 'Test tube');
    var Ri = R - .07, pts = [[0, .07]]; for (i = 0; i <= 10; i++) { var a = i / 10 * Math.PI / 2; pts.push([Ri * Math.sin(a), .07 + Ri * (1 - Math.cos(a))]); } pts.push([Ri, lvl]); pts.push([Ri - .04, lvl + .015]); pts.push([0, lvl + .015]);
    var liq = lathe(pts, liqMat(0xd7191c, .5), V(0, by, 0), 'Solution with universal indicator'); liq.renderOrder = 1;
    // colour chart
    var sw = [], x0 = -4.9;
    put(geo.box, A.card, V(0, by + 6.55, -.4), 'Colour chart card').scale.set(10.6, 1.3, .12);
    for (i = 0; i <= 14; i++) {
      var s = put(geo.box, mat(PHC[i], { roughness: .4, clearcoat: .6 }), V(x0 + i * .7, by + 6.45, -.28), 'Universal indicator colour for pH ' + i); s.scale.set(.6, .72, .12); sw.push(s);
      var lt = tagSprite(String(i), group, V(x0 + i * .7, by + 7.05, -.1), .5);
    }
    var ptr = put(new T.ConeGeometry(.28, .6, 24), A.red, V(0, by + 5.6, -.1), 'Matching colour'); ptr.rotation.x = 0;
    // pH paper
    var paper = new T.Group(); paper.position.set(0, by + .35, .15); paper.rotation.z = -.1; group.add(paper);
    var wet = put(geo.box, mat(0xd7191c, { roughness: .8, clearcoat: 0 }), V(0, .0, 0), 'pH paper strip', paper), dry = put(geo.box, mat(0xf3edd6, { roughness: .9, clearcoat: 0 }), V(0, 0, 0), 'pH paper strip', paper);
    // ions
    var hs = [], os = [];
    for (i = 0; i < 28; i++) { var d = put(geo.ball, A.hyd, V(0, 0, 0), 'H₃O⁺ ion (hydronium)'); d.scale.setScalar(.17); d.userData = { u: rnd(i * 3 + 1), v: rnd(i * 5 + 2), w: rnd(i * 7 + 3), ph: i * 1.7 }; hs.push(d); }
    for (i = 0; i < 28; i++) { var e = put(geo.ball, A.hyx, V(0, 0, 0), 'OH⁻ ion (hydroxide)'); e.scale.setScalar(.17); e.userData = { u: rnd(i * 11 + 1), v: rnd(i * 13 + 2), w: rnd(i * 17 + 3), ph: i * 2.3 }; os.push(e); }
    call('Test tube with solution', V(-4.2, by + 2.8), V(-R, by + 2.4)); call('pH paper', V(3.4, by + 4.7), V(.6, by + 3.8)); call('Universal indicator colour chart', V(-4.3, by + 4.7), V(x0 + .2, by + 6.1));
    var key = $('.v-key'); if (key) key.textContent = 'Red: H₃O⁺ · Blue: OH⁻';
    return function (t, time) {
      var dt = Math.min(.05, Math.max(0, time - lastTime)); lastTime = time; phShown += (phv - phShown) * Math.min(1, dt * 5);
      var v = phShown, col = phColor(v);
      liq.material.color.copy(lin('#' + col.getHexString())); liq.material.opacity = .62;
      wet.material.color.copy(lin('#' + col.getHexString())); wet.scale.set(.32, 3.1, .02); wet.position.set(0, 1.55, 0); dry.scale.set(.32, 2.6, .02); dry.position.set(0, 4.4, 0);
      var ix = Math.round(LAB.clamp(v, 0, 14)), px = x0 + v * .7; ptr.position.set(px, by + 5.65 + Math.sin(time * 3) * .06, -.1); ptr.rotation.z = Math.PI; 
      sw.forEach(function (s, j) { var on = Math.abs(j - v) < .5; s.position.z = on ? -.1 : -.28; s.scale.y = on ? .9 : .72; });
      var a = LAB.clamp((7 - v) / 6, -1, 1), nH = a > 0 ? Math.round(2 + 26 * a) : Math.round(Math.max(0, 2 + 2 * a)), nO = a < 0 ? Math.round(2 + 26 * -a) : Math.round(Math.max(0, 2 - 2 * a));
      function place(list, n) { list.forEach(function (d, j) { var u = d.userData; d.visible = j < n; var rr = Math.sqrt(u.u) * (Ri - .3), th = u.v * 6.283 + time * .2; d.position.set(rr * Math.cos(th) + Math.sin(time * 1.1 + u.ph) * .06, by + .55 + u.w * (lvl - 1.0) + Math.sin(time * 1.3 + u.ph) * .06, rr * Math.sin(th)); }); }
      place(hs, nH); place(os, nO);
    };
  };
  SC['quiz-tab'] = function () {
    halfW = 5.6; halfH = 3.4; elev = .12; floorY = -2.9;
    var h3 = h3oMol(V(-3.6, 0, 0), group); h3.scale.setScalar(2.1);
    var oh = new T.Group(); oh.position.set(0, 0, 0); oh.scale.setScalar(2.1); group.add(oh); atom('O', V(-.22, 0, 0), oh); atom('H', V(.48, .0, 0), oh); rod(V(-.22, 0, 0), V(.48, 0, 0), .07, A.bond, oh);
    var w = waterMol(V(3.6, 0, 0), group, 2.1);
    var g1 = glowSprite('255,70,60', V(-3.6, 0, 0), 4.2), g2 = glowSprite('70,140,255', V(0, 0, 0), 4.0);
    call('Hydronium ion, H₃O⁺', V(-3.6, -2.6), V(-3.6, -.9)); call('Hydroxide ion, OH⁻', V(0, -2.6), V(0, -.8)); call('Water molecule, H₂O', V(3.6, -2.6), V(3.6, -.9));
    return function (t, time) { [h3, oh, w].forEach(function (m, i) { m.rotation.y = time * .7 + i; m.position.y = Math.sin(time * 1.2 + i) * .18; }); g1.material.opacity = .3 + .08 * Math.sin(time * 2); g2.material.opacity = .3 + .08 * Math.sin(time * 2 + 1); };
  };

  var TITLES = { cond: 'Does the solution conduct electricity?', diss: 'Ions forming in water (not to scale)', dil: 'Diluting an acid', ph: 'Universal indicator and the pH scale', 'quiz-tab': 'Ions and molecules in water' };
  var KEYS = { cond: 'White: H⁺ · Green: Cl⁻ · Violet: Na⁺ · Red/white: OH⁻ · Yellow: SO₄²⁻', diss: 'Red: O · White: H · Green: Cl · Violet: Na', dil: '', ph: 'Red: H₃O⁺ · Blue: OH⁻', 'quiz-tab': '' };
  var DUR = { cond: 12, diss: 18, dil: 16 };
  function note() {
    var t = '', i = p <= 0 ? 0 : p <= .25 ? 1 : p <= .5 ? 2 : p <= .75 ? 3 : 4;
    if (page === 'cond') {
      var S = SUBS[sel];
      t = p < .1 ? 'Choose a solution. The circuit switches on by itself.' : S.cat ? S.cl + ' ions move to the negative electrode and ' + S.al + ' ions to the positive one. The bulb glows.' : sel === 'water' ? 'Pure water has almost no ions, so the bulb stays off.' : 'The molecules stay neutral and no ions form, so the bulb stays off.';
      setText('#bulb', p < .3 ? 'Off' : S.cond ? 'Glows' : 'Stays off'); setText('#ionsOn', S.cat ? 'Yes: ' + S.cl + ', ' + S.al : 'No');
    } else if (page === 'diss') t = DK[dk][i];
    else if (page === 'dil') {
      t = way === 'dilute' ? 'The number of ions stays the same, but they spread through a bigger volume. The solution is ' + Math.round(100 / dilf) + '% as concentrated.' : DN[way][i];
      setText('#temp', way === 'dilute' ? '—' : Math.round(tempNow) + ' °C'); setText('#conc', way === 'dilute' ? Math.round(100 / dilf) + '%' : '—');
    } else if (page === 'ph') {
      t = phv < 6.9 ? 'More H₃O⁺ ions than OH⁻ ions: the solution is acidic.' : phv <= 7.1 ? 'Equal numbers of H₃O⁺ and OH⁻ ions: the solution is neutral.' : 'More OH⁻ ions than H₃O⁺ ions: the solution is basic.';
      setText('#nature', natureOf(phv)); setText('#hconc', hconcOf(phv)); setText('#phOut', phv.toFixed(1));
    } else return;
    var el = $('#' + page + ' .note'); if (el && el.textContent !== t) el.textContent = t;
  }
  function build() {
    anim = null; tags = []; if (!group) return;
    layer.querySelectorAll('.tag3d').forEach(function (e) { e.remove(); }); wires.textContent = '';
    scene.remove(group); group = new T.Group(); scene.add(group);
    bulbLight.intensity = 0; lastTime = 0; phShown = phv; tempNow = 25;
    anim = SC[page]();
    $('.v-top').textContent = TITLES[page]; $('.v-key').textContent = KEYS[page];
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

  function refresh() {
    [['s', sel], ['k', dk], ['w', way]].forEach(function (q) { $$('[data-' + q[0] + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + q[0]) === q[1])); }); });
    $$('[data-x]').forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.x - phv) < .05)); });
    setText('#dissEq', DEQ[dk]); $('#dctl').hidden = way === 'dilute'; $('#dbox').hidden = way !== 'dilute'; $('#phs').value = phv; setText('#dilOut', dilf.toFixed(1) + '×');
  }
  function start(auto) {
    var hasTimeline = page === 'cond' || page === 'diss' || (page === 'dil' && way !== 'dilute');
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
  $('#dilv').addEventListener('input', function () { dilf = +this.value; refresh(); });
  var QZ = [['Acids produce which ions in water?', ['H⁺ (as H₃O⁺)', 'OH⁻', 'Na⁺'], 0], ['A glucose solution does not conduct electricity because', ['it gives no ions in water', 'it is a strong acid', 'it is a base'], 0], ['How should concentrated acid be diluted?', ['Add water to the acid quickly', 'Add the acid slowly to water, stirring'], 1], ['A solution with pH 9 is', ['Acidic', 'Neutral', 'Basic'], 2], ['In water a hydrogen ion exists as', ['H₂', 'H₃O⁺', 'OH⁻'], 1], ['Which pH is the strongest acid?', ['1', '5', '7', '12'], 0], ['A base that dissolves in water is called', ['a salt', 'an alkali', 'an indicator'], 1]], done = {};
  function score() { var k = Object.keys(done); $('#score').textContent = 'Score ' + k.filter(function (i) { return done[i]; }).length + ' of ' + k.length + ' answered'; }
  $('#quiz').innerHTML = QZ.map(function (q, i) { return '<div class="q"><b>' + q[0] + '</b><div class="molecule-list">' + q[1].map(function (o, j) { return '<button data-q="' + i + '" data-ok="' + (j === q[2] ? 1 : 0) + '">' + o + '</button>'; }).join('') + '</div><p class="feedback" aria-live="polite"></p></div>'; }).join('');
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.s) { sel = d.s; start(); }
    if (d.k) { dk = d.k; start(); }
    if (d.w) { way = d.w; start(); }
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
      if (goal) { var n = cam.position.length(); n += (goal - n) * Math.min(1, dt * 10); cam.position.setLength(n); if (Math.abs(n - goal) < .05) goal = null; }
      orbit.update(); renderer.render(scene, cam); placeTags();
    });
  }
})();
