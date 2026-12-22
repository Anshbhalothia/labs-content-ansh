/* Badge: Compass Maker — cork & magnetised needle floating in a bowl of water (Class 6 Physics · Ch 4 Topic 5). */
BADGE.create({
  title: 'MAKING YOUR OWN MAGNET',
  class: 6,
  subject: 'PHYSICS',
  chapter: 4,
  topic: 5,
  backLines: ['Homemade', 'Magnetic Compass'],
  formula: '30 Strokes → N–S',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 45;
    // Water bowl circle + ripple
    ctx.strokeStyle = p.neg; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(C, cy, 185, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = p.line; ctx.lineWidth = 6; ctx.setLineDash([16, 14]);
    ctx.beginPath(); ctx.arc(C, cy, 138, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // Cork disc in center
    H.sphere(C, cy, 62, 0);

    // Magnetised sewing needle across the cork
    H.line([[C, cy + 165], [C, cy - 150]], p.white, 18);
    // Red North tip
    ctx.fillStyle = p.pos;
    ctx.beginPath();
    ctx.moveTo(C, cy - 185);
    ctx.lineTo(C + 24, cy - 125);
    ctx.lineTo(C - 24, cy - 125);
    ctx.closePath();
    ctx.fill();

    // Small N label at top
    H.text('N', C, cy - 220, 52, p.pos, false);
  },
});
