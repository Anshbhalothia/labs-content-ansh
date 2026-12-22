/* Crystal-structure builders. 1 scene unit = 100 pm (1 Å).
   Lattice constants are experimental room-temperature values. */
(function () {
  'use strict';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const S = (Lab.struct = {});

  S.DATA = {
    copper: { name: 'Copper', formula: 'Cu', a: 3.615, r: 1.28, color: 0xe8a07a, M: 63.55, rho: 8.96, mp: 1084.6, bp: 2562, kind: 'Metallic' },
    nacl: { name: 'Sodium chloride', formula: 'NaCl', a: 5.640, rNa: 1.02, rCl: 1.81, colorNa: 0x9b7bea, colorCl: 0x58d07a, M: 58.44, rho: 2.165, mp: 801, bp: 1465, kind: 'Ionic' },
    diamond: { name: 'Diamond', formula: 'C', a: 3.567, bond: 1.545, color: 0x9fb4c9, M: 12.011, rho: 3.51, kind: 'Covalent network' },
    graphite: { name: 'Graphite', formula: 'C', aHex: 2.461, bond: 1.421, layer: 3.354, color: 0x6c7480, M: 12.011, rho: 2.26, kind: 'Covalent layers' },
  };

  function center(pts) {
    const c = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
    pts.forEach((p) => p.sub(c));
    return c;
  }
  function dedupe(pts, eps = 0.01) {
    const out = [];
    const key = (p) => [Math.round(p.x / eps), Math.round(p.y / eps), Math.round(p.z / eps)].join(',');
    const seen = new Set();
    pts.forEach((p) => { const k = key(p); if (!seen.has(k)) { seen.add(k); out.push(p); } });
    return out;
  }
  // bonds between all pairs whose distance is within tol of d
  S.pairsAt = function (pts, d, tol = 0.08) {
    const out = [];
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const L = pts[i].distanceTo(pts[j]);
        if (Math.abs(L - d) < tol) out.push([pts[i], pts[j]]);
      }
    return out;
  };

  // Face-centred cubic positions, n×n×n cells, boundary atoms included
  S.fcc = function (a, n) {
    const basis = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
    const pts = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++)
      basis.forEach((b) => {
        const x = i + b[0], y = j + b[1], z = k + b[2];
        if (x <= n + 1e-6 && y <= n + 1e-6 && z <= n + 1e-6) pts.push(V(x * a, y * a, z * a));
      });
    const out = dedupe(pts);
    center(out);
    return out;
  };

  // Rock-salt (NaCl): simple cubic grid of spacing a/2 with alternating ions
  S.rockSalt = function (a, nx, ny, nz) {
    const d = a / 2, na = [], cl = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      const p = V(i * d, j * d, k * d);
      ((i + j + k) % 2 === 0 ? na : cl).push(p);
    }
    const c = new THREE.Box3().setFromPoints(na.concat(cl)).getCenter(new THREE.Vector3());
    na.forEach((p) => p.sub(c)); cl.forEach((p) => p.sub(c));
    return { na, cl, d };
  };

  // Diamond cubic: FCC + FCC shifted by (¼,¼,¼)a. Keep only atoms with ≥2 bonds inside the block.
  S.diamond = function (a, n) {
    const pts = [];
    const basis = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++)
      basis.forEach((b) => {
        [[0, 0, 0], [0.25, 0.25, 0.25]].forEach((s) => {
          const x = i + b[0] + s[0], y = j + b[1] + s[1], z = k + b[2] + s[2];
          if (x <= n + 1e-6 && y <= n + 1e-6 && z <= n + 1e-6) pts.push(V(x * a, y * a, z * a));
        });
      });
    let atoms = dedupe(pts);
    const bondLen = (a * Math.sqrt(3)) / 4;
    for (let pass = 0; pass < 2; pass++) {
      const count = atoms.map((p) => atoms.filter((q) => q !== p && Math.abs(q.distanceTo(p) - bondLen) < 0.05).length);
      atoms = atoms.filter((p, i) => count[i] >= 2);
    }
    center(atoms);
    return { atoms, bonds: S.pairsAt(atoms, bondLen, 0.05), bondLen };
  };

  // Graphite: hexagonal sheets (C–C 142 pm) stacked ABAB 335 pm apart
  S.graphite = function (nLayers, radius) {
    const D = S.DATA.graphite, a = D.aHex;
    const a1 = V(a, 0, 0), a2 = V(a / 2, 0, (a * Math.sqrt(3)) / 2);
    const b1 = V(0, 0, 0), b2 = V(a / 2, 0, a / (2 * Math.sqrt(3)));
    const layers = [];
    for (let L = 0; L < nLayers; L++) {
      const shift = L % 2 ? b2.clone() : V(0, 0, 0);
      const pts = [];
      for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++)
        [b1, b2].forEach((b) => {
          const p = a1.clone().multiplyScalar(i).add(a2.clone().multiplyScalar(j)).add(b).add(shift);
          if (Math.hypot(p.x, p.z) <= radius) { p.y = (L - (nLayers - 1) / 2) * D.layer; pts.push(p); }
        });
      // drop dangling atoms with fewer than 2 in-plane neighbours
      const keep = pts.filter((p) => pts.filter((q) => q !== p && Math.abs(q.distanceTo(p) - D.bond) < 0.05).length >= 2);
      layers.push({ atoms: keep, bonds: S.pairsAt(keep, D.bond, 0.05) });
    }
    return layers;
  };

  // Instanced spheres for a list of points
  S.spheres = function (pts, r, material) {
    const m = new THREE.InstancedMesh(Lab.geo.sphere, material, Math.max(1, pts.length));
    const mat = new THREE.Matrix4();
    pts.forEach((p, i) => { mat.makeScale(r, r, r).setPosition(p); m.setMatrixAt(i, mat); });
    m.count = pts.length;
    m.castShadow = true;
    m.instanceMatrix.needsUpdate = true;
    return m;
  };

  // Ready-made small models (used as insets in several tabs)
  S.model = function (key, opt = {}) {
    const g = new THREE.Group();
    const D = S.DATA[key];
    const k = opt.size || 0.55; // drawn radius as fraction of true radius
    if (key === 'copper') {
      g.add(S.spheres(S.fcc(D.a, opt.n || 2), D.r * k, Lab.mat.metal(D.color, 0.28)));
    } else if (key === 'nacl') {
      const rs = S.rockSalt(D.a, opt.n || 4, opt.n || 4, opt.n || 4);
      g.add(S.spheres(rs.na, D.rNa * k, Lab.mat.atom(D.colorNa)));
      g.add(S.spheres(rs.cl, D.rCl * k, Lab.mat.atom(D.colorCl)));
    } else if (key === 'diamond') {
      const d = S.diamond(D.a, opt.n || 2);
      g.add(S.spheres(d.atoms, 0.42, Lab.mat.atom(D.color, { metalness: 0.1 })));
      g.add(Lab.bondMesh(d.bonds, 0.13, Lab.mat.bond(0xc8d4e2)));
    } else if (key === 'graphite') {
      S.graphite(opt.layers || 3, opt.radius || 5).forEach((L) => {
        g.add(S.spheres(L.atoms, 0.38, Lab.mat.atom(D.color, { metalness: 0.2 })));
        g.add(Lab.bondMesh(L.bonds, 0.12, Lab.mat.bond(0x9aa4b4)));
      });
    }
    return g;
  };
})();
