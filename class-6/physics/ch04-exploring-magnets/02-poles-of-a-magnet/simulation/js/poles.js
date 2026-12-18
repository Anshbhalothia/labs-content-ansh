/* Activity 4.2: Let us investigate — 3D magnet & iron filings reveal that magnetic strength is concentrated at the two poles. */
(function () {
  var TOTAL = 320;
  var PAPER_W = 8.4;
  var PAPER_D = 5.6;
  var PAPER_THICK = 0.028;
  var PAPER_Y = 0; // Top surface of the paper sheet

  var BAR_W = 2.64, BAR_H = 0.34, BAR_D = 0.68;
  var U_H = 0.34;
  var MAGNET_PLANE_Y = PAPER_Y + BAR_H * 0.5 + 0.045; // Single plane just above the paper
  var LIFT_Y = 1.25;

  var shape = 'bar'; // 'bar' | 'u'
  var showZones = false;
  var tapped = false;

  var magnet = {
    x: 0, z: 0, y: MAGNET_PLANE_Y,
    targetY: MAGNET_PLANE_Y,
    rollTiltZ: 0, rollTiltX: 0,
    dragging: false, lifted: false
  };
  var magnetActive = false; // becomes true once user drags/rolls so initial centered state starts clean
  var rolling = false, rollT = 0;
  var shakeAnim = 0;
  var filings = [];

  // Three.js scene objects
  var canvas, renderer, scene, camera;
  var paperGroup, paperMesh;
  var magnetGroup, barMeshGroup, uMeshGroup, zoneGroup;
  var filingMesh;
  var dummy = new THREE.Object3D();
  var tmpVec = new THREE.Vector3();
  var tmpVec2 = new THREE.Vector3();
  var tmpDir = new THREE.Vector3();
  var upAxis = new THREE.Vector3(0, 1, 0);
  var tmpQuat = new THREE.Quaternion();
  var tmpColor = new THREE.Color();

  // Camera orbit state (rotates smoothly around paper center)
  var DEFAULT_CAM = { theta: 0.36, phi: 0.78, radius: 9.2 };
  var cam = {
    theta: DEFAULT_CAM.theta, phi: DEFAULT_CAM.phi, radius: DEFAULT_CAM.radius,
    tTheta: DEFAULT_CAM.theta, tPhi: DEFAULT_CAM.phi, tRadius: DEFAULT_CAM.radius
  };

  // Pointer & raycast state
  var raycaster = new THREE.Raycaster();
  var dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MAGNET_PLANE_Y);
  var pointerMode = null; // 'magnet' | 'orbit' | null
  var dragOffset = { x: 0, z: 0 };
  var lastPtr = { x: 0, y: 0 };
  var activePointers = {};
  var pinchDist0 = 0;

  // Texture canvases composited from Nano Banana atlas (textures/magnet-albedo.jpg)
  var texCanvases = {};
  var texMap = {};
  var albedoImg = null;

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

  /* ───────────────────────── Procedural + Nano Banana Texture Stitching ───────────────────────── */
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
    // 1. Bar Top (512x160): Nano Banana red|blue atlas + crisp stamped N & S + subtle chamfer frame
    (function () {
      var c = texCanvases.barTop, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, 0, w / 2, h);
        ctx.fillStyle = '#1a66c4'; ctx.fillRect(w / 2, 0, w / 2, h);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(w / 2 - 2, 0, 4, h);
      }
      // Subtle bevel edge highlight/vignette
      var grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(255,255,255,0.22)');
      grad.addColorStop(0.12, 'rgba(255,255,255,0.03)');
      grad.addColorStop(0.88, 'rgba(0,0,0,0.04)');
      grad.addColorStop(1, 'rgba(0,0,0,0.20)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Stamped N and S markings
      ctx.font = '800 68px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillText('N', w * 0.22 + 2, h * 0.52 + 2);
      ctx.fillText('S', w * 0.78 + 2, h * 0.52 + 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('N', w * 0.22, h * 0.52);
      ctx.fillText('S', w * 0.78, h * 0.52);
      texMap.barTop.needsUpdate = true;
    })();

    // 2. Bar Side / Bottom (512x128): Nano Banana 50/50 split with machined steel seam
    (function () {
      var c = texCanvases.barSide, ctx = c.getContext('2d'), w = c.width, h = c.height;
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
      texMap.barSide.needsUpdate = true;
    })();

    // 3. Pure Crimson Red brushed metal (left half of Nano Banana atlas)
    (function () {
      var c = texCanvases.redMetal, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        ctx.drawImage(img, 0, 0, Math.floor(img.width * 0.47), img.height, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#c81e3a'; ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      texMap.redMetal.needsUpdate = true;
    })();

    // 4. Pure Cobalt Blue brushed metal (right half of Nano Banana atlas)
    (function () {
      var c = texCanvases.blueMetal, ctx = c.getContext('2d'), w = c.width, h = c.height;
      if (img) {
        var sx = Math.ceil(img.width * 0.53);
        ctx.drawImage(img, sx, 0, img.width - sx, img.height, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#1a66c4'; ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      texMap.blueMetal.needsUpdate = true;
    })();

    // 5. Stamp decals for U-magnet arms (N on red, S on blue)
    ['uN', 'uS'].forEach(function (k) {
      var c = texCanvases[k], ctx = c.getContext('2d'), w = c.width, h = c.height;
      var isN = k === 'uN';
      if (img) {
        var sx = isN ? 0 : Math.ceil(img.width * 0.53);
        var sw = isN ? Math.floor(img.width * 0.47) : (img.width - sx);
        ctx.drawImage(img, sx, 0, sw, img.height, 0, 0, w, h);
      } else {
        ctx.fillStyle = isN ? '#c81e3a' : '#1a66c4';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.font = '800 92px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillText(isN ? 'N' : 'S', w * 0.5 + 2, h * 0.52 + 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(isN ? 'N' : 'S', w * 0.5, h * 0.52);
      texMap[k].needsUpdate = true;
    });

    // 6. Micro-grain bump map derived from Nano Banana brushed metal texture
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

  function makePaperTexture() {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 682;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle natural cotton paper grain
    var rand = seeded(31415);
    for (var i = 0; i < 4200; i++) {
      var x = rand() * c.width;
      var y = rand() * c.height;
      var a = 0.015 + rand() * 0.025;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(148,163,184,' + a + ')' : 'rgba(203,213,225,' + a + ')';
      ctx.fillRect(x, y, 1 + rand() * 2.5, 1 + rand() * 1.5);
    }

    // Crisp subtle inner lab-sheet frame
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, c.width - 36, c.height - 36);

    // Subtle header label printed along top edge of paper
    ctx.font = '700 20px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = 'rgba(86, 103, 127, 0.72)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WHITE PAPER SHEET  ·  IRON FILINGS', c.width / 2, 44);

    var tex = new THREE.CanvasTexture(c);
    setSRGB(tex);
    tex.anisotropy = 4;
    return tex;
  }

  /* ───────────────────────── 3D Magnet Models (Bar + U-Shaped) ───────────────────────── */
  function buildBarMagnet() {
    var g = new THREE.Group();

    // Chamfered box look using main textured block + subtle machined steel pole end bevels
    var commonMat = { metalness: 0.34, roughness: 0.36, bumpMap: texMap.bump, bumpScale: 0.008 };
    var mats = [
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.blueMetal }, commonMat)), // +X (S end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.redMetal }, commonMat)),  // -X (N end)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barTop }, commonMat)),    // +Y (top with N/S)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barSide }, commonMat)),   // -Y (bottom)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barSide }, commonMat)),   // +Z (front)
      new THREE.MeshStandardMaterial(Object.assign({ map: texMap.barSide }, commonMat)),   // -Z (back)
    ];

    var body = new THREE.Mesh(new THREE.BoxGeometry(BAR_W, BAR_H, BAR_D), mats);
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.isMagnet = true;
    g.add(body);

    // Thin machined steel divider band right down the middle
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    var seam = new THREE.Mesh(new THREE.BoxGeometry(0.022, BAR_H + 0.008, BAR_D + 0.008), steelMat);
    seam.userData.isMagnet = true;
    g.add(seam);

    // Subtle metallic bevel caps at both pole tips (like real painted alnico bar magnets)
    var tipMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.3 });
    [-1, 1].forEach(function (dir) {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.032, BAR_H - 0.04, BAR_D - 0.04), tipMat);
      cap.position.x = dir * (BAR_W * 0.5 + 0.004);
      cap.castShadow = true;
      cap.userData.isMagnet = true;
      g.add(cap);
    });

    return g;
  }

  function buildUMagnet() {
    var g = new THREE.Group();
    var outerR = 0.92;
    var innerR = 0.46;
    var legLen = 0.96; // straight legs extending toward -Z (pole tips at z = -legLen)
    var extrudeOpts = {
      depth: U_H - 0.06,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.028,
      bevelSegments: 3,
      curveSegments: 28
    };

    // Build Left (North, Red) half and Right (South, Blue) half cleanly stitched at the bottom center
    function makeHalf(side) {
      // side = -1 (left / N), +1 (right / S)
      // Build exact CCW 2D contour in XY plane, then rotateX(-Math.PI/2) so +Y -> -Z (tips at -Z, bend at +Z)
      var s2 = new THREE.Shape();
      var segs = 24;
      var i, a;
      if (side === -1) {
        // Left half: x <= 0. Outer arc from bottom (0, -outerR) to (-outerR, 0), up to (-outerR, legLen),
        // across tip to (-innerR, legLen), down to (-innerR, 0), inner arc back to (0, -innerR)
        s2.moveTo(0, -outerR);
        for (i = 1; i <= segs; i++) {
          a = -Math.PI / 2 - (Math.PI / 2) * (i / segs);
          s2.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
        }
        s2.lineTo(-outerR, legLen);
        s2.lineTo(-innerR, legLen);
        s2.lineTo(-innerR, 0);
        for (i = 1; i <= segs; i++) {
          a = Math.PI + (Math.PI / 2) * (i / segs);
          s2.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
        }
        s2.closePath();
      } else {
        // Right half: x >= 0.
        s2.moveTo(0, -innerR);
        for (i = 1; i <= segs; i++) {
          a = -Math.PI / 2 + (Math.PI / 2) * (i / segs);
          s2.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
        }
        s2.lineTo(innerR, legLen);
        s2.lineTo(outerR, legLen);
        s2.lineTo(outerR, 0);
        for (i = 1; i <= segs; i++) {
          a = -(Math.PI / 2) * (i / segs);
          s2.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
        }
        s2.closePath();
      }

      var geo = new THREE.ExtrudeGeometry(s2, extrudeOpts);
      // Normalize UVs into 0..1 so the Nano Banana metal texture tiles cleanly without distortion
      var uv = geo.attributes.uv;
      for (i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) + 1.0) * 0.5, (uv.getY(i) + 1.0) * 0.5);
      }
      uv.needsUpdate = true;

      // Center thickness around y = 0 and orient legs pointing toward -Z
      geo.translate(0, 0, -(U_H - 0.06) * 0.5);
      geo.rotateX(-Math.PI / 2);

      var mat = new THREE.MeshStandardMaterial({
        map: side === -1 ? texMap.redMetal : texMap.blueMetal,
        metalness: 0.34,
        roughness: 0.36,
        bumpMap: texMap.bump,
        bumpScale: 0.008
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.isMagnet = true;
      return mesh;
    }

    g.add(makeHalf(-1));
    g.add(makeHalf(1));

    // Crisp N and S stamped badge plates flush on top of each arm near the pole tips
    var midX = (outerR + innerR) * 0.5;
    [-1, 1].forEach(function (side) {
      var plateGeo = new THREE.PlaneGeometry(0.36, 0.36);
      var plateMat = new THREE.MeshStandardMaterial({
        map: side === -1 ? texMap.uN : texMap.uS,
        metalness: 0.25,
        roughness: 0.42
      });
      var plate = new THREE.Mesh(plateGeo, plateMat);
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(side * midX, U_H * 0.5 + 0.003, -legLen + 0.34);
      plate.userData.isMagnet = true;
      g.add(plate);

      // Bare machined steel pole tip cap
      var cap = new THREE.Mesh(
        new THREE.BoxGeometry(outerR - innerR - 0.04, U_H - 0.05, 0.036),
        new THREE.MeshStandardMaterial({ color: 0xb0bccb, metalness: 0.82, roughness: 0.26 })
      );
      cap.position.set(side * midX, 0, -legLen - 0.014);
      cap.castShadow = true;
      cap.userData.isMagnet = true;
      g.add(cap);
    });

    // Subtle steel center seam at bottom of bend (z = +outerR .. +innerR)
    var seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, U_H + 0.008, outerR - innerR + 0.03),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    );
    seam.position.set(0, 0, (outerR + innerR) * 0.5);
    seam.userData.isMagnet = true;
    g.add(seam);

    return g;
  }

  /* ───────────────────────── 3D Pole Highlight Halos ───────────────────────── */
  function buildZoneHalos() {
    var g = new THREE.Group();
    g.visible = false;

    function makePoleAura(colorHex) {
      var wrap = new THREE.Group();
      var sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 24, 18),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.16, depthWrite: false })
      );
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.022, 10, 40),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = Math.PI / 2;
      wrap.add(sphere);
      wrap.add(ring);
      return wrap;
    }

    g.userData.nAura = makePoleAura(0xdc143c);
    g.userData.sAura = makePoleAura(0x1f74d6);
    g.add(g.userData.nAura);
    g.add(g.userData.sAura);
    return g;
  }

  function updateZonePositions() {
    if (!zoneGroup) return;
    zoneGroup.visible = showZones;
    var p = localPoles();
    zoneGroup.userData.nAura.position.copy(p.n);
    zoneGroup.userData.sAura.position.copy(p.s);
  }

  /* ───────────────────────── Natural Irregular 3D Iron Filing Geometry ───────────────────────── */
  function buildIronFilingGeometry() {
    // Faceted, slightly asymmetric metallic shaving splinter oriented along +Y (length 1)
    // Looks organic and jagged under 3D directional lighting rather than uniform cylinders/lines
    var geo = new THREE.BufferGeometry();
    var v = [
      // bottom tip (slightly off-center)
      -0.08, -0.50,  0.04,
      // lower mid ring (irregular diamond-pentagon)
      -0.46, -0.18,  0.22,
       0.38, -0.22,  0.34,
       0.48, -0.14, -0.26,
      -0.34, -0.20, -0.38,
      // upper mid ring (twisted slightly like milled iron shaving)
      -0.36,  0.22,  0.32,
       0.44,  0.18,  0.20,
       0.30,  0.24, -0.34,
      -0.44,  0.16, -0.22,
      // top jagged tip
       0.06,  0.50, -0.05
    ];
    var idx = [
      // bottom cap
      0, 2, 1,  0, 3, 2,  0, 4, 3,  0, 1, 4,
      // middle facets
      1, 2, 6,  1, 6, 5,
      2, 3, 7,  2, 7, 6,
      3, 4, 8,  3, 8, 7,
      4, 1, 5,  4, 5, 8,
      // top cap
      9, 5, 6,  9, 6, 7,  9, 7, 8,  9, 8, 5
    ];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  /* ───────────────────────── Magnet Pole Math (Local & World 3D) ───────────────────────── */
  function localPoles() {
    if (shape === 'bar') {
      return {
        n: new THREE.Vector3(-BAR_W * 0.44, 0, 0),
        s: new THREE.Vector3(BAR_W * 0.44, 0, 0),
        mid: new THREE.Vector3(0, 0, 0)
      };
    }
    var midX = (0.92 + 0.46) * 0.5;
    return {
      n: new THREE.Vector3(-midX, 0, -0.96),
      s: new THREE.Vector3(midX, 0, -0.96),
      mid: new THREE.Vector3(0, 0, 0.70)
    };
  }

  function worldPoles() {
    var lp = localPoles();
    return {
      n: lp.n.clone().add(new THREE.Vector3(magnet.x, magnet.y, magnet.z)),
      s: lp.s.clone().add(new THREE.Vector3(magnet.x, magnet.y, magnet.z)),
      mid: lp.mid.clone().add(new THREE.Vector3(magnet.x, magnet.y, magnet.z))
    };
  }

  // Approximate 3D magnetic dipole field vector at local point (lx, ly, lz) relative to magnet center
  function localFieldDir(lx, ly, lz, out) {
    var lp = localPoles();
    // Point charge dipole model: B = (r - rN)/|r - rN|^3 - (r - rS)/|r - rS|^3
    var nx = lx - lp.n.x, ny = ly - lp.n.y, nz = lz - lp.n.z;
    var dn2 = nx * nx + ny * ny + nz * nz + 0.04;
    var dn3 = dn2 * Math.sqrt(dn2);

    var sx = lx - lp.s.x, sy = ly - lp.s.y, sz = lz - lp.s.z;
    var ds2 = sx * sx + sy * sy + sz * sz + 0.04;
    var ds3 = ds2 * Math.sqrt(ds2);

    out.set(nx / dn3 - sx / ds3, ny / dn3 - sy / ds3, nz / dn3 - sz / ds3);
    if (out.lengthSq() < 1e-8) out.set(1, 0, 0);
    else out.normalize();
    return out;
  }

  /* ───────────────────────── Natural Organic Sprinkle & 3D Clinging ───────────────────────── */
  function spreadFilings() {
    rolling = false;
    tapped = false;
    magnetActive = false;
    magnet.lifted = false;
    magnet.targetY = MAGNET_PLANE_Y;
    magnet.y = MAGNET_PLANE_Y;
    magnet.rollTiltZ = 0;
    magnet.rollTiltX = 0;
    // Keep all magnets right in the center of the paper for their initial state
    magnet.x = 0;
    magnet.z = 0;

    var rand = seeded(shape === 'bar' ? 202604 : 424209);
    // Generate organic hand-sprinkled cluster centers across the entire paper sheet
    var clusters = [];
    for (var c = 0; c < 20; c++) {
      clusters.push({
        x: (rand() - 0.5) * (PAPER_W - 1.1),
        z: (rand() - 0.5) * (PAPER_D - 1.1),
        spread: 0.48 + rand() * 0.95
      });
    }

    filings = [];
    var halfW = PAPER_W * 0.5 - 0.36;
    var halfD = PAPER_D * 0.5 - 0.36;

    function insideInitialMagnet(x, z) {
      if (shape === 'bar') {
        return Math.abs(x) < BAR_W * 0.5 + 0.08 && Math.abs(z) < BAR_D * 0.5 + 0.08;
      }
      // U-shaped magnet footprint centered at (0, 0): two arms + semicircular bend
      var inLeftArm = x >= -0.98 && x <= -0.40 && z >= -1.02 && z <= 0.05;
      var inRightArm = x >= 0.40 && x <= 0.98 && z >= -1.02 && z <= 0.05;
      var r = Math.hypot(x, z);
      var inBend = z >= -0.02 && r >= 0.40 && r <= 0.98;
      return inLeftArm || inRightArm || inBend;
    }

    for (var i = 0; i < TOTAL; i++) {
      var x = 0, z = 0;
      for (var tries = 0; tries < 12; tries++) {
        if (rand() < 0.72) {
          // Sample inside one of the organic sprinkle patches (Box-Muller Gaussian)
          var cl = clusters[Math.floor(rand() * clusters.length)];
          var u1 = Math.max(0.0001, rand()), u2 = rand();
          var r = Math.sqrt(-2 * Math.log(u1)) * cl.spread * 0.55;
          var a = u2 * Math.PI * 2;
          x = cl.x + Math.cos(a) * r;
          z = cl.z + Math.sin(a) * r;
        } else {
          x = (rand() - 0.5) * (PAPER_W - 0.75);
          z = (rand() - 0.5) * (PAPER_D - 0.75);
        }
        x = LAB.clamp(x, -halfW, halfW);
        z = LAB.clamp(z, -halfD + 0.16, halfD);
        if (!insideInitialMagnet(x, z)) break;
      }

      // Natural grain size distribution: fine specks, medium shavings, thin splinters
      var kind = rand();
      var len, wid, thick;
      if (kind < 0.28) {
        // Fine iron grain
        len = 0.055 + rand() * 0.045;
        wid = 0.030 + rand() * 0.022;
        thick = 0.020 + rand() * 0.014;
      } else if (kind < 0.78) {
        // Medium irregular shaving
        len = 0.10 + rand() * 0.08;
        wid = 0.028 + rand() * 0.020;
        thick = 0.018 + rand() * 0.012;
      } else {
        // Longer thin metallic splinter
        len = 0.17 + rand() * 0.09;
        wid = 0.022 + rand() * 0.014;
        thick = 0.015 + rand() * 0.010;
      }

      // Metallic dark charcoal / magnetite / gunmetal tint variation
      var shade = 0.10 + rand() * 0.19;
      var tintB = shade + 0.02 + rand() * 0.03;

      var initYaw = rand() * Math.PI * 2;
      var f = {
        // World position (when free, strictly resting ON paper y = PAPER_Y + thick * 0.5)
        x: x,
        y: PAPER_Y + thick * 0.5,
        z: z,
        vx: 0, vy: 0, vz: 0,
        yaw: initYaw,
        targetYaw: initYaw,
        alignBlend: 0,
        tilt: 0, // 0 = lying flat on the paper
        len: len, wid: wid, thick: thick,
        shadeR: shade, shadeG: shade * 1.03, shadeB: tintB,
        zone: 'free', // 'free' | 'falling' | 'north' | 'south' | 'mid'
        // Local offset & 3D orientation when attached to magnet
        lx: 0, ly: 0, lz: 0,
        dirX: 1, dirY: 0, dirZ: 0,
        spin: rand() * Math.PI * 2,
        seed: rand(),
        layer: 0
      };
      filings.push(f);

      if (filingMesh) {
        tmpColor.setRGB(f.shadeR, f.shadeG, f.shadeB);
        filingMesh.setColorAt(i, tmpColor);
      }
    }
    if (filingMesh && filingMesh.instanceColor) filingMesh.instanceColor.needsUpdate = true;

    syncShapeMeshes();
    updateUI();
  }

  function attachToZone(f, zone, idx) {
    f.zone = zone;
    // Deterministic organic hash from filing seed + index so tufts look wild & irregular (not patterned)
    var r1 = f.seed;
    var r2 = ((idx * 0.6180339887 + r1 * 3.17) % 1);
    var r3 = ((idx * 0.3819660113 + r1 * 7.41) % 1);
    var r4 = ((idx * 0.7548776662 + r1 * 5.23) % 1);

    // Multi-tier tuft depth: inner filings hug the steel directly, outer filings chain onto them in 3D whiskers
    var tier = r4 < 0.48 ? 0 : (r4 < 0.82 ? 1 : 2);
    f.layer = tier;
    var tuftOut = tier * (0.055 + r1 * 0.055);

    if (shape === 'bar') {
      var hw = BAR_W * 0.5, hh = BAR_H * 0.5, hd = BAR_D * 0.5;
      if (zone === 'north' || zone === 'south') {
        var side = zone === 'north' ? -1 : 1;
        // Distribute across end face (45%), side faces near pole (30%), bottom/top rim edges (25%)
        var facePick = r2;
        if (facePick < 0.44) {
          // End face (bristling outward from the pole tip in 3D)
          f.lx = side * (hw + 0.015 + tuftOut);
          f.ly = (r1 - 0.5) * (BAR_H * 0.96) + (r3 - 0.5) * tuftOut * 0.9;
          f.lz = (r3 - 0.5) * (BAR_D * 0.96) + (r1 - 0.5) * tuftOut * 0.9;
        } else if (facePick < 0.76) {
          // Front/back side faces near the pole corner (clustered thickest at the very corner!)
          var zSide = r1 < 0.5 ? -1 : 1;
          var distFromEnd = Math.pow(r3, 1.8) * 0.58; // densely concentrated right near the tip
          f.lx = side * (hw - distFromEnd);
          f.ly = (r4 - 0.5) * (BAR_H * 0.94);
          f.lz = zSide * (hd + 0.014 + tuftOut * (1 - distFromEnd * 0.8));
        } else {
          // Bottom face & top rim edges near the pole
          var ySide = r1 < 0.62 ? -1 : 1; // slightly denser underneath where it touched the filings
          var distEnd = Math.pow(r3, 1.7) * 0.54;
          f.lx = side * (hw - distEnd);
          f.ly = ySide * (hh + 0.012 + tuftOut * 0.85);
          f.lz = (r4 - 0.5) * (BAR_D * 0.96);
        }
        // Compute natural 3D dipole bristle direction + slight organic scatter
        localFieldDir(f.lx, f.ly, f.lz, tmpDir);
        tmpDir.x += (r1 - 0.5) * 0.42;
        tmpDir.y += (r2 - 0.5) * 0.42;
        tmpDir.z += (r3 - 0.5) * 0.42;
        tmpDir.normalize();
        f.dirX = tmpDir.x; f.dirY = tmpDir.y; f.dirZ = tmpDir.z;
      } else {
        // Weakly stuck in the middle: mostly flat on the underside/lower edges
        f.lx = (r1 - 0.5) * 0.72;
        f.ly = -(hh + 0.008) + (r2 < 0.25 ? BAR_H + 0.016 : 0);
        f.lz = (r3 - 0.5) * (BAR_D * 0.88);
        // Lie mostly flat along the bar
        f.dirX = 0.88; f.dirY = (r4 - 0.5) * 0.14; f.dirZ = (r2 - 0.5) * 0.45;
        var l = Math.hypot(f.dirX, f.dirY, f.dirZ) || 1;
        f.dirX /= l; f.dirY /= l; f.dirZ /= l;
      }
    } else {
      // U-shaped magnet
      var midX = (0.92 + 0.46) * 0.5;
      var armW = 0.92 - 0.46; // 0.46
      var uhh = U_H * 0.5;
      if (zone === 'north' || zone === 'south') {
        var uSide = zone === 'north' ? -1 : 1;
        var pick = r2;
        if (pick < 0.46) {
          // Pole end face (z = -0.96) bristling forward & across gap
          f.lx = uSide * midX + (r1 - 0.5) * (armW * 0.94);
          f.ly = (r3 - 0.5) * (U_H * 0.94) + (r4 - 0.5) * tuftOut;
          f.lz = -0.96 - 0.016 - tuftOut;
        } else if (pick < 0.78) {
          // Outer/inner sides of pole arm near tip
          var xSide = r1 < 0.5 ? -1 : 1;
          var dTip = Math.pow(r3, 1.8) * 0.50;
          f.lx = uSide * midX + xSide * (armW * 0.5 + 0.014 + tuftOut * 0.85);
          f.ly = (r4 - 0.5) * (U_H * 0.92);
          f.lz = -0.96 + dTip;
        } else {
          // Bottom / top rim near pole tip
          var uY = r1 < 0.62 ? -1 : 1;
          var dT = Math.pow(r3, 1.7) * 0.48;
          f.lx = uSide * midX + (r4 - 0.5) * (armW * 0.92);
          f.ly = uY * (uhh + 0.012 + tuftOut * 0.85);
          f.lz = -0.96 + dT;
        }
        localFieldDir(f.lx, f.ly, f.lz, tmpDir);
        tmpDir.x += (r1 - 0.5) * 0.44;
        tmpDir.y += (r2 - 0.5) * 0.44;
        tmpDir.z += (r3 - 0.5) * 0.44;
        tmpDir.normalize();
        f.dirX = tmpDir.x; f.dirY = tmpDir.y; f.dirZ = tmpDir.z;
      } else {
        // Weakly stuck at the curved bend (middle)
        var ang = (r1 - 0.5) * 0.75;
        var rr = 0.46 + r3 * 0.46;
        f.lx = Math.sin(ang) * rr;
        f.ly = -(uhh + 0.01);
        f.lz = Math.cos(ang) * rr;
        f.dirX = Math.cos(ang); f.dirY = 0.05; f.dirZ = -Math.sin(ang);
      }
    }
  }

  /* ───────────────────────── Tap Gently: Paper Shakes + Filings Reveal Magnetic Field Pattern! ───────────────────────── */
  function tapPaper() {
    shakeAnim = 1.0;
    tapped = true;
    var rand = seeded(Date.now() % 100000);
    var halfW = PAPER_W * 0.5 - 0.36;
    var halfD = PAPER_D * 0.5 - 0.36;
    var wp = worldPoles();
    var ax = wp.s.x - wp.n.x, az = wp.s.z - wp.n.z;
    var aLen = Math.hypot(ax, az) || 1;
    ax /= aLen; az /= aLen;

    filings.forEach(function (f, i) {
      if (f.zone === 'free') {
        // Compute true 2D horizontal dipole magnetic field at this filing's position
        var dxN = f.x - wp.n.x, dzN = f.z - wp.n.z;
        var rN = Math.hypot(dxN, dzN) + 0.12;
        var dxS = f.x - wp.s.x, dzS = f.z - wp.s.z;
        var rS = Math.hypot(dxS, dzS) + 0.12;
        var rN3 = rN * rN * rN;
        var rS3 = rS * rS * rS;

        var bx = dxN / rN3 - dxS / rS3;
        var bz = dzN / rN3 - dzS / rS3;
        var bMag = Math.hypot(bx, bz) || 1e-6;
        var ux = bx / bMag, uz = bz / bMag; // tangent along field line
        var perpX = -uz, perpZ = ux;        // normal across field line

        // Dipole flux function psi = cos(alphaN) - cos(alphaS) is constant along each magnetic field line
        var cosN = (dxN * ax + dzN * az) / rN;
        var cosS = (dxS * ax + dzS * az) / rS;
        var psi = cosN - cosS;
        // Side of the dipole axis determines the perpendicular gradient direction of psi
        var sideSign = (dxN * az - dzN * ax) >= 0 ? 1 : -1;
        // Gentle clustering nudge onto discrete curving field-line bands (makes arcs visibly emerge on tap!)
        var bandShift = Math.sin(psi * 7.0 * Math.PI) * 0.42 * sideSign;

        // Attraction pull toward the nearer pole along the field curve (stronger near poles, softer far away)
        var nearPole = rN <= rS ? wp.n : wp.s;
        var minR = Math.min(rN, rS);
        var toPoleX = (nearPole.x - f.x) / minR;
        var toPoleZ = (nearPole.z - f.z) / minR;
        var fieldInfluence = LAB.clamp(1.75 / (minR * minR + 0.55), 0.18, 1.0);
        var attractSpeed = (magnet.lifted ? 0.25 : 0.95) * fieldInfluence;

        // If a free filing is very close to a pole and magnet is down, tapping pulls it right onto the pole!
        if (!magnet.lifted && minR < 0.95 && rand() < 0.72) {
          attachToZone(f, rN <= rS ? 'north' : 'south', i);
          return;
        }

        // Paper-tap micro-hop + magnetic field deviation impulse (strictly settles back on the paper)
        f.vx = toPoleX * attractSpeed + perpX * bandShift * fieldInfluence + (rand() - 0.5) * 0.18;
        f.vz = toPoleZ * attractSpeed + perpZ * bandShift * fieldInfluence + (rand() - 0.5) * 0.18;
        f.vy = 0.28 + rand() * 0.24; // tiny crisp hop on the vibrating paper sheet

        // Align smoothly along the dipole magnetic field tangent (with slight natural jitter)
        var fieldAngle = Math.atan2(uz, ux) + (rand() - 0.5) * (0.14 + (1 - fieldInfluence) * 0.22);
        f.targetYaw = fieldAngle;
        f.alignBlend = 0.55 + 0.45 * fieldInfluence;
      } else if (f.zone === 'mid' && i % 5 !== 0) {
        // Shake off ~80% of weakly-held middle filings so they drop cleanly down onto the paper
        f.zone = 'falling';
        f.vx = (rand() - 0.5) * 0.9;
        f.vz = (rand() - 0.5) * 0.9;
        f.vy = -0.2 - rand() * 0.4;
      } else if ((f.zone === 'north' || f.zone === 'south') && f.layer === 2 && i % 7 === 0) {
        // A few outermost loose pole filings also drop off naturally on tap
        f.zone = 'falling';
        f.vx = (rand() - 0.5) * 0.8;
        f.vz = (rand() - 0.5) * 0.8;
        f.vy = -0.15;
      }
      f.x = LAB.clamp(f.x, -halfW, halfW);
      f.z = LAB.clamp(f.z, -halfD + 0.16, halfD);
    });
    updateUI();
  }

  /* ───────────────────────── UI Readouts & Guided Steps ───────────────────────── */
  function updateUI() {
    var nCnt = 0, mCnt = 0, sCnt = 0;
    filings.forEach(function (f) {
      if (f.zone === 'north') nCnt++;
      else if (f.zone === 'mid') mCnt++;
      else if (f.zone === 'south') sCnt++;
    });
    var tot = nCnt + mCnt + sCnt;
    LAB.$('p-north').textContent = nCnt + ' filings';
    LAB.$('p-mid').textContent = mCnt + ' filings';
    LAB.$('p-south').textContent = sCnt + ' filings';
    LAB.$('p-total').textContent = tot + ' / ' + TOTAL;

    var ends = nCnt + sCnt;
    var endPct = tot ? Math.round(ends / tot * 100) : 0;
    LAB.$('p-formula').innerHTML = tot
      ? 'At both ends (poles): <b>' + endPct + '%</b> &nbsp;·&nbsp; In the middle: <b>' + (100 - endPct) + '%</b>'
      : 'Move the magnet over the iron filings on the paper to collect them.';

    var step = tot === 0 ? 0 : (!tapped ? 1 : 3);
    LAB.steps('p-steps', step);

    var badge = LAB.$('p-lifted-pill');
    if (badge) badge.hidden = !magnet.lifted;

    var exp = LAB.$('poles-explain');
    if (tot === 0) {
      exp.innerHTML = 'Drag the 3D <b>' + (shape === 'bar' ? 'bar magnet' : 'U-shaped magnet') + '</b> across the iron filings on the paper (or press <b>Roll &amp; lift magnet</b>). Drag anywhere outside the magnet to rotate the 3D view.';
    } else if (!tapped) {
      exp.innerHTML = 'Rotate the 3D view to inspect all sides! Most iron filings (<b>' + endPct + '%</b>) bristle thickly around the <b>North</b> and <b>South</b> ends, while very few stick to the middle. Press <b>Tap gently</b> to shake the paper and dislodge loose middle filings.';
    } else {
      exp.innerHTML = 'After tapping gently, <b>' + endPct + '%</b> of the clinging iron filings stay packed in 3D tufts at the two ends! The regions near the ends where attraction is strongest are called the <b>poles of the magnet</b> (North pole and South pole).';
    }
  }

  /* ───────────────────────── Physics & Animation Step ───────────────────────── */
  function stepPhysics(dt) {
    if (shakeAnim > 0) shakeAnim = Math.max(0, shakeAnim - dt * 2.4);

    // Smooth camera orbit interpolation
    cam.theta += (cam.tTheta - cam.theta) * Math.min(1, dt * 14);
    cam.phi += (cam.tPhi - cam.phi) * Math.min(1, dt * 14);
    cam.radius += (cam.tRadius - cam.radius) * Math.min(1, dt * 14);
    updateCamera();

    // Roll & lift scripted animation
    if (rolling) {
      rollT += dt * 0.44;
      if (rollT >= 1) {
        rolling = false;
        magnet.lifted = true;
        magnet.targetY = LIFT_Y;
        magnet.rollTiltZ = 0;
        magnet.rollTiltX = 0;
        updateUI();
      } else if (rollT < 0.78) {
        var u = rollT / 0.78;
        var row = u * 2;
        var ri = Math.floor(row);
        var frac = row - ri;
        var dir = ri % 2 === 0 ? frac : 1 - frac;
        var sweepX = shape === 'bar' ? (PAPER_W * 0.5 - 1.55) : (PAPER_W * 0.5 - 0.95);
        magnet.x = -sweepX + dir * (sweepX * 2);
        // For U-magnet, offset Z forward so its poles (at z - 0.96) sweep both top and bottom halves of the paper
        magnet.z = shape === 'bar' ? (-0.95 + ri * 1.90) : (0.05 + ri * 2.15);
        magnet.targetY = MAGNET_PLANE_Y;
        // Subtle rolling rock as magnet sweeps through the filings
        magnet.rollTiltX = Math.sin(u * Math.PI * 10) * 0.16;
        magnet.rollTiltZ = Math.cos(u * Math.PI * 6) * 0.06;
      } else {
        if (!magnet.lifted) {
          magnet.lifted = true;
          updateUI();
        }
        magnet.targetY = LIFT_Y;
        magnet.x += (0 - magnet.x) * Math.min(1, dt * 6);
        magnet.z += (0 - magnet.z) * Math.min(1, dt * 6);
        magnet.rollTiltX *= Math.max(0, 1 - dt * 8);
        magnet.rollTiltZ *= Math.max(0, 1 - dt * 8);
      }
    } else {
      magnet.rollTiltX *= Math.max(0, 1 - dt * 10);
      magnet.rollTiltZ *= Math.max(0, 1 - dt * 10);
    }

    magnet.y += (magnet.targetY - magnet.y) * Math.min(1, dt * 10);

    // Paper shake vector on "Tap gently" — shakes the paper AND all free filings together!
    var shakeEnv = shakeAnim * shakeAnim;
    var pShakeX = shakeAnim > 0 ? Math.sin(shakeAnim * 46) * 0.11 * shakeEnv : 0;
    var pShakeZ = shakeAnim > 0 ? Math.cos(shakeAnim * 38) * 0.06 * shakeEnv : 0;
    var pShakeY = shakeAnim > 0 ? Math.abs(Math.sin(shakeAnim * 28)) * 0.032 * shakeEnv : 0;
    var pShakeRotZ = shakeAnim > 0 ? Math.sin(shakeAnim * 46) * 0.012 * shakeEnv : 0;

    if (paperGroup) {
      paperGroup.position.set(pShakeX, pShakeY, pShakeZ);
      paperGroup.rotation.z = pShakeRotZ;
    }

    // Update 3D magnet transform (also gets a crisp tap jolt when tapped)
    var mShakeX = shakeAnim > 0 ? Math.sin(shakeAnim * 52) * 0.065 * shakeEnv : 0;
    var mShakeY = shakeAnim > 0 ? Math.sin(shakeAnim * 34) * 0.025 * shakeEnv : 0;
    if (magnetGroup) {
      magnetGroup.position.set(magnet.x + mShakeX, magnet.y + mShakeY, magnet.z);
      magnetGroup.rotation.set(magnet.rollTiltX, 0, magnet.rollTiltZ);
      magnetGroup.updateMatrixWorld();
    }

    var wp = worldPoles();
    var poleRange = 1.05;
    var midRange = 0.56;
    var alignRange = 2.1;
    var changed = false;
    var halfW = PAPER_W * 0.5 - 0.34;
    var halfD = PAPER_D * 0.5 - 0.34;

    // Can collect filings once the user starts moving/rolling the magnet on the paper plane
    var canCollect = magnetActive && !magnet.lifted && magnet.y < PAPER_Y + 0.55;

    for (var i = 0; i < filings.length; i++) {
      var f = filings[i];
      var restY = PAPER_Y + f.thick * 0.5;

      if (f.zone === 'free') {
        // Apply paper-tap micro-hop / field-pattern drift, strictly clamped to paper surface
        if (f.y > restY || Math.abs(f.vy) > 0.001 || Math.abs(f.vx) > 0.001 || Math.abs(f.vz) > 0.001) {
          f.vy -= 14.0 * dt;
          f.x = LAB.clamp(f.x + f.vx * dt, -halfW, halfW);
          f.z = LAB.clamp(f.z + f.vz * dt, -halfD + 0.16, halfD);
          f.y += f.vy * dt;
          if (f.y <= restY) {
            f.y = restY;
            f.vy = 0;
            f.vx *= 0.42;
            f.vz *= 0.42;
            if (Math.abs(f.vx) < 0.01) f.vx = 0;
            if (Math.abs(f.vz) < 0.01) f.vz = 0;
          }
        } else {
          f.y = restY;
        }

        // Smoothly rotate filing into its tap-induced magnetic field orientation
        if (f.alignBlend > 0.001) {
          var tDiff = f.targetYaw - f.yaw;
          while (tDiff > Math.PI * 0.5) tDiff -= Math.PI;
          while (tDiff < -Math.PI * 0.5) tDiff += Math.PI;
          f.yaw += tDiff * Math.min(1, dt * 11 * f.alignBlend);
          f.alignBlend = Math.max(0, f.alignBlend - dt * 2.2);
        }

        // Check horizontal proximity to magnet poles on the paper
        var dn = Math.hypot(f.x - wp.n.x, f.z - wp.n.z);
        var ds = Math.hypot(f.x - wp.s.x, f.z - wp.s.z);
        var dm = Math.hypot(f.x - wp.mid.x, f.z - wp.mid.z);

        if (canCollect) {
          if (dn < poleRange && dn <= ds) {
            attachToZone(f, 'north', i);
            changed = true;
          } else if (ds < poleRange) {
            attachToZone(f, 'south', i);
            changed = true;
          } else if (dm < midRange && i % 13 === 0) {
            // Very sparse weakly-clinging middle filings
            attachToZone(f, 'mid', i);
            changed = true;
          }
        }

        // Subtle magnetic field alignment on the paper when magnet moves nearby (still resting ON paper!)
        var minD = Math.min(dn, ds);
        if (f.zone === 'free' && minD < alignRange && !magnet.lifted && (magnetActive || tapped)) {
          // Align along true dipole tangent (not just radial toward one pole)
          var bdxN = f.x - wp.n.x, bdzN = f.z - wp.n.z;
          var brN = Math.hypot(bdxN, bdzN) + 0.12;
          var bdxS = f.x - wp.s.x, bdzS = f.z - wp.s.z;
          var brS = Math.hypot(bdxS, bdzS) + 0.12;
          var fbx = bdxN / (brN * brN * brN) - bdxS / (brS * brS * brS);
          var fbz = bdzN / (brN * brN * brN) - bdzS / (brS * brS * brS);
          var targetAng = Math.atan2(fbz, fbx);
          var diff = targetAng - f.yaw;
          while (diff > Math.PI * 0.5) diff -= Math.PI;
          while (diff < -Math.PI * 0.5) diff += Math.PI;
          var pull = (1 - minD / alignRange);
          f.yaw += diff * Math.min(1, dt * 8 * pull);
          // Very close filings tip slightly upward on one edge while remaining grounded on the paper
          f.tilt += (pull * pull * 0.30 - f.tilt) * Math.min(1, dt * 10);
        } else if (f.zone === 'free') {
          f.tilt += (0 - f.tilt) * Math.min(1, dt * 8);
        }
      } else if (f.zone === 'falling') {
        // Detached filing falling under 3D gravity back onto the paper
        f.vy -= 13.5 * dt;
        f.x = LAB.clamp(f.x + f.vx * dt, -halfW, halfW);
        f.z = LAB.clamp(f.z + f.vz * dt, -halfD + 0.16, halfD);
        f.y += f.vy * dt;
        f.yaw += dt * 4.5;
        f.tilt *= Math.max(0, 1 - dt * 5);
        if (f.y <= restY) {
          f.y = restY;
          if (Math.abs(f.vy) > 0.9) {
            f.vy = -f.vy * 0.22;
            f.vx *= 0.45;
            f.vz *= 0.45;
          } else {
            f.vy = 0; f.vx = 0; f.vz = 0;
            f.tilt = 0;
            f.zone = 'free';
          }
        }
      } else {
        // Attached to magnet in 3D: smoothly follow magnet's 3D world transform
        tmpVec.set(f.lx, f.ly, f.lz).applyMatrix4(magnetGroup.matrixWorld);
        var follow = Math.min(1, dt * 20);
        f.x += (tmpVec.x - f.x) * follow;
        f.y += (tmpVec.y - f.y) * follow;
        f.z += (tmpVec.z - f.z) * follow;
      }

      // Write transform into InstancedMesh
      if (f.zone === 'free' || f.zone === 'falling') {
        // Free filings shake seamlessly WITH the paper sheet and stay grounded on it!
        var ox = f.zone === 'free' ? pShakeX : 0;
        var oy = f.zone === 'free' ? (pShakeY + f.x * pShakeRotZ + Math.sin(f.tilt) * f.len * 0.42) : 0;
        var oz = f.zone === 'free' ? pShakeZ : 0;
        dummy.position.set(f.x + ox, f.y + oy, f.z + oz);
        // Lay flat along the paper (geometry's long axis is +Y -> rotate to lie in XZ plane)
        tmpDir.set(Math.cos(f.yaw) * Math.cos(f.tilt), Math.sin(f.tilt), Math.sin(f.yaw) * Math.cos(f.tilt)).normalize();
        tmpQuat.setFromUnitVectors(upAxis, tmpDir);
        dummy.quaternion.copy(tmpQuat);
        dummy.scale.set(f.wid, f.len, f.thick);
      } else {
        dummy.position.set(f.x, f.y, f.z);
        // Transform local 3D bristle direction into world space
        tmpDir.set(f.dirX, f.dirY, f.dirZ).transformDirection(magnetGroup.matrixWorld).normalize();
        tmpQuat.setFromUnitVectors(upAxis, tmpDir);
        dummy.quaternion.copy(tmpQuat);
        dummy.scale.set(f.wid, f.len, f.thick);
      }
      dummy.updateMatrix();
      filingMesh.setMatrixAt(i, dummy.matrix);
    }

    filingMesh.instanceMatrix.needsUpdate = true;
    if (changed) updateUI();
  }

  /* ───────────────────────── Camera & Shape Helpers ───────────────────────── */
  function updateCamera() {
    if (!camera) return;
    var sinPhi = Math.sin(cam.phi);
    camera.position.set(
      cam.radius * sinPhi * Math.sin(cam.theta),
      cam.radius * Math.cos(cam.phi),
      cam.radius * sinPhi * Math.cos(cam.theta)
    );
    camera.lookAt(0, 0.15, 0);
  }

  function resetCamera() {
    cam.tTheta = DEFAULT_CAM.theta;
    cam.tPhi = DEFAULT_CAM.phi;
    cam.tRadius = DEFAULT_CAM.radius;
  }

  function syncShapeMeshes() {
    if (!barMeshGroup || !uMeshGroup) return;
    barMeshGroup.visible = shape === 'bar';
    uMeshGroup.visible = shape === 'u';
    updateZonePositions();
  }

  /* ───────────────────────── Pointer Controls: Plane Drag Magnet + Free 3D Orbit ───────────────────────── */
  function ndcFromEvent(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * 2 - 1,
      y: -((ev.clientY - r.top) / r.height) * 2 + 1
    };
  }

  function hitMagnet(ev) {
    if (!camera || !magnetGroup) return false;
    var ndc = ndcFromEvent(ev);
    raycaster.setFromCamera(ndc, camera);
    var activeGroup = shape === 'bar' ? barMeshGroup : uMeshGroup;
    var hits = raycaster.intersectObject(activeGroup, true);
    return hits.length > 0;
  }

  function intersectMagnetPlane(ev) {
    var ndc = ndcFromEvent(ev);
    raycaster.setFromCamera(ndc, camera);
    // Keep dragging strictly on the single horizontal plane just above the paper
    dragPlane.constant = -MAGNET_PLANE_Y;
    var pt = new THREE.Vector3();
    return raycaster.ray.intersectPlane(dragPlane, pt) ? pt : null;
  }

  function clampMagnetXZ(x, z) {
    if (shape === 'bar') {
      // Allow slight overhang so both bar poles easily reach every corner of the paper
      var bx = PAPER_W * 0.5 - 0.35;
      var bzMin = -PAPER_D * 0.5 + 0.15;
      var bzMax = PAPER_D * 0.5 - 0.15;
      return { x: LAB.clamp(x, -bx, bx), z: LAB.clamp(z, bzMin, bzMax) };
    }
    // U-shaped magnet: poles sit at z = magnet.z - 0.96, so allow the curved bend
    // to overhang past the bottom edge of the paper so the pole tips reach the very bottom!
    var ux = PAPER_W * 0.5 - 0.25;
    var uzMin = -PAPER_D * 0.5 + 0.65;
    var uzMax = PAPER_D * 0.5 + 1.05;
    return {
      x: LAB.clamp(x, -ux, ux),
      z: LAB.clamp(z, uzMin, uzMax)
    };
  }

  function bindPointerEvents() {
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    canvas.addEventListener('pointerdown', function (ev) {
      activePointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var keys = Object.keys(activePointers);
      if (keys.length === 2) {
        // Two-finger pinch zoom
        var a = activePointers[keys[0]], b = activePointers[keys[1]];
        pinchDist0 = Math.hypot(a.x - b.x, a.y - b.y);
        pointerMode = 'pinch';
        return;
      }

      lastPtr.x = ev.clientX;
      lastPtr.y = ev.clientY;

      // Right-click always orbits the 3D view; left-click/touch on magnet drags magnet on the paper plane
      if (ev.button === 2 || !hitMagnet(ev)) {
        pointerMode = 'orbit';
        canvas.style.cursor = 'grabbing';
      } else {
        pointerMode = 'magnet';
        magnetActive = true;
        rolling = false;
        magnet.lifted = false;
        magnet.targetY = MAGNET_PLANE_Y;
        magnet.dragging = true;
        canvas.style.cursor = 'grabbing';
        var pt = intersectMagnetPlane(ev);
        if (pt) {
          dragOffset.x = magnet.x - pt.x;
          dragOffset.z = magnet.z - pt.z;
        } else {
          dragOffset.x = 0; dragOffset.z = 0;
        }
        updateUI();
      }
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });

    canvas.addEventListener('pointermove', function (ev) {
      if (activePointers[ev.pointerId]) {
        activePointers[ev.pointerId].x = ev.clientX;
        activePointers[ev.pointerId].y = ev.clientY;
      }

      if (pointerMode === 'pinch') {
        var keys = Object.keys(activePointers);
        if (keys.length >= 2) {
          var a = activePointers[keys[0]], b = activePointers[keys[1]];
          var d = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinchDist0 > 0) {
            cam.tRadius = LAB.clamp(cam.tRadius * (pinchDist0 / d), 5.6, 14.2);
          }
          pinchDist0 = d;
        }
        return;
      }

      if (pointerMode === 'magnet') {
        var pt = intersectMagnetPlane(ev);
        if (pt) {
          var cl = clampMagnetXZ(pt.x + dragOffset.x, pt.z + dragOffset.z);
          magnet.x = cl.x;
          magnet.z = cl.z;
        }
      } else if (pointerMode === 'orbit') {
        var dx = ev.clientX - lastPtr.x;
        var dy = ev.clientY - lastPtr.y;
        lastPtr.x = ev.clientX;
        lastPtr.y = ev.clientY;
        cam.tTheta -= dx * 0.0085;
        // Allow orbiting from near top-down (~83 deg) down to low tabletop view (~14 deg)
        cam.tPhi = LAB.clamp(cam.tPhi - dy * 0.0075, 0.18, 1.38);
      } else {
        canvas.style.cursor = hitMagnet(ev) ? 'grab' : 'move';
      }
    });

    function endPtr(ev) {
      delete activePointers[ev.pointerId];
      if (Object.keys(activePointers).length === 0) {
        pointerMode = null;
        magnet.dragging = false;
        canvas.style.cursor = 'default';
      }
      try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    }

    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    canvas.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      cam.tRadius = LAB.clamp(cam.tRadius + ev.deltaY * 0.006, 5.6, 14.2);
    }, { passive: false });
  }

  /* ───────────────────────── Scene Init & Resize ───────────────────────── */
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
    canvas = LAB.$('c-poles');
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

    camera = new THREE.PerspectiveCamera(40, 1.33, 0.1, 60);
    updateCamera();

    // Bright clean science-lab studio lighting
    var hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.92);
    scene.add(hemi);

    var key = new THREE.DirectionalLight(0xfffcf5, 1.15);
    key.position.set(5.5, 10.5, 6.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 26;
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 5.5;
    key.shadow.camera.bottom = -5.5;
    key.shadow.bias = -0.0005;
    scene.add(key);

    var rim = new THREE.DirectionalLight(0xdbeafe, 0.48);
    rim.position.set(-6.5, 4.5, -5.0);
    scene.add(rim);

    // Subtle lab tabletop underneath the paper sheet
    var table = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92, metalness: 0.02 })
    );
    table.rotation.x = -Math.PI / 2;
    table.position.y = -PAPER_THICK - 0.008;
    table.receiveShadow = true;
    scene.add(table);

    // White sheet of paper group (shakes cleanly on Tap gently!)
    paperGroup = new THREE.Group();
    var paperGeo = new THREE.BoxGeometry(PAPER_W, PAPER_THICK, PAPER_D);
    var paperEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.95 });
    var paperTopMat = new THREE.MeshStandardMaterial({ map: makePaperTexture(), roughness: 0.88, metalness: 0.0 });
    paperMesh = new THREE.Mesh(paperGeo, [
      paperEdgeMat, paperEdgeMat, paperTopMat, paperEdgeMat, paperEdgeMat, paperEdgeMat
    ]);
    paperMesh.position.y = -PAPER_THICK * 0.5;
    paperMesh.receiveShadow = true;
    paperMesh.castShadow = true;
    paperGroup.add(paperMesh);
    scene.add(paperGroup);

    // Prepare Nano Banana stitched textures (paint immediate fallback, then upgrade seamlessly on load)
    makeCanvasTex('barTop', 512, 160);
    makeCanvasTex('barSide', 512, 128);
    makeCanvasTex('redMetal', 256, 256);
    makeCanvasTex('blueMetal', 256, 256);
    makeCanvasTex('uN', 256, 256);
    makeCanvasTex('uS', 256, 256);
    makeCanvasTex('bump', 256, 256, true);
    paintMagnetTextures(null);

    albedoImg = new Image();
    albedoImg.crossOrigin = 'anonymous';
    albedoImg.onload = function () { paintMagnetTextures(albedoImg); };
    albedoImg.src = 'textures/magnet-albedo.jpg';

    // Build 3D magnet group (Bar + U-shaped + pole highlight halos)
    magnetGroup = new THREE.Group();
    barMeshGroup = buildBarMagnet();
    uMeshGroup = buildUMagnet();
    zoneGroup = buildZoneHalos();
    magnetGroup.add(barMeshGroup);
    magnetGroup.add(uMeshGroup);
    magnetGroup.add(zoneGroup);
    scene.add(magnetGroup);

    // Build natural 3D iron filings InstancedMesh
    var filingGeo = buildIronFilingGeometry();
    var filingMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, // multiplied by per-instance iron shades
      metalness: 0.82,
      roughness: 0.36
    });
    filingMesh = new THREE.InstancedMesh(filingGeo, filingMat, TOTAL);
    filingMesh.castShadow = true;
    filingMesh.receiveShadow = true;
    filingMesh.frustumCulled = false;
    scene.add(filingMesh);

    if (window.ResizeObserver) new ResizeObserver(resizeRenderer).observe(canvas);
    else window.addEventListener('resize', resizeRenderer);
    resizeRenderer();
    bindPointerEvents();
  }

  /* ───────────────────────── Registration ───────────────────────── */
  LAB.register('poles', {
    init: function () {
      initScene();

      LAB.seg('p-shape', function (v) {
        shape = v;
        spreadFilings();
      });
      LAB.$('p-roll').addEventListener('click', function () {
        magnetActive = true;
        magnet.lifted = false;
        magnet.targetY = MAGNET_PLANE_Y;
        rolling = true;
        rollT = 0;
        updateUI();
      });
      LAB.$('p-tap').addEventListener('click', tapPaper);
      LAB.$('p-reset').addEventListener('click', spreadFilings);
      LAB.$('p-zones').addEventListener('change', function (e) {
        showZones = e.target.checked;
        updateZonePositions();
      });
      var rv = LAB.$('p-reset-view');
      if (rv) rv.addEventListener('click', resetCamera);

      spreadFilings();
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
