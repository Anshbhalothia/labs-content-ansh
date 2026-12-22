/* TAB 6 — Apply: symbols and formulae challenge */
(function () {
  'use strict';
  const C = () => Lab.chem;
  const Q = [
    { q: 'Which is the correct symbol for sodium?', opts: ['Na', 'So', 'NA', 'S'], a: 'Na', why: 'Sodium’s symbol comes from its Latin name <b>natrium</b>: capital N, small a. “NA” would wrongly suggest two elements, and S is sulfur.', scene: 'na' },
    { q: 'How many atoms are in one molecule of sulfuric acid, H₂SO₄?', opts: ['4', '5', '6', '7'], a: '7', why: '2 H + 1 S + 4 O = <b>7 atoms</b>. A symbol with no number after it means one atom.', scene: 'h2so4' },
    { q: 'Calcium forms Ca²⁺ ions and chlorine forms Cl⁻ ions. What is the formula of calcium chloride?', opts: ['CaCl', 'CaCl₂', 'Ca₂Cl', 'CaCl₃'], a: 'CaCl₂', why: 'One Ca²⁺ (+2) needs two Cl⁻ (−1 each) for a total charge of zero: <b>CaCl₂</b>.', scene: 'cacl2' },
    { q: 'How many oxygen atoms are shown by 3CO₂?', opts: ['2', '3', '5', '6'], a: '6', why: '3 molecules × 2 oxygen atoms each = <b>6 oxygen atoms</b> (and 3 carbon atoms).', scene: '3co2' },
    { q: 'Which of these means two separate hydrogen atoms?', opts: ['2H', 'H₂', '2H₂', 'H₂O'], a: '2H', why: '<b>2H</b> = two separate atoms. H₂ is one molecule of two joined atoms; 2H₂ is two molecules.', scene: '2h' },
    { q: 'Aluminium forms Al³⁺ ions and oxygen forms O²⁻ ions. What is the formula of aluminium oxide?', opts: ['AlO', 'Al₂O₃', 'Al₃O₂', 'AlO₃'], a: 'Al₂O₃', why: '2 × (+3) = +6 and 3 × (−2) = −6, so the charges balance in <b>Al₂O₃</b>.', scene: 'al2o3' },
  ];

  const tab = {
    id: 'quiz',
    scaleNote: 'Models not to scale',
    i: 0, score: 0, tried: false, solved: false, autoT: 0,

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 4.4, 11.5], target: [0, 2.2, 0], minD: 4, maxD: 20, benchSize: [13, 6] }));
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.2, 0.18, 64), Lab.mat.metal(0x222831, 0.35));
      ped.position.y = 0.09; ped.receiveShadow = true; st.scene.add(ped);
      this.holder = new THREE.Group();
      this.holder.position.y = 2.3;
      st.scene.add(this.holder);
      this.title = Lab.label('', 'big');
      this.title.position.set(0, 5.0, 0);
      st.scene.add(this.title);
      this.show();
    },

    bindUI() {
      Lab.$('qz-opts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { Lab.userTookControl(this); this.choose(b.dataset.opt, true); } });
      Lab.$('qz-next').addEventListener('click', () => { Lab.userTookControl(this); this.next(); });
      this.show();
    },

    scene(kind, revealed) {
      const g = new THREE.Group();
      const num = (obj, el) => { let n = 0; obj.traverse((a) => { if (a.userData && a.userData.el && (!el || a.userData.el === el)) { const L = Lab.label(String(++n) + ' · ' + a.userData.el, 'ok'); a.add(L); } }); };
      const ions = (list) => {
        list.forEach(([k, x, y]) => { const m = C().ionMesh(k); m.scale.setScalar(0.75); m.position.set(x, y, 0); g.add(m); });
      };
      if (kind === 'na') {
        const ing = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.3, 0.8, 4, 1), Lab.mat.metal(0xdfe2e8, 0.35));
        ing.rotation.y = Math.PI / 4; ing.scale.set(1.3, 1, 0.75); ing.position.set(revealed ? 1.6 : 0, -1.8, 0); ing.castShadow = true; g.add(ing);
        if (revealed) { const t = C().tile('Na', 2.0); t.position.set(-1.6, -0.6, 0); g.add(t); }
        this.title.element.textContent = revealed ? 'Sodium: Na (from natrium)' : 'A piece of sodium metal';
      } else if (kind === 'h2so4') {
        const m = C().molecule('H2SO4'); m.scale.setScalar(1.15); if (revealed) num(m); g.add(m);
        this.title.element.textContent = revealed ? 'H₂SO₄: 7 atoms' : 'One molecule of H₂SO₄';
      } else if (kind === 'cacl2') {
        if (revealed) ions([['Ca2+', 0, 0], ['Cl-', -2.1, 0], ['Cl-', 2.1, 0]]); else ions([['Ca2+', -1.6, 0], ['Cl-', 1.6, 0]]);
        this.title.element.textContent = revealed ? 'CaCl₂: (+2) + 2 × (−1) = 0' : 'Ca²⁺ and Cl⁻ ions';
      } else if (kind === '3co2') {
        [-1.6, 0, 1.6].forEach((y) => { const m = C().molecule('CO2'); m.position.y = y * 0.9; g.add(m); });
        if (revealed) num(g, 'O');
        this.title.element.textContent = revealed ? '3CO₂: 6 oxygen atoms' : 'Three molecules of CO₂';
      } else if (kind === '2h') {
        if (revealed) [-0.9, 0.9].forEach((x) => { const s = new THREE.Mesh(Lab.geo.sphere, C().mat('H')); s.scale.setScalar(0.55); s.position.x = x; s.castShadow = true; g.add(s); });
        this.title.element.textContent = revealed ? '2H: two separate hydrogen atoms' : '?';
      } else if (kind === 'al2o3') {
        if (revealed) ions([['Al3+', -1.3, 1.1], ['Al3+', 1.3, 1.1], ['O2-', -2.6, -1.1], ['O2-', 0, -1.1], ['O2-', 2.6, -1.1]]); else ions([['Al3+', -1.6, 0], ['O2-', 1.6, 0]]);
        this.title.element.textContent = revealed ? 'Al₂O₃: 2 × (+3) + 3 × (−2) = 0' : 'Al³⁺ and O²⁻ ions';
      }
      return g;
    },

    show() {
      const q = Q[this.i];
      this.tried = false; this.solved = false;
      Lab.$('qz-progress').textContent = `Question ${this.i + 1} of ${Q.length}`;
      Lab.$('qz-score').textContent = 'Score ' + this.score;
      Lab.$('qz-q').textContent = q.q;
      Lab.$('qz-opts').innerHTML = q.opts.map((o) => `<button data-opt="${o}" aria-pressed="false">${o}</button>`).join('');
      Lab.$('qz-feedback').innerHTML = '';
      Lab.$('qz-next').disabled = true;
      Lab.$('qz-next').textContent = this.i === Q.length - 1 ? 'See result' : 'Next question';
      this.draw(false);
    },

    draw(revealed) {
      if (!this.stage) return;
      if (this.model) Lab.disposeTree(this.model);
      this.model = this.scene(Q[this.i].scene, revealed);
      this.holder.add(this.model);
      this.title.element.className = 'lbl big' + (revealed ? ' ok' : '');
    },

    choose(opt, byUser) {
      if (this.solved) return;
      const q = Q[this.i], ok = opt === q.a;
      const b = Lab.$('qz-opts').querySelector(`[data-opt="${opt}"]`);
      b.className = ok ? 'ans-right' : 'ans-wrong';
      b.setAttribute('aria-pressed', 'true');
      if (ok) {
        if (!this.tried && byUser) this.score++;
        this.solved = true;
        Lab.$('qz-opts').querySelectorAll('button').forEach((x) => (x.disabled = true));
        Lab.$('qz-next').disabled = false;
        Lab.$('qz-feedback').innerHTML = `<span class="yes">Correct.</span> ${q.why}`;
        this.draw(true);
      } else {
        this.tried = true;
        b.disabled = true;
        Lab.$('qz-feedback').innerHTML = `<span class="no">Not quite — try again.</span>`;
      }
      Lab.$('qz-score').textContent = 'Score ' + this.score;
    },

    next() {
      const nb = Lab.$('qz-next');
      if (this.i === Q.length - 1) {
        if (nb.dataset.done === '1') { nb.dataset.done = ''; this.i = 0; this.score = 0; this.show(); return; }
        Lab.$('qz-feedback').innerHTML = `<b>You answered ${this.score} of ${Q.length} correctly on the first try.</b>`;
        nb.textContent = 'Play again';
        nb.dataset.done = '1';
        return;
      }
      this.i++;
      this.show();
    },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        if (!this.solved && this.autoT > 2.5) this.choose(Q[this.i].a, false);
        if (this.solved && this.autoT > 7.5) { this.autoT = 0; this.i = (this.i + 1) % Q.length; this.show(); }
      }
      if (!Lab.reducedMotion) this.holder.rotation.y = Math.sin(Lab.time * 0.5) * 0.5;
    },
    onMode(mode) { this.autoT = 0; if (mode === 'auto') { this.i = 0; this.score = 0; Lab.$('qz-next').dataset.done = ''; this.show(); } },
    statusExtra() { return `question ${this.i + 1}/${Q.length}`; },
    reset() { this.autoT = 0; this.i = 0; this.score = 0; Lab.$('qz-next').dataset.done = ''; this.show(); Lab.resetView(); },
  };
  Lab.register(tab);
})();
