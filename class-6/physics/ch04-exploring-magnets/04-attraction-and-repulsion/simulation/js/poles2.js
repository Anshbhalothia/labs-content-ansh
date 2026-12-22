/* Activity 4.4: Let us experiment — 3D bar magnet approaching another bar magnet or an iron bar resting on two rolling wooden pencils. */
(function () {
  // World dimensions (1 unit ≈ 5.5 cm)
  var BENCH_W = 10.4;
  var BENCH_D = 4.8;
  var BENCH_THICK = 0.28;

  var BAR_L = 2.40;   // length along X (~13.2 cm)
  var BAR_H = 0.36;   // height along Y
  var BAR_D = 0.68;   // depth along Z
  var TOUCH_DIST = BAR_L + 0.04; // includes machined end caps

  var PENCIL_R = 0.085;
  var PENCIL_LEN = 1.72;
  var PENCIL_OFFSET = 0.64;

  var MAG_A_Y = BAR_H * 0.5;
  var BAR_B_Y = PENCIL_R * 2 + BAR_H * 0.5;

  var INIT_AX = -2.25;
  var INIT_BX = 1.75;
  var MIN_AX = -3.70;
  var MAX_BX = 3.70;
  var REACH = 1.48;
  var RECORD_GAP = 1.25;

  // Magnet A is fixed as N (left, -X) – S (right, +X); right facing pole is always S
  var aRightPole = 'S';
  // Target bar B (right, on rolling pencils): 'ns' (N on left), 'sn' (S on left), or 'iron'
  var targetMode = 'ns';

  var ax = INIT_AX;
  var bx = INIT_BX;
  var bv = 0;
  var pencilRot = 0;
  var dragging = false;
  var hoveringMagnet = false;
  var autoSlide = false;
  var seen = {}; // key -> { facing, effect, isRepel }

  // Three.js scene references
  var canvas, renderer, scene, camera;
  var magnetAGroup, barBGroup, barBMeshNS, barBMeshSN, barBIronMesh;
  var pencils = [];
  var arrowGroup, leftArrow, rightArrow, arrowMatAttract, arrowMatRepel;
  var statusSprite, labelASprite, labelBSprite, dragGlowMesh;
  var statusSpriteKey = '';
  var texCanvases = {}, texMap = {};
  var albedoImg = null;

  // 3D Orbit camera (drag Magnet A to slide, drag background to orbit)
  var TARGET = new THREE.Vector3(0, 0.28, 0);
  var DEFAULT_CAM = { theta: 0.16, phi: 1.03, radius: 8.1 };
  var cam = {
    theta: DEFAULT_CAM.theta, phi: DEFAULT_CAM.phi, radius: DEFAULT_CAM.radius,
    tTheta: DEFAULT_CAM.theta, tPhi: DEFAULT_CAM.phi, tRadius: DEFAULT_CAM.radius
  };

  var raycaster = new THREE.Raycaster();
  var dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MAG_A_Y);
  var hitPoint = new THREE.Vector3();
  var pointerMode = null; // 'magnet' | 'orbit' | null
  var dragOffsetX = 0;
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

  function interactionType() {
    if (targetMode === 'iron') return 'iron-attract';
    var bLeftPole = targetMode === 'ns' ? 'N' : 'S';
    return aRightPole === bLeftPole ? 'repel' : 'attract';
  }

  function facingLabel() {
    if (targetMode === 'iron') return aRightPole + ' facing Iron bar';
    var bLeftPole = targetMode === 'ns' ? 'N' : 'S';
    return aRightPole + ' facing ' + bLeftPole;
  }

  function recordSeen(type) {
    var key = aRightPole + '-' + targetMode;
    if (!seen[key]) {
      seen[key] = {
        facing: facingLabel(),
        effect: type === 'repel' ? 'Repelled' : 'Attracted',
        isRepel: type === 'repel',
      };
      return true;
    }
    return false;
  }

  /* ───────────────────────── Nano Banana Magnet Texture Stitching (from Lab 2 & Lab 3) ───────────────────────── */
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

  function drawSplitMetal(ctx, img, w, h, flipped) {
    if (img) {
      if (!flipped) {
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, w, h);
      } else {
        var rw = Math.floor(img.width * 0.48);
        var bx = Math.ceil(img.width * 0.52);
        ctx.drawImage(img, bx, 0, img.width - bx, img.height, 0, 0, w / 2, h);
        ctx.drawImage(img, 0, 0, rw, img.height, w / 2, 0, w / 2, h);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(w / 2 - 2, 0, 4, h);
      }
    } else {
      ctx.fillStyle = flipped ? '#1a66c4' : '#c81e3a';
      ctx.fillRect(0, 0, w / 2, h);
      ctx.fillStyle = flipped ? '#c81e3a' : '#1a66c4';
      ctx.fillRect(w / 2, 0, w / 2, h);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w / 2 - 2, 0, 4, h);
    }
  }

  function paintMagnetTextures(img) {
    // 1. Top faces (+Y): upright N & S for both N–S and S–N orientations
    [
      { key: 'barTopNS', flipped: false, leftL: 'N', rightL: 'S' },
      { key: 'barTopSN', flipped: true,  leftL: 'S', rightL: 'N' }
    ].forEach(function (cfg) {
      var c = texCanvases[cfg.key], ctx = c.getContext('2d'), w = c.width, h = c.height;
      drawSplitMetal(ctx, img, w, h, cfg.flipped);
      var grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(255,255,255,0.22)');
      grad.addColorStop(0.14, 'rgba(255,255,255,0.03)');
      grad.addColorStop(0.86, 'rgba(0,0,0,0.04)');
      grad.addColorStop(1, 'rgba(0,0,0,0.20)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);

      ctx.font = '800 70px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillText(cfg.leftL, w * 0.22 + 2, h * 0.52 + 2);
      ctx.fillText(cfg.rightL, w * 0.78 + 2, h * 0.52 + 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(cfg.leftL, w * 0.22, h * 0.52);
      ctx.fillText(cfg.rightL, w * 0.78, h * 0.52);
      texMap[cfg.key].needsUpdate = true;
    });

    // 2. Front/Back long side faces (+Z / -Z) with crisp stamped N & S
    [
      { key: 'barFrontNS', flipped: false, leftL: 'N', rightL: 'S' },
      { key: 'barFrontSN', flipped: true,  leftL: 'S', rightL: 'N' }
    ].forEach(function (cfg) {
      var c = texCanvases[cfg.key], ctx = c.getContext('2d'), w = c.width, h = c.height;
      drawSplitMetal(ctx, img, w, h, cfg.flipped);
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0.18)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.font = '800 54px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillText(cfg.leftL, w * 0.22 + 2, h * 0.52 + 2);
      ctx.fillText(cfg.rightL, w * 0.78 + 2, h * 0.52 + 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(cfg.leftL, w * 0.22, h * 0.52);
      ctx.fillText(cfg.rightL, w * 0.78, h * 0.52);
      texMap[cfg.key].needsUpdate = true;
    });

    // 3. Bottom faces (-Y)
    [
      { key: 'barBotNS', flipped: false },
      { key: 'barBotSN', flipped: true }
    ].forEach(function (cfg) {
      var c = texCanvases[cfg.key], ctx = c.getContext('2d'), w = c.width, h = c.height;
      drawSplitMetal(ctx, img, w, h, cfg.flipped);
      texMap[cfg.key].needsUpdate = true;
    });

    // 4. Pure Crimson Red & Pure Cobalt Blue end faces (-X / +X)
    (function () {
      var c = texCanvases.redMetal, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) ctx.drawImage(img, 0, 0, Math.floor(img.width * 0.47), img.height, 0, 0, w, h);
      else { ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, 0, w, h); }
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      texMap.redMetal.needsUpdate = true;
    })();

    (function () {
      var c = texCanvases.blueMetal, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        var sx = Math.ceil(img.width * 0.53);
        ctx.drawImage(img, sx, 0, img.width - sx, img.height, 0, 0, w, h);
      } else { ctx.fillStyle = '#1a66c4'; ctx.fillRect(0, 0, w, h); }
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      texMap.blueMetal.needsUpdate = true;
    })();

    // 5. Brushed metal bump map
    (function () {
      var c = texCanvases.bump, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        ctx.filter = 'grayscale(100%) contrast(150%)';
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, w, h);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
        var rand = seeded(909);
        for (var i = 0; i < 600; i++) {
          var v = Math.floor(110 + rand() * 35);
          ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          ctx.fillRect(rand() * w, rand() * h, 18 + rand() * 40, 1);
        }
      }
      texMap.bump.needsUpdate = true;
    })();
  }

  /* ───────────────────────── Procedural Lab Bench, Pencil & Iron Textures ───────────────────────── */
  function makeBenchTopTexture() {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#8b5a34';
    ctx.fillRect(0, 0, 1024, 512);

    var rand = seeded(4042026);
    // Warm natural wooden lab bench planks
    for (var p = 0; p < 4; p++) {
      var py = p * 128;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,225,190,0.035)';
      ctx.fillRect(0, py, 1024, 128);
      ctx.fillStyle = 'rgba(42,20,8,0.22)';
      ctx.fillRect(0, py, 1024, 2);
    }
    for (var i = 0; i < 520; i++) {
      var y = rand() * 512;
      var h = 1 + rand() * 3.2;
      var dark = rand() > 0.4;
      ctx.fillStyle = dark
        ? 'rgba(45, 22, 8, ' + (0.05 + rand() * 0.13) + ')'
        : 'rgba(198, 146, 98, ' + (0.05 + rand() * 0.10) + ')';
      ctx.fillRect(0, y, 1024, h);
    }

    // Light laboratory mat inlaid on the center of the bench for crisp contrast & scale ticks
    var mx = 56, my = 56, mw = 912, mh = 400;
    ctx.fillStyle = '#f8fafd';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(mx, my, mw, mh);

    // Subtle track centerline along Z = 0
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx + 24, 256);
    ctx.lineTo(mx + mw - 24, 256);
    ctx.stroke();
    ctx.restore();

    // Centimeter ruler strip along the front edge of the mat
    var ry = my + mh - 52;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx + 32, ry);
    ctx.lineTo(mx + mw - 32, ry);
    ctx.stroke();

    var pxPerUnit = 1024 / BENCH_W;
    var pxPerCm = pxPerUnit / 5.5;
    var cx = 512;
    ctx.font = '700 14px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (var cm = -22; cm <= 22; cm++) {
      var tx = cx + cm * pxPerCm;
      if (tx < mx + 36 || tx > mx + mw - 36) continue;
      var tall = cm % 5 === 0;
      ctx.strokeStyle = tall ? '#475569' : '#94a3b8';
      ctx.lineWidth = tall ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(tx, ry);
      ctx.lineTo(tx, ry + (tall ? 16 : 9));
      ctx.stroke();
      if (tall) {
        ctx.fillText(Math.abs(cm) + ' cm', tx, ry + 19);
      }
    }

    // Subtle zone hints printed on the mat
    ctx.font = '700 16px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = 'rgba(71, 85, 105, 0.58)';
    ctx.textBaseline = 'middle';
    ctx.fillText('◄  SLIDE MAGNET A  ►', mx + mw * 0.25, my + 28);
    ctx.fillText('ROUND PENCILS  (FREE TO ROLL)', mx + mw * 0.73, my + 28);

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.anisotropy = 4;
    return tex;
  }

  function makeWoodSideTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#754826';
    ctx.fillRect(0, 0, 512, 128);
    var rand = seeded(7711);
    for (var i = 0; i < 160; i++) {
      ctx.fillStyle = rand() > 0.45 ? 'rgba(38,18,6,0.14)' : 'rgba(182,126,76,0.09)';
      ctx.fillRect(0, rand() * 128, 512, 1 + rand() * 2.5);
    }
    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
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

  function makePencilBarrelTexture() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    // Classic golden-yellow school pencil with longitudinal ridges & dark stripe so rotation is unmistakable
    ctx.fillStyle = '#f5be18';
    ctx.fillRect(0, 0, 256, 256);
    var stripes = 6;
    var sw = 256 / stripes;
    for (var i = 0; i < stripes; i++) {
      var x = i * sw;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(145,92,0,0.14)';
      ctx.fillRect(x, 0, sw, 256);
      ctx.fillStyle = 'rgba(120,70,0,0.30)';
      ctx.fillRect(x, 0, 2.5, 256);
    }
    // Crisp dark graphite-navy brand stripe along one flute so rolling stands out clearly
    ctx.fillStyle = '#0f294a';
    ctx.fillRect(sw * 0.22, 0, sw * 0.56, 256);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sw * 0.44, 0, sw * 0.12, 256);

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.anisotropy = 4;
    return tex;
  }

  function makeIronTexture(label) {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#b5c2d1');
    g.addColorStop(0.35, '#96a5b8');
    g.addColorStop(0.7, '#8796aa');
    g.addColorStop(1, '#738397');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 160);

    var rand = seeded(5512);
    for (var i = 0; i < 420; i++) {
      var y = rand() * 160;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.10)';
      ctx.fillRect(rand() * 380, y, 60 + rand() * 160, 1 + rand() * 1.4);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 156);

    if (label) {
      ctx.font = '800 50px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillText(label, 257, 82);
      ctx.fillStyle = '#1e293b';
      ctx.fillText(label, 256, 80);
    }
    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.anisotropy = 4;
    return tex;
  }

  function makePillSprite(text, bg, fg, scaleX, scaleY) {
    var c = document.createElement('canvas');
    c.width = 384; c.height = 96;
    var ctx = c.getContext('2d');
    var r = 38;
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.beginPath();
    ctx.moveTo(r + 12, 12);
    ctx.lineTo(c.width - r - 12, 12);
    ctx.quadraticCurveTo(c.width - 12, 12, c.width - 12, r + 12);
    ctx.lineTo(c.width - 12, c.height - r - 12);
    ctx.quadraticCurveTo(c.width - 12, c.height - 12, c.width - r - 12, c.height - 12);
    ctx.lineTo(r + 12, c.height - 12);
    ctx.quadraticCurveTo(12, c.height - 12, 12, c.height - r - 12);
    ctx.lineTo(12, r + 12);
    ctx.quadraticCurveTo(12, 12, r + 12, 12);
    ctx.closePath();

    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.stroke();

    ctx.font = '800 38px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2 + 2);

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(scaleX || 1.65, scaleY || 0.42, 1);
    sp.renderOrder = 10;
    return sp;
  }

  function updatePillSprite(sprite, text, bg, fg) {
    var tex = sprite.material.map;
    var c = tex.image;
    var ctx = c.getContext('2d');
    var r = 38;
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.beginPath();
    ctx.moveTo(r + 12, 12);
    ctx.lineTo(c.width - r - 12, 12);
    ctx.quadraticCurveTo(c.width - 12, 12, c.width - 12, r + 12);
    ctx.lineTo(c.width - 12, c.height - r - 12);
    ctx.quadraticCurveTo(c.width - 12, c.height - 12, c.width - r - 12, c.height - 12);
    ctx.lineTo(r + 12, c.height - 12);
    ctx.quadraticCurveTo(12, c.height - 12, 12, c.height - r - 12);
    ctx.lineTo(12, r + 12);
    ctx.quadraticCurveTo(12, 12, r + 12, 12);
    ctx.closePath();

    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.stroke();

    ctx.font = '800 38px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2 + 2);
    tex.needsUpdate = true;
  }

  /* ───────────────────────── 3D Models (Lab 2/3 Bar Magnet, Iron Bar, Pencils, Bench, Arrows) ───────────────────────── */
  function buildBarMagnet(isSN, isMagnetA) {
    var g = new THREE.Group();
    var commonMat = { metalness: 0.34, roughness: 0.36, bumpMap: texMap.bump, bumpScale: 0.008 };

    // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z
    var mats = isSN ? [
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.redMetal }, commonMat)),   // +X (N end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.blueMetal }, commonMat)),  // -X (S end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barTopSN }, commonMat)),   // +Y (top S–N)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barBotSN }, commonMat)),   // -Y (bottom)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barFrontSN }, commonMat)), // +Z (front S–N)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barFrontNS }, commonMat)), // -Z (back, mirrored)
    ] : [
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.blueMetal }, commonMat)),  // +X (S end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.redMetal }, commonMat)),   // -X (N end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barTopNS }, commonMat)),   // +Y (top N–S)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barBotNS }, commonMat)),   // -Y (bottom)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barFrontNS }, commonMat)), // +Z (front N–S)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barFrontSN }, commonMat)), // -Z (back, mirrored)
    ];

    var body = new THREE.Mesh(new THREE.BoxGeometry(BAR_L, BAR_H, BAR_D), mats);
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.isMagnetA = !!isMagnetA;
    g.add(body);

    // Thin machined steel divider band right down the middle
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    var seam = new THREE.Mesh(new THREE.BoxGeometry(0.024, BAR_H + 0.008, BAR_D + 0.008), steelMat);
    seam.userData.isMagnetA = !!isMagnetA;
    g.add(seam);

    // Metallic bevel caps at both pole tips (exact Lab 2 / Lab 3 detail)
    var tipMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.30 });
    [-1, 1].forEach(function (dir) {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.032, BAR_H - 0.04, BAR_D - 0.04), tipMat);
      cap.position.x = dir * (BAR_L * 0.5 + 0.004);
      cap.castShadow = true;
      cap.userData.isMagnetA = !!isMagnetA;
      g.add(cap);
    });

    if (isMagnetA) {
      // Generous invisible hit-box so grabbing Magnet A is effortless on desktop and touch
      var hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(BAR_L + 0.36, BAR_H + 0.50, BAR_D + 0.50),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.userData.isMagnetA = true;
      g.add(hitBox);
    }

    return g;
  }

  function buildIronBar() {
    var g = new THREE.Group();
    var topTex = makeIronTexture('IRON BAR');
    var sideTex = makeIronTexture('');
    var commonMat = { metalness: 0.68, roughness: 0.34, bumpMap: texMap.bump, bumpScale: 0.009 };
    var mats = [
      new THREE.MeshStandardMaterial(Object.assign({ map: sideTex }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: sideTex }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: topTex }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: sideTex }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: topTex }, commonMat)),
      new THREE.MeshStandardMaterial(Object.assign({ map: topTex }, commonMat)),
    ];
    var body = new THREE.Mesh(new THREE.BoxGeometry(BAR_L, BAR_H, BAR_D), mats);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    var tipMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.80, roughness: 0.28 });
    [-1, 1].forEach(function (dir) {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.032, BAR_H - 0.04, BAR_D - 0.04), tipMat);
      cap.position.x = dir * (BAR_L * 0.5 + 0.004);
      cap.castShadow = true;
      g.add(cap);
    });
    return g;
  }

  function buildPencil(barrelTex) {
    // Outer group rotates around Z so the pencil rolls cleanly along X
    var rollGroup = new THREE.Group();
    // Inner assembly oriented along Z (tip at +Z, eraser at -Z)
    var bodyLen = PENCIL_LEN - 0.38;

    var barrelMat = new THREE.MeshStandardMaterial({ map: barrelTex, roughness: 0.42, metalness: 0.05 });
    var barrel = new THREE.Mesh(new THREE.CylinderGeometry(PENCIL_R, PENCIL_R, bodyLen, 20), barrelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    rollGroup.add(barrel);

    // Sharpened wood cone on front (+Z)
    var woodConeLen = 0.20;
    var woodMat = new THREE.MeshStandardMaterial({ color: 0xdcb382, roughness: 0.72 });
    var woodCone = new THREE.Mesh(new THREE.CylinderGeometry(PENCIL_R * 0.28, PENCIL_R, woodConeLen, 18), woodMat);
    woodCone.rotation.x = Math.PI / 2;
    woodCone.position.z = bodyLen * 0.5 + woodConeLen * 0.5;
    woodCone.castShadow = true;
    rollGroup.add(woodCone);

    // Dark graphite lead tip
    var leadLen = 0.075;
    var leadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.25 });
    var lead = new THREE.Mesh(new THREE.ConeGeometry(PENCIL_R * 0.28, leadLen, 16), leadMat);
    lead.rotation.x = Math.PI / 2;
    lead.position.z = bodyLen * 0.5 + woodConeLen + leadLen * 0.5;
    rollGroup.add(lead);

    // Metallic ferrule on back (-Z)
    var ferruleLen = 0.11;
    var ferruleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    var ferrule = new THREE.Mesh(new THREE.CylinderGeometry(PENCIL_R * 1.02, PENCIL_R * 1.02, ferruleLen, 20), ferruleMat);
    ferrule.rotation.x = Math.PI / 2;
    ferrule.position.z = -(bodyLen * 0.5 + ferruleLen * 0.5);
    ferrule.castShadow = true;
    rollGroup.add(ferrule);

    // Pink eraser cap on back (-Z)
    var eraserLen = 0.095;
    var eraserMat = new THREE.MeshStandardMaterial({ color: 0xf08ea0, roughness: 0.78 });
    var eraser = new THREE.Mesh(new THREE.CylinderGeometry(PENCIL_R * 0.96, PENCIL_R * 0.96, eraserLen, 18), eraserMat);
    eraser.rotation.x = Math.PI / 2;
    eraser.position.z = -(bodyLen * 0.5 + ferruleLen + eraserLen * 0.5);
    eraser.castShadow = true;
    rollGroup.add(eraser);

    return rollGroup;
  }

  function buildForceArrow(mat) {
    // Points along +X by default, origin at tail
    var g = new THREE.Group();
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 12), mat);
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.x = 0.21;
    g.add(shaft);

    var head = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.20, 14), mat);
    head.rotation.z = -Math.PI / 2;
    head.position.x = 0.50;
    g.add(head);
    return g;
  }

  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xedf2f8);
    scene.fog = new THREE.Fog(0xedf2f8, 16, 30);

    camera = new THREE.PerspectiveCamera(38, 1.5, 0.1, 60);

    // Studio lab lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc7d2e0, 0.92));

    var key = new THREE.DirectionalLight(0xfffaf0, 1.12);
    key.position.set(4.8, 9.2, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 4.5;
    key.shadow.camera.bottom = -4.5;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.015;
    scene.add(key);

    var fill = new THREE.DirectionalLight(0xdbeafe, 0.42);
    fill.position.set(-6.0, 5.0, -4.5);
    scene.add(fill);

    // Laboratory floor beneath the bench
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.9, metalness: 0.02 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.4;
    floor.receiveShadow = true;
    scene.add(floor);

    // Wooden laboratory bench (top surface at y = 0)
    var topTex = makeBenchTopTexture();
    var sideTex = makeWoodSideTexture();
    var sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.65, metalness: 0.04 });
    var topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.58, metalness: 0.03 });
    var benchMats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];

    var benchTop = new THREE.Mesh(new THREE.BoxGeometry(BENCH_W, BENCH_THICK, BENCH_D), benchMats);
    benchTop.position.y = -BENCH_THICK * 0.5;
    benchTop.receiveShadow = true;
    benchTop.castShadow = true;
    scene.add(benchTop);

    // Bench under-apron & 4 sturdy wooden legs
    var darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5f381c, roughness: 0.72 });
    var apron = new THREE.Mesh(new THREE.BoxGeometry(BENCH_W - 0.5, 0.32, BENCH_D - 0.5), darkWoodMat);
    apron.position.y = -BENCH_THICK - 0.16;
    scene.add(apron);

    var legGeo = new THREE.BoxGeometry(0.32, 3.12, 0.32);
    var lx = BENCH_W * 0.5 - 0.55;
    var lz = BENCH_D * 0.5 - 0.55;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(function (pos) {
      var leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(pos[0], -BENCH_THICK - 1.56, pos[1]);
      scene.add(leg);
    });

    // Allocate magnet canvas textures (drawn with procedural fallback first, upgraded once Nano Banana texture loads)
    makeCanvasTex('barTopNS', 512, 160, false);
    makeCanvasTex('barTopSN', 512, 160, false);
    makeCanvasTex('barFrontNS', 512, 128, false);
    makeCanvasTex('barFrontSN', 512, 128, false);
    makeCanvasTex('barBotNS', 512, 160, false);
    makeCanvasTex('barBotSN', 512, 160, false);
    makeCanvasTex('redMetal', 160, 160, false);
    makeCanvasTex('blueMetal', 160, 160, false);
    makeCanvasTex('bump', 256, 256, true);
    paintMagnetTextures(null);

    // Load Nano Banana brushed crimson/cobalt metal atlas with CORS safety
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      albedoImg = img;
      paintMagnetTextures(albedoImg);
    };
    img.src = 'textures/magnet-albedo.jpg';

    // Magnet A (left, draggable along bench)
    magnetAGroup = buildBarMagnet(false, true);
    magnetAGroup.position.set(ax, MAG_A_Y, 0);
    scene.add(magnetAGroup);

    // Subtle tabletop highlight halo under Magnet A when hovered/dragged
    var glowGeo = new THREE.PlaneGeometry(BAR_L + 0.34, BAR_D + 0.34);
    var glowMat = new THREE.MeshBasicMaterial({
      color: 0xffc20e, transparent: true, opacity: 0.0, depthWrite: false
    });
    dragGlowMesh = new THREE.Mesh(glowGeo, glowMat);
    dragGlowMesh.rotation.x = -Math.PI / 2;
    dragGlowMesh.position.set(ax, 0.005, 0);
    scene.add(dragGlowMesh);

    // Two rolling round wooden pencils under Bar B
    var barrelTex = makePencilBarrelTexture();
    [-PENCIL_OFFSET, PENCIL_OFFSET].forEach(function (off) {
      var p = buildPencil(barrelTex);
      p.position.set(bx + off, PENCIL_R, 0);
      p.userData.offset = off;
      scene.add(p);
      pencils.push(p);
    });

    // Bar B (right, resting on top of the two rolling pencils)
    barBGroup = new THREE.Group();
    barBMeshNS = buildBarMagnet(false, false);
    barBMeshSN = buildBarMagnet(true, false);
    barBIronMesh = buildIronBar();
    barBGroup.add(barBMeshNS);
    barBGroup.add(barBMeshSN);
    barBGroup.add(barBIronMesh);
    barBGroup.position.set(bx, BAR_B_Y, 0);
    scene.add(barBGroup);
    syncBarBMesh();

    // 3D Force indicator arrows in the gap
    arrowMatAttract = new THREE.MeshStandardMaterial({
      color: 0xdc143c, emissive: 0x6b081b, emissiveIntensity: 0.35, roughness: 0.35
    });
    arrowMatRepel = new THREE.MeshStandardMaterial({
      color: 0x1f74d6, emissive: 0x0b3366, emissiveIntensity: 0.35, roughness: 0.35
    });
    arrowGroup = new THREE.Group();
    leftArrow = buildForceArrow(arrowMatAttract);
    rightArrow = buildForceArrow(arrowMatAttract);
    arrowGroup.add(leftArrow);
    arrowGroup.add(rightArrow);
    arrowGroup.visible = false;
    scene.add(arrowGroup);

    // Floating crisp canvas sprites
    labelASprite = makePillSprite('Magnet A (drag)', 'rgba(0, 33, 71, 0.90)', '#ffffff', 1.75, 0.42);
    labelASprite.position.set(ax, MAG_A_Y + 0.56, 0);
    scene.add(labelASprite);

    labelBSprite = makePillSprite('Magnet B', 'rgba(0, 33, 71, 0.86)', '#ffffff', 1.48, 0.40);
    labelBSprite.position.set(bx, BAR_B_Y + 0.56, 0);
    scene.add(labelBSprite);

    statusSprite = makePillSprite('ATTRACT', '#dc143c', '#ffffff', 1.50, 0.40);
    statusSprite.visible = false;
    scene.add(statusSprite);
  }

  function syncBarBMesh() {
    if (!barBMeshNS) return;
    barBMeshNS.visible = targetMode === 'ns';
    barBMeshSN.visible = targetMode === 'sn';
    barBIronMesh.visible = targetMode === 'iron';
    if (labelBSprite) {
      updatePillSprite(
        labelBSprite,
        targetMode === 'iron' ? 'Iron bar' : 'Magnet B',
        'rgba(0, 33, 71, 0.86)',
        '#ffffff'
      );
    }
  }

  function updateCamera(dt) {
    var k = Math.min(1, dt * 11);
    cam.theta += (cam.tTheta - cam.theta) * k;
    cam.phi += (cam.tPhi - cam.phi) * k;
    cam.radius += (cam.tRadius - cam.radius) * k;

    var sinPhi = Math.sin(cam.phi);
    camera.position.set(
      TARGET.x + cam.radius * sinPhi * Math.sin(cam.theta),
      TARGET.y + cam.radius * Math.cos(cam.phi),
      TARGET.z + cam.radius * sinPhi * Math.cos(cam.theta)
    );
    camera.lookAt(TARGET);
  }

  function resetPositions() {
    ax = INIT_AX;
    bx = INIT_BX;
    bv = 0;
    autoSlide = false;
    syncScenePositions();
    updateUI();
  }

  function syncScenePositions() {
    if (!magnetAGroup) return;
    magnetAGroup.position.set(ax, MAG_A_Y, 0);
    dragGlowMesh.position.set(ax, 0.005, 0);
    barBGroup.position.set(bx, BAR_B_Y, 0);

    for (var i = 0; i < pencils.length; i++) {
      pencils[i].position.x = bx + pencils[i].userData.offset;
      pencils[i].rotation.z = -pencilRot;
    }

    labelASprite.position.set(ax, MAG_A_Y + 0.56, 0);
    labelBSprite.position.set(bx, BAR_B_Y + 0.56, 0);

    // Update 3D force arrows and status pill
    var gap = Math.max(0, (bx - ax) - TOUCH_DIST);
    var type = interactionType();
    var midX = (ax + bx) * 0.5;

    if (gap < REACH && gap > 0.14) {
      arrowGroup.visible = true;
      var mat = type === 'repel' ? arrowMatRepel : arrowMatAttract;
      leftArrow.children[0].material = mat;
      leftArrow.children[1].material = mat;
      rightArrow.children[0].material = mat;
      rightArrow.children[1].material = mat;

      var arrowScale = Math.min(0.95, Math.max(0.15, (gap - 0.12) * 0.72));
      leftArrow.scale.set(arrowScale, 1, 1);
      rightArrow.scale.set(arrowScale, 1, 1);

      var yArr = 0.28;
      if (type === 'repel') {
        // Pointing away from the center of the gap
        leftArrow.position.set(midX - 0.06, yArr, 0);
        leftArrow.rotation.y = Math.PI;
        rightArrow.position.set(midX + 0.06, yArr, 0);
        rightArrow.rotation.y = 0;
      } else {
        // Pointing inward toward each other
        leftArrow.position.set(ax + TOUCH_DIST * 0.5 + 0.05, yArr, 0);
        leftArrow.rotation.y = 0;
        rightArrow.position.set(bx - TOUCH_DIST * 0.5 - 0.05, yArr, 0);
        rightArrow.rotation.y = Math.PI;
      }

      statusSprite.visible = true;
      statusSprite.position.set(midX, 0.96, 0);
      var key = type === 'repel' ? 'REPEL' : 'ATTRACT';
      if (statusSpriteKey !== key) {
        statusSpriteKey = key;
        updatePillSprite(
          statusSprite,
          key,
          type === 'repel' ? '#1f74d6' : '#dc143c',
          '#ffffff'
        );
      }
    } else if (gap <= 0.14 && type !== 'repel') {
      arrowGroup.visible = false;
      statusSprite.visible = true;
      statusSprite.position.set(midX, 0.96, 0);
      if (statusSpriteKey !== 'ATTRACTED!') {
        statusSpriteKey = 'ATTRACTED!';
        updatePillSprite(statusSprite, 'ATTRACTED!', '#dc143c', '#ffffff');
      }
    } else {
      arrowGroup.visible = false;
      statusSprite.visible = false;
    }
  }

  function updateUI() {
    var gapUnits = Math.max(0, (bx - ax) - TOUCH_DIST);
    var gapCm = (gapUnits * 5.5).toFixed(1);
    var type = interactionType();
    var close = gapUnits < REACH;

    LAB.$('r-facing').textContent = facingLabel();
    LAB.$('r-gap').textContent = gapUnits < 0.03 ? 'Touching (0.0 cm)' : gapCm + ' cm';

    var effEl = LAB.$('r-effect');
    if (!close) {
      effEl.textContent = 'Too far — slide A closer';
      effEl.className = '';
    } else if (type === 'repel') {
      effEl.textContent = 'Repulsion! Bar B rolls away';
      effEl.className = 'neg';
    } else if (type === 'attract') {
      effEl.textContent = 'Attraction! Bar B pulls in';
      effEl.className = 'pos';
    } else {
      effEl.textContent = 'Attracted (iron bar)';
      effEl.className = 'pos';
    }

    var keys = Object.keys(seen);
    var hasAttract = keys.some(function (k) { return k.indexOf('iron') < 0 && !seen[k].isRepel; });
    var hasRepel = keys.some(function (k) { return seen[k].isRepel; });
    var hasIron = keys.some(function (k) { return k.indexOf('iron') >= 0; });
    var step = (!hasAttract && !hasRepel) ? 0 : (!(hasAttract && hasRepel) ? 1 : (!hasIron ? 2 : 3));
    LAB.steps('r-steps', step);

    var tbl = LAB.$('r-table');
    if (!keys.length) {
      tbl.innerHTML = '<span class="sub">Slide Magnet A close to the right bar to record each test.</span>';
    } else {
      var rows = keys.map(function (k) {
        var r = seen[k];
        var cls = r.isRepel ? 'tag neg' : 'tag pos';
        return '<tr><td>' + r.facing + '</td><td><span class="' + cls + '">' + r.effect + '</span></td></tr>';
      }).join('');
      tbl.innerHTML = '<table><thead><tr><th>Facing ends</th><th>Observed</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }

    var exp = LAB.$('poles2-explain');
    if (!close) {
      exp.innerHTML = 'Drag <b>Magnet A</b> to the right (or press <b>Slide A closer</b>) to see how the bar on the rolling pencils responds.';
    } else if (type === 'repel') {
      exp.innerHTML = '<b>Like poles repel!</b> Because <b>' + facingLabel() + '</b> are the same pole, Magnet B rolls <b>away</b> on the pencils as Magnet A approaches.';
    } else if (type === 'attract') {
      exp.innerHTML = '<b>Unlike poles attract!</b> Because <b>' + facingLabel() + '</b> are opposite poles, Magnet B rolls <b>toward</b> Magnet A and snaps onto it.';
    } else {
      exp.innerHTML = 'The <b>iron bar</b> is strongly attracted by Magnet A! Unlike a magnet (which repels when like poles face), an unmagnetised iron bar is <b>always attracted</b> — so <b>repulsion</b> is the sure test of a magnet.';
    }
  }

  function stepPhysics(dt) {
    var type = interactionType();
    if (autoSlide && !dragging) {
      var currentGap = (bx - ax) - TOUCH_DIST;
      if (type !== 'repel' && currentGap <= 0.04) {
        autoSlide = false;
      } else {
        var targetAx = type === 'repel'
          ? Math.min(bx - TOUCH_DIST - 0.32, 0.45)
          : Math.min(bx - TOUCH_DIST - 0.35, 0.25);
        ax += (targetAx - ax) * Math.min(1, dt * 4.2);
        ax = LAB.clamp(ax, MIN_AX, bx - TOUCH_DIST);
        if (Math.abs(targetAx - ax) < 0.025) autoSlide = false;
      }
    }

    var gap = (bx - ax) - TOUCH_DIST;
    var force = 0;

    if (gap < REACH) {
      var norm = 1 - Math.max(0, gap) / REACH;
      var magForce = 3.2 + 12.8 * norm * norm;
      force = type === 'repel' ? magForce : -magForce;
      if (gap < RECORD_GAP) recordSeen(type);
    }

    bv += force * dt;
    bv *= Math.exp(-4.8 * dt);
    var oldBx = bx;
    bx += bv * dt;

    var touchBx = ax + TOUCH_DIST;
    if (bx < touchBx) {
      bx = touchBx;
      if (bv < 0) bv = 0;
    }
    if (bx > MAX_BX) {
      bx = MAX_BX;
      if (bv > 0) bv = 0;
    }

    pencilRot += (bx - oldBx) / PENCIL_R;

    // Smooth hover/drag highlight under Magnet A
    if (dragGlowMesh) {
      var targetOp = dragging ? 0.34 : (hoveringMagnet ? 0.20 : 0.0);
      dragGlowMesh.material.opacity += (targetOp - dragGlowMesh.material.opacity) * Math.min(1, dt * 12);
    }

    syncScenePositions();
    updateUI();
  }

  /* ───────────────────────── Pointer Controls (Drag Magnet A + Orbit 3D Camera) ───────────────────────── */
  function pointerNDC(e) {
    var r = canvas.getBoundingClientRect();
    return new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    );
  }

  function hitsMagnetA(e) {
    raycaster.setFromCamera(pointerNDC(e), camera);
    var hits = raycaster.intersectObjects(magnetAGroup.children, true);
    return hits.length > 0;
  }

  function planePoint(e) {
    raycaster.setFromCamera(pointerNDC(e), camera);
    return raycaster.ray.intersectPlane(dragPlane, hitPoint) ? hitPoint : null;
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
        dragging = false;
        return;
      }

      lastPtr.x = e.clientX;
      lastPtr.y = e.clientY;

      if (e.button === 0 && hitsMagnetA(e)) {
        var pt = planePoint(e);
        if (pt) {
          pointerMode = 'magnet';
          dragging = true;
          autoSlide = false;
          dragOffsetX = ax - pt.x;
          canvas.style.cursor = 'grabbing';
          return;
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
            cam.tRadius = LAB.clamp(cam.tRadius * (pinchDist0 / d), 4.6, 13.2);
            pinchDist0 = d;
          }
        }
        return;
      }

      if (pointerMode === 'magnet') {
        var pt = planePoint(e);
        if (pt) {
          ax = LAB.clamp(pt.x + dragOffsetX, MIN_AX, bx - TOUCH_DIST);
        }
        return;
      }

      if (pointerMode === 'orbit') {
        var dx = e.clientX - lastPtr.x;
        var dy = e.clientY - lastPtr.y;
        lastPtr.x = e.clientX;
        lastPtr.y = e.clientY;
        cam.tTheta -= dx * 0.0075;
        cam.tPhi = LAB.clamp(cam.tPhi - dy * 0.0065, 0.24, 1.44);
        return;
      }

      hoveringMagnet = hitsMagnetA(e);
      canvas.style.cursor = hoveringMagnet ? 'grab' : 'default';
    });

    function endPointer(e) {
      delete activePointers[e.pointerId];
      if (Object.keys(activePointers).length === 0) {
        pointerMode = null;
        dragging = false;
        canvas.style.cursor = hoveringMagnet ? 'grab' : 'default';
      }
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var delta = e.deltaY > 0 ? 1.08 : 0.92;
      cam.tRadius = LAB.clamp(cam.tRadius * delta, 4.6, 13.2);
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

  LAB.register('poles2', {
    init: function () {
      canvas = LAB.$('c-poles2');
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

      LAB.seg('r-target', function (v) {
        targetMode = v;
        syncBarBMesh();
        resetPositions();
      });

      LAB.$('r-push').addEventListener('click', function () {
        autoSlide = true;
      });

      LAB.$('r-reset').addEventListener('click', function () {
        seen = {};
        resetPositions();
      });

      var rv = LAB.$('r-reset-view');
      if (rv) {
        rv.addEventListener('click', function () {
          cam.tTheta = DEFAULT_CAM.theta;
          cam.tPhi = DEFAULT_CAM.phi;
          cam.tRadius = DEFAULT_CAM.radius;
        });
      }

      resetPositions();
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
