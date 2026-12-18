/* Activity 2: Predict & Sort — classify everyday objects as magnetic or non-magnetic and build a table. */
(function () {
  var st, s = 1;

  var DECK = [
    { id: 'pin', name: 'Iron safety pin', material: 'Iron', magnetic: true, bottomY: 12.5, rightX: 36, shadowW: 33,
      why: 'A safety pin is made of <b>iron/steel</b>, so the magnet pulls it right across the stand.' },
    { id: 'eraser', name: 'Rubber eraser', material: 'Rubber', magnetic: false, bottomY: 16.5, rightX: 32, shadowW: 30,
      why: 'Rubber is a <b>non-magnetic material</b>, so the magnet produces no pull at all.' },
    { id: 'spoon', name: 'Steel spoon', material: 'Steel (iron alloy)', magnetic: true, bottomY: 12.5, rightX: 39, shadowW: 35,
      why: 'Most steel spoons contain <b>iron</b>, making them <b>magnetic</b>.' },
    { id: 'bangle', name: 'Copper ring', material: 'Copper (metal)', magnetic: false, bottomY: 23, rightX: 23.5, shadowW: 19,
      why: 'Even though copper is a metal, it is <b>non-magnetic</b> — magnets do not attract copper.' },
    { id: 'key', name: 'Nickel key', material: 'Nickel-plated iron', magnetic: true, bottomY: 14.5, rightX: 36.5, shadowW: 33,
      why: 'Both <b>iron</b> and <b>nickel</b> are magnetic materials, so the key snaps onto the magnet.' },
    { id: 'block', name: 'Wooden block', material: 'Wood', magnetic: false, bottomY: 19.5, rightX: 31, shadowW: 29,
      why: 'Wood is a <b>non-magnetic material</b> and stays put when the magnet approaches.' },
    { id: 'can', name: 'Aluminium tab', material: 'Aluminium (metal)', magnetic: false, bottomY: 17.5, rightX: 30, shadowW: 27,
      why: '<b>Aluminium</b> is a lightweight metal, but it is <b>non-magnetic</b>. Only iron, nickel and cobalt are magnetic.' },
    { id: 'button', name: 'Plastic button', material: 'Plastic', magnetic: false, bottomY: 22, rightX: 22, shadowW: 19,
      why: 'Plastic is a <b>non-magnetic material</b> — the magnet has no effect on it.' },
  ];

  var idx = 0;
  var pred = 'magnetic';
  var state = 'idle'; // 'idle' | 'testing' | 'done'
  var anim = 0;       // 0..1 approach progress
  var records = [];   // { item, pred, correct }
  var correctCount = 0;
  var hoverBtn = null; // 'magnetic' | 'nonmagnetic' | null

  function predButtonsRects() {
    var cy = Math.max(104, st.h * 0.42);
    var tableY = cy + 40 * s;
    var benchH = 44 * s;
    var predY = Math.min(st.h - 36, tableY + benchH + Math.max(46, 62 * s));
    var btnW = Math.min(164 * s, (st.w - 48) / 2);
    var btnH = Math.max(38, 42 * s);
    var gap = 12 * s;
    var totalW = btnW * 2 + gap;
    var leftX = st.w * 0.5 - totalW / 2;
    return [
      { v: 'magnetic', label: 'Magnetic', x: leftX, y: predY - btnH / 2, w: btnW, h: btnH },
      { v: 'nonmagnetic', label: 'Non-magnetic', x: leftX + btnW + gap, y: predY - btnH / 2, w: btnW, h: btnH },
    ];
  }

  function hitPredButton(p) {
    if (!st || !st.w) return null;
    var rects = predButtonsRects();
    for (var i = 0; i < rects.length; i++) {
      var b = rects[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b.v;
    }
    return null;
  }

  function current() { return DECK[idx]; }

  function renderTable() {
    var box = LAB.$('s-table');
    if (!records.length) {
      box.innerHTML = '<span class="sub">No objects tested yet.</span>';
      return;
    }
    var rows = records.map(function (r) {
      var cls = r.item.magnetic ? 'tag pos' : 'tag neg';
      var lbl = r.item.magnetic ? 'Magnetic' : 'Non-magnetic';
      var mark = r.correct ? '✓' : '✗';
      return '<tr><td>' + r.item.name + '</td><td>' + r.item.material + '</td><td><span class="' + cls + '">' + lbl + '</span> ' + mark + '</td></tr>';
    }).join('');
    box.innerHTML = '<table><thead><tr><th>Object</th><th>Material</th><th>Result</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function updateUI() {
    var it = current();
    LAB.$('s-cur').textContent = (idx + 1) + ' of ' + DECK.length + ' · ' + it.name;
    LAB.$('s-score').textContent = correctCount + ' / ' + records.length;

    var testBtn = LAB.$('s-test');
    var nextBtn = LAB.$('s-next');
    testBtn.disabled = state !== 'idle';
    nextBtn.disabled = state !== 'done' || idx >= DECK.length - 1;
    nextBtn.textContent = idx >= DECK.length - 1 ? 'All 8 tested' : 'Next object';

    LAB.steps('s-steps', state === 'idle' ? 0 : state === 'testing' ? 1 : (idx >= DECK.length - 1 ? 3 : 2));

    var status = LAB.$('s-status');
    if (state === 'idle') {
      status.className = 'status';
      status.innerHTML = 'Predict whether <b>' + it.name + '</b> is magnetic or non-magnetic, then press <b>Test with magnet</b>.';
      LAB.$('sort-explain').innerHTML =
        'Think about what <b>' + it.name + '</b> is made of. Remember: only materials containing <b>iron, nickel or cobalt</b> are magnetic.';
    } else if (state === 'testing') {
      status.className = 'status';
      status.innerHTML = 'Bringing the bar magnet close to <b>' + it.name + '</b>…';
    } else {
      var rec = records[records.length - 1];
      status.className = rec.correct ? 'status ok' : 'status bad';
      status.innerHTML = (rec.correct ? '<b>Spot on!</b> ' : '<b>Not quite!</b> ') +
        it.name + ' is <b>' + (it.magnetic ? 'magnetic' : 'non-magnetic') + '</b>.';
      var doneMsg = idx >= DECK.length - 1
        ? ' All 8 items classified — score: <b>' + correctCount + ' / ' + DECK.length + '</b>!'
        : '';
      LAB.$('sort-explain').innerHTML = it.why + doneMsg;
    }
    renderTable();
  }

  function startTest() {
    if (state !== 'idle') return;
    state = 'testing';
    anim = 0;
    updateUI();
  }

  function nextObject() {
    if (idx >= DECK.length - 1) return;
    idx++;
    state = 'idle';
    anim = 0;
    updateUI();
  }

  function resetAll() {
    idx = 0;
    state = 'idle';
    anim = 0;
    records = [];
    correctCount = 0;
    pred = 'magnetic';
    updateUI();
  }

  function drawPin(ctx) {
    // Lower needle shaft (spring-tensioned pin arm tucking into the clasp)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(24, 5.5);
    ctx.quadraticCurveTo(0, 9.2, -23, 4.5);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, 4.8);
    ctx.quadraticCurveTo(0, 8.2, -21, 3.8);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Right coiled spring loop (back half of wire coil)
    ctx.beginPath();
    ctx.arc(25.5, -1, 7.6, Math.PI * 0.25, Math.PI * 1.45);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5.4;
    ctx.stroke();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Upper straight spine
    ctx.beginPath();
    ctx.moveTo(-25, -7.8);
    ctx.lineTo(25.5, -8.6);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-24, -8.7);
    ctx.lineTo(24.5, -9.4);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Right coiled spring loop (front overlapping coil)
    ctx.beginPath();
    ctx.arc(25.5, -1, 7.6, -Math.PI * 0.55, Math.PI * 0.62);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5.6;
    ctx.stroke();
    var coilG = ctx.createLinearGradient(25, -9, 25, 7);
    coilG.addColorStop(0, '#f8fafc');
    coilG.addColorStop(0.5, '#cbd5e1');
    coilG.addColorStop(1, '#64748b');
    ctx.strokeStyle = coilG;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(25.5, -1, 7.9, -Math.PI * 0.42, Math.PI * 0.15);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Left stamped safety clasp / head shield
    ctx.beginPath();
    ctx.moveTo(-21, -11.5);
    ctx.bezierCurveTo(-32, -12.5, -36, -6, -36, 0);
    ctx.bezierCurveTo(-36, 7.5, -31.5, 12.5, -21, 11.5);
    ctx.lineTo(-17.5, 9.5);
    ctx.quadraticCurveTo(-15.5, 3, -17.5, -9.5);
    ctx.closePath();

    var claspG = ctx.createLinearGradient(-36, -12, -18, 12);
    claspG.addColorStop(0, '#f8fafc');
    claspG.addColorStop(0.32, '#cbd5e1');
    claspG.addColorStop(0.68, '#64748b');
    claspG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = claspG;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Recessed clasp slot & fold seam
    ctx.beginPath();
    ctx.moveTo(-29.5, -5.5);
    ctx.quadraticCurveTo(-22, -4.5, -17, -4.8);
    ctx.moveTo(-29.5, 5.2);
    ctx.quadraticCurveTo(-22, 4.2, -16.8, 4.6);
    ctx.strokeStyle = 'rgba(30,41,59,0.55)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Catch slot notch on right side of clasp
    ctx.beginPath();
    ctx.moveTo(-17.3, 1.5);
    ctx.lineTo(-22, 1.5);
    ctx.arc(-22, 4.2, 2.7, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(-17.4, 6.9);
    ctx.fillStyle = '#334155';
    ctx.fill();

    // Specular highlight along left rounded crown of clasp
    ctx.beginPath();
    ctx.moveTo(-32.8, -4.5);
    ctx.quadraticCurveTo(-34.2, 0, -32.2, 5.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawEraser(ctx) {
    // 3D oblique classic dual-tone school eraser with a crisp white & Oxford-blue paper sleeve
    // Coordinates: front face x:-32..+24, y:-6..+16; extruded back-right by (+8, -10)
    var dx = 8, dy = -10;

    function faceQuad(x0, x1, yTop, yBot) {
      ctx.beginPath();
      ctx.moveTo(x0, yTop);
      ctx.lineTo(x1, yTop);
      ctx.lineTo(x1, yBot);
      ctx.lineTo(x0, yBot);
      ctx.closePath();
    }
    function topQuad(x0, x1, yFront) {
      ctx.beginPath();
      ctx.moveTo(x0, yFront);
      ctx.lineTo(x0 + dx, yFront + dy);
      ctx.lineTo(x1 + dx, yFront + dy);
      ctx.lineTo(x1, yFront);
      ctx.closePath();
    }

    // 1. Pink soft-rubber section (left: -32 to +8)
    topQuad(-32, 8, -6);
    var pTop = ctx.createLinearGradient(-32, -16, 12, -6);
    pTop.addColorStop(0, '#ffc2cf');
    pTop.addColorStop(1, '#f795ab');
    ctx.fillStyle = pTop;
    ctx.fill();

    faceQuad(-32, 8, -6, 16);
    var pFront = ctx.createLinearGradient(-32, -6, -32, 16);
    pFront.addColorStop(0, '#f37794');
    pFront.addColorStop(1, '#dc5476');
    ctx.fillStyle = pFront;
    ctx.fill();

    // 2. Blue firm-rubber section (right: +8 to +24)
    topQuad(8, 24, -6);
    var bTop = ctx.createLinearGradient(8, -16, 32, -6);
    bTop.addColorStop(0, '#7cb2eb');
    bTop.addColorStop(1, '#5890d2');
    ctx.fillStyle = bTop;
    ctx.fill();

    faceQuad(8, 24, -6, 16);
    var bFront = ctx.createLinearGradient(8, -6, 8, 16);
    bFront.addColorStop(0, '#4981c4');
    bFront.addColorStop(1, '#3162a0');
    ctx.fillStyle = bFront;
    ctx.fill();

    // Right end face (shaded blue)
    ctx.beginPath();
    ctx.moveTo(24, -6);
    ctx.lineTo(24 + dx, -6 + dy);
    ctx.lineTo(24 + dx, 16 + dy);
    ctx.lineTo(24, 16);
    ctx.closePath();
    var bSide = ctx.createLinearGradient(24, -10, 32, 16);
    bSide.addColorStop(0, '#3a6dad');
    bSide.addColorStop(1, '#234a7d');
    ctx.fillStyle = bSide;
    ctx.fill();

    // Subtle matte chamfer highlight along rubber front-top edge
    ctx.beginPath();
    ctx.moveTo(-31, -5.6);
    ctx.lineTo(23.5, -5.6);
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Outer rubber contour
    ctx.beginPath();
    ctx.moveTo(-32, -6);
    ctx.lineTo(-32 + dx, -6 + dy);
    ctx.lineTo(24 + dx, -6 + dy);
    ctx.lineTo(24 + dx, 16 + dy);
    ctx.lineTo(24, 16);
    ctx.lineTo(-32, 16);
    ctx.closePath();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Front-right inner edge line
    ctx.beginPath();
    ctx.moveTo(24, -6);
    ctx.lineTo(24, 16);
    ctx.moveTo(24, -6);
    ctx.lineTo(24 + dx, -6 + dy);
    ctx.strokeStyle = 'rgba(30,41,59,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 3. Crisp white & Oxford-blue paper wrapper sleeve wrapping around the center (-12 to +11)
    var s0 = -12, s1 = 11;
    // Slight cast shadow from paper sleeve onto rubber
    ctx.fillStyle = 'rgba(30,41,59,0.16)';
    ctx.fillRect(s0 - 2.2, -6, 2.2, 22);
    ctx.fillRect(s1, -6, 2.2, 22);

    // Sleeve top face (slightly raised by 0.8px)
    ctx.beginPath();
    ctx.moveTo(s0, -6.7);
    ctx.lineTo(s0 + dx, -6.7 + dy);
    ctx.lineTo(s1 + dx, -6.7 + dy);
    ctx.lineTo(s1, -6.7);
    ctx.closePath();
    var slTop = ctx.createLinearGradient(s0, -17, s1 + dx, -6);
    slTop.addColorStop(0, '#ffffff');
    slTop.addColorStop(1, '#eef3f9');
    ctx.fillStyle = slTop;
    ctx.fill();

    // Sleeve front face
    ctx.beginPath();
    ctx.moveTo(s0, -6.7);
    ctx.lineTo(s1, -6.7);
    ctx.lineTo(s1, 16.5);
    ctx.lineTo(s0, 16.5);
    ctx.closePath();
    var slFront = ctx.createLinearGradient(s0, -7, s0, 16.5);
    slFront.addColorStop(0, '#f8fafc');
    slFront.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = slFront;
    ctx.fill();

    // Oxford-blue & gold accent bands on the paper sleeve
    ctx.fillStyle = '#002147';
    ctx.fillRect(s0 + 0.6, 1.5, s1 - s0 - 1.2, 5.2);
    ctx.fillStyle = '#FFC20E';
    ctx.fillRect(s0 + 0.6, 7.6, s1 - s0 - 1.2, 1.7);

    // Decorative top stripe on sleeve
    ctx.beginPath();
    ctx.moveTo(s0 + 4.5, -12.3);
    ctx.lineTo(s1 + 4.5, -12.3);
    ctx.strokeStyle = '#002147';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Crisp sleeve border
    ctx.beginPath();
    ctx.moveTo(s0, -6.7);
    ctx.lineTo(s0 + dx, -6.7 + dy);
    ctx.lineTo(s1 + dx, -6.7 + dy);
    ctx.lineTo(s1, -6.7);
    ctx.lineTo(s1, 16.5);
    ctx.lineTo(s0, 16.5);
    ctx.closePath();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s0, -6.7);
    ctx.lineTo(s1, -6.7);
    ctx.strokeStyle = 'rgba(51,65,85,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawSpoon(ctx) {
    // Sleek polished stainless steel spoon with continuous organic silhouette & concave bowl
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    // Upper bowl contour -> slender neck -> gently flared teardrop handle
    ctx.bezierCurveTo(-38, -10.5, -26, -13, -15, -11);
    ctx.bezierCurveTo(-9, -9.8, -5, -3.5, 2, -3.1);
    ctx.bezierCurveTo(14, -2.9, 25, -6.4, 33, -5.8);
    ctx.bezierCurveTo(37.2, -5.5, 38.5, -2.5, 38.5, 0);
    // Lower mirror contour
    ctx.bezierCurveTo(38.5, 2.5, 37.2, 5.5, 33, 5.8);
    ctx.bezierCurveTo(25, 6.4, 14, 2.9, 2, 3.1);
    ctx.bezierCurveTo(-5, 3.5, -9, 9.8, -15, 11);
    ctx.bezierCurveTo(-26, 13, -38, 10.5, -38, 0);
    ctx.closePath();

    var outerG = ctx.createLinearGradient(-34, -12, 24, 12);
    outerG.addColorStop(0, '#f8fafc');
    outerG.addColorStop(0.28, '#cbd5e1');
    outerG.addColorStop(0.55, '#94a3b8');
    outerG.addColorStop(0.8, '#e2e8f0');
    outerG.addColorStop(1, '#64748b');
    ctx.fillStyle = outerG;
    ctx.fill();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Concave inner spoon bowl (inverted gradient creates authentic 3D hollow depth)
    ctx.beginPath();
    ctx.ellipse(-22.5, 0, 12.6, 8.6, 0, 0, Math.PI * 2);
    var bowlG = ctx.createLinearGradient(-27, -9, -17, 9);
    bowlG.addColorStop(0, '#5b6c82');
    bowlG.addColorStop(0.42, '#94a3b8');
    bowlG.addColorStop(0.78, '#e2e8f0');
    bowlG.addColorStop(1, '#ffffff');
    ctx.fillStyle = bowlG;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Curved specular glint inside bowl
    ctx.beginPath();
    ctx.ellipse(-24, 4.4, 7.2, 2.1, -0.12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fill();

    // Subtle upper rim catchlight on bowl
    ctx.beginPath();
    ctx.arc(-22.5, 0, 11.4, Math.PI * 1.15, Math.PI * 1.72);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Sleek longitudinal specular reflection along handle
    ctx.beginPath();
    ctx.moveTo(0, -1.2);
    ctx.quadraticCurveTo(18, -2.5, 33.5, -2.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Soft lower shadow reflection along handle edge
    ctx.beginPath();
    ctx.moveTo(2, 1.8);
    ctx.quadraticCurveTo(19, 3.6, 33, 3.2);
    ctx.strokeStyle = 'rgba(51,65,85,0.38)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  function drawBangle(ctx) {
    // Rich, lustrous 3D metallic copper ring
    var rOut = 22.5, rIn = 14.2;

    // Base ring annulus using evenodd cutout so interior is cleanly transparent
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.arc(0, 0, rIn, 0, Math.PI * 2, true);

    var copG = ctx.createLinearGradient(-22, -22, 22, 22);
    copG.addColorStop(0, '#ffd1b3');
    copG.addColorStop(0.24, '#de763e');
    copG.addColorStop(0.52, '#8b3512');
    copG.addColorStop(0.76, '#e58852');
    copG.addColorStop(1, '#68240c');
    ctx.fillStyle = copG;
    ctx.fill('evenodd');

    // Clip to ring body to paint smooth tubular 3D shading
    ctx.clip('evenodd');

    // Cylindrical crown ridge highlight along the middle of the torus
    var crownG = ctx.createLinearGradient(-20, -20, 20, 20);
    crownG.addColorStop(0, 'rgba(255,240,226,0.88)');
    crownG.addColorStop(0.35, 'rgba(255,190,145,0.28)');
    crownG.addColorStop(0.65, 'rgba(255,212,178,0.52)');
    crownG.addColorStop(1, 'rgba(92,30,10,0.25)');
    ctx.beginPath();
    ctx.arc(0, 0, (rOut + rIn) * 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = crownG;
    ctx.lineWidth = 3.6;
    ctx.stroke();

    // Inner bevel depth: warm dark shadow top-left, bright reflected copper bottom-right
    ctx.beginPath();
    ctx.arc(0, 0, rIn + 0.9, Math.PI * 0.85, Math.PI * 1.85);
    ctx.strokeStyle = 'rgba(72,22,7,0.65)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rIn + 1.0, -Math.PI * 0.1, Math.PI * 0.78);
    ctx.strokeStyle = 'rgba(255,215,186,0.82)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crisp glossy specular glints on outer curve
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, rOut - 2.6, Math.PI * 1.12, Math.PI * 1.48);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rOut - 2.8, Math.PI * 0.15, Math.PI * 0.36);
    ctx.strokeStyle = 'rgba(255,235,215,0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Clean dark-copper contour edges
    ctx.strokeStyle = '#5c220e';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, rIn, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawKey(ctx) {
    // Detailed brushed-nickel house key with sculpted bow, punched keyring hole, milled groove & bitting teeth
    ctx.save();
    ctx.beginPath();
    // Sculpted rounded house-key bow (head)
    ctx.moveTo(-36, -6);
    ctx.quadraticCurveTo(-36, -14.5, -24, -14.5);
    ctx.lineTo(-17, -14.5);
    ctx.quadraticCurveTo(-11, -14.5, -10.5, -7.8);
    // Collar step
    ctx.lineTo(-7.5, -7.8);
    ctx.lineTo(-7.5, -5.2);
    // Top blade spine to bevelled tip
    ctx.lineTo(32.5, -5.2);
    ctx.lineTo(36, -1.2);
    ctx.lineTo(33.5, 4.4);
    // Serrated bitting teeth along bottom edge
    ctx.lineTo(29.2, 4.4);
    ctx.lineTo(26.8, 8.6);
    ctx.lineTo(23.5, 8.6);
    ctx.lineTo(21.0, 4.2);
    ctx.lineTo(18.2, 4.2);
    ctx.lineTo(15.6, 8.2);
    ctx.lineTo(12.2, 8.2);
    ctx.lineTo(9.8, 3.5);
    ctx.lineTo(6.5, 3.5);
    ctx.lineTo(4.0, 7.6);
    ctx.lineTo(0.8, 7.6);
    ctx.lineTo(-1.8, 4.8);
    ctx.lineTo(-7.5, 4.8);
    // Bottom collar & bow mirror
    ctx.lineTo(-7.5, 7.8);
    ctx.lineTo(-10.5, 7.8);
    ctx.quadraticCurveTo(-11, 14.5, -17, 14.5);
    ctx.lineTo(-24, 14.5);
    ctx.quadraticCurveTo(-36, 14.5, -36, 6);
    ctx.closePath();

    // Punched keyring hole (subpath in opposite winding for evenodd transparency)
    ctx.moveTo(-27.5 + 4.3, 0);
    ctx.arc(-27.5, 0, 4.3, 0, Math.PI * 2, true);

    var nickG = ctx.createLinearGradient(-34, -15, 28, 13);
    nickG.addColorStop(0, '#f8fafc');
    nickG.addColorStop(0.28, '#cbd5e1');
    nickG.addColorStop(0.55, '#94a3b8');
    nickG.addColorStop(0.82, '#e2e8f0');
    nickG.addColorStop(1, '#64748b');
    ctx.fillStyle = nickG;
    ctx.fill('evenodd');

    // Subtle brushed diagonal sheen across the bow
    ctx.save();
    ctx.clip('evenodd');
    var sheen = ctx.createLinearGradient(-34, -14, -8, 12);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.45)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-38, -16, 34, 32);
    ctx.restore();

    // Crisp outline for key & punched hole
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Stamped inner decorative bevel on the bow
    ctx.beginPath();
    ctx.moveTo(-19.5, -10.3);
    ctx.quadraticCurveTo(-14, -10.3, -13.5, 0);
    ctx.quadraticCurveTo(-14, 10.3, -19.5, 10.3);
    ctx.strokeStyle = 'rgba(51,65,85,0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18.5, -9.8);
    ctx.quadraticCurveTo(-13.2, -9.8, -12.7, 0);
    ctx.quadraticCurveTo(-13.2, 9.8, -18.5, 9.8);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Collar divider line
    ctx.beginPath();
    ctx.moveTo(-8.8, -7.2);
    ctx.lineTo(-8.8, 7.2);
    ctx.strokeStyle = 'rgba(51,65,85,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Milled lengthwise keyway groove along the blade
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-6, -2.1, 36.5, 2.8);
    ctx.beginPath();
    ctx.moveTo(-6, -2.1);
    ctx.lineTo(30.5, -2.1);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 0.9);
    ctx.lineTo(31, 0.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Upper blade edge catchlight
    ctx.beginPath();
    ctx.moveTo(-6.5, -4.1);
    ctx.lineTo(31.5, -4.1);
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawBlock(ctx) {
    // Tactile 3D oblique wooden lab block with oak grain, knot & chamfered highlights
    var dx = 11, dy = -11;

    // 1. Top sunlit face
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-30, -10);
    ctx.lineTo(-30 + dx, -10 + dy);
    ctx.lineTo(20 + dx, -10 + dy);
    ctx.lineTo(20, -10);
    ctx.closePath();
    var topG = ctx.createLinearGradient(-30, -21, 31, -10);
    topG.addColorStop(0, '#f2cfa1');
    topG.addColorStop(1, '#dfa86b');
    ctx.fillStyle = topG;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = 'rgba(124,68,24,0.24)';
    ctx.lineWidth = 1.2;
    for (var i = -24; i <= 24; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i - 8, -22);
      ctx.quadraticCurveTo(i + 2, -16, i + 12, -9);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Front warm-oak face
    ctx.save();
    ctx.beginPath();
    ctx.rect(-30, -10, 50, 29);
    var frontG = ctx.createLinearGradient(-30, -10, -30, 19);
    frontG.addColorStop(0, '#d89b5c');
    frontG.addColorStop(1, '#bc7a3b');
    ctx.fillStyle = frontG;
    ctx.fill();
    ctx.clip();

    // Flowing organic wood grain & subtle knot
    ctx.strokeStyle = 'rgba(104,52,16,0.32)';
    ctx.lineWidth = 1.3;
    var grains = [
      [-32, -4, -8, -7, 22, -3],
      [-32, 2, -4, -1, 22, 3],
      [-32, 8, -10, 12, 22, 9],
      [-32, 14, -4, 17, 22, 14],
    ];
    grains.forEach(function (g) {
      ctx.beginPath();
      ctx.moveTo(g[0], g[1]);
      ctx.quadraticCurveTo(g[2], g[3], g[4], g[5]);
      ctx.stroke();
    });
    // Subtle lighter warm grain streaks
    ctx.strokeStyle = 'rgba(255,232,196,0.26)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-30, -1); ctx.quadraticCurveTo(-6, -4, 20, 0);
    ctx.moveTo(-30, 11); ctx.quadraticCurveTo(-6, 14, 20, 11);
    ctx.stroke();
    // Small natural wood knot
    ctx.strokeStyle = 'rgba(98,48,14,0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(6, 4.5, 4.8, 2.2, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(6, 4.5, 2.1, 0.9, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(98,48,14,0.35)';
    ctx.fill();
    ctx.restore();

    // 3. Right shaded end-grain face
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(20, -10);
    ctx.lineTo(20 + dx, -10 + dy);
    ctx.lineTo(20 + dx, 19 + dy);
    ctx.lineTo(20, 19);
    ctx.closePath();
    var sideG = ctx.createLinearGradient(20, -12, 31, 16);
    sideG.addColorStop(0, '#9d5f2b');
    sideG.addColorStop(1, '#794319');
    ctx.fillStyle = sideG;
    ctx.fill();
    ctx.clip();
    // Subtle growth-ring end-grain curves
    ctx.strokeStyle = 'rgba(64,30,8,0.34)';
    ctx.lineWidth = 1.1;
    [6, 11, 16].forEach(function (r) {
      ctx.beginPath();
      ctx.arc(32, 6, r, Math.PI * 0.65, Math.PI * 1.45);
      ctx.stroke();
    });
    ctx.restore();

    // Chamfered edge catchlights
    ctx.beginPath();
    ctx.moveTo(-29, -9.6);
    ctx.lineTo(19.6, -9.6);
    ctx.lineTo(29.8, -19.8);
    ctx.moveTo(19.6, -9.6);
    ctx.lineTo(19.6, 18.2);
    ctx.strokeStyle = 'rgba(255,244,224,0.62)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Crisp outer and edge strokes
    ctx.strokeStyle = '#5c3111';
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, -10);
    ctx.lineTo(-30 + dx, -10 + dy);
    ctx.lineTo(20 + dx, -10 + dy);
    ctx.lineTo(20 + dx, 19 + dy);
    ctx.lineTo(20, 19);
    ctx.lineTo(-30, 19);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-30, -10);
    ctx.lineTo(20, -10);
    ctx.lineTo(20, 19);
    ctx.moveTo(20, -10);
    ctx.lineTo(20 + dx, -10 + dy);
    ctx.strokeStyle = 'rgba(92,49,17,0.6)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  function drawCan(ctx) {
    // Authentic stamped brushed-aluminium beverage can pull tab with waisted profile, true cutouts & rivet
    function traceTabOuter(inset) {
      var k = inset || 0;
      ctx.moveTo(-14, -17.2 + k);
      // Gentle waisted upper contour to rounded right nose
      ctx.bezierCurveTo(-2, -17.2 + k, 2, -13.2 + k, 12, -14.2 + k);
      ctx.bezierCurveTo(23 - k, -15 + k, 29.5 - k, -9 + k, 29.5 - k, 0);
      ctx.bezierCurveTo(29.5 - k, 9 - k, 23 - k, 15 - k, 12, 14.2 - k);
      ctx.bezierCurveTo(2, 13.2 - k, -2, 17.2 - k, -14, 17.2 - k);
      // Wide rounded left finger-pull end
      ctx.bezierCurveTo(-24.5 + k, 17.2 - k, -30 + k, 10.2 - k, -30 + k, 0);
      ctx.bezierCurveTo(-30 + k, -10.2 + k, -24.5 + k, -17.2 + k, -14, -17.2 + k);
      ctx.closePath();
    }

    function traceFingerHole() {
      // Rounded-D finger hole on the left (counter-clockwise for evenodd)
      ctx.moveTo(-13.5, -10.4);
      ctx.bezierCurveTo(-20.8, -10.4, -23.4, -5.5, -23.4, 0);
      ctx.bezierCurveTo(-23.4, 5.5, -20.8, 10.4, -13.5, 10.4);
      ctx.bezierCurveTo(-7.2, 10.4, -4.2, 7.2, -4.2, 0);
      ctx.bezierCurveTo(-4.2, -7.2, -7.2, -10.4, -13.5, -10.4);
      ctx.closePath();
    }

    function traceRivetCutout() {
      // Arched crescent/kidney opening around the center rivet on the right
      ctx.moveTo(14.8, -8.5);
      ctx.bezierCurveTo(10.5, -8.5, 8.2, -6.2, 8.2, -4.2);
      ctx.bezierCurveTo(12.2, -4.0, 14.2, -2.5, 14.2, 0);
      ctx.bezierCurveTo(14.2, 2.5, 12.2, 4.0, 8.2, 4.2);
      ctx.bezierCurveTo(8.2, 6.2, 10.5, 8.5, 14.8, 8.5);
      ctx.bezierCurveTo(20.6, 8.5, 22.8, 4.8, 22.8, 0);
      ctx.bezierCurveTo(22.8, -4.8, 20.6, -8.5, 14.8, -8.5);
      ctx.closePath();
    }

    ctx.save();
    ctx.beginPath();
    traceTabOuter(0);
    traceFingerHole();
    traceRivetCutout();

    var aluG = ctx.createLinearGradient(-28, -18, 28, 18);
    aluG.addColorStop(0, '#ffffff');
    aluG.addColorStop(0.24, '#dce3ec');
    aluG.addColorStop(0.5, '#a8b5c6');
    aluG.addColorStop(0.76, '#eef3f8');
    aluG.addColorStop(1, '#8d9bae');
    ctx.fillStyle = aluG;
    ctx.fill('evenodd');

    // Crisp outer and cutout borders
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.55;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Embossed stamped inner ridge parallel to outer silhouette, clipped strictly to metal
    ctx.save();
    ctx.beginPath();
    traceTabOuter(0);
    traceFingerHole();
    traceRivetCutout();
    ctx.clip('evenodd');

    ctx.beginPath();
    traceTabOuter(2.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    traceTabOuter(3.4);
    ctx.strokeStyle = 'rgba(71,85,105,0.32)';
    ctx.lineWidth = 0.95;
    ctx.stroke();

    // Rolled inner rim specular on finger hole
    ctx.beginPath();
    ctx.arc(-13.8, 0, 10.6, Math.PI * 0.08, Math.PI * 0.72);
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // Central stamped aluminium rivet stud
    var rivG = ctx.createRadialGradient(7.2, -1.2, 0.5, 8.4, 0, 4.2);
    rivG.addColorStop(0, '#ffffff');
    rivG.addColorStop(0.55, '#cbd5e1');
    rivG.addColorStop(1, '#64748b');
    ctx.beginPath();
    ctx.arc(8.4, 0, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = rivG;
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Tiny center dimple on rivet
    ctx.beginPath();
    ctx.arc(8.4, 0, 1.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(51,65,85,0.45)';
    ctx.fill();
    ctx.restore();
  }

  function drawButton(ctx) {
    // Glossy 4-hole molded amber-gold plastic sewing button with concave recessed center
    var rOut = 21.5, rDish = 15.0;
    var holes = [[-4.8, -4.8], [4.8, -4.8], [-4.8, 4.8], [4.8, 4.8]];

    function traceHolesReverse() {
      holes.forEach(function (h) {
        ctx.moveTo(h[0] + 2.35, h[1]);
        ctx.arc(h[0], h[1], 2.35, 0, Math.PI * 2, true);
      });
    }

    ctx.save();
    // 1. Outer raised glossy plastic rim (with 4 cleanly punched holes)
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    traceHolesReverse();

    var rimG = ctx.createLinearGradient(-18, -18, 18, 18);
    rimG.addColorStop(0, '#fff099');
    rimG.addColorStop(0.35, '#FFC20E');
    rimG.addColorStop(0.75, '#e69b00');
    rimG.addColorStop(1, '#b87000');
    ctx.fillStyle = rimG;
    ctx.fill('evenodd');

    // 2. Concave recessed center dish (inverted gradient gives real molded depth)
    ctx.beginPath();
    ctx.arc(0, 0, rDish, 0, Math.PI * 2);
    traceHolesReverse();

    var dishG = ctx.createLinearGradient(-13, -13, 13, 13);
    dishG.addColorStop(0, '#bd7400');
    dishG.addColorStop(0.42, '#f0ad00');
    dishG.addColorStop(0.82, '#ffd64d');
    dishG.addColorStop(1, '#fff1a8');
    ctx.fillStyle = dishG;
    ctx.fill('evenodd');

    // Inner dish lip shadow (top-left) and bright catchlight (bottom-right)
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, rDish, Math.PI * 0.82, Math.PI * 1.78);
    ctx.strokeStyle = 'rgba(130,72,0,0.58)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rDish, -Math.PI * 0.14, Math.PI * 0.72);
    ctx.strokeStyle = 'rgba(255,248,200,0.88)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Glossy molded-plastic specular curve on upper-left outer rim
    ctx.beginPath();
    ctx.arc(0, 0, rOut - 3.1, Math.PI * 1.06, Math.PI * 1.54);
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-11.2, -13.8, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();

    // Crisp outer rim stroke
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.strokeStyle = '#854d00';
    ctx.lineWidth = 1.75;
    ctx.stroke();

    // Bevelled edge detail on each punched thread hole
    holes.forEach(function (h) {
      ctx.beginPath();
      ctx.arc(h[0], h[1], 2.35, 0, Math.PI * 2);
      ctx.strokeStyle = '#7a4500';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(h[0], h[1], 2.8, 0.2, Math.PI * 0.75);
      ctx.strokeStyle = 'rgba(255,248,204,0.8)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawItem(ctx, id, x, y, sc) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    // Subtle soft ambient drop shadow to lift the object cleanly off the canvas
    ctx.shadowColor = 'rgba(0, 33, 71, 0.14)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2.5;
    if (id === 'pin') drawPin(ctx);
    else if (id === 'eraser') drawEraser(ctx);
    else if (id === 'spoon') drawSpoon(ctx);
    else if (id === 'bangle') drawBangle(ctx);
    else if (id === 'key') drawKey(ctx);
    else if (id === 'block') drawBlock(ctx);
    else if (id === 'can') drawCan(ctx);
    else if (id === 'button') drawButton(ctx);
    ctx.restore();
  }

  function drawMagnet(ctx, magX, cy, magW, magH, s) {
    var mx0 = magX - magW / 2, my0 = cy - magH / 2, rad = 7 * s;
    ctx.save();
    // Soft grounded shadow
    ctx.shadowColor = 'rgba(0, 33, 71, 0.24)';
    ctx.shadowBlur = 14 * s;
    ctx.shadowOffsetY = 5 * s;
    ctx.fillStyle = LAB.COLORS.oxford;
    LAB.roundRect(ctx, mx0, my0, magW, magH, rad);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Clip to rounded bar silhouette for seamless multi-tone metallic shading
    ctx.save();
    LAB.roundRect(ctx, mx0, my0, magW, magH, rad);
    ctx.clip();

    // North pole (crimson red metallic gradient)
    var gN = ctx.createLinearGradient(0, my0, 0, my0 + magH);
    gN.addColorStop(0, '#f03156');
    gN.addColorStop(0.48, LAB.COLORS.pos);
    gN.addColorStop(1, '#9e0d2a');
    ctx.fillStyle = gN;
    ctx.fillRect(mx0, my0, magW / 2, magH);

    // South pole (cobalt blue metallic gradient)
    var gS = ctx.createLinearGradient(0, my0, 0, my0 + magH);
    gS.addColorStop(0, '#3a90f2');
    gS.addColorStop(0.48, LAB.COLORS.neg);
    gS.addColorStop(1, '#124e96');
    ctx.fillStyle = gS;
    ctx.fillRect(magX, my0, magW / 2, magH);

    // Glossy top bevel sheen
    var gTop = ctx.createLinearGradient(0, my0, 0, my0 + magH * 0.42);
    gTop.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    gTop.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gTop;
    ctx.fillRect(mx0, my0, magW, magH * 0.42);

    // Subtle brushed pole-face edge highlights on left & right ends
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(mx0, my0, 3 * s, magH);
    ctx.fillStyle = 'rgba(0, 15, 35, 0.14)';
    ctx.fillRect(mx0 + magW - 3 * s, my0, 3 * s, magH);

    // Chamfered center divider seam
    ctx.fillStyle = 'rgba(0, 20, 45, 0.42)';
    ctx.fillRect(magX - 1 * s, my0, 1.4 * s, magH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(magX + 0.4 * s, my0, 1 * s, magH);
    ctx.restore();

    // Crisp Oxford-blue outer frame
    ctx.strokeStyle = LAB.COLORS.oxford;
    ctx.lineWidth = 2;
    LAB.roundRect(ctx, mx0, my0, magW, magH, rad);
    ctx.stroke();

    // Crisp N and S pole markings with subtle engraved drop shadow
    LAB.label(ctx, 'N', magX - magW * 0.25, cy + 1.5, { size: 16 * s, color: 'rgba(0,0,0,0.28)', weight: 800 });
    LAB.label(ctx, 'N', magX - magW * 0.25, cy + 0.5, { size: 16 * s, color: '#fff', weight: 800 });
    LAB.label(ctx, 'S', magX + magW * 0.25, cy + 1.5, { size: 16 * s, color: 'rgba(0,0,0,0.28)', weight: 800 });
    LAB.label(ctx, 'S', magX + magW * 0.25, cy + 0.5, { size: 16 * s, color: '#fff', weight: 800 });
    ctx.restore();
  }

  function frame(dt) {
    var ctx = st.ctx;
    s = LAB.scale(st);
    ctx.clearRect(0, 0, st.w, st.h);

    var it = current();
    if (state === 'testing') {
      anim = Math.min(1, anim + dt * 1.35);
      if (anim >= 1) {
        state = 'done';
        var isCorrect = (pred === 'magnetic') === it.magnetic;
        if (isCorrect) correctCount++;
        records.push({ item: it, pred: pred, correct: isCorrect });
        updateUI();
      }
    }

    var cy = Math.max(104, st.h * 0.42);
    var standX = st.w * 0.30;
    var tableY = cy + 40 * s;
    var benchH = 44 * s;
    var standTopY = tableY - 18 * s;
    var sc = s * 1.24;

    // Compact lab bench strip
    ctx.save();
    var benchG = ctx.createLinearGradient(0, tableY, 0, tableY + benchH);
    benchG.addColorStop(0, '#f1f5fb');
    benchG.addColorStop(1, '#e6edf6');
    ctx.fillStyle = benchG;
    ctx.fillRect(0, tableY, st.w, benchH);
    ctx.strokeStyle = LAB.COLORS.line; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, tableY); ctx.lineTo(st.w, tableY);
    ctx.moveTo(0, tableY + benchH); ctx.lineTo(st.w, tableY + benchH);
    ctx.stroke();

    // Chamfered lab test stand pedestal
    var standW = 148 * s, standH = 18 * s;
    ctx.shadowColor = 'rgba(0, 33, 71, 0.12)';
    ctx.shadowBlur = 8 * s;
    ctx.shadowOffsetY = 2 * s;
    var stG = ctx.createLinearGradient(0, standTopY, 0, tableY);
    stG.addColorStop(0, '#f8fbff');
    stG.addColorStop(0.32, '#e8eff8');
    stG.addColorStop(1, '#d5e0ee');
    ctx.fillStyle = stG;
    LAB.roundRect(ctx, standX - standW / 2, standTopY, standW, standH, 6 * s);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#becde0'; ctx.lineWidth = 1.5;
    ctx.stroke();
    // Crisp top bevel rim on stand
    ctx.beginPath();
    ctx.moveTo(standX - standW / 2 + 6 * s, standTopY + 1.5 * s);
    ctx.lineTo(standX + standW / 2 - 6 * s, standTopY + 1.5 * s);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Magnet animation positions
    var magStartX = st.w * 0.78;
    var magCloseX = standX + 122 * s;
    var ease = anim < 0.5 ? 2 * anim * anim : 1 - Math.pow(-2 * anim + 2, 2) / 2;
    var magX = magStartX + (magCloseX - magStartX) * ease;
    var magW = 118 * s, magH = 38 * s;

    // Object resting position on top of stand; lifts and snaps smoothly to N pole if magnetic
    var restY = standTopY - it.bottomY * sc - 1 * s;
    var objX = standX, objY = restY;
    var snapEase = 0;
    if (it.magnetic && anim > 0.55) {
      var snap = Math.min(1, (anim - 0.55) / 0.35);
      snapEase = 1 - Math.pow(1 - snap, 3);
      var targetX = magX - magW * 0.5 - it.rightX * sc - 0.5 * s;
      objX = standX + (targetX - standX) * snapEase;
      objY = restY + (cy - restY) * snapEase;
    }

    // Soft elliptical contact shadow on the test stand (fades as object lifts off)
    if (1 - snapEase > 0.02) {
      ctx.save();
      ctx.globalAlpha = 0.22 * (1 - snapEase);
      ctx.fillStyle = '#002147';
      ctx.beginPath();
      ctx.ellipse(standX, standTopY + 1.5 * s, it.shadowW * sc * 0.92, 3.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw attraction lines while pulling across the gap (fade out cleanly on contact)
    var gapStart = objX + it.rightX * sc + 3 * s;
    var gapEnd = magX - magW * 0.5 - 3 * s;
    if (it.magnetic && anim > 0.35 && gapEnd - gapStart > 12 * s) {
      var pullAlpha = Math.min(1, (gapEnd - gapStart) / (28 * s));
      ctx.save();
      ctx.globalAlpha = pullAlpha;
      LAB.dashed(ctx, gapStart, objY, gapEnd, cy, LAB.COLORS.pos, 2);
      LAB.arrow(ctx, gapStart + 4 * s, (objY + cy) * 0.5 - 14 * s, Math.max(8, gapEnd - gapStart - 10 * s), 0, LAB.COLORS.pos, 2.4);
      ctx.restore();
    }

    // Draw object
    drawItem(ctx, it.id, objX, objY, sc);
    LAB.label(ctx, it.name, standX, tableY + 17 * s, { size: 13.5 * s, color: LAB.COLORS.oxford, weight: 700 });
    LAB.label(ctx, 'Test stand', standX, tableY + 34 * s, { size: 11 * s, color: LAB.COLORS.muted });

    // Draw bar magnet
    drawMagnet(ctx, magX, cy, magW, magH, s);

    // Result pill on canvas once tested
    if (state === 'done') {
      var pillText = it.magnetic ? 'ATTRACTED — MAGNETIC' : 'NO PULL — NON-MAGNETIC';
      var pillBg = it.magnetic ? LAB.COLORS.pos : LAB.COLORS.oxford;
      LAB.pill(ctx, pillText, st.w * 0.5, Math.max(68, cy - 82 * s), { bg: pillBg, color: '#fff', size: 12.5 });
    }

    // On-canvas prediction buttons (Magnetic / Non-magnetic)
    var btns = predButtonsRects();
    var locked = state !== 'idle';
    LAB.label(ctx, 'Your prediction:', st.w * 0.5, btns[0].y - 16 * s, { size: 12.5 * s, color: LAB.COLORS.oxford, weight: 700 });
    btns.forEach(function (b) {
      var active = pred === b.v;
      var hovered = !locked && hoverBtn === b.v;
      ctx.save();
      if (locked) ctx.globalAlpha = active ? 0.85 : 0.48;
      if (active) {
        ctx.shadowColor = 'rgba(0,33,71,.24)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
      }
      ctx.fillStyle = active ? LAB.COLORS.oxford : (hovered ? '#eef3fa' : '#ffffff');
      LAB.roundRect(ctx, b.x, b.y, b.w, b.h, 11 * s);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = active ? LAB.COLORS.oxford : (hovered ? LAB.COLORS.oxford : LAB.COLORS.line);
      ctx.lineWidth = active || hovered ? 2 : 1.5;
      ctx.stroke();
      LAB.label(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5, {
        size: 13.5 * s,
        color: active ? '#ffffff' : LAB.COLORS.oxford,
        weight: 700,
      });
      ctx.restore();
    });
  }

  LAB.register('sort', {
    init: function () {
      var canvas = LAB.$('c-sort');
      st = LAB.canvas(canvas, function (x) { st = x; });
      LAB.$('s-test').addEventListener('click', startTest);
      LAB.$('s-next').addEventListener('click', nextObject);
      LAB.$('s-reset').addEventListener('click', resetAll);

      function canvasPos(ev) {
        var r = canvas.getBoundingClientRect();
        return { x: ev.clientX - r.left, y: ev.clientY - r.top };
      }
      canvas.addEventListener('pointermove', function (ev) {
        var hit = state === 'idle' ? hitPredButton(canvasPos(ev)) : null;
        hoverBtn = hit;
        canvas.style.cursor = hit ? 'pointer' : 'default';
      });
      canvas.addEventListener('pointerleave', function () {
        hoverBtn = null;
        canvas.style.cursor = 'default';
      });
      canvas.addEventListener('pointerdown', function (ev) {
        if (state !== 'idle') return;
        var hit = hitPredButton(canvasPos(ev));
        if (hit) {
          pred = hit;
          updateUI();
        }
      });

      updateUI();
    },
    frame: function (dt) { if (st && st.w) frame(dt); },
    show: function () { st.resize(); },
  });
})();
