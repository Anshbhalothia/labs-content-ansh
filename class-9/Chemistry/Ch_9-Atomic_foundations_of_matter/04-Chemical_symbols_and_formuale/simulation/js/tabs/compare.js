/* TAB 4 — Compare: coefficients vs subscripts, and why every letter and number matters */
(function () {
  'use strict';
  const C = () => Lab.chem;
  const SETS = {
    hyd: {
      items: [
        { f: '2H', parts: [['atom', 'H'], ['atom', 'H']], desc: '2 separate H atoms', sub: '— (atoms, not a substance you can keep)' },
        { f: 'H₂', parts: [['mol', 'H2']], desc: '1 molecule of hydrogen', sub: 'hydrogen gas' },
        { f: '2H₂', parts: [['mol', 'H2'], ['mol', 'H2']], desc: '2 molecules of hydrogen', sub: 'hydrogen gas' },
      ],
      note: 'The <b>large number in front</b> (coefficient) counts separate particles. The <b>small number after a symbol</b> (subscript) counts atoms joined together in one molecule.',
    },
    water: {
      items: [
        { f: 'H₂O', parts: [['mol', 'H2O']], desc: '2 H + 1 O', sub: 'water' },
        { f: 'H₂O₂', parts: [['mol', 'H2O2']], desc: '2 H + 2 O', sub: 'hydrogen peroxide (a bleach)' },
      ],
      note: 'Changing a subscript makes a <b>different substance</b>. Water and hydrogen peroxide contain the same elements, but in different numbers.',
    },
    oxy: {
      items: [
        { f: '2O', parts: [['atom', 'O'], ['atom', 'O']], desc: '2 separate O atoms', sub: '— (atoms)' },
        { f: 'O₂', parts: [['mol', 'O2']], desc: '1 molecule, 2 O atoms', sub: 'oxygen (we breathe it)' },
        { f: 'O₃', parts: [['mol', 'O3']], desc: '1 molecule, 3 O atoms', sub: 'ozone' },
      ],
      note: 'O₂ and O₃ are both made only of oxygen atoms, but they are different substances with different properties.',
    },
    case: {
      items: [
        { f: 'Co', parts: [['atom', 'Co']], desc: '1 atom of one element', sub: 'cobalt (a metal)' },
        { f: 'CO', parts: [['mol', 'CO']], desc: '1 C + 1 O', sub: 'carbon monoxide (toxic gas)' },
        { f: 'CO₂', parts: [['mol', 'CO2']], desc: '1 C + 2 O', sub: 'carbon dioxide' },
      ],
      note: 'Capital letters matter. <b>Co</b> (capital C, small o) is the element cobalt. <b>CO</b> (two capitals) means two elements: carbon and oxygen.',
    },
  };
  const ORDER = ['hyd', 'water', 'oxy', 'case'];

  function countAtoms(it) {
    const c = {};
    it.parts.forEach(([k, v]) => { if (k === 'atom') c[v] = (c[v] || 0) + 1; else Object.entries(C().count(v)).forEach(([e, n]) => (c[e] = (c[e] || 0) + n)); });
    return c;
  }

  const tab = {
    id: 'compare',
    scaleNote: 'Ball-and-stick models · not to scale',
    set: 'hyd',
    nums: true,
    autoT: 0,

    init() {
      this.stage = Lab.makeStage({ pos: [0, 4.8, 15.5], target: [0, 2.2, 0], minD: 5, maxD: 26, benchSize: [16, 7] });
      this.group = new THREE.Group();
      this.stage.scene.add(this.group);
      this.build(this.set);
    },

    bindUI() {
      Lab.radio('cp-sets', 'set', (v) => { Lab.userTookControl(this); this.build(v); });
      Lab.$('cp-nums').addEventListener('change', (e) => { this.nums = e.target.checked; this.applyNums(); });
    },

    build(key) {
      this.set = key;
      Lab.setRadio('cp-sets', 'set', key);
      const S = SETS[key];
      Lab.$('cp-note').innerHTML = S.note;
      Lab.$('cp-table').innerHTML = S.items.map((it) => {
        const c = countAtoms(it), tot = Object.values(c).reduce((a, b) => a + b, 0);
        const parts = it.parts.length + ' ' + (it.parts[0][0] === 'atom' ? (it.parts.length > 1 ? 'atoms' : 'atom') : it.parts.length > 1 ? 'molecules' : 'molecule');
        return `<tr><td><b>${it.f}</b></td><td>${parts}</td><td>${Object.entries(c).map(([e, n]) => `${n} ${e}`).join(' + ')} = ${tot}</td><td>${it.sub}</td></tr>`;
      }).join('');
      if (!this.stage) return;
      while (this.group.children.length) Lab.disposeTree(this.group.children[0]);
      this.numLabels = [];
      const n = S.items.length, gap = n === 2 ? 5.5 : 4.6;
      S.items.forEach((it, i) => {
        const col = new THREE.Group();
        col.position.x = (i - (n - 1) / 2) * gap;
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 0.16, 48), Lab.mat.metal(0x222831, 0.35));
        ped.position.y = 0.08; ped.receiveShadow = true; col.add(ped);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.018, 8, 80), new THREE.MeshBasicMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0.55 }));
        rim.rotation.x = Math.PI / 2; rim.position.y = 0.17; col.add(rim);
        const spin = new THREE.Group();
        spin.position.y = 1.9;
        col.add(spin);
        const k = it.parts.length;
        let num = 0;
        it.parts.forEach(([type, v], j) => {
          let o;
          if (type === 'atom') {
            o = new THREE.Mesh(Lab.geo.sphere, C().mat(v));
            o.scale.setScalar(C().EL[v].r * 1.25);
            o.castShadow = true;
            const L = Lab.label(String(++num), 'ok'); o.add(L); this.numLabels.push(L);
          } else {
            o = C().molecule(v, { scale: 1.1 });
            o.children.forEach((a) => { if (a.userData.el) { const L = Lab.label(String(++num), 'ok'); a.add(L); this.numLabels.push(L); } });
          }
          o.position.y = (j - (k - 1) / 2) * (type === 'atom' ? 1.3 : 1.6);
          spin.add(o);
        });
        col.userData.spin = spin;
        const big = Lab.label(it.f, 'plain');
        big.element.style.fontSize = '30px';
        big.position.y = 4.1; col.add(big);
        const d = Lab.label(it.desc, 'big'); d.position.y = -0.1; d.position.z = 1.8; col.add(d);
        this.group.add(col);
      });
      this.applyNums();
    },

    applyNums() { (this.numLabels || []).forEach((l) => (l.visible = this.nums)); },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        if (this.autoT > 6) { this.autoT = 0; this.build(ORDER[(ORDER.indexOf(this.set) + 1) % ORDER.length]); }
      }
      if (!Lab.reducedMotion) this.group.children.forEach((c) => (c.userData.spin.rotation.y += dt * 0.4));
    },
    onMode() { this.autoT = 0; },
    reset() { this.autoT = 0; this.nums = true; Lab.$('cp-nums').checked = true; this.build('hyd'); Lab.resetView(); },
  };
  Lab.register(tab);
})();
