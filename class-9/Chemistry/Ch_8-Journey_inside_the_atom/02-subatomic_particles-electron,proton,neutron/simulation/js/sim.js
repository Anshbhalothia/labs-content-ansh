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

  var views = {}, active = 'ds';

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
    views.ds = new View('ds'); views.at = new View('at'); views.fo = new View('fo'); views.ms = new View('ms'); views.ch = new View('ch');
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
    /* ═══ 1. DISCOVERY: particle beams in electric fields ═══ */
    var DSV = views.ds, DS = { q: 0, f: 60, rev: false, S: null };
    var DSI = [
      { n: 'Electron', k: 'e', charge: '\u22121 (negative). About \u22121.6 \u00d7 10\u207b\u00b9\u2079 coulomb', mass: 'About 9.1 \u00d7 10\u207b\u00b3\u00b9 kg, which is 1/1836 of a proton', who: 'J. J. Thomson, 1897, from cathode rays', ev: 'Rays from the negative cathode are bent towards the positive plate, so the particles are negative. They are very light, so they bend a lot.' },
      { n: 'Proton', k: 'p', charge: '+1 (positive). About +1.6 \u00d7 10\u207b\u00b9\u2079 coulomb', mass: 'About 1.67 \u00d7 10\u207b\u00b2\u2077 kg, which is about 1 u', who: 'E. Goldstein, 1886, from canal rays (named proton later by Rutherford)', ev: 'Canal rays pass through holes in the cathode and are bent towards the negative plate, so the particles are positive. They are about 1836 times heavier than electrons, so they bend far less.' },
      { n: 'Neutron', k: 'n', charge: '0 (no charge)', mass: 'About 1.675 \u00d7 10\u207b\u00b2\u2077 kg, which is about 1 u', who: 'James Chadwick, 1932', ev: 'Radiation from beryllium is not bent by an electric field, so it has no charge. It knocks protons out of paraffin wax, so it must have a mass close to a proton.' }];
    function buildDs() {
      var v = DSV, q = DS.q, I = DSI[q], cy = -0.1, i, rr = rnd(5100 + q);
      v.clear(); lay(v, -2.45); v.group.position.y = 0; v.elev(0.2); v.size(5.7);
      var gM = GL.clone(); gM.opacity = 0.16; gM.envMapIntensity = 0.5; var glass = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 11.0, 48, 1, true), gM); glass.rotation.z = Math.PI / 2; glass.position.y = cy; glass.renderOrder = 3; v.group.add(glass);
      [-5.5, 5.5].forEach(function (x) { var c = new T.Mesh(new T.CircleGeometry(1.3, 40), gM); c.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; c.position.set(x, cy, 0); c.renderOrder = 3; v.group.add(c); });
      [-3.6, 3.6].forEach(function (x) { var st = new T.Mesh(new T.BoxGeometry(0.6, 0.9, 1.8), new T.MeshPhysicalMaterial({ color: 0x1c2638, metalness: 0.8, roughness: 0.3, clearcoat: 0.6 })); st.position.set(x, cy - 1.75, 0); st.castShadow = true; v.group.add(st); });
      var P = q === 0 ? { x0: -4.6, xa: -3.3, xp0: -0.2, xp1: 1.8 } : q === 1 ? { x0: -3.9, xa: -1.9, xp0: 0.5, xp1: 2.4 } : { xp0: 0.2, xp1: 2.2 }, xs = 5.3, gap = 0.7, v0 = 3.4;
      /* deflection plates */
      var plM = [0, 1].map(function (s) { return new T.MeshPhysicalMaterial({ color: 0x8c96a8, metalness: 0.9, roughness: 0.3, emissive: 0x000000, clearcoat: 0.5 }); }), plates = [];
      [1, -1].forEach(function (s, k) { var pl = new T.Mesh(new T.BoxGeometry(P.xp1 - P.xp0, 0.06, 1.5), plM[k]); pl.position.set((P.xp0 + P.xp1) / 2, cy + s * gap, 0); pl.castShadow = true; v.group.add(pl); var sg = symSprite('+', 0.7); sg.position.set((P.xp0 + P.xp1) / 2, cy + s * (gap + 0.5), 0.6); v.group.add(sg); plates.push({ m: pl, sg: sg, s: s }); });
      var field = []; for (i = 0; i < 5; i++) { var fl = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0 })); fl.position.set(P.xp0 + 0.3 + i * (P.xp1 - P.xp0 - 0.6) / 4, cy, 0); fl.scale.set(0.012, 2 * gap - 0.2, 0.012); v.group.add(fl); var ar = new T.Mesh(new T.ConeGeometry(0.07, 0.2, 10), fl.material); v.group.add(ar); field.push({ l: fl, a: ar, x: fl.position.x }); }
      var scr = new T.Mesh(new T.CircleGeometry(1.2, 48), new T.MeshStandardMaterial({ color: 0x0b2a1c, emissive: 0x0a4a2a, emissiveIntensity: 0.6, roughness: 0.6 })); scr.rotation.y = -Math.PI / 2; scr.position.set(xs + 0.12, cy, 0); v.group.add(scr);
      var spot = sprite(v, 0x7dffb0, 2.2, true); spot.visible = true; spot.material.opacity = 0.9; var spot2 = sprite(v, 0xeafff2, 0.7, true); spot2.visible = true; spot2.material.opacity = 1; var scrG = sprite(v, 0x2cff88, 5.0, true); scrG.visible = true; scrG.material.opacity = 0.22; scrG.position.set(xs + 0.2, cy, 0);
      function lab(t, x, y, w, c) { var l = wplate(t, (w || 3.4) * 1.45, c || '#ffffff'); l.position.set(x, y, 0.4); v.group.add(l); return l; }
      var Ptype = q === 0 ? 'e' : 'p', amax = 2.1, xsgn = 1, N = 36, Tc;
      var ps = PSet(v, lowS, N, std(0xffffff, { roughness: 0.3, emissive: 0x111111 })); ps.m.castShadow = false; for (i = 0; i < N; i++) ps.col(i, PT[Ptype].c); ps.done();
      var ps2 = PSet(v, lowS, 14, std(0xffffff, { roughness: 0.3 })); ps2.m.castShadow = false; for (i = 0; i < 14; i++) ps2.col(i, PT.e.c); ps2.done();
      var elec = [], neutr = [], chains = [];
      if (q === 0) {
        var cat = new T.Mesh(new T.BoxGeometry(0.16, 1.1, 0.9), new T.MeshPhysicalMaterial({ color: 0xb06a3a, metalness: 0.8, roughness: 0.35 })); cat.position.set(P.x0 - 0.1, cy, 0); v.group.add(cat); var cg = glowAt(v, 0xff9a40, 1.8, 0.6); cg.position.set(P.x0, cy, 0);
        var an = new T.Mesh(new T.TorusGeometry(0.5, 0.07, 10, 36), new T.MeshPhysicalMaterial({ color: 0xcfd6e4, metalness: 0.9, roughness: 0.25 })); an.rotation.y = Math.PI / 2; an.position.set(P.xa, cy, 0); v.group.add(an);
        var s1 = symSprite('\u2212', 0.7); s1.position.set(P.x0 - 0.1, cy + 0.95, 0.2); v.group.add(s1); var s2 = symSprite('+', 0.7); s2.position.set(P.xa, cy + 0.95, 0.2); v.group.add(s2);
        lab('Cathode (\u2212)', P.x0, cy - 1.55, 2.6, '#8fc0ff'); lab('Anode (+)', P.xa + 0.2, cy + 1.7, 2.4, '#ff9a9a'); lab('Deflection plates', (P.xp0 + P.xp1) / 2, cy + 2.0, 3.2, '#ffd166'); lab('Fluorescent screen', xs, cy - 1.55, 3.2, '#7dffb0'); lab('Electron beam', -1.3, cy + 0.45, 2.6, '#8fc0ff');
      } else if (q === 1) {
        var an2 = new T.Mesh(new T.BoxGeometry(0.16, 1.1, 0.9), new T.MeshPhysicalMaterial({ color: 0xcfd6e4, metalness: 0.9, roughness: 0.3 })); an2.position.set(P.x0 - 0.1, cy, 0); v.group.add(an2);
        var ct = new T.Mesh(new T.BoxGeometry(0.16, 2.2, 1.4), new T.MeshPhysicalMaterial({ color: 0x8a5a38, metalness: 0.8, roughness: 0.35 })); ct.position.set(P.xa, cy, 0); v.group.add(ct);
        for (i = -1; i <= 1; i++) { var hole = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.2, 14), new T.MeshBasicMaterial({ color: 0x050a14 })); hole.rotation.z = Math.PI / 2; hole.position.set(P.xa, cy + i * 0.3, 0); v.group.add(hole); }
        var s3 = symSprite('+', 0.7); s3.position.set(P.x0 - 0.1, cy + 0.95, 0.2); v.group.add(s3); var s4 = symSprite('\u2212', 0.7); s4.position.set(P.xa, cy + 1.3, 0.2); v.group.add(s4);
        lab('Anode (+)', P.x0, cy - 1.55, 2.4, '#ff9a9a'); lab('Cathode (\u2212) with holes', P.xa, cy + 1.75, 3.8, '#8fc0ff'); lab('Canal rays (positive)', 0.1, cy - 0.5, 3.4, '#ff9a9a'); lab('Deflection plates', (P.xp0 + P.xp1) / 2, cy + 2.0, 3.2, '#ffd166'); lab('Screen', xs, cy - 1.55, 2.0, '#7dffb0');
      } else {
        var src = new T.Mesh(new T.BoxGeometry(1.0, 1.0, 1.0), new T.MeshPhysicalMaterial({ color: 0x505866, metalness: 0.7, roughness: 0.4 })); src.position.set(-4.7, cy, 0); v.group.add(src); var be = new T.Mesh(new T.BoxGeometry(0.4, 1.3, 1.3), new T.MeshPhysicalMaterial({ color: 0x59b36b, roughness: 0.4, clearcoat: 0.5 })); be.position.set(-2.4, cy, 0); v.group.add(be);
        var pw = new T.Mesh(new T.BoxGeometry(0.9, 1.5, 1.5), new T.MeshPhysicalMaterial({ color: 0xf3efe3, roughness: 0.5, clearcoat: 0.3 })); pw.position.set(3.4, cy, 0); v.group.add(pw);
        lab('Alpha source', -4.7, cy - 1.2, 2.8, '#ffd166'); lab('Beryllium', -2.4, cy + 1.3, 2.4, '#8fe5a0'); lab('Neutrons (no charge)', -0.1, cy - 0.7, 3.8, '#c9d3e6'); lab('Deflection plates', (P.xp0 + P.xp1) / 2, cy + 2.0, 3.2, '#ffd166'); lab('Paraffin wax', 3.4, cy + 1.3, 2.8, '#ffffff'); lab('Protons knocked out', 4.4, cy - 1.45, 3.6, '#ff9a9a');
        for (i = 0; i < 6; i++) { var al = new T.Group(); [['p', 0.07, 0.07], ['n', -0.07, 0.07], ['p', 0.07, -0.07], ['n', -0.07, -0.07]].forEach(function (c) { var b = pcl(c[0], 0.3, true); b.position.set(c[1], c[2], 0); al.add(b); }); v.group.add(al); var nn = pcl('n', 0.7); v.group.add(nn); var pp = pcl('p', 0.7); v.group.add(pp); chains.push({ al: al, n: nn, p: pp, ang: (rr() - 0.5) * 1.1, o: i / 6 }); }
      }
      var BM = 90, glowB = PSet(v, lowS, BM, new T.MeshBasicMaterial({ color: q === 0 ? 0x8fd0ff : 0xffb0b0, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false })); glowB.m.castShadow = false; for (i = 0; i < BM; i++) glowB.col(i, 0xffffff); glowB.done();
      var supM = new T.MeshPhysicalMaterial({ color: 0x232c3d, metalness: 0.7, roughness: 0.35, clearcoat: 0.6 }), wireM = new T.MeshStandardMaterial({ color: 0xc0472f, roughness: 0.5 }), wireB = new T.MeshStandardMaterial({ color: 0x2c5ca8, roughness: 0.5 });
      function supply(x, z, lab2, w) { var g = new T.Mesh(new T.BoxGeometry(2.0, 0.9, 1.1), supM); g.position.set(x, -2.0, z); g.castShadow = true; v.group.add(g); for (var kk = 0; kk < 2; kk++) { var kn = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.1, 16), BONDM); kn.position.set(x - 0.5 + kk * 0.5, -1.98, z + 0.56); kn.rotation.x = Math.PI / 2; v.group.add(kn); } var dl = new T.Mesh(new T.PlaneGeometry(0.6, 0.25), new T.MeshBasicMaterial({ color: 0x6fe69a })); dl.position.set(x + 0.55, -1.85, z + 0.56); v.group.add(dl); var l = wplate(lab2, w || 3.6, '#c9d3e6'); l.position.set(x, -2.75, z + 0.9); v.group.add(l); return g; }
      if (q < 2) { supply(-4.0, 1.6, 'High voltage supply'); tube(v, [V(-4.4, -1.5, 1.6), V(-4.7, -0.6, 1.1), V(P.x0, cy - 0.7, 0.4), V(P.x0, cy - 0.3, 0.1)], 0.025, q === 0 ? wireB : wireM); tube(v, [V(-3.6, -1.5, 1.6), V(-3.4, -0.4, 1.0), V(P.xa, cy + 0.9, 0.3), V(P.xa, cy + 0.55, 0.1)], 0.025, wireM); }
      supply(1.6, 1.8, 'Deflecting voltage'); tube(v, [V(1.2, -1.5, 1.8), V(0.4, -1.0, 1.2), V((P.xp0 + P.xp1) / 2, cy - gap - 0.15, 0.7), V((P.xp0 + P.xp1) / 2, cy - gap, 0.4)], 0.025, wireB); tube(v, [V(2.0, -1.5, 1.8), V(2.6, 0.2, 1.3), V((P.xp0 + P.xp1) / 2 + 0.8, cy + gap + 0.15, 0.7), V((P.xp0 + P.xp1) / 2 + 0.8, cy + gap, 0.4)], 0.025, wireM);
      function aOf() { var sgn = DS.rev ? -1 : 1, k = DS.f / 100; return q === 0 ? amax * k * sgn : q === 1 ? -amax * 0.04 * k * sgn : 0; }
      function pathAt(s, a) { var t1 = 2 * (P.xa - P.x0) / v0, x, y = 0; if (s < t1) x = P.x0 + 0.5 * (v0 / t1) * s * s; else x = P.xa + v0 * (s - t1);
        var tp0 = (P.xp0 - P.xa) / v0 + t1, tw = (P.xp1 - P.xp0) / v0; if (x > P.xp0) { var tau = Math.min((x - P.xp0) / v0, tw); y = 0.5 * a * tau * tau; if (x > P.xp1) y += a * tw * (x - P.xp1) / v0; } return V(x, y, 0); }
      if (q < 2) { var t1 = 2 * (P.xa - P.x0) / v0; Tc = t1 + (xs - P.xa) / v0; }
      var key = q === 0 ? 'Electrons' : q === 1 ? 'Protons' : 'Neutrons';
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + (q === 0 ? 'Cathode ray tube (Thomson)' : q === 1 ? 'Canal ray tube (Goldstein)' : 'Chadwick\u2019s experiment') + '</div><div><i style="background:' + hexc(PT.e.c) + '"></i>Electron (\u2212)</div><div><i style="background:' + hexc(PT.p.c) + '"></i>Proton (+)</div><div><i style="background:' + hexc(PT.n.c) + '"></i>Neutron (no charge)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>' + (q === 1 ? '<div style="font-size:11px;opacity:.8">Proton bending exaggerated so you can see it</div>' : '');
      text('dsName', I.n); text('dsCharge', I.charge); text('dsMass', I.mass); text('dsWho', I.who); text('dsEv', I.ev); pressed('ds', String(q));
      var tmp = V(0, 0, 0);
      return { upd: function (dt, clock) {
        var a = aOf(), f = DS.f / 100, i2, endY = 0;
        plates.forEach(function (p) { var positive = (DS.rev ? -p.s : p.s) > 0, col = positive ? 0xff6a6a : 0x6aa8ff; p.m.material.emissive.setHex(col); p.m.material.emissiveIntensity = 0.25 + 0.5 * f; var want = positive ? '+' : '\u2212'; if (p.sg.userData.t !== want) { p.sg.userData.t = want; var ns = symSprite(want, 0.7); p.sg.material = ns.material; } });
        field.forEach(function (fl) { var dirUp = !DS.rev ? -1 : 1; fl.l.material.opacity = 0.55 * f; fl.a.position.set(fl.x, cy + dirUp * (gap - 0.1), 0); fl.a.rotation.z = dirUp > 0 ? 0 : Math.PI; fl.a.visible = f > 0.02; });
        if (q < 2) {
          var vel = Tc, tt;
          for (i2 = 0; i2 < N; i2++) { tt = (clock * 1.0 + i2 / N * Tc) % (Tc + 0.0001); var p = pathAt(tt, a); tmp.set(p.x, cy + p.y, (i2 % 5 - 2) * 0.05); ps.set(i2, tmp, q === 0 ? 0.095 : 0.15); } ps.done();
          for (i2 = 0; i2 < BM; i2++) { var pg = pathAt(Tc * (i2 / (BM - 1)) * 0.999, a); tmp.set(pg.x, cy + pg.y, 0); glowB.set(i2, tmp, 0.12); } glowB.done();
          endY = pathAt(Tc, a).y; spot.position.set(xs + 0.05, cy + endY, 0); spot2.position.copy(spot.position);
          if (q === 1) { for (i2 = 0; i2 < 14; i2++) { var u = (clock * 0.7 + i2 / 14) % 1; tmp.set(P.xa - 0.1 - u * (P.xa - P.x0), cy + Math.sin(i2 * 2.3) * 0.15, 0); ps2.set(i2, tmp, 0.06); } ps2.done(); } else ps2.m.visible = false;
        } else {
          ps.m.visible = false; ps2.m.visible = false; glowB.m.visible = false; var Tn = 4.2;
          chains.forEach(function (c) { var s = ((clock + c.o * Tn) % Tn) / Tn; var A = s < 0.22, Nn = s >= 0.22 && s < 0.62, Pp = s >= 0.62;
            c.al.visible = A; c.n.visible = Nn; c.p.visible = Pp;
            if (A) c.al.position.set(-4.2 + (s / 0.22) * 1.8, cy, 0);
            if (Nn) { var u2 = (s - 0.22) / 0.4; c.n.position.set(-2.4 + u2 * 5.4, cy + Math.sin(c.ang) * 0.05, 0); }
            if (Pp) { var u3 = (s - 0.62) / 0.38; c.p.position.set(3.9 + u3 * 1.2 * Math.cos(c.ang), cy + u3 * 1.7 * Math.sin(c.ang * 2.0), (c.ang) * 0.3 * u3); } });
          spot.visible = spot2.visible = false;
        }
        var live = q === 2 ? 'Neutrons pass straight through the plates: no charge' : f < 0.03 ? 'No voltage: the beam goes straight' : (q === 0 ? (DS.rev ? 'Beam bends toward the positive plate (lower)' : 'Beam bends toward the positive plate (upper)') : (DS.rev ? 'Beam bends toward the negative plate (upper)' : 'Beam bends toward the negative plate (lower)'));
        setLive(v, live); text('dsLive', live);
      } };
    }
    function loadDs() { DS.S = buildDs(); }
    $$('[data-ds]').forEach(function (b) { b.onclick = function () { DS.q = +b.dataset.ds; loadDs(); }; });
    $('#dsF').oninput = function () { DS.f = +this.value; text('dsFOut', DS.f + ' %'); fillRange(this); }; fillRange($('#dsF'));
    $('#dsRev').onclick = function () { DS.rev = !DS.rev; toggle(this, DS.rev, 'Swapped polarity'); };
    var dsClock = 0;
    DSV.tick = function (dt) { if (!DS.S) return; dsClock += dt; DS.S.upd(dt, dsClock); DSV.group.rotation.set(0.0, 0.03 * Math.sin(dsClock * 0.3), 0); DSV.prog(0);
      DSV.cap(DS.q === 0 ? 'Electrons leave the negative cathode, are pulled to the positive anode and fly on as a beam to the screen.' : DS.q === 1 ? 'Positive rays pass through the holes in the cathode. They bend the opposite way to electrons, and much less.' : 'Alpha particles hit beryllium. Neutral radiation comes out, passes the plates unbent, and knocks protons out of paraffin wax.'); };
    DSV.setIntro('Choose an experiment · change the plate voltage · swap the polarity');
    DSV.lazy = loadDs;
    /* ═══ 2. INSIDE THE ATOM: where the particles are ═══ */
    var ATV = views.at, AB = { p: 2, n: 2, e: 2, force: false, S: null, dirty: true };
    var ATP = { 0: [1, 0, 1, 'Hydrogen'], 1: [2, 2, 2, 'Helium'], 2: [6, 6, 6, 'Carbon'], 3: [8, 8, 8, 'Oxygen'] }, MP = 12, MN = 14, ME = 12;
    function buildAt() {
      var v = ATV, i, rr = rnd(6200); lay(v, -2.45); v.group.position.y = 0; v.elev(0.28); v.size(5.0);
      var C0 = V(0, 0.15, 0), P = [], N = [], E = [];
      for (i = 0; i < MP; i++) { var g = pcl('p', 1.0); g.userData.info = 'Proton: positive charge (+1), mass about 1 u. It is in the nucleus.'; v.group.add(g); P.push({ g: g, tgt: V(0, 0, 0) }); }
      for (i = 0; i < MN; i++) { var g2 = pcl('n', 1.0); g2.userData.info = 'Neutron: no charge, mass about 1 u. It is in the nucleus.'; v.group.add(g2); N.push({ g: g2, tgt: V(0, 0, 0) }); }
      for (i = 0; i < ME; i++) { var g3 = pcl('e', 1.7); g3.userData.info = 'Electron: negative charge (\u22121), mass about 1/1836 u. It moves around the nucleus.';
        var nrm = V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), u = V(0, 1, 0).cross(nrm); if (u.lengthSq() < 0.01) u = V(1, 0, 0); u.normalize(); var w = nrm.clone().cross(u).normalize(), R = 2.1 + 0.34 * i;
        var ring = new T.Mesh(new T.TorusGeometry(R, 0.008, 6, 90), new T.MeshBasicMaterial({ color: 0x5b8cf0, transparent: true, opacity: 0.2 })); ring.position.copy(C0); ring.quaternion.setFromUnitVectors(V(0, 0, 1), nrm); v.group.add(ring); v.group.add(g3);
        var arrow = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xffd166 })); v.group.add(arrow); var cone = new T.Mesh(new T.ConeGeometry(0.09, 0.22, 10), arrow.material); v.group.add(cone);
        E.push({ g: g3, u: u, w: w, R: R, th: rr() * 6, om: (i % 2 ? -1 : 1) * 2.3 / Math.pow(R, 1.1), ring: ring, ar: arrow, cn: cone, hist: [] }); }
      var TRN = 14, tr = PSet(v, lowS, ME * TRN, new T.MeshBasicMaterial({ color: 0x6fb0ff, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })); tr.m.castShadow = false; for (i = 0; i < ME * TRN; i++) tr.col(i, 0xffffff); tr.done();
      var cloud = glowAt(v, 0x3a7bff, 7, 0.12); cloud.position.copy(C0);
      var aura = glowAt(v, 0xffffff, 3, 0); E.forEach(function (o, k) { for (var j = 0; j < TRN; j++) { var hp = o.hist[j]; if (k < AB.e && hp) tr.set(k * TRN + j, hp, 0.07 * (1 - j / TRN)); else tr.set(k * TRN + j, C0, 0.0001); } }); tr.done(); cloud.scale.setScalar(5 + AB.e * 0.6 + nR); cloud.material.opacity = 0.08 + 0.012 * AB.e;
        aura.position.copy(C0);
      var l1 = wplate('Nucleus: protons + neutrons', 4.2, '#ffd166'); v.group.add(l1); var l2 = wplate('Electrons move around the nucleus', 4.6, '#8fc0ff'); l2.position.set(2.6, -0.9, 0.5); v.group.add(l2); var l3 = wplate('Not to scale: the real nucleus is far smaller', 5.6, '#ff9a9a'); l3.position.set(0, -2.7, 1.8); v.group.add(l3);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Build an atom</div><div><i style="background:' + hexc(PT.p.c) + '"></i>Proton (+)</div><div><i style="background:' + hexc(PT.n.c) + '"></i>Neutron (0)</div><div><i style="background:' + hexc(PT.e.c) + '"></i>Electron (\u2212)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Tap a particle to read about it</div>';
      var nR = 0;
      function layout() { var tot = AB.p + AB.n, pts = [], k, ip = 0, in2 = 0; nR = tot ? 0.34 * Math.pow(tot, 1 / 3) * 1.55 : 0;
        for (k = 0; k < tot; k++) { var y = tot > 1 ? 1 - 2 * (k + 0.5) / tot : 0, r = Math.sqrt(Math.max(0, 1 - y * y)), th = k * 2.39996, rad = tot > 1 ? nR * (0.55 + 0.45 * ((k * 7) % 5) / 4) : 0; pts.push(V(Math.cos(th) * r * rad, y * rad, Math.sin(th) * r * rad)); }
        var order = [], pi = 0, ni = 0; for (k = 0; k < tot; k++) { var wantP = (pi < AB.p) && (ni >= AB.n || k % 2 === 0); if (wantP) { order.push('p'); pi++; } else { order.push('n'); ni++; } }
        pi = ni = 0; order.forEach(function (t, k2) { if (t === 'p') P[pi++].tgt.copy(pts[k2]).add(C0); else N[ni++].tgt.copy(pts[k2]).add(C0); });
        l1.position.set(0, C0.y + nR + 1.0, 0.0);
        var net = AB.p - AB.e, mass = AB.p * 1.00728 + AB.n * 1.00866 + AB.e / 1836.15;
        text('atPc', AB.p); text('atNc', AB.n); text('atEc', AB.e);
        text('atNet', net === 0 ? '0 (neutral): protons = electrons' : (net > 0 ? '+' + net : String(net)) + ' (not neutral)');
        text('atMass', 'Total about ' + (AB.p + AB.n) + ' u in the nucleus. Electrons add only ' + (AB.e / 1836.15).toFixed(4) + ' u.');
        text('atWhere', tot + ' particles in the nucleus (' + AB.p + ' protons + ' + AB.n + ' neutrons). ' + AB.e + ' electron' + (AB.e === 1 ? '' : 's') + ' around it.');
        text('atState', AB.p === 0 && AB.e === 0 ? 'Add some particles' : net === 0 ? 'A neutral atom: the positive and negative charges cancel.' : net > 0 ? 'More positive charge than negative: not a neutral atom.' : 'More negative charge than positive: not a neutral atom.');
        var ac = net === 0 ? 0xffffff : net > 0 ? 0xff5a5a : 0x4a8cff; aura.material.color.setHex(ac); AB.dirty = false; }
      return { upd: function (dt, clock) {
        if (AB.dirty) layout(); var net = AB.p - AB.e;
        P.forEach(function (o, k) { var on = k < AB.p; o.g.visible = on; if (on) { o.g.position.lerp(o.tgt, Math.min(1, dt * 7)); o.g.position.x += Math.sin(clock * 9 + k) * 0.004; o.g.position.y += Math.cos(clock * 8 + k * 2) * 0.004; } });
        N.forEach(function (o, k) { var on = k < AB.n; o.g.visible = on; if (on) { o.g.position.lerp(o.tgt, Math.min(1, dt * 7)); o.g.position.x += Math.cos(clock * 9 + k) * 0.004; o.g.position.z += Math.sin(clock * 8 + k) * 0.004; } });
        E.forEach(function (o, k) { var on = k < AB.e; o.g.visible = on; o.ring.visible = on; var showF = on && AB.force; o.ar.visible = o.cn.visible = showF; if (!on) return; o.th += o.om * dt * 4.0; var p = o.u.clone().multiplyScalar(Math.cos(o.th) * o.R).addScaledVector(o.w, Math.sin(o.th) * o.R).add(C0); o.g.position.copy(p); o.hist.unshift(p.clone()); if (o.hist.length > TRN) o.hist.pop();
          if (showF) { var dir = C0.clone().sub(p).normalize(), a = p.clone().addScaledVector(dir, 0.3), b = p.clone().addScaledVector(dir, 0.95); bondTo(o.ar, a, b, 0.018); o.cn.position.copy(b).addScaledVector(dir, 0.1); o.cn.quaternion.setFromUnitVectors(V(0, 1, 0), dir); } });
        E.forEach(function (o, k) { for (var j = 0; j < TRN; j++) { var hp = o.hist[j]; if (k < AB.e && hp) tr.set(k * TRN + j, hp, 0.07 * (1 - j / TRN)); else tr.set(k * TRN + j, C0, 0.0001); } }); tr.done(); cloud.scale.setScalar(5 + AB.e * 0.6 + nR); cloud.material.opacity = 0.08 + 0.012 * AB.e;
        aura.position.copy(C0); aura.scale.setScalar(3 + nR * 1.4 + 0.2 * Math.sin(clock * 3)); aura.material.opacity = net === 0 ? 0.0 : 0.4 + 0.1 * Math.sin(clock * 4);
        setLive(v, AB.p + ' p \u00b7 ' + AB.n + ' n \u00b7 ' + AB.e + ' e  \u00b7  Net charge: ' + (net > 0 ? '+' + net : net)); } };
    }
    function loadAt() { AB.S = buildAt(); }
    $$('[data-at]').forEach(function (b) { b.onclick = function () { var q = ATP[+b.dataset.at]; AB.p = q[0]; AB.n = q[1]; AB.e = q[2]; AB.dirty = true; pressed('at', b.dataset.at); }; });
    [['P', 'p', MP], ['N', 'n', MN], ['E', 'e', ME]].forEach(function (c) { $('#at' + c[0] + 'm').onclick = function () { AB[c[1]] = Math.max(0, AB[c[1]] - 1); AB.dirty = true; pressed('at', '-1'); }; $('#at' + c[0] + 'p').onclick = function () { AB[c[1]] = Math.min(c[2], AB[c[1]] + 1); AB.dirty = true; pressed('at', '-1'); }; });
    $('#atForce').onclick = function () { AB.force = !AB.force; toggle(this, AB.force, 'Pull on electrons'); };
    var atClock = 0;
    ATV.tick = function (dt) { if (!AB.S) return; atClock += dt; AB.S.upd(dt, atClock); ATV.group.rotation.set(0, 0, 0); ATV.prog(0); ATV.cap('Protons and neutrons are packed together in the nucleus. Electrons move around it.'); };
    ATV.setIntro('Add or remove particles · tap a particle · drag to rotate');
    ATV.lazy = loadAt;
    /* ═══ 3. CHARGES AND FORCES ═══ */
    var FOV = views.fo, FO = { a: 'e', b: 'p', d: 4.0, orbit: true, S: null }, KF = 6;
    function buildFo() {
      var v = FOV, a = FO.a, b = FO.b, A = PT[a], B = PT[b]; lay(v, -2.45); v.group.position.y = 0; v.elev(0.22); v.size(5.4);
      var ts = Math.min(A.m, B.m) > 1.5 ? 1 : (Math.max(A.m, B.m) > 1.5 && Math.min(A.m, B.m) < 0.01 ? 1 : 1);
      var mA = A.m * 1836.15, mB = B.m * 1836.15, sc2 = Math.min(mA, mB) > 5 ? 1836.15 : 1; var mAe = mA / sc2, mBe = mB / sc2;
      var cy = 1.0, ga = pcl(a, a === 'e' ? 1.7 : 1.3), gb = pcl(b, b === 'e' ? 1.7 : 1.3); v.group.add(ga); v.group.add(gb);
      var qq = A.q * B.q, TN = 260;
      function mkTrail(col) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(TN * 3), 3)); g.setDrawRange(0, 0); var l = new T.Line(g, new T.LineBasicMaterial({ color: col })); l.frustumCulled = false; v.group.add(l); return { g: g, l: l, n: 0 }; }
      var tA = mkTrail(A.c), tB = mkTrail(B.c);
      function mkArrow() { var s = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0xffd166 })), c = new T.Mesh(new T.ConeGeometry(0.1, 0.26, 12), s.material); v.group.add(s); v.group.add(c); return { s: s, c: c }; }
      var arA = mkArrow(), arB = mkArrow(), line = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: 0x5b8cf0, transparent: true, opacity: 0.5 })); v.group.add(line);
      var la = wplate(A.n, 3.4, hexc(A.c)); v.group.add(la); var lb = wplate(B.n, 3.4, hexc(B.c)); v.group.add(lb); var lf = wplate('Force', 2.4, '#ffd166'); v.group.add(lf);
      var rule = qq < 0 ? 'Opposite charges attract each other.' : qq > 0 ? 'Like charges repel each other.' : 'A neutral particle has no electric force on it.';
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + A.n + ' and ' + B.n + '</div><div><i style="background:' + hexc(A.c) + '"></i>' + A.n + ' (' + (A.q > 0 ? '+1' : A.q < 0 ? '\u22121' : '0') + ')</div>' + (a === b ? '' : '<div><i style="background:' + hexc(B.c) + '"></i>' + B.n + ' (' + (B.q > 0 ? '+1' : B.q < 0 ? '\u22121' : '0') + ')</div>') + '<div style="color:#ffd166">Yellow arrow: the force on each</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('foPair', A.n + ' and ' + B.n); text('foCharge', (A.q > 0 ? '+1' : A.q < 0 ? '\u22121' : '0') + ' and ' + (B.q > 0 ? '+1' : B.q < 0 ? '\u22121' : '0')); text('foRule', rule);
      text('foWhy', qq < 0 ? 'This is why electrons stay near the nucleus: the negative electron is pulled by the positive protons.' : qq > 0 ? 'Charges of the same sign push each other away, so the force grows weaker as they separate.' : 'With no charge there is no electric push or pull, so the particle moves on in a straight line.');
      var pa, pb, va, vb, t0, time = 0;
      function reset() { var d = FO.d; pa = V(d * mBe / (mAe + mBe) * (mAe < mBe ? 1 : 1), 0, 0); pa = V(d / 2, 0, 0); pb = V(-d / 2, 0, 0); va = V(0, 0, 0); vb = V(0, 0, 0);
        if (qq < 0 && FO.orbit) { var mu = mAe * mBe / (mAe + mBe), vr = Math.sqrt(KF * Math.abs(qq) / (mu * d)) * 0.92; va.set(0, vr * mBe / (mAe + mBe), 0); vb.set(0, -vr * mAe / (mAe + mBe), 0); }
        else if (qq === 0) { va.set(-0.9, 0, 0); vb.set(0.0, 0, 0); pa.y = 0.35; }
        tA.n = tB.n = 0; tA.g.setDrawRange(0, 0); tB.g.setDrawRange(0, 0); time = 0; }
      reset(); var tmpF = V(0, 0, 0);
      function force(out) { var d = pa.clone().sub(pb), r2 = d.lengthSq() + 0.1225, r = Math.sqrt(r2), mag = KF * qq / r2; out.copy(d).multiplyScalar(1 / Math.sqrt(d.lengthSq() + 1e-6)).multiplyScalar(mag); return mag; }
      function trailAdd(t, p) { var arr = t.g.attributes.position.array; if (t.n < TN) { arr[t.n * 3] = p.x; arr[t.n * 3 + 1] = p.y; arr[t.n * 3 + 2] = p.z; t.n++; } else { arr.copyWithin(0, 3); arr[(TN - 1) * 3] = p.x; arr[(TN - 1) * 3 + 1] = p.y; arr[(TN - 1) * 3 + 2] = p.z; } t.g.attributes.position.needsUpdate = true; t.g.setDrawRange(0, t.n); }
      function setArrow(ar, p, f) { var m = f.length(); if (m < 0.02) { ar.s.visible = ar.c.visible = false; return; } ar.s.visible = ar.c.visible = true; var L = clamp(m * 0.9, 0.35, 1.8), dir = f.clone().normalize(), s0 = p.clone().addScaledVector(dir, 0.35), s1 = p.clone().addScaledVector(dir, 0.35 + L); bondTo(ar.s, s0, s1, 0.03); ar.c.position.copy(s1).addScaledVector(dir, 0.12); ar.c.quaternion.setFromUnitVectors(V(0, 1, 0), dir); }
      var trAcc = 0;
      return { reset: reset, upd: function (dt) {
        var steps = 24, h = dt / steps * 1.0, k, F = V(0, 0, 0); time += dt;
        for (k = 0; k < steps; k++) { force(F); va.addScaledVector(F, h / mAe); vb.addScaledVector(F, -h / mBe); pa.addScaledVector(va, h); pb.addScaledVector(vb, h); }
        var mag = force(F); ga.position.set(pa.x, pa.y + cy, 0); gb.position.set(pb.x, pb.y + cy, 0);
        trAcc += dt; if (trAcc > 0.03) { trAcc = 0; trailAdd(tA, ga.position); trailAdd(tB, gb.position); }
        setArrow(arA, ga.position, F.clone()); setArrow(arB, gb.position, F.clone().multiplyScalar(-1));
        var r = pa.distanceTo(pb); bondTo(line, ga.position, gb.position, 0.008);
        la.position.set(pa.x, pa.y + cy + 0.75, 0); lb.position.set(pb.x, pb.y + cy + 0.75, 0); lf.position.set((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + cy - 0.55, 0); lf.visible = Math.abs(mag) > 0.02;
        text('foForce', Math.abs(mag) < 0.01 ? 'No force' : (qq < 0 ? 'Attraction' : 'Repulsion') + ': ' + Math.abs(mag).toFixed(2) + ' (distance ' + r.toFixed(1) + ')');
        setLive(v, 'Distance: ' + r.toFixed(1) + '  \u00b7  ' + (qq < 0 ? 'attraction' : qq > 0 ? 'repulsion' : 'no force'));
        if (time > 18 || r > 10 || pa.x > 6 || pa.x < -6) reset(); } };
    }
    function loadFo() { FO.S = buildFo(); }
    $$('[data-fa]').forEach(function (b) { b.onclick = function () { FO.a = b.dataset.fa; pressed('fa', FO.a); loadFo(); }; });
    $$('[data-fb]').forEach(function (b) { b.onclick = function () { FO.b = b.dataset.fb; pressed('fb', FO.b); loadFo(); }; });
    $('#foD').oninput = function () { FO.d = +this.value / 10; text('foDOut', FO.d.toFixed(1)); fillRange(this); if (FO.S) FO.S.reset(); }; fillRange($('#foD'));
    $('#foRe').onclick = function () { if (FO.S) FO.S.reset(); };
    $('#foOrb').onclick = function () { FO.orbit = !FO.orbit; toggle(this, FO.orbit, 'Sideways push'); if (FO.S) FO.S.reset(); };
    FOV.tick = function (dt) { if (!FO.S) return; FO.S.upd(Math.min(dt, 0.04)); FOV.group.rotation.set(0, 0, 0); FOV.prog(0);
      var q = PT[FO.a].q * PT[FO.b].q; FOV.cap(q < 0 ? 'Opposite charges attract. The light electron is pulled strongly while the heavy proton barely moves.' : q > 0 ? 'Like charges repel. Each one is pushed away from the other.' : 'A neutral particle feels no electric force from the other.'); };
    FOV.setIntro('Choose two particles · set the distance · watch the force');
    FOV.lazy = loadFo;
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
    /* ═══ 4. MASS BALANCE ═══ */
    var MSV = views.ms, MS = { ref: 'p', N: 1836, S: null }, MSM = { p: 1836.15, n: 1838.68 };
    function buildMs() {
      var v = MSV, i, ref = MS.ref, ML = MSM[ref]; lay(v, -2.45); v.group.position.y = 0; v.elev(0.2); v.size(6.2);
      var metal = new T.MeshPhysicalMaterial({ color: 0xc9d3e6, metalness: 0.85, roughness: 0.28, clearcoat: 0.6, envMapIntensity: 1.1 }), brass = new T.MeshPhysicalMaterial({ color: 0xd9a441, metalness: 0.8, roughness: 0.3, clearcoat: 0.6 });
      var base = new T.Mesh(new T.CylinderGeometry(1.6, 1.9, 0.3, 40), metal); base.position.set(0, -2.3, 0); base.castShadow = true; v.group.add(base);
      var pil = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 2.9, 20), metal); pil.position.set(0, -0.8, 0); pil.castShadow = true; v.group.add(pil);
      var PY = 0.7, beamG = new T.Group(); beamG.position.set(0, PY, 0); v.group.add(beamG);
      var beam = new T.Mesh(new T.BoxGeometry(7.2, 0.14, 0.3), brass); beam.castShadow = true; beamG.add(beam); var pv = new T.Mesh(ASPH, metal); pv.scale.setScalar(0.2); beamG.add(pv);
      var needle = new T.Mesh(new T.ConeGeometry(0.1, 0.9, 12), new T.MeshBasicMaterial({ color: 0xffd166 })); needle.position.set(0, 0.55, 0); beamG.add(needle);
      var pans = [-1, 1].map(function (s) { var g = new T.Group(); v.group.add(g); var bowl = new T.Mesh(new T.LatheGeometry([[0, 0], [0.95, 0.02], [1.25, 0.2], [1.3, 0.24]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 40), new T.MeshPhysicalMaterial({ color: 0xd9a441, metalness: 0.8, roughness: 0.3, side: T.DoubleSide })); bowl.castShadow = true; g.add(bowl);
        var st = [0, 1, 2].map(function (k) { var c = new T.Mesh(cylG, metal); v.group.add(c); return c; }); return { g: g, st: st, s: s }; });
      var gp = pcl(ref, 1.7); v.group.add(gp);
      var CAP = 2400, es = PSet(v, lowS, CAP, std(0xffffff, { roughness: 0.25, clearcoat: 1, emissive: 0x0a1a33 })), EP = [], dx = 0.11, dz = 0.095, layer = 0;
      es.m.castShadow = true; for (i = 0; i < CAP; i++) es.col(i, PT.e.c); es.done();
      while (EP.length < CAP) { var Rl = 1.18 - layer * 0.012, row = 0; for (var zz = -Rl; zz <= Rl && EP.length < CAP; zz += dz, row++) for (var xx = -Rl + (row % 2) * dx / 2; xx <= Rl && EP.length < CAP; xx += dx) if (xx * xx + zz * zz <= Rl * Rl) EP.push(V(xx, 0.07 + layer * 0.085 + 0.05, zz)); layer++; }
      var l1 = wplate('1 ' + PT[ref].n.toLowerCase(), 4.4, hexc(PT[ref].c)), l2 = wplate('Electrons', 4.4, hexc(PT.e.c)); v.group.add(l1); v.group.add(l2);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Weighing particles</div><div><i style="background:' + hexc(PT[ref].c) + '"></i>' + PT[ref].n + '</div><div><i style="background:' + hexc(PT.e.c) + '"></i>Electrons</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('msLeft', '1 ' + PT[ref].n.toLowerCase() + ': ' + (ref === 'p' ? '1.0073' : '1.0087') + ' u  (' + ML.toFixed(0) + ' electron masses)'); pressed('ms', ref);
      var th = 0, om = 0, shownN = -1;
      return { upd: function (dt) {
        var N = MS.N, MR = N, tgt = 0.36 * Math.tanh(5 * (ML - MR) / (ML + MR + 1e-6)), h = Math.min(dt, 0.04) / 6, k;
        for (k = 0; k < 6; k++) { om += (-34 * (th - tgt) - 3.6 * om) * h; th += om * h; }
        beamG.rotation.z = th; var Lh = 3.5, a = V(-Lh * Math.cos(th), PY - Lh * Math.sin(th) * -1 * -1, 0);
        pans.forEach(function (p, idx) { var ex = p.s * Lh * Math.cos(th), ey = PY + p.s * Lh * Math.sin(th), top = V(ex, ey, 0), hang = 1.7, pc = V(ex, ey - hang, 0); p.g.position.copy(pc); p.g.position.y -= 0.0;
          [-1, 0, 1].forEach(function (z, q) { var bt = V(ex + z * 0.0 + (q - 1) * 1.05 * 0.0, pc.y + 0.24, (q - 1) * 0.9), tp = top.clone(); tp.z = 0; bondTo(p.st[q], bt, tp, 0.012); }); });
        var pl = pans[0].g.position, pr = pans[1].g.position; gp.position.set(pl.x, pl.y + 0.24 + gp.userData.r, pl.z); gp.rotation.y += dt * 0.8;
        var n = Math.min(CAP, Math.round(N)); for (i = 0; i < CAP; i++) { if (i < n) es.set(i, EP[i].clone().add(V(pr.x, pr.y + 0.24, pr.z)), 0.045); else es.set(i, pr, 0.0001); } if (shownN !== n || true) { es.done(); shownN = n; }
        l1.position.set(pl.x, pl.y - 0.85, 0.8); l2.position.set(pr.x, pr.y - 0.85, 0.8); l1.visible = true;
        var diff = ML - MR, res = Math.abs(diff) < 0.5 ? 'Balanced: ' + N + ' electrons have the same mass as 1 ' + PT[ref].n.toLowerCase() + '.' : diff > 0 ? 'The ' + PT[ref].n.toLowerCase() + ' is heavier. About ' + Math.round(diff) + ' more electrons are needed.' : 'The electrons are heavier by about ' + Math.round(-diff) + ' electron masses.';
        text('msRight', N + ' electron' + (N === 1 ? '' : 's') + ': ' + (N / 1836.15).toFixed(4) + ' u'); text('msRes', res); text('msNote', 'It takes about ' + (ref === 'p' ? '1836' : '1839') + ' electrons to match the mass of one ' + PT[ref].n.toLowerCase() + '. So the mass of an atom is almost all in its nucleus.');
        setLive(v, N + ' electrons vs 1 ' + PT[ref].n.toLowerCase()); } };
    }
    function loadMs() { MS.S = buildMs(); }
    $$('[data-ms]').forEach(function (b) { b.onclick = function () { MS.ref = b.dataset.ms; loadMs(); }; });
    $$('[data-msn]').forEach(function (b) { b.onclick = function () { MS.N = Math.min(2400, +b.dataset.msn === -1 ? Math.round(MSM[MS.ref]) : +b.dataset.msn); $('#msN').value = MS.N; fillRange($('#msN')); text('msNOut', MS.N); }; });
    $('#msN').oninput = function () { MS.N = +this.value; text('msNOut', MS.N); fillRange(this); }; fillRange($('#msN'));
    MSV.tick = function (dt) { if (!MS.S) return; MS.S.upd(dt); MSV.group.rotation.set(0, 0, 0); MSV.prog(0); MSV.cap('The balance tips towards the heavier side. About 1836 electrons are needed to balance one proton.'); };
    MSV.setIntro('Drag the slider to add electrons · compare with a proton or a neutron');
    MSV.lazy = loadMs;
    /* ═══ 5. CHOOSE ═══ */
    var NM5 = ['Electron', 'Proton', 'Neutron'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'A beam of these particles bends strongly towards the positive plate.', pic: 'a beam in an electric field', vig: ['beam', -1], a: 0, why: 'Negative particles are attracted to the positive plate. Only the very light electron bends this much.' },
      { n: 'A beam of these particles bends slightly towards the negative plate.', pic: 'a beam in an electric field', vig: ['beam', 1], a: 1, why: 'Positive particles are attracted to the negative plate. A proton is about 1836 times heavier than an electron, so it bends only a little.' },
      { n: 'A beam of these particles passes straight between the plates.', pic: 'a beam in an electric field', vig: ['beam', 0], a: 2, why: 'A particle with no charge feels no force from the plates, so it goes straight. This is the neutron.' },
      { n: 'This particle moves around the nucleus.', pic: 'one particle is circled in an atom', vig: ['atom', 'out'], a: 0, why: 'Electrons move around the nucleus. Protons and neutrons stay inside it.' },
      { n: 'This particle is in the nucleus and has a positive charge.', pic: 'one particle is circled in an atom', vig: ['atom', 'nuc'], a: 1, why: 'The positive particle in the nucleus is the proton.' },
      { n: 'This particle is in the nucleus and has no charge.', pic: 'one particle is circled in an atom', vig: ['atom', 'nuc'], a: 2, why: 'The neutral particle in the nucleus is the neutron.' },
      { n: 'The mass of this particle is about 1/1836 of the mass of a proton.', pic: 'one particle is circled in an atom', vig: ['atom', 'out'], a: 0, why: 'The electron is by far the lightest of the three particles.' },
      { n: 'This particle was discovered by J. J. Thomson in cathode rays.', pic: 'a beam in an electric field', vig: ['beam', -1], a: 0, why: 'Thomson showed in 1897 that cathode rays are streams of negative particles, the electrons.' },
      { n: 'This particle was discovered by James Chadwick in 1932.', pic: 'a beam in an electric field', vig: ['beam', 0], a: 2, why: 'Chadwick discovered the neutron, which has no charge.' },
      { n: 'This particle was found by Goldstein in canal rays.', pic: 'a beam in an electric field', vig: ['beam', 1], a: 1, why: 'Canal rays are positive. They are made of protons when the gas is hydrogen.' }
    ];
    function vigQ(v, s, rr) {
      var G = new T.Group(); v.group.add(G); var grey = new T.MeshPhysicalMaterial({ color: 0x56627a, roughness: 0.3, clearcoat: 0.6, envMapIntensity: 0.5 }), kind = s.vig[0];
      if (kind === 'beam') { var q = s.vig[1], a = q < 0 ? 0.12 : q > 0 ? -0.03 : 0, pp = [1, -1].map(function (sg) { var p = new T.Mesh(new T.BoxGeometry(2.4, 0.06, 1.2), new T.MeshPhysicalMaterial({ color: 0x8c96a8, metalness: 0.9, roughness: 0.3, emissive: sg > 0 ? 0x7a2020 : 0x20407a, emissiveIntensity: 0.6 })); p.position.set(0.1, 0.1 + sg * 0.85, 0); G.add(p); var sy = symSprite(sg > 0 ? '+' : '\u2212', 0.7); sy.position.set(0.1, 0.1 + sg * 1.35, 0.5); G.add(sy); return p; });
        var scr = new T.Mesh(new T.CircleGeometry(1.4, 40), new T.MeshStandardMaterial({ color: 0x0b2a1c, emissive: 0x0a4a2a, emissiveIntensity: 0.6 })); scr.rotation.y = -Math.PI / 2; scr.position.set(4.6, 0.1, 0); G.add(scr); var gun = new T.Mesh(new T.BoxGeometry(0.5, 0.7, 0.7), metalQ()); gun.position.set(-4.4, 0.1, 0); G.add(gun);
        var N = 30, ps = PSet(v, lowS, N, std(0xffffff, { roughness: 0.3, emissive: 0x333322 })), spot = sprite(v, 0x7dffb0, 1.1, true); spot.visible = true; spot.material.opacity = 0.9; for (var i = 0; i < N; i++) ps.col(i, 0xffe9a8); ps.done(); var tmp = V(0, 0, 0);
        function yOf(x) { return a * 0.5 * Math.pow(clamp(x + 1.1, 0, 2.4), 2) + a * 2.4 * Math.max(0, x - 1.3); }
        return { upd: function (clock) { for (var j = 0; j < N; j++) { var u = (clock * 0.28 + j / N) % 1, x = -4.1 + u * 8.7; tmp.set(x, 0.1 + yOf(x), 0); ps.set(j, tmp, 0.075); } ps.done(); spot.position.set(4.62, 0.1 + yOf(4.6), 0); } }; }
      var nuc = [], el = [], i;
      [[0.12, 0.1, 0.05], [-0.12, -0.08, 0.1], [0.05, -0.12, -0.1], [-0.07, 0.12, -0.12]].forEach(function (p) { var m = new T.Mesh(ASPH, grey); m.scale.setScalar(0.32); m.position.set(p[0], p[1] + 0.2, p[2]); G.add(m); nuc.push(m); });
      for (i = 0; i < 3; i++) { var e = new T.Mesh(ASPH, grey); e.scale.setScalar(0.14); G.add(e); el.push({ m: e, th: i * 2.1, R: 1.8 + i * 0.5, tilt: i * 0.9 }); }
      var ring = new T.Mesh(new T.TorusGeometry(1, 0.04, 8, 48), new T.MeshBasicMaterial({ color: 0xffd166 })); ring.userData.ring = true; v.group.add(ring);
      return { upd: function (clock) { var tgt; el.forEach(function (o, k) { o.th += 0.02 * (2.0 - 0.5 * k) * (k % 2 ? -1 : 1); o.m.position.set(Math.cos(o.th) * o.R, 0.2 + Math.sin(o.th) * o.R * Math.sin(o.tilt) * 0.8, Math.sin(o.th) * o.R * Math.cos(o.tilt)); }); G.rotation.y = clock * 0.2;
        if (s.vig[1] === 'out') { tgt = el[0].m.position.clone(); ring.scale.setScalar(0.45); } else { tgt = nuc[0].position.clone(); ring.scale.setScalar(0.55); ring.scale.setScalar(0.85); tgt.set(0, 0.2, 0); ring.scale.setScalar(0.85); }
        ring.position.copy(tgt).applyAxisAngle(V(0, 1, 0), G.rotation.y); ring.position.add(G.position); } };
    }
    function metalQ() { return new T.MeshPhysicalMaterial({ color: 0x505866, metalness: 0.7, roughness: 0.4 }); }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Read the clue, look at the picture and choose the particle.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', 'In the picture: ' + s.pic); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) { var v = CV, rr = rnd(17 + Q.i * 5); lay(v, -2.45); v.size(s.vig[0] === 'beam' ? 6.4 : 5.4); v.elev(0.26); CC.S = vigQ(v, s, rr); v.key.innerHTML = '<div style="font-size:15px;color:#fff">Which particle?</div><div style="max-width:230px;font-size:12px">' + s.n + '</div>'; } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.cap(Q5.ans ? Q5.cur().why : 'Which particle is it? Use the clue and the picture.'); };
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
