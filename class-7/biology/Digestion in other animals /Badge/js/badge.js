/* Digestion in Other Animals — ruminant digestion and amoeba. */
BADGE.create({
  title: 'DIGESTION IN OTHER ANIMALS', class: 7, subject: 'BIOLOGY', chapter: 2, topic: 2,
  backLines: ['Ruminants & Amoeba', 'Food to Nutrients'],
  formula: 'CUD → DIGESTION', particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C;
    // Cow head: a grass-eating ruminant.
    ctx.save(); ctx.fillStyle = '#f5f0df'; ctx.strokeStyle = p.line; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.ellipse(C, 280, 112, 88, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C - 112, 225, 35, 65, -0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C + 112, 225, 35, 65, 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#292929'; ctx.beginPath(); ctx.arc(C - 42, 270, 12, 0, Math.PI * 2); ctx.arc(C + 42, 270, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9a6a0'; ctx.beginPath(); ctx.ellipse(C, 326, 58, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7b4b38'; ctx.beginPath(); ctx.ellipse(C - 67, 315, 28, 17, -0.3, 0, Math.PI * 2); ctx.ellipse(C + 62, 230, 27, 20, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    // Oesophagus and four stomach chambers.
    H.line([[C, 375], [C, 440], [C - 90, 485]], p.white, 18);
    ctx.strokeStyle = p.line; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(C - 90, 485); ctx.bezierCurveTo(C - 205, 420, C - 215, 575, C - 105, 602); ctx.bezierCurveTo(C - 45, 620, C - 28, 555, C - 90, 485); ctx.fillStyle = '#2c8f72'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C + 18, 520, 78, 62, -0.3, 0, Math.PI * 2); ctx.fillStyle = '#d68a43'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C + 112, 505, 50, 73, 0.35, 0, Math.PI * 2); ctx.fillStyle = '#e5bd52'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C + 75, 615, 90, 48, 0.15, 0, Math.PI * 2); ctx.fillStyle = '#c85d57'; ctx.fill(); ctx.stroke();

    // Intestinal loop.
    ctx.strokeStyle = '#f4c76a'; ctx.lineWidth = 24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(C + 90, 665); ctx.bezierCurveTo(C + 205, 690, C + 190, 770, C + 75, 760); ctx.bezierCurveTo(C - 45, 750, C - 70, 700, C + 10, 700); ctx.bezierCurveTo(C + 95, 700, C + 105, 745, C + 35, 748); ctx.stroke();
    H.text('RUMEN', C - 130, 535, 27, p.white); H.text('RETICULUM', C + 18, 520, 22, p.white);
    H.text('OMASUM', C + 115, 505, 21, p.text); H.text('ABOMASUM', C + 78, 620, 22, p.white);
    H.text('INTESTINE', C + 25, 795, 25, p.text);
    H.arrow(C - 120, 475, C - 45, 390, p.pos, 12); H.text('CUD', C - 170, 420, 28, p.line);

    // Amoeba inset: pseudopodia engulf a food particle; food vacuole inside.
    ctx.save(); ctx.fillStyle = '#173f78'; ctx.strokeStyle = p.line; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(C + 175, 335); ctx.quadraticCurveTo(C + 230, 280, C + 255, 330); ctx.quadraticCurveTo(C + 300, 365, C + 255, 405); ctx.quadraticCurveTo(C + 225, 455, C + 175, 410); ctx.quadraticCurveTo(C + 130, 390, C + 175, 335); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f3cf65'; ctx.beginPath(); ctx.arc(C + 222, 370, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.pos; ctx.beginPath(); ctx.arc(C + 285, 300, 15, 0, Math.PI * 2); ctx.fill();
    H.arrow(C + 275, 315, C + 248, 340, p.pos, 8); H.text('AMOEBA', C + 220, 455, 25, p.white); ctx.restore();
  }
});
