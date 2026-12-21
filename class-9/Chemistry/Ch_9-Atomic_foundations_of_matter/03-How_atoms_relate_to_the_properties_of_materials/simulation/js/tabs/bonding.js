/* TAB 2 — Visualize: how particles are held together (bonding) */
(function () {
  'use strict';
  const S = () => Lab.struct;
  const SC = 0.42; // scene units per Å

  const TYPES = {
    metallic: {
      example: 'Copper, Cu', particles: 'Positive metal ions + delocalised electrons', neighbours: 12,
      holds: 'Attraction between positive ions and a “sea” of delocalised (free) electrons',
      free: '<span class="yes">Yes</span> — delocalised electrons move through the whole metal',
      props: [['Conducts electricity as a solid', '<span class="yes">Yes</span>'], ['Melting point', 'Usually high (Cu 1085 °C)'], ['When hammered', 'Bends: malleable, ductile']],
      take: '<b>Metallic bonding</b> is non-directional: every ion is attracted to the electrons all around it.',
    },
    ionic: {
      example: 'Sodium chloride, NaCl', particles: 'Na⁺ and Cl⁻ ions', neighbours: 6,
      holds: 'Strong electrostatic attraction between oppositely charged ions, in all directions',
      free: '<span class="no">No</span> — electrons are held by the ions, and the ions are fixed in place',
      props: [['Conducts electricity as a solid', '<span class="no">No</span> (yes when molten or dissolved)'], ['Melting point', 'High (NaCl 801 °C)'], ['When hammered', 'Shatters: hard but brittle']],
      take: '<b>Ionic bonding</b>: a metal atom transfers electron(s) to a non-metal atom; the ions formed attract each other.',
    },
    covalent: {
      example: 'Diamond, C', particles: 'C atoms', neighbours: 4,
      holds: 'Shared pairs of electrons (covalent bonds) linking every atom into one giant 3D network',
      free: '<span class="no">No</span> — all outer electrons are locked in bonds',
      props: [['Conducts electricity as a solid', '<span class="no">No</span> (graphite is an exception)'], ['Melting point', 'Very high — many strong bonds must break'], ['Hardness', 'Very hard (diamond)']],
      take: '<b>Covalent network</b>: millions of strong covalent bonds in every direction make the structure rigid and hard.',
    },
    molecular: {
      example: 'Iodine, I₂', particles: 'I₂ molecules', neighbours: null,
      holds: 'Strong covalent bond <i>inside</i> each molecule; only weak forces <i>between</i> molecules',
      free: '<span class="no">No</span> — molecules are neutral and electrons stay in the bonds',
      props: [['Conducts electricity as a solid', '<span class="no">No</span>'], ['Melting point', 'Low (I₂ 114 °C, ice 0 °C)'], ['Hardness', 'Soft, crumbly crystals']],
      take: '<b>Simple molecular</b>: melting only separates molecules (weak forces); the covalent bonds inside them do not break.',
    },
  };

  const tab = {
    id: 'bonding',
    scaleNote: 'Particle sizes reduced so the structure is visible',
    type: 'metallic',
    showE: true,
    highlight: false,
    autoT: 0,
    tr: null, // electron transfer animation state

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 4.2, 12.5], target: [0, 2.3, 0], minD: 4, maxD: 22, benchSize: [12, 6] }));
      this.holder = new THREE.Group();
      this.holder.position.y = 2.5;
      this.holder.scale.setScalar(SC);
      st.scene.add(this.holder);
      // pedestal under the model
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.18, 64), Lab.mat.metal(0x222831, 0.35));
      ped.position.y = 0.09;
      ped.receiveShadow = true;
      st.scene.add(ped);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.02, 8, 96), new THREE.MeshBasicMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0.6 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.19;
      st.scene.add(ring);
      this.eMat = new THREE.MeshStandardMaterial({ color: 0x2f8fff, emissive: 0x1c7cff, emissiveIntensity: 0.9, roughness: 0.3 });
      this.build(this.type);
    },

    bindUI() {
      Lab.radio('bd-types', 'type', (v) => { Lab.userTookControl(this); this.build(v); });
      Lab.$('bd-electrons').addEventListener('change', (e) => { this.showE = e.target.checked; this.applyToggles(); });
      Lab.$('bd-highlight').addEventListener('change', (e) => { this.highlight = e.target.checked; this.applyToggles(); });
      Lab.$('bd-transfer').addEventListener('click', () => { Lab.userTookControl(this); this.startTransfer(); });
    },

    clear() {
      if (this.model) Lab.disposeTree(this.model);
      if (this.trGroup) { Lab.disposeTree(this.trGroup); this.trGroup = null; }
      this.tr = null;
      this.model = null;
    },

    build(type) {
      this.type = type;
      Lab.setRadio('bd-types', 'type', type);
      this.fillPanel();
      if (!this.stage) return;
      this.clear();
      const g = (this.model = new THREE.Group());
      const L = Lab.struct.DATA;
      g.userData = { dimMats: [], electrons: null, eData: null, hi: new THREE.Group(), labels: [] };
      const add = (o, dim = true) => { g.add(o); if (dim && o.material) g.userData.dimMats.push(o.material); return o; };
      const lbl = (p, t, c) => { const o = Lab.label(t, c || ''); o.position.copy(p); g.add(o); g.userData.labels.push(o); return o; };
      const hiMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb02e, emissiveIntensity: 0.55, roughness: 0.35 });

      if (type === 'metallic') {
        const pts = S().fcc(L.copper.a, 2);
        add(S().spheres(pts, L.copper.r * 0.55, Lab.mat.metal(L.copper.color, 0.28)));
        // positive charge marks on front ions
        const box = new THREE.Box3().setFromPoints(pts);
        const front = pts.reduce((a, b) => (b.z + b.y * 0.01 > a.z + a.y * 0.01 ? b : a));
        lbl(front.clone().add(new THREE.Vector3(0, 1.2, 0)), 'positive metal ion', 'pos');
        // electron sea: one delocalised electron per Cu atom (simplified)
        const n = pts.length;
        const e = new THREE.InstancedMesh(Lab.geo.sphereLo, this.eMat, n);
        const data = [];
        for (let i = 0; i < n; i++) {
          const p = new THREE.Vector3(Lab.lerp(box.min.x, box.max.x, Math.random()), Lab.lerp(box.min.y, box.max.y, Math.random()), Lab.lerp(box.min.z, box.max.z, Math.random()));
          const v = new THREE.Vector3().randomDirection ? new THREE.Vector3().randomDirection() : new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
          data.push({ p, v: v.multiplyScalar(2.2) });
        }
        add(e, false);
        g.userData.electrons = e;
        g.userData.eData = { kind: 'sea', data, box: box.expandByScalar(0.6) };
        lbl(new THREE.Vector3(box.max.x + 0.5, box.max.y + 0.8, 0), 'delocalised electrons (e⁻)', 'neg');
        // highlight: centre atom + 12 nearest neighbours
        const c = pts.reduce((a, b) => (b.length() < a.length() ? b : a));
        const nn = pts.filter((p) => Math.abs(p.distanceTo(c) - L.copper.a / Math.SQRT2) < 0.05);
        g.userData.hi.add(S().spheres([c], L.copper.r * 0.62, hiMat), S().spheres(nn, L.copper.r * 0.58, Lab.mat.metal(0xffc58a, 0.2)));
      } else if (type === 'ionic') {
        const rs = S().rockSalt(L.nacl.a, 4, 4, 4);
        add(S().spheres(rs.na, L.nacl.rNa * 0.6, Lab.mat.atom(L.nacl.colorNa)));
        add(S().spheres(rs.cl, L.nacl.rCl * 0.6, Lab.mat.atom(L.nacl.colorCl)));
        const pick = (arr) => arr.reduce((a, b) => (b.y * 2 + b.z > a.y * 2 + a.z ? b : a));
        lbl(pick(rs.na).clone().add(new THREE.Vector3(0, 1.0, 0)), 'Na⁺', 'pos');
        lbl(pick(rs.cl).clone().add(new THREE.Vector3(0, 1.4, 0)), 'Cl⁻', 'neg');
        // highlight: one Na⁺ deep inside and its 6 Cl⁻ neighbours
        const c = rs.na.reduce((a, b) => (b.length() < a.length() ? b : a));
        const nn = rs.cl.filter((p) => Math.abs(p.distanceTo(c) - rs.d) < 0.05);
        g.userData.hi.add(S().spheres([c], L.nacl.rNa * 0.7, hiMat), S().spheres(nn, L.nacl.rCl * 0.66, Lab.mat.atom(0x9dffb8, { emissive: 0x2a8a4a, emissiveIntensity: 0.4 })));
        const attract = Lab.bondMesh(nn.map((p) => [c, p]), 0.06, new THREE.MeshBasicMaterial({ color: 0xffe08a }));
        g.userData.hi.add(attract);
      } else if (type === 'covalent') {
        const dm = S().diamond(L.diamond.a, 2);
        add(S().spheres(dm.atoms, 0.42, Lab.mat.atom(L.diamond.color, { metalness: 0.05 })));
        add(Lab.bondMesh(dm.bonds, 0.11, Lab.mat.bond(0xc8d4e2)));
        lbl(dm.atoms.reduce((a, b) => (b.y > a.y ? b : a)).clone().add(new THREE.Vector3(0, 0.9, 0)), 'C atom');
        // shared electron pairs on every bond
        const pairs = [];
        const up = new THREE.Vector3(0, 1, 0);
        dm.bonds.forEach(([a, b]) => {
          const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
          const dir = new THREE.Vector3().subVectors(b, a).normalize();
          const perp = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
          pairs.push({ mid, dir, perp, ph: Math.random() * 6 });
        });
        const e = new THREE.InstancedMesh(Lab.geo.sphereLo, this.eMat, pairs.length * 2);
        add(e, false);
        g.userData.electrons = e;
        g.userData.eData = { kind: 'pairs', data: pairs };
        const b0 = dm.bonds.reduce((a, b) => (a[0].z + a[1].z > b[0].z + b[1].z ? a : b));
        lbl(new THREE.Vector3().addVectors(b0[0], b0[1]).multiplyScalar(0.5).add(new THREE.Vector3(0, -0.7, 0.4)), 'shared electron pair = covalent bond', 'neg');
        const c = dm.atoms.reduce((a, b) => (b.length() < a.length() ? b : a));
        const nn = dm.atoms.filter((p) => Math.abs(p.distanceTo(c) - dm.bondLen) < 0.05);
        g.userData.hi.add(S().spheres([c], 0.55, hiMat), S().spheres(nn, 0.5, Lab.mat.atom(0xd6e6ff, { emissive: 0x335577, emissiveIntensity: 0.4 })));
        g.userData.hi.add(Lab.bondMesh(nn.map((p) => [c, p]), 0.16, new THREE.MeshBasicMaterial({ color: 0xffe08a })));
        const al = Lab.label('4 bonds, 109.5° apart', 'ok');
        al.position.copy(c).add(new THREE.Vector3(0, 2.2, 0));
        g.userData.hi.add(al);
      } else {
        // Iodine: I–I 267 pm; molecules ~430 pm apart (simplified arrangement)
        const mols = [];
        const sp = 4.4, bl = 2.67;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) {
          const c = new THREE.Vector3((i - 1) * sp, (j - 0.5) * sp, (k - 1) * sp);
          const ang = (i + j + k) % 2 ? 0.6 : -0.6;
          const axis = new THREE.Vector3(Math.cos(ang), 0.35 * (j ? 1 : -1), Math.sin(ang)).normalize();
          mols.push({ c, axis, ph: Math.random() * 6 });
        }
        const atomMat = Lab.mat.atom(0xffffff, { metalness: 0.1 });
        const atoms = new THREE.InstancedMesh(Lab.geo.sphere, atomMat, mols.length * 2);
        const bonds = new THREE.InstancedMesh(Lab.geo.cyl, Lab.mat.bond(0xd0b8ee), mols.length);
        atoms.castShadow = true;
        add(atoms); add(bonds);
        const e = new THREE.InstancedMesh(Lab.geo.sphereLo, this.eMat, mols.length * 2);
        add(e, false);
        g.userData.electrons = e;
        g.userData.eData = { kind: 'mol', data: mols, atoms, bonds, bl };
        // weak intermolecular forces: dashed links between neighbouring molecule centres
        const pos = [];
        mols.forEach((a, i) => mols.forEach((b, j) => { if (j > i && Math.abs(a.c.distanceTo(b.c) - sp) < 0.01) pos.push(a.c.x, a.c.y, a.c.z, b.c.x, b.c.y, b.c.z); }));
        const lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const ls = new THREE.LineSegments(lg, new THREE.LineDashedMaterial({ color: 0xffd27a, dashSize: 0.35, gapSize: 0.3, transparent: true, opacity: 0.5 }));
        ls.computeLineDistances();
        add(ls);
        const top = mols.reduce((a, b) => (b.c.y + b.c.z > a.c.y + a.c.z ? b : a));
        lbl(top.c.clone().add(new THREE.Vector3(0, 2.2, 0)), 'I₂ molecule');
        lbl(new THREE.Vector3(sp * 1.35, 0, sp * 0.5), 'weak forces between molecules', 'warn');
        g.userData.hiMol = top;
        g.userData.hi.add(new THREE.Group());
        const hl = Lab.label('strong covalent bond inside', 'ok');
        hl.position.copy(top.c).add(new THREE.Vector3(0, -1.6, 0));
        g.userData.hi.add(hl);
        g.userData.hiMat = hiMat;
      }
      g.add(g.userData.hi);
      this.holder.add(g);
      this.applyToggles();
      this.updateElectrons(0);
    },

    applyToggles() {
      if (!this.model) return;
      const u = this.model.userData;
      if (u.electrons) u.electrons.visible = this.showE;
      u.hi.visible = this.highlight;
      u.dimMats.forEach((m) => {
        if (!m.userData.hasOwnProperty('o')) m.userData.o = m.opacity;
        if (this.type === 'molecular') return;
        m.transparent = this.highlight || m.transparent;
        m.opacity = this.highlight ? 0.18 : m.userData.o;
        m.depthWrite = !this.highlight;
      });
      u.labels.forEach((l) => (l.visible = !this.highlight));
      const t = TYPES[this.type];
      Lab.$('bd-transfer').disabled = this.type !== 'ionic';
      Lab.$('bd-take').innerHTML = (this.highlight && t.neighbours ? `Highlighted: one particle and its <b>${t.neighbours}</b> nearest neighbours. ` : '') + t.take;
    },

    fillPanel() {
      const t = TYPES[this.type];
      Lab.$('bd-example').textContent = t.example;
      Lab.$('bd-particles').textContent = t.particles;
      Lab.$('bd-holds').innerHTML = t.holds;
      Lab.$('bd-free').innerHTML = t.free;
      Lab.$('bd-props').innerHTML = t.props.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
      Lab.$('bd-take').innerHTML = t.take;
      Lab.$('bd-transfer').disabled = this.type !== 'ionic';
    },

    updateElectrons(dt) {
      const u = this.model && this.model.userData;
      if (!u || !u.eData) return;
      const m = new THREE.Matrix4(), e = u.electrons, d = u.eData;
      const t = Lab.time;
      if (d.kind === 'sea') {
        d.data.forEach((q, i) => {
          q.p.addScaledVector(q.v, dt);
          ['x', 'y', 'z'].forEach((k) => {
            if (q.p[k] < d.box.min[k]) { q.p[k] = d.box.min[k]; q.v[k] = Math.abs(q.v[k]); }
            if (q.p[k] > d.box.max[k]) { q.p[k] = d.box.max[k]; q.v[k] = -Math.abs(q.v[k]); }
          });
          // random scattering keeps motion irregular, as for free electrons
          if (Math.random() < dt * 1.5) q.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(2.2);
          m.makeScale(0.2, 0.2, 0.2).setPosition(q.p);
          e.setMatrixAt(i, m);
        });
      } else if (d.kind === 'pairs') {
        d.data.forEach((q, i) => {
          const w = Math.sin(t * 2 + q.ph) * 0.18;
          [1, -1].forEach((s, k) => {
            const p = q.mid.clone().addScaledVector(q.perp, 0.17 * s).addScaledVector(q.dir, w * s);
            m.makeScale(0.13, 0.13, 0.13).setPosition(p);
            e.setMatrixAt(i * 2 + k, m);
          });
        });
      } else if (d.kind === 'mol') {
        const up = new THREE.Vector3(0, 1, 0), q4 = new THREE.Quaternion();
        d.data.forEach((q, i) => {
          // small vibrations/rocking of each molecule (illustrative thermal motion)
          const ax = q.axis.clone().applyAxisAngle(up, Math.sin(t * 1.3 + q.ph) * 0.12);
          const c = q.c.clone().add(new THREE.Vector3(Math.sin(t * 1.7 + q.ph) * 0.08, Math.cos(t * 1.4 + q.ph) * 0.08, 0));
          const hi = this.highlight && q === u.hiMol;
          const r = hi ? 1.25 : 1.15;
          const a = c.clone().addScaledVector(ax, d.bl / 2), b = c.clone().addScaledVector(ax, -d.bl / 2);
          m.makeScale(r, r, r).setPosition(a); d.atoms.setMatrixAt(i * 2, m);
          m.makeScale(r, r, r).setPosition(b); d.atoms.setMatrixAt(i * 2 + 1, m);
          q4.setFromUnitVectors(up, ax);
          m.compose(c, q4, new THREE.Vector3(0.3, d.bl, 0.3)); d.bonds.setMatrixAt(i, m);
          const perp = new THREE.Vector3().crossVectors(ax, up).normalize();
          [1, -1].forEach((s, k) => { m.makeScale(0.14, 0.14, 0.14).setPosition(c.clone().addScaledVector(perp, 0.32 * s)); e.setMatrixAt(i * 2 + k, m); });
          if (d.atoms.setColorAt) {
            const col = new THREE.Color(hi ? 0xffc857 : 0x8a4fc0);
            d.atoms.setColorAt(i * 2, col); d.atoms.setColorAt(i * 2 + 1, col);
          }
        });
        d.atoms.instanceMatrix.needsUpdate = true;
        if (d.atoms.instanceColor) d.atoms.instanceColor.needsUpdate = true;
        d.bonds.instanceMatrix.needsUpdate = true;
      }
      e.instanceMatrix.needsUpdate = true;
    },

    /* Na atom (r 186 pm) gives its outer electron to Cl atom (r 99 pm) → Na⁺ (102 pm) + Cl⁻ (181 pm) */
    startTransfer() {
      if (this.type !== 'ionic') this.build('ionic');
      if (this.trGroup) Lab.disposeTree(this.trGroup);
      const g = (this.trGroup = new THREE.Group());
      const na = new THREE.Mesh(Lab.geo.sphere, Lab.mat.atom(0x9b7bea, { transparent: true, opacity: 0.92 }));
      const cl = new THREE.Mesh(Lab.geo.sphere, Lab.mat.atom(0x58d07a, { transparent: true, opacity: 0.92 }));
      na.castShadow = cl.castShadow = true;
      const el = new THREE.Mesh(Lab.geo.sphereLo, this.eMat);
      el.scale.setScalar(0.28);
      const glow = Lab.glow(0x66c8ff, 1.6, 0.9);
      el.add(glow); glow.scale.setScalar(5);
      const lNa = Lab.label('', 'big'), lCl = Lab.label('', 'big'), lMid = Lab.label('', 'ok');
      g.add(na, cl, el, lNa, lCl, lMid);
      this.holder.add(g);
      this.model.visible = false;
      this.holder.rotation.y = 0; // face the camera so both atoms are visible
      this.tr = { t: 0, na, cl, el, lNa, lCl, lMid };
    },

    stepTransfer(dt) {
      const T = this.tr;
      T.t += dt;
      const t = T.t;
      const rNa = Lab.lerp(1.86, 1.02, Lab.smooth((t - 3) / 1.5));
      const rCl = Lab.lerp(0.99, 1.81, Lab.smooth((t - 3) / 1.5));
      const sep = Lab.lerp(7.5, 2.82, Lab.smooth((t - 4.8) / 1.6));
      T.na.scale.setScalar(rNa); T.cl.scale.setScalar(rCl);
      T.na.position.set(-sep / 2, 0, 0); T.cl.position.set(sep / 2, 0, 0);
      // outer electron orbits Na, jumps to Cl, then orbits Cl
      const a = t * 3;
      let p;
      if (t < 1.4) p = new THREE.Vector3(-sep / 2 + Math.cos(a) * (rNa + 0.5), Math.sin(a) * (rNa + 0.5) * 0.6, Math.sin(a) * 0.6);
      else if (t < 3) {
        const k = Lab.smooth((t - 1.4) / 1.6);
        p = new THREE.Vector3(Lab.lerp(-sep / 2 + rNa + 0.5, sep / 2 - rCl - 0.5, k), Math.sin(k * Math.PI) * 1.6, 0);
      } else p = new THREE.Vector3(T.cl.position.x + Math.cos(a) * (rCl + 0.45), Math.sin(a) * (rCl + 0.45) * 0.6, Math.sin(a) * 0.6);
      T.el.position.copy(p);
      const after = t > 3.2;
      T.lNa.element.innerHTML = after ? 'Na⁺ ion · 11 p⁺, 10 e⁻' : 'Na atom · 11 p⁺, 11 e⁻';
      T.lCl.element.innerHTML = after ? 'Cl⁻ ion · 17 p⁺, 18 e⁻' : 'Cl atom · 17 p⁺, 17 e⁻';
      T.lNa.element.className = 'lbl big' + (after ? ' pos' : '');
      T.lCl.element.className = 'lbl big' + (after ? ' neg' : '');
      T.lNa.position.set(T.na.position.x, rNa + 1.4, 0);
      T.lCl.position.set(T.cl.position.x, rCl + 1.4, 0);
      T.lMid.element.textContent = t < 1.4 ? 'Na has 1 outer electron' : t < 3.2 ? 'electron transferred' : t < 4.8 ? 'ions form: Na⁺ shrinks, Cl⁻ grows' : 'opposite charges attract';
      T.lMid.position.set(0, -2.8, 0);
      if (t > 8.5) {
        Lab.disposeTree(this.trGroup);
        this.trGroup = null;
        this.tr = null;
        this.model.visible = true;
      }
    },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        const order = ['metallic', 'ionic', 'covalent', 'molecular'];
        if (this.autoT > (this.type === 'ionic' ? 13 : 8)) {
          this.autoT = 0;
          this.build(order[(order.indexOf(this.type) + 1) % 4]);
          if (this.type === 'ionic') this.startTransfer();
        }
      }
      if (this.tr) this.stepTransfer(dt);
      this.updateElectrons(dt);
      if (!Lab.reducedMotion && !this.tr) this.holder.rotation.y += dt * 0.15;
    },

    onMode(mode) {
      this.autoT = 0;
      if (mode === 'auto') { this.build('metallic'); }
    },
    statusExtra() { return this.tr ? 'electron transfer' : null; },
    reset() {
      this.autoT = 0;
      this.showE = true; this.highlight = false;
      Lab.$('bd-electrons').checked = true; Lab.$('bd-highlight').checked = false;
      this.holder.rotation.y = 0;
      this.build('metallic');
      Lab.resetView();
    },
  };
  Lab.register(tab);
})();
