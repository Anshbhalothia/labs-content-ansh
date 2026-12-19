// /* 9.2 Digestion in humans: food travels through the alimentary canal; each organ and digestive juice does a job. Illustrative values. */
// (function () {
//   'use strict';
//   // The journey is a slider from 0 to 100 %. Stage limits (%): mouth 0-8, food pipe 8-18, stomach 18-42, small intestine 42-78, large intestine 78-100.
//   var B = [0, 8, 18, 42, 78, 100], HRS = [0, 0.02, 0.03, 3, 8, 24];
//   var NAMES = ['Mouth', 'Food pipe', 'Stomach', 'Small intestine', 'Large intestine'];
//   // food: [name, [starch & sugars, protein, fat, fibre] per portion (illustrative), colour]
//   var FOOD = {
//     roti: ['Roti and rice', [72, 9, 3, 8], 0xe8b960],
//     dal: ['Dal and egg', [30, 40, 8, 12], 0xeba126],
//     fried: ['Fried and oily food', [28, 6, 50, 3], 0xe08a24],
//     fruit: ['Fruits and vegetables', [18, 4, 1, 12], 0x76c93c]
//   };
//   function cl(x) { return Math.max(0, Math.min(1, x)); }
//   function stageOf(p) { return p < 8 ? 0 : p < 18 ? 1 : p < 42 ? 2 : p < 78 ? 3 : 4; }
//   function fr(p) { return { m: cl(p / 8), o: cl((p - 8) / 10), s: cl((p - 18) / 24), i: cl((p - 42) / 36), l: cl((p - 78) / 22) }; }
//   function hours(p) { for (var k = 0; k < 5; k++) if (p <= B[k + 1]) return HRS[k] + (HRS[k + 1] - HRS[k]) * (p - B[k]) / (B[k + 1] - B[k]); return HRS[5]; }
//   function hrText(h) { return h < 0.01 ? 'at the start' : h < 1 ? 'about ' + Math.max(1, Math.round(h * 60)) + ' min' : 'about ' + (h < 10 ? h.toFixed(1) : Math.round(h)) + ' h'; }

//   function calc(v) {
//     var f = fr(v.p), w = FOOD[v.food][1], well = v.chew === 'well', ch = well ? 1 : 0.55, eff = well ? 1 : 0.75;
//     // share of starch, protein and fat that is digested so far
//     var d = [0.15 * ch * f.m + (1 - 0.15 * ch) * f.i * eff, 0.3 * f.s + 0.7 * f.i * eff, cl((f.i - 0.15) / 0.85) * eff];
//     var tot = w[0] + w[1] + w[2], dig = 0, ab = 0;
//     for (var k = 0; k < 3; k++) { dig += w[k] * d[k]; ab += w[k] * Math.min(d[k], f.i); }
//     return {
//       st: stageOf(v.p), f: f, hr: hours(v.p),
//       dig: Math.round(dig / tot * 100), abs: Math.round(ab / tot * 100),
//       water: Math.round(10 * f.i + 80 * f.l), fibre: Math.round(w[3] / (tot + w[3]) * 100)
//     };
//   }

//   var P, D = {}, CV = {}, PART = [], TMP = null, FOOD_LIGHT = null;
//   function pts(T, a) { return a.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }); }
//   function curve(T, a) { return new T.CatmullRomCurve3(pts(T, a), false, 'centripetal'); }

//   // Procedural studio reflection texture for smooth specular shading on 3D organs
//   function studioEnv(T) {
//     var cv = document.createElement('canvas');
//     cv.width = 256; cv.height = 128;
//     var ctx = cv.getContext('2d');
//     var g = ctx.createLinearGradient(0, 0, 0, 128);
//     g.addColorStop(0, '#ffffff');
//     g.addColorStop(0.35, '#dce6f2');
//     g.addColorStop(0.65, '#6b7a8f');
//     g.addColorStop(1, '#2b3340');
//     ctx.fillStyle = g;
//     ctx.fillRect(0, 0, 256, 128);
//     ctx.fillStyle = 'rgba(255,255,255,0.85)';
//     ctx.beginPath(); ctx.ellipse(70, 32, 36, 14, 0, 0, Math.PI * 2); ctx.fill();
//     ctx.beginPath(); ctx.ellipse(195, 42, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
//     var tex = new T.CanvasTexture(cv);
//     if (T.EquirectangularReflectionMapping) tex.mapping = T.EquirectangularReflectionMapping;
//     return tex;
//   }

//   // Fine organic tissue micro-bump texture
//   function organBump(T) {
//     var cv = document.createElement('canvas');
//     cv.width = cv.height = 128;
//     var ctx = cv.getContext('2d');
//     ctx.fillStyle = '#808080';
//     ctx.fillRect(0, 0, 128, 128);
//     for (var i = 0; i < 500; i++) {
//       var x = Math.random() * 128, y = Math.random() * 128, r = 0.8 + Math.random() * 3.5;
//       var v = 112 + Math.floor(Math.random() * 36);
//       ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.3)';
//       ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
//     }
//     var tex = new T.CanvasTexture(cv);
//     tex.wrapS = tex.wrapT = T.RepeatWrapping;
//     tex.repeat.set(4, 4);
//     return tex;
//   }

