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

  var views = {}, active = 'el';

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
    views.el = new View('el'); views.co = new View('co'); views.fs = new View('fs'); views.ed = new View('ed'); views.ch = new View('ch');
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

    function benchM(v, w, d) { var b = new T.Mesh(new T.BoxGeometry(w, 0.2, d), new T.MeshStandardMaterial({ color: 0x121a30, roughness: 0.55, metalness: 0.2, envMapIntensity: 0.25 })); b.position.set(0, -0.1, 0); b.receiveShadow = true; v.group.add(b); var e = new T.Mesh(new T.BoxGeometry(w + 0.04, 0.03, 0.03), new T.MeshBasicMaterial({ color: 0x5aa6ff })); e.position.set(0, -0.005, d / 2); v.group.add(e); return b; }
    function LiveLab(v, x, y, z, w, fg) { var cur = '', sp = null; this.set = function (t) { if (t === cur) return; cur = t; if (sp) { v.group.remove(sp); sp.material.map.dispose(); sp.material.dispose(); } sp = wplate(t, w, fg); sp.scale.multiplyScalar(1.3); sp.position.set(x, y, z); v.group.add(sp); }; }
    var BNDM = new T.MeshPhysicalMaterial({ color: 0xe9eef8, roughness: 0.2, metalness: 0.5, clearcoat: 0.6, envMapIntensity: 1.0 });
    /* atoms that move by spring and damping toward targets the caller sets; bonds fade in when asked */
    function Dance(parent, specs, bonds) {
      this.at = specs.map(function (s) { var mt = new T.MeshPhysicalMaterial({ color: s.c, roughness: 0.22, clearcoat: 0.8, emissive: s.c, emissiveIntensity: 0, envMapIntensity: 1.0 }), m = new T.Mesh(ASPH, mt); m.scale.setScalar(s.r); m.castShadow = true; if (s.info) m.userData.info = s.info; m.position.copy(s.p); parent.add(m); return { m: m, mt: mt, p: s.p.clone(), v: V(0, 0, 0), tg: s.p.clone() }; });
      this.bonds = bonds.map(function (b) { var m = new T.Mesh(cylG, BNDM); m.visible = false; parent.add(m); return { a: b[0], b: b[1], m: m, f: 0, tg: 0 }; });
      this.flash = 0; this.rb = 0.075;
      this.upd = function (dt, k, c) { k = k || 18; c = c || 5.2; var i, a, fl = this.flash; for (i = 0; i < this.at.length; i++) { a = this.at[i]; a.v.x += (k * (a.tg.x - a.p.x) - c * a.v.x) * dt; a.v.y += (k * (a.tg.y - a.p.y) - c * a.v.y) * dt; a.v.z += (k * (a.tg.z - a.p.z) - c * a.v.z) * dt; a.p.addScaledVector(a.v, dt); a.m.position.copy(a.p); a.mt.emissiveIntensity = fl * 0.7; }
        for (i = 0; i < this.bonds.length; i++) { var b = this.bonds[i]; b.f += (b.tg - b.f) * Math.min(1, dt * 7); b.m.visible = b.f > 0.04; if (b.m.visible) bondTo(b.m, this.at[b.a].p, this.at[b.b].p, this.rb * b.f); }
        this.flash = Math.max(0, fl - dt * 1.6); };
    }
    function ATM(s) { return { H: { c: 0xf2f2f2, r: 0.26, n: 'Hydrogen' }, C: { c: 0x4a566f, r: 0.4, n: 'Carbon' }, N: { c: 0x4f7cff, r: 0.36, n: 'Nitrogen' }, O: { c: 0xe5484d, r: 0.38, n: 'Oxygen' }, Fe: { c: 0x9aa3b2, r: 0.4, n: 'Iron' }, S: { c: 0xe8d020, r: 0.44, n: 'Sulfur' }, Cu: { c: 0xd9803a, r: 0.5, n: 'Copper' }, Au: { c: 0xf0c030, r: 0.5, n: 'Gold' } }[s]; }
    /* ═══ 1. ELEMENTS: one kind of atom ═══ */
    var ELV = views.el, EL = { k: 0, z: 0, auto: true, S: null, t: 0 };
    var ELD = [
      { n: 'Copper', s: 'Cu', z: 29, m: '63.5', c: 0xd9803a, t: 'lat', f: 'Cu', what: 'Copper is an element. Every atom in it is a copper atom.', use: 'Used for electric wires and water pipes.' },
      { n: 'Iron', s: 'Fe', z: 26, m: '55.8', c: 0x9aa3b2, t: 'lat', f: 'Fe', what: 'Iron is an element. Every atom in it is an iron atom.', use: 'Used to make nails, tools and steel.' },
      { n: 'Gold', s: 'Au', z: 79, m: '197.0', c: 0xf0c030, t: 'lat', f: 'Au', what: 'Gold is an element. Every atom in it is a gold atom.', use: 'Used for jewellery and coins.' },
      { n: 'Carbon', s: 'C', z: 6, m: '12.0', c: 0x4a566f, t: 'lat', f: 'C', what: 'Carbon is an element. Coal, graphite and diamond are all made only of carbon atoms.', use: 'Found in coal, pencil lead and diamond.' },
      { n: 'Oxygen', s: 'O', z: 8, m: '16.0', c: 0xe5484d, t: 'di', f: 'O\u2082', what: 'Oxygen gas is an element. Its molecules are two oxygen atoms joined, so all the atoms are still the same kind.', use: 'We breathe it. Fuels need it to burn.' },
      { n: 'Hydrogen', s: 'H', z: 1, m: '1.0', c: 0xf2f2f2, t: 'di', f: 'H\u2082', what: 'Hydrogen gas is an element. Its molecules are two hydrogen atoms joined, so all the atoms are the same kind.', use: 'The lightest element. Used as a fuel.' }];
    function tileSprite(d) {
      var c = document.createElement('canvas'); c.width = 300; c.height = 360; var g = c.getContext('2d'), col = '#' + ('000000' + d.c.toString(16)).slice(-6);
      g.fillStyle = '#0d1730'; g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.moveTo(26, 6); g.arcTo(294, 6, 294, 354, 26); g.arcTo(294, 354, 6, 354, 26); g.arcTo(6, 354, 6, 6, 26); g.arcTo(6, 6, 294, 6, 26); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#9fd0ff'; g.font = '700 38px system-ui'; g.textAlign = 'left'; g.fillText(String(d.z), 28, 62);
      g.fillStyle = '#ffffff'; g.font = '800 130px system-ui'; g.textAlign = 'center'; g.fillText(d.s, 150, 215);
      g.fillStyle = '#ffd166'; g.font = '700 40px system-ui'; g.fillText(d.n, 150, 282); g.fillStyle = '#9fb0cc'; g.font = '600 32px system-ui'; g.fillText(d.m, 150, 326);
      var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(1.5, 1.8, 1); sp.renderOrder = 10; sp.userData.label = true; return sp;
    }
    function buildEl() {
      var v = ELV, d = ELD[EL.k], i, j, k, rr = rnd(77 + EL.k * 13); lay(v, -2.9); v.group.position.y = 0; v.elev(0.2); v.size(4.6);
      var atoms = [], cy = 0.4, mols = [], M = new T.Group(); v.group.add(M);
      var am = new T.MeshPhysicalMaterial({ color: d.c, metalness: d.t === 'lat' && d.s !== 'C' ? 0.6 : 0, roughness: 0.28, clearcoat: 0.7, envMapIntensity: 1.1 });
      var info = d.t === 'lat' ? 'A ' + d.n.toLowerCase() + ' atom (' + d.s + '). Every atom in ' + d.n.toLowerCase() + ' is this same kind.' : 'One ' + d.n.toLowerCase() + ' atom, part of an ' + d.f + ' molecule. Both atoms in it are the same kind.';
      function atom(p, r) { var m = new T.Mesh(ASPH, am); m.scale.setScalar(r); m.position.copy(p); m.castShadow = true; m.userData.info = info; v.group.add(m); return m; }
      if (d.t === 'lat') { for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) for (k = 0; k < 4; k++) if ((i + j + k) % 2 === 0) { var b = V((i - 1.5) * 0.9, (j - 1.5) * 0.9 + cy, (k - 1.5) * 0.9); atoms.push({ m: atom(b, 0.5), b: b, r: 0.5, a: rr() * 6 }); } }
      else { var n = 7, R = 2.3; for (i = 0; i < n; i++) { var c, ok, tries = 0; do { c = V(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1); ok = c.lengthSq() <= 1; if (ok) { c.multiplyScalar(R); c.y += cy; for (j = 0; j < mols.length; j++) if (mols[j].c.distanceTo(c) < 1.5) ok = false; } tries++; } while (!ok && tries < 300); if (!ok) continue;
          var o = { c: c, v: V(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(1.2), ax: V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), w: (rr() - 0.5) * 3, q: new T.Quaternion(), a: [atom(c, 0.4), atom(c, 0.4)], bd: new T.Mesh(cylG, BNDM) }; o.q.setFromUnitVectors(V(1, 0, 0), o.ax); v.group.add(o.bd); mols.push(o); } }
      /* macro object */
      function mm(geo, col, met, rough, x, y, z) { var m = new T.Mesh(geo, new T.MeshPhysicalMaterial({ color: col, metalness: met, roughness: rough, clearcoat: 0.5, envMapIntensity: 1.3 })); m.position.set(x, y, z); m.castShadow = true; M.add(m); return m; }
      if (d.s === 'Cu') { mm(new T.BoxGeometry(2.3, 0.7, 1.1), 0xc8733a, 1, 0.26, 0, cy - 0.5, 0); mm(new T.BoxGeometry(2.0, 0.7, 1.0), 0xd9803a, 1, 0.22, 0.1, cy + 0.2, 0.05).rotation.y = 0.12; }
      if (d.s === 'Fe') { mm(new T.CylinderGeometry(0.1, 0.1, 2.8, 20), 0x7b828d, 1, 0.35, 0, cy, 0).rotation.z = 1.2; mm(new T.CylinderGeometry(0.26, 0.26, 0.1, 24), 0x7b828d, 1, 0.35, -1.0, cy + 1.2, 0).rotation.z = 1.2; mm(new T.CylinderGeometry(0.1, 0.1, 2.4, 20), 0x6e757f, 1, 0.38, 0.2, cy - 0.5, 0.5).rotation.z = 1.35; }
      if (d.s === 'Au') { var gb = mm(new T.CylinderGeometry(0.75, 1.1, 0.8, 4), 0xf0c030, 1, 0.18, 0, cy, 0); gb.rotation.y = Math.PI / 4; gb.scale.set(1.5, 1, 0.9); mm(new T.CylinderGeometry(0.5, 0.75, 0.55, 4), 0xe8b820, 1, 0.2, 0.5, cy + 0.65, 0.2).rotation.y = Math.PI / 4; }
      if (d.s === 'C') { var lump = mm(new T.DodecahedronGeometry(0.95, 1), 0x1c2028, 0.1, 0.5, 0, cy, 0); lump.scale.set(1.3, 0.9, 1.0); mm(new T.DodecahedronGeometry(0.55, 0), 0x252a33, 0.1, 0.45, 0.9, cy - 0.35, 0.4); mm(new T.CylinderGeometry(0.1, 0.1, 2.4, 6), 0x3a3f4a, 0.3, 0.3, -0.7, cy - 0.5, 0.9).rotation.z = 1.5; }
      if (d.t === 'di') { var gj = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 2.6, 40, 1, true), new T.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, depthWrite: false, side: T.DoubleSide })); gj.position.y = cy; M.add(gj); var lid = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, 0.14, 40), new T.MeshPhysicalMaterial({ color: 0x6a7280, metalness: 0.8, roughness: 0.3 })); lid.position.y = cy + 1.35; M.add(lid); var gb2 = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 2.45, 32), new T.MeshBasicMaterial({ color: d.s === 'O' ? 0xff9aa0 : 0xe8f0ff, transparent: true, opacity: 0.1, depthWrite: false })); gb2.position.y = cy; M.add(gb2); }
      var tile = tileSprite(d); tile.position.set(3.0, 1.2, 0.2); v.group.add(tile);
      var lb = wplate(d.n + ' (' + d.s + '): ' + (d.t === 'lat' ? 'one kind of atom' : 'one kind of atom, joined in pairs'), 5.8, '#ffd166'); lb.position.set(0, -1.75, 1.2); lb.scale.multiplyScalar(1.1); v.group.add(lb);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + d.n + ' (an element)</div><div><i style="background:#' + ('000000' + d.c.toString(16)).slice(-6) + '"></i>' + d.n + ' atom: the only kind here</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Tap an atom to read about it</div>';
      text('elName', d.n + ' (' + d.s + ')'); text('elKind', '1 kind of atom: ' + d.n.toLowerCase() + ' atoms only'); text('elNum', 'Atomic number ' + d.z + ': every ' + d.n.toLowerCase() + ' atom has ' + d.z + ' proton' + (d.z > 1 ? 's' : '') + '. Formula: ' + d.f); text('elWhy', d.what + ' ' + d.use);
      return { upd: function (dt, clock) {
        var z = EL.z, s = clamp((z - 12) / 70, 0, 1); s = s * s * (3 - 2 * s); var sc = 0.04 + 0.96 * s, vis = z > 8; M.scale.setScalar(1 + z / 28); M.visible = z < 48;
        if (d.t === 'lat') atoms.forEach(function (o) { o.m.visible = vis; o.m.position.set((o.b.x + Math.sin(clock * 9 + o.a) * 0.03) * sc, (o.b.y + Math.cos(clock * 7 + o.a * 2) * 0.03) * sc, (o.b.z + Math.cos(clock * 8 + o.a) * 0.03) * sc); o.m.scale.setScalar(o.r * sc); });
        else mols.forEach(function (o) { o.c.addScaledVector(o.v, dt); var dc = V(o.c.x, o.c.y - cy, o.c.z); if (dc.length() > 2.6) { var nrm = dc.normalize(), vn = o.v.dot(nrm); if (vn > 0) o.v.addScaledVector(nrm, -2 * vn); o.c.copy(nrm.multiplyScalar(2.6)); o.c.y += cy; } o.q.premultiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), o.w * dt)); o.q.premultiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), o.w * 0.6 * dt)); var ax = V(1, 0, 0).applyQuaternion(o.q).multiplyScalar(0.34);
          var a1 = o.c.clone().add(ax).multiplyScalar(sc), a2 = o.c.clone().sub(ax).multiplyScalar(sc); o.a[0].position.copy(a1); o.a[1].position.copy(a2); o.a[0].scale.setScalar(0.4 * sc); o.a[1].scale.setScalar(0.4 * sc); o.a[0].visible = o.a[1].visible = vis; o.bd.visible = vis; bondTo(o.bd, a1, a2, 0.13 * sc); });
        v.group.rotation.y += dt * 0.25; setLive(v, d.n + ' \u00b7 element'); } };
    }
    function loadEl() { EL.S = buildEl(); }
    $$('[data-el]').forEach(function (b) { b.onclick = function () { EL.k = +b.dataset.el; pressed('el', b.dataset.el); EL.S = buildEl(); }; });
    $('#elZ').oninput = function () { EL.z = +this.value; EL.auto = false; toggle($('#elAuto'), false, 'Auto zoom'); text('elZOut', this.value + ' %'); fillRange(this); }; fillRange($('#elZ'));
    $('#elAuto').onclick = function () { EL.auto = !EL.auto; toggle(this, EL.auto, 'Auto zoom'); };
    ELV.tick = function (dt) { if (!EL.S) return; if (EL.auto) { EL.t += dt; var ph0 = (EL.t % 14) / 14; EL.z = Math.round(100 * (ph0 < 0.15 ? 0 : ph0 < 0.5 ? (ph0 - 0.15) / 0.35 : ph0 < 0.85 ? 1 : 1 - (ph0 - 0.85) / 0.15)); var s = $('#elZ'); s.value = EL.z; fillRange(s); text('elZOut', EL.z + ' %'); }
      EL.S.upd(Math.min(dt, 0.05), performance.now() / 1000); ELV.prog(EL.z / 100); ELV.cap(EL.z < 30 ? 'This is how the element looks to the eye.' : 'Zoomed in: every atom is the same kind. That is what makes it an element.'); };
    ELV.setIntro('Choose an element \u00b7 zoom in with the slider \u00b7 tap an atom');
    ELV.lazy = loadEl;

    /* ═══ 2. COMPOUNDS: atoms join in a fixed ratio ═══ */
    var COV = views.co, CO = { k: 0, comb: 0, auto: true, S: null, t: 0 };
    var COD = [
      { n: 'Water', f: 'H\u2082O', mol: [['O', 0, 0.12, 0], ['H', -0.62, -0.42, 0], ['H', 0.62, -0.42, 0]], bd: [[0, 1], [0, 2]], cnt: 4, ratio: '2 hydrogen atoms : 1 oxygen atom', mass: 'Mass ratio H : O = 1 : 8', pr: 'Hydrogen and oxygen are gases. Water is a liquid.' },
      { n: 'Carbon dioxide', f: 'CO\u2082', mol: [['C', 0, 0, 0], ['O', -1.0, 0, 0], ['O', 1.0, 0, 0]], bd: [[0, 1], [0, 2]], cnt: 3, ratio: '1 carbon atom : 2 oxygen atoms', mass: 'Mass ratio C : O = 3 : 8', pr: 'Carbon is a black solid. Carbon dioxide is a colourless gas.' },
      { n: 'Ammonia', f: 'NH\u2083', mol: [['N', 0, 0.22, 0], ['H', 0.8, -0.25, 0], ['H', -0.4, -0.25, 0.7], ['H', -0.4, -0.25, -0.7]], bd: [[0, 1], [0, 2], [0, 3]], cnt: 3, ratio: '1 nitrogen atom : 3 hydrogen atoms', mass: 'Mass ratio N : H = 14 : 3', pr: 'Nitrogen and hydrogen are odourless gases. Ammonia has a sharp smell.' },
      { n: 'Methane', f: 'CH\u2084', mol: [['C', 0, 0, 0], ['H', 0.65, 0.65, 0.65], ['H', 0.65, -0.65, -0.65], ['H', -0.65, 0.65, -0.65], ['H', -0.65, -0.65, 0.65]], bd: [[0, 1], [0, 2], [0, 3], [0, 4]], cnt: 3, ratio: '1 carbon atom : 4 hydrogen atoms', mass: 'Mass ratio C : H = 3 : 1', pr: 'Methane is the gas in cooking gas and biogas.' }];
    function buildCo() {
      var v = COV, d = COD[CO.k], i, j, rr = rnd(555 + CO.k * 7), specs = [], bonds = [], slots = d.cnt === 4 ? [[-1.2, 1.1], [1.2, 1.1], [-1.2, -0.6], [1.2, -0.6]] : [[-1.3, 1.0], [1.3, 1.0], [0, -0.7]], na = d.mol.length, homes = [];
      lay(v, -2.2); v.group.position.y = 0; v.elev(0.2); v.size(4.5);
      for (i = 0; i < d.cnt; i++) for (j = 0; j < na; j++) { var a = ATM(d.mol[j][0]), h = V((rr() - 0.5) * 6.2, (rr() - 0.5) * 3.4 + 0.2, (rr() - 0.5) * 2.6); homes.push(h); specs.push({ c: a.c, r: a.r, p: h, info: a.n + ' atom (' + d.mol[j][0] + '). Tap Combine to see it join other atoms.' }); }
      d.bd.forEach(function (b) { for (i = 0; i < d.cnt; i++) bonds.push([i * na + b[0], i * na + b[1]]); });
      var D = new Dance(v.group, specs, bonds), ph = homes.map(function () { return [rr() * 6, rr() * 6, rr() * 6, 0.5 + rr() * 0.6]; }), prev = 0, settled = 0;
      var lab = new LiveLab(v, 0, -1.9, 1.3, 4.2, '#ffd166'), pl = d.mol.map(function (m) { return m[0]; });
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">' + d.n + '</div><div style="max-width:240px;font-size:12px">Free atoms drift about. When they combine they form molecules, always in the same ratio.</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      text('coName', d.n + ' (' + d.f + ')'); text('coRatio', d.ratio + ' (always the same)'); text('coMass', d.mass); text('coPr', d.pr);
      return { upd: function (dt, clock) {
        var comb = CO.comb, ang = clock * 0.5, n = 0;
        for (i = 0; i < d.cnt; i++) { var sl = slots[i], cs = Math.cos(ang + i), sn = Math.sin(ang + i); for (j = 0; j < na; j++) { var q = d.mol[j], x = q[1] * cs + q[3] * sn, z = -q[1] * sn + q[3] * cs, A = D.at[i * na + j], p = ph[i * na + j];
            if (comb) A.tg.set(sl[0] + x, sl[1] + q[2], z); else A.tg.set(homes[i * na + j].x + Math.sin(clock * p[3] + p[0]) * 0.5, homes[i * na + j].y + Math.cos(clock * p[3] * 0.8 + p[1]) * 0.4, homes[i * na + j].z + Math.sin(clock * p[3] * 0.6 + p[2]) * 0.4);
            if (comb && A.p.distanceTo(A.tg) < 0.3) n++; } }
        D.bonds.forEach(function (b) { b.tg = comb && D.at[b.a].p.distanceTo(D.at[b.a].tg) < 0.3 && D.at[b.b].p.distanceTo(D.at[b.b].tg) < 0.3 ? 1 : 0; });
        var allIn = n === d.cnt * na; if (allIn && !settled) { D.flash = 1; } settled = allIn ? 1 : 0; D.upd(dt, comb ? 16 : 4, comb ? 5 : 1.6);
        lab.set(comb ? (allIn ? d.cnt + ' molecules of ' + d.f : 'Atoms rushing together\u2026') : 'Free atoms: not joined');
        text('coState', comb ? (allIn ? 'The atoms are joined into molecules of ' + d.n.toLowerCase() + '.' : 'The atoms are moving together.') : 'These are separate atoms. No compound yet.');
        setLive(v, comb ? d.n + ' \u00b7 compound' : 'Free atoms'); v.group.rotation.set(0, 0, 0); COV.cap(comb ? 'A compound has atoms of different elements joined in a fixed ratio.' : 'These are atoms of different elements. They are not joined yet.'); } };
    }
    function loadCo() { CO.S = buildCo(); }
    $$('[data-co]').forEach(function (b) { b.onclick = function () { CO.k = +b.dataset.co; CO.comb = 0; CO.t = 0; pressed('co', b.dataset.co); CO.S = buildCo(); }; });
    $('#coGo').onclick = function () { CO.comb = 1; CO.auto = false; toggle($('#coAuto'), false, 'Auto demo'); };
    $('#coSep').onclick = function () { CO.comb = 0; CO.auto = false; toggle($('#coAuto'), false, 'Auto demo'); };
    $('#coAuto').onclick = function () { CO.auto = !CO.auto; toggle(this, CO.auto, 'Auto demo'); CO.t = 0; };
    COV.tick = function (dt) { if (!CO.S) return; if (CO.auto) { CO.t += dt; var c = CO.t % 14; CO.comb = c > 3 && c < 11 ? 1 : 0; if (CO.t > 56) { CO.t = 0; CO.k = (CO.k + 1) % 4; pressed('co', String(CO.k)); CO.S = buildCo(); } } CO.S.upd(Math.min(dt, 0.05), performance.now() / 1000); COV.prog(CO.comb); };
    COV.setIntro('Press Combine \u00b7 choose a compound \u00b7 tap an atom');
    COV.lazy = loadCo;
    /* ═══ 3. MIXTURE OR COMPOUND: iron + sulfur ═══ */
    var FSV = views.fs, FS = { st: 0, tt: 0, auto: true, S: null, flash: 0 };
    var FST = [
      { s: 'Step 1: grey iron filings and yellow sulfur powder. Each is an element.', m: 'Not tested yet.', p: 'Iron is grey and magnetic. Sulfur is yellow and not magnetic.', w: 'Iron (Fe) and sulfur (S) are both elements. Each is made of only one kind of atom.' },
      { s: 'Step 2: stir the two powders together. This makes a mixture.', m: 'Not tested yet.', p: 'You can still see grey iron and yellow sulfur in the mixture.', w: 'In a mixture the substances are only mixed. No new substance is made.' },
      { s: 'Step 3: hold a magnet over the mixture.', m: 'The magnet pulls out the iron. The sulfur stays behind.', p: 'Each substance in a mixture keeps its own properties, so the iron is still magnetic.', w: 'A mixture can be separated by a simple physical method such as a magnet.' },
      { s: 'Step 4: heat the mixture strongly. It glows red.', m: 'Heating is not a test. Watch the powder change.', p: 'The grey and yellow powders turn into one dark solid.', w: 'The iron and sulfur atoms join in a fixed ratio of 1 : 1 and form a new substance, iron sulfide (FeS). Heat is needed to start this.' },
      { s: 'Step 5: test the cooled dark product with the magnet.', m: 'Nothing sticks. The product is not magnetic.', p: 'Iron sulfide is dark grey and not magnetic. It has different properties from iron and from sulfur.', w: 'This is a compound. Its properties are different from the elements in it, and a magnet cannot separate them.' }];
    var FSD = [3.5, 5, 9.5, 11.5, 9.5];
    function buildFs() {
      var v = FSV, i, j, rr = rnd(2468); lay(v, -1.5); v.group.position.y = -1.5; v.elev(0.3); v.size(4.0);
      benchM(v, 9.2, 3.2);
      var metal = new T.MeshStandardMaterial({ color: 0x2c3342, roughness: 0.4, metalness: 0.8 });
      for (i = 0; i < 3; i++) { var a = i * 2.094 + 0.5, lg = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.3, 10), metal); lg.position.set(Math.cos(a) * 1.2, 0.65, Math.sin(a) * 1.2); lg.rotation.set(Math.sin(a) * 0.07, 0, -Math.cos(a) * 0.07); v.group.add(lg); }
      var ring = new T.Mesh(new T.TorusGeometry(1.32, 0.05, 10, 48), metal); ring.rotation.x = Math.PI / 2; ring.position.y = 1.3; v.group.add(ring);
      var gz = new T.Mesh(new T.CircleGeometry(1.3, 40), new T.MeshBasicMaterial({ color: 0x8a93a6, transparent: true, opacity: 0.3, wireframe: false, side: T.DoubleSide, depthWrite: false })); gz.rotation.x = -Math.PI / 2; gz.position.y = 1.3; v.group.add(gz);
      var prof = [[0, 0], [0.6, 0.015], [0.95, 0.09], [1.15, 0.24], [1.22, 0.38], [1.25, 0.4]].map(function (p) { return new T.Vector2(p[0], p[1]); });
      var dish = new T.Mesh(new T.LatheGeometry(prof, 48), new T.MeshPhysicalMaterial({ color: 0xb9b5aa, roughness: 0.45, clearcoat: 0.5, side: T.DoubleSide, envMapIntensity: 0.5 })); dish.position.y = 1.33; dish.castShadow = true; dish.receiveShadow = true; v.group.add(dish);
      var bb = new T.Mesh(new T.CylinderGeometry(0.34, 0.4, 0.14, 24), metal); bb.position.y = 0.07; v.group.add(bb); var bt = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.85, 14), new T.MeshStandardMaterial({ color: 0xb8bcc6, metalness: 0.9, roughness: 0.3 })); bt.position.y = 0.55; v.group.add(bt); var bc = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.2, 14), metal); bc.position.y = 0.42; v.group.add(bc);
      var fl1 = new T.Mesh(new T.ConeGeometry(0.2, 0.75, 16, 1, true), new T.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })), fl2 = new T.Mesh(new T.ConeGeometry(0.1, 0.4, 14, 1, true), new T.MeshBasicMaterial({ color: 0x6aa8ff, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      fl1.position.y = 1.33; fl2.position.y = 1.15; fl1.visible = fl2.visible = false; v.group.add(fl1); v.group.add(fl2);
      var glow = glowAt(v, 0xff5a1a, 3.4, 0); glow.position.set(0, 1.55, 0);
      /* magnet */
      var MG = new T.Group(), mb = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 0.16, 40), new T.MeshPhysicalMaterial({ color: 0x2a6bff, metalness: 0.5, roughness: 0.3, clearcoat: 0.8 })), mt2 = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 0.16, 40), new T.MeshPhysicalMaterial({ color: 0xe5352f, metalness: 0.5, roughness: 0.3, clearcoat: 0.8 })); mb.position.y = -0.08; mt2.position.y = 0.08; MG.add(mb); MG.add(mt2);
      var rod = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 6, 8), metal); rod.position.y = 3.15; MG.add(rod); var ml = wplate('Magnet', 1.6, '#ffffff'); ml.position.set(0, 0.45, 1.15); MG.add(ml); v.group.add(MG);
      var stir = new T.Mesh(cylG, new T.MeshPhysicalMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.55, clearcoat: 1 })); stir.visible = false; v.group.add(stir);
      /* grains */
      var NF = 110, NS = 110, NG = NF + NS, gr = [], GF = 1.4;
      function inDisc(R, half) { var a, r, x, z; do { a = rr() * 6.283; r = Math.sqrt(rr()) * R; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (half && (half < 0 ? x > -0.08 : x < 0.08)); return [x, z]; }
      for (i = 0; i < NG; i++) { var fe = i < NF, sh = inDisc(0.92, fe ? -1 : 1), mx = inDisc(0.92, 0), rm = Math.hypot(mx[0], mx[1]) * 0.55;
        gr.push({ fe: fe, r: 0.06 + rr() * 0.025, p: V(sh[0], GF + rr() * 0.07, sh[1]), v: V(0, 0, 0), sep: V(sh[0], GF + rr() * 0.07, sh[1]), mix: V(mx[0], GF + rr() * 0.07, mx[1]), mound: V(mx[0] * 0.55, GF + 0.02 + 0.3 * Math.max(0, 1 - rm * rm / 0.26) + rr() * 0.05, mx[1] * 0.55), rot: V(rr() * 6, rr() * 6, rr() * 6), stuck: false, off: V(0, 0, 0), jit: rr() * 6 }); }
      var gm = new T.InstancedMesh(grainG, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.15, envMapIntensity: 0.35 }), NG); gm.instanceMatrix.setUsage(T.DynamicDrawUsage); gm.castShadow = true; gm.frustumCulled = false; gm.setColorAt(0, new T.Color(1, 1, 1)); v.group.add(gm);
      var cFe = new T.Color(0x4b5058), cS = new T.Color(0xb89c10), cP = new T.Color(0x141519), tmpc = new T.Color(), hotC = new T.Color(2.3, 0.4, 0.05), dd = new T.Object3D();
      /* lens: atoms */
      var LG = new T.Group(); LG.position.set(3.6, 3.3, 0); v.group.add(LG);
      var bub = new T.Mesh(new T.SphereGeometry(1.2, 40, 28), new T.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.1, roughness: 0.02, clearcoat: 1, depthWrite: false, envMapIntensity: 1.6 })); LG.add(bub);
      var specs = [], bonds = [], homes = [], phs = [];
      for (i = 0; i < 5; i++) { var hf = V((rr() - 0.5) * 1.3, (rr() - 0.5) * 1.3, (rr() - 0.5) * 1.0), hs = V((rr() - 0.5) * 1.3, (rr() - 0.5) * 1.3, (rr() - 0.5) * 1.0); specs.push({ c: 0x9aa3b2, r: 0.27, p: hf, info: 'Iron atom (Fe)' }); specs.push({ c: 0xe8d020, r: 0.31, p: hs, info: 'Sulfur atom (S)' }); homes.push(hf, hs); phs.push([rr() * 6, rr() * 6, rr() * 6, 0.6 + rr() * 0.6], [rr() * 6, rr() * 6, rr() * 6, 0.6 + rr() * 0.6]); bonds.push([i * 2, i * 2 + 1]); }
      var LD = new Dance(LG, specs, bonds); LD.rb = 0.06; var lcomb = 0, wasComb = 0;
      var l1 = wplate('Atoms, magnified', 2.6, '#ffd166'); l1.position.set(0, 1.55, 0.2); l1.scale.multiplyScalar(1.1); LG.add(l1); var lt = new LiveLab(v, 3.6, 1.95, 0.4, 2.3, '#9fd0ff');
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Iron + sulfur</div><div><i style="background:#7d838d"></i>Iron filings</div><div><i style="background:#e8d020"></i>Sulfur powder</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      function mDown(tt) { return tt < 0 ? 5 : tt < 1.8 ? 5 - (5 - 2.21) * sm(tt / 1.8) : tt < 5.6 ? 2.21 : tt < 7.6 ? 2.21 + (3.7 - 2.21) * sm((tt - 5.6) / 2) : 3.7; }
      function initStage(k) { FS.tt = 0; gr.forEach(function (g) { g.stuck = false; g.v.set(0, 0, 0); g.p.copy(k === 0 || k === 1 ? g.sep : k === 4 ? g.mound : g.mix); }); }
      var S = { init: initStage, nStuck: 0 };
      S.upd = function (dt, clock) {
        var k = FS.st, tt = FS.tt += dt, myM = 5, conv = k === 4 ? 1 : 0, hf2 = 0, flame = false, stuckN = 0, i, g;
        if (k === 1) { var u = clamp(tt / 4, 0, 1), ang = 9 * Math.sin(Math.PI * u), ca = Math.cos(ang), sa = Math.sin(ang); gr.forEach(function (g2) { var x = g2.sep.x + (g2.mix.x - g2.sep.x) * sm(u), z = g2.sep.z + (g2.mix.z - g2.sep.z) * sm(u); g2.p.set(x * ca - z * sa, GF + 0.02 + (g2.sep.y - GF) * (1 - u) + (g2.mix.y - GF) * u + 0.05 * Math.sin(Math.PI * u), x * sa + z * ca); }); }
        if (k === 2 || k === 4) { myM = mDown(tt); var mfy = myM - 0.16;
          for (i = 0; i < NG; i++) { g = gr[i]; if (!(k === 2 && g.fe)) continue; if (g.stuck) { g.p.set(g.off.x, myM - 0.2 - g.off.y, g.off.z); stuckN++; continue; }
            var px = clamp(g.p.x, -1.0, 1.0), pz = clamp(g.p.z, -1.0, 1.0), rl = Math.hypot(px, pz); if (rl > 1.0) { px *= 1.0 / rl; pz *= 1.0 / rl; }
            var dx = px - g.p.x, dy = mfy - g.p.y, dz = pz - g.p.z, d2 = dx * dx + dy * dy + dz * dz, ft = 11 / Math.pow(d2 + 0.1, 1.5) * (myM < 4.6 ? 1 : 0), sub = dt / 2;
            for (var q = 0; q < 2; q++) { g.v.x += ft * dx * sub; g.v.y += (ft * dy - 9.8) * sub; g.v.z += ft * dz * sub; g.v.multiplyScalar(1 - 0.5 * sub); g.p.addScaledVector(g.v, sub); if (g.p.y < GF && Math.hypot(g.p.x, g.p.z) < 1.1) { g.p.y = GF; if (g.v.y < 0) { g.v.y *= -0.15; g.v.x *= 0.7; g.v.z *= 0.7; } } }
            if (g.p.y > myM - 0.34 && Math.hypot(g.p.x, g.p.z) < 1.12) { g.stuck = true; var a2 = rr() * 6.283, r2 = Math.sqrt(rr()) * 0.95; g.off.set(Math.cos(a2) * r2, rr() * 0.1, Math.sin(a2) * r2); } }
          FS.tt = tt; }
        if (k === 3) { var heatU = ph(tt, 2.2, 5.2); hf2 = (tt < 1 ? 0 : tt < 3.4 ? ph(tt, 1, 3.4) : tt < 6.8 ? 1 : 1 - ph(tt, 6.8, 11)); flame = tt > 1 && tt < 6.8; conv = sm(ph(tt, 3.4, 6));
          gr.forEach(function (g2) { g2.p.set(g2.mix.x + (g2.mound.x - g2.mix.x) * sm(heatU) + Math.sin(clock * 20 + g2.jit) * 0.012 * hf2, g2.mix.y + (g2.mound.y - g2.mix.y) * sm(heatU) + Math.abs(Math.sin(clock * 17 + g2.jit * 2)) * 0.03 * hf2 * (1 - heatU * 0.5), g2.mix.z + (g2.mound.z - g2.mix.z) * sm(heatU) + Math.cos(clock * 19 + g2.jit) * 0.012 * hf2); }); }
        S.nStuck = stuckN;
        for (i = 0; i < NG; i++) { g = gr[i]; dd.position.copy(g.p); dd.rotation.set(g.rot.x, g.rot.y, g.rot.z); dd.scale.setScalar(g.r * (k === 3 || k === 4 ? 1.0 - 0.1 * conv : 1)); dd.updateMatrix(); gm.setMatrixAt(i, dd.matrix); tmpc.copy(g.fe ? cFe : cS).lerp(cP, conv); if (hf2 > 0) { tmpc.lerp(hotC, hf2 * 0.92); tmpc.multiplyScalar(0.75 + 0.25 * Math.sin(g.jit + clock * 9)); } gm.setColorAt(i, tmpc); }
        gm.instanceMatrix.needsUpdate = true; gm.instanceColor.needsUpdate = true;
        MG.position.set(0, myM, 0); fl1.visible = fl2.visible = flame; if (flame) { var fk = 1 + 0.12 * Math.sin(clock * 30) + 0.08 * Math.sin(clock * 47); fl1.scale.set(fk, 1 + 0.15 * Math.sin(clock * 22), fk); fl2.scale.set(fk, 1 + 0.1 * Math.sin(clock * 31), fk); } glow.material.opacity = 0.6 * hf2;
        stir.visible = k === 1 && tt < 4.4; if (stir.visible) { var sa2 = tt * 4.5; bondTo(stir, V(Math.cos(sa2) * 0.55, 1.42, Math.sin(sa2) * 0.55), V(Math.cos(sa2) * 0.95, 3.0, Math.sin(sa2) * 0.95), 0.045); }
        var joined = (k === 3 && tt > 4.4) || k === 4;
        LD.at.forEach(function (A, n) { var pr = n >> 1, isS = n & 1, p = phs[n], cx = Math.cos(pr * 1.256 + clock * 0.4) * 0.55, cz = Math.sin(pr * 1.256 + clock * 0.4) * 0.55;
          if (joined) A.tg.set(cx + (isS ? 0.22 : -0.22) * Math.cos(clock * 0.4), Math.sin(pr * 1.7) * 0.3 + (isS ? 0.22 : -0.22) * Math.sin(clock * 0.4), cz); else A.tg.set(homes[n].x + Math.sin(clock * p[3] + p[0]) * 0.28, homes[n].y + Math.cos(clock * p[3] * 0.8 + p[1]) * 0.28, homes[n].z + Math.sin(clock * p[3] * 0.6 + p[2]) * 0.22); });
        LD.bonds.forEach(function (b) { b.tg = joined && LD.at[b.a].p.distanceTo(LD.at[b.a].tg) < 0.3 ? 1 : 0; }); if (joined && !wasComb) LD.flash = 1; wasComb = joined ? 1 : 0; LD.upd(dt, joined ? 14 : 4, joined ? 5 : 1.4);
        lt.set(joined ? 'Fe and S joined: FeS' : 'Fe and S separate');
        var T0 = FST[k], res = T0.m; if (k === 2) res = stuckN > NF * 0.6 ? T0.m : 'The magnet is pulling at the iron\u2026'; if (k === 3) res = tt > 7 ? 'Cooled. The powder is now one dark solid.' : T0.m;
        text('fsStep', T0.s); text('fsMag', res); text('fsProp', T0.p); text('fsWhy', T0.w); setLive(v, 'Step ' + (k + 1) + ' of 5 \u00b7 ' + ['Elements', 'Mixture', 'Magnet test', 'Heating', 'Compound'][k]);
        FSV.prog((k + clamp(tt / FSD[k], 0, 1)) / 5); FSV.cap(['Iron and sulfur are two different elements.', 'Mixed, but each is still itself.', k === 2 ? 'The magnet separates the iron from the mixture.' : '', 'Heating makes the atoms combine into a new substance.', 'The new substance, iron sulfide, is not magnetic.'][k] || ' ');
      };
      initStage(FS.st); return S;
    }
    function loadFs() { FS.S = buildFs(); }
    function fsGo(k) { FS.st = k; pressed('fs', String(k)); if (FS.S) FS.S.init(k); }
    $$('[data-fs]').forEach(function (b) { b.onclick = function () { FS.auto = false; toggle($('#fsAuto'), false, 'Auto story'); fsGo(+b.dataset.fs); }; });
    $('#fsNext').onclick = function () { FS.auto = false; toggle($('#fsAuto'), false, 'Auto story'); fsGo((FS.st + 1) % 5); };
    $('#fsAuto').onclick = function () { FS.auto = !FS.auto; toggle(this, FS.auto, 'Auto story'); };
    FSV.tick = function (dt) { if (!FS.S) return; if (FS.auto && FS.tt > FSD[FS.st]) fsGo((FS.st + 1) % 5); FS.S.upd(Math.min(dt, 0.05), performance.now() / 1000); FSV.group.rotation.set(0, 0, 0); };
    FSV.setIntro('Mix \u00b7 test with the magnet \u00b7 heat \u00b7 test again');
    FSV.lazy = loadFs;
    /* ═══ 4. BREAK A COMPOUND: electrolysis of water ═══ */
    var EDV = views.ed, ED = { V: 9, auto: true, S: null, gH: 0, gO: 0, ph: 0, at: 0, test: null, rebuild: false };
    function buildEd() {
      var v = EDV, i, rr = rnd(1357); lay(v, -2.2); v.group.position.set(0.7, -2.05, 0); v.elev(0.22); v.size(5.4);
      benchM(v, 9.0, 4.4);
      var TX = [-2.0, 2.0], R = 0.46, YB = 0.4, YT = 3.7, LV0 = 3.5, MLH = 2.4 / 20;
      var glassM2 = new T.MeshPhysicalMaterial({ color: 0xe6f3ff, transparent: true, opacity: 0.13, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.8, depthWrite: false, side: T.DoubleSide });
      var tr = new T.Mesh(new T.BoxGeometry(6.8, 1.1, 2.1), glassM2); tr.position.y = 0.55; v.group.add(tr);
      var wt = new T.Mesh(new T.BoxGeometry(6.7, 0.86, 2.0), new T.MeshPhysicalMaterial({ color: 0x2f7fe0, transparent: true, opacity: 0.4, roughness: 0.05, clearcoat: 1, depthWrite: false, envMapIntensity: 0.6 })); wt.position.y = 0.45; v.group.add(wt);
      var tubes = [], wmat = new T.MeshPhysicalMaterial({ color: 0x1f6fd8, transparent: true, opacity: 0.62, roughness: 0.05, clearcoat: 1, depthWrite: false, envMapIntensity: 0.5 });
      TX.forEach(function (x, k) {
        var w = new T.Mesh(new T.CylinderGeometry(R, R, YT - YB, 40, 1, true), glassM2); w.position.set(x, (YT + YB) / 2, 0); v.group.add(w);
        var dome = new T.Mesh(new T.SphereGeometry(R, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassM2); dome.position.set(x, YT, 0); v.group.add(dome);
        var cap = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 0.22, 16), new T.MeshStandardMaterial({ color: 0x6a7280, metalness: 0.8, roughness: 0.3 })); cap.position.set(x, YT + R + 0.05, 0); v.group.add(cap);
        var lq = new T.Mesh(cylG, wmat); v.group.add(lq); var gas = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: k === 0 ? 0xbfefff : 0xffb0b8, transparent: true, opacity: 0.14, depthWrite: false })); v.group.add(gas);
        var el = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.9, 12), new T.MeshStandardMaterial({ color: 0xc8ccd6, metalness: 1, roughness: 0.2 })); el.position.set(x, 0.55, 0); v.group.add(el);
        for (var q = 0; q <= 8; q++) { var tk = new T.Mesh(new T.BoxGeometry(q % 2 ? 0.16 : 0.26, 0.012, 0.012), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); tk.position.set(x + R * 0.1, LV0 - q * (2.4 / 8) , R * 0.99); v.group.add(tk); }
        var lab = wplate(k === 0 ? 'Hydrogen H\u2082 (\u2212)' : 'Oxygen O\u2082 (+)', 2.6, k === 0 ? '#9fe8ff' : '#ff9aa0'); lab.position.set(x, YT + 0.62, 0.3); lab.scale.multiplyScalar(1.1); v.group.add(lab);
        tubes.push({ x: x, lq: lq, gas: gas }); });
      /* battery and wires */
      var bat = new T.Mesh(new T.BoxGeometry(2.0, 0.8, 1.0), new T.MeshPhysicalMaterial({ color: 0x1e2a4a, roughness: 0.35, metalness: 0.4, clearcoat: 0.6 })); bat.position.set(0, 0.4, 2.0); bat.castShadow = true; v.group.add(bat);
      [[-0.55, 0x222222], [0.55, 0xe5352f]].forEach(function (t, k) { var tm = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.16, 16), new T.MeshStandardMaterial({ color: t[1], metalness: 0.6, roughness: 0.3 })); tm.position.set(t[0], 0.88, 2.0); v.group.add(tm);
        var X = k === 0 ? TX[0] : TX[1], curve = new T.CatmullRomCurve3([V(t[0], 0.9, 2.0), V(t[0] * 1.2, 0.6, 1.8), V(X * 0.8, 0.14, 1.5), V(X, 0.12, 1.0), V(X, 0.15, 0.1)]); var wire = new T.Mesh(new T.TubeGeometry(curve, 30, 0.035, 8), new T.MeshStandardMaterial({ color: t[1], roughness: 0.5 })); v.group.add(wire); });
      var vl = new LiveLab(v, 0, 0.5, 2.55, 2.4, '#ffd166');
      /* bubbles */
      var NB = 110, bm = new T.InstancedMesh(lowS, new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5 }), NB), bb = [], dd = new T.Object3D(); bm.instanceMatrix.setUsage(T.DynamicDrawUsage); bm.frustumCulled = false; v.group.add(bm);
      for (i = 0; i < NB; i++) bb.push({ on: false, x: 0, y: 0, z: 0, vy: 0, k: 0, r: 0.05, ph: rr() * 6 });
      /* cartoon */
      var CG = new T.Group(); CG.position.set(0, 2.3, 0); CG.scale.setScalar(0.85); v.group.add(CG);
      var A = function (s) { var a = ATM(s); return { c: a.c, r: a.r * 0.8, p: V(0, 0, 0), info: a.n + ' atom' }; }, sp0 = [A('O'), A('H'), A('H'), A('O'), A('H'), A('H')];
      var WT = [V(-0.8, 0.1, 0), V(-1.3, -0.3, 0), V(-0.3, -0.3, 0), V(0.8, 0.1, 0), V(0.3, -0.3, 0), V(1.3, -0.3, 0)], PT2 = [V(-0.2, 0.1, 0), V(-1.25, 0, 0), V(0.85, 0, 0), V(0.2, 0.1, 0), V(-0.85, 0, 0), V(1.25, 0, 0)];
      sp0.forEach(function (s, n) { s.p.copy(WT[n]); });
      var CD = new Dance(CG, sp0, [[0, 1], [0, 2], [3, 4], [3, 5], [1, 4], [2, 5], [0, 3]]); CD.rb = 0.06; var cl = new LiveLab(v, 0, 3.55, 0.3, 4.4, '#ffd166'), eq = wplate('2 H\u2082O  \u2192  2 H\u2082  +  O\u2082', 3.4, '#ffffff'); eq.position.set(0, 1.0, 0.8); eq.scale.multiplyScalar(1.15); v.group.add(eq);
      /* splint and test effects */
      var SP = new T.Group(), stick = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.5, 8), new T.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.7 })); stick.position.y = 0.75; SP.add(stick);
      var ember = new T.Mesh(new T.SphereGeometry(0.09, 12, 10), new T.MeshBasicMaterial({ color: 0xff6a20 })); ember.position.y = 1.52; SP.add(ember);
      var flame = new T.Mesh(new T.ConeGeometry(0.1, 0.38, 12, 1, true), new T.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); flame.position.y = 1.72; SP.add(flame); SP.visible = false; v.group.add(SP);
      var flash = glowAt(v, 0xffffff, 1, 0), popLab = wplate('POP!', 1.4, '#ffffff'); popLab.visible = false; popLab.scale.multiplyScalar(1.4); v.group.add(popLab);
      var tl = new LiveLab(v, 0, -0.55, 2.5, 4.6, '#9fd0ff');
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Splitting water with electricity</div><div style="max-width:250px;font-size:12px">Water is a compound. Electricity splits it into two elements: hydrogen and oxygen.</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      var gH = 0, gO = 0, accH = 0, accO = 0, ct = 0, S = { }, lvl = [LV0, LV0];
      S.reset = function () { ED.gH = ED.gO = 0; };
      S.upd = function (dt, clock) {
        var Vs = ED.V, full = ED.gH >= 20, I = full ? 0 : Math.max(0, Vs - 1.5) / 10.5, rb = I * 8.5;
        accH += rb * 2 * dt; accO += rb * dt;
        for (var k2 = 0; k2 < 2; k2++) { var acc = k2 === 0 ? accH : accO; while (acc >= 1) { acc -= 1; var b = null; for (i = 0; i < NB; i++) if (!bb[i].on) { b = bb[i]; break; } if (!b) break; b.on = true; b.k = k2; b.x = TX[k2] + (rr() - 0.5) * 0.3; b.z = (rr() - 0.5) * 0.3; b.y = 0.3 + rr() * 0.6; b.vy = 0.8 + rr() * 0.5; b.r = k2 === 0 ? 0.045 : 0.058; } if (k2 === 0) accH = acc; else accO = acc; }
        lvl[0] = LV0 - ED.gH * MLH; lvl[1] = LV0 - ED.gO * MLH;
        for (i = 0; i < NB; i++) { var q = bb[i]; if (!q.on) { dd.position.set(0, -50, 0); dd.scale.setScalar(0.0001); dd.updateMatrix(); bm.setMatrixAt(i, dd.matrix); continue; } q.y += q.vy * dt; q.vy += 0.25 * dt; q.x += Math.sin(clock * 6 + q.ph) * 0.02 * dt * 8; if (q.y >= lvl[q.k]) { q.on = false; if (q.k === 0) ED.gH += 0.12; else ED.gO += 0.12; dd.position.set(0, -50, 0); dd.scale.setScalar(0.0001); } else { dd.position.set(q.x, q.y, q.z); dd.scale.setScalar(q.r); } dd.updateMatrix(); bm.setMatrixAt(i, dd.matrix); }
        bm.instanceMatrix.needsUpdate = true;
        tubes.forEach(function (t, k) { var L = lvl[k]; t.lq.scale.set(R - 0.02, Math.max(0.01, L - YB), R - 0.02); t.lq.position.set(t.x, (L + YB) / 2, 0); var gh = Math.max(0.01, YT - L); t.gas.scale.set(R - 0.02, gh, R - 0.02); t.gas.position.set(t.x, L + gh / 2, 0); });
        if (I > 0) ct += dt; var c = ct % 10, mode = c < 2.9 ? 'w' : c < 3.7 ? 'x' : c < 8.3 ? 'p' : 'r';
        CD.at.forEach(function (a, n) { if (mode === 'p') a.tg.copy(PT2[n]); else { a.tg.copy(WT[n]); if (mode === 'x') a.tg.add(V(Math.sin(clock * 38 + n * 2) * 0.1, Math.cos(clock * 33 + n) * 0.1, Math.sin(clock * 29 + n * 3) * 0.1)); } });
        CD.bonds.forEach(function (b, n) { var want = n < 4 ? (mode === 'w' || mode === 'r') : (mode === 'p'), a1 = CD.at[b.a], a2 = CD.at[b.b]; b.tg = want && a1.p.distanceTo(a1.tg) < 0.25 && a2.p.distanceTo(a2.tg) < 0.25 ? 1 : 0; });
        if (mode === 'x' && c < 3.0) CD.flash = 1; CD.upd(dt, 12, 4.4);
        cl.set(I <= 0 ? (full ? 'The hydrogen tube is full. Power off.' : 'Power off: nothing happens') : mode === 'w' || mode === 'r' ? '2 H\u2082O molecules' : mode === 'x' ? 'Electricity breaks bonds' : '2 H\u2082 + O\u2082 formed');
        vl.set(Vs < 0.5 ? 'Switch off' : Vs.toFixed(0) + ' V');
        /* tests */
        var te = ED.test, sh = false;
        if (te) { te.t += dt; var tt = te.t, X = TX[te.k], t0 = V(X + 2.6, 5.3, 0.4), t1 = V(X, 4.55, 0.1), tip, pp, off = V(-1.2625, 0.9, 0);
          tip = tt < 1.3 ? t0.clone().lerp(t1, sm(tt / 1.3)) : tt < 3.2 ? t1.clone() : t1.clone().lerp(t0, sm((tt - 3.2) / 1.2)); pp = tip.clone().sub(off); SP.visible = tt < 4.4; SP.position.copy(pp); SP.rotation.z = 0.95;
          var hyd = te.k === 0; flame.visible = hyd ? tt < 1.5 : (tt > 1.6 && tt < 3.0); ember.material.color.setHex(hyd ? 0xff8a30 : tt > 1.6 && tt < 3.0 ? 0xffe08a : 0xff4a10); flame.scale.setScalar(hyd ? 1.7 + 0.25 * Math.sin(clock * 30) : 2.4 + 0.4 * Math.sin(clock * 30));
          flash.visible = true; var fl = 0; if (hyd && tt > 1.45 && tt < 1.95) fl = 1 - (tt - 1.45) / 0.5; if (!hyd && tt > 1.6 && tt < 3.0) fl = 0.6 * Math.sin((tt - 1.6) / 1.4 * Math.PI); flash.position.copy(tip); flash.scale.setScalar(hyd ? 0.6 + (1 - fl) * 2 : 1.3); flash.material.opacity = fl * (hyd ? 0.9 : 0.7);
          popLab.visible = hyd && tt > 1.5 && tt < 2.6; popLab.position.set(X + 0.2, 4.6, 0.6); sh = hyd && tt > 1.45 && tt < 1.7;
          tl.set(hyd ? (tt < 1.4 ? 'A burning splint is held at the gas\u2026' : tt < 2.6 ? 'POP! Hydrogen burns with a pop.' : 'Hydrogen: burns with a pop') : (tt < 1.5 ? 'A glowing splint is held at the gas\u2026' : tt < 3.0 ? 'It bursts into flame. Oxygen helps burning.' : 'Oxygen: relights a glowing splint'));
          if (tt > 4.6) { ED.test = null; SP.visible = false; flash.material.opacity = 0; popLab.visible = false; } }
        else { SP.visible = false; flash.material.opacity = 0; popLab.visible = false; tl.set(ED.gH > 1 ? 'Use the test buttons to identify each gas' : 'Switch on the power'); }
        text('edV', Vs < 0.5 ? 'Power is off' : Vs.toFixed(0) + ' V' + (Vs < 1.6 ? ' (too low: water is not split)' : '')); text('edH', 'Hydrogen (at the \u2212 electrode): ' + ED.gH.toFixed(1) + ' mL'); text('edO', 'Oxygen (at the + electrode): ' + ED.gO.toFixed(1) + ' mL');
        text('edRatio', ED.gO > 0.8 ? 'Volume ratio H\u2082 : O\u2082 = ' + (ED.gH / ED.gO).toFixed(1) + ' : 1' : 'Waiting for gas'); text('edWhy', 'Water is a compound of hydrogen and oxygen. Electricity splits it into the two elements: 2 volumes of hydrogen for every 1 volume of oxygen. Each water molecule has 2 hydrogen atoms and 1 oxygen atom.');
        setLive(v, I > 0 ? 'Splitting water: H\u2082 ' + ED.gH.toFixed(1) + ' mL \u00b7 O\u2082 ' + ED.gO.toFixed(1) + ' mL' : 'Power off');
        EDV.prog(clamp(ED.gH / 20, 0, 1)); EDV.cap(I > 0 ? 'The compound water is broken down into two elements.' : full ? 'Now test the gases.' : 'Raise the voltage to start.'); };
      return S;
    }
    function loadEd() { ED.gH = ED.gO = 0; ED.S = buildEd(); }
    function edReset() { ED.gH = ED.gO = 0; ED.test = null; ED.ph = 0; ED.at = 0; ED.S = buildEd(); }
    function edTest(k) { if (ED.test || (k === 0 ? ED.gH : ED.gO) < 1.5) return false; ED.test = { k: k, t: 0 }; return true; }
    $('#edV').oninput = function () { ED.V = +this.value; ED.auto = false; toggle($('#edAuto'), false, 'Auto demo'); text('edVOut', this.value + ' V'); fillRange(this); }; fillRange($('#edV'));
    $('#edT1').onclick = function () { ED.auto = false; toggle($('#edAuto'), false, 'Auto demo'); edTest(0); };
    $('#edT2').onclick = function () { ED.auto = false; toggle($('#edAuto'), false, 'Auto demo'); edTest(1); };
    $('#edRe').onclick = function () { edReset(); };
    $('#edAuto').onclick = function () { ED.auto = !ED.auto; toggle(this, ED.auto, 'Auto demo'); if (ED.auto) { ED.V = 9; var s = $('#edV'); s.value = 9; fillRange(s); text('edVOut', '9 V'); edReset(); } };
    EDV.tick = function (dt) { if (!ED.S) return; if (ED.auto) { ED.at += dt; if (ED.ph === 0 && (ED.gH >= 20 || ED.at > 60)) { ED.ph = 1; ED.at = 0; } else if (ED.ph === 1 && ED.at > 1.2) { ED.ph = 2; ED.at = 0; edTest(0); } else if (ED.ph === 2 && ED.at > 5.6) { ED.ph = 3; ED.at = 0; edTest(1); } else if (ED.ph === 3 && ED.at > 6.2) { edReset(); return; } }
      ED.S.upd(Math.min(dt, 0.05), performance.now() / 1000); EDV.group.rotation.set(0, 0, 0); };
    EDV.setIntro('Set the voltage \u00b7 watch the gases collect \u00b7 test them');
    EDV.lazy = loadEd;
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
    /* ═══ 5. ELEMENT OR COMPOUND? ═══ */
    var NM6 = ['Element', 'Compound'], CV = views.ch, CC = { S: null };
    var S6 = [
      { vig: 'o2', kinds: 1, n: 'Oxygen gas (O\u2082) from the air.', a: 0, why: 'Each O\u2082 molecule has two oxygen atoms. All atoms are the same kind, so oxygen is an element.' },
      { vig: 'nh3', kinds: 2, n: 'Ammonia (NH\u2083), a gas with a sharp smell.', a: 1, why: 'Ammonia has nitrogen and hydrogen atoms joined in a fixed ratio of 1 : 3. It is a compound.' },
      { vig: 'nacl', kinds: 2, n: 'Table salt (NaCl).', a: 1, why: 'Salt is made of sodium and chlorine joined together in the ratio 1 : 1. It is a compound.' },
      { vig: 'au', kinds: 1, n: 'Pure gold, used in jewellery.', a: 0, why: 'Gold is made of only gold atoms. It is an element.' },
      { vig: 'iron', kinds: 1, n: 'Iron, used to make nails.', a: 0, why: 'Iron has only iron atoms. It is an element.' },
      { vig: 'h2o', kinds: 2, n: 'Water (H\u2082O).', a: 1, why: 'Water has hydrogen and oxygen atoms joined in the fixed ratio 2 : 1. It is a compound.' },
      { vig: 'ch4', kinds: 2, n: 'Methane (CH\u2084), the gas in biogas.', a: 1, why: 'Methane has carbon and hydrogen atoms joined in the ratio 1 : 4. It is a compound.' },
      { vig: 'h2', kinds: 1, n: 'Hydrogen gas (H\u2082).', a: 0, why: 'Each H\u2082 molecule has two hydrogen atoms. All atoms are the same kind, so hydrogen is an element.' },
      { vig: 'c', kinds: 1, n: 'Diamond, which is pure carbon.', a: 0, why: 'Diamond is made of only carbon atoms. It is an element.' },
      { vig: 'co2', kinds: 2, n: 'Carbon dioxide (CO\u2082).', a: 1, why: 'Carbon dioxide has carbon and oxygen atoms joined in the ratio 1 : 2. It is a compound.' }];
    var VIGM = { h2o: { cnt: 5, mol: COD[0].mol }, co2: { cnt: 4, mol: COD[1].mol }, nh3: { cnt: 4, mol: COD[2].mol }, ch4: { cnt: 4, mol: COD[3].mol }, o2: { cnt: 6, mol: [['O', -0.3, 0, 0], ['O', 0.3, 0, 0]] }, h2: { cnt: 8, mol: [['H', -0.22, 0, 0], ['H', 0.22, 0, 0]] } };
    function vigQ(v, s) {
      var G = new T.Group(), i, j, k, rr = rnd(9), cy = 0.4, kd = s.vig; v.group.add(G);
      var mk = function (c) { return new T.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 0.8, envMapIntensity: 1.0 }); };
      var lat = { au: 0xf0c030, iron: 0x9aa3b2, c: 0x4a566f };
      if (lat[kd]) { var lm = mk(lat[kd]); for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { var a = new T.Mesh(ASPH, lm); a.scale.setScalar(0.5); a.position.set((i - 1) * 0.95, (j - 1) * 0.95 + cy, (k - 1) * 0.95); G.add(a); } }
      else if (kd === 'nacl') { var na = mk(0xb07be8), cl = mk(0x3bb273); for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { var q = (i + j + k) % 2 === 0, b = new T.Mesh(ASPH, q ? na : cl); b.scale.setScalar(q ? 0.42 : 0.58); b.position.set((i - 1), (j - 1) + cy, (k - 1)); G.add(b); } }
      else { var d = VIGM[kd]; for (i = 0; i < d.cnt; i++) { var g = new T.Group(); d.mol.forEach(function (m, n) { var at = ATM(m[0]), sph = new T.Mesh(ASPH, mk(at.c)); sph.scale.setScalar(at.r * 1.1); sph.position.set(m[1], m[2], m[3]); g.add(sph); if (n > 0 && d.mol.length > 1) { var bd = new T.Mesh(cylG, BNDM), c0 = d.mol[kd === 'o2' || kd === 'h2' ? 0 : 0]; bondTo(bd, V(d.mol[kd === 'o2' || kd === 'h2' ? 0 : 0][1], d.mol[0][2], d.mol[0][3]), V(m[1], m[2], m[3]), 0.07); g.add(bd); } }); g.position.set((rr() - 0.5) * 3.4, cy + (rr() - 0.5) * 2.2, (rr() - 0.5) * 2.4); g.rotation.set(rr() * 6, rr() * 6, rr() * 6); G.add(g); } }
      return { upd: function (c) { G.rotation.y = c * 0.4; } };
    }
    var Q6 = LensQuiz({ id: 'ch', attr: 'ch', list: S6, stride: 3, names: NM6, prompt: 'Read the clue, look at the atoms and decide: element or compound?',
      reads: function (s, Q) { text('chName', s.n); text('chComp', Q.ans ? 'Kinds of atom in the picture: ' + s.kinds : 'Count the different colours of atoms'); text('chMethod', Q.ans ? NM6[s.a] : 'Choose below'); },
      build: function (s, Q) { var v = CV; lay(v, -2.45); v.size(4.0); v.elev(0.26); CC.S = vigQ(v, s); v.key.innerHTML = '<div style="font-size:15px;color:#fff">Element or compound?</div><div style="max-width:230px;font-size:12px">' + s.n + '</div>'; } });
    CV.tick = function (dt) { Q6.step(dt, CV); CC.S.upd(Q6.clock, dt); CV.cap(Q6.ans ? Q6.cur().why : 'Is it an element or a compound?'); };
    CV.setIntro('Drag to rotate \u00b7 choose element or compound');
    CV.lazy = function () { Q6.build(); };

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
