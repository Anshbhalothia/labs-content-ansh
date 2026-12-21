/* TAB 1 — Explore: chemical symbols of elements */
(function () {
  'use strict';
  const LIST = ['H', 'He', 'C', 'N', 'O', 'Na', 'Mg', 'Al', 'S', 'Cl', 'K', 'Ca', 'Fe', 'Cu', 'Ag', 'Au', 'Hg', 'Pb'];
  const INFO = {
    H: ['first letter of the English name', 'gas'], He: ['first two letters — “H” is already used by hydrogen', 'gas'],
    C: ['first letter of the English name', 'solid'], N: ['first letter of the English name', 'gas'], O: ['first letter of the English name', 'gas'],
    Na: ['Latin name <em>natrium</em>', 'solid'], Mg: ['first letter and another letter of the English name', 'solid'], Al: ['first two letters of the English name', 'solid'],
    S: ['first letter of the English name', 'solid'], Cl: ['first two letters — “C” is already used by carbon', 'gas'], K: ['Latin name <em>kalium</em>', 'solid'],
    Ca: ['first two letters — “C” is already used by carbon', 'solid'], Fe: ['Latin name <em>ferrum</em>', 'solid'], Cu: ['Latin name <em>cuprum</em>', 'solid'],
    Ag: ['Latin name <em>argentum</em>', 'solid'], Au: ['Latin name <em>aurum</em>', 'solid'], Hg: ['Latin name <em>hydrargyrum</em> (“liquid silver”)', 'liquid'], Pb: ['Latin name <em>plumbum</em>', 'solid'],
  };
  const METAL = { Na: [0xdfe2e8, 0.35], Mg: [0xd6d9de, 0.35], Al: [0xdadde2, 0.3], K: [0xd8dae0, 0.35], Ca: [0xe0e0d6, 0.4], Fe: [0x9a9ea6, 0.45], Cu: [0xe8a07a, 0.3], Ag: [0xf2f2f2, 0.22], Au: [0xffd27a, 0.22], Pb: [0x8f949e, 0.5] };
  const SAMPLE_NAME = { H: 'hydrogen gas (colourless)', He: 'helium gas (colourless)', N: 'nitrogen gas (colourless)', O: 'oxygen gas (colourless)', Cl: 'chlorine gas (pale yellow-green)', C: 'carbon (graphite)', S: 'sulfur crystals', Hg: 'mercury (liquid metal)', Na: 'sodium (soft metal, stored under oil)', K: 'potassium (soft metal, stored under oil)' };

  const tab = {
    id: 'symbols',
    scaleNote: 'Samples not to scale',
    sel: 'Cu',
    autoT: 0,

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 5.2, 12.5], target: [0, 2.2, 0], minD: 5, maxD: 22, benchSize: [15, 8] }));
      const s = st.scene;
      // wall of small tiles (click to select)
      this.wall = new THREE.Group();
      this.wall.position.set(0, 3.2, -2.6);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.6, 0.2), Lab.mat.plastic(0x1a2232, 0.6));
      stand.position.set(0, 0, -0.15);
      stand.castShadow = true;
      this.wall.add(stand);
      this.tiles = {};
      LIST.forEach((sym, i) => {
        const t = Lab.chem.tile(sym, 1.1);
        t.position.set(-3.6 + (i % 6) * 1.25 + 0.6 * 0, 1.15 - Math.floor(i / 6) * 1.2, 0);
        t.position.x = -3.12 + (i % 6) * 1.25;
        this.wall.add(t);
        this.tiles[sym] = t;
      });
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, 0.3), Lab.mat.plastic(0x1a2232));
      legs.position.set(0, -2.5, -0.15);
      this.wall.add(legs);
      s.add(this.wall);
      // featured tile + sample
      this.big = new THREE.Group();
      this.big.position.set(-2.6, 1.35, 1.4);
      s.add(this.big);
      this.sample = new THREE.Group();
      this.sample.position.set(2.4, 0, 1.4);
      s.add(this.sample);
      this.sampleLabel = Lab.label('', 'big');
      s.add(this.sampleLabel);
      this.select(this.sel);
      // click-to-select on the 3D tiles
      const ray = new THREE.Raycaster(), v = new THREE.Vector2();
      let down = null;
      const el = Lab.renderer.domElement;
      el.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
      el.addEventListener('pointerup', (e) => {
        if (Lab.active !== this || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
        const r = el.getBoundingClientRect();
        v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(v, st.camera);
        const hit = ray.intersectObjects(Object.values(this.tiles), true)[0];
        if (hit) { let o = hit.object; while (o && !o.userData.sym) o = o.parent; if (o) { Lab.userTookControl(this); this.select(o.userData.sym); } }
      });
    },

    bindUI() { Lab.radio('sy-els', 'el', (v) => { Lab.userTookControl(this); this.select(v); }); },

    makeSample(sym) {
      const g = new THREE.Group();
      const P = Lab.props;
      const st = INFO[sym][1];
      if (st === 'gas') {
        const glass = Lab.mat.glass({ opacity: 0.16 });
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.6, 40, 1, true), glass);
        jar.position.y = 1.3;
        g.add(jar);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 40), Lab.mat.glass({ opacity: 0.35 }));
        lid.position.y = 2.63;
        g.add(lid);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 40), Lab.mat.glass({ opacity: 0.35 }));
        base.position.y = 0.03;
        g.add(base);
        const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.5, 40), new THREE.MeshBasicMaterial({ color: sym === 'Cl' ? 0xc6e27a : 0xdbe9ff, transparent: true, opacity: sym === 'Cl' ? 0.32 : 0.05, depthWrite: false }));
        gas.position.y = 1.3;
        g.add(gas);
      } else if (sym === 'C') {
        const b = P.graphiteBlock(); b.scale.setScalar(0.8); g.add(b);
      } else if (sym === 'S') {
        const mat = new THREE.MeshPhysicalMaterial({ color: 0xf2d33a, roughness: 0.65, clearcoat: 0.2 });
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 0.18, 48), Lab.mat.glass({ opacity: 0.3 }));
        dish.position.y = 0.09; g.add(dish);
        const pile = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.8, 9), mat); pile.position.y = 0.55; pile.castShadow = true; g.add(pile);
        for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 + (i % 3) * 0.05), mat); c.position.set(Math.cos(i * 2.1) * 0.95, 0.25, Math.sin(i * 2.1) * 0.75); c.rotation.set(i, i * 2, 0); c.castShadow = true; g.add(c); }
      } else if (sym === 'Hg') {
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.0, 0.2, 48), Lab.mat.glass({ opacity: 0.3 }));
        dish.position.y = 0.1; g.add(dish);
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.75, 48, 32), Lab.mat.metal(0xe6e8ee, 0.05));
        drop.scale.set(1, 0.45, 1); drop.position.y = 0.5; drop.castShadow = true; g.add(drop);
        [[0.95, 0.15], [-0.8, 0.3]].forEach(([x, z]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), drop.material); d.scale.set(1, 0.6, 1); d.position.set(x, 0.3, z); g.add(d); });
      } else {
        // metal ingot (frustum) — Na and K are shown with a fresh shiny cut face
        const [col, rough] = METAL[sym];
        const ing = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.3, 0.8, 4, 1), Lab.mat.metal(col, rough));
        ing.rotation.y = Math.PI / 4; ing.scale.set(1.3, 1, 0.75); ing.position.y = 0.4; ing.castShadow = true; g.add(ing);
      }
      g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
      return g;
    },

    select(sym) {
      this.sel = sym;
      Lab.setRadio('sy-els', 'el', sym);
      const e = Lab.chem.EL[sym], inf = INFO[sym];
      Lab.$('sy-name').textContent = e.name;
      Lab.$('sy-symbol').textContent = sym;
      Lab.$('sy-from').innerHTML = inf[0];
      Lab.$('sy-z').textContent = e.Z;
      Lab.$('sy-state').textContent = inf[1];
      Lab.$('sy-letters').textContent = sym.length === 1 ? 'One capital letter' : `Capital “${sym[0]}” + small “${sym[1]}”`;
      if (!this.stage) return;
      Object.entries(this.tiles).forEach(([k, t]) => {
        const on = k === sym;
        t.userData.face.material.map = Lab.chem.tileTexture(k, on);
        t.userData.face.material.needsUpdate = true;
        t.userData.target = on ? 0.35 : 0;
      });
      while (this.big.children.length) Lab.disposeTree(this.big.children[0]);
      const bt = Lab.chem.tile(sym, 2.3);
      this.big.add(bt);
      while (this.sample.children.length) Lab.disposeTree(this.sample.children[0]);
      this.sample.add(this.makeSample(sym));
      this.sampleLabel.element.textContent = 'Sample: ' + (SAMPLE_NAME[sym] || e.name.toLowerCase() + ' metal');
      this.sampleLabel.position.set(2.4, inf[1] === 'gas' ? 3.2 : 2.0, 1.4);
    },

    update(dt, rdt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        if (this.autoT > 3.5) { this.autoT = 0; this.select(LIST[(LIST.indexOf(this.sel) + 1) % LIST.length]); }
      }
      Object.values(this.tiles).forEach((t) => { t.position.z += ((t.userData.target || 0) - t.position.z) * Math.min(1, rdt * 8); });
      if (!Lab.reducedMotion) { this.big.rotation.y = Math.sin(Lab.time * 0.6) * 0.35; this.sample.rotation.y += dt * 0.3; }
    },
    onMode() { this.autoT = 0; },
    reset() { this.autoT = 0; this.sample.rotation.y = 0; this.select('Cu'); Lab.resetView(); },
  };
  Lab.register(tab);
})();
