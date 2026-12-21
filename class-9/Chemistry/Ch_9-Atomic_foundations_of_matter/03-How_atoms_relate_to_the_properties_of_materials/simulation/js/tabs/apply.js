/* TAB 6 — Apply: choose the right material for a job, explained with particles */
(function () {
  'use strict';
  const NAMES = { copper: 'Copper', diamond: 'Diamond', graphite: 'Graphite', nacl: 'Sodium chloride' };
  const JOBS = [
    {
      answer: 'copper', obj: 'cable',
      task: 'Wires inside a house. The material must conduct electricity well and bend without breaking.',
      right: 'Copper has delocalised electrons that carry the current. Its layers of ions can slide without breaking the metallic bonding, so it can be drawn into wires (ductile) and bent.',
      wrong: { diamond: 'Diamond has no free electrons — all are held in covalent bonds — so it does not conduct. It cannot bend either.', graphite: 'Graphite conducts, but it is brittle and crumbles. It cannot be drawn into flexible wires.', nacl: 'Solid salt has no charged particles that can move, and its crystals shatter when bent.' },
    },
    {
      answer: 'diamond', obj: 'cutter',
      task: 'The cutting tip of a glass cutter. It must be harder than glass.',
      right: 'Every carbon atom in diamond forms 4 strong covalent bonds in a rigid 3D network. Diamond is the hardest natural material, so it scratches glass.',
      wrong: { copper: 'Copper is malleable: its layers slide easily, so it is far too soft to cut glass.', graphite: 'Graphite’s layers are held by weak forces and slide over each other — it is soft.', nacl: 'Salt is brittle and softer than glass; it would crumble.' },
    },
    {
      answer: 'graphite', obj: 'pencil',
      task: 'The core (“lead”) of a pencil. It must be soft and leave grey flakes on paper.',
      right: 'In graphite, layers of carbon atoms are held together only by weak forces. The layers slide off easily and stay on the paper as a grey mark.',
      wrong: { copper: 'Copper bends and smears little; its atoms do not flake off in layers.', diamond: 'Diamond is extremely hard — it would scratch the paper, not leave a mark.', nacl: 'Salt crystals are brittle and colourless; they would not leave a grey mark.' },
    },
    {
      answer: 'nacl', obj: 'beaker',
      task: 'A substance that does not conduct electricity as a solid, but does conduct when dissolved in water.',
      right: 'In solid sodium chloride the Na⁺ and Cl⁻ ions are locked in the lattice. When it dissolves, the ions separate and can move, so the solution conducts.',
      wrong: { copper: 'Copper already conducts as a solid (delocalised electrons), and it does not dissolve in water.', graphite: 'Graphite conducts as a solid and does not dissolve in water.', diamond: 'Diamond does not dissolve in water and does not conduct at all.' },
    },
  ];

  const tab = {
    id: 'apply',
    scaleNote: 'Objects and particle models not to the same scale',
    job: 0,
    score: 0,
    tried: false,
    solved: false,
    autoT: 0,

    init() {
      const st = (this.stage = Lab.makeStage({ pos: [0, 4.6, 12.5], target: [0.3, 1.9, 0], minD: 5, maxD: 22, benchSize: [15, 7] }));
      this.objHolder = new THREE.Group();
      this.objHolder.position.set(-3.0, 0, 0.3);
      st.scene.add(this.objHolder);
      this.modelHolder = new THREE.Group();
      this.modelHolder.position.set(3.4, 2.4, 0);
      st.scene.add(this.modelHolder);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, 0.16, 48), Lab.mat.metal(0x222831, 0.35));
      ped.position.set(3.4, 0.08, 0);
      ped.receiveShadow = true;
      st.scene.add(ped);
      this.qLabel = Lab.label('?', 'plain');
      this.qLabel.element.style.fontSize = '44px';
      this.qLabel.element.style.color = '#4fb3ff';
      this.qLabel.position.set(3.4, 2.4, 0);
      st.scene.add(this.qLabel);
      this.objLabel = Lab.label('', 'big');
      st.scene.add(this.objLabel);
      this.modelLabel = Lab.label('', 'big');
      this.modelLabel.position.set(3.4, 4.8, 0);
      st.scene.add(this.modelLabel);
      this.showJob();
    },

    bindUI() {
      Lab.$('ap-choices').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { Lab.userTookControl(this); this.choose(b.dataset.mat, true); }));
      Lab.$('ap-next').addEventListener('click', () => { Lab.userTookControl(this); this.next(); });
      this.showJob();
    },

    makeObject(kind) {
      const P = Lab.props;
      let o, label, y;
      if (kind === 'cable') { o = P.cable(); o.position.y = 1.2; o.rotation.y = 0.5; label = 'House wiring cable'; y = 2.6; }
      else if (kind === 'cutter') { o = P.glassCutter(); o.rotation.z = -0.35; o.position.set(0.3, 0.6, 0); const pane = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 3), Lab.mat.glass({ opacity: 0.3, color: 0xcfe8f0 })); pane.position.y = 0.45; const g = new THREE.Group(); g.add(o, pane); [-0.8, 0.8].forEach((z) => { const s = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 0.3), Lab.mat.plastic(0x30343c)); s.position.set(0, 0.2, z * 1.6); g.add(s); }); o = g; label = 'Glass cutter on a glass sheet'; y = 5.0; }
      else if (kind === 'pencil') { const g = new THREE.Group(); const p = P.pencil(); p.scale.setScalar(0.75); p.position.set(0, 0.55, 0); p.rotation.set(0, 0.3, 0.25); const paper = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.02, 3.2), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.9 })); paper.position.y = 0.02; paper.receiveShadow = true; const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.08), new THREE.MeshBasicMaterial({ color: 0x555a62, transparent: true, opacity: 0.8 })); mark.rotation.x = -Math.PI / 2; mark.position.set(1.0, 0.035, 0.9); g.add(paper, p, mark); o = g; label = 'Pencil on paper'; y = 2.6; }
      else { const b = P.beaker(1.2, 2.4, 0.55, 0xbfe0ff); const g = b.group; const cr = P.saltCrystals(); cr.scale.setScalar(0.35); cr.position.set(1.9, 0, 0.6); g.add(cr); o = g; label = 'Salt + water'; y = 3.2; }
      return { o, label, y };
    },

    showJob() {
      const j = JOBS[this.job];
      this.tried = false;
      this.solved = false;
      Lab.$('ap-task').textContent = j.task;
      Lab.$('ap-progress').textContent = 'Job ' + (this.job + 1) + ' of ' + JOBS.length;
      Lab.$('ap-score').textContent = 'Score ' + this.score;
      Lab.$('ap-feedback').innerHTML = '';
      Lab.$('ap-next').disabled = true;
      Lab.$('ap-next').textContent = this.job === JOBS.length - 1 ? 'See result' : 'Next job';
      Lab.$('ap-choices').querySelectorAll('button').forEach((b) => { b.className = ''; b.disabled = false; b.setAttribute('aria-pressed', 'false'); });
      if (!this.stage) return;
      while (this.objHolder.children.length) Lab.disposeTree(this.objHolder.children[0]);
      this.clearModel();
      const m = this.makeObject(j.obj);
      this.objHolder.add(m.o);
      this.objLabel.element.textContent = m.label;
      this.objLabel.position.set(-3.0, m.y, 0.3);
      this.qLabel.visible = true;
      this.modelLabel.visible = false;
    },

    clearModel() { while (this.modelHolder.children.length) Lab.disposeTree(this.modelHolder.children[0]); },

    choose(mat, byUser) {
      if (this.solved) return;
      const j = JOBS[this.job];
      const ok = mat === j.answer;
      const btn = Lab.$('ap-choices').querySelector(`[data-mat="${mat}"]`);
      btn.className = ok ? 'ans-right' : 'ans-wrong';
      btn.setAttribute('aria-pressed', 'true');
      if (ok) {
        if (!this.tried && byUser) this.score++;
        this.solved = true;
        Lab.$('ap-choices').querySelectorAll('button').forEach((b) => (b.disabled = true));
        Lab.$('ap-next').disabled = false;
        Lab.$('ap-feedback').innerHTML = `<span class="verdict yes">Correct — ${NAMES[mat]}.</span> ${j.right}`;
      } else {
        this.tried = true;
        btn.disabled = true;
        Lab.$('ap-feedback').innerHTML = `<span class="verdict no">Not the best choice.</span> ${j.wrong[mat]} Try again.`;
      }
      Lab.$('ap-score').textContent = 'Score ' + this.score;
      if (!this.stage) return;
      this.clearModel();
      const model = Lab.struct.model(mat, { n: mat === 'nacl' ? 4 : 2, layers: 3, radius: 4.5 });
      model.scale.setScalar(mat === 'graphite' ? 0.3 : 0.36);
      this.modelHolder.add(model);
      this.qLabel.visible = false;
      this.modelLabel.visible = true;
      this.modelLabel.element.textContent = NAMES[mat] + (ok ? ' ✓' : ' ✗');
      this.modelLabel.element.className = 'lbl big ' + (ok ? 'ok' : 'warn');
    },

    next() {
      if (this.job === JOBS.length - 1) {
        if (Lab.$('ap-next').dataset.done === '1') { this.job = 0; this.score = 0; Lab.$('ap-next').dataset.done = ''; this.showJob(); return; }
        Lab.$('ap-feedback').innerHTML = `<span class="verdict">You chose correctly first time in ${this.score} of ${JOBS.length} jobs.</span> Each property was explained by the particles: what they are, how they are arranged, and what holds them together.`;
        Lab.$('ap-next').textContent = 'Play again';
        Lab.$('ap-next').dataset.done = '1';
        return;
      }
      this.job++;
      this.showJob();
    },

    update(dt) {
      if (this.state.mode === 'auto' && dt > 0) {
        this.autoT += dt;
        if (!this.solved && this.autoT > 2.5) this.choose(JOBS[this.job].answer, false);
        if (this.solved && this.autoT > 8) { this.autoT = 0; this.job = (this.job + 1) % JOBS.length; this.showJob(); }
      }
      if (!Lab.reducedMotion) {
        this.modelHolder.rotation.y += dt * 0.35;
        this.objHolder.rotation.y = Math.sin(Lab.time * 0.4) * 0.25;
      }
    },

    onMode(mode) { this.autoT = 0; if (mode === 'auto') { this.job = 0; this.score = 0; Lab.$('ap-next').dataset.done = ''; this.showJob(); } },
    statusExtra() { return 'job ' + (this.job + 1) + '/' + JOBS.length; },
    reset() { this.autoT = 0; this.job = 0; this.score = 0; Lab.$('ap-next').dataset.done = ''; this.showJob(); Lab.resetView(); },
  };
  Lab.register(tab);
})();
