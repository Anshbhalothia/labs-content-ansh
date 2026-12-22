/* TAB 1 — Explore: zoom from a real sample down to its particles */
(function () {
  'use strict';
  const D = () => Lab.struct.DATA;
  const NA = 6.022e23;
  const LAT_SCALE = 0.34; // scene units per Å for the particle model

  const info = {
    copper: { title: 'Copper, Cu', particle: 'Cu atoms (metal)', nn: 'a/√2', perFU: 1, note: 'Copper atoms pack closely in a regular, repeating pattern (a crystal lattice).' },
    nacl: { title: 'Sodium chloride, NaCl', particle: 'Na⁺ and Cl⁻ ions', perFU: 2, note: 'Each Na⁺ ion is surrounded by 6 Cl⁻ ions, and each Cl⁻ by 6 Na⁺. The cube shape of salt grains comes from this cubic arrangement.' },
    diamond: { title: 'Diamond, C', particle: 'C atoms', perFU: 1, note: 'Every carbon atom is bonded to 4 others in a rigid 3D network.' },
    graphite: { title: 'Graphite, C', particle: 'C atoms', perFU: 1, note: 'Carbon atoms form flat sheets of hexagons. The sheets are stacked 335 pm apart and held only by weak forces.' },
  };

  const tab = {
    id: 'explore',
    scaleNote: 'Particle model: not to scale with the object',
    sample: 'copper',
    zoom: 0,
    autoT: 0,
    macros: {},

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 4.6, 11.5], target: [0, 1.7, 0], minD: 4, maxD: 22, benchSize: [14, 7] }));
      this.pivot = new THREE.Group();
      this.pivot.position.y = 1.1;
      st.scene.add(this.pivot);
      this.latticeHolder = new THREE.Group();
      this.latticeHolder.position.y = 2.6;
      st.scene.add(this.latticeHolder);
      this.macroLabel = Lab.label('', 'big');
      st.scene.add(this.macroLabel);
      this.setSample(this.sample);
      this.applyZoom();
    },

    bindUI() {
      Lab.radio('ex-samples', 'sample', (v) => { Lab.userTookControl(this); this.setSample(v); });
      Lab.$('ex-zoom').addEventListener('input', (e) => {
        Lab.userTookControl(this);
        this.zoom = e.target.value / 100;
        this.applyZoom();
      });
    },

    makeMacro(key) {
      if (this.macros[key]) return this.macros[key];
      const P = Lab.props;
      let o;
      if (key === 'copper') o = P.copperCoil();
      else if (key === 'nacl') o = P.saltCrystals();
      else if (key === 'diamond') { o = new THREE.Group(); const gem = P.diamondGem(1.0); gem.position.y = 0; o.add(gem); const glint = Lab.glow(0xcfe6ff, 1.2, 0.5); glint.position.set(0.2, 1.25, 0.2); o.add(glint); }
      else o = P.graphiteBlock();
      o.position.y = -1.1;
      const mats = [];
      o.traverse((m) => { if (m.material) { m.material.userData.baseOpacity = m.material.opacity; m.material.userData.baseTransparent = m.material.transparent; mats.push(m.material); } });
      this.macros[key] = { obj: o, mats };
      return this.macros[key];
    },

    buildLattice(key) {
      if (this.lattice) Lab.disposeTree(this.lattice);
      const g = new THREE.Group();
      const S = Lab.struct, d = D()[key];
      const labels = [];
      if (key === 'copper') {
        const pts = S.fcc(d.a, 3);
        g.add(S.spheres(pts, d.r * 0.62, Lab.mat.metal(d.color, 0.26)));
        labels.push([pts.reduce((a, b) => (b.y > a.y ? b : a)), 'Cu atom']);
      } else if (key === 'nacl') {
        const rs = S.rockSalt(d.a, 5, 5, 5);
        g.add(S.spheres(rs.na, d.rNa * 0.62, Lab.mat.atom(d.colorNa)));
        g.add(S.spheres(rs.cl, d.rCl * 0.62, Lab.mat.atom(d.colorCl)));
        const pick = (arr, sx) => arr.reduce((a, b) => (b.y * 3 + b.x * sx > a.y * 3 + a.x * sx ? b : a));
        labels.push([pick(rs.na, -1), 'Na⁺ ion', 'pos'], [pick(rs.cl, 1), 'Cl⁻ ion', 'neg']);
      } else if (key === 'diamond') {
        const dm = S.diamond(d.a, 3);
        g.add(S.spheres(dm.atoms, 0.45, Lab.mat.atom(d.color, { metalness: 0.05 })));
        g.add(Lab.bondMesh(dm.bonds, 0.13, Lab.mat.bond(0xc8d4e2)));
        labels.push([dm.atoms.reduce((a, b) => (b.y > a.y ? b : a)), 'C atom (4 bonds)']);
      } else {
        const layers = S.graphite(3, 6.5);
        layers.forEach((L) => {
          g.add(S.spheres(L.atoms, 0.4, Lab.mat.atom(d.color, { metalness: 0.15 })));
          g.add(Lab.bondMesh(L.bonds, 0.12, Lab.mat.bond(0x9aa4b4)));
        });
        const top = layers[2].atoms.reduce((a, b) => (b.x > a.x ? b : a));
        labels.push([top, 'Layer of C atoms']);
        // weak forces between layers: faint dashed connectors
        const dash = new THREE.LineDashedMaterial({ color: 0x8fb7ff, dashSize: 0.25, gapSize: 0.2, transparent: true, opacity: 0.55 });
        const pos = [];
        layers[1].atoms.filter((_, i) => i % 7 === 0).forEach((p) => { pos.push(p.x, p.y, p.z, p.x, p.y + d.layer, p.z); });
        const lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const ls = new THREE.LineSegments(lg, dash);
        ls.computeLineDistances();
        g.add(ls);
        labels.push([new THREE.Vector3(-6.2, 0, 0), 'Weak forces between layers']);
      }
      labels.forEach(([p, t, c]) => { const L = Lab.label(t, c || ''); L.position.copy(p).multiplyScalar(1); L.position.y += 0.9; g.add(L); });
      // scale bar: 500 pm (in the holder, so it does not rotate with the lattice)
      if (this.bar) Lab.disposeTree(this.bar);
      const bar = (this.bar = new THREE.Group());
      const barMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const b = new THREE.Mesh(new THREE.BoxGeometry(5, 0.06, 0.06), barMat);
      bar.add(b);
      [-2.5, 2.5].forEach((x) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.06), barMat); t.position.x = x; bar.add(t); });
      const bl = Lab.label('500 pm');
      bl.position.y = -0.55;
      bar.add(bl);
      const box = new THREE.Box3().setFromObject(g);
      const R = Math.max(box.max.x, box.max.z) * 1.15;
      bar.position.set(0, box.min.y - 0.9, R);
      bar.scale.setScalar(LAT_SCALE);
      bar.position.multiplyScalar(LAT_SCALE);
      g.scale.setScalar(LAT_SCALE);
      g.traverse((m) => { if (m.material) { m.material.transparent = true; m.material.userData.baseOpacity = m.material.opacity; } });
      bar.traverse((m) => { if (m.material) { m.material.transparent = true; m.material.userData.baseOpacity = m.material.opacity; } });
      this.latticeHolder.add(g, bar);
      this.lattice = g;
    },

    setSample(key) {
      this.sample = key;
      Lab.setRadio('ex-samples', 'sample', key);
      if (!this.stage) return;
      while (this.pivot.children.length) this.pivot.remove(this.pivot.children[0]);
      this.pivot.add(this.makeMacro(key).obj);
      this.buildLattice(key);
      const names = { copper: 'Copper wire', nacl: 'Rock salt crystals', diamond: 'Cut diamond', graphite: 'Graphite flakes' };
      this.macroLabel.element.textContent = names[key] + ' (real object)';
      this.macroLabel.position.set(0, key === 'nacl' ? 1.6 : 2.7, 0);
      this.updateReadouts();
      this.applyZoom();
    },

    updateReadouts() {
      const d = D()[this.sample], i = info[this.sample];
      const nn = { copper: d.a / Math.SQRT2, nacl: d.a / 2, diamond: d.bond, graphite: d.bond }[this.sample];
      Lab.$('ex-formula').textContent = i.title;
      Lab.$('ex-particle').textContent = i.particle;
      Lab.$('ex-spacing').textContent = Math.round(nn * 100) + ' pm' + (this.sample === 'graphite' ? ' (in layer)' : '');
      Lab.$('ex-count').textContent = Lab.sci((d.rho / d.M) * NA * i.perFU, 3) + (this.sample === 'nacl' ? ' ions' : ' atoms');
      Lab.$('ex-density').textContent = d.rho + ' g/cm³';
      Lab.$('ex-note').textContent = i.note;
    },

    applyZoom() {
      const z = this.zoom;
      Lab.$('ex-zoom').value = (z * 100).toFixed(1);
      const W = 0.02 * Math.pow(10, -7 * z);
      Lab.$('ex-field').textContent = Lab.len(W);
      const mag = 0.02 / W;
      Lab.$('ex-zoom-out').textContent = '×' + (mag < 1000 ? Math.round(mag) : Lab.sci(mag, 2));
      if (!this.stage) return;
      // Real object grows then fades; particle model fades in (intermediate scales are skipped)
      const grow = Lab.smooth(z / 0.42);
      const fadeOut = 1 - Lab.smooth((z - 0.22) / 0.22);
      this.pivot.scale.setScalar(1 + grow * 2.2);
      const m = this.macros[this.sample];
      m.mats.forEach((mt) => {
        mt.transparent = fadeOut < 0.999 || mt.userData.baseTransparent;
        mt.opacity = mt.userData.baseOpacity * fadeOut;
        mt.depthWrite = fadeOut > 0.9 && !mt.userData.baseTransparent;
      });
      this.pivot.visible = fadeOut > 0.01;
      this.macroLabel.visible = fadeOut > 0.5;
      const appear = Lab.smooth((z - 0.4) / 0.3);
      this.latticeHolder.visible = appear > 0.01;
      this.latticeHolder.scale.setScalar(0.35 + 0.65 * appear);
      [this.lattice, this.bar].forEach((root) => root.traverse((o) => {
        if (o.material) o.material.opacity = (o.material.userData.baseOpacity ?? 1) * appear;
        if (o.isLabel) o.visible = appear > 0.85;
      }));
    },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        // 0–2 s hold on object, 2–8 s zoom in, 8–12 s inspect, 12–15 s zoom out, then next sample
        this.autoT += dt;
        const t = this.autoT;
        if (t < 2) this.zoom = 0;
        else if (t < 8) this.zoom = Lab.smooth((t - 2) / 6);
        else if (t < 12) this.zoom = 1;
        else if (t < 15) this.zoom = 1 - Lab.smooth((t - 12) / 3);
        else {
          this.autoT = 0;
          const keys = ['copper', 'nacl', 'diamond', 'graphite'];
          this.setSample(keys[(keys.indexOf(this.sample) + 1) % keys.length]);
        }
        this.applyZoom();
      }
      if (this.lattice && !Lab.reducedMotion) this.lattice.rotation.y += dt * 0.18;
    },

    onMode(mode) { this.autoT = 0; },
    statusExtra() { return null; },
    reset() {
      this.autoT = 0;
      this.zoom = 0;
      if (this.lattice) this.lattice.rotation.y = 0;
      this.setSample('copper');
      Lab.resetView();
    },
  };
  Lab.register(tab);
})();