//   // Variable-radius sculpted tube builder
//   function varTubeGeo(T, c, tSeg, rSeg, radiusFn, offsetFn) {
//     var frames = c.computeFrenetFrames(tSeg, false);
//     var pos = [], uvs = [], idx = [];
//     for (var i = 0; i <= tSeg; i++) {
//       var u = i / tSeg;
//       var pt = c.getPointAt(u);
//       var N = frames.normals[i], B = frames.binormals[i];
//       var off = offsetFn ? offsetFn(u) : null;
//       var cx = pt.x + (off ? off[0] : 0);
//       var cy = pt.y + (off ? off[1] : 0);
//       var cz = pt.z + (off ? off[2] : 0);
//       for (var j = 0; j <= rSeg; j++) {
//         var v = j / rSeg, th = v * Math.PI * 2;
//         var r = radiusFn(u, th);
//         var sin = Math.sin(th), cos = -Math.cos(th);
//         pos.push(
//           cx + r * (cos * N.x + sin * B.x),
//           cy + r * (cos * N.y + sin * B.y),
//           cz + r * (cos * N.z + sin * B.z)
//         );
//         uvs.push(u * 10, v);
//       }
//     }
//     for (var i = 0; i < tSeg; i++) {
//       for (var j = 0; j < rSeg; j++) {
//         var a = i * (rSeg + 1) + j;
//         var b = (i + 1) * (rSeg + 1) + j;
//         var cIdx = (i + 1) * (rSeg + 1) + (j + 1);
//         var d = i * (rSeg + 1) + (j + 1);
//         idx.push(a, b, d, b, cIdx, d);
//       }
//     }
//     var g = new T.BufferGeometry();
//     g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
//     g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
//     g.setIndex(idx);
//     g.computeVertexNormals();
//     return g;
//   }

//   // Anatomical wedge-shaped liver geometry (right lobe, tapered left lobe, falciform notch)
//   function liverGeo(T) {
//     var g = new T.SphereGeometry(1, 40, 28);
//     var p = g.attributes.position;
//     for (var i = 0; i < p.count; i++) {
//       var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
//       // x < 0 is anatomical right lobe (thick); x > 0 tapers into thin left lobe
//       var lobeTaper = x > 0 ? Math.max(0.16, 1 - Math.pow(x, 0.85) * 0.82) : 1 + Math.abs(x) * 0.14;
//       // Subtle falciform ligament crease around x = 0.15
//       var notch = 1 - 0.08 * Math.exp(-Math.pow((x - 0.15) * 6, 2));
//       var ny = y * lobeTaper * notch;
//       var nz = z * (0.68 + 0.32 * lobeTaper);
//       // Flatten visceral underside & sharpen anterior lower margin
//       if (ny < 0) ny *= 0.55 - 0.15 * x;
//       if (z > 0 && ny < 0) ny *= 0.7;
//       p.setXYZ(i, x * 0.105, ny * 0.056, nz * 0.054);
//     }
//     g.computeVertexNormals();
//     return g;
//   }

//   // Organic C-duodenum + meandering mesenteric small intestine loops
//   function smallPts() {
//     return [
//       // Pylorus exit into C-shaped duodenum wrapping around pancreas head
//       [0.032, 1.085, 0.020], [0.006, 1.088, 0.008], [-0.022, 1.064, -0.002],
//       [-0.016, 1.032, -0.006], [0.018, 1.024, 0.002],
//       // Natural winding jejunum & ileum loops inside the colon frame
//       [0.068, 1.005, 0.010], [0.082, 0.972, -0.006], [0.032, 0.962, 0.012],
//       [-0.035, 0.975, -0.008], [-0.082, 0.955, 0.008], [-0.072, 0.922, -0.010],
//       [-0.010, 0.932, 0.014], [0.058, 0.938, -0.006], [0.084, 0.905, 0.010],
//       [0.030, 0.892, -0.012], [-0.038, 0.902, 0.012], [-0.084, 0.882, -0.006],
//       [-0.065, 0.850, 0.010], [0.005, 0.862, -0.010], [0.065, 0.865, 0.008],
//       [0.052, 0.836, -0.006], [-0.015, 0.832, 0.010], [-0.075, 0.835, 0.006],
//       [-0.114, 0.848, 0.018]
//     ];
//   }

//   function pathPoint(p) {
//     p = Math.max(0, Math.min(100, p));
//     return p <= 8 ? CV.m.getPointAt(p / 8) : p <= 18 ? CV.o.getPointAt((p - 8) / 10) : p <= 42 ? CV.s.getPointAt((p - 18) / 24) : p <= 78 ? CV.i.getPointAt((p - 42) / 36) : CV.l.getPointAt((p - 78) / 22);
//   }

