/* 10.5 Respiration in plants: 360-degree floating 3D model with side color legend for O2, CO2, and Energy dots. */
(function () {
  'use strict';

  var VIEW_MODE = {
    plant: ['1. Full Plant 360° (Leaves · Stem · Roots)', 0],
    stoma: ['2. Magnified Leaf Stoma & Cells (Close-up)', 1],
    flask: ['3. NCERT Germinating Seeds & Limewater Test', 2]
  };

  var TIME_MODE = {
    night: ['Nighttime (Dark · Respiration only)', 0],
    day: ['Daytime (Sunlight · Photo + Respiration)', 1]
  };

  var SEED_MODE = {
    live: ['Live germinating seeds (Active)', 1],
    boiled: ['Boiled dead seeds (Control)', 0]
  };

  function calc(v) {
    var isDay = v.time === 'day';
    var isLive = v.seeds === 'live';
    var temp = v.temp;
    var resp = Math.round(Math.min(100, (0.3 + ((temp - 10) / 30) * 0.7) * 100));
    var seedResp = isLive ? resp : 0;
    var milk = Math.round(seedResp * 0.95);
    var flaskTemp = +(temp + (seedResp / 100) * 3.5).toFixed(1);
    return {
      isDay: isDay,
      isLive: isLive,
      resp: resp,
      seedResp: seedResp,
      milk: milk,
      flaskTemp: flaskTemp
    };
  }

  var plantGroup, stomaGroup, flaskGroup;
  var sunOrb, moonOrb, leaves = [], guardL, guardR, stomaHole, limeLiquid, mercuryCol;
  var pO2 = [], pCO2 = [], pEnergy = [];
  var aLeaf, aStem, aRoot, aStoma, aFlask, aLime, aSky, legendBox;

  function ensureLegend() {
    var host = document.getElementById('rp3');
    if (!host || document.getElementById('gasLegend')) return;
    legendBox = document.createElement('div');
    legendBox.id = 'gasLegend';
    legendBox.style.cssText = 'position:absolute;left:10px;bottom:62px;z-index:4;background:rgba(10,26,48,0.86);border:1px solid rgba(255,255,255,0.22);border-radius:10px;padding:7px 10px;color:#fff;font:600 12px/1.45 system-ui;pointer-events:none;backdrop-filter:blur(4px);';
    host.appendChild(legendBox);
  }

  function makeLeafGeo(T) {
    var s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.08, 0.05, 0.20, 0.16, 0.17, 0.32);
    s.bezierCurveTo(0.14, 0.44, 0.05, 0.52, 0, 0.58);
    s.bezierCurveTo(-0.05, 0.52, -0.14, 0.44, -0.17, 0.32);
    s.bezierCurveTo(-0.20, 0.16, -0.08, 0.05, 0, 0);
    var g = new T.ExtrudeGeometry(s, {
      depth: 0.005, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.005, bevelThickness: 0.003
    });
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setZ(i, z - Math.pow(y / 0.58, 1.8) * 0.10 + Math.abs(x) * 0.25);
    }
    g.computeVertexNormals();
    g.rotateX(Math.PI / 2.5);
    return g;
  }

  function makeFlaskGeo(T) {
    var pts = [
      [0.0, 0.0], [0.42, 0.0], [0.44, 0.04], [0.20, 0.62], [0.20, 0.88],
      [0.23, 0.90], [0.21, 0.92], [0.18, 0.88], [0.18, 0.62], [0.42, 0.045], [0.0, 0.045]
    ].map(function (p) { return new T.Vector2(p[0], p[1]); });
    return new T.LatheGeometry(pts, 56);
  }

  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Plants',
    title: 'Respiration in plants (360° Interactive Model)',
    intro: 'Every living part of a plant—<b>leaves</b>, <b>stem</b>, <b>roots</b>, and <b>germinating seeds</b>—respires 24 hours a day by taking in <b>oxygen (blue dots)</b> to break down glucose into <b>energy (gold sparks)</b> and <b>carbon dioxide (orange dots)</b>. Check the side legend to see which gas moves in or out.',
    tab2: 'Compare experiments',
    ctlTitle: 'Explore & switch 3D view',
    controls: [
      { id: 'view', label: '3D Model View', options: Object.keys(VIEW_MODE).map(function (k) { return [k, VIEW_MODE[k][0]]; }), value: 'plant' },
      { id: 'time', label: 'Day or Night', options: Object.keys(TIME_MODE).map(function (k) { return [k, TIME_MODE[k][0]]; }), value: 'night' },
      { id: 'seeds', label: 'Flask Seeds (for View 3)', options: Object.keys(SEED_MODE).map(function (k) { return [k, SEED_MODE[k][0]]; }), value: 'live' },
      { id: 'temp', label: 'Temperature', min: 10, max: 40, step: 2, value: 30, fmt: function (x) { return x + ' °C'; } }
    ],
    calc: calc,
    readings: [
      ['Blue Dots (O₂)', function (v, c) { return v.view === 'flask' ? (c.isLive ? 'Moving IN to seeds' : 'None') : (c.isDay ? 'Moving OUT of leaves' : 'Moving IN to plant'); }],
      ['Orange Dots (CO₂)', function (v, c) { return v.view === 'flask' ? (c.isLive ? 'Rising to limewater' : 'None') : (c.isDay ? 'Moving IN to leaves' : 'Moving OUT of plant'); }],
      ['Limewater test', function (v, c) { return c.milk > 30 ? 'Milky white (' + c.milk + '%)' : 'Clear (no CO₂)'; }],
      ['Flask thermometer', function (v, c) { return c.flaskTemp + ' °C'; }]
    ],
    state: function (v, c) {
      if (v.view === 'flask') {
        return c.isLive
          ? 'Live germinating seeds take in O₂ (blue dots) and release CO₂ (orange dots), turning limewater milky.'
          : 'Boiled seeds are dead—no respiration occurs, so limewater remains completely clear.';
      }
      if (v.view === 'stoma') {
        return c.isDay
          ? 'Daytime: Orange CO₂ dots enter the stoma for photosynthesis; blue O₂ dots exit.'
          : 'Nighttime: Blue O₂ dots enter the stoma for respiration; orange CO₂ dots exit.';
      }
      return c.isDay
        ? 'Daytime: Leaves release net O₂ (blue dots out), while stems and roots quietly absorb O₂.'
        : 'Nighttime: All parts (leaves, stem lenticels, and roots) take in O₂ (blue) and release CO₂ (orange).';
    },
    equation: function (v, c) {
      return 'Glucose + Oxygen (Blue Dots) ──▶ Energy (Gold) + Carbon Dioxide (Orange Dots)';
    },
    insight: function (v, c) {
      return '<strong>Side Legend Guide:</strong> <strong>Blue Dots = O₂</strong> · <strong>Orange Dots = CO₂</strong> · <strong>Gold Sparks = Energy</strong>. Switch between <em>Nighttime</em> and <em>Daytime</em> to see the dots reverse!';
    },
    presets: {
      plantNight: ['Full Plant at Night (Respiration)', { view: 'plant', time: 'night', seeds: 'live', temp: 30 }],
      plantDay: ['Full Plant in Day (Photo + Resp)', { view: 'plant', time: 'day', seeds: 'live', temp: 30 }],
      flaskLive: ['NCERT Flask: Live Seeds', { view: 'flask', time: 'night', seeds: 'live', temp: 32 }],
      flaskBoiled: ['NCERT Flask: Boiled Control', { view: 'flask', time: 'night', seeds: 'boiled', temp: 32 }]
    },
    task: 'Test all 4 presets to compare plant gas exchange at night vs day, and live vs boiled seeds in the flask.',
    columns: [
      ['View', function (v) { return v.view === 'plant' ? 'Plant' : v.view === 'stoma' ? 'Stoma' : 'Flask'; }],
      ['Time', function (v) { return v.time === 'day' ? 'Day' : 'Night'; }],
      ['Blue (O₂)', function (v) { return v.time === 'day' && v.view !== 'flask' ? 'Out' : 'In'; }],
      ['Orange (CO₂)', function (v) { return v.time === 'day' && v.view !== 'flask' ? 'In' : 'Out'; }],
      ['Limewater', function (v, c) { return c.milk > 30 ? 'Milky' : 'Clear'; }],
      ['Flask °C', function (v, c) { return c.flaskTemp + '°C'; }]
    ],
    chart: ['Respiration rate (%)', function (v, c) { return c.resp; }, 100],
    prompt: 'Using the side color legend, explain what happens to <strong>Blue (O₂)</strong> and <strong>Orange (CO₂)</strong> dots at <strong>night</strong> versus during the <strong>day</strong>.',
    aria: 'Floating 360-degree 3D plant with side color legend for O2, CO2, and energy particles',

    scene: function (T, root, K) {
      var M = K.M;
      ensureLegend();

      // =========================================================
      // GROUP 1: FLOATING 360° PLANT (NO BOTTOM PLATE)
      // =========================================================
      plantGroup = new T.Group();
      root.add(plantGroup);

      var stemGeo = new T.CylinderGeometry(0.022, 0.042, 1.05, 24);
      stemGeo.translate(0, 0.45, 0);
      plantGroup.add(new T.Mesh(stemGeo, M(0x558b2f, { roughness: 0.55 })));

      for (var lt = 0; lt < 10; lt++) {
        var angL = lt * 2.1, yL = 0.05 + lt * 0.085, rL = 0.039 - (lt / 10) * 0.014;
        var lent = new T.Mesh(new T.SphereGeometry(0.007, 8, 8), M(0xdce775));
        lent.scale.set(0.6, 1.7, 1.2);
        lent.position.set(Math.cos(angL) * rL, yL, Math.sin(angL) * rL);
        lent.rotation.y = -angL;
        plantGroup.add(lent);
      }

      var lg = makeLeafGeo(T);
      var petGeo = new T.CylinderGeometry(0.005, 0.009, 0.10, 8);
      petGeo.rotateX(Math.PI / 2.5);
      petGeo.translate(0, 0.015, 0.045);

      var midCurve = new T.CatmullRomCurve3([
        new T.Vector3(0, 0.02, 0.07), new T.Vector3(0, 0.04, 0.28),
        new T.Vector3(0, 0.02, 0.48), new T.Vector3(0, -0.03, 0.62)
      ]);
      var midGeo = new T.TubeGeometry(midCurve, 18, 0.005, 8, false);

      var sideVeins = [
        [new T.Vector3(0, 0.03, 0.16), new T.Vector3(0.11, 0.035, 0.26)],
        [new T.Vector3(0, 0.03, 0.16), new T.Vector3(-0.11, 0.035, 0.26)],
        [new T.Vector3(0, 0.038, 0.28), new T.Vector3(0.13, 0.03, 0.39)],
        [new T.Vector3(0, 0.038, 0.28), new T.Vector3(-0.13, 0.03, 0.39)],
        [new T.Vector3(0, 0.025, 0.40), new T.Vector3(0.09, 0.01, 0.50)],
        [new T.Vector3(0, 0.025, 0.40), new T.Vector3(-0.09, 0.01, 0.50)]
      ].map(function (p) { return new T.TubeGeometry(new T.CatmullRomCurve3(p), 8, 0.0028, 6, false); });

      for (var i = 0; i < 6; i++) {
        var pv = new T.Group();
        pv.position.set(0, 0.22 + (i / 6) * 0.72, 0);
        pv.rotation.y = i * 2.39996;
        var unit = new T.Group();
        var bMat = M(0x2e7d32, { roughness: 0.42, side: T.DoubleSide });
        var vMat = M(0xaed581, { roughness: 0.45 });
        unit.add(new T.Mesh(petGeo, vMat));
        var blade = new T.Mesh(lg, bMat);
        blade.position.set(0, 0.02, 0.075);
        unit.add(blade);
        unit.add(new T.Mesh(midGeo, vMat));
        sideVeins.forEach(function (sv) { unit.add(new T.Mesh(sv, vMat)); });
        unit.scale.setScalar(1.05 - (i / 6) * 0.28);
        pv.add(unit);
        plantGroup.add(pv);
        leaves.push(unit);
      }

      var rootPaths = [
        { r: 0.026, pts: [[0,0,0],[0.02,-0.22,0.02],[-0.02,-0.48,0.03],[0.01,-0.75,-0.02]] },
        { r: 0.017, pts: [[0,-0.08,0],[0.18,-0.28,0.14],[0.34,-0.52,0.22],[0.42,-0.70,0.26]] },
        { r: 0.017, pts: [[0,-0.12,0],[-0.20,-0.32,0.12],[-0.36,-0.56,0.20],[-0.44,-0.72,0.24]] },
        { r: 0.016, pts: [[0,-0.16,0],[0.16,-0.36,-0.18],[0.32,-0.60,-0.30]] },
        { r: 0.016, pts: [[0,-0.20,0],[-0.18,-0.40,-0.16],[-0.34,-0.64,-0.28]] },
        { r: 0.009, pts: [[0.18,-0.28,0.14],[0.26,-0.46,-0.05],[0.32,-0.64,-0.12]] },
        { r: 0.009, pts: [[-0.20,-0.32,0.12],[-0.26,-0.50,-0.08],[-0.30,-0.66,-0.16]] },
        { r: 0.008, pts: [[0.01,-0.38,0.02],[0.14,-0.58,0.18],[0.20,-0.74,0.24]] },
        { r: 0.008, pts: [[-0.01,-0.42,0.02],[-0.14,-0.62,0.15],[-0.20,-0.76,0.20]] }
      ];
      rootPaths.forEach(function (rp) {
        var curve = new T.CatmullRomCurve3(rp.pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
        plantGroup.add(new T.Mesh(new T.TubeGeometry(curve, 20, rp.r, 10, false), M(0xe6d5b8, { roughness: 0.7 })));
      });

      sunOrb = new T.Mesh(new T.SphereGeometry(0.14, 28, 20), new T.MeshBasicMaterial({ color: 0xffd54f }));
      sunOrb.position.set(0.75, 0.92, -0.15);
      plantGroup.add(sunOrb);

      moonOrb = new T.Mesh(new T.SphereGeometry(0.13, 28, 20), M(0xcfd8dc, { roughness: 0.5 }));
      moonOrb.position.set(0.75, 0.92, -0.15);
      plantGroup.add(moonOrb);

      aSky = new T.Object3D(); aSky.position.set(0.75, 0.92, -0.15); plantGroup.add(aSky);
      aLeaf = new T.Object3D(); aLeaf.position.set(0.42, 0.62, 0.15); plantGroup.add(aLeaf);
      aStem = new T.Object3D(); aStem.position.set(0.05, 0.18, 0.04); plantGroup.add(aStem);
      aRoot = new T.Object3D(); aRoot.position.set(-0.32, -0.52, 0.18); plantGroup.add(aRoot);

      // =========================================================
      // GROUP 2: MAGNIFIED 3D LEAF STOMA & RESPIRING CELLS
      // =========================================================
      stomaGroup = new T.Group();
      root.add(stomaGroup);

      var topSkin = new T.Mesh(new T.BoxGeometry(1.35, 0.06, 0.75), M(0x81c784, { transparent: true, opacity: 0.45, roughness: 0.3 }));
      topSkin.position.y = 0.36;
      stomaGroup.add(topSkin);

      var botLeft = new T.Mesh(new T.BoxGeometry(0.50, 0.06, 0.75), M(0x81c784, { transparent: true, opacity: 0.45, roughness: 0.3 }));
      botLeft.position.set(-0.425, -0.36, 0);
      stomaGroup.add(botLeft);

      var botRight = new T.Mesh(new T.BoxGeometry(0.50, 0.06, 0.75), M(0x81c784, { transparent: true, opacity: 0.45, roughness: 0.3 }));
      botRight.position.set(0.425, -0.36, 0);
      stomaGroup.add(botRight);

      [[-0.45, 0.14, 0.18], [-0.15, 0.16, -0.15], [0.18, 0.14, 0.16], [0.46, 0.15, -0.12], [-0.36, -0.10, -0.16], [0.36, -0.10, 0.16]].forEach(function (cp) {
        var cell = new T.Mesh(new T.SphereGeometry(0.13, 20, 16), M(0x43a047, { transparent: true, opacity: 0.55, roughness: 0.35 }));
        cell.position.set(cp[0], cp[1], cp[2]);
        stomaGroup.add(cell);
      });

      var gGeo = new T.TorusGeometry(0.14, 0.045, 16, 36, Math.PI * 0.92);
      gGeo.rotateX(Math.PI / 2);
      guardL = new T.Mesh(gGeo, M(0x9ccc65, { roughness: 0.35 }));
      guardL.position.set(-0.08, -0.36, 0);
      guardL.rotation.y = Math.PI * 0.54;
      stomaGroup.add(guardL);

      guardR = new T.Mesh(gGeo, M(0x9ccc65, { roughness: 0.35 }));
      guardR.position.set(0.08, -0.36, 0);
      guardR.rotation.y = -Math.PI * 0.46;
      stomaGroup.add(guardR);

      stomaHole = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.05, 24), new T.MeshBasicMaterial({ color: 0x071322 }));
      stomaHole.position.set(0, -0.36, 0);
      stomaGroup.add(stomaHole);

      aStoma = new T.Object3D(); aStoma.position.set(0.18, -0.36, 0.25); stomaGroup.add(aStoma);

      // =========================================================
      // GROUP 3: NCERT CONICAL FLASK (GERMINATING SEEDS + LIMEWATER)
      // =========================================================
      flaskGroup = new T.Group();
      flaskGroup.position.y = -0.45;
      root.add(flaskGroup);

      var flaskGlass = new T.Mesh(makeFlaskGeo(T), M(0xdbeafe, {
        transparent: true, opacity: 0.30, depthWrite: false, roughness: 0.12, side: T.DoubleSide
      }));
      flaskGroup.add(flaskGlass);

      var cork = new T.Mesh(new T.CylinderGeometry(0.205, 0.175, 0.12, 32), M(0x6d4c41, { roughness: 0.85 }));
      cork.position.y = 0.89;
      flaskGroup.add(cork);

      var cotton = new T.Mesh(new T.CylinderGeometry(0.38, 0.41, 0.07, 36), M(0xf5f5f5, { roughness: 0.95 }));
      cotton.position.y = 0.08;
      flaskGroup.add(cotton);

      for (var sd = 0; sd < 16; sd++) {
        var sAng = sd * 2.39996, sRad = 0.07 + (sd % 4) * 0.075;
        var seed = new T.Mesh(new T.SphereGeometry(0.036, 14, 12), M(0x8d6e63, { roughness: 0.6 }));
        seed.scale.set(1.3, 0.85, 0.95);
        seed.position.set(Math.cos(sAng) * sRad, 0.13, Math.sin(sAng) * sRad);
        seed.rotation.y = sAng;
        flaskGroup.add(seed);

        var spCurve = new T.CatmullRomCurve3([new T.Vector3(0.03, 0, 0), new T.Vector3(0.065, 0.03, 0.015), new T.Vector3(0.085, 0.07, -0.015)]);
        seed.add(new T.Mesh(new T.TubeGeometry(spCurve, 8, 0.0075, 6, false), M(0xfafafa)));
      }

      var tGlass = new T.Mesh(new T.CylinderGeometry(0.062, 0.062, 0.48, 28, 1, true), M(0xffffff, {
        transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide
      }));
      tGlass.position.set(-0.065, 0.54, 0.02);
      flaskGroup.add(tGlass);

      limeLiquid = new T.Mesh(new T.CylinderGeometry(0.056, 0.056, 0.28, 28), M(0xb2ebf2, {
        transparent: true, opacity: 0.45, roughness: 0.2
      }));
      limeLiquid.position.set(-0.065, 0.44, 0.02);
      flaskGroup.add(limeLiquid);

      var thStem = new T.Mesh(new T.CylinderGeometry(0.020, 0.020, 0.96, 18), M(0xffffff, { transparent: true, opacity: 0.45, depthWrite: false }));
      thStem.position.set(0.065, 0.78, -0.02);
      flaskGroup.add(thStem);

      var thBulb = new T.Mesh(new T.SphereGeometry(0.036, 16, 12), new T.MeshBasicMaterial({ color: 0xe53935 }));
      thBulb.position.set(0.065, 0.30, -0.02);
      flaskGroup.add(thBulb);

      var mGeo = new T.CylinderGeometry(0.010, 0.010, 0.78, 14);
      mGeo.translate(0, 0.39, 0);
      mercuryCol = new T.Mesh(mGeo, new T.MeshBasicMaterial({ color: 0xe53935 }));
      mercuryCol.position.set(0.065, 0.30, -0.02);
      flaskGroup.add(mercuryCol);

      aFlask = new T.Object3D(); aFlask.position.set(0.32, 0.14, 0.12); flaskGroup.add(aFlask);
      aLime = new T.Object3D(); aLime.position.set(-0.14, 0.48, 0.08); flaskGroup.add(aLime);

      // =========================================================
      // PARTICLE POOLS: BLUE O2 DOTS, ORANGE CO2 DOTS, GOLD ENERGY
      // =========================================================
      for (var p = 0; p < 18; p++) {
        var o2 = new T.Mesh(new T.SphereGeometry(0.018, 10, 8), new T.MeshBasicMaterial({ color: 0x29b6f6 }));
        root.add(o2); pO2.push(o2);

        var co2 = new T.Mesh(new T.SphereGeometry(0.018, 10, 8), new T.MeshBasicMaterial({ color: 0xff9100 }));
        root.add(co2); pCO2.push(co2);

        var en = new T.Mesh(new T.OctahedronGeometry(0.020, 0), new T.MeshBasicMaterial({ color: 0xffd54f }));
        root.add(en); pEnergy.push(en);
      }
    },

    frame: function (t, v, c, K) {
      var T = window.THREE;
      var L = [];
      var isPlant = v.view === 'plant';
      var isStoma = v.view === 'stoma';
      var isFlask = v.view === 'flask';

      plantGroup.visible = isPlant;
      stomaGroup.visible = isStoma;
      flaskGroup.visible = isFlask;

      // Live Side Legend updating dynamically for each mode
      ensureLegend();
      if (legendBox) {
        var o2Dir = isFlask ? 'IN to seeds' : (c.isDay ? 'OUT of leaves (net)' : 'IN to plant');
        var co2Dir = isFlask ? 'OUT to limewater' : (c.isDay ? 'IN to leaves' : 'OUT of plant');
        legendBox.innerHTML =
          '<div style="font-weight:800;margin-bottom:3px;color:#ffd957;font-size:11px;letter-spacing:.04em;text-transform:uppercase">Gas & Energy Key</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#29b6f6;margin-right:6px"></span><b>Blue Dot = Oxygen (O₂):</b> ' + o2Dir + '</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff9100;margin-right:6px"></span><b>Orange Dot = CO₂:</b> ' + co2Dir + '</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;transform:rotate(45deg);background:#ffd54f;margin-right:6px"></span><b>Gold Spark = Energy (Heat)</b></div>';
      }

      var speed = 0.22 + (c.resp / 100) * 0.38;

      if (isPlant) {
        sunOrb.visible = c.isDay;
        moonOrb.visible = !c.isDay;
        leaves.forEach(function (lf, idx) { lf.rotation.x = Math.sin(t * 2 + idx) * 0.03; });

        pO2.forEach(function (m, i) {
          m.visible = true;
          var u = (t * speed + i / 18) % 1;
          var ang = i * 2.1;
          if (i < 6) {
            var rad = (1 - u) * 0.55;
            m.position.set(Math.cos(ang) * rad, -0.35 - (i % 3) * 0.14, Math.sin(ang) * rad);
          } else if (i < 10) {
            var radS = (1 - u) * 0.35;
            m.position.set(Math.cos(ang) * radS, 0.10 + (i % 4) * 0.12, Math.sin(ang) * radS);
          } else {
            var radL = c.isDay ? (0.15 + u * 0.45) : ((1 - u) * 0.55);
            m.position.set(Math.cos(ang + t * 0.4) * radL, 0.55 + (c.isDay ? u * 0.4 : (1 - u) * 0.25), Math.sin(ang + t * 0.4) * radL);
          }
        });

        pCO2.forEach(function (m, i) {
          m.visible = true;
          var u = (t * speed + i / 18) % 1;
          var ang = i * 2.4;
          if (i < 6) {
            var rad = u * 0.55;
            m.position.set(Math.cos(ang) * rad, -0.40 - (i % 3) * 0.14, Math.sin(ang) * rad);
          } else if (i < 10) {
            var radS = u * 0.38;
            m.position.set(Math.cos(ang) * radS, 0.12 + (i % 4) * 0.12, Math.sin(ang) * radS);
          } else {
            var radL = c.isDay ? ((1 - u) * 0.55) : (0.15 + u * 0.48);
            m.position.set(Math.cos(ang) * radL, 0.55 + (c.isDay ? (1 - u) * 0.25 : u * 0.45), Math.sin(ang) * radL);
          }
        });

        pEnergy.forEach(function (m, i) {
          m.visible = true;
          var u = (t * 0.5 + i / 18) % 1;
          var yPos = -0.55 + (i / 18) * 1.45;
          var rad = (i % 3 === 0) ? 0.02 : 0.18;
          var ang = i * 1.9 + t;
          m.position.set(Math.cos(ang) * rad, yPos, Math.sin(ang) * rad);
          m.scale.setScalar(0.5 + Math.sin(u * Math.PI) * 0.8);
        });

        L.push({ text: c.isDay ? 'Day: Blue O₂ out · Orange CO₂ in' : 'Night: Blue O₂ in · Orange CO₂ out', obj: aSky, side: 'R', info: '<b>Blue dots (O₂)</b> and <b>Orange dots (CO₂)</b> reverse at leaves between day and night.' });
        L.push({ text: 'Leaves (Stomata)', obj: aLeaf, side: 'R', info: 'Leaves exchange <b>O₂ (blue)</b> and <b>CO₂ (orange)</b> through tiny pores called <b>stomata</b>.' });
        L.push({ text: 'Stem (Lenticels)', obj: aStem, side: 'L', info: 'Stems breathe <b>O₂ (blue)</b> in and <b>CO₂ (orange)</b> out through raised <b>lenticel</b> pores.' });
        L.push({ text: 'Roots (O₂ in · CO₂ out)', obj: aRoot, side: 'L', info: '<b>Root hairs</b> absorb <b>O₂ (blue)</b> from soil air spaces and release <b>CO₂ (orange)</b>.' });
      }

      if (isStoma) {
        var open = c.isDay ? 1.0 : 0.45;
        guardL.position.x = -(0.04 + open * 0.06);
        guardR.position.x = (0.04 + open * 0.06);
        stomaHole.scale.set(0.4 + open * 0.7, 1, 0.8);

        pO2.forEach(function (m, i) {
          m.visible = true;
          var u = (t * speed + i / 18) % 1;
          if (!c.isDay) {
            m.position.set(Math.sin(i * 1.7) * (1 - u) * 0.25, -0.65 + u * 0.75, Math.cos(i * 1.3) * (1 - u) * 0.2);
          } else {
            m.position.set(Math.sin(i * 1.7) * u * 0.35, 0.10 - u * 0.75, Math.cos(i * 1.3) * u * 0.25);
          }
        });

        pCO2.forEach(function (m, i) {
          m.visible = true;
          var u = (t * speed + i / 18) % 1;
          if (!c.isDay) {
            m.position.set(Math.cos(i * 1.9) * u * 0.32, 0.12 - u * 0.78, Math.sin(i * 1.5) * u * 0.22);
          } else {
            m.position.set(Math.cos(i * 1.9) * (1 - u) * 0.25, -0.65 + u * 0.75, Math.sin(i * 1.5) * (1 - u) * 0.2);
          }
        });

        pEnergy.forEach(function (m, i) {
          m.visible = true;
          var u = (t * 0.6 + i / 18) % 1;
          var ang = i * 2.1 + t;
          m.position.set(-0.45 + (i % 4) * 0.30 + Math.cos(ang) * 0.05, 0.14 + Math.sin(ang) * 0.05, Math.sin(i) * 0.15);
          m.scale.setScalar(0.5 + Math.sin(u * Math.PI) * 0.9);
        });

        L.push({ text: 'Stoma: Blue O₂ vs Orange CO₂', obj: aStoma, side: 'R', info: '<b>Blue dots (O₂)</b> enter the leaf cells where glucose produces <b>Gold Energy</b> and <b>Orange CO₂</b>.' });
      }

      if (isFlask) {
        var sFrac = c.seedResp / 100;
        var clearCol = new T.Color(0xb2ebf2), milkyCol = new T.Color(0xffffff);
        limeLiquid.material.color.copy(clearCol).lerp(milkyCol, c.milk / 100);
        limeLiquid.material.opacity = 0.35 + (c.milk / 100) * 0.60;
        mercuryCol.scale.y = Math.max(0.25, Math.min(1.15, (c.flaskTemp - 8) / 40));

        pO2.forEach(function (m, i) {
          m.visible = sFrac > 0.05;
          if (!m.visible) return;
          var u = (t * speed + i / 18) % 1;
          var ang = i * 2.1;
          m.position.set(Math.cos(ang) * (1 - u) * 0.28, 0.25 - u * 0.55, Math.sin(ang) * (1 - u) * 0.28);
        });

        pCO2.forEach(function (m, i) {
          m.visible = sFrac > 0.05;
          if (!m.visible) return;
          var u = (t * speed + i / 18) % 1;
          var ang = i * 2.4;
          m.position.set(-0.065 + Math.cos(ang) * (1 - u) * 0.22, -0.32 + u * 0.36, 0.02 + Math.sin(ang) * (1 - u) * 0.22);
        });

        pEnergy.forEach(function (m, i) {
          m.visible = sFrac > 0.05;
          if (!m.visible) return;
          var u = (t * 0.6 + i / 18) % 1;
          var ang = i * 1.9 + t;
          m.position.set(Math.cos(ang) * 0.24, -0.32 + u * 0.18, Math.sin(ang) * 0.24);
          m.scale.setScalar(0.5 + Math.sin(u * Math.PI) * 0.8);
        });

        L.push({ text: c.milk > 30 ? 'Limewater: Milky (Orange CO₂)' : 'Limewater: Clear', obj: aLime, side: 'L', info: '<b>Orange dots (CO₂)</b> released by live seeds dissolve in limewater and turn it <b>milky white</b>.' });
        L.push({ text: 'Seeds: Blue O₂ in (' + c.flaskTemp + '°C)', obj: aFlask, side: 'R', info: 'Live germinating seeds absorb <b>Blue O₂</b> and release <b>Gold Heat Energy</b> + <b>Orange CO₂</b>.' });
      }

      return {
        title: VIEW_MODE[v.view][0].split(' (')[0] + ' · Blue=O₂ · Orange=CO₂',
        size: 2.2,
        labels: L
      };
    }
  });
})();
