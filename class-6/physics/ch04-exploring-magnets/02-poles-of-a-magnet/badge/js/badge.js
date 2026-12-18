/* Badge: Pole Finder — bar magnet with iron filings clustered densely at both poles (Class 6 Physics · Ch 4 Topic 2). */
BADGE.create({
  title: 'POLES OF A MAGNET',
  class: 6,
  subject: 'PHYSICS',
  chapter: 4,
  topic: 2,
  backLines: ['Poles of', 'a Magnet'],
  formula: 'North · South',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 45;
    // Bar magnet
    ctx.fillStyle = p.pos;
    ctx.fillRect(C - 210, cy - 52, 210, 104);
    ctx.fillStyle = p.neg;
    ctx.fillRect(C, cy - 52, 210, 104);
    ctx.strokeStyle = p.white; ctx.lineWidth = 8;
    ctx.strokeRect(C - 210, cy - 52, 420, 104);
    H.text('N', C - 110, cy + 4, 68, p.white, false);
    H.text('S', C + 110, cy + 4, 68, p.white, false);

    // Radiating iron filing tufts concentrated at both ends
    var angles = [-1.2, -0.7, -0.25, 0.25, 0.7, 1.2];
    angles.forEach(function (a) {
      var lx = C - 210 - Math.cos(a) * 85, ly = cy + Math.sin(a) * 85;
      H.line([[C - 216, cy + Math.sin(a) * 28], [lx, ly]], p.line, 10);
      var rx = C + 210 + Math.cos(a) * 85, ry = cy + Math.sin(a) * 85;
      H.line([[C + 216, cy + Math.sin(a) * 28], [rx, ry]], p.line, 10);
    });
    H.sphere(C - 245, cy - 65, 16, 0);
    H.sphere(C - 245, cy + 65, 16, 0);
    H.sphere(C + 245, cy - 65, 16, 0);
    H.sphere(C + 245, cy + 65, 16, 0);
  },
});
