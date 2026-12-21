/* TAB 5 — Investigate: build molecules from atoms using valency */
(function () {
  'use strict';
  const C = () => Lab.chem;
  const ELS = ['H', 'C', 'N', 'O', 'Cl'];
  const MAXN = 8;
  const KNOWN = { H2: 'H2', O2: 'O2', N2: 'N2', Cl2: 'Cl2', Cl1H1: 'HCl', H2O1: 'H2O', H2O2: 'H2O2', H3N1: 'NH3', C1H4: 'CH4', C1O2: 'CO2', C1Cl4: 'CCl4', C1Cl1H3: 'CH3Cl', C2H6: 'C2H6', C2H4: 'C2H4' };
  const TARGETS = ['H2O', 'NH3', 'CH4', 'CO2', 'HCl', 'CCl4', 'H2O2', 'C2H6'];
  const keyOf = (c) => Object.keys(c).filter((e) => c[e]).sort().map((e) => e + c[e]).join('');
  const countsOf = (mk) => C().count(mk);
  const tetra = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((a) => new THREE.Vector3(...a).normalize());
  const STUBS = { 1: [new THREE.Vector3(0, 1, 0)], 2: [new THREE.Vector3(-0.8, 0.6, 0), new THREE.Vector3(0.8, 0.6, 0)], 3: [0, 1, 2].map((k) => new THREE.Vector3(Math.cos((k * 2 * Math.PI) / 3 + Math.PI / 2), Math.sin((k * 2 * Math.PI) / 3 + Math.PI / 2), 0.3).normalize()), 4: tetra };

  const tab = {
    id: 'builder',
    scaleNote: 'Ball-and-stick model · not to scale',
    list: [],
    found: {},
    autoT: 0, autoI: 0,

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 4.2, 11], target: [0, 2.4, 0], minD: 4, maxD: 20, benchSize: [12, 6] }));
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.18, 64), Lab.mat.metal(0x222831, 0.35));
      ped.position.y = 0.09; ped.receiveShadow = true; st.scene.add(ped);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.02, 8, 96), new THREE.MeshBasicMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0.6 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.19; st.scene.add(ring);
      this.holder = new THREE.Group();
      this.holder.position.y = 2.5;
      st.scene.add(this.holder);
      this.title = Lab.label('', 'big');
      this.title.position.set(0, 5.0, 0);
      st.scene.add(this.title);
      this.stubMat = new THREE.MeshStandardMaterial({ color: 0xffc20e, emissive: 0xffa000, emissiveIntensity: 0.5 });
      this.refresh();
    },

    bindUI() {
      document.querySelectorAll('#bl-add button[data-el]').forEach((b) => b.addEventListener('click', () => { Lab.userTookControl(this); this.add(b.dataset.el); }));
      Lab.$('bl-undo').addEventListener('click', () => { Lab.userTookControl(this); this.list.pop(); this.refresh(); });
      Lab.$('bl-clear').addEventListener('click', () => { Lab.userTookControl(this); this.list = []; this.refresh(); });
      this.refresh();
    },

    add(el) { if (this.list.length < MAXN) { this.list.push(el); this.refresh(); } },

    counts() { const c = {}; this.list.forEach((e) => (c[e] = (c[e] || 0) + 1)); return c; },

    refresh() {
      const c = this.counts(), n = this.list.length;
      const ends = this.list.reduce((s, e) => s + C().EL[e].val, 0);
      const mk = KNOWN[keyOf(c)];
      this.valid = !!mk;
      Lab.$('bl-formula').textContent = n ? (mk ? C().MOL[mk].f : C().hill(c)) : '—';
      Lab.$('bl-atoms').textContent = n ? ELS.filter((e) => c[e]).map((e) => `${e}: ${c[e]}`).join(' · ') + ` (total ${n})` : '0';
      Lab.$('bl-ends').textContent = n ? ends + (ends % 2 ? ' (odd)' : '') : '0';
      let st;
      if (!n) st = 'Add atoms to start.';
      else if (mk) { st = `<span class="yes">✓ ${C().MOL[mk].name} — every atom has used all its bonds.</span>`; if (TARGETS.includes(mk)) this.found[mk] = true; }
      else if (n === 1) st = 'One atom alone still has unused bonds. Add another atom.';
      else if (ends % 2) st = '<span class="no">Odd number of bond ends</span>: every bond joins two ends, so one would be left over. Add or remove an atom.';
      else if (ends < 2 * (n - 1)) st = '<span class="no">Not enough bonds</span> to join all these atoms together.';
      else st = 'Not one of the molecules in this lab. Check that every atom can use all its bonds.';
      Lab.$('bl-status').innerHTML = st;
      Lab.$('bl-found').innerHTML = TARGETS.map((t) => `<span class="tag ${this.found[t] ? 'ok' : ''}">${this.found[t] ? '✓ ' : ''}${C().MOL[t].f}</span>`).join(' ');
      Lab.$('bl-undo').disabled = !n;
      Lab.$('bl-clear').disabled = !n;
      document.querySelectorAll('#bl-add button[data-el]').forEach((b) => (b.disabled = n >= MAXN));
      if (!this.stage) return;
      if (this.model) Lab.disposeTree(this.model);
      if (mk) {
        this.model = C().molecule(mk);
        this.model.scale.setScalar(1.2);
        this.title.element.textContent = `${C().MOL[mk].f} — ${C().MOL[mk].name}`;
        this.title.element.className = 'lbl big ok';
      } else {
        // loose atoms showing their free bonds (yellow stubs = valency)
        const g = new THREE.Group();
        const R = n <= 1 ? 0 : 1.1 + n * 0.22;
        this.list.forEach((e, i) => {
          const a = new THREE.Group();
          const ang = (i / Math.max(1, n)) * Math.PI * 2;
          a.position.set(Math.cos(ang) * R, Math.sin(ang * 2) * 0.3, Math.sin(ang) * R);
          const s = new THREE.Mesh(Lab.geo.sphere, C().mat(e));
          s.scale.setScalar(C().EL[e].r * 1.2);
          s.castShadow = true;
          a.add(s);
          const dirs = STUBS[C().EL[e].val];
          a.add(Lab.bondMesh(dirs.map((d) => [d.clone().multiplyScalar(C().EL[e].r * 1.1), d.clone().multiplyScalar(C().EL[e].r * 1.1 + 0.5)]), 0.07, this.stubMat));
          const L = Lab.label(`${e} · ${C().EL[e].val} bond${C().EL[e].val > 1 ? 's' : ''}`);
          L.position.y = C().EL[e].r * 1.2 + 0.6;
          a.add(L);
          g.add(a);
        });
        this.model = g;
        this.title.element.textContent = n ? 'Atoms with unused bonds (yellow)' : 'Add atoms with the buttons';
        this.title.element.className = 'lbl big';
      }
      this.holder.add(this.model);
    },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        const target = countsOf(TARGETS[this.autoI]);
        const want = []; ELS.forEach((e) => { for (let k = 0; k < (target[e] || 0); k++) want.push(e); });
        if (this.list.length < want.length && this.autoT > 0.7) { this.autoT = 0; this.add(want[this.list.length]); }
        else if (this.list.length >= want.length && this.autoT > 3) { this.autoT = 0; this.autoI = (this.autoI + 1) % TARGETS.length; this.list = []; this.refresh(); }
      }
      if (!Lab.reducedMotion) this.holder.rotation.y += dt * 0.35;
    },
    onMode(mode) { this.autoT = 0; if (mode === 'auto') { this.autoI = 0; this.list = []; this.refresh(); } },
    statusExtra() { return this.valid ? 'valid molecule' : null; },
    reset() { this.autoT = 0; this.list = []; this.found = {}; this.holder.rotation.y = 0; this.refresh(); Lab.resetView(); },
  };
  Lab.register(tab);
})();
