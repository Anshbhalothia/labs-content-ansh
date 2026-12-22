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

  var views = {}, active = 'bb';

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
    views.bb = new View('bb'); views.ms = new View('ms'); views.ev = new View('ev'); views.lm = new View('lm'); views.ch = new View('ch');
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
    /* ═══ 1. HIDDEN OBJECT: poke it to build a model ═══ */
    var BBV = views.bb, BB = { sel: 6, S: null, hid: 0, rev: false, auto: true, poked: [], acc: 0, last: '', msg: '', idle: 0, ord: [] };
    var NH = 13, HX = function (i) { return -4.2 + i * 0.7; }, BOT = -2.4, PINL = 2.6;
    var PROF = [
      ['hill', function (x) { return 0.3 + 1.7 * Math.exp(-x * x / 3.2); }],
      ['two humps', function (x) { return 0.3 + 1.5 * Math.exp(-(x + 2) * (x + 2) / 1.1) + 1.1 * Math.exp(-(x - 2.2) * (x - 2.2) / 1.5); }],
      ['steps', function (x) { return x < -1.4 ? 0.5 : x < 1.0 ? 1.5 : 0.9; }],
      ['valley', function (x) { return 1.9 - 1.45 * Math.exp(-x * x / 3.0); }]];
    function buildBb() {
      var v = BBV, i, f = PROF[BB.hid][1]; lay(v, -2.75); v.group.position.y = 0; v.elev(0.3); v.size(5.9);
      var body = new T.MeshPhysicalMaterial({ color: 0x2b3446, metalness: 0.75, roughness: 0.38, clearcoat: 0.5 }), lidM = new T.MeshPhysicalMaterial({ color: 0x3a4660, metalness: 0.8, roughness: 0.3, clearcoat: 0.7 });
      var Wd = 9.4, Dp = 2.6, Hh = 2.4;
      var inside = new T.Mesh(new T.BoxGeometry(Wd, Hh, Dp), new T.MeshStandardMaterial({ color: 0x0a0e18, side: T.BackSide, roughness: 1 })); inside.position.set(0, BOT + Hh / 2, 0); v.group.add(inside);
      [-1, 1].forEach(function (sg) { var s = new T.Mesh(new T.BoxGeometry(0.14, Hh, Dp), body); s.position.set(sg * (Wd / 2 + 0.07), BOT + Hh / 2, 0); s.castShadow = true; v.group.add(s); });
      var back = new T.Mesh(new T.BoxGeometry(Wd + 0.28, Hh, 0.14), body); back.position.set(0, BOT + Hh / 2, -Dp / 2 - 0.07); back.castShadow = true; v.group.add(back);
      var floorP = new T.Mesh(new T.BoxGeometry(Wd + 0.28, 0.14, Dp + 0.28), body); floorP.position.set(0, BOT - 0.07, 0); v.group.add(floorP);
      var front = new T.Group(); var fm = new T.Mesh(new T.BoxGeometry(Wd + 0.28, Hh, 0.14), body); fm.position.set(0, Hh / 2, 0); fm.castShadow = true; front.add(fm); front.position.set(0, BOT, Dp / 2 + 0.07); v.group.add(front);
      var fl = wplate('Closed box: you cannot see inside', 5.4, '#ffd166'); fl.position.set(0, Hh / 2 - 0.1, 0.12); fl.scale.multiplyScalar(1.15); front.add(fl);
      var lid = new T.Group(), lm = new T.Mesh(new T.BoxGeometry(Wd + 0.28, 0.12, Dp + 0.28), lidM); lm.castShadow = true; lid.add(lm); lid.position.y = 0.06; v.group.add(lid);
      var holes = [], nums = [];
      for (i = 0; i < NH; i++) { var hr = new T.Mesh(new T.TorusGeometry(0.14, 0.035, 10, 28), new T.MeshStandardMaterial({ color: 0x0a0f1a, emissive: 0x000000 })); hr.rotation.x = Math.PI / 2; hr.position.set(HX(i), 0.13, 0); v.group.add(hr); holes.push(hr);
        var nsp = symSprite(String(i + 1), 1); nsp.scale.setScalar(0.5); nsp.position.set(HX(i), 0.13, 0.82); v.group.add(nsp); nums.push(nsp); }
      var obj = new T.Mesh((function () { var sh = new T.Shape(), n = 120; sh.moveTo(-4.7, BOT); for (var k = 0; k <= n; k++) { var x = -4.7 + 9.4 * k / n; sh.lineTo(x, BOT + f(Math.max(-4.2, Math.min(4.2, x)))); } sh.lineTo(4.7, BOT); sh.lineTo(-4.7, BOT); var g = new T.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -1.1); return g; })(), new T.MeshPhysicalMaterial({ color: 0xb88a2a, metalness: 0.35, roughness: 0.4, clearcoat: 0.3 }));
      obj.visible = false; v.group.add(obj);
      var pinM = new T.MeshPhysicalMaterial({ color: 0xd9dfec, metalness: 0.9, roughness: 0.2, clearcoat: 1 }), capM = new T.MeshStandardMaterial({ color: 0x38d6ff, emissive: 0x38d6ff, emissiveIntensity: 1.2 });
      var pins = [], pinHt = function (i) { return f(HX(i)); };
      for (i = 0; i < NH; i++) { var pg = new T.Group(), pm = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, PINL, 14), pinM); pm.position.y = PINL / 2; pm.castShadow = true; pg.add(pm); var cap = new T.Mesh(new T.SphereGeometry(0.16, 20, 16), capM); cap.position.y = PINL + 0.08; pg.add(cap); pg.position.set(HX(i), 3.2, 0); pg.visible = false; v.group.add(pg); pins.push({ g: pg, y: 3.2, ty: 3.2, on: false, cap: cap }); }
      var sel = new T.Mesh(new T.TorusGeometry(0.24, 0.04, 10, 36), new T.MeshBasicMaterial({ color: 0xffd166 })); sel.rotation.x = Math.PI / 2; v.group.add(sel);
      var arrow = new T.Group(), ac = new T.Mesh(new T.ConeGeometry(0.2, 0.4, 20), new T.MeshBasicMaterial({ color: 0xffd166 })); ac.rotation.x = Math.PI; arrow.add(ac); var as = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xffd166 })); as.position.y = 0.4; as.scale.set(0.06, 0.5, 0.06); arrow.add(as); v.group.add(arrow);
      var mline = new T.Group(); v.group.add(mline); var lineMt = new T.MeshBasicMaterial({ color: 0x38d6ff }), trueLine = new T.Group(); v.group.add(trueLine);
      var l1 = wplate('Pin height = object height', 4.2, '#9fe8ff'); l1.position.set(2.0, 3.6, 0.4); l1.scale.multiplyScalar(1.1); v.group.add(l1);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Hidden object</div><div style="max-width:250px;font-size:12px">A pin drops through a hole until it touches the object. The part of the pin above the lid shows how tall the object is under that hole.</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var cv = $('#bbCh'), cx = cv.getContext('2d'); cv.width = 560; cv.height = 220;
      function chart() { var W = 560, H = 220, l = 40, r = 10, t = 12, b = 26, X = function (x) { return l + (x + 4.2) / 8.4 * (W - l - r); }, Y = function (h) { return H - b - h / 2.3 * (H - t - b); }; cx.clearRect(0, 0, W, H); cx.strokeStyle = 'rgba(255,255,255,.15)'; cx.fillStyle = 'rgba(255,255,255,.6)'; cx.font = '600 12px system-ui'; cx.textAlign = 'right';
        for (var h = 0; h <= 2; h++) { cx.beginPath(); cx.moveTo(l, Y(h)); cx.lineTo(W - r, Y(h)); cx.stroke(); cx.fillText(h, l - 6, Y(h) + 4); } cx.textAlign = 'center'; for (var k = 0; k < NH; k += 2) cx.fillText(k + 1, X(HX(k)), H - 8); cx.fillText('Hole', W / 2, H - 22 + 12);
        if (BB.rev) { cx.fillStyle = 'rgba(226,180,74,.35)'; cx.beginPath(); cx.moveTo(X(-4.2), Y(0)); for (var x = -4.2; x <= 4.2; x += 0.1) cx.lineTo(X(x), Y(f(x))); cx.lineTo(X(4.2), Y(0)); cx.fill(); }
        var pk = BB.poked.slice().sort(function (a, b2) { return a - b2; }); if (pk.length) { cx.strokeStyle = '#38d6ff'; cx.lineWidth = 3; cx.beginPath(); pk.forEach(function (i, n) { n ? cx.lineTo(X(HX(i)), Y(pinHt(i))) : cx.moveTo(X(HX(i)), Y(pinHt(i))); }); cx.stroke(); cx.lineWidth = 1; cx.fillStyle = '#38d6ff'; pk.forEach(function (i) { cx.beginPath(); cx.arc(X(HX(i)), Y(pinHt(i)), 5, 0, 7); cx.fill(); }); } }
      function model(x) { var pk = BB.poked.slice().sort(function (a, b2) { return a - b2; }); if (!pk.length) return 0; if (x <= HX(pk[0])) return pinHt(pk[0]); for (var n = 0; n < pk.length - 1; n++) { var a = HX(pk[n]), b2 = HX(pk[n + 1]); if (x <= b2) { var u = (x - a) / (b2 - a); return pinHt(pk[n]) * (1 - u) + pinHt(pk[n + 1]) * u; } } return pinHt(pk[pk.length - 1]); }
      function recompute() { var s = 0, c = 0; for (var x = -4.2; x <= 4.2; x += 0.05) { s += Math.abs(model(x) - f(x)); c++; } BB.acc = BB.poked.length ? Math.max(0, Math.round(100 - s / c / 0.9 * 100)) : 0;
        while (mline.children.length) mline.remove(mline.children[0]); var pk = BB.poked.slice().sort(function (a, b2) { return a - b2; }); for (var n = 0; n < pk.length - 1; n++) { var m = new T.Mesh(cylG, lineMt); bondTo(m, V(HX(pk[n]), BOT + pinHt(pk[n]) + PINL + 0.08, 0), V(HX(pk[n + 1]), BOT + pinHt(pk[n + 1]) + PINL + 0.08, 0), 0.05); mline.add(m); } }
      function poke(i) { if (BB.poked.indexOf(i) >= 0) return; BB.poked.push(i); var p = pins[i]; p.on = true; p.g.visible = true; p.y = 3.6; p.ty = BOT + pinHt(i) + 0.0 - 0.0 - 0.0; p.ty = BOT + pinHt(i) + 0.0; p.ty = p.ty; BB.last = 'Pin ' + (i + 1) + ': the object under this hole is ' + pinHt(i).toFixed(1) + ' units tall.'; BB.msg = ''; recompute(); }
      function clear() { BB.poked = []; pins.forEach(function (p) { p.on = false; p.g.visible = false; }); recompute(); BB.last = ''; BB.msg = ''; BB.rev = false; }
      var tt = 0, open = 0;
      return { poke: poke, clear: clear, f: f, pins: pins, recompute: recompute, upd: function (dt, clock) { tt += dt;
        pins.forEach(function (p, i) { if (!p.on) return; p.y += (p.ty - p.y) * Math.min(1, dt * 7); p.g.position.y = p.y; p.cap.material.emissiveIntensity = 0.9 + 0.4 * Math.sin(clock * 5 + i); });
        sel.position.set(HX(BB.sel), 0.15, 0); arrow.position.set(HX(BB.sel), 0.75 + 0.1 * Math.sin(clock * 5), 0); arrow.visible = BB.poked.indexOf(BB.sel) < 0; sel.visible = arrow.visible;
        holes.forEach(function (h, i) { h.material.emissive.setHex(BB.poked.indexOf(i) >= 0 ? 0x1c6a80 : 0x000000); });
        open += ((BB.rev ? 1 : 0) - open) * Math.min(1, dt * 3); front.rotation.x = open * Math.PI * 0.5; obj.visible = open > 0.02; lid.position.y = 0.06 + open * 0.0; l1.visible = !BB.rev; fl.visible = !BB.rev;
        if (BB.rev && !trueLine.children.length) { var pts = []; for (var x = -4.2; x <= 4.2; x += 0.15) pts.push(V(x, BOT + f(x) + 0.02, 1.15)); for (var q = 0; q < pts.length - 1; q++) { var m2 = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xffffff })); bondTo(m2, pts[q], pts[q + 1], 0.025); trueLine.add(m2); } }
        trueLine.visible = BB.rev; mline.visible = true;
        chart();
        text('bbSel', 'Selected hole: ' + (BB.sel + 1)); text('bbN', BB.poked.length + ' of ' + NH + ' holes poked'); text('bbLast', BB.last || 'No pins dropped yet.'); text('bbAcc', BB.poked.length ? 'Your model matches the real object about ' + BB.acc + ' %' : 'Poke some holes to build a model.');
        text('bbRes', BB.msg || (BB.poked.length < 3 ? 'Poke at least 3 holes, then join the pin tops.' : BB.poked.length < NH ? 'The blue line is your model. Poke more holes to improve it.' : 'All holes poked. The model is as good as this evidence can make it.'));
        if (BB.auto && !BB.rev) { BB.idle += dt; if (BB.idle > 1.0) { BB.idle = 0; var order = [6, 0, 12, 3, 9, 1, 11, 4, 8, 2, 10, 5, 7]; var nx = order.find(function (k) { return BB.poked.indexOf(k) < 0; }); if (nx !== undefined) { BB.sel = nx; $('#bbH').value = nx + 1; fillRange($('#bbH')); text('bbHOut', nx + 1); poke(nx); } else { BB.idle = -3; BB.rev = true; BB.msg = 'The box is open. The white line shows the real shape. Your blue model is close, but it is still a model.'; } } }
        else if (!BB.auto) BB.idle = 0;
        setLive(v, BB.poked.length + ' pins  \u00b7  model ' + (BB.poked.length ? BB.acc + ' %' : '\u2014')); } };
    }
    function loadBb() { BB.S = buildBb(); BB.S.recompute(); }
    function bbStop() { BB.auto = false; toggle($('#bbAuto'), false, 'Auto demo'); }
    $('#bbH').oninput = function () { BB.sel = +this.value - 1; text('bbHOut', this.value); fillRange(this); bbStop(); }; fillRange($('#bbH'));
    $('#bbPoke').onclick = function () { bbStop(); if (BB.S && !BB.rev) BB.S.poke(BB.sel); };
    $('#bbNext').onclick = function () { bbStop(); if (!BB.S || BB.rev) return; var k = BB.sel; for (var n = 0; n < NH; n++) { k = (k + 1) % NH; if (BB.poked.indexOf(k) < 0) break; } BB.sel = k; $('#bbH').value = k + 1; fillRange($('#bbH')); text('bbHOut', k + 1); BB.S.poke(k); };
    $('#bbAll').onclick = function () { bbStop(); if (!BB.S || BB.rev) return; for (var k = 0; k < NH; k++) BB.S.poke(k); };
    $('#bbFew').onclick = function () { bbStop(); if (!BB.S) return; BB.S.clear(); [1, 6, 11].forEach(function (k) { BB.S.poke(k); }); };
    $('#bbClr').onclick = function () { bbStop(); if (BB.S) BB.S.clear(); };
    $('#bbOpen').onclick = function () { bbStop(); if (!BB.S) return; BB.rev = !BB.rev; BB.msg = BB.rev ? (BB.poked.length ? 'The white line shows the real shape. Your model matches about ' + BB.acc + ' %. ' + (BB.acc > 90 ? 'A very good model.' : BB.acc > 75 ? 'A fair model. More evidence would improve it.' : 'A rough model. Poke more holes to improve it.') : 'You opened the box without any evidence. Poke some holes first.') : ''; };
    $('#bbNew').onclick = function () { BB.hid = (BB.hid + 1) % PROF.length; BB.poked = []; BB.rev = false; BB.msg = ''; BB.last = ''; BB.S = buildBb(); BB.S.recompute(); };
    $('#bbAuto').onclick = function () { BB.auto = !BB.auto; toggle(this, BB.auto, 'Auto demo'); };
    var bbClock = 0;
    BBV.tick = function (dt) { if (!BB.S) return; bbClock += dt; BB.S.upd(Math.min(dt, 0.05), bbClock); BBV.group.rotation.set(0, 0, 0); BBV.prog(BB.poked.length / NH); BBV.cap(BB.rev ? 'The white line is the real shape. The blue line is the model built from evidence.' : 'Each pin gives one piece of evidence. Joining the pin tops makes a model of the hidden object.'); };
    BBV.setIntro('Choose a hole · press Poke · join the pin tops · open the box');
    BBV.lazy = loadBb;

    /* ═══ 2. MANY MODELS OF ONE MOLECULE ═══ */
    var MSV = views.ms, MS = { q: 0, S: null };
    var MSQ = [
      ['What is the shape of the molecule, with its bond angle?', [1, 2, 2], 'The ball-and-stick model shows the bent shape and the 104.5\u00b0 angle clearly. The other models show the shape only roughly.'],
      ['How big are the atoms compared with each other?', [0, 1, 2], 'The space-filling model draws the atoms at their real relative sizes. Ball-and-stick draws them far too small.'],
      ['Which atoms are joined to which?', [1, 0, 1], 'Ball-and-stick shows each bond as a stick. The electron cloud shows the shared electrons. Space-filling hides the bonds.'],
      ['Where are the electrons?', [0, 0, 1], 'Only the electron cloud model shows where electrons are likely to be found, including the lone pairs.'],
      ['Is it easy to draw in your notebook?', [1, 0, 0], 'Ball-and-stick is easy to sketch. The other two are hard to draw by hand.']];
    var MSN = ['Ball-and-stick model', 'Space-filling model', 'Electron cloud model'];
    function buildMs() {
      var v = MSV, i, s = 1.4; lay(v, -2.9); v.group.position.y = 0; v.elev(0.14); v.size(6.4);
      var L = 0.96 * s, hx = L * Math.sin(52.25 * Math.PI / 180), hy = -L * Math.cos(52.25 * Math.PI / 180), cy = 0;
      var O = V(0, cy, 0), H1 = V(-hx, cy + hy, 0), H2 = V(hx, cy + hy, 0), ws = new T.MeshPhysicalMaterial({ color: 0xf4f4f4, roughness: 0.18, clearcoat: 1 }), rs = new T.MeshPhysicalMaterial({ color: 0xe5484d, roughness: 0.18, clearcoat: 1, emissive: 0x3a0608 });
      var R = [new T.Group(), new T.Group(), new T.Group()], XS = [-4.3, 0, 4.3], SCL = [1.7, 0.62, 1.45]; R.forEach(function (g, k) { v.group.add(g); g.position.set(XS[k], 0.25, 0); g.scale.setScalar(SCL[k]); });
      function atom(g, p, r, mat, sym, info) { var m = new T.Mesh(ASPH, mat); m.scale.setScalar(r); m.position.copy(p); m.castShadow = true; m.userData.info = info; g.add(m); var sp = symSprite(sym, 1); sp.scale.setScalar(Math.max(0.7, r * 1.1)); sp.position.copy(p); sp.position.z += r + 0.05; g.add(sp); return m; }
      atom(R[0], O, 0.4, rs, 'O', 'Oxygen atom (drawn smaller than real).'); atom(R[0], H1, 0.26, ws, 'H', 'Hydrogen atom'); atom(R[0], H2, 0.26, ws, 'H', 'Hydrogen atom');
      [H1, H2].forEach(function (h) { var st = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0xcfd6e4, roughness: 0.25, metalness: 0.2, clearcoat: 1 })); bondTo(st, O, h, 0.09); R[0].add(st); });
      var sm = function (c) { return new T.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6, transparent: true, opacity: 0.85 }); };
      atom(R[1], O, 2.13, sm(0xe5484d), 'O', 'Oxygen atom at its real relative size.'); atom(R[1], H1, 1.68, sm(0xeeeeee), 'H', 'Hydrogen atom at its real relative size.'); atom(R[1], H2, 1.68, sm(0xeeeeee), 'H', 'Hydrogen atom at its real relative size.');
      var rr = rnd(55), NP = 1600, cl = PSet(v, lowS, NP, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); cl.m.castShadow = false; v.group.remove(cl.m); R[2].add(cl.m);
      function gs() { return (rr() + rr() + rr() + rr() - 2) * 1.2; }
      var k = 0, lone = [V(0, cy + 0.55, 0.62), V(0, cy + 0.55, -0.62)], b1 = O.clone().lerp(H1, 0.42), b2 = O.clone().lerp(H2, 0.42);
      [[O, 0.22, 2], [lone[0], 0.36, 2], [lone[1], 0.36, 2], [b1, 0.34, 2], [b2, 0.34, 2]].forEach(function (sp, si) { for (var n = 0; n < sp[2] * 160; n++) { cl.set(k, V(sp[0].x + gs() * sp[1], sp[0].y + gs() * sp[1], sp[0].z + gs() * sp[1]), 0.05); cl.col(k, si === 0 ? 0x7fb0ff : si < 3 ? 0xff9ad0 : 0x7fffd0); k++; } }); for (; k < NP; k++) cl.set(k, V(0, -90, 0), 0.0001); cl.done();
      [[O, 0.2, 0xe5484d], [H1, 0.12, 0xffffff], [H2, 0.12, 0xffffff]].forEach(function (a) { var m = new T.Mesh(ASPH, new T.MeshBasicMaterial({ color: a[2] })); m.scale.setScalar(a[1]); m.position.copy(a[0]); R[2].add(m); });
      var ang = wplate('104.5\u00b0', 1.8, '#ffd166'); ang.position.set(0, 0.95, 0.5); R[0].add(ang);
      var bd = []; MSN.forEach(function (n, k2) { var nm = wplate(n, 3.0, '#ffd166'); nm.scale.multiplyScalar(1.9); nm.position.set(XS[k2], -2.15, 1.4); v.group.add(nm); var b = [badge('\u2713', '#1fae5b', 1.3), badge('\u2717', '#d93b3b', 1.3), badge('~', '#e0a020', 1.3)]; b.forEach(function (sp) { sp.position.set(XS[k2], 2.55, 0.4); sp.visible = false; v.group.add(sp); }); bd.push(b); });
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">One molecule: water, H\u2082O</div><div><i style="background:#1fae5b"></i>Model shows it well</div><div><i style="background:#e0a020"></i>Shows it only roughly</div><div><i style="background:#d93b3b"></i>Does not show it</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var tt = 0;
      return { upd: function (dt, clock) { tt += dt; R.forEach(function (g, q) { g.rotation.y = Math.sin(tt * 0.5 + q) * 0.6; }); var d = MSQ[MS.q]; bd.forEach(function (b, q) { var r = d[1][q], idx = r === 1 ? 0 : r === 0 ? 1 : 2; b.forEach(function (sp, j) { sp.visible = j === idx; sp.scale.setScalar(1.3 * (1 + 0.1 * Math.sin(tt * 4 + q))); }); });
        text('msQ', d[0]); text('msFit', MSN.map(function (n, q) { return n.split(' ')[0] + ': ' + (d[1][q] === 1 ? 'shows it well' : d[1][q] === 0 ? 'does not show it' : 'roughly'); }).join('  \u00b7  ')); text('msWhy', d[2]); setLive(v, 'Question ' + (MS.q + 1) + ' of ' + MSQ.length); if (MS.auto) { MS.t = (MS.t || 0) + dt; if (MS.t > 6) { MS.t = 0; MS.q = (MS.q + 1) % MSQ.length; pressed('ms', String(MS.q)); } } } };
    }
    function loadMs() { MS.S = buildMs(); }
    MS.auto = true; $$('[data-ms]').forEach(function (b) { b.onclick = function () { MS.q = +b.dataset.ms; MS.auto = false; toggle($('#msAuto'), false, 'Auto tour'); pressed('ms', b.dataset.ms); }; });
    $('#msAuto').onclick = function () { MS.auto = !MS.auto; toggle(this, MS.auto, 'Auto tour'); };
    var msClock = 0;
    MSV.tick = function (dt) { if (!MS.S) return; msClock += dt; MS.S.upd(Math.min(dt, 0.05), msClock); MSV.prog(0); MSV.cap('No single model shows everything. Scientists choose the model that answers their question.'); };
    MSV.setIntro('Choose a question · see which model answers it · tap an atom');
    MSV.lazy = loadMs;
    /* ═══ 3. MODELS AND EVIDENCE ═══ */
    var EVV = views.ev, EV = { e: 0, S: null, auto: true, t: 0 };
    var EVM = ['Dalton (1803)', 'Thomson (1904)', 'Rutherford (1911)', 'Bohr (1913)'];
    var EVD = [
      ['Atoms of an element are all alike, and combine in fixed ratios.', [1, 1, 1, 1], 'All four pictures keep the idea of atoms. This evidence supports each of them.'],
      ['Cathode rays are streams of negative particles that come out of atoms.', [0, 1, 1, 1], 'Dalton\u2019s solid ball has no particles inside it. The other models include electrons.'],
      ['Alpha particles sometimes bounce straight back from thin gold foil.', [0, 0, 1, 1], 'Only a tiny, dense, positive nucleus can turn an alpha particle back. Thomson\u2019s spread-out positive charge cannot.'],
      ['Atoms are stable. Electrons do not spiral into the nucleus.', [2, 1, 0, 1], 'A circling electron in Rutherford\u2019s picture should lose energy. Bohr\u2019s fixed orbits fix this.'],
      ['Hydrogen gives out only certain colours of light.', [0, 0, 0, 1], 'Only Bohr\u2019s picture has fixed energy levels, so only certain photon energies are possible.']];
    function buildEv() {
      var v = EVV, i; lay(v, -2.6); v.group.position.y = 0; v.elev(0.2); v.size(5.2);
      var steel = new T.MeshPhysicalMaterial({ color: 0x4a5266, metalness: 0.8, roughness: 0.3, clearcoat: 0.5 }), peds = [], marks = [];
      for (i = 0; i < 4; i++) { var x = (i - 1.5) * 2.5, g = new T.Group(); g.position.set(x, 0.45, 0); v.group.add(g);
        var ped = new T.Mesh(new T.CylinderGeometry(0.9, 1.05, 0.5, 40), steel); ped.position.set(x, -2.35, 0); ped.receiveShadow = true; ped.userData.info = EVM[i]; v.group.add(ped);
        var glow = new T.Mesh(new T.TorusGeometry(0.92, 0.025, 8, 60), new T.MeshBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0.6 })); glow.rotation.x = Math.PI / 2; glow.position.set(x, -2.1, 0); v.group.add(glow); peds.push(glow);
        if (i === 0) { var m = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xd9a441, metalness: 0.6, roughness: 0.2, clearcoat: 1 })); m.scale.setScalar(0.75); m.userData.info = 'Dalton: a tiny solid ball with nothing inside.'; g.add(m); }
        if (i === 1) { var sh = new T.Mesh(new T.SphereGeometry(0.85, 40, 28), new T.MeshPhysicalMaterial({ color: 0xff5468, transparent: true, opacity: 0.28, roughness: 0.1, clearcoat: 1, depthWrite: false, emissive: 0x4a0a14 })); sh.userData.info = 'Thomson: positive pudding with electrons inside.'; g.add(sh); [[0.4, 0.3, 0.2], [-0.4, 0.2, -0.3], [0.1, -0.45, 0.35], [-0.2, -0.2, 0.5]].forEach(function (p) { var e = pcl('e', 1.3, true); e.position.set(p[0], p[1], p[2]); g.add(e); }); }
        if (i === 2) { var nu = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xffc247, emissive: 0x6a4000, metalness: 0.4, roughness: 0.2, clearcoat: 1 })); nu.scale.setScalar(0.17); nu.userData.info = 'Rutherford: a tiny dense nucleus with electrons moving around it.'; g.add(nu); var ng = glowAt({ group: g }, 0xffa63a, 1.0, 0.5); for (var k = 0; k < 3; k++) { var e2 = pcl('e', 1.3, true); g.add(e2); marks.push({ m: e2, R: 0.62 + k * 0.1, th: k * 2.1, tl: k * 0.9, w: 1.4, g: g, kind: 'r' }); } }
        if (i === 3) { var nu2 = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xffc247, emissive: 0x6a4000, metalness: 0.4, roughness: 0.2, clearcoat: 1 })); nu2.scale.setScalar(0.17); nu2.userData.info = 'Bohr: electrons in fixed orbits with fixed energies.'; g.add(nu2); for (var k2 = 1; k2 <= 3; k2++) { var pts = [], q; for (q = 0; q < 70; q++) pts.push(V(Math.cos(q / 70 * 6.2832) * 0.28 * k2, Math.sin(q / 70 * 6.2832) * 0.28 * k2, 0)); var ln = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.8 })); g.add(ln); var e3 = pcl('e', 1.3, true); g.add(e3); marks.push({ m: e3, R: 0.28 * k2, th: k2 * 2.0, w: 2.2 / k2, kind: 'b' }); } }
        var nm = wplate(EVM[i], 2.4, '#ffd166'); nm.position.set(x, -1.62, 0.9); nm.scale.multiplyScalar(2.1); v.group.add(nm); }
      var bd = [0, 1, 2, 3].map(function (i) { var b = [badge('\u2713', '#1fae5b', 1.0), badge('\u2717', '#d93b3b', 1.0), badge('?', '#6b7385', 1.0)]; b.forEach(function (s) { s.position.set((i - 1.5) * 2.5, 1.9, 0.2); s.visible = false; v.group.add(s); }); return b; });
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Four models of the atom</div><div><i style="background:#1fae5b"></i>Model explains the evidence</div><div><i style="background:#d93b3b"></i>Model cannot explain it</div><div><i style="background:#6b7385"></i>Not addressed</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var tt = 0;
      return { upd: function (dt, clock) { tt += dt; marks.forEach(function (o) { o.th += o.w * dt; if (o.kind === 'b') o.m.position.set(Math.cos(o.th) * o.R, Math.sin(o.th) * o.R, 0); else o.m.position.set(Math.cos(o.th) * o.R, Math.sin(o.th) * o.R * Math.sin(o.tl) * 0.8, Math.sin(o.th) * o.R * Math.cos(o.tl)); });
        var d = EVD[EV.e], fit = 0; bd.forEach(function (b, i) { var r = d[1][i], idx = r === 1 ? 0 : r === 0 ? 1 : 2; b.forEach(function (s, j) { s.visible = j === idx; var pop = 1 + 0.12 * Math.sin(tt * 4 + i); s.scale.setScalar(1.0 * pop); }); if (r === 1) fit++; peds[i].material.color.setHex(r === 1 ? 0x58e08a : r === 0 ? 0xff6a6a : 0x8f9ab0); });
        text('evE', d[0]); text('evFit', EVM.map(function (m, i) { return m.split(' ')[0] + ' ' + (d[1][i] === 1 ? '\u2713' : d[1][i] === 0 ? '\u2717' : '?'); }).join('   ')); text('evNote', d[2]); text('evCnt', fit + ' of 4 models explain this evidence'); setLive(v, fit + ' of 4 models fit'); } };
    }
    function loadEv() { EV.S = buildEv(); }
    $$('[data-ev]').forEach(function (b) { b.onclick = function () { EV.e = +b.dataset.ev; EV.auto = false; toggle($('#evAuto'), false, 'Auto story'); pressed('ev', b.dataset.ev); }; });
    $('#evAuto').onclick = function () { EV.auto = !EV.auto; toggle(this, EV.auto, 'Auto story'); };
    var evClock = 0;
    EVV.tick = function (dt) { if (!EV.S) return; evClock += dt; EV.S.upd(Math.min(dt, 0.05), evClock); if (EV.auto) { EV.t += dt; if (EV.t > 6) { EV.t = 0; EV.e = (EV.e + 1) % EVD.length; pressed('ev', String(EV.e)); } } EVV.group.rotation.set(0, 0, 0); EVV.prog(0); EVV.cap('When new evidence does not fit a model, scientists change the model. Each new model explains more.'); };
    EVV.setIntro('Choose a piece of evidence · see which models can explain it');
    EVV.lazy = loadEv;

    /* ═══ 4. TEST A MODEL: Bohr's hydrogen model against real spectra ═══ */
    var LMV = views.lm, LM = { k: 0, S: null, auto: true, t: 0 };
    var RH = 1.0967758e7;
    function bohrLines(Z, n1, ns) { return ns.map(function (n2) { return 1e9 / (Z * Z * RH * (1 / (n1 * n1) - 1 / (n2 * n2))); }); }
    var LMD = [
      { name: 'Hydrogen atom', col: 0xff3fa8, meas: [656.3, 486.1, 434.0, 410.2], pred: bohrLines(1, 2, [3, 4, 5, 6]), note: 'Bohr\u2019s model was made for hydrogen. Its predicted lines sit on the measured lines.' },
      { name: 'Helium atom', col: 0xffd24a, meas: [447.1, 471.3, 492.2, 501.6, 587.6, 667.8, 706.5], pred: bohrLines(1, 2, [3, 4, 5, 6]), note: 'Applied to helium, the model predicts the colours of hydrogen. The real helium lines are in different places. The model does not work for this atom.' },
      { name: 'Helium ion, He\u207a (one electron)', col: 0xa8d8ff, meas: [454.2, 468.6, 485.9, 541.1, 656.0], pred: bohrLines(2, 3, [4]).concat(bohrLines(2, 4, [9, 7, 8, 6])), note: 'With a single electron and nuclear charge +2, the model predicts the measured lines of He\u207a. A model can work well in one range and fail in another.' }];
    function buildLm() {
      var v = LMV, d = LMD[LM.k], i; lay(v, -2.7); v.group.position.y = 0; v.elev(0.12); v.size(5.2);
      var gl = new T.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.2, roughness: 0.05, clearcoat: 1, depthWrite: false, side: T.DoubleSide }), steel = new T.MeshPhysicalMaterial({ color: 0x4a5266, metalness: 0.85, roughness: 0.3 });
      var tube = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 3.2, 40, 1, true), gl); tube.rotation.z = Math.PI / 2; tube.position.set(-1.6, -2.45, 0.6); v.group.add(tube);
      [-3.2, 0.0].forEach(function (x) { var c = new T.Mesh(new T.CylinderGeometry(0.26, 0.3, 0.3, 24), steel); c.rotation.z = Math.PI / 2; c.position.set(x, -2.45, 0.6); v.group.add(c); });
      var glow = glowAt(v, d.col, 3.2, 0.7); glow.position.set(-1.6, -2.45, 0.6); var core = glowAt(v, 0xffffff, 1.4, 0.7); core.position.copy(glow.position);
      var lt = wplate('Gas lit by electricity: ' + d.name, 6.2, '#ffd166'); lt.position.set(-1.6, -1.85, 0.6); v.group.add(lt);
      var mx = function (nm) { return -3.7 + (nm - 380) / 370 * 7.4; };
      [[0.95, 'Measured (experiment)', d.meas, '#9fd0ff'], [-0.8, 'Predicted (Bohr\u2019s model)', d.pred, '#ffd166']].forEach(function (R, ri) {
        var slab = new T.Mesh(new T.BoxGeometry(8.0, 0.9, 0.1), new T.MeshPhysicalMaterial({ color: 0x0b1226, roughness: 0.4, clearcoat: 0.6 })); slab.position.set(0, R[0], -0.1); v.group.add(slab);
        var c = document.createElement('canvas'); c.width = 512; c.height = 8; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 512, 0); for (var k = 0; k <= 24; k++) gr.addColorStop(k / 24, hexc(wlRGB(380 + 370 * k / 24))); g.fillStyle = gr; g.fillRect(0, 0, 512, 8); var strip = new T.Mesh(new T.PlaneGeometry(7.4, 0.12), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0.35 })); strip.position.set(0, R[0] - 0.36, -0.04); v.group.add(strip);
        var lb = wplate(R[1], 4.4, R[3]); lb.position.set(-2.3, R[0] + 0.78, 0.1); lb.scale.multiplyScalar(1.4); v.group.add(lb);
        R[2].forEach(function (nm, k) { if (nm < 380 || nm > 750) return; var b = new T.Mesh(new T.BoxGeometry(0.06, 0.74, 0.12), lineMat(nm)); b.position.set(mx(nm), R[0] + 0.02, 0.0); v.group.add(b); var t = wplate(nm.toFixed(0), 0.8, '#ffffff'); t.position.set(mx(nm), R[0] - 0.62 + (k % 2 ? -0.18 : 0), 0.15); t.scale.multiplyScalar(2.6); v.group.add(t); }); });
      var match = 0, covered = 0; d.pred.forEach(function (p) { if (d.meas.some(function (m) { return Math.abs(m - p) < 0.5; })) match++; }); d.meas.forEach(function (m) { if (d.pred.some(function (p) { return Math.abs(m - p) < 0.5; })) covered++; });
      d.meas.forEach(function (m) { var hit = d.pred.some(function (p) { return Math.abs(m - p) < 0.5; }); if (hit && m >= 380 && m <= 750) { var cn = new T.Mesh(new T.BoxGeometry(0.03, 1.75, 0.03), new T.MeshBasicMaterial({ color: 0x58e08a, transparent: true, opacity: 0.55 })); cn.position.set(mx(m), 0.08, 0); v.group.add(cn); } });
      var badge2 = badge(covered === d.meas.length ? '\u2713' : '\u2717', covered === d.meas.length ? '#1fae5b' : '#d93b3b', 1.3); badge2.position.set(3.5, 0.1, 0.4); v.group.add(badge2);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Test the model</div><div style="max-width:240px;font-size:12px">Do the lines the model predicts match the lines we measure? Green lines join a match.</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('lmRes', match + ' of ' + d.pred.length + ' predicted lines match a measured line (within 0.5 nm). ' + covered + ' of ' + d.meas.length + ' measured lines are explained.'); text('lmNote', d.note); text('lmDiff', covered === d.meas.length ? 'The model passes this test.' : 'The model fails this test, so scientists must improve it or choose another model.');
      return { upd: function (dt, clock) { glow.material.opacity = 0.55 + 0.15 * Math.sin(clock * 9); glow.scale.setScalar(3.0 + 0.2 * Math.sin(clock * 7)); setLive(v, d.name + '  \u00b7  ' + covered + '/' + d.meas.length + ' explained'); } };
    }
    function loadLm() { LM.S = buildLm(); }
    $$('[data-lm]').forEach(function (b) { b.onclick = function () { LM.k = +b.dataset.lm; LM.auto = false; toggle($('#lmAuto'), false, 'Auto tour'); pressed('lm', b.dataset.lm); LM.S = buildLm(); }; });
    $('#lmAuto').onclick = function () { LM.auto = !LM.auto; toggle(this, LM.auto, 'Auto tour'); };
    var lmClock = 0;
    LMV.tick = function (dt) { if (!LM.S) return; lmClock += dt; LM.S.upd(dt, lmClock); if (LM.auto) { LM.t += dt; if (LM.t > 8) { LM.t = 0; LM.k = (LM.k + 1) % LMD.length; pressed('lm', String(LM.k)); LM.S = buildLm(); } } LMV.group.rotation.set(0, 0, 0); LMV.prog(0); LMV.cap('A good model predicts what we measure. Where it fails, the model has reached its limit.'); };
    LMV.setIntro('Choose a gas · compare the prediction with the measurement');
    LMV.lazy = loadLm;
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
    /* ═══ 5. QUIZ ═══ */
    var NM5 = ['Model', 'Evidence', 'New model'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'A simple picture that helps us explain something we cannot see directly.', pic: 'a ball-and-stick picture', a: 0, why: 'This is a scientific model. It is a simplified picture used to explain and predict.' },
      { n: 'The bright lines of colour seen when hydrogen gas glows.', pic: 'lines of coloured light', a: 1, why: 'These measured lines are evidence. A good model must be able to explain them.' },
      { n: 'Scientists make this when the old picture cannot explain a result.', pic: 'an atom with fixed orbits', a: 2, why: 'When evidence does not fit, scientists revise the model or build a new one.' },
      { n: 'It can be used to predict what an experiment will show.', pic: 'a ball-and-stick picture', a: 0, why: 'A model is useful because it makes predictions that can be tested.' },
      { n: 'Alpha particles bouncing back from a gold foil are an example of this.', pic: 'lines of coloured light', a: 1, why: 'The result of an experiment is evidence. It showed that Thomson\u2019s picture needed to change.' },
      { n: 'Bohr changed Rutherford\u2019s picture so that electrons stay in fixed orbits. His picture is this.', pic: 'an atom with fixed orbits', a: 2, why: 'Bohr\u2019s picture was a new model that explained more evidence than the one before.' },
      { n: 'A ball-and-stick picture of a water molecule is an example of this.', pic: 'a ball-and-stick picture', a: 0, why: 'It is a model. It shows the shape of the molecule but not the true size of the atoms.' },
      { n: 'A measurement that can show that a model is wrong.', pic: 'lines of coloured light', a: 1, why: 'Evidence from experiments decides whether a model is kept, changed or replaced.' },
      { n: 'The plum pudding picture of the atom is an example of this.', pic: 'a ball-and-stick picture', a: 0, why: 'The plum pudding picture is an early model of the atom. Later evidence showed it needed to change.' },
      { n: 'It is made after the evidence showed a problem with the earlier picture.', pic: 'an atom with fixed orbits', a: 2, why: 'A new model is built to explain the new evidence as well as the old.' }
    ];
    function vigQ(v, s) {
      var G = new T.Group(); v.group.add(G); var i;
      if (s.a === 0) { var O = V(0, 0.5, 0), hx = 1.0, hy = -0.78; var o = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xe5484d, roughness: 0.18, clearcoat: 1 })); o.scale.setScalar(0.5); o.position.copy(O); G.add(o); [-1, 1].forEach(function (sg) { var h = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xf4f4f4, roughness: 0.18, clearcoat: 1 })); h.scale.setScalar(0.32); h.position.set(sg * hx, 0.5 + hy, 0); G.add(h); var st = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0xcfd6e4, roughness: 0.25 })); bondTo(st, O, h.position, 0.1); G.add(st); }); return { upd: function (c) { G.rotation.y = c * 0.5; } }; }
      if (s.a === 1) { var lines = [410, 434, 486, 656]; var sl = new T.Mesh(new T.BoxGeometry(4.0, 0.9, 0.1), new T.MeshPhysicalMaterial({ color: 0x0b1226 })); sl.position.y = 0.6; G.add(sl); lines.forEach(function (nm) { var b = new T.Mesh(new T.BoxGeometry(0.06, 0.75, 0.12), lineMat(nm)); b.position.set(-1.8 + (nm - 380) / 300 * 3.4, 0.6, 0.08); G.add(b); }); return { upd: function (c) { G.rotation.y = Math.sin(c * 0.5) * 0.3; } }; }
      var nu = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xffc247, emissive: 0x6a4000 })); nu.scale.setScalar(0.22); nu.position.y = 0.5; G.add(nu); var el = []; for (i = 1; i <= 3; i++) { var pts = [], q; for (q = 0; q < 80; q++) pts.push(V(Math.cos(q / 80 * 6.2832) * 0.6 * i, 0.5, Math.sin(q / 80 * 6.2832) * 0.6 * i)); G.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x9fc4ff }))); var e = pcl('e', 1.2, true); G.add(e); el.push({ m: e, R: 0.6 * i, th: i * 2, w: 1.6 / i }); }
      return { upd: function (c, dt) { el.forEach(function (o) { o.th += o.w * 0.03; o.m.position.set(Math.cos(o.th) * o.R, 0.5, Math.sin(o.th) * o.R); }); } };
    }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Read the clue, look at the picture and choose.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', 'In the picture: ' + s.pic); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) { var v = CV; lay(v, -2.45); v.size(4.4); v.elev(0.26); CC.S = vigQ(v, s); v.key.innerHTML = '<div style="font-size:15px;color:#fff">Model, evidence or new model?</div><div style="max-width:230px;font-size:12px">' + s.n + '</div>'; } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.cap(Q5.ans ? Q5.cur().why : 'Use the clue and the picture.'); };
    CV.setIntro('Drag to rotate · choose an answer');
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
