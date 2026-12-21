/* 10.1 How plants grow: effects of sunlight, water and soil minerals over time on photosynthesis, root growth and shoot development. */
(function () {
  'use strict';

  var LIGHT = {
    dark: ['Darkness (no sunlight)', 0.05],
    shade: ['Partial shade', 0.55],
    sun: ['Bright sunlight', 1.0]
  };

  function calc(v) {
    var l = LIGHT[v.light][1];
    var w = v.water / 10;
    var m = v.minerals / 10;
    var t = v.days / 30;

    // Limiting factor logic for photosynthesis (sunlight + water)
    var photo = Math.round(Math.min(l, Math.min(1, w * 1.15)) * 100);
    // Water stress (too dry or waterlogged)
    var waterOk = v.water >= 3 && v.water <= 8 ? 1 : v.water < 3 ? v.water / 3 : Math.max(0.3, 1 - (v.water - 8) * 0.35);
    // Growth score over time (etiolation stretches height in dark, but weak overall growth)
    var rate = (l * 0.45 + waterOk * 0.35 + m * 0.2) * (l < 0.1 ? 0.35 : 1);
    var height = +(2.0 + (l < 0.1 ? 0.55 : rate) * t * 28.0).toFixed(1);
    var rootLen = +(1.5 + (waterOk * 0.5 + m * 0.35 + l * 0.15) * t * 18.0).toFixed(1);
    var green = Math.round(Math.min(100, (l * 0.65 + m * 0.35) * 100));
    var health = Math.round(Math.min(100, photo * 0.4 + waterOk * 100 * 0.35 + green * 0.25));

    return {
      lName: LIGHT[v.light][0],
      lVal: l,
      photo: photo,
      waterOk: waterOk,
      height: height,
      rootLen: rootLen,
      green: green,
      health: health
    };
  }

  var pot, soil, stem, leaves = [], roots = [], sunMesh, sunRays = [], bubbles = [], waterDrops = [], co2Dots = [];
  var stemAnchor, rootAnchor, leafAnchor, sunAnchor;

  function makeLeafGeo(T) {
    var s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.08, 0.06, 0.16, 0.18, 0, 0.34);
    s.bezierCurveTo(-0.16, 0.18, -0.08, 0.06, 0, 0);
    var g = new T.ExtrudeGeometry(s, {
      depth: 0.008,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.004
    });
    g.rotateX(Math.PI / 2.4);
    return g;
  }

  function makePotGeo(T) {
    var pts = [
      new T.Vector2(0.0, 0.0),
      new T.Vector2(0.32, 0.0),
      new T.Vector2(0.42, 0.52),
      new T.Vector2(0.45, 0.52),
      new T.Vector2(0.45, 0.58),
      new T.Vector2(0.38, 0.58),
      new T.Vector2(0.30, 0.05),
      new T.Vector2(0.0, 0.05)
    ];
    return new T.LatheGeometry(pts, 32);
  }

  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Plants',
    title: 'How plants grow',
    intro: 'Plants make their own food in green leaves using <b>sunlight</b>, <b>water</b> and <b>carbon dioxide</b> (<b>photosynthesis</b>), while roots absorb water and minerals from the soil. Change the conditions to see how a young plant grows over 30 days.',
    tab2: 'Compare conditions',
    ctlTitle: 'Growing conditions',
    controls: [
      { id: 'light', label: 'Sunlight', options: Object.keys(LIGHT).map(function (k) { return [k, LIGHT[k][0]]; }), value: 'sun' },
      { id: 'water', label: 'Daily water', min: 0, max: 10, value: 6, fmt: function (x) { return x === 0 ? 'none' : x + ' units'; } },
      { id: 'minerals', label: 'Soil minerals', min: 1, max: 10, value: 7, fmt: function (x) { return x + ' / 10'; } },
      { id: 'days', label: 'Time elapsed', min: 1, max: 30, value: 15, fmt: function (x) { return x + (x === 1 ? ' day' : ' days'); } }
    ],
    calc: calc,
    readings: [
      ['Shoot height', function (v, c) { return c.height + ' cm'; }],
      ['Root length', function (v, c) { return c.rootLen + ' cm'; }],
      ['Photosynthesis', function (v, c) { return c.photo + '%'; }],
      ['Chlorophyll', function (v, c) { return c.green + '%'; }]
    ],
    state: function (v, c) {
      if (v.water === 0) return 'Without water, the plant wilts and photosynthesis stops.';
      if (v.water > 8) return 'Too much water blocks air in the soil and harms the roots.';
      if (v.light === 'dark') return 'In darkness, the stem grows tall, thin and pale searching for light.';
      return 'Healthy green leaves make food while roots anchor and feed the plant.';
    },
    equation: function (v, c) {
      return 'CO₂ + Water <span style="opacity:.75">──(Sunlight + Chlorophyll)──▶</span> Glucose + O₂ · Health ≈ ' + c.health + '%';
    },
    insight: function (v, c) {
      return v.light === 'dark'
        ? 'Without <strong>sunlight</strong>, chlorophyll cannot trap energy to make food. The seedling turns pale yellow and weak.'
        : v.water < 3
        ? 'Roots absorb <strong>water and minerals</strong> from the soil. When water is scarce, leaves droop to save moisture.'
        : v.minerals < 4
        ? '<strong>Soil minerals</strong> are needed to build chlorophyll and healthy new leaves and roots.'
        : '<strong>Stomata</strong> on leaves take in CO₂ and release oxygen while <strong>xylem</strong> carries water upward from roots.';
    },
    presets: {
      ideal: ['Healthy sunlight & water', { light: 'sun', water: 6, minerals: 8, days: 25 }],
      dark: ['Kept in a dark box', { light: 'dark', water: 6, minerals: 7, days: 20 }],
      dry: ['No water (drought)', { light: 'sun', water: 0, minerals: 7, days: 15 }],
      flood: ['Overwatered soil', { light: 'sun', water: 10, minerals: 6, days: 20 }]
    },
    task: 'Test all 4 presets from the dropdown and record each result to compare how light and water affect growth.',
    columns: [
      ['Sunlight', function (v) { return LIGHT[v.light][0].split(' (')[0]; }],
      ['Water', function (v) { return v.water; }],
      ['Days', function (v) { return v.days; }],
      ['Shoot', function (v, c) { return c.height + ' cm'; }],
      ['Roots', function (v, c) { return c.rootLen + ' cm'; }],
      ['Photo.', function (v, c) { return c.photo + '%'; }]
    ],
    chart: ['Overall plant health', function (v, c) { return c.health; }, 100],
    prompt: 'What happened to leaf colour and stem strength when the plant was kept in the dark? Why does a plant need both <strong>sunlight</strong> and <strong>water</strong> to produce oxygen?',
    aria: '3D see-through pot showing growing roots, stem, leaves and sunlight',

    scene: function (T, root, K) {
      var M = K.M;

      // Ground disc
      var floor = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.04, 48), M(0x28435e));
      floor.position.y = -1.15;
      root.add(floor);

      // Semi-transparent terracotta pot (LatheGeometry) so roots are visible inside
      pot = new T.Mesh(makePotGeo(T), M(0xc86d51, { transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide }));
      pot.position.y = -1.13;
      root.add(pot);

      // Translucent soil cylinder
      soil = new T.Mesh(new T.CylinderGeometry(0.37, 0.29, 0.46, 32), M(0x4e342e, { transparent: true, opacity: 0.42, depthWrite: false }));
      soil.position.y = -0.85;
      root.add(soil);

      // Procedural branching roots using TubeGeometry
      var rootGroup = new T.Group();
      rootGroup.position.y = -0.62;
      root.add(rootGroup);

      var rootPaths = [
        [new T.Vector3(0, 0, 0), new T.Vector3(0.02, -0.15, 0.01), new T.Vector3(-0.02, -0.32, 0.02), new T.Vector3(0.01, -0.46, -0.01)],
        [new T.Vector3(0, -0.06, 0), new T.Vector3(0.11, -0.18, 0.08), new T.Vector3(0.21, -0.33, 0.12)],
        [new T.Vector3(0, -0.09, 0), new T.Vector3(-0.12, -0.21, 0.07), new T.Vector3(-0.22, -0.36, 0.11)],
        [new T.Vector3(0, -0.12, 0), new T.Vector3(0.08, -0.25, -0.11), new T.Vector3(0.16, -0.39, -0.19)],
        [new T.Vector3(0, -0.15, 0), new T.Vector3(-0.09, -0.28, -0.10), new T.Vector3(-0.18, -0.41, -0.16)]
      ];
      rootPaths.forEach(function (pts, idx) {
        var curve = new T.CatmullRomCurve3(pts);
        var rad = idx === 0 ? 0.018 : 0.011;
        var mesh = new T.Mesh(new T.TubeGeometry(curve, 16, rad, 8, false), M(0xe6d5b8, { roughness: 0.8 }));
        rootGroup.add(mesh);
        roots.push(mesh);
      });

      rootAnchor = new T.Object3D();
      rootAnchor.position.set(-0.16, -0.92, 0.08);
      root.add(rootAnchor);

      // Stem (tapered cylinder anchored at soil top)
      var stemGeo = new T.CylinderGeometry(0.016, 0.028, 1, 16);
      stemGeo.translate(0, 0.5, 0);
      stem = new T.Mesh(stemGeo, M(0x4caf50, { roughness: 0.55 }));
      stem.position.y = -0.62;
      root.add(stem);

      stemAnchor = new T.Object3D();
      stemAnchor.position.set(0, -0.25, 0);
      root.add(stemAnchor);

      // Leaves (ExtrudeGeometry pairs attached along stem)
      var leafGeo = makeLeafGeo(T);
      for (var i = 0; i < 6; i++) {
        var pivot = new T.Group();
        var lMesh = new T.Mesh(leafGeo, M(0x43a047, { roughness: 0.45, side: T.DoubleSide }));
        pivot.add(lMesh);
        pivot.rotation.y = i * 2.1;
        root.add(pivot);
        leaves.push({ pivot: pivot, mesh: lMesh, frac: 0.25 + (i / 6) * 0.72 });
      }

      leafAnchor = new T.Object3D();
      root.add(leafAnchor);

      // Sun sphere + rays in upper right
      sunMesh = new T.Mesh(new T.SphereGeometry(0.16, 24, 16), new T.MeshBasicMaterial({ color: 0xffd54f }));
      sunMesh.position.set(0.72, 0.88, -0.2);
      root.add(sunMesh);

      for (var r = 0; r < 8; r++) {
        var ray = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.14, 8), new T.MeshBasicMaterial({ color: 0xffe082 }));
        var ang = (r / 8) * Math.PI * 2;
        ray.position.set(Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, 0);
        ray.rotation.z = ang - Math.PI / 2;
        sunMesh.add(ray);
        sunRays.push(ray);
      }

      sunAnchor = new T.Object3D();
      sunAnchor.position.set(0.72, 0.88, -0.2);
      root.add(sunAnchor);

      // Oxygen bubbles rising from leaves during photosynthesis
      for (var b = 0; b < 10; b++) {
        var bub = new T.Mesh(
          new T.SphereGeometry(0.018, 10, 8),
          M(0xb3e5fc, { transparent: true, opacity: 0.75, depthWrite: false })
        );
        root.add(bub);
        bubbles.push(bub);
      }

      // CO2 particles entering leaves from air
      for (var k = 0; k < 8; k++) {
        var co2 = new T.Mesh(
          new T.SphereGeometry(0.014, 8, 8),
          M(0xffcc80, { transparent: true, opacity: 0.7, depthWrite: false })
        );
        root.add(co2);
        co2Dots.push(co2);
      }

      // Water droplets absorbed into soil
      for (var w = 0; w < 8; w++) {
        var drop = new T.Mesh(
          new T.SphereGeometry(0.016, 8, 8),
          M(0x29b6f6, { transparent: true, opacity: 0.7, depthWrite: false })
        );
        root.add(drop);
        waterDrops.push(drop);
      }
    },

    frame: function (t, v, c, K) {
      var T = K.T;
      var L = [];

      // Shoot height & etiolation (tall & thin in darkness)
      var hScale = 0.22 + (c.height / 30) * 1.15;
      var thick = v.light === 'dark' ? 0.65 : 0.8 + (c.health / 100) * 0.4;
      stem.scale.set(thick, hScale, thick);

      // Wilt droop when water is too low or waterlogged
      var droop = (1 - c.waterOk) * 0.55;
      stem.rotation.z = Math.sin(t * 1.2) * 0.02 - droop * 0.35;

      // Chlorophyll color shift (pale yellow in dark/low minerals -> lush green)
      var pale = new T.Color(0xdce775);
      var lush = new T.Color(0x2e7d32);
      var leafCol = pale.clone().lerp(lush, c.green / 100);
      stem.material.color.copy(leafCol);

      // Root scale based on root length
      var rScale = 0.3 + (c.rootLen / 20) * 0.85;
      roots.forEach(function (rm) {
        rm.scale.set(rScale, rScale, rScale);
      });

      // Position & animate leaves along stem
      leaves.forEach(function (lf, idx) {
        var ly = -0.62 + hScale * lf.frac;
        var lx = -Math.sin(stem.rotation.z) * (hScale * lf.frac);
        lf.pivot.position.set(lx, ly, 0);
        var lSize = (0.35 + (c.height / 30) * 0.85) * (1 - lf.frac * 0.35) * (v.light === 'dark' ? 0.55 : 1);
        lf.mesh.scale.setScalar(Math.max(0.15, lSize));
        lf.mesh.material.color.copy(leafCol);
        lf.mesh.rotation.x = droop * 0.9 + Math.sin(t * 2 + idx) * 0.04;
      });

      leafAnchor.position.set(-Math.sin(stem.rotation.z) * (hScale * 0.75), -0.62 + hScale * 0.75, 0);
      stemAnchor.position.set(-Math.sin(stem.rotation.z) * (hScale * 0.4), -0.62 + hScale * 0.4, 0);

      // Sun brightness & rotation
      sunMesh.visible = v.light !== 'dark';
      sunMesh.scale.setScalar(v.light === 'sun' ? 1.05 : 0.72);
      sunMesh.rotation.z = t * 0.35;
      sunRays.forEach(function (ray, idx) {
        ray.scale.y = 0.85 + 0.25 * Math.sin(t * 3 + idx);
      });

      // Soil moisture tint
      soil.material.color.setHex(v.water === 0 ? 0x8d6e63 : v.water > 8 ? 0x261815 : 0x4e342e);

      // Oxygen bubbles rising & CO2 entering leaves when photosynthesis > 15%
      var showGas = c.photo > 15;
      bubbles.forEach(function (b, i) {
        b.visible = showGas;
        if (!showGas) return;
        var speed = 0.15 + (c.photo / 100) * 0.35;
        var u = (t * speed + i / 10) % 1;
        var ang = i * 1.9;
        var rad = 0.12 + (i % 3) * 0.07;
        b.position.set(
          leafAnchor.position.x + Math.cos(ang + t) * rad,
          leafAnchor.position.y + u * 0.55,
          Math.sin(ang + t) * rad
        );
        b.scale.setScalar(0.5 + Math.sin(u * Math.PI) * 0.7);
        b.material.opacity = 0.8 * (1 - u);
      });

      co2Dots.forEach(function (d, i) {
        d.visible = showGas;
        if (!showGas) return;
        var speed = 0.18 + (c.photo / 100) * 0.3;
        var u = (t * speed + i / 8) % 1;
        var ang = i * 2.4;
        var rad = (1 - u) * 0.48;
        d.position.set(
          leafAnchor.position.x + Math.cos(ang) * rad,
          leafAnchor.position.y + (1 - u) * 0.18,
          Math.sin(ang) * rad
        );
        d.material.opacity = 0.75 * Math.sin(u * Math.PI);
      });

      // Water droplets moving into soil
      var showWater = v.water > 0;
      waterDrops.forEach(function (d, i) {
        d.visible = showWater;
        if (!showWater) return;
        var speed = 0.25 + (v.water / 10) * 0.5;
        var u = (t * speed + i / 8) % 1;
        var ang = (i / 8) * Math.PI * 2;
        d.position.set(Math.cos(ang) * 0.22, -0.35 - u * 0.32, Math.sin(ang) * 0.22);
        d.material.opacity = 0.75 * (1 - u);
      });

      // Callout labels
      if (v.light !== 'dark') {
        L.push({
          text: 'Sunlight (' + Math.round(c.lVal * 100) + '%)',
          obj: sunAnchor,
          side: 'R',
          info: '<b>Sunlight</b> provides the energy needed by green leaves to combine carbon dioxide and water into food.'
        });
      }
      L.push({
        text: 'Leaves: O₂ & food (' + c.photo + '%)',
        obj: leafAnchor,
        side: 'L',
        info: '<b>Leaves</b> contain green <b>chlorophyll</b> and tiny pores called <b>stomata</b> that take in CO₂ and release oxygen.'
      });
      L.push({
        text: 'Stem: ' + c.height + ' cm',
        obj: stemAnchor,
        side: 'R',
        info: 'The <b>stem</b> supports the leaves toward sunlight and transports water upward through <b>xylem</b> tubes.'
      });
      L.push({
        text: 'Roots: ' + c.rootLen + ' cm',
        obj: rootAnchor,
        side: 'L',
        info: '<b>Roots</b> anchor the plant in the soil and absorb <b>water</b> and dissolved <b>minerals</b>.'
      });

      return {
        title: c.lName + ' · ' + v.days + (v.days === 1 ? ' day' : ' days'),
        size: 2.4,
        labels: L
      };
    }
  });
})();
