/* Real-world laboratory objects built from primitives. 1 unit ≈ 1 cm for bench props. */
(function () {
  'use strict';
  const P = (Lab.props = {});
  const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

  P.copperMat = () => Lab.mat.metal(0xe8a07a, 0.3, { clearcoat: 0.3 });

  // Coil of copper wire
  P.copperCoil = function () {
    const g = new THREE.Group();
    class Helix extends THREE.Curve {
      getPoint(t, tgt = new THREE.Vector3()) {
        const turns = 7, a = t * Math.PI * 2 * turns;
        return tgt.set(Math.cos(a) * 0.75, t * 1.9 + 0.12, Math.sin(a) * 0.75);
      }
    }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new Helix(), 420, 0.085, 10, false), P.copperMat());
    g.add(coil);
    const lead = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.75, 2.02, 0), new THREE.Vector3(1.2, 2.2, 0.2), new THREE.Vector3(1.8, 2.0, 0.5), new THREE.Vector3(2.2, 0.1, 0.8)]), 60, 0.085, 10, false), P.copperMat());
    g.add(lead);
    return shadow(g);
  };

  // Cubic crystals of rock salt
  P.saltCrystals = function () {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xf3f6fb, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.88, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.3 });
    const list = [[0, 0.55, 0, 1.1, 0.2], [1.1, 0.35, 0.4, 0.7, -0.5], [-0.9, 0.3, 0.5, 0.6, 0.7], [0.3, 0.25, 1.0, 0.5, 0.3], [-0.4, 0.2, -0.9, 0.4, 1.1]];
    list.forEach(([x, y, z, s, r]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat);
      m.position.set(x, y * 0.95, z);
      m.rotation.y = r;
      g.add(m);
    });
    return shadow(g);
  };

  // Round-brilliant-cut gem (proportions: table 57 %, crown 16 %, pavilion 43 % of diameter)
  P.diamondGem = function (scale = 1) {
    const pts = [[0.001, 0], [1, 0.86], [1, 0.9], [0.57, 1.22], [0.001, 1.22]].map((p) => new THREE.Vector2(p[0], p[1]));
    const geo = new THREE.LatheGeometry(pts, 16);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.0, metalness: 0.0, transparent: true, opacity: 0.6, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 3.2, reflectivity: 1, flatShading: true, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(scale);
    m.castShadow = true;
    return m;
  };

  // Stack of graphite flakes (layered, grey metallic lustre)
  P.graphiteBlock = function () {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x3d424b, roughness: 0.38, metalness: 0.55, envMapIntensity: 1.0 });
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.5), mat);
      m.position.set(Math.sin(i * 2.1) * 0.08, 0.08 + i * 0.165, Math.cos(i * 1.7) * 0.06);
      m.rotation.y = Math.sin(i * 1.3) * 0.05;
      g.add(m);
    }
    return shadow(g);
  };

  // Wooden pencil with graphite core
  P.pencil = function () {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6, 6), Lab.mat.plastic(0xe8b923, 0.35));
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.09, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0xd9b48a, roughness: 0.8 }));
    wood.rotation.z = Math.PI / 2;
    wood.position.x = 3.55;
    g.add(wood);
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.0, 0.32, 12), new THREE.MeshPhysicalMaterial({ color: 0x2f333a, roughness: 0.35, metalness: 0.6 }));
    lead.rotation.z = -Math.PI / 2;
    lead.position.x = 4.26;
    g.add(lead);
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.5, 20), Lab.mat.metal(0xc9ccd2, 0.3));
    ferrule.rotation.z = Math.PI / 2;
    ferrule.position.x = -3.25;
    g.add(ferrule);
    const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 20), Lab.mat.plastic(0xe58a96, 0.7));
    eraser.rotation.z = Math.PI / 2;
    eraser.position.x = -3.75;
    g.add(eraser);
    return shadow(g);
  };

  // Glass cutter: steel handle with a tiny diamond tip
  P.glassCutter = function () {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.2, 24), Lab.mat.plastic(0x23364d, 0.4));
    handle.position.y = 2.6;
    g.add(handle);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.8, 20), Lab.mat.metal(0xc7ccd4, 0.25));
    neck.position.y = 0.1 + 0.4;
    g.add(neck);
    const gem = P.diamondGem(0.16);
    gem.rotation.x = Math.PI;
    gem.position.y = 0.12;
    g.add(gem);
    return shadow(g);
  };

  // Electric cable cut open: insulation + copper strands
  P.cable = function () {
    const g = new THREE.Group();
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 5, 32, 1, true), Lab.mat.plastic(0xb03a2e, 0.5, { side: THREE.DoubleSide }));
    ins.rotation.z = Math.PI / 2;
    g.add(ins);
    const cap = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 32), Lab.mat.plastic(0xb03a2e, 0.5, { side: THREE.DoubleSide }));
    cap.rotation.y = Math.PI / 2;
    cap.position.x = 2.5;
    g.add(cap);
    const cu = P.copperMat();
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI * 2, r = i === 6 ? 0 : 0.26;
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 6.2, 12), cu);
      s.rotation.z = Math.PI / 2;
      s.position.set(0.6, Math.cos(a) * r, Math.sin(a) * r);
      g.add(s);
    }
    return shadow(g);
  };

  // Glass beaker with liquid. Returns {group, liquid}
  P.beaker = function (r = 1.3, h = 2.6, fill = 0.62, liquidColor = 0x8fc7ff) {
    const g = new THREE.Group();
    const glass = Lab.mat.glass();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), glass);
    wall.position.y = h / 2;
    g.add(wall);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(r, 48), glass);
    bottom.rotation.x = -Math.PI / 2;
    bottom.position.y = 0.02;
    g.add(bottom);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 48), Lab.mat.glass({ opacity: 0.35 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = h;
    g.add(rim);
    // graduation marks
    const markMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
    for (let i = 1; i <= 4; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 0.01), markMat);
      m.position.set(0, (i / 5) * h, r + 0.005);
      g.add(m);
    }
    const lh = h * fill;
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.97, lh, 48), new THREE.MeshPhysicalMaterial({ color: liquidColor, roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false }));
    liquid.position.y = lh / 2 + 0.03;
    liquid.renderOrder = 1;
    wall.renderOrder = 2;
    g.add(liquid);
    return { group: g, liquid, liquidTop: lh + 0.03 };
  };

  // Battery pack: four 1.5 V cells in series (6.0 V)
  P.battery = function () {
    const g = new THREE.Group();
    const holder = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 2.4), Lab.mat.plastic(0x15181d, 0.6));
    holder.position.y = 0.25;
    g.add(holder);
    for (let i = 0; i < 4; i++) {
      const z = -0.9 + i * 0.6;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.7, 28), Lab.mat.plastic(i % 2 ? 0x2a2f38 : 0x2a2f38, 0.35));
      body.rotation.z = Math.PI / 2;
      body.position.set(0, 0.62, z);
      g.add(body);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.9, 28), Lab.mat.metal(0xc89b3c, 0.3));
      band.rotation.z = Math.PI / 2;
      band.position.set(i % 2 ? -0.9 : 0.9, 0.62, z);
      g.add(band);
      const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 16), Lab.mat.metal(0xd0d4da, 0.2));
      nub.rotation.z = Math.PI / 2;
      nub.position.set(i % 2 ? -1.4 : 1.4, 0.62, z);
      g.add(nub);
    }
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.35, 16), Lab.mat.metal(0xd94a3a, 0.3));
    tp.position.set(1.55, 0.6, -1.0);
    g.add(tp);
    const tn = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.35, 16), Lab.mat.metal(0x333333, 0.3));
    tn.position.set(1.55, 0.6, 1.0);
    g.add(tn);
    g.userData.pos = new THREE.Vector3(1.55, 0.78, -1.0);
    g.userData.neg = new THREE.Vector3(1.55, 0.78, 1.0);
    return shadow(g);
  };

  // Torch bulb (6 V, 0.5 A) on a holder. Returns {group, filamentMat, glow, light}
  P.bulb = function () {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.35, 32), Lab.mat.plastic(0x15181d, 0.6));
    base.position.y = 0.175;
    g.add(base);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.6, 24), Lab.mat.metal(0xc0c4cb, 0.3));
    socket.position.y = 0.65;
    g.add(socket);
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 24), Lab.mat.metal(0xd0d4da, 0.25));
      t.rotation.x = Math.PI / 2;
      t.position.y = 0.45 + i * 0.16;
      g.add(t);
    }
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 28), Lab.mat.glass({ opacity: 0.22 }));
    globe.position.y = 1.45;
    globe.renderOrder = 3;
    g.add(globe);
    const filamentMat = new THREE.MeshStandardMaterial({ color: 0x553322, emissive: 0xffa040, emissiveIntensity: 0, roughness: 0.6 });
    class Coil extends THREE.Curve {
      getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI * 2 * 8; return o.set(-0.22 + t * 0.44, 1.45 + Math.sin(a) * 0.04, Math.cos(a) * 0.04); }
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new Coil(), 160, 0.012, 6), filamentMat));
    const supMat = Lab.mat.metal(0x999999, 0.4);
    [-0.22, 0.22].forEach((x) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), supMat);
      s.position.set(x, 1.15, 0);
      g.add(s);
    });
    const glow = Lab.glow(0xffb060, 3.2, 0);
    glow.position.y = 1.45;
    g.add(glow);
    const light = new THREE.PointLight(0xffb36b, 0, 8, 2);
    light.position.y = 1.45;
    g.add(light);
    return { group: shadow(g), filamentMat, glow, light };
  };

  // Analogue ammeter 0–0.6 A. Returns {group, setCurrent(I)}
  P.ammeter = function () {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 0.9), Lab.mat.plastic(0x20252d, 0.5));
    box.position.y = 0.95;
    box.rotation.x = -0.25;
    g.add(box);
    const c = document.createElement('canvas');
    c.width = 512; c.height = 400;
    const x = c.getContext('2d');
    x.fillStyle = '#f3efe6'; x.fillRect(0, 0, 512, 400);
    x.strokeStyle = '#222'; x.fillStyle = '#222'; x.lineWidth = 3;
    const cx = 256, cy = 330, R = 230, a0 = -Math.PI * 0.78, a1 = -Math.PI * 0.22;
    x.beginPath(); x.arc(cx, cy, R, a0, a1); x.stroke();
    x.font = 'bold 30px system-ui, sans-serif'; x.textAlign = 'center';
    for (let i = 0; i <= 30; i++) {
      const a = a0 + (a1 - a0) * (i / 30), big = i % 5 === 0;
      x.lineWidth = big ? 4 : 2;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      x.lineTo(cx + Math.cos(a) * (R - (big ? 34 : 18)), cy + Math.sin(a) * (R - (big ? 34 : 18))); x.stroke();
      if (big) x.fillText((i / 50).toFixed(1), cx + Math.cos(a) * (R - 62), cy + Math.sin(a) * (R - 62) + 10);
    }
    x.font = 'bold 56px system-ui, sans-serif'; x.fillText('A', cx, cy - 40);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    face.position.set(0, 0, 0.451);
    box.add(face);
    const pivot = new THREE.Group();
    pivot.position.set(0, -0.82 + (70 / 400) * 1.64, 0.47);
    box.add(pivot);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.95, 0.01), new THREE.MeshBasicMaterial({ color: 0xc0262d }));
    needle.position.y = 0.475;
    pivot.add(needle);
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.64), Lab.mat.glass({ opacity: 0.08 }));
    cover.position.z = 0.49;
    box.add(cover);
    [-0.7, 0.7].forEach((px, i) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 16), Lab.mat.metal(i ? 0x333333 : 0xd94a3a, 0.3));
      t.position.set(px, 2.0, 0.0);
      g.add(t);
    });
    // scale spans 0 → 0.6 A across 0.56π rad
    let shown = 0;
    const set = (I, dt) => {
      const target = Lab.clamp(I / 0.6, 0, 1.03);
      shown += (target - shown) * Math.min(1, dt * 6); // needle damping
      pivot.rotation.z = (0.5 - shown) * Math.PI * 0.56;
    };
    set(0, 1);
    return { group: shadow(g), set };
  };

  // Knife switch. Returns {group, set(closed, dt)}
  P.knifeSwitch = function () {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 0.9), Lab.mat.plastic(0x5a4632, 0.7));
    base.position.y = 0.1;
    g.add(base);
    const brass = Lab.mat.metal(0xc8a24a, 0.3);
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.4), brass);
    hinge.position.set(-0.75, 0.4, 0);
    g.add(hinge);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.4), brass);
    jaw.position.set(0.75, 0.4, 0);
    g.add(jaw);
    const arm = new THREE.Group();
    arm.position.set(-0.75, 0.5, 0);
    g.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.16), brass);
    blade.position.x = 0.8;
    arm.add(blade);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), Lab.mat.plastic(0x111111, 0.4));
    knob.position.set(1.6, 0.05, 0);
    arm.add(knob);
    let a = 1;
    const set = (closed, dt) => {
      const target = closed ? 0 : 1;
      a += (target - a) * Math.min(1, dt * 10);
      arm.rotation.z = a * 0.9;
    };
    g.userData.A = new THREE.Vector3(-0.75, 0.6, 0);
    g.userData.B = new THREE.Vector3(0.75, 0.6, 0);
    return { group: shadow(g), set };
  };

  // Crocodile clip on a small stand
  P.clip = function (color) {
    const g = new THREE.Group();
    const m = Lab.mat.metal(0xc7ccd4, 0.3);
    const jaw1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.25), m);
    jaw1.position.set(0, 0.05, 0);
    jaw1.rotation.z = 0.12;
    const jaw2 = jaw1.clone();
    jaw2.position.y = -0.05;
    jaw2.rotation.z = -0.12;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.6, 16), Lab.mat.plastic(color, 0.5));
    boot.rotation.z = Math.PI / 2;
    boot.position.x = -0.55;
    g.add(jaw1, jaw2, boot);
    return shadow(g);
  };

  // Insulated wire along a smooth curve through points
  P.wire = function (points, color = 0xc73a32, radius = 0.06) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 16), radius, 8, false), Lab.mat.plastic(color, 0.45));
    mesh.castShadow = true;
    mesh.userData.curve = curve;
    return mesh;
  };

  // Hammer (head + handle), origin at end of handle
  P.hammer = function () {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.2, 16), new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.7 }));
    handle.rotation.z = Math.PI / 2;
    handle.position.x = 1.6;
    g.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.55), Lab.mat.metal(0x8f969f, 0.35));
    head.position.x = 3.2;
    g.add(head);
    return shadow(g);
  };
})();
