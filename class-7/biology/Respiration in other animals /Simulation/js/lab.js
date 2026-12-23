/* Respiration in Other Animals (Zero-.glb High-Poly Procedural X-Ray Animals): sculpted Fish, Cockroach, Earthworm, and Frog with translucent skin and internal organs. */
(function () {
  'use strict';

  var ANIMAL = {
    fish: ['1. Fish (See-through Gills)', 'Feathery red gills + operculum', 'Dissolved O₂ in water'],
    cockroach: ['2. Cockroach (Spiracles & Tracheae)', 'Spiracles + tracheal tubes', 'Air straight to cells'],
    earthworm: ['3. Earthworm (Moist Skin & Vessels)', 'Moist skin + blood vessels', 'O₂ dissolved in mucus'],
    frog: ['4. Frog (Dual: Lungs + Moist Skin)', 'Honeycomb lungs + moist skin', 'Air on land · Water in pond']
  };

  var ENV = {
    ideal: ['Optimal Habitat (Fresh & Moist)', 1.0, 1.0],
    dry: ['Dry / Out of Water Stress', 0.20, 0.85],
    active: ['Active Movement (High O₂ Need)', 1.0, 1.50]
  };

  function calc(v) {
    var an = ANIMAL[v.animal];
    var env = ENV[v.env];
    var moisture = env[1];
    var activity = env[2];
    var eff = v.animal === 'cockroach'
      ? Math.min(100, Math.round((0.55 + ((v.temp - 10) / 30) * 0.45) * 100))
      : Math.min(100, Math.round(moisture * (0.45 + ((v.temp - 10) / 30) * 0.55) * 100));
    var rate = Math.round(Math.min(100, eff * 0.65 * activity));
    return {
      organName: an[1],
      mediumName: an[2],
      eff: eff,
      rate: rate,
      isStressed: v.env === 'dry' && v.animal !== 'cockroach',
      activity: activity
    };
  }

  var groups = {}, shellMats = { fish: [], cockroach: [], earthworm: [], frog: [] };
  var operculumL, operculumR, gillArches = [], frogLungs, frogThroat, spiracleRings = [];
  var pO2 = [], pCO2 = [], pWater = [], aOrgan1, aOrgan2, legendBox;

  // Procedural 512x512 organic skin textures (fish scales + frog mottled skin)
  function createSkinTextures(T) {
    var w = 512, h = 512;

    // 1. Overlapping Fish Scales Texture
    var fCv = document.createElement('canvas'); fCv.width = w; fCv.height = h;
    var fCtx = fCv.getContext('2d');
    var fGrad = fCtx.createLinearGradient(0, 0, 0, h);
    fGrad.addColorStop(0, '#00838f');
    fGrad.addColorStop(0.5, '#26c6da');
    fGrad.addColorStop(1, '#b2ebf2');
    fCtx.fillStyle = fGrad;
    fCtx.fillRect(0, 0, w, h);

    fCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    fCtx.lineWidth = 2;
    for (var row = 0; row < 20; row++) {
      for (var col = 0; col < 20; col++) {
        var sx = col * 28 + (row % 2) * 14;
        var sy = row * 26;
        fCtx.beginPath();
        fCtx.arc(sx, sy, 15, 0.15 * Math.PI, 0.85 * Math.PI);
        fCtx.stroke();
      }
    }
    var fishTex = new T.CanvasTexture(fCv);

    // 2. Mottled Amphibian Frog Skin Texture
    var frCv = document.createElement('canvas'); frCv.width = w; frCv.height = h;
    var frCtx = frCv.getContext('2d');
    frCtx.fillStyle = '#388e3c';
    frCtx.fillRect(0, 0, w, h);
    for (var i = 0; i < 160; i++) {
      frCtx.fillStyle = i % 2 === 0 ? 'rgba(27, 94, 32, 0.35)' : 'rgba(139, 195, 74, 0.25)';
      frCtx.beginPath();
      frCtx.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 18, 6 + Math.random() * 12, Math.random() * 3, 0, Math.PI * 2);
      frCtx.fill();
    }
    var frogTex = new T.CanvasTexture(frCv);

    return { fishTex: fishTex, frogTex: frogTex };
  }

  // Hydrodynamic Sculpted Fish Body Geometry (High-Poly Lathe + Lateral Compression)
  function makeSculptedFishGeo(T) {
    var pts = [];
    var steps = 40;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps; // 0 (tail peduncle) .. 1 (snout tip)
      var y = (t - 0.52) * 1.45;
      var r = Math.sin(Math.pow(t, 0.65) * Math.PI) * 0.34;
      if (t < 0.14) r = 0.065 + (t / 0.14) * 0.08; // narrow tail wrist
      pts.push(new T.Vector2(Math.max(0.002, r), y));
    }
    var geo = new T.LatheGeometry(pts, 44);
    geo.rotateZ(-Math.PI / 2); // Align head along +X, tail along -X
    geo.scale(1.0, 1.05, 0.46); // Realistic laterally compressed fish body
    geo.computeVertexNormals();
    return geo;
  }

  // Sculpted Fin Geometry
  function makeFinGeo(T, w, h) {
    var s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(w * 0.3, h * 0.85, w * 0.85, h, w, h * 0.75);
    s.bezierCurveTo(w * 0.9, h * 0.3, w * 0.5, h * 0.1, 0, 0);
    var g = new T.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.003, bevelThickness: 0.002 });
    return g;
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
    title: 'Respiration in other animals (See-Through 3D Models)',
    intro: 'Rotate 360° around high-detail translucent models of a <b>Fish</b>, <b>Cockroach</b>, <b>Earthworm</b>, and <b>Frog</b> to see their internal breathing organs working inside. Use the <b>Outer Body Transparency</b> slider to inspect the organs clearly.',
    tab2: 'Compare animal organs',
    ctlTitle: 'Animal & X-Ray Controls',
    controls: [
      { id: 'animal', label: 'Select Animal Model', options: Object.keys(ANIMAL).map(function (k) { return [k, ANIMAL[k][0]]; }), value: 'fish' },
      { id: 'env', label: 'Habitat Condition', options: Object.keys(ENV).map(function (k) { return [k, ENV[k][0]]; }), value: 'ideal' },
      { id: 'opacity', label: 'Outer Body Transparency', min: 15, max: 75, step: 5, value: 30, fmt: function (x) { return x + '% visible skin'; } },
      { id: 'temp', label: 'Temperature', min: 10, max: 38, step: 2, value: 26, fmt: function (x) { return x + ' °C'; } }
    ],
    calc: calc,
    readings: [
      ['Breathing organ', function (v, c) { return c.organName; }],
      ['Oxygen source', function (v, c) { return c.mediumName; }],
      ['Gas exchange rate', function (v, c) { return c.rate + '%'; }],
      ['Status', function (v, c) { return c.isStressed ? 'Stressed (Dry)' : 'Healthy & active'; }]
    ],
    state: function (v, c) {
      return c.isStressed
        ? 'Without moisture/water, respiratory surfaces dry out and oxygen absorption drops sharply.'
        : 'See-through view reveals how oxygen (blue) enters the internal respiratory organ and carbon dioxide (orange) exits.';
    },
    equation: function (v, c) {
      return 'Oxygen (Blue Dots) ──(' + c.organName + ')──▶ Body Cells ──▶ Carbon Dioxide (Orange Dots) Out';
    },
    insight: function (v, c) {
      return '<strong>X-Ray Tip:</strong> Lower <em>Outer Body Transparency</em> to 20% to look right inside the animal and see how <strong>gills</strong>, <strong>tracheae</strong>, <strong>blood vessels</strong>, or <strong>lungs</strong> exchange gases.';
    },
    presets: {
      fish: ['Fish: See-Through Gills', { animal: 'fish', env: 'ideal', opacity: 30, temp: 24 }],
      cockroach: ['Cockroach: Spiracles & Tracheae', { animal: 'cockroach', env: 'active', opacity: 28, temp: 28 }],
      earthworm: ['Earthworm: Sub-Skin Vessels', { animal: 'earthworm', env: 'ideal', opacity: 32, temp: 22 }],
      frog: ['Frog: Internal Lungs + Skin', { animal: 'frog', env: 'ideal', opacity: 30, temp: 25 }]
    },
    task: 'Inspect all 4 animals with translucent skin and compare Optimal Habitat vs Dry Stress.',
    columns: [
      ['Animal', function (v) { return v.animal; }],
      ['Internal Organ', function (v, c) { return c.organName; }],
      ['Habitat', function (v) { return v.env; }],
      ['Rate', function (v, c) { return c.rate + '%'; }]
    ],
    chart: ['Gas exchange rate (%)', function (v, c) { return c.rate; }, 100],
    prompt: 'Looking inside each see-through animal, how does the <strong>cockroach’s</strong> internal breathing system differ from that of a <strong>fish</strong> or <strong>frog</strong>?',
    aria: 'See-through 3D sculpted models of fish, cockroach, earthworm, and frog showing internal respiratory organs',

    scene: function (T, root, K) {
      var M = K.M;
      ensureLegend();
      var tex = createSkinTextures(T);

      ['fish', 'cockroach', 'earthworm', 'frog'].forEach(function (k) {
        groups[k] = new T.Group();
        root.add(groups[k]);
      });

      // =========================================================
      // 1. SCULPTED SEE-THROUGH FISH + INTERNAL CRIMSON GILLS
      // =========================================================
      var fishBodyMat = new T.MeshPhysicalMaterial({
        map: tex.fishTex, bumpMap: tex.fishTex, bumpScale: 0.006,
        roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.30, depthWrite: false, side: T.DoubleSide
      });
      shellMats.fish.push(fishBodyMat);
      var fishMesh = new T.Mesh(makeSculptedFishGeo(T), fishBodyMat);
      groups.fish.add(fishMesh);

      // Forked Caudal Tail Fin, Dorsal Fin & Pectoral Fins
      var finMat = M(0x26c6da, { transparent: true, opacity: 0.45, roughness: 0.3, side: T.DoubleSide });
      shellMats.fish.push(finMat);

      var upperTail = new T.Mesh(makeFinGeo(T, 0.34, 0.28), finMat);
      upperTail.position.set(-0.68, 0.02, 0);
      upperTail.rotation.y = Math.PI;
      groups.fish.add(upperTail);

      var lowerTail = new T.Mesh(makeFinGeo(T, 0.32, 0.26), finMat);
      lowerTail.position.set(-0.68, -0.02, 0);
      lowerTail.rotation.set(Math.PI, Math.PI, 0);
      groups.fish.add(lowerTail);

      var dorsalFin = new T.Mesh(makeFinGeo(T, 0.38, 0.24), finMat);
      dorsalFin.position.set(-0.22, 0.29, 0);
      groups.fish.add(dorsalFin);

      [-1, 1].forEach(function (side) {
        var pecFin = new T.Mesh(makeFinGeo(T, 0.24, 0.14), finMat);
        pecFin.position.set(0.16, -0.14, side * 0.13);
        pecFin.rotation.set(side * 0.5, Math.PI + side * 0.35, -0.3);
        groups.fish.add(pecFin);

        // Eyes
        var eye = new T.Mesh(new T.SphereGeometry(0.042, 16, 14), new T.MeshBasicMaterial({ color: 0xffffff }));
        eye.position.set(0.48, 0.08, side * 0.10);
        var pupil = new T.Mesh(new T.SphereGeometry(0.024, 12, 10), new T.MeshBasicMaterial({ color: 0x071322 }));
        pupil.position.set(0.01, 0, side * 0.026);
        eye.add(pupil);
        groups.fish.add(eye);
      });

      // Internal 4 Curved Gill Arches with 36 Feathery Crimson Filaments
      var gillGroup = new T.Group();
      groups.fish.add(gillGroup);
      for (var g = 0; g < 4; g++) {
        var gCurve = new T.CatmullRomCurve3([
          new T.Vector3(0.32 - g * 0.032, 0.18, 0),
          new T.Vector3(0.27 - g * 0.032, 0.0, 0),
          new T.Vector3(0.32 - g * 0.032, -0.18, 0)
        ]);
        gillGroup.add(new T.Mesh(new T.TubeGeometry(gCurve, 18, 0.014, 10, false), M(0xf5f0e6)));

        for (var fl = 0; fl < 9; fl++) {
          var uFl = 0.1 + (fl / 9) * 0.8;
          var ptFl = gCurve.getPointAt(uFl);
          var fil = new T.Mesh(new T.CylinderGeometry(0.003, 0.008, 0.13, 6), M(0xff1744, { roughness: 0.3 }));
          fil.rotation.z = Math.PI / 2;
          fil.position.set(ptFl.x - 0.06, ptFl.y, 0);
          gillGroup.add(fil);
        }
      }
      gillArches.push(gillGroup);

      // Hinged Operculum Gill Covers
      var opGeo = new T.SphereGeometry(0.22, 24, 18, 0, Math.PI * 0.65);
      operculumL = new T.Mesh(opGeo, finMat);
      operculumL.position.set(0.32, -0.02, 0.12);
      operculumL.rotation.y = Math.PI * 0.45;
      groups.fish.add(operculumL);

      operculumR = new T.Mesh(opGeo, finMat);
      operculumR.position.set(0.32, -0.02, -0.12);
      operculumR.rotation.y = -Math.PI * 0.45;
      groups.fish.add(operculumR);

      // =========================================================
      // 2. SCULPTED SEE-THROUGH COCKROACH + SPIRACLES & TRACHEAE
      // =========================================================
      var chitinMat = new T.MeshPhysicalMaterial({
        color: 0x795548, roughness: 0.25, metalness: 0.08,
        transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide
      });
      shellMats.cockroach.push(chitinMat);

      // Pronotum shield + Thorax + 6 Overlapping Abdomen Tergites
      var pronotum = new T.Mesh(new T.SphereGeometry(0.22, 24, 18), chitinMat);
      pronotum.scale.set(1.1, 0.45, 1.15);
      pronotum.position.set(0.46, 0.02, 0);
      groups.cockroach.add(pronotum);

      for (var ab = 0; ab < 6; ab++) {
        var ax = 0.22 - ab * 0.15;
        var aw = 0.26 * Math.sin(0.35 + (ab / 6) * 2.3);
        var tergite = new T.Mesh(new T.SphereGeometry(Math.max(0.10, aw), 24, 16), chitinMat);
        tergite.scale.set(0.85, 0.48, 1.25);
        tergite.position.set(ax, 0, 0);
        groups.cockroach.add(tergite);

        // Glowing Golden Spiracle Valves along both sides of abdomen
        if (ab < 5) {
          [-1, 1].forEach(function (side) {
            var sp = new T.Mesh(new T.TorusGeometry(0.020, 0.006, 8, 16), new T.MeshBasicMaterial({ color: 0xffd54f }));
            sp.position.set(ax, -0.01, side * (aw * 1.22));
            groups.cockroach.add(sp);
            spiracleRings.push(sp);

            // Internal Silvery Tracheal Tube branching from spiracle into body
            var tCurve = new T.CatmullRomCurve3([
              new T.Vector3(ax, -0.01, side * (aw * 1.20)),
              new T.Vector3(ax + 0.02, 0.01, side * (aw * 0.6)),
              new T.Vector3(ax - 0.03, 0.03, side * 0.05)
            ]);
            groups.cockroach.add(new T.Mesh(new T.TubeGeometry(tCurve, 10, 0.0075, 8, false), new T.MeshBasicMaterial({ color: 0xe0f7fa })));
          });
        }
      }

      // Main longitudinal tracheal trunks inside cockroach
      [-1, 1].forEach(function (side) {
        var trunk = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 0.88, 12), new T.MeshBasicMaterial({ color: 0x80deea }));
        trunk.rotation.z = Math.PI / 2;
        trunk.position.set(-0.12, 0.01, side * 0.10);
        groups.cockroach.add(trunk);
      });

      // Head, sweeping antennae & 6 jointed legs
      var roachHead = new T.Mesh(new T.SphereGeometry(0.11, 18, 14), chitinMat);
      roachHead.position.set(0.66, -0.02, 0);
      groups.cockroach.add(roachHead);

      [-1, 1].forEach(function (side) {
        var antC = new T.CatmullRomCurve3([
          new T.Vector3(0.74, 0.02, side * 0.04),
          new T.Vector3(0.96, 0.16, side * 0.22),
          new T.Vector3(1.18, 0.24, side * 0.36)
        ]);
        groups.cockroach.add(new T.Mesh(new T.TubeGeometry(antC, 12, 0.005, 6, false), M(0x4e342e)));

        [0.36, 0.18, -0.02].forEach(function (lx, idx) {
          var legC = new T.CatmullRomCurve3([
            new T.Vector3(lx, -0.05, side * 0.14),
            new T.Vector3(lx - 0.06, -0.16, side * 0.34),
            new T.Vector3(lx - 0.18 - idx * 0.06, -0.32, side * 0.44)
          ]);
          groups.cockroach.add(new T.Mesh(new T.TubeGeometry(legC, 10, 0.009, 6, false), M(0x5d4037)));
        });
      });

      // =========================================================
      // 3. SCULPTED SEE-THROUGH EARTHWORM + INTERNAL BLOOD VESSELS
      // =========================================================
      var wormCurve = new T.CatmullRomCurve3([
        new T.Vector3(-0.78, -0.14, 0.12),
        new T.Vector3(-0.38, 0.08, -0.08),
        new T.Vector3(0.0, -0.06, 0.08),
        new T.Vector3(0.38, 0.10, -0.06),
        new T.Vector3(0.78, -0.08, 0.10)
      ]);
      var wormMat = new T.MeshPhysicalMaterial({
        color: 0xd87a6b, roughness: 0.14, metalness: 0.02,
        transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide
      });
      shellMats.earthworm.push(wormMat);
      groups.earthworm.add(new T.Mesh(new T.TubeGeometry(wormCurve, 56, 0.135, 24, false), wormMat));

      // Raised Annuli Segment Rings & Clitellum Saddle
      for (var ws = 0; ws < 34; ws++) {
        var uW = 0.03 + (ws / 34) * 0.94;
        var ptW = wormCurve.getPointAt(uW);
        var tanW = wormCurve.getTangentAt(uW);
        var isClit = ws >= 9 && ws <= 13;
        var segRing = new T.Mesh(
          new T.TorusGeometry(isClit ? 0.144 : 0.136, isClit ? 0.011 : 0.005, 8, 24),
          M(isClit ? 0xf48fb1 : 0xa1483b, { transparent: true, opacity: 0.55 })
        );
        segRing.position.copy(ptW);
        segRing.lookAt(ptW.clone().add(tanW));
        groups.earthworm.add(segRing);
      }

      // Pulsing Dorsal & Ventral Blood Vessels + 5 Pairs of Aortic Arches ("Hearts") inside worm
      var dorsalV = new T.Mesh(new T.TubeGeometry(wormCurve, 48, 0.022, 12, false), new T.MeshBasicMaterial({ color: 0xff1744 }));
      dorsalV.position.y = 0.045;
      groups.earthworm.add(dorsalV);

      var ventralV = new T.Mesh(new T.TubeGeometry(wormCurve, 48, 0.018, 12, false), new T.MeshBasicMaterial({ color: 0xd50000 }));
      ventralV.position.y = -0.045;
      groups.earthworm.add(ventralV);

      for (var aa = 0; aa < 5; aa++) {
        var uA = 0.24 + aa * 0.04;
        var ptA = wormCurve.getPointAt(uA);
        var tanA = wormCurve.getTangentAt(uA);
        var archLoop = new T.Mesh(new T.TorusGeometry(0.055, 0.011, 8, 20), new T.MeshBasicMaterial({ color: 0xff5252 }));
        archLoop.position.copy(ptA);
        archLoop.lookAt(ptA.clone().add(tanA));
        groups.earthworm.add(archLoop);
      }

      // =========================================================
      // 4. SCULPTED SEE-THROUGH FROG + INTERNAL HONEYCOMB LUNGS
      // =========================================================
      var frogSkinMat = new T.MeshPhysicalMaterial({
        map: tex.frogTex, roughness: 0.18, metalness: 0.02,
        transparent: true, opacity: 0.30, depthWrite: false, side: T.DoubleSide
      });
      shellMats.frog.push(frogSkinMat);

      var frogTorso = new T.Mesh(new T.SphereGeometry(0.42, 36, 26), frogSkinMat);
      frogTorso.scale.set(1.38, 0.74, 1.05);
      groups.frog.add(frogTorso);

      // Tapered Frog Snout & Head
      var frogHead = new T.Mesh(new T.SphereGeometry(0.28, 28, 20), frogSkinMat);
      frogHead.scale.set(1.25, 0.68, 0.96);
      frogHead.position.set(0.44, 0.05, 0);
      groups.frog.add(frogHead);

      // Pulsing Throat Buccal Floor
      frogThroat = new T.Mesh(new T.SphereGeometry(0.20, 20, 14), M(0xc5e1a5, { transparent: true, opacity: 0.55 }));
      frogThroat.scale.set(1.15, 0.6, 0.92);
      frogThroat.position.set(0.42, -0.10, 0);
      groups.frog.add(frogThroat);

      // Bulging Golden Frog Eyes + Folded Hind Legs
      [-1, 1].forEach(function (side) {
        var fEye = new T.Mesh(new T.SphereGeometry(0.068, 18, 14), M(0xffd54f));
        fEye.position.set(0.46, 0.22, side * 0.15);
        var fPupil = new T.Mesh(new T.SphereGeometry(0.036, 12, 10), new T.MeshBasicMaterial({ color: 0x071322 }));
        fPupil.position.set(0.045, 0.02, side * 0.02);
        fEye.add(fPupil);
        groups.frog.add(fEye);

        // Muscular folded hind leg
        var thighC = new T.CatmullRomCurve3([
          new T.Vector3(-0.34, -0.10, side * 0.26),
          new T.Vector3(-0.56, -0.06, side * 0.44),
          new T.Vector3(-0.32, -0.24, side * 0.48),
          new T.Vector3(-0.52, -0.28, side * 0.56)
        ]);
        groups.frog.add(new T.Mesh(new T.TubeGeometry(thighC, 18, 0.048, 12, false), frogSkinMat));
      });

      // Internal Pair of Pink Honeycomb Lungs inside Frog Torso
      frogLungs = new T.Group();
      groups.frog.add(frogLungs);
      [-1, 1].forEach(function (side) {
        var lung = new T.Mesh(new T.SphereGeometry(0.17, 24, 18), M(0xff5252, { roughness: 0.32 }));
        lung.scale.set(1.45, 0.78, 0.78);
        lung.position.set(-0.04, 0.04, side * 0.16);
        frogLungs.add(lung);
      });

      aOrgan1 = new T.Object3D(); root.add(aOrgan1);
      aOrgan2 = new T.Object3D(); root.add(aOrgan2);

      for (var i = 0; i < 16; i++) {
        var o2 = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), new T.MeshBasicMaterial({ color: 0x00e5ff }));
        root.add(o2); pO2.push(o2);
        var co2 = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), new T.MeshBasicMaterial({ color: 0xff9100 }));
        root.add(co2); pCO2.push(co2);
        var wat = new T.Mesh(new T.SphereGeometry(0.013, 8, 8), M(0xb3e5fc, { transparent: true, opacity: 0.65, depthWrite: false }));
        root.add(wat); pWater.push(wat);
      }
    },

    frame: function (t, v, c) {
      var L = [];
      var an = v.animal;
      var op = v.opacity / 100;

      ['fish', 'cockroach', 'earthworm', 'frog'].forEach(function (k) {
        groups[k].visible = k === an;
        shellMats[k].forEach(function (mat) { mat.opacity = op; });
      });

      ensureLegend();
      if (legendBox) {
        legendBox.innerHTML =
          '<div style="font-weight:800;margin-bottom:3px;color:#ffd957;font-size:11px;letter-spacing:.04em;text-transform:uppercase">See-Through Organ Key</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#00e5ff;margin-right:6px"></span><b>Cyan-Blue = Oxygen (O₂)</b> entering internal organ</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff9100;margin-right:6px"></span><b>Orange = Carbon Dioxide (CO₂)</b> exiting out</div>';
      }

      var speed = 0.22 + (c.rate / 100) * 0.42;
      var wave = Math.sin(t * 2.4 * c.activity);

      if (an === 'fish') {
        var flap = (wave + 1) * 0.5 * 0.26;
        operculumL.rotation.y = Math.PI * 0.45 - flap;
        operculumR.rotation.y = -Math.PI * 0.45 + flap;
        groups.fish.rotation.y = Math.sin(t * 1.8) * 0.08;

        pWater.forEach(function (m, i) {
          m.visible = v.env !== 'dry';
          if (!m.visible) return;
          var u = (t * speed * 1.2 + i / 16) % 1;
          var side = i % 2 === 0 ? 1 : -1;
          m.position.set(0.75 - u * 0.55, Math.sin(i * 1.7) * 0.08, side * (0.04 + u * 0.24));
        });

        pO2.forEach(function (m, i) {
          m.visible = c.rate > 10;
          if (!m.visible) return;
          var u = (t * speed + i / 16) % 1;
          m.position.set(0.68 - u * 0.42, Math.cos(i * 1.9) * 0.08, (i % 2 - 0.5) * 0.12);
        });

        pCO2.forEach(function (m, i) {
          m.visible = c.rate > 10;
          if (!m.visible) return;
          var u = (t * speed + i / 16) % 1;
          var side = i % 2 === 0 ? 1 : -1;
          m.position.set(0.24 - u * 0.35, Math.sin(i * 2.1) * 0.10, side * (0.12 + u * 0.34));
        });

        aOrgan1.position.set(0.26, 0.18, 0.10);
        aOrgan2.position.set(0.58, -0.14, 0.10);
        L.push({ text: 'Internal red gills + Operculum', obj: aOrgan1, side: 'L', info: 'Translucent skin reveals <b>4 feathery red gill arches</b> extracting dissolved O₂ from water.' });
        L.push({ text: 'Mouth gulps water in', obj: aOrgan2, side: 'R', info: 'Water enters through the mouth and flows past the gills under the hinged <b>operculum</b>.' });
      } else {
        pWater.forEach(function (m) { m.visible = false; });
      }

      if (an === 'cockroach') {
        spiracleRings.forEach(function (sr, idx) { sr.scale.setScalar(1 + 0.18 * Math.sin(t * 4 + idx)); });

        pO2.forEach(function (m, i) {
          var u = (t * speed + i / 16) % 1;
          var segX = 0.22 - (i % 5) * 0.15;
          var side = i % 2 === 0 ? 1 : -1;
          m.visible = true;
          m.position.set(segX, 0.01, side * (0.46 - u * 0.36));
        });

        pCO2.forEach(function (m, i) {
          var u = (t * speed + i / 16) % 1;
          var segX = 0.22 - ((i + 2) % 5) * 0.15;
          var side = i % 2 === 0 ? -1 : 1;
          m.visible = true;
          m.position.set(segX, -0.01, side * (0.12 + u * 0.36));
        });

        aOrgan1.position.set(-0.08, 0.16, 0.10);
        aOrgan2.position.set(-0.23, -0.02, 0.26);
        L.push({ text: 'Internal tracheal tubes', obj: aOrgan1, side: 'R', info: '<b>Tracheal tubes</b> carry oxygen directly from the air to muscle cells without using blood.' });
        L.push({ text: 'Lateral spiracle pores', obj: aOrgan2, side: 'L', info: '<b>Spiracles</b> are small breathing openings along the sides of the abdomen.' });
      }

      if (an === 'earthworm') {
        pO2.forEach(function (m, i) {
          m.visible = c.rate > 10;
          if (!m.visible) return;
          var u = (t * speed + i / 16) % 1;
          var xPos = -0.60 + (i / 16) * 1.20;
          var ang = i * 2.1;
          var rad = 0.36 - u * 0.26;
          m.position.set(xPos, Math.sin(ang) * rad, Math.cos(ang) * rad);
        });

        pCO2.forEach(function (m, i) {
          m.visible = c.rate > 10;
          if (!m.visible) return;
          var u = (t * speed + i / 16) % 1;
          var xPos = -0.55 + ((i + 5) % 16) / 16 * 1.15;
          var ang = i * 2.5;
          var rad = 0.12 + u * 0.26;
          m.position.set(xPos, Math.sin(ang) * rad, Math.cos(ang) * rad);
        });

        aOrgan1.position.set(0.0, 0.14, 0.12);
        aOrgan2.position.set(-0.32, 0.08, -0.05);
        L.push({ text: 'Moist cutaneous skin', obj: aOrgan1, side: 'R', info: 'Gases dissolve in the <b>thin mucus film</b> on the earthworm’s skin and diffuse inward.' });
        L.push({ text: 'Dorsal & ventral blood vessels', obj: aOrgan2, side: 'L', info: 'Internal <b>red blood vessels</b> and 5 pairs of aortic arches carry absorbed oxygen throughout the body.' });
      }

      if (an === 'frog') {
        var pump = (wave + 1) * 0.5;
        frogThroat.scale.set(1.15, 0.52 + pump * 0.45, 0.92);
        frogLungs.scale.setScalar(0.88 + pump * 0.24);

        pO2.forEach(function (m, i) {
          var u = (t * speed + i / 16) % 1;
          m.visible = true;
          if (i < 8) {
            m.position.set(0.62 - u * 0.66, 0.12 - u * 0.08, (i % 2 - 0.5) * 0.26);
          } else {
            var ang = i * 2.1;
            m.position.set(-0.15 + Math.cos(i) * 0.25, 0.42 - u * 0.26, Math.sin(ang) * (0.45 - u * 0.22));
          }
        });

        pCO2.forEach(function (m, i) {
          var u = (t * speed + i / 16) % 1;
          m.visible = true;
          if (i < 8) {
            m.position.set(-0.04 + u * 0.66, 0.04 + u * 0.08, (i % 2 - 0.5) * 0.26);
          } else {
            var ang = i * 2.4;
            m.position.set(-0.15 + Math.sin(i) * 0.25, 0.18 + u * 0.28, Math.cos(ang) * (0.24 + u * 0.24));
          }
        });

        aOrgan1.position.set(-0.04, 0.18, 0.18);
        aOrgan2.position.set(-0.32, 0.28, -0.14);
        L.push({ text: 'Internal lungs (used on land)', obj: aOrgan1, side: 'R', info: 'On land, a frog pumps air through its nostrils into its pair of <b>pink lungs</b>.' });
        L.push({ text: 'Moist skin (used in water)', obj: aOrgan2, side: 'L', info: 'When swimming underwater, a frog breathes directly through its <b>moist, blood-vessel-rich skin</b>.' });
      }

      return {
        title: ANIMAL[an][0].split(' (')[0] + ' · ' + c.organName.split(' (')[0] + ' · Rate: ' + c.rate + '%',
        size: 2.25,
        labels: L
      };
    }
  });
})();
