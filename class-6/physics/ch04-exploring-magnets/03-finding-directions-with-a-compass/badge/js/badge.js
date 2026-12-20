/* Badge: North-South Navigator — compass rose with N–S needle (Class 6 Physics · Ch 4 Topic 3). */
BADGE.create({
  title: 'FINDING DIRECTIONS',
  class: 6,
  subject: 'PHYSICS',
  chapter: 4,
  topic: 3,
  backLines: ['Finding Directions', 'with a Magnet'],
  formula: 'N — S',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 45;
    // Outer compass ring
    ctx.strokeStyle = p.line; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(C, cy, 185, 0, Math.PI * 2); ctx.stroke();

    // Cardinal lines
    H.line([[C - 185, cy], [C - 135, cy]], p.line, 8);
    H.line([[C + 135, cy], [C + 185, cy]], p.line, 8);
    H.text('E', C + 108, cy + 2, 42, p.white, false);
    H.text('W', C - 108, cy + 2, 42, p.white, false);

    // Compass needle: red North half pointing up, blue South half pointing down
    ctx.fillStyle = p.pos;
    ctx.beginPath(); ctx.moveTo(C, cy - 165); ctx.lineTo(C + 42, cy); ctx.lineTo(C - 42, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.neg;
    ctx.beginPath(); ctx.moveTo(C, cy + 165); ctx.lineTo(C + 42, cy); ctx.lineTo(C - 42, cy); ctx.closePath(); ctx.fill();

    // Pivot bead
    H.sphere(C, cy, 24, 0);
    H.text('N', C, cy - 218, 56, p.pos, false);
  },
});