//   LabKit({
//     eyebrow: 'Class 7 · Biology · Ch 9: Life Processes in Animals',
//     title: 'Digestion in humans',
//     intro: 'Food must be broken into tiny, soluble pieces before the blood can carry it to every cell. Follow a mouthful from the <b>mouth</b> through the <b>food pipe</b>, <b>stomach</b>, <b>small intestine</b> and <b>large intestine</b>, and see what each organ and digestive juice does. The model is illustrative.',
//     tab2: 'Compare foods', ctlTitle: 'Follow the food',
//     hint: 'Move the slider to push the food along. Tap a label to learn what the organ does. Drag to rotate.',
//     controls: [
//       { id: 'food', label: 'Food eaten', options: Object.keys(FOOD).map(function (k) { return [k, FOOD[k][0]]; }), value: 'roti' },
//       { id: 'chew', label: 'How the food is eaten', options: [['well', 'Chewed well'], ['hurry', 'Swallowed in a hurry']], value: 'well' },
//       { id: 'p', label: 'Journey of the food', min: 0, max: 100, step: 1, value: 30, fmt: function (x) { return NAMES[stageOf(x)] + ' · ' + x + '%'; } }
//     ],
//     calc: calc,
//     readings: [
//       ['Food is in the', function (v, c) { return NAMES[c.st]; }],
//       ['Time after eating', function (v, c) { return hrText(c.hr); }],
//       ['Digested so far', function (v, c) { return c.dig + '%'; }],
//       ['Absorbed into blood', function (v, c) { return c.abs + '%'; }],
//       ['Water taken back', function (v, c) { return c.water + '%'; }],
//       ['Fibre (cannot be digested)', function (v, c) { return c.fibre + '%'; }]
//     ],
//     state: function (v, c) {
//       return ['Teeth cut and grind the food; saliva starts digesting starch.',
//         'Muscles of the food pipe squeeze the food down towards the stomach.',
//         'Acid and enzymes churn the food into a thick liquid and start digesting protein.',
//         'Bile and juices finish digestion; villi absorb the nutrients into the blood.',
//         v.p >= 95 ? 'Waste leaves the body through the anus (egestion).' : 'Water is absorbed; the undigested food becomes faeces.'][c.st];
//     },
//     equation: function (v, c) {
//       return ['Starch → <b>sugar</b> (saliva enzyme)',
//         'Food moves by <b>peristalsis</b>',
//         'Proteins → <b>smaller pieces</b> (acid + pepsin)',
//         'Starch → <b>glucose</b> · Proteins → <b>amino acids</b> · Fats → <b>fatty acids + glycerol</b>',
//         'Undigested food − water → <b>faeces</b>'][c.st];
//     },
//     insight: function (v, c) {
//       if (v.chew === 'hurry' && c.st <= 2) return 'Swallowing in a hurry sends <strong>big lumps</strong> to the stomach. Chew well so that saliva mixes with the food and later digestion is easier.';
//       return {
//         roti: 'Roti and rice are rich in <strong>starch</strong>. Digestion starts in the mouth (chew a bit of roti and it begins to taste sweet) and finishes in the small intestine, where starch becomes <strong>glucose</strong>.',
//         dal: 'Dal and eggs give <strong>protein</strong>. Digestion starts in the stomach and ends in the small intestine, where protein becomes <strong>amino acids</strong>.',
//         fried: '<strong>Fats</strong> are digested in the small intestine, with help from <strong>bile</strong> made by the liver. Too much oily food is hard to digest.',
//         fruit: 'The <strong>fibre</strong> in fruits and vegetables cannot be digested. It passes to the large intestine and adds bulk, which helps the body push waste out.'
//       }[v.food];
//     },
//     presets: {
//       roti: ['Roti, chewed well', { food: 'roti', chew: 'well', p: 60 }],
//       hurry: ['Roti, swallowed in a hurry', { food: 'roti', chew: 'hurry', p: 60 }],
//       fried: ['Fried food, chewed well', { food: 'fried', chew: 'well', p: 60 }],
//       fruit: ['Fruit and vegetables, nearly done', { food: 'fruit', chew: 'well', p: 95 }]
//     },
//     task: 'Choose a food and record at 20%, 45%, 60% and 90% of the journey. Then repeat with “Swallowed in a hurry” and compare.',
//     columns: [
//       ['Food', function (v) { return FOOD[v.food][0]; }], ['Eaten', function (v) { return v.chew === 'well' ? 'Chewed well' : 'In a hurry'; }],
//       ['Organ', function (v, c) { return NAMES[c.st]; }], ['Digested', function (v, c) { return c.dig + '%'; }], ['Absorbed', function (v, c) { return c.abs + '%'; }]
//     ],
//     chart: ['Nutrients absorbed into the blood (%)', function (v, c) { return c.abs; }, 100],
//     prompt: 'Which organ <strong>starts</strong> digesting starch, and which one starts digesting protein? Where is most food absorbed, and which part of the food reaches the large intestine unchanged? Write the <strong>order of organs</strong> that food passes through.',
//     aria: '3D see-through body showing the food pipe, stomach, liver, pancreas, small intestine and large intestine',
//     scene: function (T, root) {
//       var env = studioEnv(T);
//       var bump = organBump(T);

//       // Studio three-point lighting for realistic depth & clean highlights
//       var hemi = new T.HemisphereLight(0xf4f7fb, 0x3b4252, 0.65);
//       var key = new T.DirectionalLight(0xfff8f0, 0.9);
//       key.position.set(1.4, 2.2, 2.0);
//       var rim = new T.DirectionalLight(0xcfe0ff, 0.6);
//       rim.position.set(-1.6, 1.5, -1.8);
//       root.add(hemi, key, rim);

//       P = Person3D(T, { shirt: 0x9fb8d8, pants: 0x9fb8d8 });
//       P.position.set(0, -1.56, 0);
//       P.scale.setScalar(1.5);
//       root.add(P);

//       // Ultra-clean medical-glass silhouette (renderOrder 4 so internal organs never clip)
//       P.traverse(function (o) {
//         if (o.isMesh) {
//           o.material = new T.MeshStandardMaterial({
//             color: 0x8da6c7,
//             roughness: 0.25,
//             metalness: 0.05,
//             envMap: env,
//             transparent: true,
//             opacity: 0.075,
//             depthWrite: false,
//             side: T.FrontSide
//           });
//           o.renderOrder = 4;
//         }
//       });

//       function organMat(col, op, rough) {
//         return new T.MeshStandardMaterial({
//           color: col,
//           roughness: rough || 0.34,
//           metalness: 0.04,
//           envMap: env,
//           bumpMap: bump,
//           bumpScale: 0.0018,
//           transparent: op < 1,
//           opacity: op,
//           depthWrite: op >= 1,
//           side: T.FrontSide
//         });
//       }

//       function organ(key, geo, col, op, order) {
//         var m = new T.Mesh(geo, organMat(col, op));
//         m.renderOrder = order || (op < 1 ? 3 : 2);
//         P.add(m);
//         D[key] = m;
//         return m;
//       }

//       function anchor(x, y, z) { var o = new T.Object3D(); o.position.set(x, y, z); P.add(o); return o; }

//       // 1. Mouth & Oesophagus (smooth muscular tube)
//       CV.m = curve(T, [[0, 1.545, 0.125], [0, 1.52, 0.075], [0, 1.47, 0.01], [0, 1.43, 0]]);
//       CV.o = curve(T, [[0, 1.43, 0], [0, 1.36, -0.006], [0.008, 1.29, 0.002], [0.026, 1.24, 0.016], [0.046, 1.215, 0.026]]);
//       organ('oes', varTubeGeo(T, CV.o, 56, 16, function (u, th) {
//         return 0.0115 * (1 + 0.04 * Math.sin(th * 8) + 0.12 * Math.pow(u, 4));
//       }), 0xc9646c, 0.36, 3);

