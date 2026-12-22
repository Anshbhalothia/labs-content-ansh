/* TAB 5 — Investigate: bond strength and melting point
   Solid: particles vibrate about fixed sites. RMS vibration grows as √T; by the Lindemann
   criterion a solid melts when it reaches roughly 10 % of the particle spacing. */
(function () {
  'use strict';
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const NX = 5, NY = 4, NZ = 4, N = NX * NY * NZ;
  const SP = 0.9; // drawn spacing (same for all substances so they can be compared)
  const EXAG = 2.5; // vibrations drawn 2.5× larger than true size

  const MATS = {
    ice: { name: 'Ice', formula: 'H₂O', mp: 0, min: -40, max: 90, kind: 'molecule', force: 'Weak forces between H₂O molecules (hydrogen bonds). The covalent O–H bonds do not break on melting.', liquid: 'Water' },
    sodium: { name: 'Sodium', formula: 'Na', mp: 97.8, min: 0, max: 400, kind: 'metal', color: 0xe4e7ec, force: 'Metallic bonding — weaker than in most metals (large atoms, only 1 delocalised electron each).', liquid: 'Liquid sodium' },
    nacl: { name: 'Sodium chloride', formula: 'NaCl', mp: 801, min: 20, max: 1100, kind: 'ionic', force: 'Strong ionic bonding: every ion is attracted by its oppositely charged neighbours.', liquid: 'Molten NaCl' },
    copper: { name: 'Copper', formula: 'Cu', mp: 1084.6, min: 20, max: 1400, kind: 'metal', color: 0xe8a07a, force: 'Strong metallic bonding between Cu ions and delocalised electrons.', liquid: 'Liquid copper' },
    iron: { name: 'Iron', formula: 'Fe', mp: 1538, min: 20, max: 1850, kind: 'metal', color: 0xc4c7cc, force: 'Very strong metallic bonding.', liquid: 'Liquid iron' },
  };
  const K = (c) => c + 273.15;

  const tab = {
    id: 'melt',
    scaleNote: 'Vibrations drawn 2.5× larger · not to scale',
    mat: 'ice',
    T: -20,
    f: 0, // fraction melted
    heater: false,
    hist: [],
    clock: 0,
    autoT: 0,
    found: {},

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 6.0, 13.5], target: [0, 2.6, 0], minD: 5, maxD: 24, benchSize: [12, 7] }));
      const s = st.scene;
      // hot plate
      const plate = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 4.6), Lab.mat.plastic(0x2a2f37, 0.5));
      plate.position.y = 0.225;
      plate.castShadow = plate.receiveShadow = true;
      s.add(plate);
      this.coilMat = new THREE.MeshStandardMaterial({ color: 0x3a3030, emissive: 0xff3b10, emissiveIntensity: 0, roughness: 0.5 });
      const coil = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 10, 64), this.coilMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.47;
      s.add(coil);
      const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 10, 48), this.coilMat);
      coil2.rotation.x = Math.PI / 2;
      coil2.position.y = 0.47;
      s.add(coil2);
      this.heatGlow = Lab.glow(0xff5a20, 5, 0);
      this.heatGlow.position.set(0, 0.6, 0);
      s.add(this.heatGlow);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 24), Lab.mat.metal(0xb8bec7, 0.3));
      knob.rotation.x = Math.PI / 2;
      knob.position.set(2.4, 0.25, 2.35);
      s.add(knob);
      // glass cell
      const w = NX * SP + 0.5, h = NY * SP + 1.4, d = NZ * SP + 0.5;
      this.cell = { w, h, d, y0: 0.55 };
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), Lab.mat.glass({ opacity: 0.13 }));
      glass.position.y = this.cell.y0 + h / 2;
      glass.renderOrder = 5;
      s.add(glass);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.35 }));
      edges.position.copy(glass.position);
      s.add(edges);
      this.tLabel = Lab.label('', 'big');
      this.tLabel.position.set(w / 2 + 0.3, this.cell.y0 + h + 0.2, 0);
      s.add(this.tLabel);
      this.stateLabel = Lab.label('', 'ok');
      this.stateLabel.position.set(0, this.cell.y0 + h + 0.2, 0);
      s.add(this.stateLabel);

      this.particles = [];
      const rnd = Math.random;
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
        const home = V3((i - (NX - 1) / 2) * SP, this.cell.y0 + 0.35 + j * SP, (k - (NZ - 1) / 2) * SP);
        this.particles.push({
          home, p: home.clone(), v: V3(0, 0, 0), liquid: false, alt: (i + j + k) % 2,
          ph: [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3],
          q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3)), w: V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5),
          rank: 0,
        });
      }
      // melting starts at the hot bottom and at the surfaces
      this.particles.forEach((q) => (q.rank = q.home.y * 1.0 - Math.max(Math.abs(q.home.x), Math.abs(q.home.z)) * 0.6 + Math.random() * 0.8));
      this.particles.slice().sort((a, b) => a.rank - b.rank).forEach((q, i) => (q.order = i));

      this.chart = new Lab.Chart(Lab.$('mt-chart'), {});
      this.build();
    },

    bindUI() {
      Lab.radio('mt-mats', 'mat', (v) => { Lab.userTookControl(this); this.setMat(v); });
      Lab.$('mt-temp').addEventListener('input', (e) => {
        Lab.userTookControl(this);
        const m = MATS[this.mat];
        this.setHeater(false);
        this.T = Lab.lerp(m.min, m.max, e.target.value / 1000);
        // dragging sets the temperature directly: fully solid below Tm, fully liquid above
        this.f = this.T > m.mp ? 1 : 0;
        this.hist = [];
        this.refresh();
      });
      Lab.$('mt-heater').addEventListener('click', () => { Lab.userTookControl(this); this.setHeater(!this.heater); });
    },

    setHeater(on) {
      this.heater = on;
      const b = Lab.$('mt-heater');
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? 'Heater: on' : 'Heater: off';
      if (on && this.T >= MATS[this.mat].max - 1e-6) { this.T = MATS[this.mat].min; this.f = 0; this.hist = []; this.clock = 0; }
      if (on && !this.hist.length) this.clock = 0;
    },

    setMat(key) {
      this.mat = key;
      Lab.setRadio('mt-mats', 'mat', key);
      const m = MATS[key];
      this.T = key === 'ice' ? -20 : m.min;
      this.f = 0;
      this.hist = [];
      this.clock = 0;
      this.setHeater(false);
      if (this.stage) this.build();
      this.refresh();
    },

    build() {
      if (this.meshes) this.meshes.forEach((m) => Lab.disposeTree(m));
      this.meshes = [];
      const m = MATS[this.mat];
      const s = this.stage.scene;
      const mk = (geo, mat, n, r) => { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.userData.r = r; s.add(im); this.meshes.push(im); return im; };
      if (m.kind === 'molecule') {
        this.O = mk(Lab.geo.sphere, Lab.mat.atom(0xe0453a), N, 0.2);
        this.H = mk(Lab.geo.sphere, Lab.mat.atom(0xf2f4f8), N * 2, 0.115);
        this.A = this.B = null;
      } else if (m.kind === 'ionic') {
        this.A = mk(Lab.geo.sphere, Lab.mat.atom(0x9b7bea), N / 2, 0.21);
        this.B = mk(Lab.geo.sphere, Lab.mat.atom(0x58d07a), N / 2, 0.36);
        this.O = this.H = null;
      } else {
        this.A = mk(Lab.geo.sphere, Lab.mat.metal(m.color, 0.3), N, 0.38);
        this.B = this.O = this.H = null;
      }
      this.particles.forEach((q) => { q.p.copy(q.home); q.v.set(0, 0, 0); q.liquid = false; });
      this.draw();
    },

    refresh() {
      const m = MATS[this.mat];
      Lab.$('mt-temp').value = Math.round(((this.T - m.min) / (m.max - m.min)) * 1000);
      const tc = Math.round(this.T * 10) / 10;
      Lab.$('mt-temp-out').textContent = (tc < 0 ? '−' + Math.abs(tc) : tc) + ' °C';
      Lab.$('mt-T').textContent = (tc < 0 ? '−' + Math.abs(tc) : tc) + ' °C (' + Math.round(K(this.T)) + ' K)';
      Lab.$('mt-mp').textContent = m.mp + ' °C';
      const st = this.f <= 0 ? 'Solid' : this.f >= 1 ? 'Liquid' : 'Melting (' + Math.round(this.f * 100) + ' %)';
      Lab.$('mt-state').textContent = st;
      const amp = 10 * Math.sqrt(K(this.T) / K(m.mp));
      Lab.$('mt-amp').textContent = this.f >= 1 ? 'Particles move past each other' : '≈ ' + Math.min(amp, 10).toFixed(1) + ' % of spacing';
      Lab.$('mt-force').textContent = m.force;
      if (this.stage) {
        this.tLabel.element.textContent = (tc < 0 ? '−' + Math.abs(tc) : tc) + ' °C';
        this.stateLabel.element.textContent = (this.f >= 1 ? m.liquid : this.f > 0 ? 'Melting at ' + m.mp + ' °C' : m.name + ' (solid)') + ' · ' + m.formula;
        this.stateLabel.element.className = 'lbl ' + (this.f > 0 ? 'warn' : 'ok');
      }
      this.drawChart();
    },

    drawChart() {
      if (!this.chart) return;
      const m = MATS[this.mat];
      const tmax = Math.max(14, this.hist.length ? this.hist[this.hist.length - 1][0] : 0);
      const span = m.max - m.min;
      const step = span > 1000 ? 500 : span > 300 ? 100 : 20;
      const ticks = [];
      for (let v = Math.ceil(m.min / step) * step; v <= m.max; v += step) ticks.push(v);
      Object.assign(this.chart.o, { x: [0, tmax], y: [m.min, m.max], xTicks: [0, Math.round(tmax / 2), Math.round(tmax)], yTicks: ticks, xLabel: 'heating time (illustrative)', yLabel: '°C', hLines: [{ y: m.mp, color: '#DC143C', text: 'melting point ' + m.mp + ' °C' }] });
      const last = this.hist[this.hist.length - 1];
      this.chart.draw([{ pts: this.hist, color: '#0a3a73' }], last ? { x: last[0], y: last[1], color: '#DC143C' } : null);
    },

    recordFound() {
      const m = MATS[this.mat];
      this.found[this.mat] = m;
      const rows = Object.values(this.found).sort((a, b) => a.mp - b.mp).map((x) => `<tr><td>${x.name}</td><td>${x.mp} °C</td></tr>`).join('');
      Lab.$('mt-results').innerHTML = rows;
    },

    update(dt) {
      const m = MATS[this.mat];
      // Auto mode: heat each substance in turn
      if (this.state.mode === 'auto' && dt > 0) {
        if (!this.heater && this.T < m.max - 1e-6) this.setHeater(true);
        if (this.T >= m.max - 1e-6) {
          this.autoT += dt;
          if (this.autoT > 2.5) {
            this.autoT = 0;
            const keys = Object.keys(MATS);
            this.setMat(keys[(keys.indexOf(this.mat) + 1) % keys.length]);
          }
        }
      }
      // Heater: constant power. Temperature rises, then stays at the melting point while the solid melts.
      if (this.heater && dt > 0) {
        const rate = (m.mp - m.min) / 7; // °C per s (illustrative time scale)
        this.clock += dt;
        if (this.T < m.mp) this.T = Math.min(m.mp, this.T + rate * dt);
        else if (this.f < 1) { this.f = Math.min(1, this.f + dt / 4); if (this.f >= 1) this.recordFound(); }
        else this.T = Math.min(m.max, this.T + rate * dt);
        if (this.T >= m.max) this.setHeater(false);
        if (!this.hist.length || this.clock - this.hist[this.hist.length - 1][0] > 0.1) this.hist.push([this.clock, this.T]);
        this.refresh();
      } else if (!this.heater && this.f >= 1 && !this.found[this.mat] && this.T > m.mp) this.recordFound();
      this.heaterLevel = Lab.lerp(this.heaterLevel || 0, this.heater ? 1 : Lab.clamp((this.T - m.min) / (m.max - m.min), 0, 1) * 0.6, Math.min(1, dt * 3 + (dt === 0 ? 0 : 0)));
      this.coilMat.emissiveIntensity = (this.heater ? 2.2 : 0.2) * (this.heaterLevel || 0);
      this.heatGlow.material.opacity = (this.heater ? 0.7 : 0.1) * (this.heaterLevel || 0);
      this.step(dt);
      this.draw();
    },

    step(dt) {
      if (dt <= 0) return;
      const m = MATS[this.mat];
      const TK = K(this.T), TmK = K(m.mp);
      const nLiquid = Math.round(this.f * N);
      const c = this.cell;
      const speed = 1.6 * Math.sqrt(TK / TmK); // particle speed ∝ √T (illustrative units)
      const minD = SP * 0.82;
      this.particles.forEach((q) => {
        const wasLiquid = q.liquid;
        q.liquid = q.order < nLiquid;
        if (q.liquid && !wasLiquid) q.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(speed);
      });
      for (const q of this.particles) {
        if (!q.liquid) {
          // re-crystallise: drift back to lattice site
          q.p.lerp(q.home, Math.min(1, dt * 4));
          continue;
        }
        // random thermal kicks + weak gravity; liquid keeps a free surface at the top
        q.v.x += (Math.random() - 0.5) * speed * 6 * dt;
        q.v.y += (Math.random() - 0.5) * speed * 6 * dt - 1.2 * dt;
        q.v.z += (Math.random() - 0.5) * speed * 6 * dt;
        q.v.clampLength(0, speed * 1.2);
        q.p.addScaledVector(q.v, dt);
      }
      // soft repulsion keeps neighbours about one spacing apart (liquid stays dense)
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const a = this.particles[i], b = this.particles[j];
        if (!a.liquid && !b.liquid) continue;
        const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < minD * minD && d2 > 1e-6) {
          const d = Math.sqrt(d2), push = (minD - d) * 0.5 / d;
          if (a.liquid) { a.p.x -= dx * push; a.p.y -= dy * push; a.p.z -= dz * push; }
          if (b.liquid) { b.p.x += dx * push; b.p.y += dy * push; b.p.z += dz * push; }
        }
      }
      const hx = c.w / 2 - 0.35, hz = c.d / 2 - 0.35, y0 = c.y0 + 0.3, y1 = c.y0 + c.h - 0.4;
      this.particles.forEach((q) => {
        if (!q.liquid) return;
        if (q.p.x < -hx) { q.p.x = -hx; q.v.x = Math.abs(q.v.x); }
        if (q.p.x > hx) { q.p.x = hx; q.v.x = -Math.abs(q.v.x); }
        if (q.p.z < -hz) { q.p.z = -hz; q.v.z = Math.abs(q.v.z); }
        if (q.p.z > hz) { q.p.z = hz; q.v.z = -Math.abs(q.v.z); }
        if (q.p.y < y0) { q.p.y = y0; q.v.y = Math.abs(q.v.y); }
        if (q.p.y > y1) { q.p.y = y1; q.v.y = -Math.abs(q.v.y); }
      });
    },

    draw() {
      const m = MATS[this.mat];
      const t = Lab.time;
      const amp = 0.1 * SP * Math.sqrt(K(this.T) / K(m.mp)) * EXAG * (Lab.reducedMotion ? 0.4 : 1);
      const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
      let ia = 0, ib = 0;
      // H positions in the molecule frame: O–H 96 pm, H–O–H 104.5°, drawn at 0.326 units/Å
      const hA = V3(0.757, 0.586, 0).multiplyScalar(0.326), hB = V3(-0.757, 0.586, 0).multiplyScalar(0.326);
      const dq = new THREE.Quaternion();
      this.particles.forEach((q, i) => {
        pos.copy(q.p);
        if (!q.liquid) {
          const f = 9; // vibration frequency drawn slowed down
          pos.x += Math.sin(t * f + q.ph[0]) * amp * 0.7 + Math.sin(t * f * 1.7 + q.ph[3]) * amp * 0.3;
          pos.y += Math.sin(t * f * 1.1 + q.ph[1]) * amp * 0.7 + Math.sin(t * f * 1.5 + q.ph[4]) * amp * 0.3;
          pos.z += Math.sin(t * f * 0.9 + q.ph[2]) * amp * 0.7 + Math.sin(t * f * 1.3 + q.ph[5]) * amp * 0.3;
        }
        if (this.O) {
          if (q.liquid) { dq.setFromEuler(new THREE.Euler(q.w.x * 0.08, q.w.y * 0.08, q.w.z * 0.08)); q.q.multiply(dq); }
          const r = this.O.userData.r;
          m4.compose(pos, q.q, sc.set(r, r, r));
          this.O.setMatrixAt(i, m4);
          const rh = this.H.userData.r;
          [hA, hB].forEach((h, k) => { m4.compose(pos.clone().add(h.clone().applyQuaternion(q.q)), q.q, sc.set(rh, rh, rh)); this.H.setMatrixAt(i * 2 + k, m4); });
        } else if (this.B) {
          const mesh = q.alt ? this.B : this.A, r = mesh.userData.r;
          m4.makeScale(r, r, r).setPosition(pos);
          mesh.setMatrixAt(q.alt ? ib++ : ia++, m4);
        } else {
          const r = this.A.userData.r;
          m4.makeScale(r, r, r).setPosition(pos);
          this.A.setMatrixAt(i, m4);
        }
      });
      this.meshes.forEach((x) => (x.instanceMatrix.needsUpdate = true));
    },

    onMode(mode) { this.autoT = 0; if (mode === 'auto') this.setMat('ice'); else this.setHeater(false); },
    statusExtra() { return this.heater ? 'heater on' : null; },
    activate() { this.refresh(); },
    reset() {
      this.autoT = 0;
      this.found = {};
      Lab.$('mt-results').innerHTML = '<tr class="empty-row"><td colspan="2">Melt a substance to record it</td></tr>';
      this.setMat('ice');
      Lab.resetView();
    },
  };
  Lab.register(tab);
})();
