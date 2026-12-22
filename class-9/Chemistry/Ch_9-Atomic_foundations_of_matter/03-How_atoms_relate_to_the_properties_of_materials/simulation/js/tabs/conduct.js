/* TAB 3 — Experiment: electrical conductivity of different materials
   Circuit: 6.0 V battery, 12 Ω bulb (6 V, 0.5 A), ammeter, switch, test sample, in series.
   I = (V − V_electrodes) / (R_bulb + R_sample). Bulb power P = I²·R_bulb. */
(function () {
  'use strict';
  const V_BAT = 6.0, R_BULB = 12, P_RATED = 3.0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // Resistivity values (Ω·m) at ~25 °C and sample geometry → R = ρL/A
  const MATS = {
    copper: { name: 'Copper wire', solid: true, rho: 1.68e-8, L: 0.028, A: Math.PI * 0.0005 ** 2, carriers: 'Delocalised electrons', conducts: true },
    graphite: { name: 'Graphite rod', solid: true, rho: 1.0e-5, L: 0.028, A: Math.PI * 0.0025 ** 2, carriers: 'Delocalised electrons (within the layers)', conducts: true },
    naclSolid: { name: 'Solid sodium chloride', solid: true, rho: 1e14, L: 0.028, A: 0.009 * 0.009, carriers: 'None free: ions are locked in the lattice', conducts: false },
    naclAq: { name: 'Salt solution (1 mol/L)', solid: false, sigma: 8.58, carriers: 'Moving ions: Na⁺ and Cl⁻', conducts: true },
    sugarAq: { name: 'Sugar solution', solid: false, sigma: 5e-4, carriers: 'None: sugar molecules are neutral', conducts: false },
    diamond: { name: 'Diamond (synthetic plate)', solid: true, rho: 1e13, L: 0.028, A: 0.010 * 0.0012, carriers: 'None free: all electrons in bonds', conducts: false },
  };
  // solution cell modelled as two plates 1.5 cm² facing each other 1.2 cm apart
  const CELL_L = 0.012, CELL_A = 1.5e-4, V_ELEC = 2.2; // V_ELEC: minimum voltage used up by reactions at the electrodes (simplified)

  function solve(key) {
    const m = MATS[key];
    const R = m.solid ? (m.rho * m.L) / m.A : CELL_L / (m.sigma * CELL_A);
    const Vdrive = m.solid ? V_BAT : Math.max(0, V_BAT - V_ELEC);
    const I = Vdrive / (R_BULB + R);
    return { R, I, P: I * I * R_BULB, Vb: I * R_BULB };
  }
  function fmtI(I) {
    if (I < 1e-9) return '≈ 0 A';
    if (I < 1e-3) return Math.round(I * 1e6) + ' µA';
    return I.toFixed(I < 0.1 ? 3 : 2) + ' A';
  }
  function fmtR(R) {
    if (R < 1) return Lab.sci(R, 2) + ' Ω';
    if (R < 1e4) return R.toFixed(1) + ' Ω';
    return '~10' + Lab.sup(Math.round(Math.log10(R))) + ' Ω';
  }

  const tab = {
    id: 'conduct',
    scaleNote: 'Electron speed exaggerated · particle view not to scale',
    mat: 'copper',
    closed: false,
    closedFor: 0,
    autoT: 0,
    autoIdx: 0,
    results: {},

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [-0.6, 11.5, 17.5], target: [-0.6, 1.6, 0.4], minD: 6, maxD: 34, benchSize: [19, 10], fov: 40 }));
      const s = st.scene;
      const P = Lab.props;
      // components
      const bat = P.battery(); bat.position.set(-6.5, 0, 0.8); s.add(bat);
      this.amm = P.ammeter(); this.amm.group.position.set(-3.2, 0, -2.6); s.add(this.amm.group);
      this.bulb = P.bulb(); this.bulb.group.position.set(0.6, 0, -2.6); s.add(this.bulb.group);
      [-0.3, 1.5].forEach((x) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 12), Lab.mat.metal(0xc8a24a, 0.3)); t.position.set(x, 0.35, -2.6); s.add(t); });
      this.sw = P.knifeSwitch(); this.sw.group.position.set(-1.2, 0, 3.0); s.add(this.sw.group);
      // labels
      const L = (t, p, c) => { const o = Lab.label(t, c); o.position.copy(p); s.add(o); return o; };
      L('Battery 6.0 V', V3(-6.5, 1.5, 0.8));
      L('+', V3(-4.6, 1.3, -0.2), 'plain pos');
      L('−', V3(-4.6, 1.3, 1.8), 'plain neg');
      L('Ammeter', V3(-3.2, 3.0, -2.6));
      L('Bulb', V3(0.6, 2.6, -2.6));
      L('Switch', V3(-1.2, 1.3, 3.0));
      this.sampleLabel = L('', V3(4.6, 2.0, 1.2), 'big');
      this.eLabel = L('e⁻ flow: − → +', V3(-3.6, 0.6, 3.0), 'neg');

      // test station: solids between clips, solutions in a beaker with carbon plate electrodes
      this.solidStation = new THREE.Group();
      const clipA = P.clip(0xc73a32); clipA.position.set(3.0, 0.55, 1.2);
      const clipB = P.clip(0x23272e); clipB.position.set(6.2, 0.55, 1.2); clipB.rotation.y = Math.PI;
      this.solidStation.add(clipA, clipB);
      [2.6, 6.6].forEach((x) => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.5, 12), Lab.mat.plastic(0x15181d)); post.position.set(x, 0.25, 1.2); this.solidStation.add(post); });
      s.add(this.solidStation);
      this.samples = {
        copper: new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 16), P.copperMat()),
        graphite: new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 3.0, 24), new THREE.MeshPhysicalMaterial({ color: 0x3a3f47, roughness: 0.4, metalness: 0.55 })),
        naclSolid: new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 0.9), new THREE.MeshPhysicalMaterial({ color: 0xf3f6fb, roughness: 0.25, transparent: true, opacity: 0.88, clearcoat: 0.8 })),
        diamond: new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: 0.45, clearcoat: 1, envMapIntensity: 3 })),
      };
      Object.entries(this.samples).forEach(([k, m]) => {
        if (k === 'copper' || k === 'graphite') m.rotation.z = Math.PI / 2;
        m.position.set(4.6, 0.55, 1.2);
        m.castShadow = true;
        this.solidStation.add(m);
      });
      this.liqStation = new THREE.Group();
      const bk = P.beaker(1.35, 2.7, 0.62, 0xa8d4ff);
      bk.group.position.set(4.6, 0, 1.2);
      this.liquid = bk.liquid;
      this.liqStation.add(bk.group);
      const plateMat = new THREE.MeshPhysicalMaterial({ color: 0x2e3238, roughness: 0.5, metalness: 0.4 });
      [4.0, 5.2].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.1, 0.8), plateMat); p.position.set(x, 1.95, 1.2); p.castShadow = true; this.liqStation.add(p); });
      const elA = Lab.label('carbon electrode', ''); elA.position.set(3.4, 3.7, 1.2); this.liqStation.add(elA);
      s.add(this.liqStation);

      // wires (points listed in the direction of electron flow)
      this.fixedWires = {
        W1: [V3(-4.95, 0.95, 1.8), V3(-4.6, 0.07, 2.4), V3(-2.7, 0.07, 3.1), V3(-1.95, 0.75, 3.0)],
        W4: [V3(-0.3, 0.45, -2.6), V3(-0.9, 0.07, -3.3), V3(-2.0, 0.07, -3.6), V3(-2.5, 2.6, -3.0), V3(-2.5, 2.3, -2.6)],
        W5: [V3(-3.9, 2.3, -2.6), V3(-4.2, 2.6, -3.1), V3(-4.9, 0.07, -2.4), V3(-5.1, 0.07, -0.9), V3(-4.95, 0.95, -0.2)],
      };
      this.wireGroup = new THREE.Group();
      s.add(this.wireGroup);
      [['W1', 0x23272e], ['W4', 0xc73a32], ['W5', 0xc73a32]].forEach(([k, c]) => this.wireGroup.add(P.wire(this.fixedWires[k], c)));
      this.stationWires = new THREE.Group();
      s.add(this.stationWires);

      // electrons in the circuit
      this.eMat = new THREE.MeshStandardMaterial({ color: 0x2f8fff, emissive: 0x1c7cff, emissiveIntensity: 0.9 });
      this.eMesh = new THREE.InstancedMesh(Lab.geo.sphereLo, this.eMat, 260);
      s.add(this.eMesh);
      this.eOffset = 0;

      this.buildInset();
      this.setMat(this.mat);
    },

    bindUI() {
      Lab.radio('cd-mats', 'mat', (v) => { Lab.userTookControl(this); this.setMat(v); });
      Lab.$('cd-switch').addEventListener('click', () => { Lab.userTookControl(this); this.setClosed(!this.closed); });
    },

    setClosed(on) {
      this.closed = on;
      this.closedFor = 0;
      const b = Lab.$('cd-switch');
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? 'Open switch' : 'Close switch';
      this.updateReadouts();
    },

    setMat(key) {
      this.mat = key;
      Lab.setRadio('cd-mats', 'mat', key);
      this.closedFor = 0;
      this._recorded = false;
      this.updateReadouts();
      if (!this.stage) return;
      const m = MATS[key];
      this.solidStation.visible = m.solid;
      this.liqStation.visible = !m.solid;
      Object.entries(this.samples).forEach(([k, o]) => (o.visible = k === key));
      this.sampleLabel.element.textContent = m.name;
      this.sampleLabel.position.y = m.solid ? 1.5 : 4.4;
      this.buildStationWires(m.solid);
      this.fillInset(key);
    },

    buildStationWires(solid) {
      while (this.stationWires.children.length) Lab.disposeTree(this.stationWires.children[0]);
      const P = Lab.props;
      let W2, W3, sample;
      if (solid) {
        W2 = [V3(-0.45, 0.75, 3.0), V3(0.2, 0.07, 3.3), V3(6.6, 0.07, 3.1), V3(7.6, 0.07, 1.8), V3(7.0, 0.55, 1.2)];
        sample = [{ a: V3(7.0, 0.55, 1.2), b: V3(2.2, 0.55, 1.2), kind: 'sample' }];
        W3 = [V3(2.2, 0.55, 1.2), V3(1.7, 0.07, 1.0), V3(2.2, 0.07, -1.6), V3(1.5, 0.45, -2.6)];
      } else {
        W2 = [V3(-0.45, 0.75, 3.0), V3(0.2, 0.07, 3.3), V3(6.4, 0.07, 3.1), V3(6.8, 2.2, 1.8), V3(5.8, 4.1, 1.2), V3(5.2, 3.55, 1.2)];
        sample = [
          { a: V3(5.2, 3.5, 1.2), b: V3(5.2, 0.6, 1.2), kind: 'wire' },
          { a: V3(5.2, 0.6, 1.2), b: V3(4.0, 0.6, 1.2), kind: 'liquid' },
          { a: V3(4.0, 0.6, 1.2), b: V3(4.0, 3.5, 1.2), kind: 'wire' },
        ];
        W3 = [V3(4.0, 3.55, 1.2), V3(3.3, 4.1, 1.2), V3(2.6, 2.0, 0.4), V3(2.3, 0.07, -1.4), V3(1.5, 0.45, -2.6)];
      }
      this.stationWires.add(P.wire(W2, 0x23272e), P.wire(W3, 0xc73a32));
      // full electron path: battery − → switch → sample → bulb → ammeter → battery +
      const C = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const segs = [
        { c: C(this.fixedWires.W1), kind: 'wire' },
        { c: new THREE.LineCurve3(V3(-1.95, 0.62, 3.0), V3(-0.45, 0.62, 3.0)), kind: 'wire' },
        { c: C(W2), kind: 'wire' },
        ...sample.map((s) => ({ c: new THREE.LineCurve3(s.a, s.b), kind: s.kind })),
        { c: C(W3), kind: 'wire' },
        { c: new THREE.LineCurve3(V3(1.5, 0.45, -2.6), V3(-0.3, 0.45, -2.6)), kind: 'hidden' },
        { c: C(this.fixedWires.W4), kind: 'wire' },
        { c: new THREE.LineCurve3(V3(-2.5, 2.3, -2.6), V3(-3.9, 2.3, -2.6)), kind: 'hidden' },
        { c: C(this.fixedWires.W5), kind: 'wire' },
        { c: new THREE.LineCurve3(V3(-4.95, 0.95, -0.2), V3(-4.95, 0.95, 1.8)), kind: 'hidden' },
      ];
      let total = 0;
      segs.forEach((s) => { s.len = s.c.getLength(); s.start = total; total += s.len; });
      this.path = { segs, total };
      this.nE = Math.min(260, Math.floor(total / 0.42));
    },

    pathAt(u) {
      const P = this.path;
      u = ((u % P.total) + P.total) % P.total;
      for (const s of P.segs) if (u < s.start + s.len) return { p: s.c.getPointAt((u - s.start) / s.len), kind: s.kind };
      const s = P.segs[P.segs.length - 1];
      return { p: s.c.getPointAt(1), kind: s.kind };
    },

    updateReadouts() {
      const r = solve(this.mat), m = MATS[this.mat];
      const I = this.closed ? r.I : 0;
      Lab.$('cd-current').textContent = fmtI(I);
      Lab.$('cd-power').textContent = I * I * R_BULB < 1e-4 ? '≈ 0 W' : (I * I * R_BULB).toFixed(2) + ' W';
      Lab.$('cd-rsample').textContent = fmtR(r.R);
      Lab.$('cd-vbulb').textContent = (I * R_BULB < 0.01 ? '0.00' : (I * R_BULB).toFixed(2)) + ' V';
      Lab.$('cd-carriers').textContent = m.carriers;
      this.I = I;
    },

    record() {
      const r = solve(this.mat), m = MATS[this.mat];
      const f = r.P / P_RATED;
      const bulb = f > 0.5 ? '<span class="yes">Bright</span>' : f > 0.02 ? '<span class="dim">Dim</span>' : '<span class="no">Off</span>';
      this.results[this.mat] = `<tr><td>${m.name}</td><td>${bulb}</td><td>${fmtI(r.I)}</td></tr>`;
      Lab.$('cd-results').innerHTML = Object.values(this.results).join('');
    },

    /* ----- particle-view inset (second scene, drawn into a corner of the same canvas) ----- */
    buildInset() {
      const s = (this.iScene = new THREE.Scene());
      s.add(new THREE.AmbientLight(0xffffff, 0.55));
      const dl = new THREE.DirectionalLight(0xffffff, 1.4);
      dl.position.set(3, 5, 10);
      s.add(dl);
      s.environment = Lab.envMap;
      this.iCam = new THREE.OrthographicCamera(-11, 11, 6, -6, 0.1, 50);
      this.iCam.position.set(0, 0, 20);
      const bar = (x, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 12, 1), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 })); m.position.x = x; s.add(m); };
      bar(-10.6, 0x3a78c0); bar(10.6, 0xc0453a);
      this.iGroup = new THREE.Group();
      s.add(this.iGroup);
    },

    fillInset(key) {
      while (this.iGroup.children.length) Lab.disposeTree(this.iGroup.children[0]);
      const g = this.iGroup;
      const parts = (this.iParts = []);
      const inst = (n, r, mat) => { const m = new THREE.InstancedMesh(Lab.geo.sphereLo, mat, n); g.add(m); return m; };
      const col = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.4 }, o));
      const eMat = col(0x7fd0ff, { emissive: 0x3db8ff, emissiveIntensity: 1.6 });
      const legend = [];
      const R = (a, b) => a + Math.random() * (b - a);
      if (key === 'copper' || key === 'graphite') {
        const ions = [];
        if (key === 'copper') {
          for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) ions.push(V3(-8.8 + i * 2.2, -4.4 + j * 2.2, 0));
          legend.push(['#d9824a', 'Cu⁺ ion (fixed)'], ['#7fd0ff', 'free electron']);
        } else {
          const a = 1.9;
          for (let i = -7; i <= 7; i++) for (let j = -4; j <= 4; j++) [[0, 0], [a / 2, a / (2 * Math.sqrt(3))]].forEach(([bx, by]) => {
            const x = i * a + (j * a) / 2 + bx - (Math.floor(j / 2) * a), y = (j * a * Math.sqrt(3)) / 2 + by;
            if (Math.abs(x) < 9.8 && Math.abs(y) < 5.3) ions.push(V3(x, y, 0));
          });
          legend.push(['#6c7480', 'C atom in a layer'], ['#7fd0ff', 'delocalised electron']);
        }
        const im = inst(ions.length, 1, col(key === 'copper' ? 0xd9824a : 0x6c7480, { metalness: 0.4 }));
        ions.forEach((p, i) => im.setMatrixAt(i, new THREE.Matrix4().makeScale(key === 'copper' ? 0.75 : 0.42, key === 'copper' ? 0.75 : 0.42, 0.75).setPosition(p)));
        if (key === 'graphite') {
          const bonds = [];
          ions.forEach((p, i) => ions.forEach((q, j) => { if (j > i && Math.abs(p.distanceTo(q) - 1.9 / Math.sqrt(3)) < 0.05) bonds.push([p, q]); }));
          g.add(Lab.bondMesh(bonds, 0.1, col(0x9aa4b4)));
        }
        const em = inst(40, 0.22, eMat);
        for (let i = 0; i < 40; i++) parts.push({ m: em, i, p: V3(R(-10, 10), R(-5.3, 5.3), 0.6), v: V3(R(-1, 1), R(-1, 1), 0).normalize().multiplyScalar(3), q: -1, s: 0.22 });
      } else if (key === 'naclSolid' || key === 'diamond') {
        if (key === 'naclSolid') {
          const na = [], cl = [];
          for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) (((i + j) % 2) ? cl : na).push(V3(-9 + i * 2, -5 + j * 2, 0));
          const mn = inst(na.length, 1, col(0x9b7bea)), mc = inst(cl.length, 1, col(0x58d07a));
          na.forEach((p, i) => parts.push({ m: mn, i, home: p, p: p.clone(), s: 0.55, fixed: true }));
          cl.forEach((p, i) => parts.push({ m: mc, i, home: p, p: p.clone(), s: 0.95, fixed: true }));
          legend.push(['#9b7bea', 'Na⁺'], ['#58d07a', 'Cl⁻'], ['#ffb35c', 'ions vibrate but cannot move away']);
        } else {
          const at = [];
          for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) at.push(V3(-8.8 + i * 2.2, -4.4 + j * 2.2, 0));
          const ma = inst(at.length, 1, col(0x9fb4c9));
          at.forEach((p, i) => parts.push({ m: ma, i, home: p, p: p.clone(), s: 0.55, fixed: true }));
          const bonds = [];
          at.forEach((p, i) => at.forEach((q, j) => { if (j > i && Math.abs(p.distanceTo(q) - 2.2) < 0.05) bonds.push([p, q]); }));
          g.add(Lab.bondMesh(bonds, 0.1, col(0xc8d4e2)));
          const ep = inst(bonds.length * 2, 1, eMat);
          bonds.forEach(([a, b], k) => {
            const mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a).normalize(), pp = V3(-d.y, d.x, 0);
            [1, -1].forEach((sg, h) => ep.setMatrixAt(k * 2 + h, new THREE.Matrix4().makeScale(0.17, 0.17, 0.17).setPosition(mid.clone().addScaledVector(pp, 0.25 * sg).setZ(0.7))));
          });
          legend.push(['#9fb4c9', 'C atom'], ['#7fd0ff', 'electrons held in bonds (shown flat)']);
        }
      } else {
        // solution: water molecules + solute particles
        const wm = inst(46, 1, col(0x5f8fb8, { transparent: true, opacity: 0.45 }));
        for (let i = 0; i < 46; i++) parts.push({ m: wm, i, p: V3(R(-10, 10), R(-5.3, 5.3), -0.8), v: V3(R(-1, 1), R(-1, 1), 0).multiplyScalar(2.2), s: 0.38, q: 0 });
        if (key === 'naclAq') {
          const mn = inst(10, 1, col(0x9b7bea)), mc = inst(10, 1, col(0x58d07a));
          for (let i = 0; i < 10; i++) {
            parts.push({ m: mn, i, p: V3(R(-10, 10), R(-5, 5), 0.5), v: V3(R(-1, 1), R(-1, 1), 0).multiplyScalar(1.6), s: 0.55, q: +1 });
            parts.push({ m: mc, i, p: V3(R(-10, 10), R(-5, 5), 0.5), v: V3(R(-1, 1), R(-1, 1), 0).multiplyScalar(1.6), s: 0.95, q: -1 });
          }
          legend.push(['#9b7bea', 'Na⁺ → moves to − side'], ['#58d07a', 'Cl⁻ → moves to + side'], ['#5f8fb8', 'water']);
        } else {
          const ms = inst(9, 1, col(0xf1e6c8));
          for (let i = 0; i < 9; i++) parts.push({ m: ms, i, p: V3(R(-10, 10), R(-5, 5), 0.5), v: V3(R(-1, 1), R(-1, 1), 0).multiplyScalar(1.1), s: 1.05, q: 0 });
          legend.push(['#f1e6c8', 'sugar molecule (neutral)'], ['#5f8fb8', 'water']);
        }
      }
      this.iParts.meshes = new Set(parts.map((p) => p.m));
      Lab.$('inset-legend').innerHTML = legend.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('');
      this.stepInset(0);
    },

    stepInset(dt) {
      const m4 = new THREE.Matrix4();
      const t = Lab.time;
      const drive = this.closed && MATS[this.mat].conducts ? Math.min(1, this.I / 0.5) + 0.35 : 0;
      this.iParts.forEach((q, k) => {
        if (q.fixed) {
          // thermal vibration about a fixed lattice site
          q.p.set(q.home.x + Math.sin(t * 7 + k * 1.7) * 0.12, q.home.y + Math.cos(t * 6 + k * 2.3) * 0.12, q.home.z);
        } else {
          // random thermal motion plus a drift caused by the electric field (electrons/anions → +, cations → −)
          if (Math.random() < dt * 2) q.v.add(V3(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(2.5)).clampLength(0, 3.2);
          q.p.addScaledVector(q.v, dt);
          if (q.q) q.p.x += -q.q * drive * 2.4 * dt;
          if (q.p.y > 5.4) { q.p.y = 5.4; q.v.y = -Math.abs(q.v.y); }
          if (q.p.y < -5.4) { q.p.y = -5.4; q.v.y = Math.abs(q.v.y); }
          // particles leaving at one electrode re-enter at the other (electrode reactions not shown)
          if (q.p.x > 10) q.p.x = drive && q.q ? -10 : (q.v.x = -Math.abs(q.v.x), 10);
          if (q.p.x < -10) q.p.x = drive && q.q ? 10 : (q.v.x = Math.abs(q.v.x), -10);
        }
        m4.makeScale(q.s, q.s, q.s).setPosition(q.p);
        q.m.setMatrixAt(q.i, m4);
      });
      this.iParts.meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
    },

    onResize(w, h) {
      const iw = Math.round(Math.min(280, w * (w < 600 ? 0.4 : 0.36))), ih = Math.round(Math.min(190, iw * 0.6));
      Lab.viewport.style.setProperty('--inset-w', iw + 'px');
      Lab.viewport.style.setProperty('--inset-h', ih + 'px');
      this.inset = { w: iw, h: ih };
    },

    afterRender(r) {
      const box = document.querySelector('.inset-ends');
      if (!box || !this.inset) return;
      if (!this._rect || this._rectW !== Lab.w || this._rectH !== Lab.h) {
        const vb = Lab.viewport.getBoundingClientRect(), b = box.getBoundingClientRect();
        this._rect = { x: b.left - vb.left + 1, y: Lab.h - (b.top - vb.top) - b.height + 1, w: b.width - 2, h: b.height - 2 };
        this._rectW = Lab.w; this._rectH = Lab.h;
      }
      const R = this._rect;
      const a = R.w / R.h;
      this.iCam.left = -11; this.iCam.right = 11; this.iCam.top = 11 / a; this.iCam.bottom = -11 / a;
      this.iCam.updateProjectionMatrix();
      r.setScissorTest(true);
      r.setScissor(R.x, R.y, R.w, R.h);
      r.setViewport(R.x, R.y, R.w, R.h);
      r.setClearColor(0x05080d, 0.92);
      r.clear();
      r.render(this.iScene, this.iCam);
      r.setClearColor(0x000000, 0);
      r.setScissorTest(false);
    },

    activate() { this._rect = null; },

    update(dt, rdt) {
      // Auto mode: test every material in turn and fill the results table
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        const keys = Object.keys(MATS);
        if (this.autoT > 1.2 && !this.closed && this.autoT < 2) this.setClosed(true);
        if (this.autoT > 5.5) {
          this.setClosed(false);
          this.autoIdx = (keys.indexOf(this.mat) + 1) % keys.length;
          this.setMat(keys[this.autoIdx]);
          this.autoT = 0;
        }
      }
      if (this.closed && dt > 0) {
        this.closedFor += dt;
        if (this.closedFor > 1.0 && !this._recorded) { this.record(); this._recorded = true; }
      } else if (!this.closed) this._recorded = false;

      const I = this.closed ? this.I : 0;
      const P = I * I * R_BULB, f = P / P_RATED;
      this.sw.set(this.closed, rdt);
      this.amm.set(I, rdt);
      const vis = f > 0.003 ? Math.pow(f, 0.6) : 0;
      this.bulb.filamentMat.emissiveIntensity = vis * 3.2;
      this.bulb.filamentMat.emissive.setHSL(0.07 + 0.05 * vis, 1, 0.5);
      this.bulb.glow.material.opacity = vis * 0.95;
      this.bulb.glow.scale.setScalar(1.5 + 2.2 * vis);
      this.bulb.light.intensity = vis * 3;

      // electrons in wires: always present; they drift only when a current flows
      const sol = !MATS[this.mat].solid, ins = !MATS[this.mat].conducts;
      this.eOffset += dt * (I > 1e-3 ? 0.5 + 3.0 * (I / 0.5) : 0);
      const m4 = new THREE.Matrix4();
      const spacing = this.path.total / this.nE;
      let n = 0;
      for (let i = 0; i < this.nE; i++) {
        const at = this.pathAt(i * spacing + this.eOffset);
        if (at.kind === 'hidden' || (at.kind === 'liquid') || (at.kind === 'sample' && ins)) continue;
        m4.makeScale(0.075, 0.075, 0.075).setPosition(at.p.x, at.p.y + 0.02, at.p.z);
        this.eMesh.setMatrixAt(n++, m4);
      }
      this.eMesh.count = n;
      this.eMesh.instanceMatrix.needsUpdate = true;
      this.eLabel.visible = I > 1e-3;
      this.stepInset(dt);
    },

    onMode(mode) {
      this.autoT = 0;
      if (mode === 'auto') { this.setClosed(false); this.setMat('copper'); }
    },
    statusExtra() { return this.closed ? 'circuit closed' : 'circuit open'; },
    reset() {
      this.autoT = 0;
      this.results = {};
      Lab.$('cd-results').innerHTML = '<tr class="empty-row"><td colspan="3">No tests yet</td></tr>';
      this.setClosed(false);
      this.setMat('copper');
      Lab.resetView();
    },
  };
  Lab.register(tab);
})();
