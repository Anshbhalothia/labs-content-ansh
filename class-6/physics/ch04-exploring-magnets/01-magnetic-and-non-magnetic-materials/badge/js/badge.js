/* Badge: Magnet Detective — horseshoe magnet attracting iron spheres (Class 6 Physics · Ch 4 Topic 1). */
BADGE.create({
  title: 'MAGNETIC MATERIALS',
  class: 6,
  subject: 'PHYSICS',
  chapter: 4,
  topic: 1,
  backLines: ['Magnetic and', 'Non-Magnetic'],
  formula: 'Fe · Ni · Co',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 45;

    // Curved U-shaped (horseshoe) magnet body in gold/crimson/blue
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineWidth = 64;

    // Left (North) half of the U-curve
    ctx.strokeStyle = p.pos;
    ctx.beginPath();
    ctx.moveTo(C - 135, cy - 115);
    ctx.lineTo(C - 135, cy + 5);
    ctx.arc(C, cy + 5, 135, Math.PI, Math.PI / 2, true);
    ctx.stroke();

    // Right (South) half of the U-curve
    ctx.strokeStyle = p.neg;
    ctx.beginPath();
    ctx.moveTo(C + 135, cy - 115);
    ctx.lineTo(C + 135, cy + 5);
    ctx.arc(C, cy + 5, 135, 0, Math.PI / 2, false);
    ctx.stroke();

    // Bright metallic pole tips
    ctx.fillStyle = p.white;
    ctx.fillRect(C - 167, cy - 155, 64, 44);
    ctx.fillRect(C + 103, cy - 155, 64, 44);

    // Pole letters N and S
    H.text('N', C - 135, cy - 55, 52, p.white, false);
    H.text('S', C + 135, cy - 55, 52, p.white, false);

    // Field / attraction arcs above the poles
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 8;
    ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.moveTo(C - 135, cy - 170);
    ctx.quadraticCurveTo(C, cy - 235, C + 135, cy - 170);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Attracted magnetic spheres pulled toward the poles
    H.sphere(C, cy - 175, 28, 0);
    H.sphere(C - 55, cy - 150, 20, 0);
    H.sphere(C + 55, cy - 150, 20, 0);
  },
});
