/* Chemistry data and 3D builders: elements, molecules, ions, symbol tiles.
   Molecule coordinates in Å from experimental bond lengths and angles. 1 scene unit = 1 Å inside models. */
(function () {
  'use strict';
  const C = (Lab.chem = {});
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  C.sub = (n) => String(n).split('').map((d) => SUB[+d]).join('');
  C.charge = (q) => (Math.abs(q) === 1 ? '' : Math.abs(q)) + (q > 0 ? '⁺' : '⁻');
  C.supCharge = (q) => { const m = { 1: '', 2: '²', 3: '³' }; return m[Math.abs(q)] + (q > 0 ? '⁺' : '⁻'); };

  // CPK-style colours; drawn radius ≈ 0.35 × van der Waals radius (ball-and-stick)
  C.EL = {
    H: { name: 'Hydrogen', Z: 1, color: 0xf2f4f8, r: 0.38, val: 1 },
    He: { name: 'Helium', Z: 2, color: 0xd9ffff, r: 0.45 },
    C: { name: 'Carbon', Z: 6, color: 0x3a3f47, r: 0.56, val: 4 },
    N: { name: 'Nitrogen', Z: 7, color: 0x3a62e0, r: 0.54, val: 3 },
    O: { name: 'Oxygen', Z: 8, color: 0xe0453a, r: 0.53, val: 2 },
    Na: { name: 'Sodium', Z: 11, color: 0x9b6fe0, r: 0.8 },
    Mg: { name: 'Magnesium', Z: 12, color: 0x6fd06f, r: 0.6 },
    Al: { name: 'Aluminium', Z: 13, color: 0xc8b8b8, r: 0.6 },
    S: { name: 'Sulfur', Z: 16, color: 0xe8c62e, r: 0.63, val: 2 },
    Cl: { name: 'Chlorine', Z: 17, color: 0x3fcf5a, r: 0.62, val: 1 },
    K: { name: 'Potassium', Z: 19, color: 0x8a4fd0, r: 0.9 },
    Ca: { name: 'Calcium', Z: 20, color: 0x4fbf5f, r: 0.75 },
    Fe: { name: 'Iron', Z: 26, color: 0xd07a3c, r: 0.62 },
    Co: { name: 'Cobalt', Z: 27, color: 0xf090a0, r: 0.62 },
    Cu: { name: 'Copper', Z: 29, color: 0xc88033, r: 0.62 },
    Ag: { name: 'Silver', Z: 47, color: 0xc0c0c0, r: 0.66 },
    Au: { name: 'Gold', Z: 79, color: 0xffd123, r: 0.66 },
    Hg: { name: 'Mercury', Z: 80, color: 0xb8b8d0, r: 0.6 },
    Pb: { name: 'Lead', Z: 82, color: 0x575961, r: 0.7 },
  };

  const mats = {};
  C.mat = (el) => mats[el] || (mats[el] = Lab.mat.atom(C.EL[el].color, { roughness: 0.3 }));
  const bondMat = Lab.mat.bond(0xb9c2cf);

  /* ---------- molecule geometry ---------- */
  const tet = [V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)].map((v) => v.normalize());
  const nh3 = (() => { const s = 0.928, c = 0.372, r = 1.01; return [0, 1, 2].map((k) => { const p = (k * 2 * Math.PI) / 3; return V(r * s * Math.cos(p), -r * c, r * s * Math.sin(p)); }); })();
  function h2so4() {
    const S = V(0, 0, 0);
    const O1 = tet[0].clone().multiplyScalar(1.42), O2 = tet[1].clone().multiplyScalar(1.42);
    const O3 = tet[2].clone().multiplyScalar(1.57), O4 = tet[3].clone().multiplyScalar(1.57);
    const hOn = (d, away) => { const u = away.clone().sub(d.clone().multiplyScalar(away.dot(d))).normalize().negate(); return d.clone().multiplyScalar(Math.cos((72 * Math.PI) / 180)).add(u.multiplyScalar(Math.sin((72 * Math.PI) / 180))).multiplyScalar(0.97); };
    const H3 = O3.clone().add(hOn(tet[2], tet[3])), H4 = O4.clone().add(hOn(tet[3], tet[2]));
    return { atoms: [['S', S], ['O', O1], ['O', O2], ['O', O3], ['O', O4], ['H', H3], ['H', H4]], bonds: [[0, 1, 2], [0, 2, 2], [0, 3, 1], [0, 4, 1], [3, 5, 1], [4, 6, 1]] };
  }
  function ethane() {
    const a = [['C', V(-0.765, 0, 0)], ['C', V(0.765, 0, 0)]], b = [[0, 1, 1]];
    [0, 1].forEach((k) => {
      const s = k ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        const ph = (i * 2 * Math.PI) / 3 + (k ? Math.PI / 3 : 0);
        a.push(['H', V(s * (0.765 + 0.363), 1.027 * Math.cos(ph), 1.027 * Math.sin(ph))]);
        b.push([k, a.length - 1, 1]);
      }
    });
    return { atoms: a, bonds: b };
  }
  const MOL = (C.MOL = {
    H2: { name: 'hydrogen', f: 'H₂', atoms: [['H', V(-0.37, 0, 0)], ['H', V(0.37, 0, 0)]], bonds: [[0, 1, 1]] },
    O2: { name: 'oxygen', f: 'O₂', atoms: [['O', V(-0.605, 0, 0)], ['O', V(0.605, 0, 0)]], bonds: [[0, 1, 2]] },
    N2: { name: 'nitrogen', f: 'N₂', atoms: [['N', V(-0.55, 0, 0)], ['N', V(0.55, 0, 0)]], bonds: [[0, 1, 3]] },
    Cl2: { name: 'chlorine', f: 'Cl₂', atoms: [['Cl', V(-0.995, 0, 0)], ['Cl', V(0.995, 0, 0)]], bonds: [[0, 1, 1]] },
    O3: { name: 'ozone', f: 'O₃', atoms: [['O', V(0, 0.335, 0)], ['O', V(-1.088, -0.335, 0)], ['O', V(1.088, -0.335, 0)]], bonds: [[0, 1, 2], [0, 2, 1]] },
    HCl: { name: 'hydrogen chloride', f: 'HCl', atoms: [['H', V(-0.635, 0, 0)], ['Cl', V(0.635, 0, 0)]], bonds: [[0, 1, 1]] },
    H2O: { name: 'water', f: 'H₂O', atoms: [['O', V(0, 0.2, 0)], ['H', V(-0.757, -0.386, 0)], ['H', V(0.757, -0.386, 0)]], bonds: [[0, 1, 1], [0, 2, 1]] },
    H2O2: { name: 'hydrogen peroxide', f: 'H₂O₂', atoms: [['O', V(-0.7375, 0, 0)], ['O', V(0.7375, 0, 0)], ['H', V(-0.7375 - 0.0795, 0.947, 0)], ['H', V(0.7375 + 0.0795, -0.347, 0.881)]], bonds: [[0, 1, 1], [0, 2, 1], [1, 3, 1]] },
    CO: { name: 'carbon monoxide', f: 'CO', atoms: [['C', V(-0.564, 0, 0)], ['O', V(0.564, 0, 0)]], bonds: [[0, 1, 3]] },
    CO2: { name: 'carbon dioxide', f: 'CO₂', atoms: [['C', V(0, 0, 0)], ['O', V(-1.16, 0, 0)], ['O', V(1.16, 0, 0)]], bonds: [[0, 1, 2], [0, 2, 2]] },
    NH3: { name: 'ammonia', f: 'NH₃', atoms: [['N', V(0, 0.3, 0)], ...nh3.map((p) => ['H', p.clone().add(V(0, 0.3, 0))])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
    CH4: { name: 'methane', f: 'CH₄', atoms: [['C', V(0, 0, 0)], ...tet.map((d) => ['H', d.clone().multiplyScalar(1.09)])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
    CCl4: { name: 'tetrachloromethane', f: 'CCl₄', atoms: [['C', V(0, 0, 0)], ...tet.map((d) => ['Cl', d.clone().multiplyScalar(1.77)])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
    CH3Cl: { name: 'chloromethane', f: 'CH₃Cl', atoms: [['C', V(0, 0, 0)], ['Cl', tet[0].clone().multiplyScalar(1.78)], ...tet.slice(1).map((d) => ['H', d.clone().multiplyScalar(1.09)])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
    C2H6: Object.assign({ name: 'ethane', f: 'C₂H₆' }, ethane()),
    C2H4: { name: 'ethene', f: 'C₂H₄', atoms: [['C', V(-0.665, 0, 0)], ['C', V(0.665, 0, 0)], ['H', V(-1.231, 0.923, 0)], ['H', V(-1.231, -0.923, 0)], ['H', V(1.231, 0.923, 0)], ['H', V(1.231, -0.923, 0)]], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]] },
    H2SO4: Object.assign({ name: 'sulfuric acid', f: 'H₂SO₄' }, h2so4()),
  });

  // Build a ball-and-stick molecule group (multiple bonds drawn as parallel sticks)
  C.molecule = function (key, opt = {}) {
    const m = MOL[key];
    const g = new THREE.Group();
    const pts = m.atoms.map((a) => a[1]);
    m.atoms.forEach(([el, p]) => {
      const s = new THREE.Mesh(Lab.geo.sphere, C.mat(el));
      s.scale.setScalar(C.EL[el].r * 0.72 * (opt.scale || 1));
      s.position.copy(p);
      s.castShadow = true;
      s.userData.el = el;
      g.add(s);
    });
    const pairs = [];
    m.bonds.forEach(([i, j, n]) => {
      const a = pts[i], b = pts[j], d = b.clone().sub(a).normalize();
      let perp = new THREE.Vector3().crossVectors(d, V(0, 0, 1));
      if (perp.lengthSq() < 1e-3) perp = new THREE.Vector3().crossVectors(d, V(0, 1, 0));
      perp.normalize().multiplyScalar(0.16);
      const offs = n === 1 ? [0] : n === 2 ? [-0.5, 0.5] : [-1, 0, 1];
      offs.forEach((o) => pairs.push([a.clone().addScaledVector(perp, o), b.clone().addScaledVector(perp, o)]));
    });
    g.add(Lab.bondMesh(pairs, 0.075, bondMat));
    g.userData.key = key;
    return g;
  };

  // count atoms by element from a molecule key
  C.count = function (key) {
    const c = {};
    MOL[key].atoms.forEach(([el]) => (c[el] = (c[el] || 0) + 1));
    return c;
  };
  // Hill order (C, H, then alphabetical) used for unknown combinations
  C.hill = function (counts) {
    const keys = Object.keys(counts).filter((k) => counts[k] > 0);
    const order = keys.includes('C') ? ['C', 'H', ...keys.filter((k) => k !== 'C' && k !== 'H').sort()] : keys.sort();
    return order.filter((k) => counts[k]).map((k) => k + (counts[k] > 1 ? C.sub(counts[k]) : '')).join('');
  };

  /* ---------- ions ---------- */
  C.ION = {
    'Na+': { f: 'Na', q: 1, name: 'sodium', atoms: [['Na', V(0, 0, 0)]] },
    'K+': { f: 'K', q: 1, name: 'potassium', atoms: [['K', V(0, 0, 0)]] },
    'NH4+': { f: 'NH₄', q: 1, name: 'ammonium', poly: true, atoms: [['N', V(0, 0, 0)], ...tet.map((d) => ['H', d.clone().multiplyScalar(1.03)])], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
    'Mg2+': { f: 'Mg', q: 2, name: 'magnesium', atoms: [['Mg', V(0, 0, 0)]] },
    'Ca2+': { f: 'Ca', q: 2, name: 'calcium', atoms: [['Ca', V(0, 0, 0)]] },
    'Al3+': { f: 'Al', q: 3, name: 'aluminium', atoms: [['Al', V(0, 0, 0)]] },
    'Fe3+': { f: 'Fe', q: 3, name: 'iron(III)', atoms: [['Fe', V(0, 0, 0)]] },
    'Cl-': { f: 'Cl', q: -1, name: 'chloride', atoms: [['Cl', V(0, 0, 0)]], big: 1.5 },
    'OH-': { f: 'OH', q: -1, name: 'hydroxide', poly: true, atoms: [['O', V(-0.3, 0, 0)], ['H', V(0.67, 0, 0)]], bonds: [[0, 1]] },
    'NO3-': { f: 'NO₃', q: -1, name: 'nitrate', poly: true, atoms: [['N', V(0, 0, 0)], ...[0, 1, 2].map((k) => ['O', V(1.25 * Math.cos((k * 2 * Math.PI) / 3 + Math.PI / 2), 1.25 * Math.sin((k * 2 * Math.PI) / 3 + Math.PI / 2), 0)])], bonds: [[0, 1], [0, 2], [0, 3]] },
    'O2-': { f: 'O', q: -2, name: 'oxide', atoms: [['O', V(0, 0, 0)]], big: 1.9 },
    'SO42-': { f: 'SO₄', q: -2, name: 'sulfate', poly: true, atoms: [['S', V(0, 0, 0)], ...tet.map((d) => ['O', d.clone().multiplyScalar(1.49)])], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
    'CO32-': { f: 'CO₃', q: -2, name: 'carbonate', poly: true, atoms: [['C', V(0, 0, 0)], ...[0, 1, 2].map((k) => ['O', V(1.29 * Math.cos((k * 2 * Math.PI) / 3 + Math.PI / 2), 1.29 * Math.sin((k * 2 * Math.PI) / 3 + Math.PI / 2), 0)])], bonds: [[0, 1], [0, 2], [0, 3]] },
    'PO43-': { f: 'PO₄', q: -3, name: 'phosphate', poly: true, atoms: [['S', V(0, 0, 0)], ...tet.map((d) => ['O', d.clone().multiplyScalar(1.54)])], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
  };
  C.EL.P = { name: 'Phosphorus', Z: 15, color: 0xff8c1a, r: 0.6 };
  C.ION['PO43-'].atoms[0][0] = 'P';
  C.ionLabel = (k) => C.ION[k].f + C.supCharge(C.ION[k].q);

  C.ionMesh = function (key) {
    const d = C.ION[key];
    const g = new THREE.Group();
    if (!d.poly) {
      const s = new THREE.Mesh(Lab.geo.sphere, C.mat(d.atoms[0][0]));
      s.scale.setScalar(C.EL[d.atoms[0][0]].r * (d.big || 1.15));
      s.castShadow = true;
      g.add(s);
    } else {
      d.atoms.forEach(([el, p]) => { const s = new THREE.Mesh(Lab.geo.sphere, C.mat(el)); s.scale.setScalar(C.EL[el].r * 0.85); s.position.copy(p); s.castShadow = true; g.add(s); });
      g.add(Lab.bondMesh(d.bonds.map(([i, j]) => [d.atoms[i][1], d.atoms[j][1]]), 0.07, bondMat));
      // faint shell showing the group of atoms carries the charge together
      const R = Math.max(...d.atoms.map((a) => a[1].length())) + 0.75;
      const shell = new THREE.Mesh(Lab.geo.sphere, new THREE.MeshBasicMaterial({ color: d.q > 0 ? 0xff6b8a : 0x6ba8ff, transparent: true, opacity: 0.12, depthWrite: false }));
      shell.scale.setScalar(R);
      g.add(shell);
    }
    const l = Lab.label(C.ionLabel(key), d.q > 0 ? 'pos' : 'neg');
    l.position.y = 1.6;
    g.add(l);
    return g;
  };

  /* ---------- element tile (like a periodic-table square) ---------- */
  const tileCache = {};
  C.tileTexture = function (sym, hi) {
    const k = sym + (hi ? '*' : '');
    if (tileCache[k]) return tileCache[k];
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const e = C.EL[sym];
    x.fillStyle = hi ? '#ffc20e' : '#ffffff'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#002147'; x.fillRect(0, 0, 256, 10);
    x.font = 'bold 34px system-ui, sans-serif'; x.textAlign = 'left'; x.fillText(e.Z, 18, 52);
    x.textAlign = 'center';
    x.font = 'bold 116px system-ui, sans-serif'; x.fillText(sym, 128, 168);
    x.font = '600 28px system-ui, sans-serif'; x.fillStyle = '#33465f'; x.fillText(e.name, 128, 225);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return (tileCache[k] = t);
  };
  C.tile = function (sym, size = 1) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(size, size, size * 0.18), Lab.mat.plastic(0xe9eef5, 0.4));
    body.castShadow = true;
    g.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.94, size * 0.94), new THREE.MeshStandardMaterial({ map: C.tileTexture(sym), roughness: 0.55 }));
    face.position.z = size * 0.091;
    g.add(face);
    g.userData = { sym, face };
    return g;
  };
})();
