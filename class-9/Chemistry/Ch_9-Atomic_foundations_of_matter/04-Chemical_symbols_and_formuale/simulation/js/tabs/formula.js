/* TAB 2 — Visualize: what a chemical formula tells you */
(function () {
  'use strict';
  const LIST = ['H2', 'O2', 'HCl', 'H2O', 'CO2', 'NH3', 'CH4', 'H2SO4'];

  const tab = {
    id: 'formula',
    scaleNote: 'Ball-and-stick model · atoms drawn smaller than real',
    key: 'H2O',
    sep: 0,
    hl: 'all',
    autoT: 0,

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 3.6, 9.5], target: [0, 2.4, 0], minD: 4, maxD: 18, benchSize: [12, 6] }));
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.18, 64), Lab.mat.metal(0x222831, 0.35));
      ped.position.y = 0.09; ped.receiveShadow = true; st.scene.add(ped);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.02, 8, 96), new THREE.MeshBasicMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0.6 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.19; st.scene.add(ring);
      this.holder = new THREE.Group();
      this.holder.position.y = 2.4;
      st.scene.add(this.holder);
      this.title = Lab.label('', 'big');
      this.title.position.set(0, 4.7, 0);
      st.scene.add(this.title);
      this.build(this.key);
    },

    bindUI() {
      Lab.radio('fm-mols', 'mol', (v) => { Lab.userTookControl(this); this.build(v); });
      Lab.$('fm-sep').addEventListener('input', (e) => { Lab.userTookControl(this); this.sep = e.target.value / 100; this.apply(); });
      Lab.$('fm-els').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-hl]');
        if (!b) return;
        Lab.userTookControl(this);
        this.hl = b.dataset.hl;
        this.apply();
      });
    },

    build(key) {
      this.key = key;
      this.hl = 'all';
      Lab.setRadio('fm-mols', 'mol', key);
      const C = Lab.chem, m = C.MOL[key], cnt = C.count(key);
      const els = Object.keys(cnt);
      const total = m.atoms.length;
      Lab.$('fm-name').textContent = m.name[0].toUpperCase() + m.name.slice(1);
      Lab.$('fm-formula').textContent = m.f;
      Lab.$('fm-kinds').textContent = els.length + (els.length === 1 ? ' element' : ' elements');
      Lab.$('fm-total').textContent = total + ' atoms';
      Lab.$('fm-count').textContent = els.map((e) => `${e}: ${cnt[e]}`).join(' · ');
      Lab.$('fm-break').innerHTML = `<span style="font-size:1.6rem">${m.f}</span><br>` + els.map((e) => `<b>${cnt[e]}</b> atom${cnt[e] > 1 ? 's' : ''} of ${C.EL[e].name.toLowerCase()} (${e})`).join(' + ') + ` = <b>${total}</b> atoms in one molecule`;
      Lab.$('fm-els').innerHTML = `<button data-hl="all" aria-pressed="true">All atoms</button>` + els.map((e) => `<button data-hl="${e}" aria-pressed="false">${C.EL[e].name} (${e})</button>`).join('');
      if (!this.stage) return;
      if (this.mol) Lab.disposeTree(this.mol);
      const g = (this.mol = C.molecule(key));
      g.scale.setScalar(key === 'H2SO4' ? 1.0 : 1.25);
      const centre = new THREE.Vector3();
      m.atoms.forEach((a) => centre.add(a[1]));
      centre.multiplyScalar(1 / total);
      this.atoms = [];
      let n = 0;
      g.children.forEach((o) => {
        if (!o.userData.el) { this.bonds = o; o.material = o.material.clone(); o.material.transparent = true; return; }
        o.material = o.material.clone();
        o.material.transparent = true;
        const home = o.position.clone();
        let dir = home.clone().sub(centre);
        if (dir.length() < 0.2) dir.set(0, 0, 0); else dir.normalize();
        const lbl = Lab.label(`${++n} · ${o.userData.el}`, 'ok');
        lbl.position.y = 0.0;
        o.add(lbl);
        this.atoms.push({ o, home, dir, lbl, base: o.scale.x });
      });
      this.holder.add(g);
      this.title.element.textContent = m.f + ' — ' + m.name;
      this.apply();
    },

    apply() {
      Lab.$('fm-sep').value = Math.round(this.sep * 100);
      Lab.$('fm-sep-out').textContent = Math.round(this.sep * 100) + ' %';
      Lab.$('fm-els').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hl === this.hl)));
      if (!this.atoms) return;
      const s = this.sep;
      this.atoms.forEach((a) => {
        a.o.position.copy(a.home).addScaledVector(a.dir, s * 1.2);
        const on = this.hl === 'all' || a.o.userData.el === this.hl;
        a.o.material.opacity = on ? 1 : 0.15;
        a.o.material.depthWrite = on;
        a.o.scale.setScalar(a.base * (on && this.hl !== 'all' ? 1.12 : 1));
        a.lbl.visible = s > 0.3 && on;
      });
      this.bonds.material.opacity = Lab.clamp(1 - s * 4, 0, 1);
      this.bonds.visible = s < 0.25;
    },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        const t = this.autoT;
        // show model (2 s), pull atoms apart to count them (2 s), hold (2 s), rejoin (1.5 s), next
        this.sep = t < 2 ? 0 : t < 4 ? Lab.smooth((t - 2) / 2) : t < 6 ? 1 : t < 7.5 ? 1 - Lab.smooth((t - 6) / 1.5) : 0;
        this.apply();
        if (t > 8.5) { this.autoT = 0; this.build(LIST[(LIST.indexOf(this.key) + 1) % LIST.length]); }
      }
      if (!Lab.reducedMotion) this.holder.rotation.y += dt * 0.35;
    },
    onMode() { this.autoT = 0; this.sep = 0; this.apply(); },
    reset() { this.autoT = 0; this.sep = 0; this.holder.rotation.y = 0; this.build('H2O'); Lab.resetView(); },
  };
  Lab.register(tab);
})();
