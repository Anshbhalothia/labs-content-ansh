/* Badge: Pole Matcher — two magnets showing unlike poles attract & like poles repel (Class 6 Physics · Ch 4 Topic 4). */
BADGE.create({
  title: 'ATTRACTION & REPULSION',
  class: 6,
  subject: 'PHYSICS',
  chapter: 4,
  topic: 4,
  backLines: ['Attraction and', 'Repulsion'],
  formula: 'N↔N Repel · N→←S',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, topY = C - 120, botY = C + 35;

    // Top row: N facing N (repelling arrows pointing outward)
    ctx.fillStyle = p.neg; ctx.fillRect(C - 265, topY - 34, 85, 68);
    ctx.fillStyle = p.pos; ctx.fillRect(C - 180, topY - 34, 85, 68);
    ctx.fillStyle = p.pos; ctx.fillRect(C + 95, topY - 34, 85, 68);
    ctx.fillStyle = p.neg; ctx.fillRect(C + 180, topY - 34, 85, 68);
    H.text('N', C - 138, topY + 2, 46, p.white, false);
    H.text('N', C + 138, topY + 2, 46, p.white, false);
    H.arrow(C - 14, topY, C - 82, topY, p.line, 12);
    H.arrow(C + 14, topY, C + 82, topY, p.line, 12);

    // Bottom row: N facing S (attracting arrows pointing inward)
    ctx.fillStyle = p.neg; ctx.fillRect(C - 265, botY - 34, 85, 68);
    ctx.fillStyle = p.pos; ctx.fillRect(C - 180, botY - 34, 85, 68);
    ctx.fillStyle = p.neg; ctx.fillRect(C + 95, botY - 34, 85, 68);
    ctx.fillStyle = p.pos; ctx.fillRect(C + 180, botY - 34, 85, 68);
    H.text('N', C - 138, botY + 2, 46, p.white, false);
    H.text('S', C + 138, botY + 2, 46, p.white, false);
    H.arrow(C - 86, botY, C - 10, botY, p.line, 12);
    H.arrow(C + 86, botY, C + 10, botY, p.line, 12);
  },
});
