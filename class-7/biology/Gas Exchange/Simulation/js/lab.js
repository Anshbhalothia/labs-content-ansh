/* 10.6 Gas exchange through leaves: high-poly sculpted botanical leaf with 1024px bump-mapped venation, 360° underside stomata zoom, and live gas legend. */
(function () {
  'use strict';

  var VIEW_MODE = {
    leaf360: ['1. Realistic 3D Leaf (Top & Underside 360°)', 0],
    stomaZoom: ['2. Magnified Stoma & Guard Cells (360°)', 1]
  };

  var CONDITION = {
    daySunny: ['Daytime: Bright Sunlight + Moist Soil', 1.0, 1.0],
    dayDrought: ['Daytime: Dry Soil (Stomata Closing)', 1.0, 0.12],
    night: ['Nighttime: Darkness (Respiration Only)', 0.0, 0.9]
  };

  function calc(v) {
    var cond = CONDITION[v.cond];
    var light = cond[1];
    var water = cond[2] * (v.humidity / 100);
    var temp = v.temp;
    var openPct = Math.round(Math.min(100, (0.10 + light * 0.90) * Math.min(1, water * 1.35) * 100));
    var rate = Math.round(Math.min(100, (openPct / 100) * (0.4 + ((temp - 10) / 30) * 0.6) * 100));
    var isDay = light > 0.5;
    return { isDay: isDay, openPct: openPct, rate: rate, condName: cond[0] };
  }

  var leafGroup, stomaGroup, leafMesh, guardL, guardR, poreMesh, chloroplasts = [];
  var pO2 = [], pCO2 = [], pVapor = [];
  var aTop, aUnder, aGuard, aPore, legendBox;

  // Generates 1024x1024 realistic botanical color + bump maps with branching veins & stomata pores
  function createBotanicalTextures(T) {
    var w = 1024, h = 1024;
    var colCv = document.createElement('canvas'); colCv.width = w; colCv.height = h;
    var cCtx = colCv.getContext('2d');

    var bmpCv = document.createElement('canvas'); bmpCv.width = w; bmpCv.height = h;
    var bCtx = bmpCv.getContext('2d');

    // Rich organic leaf base gradient
    var grad = cCtx.createRadialGradient(w * 0.5, h * 0.55, 40, w * 0.5, h * 0.5, w * 0.55);
    grad.addColorStop(0, '#2e7d32');
    grad.addColorStop(0.65, '#1b5e20');
    grad.addColorStop(1, '#123c16');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    // Organic cellular micro-texture & microscopic stomata dots
    for (var i = 0; i < 4500; i++) {
      var rx = Math.random() * w, ry = Math.random() * h;
      var rad = 1.5 + Math.random() * 3.5;
      cCtx.fillStyle = i % 3 === 0 ? 'rgba(139,195,74,0.07)' : 'rgba(10,35,12,0.08)';
      cCtx.beginPath(); cCtx.arc(rx, ry, rad, 0, Math.PI * 2); cCtx.fill();

      bCtx.fillStyle = i % 2 === 0 ? 'rgba(155,155,155,0.14)' : 'rgba(100,100,100,0.14)';
      bCtx.beginPath(); bCtx.arc(rx, ry, rad * 0.8, 0, Math.PI * 2); bCtx.fill();
    }

    // Fine tertiary capillary web
    cCtx.strokeStyle = 'rgba(174, 213, 129, 0.16)';
    bCtx.strokeStyle = 'rgba(190, 190, 190, 0.22)';
    cCtx.lineWidth = 1.2; bCtx.lineWidth = 1.2;
    for (var k = 0; k < 260; k++) {
      var x1 = Math.random() * w, y1 = Math.random() * h;
      var x2 = x1 + (Math.random() - 0.5) * 90, y2 = y1 + (Math.random() - 0.5) * 90;
      cCtx.beginPath(); cCtx.moveTo(x1, y1); cCtx.lineTo(x2, y2); cCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(x1, y1); bCtx.lineTo(x2, y2); bCtx.stroke();
    }

    // Central Midrib (tapers smoothly from base to tip)
    for (var s = 0; s < 100; s++) {
      var t0 = s / 100, t1 = (s + 1) / 100;
      var y0 = h * (1 - t0), y1 = h * (1 - t1);
      var thick = 14 * (1 - t0 * 0.82);
      cCtx.strokeStyle = '#9ccc65'; cCtx.lineWidth = thick; cCtx.lineCap = 'round';
      cCtx.beginPath(); cCtx.moveTo(w * 0.5, y0); cCtx.lineTo(w * 0.5, y1); cCtx.stroke();

      bCtx.strokeStyle = '#ffffff'; bCtx.lineWidth = thick + 2; bCtx.lineCap = 'round';
      bCtx.beginPath(); bCtx.moveTo(w * 0.5, y0); bCtx.lineTo(w * 0.5, y1); bCtx.stroke();
    }

    // Primary & Secondary Lateral Veins
    var veinCount = 14;
    for (var v = 1; v < veinCount; v++) {
      var frac = v / veinCount;
      var startY = h * (1 - frac * 0.92);
      var spanX = w * 0.44 * Math.sin(frac * Math.PI);
      var endY = startY - h * 0.14;
      var vw = 5.5 * (1 - frac * 0.55);

      [-1, 1].forEach(function (dir) {
        var cpX = w * 0.5 + dir * spanX * 0.55;
        var cpY = startY - h * 0.03;
        var tipX = w * 0.5 + dir * spanX;

        cCtx.strokeStyle = 'rgba(174, 213, 129, 0.72)'; cCtx.lineWidth = vw;
        cCtx.beginPath(); cCtx.moveTo(w * 0.5, startY); cCtx.quadraticCurveTo(cpX, cpY, tipX, endY); cCtx.stroke();

        bCtx.strokeStyle = 'rgba(235, 235, 235, 0.85)'; bCtx.lineWidth = vw + 1.5;
        bCtx.beginPath(); bCtx.moveTo(w * 0.5, startY); bCtx.quadraticCurveTo(cpX, cpY, tipX, endY); bCtx.stroke();

        // Sub-branches off each lateral vein
        for (var sb = 0.35; sb <= 0.75; sb += 0.2) {
          var bx = w * 0.5 + dir * spanX * sb;
          var by = startY - h * 0.08 * sb;
          cCtx.strokeStyle = 'rgba(174, 213, 129, 0.42)'; cCtx.lineWidth = vw * 0.45;
          cCtx.beginPath(); cCtx.moveTo(bx, by); cCtx.lineTo(bx + dir * 45, by - 45); cCtx.stroke();
        }
      });
    }

    var map = new T.CanvasTexture(colCv);
    var bump = new T.CanvasTexture(bmpCv);
    return { map: map, bump: bump };
  }

  // High-poly sculpted 3D leaf geometry (64x64 grid = 8,192 smooth triangles)
  function createSculptedLeafGeometry(T) {
    var segX = 64, segY = 64;
    var geo = new T.PlaneGeometry(1.15, 1.55, segX, segY);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    var uv = geo.attributes.uv;

    for (var i = 0; i < pos.count; i++) {
      var u = uv.getX(i); // 0..1 across width
      var v = uv.getY(i); // 0 (petiole base) .. 1 (pointed apex)

      // Natural botanical ovate-acuminate leaf silhouette + fine serrated teeth
      var nx = (u - 0.5) * 2; // -1..1
      var profile = Math.sin(Math.pow(v, 0.72) * Math.PI);
      var tipTaper = v > 0.82 ? Math.pow((1 - v) / 0.18, 0.65) : 1.0;
      var serration = 1.0 + 0.022 * Math.sin(v * 95.0) * Math.sin(v * Math.PI);
      var halfWidth = 0.54 * profile * tipTaper * serration;

      var x = nx * halfWidth;
      var z = -(v - 0.42) * 1.48;

      // 3D sculptural relief: V-folded midrib crease, arched blade & natural organic ripple
      var midCrease = Math.abs(nx) * 0.055 * profile;
      var longitudinalArch = -Math.pow(v, 1.85) * 0.24 + Math.sin(v * Math.PI) * 0.08;
      var edgeCurl = -Math.pow(Math.abs(nx), 2.4) * 0.05 * profile;
      var organicWave = Math.sin(v * 9.0 + nx * 2.5) * 0.012 * profile;

      var y = midCrease + longitudinalArch + edgeCurl + organicWave;
      pos.setXYZ(i, x, y, z);
    }

    geo.computeVertexNormals();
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
    eyebrow: 'Class 7 · Biology · Ch 10: Life Processes in Plants',
    title: 'Gas exchange through leaves (360° Realistic Model)',
    intro: 'Inspect a high-detail 3D leaf from both its glossy upper surface and its stomata-rich <b>underside</b>—no bottom plate blocks your view. Switch to <b>Magnified Stoma</b> to watch kidney-shaped <b>guard cells</b> swell open and regulate <b>O₂</b>, <b>CO₂</b>, and <b>water vapor</b>.',
    tab2: 'Compare leaf conditions',
    ctlTitle: 'Leaf & Stomata Controls',
    controls: [
      { id: 'view', label: '3D View Mode', options: Object.keys(VIEW_MODE).map(function (k) { return [k, VIEW_MODE[k][0]]; }), value: 'leaf360' },
      { id: 'cond', label: 'Light & Water Condition', options: Object.keys(CONDITION).map(function (k) { return [k, CONDITION[k][0]]; }), value: 'daySunny' },
      { id: 'humidity', label: 'Soil & Air Moisture', min: 20, max: 100, step: 5, value: 85, fmt: function (x) { return x + '%'; } },
      { id: 'temp', label: 'Leaf Temperature', min: 12, max: 40, step: 2, value: 28, fmt: function (x) { return x + ' °C'; } }
    ],
    calc: calc,
    readings: [
      ['Stomatal pore', function (v, c) { return c.openPct + '% open'; }],
      ['Gas diffusion rate', function (v, c) { return c.rate + '%'; }],
      ['Blue Dots (O₂)', function (v, c) { return c.isDay ? 'Exiting underside (net)' : 'Entering underside'; }],
      ['Orange Dots (CO₂)', function (v, c) { return c.isDay ? 'Entering underside' : 'Exiting underside'; }]
    ],
    state: function (v, c) {
      if (v.cond === 'dayDrought') return 'Dry soil causes guard cells to lose water and close the stomatal pores to prevent wilting.';
      if (!c.isDay) return 'In darkness, stomata narrow; blue O₂ enters for respiration and orange CO₂ exits.';
      return 'In sunlight with moist soil, guard cells swell open so CO₂ enters and O₂ + water vapor exit.';
    },
    equation: function (v, c) {
      return 'Guard Cells Swell (Water + Light) ──▶ Stoma Opens ──▶ CO₂, O₂ & Water Vapor Diffuse';
    },
    insight: function (v, c) {
      return '<strong>Try rotating underneath!</strong> Drag upward on the 3D leaf to view the shaded <strong>lower epidermis</strong>, where thousands of microscopic <strong>stomata</strong> exchange gases.';
    },
    presets: {
      leafDay: ['3D Leaf: Bright Day (Moist)', { view: 'leaf360', cond: 'daySunny', humidity: 90, temp: 30 }],
      leafNight: ['3D Leaf: Nighttime Gas Flip', { view: 'leaf360', cond: 'night', humidity: 85, temp: 22 }],
      stomaOpen: ['Stoma Zoom: Open (Turgid)', { view: 'stomaZoom', cond: 'daySunny', humidity: 90, temp: 30 }],
      stomaClosed: ['Stoma Zoom: Closed (Drought)', { view: 'stomaZoom', cond: 'dayDrought', humidity: 25, temp: 35 }]
    },
    task: 'Compare "3D Leaf: Bright Day" with "Nighttime Gas Flip", then zoom into "Stoma Zoom: Open" vs "Closed (Drought)".',
    columns: [
      ['Mode', function (v) { return v.view === 'leaf360' ? '3D Leaf' : 'Stoma'; }],
      ['Condition', function (v) { return v.cond === 'daySunny' ? 'Day Moist' : v.cond === 'dayDrought' ? 'Day Dry' : 'Night'; }],
      ['Pore Open', function (v, c) { return c.openPct + '%'; }],
      ['Blue (O₂)', function (v, c) { return c.isDay ? 'Out' : 'In'; }],
      ['Orange (CO₂)', function (v, c) { return c.isDay ? 'In' : 'Out'; }],
      ['Rate', function (v, c) { return c.rate + '%'; }]
    ],
    chart: ['Gas diffusion rate (%)', function (v, c) { return c.rate; }, 100],
    prompt: 'Why are most <strong>stomata</strong> located on the shaded underside of a leaf? How do <strong>guard cells</strong> change shape when water is scarce?',
    aria: 'High-detail 360-degree sculpted 3D leaf with bump-mapped veins and magnified guard cell stoma pore',

    scene: function (T, root, K) {
      var M = K.M;
      ensureLegend();

      var tex = createBotanicalTextures(T);

      // =========================================================
      // GROUP 1: HIGH-POLY SCULPTED 3D LEAF (360° TOP & UNDERSIDE)
      // =========================================================
      leafGroup = new T.Group();
      leafGroup.rotation.set(0.28, -0.35, 0.08);
      root.add(leafGroup);

      var leafGeo = createSculptedLeafGeometry(T);
      var leafMat = new T.MeshStandardMaterial({
        map: tex.map,
        bumpMap: tex.bump,
        bumpScale: 0.022,
        roughness: 0.36,
        metalness: 0.04,
        side: T.DoubleSide
      });

      leafMesh = new T.Mesh(leafGeo, leafMat);
      leafGroup.add(leafMesh);

      // Tapered organic petiole (leaf stalk) curving out from base
      var petCurve = new T.CatmullRomCurve3([
        new T.Vector3(0, -0.06, 0.86),
        new T.Vector3(0, -0.02, 0.72),
        new T.Vector3(0, 0.005, 0.60)
      ]);
      var petMesh = new T.Mesh(new T.TubeGeometry(petCurve, 18, 0.020, 12, false), M(0x689f38, { roughness: 0.45 }));
      leafGroup.add(petMesh);

      aTop = new T.Object3D(); aTop.position.set(0.24, 0.08, -0.15); leafGroup.add(aTop);
      aUnder = new T.Object3D(); aUnder.position.set(-0.22, -0.08, -0.10); leafGroup.add(aUnder);

      // =========================================================
      // GROUP 2: MAGNIFIED 360° ORGANIC STOMA & GUARD CELLS
      // =========================================================
      stomaGroup = new T.Group();
      root.add(stomaGroup);

      // Surrounding interlocking epidermal jigsaw cells (organic rounded cushions)
      var ringAngles = [0, 0.65, 1.3, 1.95, 2.6, 3.25, 3.9, 4.55, 5.2, 5.85];
      ringAngles.forEach(function (ang, idx) {
        var rDist = idx % 2 === 0 ? 0.44 : 0.50;
        var epiCell = new T.Mesh(
          new T.SphereGeometry(0.18, 24, 18),
          M(idx % 2 === 0 ? 0x43a047 : 0x388e3c, { transparent: true, opacity: 0.68, roughness: 0.35 })
        );
        epiCell.scale.set(1.25, 0.42, 1.05);
        epiCell.position.set(Math.cos(ang) * rDist, 0, Math.sin(ang) * rDist);
        epiCell.rotation.y = ang;
        stomaGroup.add(epiCell);
      });

      // Two Kidney-Shaped Guard Cells (smooth curved sausages around pore)
      function makeGuardCell(sideSign) {
        var pts = [];
        for (var s = 0; s <= 16; s++) {
          var a = (s / 16 - 0.5) * Math.PI * 0.88;
          pts.push(new T.Vector3(sideSign * (0.06 + Math.cos(a) * 0.14), 0, Math.sin(a) * 0.32));
        }
        var curve = new T.CatmullRomCurve3(pts);
        var gGeo = new T.TubeGeometry(curve, 28, 0.062, 16, false);
        var mesh = new T.Mesh(gGeo, M(0x8bc34a, { roughness: 0.30 }));
        mesh.scale.set(1, 0.72, 1);

        // Rounded end-caps
        var cap1 = new T.Mesh(new T.SphereGeometry(0.062, 14, 12), M(0x8bc34a, { roughness: 0.30 }));
        cap1.position.copy(pts[0]); mesh.add(cap1);
        var cap2 = new T.Mesh(new T.SphereGeometry(0.062, 14, 12), M(0x8bc34a, { roughness: 0.30 }));
        cap2.position.copy(pts[pts.length - 1]); mesh.add(cap2);

        return mesh;
      }

      guardL = makeGuardCell(-1);
      guardR = makeGuardCell(1);
      stomaGroup.add(guardL);
      stomaGroup.add(guardR);

      // Chloroplast granules visible inside the translucent guard cells
      for (var ch = 0; ch < 12; ch++) {
        var side = ch < 6 ? -1 : 1;
        var idx = ch % 6;
        var angC = ((idx / 5) - 0.5) * 1.8;
        var cDot = new T.Mesh(new T.SphereGeometry(0.016, 10, 8), M(0x1b5e20, { roughness: 0.3 }));
        cDot.position.set(side * (0.14 + Math.cos(angC) * 0.03), 0.035, Math.sin(angC) * 0.22);
        stomaGroup.add(cDot);
        chloroplasts.push(cDot);
      }

      // Dark stomatal pore opening in center
      poreMesh = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.04, 28), new T.MeshBasicMaterial({ color: 0x061120 }));
      poreMesh.scale.set(1, 1, 2.1);
      stomaGroup.add(poreMesh);

      aGuard = new T.Object3D(); aGuard.position.set(0.24, 0.05, 0.14); stomaGroup.add(aGuard);
      aPore = new T.Object3D(); aPore.position.set(0.0, 0.02, 0.0); stomaGroup.add(aPore);

      // =========================================================
      // GAS PARTICLE POOLS: BLUE O2, ORANGE CO2, WHITE WATER VAPOR
      // =========================================================
      for (var i = 0; i < 18; i++) {
        var o2 = new T.Mesh(new T.SphereGeometry(0.018, 10, 8), new T.MeshBasicMaterial({ color: 0x29b6f6 }));
        root.add(o2); pO2.push(o2);

        var co2 = new T.Mesh(new T.SphereGeometry(0.018, 10, 8), new T.MeshBasicMaterial({ color: 0xff9100 }));
        root.add(co2); pCO2.push(co2);

        var vap = new T.Mesh(new T.SphereGeometry(0.015, 8, 8), M(0xe1f5fe, { transparent: true, opacity: 0.72, depthWrite: false }));
        root.add(vap); pVapor.push(vap);
      }
    },

    frame: function (t, v, c, K) {
      var L = [];
      var isLeaf = v.view === 'leaf360';
      leafGroup.visible = isLeaf;
      stomaGroup.visible = !isLeaf;

      ensureLegend();
      if (legendBox) {
        var o2Dir = c.isDay ? 'OUT through stomata (net)' : 'IN through stomata';
        var co2Dir = c.isDay ? 'IN through stomata' : 'OUT through stomata';
        legendBox.innerHTML =
          '<div style="font-weight:800;margin-bottom:3px;color:#ffd957;font-size:11px;letter-spacing:.04em;text-transform:uppercase">Gas Exchange Key</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#29b6f6;margin-right:6px"></span><b>Blue Dot = Oxygen (O₂):</b> ' + o2Dir + '</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff9100;margin-right:6px"></span><b>Orange Dot = CO₂:</b> ' + co2Dir + '</div>' +
          '<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#e1f5fe;margin-right:6px"></span><b>White Mist = Water Vapor</b></div>';
      }

      var openFrac = c.openPct / 100;
      var speed = 0.20 + (c.rate / 100) * 0.40;

      if (isLeaf) {
        // Gentle organic leaf sway & slight wilt droop in drought
        var wilt = v.cond === 'dayDrought' ? 0.14 : 0;
        leafGroup.rotation.z = 0.08 + Math.sin(t * 1.4) * 0.025;
        leafGroup.rotation.x = 0.28 + wilt;

        pO2.forEach(function (m, i) {
          m.visible = c.rate > 5;
          if (!m.visible) return;
          var u = (t * speed + i / 18) % 1;
          var lx = Math.sin(i * 2.1) * 0.28;
          var lz = -0.35 + (i % 6) * 0.15;
          if (c.isDay) {
            m.position.set(lx, -0.04 - u * 0.52, lz);
          } else {
            m.position.set(lx, -0.56 + u * 0.52, lz);
          }
        });

        pCO2.forEach(function (m, i) {
          m.visible = c.rate > 5;
          if (!m.visible) return;
          var u = (t * speed + i / 18) % 1;
          var lx = Math.cos(i * 2.3) * 0.28;
          var lz = -0.35 + ((i + 2) % 6) * 0.15;
          if (c.isDay) {
            m.position.set(lx, -0.56 + u * 0.52, lz);
          } else {
            m.position.set(lx, -0.04 - u * 0.52, lz);
          }
        });

        pVapor.forEach(function (m, i) {
          m.visible = openFrac > 0.2;
          if (!m.visible) return;
          var u = (t * speed * 0.85 + i / 18) % 1;
          m.position.set(Math.sin(i * 1.7) * 0.30, -0.06 - u * 0.48, -0.30 + (i % 5) * 0.15);
          m.material.opacity = 0.72 * (1 - u);
        });

        L.push({ text: 'Upper waxy epidermis', obj: aTop, side: 'R', info: 'The glossy <b>upper surface</b> has a protective waxy cuticle with very few stomata so water does not evaporate too fast.' });
        L.push({ text: 'Lower surface (Stomata)', obj: aUnder, side: 'L', info: 'Rotate underneath! Gases (<b>O₂</b>, <b>CO₂</b>, and <b>water vapor</b>) enter and exit through microscopic <b>stomata</b> on the underside.' });
      } else {
        // Guard cell swelling opens/closes the central pore
        var spread = openFrac * 0.065;
        guardL.position.x = -spread;
        guardR.position.x = spread;
        poreMesh.scale.set(0.18 + openFrac * 0.95, 1, 2.0);

        pO2.forEach(function (m, i) {
          m.visible = c.rate > 5;
          if (!m.visible) return;
          var u = (t * speed + i / 18) % 1;
          var ox = Math.sin(i * 1.9) * 0.05;
          var oz = Math.cos(i * 1.5) * 0.14;
          if (c.isDay) {
            m.position.set(ox, 0.38 - u * 0.76, oz);
          } else {
            m.position.set(ox, -0.38 + u * 0.76, oz);
          }
        });

        pCO2.forEach(function (m, i) {
          m.visible = c.rate > 5;
          if (!m.visible) return;
          var u = (t * speed + i / 18) % 1;
          var ox = Math.cos(i * 2.1) * 0.05;
          var oz = Math.sin(i * 1.7) * 0.14;
          if (c.isDay) {
            m.position.set(ox, -0.38 + u * 0.76, oz);
          } else {
            m.position.set(ox, 0.38 - u * 0.76, oz);
          }
        });

        pVapor.forEach(function (m, i) {
          m.visible = openFrac > 0.2;
          if (!m.visible) return;
          var u = (t * speed * 0.9 + i / 18) % 1;
          m.position.set(Math.sin(i * 2.4) * (0.03 + u * 0.22), -0.02 - u * 0.42, Math.cos(i * 1.8) * (0.04 + u * 0.22));
          m.material.opacity = 0.72 * (1 - u);
        });

        L.push({ text: 'Guard cells (' + c.openPct + '% open)', obj: aGuard, side: 'R', info: 'Two bean-shaped <b>guard cells</b> contain green chloroplasts and swell with water to open the stomatal pore.' });
        L.push({ text: 'Stomatal pore', obj: aPore, side: 'L', info: 'Gases diffuse directly through the central <b>stomatal pore</b> between the two guard cells.' });
      }

      return {
        title: (c.isDay ? 'Daytime' : 'Nighttime') + ' · Stoma ' + c.openPct + '% Open · Rate: ' + c.rate + '%',
        size: 2.1,
        labels: L
      };
    }
  });
})();
