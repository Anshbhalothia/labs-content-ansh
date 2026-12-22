/* 3D covalent bonding lab. Drives the existing HTML without altering its structure. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var base = document.currentScript.src.replace(/[^/]*$/, '');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent = '.visual{position:relative;height:clamp(340px,66vh,640px);min-height:0;padding:0;overflow:hidden;align-self:start}' +
    '.visual canvas{position:absolute;inset:0;width:100%;height:100%;min-height:0;touch-action:none;cursor:grab}.visual canvas:active{cursor:grabbing}' +
    '.v-tools{position:absolute;right:10px;bottom:10px;display:flex;gap:6px}.v-tools button{min-width:42px;height:42px;padding:0 10px;border:1px solid #c7d2e0;border-radius:11px;background:#fffffff0;color:#002147;font-weight:800;cursor:pointer}.v-tools button[aria-pressed=true]{background:#002147;color:#fff}' +
    '.v-info{position:absolute;left:10px;top:10px;right:10px;width:max-content;max-width:calc(100% - 20px);padding:7px 12px;border-radius:10px;background:#002147e8;color:#fff;font-size:12.5px;pointer-events:none}' +
    '.v-key{position:absolute;left:10px;bottom:60px;font-size:12px;font-weight:700;color:#002147;pointer-events:none;line-height:1.7}.v-key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}' +
    '.hero .eyebrow{white-space:normal}@media(max-width:780px){.visual{height:clamp(320px,58vh,480px)}}';
  css.textContent = css.textContent.replace('left:10px;bottom:60px;', 'left:10px;top:50px;') + '[hidden]{display:none!important}.stepper{display:flex;align-items:center;gap:10px;margin-top:10px;font-weight:700;color:#002147}.stepper b{min-width:1.6em;text-align:center;font-size:1.2rem}.stepper .btn{margin:0;min-width:42px}' +
    '.v-key:empty{display:none}.v-key{background:#ffffffe6;padding:6px 10px;border-radius:10px}.v-cap{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);width:max-content;max-width:min(640px,calc(100% - 20px));padding:10px 16px;border-radius:12px;background:#002147ec;color:#fff;font-size:14px;line-height:1.4;text-align:center;pointer-events:none;box-shadow:0 8px 24px #00214740}.v-cap:empty{display:none}.v-cap.pop{animation:capin .35s ease}@keyframes capin{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}' +
    '.v-bar{position:absolute;left:0;right:0;top:0;height:4px;background:#00214714}.v-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffc20e,#dc143c)}' +
    '.btn[aria-pressed=false]{background:#fff;color:#002147}.btn:hover{filter:brightness(1.12)}.btn:active{transform:translateY(1px)}.molecule-list button:hover{border-color:#002147}' +
    '@media(max-width:520px){.v-cap{font-size:12.5px;padding:8px 12px;bottom:56px}}';
  document.head.appendChild(css);

  var views = {}, active = 'pk';

  /* ── tabs ── */
  var tabs = $$('.tabs [data-page]');
  function open(id) {
    active = id;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.page === id)); });
    $$('.lab').forEach(function (s) { s.hidden = s.id !== id; });
    if (window.labOpen) window.labOpen(id);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { open(t.dataset.page); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { var n = tabs[(i + d + tabs.length) % tabs.length]; open(n.dataset.page); n.focus(); }
    });
  });

  function load(file, next) {
    var s = document.createElement('script');
    s.src = base + 'vendor/' + file; s.onload = next; s.onerror = fail;
    document.head.appendChild(s);
  }
  function fail() {
    $$('.visual').forEach(function (v) { v.insertAdjacentHTML('beforeend', '<p class="v-info">The 3D view could not start. Check that js/vendor is present and WebGL is enabled.</p>'); });
  }
  load('three.min.js', function () { load('OrbitControls.js', function () { try { start(); } catch (e) { console.error(e); fail(); } }); });

  function start() {
    var T = window.THREE;
    var V = function (x, y, z) { return new T.Vector3(x, y, z); };
    var sphere = new T.SphereGeometry(1, 40, 28), dot = new T.SphereGeometry(0.11, 16, 12);
    var rod = new T.CylinderGeometry(1, 1, 1, 18), ring = new T.TorusGeometry(1, 0.012, 8, 96);
    var std = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.32, metalness: 0.08 }, o)); };
    var M = { C: std(0x35404f), H: std(0xf4f7fb), bond: std(0x93a3b8), eC: std(0xf5a300, { emissive: 0x6b4300 }), eH: std(0x1f74d6, { emissive: 0x0b3566 }),
      Cl: std(0x2e9e5b), O: std(0xd93a3a), pick: std(0xffc20e), Br: std(0x9a4a1f), ghost: std(0xdc143c, { transparent: true, opacity: 0.28 }), bad: std(0xdc143c) };
    var shellMat = new T.MeshBasicMaterial({ color: 0x1f74d6, transparent: true, opacity: 0.07, depthWrite: false });
    var ringMat = new T.MeshBasicMaterial({ color: 0x3d618c, transparent: true, opacity: 0.65 });

    var texts = {};
    function label(text) {
      if (!texts[text]) {
        var c = document.createElement('canvas'); c.width = c.height = 128;
        var g = c.getContext('2d'); g.font = '800 72px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(text, 64, 68); g.fillStyle = '#002147'; g.fillText(text, 64, 68);
        texts[text] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false });
      }
      var s = new T.Sprite(texts[text]); s.scale.set(0.6, 0.6, 1); s.userData.label = true; return s;
    }

    function envScene() {
      var s = new T.Scene(), g = new T.SphereGeometry(20, 24, 16), p = g.attributes.position, col = [], a = new T.Color(0x1c2744), b = new T.Color(0xb5c9f0), c = new T.Color();
      for (var i = 0; i < p.count; i++) { c.copy(a).lerp(b, (p.getY(i) / 20 + 1) / 2); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
      [[-8, 12, 6, 6, 3], [10, 8, -4, 4, 6], [0, 5, 14, 10, 2]].forEach(function (q) {
        var m = new T.MeshBasicMaterial({ side: T.DoubleSide }); m.color.setScalar(6);
        var pl = new T.Mesh(new T.PlaneGeometry(q[3], q[4]), m); pl.position.set(q[0], q[1], q[2]); pl.lookAt(0, 0, 0); s.add(pl);
      });
      return s;
    }
    function View(id) {
      var canvas = $('#' + id + ' canvas'), box = canvas.parentNode, self = this;
      var r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); r.localClippingEnabled = true; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      var post = (function () {
        var ok = false, rt = null, hA, hB, qA, qB, vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', cs = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), null), ps = new T.Scene(); ps.add(quad);
        function mat(fs, u) { return new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false }); }
        var bright = mat('uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); float l = max(c.r, max(c.g, c.b)); float k = smoothstep(1.0, 2.4, l); gl_FragColor = vec4(c.rgb * k, 1.); }', { t: { value: null } });
        var blur = mat('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 s = texture2D(t, vUv).rgb * 0.227027; s += (texture2D(t, vUv + d * 1.3846).rgb + texture2D(t, vUv - d * 1.3846).rgb) * 0.3162162; s += (texture2D(t, vUv + d * 3.2308).rgb + texture2D(t, vUv - d * 3.2308).rgb) * 0.0702703; gl_FragColor = vec4(s, 1.); }', { t: { value: null }, d: { value: new T.Vector2() } });
        var comp = mat('uniform sampler2D s; uniform sampler2D b1; uniform sampler2D b2; varying vec2 vUv; vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0., 1.); } void main(){ vec4 sc = texture2D(s, vUv); vec3 c = sc.rgb + texture2D(b1, vUv).rgb * 0.32 + texture2D(b2, vUv).rgb * 0.5; c = aces(c * 1.12); vec2 q = (vUv - vec2(.5, .7)) / vec2(.8, .95); float d = length(q); vec3 bg = mix(vec3(.122, .184, .322), vec3(.063, .102, .188), smoothstep(0., .55, d)); bg = mix(bg, vec3(.027, .047, .094), smoothstep(.55, 1., d)); float a = clamp(sc.a, 0., 1.); c = c + bg * (1. - a); vec2 v2 = vUv - .5; c *= 1. - dot(v2, v2) * .35; gl_FragColor = vec4(c, 1.); }', { s: { value: null }, b1: { value: null }, b2: { value: null } });
        function mk(w, h) { var o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }; return new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), o); }
        function pass(m, src, dst) { m.uniforms.t.value = src; quad.material = m; r.setRenderTarget(dst); r.render(ps, cs); }
        return {
          size: function (w, h) {
            try { var pr = r.getPixelRatio(), W = Math.round(w * pr), H = Math.round(h * pr);
              if (!rt) { var gl2 = r.capabilities.isWebGL2, ex = r.extensions; if (!gl2 || !(ex.has('EXT_color_buffer_float') || ex.has('EXT_color_buffer_half_float'))) return;
                rt = new T.WebGLMultisampleRenderTarget(W, H, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); rt.samples = 4; rt.depthBuffer = true; hA = mk(W / 2, H / 2); hB = mk(W / 2, H / 2); qA = mk(W / 4, H / 4); qB = mk(W / 4, H / 4); ok = true; r.toneMapping = T.NoToneMapping; r.setClearColor(0x000000, 0); }
              else { rt.setSize(W, H); hA.setSize(W / 2, H / 2); hB.setSize(W / 2, H / 2); qA.setSize(W / 4, H / 4); qB.setSize(W / 4, H / 4); }
            } catch (e) { ok = false; console.warn('post off', e); }
          },
          render: function () {
            if (!ok) { r.render(scene, cam); return; }
            r.setRenderTarget(rt); r.clear(); r.render(scene, cam);
            pass(bright, rt.texture, hA);
            var tx = 1 / hA.width, ty = 1 / hA.height; blur.uniforms.d.value.set(tx, 0); pass(blur, hA.texture, hB); blur.uniforms.d.value.set(0, ty); pass(blur, hB.texture, hA);
            blur.uniforms.d.value.set(0, 0); pass(blur, hA.texture, qA); tx = 1 / qA.width; ty = 1 / qA.height;
            for (var k = 0; k < 2; k++) { blur.uniforms.d.value.set(tx * 1.5, 0); pass(blur, qA.texture, qB); blur.uniforms.d.value.set(0, ty * 1.5); pass(blur, qB.texture, qA); }
            comp.uniforms.s.value = rt.texture; comp.uniforms.b1.value = hA.texture; comp.uniforms.b2.value = qA.texture; quad.material = comp; r.setRenderTarget(null); r.render(ps, cs);
          }
        };
      })();

      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      var scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
      scene.add(new T.HemisphereLight(0xb7c8f0, 0x1a2238, 0.7));
      var sun = new T.DirectionalLight(0xfff3e0, 1.25); sun.position.set(4, 8, 6); sun.castShadow = true;
      sun.shadow.mapSize.set(512, 512);
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
      scene.add(sun); var rimL = new T.DirectionalLight(0x6f9bff, 0.9); rimL.position.set(-6, 4, -5); scene.add(rimL); var fillL = new T.PointLight(0x7fb0ff, 0.5, 40); fillL.position.set(0, 3, 9); scene.add(fillL); sun.shadow.bias = -0.0005;
      var envDone = false; function ensureEnv() { if (envDone) return; envDone = true; try { var pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(envScene(), 0.02).texture; pm.dispose(); } catch (e) { console.warn(e); } }
      this.setFloor = function (y) { floor.position.y = y + 0.002; stage.position.y = y - 0.01; rim.position.y = y; rim2.position.y = y; gl2.position.y = y + 0.02; };
      var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.45 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -3; floor.receiveShadow = true; scene.add(floor);
      var grid = { position: { y: 0 } };
      var stage = new T.Mesh(new T.CircleGeometry(4.7, 72), new T.MeshStandardMaterial({ color: 0x0a1226, roughness: 0.14, metalness: 0.9, envMapIntensity: 1.1 })); stage.rotation.x = -Math.PI / 2; stage.receiveShadow = true; scene.add(stage);
      var rim = new T.Mesh(new T.RingGeometry(4.7, 4.76, 96), new T.MeshBasicMaterial({ color: 0x5b8cf0, transparent: true, opacity: 0.8 })); rim.rotation.x = -Math.PI / 2; scene.add(rim);
      var rim2 = new T.Mesh(new T.RingGeometry(3.2, 3.23, 96), new T.MeshBasicMaterial({ color: 0x35508a, transparent: true, opacity: 0.45 })); rim2.rotation.x = -Math.PI / 2; scene.add(rim2); var gl2 = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({ map: GLOW, color: 0x2f5fd0, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false })); gl2.rotation.x = -Math.PI / 2; scene.add(gl2);

      var ctl = new T.OrbitControls(cam, canvas);
      ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 4; ctl.maxDistance = 30;
      ctl.screenSpacePanning = true; ctl.autoRotate = false; ctl.autoRotateSpeed = 3.2;

      var goal = null, fit = 12, home = V(0.25, 0.3, 1).normalize(), touched = false;
      var clamp = function (d) { return Math.max(ctl.minDistance, Math.min(ctl.maxDistance, d)); };
      var dist = function () { return cam.position.distanceTo(ctl.target); };
      function zoom(f) { touched = true; goal = clamp((goal || dist()) * f); }
      function reset() { ctl.target.set(0, 0, 0); cam.position.copy(home).multiplyScalar(fit); goal = null; touched = false; }
      ctl.addEventListener('start', function () { goal = null; touched = true; });
      box.addEventListener('wheel', function (e) { e.preventDefault(); e.stopPropagation(); zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0015)); }, { capture: true, passive: false });

      var bar = document.createElement('div'); bar.className = 'v-tools';
      function button(text, name, fn, pressed) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = name; b.setAttribute('aria-label', name);
        if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
        b.onclick = function () { var v = fn(); if (v !== undefined) b.setAttribute('aria-pressed', String(v)); };
        bar.appendChild(b);
      }
      var labels = true;
      button('+', 'Zoom in', function () { zoom(0.8); });
      button('−', 'Zoom out', function () { zoom(1.25); });
      button('Reset', 'Reset view', reset);
      button('Spin', 'Auto-rotate', function () { return (ctl.autoRotate = !ctl.autoRotate); }, ctl.autoRotate);
      button('Labels', 'Labels', function () { labels = !labels; box.classList.toggle('nolab', !labels); return labels; }, true);
      box.appendChild(bar);

      var info = document.createElement('div'); info.className = 'v-info';
      var intro = 'Drag to rotate · scroll or pinch to zoom · right-drag or two fingers to pan · tap an atom';
      info.textContent = intro; box.appendChild(info);
      this.setIntro = function (t) { intro = t; info.textContent = t; };
      var capEl = document.createElement('div'); capEl.className = 'v-cap'; box.appendChild(capEl);
      this.cap = function (t) { if (capEl.textContent !== t) { capEl.textContent = t; capEl.classList.remove('pop'); void capEl.offsetWidth; capEl.classList.add('pop'); } };
      var barEl = document.createElement('div'); barEl.className = 'v-bar'; barEl.innerHTML = '<i></i>'; box.appendChild(barEl);
      this.prog = function (f) { barEl.firstChild.style.width = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%'; };
      this.key = document.createElement('div'); this.key.className = 'v-key'; box.appendChild(this.key);
      var ray = new T.Raycaster(), down = null;
      canvas.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
      canvas.addEventListener('pointerup', function (e) {
        if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
        var b = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
        var hit = ray.intersectObjects(self.group.children).filter(function (h) { return h.object.userData.info; })[0];
        info.textContent = hit ? hit.object.userData.info : intro;
        if (hit && self.onTap) self.onTap(hit.object);
      });

      this.group = new T.Group(); scene.add(this.group);
      this.pairs = []; this.box = box; this.cam = cam; this.ctl = ctl;
      this.clear = function () { scene.remove(self.group); self.group = new T.Group(); scene.add(self.group); self.pairs = []; };
      var w = 0, h = 0, time = 0;
      this.size = function (rad) { self.radius = rad; w = 0; touched = false; };
      this.elev = function (y) { home.set(0.25, y, 1).normalize(); w = 0; touched = false; };
      this.frame = function (dt) {
        ensureEnv();
        var nw = box.clientWidth, nh = box.clientHeight;
        if (nw !== w || nh !== h) {
          w = nw; h = nh; r.setSize(w, h, false); post.size(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
          fit = clamp((self.radius || 3.6) / Math.sin(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect));
          if (!touched) reset();
        }
        if (goal) {
          var d = dist(), n = d + (goal - d) * Math.min(1, dt * 10);
          cam.position.sub(ctl.target).setLength(n).add(ctl.target);
          if (Math.abs(n - goal) < 0.01) goal = null;
        }
        time += dt * (calm ? 0.2 : 1); ctl.update();
        self.pairs.forEach(function (p) {
          var a = time * 2.4 + p.phase;
          p.a.position.copy(p.at).addScaledVector(p.u, Math.cos(a) * 0.2).addScaledVector(p.v, Math.sin(a) * 0.2);
          p.b.position.copy(p.at).multiplyScalar(2).sub(p.a.position);
        });
        self.group.children.forEach(function (o) {
          o.traverse(function (q) { if (q.userData.label) q.visible = labels; });
          if (o.userData.ring) o.quaternion.copy(cam.quaternion);
          if (o.userData.to) { o.position.lerp(o.userData.to, Math.min(1, dt * 8)); if (o.userData.tag) o.userData.tag.position.copy(o.position); }
        });
        if (self.tick) self.tick(dt);
        post.render();
      };
    }

    function mesh(v, geo, mat, pos, s) {
      var m = new T.Mesh(geo, mat); m.position.copy(pos); if (s) m.scale.setScalar(s); v.group.add(m); return m;
    }
    function atom(v, el, pos, mat, from) {
      var m = mesh(v, sphere, mat || M[el], from || pos, el === 'C' ? 0.55 : el === 'H' ? 0.36 : 0.52);
      m.castShadow = mat !== M.ghost;
      m.userData.info = el === 'C' ? 'Carbon: electrons 2,4. It needs 4 shared pairs to complete its octet.' : el === 'H' ? 'Hydrogen forms one bond.' : el === 'Br' ? 'Bromine forms one bond.' : el === 'Cl' ? 'Chlorine forms one bond.' : 'Oxygen forms two bonds.';
      var t = label(el); t.position.copy(m.position); v.group.add(t);
      if (from) { m.userData.to = pos; m.userData.tag = t; }
      return m;
    }
    function sides(a, b) {
      var axis = b.clone().sub(a).normalize();
      var u = V(0, 1, 0).addScaledVector(axis, -axis.y);
      if (u.lengthSq() < 0.01) u = V(1, 0, 0).addScaledVector(axis, -axis.x);
      u.normalize(); return { axis: axis, u: u, v: axis.clone().cross(u) };
    }
    function pair(v, at, a, b) {
      var s = sides(a, b);
      v.pairs.push({ at: at, u: s.u, v: s.v, phase: v.pairs.length, a: mesh(v, dot, M.eC, at), b: mesh(v, dot, M.eH, at) });
    }
    function bond(v, a, b, order, cc) {
      var s = sides(a, b), len = a.distanceTo(b);
      for (var i = 0; i < order; i++) {
        var off = s.u.clone().multiplyScalar((i - (order - 1) / 2) * 0.36);
        var m = mesh(v, rod, M.bond, a.clone().add(b).multiplyScalar(0.5).add(off));
        m.scale.set(0.085, len, 0.085); m.quaternion.setFromUnitVectors(V(0, 1, 0), s.axis); m.castShadow = true;
        m.userData.info = ['Single', 'Double', 'Triple'][order - 1] + ' bond: ' + order + ' shared pair' + (order > 1 ? 's' : '') + '.';
        pair(v, m.position.clone(), a, b);
        if (cc) m.userData.order = order;
        if (cc) v.pairs[v.pairs.length - 1].b.material = M.eC;
      }
    }



    function text(id, t) { var e = $('#' + id); if (e.textContent !== t) e.textContent = t; }
    function pressed(attr, val) { $$('[data-' + attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-' + attr) === val)); }); }
    function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    function seeded(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function hex(c) { return ('000000' + c.toString(16)).slice(-6); }
    function toggle(btn, on, label) { btn.setAttribute('aria-pressed', String(on)); btn.textContent = label + ': ' + (on ? 'on' : 'off'); }
    function fillRange(el) { var mn = +el.min || 0, mx = +el.max || 100; el.style.setProperty('--pct', ((el.value - mn) / (mx - mn) * 100).toFixed(1) + '%'); }
    function plate(t, w, fg) {
      var c = document.createElement('canvas'); c.width = 512; c.height = 96; var g = c.getContext('2d');
      g.font = '800 54px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText(t, 256, 50); g.fillStyle = fg || '#002147'; g.fillText(t, 256, 50);
      var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false })); s.scale.set(w, w * 96 / 512, 1); return s;
    }
    var gc = document.createElement('canvas'); gc.width = gc.height = 64;
    (function () { var g = gc.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })();
    var GLOW = new T.CanvasTexture(gc);
    function glow(color, v) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
      s.visible = false; v.group.add(s); return s;
    }
    function metalMat(c, r) { return std(c, { metalness: 1, roughness: r == null ? 0.3 : r, envMapIntensity: 1.3 }); }
    var glass = new T.MeshPhysicalMaterial({ color: 0x9fc4e8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.36, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
    var tubeGlass = new T.MeshPhysicalMaterial({ color: 0xb4d2ee, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.0 });
    var steel = std(0x9aa4b2, { metalness: 0.9, roughness: 0.35 }), dark = std(0x2b3440, { metalness: 0.6, roughness: 0.45 });
    var box = new T.BoxGeometry(1, 1, 1), pebble = new T.SphereGeometry(1, 20, 14), bub = new T.SphereGeometry(0.11, 10, 8);
    var bubMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });

    function subs(n) { return n === 1 ? '' : String(n).replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[d]; }); }
    function sup(n) { return String(n).replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }); }
    function ionSym(s, q) { var a = Math.abs(q); return s + (a > 1 ? sup(a) : '') + (q > 0 ? '⁺' : '⁻'); }
    var markCache = {};
    function mark(txt, col) {
      var k = txt + col;
      if (!markCache[k]) {
        var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
        g.font = '900 46px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.strokeText(txt, 32, 36); g.fillStyle = col || '#002147'; g.fillText(txt, 32, 36);
        markCache[k] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false });
      }
      var s = new T.Sprite(markCache[k]); s.scale.set(0.32, 0.32, 1); return s;
    }
    var catM = std(0xe8a33d, { metalness: 0.15, roughness: 0.3 }), anM = std(0x39b36b, { metalness: 0.15, roughness: 0.3 });
    var catHi = std(0xe8a33d, { emissive: 0xffc20e, emissiveIntensity: 0.6 }), anHi = std(0x39b36b, { emissive: 0xffc20e, emissiveIntensity: 0.6 });
    var nbrM = std(0xffffff, { emissive: 0x88aaff, emissiveIntensity: 0.5 });

    /* generic player: time slider, play, speed, autoplay, progress */
    function Player(v, p, o) {
      var P = { t: 0, playing: true, speed: 1, auto: true, idle: 0, clock: 0 }, sl = $('#' + p + 'Tt'), out = $('#' + p + 'Out'), pb = $('#' + p + 'Play'), lp = -1, lb = '';
      P.restart = function () { P.t = 0; P.playing = true; P.idle = 0; };
      P.manual = function () { if (P.auto) { P.auto = false; toggle($('#' + p + 'Auto'), false, 'Autoplay'); v.prog(0); } };
      v.tick = function (dt) {
        P.clock += dt;
        if (P.playing) { P.t += dt * P.speed / o.dur(); if (P.t >= 1) { P.t = 1; P.playing = false; } }
        o.apply(P.t, dt, P.clock);
        var pc = Math.round(P.t * 100); if (pc !== lp) { lp = pc; sl.value = pc; fillRange(sl); out.textContent = pc + '%'; }
        var b = P.playing ? '⏸ Pause' : P.t >= 1 ? '↺ Replay' : '▶ Play'; if (b !== lb) { lb = b; pb.textContent = b; }
        if (P.auto) { v.prog(P.t); if (P.t >= 1) { P.idle += dt; if (P.idle > 3) { P.idle = 0; o.next(); } } }
      };
      pb.onclick = function () { if (P.playing) P.playing = false; else { if (P.t >= 1) P.t = 0; P.playing = true; } };
      $('#' + p + 'Re').onclick = function () { P.restart(); };
      $('#' + p + 'Auto').onclick = function () { P.auto = !P.auto; toggle(this, P.auto, 'Autoplay'); P.idle = 0; if (!P.auto) v.prog(0); };
      $('#' + p + 'Speed').onchange = function () { P.speed = +this.value; };
      sl.oninput = function () { P.playing = false; P.manual(); P.t = this.value / 100; fillRange(sl); };
      fillRange(sl); return P;
    }

    var rhombG = new T.OctahedronGeometry(0.7, 0), grainG = new T.IcosahedronGeometry(1, 0), cylG = new T.CylinderGeometry(1, 1, 1, 24), cylO = new T.CylinderGeometry(1, 1, 1, 24, 1, true);
    function openBin(v, x, y, w, h, d) { var m = std(0x2f3b49, { roughness: 0.6, metalness: 0.3 }), f = mesh(v, box, m, V(x, y + 0.03, 0)); f.scale.set(w, 0.06, d); [[w, 0.06, 0, d / 2], [w, 0.06, 0, -d / 2]].forEach(function (a) { var s = mesh(v, box, m, V(x, y + h / 2, a[3])); s.scale.set(a[0], h, 0.06); }); [-w / 2, w / 2].forEach(function (dx) { var s = mesh(v, box, m, V(x + dx, y + h / 2, 0)); s.scale.set(0.06, h, d); }); }
    function bench(v, w, d, y) { var s = mesh(v, box, std(0x39414d, { roughness: 0.45, metalness: 0.15 }), V(0, y, 0)); s.scale.set(w, 0.2, d); s.receiveShadow = true; var e = mesh(v, box, std(0x232932, { roughness: 0.6 }), V(0, y - 0.12, 0)); e.scale.set(w + 0.1, 0.06, d + 0.1); return s; }
    function lathe(v, pts, mat, x, y, z, seg) { var m = new T.Mesh(new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 40), mat); m.position.set(x, y, z); v.group.add(m); return m; }
    function cyl(v, mat, x, y, z, rx, h, rz, open) { var m = new T.Mesh(open ? cylO : cylG, mat); m.scale.set(rx, h, rz == null ? rx : rz); m.position.set(x, y, z); v.group.add(m); return m; }
    function liquid(v, col, op, x, y, z, r, h, emi) { var m = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: col, roughness: 0.06, transparent: true, opacity: op, depthWrite: false, emissive: emi || 0x000000, emissiveIntensity: emi ? 0.6 : 0, envMapIntensity: 1.2 })); m.scale.set(r, h, r); m.position.set(x, y, z); v.group.add(m); return m; }
    function tube(v, pts, r, mat) { var m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, r, 12, false), mat); v.group.add(m); return m; }
    function sprite(v, col, sc, add) { var s = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: col, transparent: true, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false, opacity: 0 })); s.scale.setScalar(sc); s.visible = false; v.group.add(s); return s; }
    function flameSet(v, x, y, z, k) { var a = [0xff7a1a, 0xffb43a, 0x57a6ff].map(function (c, i) { var g = sprite(v, c, 1, true); g.position.set(x, y + i * 0.1, z); return g; }); return { a: a, set: function (inten, clock) { a.forEach(function (g, i) { g.visible = inten > 0.02; g.scale.setScalar((1.0 - i * 0.25) * k * (0.8 + 0.2 * inten) * (0.92 + 0.08 * Math.sin(clock * 21 + i * 2))); g.material.opacity = (i ? 0.65 : 0.85) * inten; }); } }; }
    function burner(v, x, y, z) { cyl(v, dark, x, y - 0.3, z, 0.34, 0.12, 0.34); cyl(v, steel, x, y - 0.05, z, 0.1, 0.5, 0.1); var br = cyl(v, std(0x3a424d, { metalness: 0.7, roughness: 0.4 }), x, y + 0.3, z, 0.13, 0.4, 0.13); br.castShadow = true; return flameSet(v, x, y + 0.65, z, 0.9); }
    function wisps(v, n, col, op, grow) { var a = []; for (var i = 0; i < n; i++) { var s = sprite(v, col, 0.4, false); a.push({ s: s, seed: i / n, rx: Math.sin(i * 7.3), rz: Math.cos(i * 5.1) }); } return { a: a, op: op, update: function (o, dir, len, spread, on, clock, speed) { a.forEach(function (w) { var u = (clock * (speed || 0.35) + w.seed) % 1; w.s.visible = on > 0.02; w.s.position.set(o.x + dir.x * u * len + w.rx * spread * u, o.y + dir.y * u * len, o.z + dir.z * u * len + w.rz * spread * u * 0.6); w.s.scale.setScalar(0.25 + grow * u); w.s.material.opacity = op * on * Math.sin(Math.PI * Math.min(1, u * 1.05)); }); } }; }
    function sparkSys(v, n, col, size) {
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
      var pts = new T.Points(geo, new T.PointsMaterial({ color: col, size: size || 0.1, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); pts.frustumCulled = false; v.group.add(pts);
      var r = seeded(5), P = []; for (var i = 0; i < n; i++) P.push({ vx: (r() - 0.5) * 3.6, vy: 1.2 + r() * 3.8, vz: (r() - 0.5) * 2.4, off: r() * 1.4 });
      return { pts: pts, update: function (o, on, clock, op) { var a = geo.attributes.position.array; pts.material.opacity = op * on; for (var i = 0; i < n; i++) { var p = P[i], age = (clock * 1.0 + p.off) % 1.4; a[i * 3] = o.x + p.vx * age * 0.6; a[i * 3 + 1] = o.y + p.vy * age - 3.6 * age * age; a[i * 3 + 2] = o.z + p.vz * age * 0.6; } geo.attributes.position.needsUpdate = true; pts.visible = on > 0.02; } };
    }
    var pdark = std(0x1d1d24, { metalness: 0.7, roughness: 0.35, flatShading: true }), ptan = [0xc9b48f, 0xb09a78, 0xd6c6a6].map(function (c) { return std(c, { roughness: 0.9, flatShading: true }); }), pgold = std(0xc49a3a, { metalness: 0.95, roughness: 0.28, flatShading: true }), predm = std(0x5a2a24, { metalness: 0.4, roughness: 0.5, flatShading: true });
    function grain(v, mat, s) { var m = new T.Mesh(grainG, mat); m.scale.setScalar(s); m.castShadow = true; v.group.add(m); return m; }
    function finishAt(p, a, b) { return p < a ? 0 : p > b ? 1 : (p - a) / (b - a); }

    /* ═══ dark-lab helpers ═══ */
    (function () {
      var dk = document.createElement('style');
      dk.textContent = '.visual{background:radial-gradient(ellipse at 50% 30%,#1f2f52 0%,#101a30 55%,#070c18 100%)!important;border:1px solid #1d2c4a!important}' +
        '.v-tools button{background:#16233bf2!important;color:#e8f0ff!important;border-color:#2c4068!important}.v-tools button[aria-pressed=true]{background:#ffc20e!important;color:#002147!important;border-color:#ffc20e!important}' +
        '.v-info{background:#0d1730d9!important;border:1px solid #2c4068;color:#dbe7ff!important}.v-cap{background:#0d1730ee!important;border:1px solid #2c4068;color:#f2f6ff!important;box-shadow:0 10px 30px #00000066!important}' +
        '.nolab .v-key{display:none!important}.v-key{background:#0d1730d9!important;color:#e8f0ff!important;border:1px solid #2c4068}.v-bar{background:#ffffff14!important}';
      document.head.appendChild(dk);
    })();
    function lt(fg) { var c = new T.Color(fg || '#002147'); c.lerp(new T.Color(0xffffff), 0.74); return '#' + c.getHexString(); }
    function plate(t, w, fg) {
      var c = document.createElement('canvas'); c.width = 512; c.height = 96; var g = c.getContext('2d'), fs = 54; g.font = '800 54px system-ui';
      while (g.measureText(t).width > 490 && fs > 20) { fs -= 2; g.font = '800 ' + fs + 'px system-ui'; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#0a1226'; g.lineJoin = 'round'; g.strokeText(t, 256, 50); g.fillStyle = lt(fg); g.fillText(t, 256, 50);
      var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(w, w * 96 / 512, 1); s.renderOrder = 10; s.userData.label = true; return s;
    }
    function wplate(t, w, fg) {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 96; var g = c.getContext('2d'), fs = 54; g.font = '800 54px system-ui';
      while (g.measureText(t).width > 990 && fs > 20) { fs -= 2; g.font = '800 ' + fs + 'px system-ui'; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#0a1226'; g.lineJoin = 'round'; g.strokeText(t, 512, 50); g.fillStyle = lt(fg); g.fillText(t, 512, 50);
      var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(w, w * 96 / 1024, 1); s.renderOrder = 10; s.userData.label = true; return s;
    }
    function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
    function lay(v, y) { v.clear(); v.group.position.set(0, 0.1, 0); v.group.rotation.set(0, 0, 0); v.setFloor(y == null ? -3 : y); }
    var GL = new T.MeshPhysicalMaterial({ color: 0x9cc4ee, roughness: 0.03, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.8 });
    function tubePts(R, top) { var p = [], n = 10, i; for (i = 0; i <= n; i++) { var q = i / n * Math.PI / 2; p.push([R * Math.sin(q), R * 0.18 - R * 0.18 * Math.cos(q)]); } p.push([R, top]); p.push([R + 0.05, top + 0.04]); return p; }
    function beaker(v, x, yb, R, h, lc, lo, lf) {
      var gl = lathe(v, tubePts(R, h), GL, x, yb, 0, 40); gl.renderOrder = 3; var lh = h * lf, liq = liquid(v, lc, lo, x, yb + 0.06 + lh / 2, 0, R * 0.965, lh); liq.renderOrder = 2;
      return { liq: liq, R: R, h: h, x: x, yb: yb, lh: lh, top: yb + 0.06 + lh, bot: yb + 0.06 };
    }
    function PSet(v, geo, N, mat) {
      var m = new T.InstancedMesh(geo, mat, N); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; v.group.add(m);
      var d = new T.Object3D(), c = new T.Color(), k; for (k = 0; k < N; k++) { c.setHex(0xffffff); m.setColorAt(k, c); }
      return { m: m, N: N, set: function (i, p, s, sy, rot) { d.position.copy(p); d.scale.set(s, sy == null ? s : sy, s); d.rotation.set(rot ? rot.x : 0, rot ? rot.y : 0, rot ? rot.z : 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }, col: function (i, hex) { c.setHex(hex); m.setColorAt(i, c); }, done: function () { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
    }

    /* ═══ particle lens: a magnifying glass showing atoms and molecules ═══ */
    var ATOM = { H: { c: 0xf4f4f4, r: 0.11 }, O: { c: 0xe5484d, r: 0.19 }, C: { c: 0x4a566f, r: 0.2 }, N: { c: 0x4f7cff, r: 0.18 }, Na: { c: 0xb07be8, r: 0.2 }, Cl: { c: 0x3bb273, r: 0.24 }, Cu: { c: 0xe08a3c, r: 0.22 }, Zn: { c: 0xb9c7dd, r: 0.22 }, Au: { c: 0xf6c630, r: 0.25 }, Fe: { c: 0x9aa3b2, r: 0.23 }, S: { c: 0xe8d33a, r: 0.22 }, Ar: { c: 0x7fd6c8, r: 0.2 }, grain: { c: 0x9a6a36, r: 0.34 }, chalk: { c: 0xf2f2ea, r: 0.3 }, oil: { c: 0xf2c14a, r: 0.3 }, sugar: { c: 0xffe3a0, r: 0.3 } };
    var MOLD = { H2O: [['O', 0, 0.04, 0], ['H', -0.3, -0.17, 0], ['H', 0.3, -0.17, 0]], CO2: [['C', 0, 0, 0], ['O', -0.42, 0, 0], ['O', 0.42, 0, 0]], O2: [['O', -0.2, 0, 0], ['O', 0.2, 0, 0]], N2: [['N', -0.17, 0, 0], ['N', 0.17, 0, 0]], NaCl: [['Na', -0.22, 0, 0], ['Cl', 0.22, 0, 0]] };
    function molDef(k) { return MOLD[k] || [[k, 0, 0, 0]]; }
    function Lens(v, cx, cy, sc) {
      var g = new T.Group(); g.position.set(cx, cy, 0); g.scale.setScalar(sc); v.group.add(g);
      var glass = new T.Mesh(new T.SphereGeometry(2.0, 40, 28), new T.MeshPhysicalMaterial({ color: 0xcfe3ff, roughness: 0.02, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 2.2, side: T.DoubleSide })); glass.renderOrder = 4; g.add(glass);
      var ring = new T.Mesh(new T.TorusGeometry(2.03, 0.1, 16, 72), new T.MeshStandardMaterial({ color: 0xc3cfe4, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 })); g.add(ring);
      var hd = new T.Mesh(new T.CylinderGeometry(0.13, 0.18, 2.3, 18), new T.MeshStandardMaterial({ color: 0x2f416a, roughness: 0.45, metalness: 0.3 })); hd.position.set(2.32, -2.32, 0); hd.rotation.z = -3 * Math.PI / 4; g.add(hd);
      var st = { mols: [], A: null, B: null, dim: -1, limit: [], nA: 0 }, geoS = new T.SphereGeometry(1, 18, 12), geoB = new T.CylinderGeometry(1, 1, 1, 8, 1), Y = V(0, 1, 0), d = new T.Object3D(), cc = new T.Color();
      var api = { g: g, st: st };
      api.set = function (spec, arr, seed) {
        [st.A, st.B].forEach(function (m) { if (m) { g.remove(m); m.dispose(); } });
        var rr = rnd(seed || 7), Rin = 1.4, placed = [], mols = [];
        function insp() { var p; do { p = V((rr() * 2 - 1) * Rin, (rr() * 2 - 1) * Rin, (rr() * 2 - 1) * Rin); } while (p.length() > Rin); return p; }
        function ok(p) { for (var i = 0; i < placed.length; i++) if (placed[i].distanceTo(p) < 0.54) return false; return true; }
        function place(gen) { var p, k = 0; do { p = gen(); k++; } while (!ok(p) && k < 80); placed.push(p); return p; }
        var cl = [V(0.7, 0.5, 0.3), V(-0.7, -0.2, 0.5), V(0.1, -0.7, -0.6)];
        var order = spec.map(function (s, i) { return i; }); if (arr === 'clump') order = order.slice(1).concat([0]);
        order.forEach(function (ci) {
          var s = spec[ci], j;
          for (j = 0; j < s.n; j++) {
            var p;
            if (arr === 'layers') p = place(function () { var q; do { q = insp(); } while (ci % 2 ? q.y < 0.18 : q.y > -0.1); return q; });
            else if (arr === 'clump' && ci > 0) p = place(function () { var q = cl[j % 3].clone().add(V((rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9)); if (q.length() > Rin) q.setLength(Rin); return q; });
            else if (arr === 'patch') p = place(function () { var q, k = 0; do { q = insp(); k++; } while (((Math.sin(2.2 * q.x + 0.5) + Math.sin(2.0 * q.y + 1) + Math.sin(2.4 * q.z)) > 0) !== (ci % 2 === 0) && k < 200); return q; });
            else p = place(insp);
            var ax = V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), q0 = new T.Quaternion().setFromAxisAngle(V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), rr() * 6.28);
            var def = molDef(s.k), pos0 = def.map(function (a) { return V(a[1], a[2], a[3]); }), bd = [];
            if (s.k !== 'NaCl') { var a1, a2; for (a1 = 0; a1 < def.length; a1++) for (a2 = a1 + 1; a2 < def.length; a2++) if (pos0[a1].distanceTo(pos0[a2]) < ATOM[def[a1][0]].r + ATOM[def[a2][0]].r + 0.12) bd.push([a1, a2]); }
            mols.push({ ci: ci, idx: j, k: s.k, c: p, ax: ax, q: q0, rate: 0.4 + rr() * 0.9, s: rr() * 6, def: def, bd: bd });
          }
        });
        st.mols = mols; var nA = 0, nB = 0; mols.forEach(function (m) { nA += m.def.length; nB += m.bd.length; });
        st.A = new T.InstancedMesh(geoS, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.1, envMapIntensity: 1.3 }), nA); st.B = new T.InstancedMesh(geoB, new T.MeshStandardMaterial({ color: 0xd5dcea, roughness: 0.4 }), Math.max(1, nB));
        [st.A, st.B].forEach(function (m) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; g.add(m); }); st.A.userData.info = 'A magnified view of the particles in the sample.'; st.nA = nA; api.recolor();
      };
      api.recolor = function () { var i = 0; st.mols.forEach(function (m) { m.def.forEach(function (a) { cc.setHex(ATOM[a[0]].c); if (st.dim >= 0 && m.ci !== st.dim) cc.lerp(new T.Color(0x1a2542), 0.82); st.A.setColorAt(i++, cc); }); }); if (st.A.instanceColor) st.A.instanceColor.needsUpdate = true; };
      api.setDim = function (ci) { if (st.dim !== ci) { st.dim = ci; api.recolor(); } };
      api.update = function (clock, grow) {
        var ia = 0, ib = 0, qa = new T.Quaternion(), qr = new T.Quaternion();
        st.mols.forEach(function (m, mi) {
          var lim = st.limit[m.ci], vis = lim == null ? 1 : clamp(lim - m.idx, 0, 1), gs = ease(grow * 1.4 - (mi % 17) * 0.02) * vis;
          var cen = m.c.clone().add(V(Math.sin(clock * 0.9 + m.s) * 0.05, Math.cos(clock * 1.1 + m.s * 2) * 0.05, Math.sin(clock * 0.7 + m.s * 3) * 0.05));
          qr.setFromAxisAngle(m.ax, clock * m.rate); qa.copy(qr).multiply(m.q);
          var ps = m.def.map(function (a) { return V(a[1], a[2], a[3]).applyQuaternion(qa).add(cen); });
          m.def.forEach(function (a, k) { d.position.copy(ps[k]); d.quaternion.set(0, 0, 0, 1); d.scale.setScalar(Math.max(0.0001, ATOM[a[0]].r * gs)); d.updateMatrix(); st.A.setMatrixAt(ia++, d.matrix); });
          m.bd.forEach(function (b) { var p1 = ps[b[0]], p2 = ps[b[1]], dir = p2.clone().sub(p1), len = dir.length(); d.position.copy(p1).addScaledVector(dir, 0.5); d.quaternion.setFromUnitVectors(Y, dir.normalize()); d.scale.set(0.05 * gs, Math.max(0.0001, len * gs), 0.05 * gs); d.updateMatrix(); st.B.setMatrixAt(ib++, d.matrix); });
        });
        st.A.instanceMatrix.needsUpdate = true; st.B.instanceMatrix.needsUpdate = true;
      };
      return api;
    }
    views.pk = new View('pk'); views.ti = new View('ti'); views.sp = new View('sp'); views.mo = new View('mo'); views.st = new View('st'); views.ch = new View('ch');
    function ph(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
    function sm(x) { return x * x * (3 - 2 * x); }
    function setLive(v, s) { var e = v.key.querySelector('.live'); if (e && e._s !== s) { e._s = s; e.textContent = s; } }
    function hexc(h) { return '#' + new T.Color(h).getHexString(); }
    var lowS = new T.IcosahedronGeometry(1, 1);
    var ASPH = new T.SphereGeometry(1, 48, 32), BONDM = new T.MeshPhysicalMaterial({ color: 0xdfe6f5, roughness: 0.25, metalness: 0.6, clearcoat: 0.6, envMapIntensity: 0.9 });
    var AT = { H: { c: 0xf2f4f8, r: 0.2, n: 'hydrogen', m: 1 }, He: { c: 0x8fe6ee, r: 0.32, n: 'helium', m: 4 }, C: { c: 0x6b7690, r: 0.3, n: 'carbon', m: 12 }, N: { c: 0x4f7cff, r: 0.28, n: 'nitrogen', m: 14 }, O: { c: 0xe5484d, r: 0.28, n: 'oxygen', m: 16 }, Ne: { c: 0xf08fc0, r: 0.32, n: 'neon', m: 20 }, Ar: { c: 0x9d8cf0, r: 0.34, n: 'argon', m: 40 }, Cu: { c: 0xd9803c, r: 0.4, n: 'copper', m: 63.5, metal: 1 }, Au: { c: 0xf2c230, r: 0.4, n: 'gold', m: 197, metal: 1 }, Al: { c: 0xc3cfe0, r: 0.4, n: 'aluminium', m: 27, metal: 1 } };
    var AM = {}; function atomMat(el) { if (AM[el]) return AM[el]; var a = AT[el], col = new T.Color(a.c).multiplyScalar(a.metal ? 0.85 : 0.72);
      return AM[el] = new T.MeshPhysicalMaterial(a.metal ? { color: col, metalness: 0.5, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 1.0 } : { color: col, metalness: 0.0, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.0 }); }
    var MD = {
      He: { n: 'Helium', a: [['He', 0, 0, 0]], b: [], f: 'He' }, Ne: { n: 'Neon', a: [['Ne', 0, 0, 0]], b: [], f: 'Ne' }, Ar: { n: 'Argon', a: [['Ar', 0, 0, 0]], b: [], f: 'Ar' }, C: { n: 'Carbon', a: [['C', 0, 0, 0]], b: [], f: 'C' }, Cu: { n: 'Copper', a: [['Cu', 0, 0, 0]], b: [], f: 'Cu' },
      H2: { n: 'Hydrogen', a: [['H', -0.3, 0, 0], ['H', 0.3, 0, 0]], b: [[0, 1, 1]], f: 'H\u2082' },
      O2: { n: 'Oxygen', a: [['O', -0.33, 0, 0], ['O', 0.33, 0, 0]], b: [[0, 1, 2]], f: 'O\u2082' },
      N2: { n: 'Nitrogen', a: [['N', -0.31, 0, 0], ['N', 0.31, 0, 0]], b: [[0, 1, 3]], f: 'N\u2082' },
      H2O: { n: 'Water', a: [['O', 0, 0.14, 0], ['H', 0.5, -0.27, 0], ['H', -0.5, -0.27, 0]], b: [[0, 1, 1], [0, 2, 1]], f: 'H\u2082O' },
      CO2: { n: 'Carbon dioxide', a: [['C', 0, 0, 0], ['O', -0.78, 0, 0], ['O', 0.78, 0, 0]], b: [[0, 1, 2], [0, 2, 2]], f: 'CO\u2082' },
      NH3: { n: 'Ammonia', a: [['N', 0, 0.18, 0], ['H', 0.55, -0.06, 0], ['H', -0.275, -0.06, 0.476], ['H', -0.275, -0.06, -0.476]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], f: 'NH\u2083' },
      CH4: { n: 'Methane', a: [['C', 0, 0, 0], ['H', 0.4, 0.4, 0.4], ['H', 0.4, -0.4, -0.4], ['H', -0.4, 0.4, -0.4], ['H', -0.4, -0.4, 0.4]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], f: 'CH\u2084' }
    };
    function molMass(k) { return MD[k].a.reduce(function (s, q) { return s + AT[q[0]].m; }, 0); }
    function bondTo(m, a, b, r) { var d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, Math.max(l, 1e-4), r); if (l > 1e-5) m.quaternion.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / l)); }
    function bondOffs(order, k) { return (k - (order - 1) / 2) * 0.12; }
    var SYM = {};
    function symSprite(s, size) { var tx = SYM[s]; if (!tx) { var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'); g.font = '800 ' + (s.length > 1 ? 70 : 88) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#0a1226'; g.strokeText(s, 64, 70); g.fillStyle = '#ffffff'; g.fillText(s, 64, 70); tx = SYM[s] = new T.CanvasTexture(c); }
      var sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.scale.setScalar(size); sp.renderOrder = 11; sp.userData.label = true; return sp; }
    /* a ball-and-stick molecule that vibrates; optional atom symbols */
    function molBuild(key, sc, sym) {
      var d = MD[key], g = new T.Group(), base = d.a.map(function (q) { return V(q[1], q[2], q[3]).multiplyScalar(sc); }), cen = V(0, 0, 0), M = { g: g, key: key, atoms: [], bonds: [], pos: base.map(function (p) { return p.clone(); }) }, k;
      base.forEach(function (p) { cen.add(p); }); cen.multiplyScalar(1 / base.length);
      d.a.forEach(function (q, j) { var m = new T.Mesh(ASPH, atomMat(q[0])); m.scale.setScalar(AT[q[0]].r * sc); m.castShadow = true; g.add(m); var dir = base[j].clone().sub(cen); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 0); else dir.normalize(); var o = { m: m, dir: dir, ph: j * 2.1 + 0.7 }; if (sym) { o.s = symSprite(q[0], AT[q[0]].r * sc * 1.9); g.add(o.s); } M.atoms.push(o); });
      d.b.forEach(function (bd) { for (k = 0; k < bd[2]; k++) { var m = new T.Mesh(cylG, BONDM); m.castShadow = true; g.add(m); M.bonds.push({ m: m, a: bd[0], b: bd[1], order: bd[2], q: k }); } });
      var R = 0; base.forEach(function (p, j) { R = Math.max(R, p.length() + AT[d.a[j][0]].r * sc); }); M.R = R + 0.05; M.sc = sc;
      M.vib = function (t, amp) { var j, p = M.pos; for (j = 0; j < base.length; j++) { var o = M.atoms[j], dd = Math.sin(t * 9 + o.ph) * amp * sc; p[j].copy(base[j]).addScaledVector(o.dir, dd); o.m.position.copy(p[j]); if (o.s) o.s.position.copy(p[j]); }
        M.bonds.forEach(function (B) { var a = p[B.a], b = p[B.b], ax = b.clone().sub(a).normalize(), pr = Math.abs(ax.z) < 0.9 ? V(0, 0, 1) : V(0, 1, 0), off = ax.clone().cross(pr).normalize().multiplyScalar(bondOffs(B.order, B.q) * sc); bondTo(B.m, a.clone().add(off), b.clone().add(off), 0.045 * sc); }); };
      M.vib(0, 0); return M;
    }
    function kindsOf(key) { var s = {}; MD[key].a.forEach(function (q) { s[q[0]] = 1; }); return Object.keys(s); }
    function legendHTML(keys, title, extra) { var s = {}; keys.forEach(function (k) { kindsOf(k).forEach(function (e) { s[e] = 1; }); });
      return '<div style="font-size:15px;color:#fff">' + title + '</div>' + Object.keys(s).map(function (e) { return '<div><i style="background:' + hexc(AT[e].c) + '"></i>' + e + ' \u2013 ' + AT[e].n + ' atom</div>'; }).join('') + (extra || '') + '<div class="live" style="margin-top:4px;color:#9fd0ff"></div>'; }
    function mlabel(key, w) { var l = wplate(MD[key].f + ' \u00b7 ' + MD[key].n, w || 2.4, '#ffd166'); return l; }
    function glowAt(v, col, sc, op) { var s = sprite(v, col, sc, true); s.visible = true; s.material.opacity = op; return s; }
    /* deterministic rigid-molecule gas simulation, stored per step so it can be scrubbed */
    function simGas(bodies, bounds, steps, dt, seed) {
      var rr = rnd(seed), out = [], i, j, s, n = bodies.length;
      for (s = 0; s < steps; s++) { var fr = new Float32Array(n * 3);
        for (i = 0; i < n; i++) { var b = bodies[i]; b.p.addScaledVector(b.v, dt);
          ['x', 'y', 'z'].forEach(function (ax, k) { var lo = bounds.lo[ax] + b.R, hi = bounds.hi[ax] - b.R; if (b.p[ax] > hi) { b.p[ax] = hi; b.v[ax] = -Math.abs(b.v[ax]); } if (b.p[ax] < lo) { b.p[ax] = lo; b.v[ax] = Math.abs(b.v[ax]); } }); }
        for (i = 0; i < n; i++) for (j = 0; j < i; j++) { var A = bodies[i], B = bodies[j], dv = A.p.clone().sub(B.p), dist = dv.length(), mn = (A.R + B.R) * 0.9;
          if (dist < mn && dist > 1e-5) { var nn = dv.multiplyScalar(1 / dist), vr = A.v.dot(nn) - B.v.dot(nn); if (vr < 0) { var mu = 2 * vr / (A.m + B.m); A.v.addScaledVector(nn, -mu * B.m); B.v.addScaledVector(nn, mu * A.m); } var push = (mn - dist) / 2; A.p.addScaledVector(nn, push); B.p.addScaledVector(nn, -push); } }
        for (i = 0; i < n; i++) { fr[i * 3] = bodies[i].p.x; fr[i * 3 + 1] = bodies[i].p.y; fr[i * 3 + 2] = bodies[i].p.z; } out.push(fr); }
      return out;
    }
    function sampleSim(sim, i, ts, dt, out) { var f = clamp(ts / dt, 0, sim.length - 1.001), k = Math.floor(f), u = f - k, a = sim[k], b = sim[k + 1]; return out.set(a[i * 3] + (b[i * 3] - a[i * 3]) * u, a[i * 3 + 1] + (b[i * 3 + 1] - a[i * 3 + 1]) * u, a[i * 3 + 2] + (b[i * 3 + 2] - a[i * 3 + 2]) * u); }
    function spinQ(axis, rate, t, q0) { return new T.Quaternion().setFromAxisAngle(axis, rate * t).multiply(q0); }

    var PT = { e: { c: 0x3b8bff, r: 0.17, s: '\u2212', n: 'Electron', q: -1, m: 1 / 1836.15 }, p: { c: 0xff4d4d, r: 0.36, s: '+', n: 'Proton', q: 1, m: 1.00728 }, n: { c: 0xb4bdcf, r: 0.36, s: '0', n: 'Neutron', q: 0, m: 1.00866 } }, PMt = {};
    function ptMat(k) { return PMt[k] || (PMt[k] = new T.MeshPhysicalMaterial({ color: new T.Color(PT[k].c).multiplyScalar(0.78), roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.0, emissive: new T.Color(PT[k].c).multiplyScalar(0.12) })); }
    function pcl(k, sc, nosym) { var m = new T.Mesh(ASPH, ptMat(k)); m.scale.setScalar(PT[k].r * sc); m.castShadow = true; if (!nosym) { var s = symSprite(PT[k].s, 1); s.scale.setScalar(2.2); m.add(s); } m.userData.r = PT[k].r * sc; return m; }
    function rmk(g) { return g; }

    function wlRGB(nm) { var r = 0, g = 0, b = 0, w = nm;
      if (w < 380) return 0xb48cff; if (w > 750) return 0xff5a3a;
      if (w < 440) { r = -(w - 440) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = -(w - 510) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = -(w - 645) / 65; } else { r = 1; }
      var f = w < 420 ? 0.4 + 0.6 * (w - 380) / 40 : w > 700 ? 0.4 + 0.6 * (750 - w) / 50 : 1; return new T.Color(Math.pow(r * f, 0.8), Math.pow(g * f, 0.8), Math.pow(b * f, 0.8)).getHex(); }
    function alphaMesh(sc) { var m = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xd9a441, roughness: 0.2, metalness: 0.4, clearcoat: 1, emissive: 0x3a2a08 })); m.scale.setScalar(sc); m.castShadow = true; var s = symSprite('\u03b1', 1); s.scale.setScalar(2.4); m.add(s); return m; }
    function goldMat() { return new T.MeshPhysicalMaterial({ color: 0xe0b040, metalness: 0.7, roughness: 0.25, clearcoat: 0.6, envMapIntensity: 1.1 }); }

    function lineMat(nm) { var c = wlRGB(nm); return new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.4 }); }
    function badge(txt, col, sz) { var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'); g.fillStyle = col; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); g.fillStyle = '#fff'; g.font = '800 78px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 70); var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthTest: false })); s.scale.setScalar(sz); s.renderOrder = 20; return s; }
    /* ═══ POUR ENGINE: tilting vessels, clipped liquid, falling drops (volume is conserved) ═══ */
    var KV = 0.01357, GRAV = 12, VFL = 0.07;
    var glassM = null, glassBaseM = null, tickM = null;
    function Vessel(v, o) {
      var R = o.R, H = o.H, i, self = this;
      if (!glassM) {
        glassM = new T.MeshPhysicalMaterial({ color: 0xe6f3ff, transparent: true, opacity: 0.12, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8, depthWrite: false, side: T.DoubleSide });
        glassBaseM = new T.MeshPhysicalMaterial({ color: 0xe6f3ff, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });
        tickM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
      }
      this.R = R; this.H = H; this.x = o.x; this.y0 = o.y0 || 0; this.q = o.q.slice(); this.colorFn = o.colorFn; this.contract = o.contract || null; this.th = 0; this.dir = 1; this.ripple = 0; this.name = o.name || '';
      var G = this.G = new T.Group(); v.group.add(G); G.position.set(this.x, this.y0, 0);
      var wall = new T.Mesh(new T.CylinderGeometry(R, R, H, 56, 1, true), glassM); wall.position.y = H / 2; wall.renderOrder = 3; G.add(wall);
      var base = new T.Mesh(new T.CylinderGeometry(R, R, VFL, 56), glassBaseM); base.position.y = VFL / 2; G.add(base);
      var rim = new T.Mesh(new T.TorusGeometry(R, 0.02, 10, 56), glassBaseM); rim.rotation.x = Math.PI / 2; rim.position.y = H; G.add(rim);
      (o.marks || []).forEach(function (m, k) { var y = VFL + m * KV / (Math.PI * R * R), big = (k % 2 === 1 || (o.marks.length < 4)); var t = new T.Mesh(new T.BoxGeometry(big ? 0.3 : 0.18, 0.012, 0.012), tickM); t.position.set(0, y, R * 0.995); t.renderOrder = 4; G.add(t); });
      this.plane = new T.Plane(new T.Vector3(0, -1, 0), 1); this.lp = new T.Plane();
      this.liqM = new T.MeshPhysicalMaterial({ color: 0x7a10c0, transparent: true, opacity: 0.8, roughness: 0.04, clearcoat: 1, envMapIntensity: 0.55, depthWrite: false, side: T.DoubleSide, clippingPlanes: [this.plane] });
      this.liq = new T.Mesh(new T.CylinderGeometry(R - 0.02, R - 0.02, H - 0.1, 56), this.liqM); this.liq.position.y = VFL + (H - 0.1) / 2; this.liq.renderOrder = 2; G.add(this.liq);
      var dg = new T.CircleGeometry(1, 56); dg.rotateX(-Math.PI / 2);
      this.discM = new T.MeshPhysicalMaterial({ color: 0x7a10c0, transparent: true, opacity: 0.8, roughness: 0.02, clearcoat: 1, envMapIntensity: 0.7, depthWrite: false });
      this.disc = new T.Mesh(dg, this.discM); this.disc.renderOrder = 2; G.add(this.disc);
      this.proxy = new T.Mesh(new T.BoxGeometry(R * 2, H, R * 2), new T.MeshBasicMaterial({ visible: false })); this.proxy.userData.info = o.name || 'beaker'; this.proxy.userData.vessel = this; v.group.add(this.proxy);
      this.dc = new T.Color(0x7a10c0); this.dop = 0.8; this.first = true;
    }
    Vessel.prototype.sum = function () { var s = 0; for (var i = 0; i < this.q.length; i++) s += this.q[i]; return s; };
    Vessel.prototype.vol = function () { var s = this.sum(); return this.contract ? s - this.contract(this.q, s) : s; };
    Vessel.prototype.take = function (dv) { var s = this.sum(), f = s > 1e-6 ? Math.min(dv, s) / s : 0, dq = this.q.map(function (x) { return x * f; }); for (var i = 0; i < dq.length; i++) this.q[i] -= dq[i]; return dq; };
    Vessel.prototype.add = function (dq) { for (var i = 0; i < dq.length; i++) this.q[i] += dq[i]; this.ripple = Math.min(1, this.ripple + 0.12); };
    /* volume below a plane y = a + x·t inside a cylinder of radius R, floor at 0, height Hh (unit^3) */
    Vessel.prototype.volA = function (a, t) { var R = this.R, Hh = this.H - VFL, n = 48, h = 2 * R / n, s = 0, i, x, d, w; for (i = 0; i <= n; i++) { x = -R + i * h; d = a + x * t; d = d < 0 ? 0 : d > Hh ? Hh : d; w = 2 * Math.sqrt(Math.max(0, R * R - x * x)); s += d * w * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); } return s * h / 3; };
    Vessel.prototype.solveA = function (Vu, t) { var R = this.R, lo = -R * Math.abs(t) - 0.01, hi = this.H - VFL + R * Math.abs(t) + 0.01, i, mid; for (i = 0; i < 26; i++) { mid = (lo + hi) / 2; if (this.volA(mid, t) < Vu) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    Vessel.prototype.level = function () { return this.solveA(this.vol() * KV, Math.tan(this.th)); };
    Vessel.prototype.critTh = function () { var Vu = this.vol() * KV, lo = 0, hi = 1.5, i, mid, t; for (i = 0; i < 22; i++) { mid = (lo + hi) / 2; t = Math.tan(mid); if (this.volA(this.H - VFL - this.R * t, t) > Vu) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    Vessel.prototype.lipOff = function (th, dir) { return { x: dir * (this.R * Math.cos(th) + this.H * Math.sin(th)), y: this.H * Math.cos(th) - this.R * Math.sin(th) }; };
    Vessel.prototype.place = function (lx, ly, th, dir) { var o = this.lipOff(th, dir); this.th = th; this.dir = dir; this.G.rotation.z = -dir * th; this.G.position.set(lx - o.x, ly - o.y, 0); };
    Vessel.prototype.home = function () { this.th = 0; this.G.rotation.z = 0; this.G.position.set(this.x, this.y0, 0); };
    Vessel.prototype.update = function (dt, clock) {
      var G = this.G, t = Math.tan(this.th), a = this.level(), R = this.R, H = this.H, c, k = Math.min(1, dt * 4);
      G.updateWorldMatrix(true, false);
      this.lp.set(new T.Vector3(this.dir * t, -1, 0), VFL + a); this.plane.copy(this.lp).applyMatrix4(G.matrixWorld);
      var have = this.vol() > 0.15; this.liq.visible = have;
      var ok = have && (a - R * t >= 0.0) && (VFL + a + R * t <= H + 0.02);
      this.disc.visible = ok; if (ok) { var cs = Math.cos(this.th); this.disc.position.set(0, VFL + a + 0.004 + 0.012 * this.ripple * Math.sin(clock * 26), 0); this.disc.rotation.z = this.dir * this.th; this.disc.scale.set((R - 0.03) / cs, 1, R - 0.03); }
      this.ripple *= Math.pow(0.35, dt);
      c = this.colorFn(this); if (this.first) { this.dc.set(c.c); this.dop = c.o; this.first = false; } else { this.dc.lerp(new T.Color(c.c), k * 0.6); this.dop += (c.o - this.dop) * k * 0.6; }
      this.liqM.color.copy(this.dc); this.liqM.opacity = this.dop; this.discM.color.copy(this.dc); this.discM.opacity = Math.min(1, this.dop + 0.1);
      var cp = V(0, H / 2, 0); G.localToWorld(cp); v_off(this, cp);
    };
    function v_off(ves, p) { ves.proxy.position.copy(p); ves.proxy.rotation.z = ves.G.rotation.z; }

    function Pourer(v, vessels, nDrop) {
      var P = this, i, far = V(0, -60, 0), tmp = V(0, 0, 0), acc = 0, clock = 0;
      P.job = null; P.queue = []; P.vessels = vessels; P.onEvent = null;
      var dropM = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.85, envMapIntensity: 1.8 });
      var ps = PSet(v, ASPH, nDrop, dropM), dr = [];
      for (i = 0; i < nDrop; i++) dr.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dq: null });
      var ring = new T.Mesh(new T.RingGeometry(0.75, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); ring.geometry.rotateX(-Math.PI / 2); v.group.add(ring); var rph = 9, rcol = new T.Color();
      function sm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
      P.busy = function () { return !!P.job || P.queue.length > 0; };
      P.pour = function (src, dst, amt, qd) { P.queue.push({ src: src, dst: dst, amt: amt, qd: qd }); };
      P.abort = function () { P.queue.length = 0; };
      function begin(j) {
        var dir = j.dst.x > j.src.x ? 1 : -1; j.dir = dir; j.ph = 0; j.s = 0; j.th = 0; j.moved = 0; j.v0 = j.src.vol(); j.t = 0; j.dvd = j.qd / 40;
        j.hlx = j.src.x + dir * j.src.R; j.hly = j.src.y0 + j.src.H;
        j.tly = j.dst.y0 + j.dst.H + 0.75; var surf = j.dst.y0 + VFL + j.dst.level() + 0.25, dy = Math.max(0.3, j.tly - surf), tf = (0.3 + Math.sqrt(0.09 + 2 * GRAV * dy)) / GRAV;
        j.tlx = j.dst.x - dir * 0.95 * tf; j.tc = j.src.critTh(); P.job = j; if (P.onEvent) P.onEvent('start', j);
        var s = j.src.sum(), sw = 0; rcol.set(j.src.colorFn(j.src).c); dropM.color.copy(rcol).lerp(new T.Color(0xffffff), 0.25);
      }
      P.update = function (dt, clk) {
        clock = clk; var j = P.job, Q = 0, lip = null;
        if (!j && P.queue.length) begin(P.queue.shift()); j = P.job;
        if (j) {
          var src = j.src, dir = j.dir;
          if (j.ph === 0) { j.s += dt / 1.5; if (j.s >= 1) { j.s = 1; j.ph = 1; j.tc = src.critTh(); } }
          else if (j.ph === 1) {
            var t = Math.tan(j.th), a = src.solveA(src.vol() * KV, t), ac = src.H - VFL - src.R * t, e = Math.max(0, a - ac), et = Math.pow(j.qd / 56, 2 / 3), want = j.th + 2.4 * (et - e) * dt * 4;
            if (j.moved >= j.amt - 0.02) want = j.th - 1.0 * dt; if (j.moved >= j.amt - 0.02 && e <= 0.001) { j.ph = 2; j.thEnd = j.th; j.s = 1; }
            var dth = clamp(want - j.th, -0.9 * dt, 0.9 * dt); j.th = clamp(j.th + dth, 0, 1.5);
            Q = e > 0 ? 56 * Math.pow(e, 1.5) : 0; if (j.th >= 1.3 && src.vol() > 0.05) Q = Math.max(Q, Math.min(3.5, src.vol() / dt));
            if (j.moved + Q * dt > j.amt) Q = Math.max(0, (j.amt - j.moved) / dt);
          } else if (j.ph === 2) { j.s -= dt / 1.5; if (j.s <= 0) { j.s = 0; P.job = null; src.home(); if (P.onEvent) P.onEvent('end', j); j = null; } }
          if (j) {
            var sa = sm(j.s / 0.5), sb = sm((j.s - 0.35) / 0.65), lx = j.hlx + (j.tlx - j.hlx) * sb, ly = j.hly + (j.tly - j.hly) * sa, th;
            if (j.ph === 0) th = 0.55 * j.tc * sb; else if (j.ph === 1) th = j.th; else th = j.thEnd * sb;
            if (j.ph === 0) j.th = th; src.place(lx, ly, th, dir); lip = { x: lx, y: ly };
            if (j.ph === 1) {
              acc += Q * dt / j.dvd;
              while (acc >= 1) { acc -= 1; var d = null; for (i = 0; i < dr.length; i++) if (!dr[i].on) { d = dr[i]; break; } if (!d) break; var dq = src.take(j.dvd); j.moved += j.dvd; d.on = true; d.dq = dq; d.dst = j.dst; d.x = lx + dir * 0.02; d.y = ly + 0.01; d.z = (Math.random() - 0.5) * 0.07; d.vx = dir * (0.8 + 0.4 * Math.random() + Q * 0.04); d.vy = -0.35; d.vz = (Math.random() - 0.5) * 0.05; }
            }
          }
        }
        for (i = 0; i < dr.length; i++) { var d2 = dr[i]; if (!d2.on) { ps.set(i, far, 0.0001); continue; } d2.vy -= GRAV * dt; d2.x += d2.vx * dt; d2.y += d2.vy * dt; d2.z += d2.vz * dt; var ds = d2.dst, surf2 = ds.y0 + VFL + ds.level(), inside = Math.abs(d2.x - ds.x) < ds.R - 0.03 && Math.abs(d2.z) < ds.R - 0.03;
          if (d2.y <= surf2 && inside) { ds.add(d2.dq); d2.on = false; if (rph > 0.2) { rph = 0; ring.position.set(d2.x, surf2 + 0.01, d2.z); ring.userData.R = ds.R; } ps.set(i, far, 0.0001); continue; }
          if (d2.y < ds.y0 + ds.H && !inside) { if (d2.y < ds.y0 + ds.H - 0.02 && d2.y < ds.y0 + ds.H + 0.0) { d2.on = false; ps.set(i, far, 0.0001); continue; } }
          if (d2.y < -0.1) { d2.on = false; ps.set(i, far, 0.0001); continue; }
          tmp.set(d2.x, d2.y, d2.z); ps.set(i, tmp, 0.042, 0.042 + Math.min(0.05, Math.abs(d2.vy) * 0.008)); }
        ps.done(); rph += dt; ring.material.opacity = rph < 0.6 ? 0.55 * (1 - rph / 0.6) : 0; var rs = (ring.userData.R || 0.6) * (0.12 + rph * 0.9); ring.scale.set(rs, 1, rs);
        for (i = 0; i < vessels.length; i++) vessels[i].update(dt, clock);
      };
    }
    function LiveLab(v, x, y, z, w, fg) { var cur = '', sp = null; this.set = function (t) { if (t === cur) return; cur = t; if (sp) { v.group.remove(sp); sp.material.map.dispose(); sp.material.dispose(); } sp = wplate(t, w, fg); sp.scale.multiplyScalar(1.3); sp.position.set(x, y, z); v.group.add(sp); }; }
    var SUP = '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'; function digs(n, m) { return String(n).split('').map(function (c) { return m[+c]; }).join(''); }
    /* ═══ 1. KINDS OF PARTICLES: atoms, molecules, ions ═══ */
    var PKV = views.pk, PK = { k: 0, z: 0, auto: true, S: null, t: 0 };
    var PKI = [
      { name: 'Copper (a metal)', kind: 'Atoms', what: 'Copper is made of single copper atoms packed closely in layers.', f: 'Cu', num: 'A cube of copper 1 cm wide holds about 8.5 \u00d7 10\u00b2\u00b2 atoms.' },
      { name: 'Water (a liquid)', kind: 'Molecules', what: 'Water is made of molecules. Each molecule is 2 hydrogen atoms joined to 1 oxygen atom.', f: 'H\u2082O', num: 'One drop of water (0.05 mL) holds about 1.7 \u00d7 10\u00b2\u00b9 molecules.' },
      { name: 'Oxygen (a gas)', kind: 'Molecules', what: 'Oxygen gas is made of molecules. Each molecule is 2 oxygen atoms joined together. The molecules are far apart.', f: 'O\u2082', num: 'One litre of air-like gas holds about 2.5 \u00d7 10\u00b2\u00b2 molecules.' },
      { name: 'Table salt (a solid)', kind: 'Ions', what: 'Salt is made of ions: positive sodium ions and negative chloride ions. They attract each other and form a regular lattice.', f: 'Na\u207a and Cl\u207b', num: 'One pinch of salt (0.1 g) holds about 2 \u00d7 10\u00b2\u00b9 ions.' }];
    function buildPk() {
      var v = PKV, i, j, k, rr = rnd(404 + PK.k * 17), d = PKI[PK.k]; lay(v, -2.9); v.group.position.y = 0; v.elev(0.2); v.size(4.6);
      var P = new T.Group(), M = new T.Group(); v.group.add(P); v.group.add(M); var items = [], cy = 0.4;
      var glassM = new T.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.18, roughness: 0.05, clearcoat: 1, depthWrite: false });
      function sph(mat, r, p, info) { var m = new T.Mesh(ASPH, mat); m.scale.setScalar(r); m.position.copy(p); m.castShadow = true; if (info) m.userData.info = info; P.add(m); return m; }
      var kind = PK.k, legend = '';
      if (kind === 0) { var cu = new T.MeshPhysicalMaterial({ color: 0xd9803a, metalness: 0.9, roughness: 0.25, clearcoat: 0.6 }); for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) for (k = 0; k < 4; k++) if ((i + j + k) % 2 === 0) { var m = sph(cu, 0.5, V((i - 1.5) * 0.9, (j - 1.5) * 0.9 + cy, (k - 1.5) * 0.9), 'A copper atom.'); items.push({ m: m, b: m.position.clone(), a: rr() * 6 }); }
        var mac = new T.Mesh(new T.BoxGeometry(2.2, 2.2, 2.2), new T.MeshPhysicalMaterial({ color: 0xc8733a, metalness: 1, roughness: 0.28, clearcoat: 0.5 })); mac.position.y = cy; mac.castShadow = true; M.add(mac); legend = '<div><i style="background:#d9803a"></i>Copper atom</div>'; }
      if (kind === 1 || kind === 2) { var ow = new T.MeshPhysicalMaterial({ color: 0xe5484d, roughness: 0.2, clearcoat: 1, emissive: 0x100204 }), hw = new T.MeshPhysicalMaterial({ color: 0xd8d8d8, roughness: 0.25, clearcoat: 0.6 }), n = kind === 1 ? 16 : 6, R = kind === 1 ? 2.1 : 2.4, mol = [];
        for (i = 0; i < n; i++) { var c; var ok, tries = 0; do { c = V(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1); ok = c.lengthSq() <= 1; if (ok) { c.multiplyScalar(R); c.y += cy; for (j = 0; j < mol.length; j++) if (mol[j].c.distanceTo(c) < (kind === 1 ? 1.15 : 1.5)) ok = false; } tries++; } while (!ok && tries < 400); if (!ok) continue;
          var q = new T.Quaternion().setFromEuler(new T.Euler(rr() * 6, rr() * 6, rr() * 6)), atoms = [];
          if (kind === 1) { atoms = [[ow, 0.46, V(0, 0.08, 0), 'Oxygen atom'], [hw, 0.3, V(-0.46, -0.28, 0), 'Hydrogen atom'], [hw, 0.3, V(0.46, -0.28, 0), 'Hydrogen atom']]; } else { atoms = [[ow, 0.46, V(-0.28, 0, 0), 'Oxygen atom'], [ow, 0.46, V(0.28, 0, 0), 'Oxygen atom']]; }
          var ms = atoms.map(function (a) { return { m: sph(a[0], a[1], V(0, 0, 0), 'A part of a molecule: ' + a[3] + '. Molecules are made of atoms joined together.'), o: a[2] }; });
          mol.push({ c: c, q: q, ms: ms, v: V(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(kind === 1 ? 0.3 : 1.2), w: V(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(1.6) }); }
        items = mol; legend = '<div><i style="background:#e5484d"></i>Oxygen atom</div>' + (kind === 1 ? '<div><i style="background:#f2f2f2"></i>Hydrogen atom</div>' : '');
        if (kind === 1) { var wg = new T.Mesh(new T.CylinderGeometry(1.1, 0.9, 2.0, 40, 1, true), glassM); wg.position.y = cy; M.add(wg); var wl = new T.Mesh(new T.CylinderGeometry(1.0, 0.85, 1.5, 40), new T.MeshPhysicalMaterial({ color: 0x3a8aff, transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1 })); wl.position.y = cy - 0.25; M.add(wl); }
        else { var gj = new T.Mesh(new T.CylinderGeometry(1.0, 1.0, 2.4, 40, 1, true), glassM); gj.position.y = cy; M.add(gj); var gl = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 0.12, 40), new T.MeshPhysicalMaterial({ color: 0x6a7280, metalness: 0.8, roughness: 0.3 })); gl.position.y = cy + 1.26; M.add(gl); var gb = glowAt({ group: M }, 0xb8d8ff, 3.0, 0.18); gb.position.y = cy; } }
      if (kind === 3) { var nam = new T.MeshPhysicalMaterial({ color: 0xb07be8, roughness: 0.2, clearcoat: 1, emissive: 0x1a0a30 }), clm = new T.MeshPhysicalMaterial({ color: 0x3bb273, roughness: 0.2, clearcoat: 1, emissive: 0x0a2a18 });
        for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) for (k = 0; k < 4; k++) { var isNa = (i + j + k) % 2 === 0, p = V((i - 1.5) * 0.95, (j - 1.5) * 0.95 + cy, (k - 1.5) * 0.95), m = sph(isNa ? nam : clm, isNa ? 0.4 : 0.56, p, isNa ? 'Sodium ion, Na+: positive.' : 'Chloride ion, Cl\u2212: negative.'); items.push({ m: m, b: p.clone(), a: rr() * 6 }); var sg = symSprite(isNa ? '+' : '\u2212', 1); sg.scale.setScalar(0.5); sg.position.copy(p); sg.position.z += isNa ? 0.45 : 0.62; sg.userData.sg = 1; P.add(sg); }
        for (i = 0; i < 40; i++) { var cr = new T.Mesh(new T.BoxGeometry(0.28 + rr() * 0.2, 0.28 + rr() * 0.2, 0.28 + rr() * 0.2), new T.MeshPhysicalMaterial({ color: 0xf6f6f2, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.95 })); var rx = (rr() - 0.5) * 2.4, rz = (rr() - 0.5) * 2.0; cr.position.set(rx, cy - 0.9 + (1 - (Math.abs(rx) / 1.3)) * 0.8 * rr() + 0.25, rz); cr.rotation.set(rr() * 3, rr() * 3, rr() * 3); cr.castShadow = true; M.add(cr); } legend = '<div><i style="background:#b07be8"></i>Sodium ion (+)</div><div><i style="background:#3bb273"></i>Chloride ion (\u2212)</div>'; }
      var lb = wplate(d.name + ': ' + d.kind.toLowerCase(), 5.4, '#ffd166'); lb.position.set(0, -1.65, 1.2); lb.scale.multiplyScalar(1.15); v.group.add(lb);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + d.name + '</div>' + legend + '<div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Tap a particle to read about it</div>';
      text('pkKind', 'Made of ' + d.kind.toLowerCase()); text('pkWhat', d.what); text('pkF', d.f); text('pkNum', d.num);
      return { upd: function (dt, clock) {
        var z = PK.z, s = clamp((z - 12) / 70, 0, 1); s = s * s * (3 - 2 * s); P.scale.setScalar(0.04 + 0.96 * s); P.visible = z > 8; M.scale.setScalar(1 + z / 28); M.visible = z < 48; M.position.y = 0;
        if (kind === 0 || kind === 3) items.forEach(function (o) { o.m.position.set(o.b.x + Math.sin(clock * 9 + o.a) * 0.03, o.b.y + Math.cos(clock * 8 + o.a * 2) * 0.03, o.b.z + Math.sin(clock * 7 + o.a * 3) * 0.03); });
        else items.forEach(function (o) { o.c.addScaledVector(o.v, dt); var Rm = kind === 1 ? 2.3 : 2.6, dc = V(o.c.x, o.c.y - cy, o.c.z); if (dc.length() > Rm) { var nrm = dc.normalize(); var vn = o.v.dot(nrm); if (vn > 0) o.v.addScaledVector(nrm, -2 * vn); o.c.copy(nrm.multiplyScalar(Rm)); o.c.y += cy; }
          var dq = new T.Quaternion().setFromEuler(new T.Euler(o.w.x * dt, o.w.y * dt, o.w.z * dt)); o.q.premultiply(dq); o.ms.forEach(function (a) { a.m.position.copy(a.o).applyQuaternion(o.q).add(o.c); }); });
        v.group.rotation.y += dt * 0.25; setLive(v, d.name + ' \u00b7 ' + d.kind); } };
    }
    function loadPk() { PK.S = buildPk(); }
    $$('[data-pk]').forEach(function (b) { b.onclick = function () { PK.k = +b.dataset.pk; pressed('pk', b.dataset.pk); PK.S = buildPk(); }; });
    $('#pkZ').oninput = function () { PK.z = +this.value; PK.auto = false; toggle($('#pkAuto'), false, 'Auto zoom'); text('pkZOut', this.value + ' %'); fillRange(this); }; fillRange($('#pkZ'));
    $('#pkAuto').onclick = function () { PK.auto = !PK.auto; toggle(this, PK.auto, 'Auto zoom'); };
    PKV.tick = function (dt) { if (!PK.S) return; if (PK.auto) { PK.t += dt; var ph = (PK.t % 14) / 14; PK.z = Math.round(100 * (ph < 0.15 ? 0 : ph < 0.5 ? (ph - 0.15) / 0.35 : ph < 0.85 ? 1 : 1 - (ph - 0.85) / 0.15)); var s = $('#pkZ'); s.value = PK.z; fillRange(s); text('pkZOut', PK.z + ' %'); }
      PK.S.upd(Math.min(dt, 0.05), performance.now() / 1000); PKV.prog(PK.z / 100); PKV.cap(PK.z < 30 ? 'This is how the substance looks to the eye.' : 'Zoomed in, matter is made of tiny particles. The kind of particle depends on the substance.'); };
    PKV.setIntro('Choose a substance · zoom in with the slider · tap a particle');
    PKV.lazy = loadPk;

    /* ═══ 2. HOW SMALL: dilute by really pouring ═══ */
    var TIV = views.ti, TI = { S: null, auto: true, t: 0, next: 0, wait: 0, reset: false };
    function tiCol(vs) { var s = vs.sum(), c = s > 0 ? vs.q[0] / s : 0, op = clamp(1 - Math.pow(10, -12.3 * c * 0.35), 0, 0.95), col = new T.Color(0xbfe0ff).lerp(new T.Color(0x7a10c0), clamp(Math.pow(op, 0.45) * 1.05, 0, 1)); return { c: col.getHex(), o: 0.16 + 0.8 * op }; }
    function strengthTxt(vs) { var s = vs.sum(), c = s > 0 ? vs.q[0] / s : 0; return c > 0.995 ? 'full strength' : c < 1e-9 ? 'clear water' : '1 in ' + Math.round(1 / c).toLocaleString('en'); }
    function buildTi() {
      var v = TIV, i; lay(v, -1.3); v.group.position.y = -1.15; v.elev(0.12); v.size(4.7);
      var NB = 6, X = function (k) { return (k - 2.5) * 1.62; }, vs = [], labs = [], lastTxt = [];
      var bench = new T.Mesh(new T.BoxGeometry(10.4, 0.2, 3.0), new T.MeshStandardMaterial({ color: 0x121a30, roughness: 0.55, metalness: 0.2, envMapIntensity: 0.25 })); bench.position.set(0, -0.1, 0); bench.receiveShadow = true; v.group.add(bench);
      var edge = new T.Mesh(new T.BoxGeometry(10.44, 0.03, 0.03), new T.MeshBasicMaterial({ color: 0x5aa6ff })); edge.position.set(0, -0.005, 1.5); v.group.add(edge);
      for (i = 0; i < NB; i++) { vs.push(new Vessel(v, { x: X(i), R: 0.6, H: 1.75, q: i === 0 ? [100, 0] : [0, 90], marks: [25, 50, 75, 100], colorFn: tiCol, name: 'Beaker ' + i })); lastTxt.push(''); labs.push(null); }
      var arrow = new T.Mesh(new T.ConeGeometry(0.17, 0.34, 4), new T.MeshBasicMaterial({ color: 0xffd166 })); arrow.rotation.z = Math.PI; v.group.add(arrow);
      var P = new Pourer(v, vs, 110);
      function setLab(k) { var t = (k === 0 ? 'Strong solution' : 'Beaker ' + k) + '|' + strengthTxt(vs[k]); if (lastTxt[k] === t) return; lastTxt[k] = t; if (labs[k]) { v.group.remove(labs[k]); labs[k].material.map.dispose(); labs[k].material.dispose(); } var parts = t.split('|'), a = wplate(parts[0], 1.5, '#ffd166'), b = wplate(parts[1], 1.5, '#9fd0ff'); a.scale.multiplyScalar(2.3); b.scale.multiplyScalar(2.1); a.position.set(X(k), 0.0, 1.25); b.position.set(X(k), -0.22, 1.25); var g = new T.Group(); g.add(a); g.add(b); g.position.set(0, 0, 0); a.position.set(X(k), -0.0, 1.35); b.position.set(X(k), -0.3, 1.35); labs[k] = g; g.material = { map: { dispose: function () { } }, dispose: function () { } }; v.group.add(g); }
      for (i = 0; i < NB; i++) setLab(i);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Diluting potassium permanganate</div><div style="max-width:250px;font-size:12px">Pour 10 mL of a solution into 90 mL of clear water. It becomes 10 times weaker. Tap a beaker to pour it.</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var S = { vs: vs, P: P, NB: NB, last: 0, job: '' };
      P.onEvent = function (e, j) { if (e === 'start') { S.job = 'Pouring 10 mL from beaker ' + vs.indexOf(j.src) + ' into beaker ' + vs.indexOf(j.dst) + '\u2026'; } else { S.job = ''; var k = vs.indexOf(j.dst); if (k > S.last) S.last = k; } };
      S.pourFrom = function (k) { if (P.busy() || k >= NB - 1) return false; P.pour(vs[k], vs[k + 1], 10, 5); TI.next = Math.max(TI.next, k + 1); return true; };
      S.upd = function (dt, clock) {
        P.update(dt, clock);
        if (TI.auto && !P.busy()) { TI.t += dt; if (TI.t > 1.0) { TI.t = 0; if (TI.next >= NB - 1) { TI.wait += 1; if (TI.wait > 2) { TI.wait = 0; TI.reset = true; } } else S.pourFrom(TI.next); } }
        var idle = !P.busy(), nx = TI.next; arrow.visible = !TI.auto && idle && nx < NB - 1; arrow.position.set(X(nx), 2.45 + 0.12 * Math.sin(clock * 4), 0);
        for (i = 0; i < NB; i++) setLab(i);
        var kk = S.last, vsl = vs[kk], s = vsl.sum(), c = s > 0 ? vsl.q[0] / s : 0, ions = 6.022e17 * c;
        text('tiStep', S.job || (kk === 0 ? 'Ready. Tap beaker 0 to pour it into beaker 1.' : 'Beaker ' + kk + ' is ' + (c > 0.03 ? 'clearly coloured' : c > 0.003 ? 'faintly coloured' : c > 0.00003 ? 'almost colourless' : 'looks like plain water')));
        text('tiConc', 'Beaker ' + kk + ': ' + strengthTxt(vsl) + ' (' + vsl.vol().toFixed(0) + ' mL)'); text('tiN', 'Dye particles in 1 mL of beaker ' + kk + ': about ' + (ions < 1 ? '0' : ions.toExponential(1).replace('e+', ' \u00d7 10^')));
        text('tiWhy', kk < 3 ? 'The colour is still strong. One crystal gave colour to a lot of water, so a crystal must contain a huge number of particles.' : 'Even after thousands of dilutions, every drop still has billions of dye particles. Particles of matter are extremely small.');
        setLive(v, 'Beaker ' + kk + ' of ' + (NB - 1)); TIV.prog(kk / (NB - 1)); };
      return S;
    }
    function loadTi() { TI.S = buildTi(); }
    function tiRestart() { TI.next = 0; TI.t = 0; TI.wait = 0; TI.S = buildTi(); }
    $('#tiGo').onclick = function () { TI.auto = false; toggle($('#tiAuto'), false, 'Auto pour'); if (TI.S) TI.S.pourFrom(TI.next); };
    $('#tiRe').onclick = function () { tiRestart(); };
    $('#tiAuto').onclick = function () { TI.auto = !TI.auto; toggle(this, TI.auto, 'Auto pour'); TI.t = 0; };
    var tiClock = 0;
    TIV.onTap = function (o) { var ves = o.userData.vessel; if (!ves || !TI.S) return; var k = TI.S.vs.indexOf(ves); TI.auto = false; toggle($('#tiAuto'), false, 'Auto pour'); TI.S.pourFrom(k); };
    TIV.tick = function (dt) { if (TI.reset) { TI.reset = false; tiRestart(); return; } if (!TI.S) return; tiClock += dt; TI.S.upd(Math.min(dt, 0.05), tiClock); TIV.group.rotation.set(0, 0, 0); TIV.cap('Every dilution makes the colour weaker, but there are still particles in every drop. So the particles must be very small.'); };
    TIV.setIntro('Tap a beaker to pour it into the next one');
    TIV.lazy = loadTi;
    /* ═══ 3. SPACES BETWEEN PARTICLES ═══ */
    var SPV = views.sp, SP = { m: 0, S: null, go: 0, auto: true, t: 0 };
    function cylinderGlass(v, x, h, r, label) { var g = new T.Mesh(new T.CylinderGeometry(r, r, h, 40, 1, true), new T.MeshPhysicalMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.14, roughness: 0.04, clearcoat: 1, depthWrite: false, side: T.DoubleSide })); g.position.set(x, -2.4 + h / 2, 0); v.group.add(g); var b = new T.Mesh(new T.CylinderGeometry(r * 1.3, r * 1.4, 0.12, 40), new T.MeshPhysicalMaterial({ color: 0x4a5266, metalness: 0.7, roughness: 0.35 })); b.position.set(x, -2.4, 0); v.group.add(b);
      for (var k = 0; k <= 10; k++) { var tk = new T.Mesh(new T.BoxGeometry(k % 5 === 0 ? 0.34 : 0.2, 0.012, 0.012), new T.MeshBasicMaterial({ color: 0xffffff })); tk.position.set(x + r * 0.98, -2.4 + 0.05 + k * (h - 0.4) / 10 * 1.0, r * 0.2); v.group.add(tk); if (k % 5 === 0) { var ts = symSprite(String(k * 10), 1); ts.scale.setScalar(0.33); ts.position.set(x + r + 0.32, -2.4 + 0.05 + k * (h - 0.4) / 10, 0.2); v.group.add(ts); } }
      if (label) { var lb = wplate(label, 2.0, '#ffd166'); lb.position.set(x, -2.75, 0.8); lb.scale.multiplyScalar(1.3); v.group.add(lb); } }
    var SPH = function (mL) { return 0.05 + mL * (3.7 - 0.4) / 100; };
    function buildSp() {
      var v = SPV; lay(v, -2.8); v.group.position.y = 0; v.elev(0.12);
      if (SP.m === 0) {
        lay(v, -1.5); v.group.position.y = -1.4; v.elev(0.12); v.size(5.1);
        var bench = new T.Mesh(new T.BoxGeometry(9.6, 0.2, 3.0), new T.MeshStandardMaterial({ color: 0x121a30, roughness: 0.55, metalness: 0.2, envMapIntensity: 0.25 })); bench.position.set(0, -0.1, 0); bench.receiveShadow = true; v.group.add(bench);
        var edge = new T.Mesh(new T.BoxGeometry(9.64, 0.03, 0.03), new T.MeshBasicMaterial({ color: 0x5aa6ff })); edge.position.set(0, -0.005, 1.5); v.group.add(edge);
        var cW = new T.Color(0x1f6fe0), cE = new T.Color(0xe0a020), tmpc = new T.Color();
        var wat = new Vessel(v, { x: -2.9, R: 0.62, H: 1.5, q: [50, 0], marks: [10, 20, 30, 40, 50], colorFn: function () { return { c: 0x1f6fe0, o: 0.78 }; }, name: 'Water' });
        var eth = new Vessel(v, { x: 2.9, R: 0.62, H: 1.5, q: [0, 50], marks: [10, 20, 30, 40, 50], colorFn: function () { return { c: 0xe0a020, o: 0.74 }; }, name: 'Ethanol' });
        var mix = new Vessel(v, { x: 0, R: 0.56, H: 2.3, q: [0, 0], marks: [25, 50, 75, 100], colorFn: function (vs) { var s = vs.sum(), xw = s > 0 ? vs.q[0] / s : 0.5; tmpc.copy(cE).lerp(cW, xw); return { c: tmpc.getHex(), o: 0.62 }; }, contract: function (q, s) { return s > 0 ? 3.7 * 4 * (q[0] / s) * (q[1] / s) * (s / 100) : 0; }, name: 'Mixture' });
        var P = new Pourer(v, [wat, eth, mix], 130), started = false, S;
        var lw = new LiveLab(v, -3.0, -0.12, 1.4, 3.0, '#9fd0ff'), le = new LiveLab(v, 3.0, -0.12, 1.4, 3.0, '#ffd166'), lm = new LiveLab(v, 0, -0.12, 1.4, 3.0, '#ffffff'), lt = new LiveLab(v, 0, -0.62, 1.4, 4.0, '#ffd166');
        v.key.innerHTML = '<div style="font-size:15px;color:#fff">Mixing water and ethanol</div><div style="max-width:250px;font-size:12px">Pour 50 mL of water and 50 mL of ethanol together. Is the volume 100 mL? Tap a beaker to pour it.</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
        S = { P: P, upd: function (dt, clock) {
          if (SP.go && !started) { started = true; if (wat.sum() > 1) P.pour(wat, mix, wat.sum(), 14); if (eth.sum() > 1) P.pour(eth, mix, eth.sum(), 14); }
          P.update(dt, clock);
          lw.set('Water ' + wat.vol().toFixed(0) + ' mL'); le.set('Ethanol ' + eth.vol().toFixed(0) + ' mL'); lm.set(mix.vol() > 0.5 ? 'Mixture ' + mix.vol().toFixed(1) + ' mL' : 'Empty cylinder'); lt.set(mix.sum() > 99 && !P.busy() ? '50 + 50 = ' + mix.vol().toFixed(1) + ' mL' : '50 mL + 50 mL = ?');
          var done = mix.sum() > 99 && !P.busy(); SP.done = done;
          text('spL', 'Water: ' + wat.vol().toFixed(0) + ' mL  \u00b7  Ethanol: ' + eth.vol().toFixed(0) + ' mL'); text('spR', mix.vol() > 0.5 ? 'Mixture: ' + mix.vol().toFixed(1) + ' mL' : 'Mixture: empty');
          text('spRes', done ? 'The mixture is only ' + mix.vol().toFixed(1) + ' mL, not 100 mL. About ' + (100 - mix.vol()).toFixed(1) + ' mL has \u201cdisappeared\u201d.' : P.busy() ? 'Pouring\u2026 watch the level in the tall cylinder.' : 'Press Mix, or tap a beaker to pour it.');
          text('spWhy', done ? 'The particles of water and ethanol have different sizes. The smaller ones fit into the spaces between the bigger ones, so the total volume is less than 100 mL.' : 'If there were no spaces between particles, 50 mL + 50 mL would be exactly 100 mL.');
          setLive(v, done ? '50 + 50 = ' + mix.vol().toFixed(1) + ' mL' : '50 mL + 50 mL'); } };
        v.onTap = function (o) { var ves = o.userData.vessel; if (!ves || ves === mix || P.busy() || ves.sum() < 1) return; SP.auto = false; toggle($('#spAuto'), false, 'Auto demo'); started = true; SP.go = 1; P.pour(ves, mix, ves.sum(), 14); };
        return S;
      }
      v.onTap = null;
      v.size(4.0); v.elev(0.12); v.group.position.y = 0.4; var R = 1.0, HH = 3.6, cx = 0; cylinderGlass(v, cx, HH, R, ''); 
      var rr = rnd(909), big = [], small = [], all = [], i, j;
      function dropAll(list, rad) { list.forEach(function (s) { var best = -2.4 + 0.07 + s.r, x = s.x, z = s.z; for (var it = 0; it < 60; it++) { var top = -2.4 + 0.07 + s.r, sup = null; for (j = 0; j < all.length; j++) { var o = all[j], dx = x - o.x, dz = z - o.z, d2 = dx * dx + dz * dz, rs = s.r + o.r; if (d2 < rs * rs) { var yy = o.y + Math.sqrt(rs * rs - d2); if (yy > top) { top = yy; sup = o; } } } var moved = false; if (sup) { var dx2 = x - sup.x, dz2 = z - sup.z, dl = Math.hypot(dx2, dz2); if (dl < 1e-4) { dx2 = rr() - 0.5; dz2 = rr() - 0.5; dl = Math.hypot(dx2, dz2); } var nx = x + dx2 / dl * 0.03, nz = z + dz2 / dl * 0.03; if (Math.hypot(nx, nz) < R - 0.04 - s.r) { x = nx; z = nz; moved = true; } } best = top; if (!moved) break; } s.x = x; s.z = z; s.y = best; all.push(s); }); }
      for (i = 0; i < 160; i++) { var a = rr() * 6.28, d = Math.sqrt(rr()) * (R - 0.04 - 0.2); big.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: 0.2, y: 0, t: i * 0.05, big: true }); }
      for (i = 0; i < 800; i++) { var a2 = rr() * 6.28, d2 = Math.sqrt(rr()) * (R - 0.04 - 0.075); small.push({ x: Math.cos(a2) * d2, z: Math.sin(a2) * d2, r: 0.075, y: 0, t: 9 + i * 0.012, big: false }); }
      dropAll(big); var topBig = 0; big.forEach(function (s) { }); var lvl = function (L) { var ys = L.map(function (s) { return s.y + s.r; }).sort(function (a, b) { return a - b; }); return ys[Math.floor(ys.length * 0.9)] + 2.4; }; var h1 = lvl(big); dropAll(small); var h2 = lvl(all);
      var bm = new T.MeshPhysicalMaterial({ color: 0xd23a3a, roughness: 0.2, clearcoat: 0.6, envMapIntensity: 0.8 }), sm = new T.MeshPhysicalMaterial({ color: 0x2f7fe0, roughness: 0.2, clearcoat: 0.6, envMapIntensity: 0.8 });
      var BG = PSet(v, ASPH, big.length, bm), SG = PSet(v, lowS, small.length, sm); BG.m.castShadow = true; BG.done(); SG.done(); var far = V(0, -60, 0), tmp = V(0, 0, 0);
      var l1 = wplate('Big balls: stop at ' + h1.toFixed(1) + ' units', 4.4, '#ff9a9a'), l2 = wplate('Add tiny balls: only rises to ' + h2.toFixed(1) + ' units', 5.4, '#9fd0ff'); l1.position.set(2.3, -2.4 + h1 - 0.25, 0.4); l2.position.set(2.3, -2.4 + h2 + 0.3, 0.4); v.group.add(l1); v.group.add(l2); l1.scale.multiplyScalar(1.1); l2.scale.multiplyScalar(1.1); l1.visible = l2.visible = false;
      var lineA = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xff9a9a })), lineB = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0x9fd0ff })); [lineA, lineB].forEach(function (m, k) { bondTo(m, V(-R - 0.1, -2.4 + (k ? h2 : h1), 0), V(R + 0.5, -2.4 + (k ? h2 : h1), 0), 0.012); m.visible = false; v.group.add(m); });
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Big balls and tiny balls</div><div style="max-width:250px;font-size:12px">A model of particles of different sizes. Do the tiny balls take up extra space?</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var clock0 = 0;
      return { upd: function (dt) { clock0 = SP.go ? clock0 + dt : 0; var c = clock0; big.forEach(function (s, k) { var t0 = s.t, f = c - t0; if (!SP.go || f < 0) { BG.set(k, far, 0.0001); return; } var drop = Math.min(1, f / 0.6), y = s.y + (1 - drop * drop) * 3.5; tmp.set(s.x, y, s.z); BG.set(k, tmp, s.r); }); BG.done();
        small.forEach(function (s, k) { var f = c - s.t; if (!SP.go || f < 0) { SG.set(k, far, 0.0001); return; } var drop = Math.min(1, f / 0.45), y = s.y + (1 - drop * drop) * 3.5; tmp.set(s.x, y, s.z); SG.set(k, tmp, s.r); }); SG.done();
        var bigDone = SP.go && c > 8.6, allDone = SP.go && c > 19.5; lineA.visible = l1.visible = bigDone; lineB.visible = l2.visible = allDone;
        text('spL', 'Big balls: 160 balls'); text('spR', 'Tiny balls: ' + Math.max(0, Math.min(800, Math.floor((c - 9) / 0.012))) + ' balls added'); text('spRes', allDone ? 'The pile rose by only ' + ((h2 - h1) * 100 / h1).toFixed(0) + ' % after adding 800 tiny balls.' : bigDone ? 'Now the tiny balls pour in...' : SP.go ? 'The big balls fall and settle.' : 'Press Mix to drop the big balls, then the tiny balls.');
        text('spWhy', allDone ? 'The tiny balls slipped into the spaces between the big balls, so the total volume hardly grew. In the same way, particles of one liquid fit into spaces between particles of another.' : 'Look at the gaps between the big balls. Small particles can fit into gaps like these.'); setLive(v, SP.go ? 'Mixing in progress' : 'Ready'); } };
    }
    function loadSp() { SP.S = buildSp(); }
    $$('[data-sp]').forEach(function (b) { b.onclick = function () { SP.m = +b.dataset.sp; SP.go = 0; SP.auto = false; toggle($('#spAuto'), false, 'Auto demo'); pressed('sp', b.dataset.sp); SP.S = buildSp(); }; });
    $('#spMix').onclick = function () { SP.go = 1; SP.auto = false; toggle($('#spAuto'), false, 'Auto demo'); };
    $('#spRe').onclick = function () { SP.go = 0; SP.S = buildSp(); };
    $('#spAuto').onclick = function () { SP.auto = !SP.auto; toggle(this, SP.auto, 'Auto demo'); SP.t = 0; };
    var spClock = 0;
    SPV.tick = function (dt) { if (!SP.S) return; spClock += dt; if (SP.auto) { SP.t += dt; if (SP.t > 1.2 && !SP.go) SP.go = 1; if (SP.t > (SP.m === 0 ? 24 : 30)) { SP.t = 0; SP.go = 0; SP.m = 1 - SP.m; pressed('sp', String(SP.m)); SP.S = buildSp(); } } SP.S.upd(Math.min(dt, 0.05), spClock); SPV.group.rotation.set(0, 0, 0); SPV.prog(0); SPV.cap('There are spaces between the particles of matter. Particles of one substance can fit into the spaces of another.'); };
    SPV.setIntro('Press Mix · watch the volume · switch to the particle model');
    SPV.lazy = loadSp;

    /* ═══ 4. PARTICLES MOVE: diffusion at two temperatures ═══ */
    var MOV = views.mo, MO = { med: 0, tc: 10, th: 80, S: null, auto: true, t: 0 };
    function etaW(T0) { var tt = [5, 25, 50, 70, 90], ee = [1.52, 0.89, 0.547, 0.404, 0.315]; if (T0 <= 5) return 1.52; for (var i = 1; i < 5; i++) if (T0 <= tt[i]) { var u = (T0 - tt[i - 1]) / (tt[i] - tt[i - 1]); return ee[i - 1] * (1 - u) + ee[i] * u; } return 0.315; }
    function Drel(T0) { return MO.med === 0 ? ((T0 + 273.15) / 298.15) * (0.89 / etaW(T0)) : Math.pow((T0 + 273.15) / 298.15, 1.75); }
    function buildMo() {
      var v = MOV, i, rr = rnd(2468); lay(v, -2.7); v.group.position.y = 0; v.elev(0.2); v.size(4.9);
      var W = 3.5, Hh = 2.2, Dd = 2.0, tanks = [];
      var gl = new T.MeshPhysicalMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.12, roughness: 0.04, clearcoat: 1, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.3 });
      var NP = 700, dye = MO.med === 0 ? 0xb04ad8 : 0xff7ab8;
      [-2.05, 2.05].forEach(function (cx, ti) {
        var box = new T.Mesh(new T.BoxGeometry(W, Hh, Dd), gl); box.position.set(cx, -2.55 + Hh / 2 + 0.06, 0); v.group.add(box);
        if (MO.med === 0) { var wt = new T.Mesh(new T.BoxGeometry(W - 0.06, Hh - 0.2, Dd - 0.06), new T.MeshPhysicalMaterial({ color: 0x4a9aff, transparent: true, opacity: 0.2, roughness: 0.05, clearcoat: 1, depthWrite: false })); wt.position.copy(box.position); wt.position.y -= 0.1; v.group.add(wt); }
        var base = new T.Mesh(new T.BoxGeometry(W + 0.2, 0.1, Dd + 0.2), new T.MeshPhysicalMaterial({ color: 0x4a5266, metalness: 0.7, roughness: 0.35 })); base.position.set(cx, -2.55, 0); v.group.add(base);
        var P = PSet(v, lowS, NP, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false })); P.m.castShadow = false; var pos = [], org = V(cx - W / 2 + 0.35, -2.55 + Hh - 0.25, 0);
        for (i = 0; i < NP; i++) { pos.push(org.clone().add(V((rr() - 0.5) * 0.12, (rr() - 0.5) * 0.12, (rr() - 0.5) * 0.12))); P.col(i, dye); }
        var cr = new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.16), new T.MeshPhysicalMaterial({ color: dye, roughness: 0.2, clearcoat: 1, emissive: dye, emissiveIntensity: 0.4 })); cr.position.copy(org); v.group.add(cr);
        var lab = wplate(ti ? 'Hot' : 'Cold', 2.0, ti ? '#ff9a7a' : '#8fc0ff'); lab.position.set(cx, -2.85, 0.9); lab.scale.multiplyScalar(1.7); v.group.add(lab);
        tanks.push({ cx: cx, P: P, pos: pos, org: org, cr: cr, lab: lab, t: 0 }); });
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + (MO.med === 0 ? 'A dye crystal in water' : 'Perfume in air') + '</div><div style="max-width:250px;font-size:12px">' + (MO.med === 0 ? 'Dye particles spread through the water by themselves. Time is sped up.' : 'Perfume particles spread through the air by themselves. Time is sped up.') + '</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var clk = 0, K = MO.med === 0 ? 0.0200 : 0.30;
      function reset() { clk = 0; tanks.forEach(function (tk) { tk.pos.forEach(function (p) { p.copy(tk.org).add(V((rr() - 0.5) * 0.12, (rr() - 0.5) * 0.12, (rr() - 0.5) * 0.12)); }); }); }
      function gauss() { return (rr() + rr() + rr() + rr() - 2) * 1.73; }
      return { reset: reset, upd: function (dt, clock) { clk += dt; var res = [];
        tanks.forEach(function (tk, ti) { var Tc = ti ? MO.th : MO.tc, D = Drel(Tc) * K, sg = Math.sqrt(2 * D * Math.min(dt, 0.05)), y0 = -2.55 + 0.06, lx = tk.cx - W / 2 + 0.05, hx = tk.cx + W / 2 - 0.05, ly = y0 + 0.05, hy = y0 + Hh - 0.05, lz = -Dd / 2 + 0.05, hz = Dd / 2 - 0.05, dsum = 0;
          for (var i = 0; i < NP; i++) { var p = tk.pos[i]; p.x += gauss() * sg; p.y += gauss() * sg; p.z += gauss() * sg; if (p.x < lx) p.x = 2 * lx - p.x; if (p.x > hx) p.x = 2 * hx - p.x; if (p.y < ly) p.y = 2 * ly - p.y; if (p.y > hy) p.y = 2 * hy - p.y; if (p.z < lz) p.z = 2 * lz - p.z; if (p.z > hz) p.z = 2 * hz - p.z; tk.P.set(i, p, 0.07); dsum += p.distanceTo(tk.org); }
          tk.P.done(); res.push(dsum / NP); tk.cr.visible = clk < 4; tk.lab.visible = true; });
        text('moRc', 'Cold (' + MO.tc + ' \u00b0C): the dye has spread ' + (res[0] * 100 / 3.5).toFixed(0) + ' % of the way'); text('moRh', 'Hot (' + MO.th + ' \u00b0C): the dye has spread ' + (res[1] * 100 / 3.5).toFixed(0) + ' % of the way'); text('moRatio', 'The particles in the hot tank move about ' + Math.sqrt(Drel(MO.th) / Drel(MO.tc)).toFixed(1) + ' times faster, so the dye spreads about ' + (Drel(MO.th) / Drel(MO.tc)).toFixed(1) + ' times faster.');
        text('moWhy', MO.med === 0 ? 'Water particles keep moving and bump into the dye particles from all sides. The dye is pushed in all directions, and it spreads out. This is called diffusion. Heat makes the particles move faster.' : 'Air particles keep moving and bump into the perfume particles. The perfume spreads out through the air. Particles in a gas move faster and have more space, so gases diffuse much faster than liquids.');
        setLive(v, (MO.med === 0 ? 'Water' : 'Air') + ' \u00b7 cold ' + MO.tc + '\u00b0C \u00b7 hot ' + MO.th + '\u00b0C'); if (clk > (MO.med === 0 ? 40 : 28) && MO.auto) reset(); } };
    }
    function loadMo() { MO.S = buildMo(); }
    $$('[data-mo]').forEach(function (b) { b.onclick = function () { MO.med = +b.dataset.mo; pressed('mo', b.dataset.mo); MO.S = buildMo(); }; });
    $('#moC').oninput = function () { MO.tc = +this.value; text('moCOut', MO.tc + ' \u00b0C'); fillRange(this); if (MO.S) MO.S.reset(); }; $('#moH').oninput = function () { MO.th = +this.value; text('moHOut', MO.th + ' \u00b0C'); fillRange(this); if (MO.S) MO.S.reset(); }; fillRange($('#moC')); fillRange($('#moH'));
    $('#moRe').onclick = function () { if (MO.S) MO.S.reset(); };
    $('#moAuto').onclick = function () { MO.auto = !MO.auto; toggle(this, MO.auto, 'Auto repeat'); };
    var moClock = 0;
    MOV.tick = function (dt) { if (!MO.S) return; moClock += dt; MO.S.upd(Math.min(dt, 0.05), moClock); MOV.group.rotation.set(0, 0, 0); MOV.prog(0); MOV.cap('Particles are always moving. The dye spreads by itself, and faster when it is hot.'); };
    MOV.setIntro('Compare cold and hot · switch between water and air');
    MOV.lazy = loadMo;
    /* ═══ 5. SOLID, LIQUID, GAS: real molecular dynamics (Lennard-Jones) ═══ */
    var STV = views.st, ST = { rho: 1.05, T: 0.3, tr: 0.3, trho: 1.05, S: null, auto: true, t: 0, state: 0 };
    var STS = [{ rho: 1.05, T: 0.3 }, { rho: 0.8, T: 1.0 }, { rho: 0.08, T: 1.8 }], GST = 0.35;
    function buildSt() {
      var v = STV, N = 108, i, j, rr = rnd(31337); lay(v, -2.75); v.group.position.y = 0; v.elev(0.35); v.size(3.9);
      var L = 7, x = [], vel = [], f = [];
      var site = [], sa = 1.12, ox = (L - 5 * sa) / 2;
      for (var ix = 0; ix < 6; ix++) for (var iy = 0; iy < 3; iy++) for (var iz = 0; iz < 6; iz++) { var st0 = [ox + ix * sa, 0.55 + iy * sa, ox + iz * sa]; site.push(st0); x.push(st0.slice()); }
      for (i = 0; i < N; i++) { vel.push([(rr() - 0.5) * 0.8, (rr() - 0.5) * 0.8, (rr() - 0.5) * 0.8]); f.push([0, 0, 0]); }
      var P = PSet(v, ASPH, N, new T.MeshPhysicalMaterial({ color: 0xb0b0b0, roughness: 0.2, clearcoat: 0.6, envMapIntensity: 0.9 })); P.m.castShadow = true;
      var D = 3.8, cy0 = -0.35, box = new T.Mesh(new T.BoxGeometry(D, D, D), new T.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.08, roughness: 0.04, clearcoat: 1, depthWrite: false, side: T.DoubleSide })); box.position.y = cy0; v.group.add(box);
      var edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(D, D, D)), new T.LineBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.5 })); edges.position.y = cy0; v.group.add(edges);
      var fl = new T.Mesh(new T.BoxGeometry(D + 0.5, 0.12, D + 0.5), new T.MeshPhysicalMaterial({ color: 0x4a5266, metalness: 0.7, roughness: 0.35 })); fl.position.y = cy0 - D / 2 - 0.06; v.group.add(fl);
      var ll = wplate('Each ball is one particle', 3.6, '#ffd166'); ll.position.set(0, cy0 - D / 2 - 0.55, 1.6); ll.scale.multiplyScalar(1.15); v.group.add(ll);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Particles in a box</div><div><i style="background:#4a9aff"></i>Slow particle</div><div><i style="background:#ff5a5a"></i>Fast particle</div><div style="font-size:11px">White lines: attraction between close particles</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Real forces: Lennard-Jones model</div>';
      var bg = new T.BufferGeometry(), bpos = new Float32Array(N * 14 * 6); bg.setAttribute('position', new T.BufferAttribute(bpos, 3)); bg.setDrawRange(0, 0);
      var bonds = new T.LineSegments(bg, new T.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.85 })); bonds.frustumCulled = false; v.group.add(bonds);
      var stLab = new LiveLab(v, 0.5, cy0 + D / 2 + 0.45, 0.3, 3.4, '#ffd166');
      var gsc = 1, Lc = L, tmp = V(0, 0, 0), dt0 = 0.0035, rc2 = 6.25;
      function force() { for (var k = 0; k < N; k++) { var wsp = clamp((0.8 - ST.tr) / 0.3, 0, 1) * 25; f[k][0] = wsp * (site[k][0] - x[k][0]); f[k][1] = -GST * gsc + wsp * (site[k][1] - x[k][1]); f[k][2] = wsp * (site[k][2] - x[k][2]); } for (var p = 0; p < N - 1; p++) for (var q = p + 1; q < N; q++) { var dx = x[p][0] - x[q][0], dy = x[p][1] - x[q][1], dz = x[p][2] - x[q][2], r2 = dx * dx + dy * dy + dz * dz; if (r2 < rc2) { r2 = Math.max(r2, 0.64); var ir2 = 1 / r2, ir6 = ir2 * ir2 * ir2, ff = 24 * ir2 * ir6 * (2 * ir6 - 1); f[p][0] += ff * dx; f[p][1] += ff * dy; f[p][2] += ff * dz; f[q][0] -= ff * dx; f[q][1] -= ff * dy; f[q][2] -= ff * dz; } } }
      force();
      function setL(nl) { var s = nl / Lc; if (Math.abs(s - 1) < 1e-9) return; for (var k = 0; k < N; k++) { x[k][0] *= s; x[k][1] *= s; x[k][2] *= s; } Lc = nl; }
      var cols = [0x2f63ff, 0x2a8cff, 0x35c0e0, 0xe0c040, 0xf0782a, 0xe03a2a];
      return { upd: function (dt, clock) {
        
        var steps = 10, k, s2, KE = 0; gsc += ((ST.tr > 1.4 ? 0.04 : 1) - gsc) * Math.min(1, dt * 1.5);
        for (s2 = 0; s2 < steps; s2++) { for (k = 0; k < N; k++) { vel[k][0] += 0.5 * dt0 * f[k][0]; vel[k][1] += 0.5 * dt0 * f[k][1]; vel[k][2] += 0.5 * dt0 * f[k][2]; x[k][0] += dt0 * vel[k][0]; x[k][1] += dt0 * vel[k][1]; x[k][2] += dt0 * vel[k][2]; for (var d = 0; d < 3; d++) { if (x[k][d] < 0.0) { x[k][d] = -x[k][d]; vel[k][d] = -vel[k][d]; } else if (x[k][d] > Lc) { x[k][d] = 2 * Lc - x[k][d]; vel[k][d] = -vel[k][d]; } } }
          force(); KE = 0; for (k = 0; k < N; k++) { vel[k][0] += 0.5 * dt0 * f[k][0]; vel[k][1] += 0.5 * dt0 * f[k][1]; vel[k][2] += 0.5 * dt0 * f[k][2]; KE += 0.5 * (vel[k][0] * vel[k][0] + vel[k][1] * vel[k][1] + vel[k][2] * vel[k][2]); }
          var Tn = 2 * KE / (3 * N), lam = Math.sqrt(1 + 0.04 * (ST.tr / Math.max(Tn, 1e-4) - 1)); for (k = 0; k < N; k++) { vel[k][0] *= lam; vel[k][1] *= lam; vel[k][2] *= lam; } }
        var sc = D / (Lc + 1), rad = 0.5 * sc * 0.6, Tcur = 2 * KE / (3 * N), disp = 0;
        for (k = 0; k < N; k++) { tmp.set((x[k][0] - Lc / 2) * sc, (x[k][1] - Lc / 2) * sc + cy0, (x[k][2] - Lc / 2) * sc); P.set(k, tmp, rad); var sp = Math.sqrt(vel[k][0] * vel[k][0] + vel[k][1] * vel[k][1] + vel[k][2] * vel[k][2]), ci = clamp(Math.floor(sp / (Math.sqrt(Math.max(Tcur, 0.05)) * 4.4) * 6), 0, 5); P.col(k, ST.tr < 0.5 ? 0x3d8bff : cols[ci]); } P.done(); var nb = 0, p1, q1; for (p1 = 0; p1 < N - 1; p1++) { var cnt = 0; for (q1 = p1 + 1; q1 < N && cnt < 12; q1++) { var ddx = x[p1][0] - x[q1][0], ddy = x[p1][1] - x[q1][1], ddz = x[p1][2] - x[q1][2]; if (ddx * ddx + ddy * ddy + ddz * ddz < 1.44) { cnt++; var o6 = nb * 6; bpos[o6] = (x[p1][0] - Lc / 2) * sc; bpos[o6 + 1] = (x[p1][1] - Lc / 2) * sc + cy0; bpos[o6 + 2] = (x[p1][2] - Lc / 2) * sc; bpos[o6 + 3] = (x[q1][0] - Lc / 2) * sc; bpos[o6 + 4] = (x[q1][1] - Lc / 2) * sc + cy0; bpos[o6 + 5] = (x[q1][2] - Lc / 2) * sc; nb++; if (nb >= N * 14) break; } } if (nb >= N * 14) break; } bg.attributes.position.needsUpdate = true; bg.setDrawRange(0, nb * 2);
        var st = Tcur < 0.62 ? 0 : Tcur < 1.4 ? 1 : 2, ys = []; for (k = 0; k < N; k++) ys.push(x[k][1]); ys.sort(function (p, q) { return p - q; }); var topH = ys[Math.floor(N * 0.9)] / Lc * 100;
        text('stSt', ['Solid: particles in fixed positions', 'Liquid: particles close together but sliding past each other', 'Gas: particles far apart and moving freely'][st]); text('stMove', ['The particles only vibrate about their places.', 'The particles move around and slide over each other.', 'The particles move fast in all directions, far apart.'][st]); text('stGap', ['Almost no space between the particles.', 'Very little space between the particles.', 'A large space between the particles: a gas can be squeezed.'][st]); text('stT', 'Temperature (relative): ' + (Tcur / 0.3).toFixed(1) + '  \u00b7  space taken by the particles: ' + '90 % of the particles are below ' + topH.toFixed(0) + ' % of the box height');
        stLab.set(['SOLID: fixed positions, strong links', 'LIQUID: close, links keep breaking', 'GAS: far apart, no links'][st]); ST.state = st; setLive(v, ['Solid', 'Liquid', 'Gas'][st]); } };
    }
    function loadSt() { ST.S = buildSt(); }
    function stSet(k) { ST.trho = STS[k].rho; ST.tr = STS[k].T; ST.auto = false; toggle($('#stAuto'), false, 'Auto heating'); pressed('st', String(k)); }
    $$('[data-st]').forEach(function (b) { b.onclick = function () { stSet(+b.dataset.st); var s = $('#stT'); s.value = Math.round(ST.tr * 100); fillRange(s); text('stTOut', (ST.tr / 0.3).toFixed(1)); }; });
    $('#stT').oninput = function () { ST.tr = +this.value / 100; ST.auto = false; toggle($('#stAuto'), false, 'Auto heating'); text('stTOut', (ST.tr / 0.3).toFixed(1)); fillRange(this); }; fillRange($('#stT'));
    $('#stAuto').onclick = function () { ST.auto = !ST.auto; toggle(this, ST.auto, 'Auto heating'); ST.t = 0; };
    var stClock = 0, STA = [[0, 0.3, 1.05], [5, 0.55, 1.05], [10, 1.0, 0.8], [18, 1.3, 0.8], [24, 1.8, 0.08], [34, 1.8, 0.08], [38, 0.7, 0.8], [46, 0.3, 1.05]];
    STV.tick = function (dt) { if (!ST.S) return; stClock += dt; if (ST.auto) { ST.t += dt; var tt = ST.t % 52, cur = STA[0]; for (var i = 0; i < STA.length; i++) if (tt >= STA[i][0]) cur = STA[i]; ST.tr = cur[1]; ST.trho = cur[2]; var s = $('#stT'); s.value = Math.round(ST.tr * 100); fillRange(s); text('stTOut', (ST.tr / 0.3).toFixed(1)); }
      if (ST.tr <= 0.35 && ST.state !== 0 && !ST.fz) { ST.fz = true; ST.S = buildSt(); } if (ST.tr > 0.4) ST.fz = false; ST.S.upd(Math.min(dt, 0.05), stClock); STV.group.rotation.y = 0; STV.prog(0); STV.cap(['In a solid the particles stay in place and vibrate.', 'In a liquid the particles slide past each other.', 'In a gas the particles are far apart and move freely.'][ST.state]); };
    STV.setIntro('Heat or cool the box · choose a state · drag to rotate');
    STV.lazy = loadSt;
    /* ═══ shared quiz helper for the lens tabs ═══ */
    function LensQuiz(o) {
      var Q = { i: 0, ans: false, wrong: false, done: 0, first: 0, auto: true, since: 0, hold: 0, shake: 0, clock: 0 };
      Q.cur = function () { return o.list[(Q.i * o.stride) % o.list.length]; };
      Q.read = function () { var s = Q.cur(); o.reads(s, Q); text(o.id + 'Score', Q.done ? Q.first + ' of ' + Q.done + ' right on the first try' : 'No sample finished yet'); text(o.id + 'Why', Q.ans ? s.why : 'Shown after you answer'); };
      Q.build = function () { Q.ans = false; Q.wrong = false; Q.since = 0; Q.hold = 0; o.build(Q.cur(), Q); $$('[data-' + o.attr + ']').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); text(o.id + 'Res', o.prompt); Q.read(); };
      Q.reveal = function (byUser) { if (Q.ans) return; Q.ans = true; Q.hold = 0; Q.done++; if (byUser && !Q.wrong) Q.first++; var s = Q.cur(), b = $$('[data-' + o.attr + ']')[s.a]; if (b) b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', byUser ? (Q.wrong ? 'Correct, after a retry: ' + o.names[s.a].toLowerCase() + '.' : 'Correct! The answer: ' + o.names[s.a].toLowerCase() + '.') : 'The answer: ' + o.names[s.a].toLowerCase() + '.'); Q.read(); o.after && o.after(s, Q); };
      Q.next = function () { Q.i++; Q.build(); };
      Q.man = function () { Q.auto = false; toggle($('#' + o.id + 'Auto'), false, 'Demo'); };
      $$('[data-' + o.attr + ']').forEach(function (b, k) { b.onclick = function () { Q.man(); if (Q.ans) return; if (k === Q.cur().a) Q.reveal(true); else { Q.wrong = true; Q.shake = 1; b.setAttribute('aria-pressed', 'true'); text(o.id + 'Res', 'That is not the right choice here. Think again and try another one.'); } }; });
      $('#' + o.id + 'Next').onclick = function () { Q.man(); if (!Q.ans) Q.done++; Q.next(); };
      $('#' + o.id + 'Show').onclick = function () { Q.man(); Q.reveal(false); };
      $('#' + o.id + 'Auto').onclick = function () { Q.auto = !Q.auto; toggle(this, Q.auto, 'Demo'); Q.since = 0; };
      Q.step = function (dt, v) {
        Q.clock += dt; Q.since += dt; Q.shake = Math.max(0, Q.shake - dt * 2.2); if (Q.ans) Q.hold += dt;
        if (Q.auto) { if (!Q.ans && Q.since > 7) Q.reveal(false); else if (Q.ans && Q.hold > 5) Q.next(); v.prog(Q.ans ? Q.hold / 5 : Q.since / 7); } else v.prog(0);
        v.group.position.set(Q.shake * 0.16 * Math.sin(Q.clock * 45), 0.1, 0);
      };
      return Q;
    }
    /* ═══ 6. WHAT ARE THEY MADE OF? ═══ */
    var NM5 = ['Atoms', 'Molecules', 'Ions'], CV = views.ch, CC = { S: null };
    var S5 = [
      { vig: 'cu', n: 'Copper metal is made of these.', a: 0, why: 'Copper is made of single copper atoms packed together.' },
      { vig: 'h2o', n: 'Water is made of these. Each one is H\u2082O.', a: 1, why: 'Each H\u2082O unit is a molecule: 2 hydrogen atoms joined to 1 oxygen atom.' },
      { vig: 'nacl', n: 'Table salt is made of these: Na\u207a and Cl\u207b.', a: 2, why: 'Salt is made of positive sodium ions and negative chloride ions.' },
      { vig: 'o2', n: 'Oxygen gas is made of these. Each one is O\u2082.', a: 1, why: 'Two oxygen atoms joined together make one O\u2082 molecule.' },
      { vig: 'au', n: 'Gold is made of these.', a: 0, why: 'A metal like gold is made of single atoms.' },
      { vig: 'nacl', n: 'These carry an electric charge.', a: 2, why: 'Ions are charged particles. Atoms and molecules are neutral.' },
      { vig: 'co2', n: 'Carbon dioxide (CO\u2082) is made of these.', a: 1, why: 'Each CO\u2082 molecule is one carbon atom joined to two oxygen atoms.' },
      { vig: 'ne', n: 'Neon gas is made of single particles that are not joined to any others.', a: 0, why: 'Neon is made of single neon atoms.' },
      { vig: 'mgo', n: 'Magnesium oxide is made of Mg\u00b2\u207a and O\u00b2\u207b.', a: 2, why: 'Charged particles are ions. A solid made of ions is an ionic solid.' },
      { vig: 'sugar', n: 'Sugar is made of these. Each one has many atoms joined together.', a: 1, why: 'Sugar is made of molecules, each with 12 carbon, 22 hydrogen and 11 oxygen atoms.' }];
    function vigQ(v, s) {
      var G = new T.Group(); v.group.add(G); var i, j, k, rr = rnd(5), cy = 0.4, kd = s.vig;
      var mk = function (c) { return new T.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 0.8 }); };
      function mol(parts, pos, rot) { var g = new T.Group(); parts.forEach(function (a) { var m = new T.Mesh(ASPH, mk(a[0])); m.scale.setScalar(a[1]); m.position.set(a[2], a[3], a[4]); g.add(m); }); g.position.copy(pos); g.rotation.set(rot[0], rot[1], rot[2]); G.add(g); }
      if (kd === 'cu' || kd === 'au') { var m = mk(kd === 'cu' ? 0xd9803a : 0xe8b830); for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { var a = new T.Mesh(ASPH, m); a.scale.setScalar(0.5); a.position.set((i - 1) * 0.95, (j - 1) * 0.95 + cy, (k - 1) * 0.95); G.add(a); } }
      if (kd === 'nacl' || kd === 'mgo') { var c1 = kd === 'nacl' ? 0xb07be8 : 0xd8d8e8, c2 = kd === 'nacl' ? 0x3bb273 : 0xe5484d, na = mk(c1), cl = mk(c2); for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { var q = (i + j + k) % 2 === 0, a2 = new T.Mesh(ASPH, q ? na : cl); a2.scale.setScalar(q ? 0.42 : 0.58); a2.position.set((i - 1) * 1.0, (j - 1) * 1.0 + cy, (k - 1) * 1.0); G.add(a2); var sg = symSprite(q ? (kd === 'mgo' ? '2+' : '+') : (kd === 'mgo' ? '2\u2212' : '\u2212'), 1); sg.scale.setScalar(0.55); sg.position.copy(a2.position); sg.position.z += q ? 0.45 : 0.6; G.add(sg); } }
      if (kd === 'ne') { var nm = mk(0xff7a8a); for (i = 0; i < 9; i++) { var a3 = new T.Mesh(ASPH, nm); a3.scale.setScalar(0.4); a3.position.set((rr() - 0.5) * 4, cy + (rr() - 0.5) * 2.4, (rr() - 0.5) * 3); G.add(a3); } }
      if (kd === 'h2o') for (i = 0; i < 6; i++) mol([[0xe5484d, 0.42, 0, 0.06, 0], [0xf2f2f2, 0.28, -0.42, -0.26, 0], [0xf2f2f2, 0.28, 0.42, -0.26, 0]], V((rr() - 0.5) * 3.2, cy + (rr() - 0.5) * 2, (rr() - 0.5) * 2), [rr() * 6, rr() * 6, rr() * 6]);
      if (kd === 'o2') for (i = 0; i < 6; i++) mol([[0xe5484d, 0.42, -0.28, 0, 0], [0xe5484d, 0.42, 0.28, 0, 0]], V((rr() - 0.5) * 3.6, cy + (rr() - 0.5) * 2.4, (rr() - 0.5) * 2.6), [rr() * 6, rr() * 6, rr() * 6]);
      if (kd === 'co2') for (i = 0; i < 5; i++) mol([[0x555d70, 0.36, 0, 0, 0], [0xe5484d, 0.42, -0.6, 0, 0], [0xe5484d, 0.42, 0.6, 0, 0]], V((rr() - 0.5) * 3.4, cy + (rr() - 0.5) * 2.2, (rr() - 0.5) * 2.4), [rr() * 6, rr() * 6, rr() * 6]);
      if (kd === 'sugar') { var parts = []; for (i = 0; i < 12; i++) parts.push([0x555d70, 0.3, (rr() - 0.5) * 1.8, (rr() - 0.5) * 1.4, (rr() - 0.5) * 1.2]); for (i = 0; i < 11; i++) parts.push([0xe5484d, 0.32, (rr() - 0.5) * 2.2, (rr() - 0.5) * 1.8, (rr() - 0.5) * 1.6]); for (i = 0; i < 14; i++) parts.push([0xf2f2f2, 0.2, (rr() - 0.5) * 2.4, (rr() - 0.5) * 2, (rr() - 0.5) * 1.8]); mol(parts, V(0, cy, 0), [0.3, 0.2, 0]); }
      return { upd: function (c) { G.rotation.y = c * 0.4; } };
    }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Read the clue, look at the picture and choose the kind of particle.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', 'The picture shows how the particles look'); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) { var v = CV; lay(v, -2.45); v.size(4.0); v.elev(0.26); CC.S = vigQ(v, s); v.key.innerHTML = '<div style="font-size:15px;color:#fff">Which particle?</div><div style="max-width:230px;font-size:12px">' + s.n + '</div>'; } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.cap(Q5.ans ? Q5.cur().why : 'Which kind of particle is it?'); };
    CV.setIntro('Drag to rotate · choose the particle');
    CV.lazy = function () { Q5.build(); };

    window.labOpen = function () { };
    open(active);
    var last = 0;
    requestAnimationFrame(function loop(ts) {
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      var av = views[active]; if (av.lazy) { var lz = av.lazy; av.lazy = null; lz(); } av.frame(dt);
      requestAnimationFrame(loop);
    });
  }
})();
