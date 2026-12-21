/* Badge: Transport for Water and Minerals — roots, xylem and upward transport. */
BADGE.create({
  title: 'TRANSPORT OF WATER & MINERALS',
  class: 7,
  subject: 'BIOLOGY',
  chapter: 10,
  topic: 2,
  backLines: ['Root Uptake', 'Xylem Transport'],
  formula: 'Roots → Xylem → Leaves',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 42;

    // Soil line and root zone
    ctx.strokeStyle = p.line; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(C - 205, cy + 175); ctx.lineTo(C + 205, cy + 175); ctx.stroke();
    ctx.strokeStyle = p.neg; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(C, cy + 120); ctx.lineTo(C, cy + 205);
    ctx.moveTo(C, cy + 165); ctx.lineTo(C - 75, cy + 225);
    ctx.moveTo(C, cy + 165); ctx.lineTo(C + 75, cy + 225);
    ctx.moveTo(C - 35, cy + 195); ctx.lineTo(C - 115, cy + 245);
    ctx.moveTo(C + 35, cy + 195); ctx.lineTo(C + 115, cy + 245);
    ctx.stroke();

    // Stem with xylem vessel
    ctx.strokeStyle = p.white; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.moveTo(C, cy + 135); ctx.lineTo(C, cy - 145); ctx.stroke();
    ctx.strokeStyle = p.pos; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(C, cy + 145); ctx.lineTo(C, cy - 145); ctx.stroke();

    // Leaves
    ctx.fillStyle = p.neg; ctx.strokeStyle = p.line; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(C - 83, cy - 115, 82, 39, -0.48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C + 83, cy - 155, 82, 39, 0.48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    H.line([[C - 145, cy - 145], [C - 30, cy - 85]], p.white, 5);
    H.line([[C + 30, cy - 185], [C + 145, cy - 125]], p.white, 5);

    // Upward water/mineral arrows along stem
    ctx.strokeStyle = p.pos; ctx.lineWidth = 8; ctx.lineCap = 'round';
    [-1, 1].forEach(function (s) {
      var x = C + s * 24;
      ctx.beginPath(); ctx.moveTo(x, cy + 85); ctx.lineTo(x, cy - 65); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 13, cy - 48); ctx.lineTo(x, cy - 68); ctx.lineTo(x + 13, cy - 48); ctx.stroke();
    });

    // Water droplets and mineral dots near roots
    H.sphere(C - 145, cy + 205, 13, 0);
    H.sphere(C + 145, cy + 205, 13, 0);
    H.sphere(C - 92, cy + 238, 9, 0);
    H.sphere(C + 95, cy + 238, 9, 0);
    H.text('H₂O', C - 145, cy + 150, 27, p.white, false);
    H.text('MINERALS', C + 145, cy + 150, 22, p.white, false);
  }
});
