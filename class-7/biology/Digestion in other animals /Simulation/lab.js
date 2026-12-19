/* Digestion in ruminants (cow): swallowed fodder enters the rumen, returns as cud to be chewed, then passes through omasum, abomasum and intestines. Illustrative values. */
(function () {
  'use strict';
  var B = [0, 8, 20, 42, 53, 60, 69, 78, 88, 100], HRS = [0, 0.02, 0.1, 0.5, 0.55, 0.6, 0.8, 1, 4, 24];
  var NAMES = ['Mouth', 'Food pipe (first swallow)', 'Rumen fermentation', 'Cud returns to mouth', 'Re-chewing cud', 'Second swallow', 'Omasum', 'Abomasum', 'Intestines'];
  var FODDER = {
    grass: ['Fresh green grass', [26, 12, 3, 34], 0x6ec435],
    hay: ['Dried hay & straw', [22, 9, 2, 44], 0xd9b15c],
    grain: ['Silage & grain mix', [44, 15, 5, 22], 0xe69c24]
  };
  function cl(x) { return Math.max(0, Math.min(1, x)); }
  function stageOf(p) { for (var k = 0; k < B.length - 1; k++) if (p < B[k + 1]) return k; return B.length - 2; }
  function fr(p) { return { m: cl(p / 8), o: cl((p - 69) / 9), r: cl((p - 20) / 22), a: cl((p - 78) / 10), i: cl((p - 88) / 12) }; }
  function hours(p) { for (var k = 0; k < B.length - 1; k++) if (p <= B[k + 1]) return HRS[k] + (HRS[k + 1] - HRS[k]) * (p - B[k]) / (B[k + 1] - B[k]); return HRS[HRS.length - 1]; }
  function hrText(h) { return h < 0.02 ? 'at the start' : h < 1 ? 'about ' + Math.max(1, Math.round(h * 60)) + ' min' : 'about ' + (h < 10 ? h.toFixed(1) : Math.round(h)) + ' h'; }

  function calc(v) {
    var f = fr(v.p), w = FODDER[v.fodder][1], cud = v.cud === 'yes' ? 1 : 0.65;
    var fibreDig = cl(f.r * 0.72 * cud + f.a * 0.15 + f.i * 0.13);
    var carbsDig = cl(f.r * 0.55 * cud + f.a * 0.30 + f.i * 0.15);
    var protDig = cl(f.r * 0.35 + f.a * 0.45 * cud + f.i * 0.20);
    var tot = w[0] + w[1] + w[2] + w[3];
    var dig = w[0] * carbsDig + w[1] * protDig + w[2] * f.i + w[3] * fibreDig;
    var abs = dig * cl((f.a * 0.35 + f.i * 0.95));
    return {
      st: stageOf(v.p), f: f, hr: hours(v.p),
      dig: Math.round(dig / tot * 100),
      abs: Math.round(abs / tot * 100),
      water: Math.round(65 * f.a + 25 * f.i),
      fibreDig: Math.round(fibreDig * 100)
    };
  }

  var D = {}, CV = {}, PART = [], TMP = null, FOOD_LIGHT = null;
  function curve(T, a) { return new T.CatmullRomCurve3(a, false, 'centripetal'); }
  function buildFoodPaths(T) {
    var P = D.parts, B = D.bounds;
    if (!P || !P.mouth || !P.rumen || !P.omasum || !P.abomasum || !P.intestineStart) return;
    function v(x, y, z) { return new T.Vector3(x, y, z); }
    function pos(o) { return o.position.clone(); }
    var mouth = pos(P.mouth), pipe = pos(P.foodPipe), rumen = pos(P.rumen);
    var omasum = pos(P.omasum), abomasum = pos(P.abomasum), intestineStart = pos(P.intestineStart), intestineEnd = pos(P.intestineEnd);
    var rb = B.stomach, ob = B.omasum, ab = B.abomasum, ib = B.intestine;
    var rumenEntry = v(rb.min.x + rb.size.x * 0.18, rb.center.y + rb.size.y * 0.30, rb.center.z + rb.size.z * 0.12);
    var cudReturn = [rumenEntry, pipe, mouth];
    var rumenRoute = [
      rumenEntry,
      v(rumen.x - rb.size.x * 0.16, rumen.y + rb.size.y * 0.18, rumen.z + rb.size.z * 0.12),
      v(rumen.x + rb.size.x * 0.12, rumen.y + rb.size.y * 0.02, rumen.z + rb.size.z * 0.10),
      v(rumen.x + rb.size.x * 0.22, rumen.y - rb.size.y * 0.20, rumen.z - rb.size.z * 0.08),
      rumenEntry
    ];
    var omRoute = [
      omasum,
      v(omasum.x - ob.size.x * 0.18, omasum.y + ob.size.y * 0.14, omasum.z),
      v(omasum.x + ob.size.x * 0.16, omasum.y - ob.size.y * 0.12, omasum.z),
      omasum
    ];
    var aboRoute = [omasum, abomasum,
      v(abomasum.x + ab.size.x * 0.18, abomasum.y - ab.size.y * 0.12, abomasum.z), abomasum];
    var intRoute = [abomasum, intestineStart,
      v(ib.min.x + ib.size.x * 0.20, ib.max.y - ib.size.y * 0.22, ib.center.z),
      v(ib.min.x + ib.size.x * 0.36, ib.min.y + ib.size.y * 0.22, ib.center.z),
      v(ib.min.x + ib.size.x * 0.52, ib.max.y - ib.size.y * 0.20, ib.center.z),
      v(ib.min.x + ib.size.x * 0.68, ib.min.y + ib.size.y * 0.20, ib.center.z),
      v(ib.min.x + ib.size.x * 0.84, ib.max.y - ib.size.y * 0.18, ib.center.z), intestineEnd];
    CV.mouth = curve(T, [mouth, mouth.clone().add(v(0.006, 0.002, 0))]);
    CV.down = curve(T, [mouth, pipe, rumenEntry]);
    CV.rumen = curve(T, rumenRoute);
    CV.cud = curve(T, cudReturn);
    CV.second = curve(T, [mouth, pipe, rumenEntry, pos(P.reticulum), omasum]);
    CV.omasum = curve(T, omRoute);
    CV.abomasum = curve(T, aboRoute);
    CV.intestine = curve(T, intRoute);
  }
  function pathPoint(p) {
    p = Math.max(0, Math.min(100, p));
    if (!CV.down) return new THREE.Vector3();
    if (p < 8) return CV.mouth.getPointAt(p / 8);
    if (p < 20) return CV.down.getPointAt((p - 8) / 12);
    if (p < 42) return CV.rumen.getPointAt((p - 20) / 22);
    if (p < 53) return CV.cud.getPointAt((p - 42) / 11);
    if (p < 60) return CV.mouth.getPointAt(0.5);
    if (p < 69) return CV.second.getPointAt((p - 60) / 9);
    if (p < 78) return CV.omasum.getPointAt((p - 69) / 9);
    if (p < 88) return CV.abomasum.getPointAt((p - 78) / 10);
    return CV.intestine.getPointAt((p - 88) / 12);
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


  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 9: Life Processes in Animals',
    title: 'Digestion in a cow (Ruminant)',
    intro: 'Follow one bolus of fodder through the ruminant pathway: it enters the rumen, returns to the mouth as cud for re-chewing, then passes through the omasum, abomasum and intestines. Organ positions are taken from the supplied GLB.',
    tab2: 'Compare fodder', ctlTitle: 'Follow the fodder',
    hint: 'Drag to rotate and use the slider to follow the food. The cud-return phase moves backwards up the food pipe to the mouth.',
    controls: [
      { id: 'fodder', label: 'Fodder type', options: Object.keys(FODDER).map(function (k) { return [k, FODDER[k][0]]; }), value: 'grass' },
      { id: 'cud', label: 'Cud chewing (rumination)', options: [['yes', 'Chews cud thoroughly'], ['no', 'Minimal cud chewing']], value: 'yes' },
      { id: 'p', label: 'Journey of the fodder', min: 0, max: 100, step: 1, value: 35, fmt: function (x) { return NAMES[stageOf(x)] + ' · ' + x + '%'; } }
    ],
    calc: calc,
    readings: [
      ['Fodder is in', function (v, c) { return NAMES[c.st]; }],
      ['Time in tract', function (v, c) { return hrText(c.hr); }],
      ['Broken down so far', function (v, c) { return c.dig + '%'; }],
      ['Absorbed into blood', function (v, c) { return c.abs + '%'; }],
      ['Water absorbed', function (v, c) { return c.water + '%'; }],
      ['Cellulose digested', function (v, c) { return c.fibreDig + '%'; }]
    ],
    state: function (v, c) {
      return [
        'The cow takes in grass and mixes it with saliva.',
        'The first swallow travels down the oesophagus toward the rumen.',
        'Rumen microbes ferment fibrous plant material.',
        'Partly digested food (cud) travels back up the oesophagus.',
        'The cow chews the cud again to break it down further.',
        'The re-chewed food is swallowed again and moves toward the omasum.',
        'The omasum absorbs water and filters the digesta.',
        'The abomasum is the true stomach; acid and enzymes digest food.',
        'The small intestine absorbs nutrients; the large intestine absorbs water and forms waste.'
      ][c.st];
    },
    equation: function (v, c) {
      return [
        'Fodder + saliva → <b>swallowed bolus</b>',
        'Oesophagus → <b>rumen</b>',
        'Plant fibre + microbes → <b>fermentation</b>',
        'Rumen → oesophagus → <b>mouth (cud)</b>',
        '<b>Re-chewing</b> makes the cud finer',
        'Second swallow → <b>omasum</b>',
        'Omasum → <b>water absorption</b>',
        'Abomasum → <b>acid and enzymes</b>',
        'Intestines → <b>nutrient absorption</b>'
      ][c.st];
    },
    insight: function (v, c) {
      if (v.cud === 'no' && c.st >= 2) return 'Without thorough <strong>cud chewing</strong>, coarse plant fibres are harder for rumen microbes to break down efficiently.';
      return {
        grass: 'Fresh grass has high <strong>cellulose</strong> and moisture. Rumen microbes digest cellulose that humans cannot break down on their own.',
        hay: 'Dried hay is very rich in tough <strong>fibre</strong>, so prolonged cud chewing and microbial fermentation in the rumen are essential.',
        grain: 'Grain and silage supply more <strong>starch and protein</strong>, giving faster energy alongside fibrous roughage.'
      }[v.fodder];
    },
    presets: {
      grass: ['Fresh grass, cud chewed', { fodder: 'grass', cud: 'yes', p: 40 }],
      hay: ['Dried hay, cud chewed', { fodder: 'hay', cud: 'yes', p: 65 }],
      nocud: ['Hay, minimal cud chewing', { fodder: 'hay', cud: 'no', p: 65 }],
      done: ['Intestinal absorption', { fodder: 'grain', cud: 'yes', p: 88 }]
    },
    task: 'Pick a fodder type and record broken-down % and absorbed % at 15%, 38%, 65% and 90%, then compare minimal cud chewing.',
    columns: [
      ['Fodder', function (v) { return FODDER[v.fodder][0]; }],
      ['Cud', function (v) { return v.cud === 'yes' ? 'Chewed' : 'Minimal'; }],
      ['Stage', function (v, c) { return NAMES[c.st]; }],
      ['Broken down', function (v, c) { return c.dig + '%'; }],
      ['Absorbed', function (v, c) { return c.abs + '%'; }]
    ],
    chart: ['Nutrients absorbed (%)', function (v, c) { return c.abs; }, 100],
    prompt: 'What is <strong>cud</strong>, and why do cows bring it back up to chew? Which chamber is called the <strong>true stomach</strong> of a cow, and where is most cellulose broken down?',
    aria: '3D cow digestive system showing rumen, omasum, abomasum and intestines',
    scene: function (T, root) {
      var env = studioEnv(T);
      var hemi = new T.HemisphereLight(0xf8fafc, 0x3b4252, 0.9);
      var key = new T.DirectionalLight(0xfffaf0, 1.1); key.position.set(1.5, 2.4, 2.2);
      var rim = new T.DirectionalLight(0xdbeafe, 0.8); rim.position.set(-1.6, 1.4, -1.8);
      root.add(hemi, key, rim);
      var group = new T.Group(); root.add(group);
      var cow = window.Cow3D(T, {
        size: 0.56, opacity: 0.96, env: env,
        onLoad: function (model, loadedCow) {
          D.parts = loadedCow.parts;
          D.bounds = loadedCow.organBounds;
          D.aMouth = D.parts.mouth; D.aFoodPipe = D.parts.foodPipe;
          D.aRumen = D.parts.rumen; D.aReticulum = D.parts.reticulum;
          D.aOmasum = D.parts.omasum; D.aAbomasum = D.parts.abomasum;
          D.aIntestine = D.parts.intestine;
          buildFoodPaths(T);
        }
      });
      D.cow = cow; group.add(cow);
      var bolusGeo = new T.IcosahedronGeometry(1, 1);
      TMP = { a: new T.Color(), b: new T.Color(0xc99649), c: new T.Color(0x63401f) };
      for (var i = 0; i < 20; i++) {
        var particle = new T.Mesh(bolusGeo, new T.MeshStandardMaterial({
          color: 0x8ce043, emissive: 0x3f7a12, emissiveIntensity: 0.45,
          roughness: 0.42, metalness: 0.02, envMap: env
        }));
        particle.visible = false; particle.renderOrder = 4; group.add(particle); PART.push(particle);
      }
      FOOD_LIGHT = new T.PointLight(0xffe08a, 0.55, 0.18); group.add(FOOD_LIGHT);
    },

    frame: function (t, v, c) {
      var L = [], st = c.st, base = FODDER[v.fodder][2];
      if (D.cow && D.cow.ready && CV.down) {
        var progressWobble = (t * 0.12) % 0.45;
        PART.forEach(function (m, i) {
          var Pi = Math.max(0, Math.min(100, v.p - i * 0.20 + progressWobble));
          var q = pathPoint(Pi), k = stageOf(Pi), f = fr(Pi);
          var spread = k === 2 ? 0.0018 : k === 8 ? 0.0010 : 0.0007;
          var size = (k === 2 ? 0.0065 : k === 8 ? 0.0038 : 0.0048) * (1 - (i / PART.length) * 0.25);
          m.visible = Pi <= v.p + 0.5;
          m.position.set(q.x + Math.sin(i * 4.7 + t) * spread, q.y + Math.cos(i * 3.1 + t * 0.8) * spread, q.z + Math.sin(i * 2.9 + t * 0.7) * spread);
          m.rotation.set(t + i, t * 0.7 + i * 0.3, i * 0.4);
          m.scale.setScalar(size);
          TMP.a.setHex(base).lerp(TMP.b, f.r).lerp(TMP.c, f.i);
          m.material.color.copy(TMP.a); m.material.emissive.copy(TMP.a).multiplyScalar(0.28);
        });
        FOOD_LIGHT.position.copy(pathPoint(v.p));
      } else {
        PART.forEach(function (m) { m.visible = false; });
      }

      if (D.aMouth) L.push({ text: 'Mouth', obj: D.aMouth, side: 'L', info: 'Fodder is taken in and mixed with saliva. Cud returns here to be chewed again.' });
      if (D.aFoodPipe) L.push({ text: 'Oesophagus', obj: D.aFoodPipe, side: 'L', info: 'The oesophagus carries swallowed food to the stomach and returns cud to the mouth.' });
      if (D.aRumen) L.push({ text: 'Rumen / reticulum', obj: D.aRumen, side: 'L', info: 'The supplied GLB represents the main stomach region as one combined mesh. Rumen microbes ferment fibrous plant material; cud is brought back up for re-chewing.' });
      if (D.aOmasum) L.push({ text: 'Omasum', obj: D.aOmasum, side: 'R', info: 'The omasum absorbs water and filters digesta before it enters the abomasum.' });
      if (D.aAbomasum) L.push({ text: 'Abomasum', obj: D.aAbomasum, side: 'R', info: 'The abomasum is the true stomach. Acid and enzymes digest food here.' });
      if (D.aIntestine) L.push({ text: 'Intestines', obj: D.aIntestine, side: 'R', info: 'The small intestine absorbs nutrients; the large intestine absorbs water and forms faeces.' });
      return { title: NAMES[st] + ' · ' + hrText(c.hr), size: 0.76, labels: L };
    }
  });
})();