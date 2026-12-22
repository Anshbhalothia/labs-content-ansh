/* TAB 4 — Compare: malleable metal vs brittle ionic crystal under a shear blow */
(function () {
  'use strict';
  const NX = 7, NY = 4, NZ = 2, SPLIT = 2; // rows with j >= SPLIT are pushed
  const SC = 0.36; // scene units per Å
  const dCu = 2.56, dNaCl = 2.82; // nearest-neighbour distances, Å
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // Electrostatic energy between the two halves of the ion block (Coulomb's law, arbitrary units)
  function ionicEnergy(s) {
    const top = [], bot = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
      const q = (i + j + k) % 2 ? -1 : 1;
      (j >= SPLIT ? top : bot).push({ x: i + (j >= SPLIT ? s : 0), y: j, z: k, q });
    }
    let E = 0;
    top.forEach((a) => bot.forEach((b) => { E += (a.q * b.q) / Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }));
    return E;
  }

  const tab = {
    id: 'shape',
    scaleNote: 'Simplified layers · not to scale',
    s: 0,
    broken: false,
    anim: null,
    autoT: 0,

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 5.5, 21], target: [0, 2.4, 0], minD: 7, maxD: 32, benchSize: [20, 7] }));
      const scn = st.scene;
      // energy curve (computed once)
      const E0 = Math.abs(ionicEnergy(0));
      this.curve = [];
      for (let i = 0; i <= 40; i++) { const s = i / 40; this.curve.push([s, ionicEnergy(s) / E0]); }
      this.chart = new Lab.Chart(Lab.$('sh-chart'), { x: [0, 1], y: [-1.1, 0.6], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [-1, -0.5, 0, 0.5], zero: 0, xLabel: 'shift (in particle spacings)', yLabel: 'energy', yFmt: (v) => v });

      this.metal = this.makeBlock('metal', -4.3);
      this.ionic = this.makeBlock('ionic', 4.3);
      scn.add(this.metal.root, this.ionic.root);
      this.apply();
    },

    bindUI() {
      Lab.$('sh-shift').addEventListener('input', (e) => { Lab.userTookControl(this); this.anim = null; this.s = e.target.value / 100; this.apply(); });
      Lab.$('sh-strike').addEventListener('click', () => { Lab.userTookControl(this); this.strike(); });
    },

    makeBlock(kind, x0) {
      const root = new THREE.Group();
      root.position.x = x0;
      const d = kind === 'metal' ? dCu : dNaCl;
      const W = (NX - 1) * d, H = (NY - 1) * d;
      // anvil
      const anvil = new THREE.Mesh(new THREE.BoxGeometry(W * SC + 1.4, 0.5, 2.4), Lab.mat.metal(0x5d636c, 0.45));
      anvil.position.y = 0.25;
      anvil.receiveShadow = anvil.castShadow = true;
      root.add(anvil);
      const model = new THREE.Group();
      model.scale.setScalar(SC);
      model.position.set(-W * SC / 2, 0.5 + 0.55 * d * SC + 0.15, -(NZ - 1) * d * SC / 2);
      root.add(model);
      const bottom = new THREE.Group(), top = new THREE.Group();
      model.add(bottom, top);
      const sites = { botA: [], botB: [], topA: [], topB: [] };
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
        const p = V3(i * d, j * d, k * d);
        const isA = kind === 'metal' ? true : (i + j + k) % 2 === 0;
        sites[(j >= SPLIT ? 'top' : 'bot') + (isA ? 'A' : 'B')].push(j >= SPLIT ? p.sub(V3(0, 0, 0)) : p);
      }
      const S = Lab.struct;
      if (kind === 'metal') {
        const mat = Lab.mat.metal(0xe8a07a, 0.3);
        bottom.add(S.spheres(sites.botA, 1.28 * 0.62, mat));
        top.add(S.spheres(sites.topA, 1.28 * 0.62, mat));
        // electron sea
        const n = 70;
        this.eMat = this.eMat || new THREE.MeshStandardMaterial({ color: 0x2f8fff, emissive: 0x1c7cff, emissiveIntensity: 0.9 });
        const e = new THREE.InstancedMesh(Lab.geo.sphereLo, this.eMat, n);
        model.add(e);
        const data = [];
        for (let i = 0; i < n; i++) data.push({ p: V3(Math.random() * W, Math.random() * H, Math.random() * d), v: V3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(2.5) });
        root.userData.sea = { e, data, W, H, d };
      } else {
        const na = Lab.mat.atom(0x9b7bea), cl = Lab.mat.atom(0x58d07a);
        bottom.add(S.spheres(sites.botA, 1.02 * 0.62, na), S.spheres(sites.botB, 1.81 * 0.62, cl));
        top.add(S.spheres(sites.topA, 1.02 * 0.62, na), S.spheres(sites.topB, 1.81 * 0.62, cl));
        // +/− marks on the front face next to the slip plane
        for (let i = 0; i < NX; i++) [SPLIT - 1, SPLIT].forEach((j) => {
          const k = NZ - 1, plus = (i + j + k) % 2 === 0;
          const l = Lab.label(plus ? '+' : '−', 'plain ' + (plus ? 'pos' : 'neg'));
          l.position.set(i * d, j * d, k * d + 1.9);
          (j >= SPLIT ? top : bottom).add(l);
        });
        // repulsion arrows (shown when like charges line up)
        const arrows = new THREE.Group();
        const cone = new THREE.ConeGeometry(0.35, 0.9, 12);
        const am = new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0 });
        for (let i = 0; i < NX - 1; i++) {
          const up = new THREE.Mesh(cone, am); up.position.set(i * d + d, (SPLIT - 0.5) * d + 0.8, NZ * d); arrows.add(up);
          const dn = new THREE.Mesh(cone, am); dn.rotation.z = Math.PI; dn.position.set(i * d + d, (SPLIT - 0.5) * d - 0.8, NZ * d); arrows.add(dn);
        }
        model.add(arrows);
        root.userData.arrows = am;
      }
      // slip plane (dashed line on the front)
      const pts = [V3(-1.5, (SPLIT - 0.5) * d, (NZ - 1) * d + 1.6), V3(W + d + 1.5, (SPLIT - 0.5) * d, (NZ - 1) * d + 1.6)];
      const sl = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xffd27a, dashSize: 0.6, gapSize: 0.4 }));
      sl.computeLineDistances();
      model.add(sl);
      const slL = Lab.label('slip plane', 'warn');
      slL.position.set(W + d + 2.6, (SPLIT - 0.5) * d, (NZ - 1) * d + 1.6);
      model.add(slL);
      const title = Lab.label(kind === 'metal' ? 'Copper (metallic)' : 'Sodium chloride (ionic)', 'big');
      title.position.set(0, 0.5 + H * SC + 2.3, 0);
      root.add(title);
      const result = Lab.label('', 'ok');
      result.position.set(0, -0.2, 1.6);
      root.add(result);
      // hammer pivot: swings in the x–y plane and strikes the left face of the upper layers
      const hp = new THREE.Group();
      const hitY = model.position.y + (SPLIT + 0.5) * d * SC;
      hp.position.set(-W * SC / 2 - 0.62, hitY + 1.97, 0);
      const hammer = Lab.props.hammer();
      hammer.rotation.z = -Math.PI / 2; // handle hangs down from the pivot
      hammer.scale.setScalar(0.85);
      hammer.position.set(-0.25, 0.75, 0);
      hp.add(hammer);
      root.add(hp);
      return { root, model, top, bottom, d, W, H, result, hp, kind };
    },

    strike() {
      if (this.broken || this.s > 0.01) this.reset(true);
      this.anim = { t: 0 };
    },

    apply() {
      const s = this.s;
      Lab.$('sh-shift').value = Math.round(s * 100);
      Lab.$('sh-shift-out').textContent = s.toFixed(2) + ' of 1 spacing';
      Lab.$('sh-dist').textContent = Math.round(s * dNaCl * 100) + ' pm (NaCl) · ' + Math.round(s * dCu * 100) + ' pm (Cu)';
      const E = this.energyAt(s);
      if (s >= 0.72) this.broken = true;
      Lab.$('sh-metal').innerHTML = s < 0.02 ? 'Layers bonded' : '<span class="yes">Layers slide but stay bonded</span> — the metal changes shape (malleable)';
      Lab.$('sh-ionic').innerHTML = this.broken ? '<span class="no">Like charges face each other → repulsion → crystal splits (brittle)</span>' : E < 0 ? 'Layers still attract' + (s > 0.2 ? ' (weaker)' : '') : '<span class="dim">Layers now repel</span>';
      Lab.$('sh-state').textContent = this.broken ? 'Salt crystal broken' : s > 0.02 ? 'Shifting…' : 'Not struck';
      if (!this.stage) return;
      // metal: upper layers slide by s·d
      this.metal.top.position.x = s * dCu;
      this.metal.result.element.textContent = s > 0.95 ? 'Bends: layers slide, bonding remains' : '';
      this.metal.result.visible = s > 0.95;
      // ionic: upper layers slide; once broken the halves separate and stay separated
      const I = this.ionic;
      I.top.position.x = s * dNaCl;
      const gap = this.broken ? 2.2 : 0;
      this.gapNow = this.gapNow === undefined ? gap : this.gapNow;
      this.gapTarget = gap;
      I.result.element.textContent = this.broken ? 'Shatters: like charges repel' : '';
      I.result.element.className = 'lbl warn';
      I.result.visible = this.broken;
      const rep = Lab.clamp((E + 0.05) / 0.4, 0, 1);
      this.ionic.root.userData.arrows.opacity = this.broken ? 0.9 : rep * 0.9;
      this.chart.draw([{ pts: this.curve, color: '#1a9b50' }, { pts: [[0, -1], [1, -1]], color: '#c0703f' }], { x: s, y: E, color: '#DC143C' });
      const g = this.chart.g;
      g.fillStyle = '#a35a2c'; g.font = '10px system-ui'; g.textAlign = 'left';
      g.fillText('Cu: stays bonded (simplified)', 46, (this.chart.c.clientHeight || 150) - 36);
      g.fillStyle = '#117a4f'; g.fillText('NaCl (calculated)', 46, 22);
    },

    energyAt(s) {
      if (!this.curve) return -1;
      const i = Math.min(39, Math.floor(s * 40)), f = s * 40 - i;
      return Lab.lerp(this.curve[i][1], this.curve[i + 1][1], f);
    },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        if (this.autoT > 0.8 && !this.anim && this.s === 0) this.strike();
        if (this.autoT > 7) { this.reset(true); this.autoT = 0; }
      }
      // hammer swing and resulting layer shift
      [this.metal, this.ionic].forEach((b) => { b.hp.rotation.z = this.hammerAngle; });
      if (this.anim) {
        this.anim.t += dt;
        const t = this.anim.t;
        if (t < 0.45) this.hammerAngle = Lab.lerp(-1.1, 0, (t / 0.45) ** 2); // swing down (accelerating)
        else if (t < 1.25) { this.hammerAngle = 0.25 * Lab.smooth((t - 0.45) / 0.8); this.s = Lab.smooth((t - 0.45) / 0.8); this.apply(); }
        else if (t < 2.2) this.hammerAngle = Lab.lerp(0.25, -1.1, Lab.smooth((t - 1.25) / 0.95));
        else { this.anim = null; this.hammerAngle = -1.1; }
      }
      if (this.hammerAngle === undefined) this.hammerAngle = -1.1;
      // crack opening (smooth)
      if (this.gapTarget !== undefined) {
        this.gapNow += (this.gapTarget - this.gapNow) * Math.min(1, dt * 4);
        this.ionic.top.position.y = this.gapNow;
        this.ionic.top.rotation.z = this.gapNow * 0.035;
      }
      // electron sea moves through the whole metal
      const sea = this.metal.root.userData.sea;
      const m4 = new THREE.Matrix4();
      const xmax = sea.W + this.s * dCu;
      sea.data.forEach((q, i) => {
        q.p.addScaledVector(q.v, dt);
        if (q.p.x < -0.5 || q.p.x > xmax + 0.5) q.v.x *= -1;
        if (q.p.y < -0.5 || q.p.y > sea.H + 0.5) q.v.y *= -1;
        if (q.p.z < -0.5 || q.p.z > sea.d + 0.5) q.v.z *= -1;
        q.p.x = Lab.clamp(q.p.x, -0.5, xmax + 0.5); q.p.y = Lab.clamp(q.p.y, -0.5, sea.H + 0.5); q.p.z = Lab.clamp(q.p.z, -0.5, sea.d + 0.5);
        // electrons below the slip plane stay over the lower layers' extent
        if (q.p.y < (SPLIT - 0.5) * sea.d && q.p.x > sea.W + 0.5) { q.p.x = sea.W + 0.5; q.v.x = -Math.abs(q.v.x); }
        if (q.p.y > (SPLIT - 0.5) * sea.d && q.p.x < this.s * dCu - 0.5) { q.p.x = this.s * dCu - 0.5; q.v.x = Math.abs(q.v.x); }
        m4.makeScale(0.42, 0.42, 0.42).setPosition(q.p);
        sea.e.setMatrixAt(i, m4);
      });
      sea.e.instanceMatrix.needsUpdate = true;
    },

    onMode() { this.autoT = 0; },
    statusExtra() { return this.broken ? 'crystal broken' : null; },
    reset(keepView) {
      this.anim = null;
      this.s = 0;
      this.broken = false;
      this.hammerAngle = -1.1;
      this.apply();
      if (!keepView) { this.autoT = 0; Lab.resetView(); }
    },
    activate() { this.apply(); },
  };
  Lab.register(tab);
})();
