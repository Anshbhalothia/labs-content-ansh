/* Badge: Gas Exchange Through Leaves — stomata, guard cells and diffusion of gases. */
BADGE.create({
  title: 'GAS EXCHANGE THROUGH LEAVES',
  class: 7,
  subject: 'BIOLOGY',
  chapter: 9,
  topic: 6,
  backLines: ['Stomata &', 'Gas Exchange'],
  formula: 'CO₂ in  •  O₂ out',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 28;

    // Leaf outline
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(C, cy + 205);
    ctx.bezierCurveTo(C - 230, cy + 85, C - 225, cy - 180, C, cy - 215);
    ctx.bezierCurveTo(C + 225, cy - 180, C + 230, cy + 85, C, cy + 205);
    ctx.closePath();
    ctx.fillStyle = '#2d8a4b';
    ctx.fill();
    ctx.lineWidth = 13;
    ctx.strokeStyle = p.line;
    ctx.stroke();

    // Midrib and veins
    H.line([[C, cy + 185], [C, cy - 190]], '#d9efad', 13);
    [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(v, i) {
      var yy = cy + (i < 2 ? -95 : 85);
      H.line([[C, yy], [C + v[0] * 135, yy + v[1] * 55]], '#c7e99b', 8);
    });

    // Stomatal pore and guard cells (magnified inset at lower-right)
    ctx.fillStyle = '#173f2b';
    ctx.beginPath();
    ctx.ellipse(C + 85, cy + 105, 22, 65, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b9e28b';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(C + 48, cy + 105, 31, 65, 0.25, 0.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(C + 122, cy + 105, 31, 65, 0.25, Math.PI + 0.2, Math.PI * 2.8);
    ctx.stroke();
    ctx.restore();

    // Gas movement arrows
    H.arrow(C - 245, cy - 80, C - 125, cy - 80, p.neg, 13);
    H.text('CO₂', C - 230, cy - 125, 43, p.white, false);
    H.arrow(C + 125, cy - 25, C + 245, cy - 25, p.pos, 13);
    H.text('O₂', C + 235, cy - 75, 43, p.white, false);
    H.arrow(C + 10, cy + 235, C + 10, cy + 155, p.line, 10);
    H.text('WATER VAPOUR', C - 5, cy + 260, 30, p.white, false);
  }
});
