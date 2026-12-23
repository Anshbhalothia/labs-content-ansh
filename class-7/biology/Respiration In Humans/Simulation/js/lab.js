/* Respiration in Humans (Optimized & Lifelike): vascular bump-mapped lungs, beating heart in cardiac notch, articulated ribcage toggle, diaphragm dome, and biconcave RBC gas exchange. */
(function () {
  'use strict';

  var VIEW_MODE = {
    thorax360: ['1. Full Respiratory System 360° (Lungs · Ribs · Diaphragm)', 0],
    alveolus360: ['2. Magnified Alveolus & Blood Capillary (Gas Exchange)', 1]
  };

  var ACTIVITY = {
    rest: ['Resting (Calm breathing)', 16, 0.50, 1.0],
    walk: ['Brisk Walking (Moderate)', 24, 0.72, 1.45],
    run: ['Vigorous Running (Deep & fast)', 40, 1.00, 2.2],
    hold: ['Holding Breath (Pause)', 0, 0.25, 0.0]
  };

  function calc(v) {
    var act = ACTIVITY[v.activity];
    var breathsMin = act[1];
    var depth = act[2] * (v.o2Air / 21);
    var flowMult = act[3];
    var tidalVol = Math.round(350 + depth * 550);
    var minuteVol = +((breathsMin * tidalVol) / 1000).toFixed(1);
    var bloodO2 = v.activity === 'hold' ? 78 : Math.min(99, Math.round(84 + (v.o2Air / 21) * 14));
    var energyOut = v.activity === 'hold' ? 35 : Math.min(100, Math.round(25 + depth * 72));
    return {
      actName: act[0],
      breathsMin: breathsMin,
      depth: depth,
      flowMult: flowMult,
      tidalVol: tidalVol,
      minuteVol: minuteVol,
      bloodO2: bloodO2,
      energyOut: energyOut
    };
  }

  var thoraxGroup, alveolusGroup, ribCageGroup;
  var lungRight, lungLeft, heartMesh, diaphragmMesh, ribPairs = [], bronchioleTrees = [];
  var pAirO2 = [], pAirCO2 = [], rbcs = [];
  var aTrachea, aLungs, aRibs, aDiaphragm, aAlveolus, aCapillary, legendBox;

  // Procedural vascular pleura texture & radial diaphragm muscle texture
  function createTissueTextures(T) {
    var w = 512, h = 512;
    var lungCv = document.createElement('canvas'); lungCv.width = w; lungCv.height = h;
    var lCtx = lungCv.getContext('2d');
    lCtx.fillStyle = '#e57373';
    lCtx.fillRect(0, 0, w, h);

    // Subtle hexagonal lobule pattern & capillary web on lung pleura
    for (var i = 0; i < 900; i++) {
      var x = Math.random() * w, y = Math.random() * h, r = 6 + Math.random() * 14;
      lCtx.strokeStyle = i % 2 === 0 ? 'rgba(183, 28, 28, 0.16)' : 'rgba(255, 205, 210, 0.14)';
      lCtx.lineWidth = 1.2;
      lCtx.beginPath(); lCtx.arc(x, y, r, 0, Math.PI * 2); lCtx.stroke();
    }
    var lungTex = new T.CanvasTexture(lungCv);
    lungTex.wrapS = lungTex.wrapT = T.RepeatWrapping;
    lungTex.repeat.set(2, 2);

    // Striated radial muscle fibers for diaphragm
    var diaCv = document.createElement('canvas'); diaCv.width = 256; diaCv.height = 256;
    var dCtx = diaCv.getContext('2d');
    dCtx.fillStyle = '#c62828';
    dCtx.fillRect(0, 0, 256, 256);
    for (var a = 0; a < 180; a++) {
      var ang = (a / 180) * Math.PI * 2;
      dCtx.strokeStyle = a % 2 === 0 ? 'rgba(255, 138, 128, 0.25)' : 'rgba(100, 10, 10, 0.22)';
      dCtx.lineWidth = 1.5;
      dCtx.beginPath();
      dCtx.moveTo(128 + Math.cos(ang) * 24, 128 + Math.sin(ang) * 24);
      dCtx.lineTo(128 + Math.cos(ang) * 128, 128 + Math.sin(ang) * 128);
      dCtx.stroke();
    }
    var diaTex = new T.CanvasTexture(diaCv);
    return { lungTex: lungTex, diaTex: diaTex };
  }

  // True biconcave disc geometry for Red Blood Cells
  function makeBiconcaveRBCGeo(T) {
    var pts = [];
    for (var i = 0; i <= 16; i++) {
      var t = i / 16; // 0 (center) .. 1 (outer rim)
      var r = t * 0.048;
      var halfThick = 0.006 + Math.sin(t * Math.PI) * 0.011;
      pts.push(new T.Vector2(r, halfThick));
    }
    for (var j = 16; j >= 0; j--) {
      var t2 = j / 16;
      var r2 = t2 * 0.048;
      var halfThick2 = -(0.006 + Math.sin(t2 * Math.PI) * 0.011);
      pts.push(new T.Vector2(r2, halfThick2));
    }
    var g = new T.LatheGeometry(pts, 24);
    g.rotateX(Math.PI / 2);
    return g;
  }

  function makeLungLobeGeo(T, sideSign) {
    var geo = new T.SphereGeometry(0.32, 42, 32);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var yNorm = (y + 0.32) / 0.64;
      var taper = 1.18 - yNorm * 0.56;
      x *= taper * 0.78;
      z *= taper * 0.96;
      y *= 1.48;

      if (sideSign < 0 && x > 0.04) x = 0.04 + (x - 0.04) * 0.25;
      if (sideSign > 0 && x < -0.04) x = -0.04 + (x + 0.04) * 0.25;
      if (sideSign > 0 && y < -0.05 && x < 0.06 && z > 0.02) x += 0.088;
      if (y < -0.34) y += Math.max(0, 0.18 - Math.hypot(x, z)) * 0.55;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function makeDiaphragmGeo(T) {
    var geo = new T.SphereGeometry(0.46, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.52);
    geo.scale(1.12, 0.48, 0.85);
    return geo;
  }

  function ensureLegend() {
    var host = document.getElementById('rp3');
    if (!host || document.getElementById('gasLegend')) return;
    legendBox = document.createElement('div');
    legendBox.id = 'gasLegend';
    legendBox.style.cssText = 'position:absolute;left:10px;bottom:62px;z-index:4;background:rgba(10,26,48,0.88);border:1px solid rgba(255,255,255,0.22);border-radius:10px;padding:7px 10px;color:#fff;font:600 12px/1.45 system-ui;pointer-events:none;backdrop-filter:blur(4px);';
    host.appendChild(legendBox);
  }

  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Animals',
    title: 'Respiration in humans (360° Anatomy & Alveoli Lab)',
    intro: 'Inspect a 360° see-through model of the human <b>airway</b>, <b>lungs</b>, beating <b>heart</b>, <b>ribcage</b>, and muscular <b>diaphragm</b>. Switch to <b>Magnified Alveolus</b> to watch biconcave <b>red blood cells</b> absorb oxygen and turn bright crimson.',
    tab2: 'Compare breathing states',
    ctlTitle: 'Breathing & Anatomy Controls',
    controls: [
      { id: 'view', label: '3D Anatomy View', options: Object.keys(VIEW_MODE).map(function (k) { return [k, VIEW_MODE[k][0]]; }), value: 'thorax360' },
      { id: 'activity', label: 'Physical Activity', options: Object.keys(ACTIVITY).map(function (k) { return [k, ACTIVITY[k][0]]; }), value: 'rest' },
      { id: 'o2Air', label: 'Inhaled Air Oxygen (%)', min: 14, max: 21, step: 1, value: 21, fmt: function (x) { return x === 21 ? '21% (Fresh air)' : x + '% (High altitude / stuffy)'; } },
      { id: 'showRibs', label: 'Thoracic Ribcage', options: [['1', 'Show transparent ribcage'], ['0', 'Hide ribs (clear lung & heart view)']], value: '1' }
    ],
    calc: calc,
    readings: [
      ['Breathing rate', function (v, c) { return c.breathsMin === 0 ? '0 (Breath held)' : c.breathsMin + ' breaths/min'; }],
      ['Air per breath', function (v, c) { return c.tidalVol + ' mL'; }],
      ['Blood O₂ saturation', function (v, c) { return c.bloodO2 + '%'; }],
      ['Minute ventilation', function (v, c) { return c.minuteVol + ' L/min'; }]
    ],
    state: function (v, c) {
      if (v.activity === 'hold') return 'Breath held: Diaphragm pauses and CO₂ accumulates in blood until exhalation resumes.';
      if (v.activity === 'run') return 'Vigorous running (40 breaths/min): Diaphragm contracts deeply and ribs lift high to boost oxygen intake.';
      if (v.view === 'alveolus360') return 'Biconcave red blood cells absorb blue O₂ across the thin alveolar wall and turn bright arterial crimson.';
      return 'Inhalation: Diaphragm flattens downward & ribs lift up/out. Exhalation: Diaphragm arches upward & ribs relax.';
    },
    equation: function (v, c) {
      return 'Glucose + Oxygen (Inhaled Blue) ──(Inside Living Cells)──▶ Carbon Dioxide (Exhaled Orange) + Water + Energy';
    },
    insight: function (v, c) {
      return v.view === 'alveolus360'
        ? '<strong>Biconcave Red Blood Cells:</strong> Their indented disc shape gives extra surface area so <strong>hemoglobin</strong> rapidly binds <strong>oxygen (blue)</strong> and releases <strong>CO₂ (orange)</strong>.'
        : '<strong>360° Anatomy Tip:</strong> Notice the <strong>cardiac notch</strong> in the left lung where the <strong>heart</strong> sits! Hide the ribcage or drag underneath to view the muscular diaphragm dome.';
    },
    presets: {
      rest: ['Resting Breathing (16/min)', { view: 'thorax360', activity: 'rest', o2Air: 21, showRibs: '1' }],
      run: ['Vigorous Running (40/min · Deep)', { view: 'thorax360', activity: 'run', o2Air: 21, showRibs: '1' }],
      alveolus: ['Alveolus & Biconcave RBCs Zoom', { view: 'alveolus360', activity: 'walk', o2Air: 21, showRibs: '1' }],
      altitude: ['High Altitude (15% Oxygen Air)', { view: 'alveolus360', activity: 'walk', o2Air: 15, showRibs: '1' }]
    },
    task: 'Compare "Resting Breathing" with "Vigorous Running", then switch to "Alveolus & Biconcave RBCs Zoom" to observe blood oxygenation.',
    columns: [
      ['Activity', function (v) { return v.activity === 'rest' ? 'Resting' : v.activity === 'walk' ? 'Walking' : v.activity === 'run' ? 'Running' : 'Hold'; }],
      ['Air O₂', function (v) { return v.o2Air + '%'; }],
      ['Breaths/m', function (v, c) { return c.breathsMin; }],
      ['Tidal Vol.', function (v, c) { return c.tidalVol + ' mL'; }],
      ['Blood O₂', function (v, c) { return c.bloodO2 + '%'; }],
      ['Air/min', function (v, c) { return c.minuteVol + ' L'; }]
    ],
    chart: ['Air breathed per minute (L/min)', function (v, c) { return c.minuteVol; }, 40],
    prompt: 'How do the <strong>diaphragm</strong> and <strong>ribcage</strong> work together to draw air into the lungs during inhalation? Why do red blood cells change from dark purple to bright red in the alveolus?',
    aria: '360-degree anatomical human lungs, beating heart, cartilage-ringed trachea, ribcage, diaphragm, and alveolus capillary',

    scene: function (T, root, K) {
      var M = K.M;
      ensureLegend();
      var tex = createTissueTextures(T);

      // =========================================================
      // VIEW 1: FULL 360° HUMAN RESPIRATORY SYSTEM (NO BOTTOM PLATE)
      // =========================================================
      thoraxGroup = new T.Group();
      root.add(thoraxGroup);

      // 1. Nasal Cavity, Pharynx, Larynx & Trachea with C-shaped Cartilage Rings
      var airwayMat = M(0xf48fb1, { transparent: true, opacity: 0.56, roughness: 0.32, side: T.DoubleSide });
      var nasalCurve = new T.CatmullRomCurve3([
        new T.Vector3(0, 0.88, 0.24),
        new T.Vector3(0, 0.92, 0.08),
        new T.Vector3(0, 0.82, 0.0),
        new T.Vector3(0, 0.68, 0.0)
      ]);
      thoraxGroup.add(new T.Mesh(new T.TubeGeometry(nasalCurve, 22, 0.048, 16, false), airwayMat));

      var larynx = new T.Mesh(new T.CylinderGeometry(0.056, 0.046, 0.09, 20), M(0xec407a, { transparent: true, opacity: 0.65, roughness: 0.35 }));
      larynx.position.set(0, 0.66, 0);
      thoraxGroup.add(larynx);

      var trachea = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, 0.44, 24), airwayMat);
      trachea.position.set(0, 0.41, 0);
      thoraxGroup.add(trachea);

      var ringMat = M(0xe3f2fd, { roughness: 0.25 });
      for (var r = 0; r < 13; r++) {
        var cRing = new T.Mesh(new T.TorusGeometry(0.045, 0.0065, 10, 24, Math.PI * 1.65), ringMat);
        cRing.rotation.x = Math.PI / 2;
        cRing.rotation.z = -Math.PI * 0.32;
        cRing.position.set(0, 0.22 + r * 0.032, 0);
        thoraxGroup.add(cRing);
      }

      // Primary Bronchi & Multi-level Bronchiole Trees
      [-1, 1].forEach(function (side) {
        var bCurve = new T.CatmullRomCurve3([
          new T.Vector3(0, 0.20, 0),
          new T.Vector3(side * 0.11, 0.12, 0),
          new T.Vector3(side * 0.22, 0.02, 0.01)
        ]);
        thoraxGroup.add(new T.Mesh(new T.TubeGeometry(bCurve, 14, 0.030, 12, false), airwayMat));

        var bTree = new T.Group();
        thoraxGroup.add(bTree);
        bronchioleTrees.push(bTree);

        [
          [[side * 0.22, 0.02, 0.01], [side * 0.32, 0.16, 0.05], [side * 0.38, 0.28, 0.08]],
          [[side * 0.22, 0.02, 0.01], [side * 0.35, -0.02, -0.05], [side * 0.44, -0.10, -0.09]],
          [[side * 0.22, 0.02, 0.01], [side * 0.28, -0.16, 0.06], [side * 0.34, -0.30, 0.09]],
          [[side * 0.32, 0.16, 0.05], [side * 0.26, 0.26, -0.04]],
          [[side * 0.35, -0.02, -0.05], [side * 0.40, 0.08, 0.07]],
          [[side * 0.28, -0.16, 0.06], [side * 0.21, -0.26, -0.04]]
        ].forEach(function (pts, idx) {
          var subC = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
          bTree.add(new T.Mesh(new T.TubeGeometry(subC, 12, idx < 3 ? 0.013 : 0.007, 8, false), M(0xf8bbd0, { roughness: 0.4 })));
        });
      });

      // 2. Vascular Bump-Mapped Translucent Lungs + Beating Heart in Cardiac Notch
      var lungMat = new T.MeshPhysicalMaterial({
        color: 0xff758f,
        map: tex.lungTex,
        bumpMap: tex.lungTex,
        bumpScale: 0.008,
        roughness: 0.24,
        metalness: 0.02,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        side: T.DoubleSide
      });

      lungRight = new T.Mesh(makeLungLobeGeo(T, -1), lungMat);
      lungRight.position.set(-0.27, -0.02, 0);
      thoraxGroup.add(lungRight);

      var f1 = new T.Mesh(new T.TorusGeometry(0.22, 0.0035, 8, 32, Math.PI * 1.1), M(0xc2185b));
      f1.rotation.set(Math.PI / 2, 0, Math.PI * 0.45);
      f1.position.set(-0.04, 0.08, 0);
      lungRight.add(f1);

      lungLeft = new T.Mesh(makeLungLobeGeo(T, 1), lungMat);
      lungLeft.position.set(0.27, -0.02, 0);
      thoraxGroup.add(lungLeft);

      var f2 = new T.Mesh(new T.TorusGeometry(0.22, 0.0035, 8, 32, Math.PI * 1.1), M(0xc2185b));
      f2.rotation.set(Math.PI / 2.4, 0.3, -Math.PI * 0.55);
      f2.position.set(0.04, 0.02, 0);
      lungLeft.add(f2);

      // Subtle Beating Heart nestled inside the Left Lung's Cardiac Notch
      heartMesh = new T.Mesh(new T.SphereGeometry(0.11, 24, 18), M(0xb71c1c, { roughness: 0.3, transparent: true, opacity: 0.78 }));
      heartMesh.scale.set(0.88, 1.25, 0.85);
      heartMesh.position.set(0.08, -0.14, 0.06);
      heartMesh.rotation.z = -0.35;
      thoraxGroup.add(heartMesh);

      // 3. Toggleable Articulated Ribcage
      ribCageGroup = new T.Group();
      thoraxGroup.add(ribCageGroup);

      var boneMat = M(0xf5f0e6, { transparent: true, opacity: 0.52, roughness: 0.45 });
      var spine = new T.Mesh(new T.CylinderGeometry(0.032, 0.038, 1.05, 16), boneMat);
      spine.position.set(0, 0.02, -0.25);
      ribCageGroup.add(spine);

      var sternum = new T.Mesh(new T.BoxGeometry(0.042, 0.52, 0.018), boneMat);
      sternum.position.set(0, 0.04, 0.25);
      ribCageGroup.add(sternum);

      for (var rb = 0; rb < 8; rb++) {
        var ribY = 0.28 - rb * 0.078;
        var ribW = 0.34 + Math.sin((rb / 7) * Math.PI) * 0.14;
        var ribD = 0.24 + Math.sin((rb / 7) * Math.PI) * 0.07;

        var pairPivot = new T.Group();
        pairPivot.position.set(0, ribY, -0.24);
        ribCageGroup.add(pairPivot);

        [-1, 1].forEach(function (s) {
          var rCurve = new T.CatmullRomCurve3([
            new T.Vector3(s * 0.03, 0, 0),
            new T.Vector3(s * ribW, -0.02, ribD * 0.55),
            new T.Vector3(s * (rb < 5 ? 0.03 : 0.14), -0.05, ribD * 1.95)
          ]);
          pairPivot.add(new T.Mesh(new T.TubeGeometry(rCurve, 18, 0.011, 8, false), boneMat));
        });
        ribPairs.push(pairPivot);
      }

      // 4. Striated Muscular Diaphragm Dome
      diaphragmMesh = new T.Mesh(makeDiaphragmGeo(T), M(0xd84315, {
        map: tex.diaTex, bumpMap: tex.diaTex, bumpScale: 0.01, roughness: 0.42, side: T.DoubleSide
      }));
      diaphragmMesh.position.set(0, -0.48, 0);
      thoraxGroup.add(diaphragmMesh);

      aTrachea = new T.Object3D(); aTrachea.position.set(0.05, 0.45, 0.04); thoraxGroup.add(aTrachea);
      aLungs = new T.Object3D(); aLungs.position.set(-0.42, 0.08, 0.12); thoraxGroup.add(aLungs);
      aRibs = new T.Object3D(); aRibs.position.set(0.46, 0.02, 0.15); thoraxGroup.add(aRibs);
      aDiaphragm = new T.Object3D(); aDiaphragm.position.set(0, -0.52, 0.25); thoraxGroup.add(aDiaphragm);

      // =========================================================
      // VIEW 2: MAGNIFIED ALVEOLUS & BICONCAVE RBC GAS EXCHANGE
      // =========================================================
      alveolusGroup = new T.Group();
      root.add(alveolusGroup);

      var termBronch = new T.Mesh(new T.CylinderGeometry(0.11, 0.13, 0.45, 24, 1, true), M(0xf48fb1, {
        transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide
      }));
      termBronch.position.y = 0.52;
      alveolusGroup.add(termBronch);

      var alvSac = new T.Mesh(new T.SphereGeometry(0.42, 36, 28), M(0xffcdd2, {
        map: tex.lungTex, bumpMap: tex.lungTex, bumpScale: 0.006,
        transparent: true, opacity: 0.36, depthWrite: false, roughness: 0.25, side: T.DoubleSide
      }));
      alvSac.position.y = 0.02;
      alveolusGroup.add(alvSac);

      [[-0.36, 0.22, -0.18], [0.36, 0.20, -0.18], [0, 0.26, -0.34]].forEach(function (pos) {
        var subSac = new T.Mesh(new T.SphereGeometry(0.22, 24, 18), M(0xf8bbd0, {
          transparent: true, opacity: 0.25, depthWrite: false
        }));
        subSac.position.set(pos[0], pos[1], pos[2]);
        alveolusGroup.add(subSac);
      });

      var capCurve = new T.CatmullRomCurve3([
        new T.Vector3(-0.78, -0.18, 0.06),
        new T.Vector3(-0.46, -0.38, 0.14),
        new T.Vector3(0.0, -0.48, 0.16),
        new T.Vector3(0.46, -0.38, 0.14),
        new T.Vector3(0.78, -0.18, 0.06)
      ]);
      var capWall = new T.Mesh(new T.TubeGeometry(capCurve, 40, 0.095, 20, false), M(0xef5350, {
        transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide
      }));
      alveolusGroup.add(capWall);

      var rbcGeo = makeBiconcaveRBCGeo(T);
      for (var c = 0; c < 14; c++) {
        var rbcMesh = new T.Mesh(rbcGeo, M(0x4a148c, { roughness: 0.30 }));
        alveolusGroup.add(rbcMesh);
        rbcs.push({ mesh: rbcMesh, curve: capCurve });
      }

      aAlveolus = new T.Object3D(); aAlveolus.position.set(-0.34, 0.18, 0.24); alveolusGroup.add(aAlveolus);
      aCapillary = new T.Object3D(); aCapillary.position.set(0.48, -0.42, 0.18); alveolusGroup.add(aCapillary);

      // Shared gas particle pools
      for (var i = 0; i < 18; i++) {
        var o2 = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), new T.MeshBasicMaterial({ color: 0x00e5ff }));
        root.add(o2); pAirO2.push(o2);

        var co2 = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), new T.MeshBasicMaterial({ color: 0xff9100 }));
        root.add(co2); pAirCO2.push(co2);
      }
    },

    frame: function (t, v, c, K) {
      var T = window.THREE;
      var L = [];
      var isThorax = v.view === 'thorax360';
      thoraxGroup.visible = isThorax;
      alveolusGroup.visible = !isThorax;
      ribCageGroup.visible = v.showRibs === '1';

      ensureLegend();
      if (legendBox) {
        legendBox.innerHTML =
          '<div style="font-weight:800;margin-bottom:3px;color:#ffd957;font-size:11px;letter-spacing:.04em;text-transform:uppercase">Human Respiration Key</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#00e5ff;margin-right:6px"></span><b>Cyan-Blue = Oxygen (O₂):</b> Inhaled into lungs → blood</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff9100;margin-right:6px"></span><b>Orange = Carbon Dioxide (CO₂):</b> Blood → exhaled out</div>' +
          (!isThorax ? '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e53935;margin-right:6px"></span><b>Red Blood Cells:</b> Purple (CO₂) → Crimson (O₂)</div>' : '');
      }

      var freq = c.breathsMin === 0 ? 0 : (c.breathsMin / 16) * 1.4;
      var wave = c.breathsMin === 0 ? -0.3 : Math.sin(t * freq);
      var inhaleFrac = (wave + 1) * 0.5;
      var isInhaling = c.breathsMin === 0 ? false : Math.cos(t * freq) >= 0;

      if (isThorax) {
        var lScaleXZ = 0.88 + inhaleFrac * (0.14 + c.depth * 0.14);
        var lScaleY = 0.90 + inhaleFrac * (0.12 + c.depth * 0.12);
        lungRight.scale.set(lScaleXZ, lScaleY, lScaleXZ);
        lungLeft.scale.set(lScaleXZ, lScaleY, lScaleXZ);
        bronchioleTrees.forEach(function (bt) { bt.scale.set(lScaleXZ, lScaleY, lScaleXZ); });

        // Realistic heartbeat pulse in left cardiac notch
        var pulseFreq = 1.2 + c.flowMult * 0.9;
        var beat = 1 + 0.08 * Math.pow(Math.max(0, Math.sin(t * pulseFreq * Math.PI)), 4);
        heartMesh.scale.set(0.88 * beat, 1.25 * beat, 0.85 * beat);

        ribPairs.forEach(function (rp) {
          rp.rotation.x = -inhaleFrac * (0.12 + c.depth * 0.10);
          var rExpand = 1 + inhaleFrac * (0.06 + c.depth * 0.06);
          rp.scale.set(rExpand, 1, rExpand);
        });

        var domeHeight = 1.15 - inhaleFrac * (0.45 + c.depth * 0.25);
        diaphragmMesh.scale.set(1 + inhaleFrac * 0.08, Math.max(0.35, domeHeight), 1 + inhaleFrac * 0.08);
        diaphragmMesh.position.y = -0.42 - inhaleFrac * (0.08 + c.depth * 0.06);

        var pSpeed = 0.25 + c.flowMult * 0.28;
        pAirO2.forEach(function (m, i) {
          m.visible = c.breathsMin > 0;
          if (!m.visible) return;
          var u = (t * pSpeed + i / 18) % 1;
          if (u < 0.45) {
            var p1 = u / 0.45;
            m.position.set(Math.sin(i) * 0.015, 0.88 - p1 * 0.68, (1 - p1) * 0.14);
          } else {
            var p2 = (u - 0.45) / 0.55;
            var side = i % 2 === 0 ? -1 : 1;
            m.position.set(side * (0.02 + p2 * 0.30), 0.20 - p2 * 0.34, Math.sin(i * 2.1) * p2 * 0.16);
          }
        });

        pAirCO2.forEach(function (m, i) {
          m.visible = c.breathsMin > 0;
          if (!m.visible) return;
          var u = (t * pSpeed + (i + 9) / 18) % 1;
          if (u < 0.55) {
            var p1 = u / 0.55;
            var side = i % 2 === 0 ? 1 : -1;
            m.position.set(side * (0.32 - p1 * 0.30), -0.14 + p1 * 0.34, Math.cos(i * 2.1) * (1 - p1) * 0.16);
          } else {
            var p2 = (u - 0.55) / 0.45;
            m.position.set(Math.cos(i) * 0.015, 0.20 + p2 * 0.68, p2 * 0.14);
          }
        });

        L.push({ text: 'Trachea (Cartilage rings)', obj: aTrachea, side: 'R', info: 'C-shaped <b>cartilage rings</b> keep the windpipe open so air flows freely into both lungs.' });
        L.push({ text: isInhaling ? 'Lungs: Inflating (Inhale)' : 'Lungs: Deflating (Exhale)', obj: aLungs, side: 'L', info: 'Right lung has <b>3 lobes</b>; left lung has <b>2 lobes</b> with a cardiac notch cradling the heart.' });
        if (v.showRibs === '1') {
          L.push({ text: isInhaling ? 'Ribs: Moving UP & OUT' : 'Ribs: Moving DOWN & IN', obj: aRibs, side: 'R', info: 'Intercostal muscles lift the <b>ribcage</b> up and out during inhalation to expand chest volume.' });
        }
        L.push({ text: isInhaling ? 'Diaphragm: Flattens DOWN' : 'Diaphragm: Relaxes UP', obj: aDiaphragm, side: 'L', info: 'The muscular <b>diaphragm</b> contracts downward during inhalation and arches upward during exhalation.' });
      } else {
        var deoxCol = new T.Color(0x4a148c);
        var oxCol = new T.Color(0xd50000);
        var oxLevel = c.bloodO2 / 100;

        rbcs.forEach(function (item, idx) {
          var u = (t * (0.14 + c.flowMult * 0.12) + idx / 14) % 1;
          var pt = item.curve.getPointAt(u);
          var tan = item.curve.getTangentAt(u);
          item.mesh.position.copy(pt);
          item.mesh.lookAt(pt.x + tan.x, pt.y + tan.y, pt.z + tan.z);
          item.mesh.rotateZ(t * 1.5 + idx);
          var swapFrac = Math.max(0, Math.min(1, (u - 0.25) / 0.50)) * oxLevel;
          item.mesh.material.color.copy(deoxCol).lerp(oxCol, swapFrac);
        });

        var gSpeed = 0.25 + c.flowMult * 0.25;
        pAirO2.forEach(function (m, i) {
          m.visible = true;
          var u = (t * gSpeed + i / 18) % 1;
          m.position.set(Math.sin(i * 2.1) * 0.24, 0.22 - u * 0.68, Math.cos(i * 1.7) * 0.14 + u * 0.12);
          m.material.opacity = Math.sin(u * Math.PI);
        });

        pAirCO2.forEach(function (m, i) {
          m.visible = true;
          var u = (t * gSpeed + (i + 6) / 18) % 1;
          m.position.set(Math.cos(i * 2.3) * 0.22, -0.46 + u * 0.85, Math.sin(i * 1.9) * 0.12 + (1 - u) * 0.12);
        });

        L.push({ text: 'Alveolus air sac (Blue O₂ in)', obj: aAlveolus, side: 'L', info: '<b>Alveoli</b> are thin-walled air sacs where inhaled <b>oxygen (blue)</b> diffuses into blood.' });
        L.push({ text: 'Capillary RBCs (' + c.bloodO2 + '% O₂)', obj: aCapillary, side: 'R', info: '<b>Biconcave red blood cells</b> bind oxygen (turning crimson) and unload <b>CO₂ (orange)</b> to be exhaled.' });
      }

      return {
        title: (isThorax ? (isInhaling ? 'INHALING · ' : 'EXHALING · ') : 'Alveolus Gas Swap · ') + c.breathsMin + ' breaths/min',
        size: 2.25,
        labels: L
      };
    }
  });
})();
