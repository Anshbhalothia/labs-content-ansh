/* 10.4 Transport of water and minerals: root hair absorption, xylem upward conduction, transpiration pull, and NCERT colored-water twig experiment. */
(function () {
  'use strict';

  var DYE_MODE = {
    clear: ['Clear water + soil minerals', 0x29b6f6, 0x4fc3f7, 0x66bb6a],
    red: ['Red ink / dye water (NCERT test)', 0xe53935, 0xff5252, 0xef5350],
    blue: ['Blue food-color water (NCERT test)', 0x1e88e5, 0x448aff, 0x42a5f5]
  };

  function calc(v) {
    var soil = v.soil / 100;
    var sun = v.sun / 100;
    var wind = v.wind / 100;
    var timeHr = v.hours;

    // Transpiration pull increases with sunlight/warmth and wind, provided soil has water
    var transp = Math.round(Math.min(100, (0.25 + sun * 0.45 + wind * 0.30) * (soil > 0.05 ? 1 : 0.15) * 100));
    // Upward xylem flow speed (cm/hr illustrative)
    var xylemSpeed = +(soil * (0.3 + sun * 0.45 + wind * 0.35) * 18.0).toFixed(1);
    // Height reached by water/dye up the 24 cm twig over elapsed hours
    var riseCm = +Math.min(24.0, xylemSpeed * (timeHr / 3.0) * 1.4).toFixed(1);
    var leafStain = Math.round((riseCm / 24.0) * 100);
    var turgor = soil < 0.2 ? Math.round(soil * 250) : Math.min(100, Math.round(65 + soil * 35 - (transp > 85 && soil < 0.45 ? 25 : 0)));

    return {
      dyeName: DYE_MODE[v.dye][0],
      waterHex: DYE_MODE[v.dye][1],
      ionHex: DYE_MODE[v.dye][2],
      veinHex: DYE_MODE[v.dye][3],
      transp: transp,
      xylemSpeed: xylemSpeed,
      riseCm: riseCm,
      leafStain: leafStain,
      turgor: turgor
    };
  }

  var beakerWater, xylemColumns = [], stemOuter, leaves = [], leafVeins = [], vaporDrops = [];
  var xylemParticles = [], mineralIons = [], rootHairs = [], rootWaterDots = [];
  var rootAnchor, xylemAnchor, leafAnchor, vaporAnchor, beakerAnchor;

  function makeBeakerGeo(T) {
    var pts = [
      [0.0, 0.0], [0.33, 0.0], [0.35, 0.03], [0.35, 0.62], [0.38, 0.66],
      [0.365, 0.665], [0.335, 0.62], [0.335, 0.035], [0.0, 0.035]
    ].map(function (p) { return new T.Vector2(p[0], p[1]); });
    return new T.LatheGeometry(pts, 56);
  }

  function makeLeafGeo(T) {
    var s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.055, 0.035, 0.145, 0.11, 0.125, 0.22);
    s.bezierCurveTo(0.105, 0.30, 0.04, 0.36, 0, 0.40);
    s.bezierCurveTo(-0.04, 0.36, -0.105, 0.30, -0.125, 0.22);
    s.bezierCurveTo(-0.145, 0.11, -0.055, 0.035, 0, 0);
    var g = new T.ExtrudeGeometry(s, {
      depth: 0.004, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.004, bevelThickness: 0.003
    });
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setZ(i, z - Math.pow(y / 0.40, 1.85) * 0.075 + Math.abs(x) * 0.22);
    }
    g.computeVertexNormals();
    g.rotateX(Math.PI / 2.55);
    return g;
  }

  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Plants',
    title: 'Transport of water and minerals',
    intro: 'Roots absorb <b>water and dissolved minerals</b> from the soil through delicate <b>root hairs</b>. Narrow tube-like <b>xylem vessels</b> then carry this water upward through the stem into the leaves, pulled by <b>transpiration</b> (evaporation of water vapor from stomata).',
    tab2: 'Test transpiration pull',
    ctlTitle: 'Transport & environment controls',
    controls: [
      { id: 'dye', label: 'Water tracer (NCERT activity)', options: Object.keys(DYE_MODE).map(function (k) { return [k, DYE_MODE[k][0]]; }), value: 'red' },
      { id: 'soil', label: 'Soil / beaker water level', min: 0, max: 100, step: 5, value: 85, fmt: function (x) { return x === 0 ? '0% (dry)' : x + '%'; } },
      { id: 'sun', label: 'Sunlight & warmth', min: 0, max: 100, step: 5, value: 80, fmt: function (x) { return x + '%'; } },
      { id: 'wind', label: 'Airflow / breeze', min: 0, max: 100, step: 5, value: 60, fmt: function (x) { return x + '%'; } },
      { id: 'hours', label: 'Time elapsed', min: 1, max: 6, step: 1, value: 4, fmt: function (x) { return x + (x === 1 ? ' hour' : ' hours'); } }
    ],
    calc: calc,
    readings: [
      ['Xylem flow speed', function (v, c) { return c.xylemSpeed + ' cm/h'; }],
      ['Water / dye rise', function (v, c) { return c.riseCm + ' / 24 cm'; }],
      ['Transpiration pull', function (v, c) { return c.transp + '%'; }],
      ['Leaf vein coloring', function (v, c) { return v.dye === 'clear' ? 'Hydrated (' + c.turgor + '%)' : c.leafStain + '% stained'; }]
    ],
    state: function (v, c) {
      if (v.soil === 0) return 'Without soil water, xylem vessels run dry and the leaves droop and wilt.';
      if (c.transp > 70) return 'Strong transpiration from the leaves creates suction that pulls water and minerals rapidly up the xylem.';
      if (c.transp < 35) return 'Cool, still air slows evaporation from leaves, so upward xylem transport is gentle.';
      return 'Root hairs absorb water and minerals, feeding continuous upward flow through xylem tubes.';
    },
    equation: function (v, c) {
      return 'Soil Water + Minerals ──(Root Hairs)──▶ Xylem Vessels ──(Transpiration Pull)──▶ Leaves & Stomata';
    },
    insight: function (v, c) {
      return v.dye !== 'clear'
        ? 'In the <strong>NCERT colored-water activity</strong>, red or blue dye travels strictly inside the narrow <strong>xylem tubes</strong>, staining the stem strands and leaf veins without coloring the surrounding tissue.'
        : v.soil < 20
        ? '<strong>Root hairs</strong> dramatically increase the surface area of roots to absorb water. When soil dries out, water pressure drops and leaves wilt.'
        : '<strong>Transpiration</strong> (evaporation of water vapor through stomata) acts like a suction pump, pulling water and minerals upward from the roots.';
    },
    presets: {
      redInk: ['NCERT red ink experiment (4 hrs)', { dye: 'red', soil: 90, sun: 85, wind: 65, hours: 4 }],
      sunnyWind: ['Hot & breezy day (Fast pull)', { dye: 'clear', soil: 90, sun: 100, wind: 95, hours: 5 }],
      humidNight: ['Cool & dark (Slow transpiration)', { dye: 'red', soil: 85, sun: 0, wind: 5, hours: 3 }],
      drought: ['Dry soil (Wilting plant)', { dye: 'clear', soil: 5, sun: 80, wind: 60, hours: 4 }]
    },
    task: 'Try the "NCERT red ink experiment" and compare it with "Cool & dark" to see how sunlight and airflow drive upward xylem pull.',
    columns: [
      ['Tracer', function (v) { return v.dye === 'red' ? 'Red dye' : v.dye === 'blue' ? 'Blue dye' : 'Clear'; }],
      ['Soil H₂O', function (v) { return v.soil + '%'; }],
      ['Sun / Wind', function (v) { return v.sun + '% / ' + v.wind + '%'; }],
      ['Flow', function (v, c) { return c.xylemSpeed + ' cm/h'; }],
      ['Rise', function (v, c) { return c.riseCm + ' cm'; }],
      ['Pull', function (v, c) { return c.transp + '%'; }]
    ],
    chart: ['Upward xylem flow speed (cm/h)', function (v, c) { return c.xylemSpeed; }, 20],
    prompt: 'Why did the <strong>red dye</strong> rise much higher in 4 hours during bright sunlight and breeze than in cool darkness? How do <strong>root hairs</strong> help the plant absorb water?',
    aria: '3D glass beaker with cut-away stem showing xylem vessels, root hair soil absorption zone, and leaf transpiration vapor',

    scene: function (T, root, K) {
      var M = K.M;

      // Pedestal disc
      var stage = new T.Mesh(new T.CylinderGeometry(1.22, 1.28, 0.045, 64), M(0x1b324b, { roughness: 0.75 }));
      stage.position.y = -1.14;
      root.add(stage);

      // 1. Glass Beaker with Colored Water & Minerals (Right-center)
      var beakerGroup = new T.Group();
      beakerGroup.position.set(0.22, -1.11, 0.04);
      root.add(beakerGroup);

      var beakerGlass = new T.Mesh(makeBeakerGeo(T), M(0xdbeafe, {
        transparent: true, opacity: 0.28, depthWrite: false, roughness: 0.15, side: T.DoubleSide
      }));
      beakerGroup.add(beakerGlass);

      // Graduation tick rings on beaker
      [0.18, 0.34, 0.50].forEach(function (ry) {
        var tick = new T.Mesh(new T.TorusGeometry(0.352, 0.003, 6, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
        tick.rotation.x = Math.PI / 2;
        tick.position.y = ry;
        beakerGroup.add(tick);
      });

      var waterGeo = new T.CylinderGeometry(0.33, 0.33, 0.52, 48);
      waterGeo.translate(0, 0.26, 0);
      beakerWater = new T.Mesh(waterGeo, M(0xe53935, { transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.2 }));
      beakerWater.position.y = 0.036;
      beakerGroup.add(beakerWater);

      beakerAnchor = new T.Object3D();
      beakerAnchor.position.set(0.56, -0.82, 0.04);
      root.add(beakerAnchor);

      // 2. Cut-away Plant Stem with 4 Distinct Hollow Xylem Tubes
      var shootGroup = new T.Group();
      shootGroup.position.set(0.22, -1.04, 0.04);
      root.add(shootGroup);

      // Semi-transparent outer cortex cylinder (cut open in front so xylem tubes shine through)
      var cortexGeo = new T.CylinderGeometry(0.052, 0.062, 1.48, 32, 1, true, Math.PI * 0.35, Math.PI * 1.45);
      cortexGeo.translate(0, 0.74, 0);
      stemOuter = new T.Mesh(cortexGeo, M(0x43a047, { transparent: true, opacity: 0.48, side: T.DoubleSide, roughness: 0.5 }));
      shootGroup.add(stemOuter);

      // 4 internal Xylem Vessels rising from water into upper stem
      var tubeOffsets = [[-0.02, 0.015], [0.02, 0.015], [-0.018, -0.018], [0.018, -0.018]];
      var xTubeGeo = new T.CylinderGeometry(0.0085, 0.010, 1.46, 14);
      xTubeGeo.translate(0, 0.73, 0);
      tubeOffsets.forEach(function (off) {
        var xt = new T.Mesh(xTubeGeo, M(0xff5252, { transparent: true, opacity: 0.72, roughness: 0.25 }));
        xt.position.set(off[0], 0, off[1]);
        shootGroup.add(xt);
        xylemColumns.push(xt);
      });

      xylemAnchor = new T.Object3D();
      xylemAnchor.position.set(0.28, -0.15, 0.08);
      root.add(xylemAnchor);

      // 3. Crown of 8 Leaves with Veins that Stain with Dye
      var lg = makeLeafGeo(T);
      var petGeo = new T.CylinderGeometry(0.0045, 0.007, 0.08, 8);
      petGeo.rotateX(Math.PI / 2.55);
      petGeo.translate(0, 0.012, 0.035);
      var midGeo = new T.CylinderGeometry(0.0018, 0.0045, 0.32, 8);
      midGeo.rotateX(Math.PI / 2.5);
      midGeo.translate(0, 0.022, 0.175);

      for (var i = 0; i < 8; i++) {
        var pv = new T.Group();
        pv.position.set(0.22, -0.12 + (i / 8) * 0.62, 0.04);
        pv.rotation.y = i * 2.39996;

        var bladeMat = M(0x2e7d32, { roughness: 0.4, side: T.DoubleSide });
        var veinMat = M(0x81c784, { roughness: 0.45 });

        var pet = new T.Mesh(petGeo, veinMat);
        var blade = new T.Mesh(lg, bladeMat);
        blade.position.set(0, 0.02, 0.06);
        var mid = new T.Mesh(midGeo, veinMat);

        var unit = new T.Group();
        unit.add(pet);
        unit.add(blade);
        unit.add(mid);
        pv.add(unit);
        root.add(pv);

        leaves.push({ pivot: pv, unit: unit, blade: blade, vein: veinMat, heightFrac: i / 8 });
      }

      leafAnchor = new T.Object3D();
      leafAnchor.position.set(0.42, 0.42, 0.12);
      root.add(leafAnchor);

      vaporAnchor = new T.Object3D();
      vaporAnchor.position.set(0.22, 0.86, 0.04);
      root.add(vaporAnchor);

      // 4. Magnified Root-Hair Soil Absorption Inset (Left side)
      var rootInset = new T.Group();
      rootInset.position.set(-0.56, -0.35, 0.12);
      root.add(rootInset);

      var lensRing = new T.Mesh(new T.TorusGeometry(0.28, 0.009, 14, 56), M(0x90caf9, { roughness: 0.3 }));
      rootInset.add(lensRing);
      var lensBg = new T.Mesh(new T.CircleGeometry(0.278, 56), M(0x261a14, { transparent: true, opacity: 0.88, side: T.DoubleSide }));
      lensBg.position.z = -0.005;
      rootInset.add(lensBg);

      // Soil mineral grains around root hairs
      for (var sg = 0; sg < 16; sg++) {
        var angS = (sg / 16) * Math.PI * 2;
        var radS = 0.16 + (sg % 3) * 0.035;
        var grain = new T.Mesh(new T.DodecahedronGeometry(0.024 + (sg % 2) * 0.008, 0), M(sg % 2 === 0 ? 0x6d4c41 : 0x8d6e63, { roughness: 0.9 }));
        grain.position.set(Math.cos(angS) * radS, Math.sin(angS) * radS, 0.008);
        rootInset.add(grain);
      }

      // Central main root cylinder with inner xylem core
      var mainRoot = new T.Mesh(new T.CylinderGeometry(0.048, 0.036, 0.44, 24), M(0xd7ccc8, { transparent: true, opacity: 0.55, depthWrite: false }));
      mainRoot.position.z = 0.01;
      rootInset.add(mainRoot);

      var rootXylemCore = new T.Mesh(new T.CylinderGeometry(0.016, 0.012, 0.44, 16), M(0x4fc3f7, { roughness: 0.3 }));
      rootXylemCore.position.z = 0.01;
      rootInset.add(rootXylemCore);

      // 8 Tubular Root Hairs extending outward into soil spaces
      [-0.14, -0.06, 0.03, 0.12].forEach(function (hy, idx) {
        [-1, 1].forEach(function (dir) {
          var curve = new T.CatmullRomCurve3([
            new T.Vector3(dir * 0.04, hy, 0.01),
            new T.Vector3(dir * 0.11, hy + (idx % 2 === 0 ? 0.02 : -0.02), 0.012),
            new T.Vector3(dir * 0.19, hy + (idx % 2 === 0 ? -0.01 : 0.025), 0.01)
          ]);
          var rh = new T.Mesh(new T.TubeGeometry(curve, 12, 0.0065, 8, false), M(0xf5f5f5, { roughness: 0.5 }));
          rootInset.add(rh);
          rootHairs.push(rh);
        });
      });

      // Connector beam from root inset to base of shoot
      var rConn = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.56, 8), new T.MeshBasicMaterial({ color: 0x90caf9, transparent: true, opacity: 0.6 }));
      rConn.position.set(-0.18, -0.62, 0.08);
      rConn.rotation.z = 0.92;
      root.add(rConn);

      rootAnchor = new T.Object3D();
      rootAnchor.position.set(-0.56, -0.04, 0.12);
      root.add(rootAnchor);

      // 5. Particle Pools: Xylem Water Droplets, Dissolved Mineral Ions, Root Hair Osmosis Dots, Transpiration Vapor
      for (var xp = 0; xp < 16; xp++) {
        var xd = new T.Mesh(new T.SphereGeometry(0.010, 8, 8), new T.MeshBasicMaterial({ color: 0xff5252 }));
        root.add(xd);
        xylemParticles.push(xd);
      }
      for (var mi = 0; mi < 12; mi++) {
        var ion = new T.Mesh(new T.OctahedronGeometry(0.011, 0), new T.MeshBasicMaterial({ color: 0xffd54f }));
        root.add(ion);
        mineralIons.push(ion);
      }
      for (var rw = 0; rw < 12; rw++) {
        var rdot = new T.Mesh(new T.SphereGeometry(0.009, 8, 8), new T.MeshBasicMaterial({ color: 0x4fc3f7 }));
        rootInset.add(rdot);
        rootWaterDots.push(rdot);
      }
      for (var vp = 0; vp < 14; vp++) {
        var vap = new T.Mesh(new T.SphereGeometry(0.016, 10, 8), M(0xe1f5fe, { transparent: true, opacity: 0.75, depthWrite: false }));
        root.add(vap);
        vaporDrops.push(vap);
      }
    },

    frame: function (t, v, c, K) {
      var T = K.T, L = [];
      var soilFrac = v.soil / 100;
      var riseFrac = c.riseCm / 24.0;

      // Beaker water height & tracer color
      beakerWater.visible = v.soil > 2;
      beakerWater.scale.y = Math.max(0.05, soilFrac);
      beakerWater.material.color.setHex(c.waterHex);

      // Xylem tube tinting as water/dye climbs up
      xylemColumns.forEach(function (xt) {
        xt.material.color.setHex(c.waterHex);
        xt.material.opacity = 0.25 + soilFrac * 0.55;
      });

      // Leaf hydration (droop when dry) & vein staining with colored water
      var droop = soilFrac < 0.25 ? (0.25 - soilFrac) * 2.2 : 0;
      var healthyGreen = new T.Color(0x2e7d32);
      var wiltedOlive = new T.Color(0x827717);
      var leafBodyCol = wiltedOlive.clone().lerp(healthyGreen, Math.min(1, soilFrac * 2.5));
      var baseVeinCol = new T.Color(0x81c784);
      var dyeVeinCol = new T.Color(c.veinHex);

      leaves.forEach(function (lf, idx) {
        lf.blade.material.color.copy(leafBodyCol);
        // Dye stains lower leaves first, then top leaves as riseFrac reaches 1.0
        var localStain = v.dye === 'clear' ? 0 : Math.max(0, Math.min(1, (riseFrac - lf.heightFrac * 0.55) * 2.2));
        lf.vein.color.copy(baseVeinCol).lerp(dyeVeinCol, localStain);
        lf.unit.rotation.x = droop * 0.85 + Math.sin(t * 2.2 + idx) * 0.04;
      });

      // Upward Xylem water + golden mineral ions moving inside the stem
      var activeFlow = v.soil > 2 && c.xylemSpeed > 0.2;
      var flowRate = 0.12 + (c.xylemSpeed / 18.0) * 0.45;
      var maxClimb = 1.44 * Math.max(0.15, riseFrac);

      xylemParticles.forEach(function (xd, i) {
        xd.visible = activeFlow;
        if (!activeFlow) return;
        xd.material.color.setHex(c.waterHex);
        var u = (t * flowRate + i / 16) % 1;
        var colIdx = i % 4;
        var ox = colIdx % 2 === 0 ? -0.018 : 0.018;
        var oz = colIdx < 2 ? 0.015 : -0.018;
        xd.position.set(0.22 + ox, -1.02 + u * maxClimb, 0.04 + oz);
      });

      mineralIons.forEach(function (ion, i) {
        ion.visible = activeFlow;
        if (!activeFlow) return;
        var u = (t * flowRate * 0.92 + i / 12) % 1;
        var ang = i * 1.6;
        ion.position.set(0.22 + Math.cos(ang) * 0.014, -1.02 + u * maxClimb, 0.04 + Math.sin(ang) * 0.014);
        ion.rotation.y = t * 2 + i;
      });

      // Root hair osmosis animation inside left inset
      rootWaterDots.forEach(function (rd, i) {
        rd.visible = v.soil > 2;
        if (v.soil <= 2) return;
        rd.material.color.setHex(c.ionHex);
        var u = (t * (0.2 + soilFrac * 0.4) + i / 12) % 1;
        var side = i % 2 === 0 ? 1 : -1;
        var rowY = -0.14 + (i % 4) * 0.085;
        // Move inward along root hair (0..0.6) then upward into root xylem (0.6..1.0)
        if (u < 0.6) {
          var p1 = u / 0.6;
          rd.position.set(side * (0.21 - p1 * 0.19), rowY, 0.018);
        } else {
          var p2 = (u - 0.6) / 0.4;
          rd.position.set(0, rowY + p2 * (0.22 - rowY), 0.018);
        }
      });

      // Transpiration water vapor rising from leaves
      var showVapor = v.soil > 2 && c.transp > 10;
      vaporDrops.forEach(function (vp, i) {
        vp.visible = showVapor;
        if (!showVapor) return;
        var u = (t * (0.16 + (c.transp / 100) * 0.42) + i / 14) % 1;
        var ang = i * 1.9, rad = 0.08 + (i % 4) * 0.07;
        vp.position.set(
          0.22 + Math.cos(ang + t * 0.7) * rad,
          0.35 + u * 0.62,
          0.04 + Math.sin(ang + t * 0.7) * rad
        );
        vp.scale.setScalar(0.45 + Math.sin(u * Math.PI) * 0.75);
        vp.material.opacity = 0.75 * (1 - u);
      });

      L.push({
        text: 'Transpiration pull (' + c.transp + '%)',
        obj: vaporAnchor,
        side: 'R',
        info: '<b>Transpiration</b> evaporates water vapor through leaf stomata, creating a suction pull that draws water upward.'
      });
      L.push({
        text: v.dye === 'clear' ? 'Leaf veins (hydrated)' : 'Leaf veins: ' + c.leafStain + '% stained',
        obj: leafAnchor,
        side: 'R',
        info: 'Water and dissolved minerals reach the leaves through branching <b>xylem veins</b>, keeping leaves firm and upright.'
      });
      L.push({
        text: 'Xylem vessels (' + c.xylemSpeed + ' cm/h)',
        obj: xylemAnchor,
        side: 'R',
        info: '<b>Xylem</b> forms continuous narrow pipelines from roots to leaves for upward transport of water and minerals.'
      });
      L.push({
        text: 'Root hairs (Soil H₂O: ' + v.soil + '%)',
        obj: rootAnchor,
        side: 'L',
        info: '<b>Root hairs</b> increase root surface area to absorb water and dissolved <b>mineral salts</b> from between soil particles.'
      });
      L.push({
        text: v.dye === 'clear' ? 'Water + minerals' : 'Colored tracer solution',
        obj: beakerAnchor,
        side: 'L',
        info: 'Placing a cut shoot in <b>colored water</b> demonstrates that water rises specifically through the <b>xylem</b> strands.'
      });

      return {
        title: 'Water rise: ' + c.riseCm + ' cm · Flow: ' + c.xylemSpeed + ' cm/h',
        size: 2.45,
        labels: L
      };
    }
  });
})();
