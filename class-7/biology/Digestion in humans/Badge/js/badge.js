/* Badge: Digestion in Humans — the alimentary canal and accessory digestive organs. */
BADGE.create({
  title: 'DIGESTION IN HUMANS',
  class: 7,
  subject: 'BIOLOGY',
  chapter: 9,
  topic: 1,
  backLines: ['Human', 'Digestive System'],
  formula: 'Food → Nutrients',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C;

    // A subtle human-body silhouette behind the digestive organs.
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.strokeStyle = p.white;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(C - 95, 220);
    ctx.quadraticCurveTo(C, 175, C + 95, 220);
    ctx.lineTo(C + 125, 350);
    ctx.quadraticCurveTo(C + 135, 390, C + 95, 410);
    ctx.lineTo(C + 78, 650);
    ctx.lineTo(C - 78, 650);
    ctx.lineTo(C - 95, 410);
    ctx.quadraticCurveTo(C - 135, 390, C - 125, 350);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Mouth and pharynx.
    ctx.strokeStyle = p.pos;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(C - 2, 238);
    ctx.quadraticCurveTo(C + 25, 250, C + 2, 266);
    ctx.stroke();
    H.text('MOUTH', C + 118, 245, 25, p.white);

    // Oesophagus: a clear tube from throat to stomach.
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(C, 275);
    ctx.bezierCurveTo(C - 10, 315, C + 12, 345, C + 5, 385);
    ctx.stroke();
    ctx.strokeStyle = p.white;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(C, 280);
    ctx.bezierCurveTo(C - 8, 315, C + 14, 345, C + 6, 380);
    ctx.stroke();
    H.text('OESOPHAGUS', C - 142, 325, 24, p.white);

    // Liver, shown above and to the viewer's left of the stomach.
    ctx.fillStyle = p.pos;
    ctx.beginPath();
    ctx.moveTo(C - 155, 385);
    ctx.bezierCurveTo(C - 115, 345, C - 40, 350, C - 18, 390);
    ctx.bezierCurveTo(C - 28, 430, C - 100, 448, C - 160, 420);
    ctx.quadraticCurveTo(C - 180, 405, C - 155, 385);
    ctx.fill();
    ctx.strokeStyle = p.white;
    ctx.lineWidth = 5;
    ctx.stroke();
    H.text('LIVER', C - 155, 465, 25, p.white);

    // Stomach.
    ctx.fillStyle = p.neg;
    ctx.strokeStyle = p.white;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(C + 10, 382);
    ctx.bezierCurveTo(C + 70, 350, C + 120, 385, C + 105, 435);
    ctx.bezierCurveTo(C + 95, 470, C + 55, 500, C + 15, 482);
    ctx.bezierCurveTo(C - 18, 468, C - 28, 430, C + 10, 382);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    H.text('STOMACH', C + 150, 415, 25, p.white);

    // Pancreas beneath the stomach.
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(C - 75, 495);
    ctx.bezierCurveTo(C - 20, 475, C + 35, 510, C + 90, 490);
    ctx.stroke();
    H.text('PANCREAS', C + 150, 510, 23, p.white);

    // Large intestine: outer frame.
    ctx.strokeStyle = p.pos;
    ctx.lineWidth = 32;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(C - 105, 535);
    ctx.lineTo(C - 105, 605);
    ctx.quadraticCurveTo(C - 105, 635, C - 70, 635);
    ctx.lineTo(C + 72, 635);
    ctx.quadraticCurveTo(C + 105, 635, C + 105, 605);
    ctx.lineTo(C + 105, 535);
    ctx.stroke();

    // Haustral marks on large intestine.
    ctx.strokeStyle = p.white;
    ctx.lineWidth = 5;
    [[-105,555],[-105,585],[-72,635],[-25,635],[25,635],[72,635],[105,585],[105,555]].forEach(function(q) {
      ctx.beginPath();
      if (q[0] === -105 || q[0] === 105) {
        ctx.moveTo(C + q[0] - 13, q[1]); ctx.lineTo(C + q[0] + 13, q[1]);
      } else {
        ctx.moveTo(C + q[0], q[1] - 13); ctx.lineTo(C + q[0], q[1] + 13);
      }
      ctx.stroke();
    });

    // Small intestine: coiled loops inside the large intestine.
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(C - 72, 548);
    ctx.bezierCurveTo(C - 35, 520, C + 25, 570, C + 65, 545);
    ctx.bezierCurveTo(C + 90, 565, C + 50, 590, C + 15, 575);
    ctx.bezierCurveTo(C - 20, 560, C - 55, 600, C - 72, 578);
    ctx.bezierCurveTo(C - 55, 555, C - 15, 555, C + 12, 590);
    ctx.stroke();
    H.text('SMALL INTESTINE', C, 680, 23, p.white);

    // Direction arrows indicate the route food follows.
    H.arrow(C + 35, 300, C + 35, 345, p.line, 8);
    H.arrow(C + 130, 450, C + 100, 470, p.line, 8);
    H.arrow(C - 140, 505, C - 115, 535, p.line, 8);
  }
});
