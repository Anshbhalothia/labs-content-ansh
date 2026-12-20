/* 10.1 How plants grow: illustrative effects of sunlight, water and soil minerals on photosynthesis, root growth, stomata, and flowering over time. */
(function () {
  'use strict';
  var LIGHT = { dark: ['Darkness (no sunlight)', 0.05], shade: ['Partial shade', 0.55], sun: ['Bright sunlight', 1.0] };
  function calc(v) {
    var l = LIGHT[v.light][1], w = v.water / 10, m = v.minerals / 10, t = v.days / 30;
    var photo = Math.round(Math.min(l, Math.min(1, w * 1.15)) * 100);
    var waterOk = v.water >= 3 && v.water <= 8 ? 1 : v.water < 3 ? v.water / 3 : Math.max(0.3, 1 - (v.water - 8) * 0.35);
    var rate = (l * 0.45 + waterOk * 0.35 + m * 0.2) * (l < 0.1 ? 0.35 : 1);
    var height = +(2.0 + (l < 0.1 ? 0.55 : rate) * t * 28.0).toFixed(1);
    var rootLen = +(1.5 + (waterOk * 0.5 + m * 0.35 + l * 0.15) * t * 18.0).toFixed(1);
    var green = Math.round(Math.min(100, (l * 0.65 + m * 0.35) * 100));
    var health = Math.round(Math.min(100, photo * 0.4 + waterOk * 100 * 0.35 + green * 0.25));
    var stomaOpen = +(Math.min(1, l * 1.1) * waterOk).toFixed(2);
    var bloom = v.days >= 18 && health >= 65 ? Math.min(1, (v.days - 18) / 8) : 0;
    return { lName: LIGHT[v.light][0], lVal: l, photo: photo, waterOk: waterOk, height: height, rootLen: rootLen, green: green, health: health, stomaOpen: stomaOpen, bloom: bloom };
  }

  var soil, soilTop, waterPool, stemGroup, stemMesh, apexBud, bloomGroup, petals = [], nodes = [], leaves = [], rootBranches = [];
  var sunGroup, sunMesh, sunHalo, sunRays = [], sunBeams = [], o2Bubbles = [], co2Dots = [], xylemDots = [], phloemDots = [], soilDrops = [];
  var stomaGroup, guardL, guardR, stomaPore, stomaLine;
  var stemAnchor, rootAnchor, leafAnchor, sunAnchor, stomaAnchor, flowerAnchor;

  function makeCurvedLeafGeo(T) {
    var s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.055, 0.035, 0.145, 0.11, 0.125, 0.22);
    s.bezierCurveTo(0.105, 0.30, 0.04, 0.36, 0, 0.40);
    s.bezierCurveTo(-0.04, 0.36, -0.105, 0.30, -0.125, 0.22);
    s.bezierCurveTo(-0.145, 0.11, -0.055, 0.035, 0, 0);
    var g = new T.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.004, bevelThickness: 0.003 });
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setZ(i, z - Math.pow(y / 0.40, 1.85) * 0.075 + Math.abs(x) * 0.22);
    }
    g.computeVertexNormals(); g.rotateX(Math.PI / 2.55); return g;
  }

  function makePetalGeo(T) {
    var s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.035, 0.02, 0.055, 0.07, 0.038, 0.115);
    s.bezierCurveTo(0.018, 0.14, -0.018, 0.14, -0.038, 0.115);
    s.bezierCurveTo(-0.055, 0.07, -0.035, 0.02, 0, 0);
    var g = new T.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.002, bevelThickness: 0.002 });
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i), z = pos.getZ(i);
      pos.setZ(i, z + Math.pow(y / 0.14, 1.6) * 0.025);
    }
    g.computeVertexNormals();
    return g;
  }

  function makePotGeo(T) {
    var pts = [[0,0],[0.30,0],[0.32,0.035],[0.41,0.50],[0.455,0.51],[0.455,0.575],[0.38,0.575],[0.37,0.51],[0.285,0.05],[0,0.05]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    return new T.LatheGeometry(pts, 56);
  }

  function makeSaucerGeo(T) {
    var pts = [[0,0],[0.35,0],[0.395,0.065],[0.372,0.065],[0.33,0.02],[0,0.02]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    return new T.LatheGeometry(pts, 56);
  }

  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Plants',
    title: 'How plants grow',
    intro: 'Plants make their own food in green leaves using <b>sunlight</b>, <b>water</b> and <b>carbon dioxide</b> (<b>photosynthesis</b>), while <b>stomata</b> regulate gas exchange and roots absorb water and minerals. Adjust the conditions to watch growth, stomatal opening, and flowering over 30 days.',
    tab2: 'Compare conditions', ctlTitle: 'Growing conditions',
    controls: [
      { id: 'light', label: 'Sunlight', options: Object.keys(LIGHT).map(function (k) { return [k, LIGHT[k][0]]; }), value: 'sun' },
      { id: 'water', label: 'Daily water', min: 0, max: 10, value: 6, fmt: function (x) { return x === 0 ? 'none' : x + ' units'; } },
      { id: 'minerals', label: 'Soil minerals', min: 1, max: 10, value: 7, fmt: function (x) { return x + ' / 10'; } },
      { id: 'days', label: 'Time elapsed', min: 1, max: 30, value: 24, fmt: function (x) { return x + (x === 1 ? ' day' : ' days'); } }
    ],
    calc: calc,
    readings: [
      ['Shoot height', function (v, c) { return c.height + ' cm'; }],
      ['Root length', function (v, c) { return c.rootLen + ' cm'; }],
      ['Photosynthesis', function (v, c) { return c.photo + '%'; }],
      ['Stomata pore', function (v, c) { return Math.round(c.stomaOpen * 100) + '% open'; }]
    ],
    state: function (v, c) {
      return v.water === 0 ? 'Guard cells lose water and close the stomata; the plant wilts.'
        : v.water > 8 ? 'Waterlogged soil suffocates roots and slows growth.'
        : v.light === 'dark' ? 'In darkness, stomata close and the stem stretches pale and weak.'
        : c.bloom > 0.5 ? 'Healthy photosynthesis fuels full shoot growth and flower blooming!'
        : 'Open stomata exchange CO₂ and O₂ while roots supply water and minerals.';
    },
    equation: function (v, c) { return 'CO₂ + Water ──(Sunlight + Chlorophyll)──▶ Glucose + O₂ · Health ≈ ' + c.health + '%'; },
    insight: function (v, c) {
      return v.light === 'dark' ? 'Without <strong>sunlight</strong>, chlorophyll cannot trap energy and stomata stay closed. The seedling turns pale yellow.'
        : v.water < 3 ? 'When <strong>water</strong> is scarce, kidney-shaped <strong>guard cells</strong> go limp and close the stomatal pore to prevent water loss.'
        : c.bloom > 0.2 ? 'After ~18 days of healthy <strong>photosynthesis</strong>, the plant has enough stored glucose to bloom a <strong>flower</strong> for reproduction.'
        : '<strong>Stomata</strong> (zoomed inset) open in sunlight when guard cells swell with water, letting CO₂ enter and O₂ exit.';
    },
    presets: {
      ideal: ['Healthy bloom (Day 28)', { light: 'sun', water: 6, minerals: 8, days: 28 }],
      dark: ['Kept in a dark box', { light: 'dark', water: 6, minerals: 7, days: 20 }],
      dry: ['No water (stomata closed)', { light: 'sun', water: 1, minerals: 7, days: 18 }],
      flood: ['Overwatered soil', { light: 'sun', water: 10, minerals: 6, days: 20 }]
    },
    task: 'Compare "Healthy bloom (Day 28)" with "No water" and "Kept in a dark box" to see how the stomata inset and flower respond.',
    columns: [
      ['Sunlight', function (v) { return LIGHT[v.light][0].split(' (')[0]; }],
      ['Water', function (v) { return v.water; }],
      ['Days', function (v) { return v.days; }],
      ['Shoot', function (v, c) { return c.height + ' cm'; }],
      ['Stomata', function (v, c) { return Math.round(c.stomaOpen * 100) + '%'; }],
      ['Photo.', function (v, c) { return c.photo + '%'; }]
    ],
    chart: ['Overall plant health', function (v, c) { return c.health; }, 100],
    prompt: 'Observe the zoomed <strong>Stoma inset</strong>: why do the guard cells close when daily water drops to 1 unit? What conditions are needed for the <strong>flower</strong> to bloom?',
    aria: '3D see-through pot showing growing roots, stem, leaves, zoomed stoma guard cells, blooming flower and sunlight',

    scene: function (T, root, K) {
      var M = K.M;

      // Pedestal, saucer & see-through pot
      var base = new T.Mesh(new T.CylinderGeometry(1.12, 1.18, 0.045, 64), M(0x233b56, { roughness: 0.7 }));
      base.position.y = -1.16; root.add(base);
      var saucer = new T.Mesh(makeSaucerGeo(T), M(0xb85d43, { roughness: 0.65 }));
      saucer.position.y = -1.135; root.add(saucer);
      waterPool = new T.Mesh(new T.CylinderGeometry(0.365, 0.34, 0.025, 48), M(0x29b6f6, { transparent: true, opacity: 0.65, roughness: 0.2 }));
      waterPool.position.y = -1.105; root.add(waterPool);
      var pot = new T.Mesh(makePotGeo(T), M(0xd17456, { roughness: 0.45, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide }));
      pot.position.y = -1.12; root.add(pot);

      // Soil & pebbles
      soil = new T.Mesh(new T.CylinderGeometry(0.365, 0.285, 0.44, 48), M(0x4a3228, { roughness: 0.9, transparent: true, opacity: 0.36, depthWrite: false }));
      soil.position.y = -0.85; root.add(soil);
      soilTop = new T.Mesh(new T.CylinderGeometry(0.368, 0.368, 0.025, 48), M(0x3e2723, { roughness: 0.95 }));
      soilTop.position.y = -0.63; root.add(soilTop);
      for (var p = 0; p < 28; p++) {
        var angP = p * 2.39996, radP = 0.05 + (p % 7) * 0.044;
        var peb = new T.Mesh(new T.DodecahedronGeometry(0.011 + (p % 3) * 0.004, 0), M(p % 3 === 0 ? 0x6d4c41 : p % 3 === 1 ? 0x8d6e63 : 0xa1887f, { roughness: 0.9 }));
        peb.position.set(Math.cos(angP) * radP, -0.614, Math.sin(angP) * radP); root.add(peb);
      }

      // 13-branch fibrous root network
      var rg = new T.Group(); rg.position.y = -0.62; root.add(rg);
      [
        { r: 0.020, pts: [[0,0,0],[0.015,-0.14,0.01],[-0.015,-0.30,0.02],[0.01,-0.47,-0.01]] },
        { r: 0.013, pts: [[0,-0.04,0],[0.10,-0.15,0.07],[0.20,-0.30,0.12],[0.24,-0.41,0.14]] },
        { r: 0.013, pts: [[0,-0.07,0],[-0.11,-0.18,0.06],[-0.21,-0.33,0.10],[-0.24,-0.43,0.12]] },
        { r: 0.012, pts: [[0,-0.10,0],[0.08,-0.22,-0.10],[0.17,-0.36,-0.18],[0.20,-0.44,-0.21]] },
        { r: 0.012, pts: [[0,-0.13,0],[-0.09,-0.25,-0.09],[-0.18,-0.39,-0.15],[-0.21,-0.45,-0.18]] },
        { r: 0.008, pts: [[0.10,-0.15,0.07],[0.15,-0.25,-0.02],[0.18,-0.35,-0.06]] },
        { r: 0.008, pts: [[-0.11,-0.18,0.06],[-0.14,-0.28,-0.04],[-0.16,-0.37,-0.09]] },
        { r: 0.007, pts: [[0.08,-0.22,-0.10],[0.03,-0.32,-0.16],[0.01,-0.41,-0.19]] },
        { r: 0.007, pts: [[-0.09,-0.25,-0.09],[-0.04,-0.34,-0.15],[-0.02,-0.42,-0.18]] },
        { r: 0.006, pts: [[0.01,-0.24,0.01],[0.07,-0.35,0.09],[0.10,-0.44,0.12]] },
        { r: 0.006, pts: [[-0.01,-0.28,0.01],[-0.07,-0.38,0.07],[-0.09,-0.45,0.10]] },
        { r: 0.005, pts: [[0.20,-0.30,0.12],[0.26,-0.36,0.06]] },
        { r: 0.005, pts: [[-0.21,-0.33,0.10],[-0.27,-0.39,0.04]] }
      ].forEach(function (sp) {
        var mesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(sp.pts.map(function (pt) { return new T.Vector3(pt[0], pt[1], pt[2]); })), 20, sp.r, 8, false), M(0xead9bc, { roughness: 0.72 }));
        rg.add(mesh); rootBranches.push(mesh);
      });
      rootAnchor = new T.Object3D(); rootAnchor.position.set(-0.18, -0.92, 0.09); root.add(rootAnchor);

      // Stem, apical bud & blooming flower
      stemGroup = new T.Group(); stemGroup.position.y = -0.62; root.add(stemGroup);
      var sg = new T.CylinderGeometry(0.013, 0.027, 1, 24); sg.translate(0, 0.5, 0);
      stemMesh = new T.Mesh(sg, M(0x4caf50, { roughness: 0.48, transparent: true, opacity: 0.88 }));
      stemGroup.add(stemMesh);

      apexBud = new T.Mesh(new T.SphereGeometry(0.022, 16, 12), M(0x81c784, { roughness: 0.4 }));
      apexBud.scale.set(0.8, 1.55, 0.8);
      stemGroup.add(apexBud);

      bloomGroup = new T.Group();
      stemGroup.add(bloomGroup);
      var receptacle = new T.Mesh(new T.SphereGeometry(0.028, 16, 12), M(0xffb300, { roughness: 0.35 }));
      receptacle.scale.set(1, 0.65, 1);
      bloomGroup.add(receptacle);
      // Stamen filaments around flower center
      for (var st = 0; st < 8; st++) {
        var stAng = (st / 8) * Math.PI * 2;
        var stPin = new T.Mesh(new T.SphereGeometry(0.006, 8, 8), M(0xffe082));
        stPin.position.set(Math.cos(stAng) * 0.024, 0.018, Math.sin(stAng) * 0.024);
        bloomGroup.add(stPin);
      }
      var petalGeo = makePetalGeo(T);
      for (var pt = 0; pt < 6; pt++) {
        var pPivot = new T.Group();
        pPivot.rotation.y = (pt / 6) * Math.PI * 2;
        var pMesh = new T.Mesh(petalGeo, M(pt % 2 === 0 ? 0xff7043 : 0xff8a65, { roughness: 0.35, side: T.DoubleSide }));
        pPivot.add(pMesh);
        bloomGroup.add(pPivot);
        petals.push(pMesh);
      }
      flowerAnchor = new T.Object3D();
      root.add(flowerAnchor);

      stemAnchor = new T.Object3D(); root.add(stemAnchor);

      // Golden-angle spiraled leaves with nodes, petioles & midribs
      var lg = makeCurvedLeafGeo(T);
      var petGeo = new T.CylinderGeometry(0.004, 0.0065, 0.075, 8); petGeo.rotateX(Math.PI / 2.55); petGeo.translate(0, 0.012, 0.032);
      var midGeo = new T.CylinderGeometry(0.0012, 0.0038, 0.30, 8); midGeo.rotateX(Math.PI / 2.5); midGeo.translate(0, 0.022, 0.17);
      var nodeGeo = new T.TorusGeometry(0.021, 0.0045, 8, 20); nodeGeo.rotateX(Math.PI / 2);

      for (var i = 0; i < 10; i++) {
        var frac = 0.16 + (i / 10) * 0.76;
        var nd = new T.Mesh(nodeGeo, M(0x66bb6a, { roughness: 0.5 })); root.add(nd); nodes.push(nd);
        var pv = new T.Group(), lMat = M(0x43a047, { roughness: 0.4, side: T.DoubleSide }), vMat = M(0x8bc34a, { roughness: 0.48 });
        var pet = new T.Mesh(petGeo, vMat), blade = new T.Mesh(lg, lMat), mid = new T.Mesh(midGeo, vMat);
        blade.position.set(0, 0.02, 0.058);
        var unit = new T.Group(); unit.add(pet); unit.add(blade); unit.add(mid);
        pv.add(unit); pv.rotation.y = i * 2.39996; root.add(pv);
        leaves.push({ pivot: pv, unit: unit, blade: blade, vein: vMat, frac: frac });
      }
      leafAnchor = new T.Object3D(); root.add(leafAnchor);

      // Magnified Stoma Guard-Cell Inset (floating to the left of canopy)
      stomaGroup = new T.Group();
      stomaGroup.position.set(-0.62, 0.18, 0.15);
      root.add(stomaGroup);
      var lensRing = new T.Mesh(new T.TorusGeometry(0.17, 0.008, 12, 48), M(0x90caf9, { roughness: 0.3 }));
      stomaGroup.add(lensRing);
      var lensBg = new T.Mesh(new T.CircleGeometry(0.168, 48), M(0x1b4332, { transparent: true, opacity: 0.85, side: T.DoubleSide }));
      lensBg.position.z = -0.005;
      stomaGroup.add(lensBg);
      stomaPore = new T.Mesh(new T.CircleGeometry(0.075, 32), new T.MeshBasicMaterial({ color: 0x081526, side: T.DoubleSide }));
      stomaPore.position.z = -0.002;
      stomaGroup.add(stomaPore);
      var guardGeo = new T.TorusGeometry(0.085, 0.028, 14, 32, Math.PI * 0.92);
      guardL = new T.Mesh(guardGeo, M(0x7cb342, { roughness: 0.4 }));
      guardL.rotation.z = Math.PI * 0.54;
      stomaGroup.add(guardL);
      guardR = new T.Mesh(guardGeo, M(0x7cb342, { roughness: 0.4 }));
      guardR.rotation.z = -Math.PI * 0.46;
      stomaGroup.add(guardR);

      // Connector rod from stoma inset to leaf
      var lineGeo = new T.CylinderGeometry(0.0025, 0.0025, 1, 6);
      lineGeo.rotateX(Math.PI / 2);
      lineGeo.translate(0, 0, 0.5);
      stomaLine = new T.Mesh(lineGeo, new T.MeshBasicMaterial({ color: 0x90caf9, transparent: true, opacity: 0.6 }));
      root.add(stomaLine);

      stomaAnchor = new T.Object3D();
      stomaAnchor.position.set(-0.62, 0.36, 0.15);
      root.add(stomaAnchor);

      // Properly centered Sun + Radial Rays + Aimed Light Beams
      sunGroup = new T.Group();
      sunGroup.position.set(0.72, 0.86, -0.15);
      root.add(sunGroup);

      sunMesh = new T.Mesh(new T.SphereGeometry(0.135, 32, 24), new T.MeshBasicMaterial({ color: 0xffd54f }));
      sunGroup.add(sunMesh);

      sunHalo = new T.Mesh(new T.SphereGeometry(0.20, 24, 16), new T.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.28, depthWrite: false }));
      sunGroup.add(sunHalo);

      var rayGeo = new T.CylinderGeometry(0.005, 0.009, 0.12, 8);
      rayGeo.translate(0, 0.235, 0); // Offset outward from sun center along +Y
      for (var r = 0; r < 12; r++) {
        var rayPivot = new T.Group();
        rayPivot.rotation.z = (r / 12) * Math.PI * 2;
        var ray = new T.Mesh(rayGeo, new T.MeshBasicMaterial({ color: 0xffe082 }));
        rayPivot.add(ray);
        sunMesh.add(rayPivot);
        sunRays.push(ray);
      }

      // 3 volumetric sunbeams pivoted at the sun center and aimed at leaves
      var beamGeo = new T.CylinderGeometry(0.03, 0.20, 1.05, 20, 1, true);
      beamGeo.rotateX(Math.PI / 2);
      beamGeo.translate(0, 0, 0.56);
      for (var sb = 0; sb < 3; sb++) {
        var beam = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.085, depthWrite: false, side: T.DoubleSide }));
        beam.position.set((sb - 1) * 0.05, (sb - 1) * 0.03, (sb - 1) * 0.05);
        sunGroup.add(beam);
        sunBeams.push(beam);
      }

      sunAnchor = new T.Object3D();
      sunAnchor.position.set(0.72, 0.86, -0.15);
      root.add(sunAnchor);

      // Particle pools (xylem water, phloem glucose, O2 out, CO2 in, soil water)
      for (var x = 0; x < 10; x++) { var xd = new T.Mesh(new T.SphereGeometry(0.0085, 8, 8), new T.MeshBasicMaterial({ color: 0x4fc3f7 })); root.add(xd); xylemDots.push(xd); }
      for (var ph = 0; ph < 8; ph++) { var pd = new T.Mesh(new T.SphereGeometry(0.008, 8, 8), new T.MeshBasicMaterial({ color: 0xffca28 })); root.add(pd); phloemDots.push(pd); }
      for (var b = 0; b < 12; b++) { var bub = new T.Mesh(new T.SphereGeometry(0.015, 10, 8), M(0xb3e5fc, { transparent: true, opacity: 0.78, depthWrite: false })); root.add(bub); o2Bubbles.push(bub); }
      for (var k = 0; k < 10; k++) { var co2 = new T.Mesh(new T.SphereGeometry(0.013, 8, 8), M(0xffcc80, { transparent: true, opacity: 0.72, depthWrite: false })); root.add(co2); co2Dots.push(co2); }
      for (var w = 0; w < 10; w++) { var drp = new T.Mesh(new T.SphereGeometry(0.015, 8, 8), M(0x29b6f6, { transparent: true, opacity: 0.72, depthWrite: false })); root.add(drp); soilDrops.push(drp); }
    },

    frame: function (t, v, c, K) {
      var T = K.T, L = [], hScale = 0.24 + (c.height / 30) * 1.15, thick = v.light === 'dark' ? 0.62 : 0.8 + (c.health / 100) * 0.42;
      stemMesh.scale.set(thick, hScale, thick);
      apexBud.position.y = hScale + 0.012;
      apexBud.visible = c.bloom < 0.35;

      var droop = (1 - c.waterOk) * 0.55;
      stemGroup.rotation.z = Math.sin(t * 1.2) * 0.02 - droop * 0.35;

      var leafCol = new T.Color(0xdce775).lerp(new T.Color(0x2e7d32), c.green / 100);
      var veinCol = new T.Color(0xe6ee9c).lerp(new T.Color(0x66bb6a), c.green / 100);
      stemMesh.material.color.copy(leafCol); apexBud.material.color.copy(veinCol);

      // Flower blooming animation
      bloomGroup.visible = c.bloom > 0.02;
      bloomGroup.position.y = hScale + 0.015;
      bloomGroup.scale.setScalar(0.35 + c.bloom * 0.85);
      petals.forEach(function (ptMesh, idx) {
        ptMesh.rotation.x = 0.15 + c.bloom * 0.95 + Math.sin(t * 2 + idx) * 0.03;
      });
      var topX = -Math.sin(stemGroup.rotation.z) * (hScale + 0.04);
      var topY = -0.62 + Math.cos(stemGroup.rotation.z) * (hScale + 0.04);
      flowerAnchor.position.set(topX, topY, 0);

      var rScale = 0.3 + (c.rootLen / 20) * 0.88;
      rootBranches.forEach(function (rm) { rm.scale.setScalar(rScale); });

      leaves.forEach(function (lf, idx) {
        var ly = -0.62 + hScale * lf.frac, lx = -Math.sin(stemGroup.rotation.z) * (hScale * lf.frac);
        lf.pivot.position.set(lx, ly, 0);
        nodes[idx].position.set(lx, ly, 0); nodes[idx].rotation.z = stemGroup.rotation.z; nodes[idx].scale.setScalar(thick); nodes[idx].material.color.copy(veinCol);
        var lSize = (0.36 + (c.height / 30) * 0.88) * (1 - lf.frac * 0.30) * (v.light === 'dark' ? 0.52 : 1);
        lf.unit.scale.setScalar(Math.max(0.16, lSize)); lf.blade.material.color.copy(leafCol); lf.vein.color.copy(veinCol);
        lf.unit.rotation.x = droop * 0.95 + Math.sin(t * 2 + idx) * 0.04;
      });
      leafAnchor.position.set(-Math.sin(stemGroup.rotation.z) * (hScale * 0.68), -0.62 + hScale * 0.68, 0);
      stemAnchor.position.set(-Math.sin(stemGroup.rotation.z) * (hScale * 0.36), -0.62 + hScale * 0.36, 0);

      // Magnified Stoma guard cells opening & closing
      var gap = 0.008 + c.stomaOpen * 0.036;
      guardL.position.x = -gap;
      guardR.position.x = gap;
      guardL.scale.set(1 + c.stomaOpen * 0.15, 1, 1);
      guardR.scale.set(1 + c.stomaOpen * 0.15, 1, 1);
      guardL.material.color.copy(veinCol);
      guardR.material.color.copy(veinCol);
      stomaPore.scale.set(0.2 + c.stomaOpen * 0.85, 0.9, 1);
      stomaGroup.position.y = Math.max(-0.15, leafAnchor.position.y - 0.05);
      stomaAnchor.position.set(stomaGroup.position.x, stomaGroup.position.y + 0.18, stomaGroup.position.z);

      var pStart = new T.Vector3(stomaGroup.position.x + 0.16, stomaGroup.position.y, stomaGroup.position.z);
      stomaLine.position.copy(pStart);
      stomaLine.lookAt(leafAnchor.position);
      stomaLine.scale.set(1, 1, pStart.distanceTo(leafAnchor.position));

      // Sun & aimed light beams
      sunGroup.visible = v.light !== 'dark';
      sunMesh.scale.setScalar(v.light === 'sun' ? 1.05 : 0.72);
      sunMesh.rotation.z = t * 0.4;
      sunHalo.scale.setScalar(1 + 0.08 * Math.sin(t * 2.5));
      sunRays.forEach(function (ray, idx) { ray.scale.set(1, 0.88 + 0.22 * Math.sin(t * 3.5 + idx), 1); });
      sunBeams.forEach(function (bm) {
        bm.visible = v.light !== 'dark';
        bm.material.opacity = v.light === 'sun' ? 0.095 : 0.035;
        bm.lookAt(leafAnchor.position);
      });

      // Soil moisture & water pool
      var sHex = v.water === 0 ? 0x8d6e63 : v.water > 8 ? 0x261815 : 0x4a3228;
      soil.material.color.setHex(sHex);
      soilTop.material.color.setHex(v.water === 0 ? 0x795548 : v.water > 8 ? 0x1b110e : 0x3e2723);
      waterPool.visible = v.water > 7; waterPool.scale.y = v.water === 10 ? 1.5 : 0.7;

      // Internal & external particle flows
      var showXylem = v.water > 0;
      xylemDots.forEach(function (xd, i) {
        xd.visible = showXylem; if (!showXylem) return;
        var u = (t * (0.25 + (v.water / 10) * 0.45) + i / 10) % 1, yPos = -0.62 + u * hScale * 0.92;
        xd.position.set(-Math.sin(stemGroup.rotation.z) * (u * hScale * 0.92) + Math.cos(i) * 0.005, yPos, Math.sin(i) * 0.005);
      });
      var showGas = c.photo > 15;
      phloemDots.forEach(function (pd, i) {
        pd.visible = showGas; if (!showGas) return;
        var u = (t * (0.2 + (c.photo / 100) * 0.35) + i / 8) % 1, yPos = -0.62 + (1 - u) * hScale * 0.85;
        pd.position.set(-Math.sin(stemGroup.rotation.z) * ((1 - u) * hScale * 0.85) - 0.006, yPos, 0.005);
      });
      o2Bubbles.forEach(function (b, i) {
        b.visible = showGas; if (!showGas) return;
        var u = (t * (0.15 + (c.photo / 100) * 0.35) + i / 12) % 1, ang = i * 1.9, rad = 0.12 + (i % 3) * 0.07;
        b.position.set(leafAnchor.position.x + Math.cos(ang + t) * rad, leafAnchor.position.y + u * 0.52, Math.sin(ang + t) * rad);
        b.scale.setScalar(0.5 + Math.sin(u * Math.PI) * 0.7); b.material.opacity = 0.8 * (1 - u);
      });
      co2Dots.forEach(function (d, i) {
        d.visible = showGas; if (!showGas) return;
        var u = (t * (0.18 + (c.photo / 100) * 0.3) + i / 10) % 1, ang = i * 2.4, rad = (1 - u) * 0.46;
        d.position.set(leafAnchor.position.x + Math.cos(ang) * rad, leafAnchor.position.y + (1 - u) * 0.18, Math.sin(ang) * rad);
        d.material.opacity = 0.75 * Math.sin(u * Math.PI);
      });
      soilDrops.forEach(function (d, i) {
        d.visible = showXylem; if (!showXylem) return;
        var u = (t * (0.25 + (v.water / 10) * 0.5) + i / 10) % 1, ang = (i / 10) * Math.PI * 2;
        d.position.set(Math.cos(ang) * 0.22, -0.35 - u * 0.32, Math.sin(ang) * 0.22); d.material.opacity = 0.75 * (1 - u);
      });

      if (v.light !== 'dark') L.push({ text: 'Sunlight (' + Math.round(c.lVal * 100) + '%)', obj: sunAnchor, side: 'R', info: '<b>Sunlight</b> provides the energy needed by green leaves to combine carbon dioxide and water into food.' });
      if (c.bloom > 0.2) L.push({ text: 'Flower (' + Math.round(c.bloom * 100) + '% bloom)', obj: flowerAnchor, side: 'R', info: 'A healthy mature plant uses glucose from photosynthesis to grow a <b>flower</b> for reproduction.' });
      L.push({ text: 'Stoma: ' + Math.round(c.stomaOpen * 100) + '% open', obj: stomaAnchor, side: 'L', info: '<b>Guard cells</b> swell with water in sunlight to open the <b>stoma</b> for CO₂ intake and O₂ release, and close when dry.' });
      L.push({ text: 'Stem & xylem: ' + c.height + ' cm', obj: stemAnchor, side: 'R', info: 'The <b>stem</b> supports leaves toward light. <b>Xylem</b> carries water upward (blue) while <b>phloem</b> carries food (gold).' });
      L.push({ text: 'Roots: ' + c.rootLen + ' cm', obj: rootAnchor, side: 'L', info: '<b>Roots</b> anchor the plant in the soil and absorb <b>water</b> and dissolved <b>minerals</b>.' });

      return { title: c.lName + ' · ' + v.days + (v.days === 1 ? ' day' : ' days'), size: 2.5, labels: L };
    }
  });
})();
