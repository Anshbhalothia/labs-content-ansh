/* 10.2 Photosynthesis: how green leaves use sunlight, chlorophyll, water and carbon dioxide to synthesize glucose (stored as starch) and release oxygen. */
(function () {
  'use strict';

  var LEAF_TYPE = {
    green: ['Healthy green leaf (100% chlorophyll)', 1.0],
    variegated: ['Variegated leaf (50% chlorophyll)', 0.5],
    bleached: ['Non-green / boiled leaf (0% chlorophyll)', 0.0]
  };

  function calc(v) {
    var chl = LEAF_TYPE[v.leaf][1];
    var light = v.light / 100;
    var co2 = v.co2 / 100;
    var water = v.water / 100;

    // Limiting factor: all 4 inputs (sunlight, chlorophyll, CO2, water) are required
    var rate = Math.round(Math.min(chl, light, co2, water) * 100);
    var o2Rate = +(rate * 0.42).toFixed(1); // bubbles per minute
    var glucose = +(rate * 0.18).toFixed(1); // mg/hr illustrative
    var starch = Math.round(rate * 0.95); // iodine test intensity %

    return {
      leafName: LEAF_TYPE[v.leaf][0],
      chl: chl,
      rate: rate,
      o2Rate: o2Rate,
      glucose: glucose,
      starch: starch
    };
  }

  var leafBlade, starchPatch, chloroplastGroup, granaStacks = [], guardL, guardR, stomaGap;
  var sunGroup, sunMesh, sunHalo, sunRays = [], sunBeams = [];
  var co2Dots = [], h2oDots = [], o2Bubbles = [], glucoseDots = [];
  var leafAnchor, chloroAnchor, stomaAnchor, veinAnchor, sunAnchor;

  function makeLeafCutawayGeo(T) {
    var s = new T.Shape();
    s.moveTo(-0.55, 0);
    s.bezierCurveTo(-0.35, 0.24, 0.15, 0.28, 0.58, 0);
    s.bezierCurveTo(0.15, -0.28, -0.35, -0.24, -0.55, 0);
    var g = new T.ExtrudeGeometry(s, {
      depth: 0.022,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.008
    });
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var arch = -Math.pow(x / 0.58, 2) * 0.09 + Math.abs(y) * 0.16;
      pos.setZ(i, z + arch);
    }
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2.35);
    return g;
  }

  function makeChloroplastShellGeo(T) {
    var pts = [];
    for (var i = 0; i <= 24; i++) {
      var a = (i / 24) * Math.PI;
      pts.push(new T.Vector2(Math.sin(a) * 0.22, -Math.cos(a) * 0.36));
    }
    var g = new T.LatheGeometry(pts, 36);
    g.rotateZ(Math.PI / 2);
    g.scale(1, 0.68, 0.85);
    return g;
  }

  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Plants',
    title: 'Photosynthesis: Food-making in leaves',
    intro: 'Green leaves are the food factories of plants. Inside tiny green structures called <b>chloroplasts</b>, <b>chlorophyll</b> traps <b>sunlight</b> to combine <b>carbon dioxide</b> and <b>water</b> into <b>glucose</b> (stored as <b>starch</b>) and <b>oxygen</b>. Adjust each factor to find what limits photosynthesis.',
    tab2: 'Test limiting factors',
    ctlTitle: 'Photosynthesis inputs',
    controls: [
      { id: 'leaf', label: 'Leaf chlorophyll', options: Object.keys(LEAF_TYPE).map(function (k) { return [k, LEAF_TYPE[k][0]]; }), value: 'green' },
      { id: 'light', label: 'Sunlight intensity', min: 0, max: 100, step: 5, value: 85, fmt: function (x) { return x === 0 ? '0% (dark)' : x + '%'; } },
      { id: 'co2', label: 'Carbon dioxide (CO₂)', min: 0, max: 100, step: 5, value: 80, fmt: function (x) { return x === 0 ? '0% (KOH absorbed)' : x + '%'; } },
      { id: 'water', label: 'Water via xylem', min: 0, max: 100, step: 5, value: 85, fmt: function (x) { return x + '%'; } }
    ],
    calc: calc,
    readings: [
      ['Photosynthesis rate', function (v, c) { return c.rate + '%'; }],
      ['Oxygen bubbles', function (v, c) { return c.o2Rate + ' / min'; }],
      ['Glucose made', function (v, c) { return c.glucose + ' mg/h'; }],
      ['Starch (iodine test)', function (v, c) { return c.starch > 20 ? 'Blue-black (' + c.starch + '%)' : 'Brown (no starch)'; }]
    ],
    state: function (v, c) {
      if (v.leaf === 'bleached') return 'Without chlorophyll, light energy cannot be trapped — photosynthesis stops.';
      if (v.light === 0) return 'In darkness, light energy is missing — no glucose or oxygen is produced.';
      if (v.co2 === 0) return 'Without carbon dioxide (like in the KOH bottle test), starch cannot form.';
      if (v.water === 0) return 'Without water from the roots, stomata close and photosynthesis halts.';
      if (c.rate < 45) return 'Photosynthesis is slowed down by whichever input is lowest (the limiting factor).';
      return 'Chloroplasts actively convert CO₂ and water into glucose and release oxygen bubbles.';
    },
    equation: function (v, c) {
      return 'Carbon Dioxide + Water ──(Sunlight + Chlorophyll)──▶ Glucose + Oxygen · Rate ≈ ' + c.rate + '%';
    },
    insight: function (v, c) {
      return v.leaf === 'variegated'
        ? 'In a <strong>variegated leaf</strong>, only the green parts containing <strong>chlorophyll</strong> turn blue-black with iodine because white patches cannot perform photosynthesis.'
        : v.co2 === 0
        ? 'Potassium hydroxide (<strong>KOH</strong>) absorbs CO₂. Even in bright sunlight, a leaf deprived of CO₂ fails the starch test.'
        : v.light === 0
        ? 'Covering a leaf from <strong>sunlight</strong> stops food production; existing starch is used up, so iodine stays yellowish-brown.'
        : '<strong>Xylem</strong> brings water into the leaf veins, <strong>stomata</strong> let CO₂ in and O₂ out, and <strong>phloem</strong> carries prepared glucose to the rest of the plant.';
    },
    presets: {
      optimal: ['Bright sun + green leaf (Ideal)', { leaf: 'green', light: 95, co2: 90, water: 90 }],
      dark: ['Covered leaf (No sunlight)', { leaf: 'green', light: 0, co2: 85, water: 85 }],
      noCo2: ['Bell jar with KOH (No CO₂)', { leaf: 'green', light: 90, co2: 0, water: 85 }],
      variegated: ['Variegated leaf (50% chlorophyll)', { leaf: 'variegated', light: 90, co2: 85, water: 85 }]
    },
    task: 'Run all 4 classic NCERT presets and record each trial to verify why sunlight, chlorophyll, and CO₂ are all essential.',
    columns: [
      ['Leaf', function (v) { return v.leaf === 'green' ? 'Green' : v.leaf === 'variegated' ? 'Variegated' : 'No chl.'; }],
      ['Light', function (v) { return v.light + '%'; }],
      ['CO₂', function (v) { return v.co2 + '%'; }],
      ['Water', function (v) { return v.water + '%'; }],
      ['Rate', function (v, c) { return c.rate + '%'; }],
      ['Iodine test', function (v, c) { return c.starch > 20 ? 'Blue-black' : 'No starch'; }]
    ],
    chart: ['Photosynthesis rate (%)', function (v, c) { return c.rate; }, 100],
    prompt: 'Why did the leaf turn <strong>yellowish-brown</strong> instead of <strong>blue-black</strong> in both the dark preset and the KOH (no CO₂) preset? What gas escapes as bubbles during photosynthesis?',
    aria: '3D leaf cutaway showing chloroplast grana, xylem water entry, stomata gas exchange, starch patch and sunlight',

    scene: function (T, root, K) {
      var M = K.M;

      // Subtle laboratory stage disc
      var stage = new T.Mesh(new T.CylinderGeometry(1.18, 1.24, 0.04, 64), M(0x1f3650, { roughness: 0.75 }));
      stage.position.y = -0.95;
      root.add(stage);

      // Main 3D Leaf Blade
      var leafGroup = new T.Group();
      leafGroup.position.set(-0.08, -0.18, 0.05);
      root.add(leafGroup);

      leafBlade = new T.Mesh(makeLeafCutawayGeo(T), M(0x2e7d32, { roughness: 0.42, side: T.DoubleSide }));
      leafGroup.add(leafBlade);

      // Petiole (leaf stalk) & central midrib + lateral veins
      var petCurve = new T.CatmullRomCurve3([
        new T.Vector3(-0.78, -0.14, 0.02),
        new T.Vector3(-0.64, -0.05, 0.01),
        new T.Vector3(-0.52, 0.0, 0.0)
      ]);
      var petiole = new T.Mesh(new T.TubeGeometry(petCurve, 16, 0.024, 12, false), M(0x66bb6a, { roughness: 0.5 }));
      leafGroup.add(petiole);

      var midCurve = new T.CatmullRomCurve3([
        new T.Vector3(-0.52, 0.0, 0.0),
        new T.Vector3(-0.15, 0.035, 0.0),
        new T.Vector3(0.22, 0.025, 0.0),
        new T.Vector3(0.56, -0.04, 0.0)
      ]);
      var midrib = new T.Mesh(new T.TubeGeometry(midCurve, 24, 0.014, 10, false), M(0x81c784, { roughness: 0.45 }));
      leafGroup.add(midrib);

      // Lateral veins branching across blade
      [
        [[-0.32, 0.02, 0], [-0.15, 0.04, 0.14]],
        [[-0.32, 0.02, 0], [-0.15, 0.04, -0.14]],
        [[-0.05, 0.035, 0], [0.14, 0.03, 0.16]],
        [[-0.05, 0.035, 0], [0.14, 0.03, -0.16]],
        [[0.22, 0.025, 0], [0.38, 0.0, 0.11]],
        [[0.22, 0.025, 0], [0.38, 0.0, -0.11]]
      ].forEach(function (vp) {
        var vc = new T.CatmullRomCurve3(vp.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
        leafGroup.add(new T.Mesh(new T.TubeGeometry(vc, 10, 0.0055, 8, false), M(0xa5d6a7, { roughness: 0.5 })));
      });

      // Starch indicator zone on right half of leaf (turns deep blue-black as starch builds)
      var starchGeo = new T.CircleGeometry(0.16, 32);
      starchGeo.rotateX(-Math.PI / 2.35);
      starchPatch = new T.Mesh(starchGeo, M(0x1a237e, { transparent: true, opacity: 0.0, roughness: 0.6 }));
      starchPatch.position.set(0.24, 0.036, 0.02);
      starchPatch.scale.set(1.25, 1, 0.72);
      leafGroup.add(starchPatch);

      leafAnchor = new T.Object3D();
      leafAnchor.position.set(0.18, -0.12, 0.08);
      root.add(leafAnchor);

      veinAnchor = new T.Object3D();
      veinAnchor.position.set(-0.62, -0.22, 0.06);
      root.add(veinAnchor);

      // Magnified Stoma Pore beneath the leaf
      var stomaGroup = new T.Group();
      stomaGroup.position.set(-0.08, -0.58, 0.12);
      root.add(stomaGroup);

      var stomaRing = new T.Mesh(new T.TorusGeometry(0.16, 0.007, 12, 48), M(0x90caf9, { roughness: 0.3 }));
      stomaGroup.add(stomaRing);
      var stomaBg = new T.Mesh(new T.CircleGeometry(0.158, 48), M(0x143627, { transparent: true, opacity: 0.88, side: T.DoubleSide }));
      stomaBg.position.z = -0.004;
      stomaGroup.add(stomaBg);
      stomaGap = new T.Mesh(new T.CircleGeometry(0.072, 32), new T.MeshBasicMaterial({ color: 0x071322, side: T.DoubleSide }));
      stomaGap.position.z = -0.001;
      stomaGroup.add(stomaGap);

      var guardGeo = new T.TorusGeometry(0.082, 0.026, 14, 32, Math.PI * 0.92);
      guardL = new T.Mesh(guardGeo, M(0x7cb342, { roughness: 0.4 }));
      guardL.rotation.z = Math.PI * 0.54;
      stomaGroup.add(guardL);
      guardR = new T.Mesh(guardGeo, M(0x7cb342, { roughness: 0.4 }));
      guardR.rotation.z = -Math.PI * 0.46;
      stomaGroup.add(guardR);

      // Connector from stoma inset to leaf underside
      var sConn = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.24, 8), new T.MeshBasicMaterial({ color: 0x90caf9, transparent: true, opacity: 0.65 }));
      sConn.position.set(-0.08, -0.34, 0.09);
      sConn.rotation.x = -0.15;
      root.add(sConn);

      stomaAnchor = new T.Object3D();
      stomaAnchor.position.set(-0.08, -0.74, 0.12);
      root.add(stomaAnchor);

      // Magnified Chloroplast cutaway floating upper-left
      chloroplastGroup = new T.Group();
      chloroplastGroup.position.set(-0.58, 0.52, 0.06);
      root.add(chloroplastGroup);

      var outerMembrane = new T.Mesh(makeChloroplastShellGeo(T), M(0x43a047, {
        transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.3, side: T.DoubleSide
      }));
      chloroplastGroup.add(outerMembrane);

      var borderRing = new T.Mesh(new T.TorusGeometry(0.28, 0.008, 12, 48), M(0x81c784, { roughness: 0.35 }));
      borderRing.scale.set(1.22, 0.68, 1);
      chloroplastGroup.add(borderRing);

      // Thylakoid grana stacks (chlorophyll discs inside chloroplast)
      var discGeo = new T.CylinderGeometry(0.042, 0.042, 0.012, 20);
      var stackPositions = [[-0.14, -0.02, 0.02], [-0.02, 0.03, -0.02], [0.11, -0.03, 0.02], [0.20, 0.02, -0.01]];
      stackPositions.forEach(function (sp) {
        var stack = new T.Group();
        stack.position.set(sp[0], sp[1], sp[2]);
        for (var d = 0; d < 5; d++) {
          var disc = new T.Mesh(discGeo, M(0x2e7d32, { roughness: 0.35 }));
          disc.position.y = (d - 2) * 0.016;
          stack.add(disc);
          granaStacks.push(disc);
        }
        chloroplastGroup.add(stack);
      });

      // Connector line from chloroplast zoom to leaf blade
      var cConn = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.56, 8), new T.MeshBasicMaterial({ color: 0xa5d6a7, transparent: true, opacity: 0.65 }));
      cConn.position.set(-0.38, 0.18, 0.05);
      cConn.rotation.z = -0.58;
      root.add(cConn);

      chloroAnchor = new T.Object3D();
      chloroAnchor.position.set(-0.58, 0.72, 0.06);
      root.add(chloroAnchor);

      // Sun + Radial Rays + Aimed Light Beams (upper right)
      sunGroup = new T.Group();
      sunGroup.position.set(0.68, 0.78, -0.10);
      root.add(sunGroup);

      sunMesh = new T.Mesh(new T.SphereGeometry(0.135, 32, 24), new T.MeshBasicMaterial({ color: 0xffd54f }));
      sunGroup.add(sunMesh);

      sunHalo = new T.Mesh(new T.SphereGeometry(0.20, 24, 16), new T.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.28, depthWrite: false }));
      sunGroup.add(sunHalo);

      var rayGeo = new T.CylinderGeometry(0.005, 0.009, 0.12, 8);
      rayGeo.translate(0, 0.235, 0);
      for (var r = 0; r < 12; r++) {
        var rayPivot = new T.Group();
        rayPivot.rotation.z = (r / 12) * Math.PI * 2;
        var ray = new T.Mesh(rayGeo, new T.MeshBasicMaterial({ color: 0xffe082 }));
        rayPivot.add(ray);
        sunMesh.add(rayPivot);
        sunRays.push(ray);
      }

      var beamGeo = new T.CylinderGeometry(0.03, 0.22, 1.05, 20, 1, true);
      beamGeo.rotateX(Math.PI / 2);
      beamGeo.translate(0, 0, 0.55);
      for (var sb = 0; sb < 3; sb++) {
        var beam = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.09, depthWrite: false, side: T.DoubleSide }));
        beam.position.set((sb - 1) * 0.05, (sb - 1) * 0.03, (sb - 1) * 0.05);
        sunGroup.add(beam);
        sunBeams.push(beam);
      }

      sunAnchor = new T.Object3D();
      sunAnchor.position.set(0.68, 0.78, -0.10);
      root.add(sunAnchor);

      // Particle pools: Water in petiole/vein, CO2 entering stoma, O2 bubbles rising, Glucose forming
      for (var w = 0; w < 10; w++) { var wd = new T.Mesh(new T.SphereGeometry(0.011, 8, 8), new T.MeshBasicMaterial({ color: 0x29b6f6 })); root.add(wd); h2oDots.push(wd); }
      for (var k = 0; k < 10; k++) { var cd = new T.Mesh(new T.SphereGeometry(0.013, 8, 8), M(0xffcc80, { transparent: true, opacity: 0.8, depthWrite: false })); root.add(cd); co2Dots.push(cd); }
      for (var b = 0; b < 14; b++) { var ob = new T.Mesh(new T.SphereGeometry(0.016, 10, 8), M(0xb3e5fc, { transparent: true, opacity: 0.82, depthWrite: false })); root.add(ob); o2Bubbles.push(ob); }
      for (var g = 0; g < 10; g++) { var gd = new T.Mesh(new T.SphereGeometry(0.012, 8, 8), new T.MeshBasicMaterial({ color: 0xffca28 })); root.add(gd); glucoseDots.push(gd); }
    },

    frame: function (t, v, c, K) {
      var T = K.T, L = [];
      var lightFrac = v.light / 100;
      var waterFrac = v.water / 100;
      var co2Frac = v.co2 / 100;

      // Leaf chlorophyll tint (lush green -> variegated yellow-green -> bleached pale cream)
      var greenCol = new T.Color(0x2e7d32);
      var varCol = new T.Color(0x9ccc65);
      var paleCol = new T.Color(0xf0e6c8);
      var targetLeafCol = v.leaf === 'green' ? greenCol : v.leaf === 'variegated' ? varCol : paleCol;
      leafBlade.material.color.copy(targetLeafCol);

      // Starch iodine indicator patch opacity
      starchPatch.material.opacity = (c.starch / 100) * 0.65;

      // Grana chlorophyll color inside chloroplast
      var granaCol = paleCol.clone().lerp(new T.Color(0x1b5e20), c.chl);
      granaStacks.forEach(function (disc, idx) {
        disc.material.color.copy(granaCol);
        disc.scale.setScalar(1 + (c.rate / 100) * 0.08 * Math.sin(t * 4 + idx));
      });

      // Stomatal pore opening (depends on water + light)
      var openAmt = Math.min(1, waterFrac * 1.15) * (0.15 + lightFrac * 0.85);
      var gap = 0.007 + openAmt * 0.036;
      guardL.position.x = -gap;
      guardR.position.x = gap;
      stomaGap.scale.set(0.18 + openAmt * 0.85, 0.9, 1);

      // Sun & aimed light beams
      sunGroup.visible = v.light > 0;
      sunMesh.scale.setScalar(0.55 + lightFrac * 0.55);
      sunMesh.rotation.z = t * 0.35;
      sunHalo.scale.setScalar(1 + 0.08 * Math.sin(t * 2.5));
      sunRays.forEach(function (ray, idx) {
        ray.scale.set(1, 0.85 + 0.25 * Math.sin(t * 3.5 + idx), 1);
      });
      sunBeams.forEach(function (bm) {
        bm.visible = v.light > 0;
        bm.material.opacity = lightFrac * 0.11;
        bm.lookAt(leafAnchor.position);
      });

      // 1. Water flowing through xylem petiole into leaf blade
      var showWater = v.water > 5;
      h2oDots.forEach(function (wd, i) {
        wd.visible = showWater;
        if (!showWater) return;
        var u = (t * (0.25 + waterFrac * 0.45) + i / 10) % 1;
        wd.position.set(-0.82 + u * 0.95, -0.32 + Math.sin(u * Math.PI) * 0.16, 0.06 + Math.sin(i * 1.7) * 0.04);
      });

      // 2. CO2 entering stoma from below
      var showCo2 = v.co2 > 5 && openAmt > 0.2;
      co2Dots.forEach(function (cd, i) {
        cd.visible = showCo2;
        if (!showCo2) return;
        var u = (t * (0.22 + co2Frac * 0.4) + i / 10) % 1;
        var ang = i * 2.1;
        cd.position.set(
          -0.08 + Math.cos(ang) * (1 - u) * 0.24,
          -0.86 + u * 0.30,
          0.12 + Math.sin(ang) * (1 - u) * 0.18
        );
        cd.material.opacity = 0.8 * Math.sin(u * Math.PI);
      });

      // 3. Oxygen bubbles rising from leaf when photosynthesis > 5%
      var showPhoto = c.rate > 5;
      o2Bubbles.forEach(function (ob, i) {
        ob.visible = showPhoto;
        if (!showPhoto) return;
        var u = (t * (0.18 + (c.rate / 100) * 0.45) + i / 14) % 1;
        var ang = i * 1.85, rad = 0.08 + (i % 4) * 0.08;
        ob.position.set(
          0.02 + Math.cos(ang + t * 0.8) * rad,
          -0.08 + u * 0.65,
          0.05 + Math.sin(ang + t * 0.8) * rad * 0.6
        );
        ob.scale.setScalar(0.5 + Math.sin(u * Math.PI) * 0.75);
        ob.material.opacity = 0.85 * (1 - u);
      });

      // 4. Golden glucose droplets synthesized in chloroplast & transported to phloem vein
      glucoseDots.forEach(function (gd, i) {
        gd.visible = showPhoto;
        if (!showPhoto) return;
        var u = (t * (0.22 + (c.rate / 100) * 0.4) + i / 10) % 1;
        gd.position.set(
          -0.58 + u * 0.48,
          0.52 - u * 0.66,
          0.06
        );
      });

      if (v.light > 0) {
        L.push({
          text: 'Sunlight (' + v.light + '%)',
          obj: sunAnchor,
          side: 'R',
          info: '<b>Sunlight</b> provides the light energy captured by green chlorophyll to drive photosynthesis.'
        });
      }
      L.push({
        text: 'Chloroplast (' + Math.round(c.chl * 100) + '% chl.)',
        obj: chloroAnchor,
        side: 'L',
        info: '<b>Chloroplasts</b> contain green <b>chlorophyll</b> stacks (grana) that trap light energy to make golden <b>glucose</b>.'
      });
      L.push({
        text: c.starch > 20 ? 'Starch stored (' + c.starch + '%)' : 'No starch stored',
        obj: leafAnchor,
        side: 'R',
        info: 'Prepared <b>glucose</b> is converted into <b>starch</b> for storage—which turns <b>blue-black</b> when tested with iodine.'
      });
      L.push({
        text: 'Stoma: CO₂ in / O₂ out',
        obj: stomaAnchor,
        side: 'L',
        info: '<b>Stomata</b> pores take in <b>CO₂</b> (' + v.co2 + '%) from air and release <b>oxygen</b> (' + c.o2Rate + ' bubbles/min).'
      });
      L.push({
        text: 'Xylem water (' + v.water + '%)',
        obj: veinAnchor,
        side: 'L',
        info: '<b>Xylem</b> vessels in the leaf stalk and veins bring <b>water</b> absorbed by the roots into the leaf.'
      });

      return {
        title: 'Photosynthesis rate: ' + c.rate + '% · ' + (c.starch > 20 ? 'Starch present' : 'No starch'),
        size: 2.35,
        labels: L
      };
    }
  });
})();
