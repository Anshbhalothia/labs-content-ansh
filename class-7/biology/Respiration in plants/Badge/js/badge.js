/* Badge: Respiration in Plants — cellular energy release and gas exchange. */
BADGE.create({
  title: 'RESPIRATION IN PLANTS',
  class: 7,
  subject: 'BIOLOGY',
  chapter: 10,
  topic: 3,
  backLines: ['Gas Exchange', 'Energy Release'],
  formula: 'Glucose + O₂ → Energy',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 42;

    // Stylized leaf
    ctx.fillStyle = p.neg; ctx.strokeStyle = p.line; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(C - 165, cy + 65);
    ctx.bezierCurveTo(C - 175, cy - 95, C + 40, cy - 205, C + 170, cy - 150);
    ctx.bezierCurveTo(C + 185, cy + 5, C + 20, cy + 150, C - 165, cy + 65);
    ctx.fill(); ctx.stroke();
    H.line([[C - 165, cy + 65], [C + 160, cy - 150]], p.white, 8);
    H.line([[C - 60, cy + 0], [C - 95, cy - 85]], p.white, 5);
    H.line([[C + 10, cy - 45], [C + 45, cy - 145]], p.white, 5);
    H.line([[C + 35, cy - 75], [C + 115, cy - 50]], p.white, 5);
    H.line([[C - 5, cy + 5], [C + 65, cy + 35]], p.white, 5);

    // Oxygen entering the leaf
    ctx.strokeStyle = p.pos; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(C - 205, cy - 115); ctx.lineTo(C - 145, cy - 75); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C - 164, cy - 93); ctx.lineTo(C - 142, cy - 74); ctx.lineTo(C - 170, cy - 72); ctx.stroke();
    H.text('O₂', C - 205, cy - 150, 30, p.white, true);

    // Carbon dioxide leaving the leaf
    ctx.strokeStyle = p.neg; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(C + 145, cy + 5); ctx.lineTo(C + 205, cy + 45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C + 181, cy + 15); ctx.lineTo(C + 207, cy + 46); ctx.lineTo(C + 176, cy + 39); ctx.stroke();
    H.text('CO₂', C + 185, cy + 85, 28, p.white, true);

    // Energy symbol at the center of the leaf
    ctx.fillStyle = p.pos; ctx.strokeStyle = p.white; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(C + 10, cy - 35); ctx.lineTo(C - 25, cy + 25);
    ctx.lineTo(C + 8, cy + 25); ctx.lineTo(C - 8, cy + 80);
    ctx.lineTo(C + 55, cy + 5); ctx.lineTo(C + 20, cy + 5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    H.text('ENERGY', C + 5, cy + 120, 24, p.white, true);
  }
});