//       // 2. Sculpted J-Shaped Stomach (clear glass-like wall so food is 100% visible inside)
//       CV.s = curve(T, [[0.046, 1.215, 0.026], [0.076, 1.185, 0.032], [0.088, 1.135, 0.032], [0.064, 1.094, 0.026], [0.032, 1.085, 0.020]]);
//       var stGeo = varTubeGeo(T, CV.s, 56, 24, function (u, th) {
//         // Fundus dome near top + broad body tapering cleanly into pylorus
//         var body = Math.sin(Math.pow(u, 0.72) * Math.PI);
//         var fundus = Math.exp(-Math.pow((u - 0.24) * 5.5, 2)) * 0.014;
//         var rugae = 1 + 0.035 * Math.sin(th * 7 + u * 6);
//         return (0.011 + 0.036 * body + fundus) * rugae;
//       }, function (u) {
//         // Push greater curvature outward (+x) and fundus upward (+y) for true J-profile
//         var dome = Math.exp(-Math.pow((u - 0.22) * 5, 2));
//         var belly = Math.sin(u * Math.PI);
//         return [0.016 * belly + 0.008 * dome, 0.014 * dome, 0.003 * belly];
//       });
//       organ('stom', stGeo, 0xd8786e, 0.34, 3);

//       // 3. Small Intestine (duodenum + organic meandering loops)
//       CV.i = curve(T, smallPts());
//       organ('sint', varTubeGeo(T, CV.i, 420, 14, function (u) {
//         return 0.0115 * (1 + 0.06 * Math.sin(u * 280));
//       }), 0xe3947b, 0.38, 3);

//       // 4. Large Intestine (cecum + appendix, ascending, transverse, descending, sigmoid, rectum)
//       CV.l = curve(T, [
//         [-0.118, 0.822, 0.018], [-0.114, 0.848, 0.018], [-0.122, 0.915, 0.018],
//         [-0.116, 0.985, 0.018], [-0.060, 0.982, 0.022], [0.000, 0.976, 0.024],
//         [0.060, 0.985, 0.020], [0.112, 0.998, 0.016], [0.122, 0.940, 0.014],
//         [0.120, 0.875, 0.014], [0.095, 0.828, 0.012], [0.045, 0.812, 0.006],
//         [0.008, 0.795, 0.000], [0.000, 0.758, -0.004]
//       ]);
//       organ('lint', varTubeGeo(T, CV.l, 240, 16, function (u, th) {
//         // Realistic haustra pouches + taeniae coli longitudinal bands
//         var haustra = 1 + 0.16 * Math.sin(u * 145);
//         var taenia = 1 - 0.05 * Math.cos(th * 3);
//         var shape = u < 0.06 ? 1.18 : (u > 0.88 ? 1 - (u - 0.88) * 3.2 : 1);
//         return 0.020 * haustra * taenia * shape;
//       }), 0xb86250, 0.40, 3);

//       // Vermiform appendix tucked below cecum
//       var appCurve = curve(T, [[-0.116, 0.818, 0.016], [-0.104, 0.798, 0.012], [-0.088, 0.792, 0.006]]);
//       organ('app', varTubeGeo(T, appCurve, 16, 10, function (u) { return 0.0042 * (1 - 0.35 * u); }), 0xb86250, 0.55, 3);

//       // 5. Sculpted Anatomical Liver + Gallbladder (solid back organs, renderOrder 2)
//       var lv = organ('liver', liverGeo(T), 0x7d2e25, 1, 2);
//       lv.position.set(-0.052, 1.178, 0.014);
//       lv.rotation.set(0.06, 0.14, 0.15);

//       var gbGeo = new T.SphereGeometry(0.014, 18, 14);
//       gbGeo.scale(0.82, 1.4, 0.82);
//       var gb = organ('gall', gbGeo, 0x3e7d47, 1, 2);
//       gb.position.set(-0.045, 1.124, 0.024);
//       gb.rotation.z = -0.35;

//       // 6. Tapered Lobulated Pancreas nestled in duodenal C-loop
//       var panCurve = curve(T, [[-0.014, 1.056, 0.000], [0.026, 1.068, -0.008], [0.082, 1.088, -0.015]]);
//       organ('pan', varTubeGeo(T, panCurve, 32, 14, function (u, th) {
//         var taper = Math.sin(Math.pow(u, 0.7) * Math.PI);
//         var lobules = 1 + 0.13 * Math.sin(u * 46) * Math.cos(th * 3);
//         return (0.004 + 0.014 * taper) * lobules;
//       }), 0xdcb36e, 1, 2);

//       D.aMouth = P.parts.mouth;
//       D.aOes = anchor(0.008, 1.3, 0);
//       D.aStom = anchor(0.092, 1.145, 0.032);
//       D.aPan = anchor(0.048, 1.072, -0.01);
//       D.aSmall = anchor(-0.02, 0.91, 0.01);
//       D.aLarge = anchor(0.122, 0.91, 0.015);

//       // 7. High-contrast visible food bolus morsels (renderOrder 1, always crisp inside tract)
//       var bolusGeo = new T.IcosahedronGeometry(1, 2);
//       TMP = { a: new T.Color(), b: new T.Color(0xc99c52), c: new T.Color(0x5c3a1e) };
//       for (var i = 0; i < 18; i++) {
//         var s = new T.Mesh(bolusGeo, new T.MeshStandardMaterial({
//           color: 0xe8b960,
//           roughness: 0.45,
//           metalness: 0.05,
//           envMap: env
//         }));
//         s.renderOrder = 1;
//         P.add(s);
//         PART.push(s);
//       }

