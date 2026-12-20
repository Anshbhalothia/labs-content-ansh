/* Activity 4.3: Let us experiment — 3D freely suspended bar magnet hangs on a white thread beneath a square brown table and always settles along North–South. */
(function () {
  // World dimensions (1 unit ≈ 5.5 cm)
  var TABLE_SIZE = 5.6;
  var TABLE_THICK = 0.22;
  var TABLE_UNDER_Y = 3.25;
  var TABLE_TOP_Y = TABLE_UNDER_Y + TABLE_THICK;

  var PAPER_SIZE = 3.85;
  var PAPER_THICK = 0.022;
  var PAPER_Y = PAPER_THICK; // Top surface of paper resting on ground (y = 0)

  var BAR_L = 2.36; // length along Z (N at -Z, S at +Z)
  var BAR_H = 0.30; // thickness along Y
  var BAR_W = 0.58; // width along X
  var GAP_ABOVE_PAPER = 0.18; // ~1 cm gap between bottom of magnet and top of paper
  var MAGNET_Y = PAPER_Y + GAP_ABOVE_PAPER + BAR_H * 0.5;

  // Angle 0 = red North pole pointing True North (-Z), clockwise positive from above
  var INIT_ANGLE = 112 * Math.PI / 180; // Predetermined non-North starting rotation
  var angle = INIT_ANGLE;
  var omega = 0;
  var marks = []; // { deg, dir, rad }
  var pushCount = 0;

  // Three.js scene references
  var canvas, renderer, scene, camera;
  var magnetGroup, tableTopMesh, tableTopMats = [];
  var paperCanvas, paperTex;
  var texCanvases = {}, texMap = {};
  var albedoImg = null;

  // 3D Orbit camera (dragging anywhere on canvas orbits smoothly in 3D)
  var TARGET = new THREE.Vector3(0, 1.02, 0);
  var DEFAULT_CAM = { theta: 0.44, phi: 1.16, radius: 7.4 };
  var cam = {
    theta: DEFAULT_CAM.theta, phi: DEFAULT_CAM.phi, radius: DEFAULT_CAM.radius,
    tTheta: DEFAULT_CAM.theta, tPhi: DEFAULT_CAM.phi, tRadius: DEFAULT_CAM.radius
  };

  var orbiting = false;
  var lastPtr = { x: 0, y: 0 };
  var activePointers = {};
  var pinchDist0 = 0;

  function seeded(seed) {
    var v = seed;
    return function () {
      v = (v * 16807) % 2147483647;
      return (v - 1) / 2147483646;
    };
  }

  function setSRGB(tex) {
    if (!tex) return;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function deg360(a) {
    var d = Math.round((a * 180 / Math.PI) % 360);
    return (d + 360) % 360;
  }

  function compassDir(deg) {
    var dirs = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
    return dirs[Math.round(deg / 45) % 8];
  }

  function isSettled() {
    return Math.abs(omega) < 0.035 && Math.abs(normAngle(angle)) < 0.035;
  }

  /* ───────────────────────── Nano Banana Magnet Texture Stitching (from Lab 2) ───────────────────────── */
  function makeCanvasTex(key, w, h, isData) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var tex = new THREE.CanvasTexture(c);
    if (!isData) setSRGB(tex);
    tex.anisotropy = 4;
    texCanvases[key] = c;
    texMap[key] = tex;
    return tex;
  }

  function paintMagnetTextures(img) {
    // 1. Top face (+Y): canvas y=0 is -Z (North/Red), y=H is +Z (South/Blue), upright N & S
    (function () {
      var c = texCanvases.topNS, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        // Left half of atlas = crimson red -> top half; Right half = cobalt blue -> bottom half
        var rw = Math.floor(img.width * 0.48);
        var bx = Math.ceil(img.width * 0.52);
        ctx.drawImage(img, 0, 0, rw, img.height, 0, 0, w, h / 2);
        ctx.drawImage(img, bx, 0, img.width - bx, img.height, 0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, h / 2 - 2, w, 4);
      } else {
        ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#1a66c4'; ctx.fillRect(0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, h / 2 - 2, w, 4);
      }
      var grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0.20)');
      grad.addColorStop(0.15, 'rgba(255,255,255,0.03)');
      grad.addColorStop(0.85, 'rgba(0,0,0,0.03)');
      grad.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);

      ctx.font = '800 72px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillText('N', w * 0.5 + 2, h * 0.22 + 2);
      ctx.fillText('S', w * 0.5 + 2, h * 0.78 + 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('N', w * 0.5, h * 0.22);
      ctx.fillText('S', w * 0.5, h * 0.78);
      texMap.topNS.needsUpdate = true;
    })();

    // 2. Bottom face (-Y): canvas y=0 is +Z (South/Blue), y=H is -Z (North/Red)
    (function () {
      var c = texCanvases.botSN, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        var rw = Math.floor(img.width * 0.48);
        var bx = Math.ceil(img.width * 0.52);
        ctx.drawImage(img, bx, 0, img.width - bx, img.height, 0, 0, w, h / 2);
        ctx.drawImage(img, 0, 0, rw, img.height, 0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, h / 2 - 2, w, 4);
      } else {
        ctx.fillStyle = '#1a66c4'; ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, h / 2 - 2, w, 4);
      }
      texMap.botSN.needsUpdate = true;
    })();

    // 3. Left side (-X): u=0 is -Z (Red/North), u=1 is +Z (Blue/South) -> direct atlas!
    (function () {
      var c = texCanvases.sideRB, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, 0, w / 2, h);
        ctx.fillStyle = '#1a66c4'; ctx.fillRect(w / 2, 0, w / 2, h);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(w / 2 - 2, 0, 4, h);
      }
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0.16)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      texMap.sideRB.needsUpdate = true;
    })();

    // 4. Right side (+X): u=0 is +Z (Blue/South), u=1 is -Z (Red/North) -> mirrored atlas!
    (function () {
      var c = texCanvases.sideBR, ctx = c.getContext('2d'), w = c.width, h = c.height;
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(texCanvases.sideRB, 0, 0);
      ctx.restore();
      texMap.sideBR.needsUpdate = true;
    })();

    // 5. Pure Crimson Red end (-Z) & Pure Cobalt Blue end (+Z)
    (function () {
      var c = texCanvases.redEnd, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) ctx.drawImage(img, 0, 0, Math.floor(img.width * 0.47), img.height, 0, 0, w, h);
      else { ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, 0, w, h); }
      texMap.redEnd.needsUpdate = true;
    })();

    (function () {
      var c = texCanvases.blueEnd, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        var sx = Math.ceil(img.width * 0.53);
        ctx.drawImage(img, sx, 0, img.width - sx, img.height, 0, 0, w, h);
      } else { ctx.fillStyle = '#1a66c4'; ctx.fillRect(0, 0, w, h); }
      texMap.blueEnd.needsUpdate = true;
    })();

    // 6. Brushed metal bump map
    (function () {
      var c = texCanvases.bump, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        ctx.filter = 'grayscale(100%) contrast(150%)';
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, w, h);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
      }
      texMap.bump.needsUpdate = true;
    })();
  }

  /* ───────────────────────── Procedural Wood & Floor Textures ───────────────────────── */
  function makeWoodTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#7a4b2a';
    ctx.fillRect(0, 0, 512, 512);

    var rand = seeded(8842);
    // Warm natural brown timber planks & wood grain streaks
    for (var p = 0; p < 4; p++) {
      var py = p * 128;
      var shade = p % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(255,220,180,0.04)';
      ctx.fillStyle = shade;
      ctx.fillRect(0, py, 512, 128);
      ctx.fillStyle = 'rgba(42,20,8,0.22)';
      ctx.fillRect(0, py, 512, 2);
    }
    for (var i = 0; i < 420; i++) {
      var y = rand() * 512;
      var h = 1 + rand() * 3.5;
      var dark = rand() > 0.38;
      ctx.fillStyle = dark
        ? 'rgba(48, 24, 9, ' + (0.06 + rand() * 0.14) + ')'
        : 'rgba(182, 126, 78, ' + (0.05 + rand() * 0.10) + ')';
      ctx.fillRect(0, y, 512, h);
    }
    // Subtle dark bevel border
    ctx.strokeStyle = 'rgba(42,20,8,0.26)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 502);

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.anisotropy = 4;
    return tex;
  }

  function makeFloorTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#e6ecf3';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 510, 510);
    ctx.beginPath();
    ctx.moveTo(256, 0); ctx.lineTo(256, 512);
    ctx.moveTo(0, 256); ctx.lineTo(512, 256);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
  }

  /* ───────────────────────── Compass Paper Texture (with Cardinal Directions & Live Resting Lines) ───────────────────────── */
  function redrawPaperTexture() {
    if (!paperCanvas) return;
    var ctx = paperCanvas.getContext('2d');
    var W = paperCanvas.width, H = paperCanvas.height;
    var cx = W / 2, cy = H / 2;
    var R = W * 0.35;

    // Clean warm-white cotton sheet
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, W, H);

    // Subtle paper fiber grain
    var rand = seeded(4032026);
    for (var i = 0; i < 2400; i++) {
      var a = 0.015 + rand() * 0.02;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(148,163,184,' + a + ')' : 'rgba(203,213,225,' + a + ')';
      ctx.fillRect(rand() * W, rand() * H, 2, 2);
    }

    // Crisp outer paper margin border
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Compass ring
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Inner subtle ring
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Degree tick marks every 15 degrees
    for (var d = 0; d < 360; d += 15) {
      var rad = (d - 90) * Math.PI / 180;
      var len = (d % 90 === 0) ? 30 : (d % 45 === 0) ? 20 : 12;
      ctx.strokeStyle = d % 90 === 0 ? '#002147' : '#94a3b8';
      ctx.lineWidth = d % 90 === 0 ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * (R - len), cy + Math.sin(rad) * (R - len));
      ctx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
      ctx.stroke();
    }

    // Dashed North–South & East–West axis lines
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(220, 20, 60, 0.36)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy - R + 28); ctx.lineTo(cx, cy + R - 28); ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 33, 71, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - R + 28, cy); ctx.lineTo(cx + R - 28, cy); ctx.stroke();
    ctx.restore();

    // Subtle intercardinal labels (NE, SE, SW, NW)
    ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var inter = [
      { t: 'NE', a: -45 }, { t: 'SE', a: 45 },
      { t: 'SW', a: 135 }, { t: 'NW', a: -135 }
    ];
    inter.forEach(function (it) {
      var r = it.a * Math.PI / 180;
      ctx.fillText(it.t, cx + Math.cos(r) * (R + 46), cy + Math.sin(r) * (R + 46));
    });

    // Bold cardinal direction badges (N at top/-Z, S at bottom/+Z, E at right/+X, W at left/-X)
    function drawDirBadge(text, sub, x, y, bg, fg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 42, 0, Math.PI * 2);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.font = '800 48px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y + 2);
      if (sub) {
        ctx.font = '800 22px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillStyle = bg === '#e2e8f0' ? '#002147' : bg;
        var sy = text === 'N' ? y - 62 : text === 'S' ? y + 62 : y + 62;
        ctx.fillText(sub, x, sy);
      }
      ctx.restore();
    }

    drawDirBadge('N', 'NORTH', cx, cy - R - 64, '#DC143C', '#ffffff');
    drawDirBadge('S', 'SOUTH', cx, cy + R + 64, '#1f74d6', '#ffffff');
    drawDirBadge('E', 'EAST',  cx + R + 68, cy, '#002147', '#ffffff');
    drawDirBadge('W', 'WEST',  cx - R - 68, cy, '#002147', '#ffffff');

    // Center plumb mark right under the hanging white thread
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#002147';
    ctx.fill();

    // Draw recorded resting lines right onto the paper underneath the magnet!
    marks.forEach(function (m, idx) {
      // angle = 0 -> North (-Y on canvas), clockwise positive
      var ux = Math.sin(m.rad);
      var uy = -Math.cos(m.rad);
      var span = R * 0.92;
      ctx.save();
      // Crisp pencil/ink resting line across the paper
      ctx.strokeStyle = 'rgba(190, 18, 60, 0.78)';
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.moveTo(cx - ux * span, cy - uy * span);
      ctx.lineTo(cx + ux * span, cy + uy * span);
      ctx.stroke();
      ctx.setLineDash([]);

      // Filled red marker dot on the North-pointing end of the resting line
      var ex = cx + ux * (span + 4);
      var ey = cy + uy * (span + 4);
      ctx.beginPath();
      ctx.arc(ex, ey, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#DC143C';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Subtle trial number badge next to the end dot
      var lx = cx + ux * (span - 32) + (-uy) * (16 + (idx % 3) * 14);
      var ly = cy + uy * (span - 32) + (ux) * (16 + (idx % 3) * 14);
      ctx.font = '800 22px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillStyle = '#9f1239';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('#' + (idx + 1), lx, ly);
      ctx.restore();
    });

    if (paperTex) paperTex.needsUpdate = true;
  }

  /* ───────────────────────── 3D Models: Bar Magnet, Square Brown Table, Static White Thread ───────────────────────── */
  function buildBarMagnet() {
    var g = new THREE.Group();
    var commonMat = { metalness: 0.34, roughness: 0.36, bumpMap: texMap.bump, bumpScale: 0.008 };
    // BoxGeometry(BAR_W, BAR_H, BAR_L): [+X, -X, +Y, -Y, +Z(S), -Z(N)]
    var mats = [
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.sideBR }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.sideRB }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.topNS }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.botSN }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.blueEnd }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.redEnd }, commonMat))
    ];

    var body = new THREE.Mesh(new THREE.BoxGeometry(BAR_W, BAR_H, BAR_L), mats);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Machined steel center divider seam (matches Lab 2 bar magnet)
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    var seam = new THREE.Mesh(new THREE.BoxGeometry(BAR_W + 0.008, BAR_H + 0.008, 0.022), steelMat);
    g.add(seam);

    // Metallic bevel pole end caps at N (-Z) and S (+Z)
    var tipMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.30 });
    [-1, 1].forEach(function (dir) {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(BAR_W - 0.04, BAR_H - 0.04, 0.03), tipMat);
      cap.position.z = dir * (BAR_L * 0.5 + 0.004);
      cap.castShadow = true;
      g.add(cap);
    });

    // Neat white string loop tied snugly around the middle of the bar magnet
    var threadMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, metalness: 0.02 });
    var loop = new THREE.Mesh(new THREE.BoxGeometry(BAR_W + 0.04, BAR_H + 0.04, 0.045), threadMat);
    g.add(loop);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), threadMat);
    knot.position.set(0, BAR_H * 0.5 + 0.025, 0);
    g.add(knot);

    return g;
  }

  function buildSquareBrownTable() {
    var g = new THREE.Group();
    var woodTex = makeWoodTexture();
    var woodTopMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.66,
      metalness: 0.04,
      transparent: true,
      opacity: 1.0
    });
    var woodLegMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0xe6d3c2,
      roughness: 0.72,
      metalness: 0.03
    });
    tableTopMats.push(woodTopMat);

    // Square brown tabletop
    tableTopMesh = new THREE.Mesh(new THREE.BoxGeometry(TABLE_SIZE, TABLE_THICK, TABLE_SIZE), woodTopMat);
    tableTopMesh.position.set(0, TABLE_UNDER_Y + TABLE_THICK * 0.5, 0);
    tableTopMesh.castShadow = true;
    tableTopMesh.receiveShadow = true;
    g.add(tableTopMesh);

    // 4 square brown wooden legs standing solidly on the ground (y = 0)
    var legW = 0.26;
    var legH = TABLE_UNDER_Y;
    var inset = TABLE_SIZE * 0.5 - 0.34;
    var legGeo = new THREE.BoxGeometry(legW, legH, legW);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
      var leg = new THREE.Mesh(legGeo, woodLegMat);
      leg.position.set(c[0] * inset, legH * 0.5, c[1] * inset);
      leg.castShadow = true;
      leg.receiveShadow = true;
      g.add(leg);
    });

    // Wooden apron rails beneath the 4 edges of the tabletop
    var railH = 0.22;
    var railT = 0.12;
    var railSpan = inset * 2 - legW;
    var railY = TABLE_UNDER_Y - railH * 0.5;
    var railFB = new THREE.BoxGeometry(railSpan, railH, railT);
    var railLR = new THREE.BoxGeometry(railT, railH, railSpan);
    [-1, 1].forEach(function (s) {
      var fb = new THREE.Mesh(railFB, woodLegMat);
      fb.position.set(0, railY, s * inset);
      fb.castShadow = true;
      g.add(fb);
      var lr = new THREE.Mesh(railLR, woodLegMat);
      lr.position.set(s * inset, railY, 0);
      lr.castShadow = true;
      g.add(lr);
    });

    // Small brass eyelet hook in the exact center underside of the table where the white string hangs
    var hookMat = new THREE.MeshStandardMaterial({ color: 0xc9a24b, metalness: 0.8, roughness: 0.28 });
    var mount = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16), hookMat);
    mount.position.set(0, TABLE_UNDER_Y - 0.015, 0);
    g.add(mount);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 10, 20), hookMat);
    ring.position.set(0, TABLE_UNDER_Y - 0.06, 0);
    g.add(ring);

    return g;
  }

  function buildStaticWhiteThread() {
    var topY = TABLE_UNDER_Y - 0.05;
    var botY = MAGNET_Y + BAR_H * 0.5 + 0.01;
    var len = topY - botY;
    var geo = new THREE.CylinderGeometry(0.018, 0.018, len, 10);
    var mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.02 });
    var thread = new THREE.Mesh(geo, mat);
    thread.position.set(0, botY + len * 0.5, 0);
    thread.castShadow = true;
    return thread;
  }

  /* ───────────────────────── Actions & UI Readouts ───────────────────────── */
  function nudge() {
    pushCount++;
    // Randomly rotate the magnet by strictly more than 40 degrees on either side (48° to 155° left or right)
    var side = Math.random() < 0.5 ? -1 : 1;
    var degOffset = 48 + Math.random() * 107;
    var radOffset = side * degOffset * Math.PI / 180;
    angle = normAngle(radOffset);
    // Give a gentle physical swing velocity so it peaks and oscillates back and forth to True North
    omega = side * (1.15 + Math.random() * 1.25);
    updateUI();
  }

  function recordMark() {
    var deg = deg360(angle);
    var dir = compassDir(deg);
    marks.push({ deg: deg, dir: dir, rad: angle });
    redrawPaperTexture();
    updateUI();
  }

  function clearMarks() {
    marks = [];
    redrawPaperTexture();
    updateUI();
  }

  function updateUI() {
    var deg = deg360(angle);
    var dir = compassDir(deg);
    var settled = isSettled();

    var hEl = LAB.$('d-heading');
    hEl.textContent = deg + '° (' + dir + ')';
    hEl.className = settled ? 'pos' : '';

    var stEl = LAB.$('d-state');
    stEl.textContent = settled ? 'Settled along North–South' : 'Swinging back toward N–S…';

    var step = marks.length === 0 ? 0 : (marks.length < 2 ? 1 : 3);
    LAB.steps('d-steps', step);

    var tbl = LAB.$('d-table');
    if (!marks.length) {
      tbl.innerHTML = '<span class="sub">No resting lines marked yet. Give the magnet a gentle push, wait for it to settle, then press <b>Mark resting line</b>.</span>';
    } else {
      var rows = marks.slice(-6).map(function (m, i) {
        return '<tr><td>#' + (marks.length - Math.min(marks.length, 6) + i + 1) + '</td><td>' + m.deg + '° (' + m.dir + ')</td></tr>';
      }).join('');
      tbl.innerHTML = '<table><thead><tr><th>Trial</th><th>Rested pointing</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }

    var exp = LAB.$('suspend-explain');
    if (!settled) {
      exp.innerHTML = 'Notice the restoring pull! Earth acts like a giant magnet, pulling the freely suspended <b>bar magnet</b> back and forth with damped oscillations toward the <b>north–south</b> direction.';
    } else if (marks.length >= 2) {
      exp.innerHTML = 'Look at the paper beneath the magnet — every marked resting line aligns along the <b>north–south</b> direction! The red-marked end that always points North is called the <b>North-seeking pole (North pole)</b>.';
    } else {
      exp.innerHTML = 'The freely suspended <b>bar magnet</b> has come to rest along the <b>north–south</b> direction. Press <b>Mark resting line</b> to draw its resting line on the paper below, then click <b>Give a gentle push</b> to test again!';
    }
  }

  /* ───────────────────────── Damped Torsional Physics ───────────────────────── */
  function stepPhysics(dt) {
    // Smooth camera orbit interpolation
    cam.theta += (cam.tTheta - cam.theta) * Math.min(1, dt * 14);
    cam.phi += (cam.tPhi - cam.phi) * Math.min(1, dt * 14);
    cam.radius += (cam.tRadius - cam.radius) * Math.min(1, dt * 14);
    updateCamera();

    var prevSettled = isSettled();
    var a = normAngle(angle);
    // Restoring torque from Earth's magnetic field toward True North (angle = 0)
    var torque = -8.2 * Math.sin(a);
    omega += torque * dt;
    // Realistic air & thread viscous damping so it swings back & forth visibly before settling
    omega *= Math.exp(-0.92 * dt);
    angle = normAngle(angle + omega * dt);

    if (Math.abs(omega) < 0.012 && Math.abs(angle) < 0.012) {
      angle = 0;
      omega = 0;
    }

    if (magnetGroup) {
      // Clockwise compass angle from above -> rotation.y = -angle in Three.js right-handed coords
      magnetGroup.rotation.y = -angle;
    }

    if (prevSettled !== isSettled() || Math.abs(omega) > 0.025) {
      updateUI();
    }
  }

  /* ───────────────────────── 3D Orbit Camera Controls ───────────────────────── */
  function updateCamera() {
    if (!camera) return;
    var sinPhi = Math.sin(cam.phi);
    var cx = TARGET.x + cam.radius * sinPhi * Math.sin(cam.theta);
    var cy = Math.max(0.28, TARGET.y + cam.radius * Math.cos(cam.phi));
    var cz = TARGET.z + cam.radius * sinPhi * Math.cos(cam.theta);
    camera.position.set(cx, cy, cz);
    camera.lookAt(TARGET);

    // If user tilts camera high above the tabletop to peek straight down at the paper, gently fade tabletop so view isn't blocked
    var targetOp = cy > TABLE_TOP_Y - 0.15 ? 0.25 : 1.0;
    tableTopMats.forEach(function (m) {
      m.opacity += (targetOp - m.opacity) * 0.15;
      m.depthWrite = m.opacity > 0.85;
    });
  }

  function resetCamera() {
    cam.tTheta = DEFAULT_CAM.theta;
    cam.tPhi = DEFAULT_CAM.phi;
    cam.tRadius = DEFAULT_CAM.radius;
  }

  function bindPointerEvents() {
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    canvas.addEventListener('pointerdown', function (ev) {
      activePointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var keys = Object.keys(activePointers);
      if (keys.length === 2) {
        var a = activePointers[keys[0]], b = activePointers[keys[1]];
        pinchDist0 = Math.hypot(a.x - b.x, a.y - b.y);
        orbiting = false;
        return;
      }
      orbiting = true;
      lastPtr.x = ev.clientX;
      lastPtr.y = ev.clientY;
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });

    canvas.addEventListener('pointermove', function (ev) {
      if (activePointers[ev.pointerId]) {
        activePointers[ev.pointerId].x = ev.clientX;
        activePointers[ev.pointerId].y = ev.clientY;
      }
      var keys = Object.keys(activePointers);
      if (keys.length >= 2) {
        var a = activePointers[keys[0]], b = activePointers[keys[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist0 > 0) {
          cam.tRadius = LAB.clamp(cam.tRadius * (pinchDist0 / d), 4.2, 13.5);
        }
        pinchDist0 = d;
        return;
      }
      if (orbiting) {
        var dx = ev.clientX - lastPtr.x;
        var dy = ev.clientY - lastPtr.y;
        lastPtr.x = ev.clientX;
        lastPtr.y = ev.clientY;
        cam.tTheta -= dx * 0.0085;
        cam.tPhi = LAB.clamp(cam.tPhi - dy * 0.0075, 0.16, 1.48);
      } else {
        canvas.style.cursor = 'grab';
      }
    });

    function endPtr(ev) {
      delete activePointers[ev.pointerId];
      if (Object.keys(activePointers).length === 0) {
        orbiting = false;
        canvas.style.cursor = 'grab';
      }
      try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    }

    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    canvas.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      cam.tRadius = LAB.clamp(cam.tRadius + ev.deltaY * 0.006, 4.2, 13.5);
    }, { passive: false });
  }

  /* ───────────────────────── Scene Initialization ───────────────────────── */
  function resizeRenderer() {
    if (!renderer || !camera || !canvas) return;
    var r = canvas.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  }

  function initScene() {
    canvas = LAB.$('c-suspend');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef3f9);

    camera = new THREE.PerspectiveCamera(42, 1.33, 0.1, 80);
    updateCamera();

    // Bright studio lighting so both the table AND the under-table magnet & compass paper are super clear
    var hemi = new THREE.HemisphereLight(0xffffff, 0xdbe4ef, 1.05);
    scene.add(hemi);

    var key = new THREE.DirectionalLight(0xfffcf5, 1.05);
    key.position.set(6.5, 9.5, 7.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 28;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0006;
    scene.add(key);

    // Soft side fill lights aimed under the table so the hanging magnet & paper stay bright & legible
    var fill1 = new THREE.DirectionalLight(0xf0f6ff, 0.55);
    fill1.position.set(-5.5, 2.2, 5.5);
    scene.add(fill1);

    var fill2 = new THREE.DirectionalLight(0xfff7ed, 0.38);
    fill2.position.set(4.5, 1.8, -5.5);
    scene.add(fill2);

    // Ground floor (y = 0)
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.92, metalness: 0.02 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Square brown wooden table standing on the ground
    scene.add(buildSquareBrownTable());

    // White sheet of paper with cardinal directions lying on the ground directly below the magnet
    paperCanvas = document.createElement('canvas');
    paperCanvas.width = 1024;
    paperCanvas.height = 1024;
    paperTex = new THREE.CanvasTexture(paperCanvas);
    setSRGB(paperTex);
    paperTex.anisotropy = 4;
    redrawPaperTexture();

    var paperEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.95 });
    var paperTopMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.88, metalness: 0.0 });
    var paperMesh = new THREE.Mesh(
      new THREE.BoxGeometry(PAPER_SIZE, PAPER_THICK, PAPER_SIZE),
      [paperEdgeMat, paperEdgeMat, paperTopMat, paperEdgeMat, paperEdgeMat, paperEdgeMat]
    );
    paperMesh.position.set(0, PAPER_THICK * 0.5, 0);
    paperMesh.receiveShadow = true;
    paperMesh.castShadow = true;
    scene.add(paperMesh);

    // Static white hanging thread from center underside of the table down to the magnet
    scene.add(buildStaticWhiteThread());

    // Prepare Lab 2 Nano Banana textures for the 3D bar magnet
    makeCanvasTex('topNS', 256, 512);
    makeCanvasTex('botSN', 256, 512);
    makeCanvasTex('sideRB', 512, 128);
    makeCanvasTex('sideBR', 512, 128);
    makeCanvasTex('redEnd', 256, 256);
    makeCanvasTex('blueEnd', 256, 256);
    makeCanvasTex('bump', 256, 256, true);
    paintMagnetTextures(null);

    albedoImg = new Image();
    albedoImg.crossOrigin = 'anonymous';
    albedoImg.onload = function () { paintMagnetTextures(albedoImg); };
    albedoImg.src = 'textures/magnet-albedo.jpg';

    // Freely suspended 3D bar magnet hanging ~1 cm above the paper
    magnetGroup = buildBarMagnet();
    magnetGroup.position.set(0, MAGNET_Y, 0);
    magnetGroup.rotation.y = -angle;
    scene.add(magnetGroup);

    if (window.ResizeObserver) new ResizeObserver(resizeRenderer).observe(canvas);
    else window.addEventListener('resize', resizeRenderer);
    resizeRenderer();
    bindPointerEvents();
  }

  /* ───────────────────────── Registration ───────────────────────── */
  LAB.register('suspend', {
    init: function () {
      initScene();

      LAB.$('d-nudge').addEventListener('click', nudge);
      LAB.$('d-rec').addEventListener('click', recordMark);
      LAB.$('d-clear').addEventListener('click', clearMarks);
      var rv = LAB.$('d-reset-view');
      if (rv) rv.addEventListener('click', resetCamera);

      // Start at predetermined non-North angle so user immediately observes damped oscillation to True North
      angle = INIT_ANGLE;
      omega = 0;
      updateUI();
    },
    frame: function (dt) {
      if (!renderer || !scene || !camera) return;
      stepPhysics(dt);
      renderer.render(scene, camera);
    },
    show: function () {
      resizeRenderer();
    }
  });
})();
