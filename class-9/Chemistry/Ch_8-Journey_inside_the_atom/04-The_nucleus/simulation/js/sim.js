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

  var views = {}, active = 'nu';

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
    views.nu = new View('nu'); views.sz = new View('sz'); views.fr = new View('fr'); views.dn = new View('dn'); views.ch = new View('ch');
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
    /* ═══ 1. NUCLEUS: protons + neutrons, nuclide notation ═══ */
    var NUV = views.nu, NU = { p: 6, n: 6, S: null, dirty: true };
    var ELN = ['', 'Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon', 'Nitrogen', 'Oxygen', 'Fluorine', 'Neon', 'Sodium', 'Magnesium', 'Aluminium', 'Silicon', 'Phosphorus', 'Sulphur', 'Chlorine', 'Argon', 'Potassium', 'Calcium'];
    var ELS = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];
    var SUP = '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079', SUB = '\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089';
    function digs(n, m) { return String(n).split('').map(function (c) { return m[+c]; }).join(''); }
    function nucLayout(P, N, pTgt, nTgt, sc) {
      var tot = P + N, pts = [], k, rad0 = tot ? 0.34 * Math.pow(tot, 1 / 3) * 1.55 * sc : 0;
      for (k = 0; k < tot; k++) { var y = tot > 1 ? 1 - 2 * (k + 0.5) / tot : 0, r = Math.sqrt(Math.max(0, 1 - y * y)), th = k * 2.39996, rad = tot > 1 ? rad0 * (0.55 + 0.45 * ((k * 7) % 5) / 4) : 0; pts.push(V(Math.cos(th) * r * rad, y * rad, Math.sin(th) * r * rad)); }
      var pi = 0, ni = 0; for (k = 0; k < tot; k++) { var wantP = (pi < P) && (ni >= N || k % 2 === 0); if (wantP) pTgt[pi++].copy(pts[k]); else nTgt[ni++].copy(pts[k]); }
      return rad0; }
    function buildNu() {
      var v = NUV, i, MP = 22, MN = 26; lay(v, -2.6); v.group.position.y = 0; v.elev(0.25); v.size(4.6);
      var C0 = V(0, 0.2, 0), P = [], N = [];
      for (i = 0; i < MP; i++) { var g = pcl('p', 1.2); g.userData.info = 'Proton: charge +1, mass about 1 u. The number of protons is the atomic number.'; v.group.add(g); P.push({ g: g, tgt: V(0, 0, 0) }); }
      for (i = 0; i < MN; i++) { var g2 = pcl('n', 1.2); g2.userData.info = 'Neutron: no charge, mass about 1 u. Protons + neutrons = mass number.'; v.group.add(g2); N.push({ g: g2, tgt: V(0, 0, 0) }); }
      var aura = glowAt(v, 0xff5a5a, 4, 0.3); aura.position.copy(C0);
      var l1 = wplate('Nucleus: protons + neutrons (nucleons)', 4.6, '#ffd166'); v.group.add(l1);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">The nucleus</div><div><i style="background:' + hexc(PT.p.c) + '"></i>Proton (+1)</div><div><i style="background:' + hexc(PT.n.c) + '"></i>Neutron (0)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Tap a particle to read about it</div>';
      var nR = 0, sc = 1;
      function layout() { var pt = P.map(function () { return V(0, 0, 0); }), nt = N.map(function () { return V(0, 0, 0); }); nR = nucLayout(NU.p, NU.n, pt, nt, 1.2); pt.forEach(function (q, k) { P[k].tgt.copy(q).add(C0); }); nt.forEach(function (q, k) { N[k].tgt.copy(q).add(C0); });
        l1.position.set(0, -2.0, 1.8); var Z = NU.p, A = NU.p + NU.n; text('nuPc', NU.p); text('nuNc', NU.n);
        text('nuZ', Z ? 'Atomic number Z = number of protons = ' + Z : 'No protons yet'); text('nuA', 'Mass number A = protons + neutrons = ' + Z + ' + ' + NU.n + ' = ' + A);
        text('nuQ', 'Charge of the nucleus: +' + Z + ' (only protons are charged)'); text('nuEl', Z >= 1 && Z <= 20 ? ELN[Z] + ' (' + ELS[Z] + ')' : Z === 0 ? 'No element (only neutrons)' : '');
        text('nuSym', Z >= 1 && Z <= 20 ? digs(A, SUP) + digs(Z, SUB) + ELS[Z] + '   (' + ELN[Z].toLowerCase() + '-' + A + ')' : '\u2014');
        text('nuMass', 'Mass of the nucleus is about ' + A + ' u. Electrons add almost nothing.'); NU.dirty = false; }
      return { upd: function (dt, clock) { if (NU.dirty) layout();
        P.forEach(function (o, k) { var on = k < NU.p; o.g.visible = on; if (on) { o.g.position.lerp(o.tgt, Math.min(1, dt * 7)); o.g.position.x += Math.sin(clock * 11 + k) * 0.005; o.g.position.y += Math.cos(clock * 9 + k * 2) * 0.005; } });
        N.forEach(function (o, k) { var on = k < NU.n; o.g.visible = on; if (on) { o.g.position.lerp(o.tgt, Math.min(1, dt * 7)); o.g.position.x += Math.cos(clock * 10 + k) * 0.005; o.g.position.z += Math.sin(clock * 8 + k) * 0.005; } });
        aura.scale.setScalar(2.5 + nR * 1.8 + 0.2 * Math.sin(clock * 3)); aura.material.opacity = NU.p ? 0.18 + 0.15 * Math.min(1, NU.p / 12) : 0;
        setLive(v, NU.p + ' protons \u00b7 ' + NU.n + ' neutrons \u00b7 mass number ' + (NU.p + NU.n)); } };
    }
    function loadNu() { NU.S = buildNu(); }
    var NUP = [[1, 0], [2, 2], [6, 6], [8, 8], [11, 12], [20, 20]];
    $$('[data-nu]').forEach(function (b) { b.onclick = function () { var q = NUP[+b.dataset.nu]; NU.p = q[0]; NU.n = q[1]; NU.dirty = true; pressed('nu', b.dataset.nu); }; });
    [['P', 'p', 22], ['N', 'n', 26]].forEach(function (c) { $('#nu' + c[0] + 'm').onclick = function () { NU[c[1]] = Math.max(0, NU[c[1]] - 1); NU.dirty = true; pressed('nu', '-1'); }; $('#nu' + c[0] + 'p').onclick = function () { NU[c[1]] = Math.min(c[2], NU[c[1]] + 1); NU.dirty = true; pressed('nu', '-1'); }; });
    var nuClock = 0;
    NUV.tick = function (dt) { if (!NU.S) return; nuClock += dt; NU.S.upd(dt, nuClock); NUV.group.rotation.y += dt * 0.25; NUV.prog(0); NUV.cap('The number of protons decides the element. Protons and neutrons together are called nucleons.'); };
    NUV.setIntro('Add or remove protons and neutrons · tap a particle · drag to rotate');
    NUV.lazy = loadNu;

    /* ═══ 2. SIZE: zoom from atom to nucleus on a true scale ═══ */
    var SZV = views.sz, SZ = { z: 0, auto: true, S: null, dir: 1 };
    function buildSz() {
      var v = SZV, i, RA = 1.0e-10, RN = 2.75e-15, WMAX = 2.7e-10, WMIN = 8e-15; lay(v, -3.2); v.group.position.y = 0; v.elev(0.0); v.size(4.4);
      var cloud = glowAt(v, 0x3a7bff, 6, 0.22), cloud2 = glowAt(v, 0x5aa0ff, 6, 0.1);
      var NG = new T.Group(); v.group.add(NG); var pp = [], nn = [], pt = [], nt = [];
      for (i = 0; i < 6; i++) { var a = pcl('p', 1.0, true); NG.add(a); pp.push(a); pt.push(V(0, 0, 0)); var b = pcl('n', 1.0, true); NG.add(b); nn.push(b); nt.push(V(0, 0, 0)); }
      var rad0 = nucLayout(6, 6, pt, nt, 1); pp.forEach(function (m, k) { m.position.copy(pt[k]); }); nn.forEach(function (m, k) { m.position.copy(nt[k]); }); var NR = rad0 + 0.4;
      var dot = glowAt(v, 0xff5a5a, 0.3, 0.9), ring = glowAt(v, 0xffffff, 0.8, 0.4);
      var E = []; for (i = 0; i < 6; i++) E.push({ g: pcl('e', 1.0, true), R: 0.35 + 0.1 * i, th: i * 1.1, om: (i % 2 ? -1 : 1) * (1.2 - 0.1 * i), tl: i * 0.7 }); E.forEach(function (o) { v.group.add(o.g); });
      var l1 = wplate('Electron cloud: the atom', 5.0, '#8fc0ff'), l2 = wplate('Nucleus', 2.8, '#ffd166'); v.group.add(l1); v.group.add(l2);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Atom and nucleus on a true scale</div><div><i style="background:#3a7bff"></i>Electron cloud</div><div><i style="background:#ff5a5a"></i>Nucleus (carbon-12 here)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      function fmt(x) { var e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e); return m.toFixed(1) + ' \u00d7 10' + (e < 0 ? '\u207b' : '') + digs(Math.abs(e), SUP) + ' m'; }
      return { upd: function (dt, clock) {
        var lw = Math.log10(WMAX) + SZ.z / 100 * (Math.log10(WMIN) - Math.log10(WMAX)), W = Math.pow(10, lw), u = 8 / W, cr = Math.min(RA * u, 600), nr = RN * u;
        cloud.scale.setScalar(2 * cr * 1.15); cloud2.scale.setScalar(2 * cr * 1.5); cloud.material.opacity = cr > 30 ? 0.02 : 0.38; cloud2.material.opacity = cr > 30 ? 0.01 : 0.16;
        NG.scale.setScalar(Math.max(nr, 1e-4) / NR); NG.position.set(0, 0.2, 0); NG.visible = nr > 0.02;
        dot.position.set(0, 0.2, 0); dot.scale.setScalar(Math.max(0.12, nr * 1.3)); dot.material.opacity = nr < 0.5 ? 0.9 : 0.12; ring.position.set(0, 0.2, 0); ring.scale.setScalar(0.5 + 0.12 * Math.sin(clock * 4) + 0.25); ring.visible = nr < 0.15; ring.material.opacity = 0.45;
        E.forEach(function (o) { o.th += o.om * dt * 1.4; var R = o.R * RA * u * 0.95; if (R > 40) { o.g.visible = false; return; } o.g.visible = true; o.g.position.set(Math.cos(o.th) * R, 0.2 + Math.sin(o.th) * R * Math.sin(o.tl) * 0.6, Math.sin(o.th) * R * Math.cos(o.tl)); o.g.scale.setScalar(0.2); });
        l1.position.set(1.9, clamp(0.2 + cr * 0.9 + 0.25, -2.2, 2.4), 0.2); l1.visible = cr < 40; l2.position.set(1.2, clamp(0.2 - Math.max(nr, 0.2) - 0.35, -2.5, 2), 0.3); NG.rotation.y += dt * 0.4;
        text('szW', 'Width of the view: ' + fmt(W)); text('szA', 'Atom (diameter): about 2 \u00d7 10\u207b\u00b9\u2070 m'); text('szN', 'Nucleus of carbon-12 (diameter): about 5.5 \u00d7 10\u207b\u00b9\u2075 m');
        text('szR', 'The atom is about 10 000 to 100 000 times wider than its nucleus. If the atom were a stadium 100 m wide, the nucleus would be about 3 mm across, the size of a small bead.');
        text('szM', 'The nucleus holds 99.97% of the mass of a carbon atom. Electrons are about 1/1836 u each.');
        setLive(v, 'View width ' + fmt(W)); } };
    }
    function loadSz() { SZ.S = buildSz(); }
    $('#szZ').oninput = function () { SZ.z = +this.value; SZ.auto = false; toggle($('#szAuto'), false, 'Auto zoom'); text('szZOut', SZ.z + ' %'); fillRange(this); }; fillRange($('#szZ'));
    $$('[data-sz]').forEach(function (b) { b.onclick = function () { SZ.auto = false; toggle($('#szAuto'), false, 'Auto zoom'); SZ.z = +b.dataset.sz; var s = $('#szZ'); s.value = SZ.z; fillRange(s); text('szZOut', SZ.z + ' %'); pressed('sz', b.dataset.sz); }; });
    $('#szAuto').onclick = function () { SZ.auto = !SZ.auto; toggle(this, SZ.auto, 'Auto zoom'); };
    var szClock = 0;
    SZV.tick = function (dt) { if (!SZ.S) return; szClock += dt; if (SZ.auto) { SZ.z += SZ.dir * dt * 7; if (SZ.z > 100) { SZ.z = 100; SZ.dir = -1; } if (SZ.z < 0) { SZ.z = 0; SZ.dir = 1; } var s = $('#szZ'); s.value = SZ.z; fillRange(s); text('szZOut', Math.round(SZ.z) + ' %'); }
      SZ.S.upd(dt, szClock); SZV.group.rotation.set(0, 0, 0); SZV.prog(0); SZV.cap('Zooming in: the atom is mostly empty space. The nucleus is a tiny dot at the centre.'); };
    SZV.setIntro('Zoom with the slider · watch the scale');
    SZV.lazy = loadSz;
    /* ═══ 3. FORCES: Coulomb repulsion vs the strong nuclear force ═══ */
    var FRV = views.fr, FR = { d: 1.5, strong: true, S: null, free: false };
    var FS0 = 1.6e4, FA = 0.42;
    function fCoul(d) { return 230.7 / (d * d); }
    function fStrong(d) { return FS0 * Math.min(1, Math.exp(-(d - 1) / FA)) - 2 * FS0 * Math.exp(-(d - 0.8) / 0.1); }
    function buildFr() {
      var v = FRV, i, U = 1.0; lay(v, -2.4); v.group.position.y = 0; v.elev(0.12); v.size(4.8);
      var cy = 0.4, a = pcl('p', 1.5), b = pcl('p', 1.5); a.userData.info = 'Proton A: positive, so it is pushed away by proton B (electric force).'; b.userData.info = 'Proton B'; v.group.add(a); v.group.add(b);
      var ga = glowAt(v, 0xff4d4d, 2.2, 0.3), gb = glowAt(v, 0xff4d4d, 2.2, 0.3);
      function arrow(col) { var sh = new T.Mesh(cylG, new T.MeshBasicMaterial({ color: col })); var cn = new T.Mesh(new T.ConeGeometry(0.16, 0.34, 14), sh.material); v.group.add(sh); v.group.add(cn); return { sh: sh, cn: cn }; }
      var cA = arrow(0xff8a4a), cB = arrow(0xff8a4a), sA = arrow(0x58e08a), sB = arrow(0x58e08a);
      var rng = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 120), new T.MeshBasicMaterial({ color: 0x58e08a, transparent: true, opacity: 0.35 })); rng.position.set(0, cy, 0); v.group.add(rng);
      var l1 = wplate('Electric repulsion (orange)', 4.0, '#ffb27a'), l2 = wplate('Strong nuclear force (green)', 4.2, '#8ff0b0'); l1.position.set(-2.1, -0.95, 0.3); l2.position.set(2.1, -0.95, 0.3); v.group.add(l1); v.group.add(l2);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Two protons</div><div><i style="background:#ff8a4a"></i>Electric repulsion</div><div><i style="background:#58e08a"></i>Strong nuclear force (attraction)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Distances in fm (1 fm = 10\u207b\u00b9\u2075 m)</div>';
      var cv = $('#frG'), cx = cv.getContext('2d'); cv.width = 560; cv.height = 260;
      var x = FR.d, vx = 0, held = true, SC = 1.15;
      function graph() { var W = 560, H = 260, l = 54, r = 14, t = 14, bt = 40, dmin = 0.4, dmax = 8, X = function (d) { return l + (d - dmin) / (dmax - dmin) * (W - l - r); }, Y = function (f) { return t + (5.2 - Math.log10(Math.max(f, 1))) / 5.2 * (H - t - bt); }; cx.clearRect(0, 0, W, H); cx.font = '600 12px system-ui'; cx.fillStyle = 'rgba(255,255,255,.65)'; cx.strokeStyle = 'rgba(255,255,255,.14)';
        for (var e = 0; e <= 5; e++) { var yy = Y(Math.pow(10, e)); cx.beginPath(); cx.moveTo(l, yy); cx.lineTo(W - r, yy); cx.stroke(); cx.textAlign = 'right'; cx.fillText(e === 0 ? '1 N' : '10' + digs(e, SUP) + ' N', l - 6, yy + 4); }
        cx.textAlign = 'center'; for (var d = 1; d <= 8; d++) { cx.fillText(d, X(d), H - bt + 16); } cx.fillText('Distance between the protons (fm)', W / 2, H - 6);
        function curve(f, col) { cx.strokeStyle = col; cx.lineWidth = 3; cx.beginPath(); var st = false; for (var d2 = 0.5; d2 <= 8; d2 += 0.05) { var F = f(d2); if (F <= 1) { st = false; continue; } var px = X(d2), py = Y(F); if (!st) { cx.moveTo(px, py); st = true; } else cx.lineTo(px, py); } cx.stroke(); cx.lineWidth = 1; }
        curve(fCoul, '#ff8a4a'); if (FR.strong) curve(function (d3) { return Math.max(fStrong(d3), 0); }, '#58e08a'); var dd = clamp(x, dmin, dmax); cx.strokeStyle = '#fff'; cx.setLineDash([5, 5]); cx.beginPath(); cx.moveTo(X(dd), t); cx.lineTo(X(dd), H - bt); cx.stroke(); cx.setLineDash([]); }
      function reset() { x = FR.d; vx = 0; held = true; FR.free = false; }
      return { reset: reset, release: function () { held = false; }, upd: function (dt, clock) {
        if (held) x = FR.d; else { var h = Math.min(dt, 0.04) * 1.5 / 40, s; for (s = 0; s < 40; s++) { var F = fCoul(x) - (FR.strong ? Math.max(Math.min(fStrong(x), 1e9), -1e9) : 0); var ac = 2 * F * 5.99e-3 / 1; vx += ac * h; vx *= 0.9995; x += vx * h; if (x < 0.5) { x = 0.5; vx = Math.abs(vx) * 0.5; } if (x > 12) break; } if (x > 9) { x = 9; } }
        var px = x * SC / 2; a.position.set(-px, cy, 0); b.position.set(px, cy, 0); ga.position.copy(a.position); gb.position.copy(b.position);
        var fc = fCoul(x), fs = FR.strong ? Math.max(fStrong(x), -1e9) : 0, len = function (f) { return 0.3 + 0.35 * Math.log10(Math.max(Math.abs(f), 1)); }, rA = 0.55 * 1.5, lc = len(fc), ls = len(fs);
        bondTo(cA.sh, V(-px - rA, cy + 0.0, 0), V(-px - rA - lc, cy, 0), 0.035); cA.cn.position.set(-px - rA - lc - 0.12, cy, 0); cA.cn.quaternion.setFromUnitVectors(V(0, 1, 0), V(-1, 0, 0));
        bondTo(cB.sh, V(px + rA, cy, 0), V(px + rA + lc, cy, 0), 0.035); cB.cn.position.set(px + rA + lc + 0.12, cy, 0); cB.cn.quaternion.setFromUnitVectors(V(0, 1, 0), V(1, 0, 0));
        var sdir = fs >= 0 ? 1 : -1, show = FR.strong && Math.abs(fs) > 1;
        [sA, sB].forEach(function (q) { q.sh.visible = q.cn.visible = show; });
        if (show) { var yy = cy - 0.55, ex = px; bondTo(sA.sh, V(-px, yy, 0), V(-px + sdir * ls * 0.9, yy, 0), 0.035); sA.cn.position.set(-px + sdir * (ls * 0.9 + 0.12), yy, 0); sA.cn.quaternion.setFromUnitVectors(V(0, 1, 0), V(sdir, 0, 0)); bondTo(sB.sh, V(px, yy, 0), V(px - sdir * ls * 0.9, yy, 0), 0.035); sB.cn.position.set(px - sdir * (ls * 0.9 + 0.12), yy, 0); sB.cn.quaternion.setFromUnitVectors(V(0, 1, 0), V(-sdir, 0, 0)); }
        rng.visible = FR.strong; rng.position.x = 0; rng.scale.set(3 * SC / 2, 3 * SC / 2, 1); rng.position.y = cy;
        var net = fs - fc; text('frD', 'Distance: ' + x.toFixed(2) + ' fm'); text('frC', 'Electric repulsion: ' + fc.toFixed(fc < 10 ? 1 : 0) + ' N'); text('frS', FR.strong ? 'Strong force: ' + (fs > 0 ? 'attraction ' : 'repulsion ') + Math.abs(fs).toFixed(0) + ' N' : 'Strong force: switched off');
        text('frN', !FR.strong ? 'Only repulsion is left, so the protons fly apart.' : fs > fc ? 'The strong force wins: the protons are held together (' + (fs / fc).toFixed(0) + ' times stronger).' : fs > 0 ? 'The strong force is no longer strong enough: the protons repel.' : 'Too close: the strong force becomes repulsive, so nucleons cannot be squeezed together.');
        graph(); setLive(v, x.toFixed(2) + ' fm  \u00b7  ' + (FR.strong && fs > fc ? 'held together' : 'repel')); } };
    }
    function loadFr() { FR.S = buildFr(); }
    $('#frDs').oninput = function () { FR.d = +this.value / 10; text('frDsOut', FR.d.toFixed(1) + ' fm'); fillRange(this); if (FR.S) FR.S.reset(); }; fillRange($('#frDs'));
    $('#frRel').onclick = function () { if (FR.S) FR.S.release(); };
    $('#frRe').onclick = function () { if (FR.S) FR.S.reset(); };
    $('#frStr').onclick = function () { FR.strong = !FR.strong; toggle(this, FR.strong, 'Strong force'); if (FR.S) FR.S.reset(); };
    var frClock = 0;
    FRV.tick = function (dt) { if (!FR.S) return; frClock += dt; FR.S.upd(dt, frClock); FRV.group.rotation.set(0, 0, 0); FRV.prog(0); FRV.cap(FR.strong ? 'Very close together, the strong nuclear force beats the electric repulsion. It acts only over a very short distance.' : 'Without the strong force, the two protons simply repel each other.'); };
    FRV.setIntro('Set the distance · let go · switch the strong force off');
    FRV.lazy = loadFr;

    /* ═══ 4. DENSITY: the nucleus is incredibly dense ═══ */
    var DNV = views.dn, DN = { sel: 3, side: 10, S: null };
    var DD = [['Air', 1.2, 0x9fd0ff], ['Water', 1000, 0x4aa0ff], ['Iron', 7870, 0x9aa3b2], ['Gold', 19300, 0xf0c040], ['Nuclear matter', 2.3e17, 0xff5a5a]];
    function buildDn() {
      var v = DNV, i; lay(v, -2.6); v.group.position.y = 0; v.elev(0.3); v.size(5.0);
      var bars = [], H = function (d) { return Math.max(0.12, Math.log10(d) * 0.28); }; var mats = [];
      DD.forEach(function (q, k) { var h = H(q[1]), m = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, h, 36), new T.MeshPhysicalMaterial({ color: q[2], roughness: 0.25, metalness: 0.4, clearcoat: 1, emissive: new T.Color(q[2]).multiplyScalar(0.12) })); m.position.set((k - 2) * 1.35, -2.45 + h / 2, 0); m.castShadow = true; m.userData.info = q[0] + ': density ' + (q[1] < 1e5 ? q[1] : q[1].toExponential(1)) + ' kg per cubic metre.'; v.group.add(m); bars.push(m);
        var w = wplate(q[0], 2.5, '#fff'); w.scale.multiplyScalar(1.7); w.position.set((k - 2) * 1.35, -2.0 + h + 0.55 + (k === 4 ? 0.2 : 0), 0.3); v.group.add(w); });
      var cube = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.9 })); cube.castShadow = true; v.group.add(cube);
      var lc = wplate('Your cube', 2.2, '#ffd166'); v.group.add(lc);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">How dense is matter?</div><div style="max-width:230px;font-size:12px">Bar height shows the density on a log scale. Each step up is 10 times more.</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div>';
      function massTxt(m) { if (m < 1e-3) return (m * 1e6).toFixed(2) + ' mg'; if (m < 1) return (m * 1e3).toFixed(1) + ' g'; if (m < 1e3) return m.toFixed(1) + ' kg'; if (m < 1e6) return (m / 1e3).toFixed(1) + ' tonnes'; if (m < 1e9) return (m / 1e3 / 1e3).toFixed(1) + ' thousand tonnes'; return (m / 1e9).toFixed(m < 1e10 ? 1 : 0) + ' million tonnes'; }
      return { upd: function (dt, clock) { var q = DD[DN.sel], vol = Math.pow(DN.side * 1e-3, 3), mass = q[1] * vol, sz = 0.35 + DN.side / 20 * 0.9; cube.scale.setScalar(sz); cube.material.color.setHex(q[2]); cube.position.set(2.5 + 0.0, -2.45 + sz / 2 + 0.0, 1.6); cube.position.x = 1.9; lc.position.set(1.9, -2.45 + sz + 0.5, 1.6);
        bars.forEach(function (b, k) { var s = k === DN.sel ? 1.08 + 0.03 * Math.sin(clock * 4) : 1; b.scale.set(s, 1, s); });
        text('dnS', q[0] + ': density ' + (q[1] < 1e5 ? q[1].toLocaleString('en') : q[1].toExponential(1).replace('e+', ' \u00d7 10^')) + ' kg/m\u00b3'); text('dnC', 'Cube side ' + DN.side + ' mm, volume ' + (vol * 1e6).toFixed(vol * 1e6 < 10 ? 2 : 0) + ' cm\u00b3'); text('dnM', 'Mass of the cube: ' + massTxt(mass));
        text('dnN', DN.sel === 4 ? 'Nuclear matter is about 10\u00b9\u00b4 (a hundred million million) times denser than water. A sugar cube of it would weigh about 230 million tonnes, like about 40 Great Pyramids.' : 'The nucleus is about 10\u00b9\u00b4 times denser than ' + q[0].toLowerCase() + ' because almost all the mass of an atom sits in a tiny nucleus.');
        setLive(v, q[0] + ' \u00b7 ' + massTxt(mass)); } };
    }
    function loadDn() { DN.S = buildDn(); }
    $$('[data-dn]').forEach(function (b) { b.onclick = function () { DN.sel = +b.dataset.dn; pressed('dn', b.dataset.dn); }; });
    $('#dnSd').oninput = function () { DN.side = +this.value; text('dnSdOut', DN.side + ' mm'); fillRange(this); }; fillRange($('#dnSd'));
    DNV.tick = function (dt) { if (!DN.S) return; DN.S.upd(dt, performance.now() / 1000); DNV.group.rotation.set(0, 0, 0); DNV.prog(0); DNV.cap('The same small cube would have a very different mass in different materials. The nucleus holds the mass of the atom in a very small space.'); };
    DNV.setIntro('Choose a material · change the cube size · drag to rotate');
    DNV.lazy = loadDn;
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
    /* ═══ 5. WHICH ELEMENT? ═══ */
    var NM5 = ['Hydrogen', 'Carbon', 'Oxygen'], CV = views.ch, CC = { S: null }, NZ = { 0: [1, 0], 1: [6, 6], 2: [8, 8] };
    var S5 = [
      { n: 'The nucleus in the picture has 6 protons and 6 neutrons.', pic: 'a nucleus of red and grey particles', a: 1, why: 'The element with 6 protons is carbon. The atomic number is 6 and the mass number is 12.' },
      { n: 'The nucleus is just one proton.', pic: 'a nucleus of red and grey particles', a: 0, why: 'Hydrogen has one proton and usually no neutron.' },
      { n: 'The atomic number is 8.', pic: 'a nucleus of red and grey particles', a: 2, why: 'The atomic number is the number of protons. Eight protons means oxygen.' },
      { n: 'The mass number is 12.', pic: 'a nucleus of red and grey particles', a: 1, why: 'Mass number = protons + neutrons = 6 + 6 = 12. This is carbon.' },
      { n: 'The charge of the nucleus is +1.', pic: 'a nucleus of red and grey particles', a: 0, why: 'The nuclear charge equals the number of protons. +1 means one proton: hydrogen.' },
      { n: 'Count the red particles in the picture. There are 8.', pic: 'a nucleus of red and grey particles', a: 2, why: 'The red particles are protons. Eight protons means oxygen.' },
      { n: 'The nucleus has no neutrons.', pic: 'a nucleus of red and grey particles', a: 0, why: 'Among these three, only hydrogen has a nucleus with no neutron.' },
      { n: 'The charge of the nucleus is +6.', pic: 'a nucleus of red and grey particles', a: 1, why: 'Six protons give a charge of +6. This is carbon.' },
      { n: 'The mass number is 16.', pic: 'a nucleus of red and grey particles', a: 2, why: 'Mass number = 8 protons + 8 neutrons = 16. This is oxygen.' },
      { n: 'The nucleus has 8 neutrons.', pic: 'a nucleus of red and grey particles', a: 2, why: 'Oxygen has 8 protons and 8 neutrons. Carbon has 6 neutrons and hydrogen has none.' }
    ];
    function vigQ(v, s) {
      var G = new T.Group(); v.group.add(G); var z = NZ[s.a], P = [], N = [], i, pt = [], nt = []; for (i = 0; i < z[0]; i++) { var p = pcl('p', 1.2, true); G.add(p); P.push(p); pt.push(V(0, 0, 0)); } for (i = 0; i < z[1]; i++) { var n = pcl('n', 1.2, true); G.add(n); N.push(n); nt.push(V(0, 0, 0)); }
      nucLayout(z[0], z[1], pt, nt, 1.2); P.forEach(function (m, k) { m.position.copy(pt[k]); m.position.y += 0.5; }); N.forEach(function (m, k) { m.position.copy(nt[k]); m.position.y += 0.5; });
      var g = glowAt({ group: G }, 0xff5a5a, 4, 0.15); g.position.y = 0.5; return { upd: function (c) { G.rotation.y = c * 0.4; } };
    }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Read the clue, look at the nucleus and choose the element.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', 'In the picture: ' + s.pic); text('chMethod', Q.ans ? NM5[s.a] : 'Choose below'); },
      build: function (s, Q) { var v = CV; lay(v, -2.45); v.size(4.2); v.elev(0.26); CC.S = vigQ(v, s); v.key.innerHTML = '<div style="font-size:15px;color:#fff">Which element?</div><div style="max-width:230px;font-size:12px">' + s.n + '</div>'; } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.cap(Q5.ans ? Q5.cur().why : 'Which element is it? Use the clue and the picture.'); };
    CV.setIntro('Drag to rotate · choose the element');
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
