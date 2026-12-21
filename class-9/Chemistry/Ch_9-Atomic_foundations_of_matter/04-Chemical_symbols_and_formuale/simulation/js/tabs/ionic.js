/* TAB 3 — Experiment: writing ionic formulae by balancing charges */
(function () {
  'use strict';
  const C = () => Lab.chem;
  const SC = 0.62, SP = 2.5, MAX = 6;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const AUTO = [['Na+', 'Cl-'], ['Mg2+', 'Cl-'], ['Al3+', 'O2-'], ['Ca2+', 'OH-'], ['Al3+', 'SO42-'], ['NH4+', 'NO3-'], ['K+', 'CO32-'], ['Ca2+', 'PO43-']];

  const tab = {
    id: 'ionic',
    scaleNote: 'Ions drawn as particles · not to scale',
    cat: 'Na+', an: 'Cl-', nc: 1, na: 1,
    ions: [],
    autoT: 0, autoI: 0,

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 6.0, 16.5], target: [0, 2.6, 0], minD: 6, maxD: 30, benchSize: [18, 7] }));
      const s = st.scene;
      const tray = (x, col) => {
        const t = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.12, 3.0), Lab.mat.plastic(0x1c2433, 0.5));
        t.position.set(x, 0.06, 0); t.receiveShadow = true; s.add(t);
        const e = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: col }));
        e.position.set(x, 0.13, 1.5); s.add(e);
      };
      tray(-4.2, 0xff6b8a); tray(4.2, 0x6ba8ff);
      this.lPos = Lab.label('', 'big pos'); this.lPos.position.set(-4.2, 6.2, 0); s.add(this.lPos);
      this.lNeg = Lab.label('', 'big neg'); this.lNeg.position.set(4.2, 6.2, 0); s.add(this.lNeg);
      this.lRes = Lab.label('', 'big'); this.lRes.position.set(0, 7.3, 0); s.add(this.lRes);
      this.group = new THREE.Group();
      s.add(this.group);
      this.rebuild();
    },

    bindUI() {
      Lab.radio('io-cats', 'ion', (v) => { Lab.userTookControl(this); this.cat = v; this.nc = 1; this.na = 1; this.rebuild(); });
      Lab.radio('io-ans', 'ion', (v) => { Lab.userTookControl(this); this.an = v; this.nc = 1; this.na = 1; this.rebuild(); });
      Lab.$('io-addc').addEventListener('click', () => { Lab.userTookControl(this); if (this.nc < MAX) { this.nc++; this.rebuild(); } });
      Lab.$('io-adda').addEventListener('click', () => { Lab.userTookControl(this); if (this.na < MAX) { this.na++; this.rebuild(); } });
      Lab.$('io-remc').addEventListener('click', () => { Lab.userTookControl(this); if (this.nc > 1) { this.nc--; this.rebuild(); } });
      Lab.$('io-rema').addEventListener('click', () => { Lab.userTookControl(this); if (this.na > 1) { this.na--; this.rebuild(); } });
      Lab.$('io-balance').addEventListener('click', () => { Lab.userTookControl(this); this.balance(); });
      this.rebuild();
    },

    balance() {
      const qc = C().ION[this.cat].q, qa = -C().ION[this.an].q, l = (qc * qa) / gcd(qc, qa);
      this.nc = l / qc; this.na = l / qa;
      this.rebuild();
    },

    formula() {
      const I = C().ION, c = I[this.cat], a = I[this.an];
      const g = gcd(this.nc, this.na), x = this.nc / g, y = this.na / g;
      const part = (d, n) => (n > 1 ? (d.poly ? '(' + d.f + ')' : d.f) + C().sub(n) : d.f);
      return { f: part(c, x) + part(a, y), x, y, g };
    },

    rebuild() {
      Lab.setRadio('io-cats', 'ion', this.cat);
      Lab.setRadio('io-ans', 'ion', this.an);
      const I = C().ION, c = I[this.cat], a = I[this.an];
      const pos = this.nc * c.q, neg = this.na * a.q, net = pos + neg;
      const sgn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
      Lab.$('io-pos').textContent = `${this.nc} × (${sgn(c.q)}) = ${sgn(pos)}`;
      Lab.$('io-neg').textContent = `${this.na} × (${sgn(a.q)}) = ${sgn(neg)}`;
      Lab.$('io-net').innerHTML = net === 0 ? '<span class="yes">0 — balanced</span>' : `<span class="no">${sgn(net)}</span>`;
      const F = this.formula();
      Lab.$('io-formula').textContent = net === 0 ? F.f : '— (charges not balanced)';
      Lab.$('io-name').textContent = net === 0 ? c.name + ' ' + a.name : '—';
      Lab.$('io-ratio').textContent = net === 0 ? (F.g > 1 ? `${this.nc} : ${this.na} = ${F.x} : ${F.y} (simplest ratio)` : `${F.x} : ${F.y}`) : `${this.nc} : ${this.na}`;
      Lab.$('io-cross').innerHTML = `${C().ionLabel(this.cat)} and ${C().ionLabel(this.an)} → swap the charge numbers → <b>${(() => { const qc = c.q, qa = -a.q, g = gcd(qc, qa); return (qa / g > 1 ? (c.poly ? '(' + c.f + ')' : c.f) + C().sub(qa / g) : c.f) + (qc / g > 1 ? (a.poly ? '(' + a.f + ')' : a.f) + C().sub(qc / g) : a.f); })()}</b>`;
      Lab.$('io-addc').disabled = this.nc >= MAX;
      Lab.$('io-adda').disabled = this.na >= MAX;
      Lab.$('io-remc').disabled = this.nc <= 1;
      Lab.$('io-rema').disabled = this.na <= 1;
      this.balanced = net === 0;
      if (!this.stage) return;
      while (this.group.children.length) Lab.disposeTree(this.group.children[0]);
      this.ions = [];
      const mk = (key, i, side) => {
        const g = C().ionMesh(key);
        g.scale.setScalar(SC);
        const home = new THREE.Vector3(side * 4.2 + ((i % 3) - 1) * SP, 1.4 + Math.floor(i / 3) * SP, 0);
        g.position.copy(home);
        this.group.add(g);
        this.ions.push({ g, home, side });
      };
      for (let i = 0; i < this.nc; i++) mk(this.cat, i, -1);
      for (let i = 0; i < this.na; i++) mk(this.an, i, 1);
      // when balanced the ions come together as one neutral compound (alternating + and −)
      const all = [];
      const cs = this.ions.filter((o) => o.side < 0), as = this.ions.filter((o) => o.side > 0);
      while (cs.length || as.length) { if (cs.length) all.push(cs.shift()); if (as.length) all.push(as.shift()); }
      const per = Math.min(5, all.length);
      all.forEach((o, k) => {
        const row = Math.floor(k / per), col = k % per, n = Math.min(per, all.length - row * per);
        o.joined = new THREE.Vector3((col - (n - 1) / 2) * SP * 0.95, 1.4 + row * SP * 0.95, 0.4);
      });
      this.lPos.element.textContent = `Positive ions: ${this.nc} × ${C().ionLabel(this.cat)}  (${sgn(pos)})`;
      this.lNeg.element.textContent = `Negative ions: ${this.na} × ${C().ionLabel(this.an)}  (${sgn(neg)})`;
      this.lRes.element.textContent = this.balanced ? `Neutral compound: ${F.f}` : `Net charge ${sgn(net)} — add ions to balance`;
      this.lRes.element.className = 'lbl big ' + (this.balanced ? 'ok' : 'warn');
    },

    update(dt, rdt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        if (this.autoT > 1.0 && !this.balanced) {
          this.autoT = 0;
          const I = C().ION;
          if (this.nc * I[this.cat].q < -this.na * I[this.an].q) this.nc++; else this.na++;
          this.rebuild();
        } else if (this.balanced && this.autoT > 3.5) {
          this.autoT = 0;
          this.autoI = (this.autoI + 1) % AUTO.length;
          [this.cat, this.an] = AUTO[this.autoI];
          this.nc = 1; this.na = 1;
          this.rebuild();
        }
      }
      const k = Math.min(1, rdt * 4);
      this.ions.forEach((o) => {
        const tgt = this.balanced ? o.joined : o.home;
        o.g.position.lerp(tgt, k);
        if (!Lab.reducedMotion) o.g.rotation.y += dt * 0.6;
      });
      this.lPos.visible = this.lNeg.visible = !this.balanced;
    },

    onMode(mode) { this.autoT = 0; if (mode === 'auto') { this.autoI = 0; [this.cat, this.an] = AUTO[0]; this.nc = 1; this.na = 1; this.rebuild(); } },
    statusExtra() { return this.balanced ? 'charges balanced' : 'not balanced'; },
    reset() { this.autoT = 0; this.cat = 'Na+'; this.an = 'Cl-'; this.nc = 1; this.na = 1; this.rebuild(); Lab.resetView(); },
  };
  Lab.register(tab);
})();
