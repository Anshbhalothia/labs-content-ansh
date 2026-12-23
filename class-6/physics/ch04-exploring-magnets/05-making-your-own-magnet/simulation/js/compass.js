/* Activity 4.5: Let us construct — 3D iron sewing needle magnetised by a 3D bar magnet on a table, then floated on a 3D cork inside a rimmed water bowl compass. */
(function () {
  var TARGET_STROKES = 30;
  var stageMode = 'rub'; // 'rub' | 'float'
  var strokes = 0;
  var warnReverse = false;

  // World dimensions
  var TABLE_W = 9.6;
  var TABLE_D = 6.2;
  var TABLE_THICK = 0.28;

  // Stage 1 (Rub): plain paper sheet + sewing needle on table + draggable 3D bar magnet
  var SHEET_W = 6.8;
  var SHEET_D = 3.3;
  var SHEET_THICK = 0.022;
  var NEEDLE_LEN = 4.30; // X from -2.15 (eye) to +2.15 (sharp tip)
  var NEEDLE_R = 0.095;
  var NEEDLE_Y = SHEET_THICK + NEEDLE_R + 0.002;
  var BAR_W = 0.56, BAR_L = 2.24, BAR_D = 0.36; // vertical bar magnet (N at bottom y=0, S at top y=BAR_L)

  var magPos = { x: -1.85, y: NEEDLE_Y + 0.42 };
  var autoStroking = false, autoT = 0, autoLeft = 0;
  var strokeProgress = 0;
  var lastDragX = 0;
  var domainSeeds = [2.4, -1.85, 0.95, -2.7, 1.9, -0.85, 2.75, -2.1];

  // Stage 2 (Float): 3D bowl with hedged cardinal rim, water, floating Nano Banana cork + needle
  var WATER_Y = 0.76;
  var CORK_R = 0.68;
  var CORK_H = 0.24;
  var FLOAT_NEEDLE_LEN = 3.05;
  var corkAngle = 1.25; // radians; 0 = needle North tip pointing True North (-Z), clockwise positive
  var corkOmega = 0;
  var spinCount = 0;
  var rippleT = 0;

  // Three.js scene references
  var canvas, renderer, scene, camera;
  var rubGroup, floatGroup;
  var magnetGroup;
  var rubNeedleGroup;
  var domainArrows = [];
  var warnSprite;
  var corkAssembly;
  var rippleRings = [];
  var texCanvases = {}, texMap = {};
  var needleTex, needleBumpTex, corkTex, corkBumpTex;
  var setStageSeg;

  // Camera state (smoothly adapts per tab; drag empty space to orbit, scroll/pinch to zoom)
  var DEFAULT_RUB_CAM = { theta: 0.14, phi: 1.06, radius: 7.4, ty: 0.72 };
  var DEFAULT_FLOAT_CAM = { theta: 0.08, phi: 0.70, radius: 7.5, ty: 0.58 };
  var targetVec = new THREE.Vector3(0, DEFAULT_RUB_CAM.ty, 0);
  var cam = {
    theta: DEFAULT_RUB_CAM.theta, phi: DEFAULT_RUB_CAM.phi, radius: DEFAULT_RUB_CAM.radius, ty: DEFAULT_RUB_CAM.ty,
    tTheta: DEFAULT_RUB_CAM.theta, tPhi: DEFAULT_RUB_CAM.phi, tRadius: DEFAULT_RUB_CAM.radius, tTy: DEFAULT_RUB_CAM.ty
  };

  // Pointer & raycasting
  var raycaster = new THREE.Raycaster();
  var rubPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // vertical Z = 0 plane for stroking
  var waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_Y); // horizontal water plane
  var hitPoint = new THREE.Vector3();
  var pointerMode = null; // 'magnet' | 'cork' | 'orbit' | 'pinch' | null
  var dragOffset = { x: 0, y: 0 };
  var corkDragAngleOff = 0;
  var lastCorkA = 0, lastCorkT = 0;
  var lastPtr = { x: 0, y: 0 };
  var activePointers = {};
  var pinchDist0 = 0;
  var hoveringInteract = false;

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

  function magStrength() {
    return LAB.clamp(strokes / TARGET_STROKES, 0, 1);
  }

  /* ───────────────────────── Nano Banana Texture Loading (Magnet, Needle Steel, Cork) ───────────────────────── */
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
    // Magnet is oriented vertically along Y: bottom half (y: 0..BAR_L/2) = Red/N, top half (y: BAR_L/2..BAR_L) = Blue/S
    // Front (+Z) & Back (-Z) tall faces: canvas top = +Y (Blue/S), canvas bottom = -Y (Red/N)
    (function () {
      var c = texCanvases.magFace, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        var rw = Math.floor(img.width * 0.48);
        var bx = Math.ceil(img.width * 0.52);
        // Top half of canvas (+Y) = Cobalt Blue (S); Bottom half (-Y) = Crimson Red (N)
        ctx.drawImage(img, bx, 0, img.width - bx, img.height, 0, 0, w, h / 2);
        ctx.drawImage(img, 0, 0, rw, img.height, 0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, h / 2 - 3, w, 6);
      } else {
        ctx.fillStyle = '#1a66c4'; ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, h / 2 - 3, w, 6);
      }
      var grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0.20)');
      grad.addColorStop(0.14, 'rgba(255,255,255,0.03)');
      grad.addColorStop(0.86, 'rgba(0,0,0,0.04)');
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
      ctx.fillText('S', w * 0.5 + 2, h * 0.24 + 2);
      ctx.fillText('N', w * 0.5 + 2, h * 0.76 + 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('S', w * 0.5, h * 0.24);
      ctx.fillText('N', w * 0.5, h * 0.76);
      texMap.magFace.needsUpdate = true;
    })();

    // Narrow side faces (+X, -X)
    (function () {
      var c = texCanvases.magSide, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        var rw = Math.floor(img.width * 0.48);
        var bx = Math.ceil(img.width * 0.52);
        ctx.drawImage(img, bx, 0, img.width - bx, img.height, 0, 0, w, h / 2);
        ctx.drawImage(img, 0, 0, rw, img.height, 0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, h / 2 - 3, w, 6);
      } else {
        ctx.fillStyle = '#1a66c4'; ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, h / 2, w, h / 2);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, h / 2 - 3, w, 6);
      }
      texMap.magSide.needsUpdate = true;
    })();

    // Red bottom end (-Y) & Blue top end (+Y)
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

    // Brushed bump map
    (function () {
      var c = texCanvases.magBump, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        ctx.filter = 'grayscale(100%) contrast(150%)';
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, w, h);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
      }
      texMap.magBump.needsUpdate = true;
    })();
  }

  function initImageTexturePair(src, fallbackFn, repeatX, repeatY) {
    var cAlbedo = document.createElement('canvas');
    cAlbedo.width = 512; cAlbedo.height = 512;
    fallbackFn(cAlbedo.getContext('2d'), 512, 512);

    var cBump = document.createElement('canvas');
    cBump.width = 256; cBump.height = 256;
    var bCtx = cBump.getContext('2d');
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);

    var tAlb = new THREE.CanvasTexture(cAlbedo);
    setSRGB(tAlb);
    tAlb.anisotropy = 4;
    if (repeatX || repeatY) {
      tAlb.wrapS = THREE.RepeatWrapping;
      tAlb.wrapT = THREE.RepeatWrapping;
      tAlb.repeat.set(repeatX || 1, repeatY || 1);
    }

    var tBump = new THREE.CanvasTexture(cBump);
    if (repeatX || repeatY) {
      tBump.wrapS = THREE.RepeatWrapping;
      tBump.wrapT = THREE.RepeatWrapping;
      tBump.repeat.set(repeatX || 1, repeatY || 1);
    }

    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      cAlbedo.getContext('2d').drawImage(img, 0, 0, 512, 512);
      tAlb.needsUpdate = true;
      bCtx.filter = 'grayscale(100%) contrast(155%)';
      bCtx.drawImage(img, 0, 0, 256, 256);
      bCtx.filter = 'none';
      tBump.needsUpdate = true;
    };
    img.src = src;
    return { albedo: tAlb, bump: tBump };
  }

  /* ───────────────────────── Procedural Wood, Floor & Bowl Hedged-Rim Cardinal Texture ───────────────────────── */
  function makeWoodTexture(seedVal) {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#875732';
    ctx.fillRect(0, 0, 1024, 512);

    var rand = seeded(seedVal || 5052026);
    for (var p = 0; p < 4; p++) {
      var py = p * 128;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(255,225,188,0.04)';
      ctx.fillRect(0, py, 1024, 128);
      ctx.fillStyle = 'rgba(42,20,8,0.22)';
      ctx.fillRect(0, py, 1024, 2);
    }
    for (var i = 0; i < 520; i++) {
      var y = rand() * 512;
      var h = 1 + rand() * 3.2;
      var dark = rand() > 0.4;
      ctx.fillStyle = dark
        ? 'rgba(46, 22, 8, ' + (0.05 + rand() * 0.13) + ')'
        : 'rgba(196, 142, 92, ' + (0.05 + rand() * 0.10) + ')';
      ctx.fillRect(0, y, 1024, h);
    }
    ctx.strokeStyle = 'rgba(42,20,8,0.25)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 1014, 502);

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.anisotropy = 4;
    return tex;
  }

  function makeFloorTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#e7edf4';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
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
    tex.repeat.set(12, 12);
    return tex;
  }

  function makeBowlRimTexture(innerR, outerR) {
    // 1024x1024 planar UV texture mapped directly onto the flat hedged rim of the 3D bowl!
    // Canvas top (y=0) -> -Z (North), bottom -> +Z (South), right -> +X (East), left -> -X (West)
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    var ctx = c.getContext('2d');
    var cx = 512, cy = 512;
    var rOutPx = 512;
    var rInPx = (innerR / outerR) * 512;
    var rMidPx = (rInPx + rOutPx) * 0.5;

    // Warm porcelain ceramic rim base
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle recessed groove lines framing the flat hedged rim
    ctx.beginPath();
    ctx.arc(cx, cy, rOutPx - 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, rInPx + 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Degree tick marks etched around the hedged rim
    for (var deg = 0; deg < 360; deg += 15) {
      var rad = (deg - 90) * Math.PI / 180;
      if (deg % 90 === 0) continue; // cardinal badges sit here
      var is45 = deg % 45 === 0;
      var t0 = rInPx + 8;
      var t1 = is45 ? rInPx + 24 : rInPx + 18;
      ctx.strokeStyle = is45 ? '#334155' : '#94a3b8';
      ctx.lineWidth = is45 ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * t0, cy + Math.sin(rad) * t0);
      ctx.lineTo(cx + Math.cos(rad) * t1, cy + Math.sin(rad) * t1);
      ctx.stroke();
    }

    // Subtle intercardinal labels (NE, SE, SW, NW) printed along the rim
    ctx.font = '800 26px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [
      { t: 'NE', a: -45 }, { t: 'SE', a: 45 },
      { t: 'SW', a: 135 }, { t: 'NW', a: -135 }
    ].forEach(function (it) {
      var r = it.a * Math.PI / 180;
      var x = cx + Math.cos(r) * (rMidPx + 4);
      var y = cy + Math.sin(r) * (rMidPx + 4);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillText(it.t, 0, 0);
      ctx.restore();
    });

    // Bold Cardinal Badges directly on top of the hedged rim (N, S, E, W)
    function drawRimDir(letter, degAngle, bg, fg) {
      var rad = (degAngle - 90) * Math.PI / 180;
      var x = cx + Math.cos(rad) * rMidPx;
      var y = cy + Math.sin(rad) * rMidPx;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.font = '800 44px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, x, y + 2);
      ctx.restore();
    }

    drawRimDir('N', 0,   '#DC143C', '#ffffff');
    drawRimDir('E', 90,  '#002147', '#ffffff');
    drawRimDir('S', 180, '#1f74d6', '#ffffff');
    drawRimDir('W', 270, '#002147', '#ffffff');

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.anisotropy = 4;
    return tex;
  }

  function makePillSprite(text, bg, fg, scaleX, scaleY) {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    var ctx = c.getContext('2d');
    var r = 38;
    ctx.beginPath();
    ctx.moveTo(r + 10, 12);
    ctx.lineTo(c.width - r - 10, 12);
    ctx.quadraticCurveTo(c.width - 10, 12, c.width - 10, r + 12);
    ctx.lineTo(c.width - 10, c.height - r - 12);
    ctx.quadraticCurveTo(c.width - 10, c.height - 12, c.width - r - 10, c.height - 12);
    ctx.lineTo(r + 10, c.height - 12);
    ctx.quadraticCurveTo(10, c.height - 12, 10, c.height - r - 12);
    ctx.lineTo(10, r + 12);
    ctx.quadraticCurveTo(10, 12, r + 10, 12);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();

    ctx.font = '800 30px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2 + 2);

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(scaleX || 2.8, scaleY || 0.52, 1);
    sp.renderOrder = 12;
    return sp;
  }

  /* ───────────────────────── 3D Models: Bar Magnet, Sewing Needle, Dipole Field Lines, Bowl, Cork ───────────────────────── */
  function buildBarMagnet() {
    // Pivot origin (0, 0, 0) is right at the bottom Red/North pole tip!
    var g = new THREE.Group();
    var commonMat = { metalness: 0.34, roughness: 0.36, bumpMap: texMap.magBump, bumpScale: 0.008 };

    // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z
    var mats = [
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.magSide }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.magSide }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.blueEnd }, commonMat)), // +Y (S end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.redEnd }, commonMat)),  // -Y (N end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.magFace }, commonMat)), // +Z front
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.magFace }, commonMat)), // -Z back
    ];

    var body = new THREE.Mesh(new THREE.BoxGeometry(BAR_W, BAR_L, BAR_D), mats);
    body.position.y = BAR_L * 0.5 + 0.02;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.isMagnet = true;
    g.add(body);

    // Center machined steel divider seam
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    var seam = new THREE.Mesh(new THREE.BoxGeometry(BAR_W + 0.008, 0.024, BAR_D + 0.008), steelMat);
    seam.position.y = BAR_L * 0.5 + 0.02;
    seam.userData.isMagnet = true;
    g.add(seam);

    // Metallic pole tip bevel caps
    var tipMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.30 });
    [0.016, BAR_L + 0.024].forEach(function (py) {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(BAR_W - 0.04, 0.032, BAR_D - 0.04), tipMat);
      cap.position.y = py;
      cap.castShadow = true;
      cap.userData.isMagnet = true;
      g.add(cap);
    });

    // Generous invisible drag hit-box
    var hit = new THREE.Mesh(
      new THREE.BoxGeometry(BAR_W + 0.65, BAR_L + 0.50, BAR_D + 0.70),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = BAR_L * 0.5;
    hit.userData.isMagnet = true;
    g.add(hit);

    return g;
  }

  function buildSewingNeedle(totalLen, radius, axis) {
    // Builds a genuine 3D solid-grey iron sewing needle with brushed metallic micro-grain,
    // a real see-through sculpted eye hole, and tapered sharp cone point.
    // Built along local +X (eye at -L/2, sharp North tip at +L/2); if axis === 'z', rotated so tip is -Z (North).
    var root = new THREE.Group();
    var inner = new THREE.Group();
    root.add(inner);

    var steelMat = new THREE.MeshStandardMaterial({
      map: needleTex,
      bumpMap: needleBumpTex,
      bumpScale: 0.007,
      color: 0x8b95a3,
      metalness: 0.28,
      roughness: 0.44
    });

    var tipLen = totalLen * 0.19;
    var eyeLen = totalLen * 0.14;
    var shaftLen = totalLen - tipLen - eyeLen;

    // 1. Main cylindrical shaft
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.96, shaftLen, 24), steelMat);
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.x = (eyeLen - tipLen) * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    inner.add(shaft);

    // 2. Sharp tapered needle point (+X end)
    var tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.96, tipLen, 24), steelMat);
    tip.rotation.z = -Math.PI / 2;
    tip.position.x = totalLen * 0.5 - tipLen * 0.5;
    tip.castShadow = true;
    inner.add(tip);

    // 3. Sculpted flattened sewing needle eye (-X end) with a real see-through eye hole!
    var eyeShape = new THREE.Shape();
    var ew = eyeLen * 0.55;
    var eh = radius * 1.48;
    eyeShape.absellipse(0, 0, ew, eh, 0, Math.PI * 2, false, 0);

    var hole = new THREE.Path();
    hole.absellipse(-ew * 0.05, 0, ew * 0.52, eh * 0.42, 0, Math.PI * 2, true, 0);
    eyeShape.holes.push(hole);

    var eyeGeo = new THREE.ExtrudeGeometry(eyeShape, {
      depth: radius * 0.85,
      bevelEnabled: true,
      bevelThickness: radius * 0.24,
      bevelSize: radius * 0.18,
      bevelSegments: 2,
      curveSegments: 20
    });
    eyeGeo.center();
    var eyeMesh = new THREE.Mesh(eyeGeo, steelMat);
    eyeMesh.rotation.x = Math.PI / 2; // Eye opening clearly visible from above!
    eyeMesh.position.x = -totalLen * 0.5 + eyeLen * 0.52;
    eyeMesh.castShadow = true;
    eyeMesh.receiveShadow = true;
    inner.add(eyeMesh);

    if (axis === 'z') {
      // Rotate so local +X (pointed North tip) points along -Z (True North)
      inner.rotation.y = Math.PI / 2;
    }

    return root;
  }

  function buildDomainArrow() {
    var g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ color: 0x002147, roughness: 0.35, metalness: 0.2 });
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10), mat);
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.x = -0.04;
    g.add(shaft);

    var head = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.14, 12), mat);
    head.rotation.z = -Math.PI / 2;
    head.position.x = 0.13;
    g.add(head);

    return { group: g, mat: mat };
  }

  function buildStrokeGuideArc() {
    var g = new THREE.Group();
    // Dashed stroke guide loop: left->right along needle, high arc back through air
    var pts = [];
    for (var i = 0; i <= 16; i++) {
      var u = i / 16;
      pts.push(new THREE.Vector3(-1.95 + u * 3.90, NEEDLE_Y + 0.32, -0.35));
    }
    for (var j = 1; j <= 24; j++) {
      var r = j / 24;
      pts.push(new THREE.Vector3(1.95 - r * 3.90, NEEDLE_Y + 0.32 + Math.sin(r * Math.PI) * 1.45, -0.35));
    }
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    var mat = new THREE.LineDashedMaterial({
      color: 0x002147, transparent: true, opacity: 0.32, dashSize: 0.16, gapSize: 0.10
    });
    var line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    g.add(line);

    // Little red direction arrows along bottom (left->right) and top (right->left)
    var arrMat = new THREE.MeshBasicMaterial({ color: 0xdc143c, transparent: true, opacity: 0.65 });
    var botArr = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 10), arrMat);
    botArr.rotation.z = -Math.PI / 2;
    botArr.position.set(0, NEEDLE_Y + 0.32, -0.35);
    g.add(botArr);

    var topArr = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 10), arrMat);
    topArr.rotation.z = Math.PI / 2;
    topArr.position.set(0, NEEDLE_Y + 1.77, -0.35);
    g.add(topArr);

    return g;
  }

  function buildRimmedBowl() {
    var g = new THREE.Group();
    var innerRimR = 2.18;
    var outerRimR = 2.68;

    // 3D Porcelain Ceramic Bowl with a wide flat hedged rim (LatheGeometry)
    var profile = [
      new THREE.Vector2(0.0,   0.004),
      new THREE.Vector2(1.58,  0.004),
      new THREE.Vector2(1.88,  0.14),
      new THREE.Vector2(2.14,  0.48),
      new THREE.Vector2(2.26,  0.86),
      // Step outward into the wide hedged rim ledge
      new THREE.Vector2(outerRimR, 0.88),
      new THREE.Vector2(outerRimR + 0.03, 0.96),
      new THREE.Vector2(outerRimR + 0.03, 1.00), // subtle raised outer hedge lip
      new THREE.Vector2(outerRimR - 0.02, 1.00),
      new THREE.Vector2(outerRimR - 0.02, 0.962),
      // Flat top rim ledge where N, S, E, W sit
      new THREE.Vector2(innerRimR, 0.962),
      // Smooth inner concave bowl cavity
      new THREE.Vector2(2.14, 0.92),
      new THREE.Vector2(2.02, 0.46),
      new THREE.Vector2(1.48, 0.15),
      new THREE.Vector2(0.0,  0.14)
    ];

    var ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.24,
      metalness: 0.04
    });
    var bowlMesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), ceramicMat);
    bowlMesh.castShadow = true;
    bowlMesh.receiveShadow = true;
    g.add(bowlMesh);

    // Subtle decorative Oxford-blue trim band around the outer bowl wall
    var bandMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2.22, 2.17, 0.11, 72, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.3, metalness: 0.08, side: THREE.DoubleSide })
    );
    bandMesh.position.y = 0.66;
    g.add(bandMesh);

    // Flat top hedged-rim ring displaying crisp N, S, E, W cardinal directions!
    var rimGeo = new THREE.RingGeometry(innerRimR + 0.01, outerRimR - 0.03, 72, 1);
    // Explicitly assign planar UVs so (x, y) maps identically to the 1024x1024 canvas texture
    var posAttr = rimGeo.attributes.position;
    var uvAttr = rimGeo.attributes.uv;
    for (var i = 0; i < posAttr.count; i++) {
      var vx = posAttr.getX(i);
      var vy = posAttr.getY(i);
      uvAttr.setXY(i, 0.5 + vx / (2 * outerRimR), 0.5 + vy / (2 * outerRimR));
    }
    uvAttr.needsUpdate = true;

    var rimTex = makeBowlRimTexture(innerRimR, outerRimR);
    var rimOverlay = new THREE.Mesh(
      rimGeo,
      new THREE.MeshStandardMaterial({ map: rimTex, roughness: 0.30, metalness: 0.02 })
    );
    rimOverlay.rotation.x = -Math.PI / 2;
    rimOverlay.position.y = 0.967;
    rimOverlay.receiveShadow = true;
    g.add(rimOverlay);

    // Water volume + translucent shimmering water surface
    var waterBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.12, 1.56, WATER_Y - 0.15, 64),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, transparent: true, opacity: 0.24, roughness: 0.2 })
    );
    waterBase.position.y = (WATER_Y + 0.15) * 0.5;
    g.add(waterBase);

    var waterSurf = new THREE.Mesh(
      new THREE.CircleGeometry(2.12, 64),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.12,
        transparent: true,
        opacity: 0.74,
        roughness: 0.12,
        metalness: 0.15
      })
    );
    waterSurf.rotation.x = -Math.PI / 2;
    waterSurf.position.y = WATER_Y;
    waterSurf.receiveShadow = true;
    g.add(waterSurf);

    // Subtle North–South alignment reference hairline inside water
    var nsPts = [new THREE.Vector3(0, WATER_Y + 0.004, -2.02), new THREE.Vector3(0, WATER_Y + 0.004, 2.02)];
    var nsGeo = new THREE.BufferGeometry().setFromPoints(nsPts);
    var nsLine = new THREE.Line(nsGeo, new THREE.LineDashedMaterial({
      color: 0xdc143c, transparent: true, opacity: 0.30, dashSize: 0.14, gapSize: 0.12
    }));
    nsLine.computeLineDistances();
    g.add(nsLine);

    // Animated expanding water ripples
    for (var k = 0; k < 3; k++) {
      var rMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false });
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.0, 48), rMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = WATER_Y + 0.006;
      ring.userData.phase = k / 3;
      g.add(ring);
      rippleRings.push(ring);
    }

    return g;
  }

  function buildFloatingCorkWithNeedle() {
    var assembly = new THREE.Group();
    assembly.position.set(0, WATER_Y, 0);

    // 3D Natural Cork Disc textured with Nano Banana cork-albedo.jpg
    var corkSideMat = new THREE.MeshStandardMaterial({
      map: corkTex,
      bumpMap: corkBumpTex,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0.02
    });
    var corkTopMat = new THREE.MeshStandardMaterial({
      map: corkTex,
      bumpMap: corkBumpTex,
      bumpScale: 0.022,
      roughness: 0.85,
      metalness: 0.02
    });

    // Main cork disc (top at y = +0.11 above water, bottom submerged to y = -0.13)
    var corkMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(CORK_R, CORK_R * 0.96, CORK_H, 40),
      [corkSideMat, corkTopMat, corkTopMat]
    );
    corkMesh.position.y = -0.01;
    corkMesh.castShadow = true;
    corkMesh.receiveShadow = true;
    corkMesh.userData.isCork = true;
    assembly.add(corkMesh);

    // Subtle shallow chamfer bevel ring around top rim of cork
    var corkBevel = new THREE.Mesh(
      new THREE.TorusGeometry(CORK_R - 0.02, 0.022, 10, 40),
      corkTopMat
    );
    corkBevel.rotation.x = Math.PI / 2;
    corkBevel.position.y = CORK_H * 0.5 - 0.022;
    corkBevel.userData.isCork = true;
    assembly.add(corkBevel);

    // Twin small carved cork saddle tabs on top of the cork cradling the sewing needle
    [-0.10, 0.10].forEach(function (sx) {
      var tab = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 0.52), corkSideMat);
      tab.position.set(sx, CORK_H * 0.5 + 0.015, 0);
      tab.castShadow = true;
      tab.userData.isCork = true;
      assembly.add(tab);
    });

    // 3D Sewing needle placed cleanly ON TOP of the cork disc (tip pointing -Z = North!)
    var nRadius = 0.072;
    var builtNeedle = buildSewingNeedle(FLOAT_NEEDLE_LEN, nRadius, 'z');
    builtNeedle.position.set(0, CORK_H * 0.5 + nRadius - 0.005, 0);
    builtNeedle.traverse(function (o) { o.userData.isCork = true; });
    assembly.add(builtNeedle);

    // Generous invisible spin-drag hit cylinder
    var hit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, 0.55, 24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.16;
    hit.userData.isCork = true;
    assembly.add(hit);

    return assembly;
  }

  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xedf2f8);
    scene.fog = new THREE.Fog(0xedf2f8, 16, 30);

    camera = new THREE.PerspectiveCamera(38, 1.5, 0.1, 60);

    // Studio lab lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc7d2e0, 0.94));

    var key = new THREE.DirectionalLight(0xfffaf0, 1.15);
    key.position.set(4.5, 9.5, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    key.shadow.camera.left = -6.0;
    key.shadow.camera.right = 6.0;
    key.shadow.camera.top = 5.0;
    key.shadow.camera.bottom = -5.0;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.015;
    scene.add(key);

    var fill = new THREE.DirectionalLight(0xdbeafe, 0.45);
    fill.position.set(-5.8, 5.2, -4.5);
    scene.add(fill);

    // Floor beneath the 3D table
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.9, metalness: 0.02 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.4;
    floor.receiveShadow = true;
    scene.add(floor);

    // Shared 3D Wooden Table (top surface at y = 0)
    var woodTex = makeWoodTexture(5052026);
    var woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.04 });
    var tableTop = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W, TABLE_THICK, TABLE_D), woodMat);
    tableTop.position.y = -TABLE_THICK * 0.5;
    tableTop.receiveShadow = true;
    tableTop.castShadow = true;
    scene.add(tableTop);

    var darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.72 });
    var apron = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W - 0.5, 0.32, TABLE_D - 0.5), darkWoodMat);
    apron.position.y = -TABLE_THICK - 0.16;
    scene.add(apron);

    var legGeo = new THREE.BoxGeometry(0.32, 3.12, 0.32);
    var lx = TABLE_W * 0.5 - 0.55;
    var lz = TABLE_D * 0.5 - 0.55;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(function (pos) {
      var leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(pos[0], -TABLE_THICK - 1.56, pos[1]);
      scene.add(leg);
    });

    // Allocate & load Nano Banana textures (with immediate procedural fallback & CORS safety)
    makeCanvasTex('magFace', 256, 512, false);
    makeCanvasTex('magSide', 160, 512, false);
    makeCanvasTex('redEnd', 160, 160, false);
    makeCanvasTex('blueEnd', 160, 160, false);
    makeCanvasTex('magBump', 256, 256, true);
    paintMagnetTextures(null);

    var magImg = new Image();
    magImg.crossOrigin = 'anonymous';
    magImg.onload = function () { paintMagnetTextures(magImg); };
    magImg.src = 'textures/magnet-albedo.jpg';

    var needlePair = initImageTexturePair('textures/needle-albedo.jpg', function (ctx, w, h) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#9ba5b3');
      g.addColorStop(0.5, '#7e8896');
      g.addColorStop(1, '#9ea8b6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }, 2, 1);
    needleTex = needlePair.albedo;
    needleBumpTex = needlePair.bump;

    var corkPair = initImageTexturePair('textures/cork-albedo.jpg', function (ctx, w, h) {
      ctx.fillStyle = '#c99762';
      ctx.fillRect(0, 0, w, h);
      var rand = seeded(3311);
      for (var i = 0; i < 650; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(92,52,20,0.28)' : 'rgba(240,205,160,0.25)';
        ctx.fillRect(rand() * w, rand() * h, 3 + rand() * 8, 2 + rand() * 5);
      }
    }, 1, 1);
    corkTex = corkPair.albedo;
    corkBumpTex = corkPair.bump;

    /* ── Stage 1 Group (Plain White Sheet + Grey Needle on 3D Wooden Table) ── */
    rubGroup = new THREE.Group();
    scene.add(rubGroup);

    // Plain white paper sheet directly below the sewing needle (no labels or text)
    var sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = 512; sheetCanvas.height = 256;
    var sCtx = sheetCanvas.getContext('2d');
    sCtx.fillStyle = '#fcfbf8';
    sCtx.fillRect(0, 0, 512, 256);
    var sRand = seeded(5505);
    for (var si = 0; si < 1400; si++) {
      var sa = 0.014 + sRand() * 0.02;
      sCtx.fillStyle = sRand() > 0.5 ? 'rgba(148,163,184,' + sa + ')' : 'rgba(203,213,225,' + sa + ')';
      sCtx.fillRect(sRand() * 512, sRand() * 256, 2, 2);
    }
    var sheetTex = new THREE.CanvasTexture(sheetCanvas);
    setSRGB(sheetTex);
    sheetTex.anisotropy = 4;
    var plainSheet = new THREE.Mesh(
      new THREE.BoxGeometry(SHEET_W, SHEET_THICK, SHEET_D),
      new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.88, metalness: 0.01 })
    );
    plainSheet.position.y = SHEET_THICK * 0.5;
    plainSheet.receiveShadow = true;
    plainSheet.castShadow = true;
    rubGroup.add(plainSheet);

    // 3D Solid-Grey Iron Sewing Needle resting on top of the plain white sheet
    rubNeedleGroup = buildSewingNeedle(NEEDLE_LEN, NEEDLE_R, 'x');
    rubNeedleGroup.position.set(0, NEEDLE_Y, 0);
    rubGroup.add(rubNeedleGroup);

    // 3D Magnetic domain arrows lined up along the needle showing internal alignment
    for (var i = 0; i < domainSeeds.length; i++) {
      var arr = buildDomainArrow();
      var dx = -1.48 + (2.96) * (i / (domainSeeds.length - 1));
      arr.group.position.set(dx, NEEDLE_Y + 0.16, 0.36);
      rubGroup.add(arr.group);
      domainArrows.push(arr);
    }

    // Dashed one-way stroke arc guide
    rubGroup.add(buildStrokeGuideArc());

    // 3D Bar Magnet (Lab 2–4 model)
    magnetGroup = buildBarMagnet();
    magnetGroup.rotation.z = 0.38;
    magnetGroup.position.set(magPos.x, magPos.y, 0);
    rubGroup.add(magnetGroup);

    // Reverse-stroke warning pill
    warnSprite = makePillSprite('Lift magnet — stroke left → right only!', '#dc143c', '#ffffff', 3.4, 0.58);
    warnSprite.position.set(0, 2.55, 0);
    warnSprite.visible = false;
    rubGroup.add(warnSprite);

    /* ── Stage 2 Group (3D Rimmed Bowl + Water + Nano Banana Cork + Needle) ── */
    floatGroup = new THREE.Group();
    floatGroup.visible = false;
    scene.add(floatGroup);

    floatGroup.add(buildRimmedBowl());
    corkAssembly = buildFloatingCorkWithNeedle();
    floatGroup.add(corkAssembly);
  }

  function applyCameraPreset(preset, instant) {
    cam.tTheta = preset.theta;
    cam.tPhi = preset.phi;
    cam.tRadius = preset.radius;
    cam.tTy = preset.ty;
    if (instant) {
      cam.theta = preset.theta;
      cam.phi = preset.phi;
      cam.radius = preset.radius;
      cam.ty = preset.ty;
    }
  }

  function updateCamera(dt) {
    var k = Math.min(1, dt * 9);
    cam.theta += (cam.tTheta - cam.theta) * k;
    cam.phi += (cam.tPhi - cam.phi) * k;
    cam.radius += (cam.tRadius - cam.radius) * k;
    cam.ty += (cam.tTy - cam.ty) * k;

    targetVec.set(0, cam.ty, 0);
    var sinPhi = Math.sin(cam.phi);
    camera.position.set(
      targetVec.x + cam.radius * sinPhi * Math.sin(cam.theta),
      targetVec.y + cam.radius * Math.cos(cam.phi),
      targetVec.z + cam.radius * sinPhi * Math.cos(cam.theta)
    );
    camera.lookAt(targetVec);
  }

  function setMode(mode) {
    stageMode = mode;
    autoStroking = false;
    pointerMode = null;

    if (rubGroup) rubGroup.visible = mode === 'rub';
    if (floatGroup) floatGroup.visible = mode === 'float';

    LAB.$('m-rub-btns').hidden = mode !== 'rub';
    LAB.$('m-float-btns').hidden = mode !== 'float';
    LAB.$('c-hint').textContent = mode === 'rub'
      ? 'Drag the magnet left-to-right along the needle · Drag empty space to rotate 3D view'
      : 'Drag the floating cork to spin it · Drag empty space to rotate 3D view';

    if (mode === 'float') {
      corkAngle = 1.28; // ~73° East — immediately shows turning back to North if magnetised
      corkOmega = 0;
      applyCameraPreset(DEFAULT_FLOAT_CAM, false);
    } else {
      magPos.x = -1.85;
      magPos.y = NEEDLE_Y + 0.42;
      applyCameraPreset(DEFAULT_RUB_CAM, false);
    }
    updateUI();
  }

  function addStroke(count) {
    strokes = Math.min(TARGET_STROKES, strokes + count);
    warnReverse = false;
    updateUI();
  }

  function spinCorkRandom() {
    spinCount++;
    // Spin the floating cork & needle to a random angle between 40° and 180° on either side
    var side = Math.random() < 0.5 ? -1 : 1;
    var degOffset = 40 + Math.random() * 140; // [40°, 180°]
    var radOffset = side * degOffset * Math.PI / 180;
    if (Math.abs(normAngle(corkAngle)) < 0.22) {
      corkAngle = normAngle(radOffset);
    } else {
      corkAngle = normAngle(corkAngle + radOffset);
    }
    corkOmega = side * (1.35 + Math.random() * 1.45);
    updateUI();
  }

  function resetAll() {
    strokes = 0;
    warnReverse = false;
    autoStroking = false;
    autoLeft = 0;
    spinCount = 0;
    if (setStageSeg) setStageSeg('rub', true);
    setMode('rub');
  }

  function updateUI() {
    var pct = Math.round(magStrength() * 100);
    LAB.$('m-strokes').textContent = strokes + ' / ' + TARGET_STROKES;
    var strEl = LAB.$('m-strength');
    strEl.textContent = pct + '% ' + (pct === 0 ? '(Not magnetised)' : pct < 50 ? '(Weak magnet)' : pct < 100 ? '(Magnetised)' : '(Strong compass needle!)');
    strEl.className = pct >= 50 ? 'pos' : '';

    LAB.$('m-bar').innerHTML =
      '<div style="text-align:left;font-size:12px;margin-bottom:4px">Needle magnetisation</div>' +
      '<div style="height:10px;background:#dbe2ec;border-radius:999px;overflow:hidden">' +
      '<div style="height:100%;width:' + pct + '%;background:' + (pct >= 50 ? '#DC143C' : '#FFC20E') + ';transition:width .15s"></div></div>';

    if (stageMode === 'rub') {
      LAB.$('m-heading').textContent = 'Switch to step 2 to test';
    } else {
      var d = deg360(corkAngle);
      LAB.$('m-heading').textContent = d + '° (' + compassDir(d) + ')';
    }

    var step = stageMode === 'rub' ? (strokes >= TARGET_STROKES ? 1 : 0) : (spinCount > 0 && strokes >= 10 ? 3 : 2);
    LAB.steps('m-steps', step);

    var exp = LAB.$('compass-explain');
    if (stageMode === 'rub') {
      if (warnReverse) {
        exp.innerHTML = '<b>Careful!</b> Always lift the magnet at the tip and return through the air — stroking backwards scrambles the tiny magnetic regions inside the iron needle. Stroke <b>left to right</b> only!';
      } else if (strokes === 0) {
        exp.innerHTML = 'Place the red <b>N</b> pole of the bar magnet at the eye of the sewing needle and stroke smoothly to the right tip (or press <b>Stroke +5 times</b>). Watch the tiny magnetic domain arrows inside the needle start lining up!';
      } else if (strokes < TARGET_STROKES) {
        exp.innerHTML = 'Keep stroking in the <b>same direction</b> (' + strokes + '/' + TARGET_STROKES + '). Each pass aligns more of the needle\'s tiny magnetic domains until the whole needle becomes a magnet!';
      } else {
        exp.innerHTML = 'Your iron sewing needle is now <b>fully magnetised</b>! Switch to <b>2. Float in water</b> above to place it on the cork in the bowl and test your homemade compass.';
      }
    } else {
      if (strokes < 5) {
        exp.innerHTML = 'The needle is <b>not magnetised yet</b> (0 strokes), so the floating cork stops in whatever random direction you leave it! Switch back to <b>1. Magnetise needle</b> and stroke it 30 times first.';
      } else if (Math.abs(corkOmega) > 0.05 || Math.abs(normAngle(corkAngle)) > 0.06) {
        exp.innerHTML = 'Water lets the cork turn almost without friction. Earth\'s magnetic field turns your magnetised needle back toward <b>North–South</b>!';
      } else {
        exp.innerHTML = 'Success! Your homemade needle compass settled pointing <b>North–South</b>! Press <b>Spin floating cork</b> (or drag it) to prove it always returns to North–South from any angle.';
      }
    }
  }

  function stepPhysics(dt) {
    rippleT += dt;
    var str = magStrength();

    if (stageMode === 'rub') {
      if (autoStroking) {
        autoT += dt * 2.5;
        if (autoT >= 1) {
          autoT = 0;
          var stepAdd = Math.max(1, Math.ceil((TARGET_STROKES - strokes) / Math.max(1, autoLeft)));
          addStroke(stepAdd);
          autoLeft--;
          if (autoLeft <= 0 || strokes >= TARGET_STROKES) {
            autoStroking = false;
            magPos.x = -1.85;
            magPos.y = NEEDLE_Y + 0.42;
          }
        } else if (autoT < 0.64) {
          var u = autoT / 0.64;
          magPos.x = -1.95 + u * 3.90;
          magPos.y = NEEDLE_Y + 0.14;
        } else {
          var r = (autoT - 0.64) / 0.36;
          magPos.x = 1.95 - r * 3.90;
          magPos.y = NEEDLE_Y + 0.14 + Math.sin(r * Math.PI) * 1.48;
        }
      }

      // Position 3D bar magnet
      magnetGroup.position.set(magPos.x, magPos.y, 0);
      var nearDist = Math.abs(magPos.y - (NEEDLE_Y + 0.14));
      var nearNeedle = nearDist < 0.72 && Math.abs(magPos.x) < NEEDLE_LEN * 0.56;

      // Update domain arrows along the sewing needle — react live as the magnet sweeps overhead!
      var alignColor = new THREE.Color(0x002147).lerp(new THREE.Color(0xdc143c), str);
      for (var i = 0; i < domainArrows.length; i++) {
        var arr = domainArrows[i];
        var baseAng = domainSeeds[i] * (1 - str);
        // Temporary local magnetic pull when the bar magnet's N pole passes nearby
        var distX = Math.abs(magPos.x - arr.group.position.x);
        var localInfluence = nearNeedle ? Math.max(0, 1 - distX / 1.45) * 0.65 : 0;
        var targetAng = baseAng * (1 - localInfluence);
        arr.group.rotation.y += (targetAng - arr.group.rotation.y) * Math.min(1, dt * 10);
        arr.mat.color.copy(alignColor);
      }

      warnSprite.visible = warnReverse;
    } else {
      // Stage 2: Floating cork + needle in 3D rimmed water bowl
      if (pointerMode !== 'cork') {
        var prevMoving = Math.abs(corkOmega) > 0.04;
        if (str > 0.08) {
          var a = normAngle(corkAngle);
          var torque = -(9.5 * str) * Math.sin(a);
          corkOmega += torque * dt;
          corkOmega *= Math.exp(-1.45 * dt);
          corkAngle = normAngle(corkAngle + corkOmega * dt);
          if (Math.abs(corkOmega) < 0.015 && Math.abs(corkAngle) < 0.015) {
            corkAngle = 0;
            corkOmega = 0;
          }
        } else {
          corkOmega *= Math.exp(-1.55 * dt);
          corkAngle = normAngle(corkAngle + corkOmega * dt);
          if (Math.abs(corkOmega) < 0.015) corkOmega = 0;
        }
        if (prevMoving || Math.abs(corkOmega) > 0.04) updateUI();
      }

      // Gentle buoyant water bob & rotation (negative Y rotation = clockwise from North -Z!)
      var bob = Math.sin(rippleT * 2.4) * 0.014;
      corkAssembly.position.y = WATER_Y + bob;
      corkAssembly.rotation.y = -corkAngle;
      corkAssembly.rotation.x = Math.sin(rippleT * 1.9) * 0.018;
      corkAssembly.rotation.z = Math.cos(rippleT * 1.6) * 0.018;

      // Expanding concentric water ripples
      var extraSpin = Math.min(1, Math.abs(corkOmega) * 0.25);
      for (var r = 0; r < rippleRings.length; r++) {
        var ring = rippleRings[r];
        var phase = (rippleT * (0.28 + extraSpin * 0.22) + ring.userData.phase) % 1;
        var rad = 0.72 + phase * 1.28;
        ring.scale.set(rad, rad, 1);
        ring.material.opacity = (1 - phase) * (0.34 + extraSpin * 0.25);
      }
    }
  }

  /* ───────────────────────── Pointer Controls (Drag Magnet / Spin Cork + Orbit 3D Camera) ───────────────────────── */
  function pointerNDC(e) {
    var r = canvas.getBoundingClientRect();
    return new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    );
  }

  function hitsObject(e, group) {
    raycaster.setFromCamera(pointerNDC(e), camera);
    return raycaster.intersectObjects(group.children, true).length > 0;
  }

  function intersectPlane(e, plane) {
    raycaster.setFromCamera(pointerNDC(e), camera);
    return raycaster.ray.intersectPlane(plane, hitPoint) ? hitPoint : null;
  }

  function bindPointerEvents() {
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    canvas.addEventListener('pointerdown', function (e) {
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      activePointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(activePointers);

      if (ids.length === 2) {
        var p0 = activePointers[ids[0]], p1 = activePointers[ids[1]];
        pinchDist0 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        pointerMode = 'pinch';
        return;
      }

      lastPtr.x = e.clientX;
      lastPtr.y = e.clientY;

      if (e.button === 0) {
        if (stageMode === 'rub' && hitsObject(e, magnetGroup)) {
          var pt = intersectPlane(e, rubPlane);
          if (pt) {
            autoStroking = false;
            pointerMode = 'magnet';
            dragOffset.x = magPos.x - pt.x;
            dragOffset.y = magPos.y - pt.y;
            lastDragX = magPos.x;
            strokeProgress = 0;
            canvas.style.cursor = 'grabbing';
            return;
          }
        } else if (stageMode === 'float' && hitsObject(e, corkAssembly)) {
          var wpt = intersectPlane(e, waterPlane);
          if (wpt) {
            pointerMode = 'cork';
            corkOmega = 0;
            var ptrAng = Math.atan2(wpt.x, -wpt.z);
            corkDragAngleOff = normAngle(corkAngle - ptrAng);
            lastCorkA = corkAngle;
            lastCorkT = performance.now();
            spinCount++;
            canvas.style.cursor = 'grabbing';
            updateUI();
            return;
          }
        }
      }

      pointerMode = 'orbit';
      canvas.style.cursor = 'grabbing';
    });

    canvas.addEventListener('pointermove', function (e) {
      if (activePointers[e.pointerId]) {
        activePointers[e.pointerId].x = e.clientX;
        activePointers[e.pointerId].y = e.clientY;
      }

      if (pointerMode === 'pinch') {
        var ids = Object.keys(activePointers);
        if (ids.length === 2) {
          var p0 = activePointers[ids[0]], p1 = activePointers[ids[1]];
          var d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          if (pinchDist0 > 0) {
            cam.tRadius = LAB.clamp(cam.tRadius * (pinchDist0 / d), 4.5, 13.5);
            pinchDist0 = d;
          }
        }
        return;
      }

      if (pointerMode === 'magnet') {
        var pt = intersectPlane(e, rubPlane);
        if (pt) {
          magPos.x = LAB.clamp(pt.x + dragOffset.x, -3.4, 3.4);
          magPos.y = LAB.clamp(pt.y + dragOffset.y, NEEDLE_Y + 0.13, 2.65);

          var nearNeedle = magPos.y < NEEDLE_Y + 0.65 && Math.abs(magPos.x) < NEEDLE_LEN * 0.56;
          var dx = magPos.x - lastDragX;
          if (nearNeedle) {
            if (dx > 0) {
              strokeProgress += dx;
              if (warnReverse) { warnReverse = false; updateUI(); }
              if (strokeProgress >= NEEDLE_LEN * 0.52) {
                strokeProgress = 0;
                addStroke(6);
              }
            } else if (dx < -0.22) {
              warnReverse = true;
              strokeProgress = 0;
              updateUI();
            }
          }
          lastDragX = magPos.x;
        }
        return;
      }

      if (pointerMode === 'cork') {
        var wpt = intersectPlane(e, waterPlane);
        if (wpt) {
          var a = normAngle(Math.atan2(wpt.x, -wpt.z) + corkDragAngleOff);
          var now = performance.now();
          var dt = Math.max(0.016, (now - lastCorkT) / 1000);
          corkOmega = LAB.clamp(normAngle(a - lastCorkA) / dt, -8, 8);
          corkAngle = a;
          lastCorkA = a;
          lastCorkT = now;
          updateUI();
        }
        return;
      }

      if (pointerMode === 'orbit') {
        var dxO = e.clientX - lastPtr.x;
        var dyO = e.clientY - lastPtr.y;
        lastPtr.x = e.clientX;
        lastPtr.y = e.clientY;
        cam.tTheta -= dxO * 0.0075;
        cam.tPhi = LAB.clamp(cam.tPhi - dyO * 0.0065, 0.22, 1.40);
        return;
      }

      hoveringInteract = stageMode === 'rub'
        ? hitsObject(e, magnetGroup)
        : hitsObject(e, corkAssembly);
      canvas.style.cursor = hoveringInteract ? 'grab' : 'default';
    });

    function endPointer(e) {
      delete activePointers[e.pointerId];
      if (Object.keys(activePointers).length === 0) {
        pointerMode = null;
        canvas.style.cursor = hoveringInteract ? 'grab' : 'default';
        updateUI();
      }
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var delta = e.deltaY > 0 ? 1.08 : 0.92;
      cam.tRadius = LAB.clamp(cam.tRadius * delta, 4.5, 13.5);
    }, { passive: false });
  }

  function resize() {
    if (!canvas || !renderer || !camera) return;
    var r = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width));
    var h = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  LAB.register('compass', {
    init: function () {
      canvas = LAB.$('c-compass');
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
      }
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;

      buildScene();
      bindPointerEvents();
      resize();
      if (window.ResizeObserver) {
        new ResizeObserver(resize).observe(canvas);
      } else {
        window.addEventListener('resize', resize);
      }

      setStageSeg = LAB.seg('m-stage', function (v) { setMode(v); });

      LAB.$('m-stroke').addEventListener('click', function () {
        if (strokes >= TARGET_STROKES) return;
        warnReverse = false;
        autoStroking = true;
        autoT = 0;
        autoLeft = 5;
      });

      LAB.$('m-spin').addEventListener('click', spinCorkRandom);
      LAB.$('m-reset').addEventListener('click', resetAll);
      LAB.$('m-reset2').addEventListener('click', resetAll);

      var rv = LAB.$('m-reset-view');
      if (rv) {
        rv.addEventListener('click', function () {
          applyCameraPreset(stageMode === 'rub' ? DEFAULT_RUB_CAM : DEFAULT_FLOAT_CAM, false);
        });
      }

      applyCameraPreset(DEFAULT_RUB_CAM, true);
      setMode('rub');
    },
    frame: function (dt) {
      if (!renderer) return;
      stepPhysics(dt);
      updateCamera(dt);
      renderer.render(scene, camera);
    },
    show: function () {
      resize();
    },
  });
})();
