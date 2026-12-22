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

  var views = {}, active = 'th';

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
    views.th = new View('th'); views.ru = new View('ru'); views.ns = new View('ns'); views.bo = new View('bo'); views.ch = new View('ch');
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
    /* ═══ 1. THOMSON: plum pudding with real electron repulsion ═══ */
    var THV = views.th, TH = { n: 3, S: null, see: false, pos: true, kick: false, dirty: true };
    function buildTh() {
      var v = THV, R = 2.0, C0 = V(0, 0.3, 0), i, rr = rnd(901); lay(v, -2.45); v.group.position.y = 0; v.elev(0.22); v.size(4.7);
      var shM = new T.MeshPhysicalMaterial({ color: 0xff5468, transparent: true, opacity: 0.2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: T.DoubleSide, emissive: 0x5a0c18, envMapIntensity: 1.3 });
      var shell = new T.Mesh(new T.SphereGeometry(R, 72, 48), shM); shell.position.copy(C0); shell.userData.info = 'The pudding: in Thomson\u2019s model the positive charge is spread evenly through the whole atom.'; v.group.add(shell);
      var halo = glowAt(v, 0xff4a5a, R * 2.9, 0.16); halo.position.copy(C0);
      var NP = 320, pp = PSet(v, lowS, NP, new T.MeshBasicMaterial({ color: 0xff7a86, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); pp.m.castShadow = false;
      for (i = 0; i < NP; i++) { var q = V(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1); while (q.lengthSq() > 1) q = V(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1); pp.set(i, q.multiplyScalar(R * 0.97).add(C0), 0.045); } pp.done();
      var E = [], NE = 10, TR = 12;
      for (i = 0; i < NE; i++) { var g = pcl('e', 2.0); g.userData.info = 'Electron: negative (\u22121). In this model electrons sit inside the positive pudding like plums.'; v.group.add(g);
        var a = rr() * 6.28, b = Math.acos(2 * rr() - 1), rad = R * 0.7 * Math.cbrt(rr()); E.push({ g: g, x: V(Math.sin(b) * Math.cos(a) * rad, Math.cos(b) * rad, Math.sin(b) * Math.sin(a) * rad), vv: V(0, 0, 0), s: 0, hist: [] }); }
      var tr = PSet(v, lowS, NE * TR, new T.MeshBasicMaterial({ color: 0x7fb8ff, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })); tr.m.castShadow = false; tr.done();
      var l1 = wplate('Positive charge spread evenly (the pudding)', 4.6, '#ff9a9a'); l1.position.set(1.3, C0.y + R + 0.55, 0); v.group.add(l1);
      var l2 = wplate('Electrons embedded in it (the plums)', 5.0, '#8fc0ff'); l2.position.set(0, -2.15, 1.6); v.group.add(l2);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Thomson\u2019s model (1904)</div><div><i style="background:#ff5468"></i>Positive pudding</div><div><i style="background:' + hexc(PT.e.c) + '"></i>Electron (\u2212)</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Tap an electron to read about it</div>';
      var CC = 16, tmp = V(0, 0, 0), acc = V(0, 0, 0), dv = V(0, 0, 0), t = 0, mr = 0;
      function sync() { text('thNc', TH.n); text('thNet', 'Pudding +' + TH.n + ', electrons \u2212' + TH.n + ': net charge 0'); TH.dirty = false; }
      return { kick: function () { for (var k = 0; k < NE; k++) if (E[k].s > 0.5) E[k].vv.add(V(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(5)); },
        upd: function (dt, clock) {
          if (TH.dirty) sync(); var n = TH.n, k, j, s2, h = Math.min(dt, 0.04) / 6, sub;
          for (sub = 0; sub < 6; sub++) for (k = 0; k < NE; k++) { var o = E[k]; if (k >= n) continue;
            acc.copy(o.x).multiplyScalar(-CC * n / (R * R * R));
            for (j = 0; j < n; j++) if (j !== k) { dv.copy(o.x).sub(E[j].x); var d2 = Math.max(dv.lengthSq(), 0.04), d = Math.sqrt(d2); acc.addScaledVector(dv, CC / (d2 * d)); }
            acc.addScaledVector(o.vv, -0.9); o.vv.addScaledVector(acc, h); }
          for (sub = 0; sub < 6; sub++) for (k = 0; k < n; k++) E[k].x.addScaledVector(E[k].vv, h);
          mr = 0;
          for (k = 0; k < NE; k++) { var o2 = E[k], on = k < n; o2.s += ((on ? 1 : 0) - o2.s) * Math.min(1, dt * 6); o2.g.visible = o2.s > 0.03; o2.g.scale.setScalar(PT.e.r * 2.0 * Math.max(o2.s, 0.01));
            tmp.copy(o2.x).add(C0); o2.g.position.copy(tmp); if (on) mr += o2.x.length(); o2.hist.unshift(tmp.clone()); if (o2.hist.length > TR) o2.hist.pop();
            for (j = 0; j < TR; j++) { var hp = o2.hist[j]; if (on && hp) tr.set(k * TR + j, hp, 0.06 * (1 - j / TR)); else tr.set(k * TR + j, C0, 0.0001); } }
          tr.done(); mr = n ? mr / n : 0;
          shM.opacity = TH.see ? 0.06 : 0.2; halo.material.opacity = TH.see ? 0.1 : 0.17; pp.m.visible = TH.pos; halo.scale.setScalar(R * 2.9 + 0.1 * Math.sin(clock * 2));
          var th2 = n === 1 ? 'One electron sits exactly at the centre (distance 0).' : n === 2 ? 'Two electrons settle on opposite sides at ' + (mr / R).toFixed(3) + ' R. Theory: exactly 0.500 R.' : 'The electrons push each other apart and the pudding pulls each one in. They settle at an average of ' + (mr / R).toFixed(2) + ' R from the centre.';
          text('thSet', th2); setLive(v, n + ' electrons  \u00b7  net charge 0'); } };
    }
    function loadTh() { TH.S = buildTh(); }
    $('#thNp').onclick = function () { TH.n = Math.min(10, TH.n + 1); TH.dirty = true; };
    $('#thNm').onclick = function () { TH.n = Math.max(1, TH.n - 1); TH.dirty = true; };
    $('#thKick').onclick = function () { if (TH.S) TH.S.kick(); };
    $('#thSee').onclick = function () { TH.see = !TH.see; toggle(this, TH.see, 'See through'); };
    $('#thPos').onclick = function () { TH.pos = !TH.pos; toggle(this, TH.pos, 'Show positive charge'); };
    var thClock = 0;
    THV.tick = function (dt) { if (!TH.S) return; thClock += dt; TH.S.upd(dt, thClock); THV.group.rotation.set(0, 0, 0); THV.prog(0); THV.cap('The electrons are held in by the positive pudding and push each other apart. They settle in a balanced arrangement.'); };
    THV.setIntro('Add electrons · shake them · drag to rotate');
    THV.lazy = loadTh;

    /* ═══ 2. RUTHERFORD: gold foil, real scattering statistics ═══ */
    var RUV = views.ru, RU = { mode: 1, S: null, rate: 22, burst: 0, tot: 0, st: 0, mid: 0, bk: 0, rst: false };
    var RURATIO = [0.0, 0.011, 0.2];
    function buildRu() {
      var v = RUV, RS = 3.4, C0 = V(0, 0.9, 0), SX = -4.5, i, rr = rnd(5555); lay(v, -2.45); v.group.position.y = 0; v.elev(0.3); v.size(6.6);
      var gold = goldMat(), steel = new T.MeshPhysicalMaterial({ color: 0x59606e, metalness: 0.85, roughness: 0.35, clearcoat: 0.3 });
      var dome = new T.Mesh(new T.SphereGeometry(RS, 72, 44), new T.MeshPhysicalMaterial({ color: 0x35b068, transparent: true, opacity: 0.1, side: T.BackSide, depthWrite: false, emissive: 0x0f5a2c, emissiveIntensity: 0.7, roughness: 0.7 })); dome.position.copy(C0); v.group.add(dome);
      [0, 1, 2].forEach(function (k) { var rg = new T.Mesh(new T.TorusGeometry(RS, 0.01, 6, 160), new T.MeshBasicMaterial({ color: 0x5fe39a, transparent: true, opacity: 0.22 })); rg.position.copy(C0); if (k === 0) rg.rotation.x = Math.PI / 2; if (k === 2) rg.rotation.y = Math.PI / 2; v.group.add(rg); });
      var foil = new T.Mesh(new T.BoxGeometry(0.035, 1.6, 1.6), gold); foil.position.copy(C0); foil.castShadow = true; foil.userData.info = 'Gold foil: so thin (about 1000 atoms) that most alpha particles pass through it.'; v.group.add(foil);
      var fr = new T.Mesh(new T.BoxGeometry(0.12, 1.78, 1.78), steel); fr.position.copy(C0); fr.scale.set(0.6, 1, 1); var hole = new T.Mesh(new T.BoxGeometry(0.2, 1.5, 1.5), steel); v.group.add(fr); fr.visible = false;
      var post = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, C0.y + 0.1 + 2.45 - 0.8, 16), steel); post.position.set(0, (-2.45 + C0.y - 0.8) / 2, 0); v.group.add(post);
      var src = new T.Mesh(new T.BoxGeometry(0.9, 0.9, 0.9), steel); src.position.set(SX - 0.45, C0.y, 0); src.castShadow = true; src.userData.info = 'Source of alpha particles (a radioactive material in a lead block with a narrow opening).'; v.group.add(src);
      var nz = new T.Mesh(new T.CylinderGeometry(0.1, 0.16, 0.35, 20), steel); nz.rotation.z = Math.PI / 2; nz.position.set(SX + 0.1, C0.y, 0); v.group.add(nz);
      var sg = glowAt(v, 0xffd35a, 0.7, 0.8); sg.position.set(SX + 0.3, C0.y, 0);
      var sp = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, C0.y + 2.45 - 0.45, 16), steel); sp.position.set(SX - 0.45, (-2.45 + C0.y - 0.45) / 2, 0); v.group.add(sp);
      var NA = 44, SPD = 7, AL = PSet(v, lowS, NA, std(0xffd24a, { emissive: 0xaa7a10, metalness: 0.5, roughness: 0.2 }));
      var NT = 5, TL = PSet(v, lowS, NA * NT, new T.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false })); TL.m.castShadow = false; TL.done();
      var HN = 2400, HT = PSet(v, lowS, HN, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false })); HT.m.castShadow = false; var hI = 0, far = V(0, -50, 0);
      for (i = 0; i < HN; i++) { HT.set(i, far, 0.0001); HT.col(i, 0x7dffb0); } HT.done();
      var FL = [], FN = 36; for (i = 0; i < FN; i++) { var f = glowAt(v, 0xbfffd0, 0.8, 0); f.life = 0; FL.push(f); } var fI = 0;
      var A = []; for (i = 0; i < NA; i++) A.push({ on: false, t: 0, p0: V(0, 0, 0), d: V(1, 0, 0), t1: 0, t2: 0, th: 0, hit: V(0, 0, 0), counted: false });
      [['0\u00b0', 0, 0], ['90\u00b0', 0, 1], ['180\u00b0', -1, 0]].forEach(function (a) { var w = wplate(a[0], 0.9, '#8fe8b8'); w.position.set(a[1] === -1 ? -RS - 0.3 : a[2] === 0 ? RS + 0.35 : 0, C0.y + 0.05 + (a[1] === 0 && a[2] === 1 ? 0 : 0), a[2] === 1 ? RS + 0.3 : 0); v.group.add(w); });
      var lS = wplate('Source of alpha particles', 4.2, '#ffd166'); lS.position.set(SX - 0.4, C0.y + 0.95, 0); v.group.add(lS);
      var lF = wplate('Thin gold foil', 3.0, '#ffd166'); lF.position.set(0, C0.y + 1.05, 0); v.group.add(lF);
      var lD = wplate('Fluorescent screen (flashes where an alpha hits)', 5.6, '#7dffb0'); lD.position.set(0.6, -2.2, 2.2); v.group.add(lD);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Rutherford\u2019s gold foil experiment</div><div><i style="background:#ffd24a"></i>Alpha particle (+2)</div><div><i style="background:#7dffb0"></i>Flash on the screen</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">The foil is drawn much thicker than real</div>';
      function sample() { var ratio = RURATIO[RU.mode], u = Math.max(rr(), 1e-9), th; if (RU.mode === 0) { var g = (rr() + rr() + rr() + rr() - 2) * 1.2; th = Math.abs(g) * Math.PI / 180; } else th = 2 * Math.atan(ratio / Math.sqrt(u)); return th; }
      function tally(th) { RU.tot++; var dg = th * 180 / Math.PI; if (dg < 5) RU.st++; else if (dg < 90) RU.mid++; else RU.bk++; }
      function dirOf(th) { var ph = rr() * 6.28318; return V(Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)); }
      function hitOn(p0, d) { var pb = V(p0.x, p0.y - C0.y, p0.z), bq = pb.dot(d), s = -bq + Math.sqrt(Math.max(0, bq * bq - pb.lengthSq() + RS * RS)); return s; }
      function plot(pos, th) { var dg = th * 180 / Math.PI; HT.set(hI, pos, dg > 90 ? 0.1 : dg > 5 ? 0.05 : 0.026); HT.col(hI, dg > 90 ? 0xff7a3a : dg > 5 ? 0xffe066 : 0x3fbf70); hI = (hI + 1) % HN; }
      function flash(pos, th) { var f = FL[fI]; fI = (fI + 1) % FN; f.position.copy(pos); f.life = 1; f.big = th * 180 / Math.PI > 5; f.material.color.setHex(th * 57.3 > 90 ? 0xff9a5a : th * 57.3 > 5 ? 0xffe680 : 0xbfffd0); }
      function spawn(a) { var r = 0.3 * Math.sqrt(rr()), ph = rr() * 6.28; a.p0.set(0, C0.y + r * Math.cos(ph), r * Math.sin(ph)); a.th = sample(); a.d.copy(dirOf(a.th)); var s = hitOn(a.p0, a.d); a.t1 = -SX / SPD; a.t2 = a.t1 + s / SPD; a.t = 0; a.on = true; a.counted = false; a.s = s; }
      var acc = 0, st0 = 0;
      return { reset: function () { for (var k = 0; k < HN; k++) HT.set(k, far, 0.0001); HT.done(); RU.tot = RU.st = RU.mid = RU.bk = 0; A.forEach(function (a) { a.on = false; }); },
        fire: function (N) { for (var k = 0; k < N; k++) { var th = sample(), d = dirOf(th), r = 0.3 * Math.sqrt(rr()), ph = rr() * 6.28, p0 = V(0, C0.y + r * Math.cos(ph), r * Math.sin(ph)), s = hitOn(p0, d); tally(th); if (th * 57.3 > 5 || k % 10 === 0) plot(p0.clone().addScaledVector(d, s), th); } HT.done(); },
        upd: function (dt, clock) {
          acc += dt * RU.rate; while (acc >= 1) { acc -= 1; for (var k = 0; k < NA; k++) if (!A[k].on) { spawn(A[k]); break; } }
          for (i = 0; i < NA; i++) { var a = A[i]; if (!a.on) { AL.set(i, far, 0.0001); for (var q = 0; q < NT; q++) TL.set(i * NT + q, far, 0.0001); continue; } a.t += dt;
            function posAt(tt, o) { if (tt < a.t1) o.set(SX + tt * SPD, a.p0.y, a.p0.z); else { var ss = Math.min(tt - a.t1, a.t2 - a.t1) * SPD; o.copy(a.p0).addScaledVector(a.d, ss); } return o; }
            if (!a.counted && a.t >= a.t1) { a.counted = true; tally(a.th); }
            if (a.t >= a.t2) { posAt(a.t2, a.hit); a.hit.y = a.hit.y; plot(a.hit, a.th); flash(a.hit, a.th); HT.done(); a.on = false; AL.set(i, far, 0.0001); for (var q2 = 0; q2 < NT; q2++) TL.set(i * NT + q2, far, 0.0001); continue; }
            var pp = posAt(a.t, V(0, 0, 0)); AL.set(i, pp, 0.075); for (var q3 = 0; q3 < NT; q3++) TL.set(i * NT + q3, posAt(Math.max(0, a.t - 0.022 * (q3 + 1)), V(0, 0, 0)), 0.05 * (1 - q3 / NT)); }
          AL.done(); TL.done();
          FL.forEach(function (f) { if (f.life > 0) { f.life -= dt * 1.1; f.material.opacity = Math.max(0, f.life) * (f.big ? 1.0 : 0.6); f.scale.setScalar(0.4 + (1 - f.life) * (f.big ? 1.4 : 0.8)); } else f.material.opacity = 0; });
          sg.material.opacity = 0.6 + 0.2 * Math.sin(clock * 12);
          text('ruTot', RU.tot); text('ruSt', RU.st + '  (' + (RU.tot ? (100 * RU.st / RU.tot).toFixed(2) : '0') + ' %)'); text('ruMid', RU.mid + '  (' + (RU.tot ? (100 * RU.mid / RU.tot).toFixed(3) : '0') + ' %)');
          text('ruBk', RU.bk + (RU.bk ? '  (about 1 in ' + Math.round(RU.tot / RU.bk) + ')' : '  (none yet)'));
          setLive(v, RU.tot + ' alpha particles counted'); } };
    }
    function loadRu() { RU.S = buildRu(); }
    var RUT = ['Thomson\u2019s model predicts that every alpha particle goes almost straight through, because the positive charge is spread thin and soft.', 'Real proportions: nearly all pass straight. A very small fraction turn through large angles. A few bounce back. Press Fire 5000 to count more quickly.', 'Exaggerated so that large angles are easy to see. In the real experiment the large angles are much rarer.'];
    $$('[data-ru]').forEach(function (b) { b.onclick = function () { RU.mode = +b.dataset.ru; pressed('ru', b.dataset.ru); if (RU.S) RU.S.reset(); text('ruMode', RUT[RU.mode]); }; });
    $('#ruBurst').onclick = function () { if (RU.S) RU.S.fire(5000); };
    $('#ruClear').onclick = function () { if (RU.S) RU.S.reset(); };
    var ruClock = 0;
    RUV.tick = function (dt) { if (!RU.S) return; ruClock += dt; RU.S.upd(Math.min(dt, 0.05), ruClock); RUV.group.rotation.set(0, 0, 0); RUV.prog(0);
      RUV.cap(RU.mode === 0 ? 'Expected from the plum pudding model: all the alpha particles go almost straight.' : 'Most alpha particles go straight through. A few are deflected. Very few bounce back.'); };
    RUV.setIntro('Choose a model · watch the flashes · tap Fire 5000 for a fast count');
    RUV.lazy = loadRu;
    /* ═══ 3. ONE NUCLEUS: exact Coulomb scattering ═══ */
    var NSV = views.ns, NS = { b: 1.2, E: 5, field: true, S: null, rst: false };
    var NSL = [-4.2, -3.2, -2.4, -1.7, -1.1, -0.6, 0.6, 1.1, 1.7, 2.4, 3.2, 4.2];
    function buildNs() {
      var v = NSV, i, FM = 20, V0 = 3.6, NPT = 260; lay(v, -5.3); v.group.position.y = 0; v.elev(0.1); v.size(6.6);
      var C0 = V(0, 0, 0), d0 = 1.44 * 2 * 79 / NS.E / FM, b90 = d0 / 2;
      var nuc = new T.Mesh(ASPH, new T.MeshPhysicalMaterial({ color: 0xffc247, metalness: 0.5, roughness: 0.2, clearcoat: 1, emissive: 0x7a4a00, emissiveIntensity: 0.9 })); nuc.scale.setScalar(0.35); nuc.castShadow = true; nuc.userData.info = 'Gold nucleus: charge +79, radius about 7 fm. Drawn at true scale here: 1 unit = 20 fm.'; v.group.add(nuc);
      var ng = glowAt(v, 0xffa63a, 2.4, 0.5); var ns = symSprite('+79', 1); ns.scale.setScalar(1.1); ns.position.set(0, 0, 0.4); nuc.add(ns);
      var ringD = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 120), new T.MeshBasicMaterial({ color: 0xff7a7a, transparent: true, opacity: 0.55 })); v.group.add(ringD);
      var lines = [], fm = new T.LineBasicMaterial({ color: 0xff6a6a, transparent: true, opacity: 0.1 }), fg = new T.Group(); v.group.add(fg);
      for (i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2, gm = new T.BufferGeometry().setFromPoints([V(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0), V(Math.cos(a) * 7, Math.sin(a) * 7, 0)]); fg.add(new T.Line(gm, fm)); }
      var AL = PSet(v, lowS, 13, std(0xffd24a, { emissive: 0xaa7a10, metalness: 0.5, roughness: 0.2 })), TR = PSet(v, lowS, 13 * NPT, new T.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); TR.m.castShadow = false;
      var far = V(0, -80, 0), L = []; for (i = 0; i < 13; i++) L.push({ b: i < 12 ? NSL[i] : NS.b, main: i === 12, x: V(0, 0, 0), vv: V(0, 0, 0), hist: [], state: 'wait', w: i === 12 ? 0.1 : i * 0.2 + 0.5, ang: 0, rmin: 99, tt: 0 });
      var lb = wplate('Alpha particles (+2) coming in', 5.4, '#ffd166'); lb.position.set(-3.8, -3.1, 0); v.group.add(lb);
      var ln = wplate('Gold nucleus (+79)', 4.2, '#ffd166'); ln.position.set(0, -0.85, 0.3); v.group.add(ln);
      var ld = wplate('Closest approach if head-on', 5.4, '#ff9a9a'); v.group.add(ld);
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">One nucleus, many alpha particles</div><div><i style="background:#ffd24a"></i>Alpha particle (bright = your choice)</div><div><i style="background:#ff6a6a"></i>Electric push of the nucleus</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">1 unit = 20 fm (true scale)</div>';
      function start(o) { var vs = V0 * Math.sqrt(Math.max(0.02, 1 - d0 / Math.sqrt(8.2 * 8.2 + o.b * o.b))); o.x.set(-8.2, o.b * V0 / vs, 0); o.vv.set(vs, 0, 0); o.hist = []; o.state = 'run'; o.rmin = 99; o.tt = 0; o.lastRec = 0; if (o.main) { text('nsMeas', 'Waiting for the alpha particle to pass...'); } }
      function params() { d0 = 1.44 * 2 * 79 / NS.E / FM; b90 = d0 / 2; ringD.scale.set(d0, d0, 1); ld.position.set(d0 * 0.8 + 1.2, -d0 - 0.45, 0.3); ng.scale.setScalar(2.4);
        text('nsBo', 'b = ' + NS.b.toFixed(1) + ' units = ' + (NS.b * FM).toFixed(0) + ' fm'); text('nsEo', NS.E.toFixed(1) + ' MeV');
        var th = NS.b < 1e-6 ? 180 : 2 * Math.atan(b90 / NS.b) * 180 / Math.PI, rm = d0 / 2 * (1 + Math.sqrt(1 + 4 * NS.b * NS.b / (d0 * d0)));
        text('nsD0', 'Head-on closest approach d = ' + (d0 * FM).toFixed(1) + ' fm. The nucleus radius is about 7 fm, so the alpha never touches it.');
        text('nsPred', 'Predicted turning angle: ' + th.toFixed(1) + '\u00b0   \u00b7   closest approach: ' + (rm * FM).toFixed(1) + ' fm'); NS.pred = th; NS.predR = rm; }
      function restart() { L.forEach(function (o, k) { if (o.main) o.b = NS.b; o.state = 'wait'; o.w = o.main ? 0.1 : k * 0.2 + 0.5; o.hist = []; }); params(); NS.rst = false; }
      restart();
      return { restart: restart, params: params, upd: function (dt, clock) {
        fg.visible = NS.field; var steps = Math.max(1, Math.ceil(dt / 0.004)), h = dt / steps, k, s;
        L.forEach(function (o, idx) { if (o.state === 'wait') { o.w -= dt; if (o.w <= 0) start(o); } else if (o.state === 'run') {
          for (s = 0; s < steps; s++) { var r2 = o.x.x * o.x.x + o.x.y * o.x.y, r = Math.sqrt(r2), a = d0 * V0 * V0 / (2 * r2); o.vv.x += a * o.x.x / r * h; o.vv.y += a * o.x.y / r * h; o.x.x += o.vv.x * h; o.x.y += o.vv.y * h; if (r < o.rmin) o.rmin = r; }
          o.tt += dt; o.lastRec -= dt; if (o.lastRec <= 0) { o.hist.push(o.x.clone()); o.lastRec = 0.02; if (o.hist.length > NPT) o.hist.shift(); }
          if (o.x.x > 8.4 || Math.abs(o.x.y) > 6.2 || o.x.x < -9 || o.tt > 12) { o.state = 'done'; var gx = o.x.clone(), gv = o.vv.clone(), gs = 0; while (gx.length() < 400 && gs++ < 40000) { var gr2 = gx.x * gx.x + gx.y * gx.y, gr = Math.sqrt(gr2), ga = d0 * V0 * V0 / (2 * gr2), gh = 0.02; gv.x += ga * gx.x / gr * gh; gv.y += ga * gx.y / gr * gh; gx.x += gv.x * gh; gx.y += gv.y * gh; } o.ang = Math.atan2(Math.abs(gv.y), gv.x) * 180 / Math.PI; o.hold = 3.0;
            if (o.main) { text('nsMeas', 'Measured turning angle: ' + o.ang.toFixed(1) + '\u00b0   \u00b7   closest approach: ' + (o.rmin * FM).toFixed(1) + ' fm   (theory ' + NS.pred.toFixed(1) + '\u00b0, ' + (NS.predR * FM).toFixed(1) + ' fm)'); } } }
          else if (o.state === 'done') { o.hold -= dt; if (o.hold <= 0) { o.w = 0.1; o.state = 'wait'; } } });
        L.forEach(function (o, idx) { var on = o.state === 'run' || o.state === 'done'; if (on) AL.set(idx, o.x, o.main ? 0.17 : 0.1); else AL.set(idx, far, 0.0001);
          for (k = 0; k < NPT; k++) { var hp = on ? o.hist[o.hist.length - 1 - k] : null; if (hp) TR.set(idx * NPT + k, hp, (o.main ? 0.055 : 0.032)); else TR.set(idx * NPT + k, far, 0.0001); } });
        AL.done(); TR.done(); ng.material.opacity = 0.45 + 0.1 * Math.sin(clock * 3);
        setLive(v, 'Energy ' + NS.E.toFixed(1) + ' MeV  \u00b7  b = ' + NS.b.toFixed(1)); } };
    }
    function loadNs() { NS.S = buildNs(); }
    function nsSet() { text('nsBOut', NS.b.toFixed(1)); text('nsEOut', NS.E.toFixed(1) + ' MeV'); if (NS.S) NS.S.restart(); }
    $('#nsB').oninput = function () { NS.b = +this.value / 10; fillRange(this); nsSet(); }; fillRange($('#nsB'));
    $('#nsE').oninput = function () { NS.E = +this.value / 10; fillRange(this); nsSet(); }; fillRange($('#nsE'));
    $$('[data-nsb]').forEach(function (b) { b.onclick = function () { var d0 = 1.44 * 2 * 79 / NS.E / 20, w = b.dataset.nsb; NS.b = w === 'h' ? 0 : w === 'n' ? d0 / 2 : 3.6; var s = $('#nsB'); s.value = Math.round(NS.b * 10); fillRange(s); pressed('nsb', w); nsSet(); }; });
    $('#nsRe').onclick = function () { if (NS.S) NS.S.restart(); };
    $('#nsField').onclick = function () { NS.field = !NS.field; toggle(this, NS.field, 'Show electric push'); };
    var nsClock = 0;
    NSV.tick = function (dt) { if (!NS.S) return; nsClock += dt; NS.S.upd(Math.min(dt, 0.05), nsClock); NSV.group.rotation.set(0, 0, 0); NSV.prog(0);
      NSV.cap('Each alpha particle is pushed away by the positive nucleus. The closer it passes, the more it turns. A head-on alpha particle turns back.'); };
    NSV.setIntro('Change the distance b · change the energy · drag to rotate');
    NSV.lazy = loadNs;
    /* ═══ 4. BOHR hydrogen atom ═══ */
    var BOV = views.bo, BO = { n: 1, S: null, auto: true, want: 0, msgq: [], emitted: [], last: null, busy: false, wrong: false };
    var A0 = 0.34, EN = function (n) { return -13.6057 / (n * n); }, NMAX = 6;
    function serName(nf) { return nf === 1 ? 'Lyman series (ultraviolet)' : nf === 2 ? 'Balmer series (visible light)' : nf === 3 ? 'Paschen series (infrared)' : 'Brackett series (infrared)'; }
    function buildBo() {
      var v = BOV, i, zoom = 1.6, zT = 1.6, rr = rnd(77); lay(v, -2.0); v.group.position.y = 0; v.elev(0.12); v.size(zoom);
      var nuc = pcl('p', 1.0); nuc.userData.info = 'Nucleus of hydrogen: one proton.'; v.group.add(nuc);
      var el = pcl('e', 1.0); el.userData.info = 'The electron. In Bohr\u2019s model it moves only in certain circular orbits.'; v.group.add(el);
      var rings = [], hl = glowAt(v, 0x5aa0ff, 0.5, 0.5), eh = glowAt(v, 0x7ab8ff, 0.5, 0.6);
      for (i = 1; i <= NMAX; i++) { var pts = [], k; for (k = 0; k < 160; k++) { var a = k / 160 * Math.PI * 2; pts.push(V(Math.cos(a) * A0 * i * i, Math.sin(a) * A0 * i * i, 0)); } var lm = new T.LineBasicMaterial({ color: 0x5b8cf0, transparent: true, opacity: 0.25 }); var lp = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), lm); v.group.add(lp); rings.push({ lp: lp, m: lm }); }
      var lab = []; for (i = 1; i <= NMAX; i++) { var w = wplate('n = ' + i, 0.9, '#9fc4ff'); w.position.set(0.0, A0 * i * i, 0.01); v.group.add(w); w.userData.b = w.scale.clone(); lab.push(w); }
      var TRN = 40, tr = PSet(v, lowS, TRN, new T.MeshBasicMaterial({ color: 0x7fb8ff, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })); tr.m.castShadow = false; tr.done();
      var NPH = 90, PH = PSet(v, lowS, NPH, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); PH.m.castShadow = false; var far = V(0, -90, 0), hist = [];
      v.key.innerHTML = '<div style="font-size:15px;color:#fff">Bohr\u2019s hydrogen atom</div><div><i style="background:' + hexc(PT.p.c) + '"></i>Nucleus: 1 proton</div><div><i style="background:' + hexc(PT.e.c) + '"></i>Electron</div><div class="live" style="margin-top:4px;color:#9fd0ff"></div><div style="font-size:11px;opacity:.8">Orbit radii are in the true ratio 1 : 4 : 9 : 16 : 25 : 36</div>';
      var S = { n: 1, th: 0, tr: null, ph: null, rcur: A0, nxt: null, t: 0 };
      var lad = $('#boLad'), spc = $('#boSp'), lx = lad.getContext('2d'), sx = spc.getContext('2d'); lad.width = 560; lad.height = 250; spc.width = 560; spc.height = 70;
      function nm2col(l) { return hexc(wlRGB(l)); }
      function drawLad() { var W = 560, H = 250, x0 = 70, x1 = 520, top = 16, bot = 230, y = function (E) { return top + (0 - E) / 13.6057 * (bot - top); }; lx.clearRect(0, 0, W, H); lx.font = '600 13px system-ui'; lx.textBaseline = 'middle';
        lx.fillStyle = 'rgba(255,255,255,.55)'; lx.fillText('0 eV  (free electron)', x0 + 8, top - 4); lx.strokeStyle = 'rgba(255,255,255,.25)'; lx.setLineDash([4, 4]); lx.beginPath(); lx.moveTo(x0, top); lx.lineTo(x1, top); lx.stroke(); lx.setLineDash([]);
        for (var n = 1; n <= NMAX; n++) { var yy = y(EN(n)), cur = n === S.n; lx.strokeStyle = cur ? '#8fc0ff' : 'rgba(150,180,230,.55)'; lx.lineWidth = cur ? 3 : 1.5; lx.beginPath(); lx.moveTo(x0, yy); lx.lineTo(x1, yy); lx.stroke(); lx.lineWidth = 1; lx.fillStyle = cur ? '#fff' : 'rgba(255,255,255,.7)'; lx.textAlign = 'right'; lx.fillText('n=' + n, x0 - 8, yy); lx.textAlign = 'left'; lx.fillText(EN(n).toFixed(2) + ' eV', x1 + 6 > 500 ? x1 - 80 : x1 + 6, yy - 8); }
        if (BO.last) { var L = BO.last, ya = y(EN(L.from)), yb = y(EN(L.to)), xx = 300; lx.strokeStyle = nm2col(L.nm); lx.fillStyle = lx.strokeStyle; lx.lineWidth = 3; lx.beginPath(); lx.moveTo(xx, ya); lx.lineTo(xx, yb); lx.stroke(); lx.beginPath(); var dir = yb > ya ? 1 : -1; lx.moveTo(xx, yb); lx.lineTo(xx - 7, yb - 10 * dir); lx.lineTo(xx + 7, yb - 10 * dir); lx.fill(); lx.lineWidth = 1; }
        var ey = y(S.moving ? EN(S.n) + (EN(S.nxt) - EN(S.n)) * S.k : EN(S.n)); lx.fillStyle = '#3b8bff'; lx.beginPath(); lx.arc(180, ey, 9, 0, 7); lx.fill(); lx.strokeStyle = '#fff'; lx.stroke(); lx.textAlign = 'left'; lx.fillStyle = '#fff'; lx.fillText('\u2212', 177, ey); }
      function drawSp() { var W = 560, H = 70, a = 350, b = 800; sx.clearRect(0, 0, W, H); var g = sx.createLinearGradient(0, 0, W, 0); for (var k = 0; k <= 20; k++) { var l = a + (b - a) * k / 20; g.addColorStop(k / 20, hexc(wlRGB(l))); } sx.globalAlpha = 0.18; sx.fillStyle = g; sx.fillRect(0, 14, W, 40); sx.globalAlpha = 1; sx.font = '600 11px system-ui'; sx.fillStyle = 'rgba(255,255,255,.6)'; sx.fillText('350 nm', 2, 64); sx.fillText('800 nm', W - 44, 64);
        BO.emitted.forEach(function (e) { var x = (e.nm - a) / (b - a) * W; if (e.nm < a) { sx.fillStyle = '#b48cff'; sx.fillText('\u25c0 UV', 2, 10); } else if (e.nm > b) { sx.fillStyle = '#ff7a5a'; sx.fillText('IR \u25b6', W - 34, 10); } else { sx.fillStyle = hexc(wlRGB(e.nm)); sx.fillRect(x - 1.5, 14, 3, 40); sx.fillText(Math.round(e.nm), x - 9, 10); } }); }
      function photon(from, dir, nm, hw) { S.ph = { p: from.clone(), d: dir.clone().normalize(), nm: nm, col: wlRGB(nm), t: 0, hw: hw }; }
      function go(m) { if (m === S.n || S.moving) return; if (S.ph) return; var up = m > S.n, nm = 1239.84 / Math.abs(EN(m) - EN(S.n)); BO.last = { from: S.n, to: m, nm: nm }; BO.busy = true;
        if (up) { var ang = rr() * 6.28, rad = (zoom * 1.5 + 2); photon(V(Math.cos(ang) * rad, Math.sin(ang) * rad, 0), V(-Math.cos(ang), -Math.sin(ang), 0), nm, 'abs'); S.pend = m; text('boMsg', 'A photon with exactly the right energy arrives: ' + nm.toFixed(1) + ' nm.'); }
        else { S.nxt = m; S.moving = true; S.k = 0; S.rfrom = A0 * S.n * S.n; S.rto = A0 * m * m; var a2 = rr() * 6.28; S.emit = { nm: nm, dir: V(Math.cos(a2), Math.sin(a2), 0), from: S.n, to: m }; } }
      BO.go = go;
      function sendWrong() { if (S.ph || S.moving) return; var n = S.n, dE = 0.8 * 13.6057 * (1 / (n * n) - 1 / ((n + 1) * (n + 1))), nm = 1239.84 / dE; BO.last = null; photon(V(-(zoom * 1.4 + 2), -zoom * 0.35, 0), V(1, 0, 0), nm, 'wrong'); S.wrongE = dE; text('boMsg', 'A photon of ' + dE.toFixed(2) + ' eV (' + nm.toFixed(0) + ' nm) does not match any jump from n = ' + n + '. It passes through.'); }
      BO.wrongSend = sendWrong; BO.idle = 0;
      return { upd: function (dt, clock) {
        var n = S.n, u = zoom / 4, k;
        if (BO.want) { go(BO.want); BO.want = 0; }
        var rmaxN = Math.max(S.n, S.nxt || 1, S.pend || 1); zT = Math.max(1.3, A0 * rmaxN * rmaxN * 1.5 + 0.6); zoom += (zT - zoom) * Math.min(1, dt * 2.2); v.size(zoom); v.setFloor(-zoom * 1.25); u = zoom / 4;
        var om = 14 / (S.n * S.n * S.n), rN;
        if (S.moving) { S.k = Math.min(1, S.k + dt / 0.8); var e = S.k * S.k * (3 - 2 * S.k); rN = S.rfrom + (S.rto - S.rfrom) * e; var omA = 14 / Math.pow(S.n + (S.nxt - S.n) * e, 3); S.th += omA * dt;
          if (S.k >= 1) { S.n = S.nxt; S.moving = false; S.nxt = null; BO.busy = false; }
          if (S.emit && S.k > 0.05) { var em = S.emit; S.emit = null; BO.emitted.push({ nm: em.nm }); photon(V(Math.cos(S.th) * rN, Math.sin(S.th) * rN, 0), em.dir, em.nm, 'emit'); text('boMsg', 'The electron drops from n = ' + em.from + ' to n = ' + em.to + ' and gives out a photon of ' + em.nm.toFixed(1) + ' nm. ' + serName(em.to) + '.'); drawSp(); } }
        else { S.th += om * dt; rN = A0 * S.n * S.n; }
        if (S.ph) { var P = S.ph; P.t += dt; var sp = 5 * u; P.p.addScaledVector(P.d, sp * dt); var lam = u * (0.22 + P.nm / 1000 * 0.95), perp = V(-P.d.y, P.d.x, 0), kk = 6.2832 / lam, ds = 0.045 * u, c, NN = 70;
          for (c = 0; c < NN; c++) { var sd = (c - NN / 2) * ds, env = Math.exp(-sd * sd / (2 * Math.pow(1.2 * u + lam, 2))), q = P.p.clone().addScaledVector(P.d, sd).addScaledVector(perp, 0.16 * u * env * Math.sin(kk * sd - P.t * 9)); PH.set(c, q, 0.03 * u * (0.3 + env)); PH.col(c, P.col); }
          for (c = NN; c < NPH; c++) PH.set(c, far, 0.0001); PH.done();
          if (P.hw === 'abs' && P.p.length() < rN + 0.05 * u) { S.ph = null; for (c = 0; c < NPH; c++) PH.set(c, far, 0.0001); PH.done(); S.nxt = S.pend; S.pend = null; S.moving = true; S.k = 0; S.rfrom = rN; S.rto = A0 * S.nxt * S.nxt; text('boMsg', 'The photon is absorbed. The electron jumps up to n = ' + S.nxt + '.'); BO.last.from = S.n; BO.last.to = S.nxt; }
          else if (P.p.length() > zoom * 2.6 + 3) { S.ph = null; for (c = 0; c < NPH; c++) PH.set(c, far, 0.0001); PH.done(); BO.busy = false; } }
        else { for (c = 0; c < NPH; c++) PH.set(c, far, 0.0001); PH.done(); }
        var c2 = Math.cos(S.th) * rN, s2 = Math.sin(S.th) * rN; el.position.set(c2, s2, 0); el.scale.setScalar(0.045 * zoom * 1.0 / PT.e.r * PT.e.r * 1.0 / 1.0 * 1.0); el.scale.setScalar(0.05 * zoom); nuc.scale.setScalar(0.07 * zoom);
        hist.unshift(V(c2, s2, 0)); if (hist.length > TRN) hist.pop(); for (k = 0; k < TRN; k++) { var hp = hist[k]; if (hp) tr.set(k, hp, 0.022 * zoom * (1 - k / TRN)); else tr.set(k, far, 0.0001); } tr.done();
        eh.position.set(c2, s2, 0); eh.scale.setScalar(0.35 * zoom); hl.position.set(0, 0, 0); hl.scale.setScalar(0.5 * zoom);
        rings.forEach(function (o, ix) { var cur = ix + 1 === S.n; o.m.opacity = cur ? 0.85 : 0.2; o.m.color.setHex(cur ? 0xb8d6ff : 0x5b8cf0); lab[ix].scale.copy(lab[ix].userData.b).multiplyScalar(0.85 * zoom / 0.9); lab[ix].position.set(0, A0 * (ix + 1) * (ix + 1) + 0.06 * zoom, 0.01); });
        text('boN', 'n = ' + S.n + (S.moving ? ' \u2192 ' + S.nxt : '')); text('boE', 'Energy of this level: ' + EN(S.n).toFixed(2) + ' eV'); text('boR', 'Orbit radius: ' + (S.n * S.n) + ' \u00d7 r\u2081  (' + (0.0529 * S.n * S.n).toFixed(3) + ' nm)');
        if (BO.last) { text('boJ', 'Jump n = ' + BO.last.from + ' \u2194 n = ' + BO.last.to + ': energy ' + Math.abs(EN(BO.last.from) - EN(BO.last.to)).toFixed(2) + ' eV,  wavelength ' + BO.last.nm.toFixed(1) + ' nm'); text('boSer', serName(Math.min(BO.last.from, BO.last.to))); }
        BO.cur = S.n; drawLad(); setLive(v, 'Electron in level n = ' + S.n + '  \u00b7  ' + EN(S.n).toFixed(2) + ' eV');
        if (BO.auto && !S.moving && !S.ph) { BO.idle += dt; if (BO.idle > 2.6) { BO.idle = 0; var m2; do { m2 = 1 + Math.floor(rr() * 5); if (m2 >= S.n && rr() < 0.5) m2 = Math.max(1, S.n - 1 - Math.floor(rr() * 2)); } while (m2 === S.n); go(Math.min(5, m2)); } } else if (!BO.auto) BO.idle = 0; } };
    }
    function loadBo() { BO.S = buildBo(); }
    $$('[data-bo]').forEach(function (b) { b.onclick = function () { BO.auto = false; var t = $('#boAuto'); toggle(t, false, 'Auto jumps'); BO.want = +b.dataset.bo; pressed('bo', b.dataset.bo); }; });
    $('#boWrong').onclick = function () { BO.auto = false; toggle($('#boAuto'), false, 'Auto jumps'); if (BO.wrongSend) BO.wrongSend(); };
    $('#boAuto').onclick = function () { BO.auto = !BO.auto; toggle(this, BO.auto, 'Auto jumps'); };
    var boClock = 0;
    BOV.tick = function (dt) { if (!BO.S) return; boClock += dt; BO.S.upd(Math.min(dt, 0.05), boClock); BOV.group.rotation.set(0, 0, 0); BOV.prog(0); BOV.cap('The electron stays in an orbit with fixed energy. It changes orbit only by absorbing or giving out a photon of exactly the right energy.'); };
    BOV.setIntro('Choose an orbit · send a photon · watch the spectrum build');
    BOV.lazy = loadBo;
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
    /* ═══ 5. WHICH MODEL? ═══ */
    var NM5 = ['Thomson', 'Rutherford', 'Bohr'], CV = views.ch, CC = { S: null };
    var S5 = [
      { n: 'The atom is a sphere of positive charge with electrons embedded in it, like plums in a pudding.', pic: 'a sphere with small particles inside', vig: 'pud', a: 0, why: 'This is Thomson\u2019s plum pudding model. The positive charge is spread through the whole atom.' },
      { n: 'Most alpha particles passed straight through a thin gold foil, but a few bounced back.', pic: 'a beam hitting a thin foil', vig: 'foil', a: 1, why: 'This is Rutherford\u2019s gold foil experiment. It showed that the atom is mostly empty space with a small, dense nucleus.' },
      { n: 'Electrons move only in certain orbits, each with a fixed energy.', pic: 'electrons in circular orbits', vig: 'bohr', a: 2, why: 'Bohr proposed that electrons move in fixed orbits and do not lose energy while they stay in one.' },
      { n: 'All the positive charge and nearly all the mass are in a tiny centre.', pic: 'a tiny centre with space around it', vig: 'ruth', a: 1, why: 'Rutherford named this tiny centre the nucleus.' },
      { n: 'The positive charge is spread evenly, so the atom has no separate nucleus.', pic: 'a sphere with small particles inside', vig: 'pud', a: 0, why: 'In Thomson\u2019s model there is no nucleus. The positive charge fills the whole atom.' },
      { n: 'An electron can jump from one orbit to another by taking in or giving out a photon.', pic: 'electrons in circular orbits', vig: 'bohr', a: 2, why: 'In Bohr\u2019s model the energy of the photon equals the difference between the two orbit energies.' },
      { n: 'This model had a problem: an electron going round the nucleus should lose energy and spiral in.', pic: 'a tiny centre with space around it', vig: 'ruth', a: 1, why: 'Rutherford\u2019s model could not explain why the atom is stable. Bohr\u2019s fixed orbits fixed this problem.' },
      { n: 'Only a very small fraction of alpha particles were turned back by the foil.', pic: 'a beam hitting a thin foil', vig: 'foil', a: 1, why: 'Only a few alpha particles hit a nucleus nearly head-on and bounce back. This led Rutherford to the nucleus.' },
      { n: 'The orbits are numbered n = 1, 2, 3 and the K, L, M shells follow from this idea.', pic: 'electrons in circular orbits', vig: 'bohr', a: 2, why: 'Bohr\u2019s orbits are the energy levels or shells K, L, M and so on.' },
      { n: 'Proposed by J. J. Thomson in 1904 after he discovered the electron.', pic: 'a sphere with small particles inside', vig: 'pud', a: 0, why: 'Thomson found the electron in 1897 and proposed the plum pudding model in 1904.' }
    ];
    function vigQ(v, s) {
      var G = new T.Group(); v.group.add(G); var gm = std(0xffc247, { metalness: 0.5, roughness: 0.25, emissive: 0x4a3000 }), el = pcl('e', 1.0), kind = s.vig, i, parts = [];
      if (kind === 'pud') { var sh = new T.Mesh(new T.SphereGeometry(1.9, 48, 32), new T.MeshPhysicalMaterial({ color: 0xff5468, transparent: true, opacity: 0.25, roughness: 0.1, clearcoat: 1, depthWrite: false, emissive: 0x5a0c18 })); sh.position.y = 0.3; G.add(sh); var rr = rnd(31); for (i = 0; i < 6; i++) { var e = pcl('e', 1.8); e.position.set((rr() - 0.5) * 2.2, 0.3 + (rr() - 0.5) * 2.2, (rr() - 0.5) * 2.2); G.add(e); parts.push(e); } return { upd: function (c) { G.rotation.y = c * 0.4; } }; }
      if (kind === 'ruth') { var nu = new T.Mesh(ASPH, gm); nu.scale.setScalar(0.3); nu.position.y = 0.3; G.add(nu); var gl = glowAt({ group: G }, 0xffa63a, 1.2, 0.6); gl.position.y = 0.3; for (i = 0; i < 4; i++) { var e2 = pcl('e', 1.0, true); G.add(e2); parts.push({ m: e2, R: 1.6 + i * 0.4, th: i * 1.7, tl: i * 0.8 }); } return { upd: function (c) { parts.forEach(function (o) { o.th += 0.03; o.m.position.set(Math.cos(o.th) * o.R, 0.3 + Math.sin(o.th) * o.R * Math.sin(o.tl) * 0.7, Math.sin(o.th) * o.R * Math.cos(o.tl)); }); } }; }
      if (kind === 'bohr') { var nu2 = pcl('p', 0.7, true); nu2.position.y = 0.3; G.add(nu2); for (i = 1; i <= 3; i++) { var pts = [], k; for (k = 0; k < 90; k++) pts.push(V(Math.cos(k / 90 * 6.2832) * 0.55 * i, 0.3, Math.sin(k / 90 * 6.2832) * 0.55 * i)); G.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0.7 }))); var e3 = pcl('e', 1.0, true); G.add(e3); parts.push({ m: e3, R: 0.55 * i, th: i * 2.1, w: 0.06 / (i * i) * 4 }); } return { upd: function (c) { parts.forEach(function (o) { o.th += o.w; o.m.position.set(Math.cos(o.th) * o.R, 0.3, Math.sin(o.th) * o.R); }); } }; }
      var foil = new T.Mesh(new T.BoxGeometry(0.06, 2.6, 2.6), goldMat()); foil.position.y = 0.3; G.add(foil); var al = PSet({ group: G }, lowS, 16, std(0xffd24a, { emissive: 0xaa7a10 })), tmp = V(0, 0, 0), sc = new T.Mesh(new T.SphereGeometry(3.6, 36, 24, Math.PI * 0.55, Math.PI * 0.9), new T.MeshBasicMaterial({ color: 0x35b068, transparent: true, opacity: 0.12, side: T.DoubleSide })); sc.position.y = 0.3; G.add(sc);
      return { upd: function (c) { for (var j = 0; j < 16; j++) { var u = (c * 0.35 + j / 16) % 1, ph = j * 2.4, x = -3.6 + u * 3.6; if (u < 0.5 || j % 8 !== 0 && j % 5 !== 0) { var xx = u < 0.5 ? -3.6 + u * 2 * 3.6 : 3.6 * (u - 0.5) * 2; tmp.set(xx, 0.3 + (j - 8) * 0.12, (j % 3 - 1) * 0.3); } else { var d = j % 8 === 0 ? -1 : 1, w = (u - 0.5) * 2 * 3.6; tmp.set(d * w * 0.8, 0.3 + w * 0.5 * (j % 2 ? 1 : -1) * (d > 0 ? 0.9 : 0.4), 0); } al.set(j, tmp, 0.1); } al.done(); } };
    }
    var Q5 = LensQuiz({ id: 'ch', attr: 'ch', list: S5, stride: 3, names: NM5, prompt: 'Read the clue, look at the picture and choose the model.',
      reads: function (s, Q) { text('chName', s.n); text('chComp', 'In the picture: ' + s.pic); text('chMethod', Q.ans ? NM5[s.a] + '\u2019s model' : 'Choose below'); },
      build: function (s, Q) { var v = CV; lay(v, -2.45); v.size(5.0); v.elev(0.26); CC.S = vigQ(v, s); v.key.innerHTML = '<div style="font-size:15px;color:#fff">Which model?</div><div style="max-width:230px;font-size:12px">' + s.n + '</div>'; } });
    CV.tick = function (dt) { Q5.step(dt, CV); CC.S.upd(Q5.clock, dt); CV.cap(Q5.ans ? Q5.cur().why : 'Which model is it? Use the clue and the picture.'); };
    CV.setIntro('Drag to rotate · choose the model');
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