//       // Soft warm internal light traveling with the food to illuminate the organ lumen
//       FOOD_LIGHT = new T.PointLight(0xffdf9e, 0.55, 0.35);
//       P.add(FOOD_LIGHT);
//     },

//     frame: function (t, v, c) {
//       var L = [], st = c.st, hurry = v.chew !== 'well';
//       P.pose({ smile: 0.4 });

//       // Continuous live peristaltic flow around slider position + full journey travel
//       var fibre = c.fibre / 100, base = FOOD[v.food][2], R = [0.0125, 0.0082, 0.0145, 0.0082, 0.014];
//       var flow = (t * 0.45) % 1;
//       var headPt = pathPoint(v.p);
//       if (FOOD_LIGHT) FOOD_LIGHT.position.copy(headPt);

//       PART.forEach(function (m, i) {
//         // Spread particles along a lively moving stream centered at v.p
//         var streamSlot = ((i + flow) / PART.length) * 7.5;
//         var Pi = Math.max(0, Math.min(100, v.p + 2.5 - streamSlot));
//         var k = stageOf(Pi), f = fr(Pi), q = pathPoint(Pi);
//         var spread = k === 2 ? 0.014 : k === 0 ? 0.004 : 0.0022;
//         m.position.set(
//           q.x + Math.sin(i * 11.3 + t * 1.4) * spread,
//           q.y + Math.cos(i * 7.9 + t * 1.6) * spread,
//           q.z + Math.sin(i * 5.1 + t * 1.2) * spread * 0.7
//         );
//         m.rotation.set(i * 0.8 + t * 0.9, i * 0.5 + t * 0.7, i * 0.3);
//         var size = R[k] * (hurry && k <= 2 ? 1.4 : 1) * (1 - 0.62 * (1 - fibre) * f.i) * (1 - 0.22 * f.l);
//         m.scale.setScalar(Math.max(0.0038, size));
//         TMP.a.setHex(base).lerp(TMP.b, f.s).lerp(TMP.c, f.l);
//         m.material.color.copy(TMP.a);
//       });

//       L.push({ text: 'Mouth and saliva', obj: D.aMouth, side: 'L', info: 'Teeth cut and grind the food while the tongue mixes it with <b>saliva</b>. Saliva softens the food and has an enzyme that begins breaking <b>starch into sugar</b>.' });
//       L.push({ text: 'Liver', obj: D.liver, side: 'L', info: 'The <b>liver</b> makes <b>bile</b>, which is stored in the gall bladder and released into the small intestine. Bile breaks large drops of fat into tiny droplets so that they can be digested.' });
//       L.push({ text: 'Small intestine', obj: D.aSmall, side: 'L', info: 'Digestion is completed here by bile, pancreatic juice and intestinal juice: starch → <b>glucose</b>, proteins → <b>amino acids</b>, fats → <b>fatty acids and glycerol</b>. Finger-like <b>villi</b> in its wall absorb these into the blood. It is about 6 to 7 m long.' });
//       L.push({ text: 'Food pipe', obj: D.aOes, side: 'R', info: 'The <b>food pipe</b> (oesophagus) carries swallowed food to the stomach. Its walls squeeze and relax in waves, called <b>peristalsis</b>, which push the food along.' });
//       L.push({ text: 'Stomach', obj: D.aStom, side: 'R', info: 'The stomach churns the food with <b>gastric juice</b> containing acid and enzymes such as <b>pepsin</b>, which begin digesting <b>proteins</b>. A layer of <b>mucus</b> protects the stomach wall from the acid.' });
//       L.push({ text: 'Pancreas', obj: D.aPan, side: 'R', info: 'The <b>pancreas</b> sends <b>pancreatic juice</b> into the small intestine. Its enzymes help to digest starch, proteins and fats.' });
//       L.push({ text: 'Large intestine', obj: D.aLarge, side: 'R', info: 'The large intestine absorbs <b>water</b> and salts from the undigested food. What remains, mostly <b>fibre</b>, is stored as faeces and passes out through the <b>anus</b> (egestion).' });
//       return { title: NAMES[st] + ' · ' + hrText(c.hr), size: 1.95, labels: L };
//     }
//   });
// })();

