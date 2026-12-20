/* How Plants Grow — seed germination and the growth of a young plant. */
BADGE.create({
  title: 'HOW PLANTS GROW', class: 7, subject: 'BIOLOGY', chapter: 1, topic: 1,
  backLines: ['Seed Germination', 'Roots, Stem & Leaves'],
  formula: 'SEED → SEEDLING', particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C;

    // Sun and sunlight rays.
    ctx.save();
    ctx.fillStyle = '#f6c94d'; ctx.strokeStyle = p.line; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(C + 205, 235, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      H.line([[C + 205 + Math.cos(a) * 68, 235 + Math.sin(a) * 68], [C + 205 + Math.cos(a) * 92, 235 + Math.sin(a) * 92]], p.line, 9);
    }
    ctx.restore();

    // Soil bed.
    ctx.save(); ctx.fillStyle = '#80502d'; ctx.strokeStyle = p.line; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(C - 245, 610); ctx.quadraticCurveTo(C, 565, C + 245, 610); ctx.lineTo(C + 245, 700); ctx.lineTo(C - 245, 700); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#bd8a50'; ctx.lineWidth = 8;
    [[-175,650],[-95,680],[35,650],[150,675]].forEach(function(q){ctx.beginPath();ctx.arc(C+q[0],q[1],8,0,Math.PI*2);ctx.stroke();});
    ctx.restore();

    // Main young plant: stem and two leaves.
    H.line([[C, 610], [C - 5, 485], [C + 2, 370], [C + 12, 300]], '#5a9c45', 25);
    ctx.save(); ctx.fillStyle = '#4eaa55'; ctx.strokeStyle = p.line; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(C, 430); ctx.quadraticCurveTo(C - 165, 330, C - 185, 395); ctx.quadraticCurveTo(C - 120, 490, C, 445); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C + 2, 385); ctx.quadraticCurveTo(C + 120, 270, C + 185, 325); ctx.quadraticCurveTo(C + 160, 415, C + 2, 400); ctx.closePath(); ctx.fill(); ctx.stroke();
    H.line([[C - 8, 440], [C - 135, 405]], '#d7ef9b', 7);
    H.line([[C + 8, 395], [C + 135, 340]], '#d7ef9b', 7);
    ctx.restore();

    // Root system beneath the soil.
    ctx.save(); ctx.strokeStyle = '#e6c58a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(C, 610); ctx.bezierCurveTo(C - 15, 680, C + 5, 735, C - 12, 790); ctx.stroke();
    [[-12,680,-90,735],[-5,705,75,755],[-10,740,-70,800],[-8,665,70,700]].forEach(function(r){
      ctx.beginPath(); ctx.moveTo(C+r[0],r[1]); ctx.quadraticCurveTo(C+r[2]*0.45,r[1]+25,C+r[2],r[3]); ctx.stroke();
    });
    ctx.restore();

    // Seed and germination stages arranged along the left side.
    ctx.save(); ctx.fillStyle = '#bd7b32'; ctx.strokeStyle = p.line; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(C - 190, 515, 42, 27, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2d18a'; ctx.beginPath(); ctx.ellipse(C - 183, 515, 12, 17, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Water droplets and growth arrows.
    ctx.save(); ctx.fillStyle = '#4da9e8'; ctx.strokeStyle = p.white; ctx.lineWidth = 5;
    [[-165,280],[-125,315],[-205,350]].forEach(function(q){
      ctx.beginPath(); ctx.moveTo(C+q[0],q[1]-20); ctx.quadraticCurveTo(C+q[0]+23,q[1]+8,C+q[0],q[1]+22); ctx.quadraticCurveTo(C+q[0]-23,q[1]+8,C+q[0],q[1]-20); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
    H.arrow(C - 150, 545, C - 80, 585, p.pos, 10);
    H.arrow(C + 90, 545, C + 115, 465, p.pos, 10);

    // Clear educational labels.
    H.text('SUNLIGHT', C + 190, 145, 22, p.text);
    H.text('LEAVES', C + 175, 390, 24, p.white);
    H.text('STEM', C + 75, 500, 24, p.white);
    H.text('SOIL', C + 190, 635, 23, p.white);
    H.text('ROOTS', C + 95, 770, 24, p.text);
    H.text('SEED', C - 195, 570, 24, p.text);
    H.text('WATER', C - 170, 240, 22, p.text);
  }
});
