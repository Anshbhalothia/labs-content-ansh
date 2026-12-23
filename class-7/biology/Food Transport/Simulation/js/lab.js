/* 10.7 Transport of food in plants (Translocation): bidirectional phloem flow from source leaves to sinks, sieve plates, and girdling experiment. */
(function () {
  'use strict';

  var VIEW_MODE = {
    plant360: ['1. Full Plant 360° (Source Leaves → Sinks)', 0],
    phloemZoom: ['2. Magnified Phloem Sieve Tube & Sieve Plate', 1]
  };

  var STEM_COND = {
    intact: ['Intact stem (Normal phloem)', 1.0],
    girdled: ['Bark/Phloem ring removed (Girdling test)', 0.0]
  };

  function calc(v) {
    var sun = v.sun / 100;
    var sinkDemand = v.sink / 100;
    var isIntact = v.stem === 'intact';

    var sugarMade = Math.round(sun * 100);
    var flowRate = Math.round(Math.min(100, (0.25 + sun * 0.75) * (0.35 + sinkDemand * 0.65) * 100));
    var rootFood = isIntact ? Math.round(flowRate * 0.92) : 0;
    var topBudFood = Math.round(flowRate * 0.88);
    var swellPct = !isIntact && sugarMade > 25 ? Math.round(sugarMade * 0.95) : 0;

    return {
      isIntact: isIntact,
      sugarMade: sugarMade,
      flowRate: flowRate,
      rootFood: rootFood,
      topBudFood: topBudFood,
      swellPct: swellPct
    };
  }

  var plantGroup, phloemZoomGroup, stemSwelling, girdleGap;
  var sugarDown = [], sugarUp = [], xylemWater = [], sieveDots = [];
  var aLeafSource, aBudSink, aRootSink, aGirdle, aSievePlate, aCompanion, legendBox;

  function createLeafTexture(T) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    var grd = ctx.createRadialGradient(256, 280, 20, 256, 256, 270);
    grd.addColorStop(0, '#2e7d32');
    grd.addColorStop(1, '#144418');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(197, 225, 165, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(256, 512); ctx.lineTo(256, 10); ctx.stroke();
    for (var y = 60; y < 470; y += 52) {
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(256, y); ctx.quadraticCurveTo(150, y - 22, 45, y - 55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(256, y); ctx.quadraticCurveTo(362, y - 22, 467, y - 55); ctx.stroke();
    }
    return new T.CanvasTexture(cv);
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
    g.rotateX(Math.PI / 2.45);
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
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Plants',
    title: 'Transport of food in plants (Phloem & Translocation)',
    intro: 'Green leaves (<b>sources</b>) manufacture soluble sugar (<b>glucose/sucrose</b>) during photosynthesis. Living <b>phloem</b> tubes transport this food <b>both upward and downward</b> (<b>translocation</b>) to growing buds, flowers, and roots (<b>sinks</b>). Rotate 360° or zoom into a perforated <b>sieve plate</b>.',
    tab2: 'Compare translocation tests',
    ctlTitle: 'Phloem & Source-Sink Controls',
    controls: [
      { id: 'view', label: '3D Model View', options: Object.keys(VIEW_MODE).map(function (k) { return [k, VIEW_MODE[k][0]]; }), value: 'plant360' },
      { id: 'stem', label: 'Stem Phloem Condition', options: Object.keys(STEM_COND).map(function (k) { return [k, STEM_COND[k][0]]; }), value: 'intact' },
      { id: 'sun', label: 'Leaf Photosynthesis (Source)', min: 0, max: 100, step: 5, value: 90, fmt: function (x) { return x === 0 ? '0% (dark)' : x + '%'; } },
      { id: 'sink', label: 'Bud & Root Growth Demand', min: 10, max: 100, step: 5, value: 80, fmt: function (x) { return x + '%'; } }
    ],
    calc: calc,
    readings: [
      ['Phloem translocation', function (v, c) { return c.flowRate + '%'; }],
      ['Food to upper bud', function (v, c) { return c.topBudFood + '% (Upward)'; }],
      ['Food to roots', function (v, c) { return c.isIntact ? c.rootFood + '% (Downward)' : '0% (Blocked by cut)'; }],
      ['Stem status', function (v, c) { return c.isIntact ? 'Healthy two-way flow' : 'Swollen above ring (' + c.swellPct + '%)'; }]
    ],
    state: function (v, c) {
      if (!c.isIntact) return 'Removing the outer phloem ring blocks downward sugar flow—food piles up and swells the stem above the cut!';
      if (v.sun === 0) return 'Without sunlight, leaves stop making sugar, so phloem translocation slows to a halt.';
      return 'Living phloem sieve tubes carry golden sugar both UP to the growing flower bud and DOWN to the roots.';
    },
    equation: function (v, c) {
      return 'Leaf Glucose (Source) ──(Living Phloem Sieve Tubes: Up & Down)──▶ Buds, Fruits & Roots (Sinks)';
    },
    insight: function (v, c) {
      return !c.isIntact
        ? '<strong>Girdling Proof:</strong> Because <strong>phloem</strong> lies near the outer bark while <strong>xylem</strong> sits deeper inside, removing a bark ring stops downward food transport without immediately stopping upward water flow.'
        : '<strong>Key Difference:</strong> <strong>Xylem</strong> carries water <em>only upward</em> in dead vessels, whereas <strong>phloem</strong> carries prepared food <em>both upward and downward</em> through living sieve tubes.';
    },
    presets: {
      normal: ['Normal Two-Way Phloem Flow', { view: 'plant360', stem: 'intact', sun: 90, sink: 85 }],
      girdled: ['Girdling Experiment (Phloem Blocked)', { view: 'plant360', stem: 'girdled', sun: 95, sink: 85 }],
      sieve: ['Magnified Sieve Plate & Companion Cell', { view: 'phloemZoom', stem: 'intact', sun: 90, sink: 85 }],
      dark: ['Darkness (No Leaf Sugar Made)', { view: 'plant360', stem: 'intact', sun: 0, sink: 75 }]
    },
    task: 'Compare "Normal Two-Way Phloem Flow" with the "Girdling Experiment" to see why the stem swells above the cut ring.',
    columns: [
      ['Stem', function (v) { return v.stem === 'intact' ? 'Intact' : 'Girdled'; }],
      ['Source Sun', function (v) { return v.sun + '%'; }],
      ['Sink Demand', function (v) { return v.sink + '%'; }],
      ['Upward Food', function (v, c) { return c.topBudFood + '%'; }],
      ['Downward Food', function (v, c) { return c.rootFood + '%'; }],
      ['Flow Rate', function (v, c) { return c.flowRate + '%'; }]
    ],
    chart: ['Phloem translocation rate (%)', function (v, c) { return c.flowRate; }, 100],
    prompt: 'In the <strong>Girdling Experiment</strong>, why did golden sugar accumulate and cause swelling <em>above</em> the removed ring while the roots received 0% food? How does phloem flow direction differ from xylem?',
    aria: '360-degree floating plant showing bidirectional phloem food transport and magnified sieve plate cutaway',

    scene: function (T, root, K) {
      var M = K.M;
      ensureLegend();
      var leafTex = createLeafTexture(T);

      // =========================================================
      // GROUP 1: FLOATING 360° PLANT (NO BOTTOM PLATE)
      // =========================================================
      plantGroup = new T.Group();
      root.add(plantGroup);

      // Semi-transparent outer cortex & inner xylem core so golden phloem tubes shine inside
      var upperStem = new T.Mesh(new T.CylinderGeometry(0.026, 0.036, 0.55, 24), M(0x558b2f, { transparent: true, opacity: 0.42, depthWrite: false }));
      upperStem.position.y = 0.62;
      plantGroup.add(upperStem);

      var lowerStem = new T.Mesh(new T.CylinderGeometry(0.036, 0.046, 0.52, 24), M(0x558b2f, { transparent: true, opacity: 0.42, depthWrite: false }));
      lowerStem.position.y = -0.02;
      plantGroup.add(lowerStem);

      // Central blue Xylem water core (stays intact even when outer phloem is girdled!)
      var xylemCore = new T.Mesh(new T.CylinderGeometry(0.011, 0.016, 1.15, 16), M(0x29b6f6, { transparent: true, opacity: 0.65 }));
      xylemCore.position.y = 0.30;
      plantGroup.add(xylemCore);

      // Middle ring zone (shows bark/phloem removal gap in Girdling Experiment)
      girdleGap = new T.Mesh(new T.CylinderGeometry(0.035, 0.036, 0.12, 24), M(0x6d4c41, { transparent: true, opacity: 0.55 }));
      girdleGap.position.y = 0.29;
      plantGroup.add(girdleGap);

      // Bulging stem tissue above the girdle cut where sugar accumulates
      stemSwelling = new T.Mesh(new T.SphereGeometry(0.056, 20, 16), M(0xffb300, { transparent: true, opacity: 0.65, roughness: 0.4 }));
      stemSwelling.scale.set(1.25, 0.85, 1.25);
      stemSwelling.position.y = 0.38;
      plantGroup.add(stemSwelling);

      // Top Growing Flower/Fruit Bud (Upper Sink)
      var budGroup = new T.Group();
      budGroup.position.set(0, 0.92, 0);
      plantGroup.add(budGroup);
      var budCore = new T.Mesh(new T.SphereGeometry(0.052, 18, 14), M(0xff7043, { roughness: 0.35 }));
      budCore.scale.set(0.9, 1.35, 0.9);
      budGroup.add(budCore);
      for (var bp = 0; bp < 5; bp++) {
        var sepal = new T.Mesh(new T.ConeGeometry(0.024, 0.08, 8), M(0x7cb342));
        var sAng = (bp / 5) * Math.PI * 2;
        sepal.position.set(Math.cos(sAng) * 0.032, -0.02, Math.sin(sAng) * 0.032);
        sepal.rotation.z = -Math.cos(sAng) * 0.4;
        sepal.rotation.x = Math.sin(sAng) * 0.4;
        budGroup.add(sepal);
      }

      // 4 Lush Source Leaves in middle canopy making sugar
      var lg = makeLeafGeo(T);
      var leafMat = M(0xffffff, { map: leafTex, bumpMap: leafTex, bumpScale: 0.012, roughness: 0.4, side: T.DoubleSide });
      for (var i = 0; i < 4; i++) {
        var pv = new T.Group();
        pv.position.set(0, 0.46 + (i % 2) * 0.14, 0);
        pv.rotation.y = (i / 4) * Math.PI * 2 + 0.4;
        var lf = new T.Mesh(lg, leafMat);
        lf.position.set(0, 0.02, 0.05);
        lf.scale.setScalar(0.95);
        pv.add(lf);
        plantGroup.add(pv);
      }

      // Open 3D Root System (Lower Sink — floating freely with no bottom plate)
      var rootPaths = [
        { r: 0.025, pts: [[0,-0.26,0],[0.02,-0.46,0.02],[-0.02,-0.68,0.03],[0.01,-0.92,-0.02]] },
        { r: 0.016, pts: [[0,-0.32,0],[0.18,-0.50,0.14],[0.34,-0.72,0.22],[0.42,-0.88,0.26]] },
        { r: 0.016, pts: [[0,-0.36,0],[-0.20,-0.54,0.12],[-0.36,-0.76,0.20],[-0.44,-0.90,0.24]] },
        { r: 0.015, pts: [[0,-0.40,0],[0.16,-0.58,-0.18],[0.32,-0.80,-0.30]] },
        { r: 0.015, pts: [[0,-0.44,0],[-0.18,-0.62,-0.16],[-0.34,-0.84,-0.28]] }
      ];
      rootPaths.forEach(function (rp) {
        var curve = new T.CatmullRomCurve3(rp.pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
        plantGroup.add(new T.Mesh(new T.TubeGeometry(curve, 18, rp.r, 10, false), M(0xe6d5b8, { roughness: 0.7 })));
      });

      aBudSink = new T.Object3D(); aBudSink.position.set(0.06, 0.94, 0.04); plantGroup.add(aBudSink);
      aLeafSource = new T.Object3D(); aLeafSource.position.set(0.38, 0.56, 0.14); plantGroup.add(aLeafSource);
      aGirdle = new T.Object3D(); aGirdle.position.set(-0.06, 0.34, 0.05); plantGroup.add(aGirdle);
      aRootSink = new T.Object3D(); aRootSink.position.set(-0.28, -0.72, 0.16); plantGroup.add(aRootSink);

      // =========================================================
      // GROUP 2: MAGNIFIED PHLOEM SIEVE TUBE & COMPANION CELL (360°)
      // =========================================================
      phloemZoomGroup = new T.Group();
      root.add(phloemZoomGroup);

      // Translucent Phloem Sieve Tube Cylinder (Center)
      var sieveWall = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 1.35, 36, 1, true), M(0x81c784, {
        transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.25, side: T.DoubleSide
      }));
      phloemZoomGroup.add(sieveWall);

      // Two Perforated Sieve Plates (end walls with pores) inside the Phloem tube
      [-0.24, 0.24].forEach(function (py) {
        var plate = new T.Mesh(new T.CylinderGeometry(0.235, 0.235, 0.025, 32), M(0xaed581, {
          transparent: true, opacity: 0.65, roughness: 0.4
        }));
        plate.position.y = py;
        phloemZoomGroup.add(plate);

        // Sieve pores (dark holes through which cytoplasmic strands & sugar pass)
        for (var h = 0; h < 7; h++) {
          var hAng = (h / 6) * Math.PI * 2;
          var hRad = h === 0 ? 0 : 0.12;
          var hole = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.032, 14), new T.MeshBasicMaterial({ color: 0x071322 }));
          hole.position.set(Math.cos(hAng) * hRad, py, Math.sin(hAng) * hRad);
          phloemZoomGroup.add(hole);
        }
      });

      // Living Companion Cell alongside Sieve Tube (with nucleus & mitochondria energy)
      var compCell = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1.30, 24), M(0x43a047, {
        transparent: true, opacity: 0.48, depthWrite: false, roughness: 0.3
      }));
      compCell.position.set(0.36, 0, 0);
      phloemZoomGroup.add(compCell);

      var nucleus = new T.Mesh(new T.SphereGeometry(0.065, 18, 14), M(0xff7043, { roughness: 0.35 }));
      nucleus.scale.set(0.85, 1.45, 0.85);
      nucleus.position.set(0.36, 0.05, 0);
      phloemZoomGroup.add(nucleus);

      // Adjacent Blue Xylem Vessel on left (supplies water pressure to phloem)
      var adjXylem = new T.Mesh(new T.CylinderGeometry(0.10, 0.10, 1.35, 24), M(0x29b6f6, {
        transparent: true, opacity: 0.36, depthWrite: false, roughness: 0.2
      }));
      adjXylem.position.set(-0.36, 0, 0);
      phloemZoomGroup.add(adjXylem);

      aSievePlate = new T.Object3D(); aSievePlate.position.set(-0.22, 0.24, 0.14); phloemZoomGroup.add(aSievePlate);
      aCompanion = new T.Object3D(); aCompanion.position.set(0.42, 0.05, 0.08); phloemZoomGroup.add(aCompanion);

      // =========================================================
      // PARTICLE POOLS: GOLD SUGAR (UP & DOWN) + BLUE XYLEM WATER
      // =========================================================
      for (var s = 0; s < 14; s++) {
        var sd = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), new T.MeshBasicMaterial({ color: 0xffca28 }));
        root.add(sd); sugarDown.push(sd);

        var su = new T.Mesh(new T.SphereGeometry(0.016, 10, 8), new T.MeshBasicMaterial({ color: 0xffe082 }));
        root.add(su); sugarUp.push(su);

        var xw = new T.Mesh(new T.SphereGeometry(0.013, 8, 8), new T.MeshBasicMaterial({ color: 0x29b6f6 }));
        root.add(xw); xylemWater.push(xw);
      }
    },

    frame: function (t, v, c, K) {
      var L = [];
      var isPlant = v.view === 'plant360';
      plantGroup.visible = isPlant;
      phloemZoomGroup.visible = !isPlant;

      ensureLegend();
      if (legendBox) {
        var downTxt = c.isIntact ? 'Moving DOWN to roots' : 'BLOCKED at bark ring!';
        legendBox.innerHTML =
          '<div style="font-weight:800;margin-bottom:3px;color:#ffd957;font-size:11px;letter-spacing:.04em;text-transform:uppercase">Phloem & Xylem Key</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ffca28;margin-right:6px"></span><b>Gold Dots = Prepared Food (Sugar):</b></div>' +
          '<div style="padding-left:16px;color:#ffe082">↑ Upward to flower bud · ↓ ' + downTxt + '</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#29b6f6;margin-right:6px"></span><b>Blue Dots = Water in Xylem</b> (flows only ↑ up)</div>';
      }

      var hasSugar = c.sugarMade > 5;
      var speed = 0.18 + (c.flowRate / 100) * 0.42;

      if (isPlant) {
        girdleGap.visible = c.isIntact;
        stemSwelling.visible = !c.isIntact && c.swellPct > 10;
        if (stemSwelling.visible) {
          stemSwelling.scale.set(1.15 + (c.swellPct / 100) * 0.55, 0.85, 1.15 + (c.swellPct / 100) * 0.55);
        }

        // 1. Upward Gold Sugar from Leaves (y=0.52) to Growing Flower Bud (y=0.92)
        sugarUp.forEach(function (m, i) {
          m.visible = hasSugar;
          if (!hasSugar) return;
          var u = (t * speed + i / 14) % 1;
          var ang = i * 2.1;
          m.position.set(Math.cos(ang) * 0.022, 0.50 + u * 0.42, Math.sin(ang) * 0.022);
        });

        // 2. Downward Gold Sugar from Leaves (y=0.50) toward Roots (y=-0.85)
        sugarDown.forEach(function (m, i) {
          m.visible = hasSugar;
          if (!hasSugar) return;
          var u = (t * speed + i / 14) % 1;
          var ang = i * 2.4;
          if (c.isIntact) {
            m.position.set(Math.cos(ang) * 0.026, 0.50 - u * 1.32, Math.sin(ang) * 0.026);
          } else {
            // Blocked at girdle ring (y=0.36): sugar piles up in swollen bulge!
            var pileY = 0.50 - u * 0.14;
            var bulgeR = 0.026 + u * 0.028;
            m.position.set(Math.cos(ang + t * 2) * bulgeR, pileY, Math.sin(ang + t * 2) * bulgeR);
          }
        });

        // 3. Upward Blue Xylem Water (unaffected by outer phloem girdling!)
        xylemWater.forEach(function (m, i) {
          m.visible = true;
          var u = (t * 0.35 + i / 14) % 1;
          m.position.set(0, -0.35 + u * 1.15, 0);
        });

        L.push({ text: 'Flower bud sink (↑ Upward food)', obj: aBudSink, side: 'R', info: '<b>Phloem</b> transports sugar <b>upward</b> from mature leaves to feed growing buds, flowers, and fruits.' });
        L.push({ text: 'Source leaves (' + c.sugarMade + '% sugar)', obj: aLeafSource, side: 'R', info: 'Green leaves act as <b>sources</b>, producing soluble glucose/sucrose during photosynthesis.' });
        if (!c.isIntact) {
          L.push({ text: 'Bark ring removed (Swelling!)', obj: aGirdle, side: 'L', info: 'Removing the outer <b>phloem</b> stops downward food transport, causing sugar to accumulate and swell the stem above the cut.' });
        }
        L.push({ text: c.isIntact ? 'Root sink (↓ Downward food)' : 'Roots starved (0% food)', obj: aRootSink, side: 'L', info: '<b>Phloem</b> carries food <b>downward</b> to nourish non-green roots and store starch.' });
      } else {
        // Magnified Sieve Plate & Companion Cell View
        sugarDown.forEach(function (m, i) {
          m.visible = hasSugar;
          if (!hasSugar) return;
          var u = (t * speed + i / 14) % 1;
          var poreIdx = i % 6;
          var pAng = (poreIdx / 6) * Math.PI * 2;
          var pRad = i % 7 === 0 ? 0 : 0.12;
          m.position.set(Math.cos(pAng) * pRad, 0.62 - u * 1.24, Math.sin(pAng) * pRad);
        });

        sugarUp.forEach(function (m, i) {
          m.visible = hasSugar && i < 6;
          if (!m.visible) return;
          var u = (t * speed * 0.85 + i / 6) % 1;
          var pAng = ((i + 1) / 6) * Math.PI * 2;
          m.position.set(Math.cos(pAng) * 0.12, -0.62 + u * 1.24, Math.sin(pAng) * 0.12);
        });

        xylemWater.forEach(function (m, i) {
          m.visible = true;
          var u = (t * 0.38 + i / 14) % 1;
          m.position.set(-0.36 + Math.cos(i) * 0.03, -0.62 + u * 1.24, Math.sin(i) * 0.03);
        });

        L.push({ text: 'Perforated sieve plate', obj: aSievePlate, side: 'L', info: '<b>Sieve tubes</b> are living phloem cells joined end-to-end by porous <b>sieve plates</b> that let dissolved sugar pass through.' });
        L.push({ text: 'Living companion cell', obj: aCompanion, side: 'R', info: 'Each sieve tube has a nucleated <b>companion cell</b> that supplies energy to load and unload sugar.' });
      }

      return {
        title: (c.isIntact ? 'Phloem Translocation: ' + c.flowRate + '%' : 'Girdled Stem: Downward Food Blocked') + ' · Gold=Food',
        size: 2.2,
        labels: L
      };
    }
  });
})();