/* 9.2 Digestion in humans: food travels through the alimentary canal; each organ and digestive juice does a job. Illustrative values. */
(function () {
  'use strict';
  // The journey is a slider from 0 to 100 %. Stage limits (%): mouth 0-8, food pipe 8-18, stomach 18-42, small intestine 42-78, large intestine 78-100.
  var B = [0, 8, 18, 42, 78, 100], HRS = [0, 0.02, 0.03, 3, 8, 24];
  var NAMES = ['Mouth', 'Food pipe', 'Stomach', 'Small intestine', 'Large intestine'];
  // food: [name, [starch & sugars, protein, fat, fibre] per portion (illustrative), colour]
  var FOOD = {
    roti: ['Roti and rice', [72, 9, 3, 8], 0xe6b55c],
    dal: ['Dal and egg', [30, 40, 8, 12], 0xe89c25],
    fried: ['Fried and oily food', [28, 6, 50, 3], 0xd98222],
    fruit: ['Fruits and vegetables', [18, 4, 1, 12], 0x6ec435]
  };
  function cl(x) { return Math.max(0, Math.min(1, x)); }
  function stageOf(p) { return p < 8 ? 0 : p < 18 ? 1 : p < 42 ? 2 : p < 78 ? 3 : 4; }
  function fr(p) { return { m: cl(p / 8), o: cl((p - 8) / 10), s: cl((p - 18) / 24), i: cl((p - 42) / 36), l: cl((p - 78) / 22) }; }
  function hours(p) { for (var k = 0; k < 5; k++) if (p <= B[k + 1]) return HRS[k] + (HRS[k + 1] - HRS[k]) * (p - B[k]) / (B[k + 1] - B[k]); return HRS[5]; }
  function hrText(h) { return h < 0.01 ? 'at the start' : h < 1 ? 'about ' + Math.max(1, Math.round(h * 60)) + ' min' : 'about ' + (h < 10 ? h.toFixed(1) : Math.round(h)) + ' h'; }

  function calc(v) {
    var f = fr(v.p), w = FOOD[v.food][1], well = v.chew === 'well', ch = well ? 1 : 0.55, eff = well ? 1 : 0.75;
    var d = [0.15 * ch * f.m + (1 - 0.15 * ch) * f.i * eff, 0.3 * f.s + 0.7 * f.i * eff, cl((f.i - 0.15) / 0.85) * eff];
    var tot = w[0] + w[1] + w[2], dig = 0, ab = 0;
    for (var k = 0; k < 3; k++) { dig += w[k] * d[k]; ab += w[k] * Math.min(d[k], f.i); }
    return {
      st: stageOf(v.p), f: f, hr: hours(v.p),
      dig: Math.round(dig / tot * 100), abs: Math.round(ab / tot * 100),
      water: Math.round(10 * f.i + 80 * f.l), fibre: Math.round(w[3] / (tot + w[3]) * 100)
    };
  }

  // Exact inner-organ waypoints aligned to digestive_system.glb (uniform height 0.79m at y = 1.155)
  var WAYPOINTS = {
    m: [[0, 1.545, 0.125], [0, 1.535, 0.072], [0, 1.522, 0.025], [0, 1.495, -0.005]],
    o: [[0, 1.495, -0.005], [0, 1.42, -0.012], [0.004, 1.35, -0.010], [0.010, 1.29, -0.004], [0.018, 1.245, 0.006]],
    s: [[0.018, 1.245, 0.006], [0.048, 1.225, 0.016], [0.068, 1.185, 0.022], [0.052, 1.142, 0.018], [0.018, 1.125, 0.010]],
    i: [
      // Duodenum C-loop
      [0.018, 1.125, 0.010], [-0.006, 1.120, 0.002], [-0.018, 1.095, -0.002], [-0.008, 1.072, 0.004],
      // Compact small intestine coils inside the colon frame (X within ±0.058)
      [0.028, 1.062, 0.016], [0.054, 1.042, 0.010], [0.018, 1.032, 0.022], [-0.028, 1.040, 0.012],
      [-0.055, 1.022, 0.020], [-0.045, 0.998, 0.010], [0.005, 1.005, 0.024], [0.050, 1.005, 0.014],
      [0.056, 0.978, 0.022], [0.012, 0.970, 0.010], [-0.036, 0.975, 0.022], [-0.056, 0.952, 0.012],
      [-0.035, 0.928, 0.020], [0.015, 0.935, 0.010], [0.052, 0.932, 0.018], [0.035, 0.905, 0.012],
      [-0.015, 0.902, 0.018], [-0.054, 0.908, 0.014], [-0.078, 0.895, 0.016]
    ],
    l: [
      // Cecum -> Ascending -> Transverse -> Descending -> Sigmoid -> Rectum (X within ±0.086)
      [-0.078, 0.895, 0.016], [-0.084, 0.945, 0.016], [-0.085, 1.005, 0.016],
      [-0.078, 1.055, 0.018], [-0.035, 1.052, 0.026], [0.005, 1.048, 0.028],
      [0.045, 1.055, 0.024], [0.080, 1.068, 0.016], [0.086, 1.015, 0.012],
      [0.085, 0.955, 0.010], [0.080, 0.895, 0.008], [0.058, 0.855, 0.002],
      [0.022, 0.838, -0.008], [0.002, 0.815, -0.018], [0.000, 0.778, -0.024]
    ]
  };

  var P, D = {}, CV = {}, PART = [], TMP = null, FOOD_LIGHT = null;
  function pts(T, a) { return a.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }); }
  function curve(T, a) { return new T.CatmullRomCurve3(pts(T, a), false, 'centripetal'); }
  function rebuildCurves(T) {
    ['m', 'o', 's', 'i', 'l'].forEach(function (k) { CV[k] = curve(T, WAYPOINTS[k]); });
  }

  function studioEnv(T) {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 128;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#dce6f2');
    g.addColorStop(0.65, '#6b7a8f');
    g.addColorStop(1, '#2b3340');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(70, 32, 36, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(195, 42, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
    var tex = new T.CanvasTexture(cv);
    if (T.EquirectangularReflectionMapping) tex.mapping = T.EquirectangularReflectionMapping;
    return tex;
  }

  function pathPoint(p) {
    p = Math.max(0, Math.min(100, p));
    return p <= 8 ? CV.m.getPointAt(p / 8) : p <= 18 ? CV.o.getPointAt((p - 8) / 10) : p <= 42 ? CV.s.getPointAt((p - 18) / 24) : p <= 78 ? CV.i.getPointAt((p - 42) / 36) : CV.l.getPointAt((p - 78) / 22);
  }

  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 9: Life Processes in Animals',
    title: 'Digestion in humans',
    intro: 'Food must be broken into tiny, soluble pieces before the blood can carry it to every cell. Follow a mouthful from the <b>mouth</b> through the <b>food pipe</b>, <b>stomach</b>, <b>small intestine</b> and <b>large intestine</b>, and see what each organ and digestive juice does. The model is illustrative.',
    tab2: 'Compare foods', ctlTitle: 'Follow the food',
    hint: 'Move the slider to push the food along. Tap a label to learn what the organ does. Drag to rotate.',
    controls: [
      { id: 'food', label: 'Food eaten', options: Object.keys(FOOD).map(function (k) { return [k, FOOD[k][0]]; }), value: 'roti' },
      { id: 'chew', label: 'How the food is eaten', options: [['well', 'Chewed well'], ['hurry', 'Swallowed in a hurry']], value: 'well' },
      { id: 'p', label: 'Journey of the food', min: 0, max: 100, step: 1, value: 30, fmt: function (x) { return NAMES[stageOf(x)] + ' · ' + x + '%'; } }
    ],
    calc: calc,
    readings: [
      ['Food is in the', function (v, c) { return NAMES[c.st]; }],
      ['Time after eating', function (v, c) { return hrText(c.hr); }],
      ['Digested so far', function (v, c) { return c.dig + '%'; }],
      ['Absorbed into blood', function (v, c) { return c.abs + '%'; }],
      ['Water taken back', function (v, c) { return c.water + '%'; }],
      ['Fibre (cannot be digested)', function (v, c) { return c.fibre + '%'; }]
    ],
    state: function (v, c) {
      return ['Teeth cut and grind the food; saliva starts digesting starch.',
        'Muscles of the food pipe squeeze the food down towards the stomach.',
        'Acid and enzymes churn the food into a thick liquid and start digesting protein.',
        'Bile and juices finish digestion; villi absorb the nutrients into the blood.',
        v.p >= 95 ? 'Waste leaves the body through the anus (egestion).' : 'Water is absorbed; the undigested food becomes faeces.'][c.st];
    },
    equation: function (v, c) {
      return ['Starch → <b>sugar</b> (saliva enzyme)',
        'Food moves by <b>peristalsis</b>',
        'Proteins → <b>smaller pieces</b> (acid + pepsin)',
        'Starch → <b>glucose</b> · Proteins → <b>amino acids</b> · Fats → <b>fatty acids + glycerol</b>',
        'Undigested food − water → <b>faeces</b>'][c.st];
    },
    insight: function (v, c) {
      if (v.chew === 'hurry' && c.st <= 2) return 'Swallowing in a hurry sends <strong>big lumps</strong> to the stomach. Chew well so that saliva mixes with the food and later digestion is easier.';
      return {
        roti: 'Roti and rice are rich in <strong>starch</strong>. Digestion starts in the mouth (chew a bit of roti and it begins to taste sweet) and finishes in the small intestine, where starch becomes <strong>glucose</strong>.',
        dal: 'Dal and eggs give <strong>protein</strong>. Digestion starts in the stomach and ends in the small intestine, where protein becomes <strong>amino acids</strong>.',
        fried: '<strong>Fats</strong> are digested in the small intestine, with help from <strong>bile</strong> made by the liver. Too much oily food is hard to digest.',
        fruit: 'The <strong>fibre</strong> in fruits and vegetables cannot be digested. It passes to the large intestine and adds bulk, which helps the body push waste out.'
      }[v.food];
    },
    presets: {
      roti: ['Roti, chewed well', { food: 'roti', chew: 'well', p: 60 }],
      hurry: ['Roti, swallowed in a hurry', { food: 'roti', chew: 'hurry', p: 60 }],
      fried: ['Fried food, chewed well', { food: 'fried', chew: 'well', p: 60 }],
      fruit: ['Fruit and vegetables, nearly done', { food: 'fruit', chew: 'well', p: 95 }]
    },
    task: 'Choose a food and record at 20%, 45%, 60% and 90% of the journey. Then repeat with “Swallowed in a hurry” and compare.',
    columns: [
      ['Food', function (v) { return FOOD[v.food][0]; }], ['Eaten', function (v) { return v.chew === 'well' ? 'Chewed well' : 'In a hurry'; }],
      ['Organ', function (v, c) { return NAMES[c.st]; }], ['Digested', function (v, c) { return c.dig + '%'; }], ['Absorbed', function (v, c) { return c.abs + '%'; }]
    ],
    chart: ['Nutrients absorbed into the blood (%)', function (v, c) { return c.abs; }, 100],
    prompt: 'Which organ <strong>starts</strong> digesting starch, and which one starts digesting protein? Where is most food absorbed, and which part of the food reaches the large intestine unchanged? Write the <strong>order of organs</strong> that food passes through.',
    aria: '3D see-through body showing the food pipe, stomach, liver, pancreas, small intestine and large intestine',
    scene: function (T, root) {
      var env = studioEnv(T);

      var hemi = new T.HemisphereLight(0xf8fafc, 0x3b4252, 0.8);
      var key = new T.DirectionalLight(0xfffaf0, 1.0);
      key.position.set(1.4, 2.2, 2.2);
      var rim = new T.DirectionalLight(0xdbeafe, 0.7);
      rim.position.set(-1.6, 1.5, -1.8);
      root.add(hemi, key, rim);

      P = Person3D(T, { shirt: 0x9fb8d8, pants: 0x9fb8d8 });
      P.position.set(0, -1.56, 0);
      P.scale.setScalar(1.5);
      root.add(P);

      // Clean frosted-glass body silhouette
      P.traverse(function (o) {
        if (o.isMesh) {
          o.material = new T.MeshStandardMaterial({
            color: 0x8da6c7, roughness: 0.22, metalness: 0.05, envMap: env,
            transparent: true, opacity: 0.08, depthWrite: false, side: T.FrontSide
          });
          o.renderOrder = 4;
        }
      });

      function anchor(x, y, z) { var o = new T.Object3D(); o.position.set(x, y, z); P.add(o); return o; }

      rebuildCurves(T);

      // Refined label anchors aligned directly onto each organ in digestive_system.glb
      D.aMouth = P.parts.mouth;
      D.aOes = anchor(0.004, 1.36, -0.008);
      D.aLiver = anchor(-0.048, 1.205, 0.022);
      D.aStom = anchor(0.052, 1.152, 0.026);
      D.aPan = anchor(0.024, 1.102, 0.008);
      D.aSmall = anchor(-0.010, 0.975, 0.022);
      D.aLarge = anchor(0.084, 0.985, 0.014);

      // Load Sketchfab digestive_system.glb with less transparency (more solid texture)
      function loadSketchfabModel() {
        var Loader = window.GLTFLoader;
        if (!Loader) {
          setTimeout(loadSketchfabModel, 50);
          return;
        }
        new Loader().load('./digestive_system.glb', function (gltf) {
          var model = gltf.scene;
          model.updateMatrixWorld(true);

          var box = new T.Box3().setFromObject(model);
          var size = box.getSize(new T.Vector3());
          var uniformScale = 0.79 / (size.y || 1);
          model.scale.setScalar(uniformScale);

          model.updateMatrixWorld(true);
          box.setFromObject(model);
          var center = box.getCenter(new T.Vector3());
          model.position.sub(center);
          model.position.add(new T.Vector3(0, 1.155, 0.012));

          model.traverse(function (child) {
            if (child.isMesh) {
              child.material = child.material.clone();
              child.material.envMap = env;
              child.material.envMapIntensity = 0.85;
              child.material.roughness = 0.42;
              child.material.transparent = true;
              child.material.opacity = 0.78;
              child.material.depthWrite = false;
              child.material.side = T.FrontSide;
              child.renderOrder = 3;
            }
          });

          P.add(model);
          D.digestiveModel = model;
        }, undefined, function (err) {
          console.error('GLB load failed:', err);
        });
      }
      loadSketchfabModel();

      // Glowing food bolus stream + internal warm light (organs stay steady, only food glows)
      var bolusGeo = new T.IcosahedronGeometry(1, 2);
      TMP = { a: new T.Color(), b: new T.Color(0xd4a455), c: new T.Color(0x6e4726) };
      for (var i = 0; i < 18; i++) {
        var s = new T.Mesh(bolusGeo, new T.MeshStandardMaterial({
          color: 0xf2c468,
          emissive: 0xa86c16,
          emissiveIntensity: 0.75,
          roughness: 0.3,
          metalness: 0.04,
          envMap: env
        }));
        s.renderOrder = 1;
        P.add(s);
        PART.push(s);
      }

      FOOD_LIGHT = new T.PointLight(0xffe08a, 0.95, 0.35);
      P.add(FOOD_LIGHT);
    },

    frame: function (t, v, c) {
      var L = [], st = c.st, hurry = v.chew !== 'well';
      P.pose({ smile: 0.4 });

      var fibre = c.fibre / 100, base = FOOD[v.food][2], R = [0.0115, 0.0075, 0.0135, 0.0072, 0.0125];
      var flow = (t * 0.4) % 1;
      if (FOOD_LIGHT) FOOD_LIGHT.position.copy(pathPoint(v.p));

      PART.forEach(function (m, i) {
        var streamSlot = ((i + flow) / PART.length) * 5.8;
        var Pi = Math.max(0, Math.min(100, v.p + 1.8 - streamSlot));
        var k = stageOf(Pi), f = fr(Pi), q = pathPoint(Pi);
        var spread = k === 2 ? 0.008 : k === 0 ? 0.003 : 0.001;
        var taper = 1 - (i / PART.length) * 0.3;
        m.position.set(
          q.x + Math.sin(i * 11.3 + t * (k === 2 ? 1.6 : 0.7)) * spread,
          q.y + Math.cos(i * 7.9 + t * (k === 2 ? 1.8 : 0.7)) * spread,
          q.z + Math.sin(i * 5.1 + t * 0.8) * spread * 0.7
        );
        m.rotation.set(i * 0.8 + t * 0.6, i * 0.5 + t * 0.4, i * 0.3);
        var size = R[k] * taper * (hurry && k <= 2 ? 1.35 : 1) * (1 - 0.58 * (1 - fibre) * f.i) * (1 - 0.20 * f.l);
        m.scale.setScalar(Math.max(0.0038, size));
        TMP.a.setHex(base).lerp(TMP.b, f.s).lerp(TMP.c, f.l);
        m.material.color.copy(TMP.a);
        m.material.emissive.copy(TMP.a).multiplyScalar(0.75);
      });

      L.push({ text: 'Mouth and saliva', obj: D.aMouth, side: 'L', info: 'Teeth cut and grind the food while the tongue mixes it with <b>saliva</b>. Saliva softens the food and has an enzyme that begins breaking <b>starch into sugar</b>.' });
      L.push({ text: 'Liver', obj: D.aLiver, side: 'L', info: 'The <b>liver</b> makes <b>bile</b>, which is stored in the gall bladder and released into the small intestine. Bile breaks large drops of fat into tiny droplets so that they can be digested.' });
      L.push({ text: 'Small intestine', obj: D.aSmall, side: 'L', info: 'Digestion is completed here by bile, pancreatic juice and intestinal juice: starch → <b>glucose</b>, proteins → <b>amino acids</b>, fats → <b>fatty acids and glycerol</b>. Finger-like <b>villi</b> in its wall absorb these into the blood. It is about 6 to 7 m long.' });
      L.push({ text: 'Food pipe', obj: D.aOes, side: 'R', info: 'The <b>food pipe</b> (oesophagus) carries swallowed food to the stomach. Its walls squeeze and relax in waves, called <b>peristalsis</b>, which push the food along.' });
      L.push({ text: 'Stomach', obj: D.aStom, side: 'R', info: 'The stomach churns the food with <b>gastric juice</b> containing acid and enzymes such as <b>pepsin</b>, which begin digesting <b>proteins</b>. A layer of <b>mucus</b> protects the stomach wall from the acid.' });
      L.push({ text: 'Pancreas', obj: D.aPan, side: 'R', info: 'The <b>pancreas</b> sends <b>pancreatic juice</b> into the small intestine. Its enzymes help to digest starch, proteins and fats.' });
      L.push({ text: 'Large intestine', obj: D.aLarge, side: 'R', info: 'The large intestine absorbs <b>water</b> and salts from the undigested food. What remains, mostly <b>fibre</b>, is stored as faeces and passes out through the <b>anus</b> (egestion).' });
      return { title: NAMES[st] + ' · ' + hrText(c.hr), size: 1.95, labels: L };
    }
  });
})();