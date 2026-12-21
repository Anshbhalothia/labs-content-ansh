/* Photosynthesis Lab — sunlight, chlorophyll, carbon dioxide and water produce glucose and oxygen. */
BADGE.create({
  title: 'PHOTOSYNTHESIS LAB', class: 7, subject: 'BIOLOGY', chapter: 1, topic: 2,
  backLines: ['How Plants Make Food', 'Light + Chlorophyll'],
  formula: 'CO₂ + H₂O → FOOD + O₂', particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C;

    // Sun and light rays entering the leaf.
    ctx.save();
    ctx.fillStyle = '#f6c94d'; ctx.strokeStyle = p.line; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(C + 195, 205, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      H.line([[C + 195 + Math.cos(a) * 63, 205 + Math.sin(a) * 63], [C + 195 + Math.cos(a) * 88, 205 + Math.sin(a) * 88]], p.line, 8);
    }
    ctx.restore();
    H.arrow(C + 150, 275, C + 75, 365, '#e6b83f', 13);

    // Large green leaf with midrib and veins.
    ctx.save();
    ctx.fillStyle = '#319653'; ctx.strokeStyle = p.line; ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(C - 205, 505);
    ctx.bezierCurveTo(C - 145, 285, C + 125, 270, C + 225, 405);
    ctx.bezierCurveTo(C + 145, 625, C - 90, 665, C - 205, 505);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    H.line([[C - 205, 505], [C + 205, 405]], '#d8efad', 12);
    [[-125,420,-95,350],[-60,455,-5,340],[15,455,95,345],[85,435,165,365],[-115,520,-45,610],[-25,495,45,605],[70,470,130,555]].forEach(function(v){
      H.line([[C+v[0],v[1]],[C+v[2],v[3]]], '#b9e39b', 7);
    });
    ctx.restore();

    // Carbon dioxide entering from the left.
    H.text('CO₂', C - 225, 300, 34, p.white, true);
    H.arrow(C - 190, 345, C - 125, 410, '#8fd3f4', 12);

    // Water uptake through roots and stem.
    H.line([[C, 635], [C, 735]], '#4da9e8', 16);
    ctx.save(); ctx.strokeStyle = '#d6bb8b'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(C, 730); ctx.quadraticCurveTo(C - 35, 775, C - 15, 820); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C, 740); ctx.quadraticCurveTo(C + 40, 780, C + 55, 815); ctx.stroke();
    ctx.restore();
    H.arrow(C - 65, 720, C - 20, 625, '#4da9e8', 12);
    H.text('WATER', C - 145, 765, 25, p.text);

    // Oxygen released from the leaf.
    H.arrow(C + 145, 465, C + 230, 520, '#8fd3f4', 12);
    H.text('O₂', C + 215, 565, 34, p.white, true);

    // Glucose / food produced by the plant.
    ctx.save(); ctx.fillStyle = '#e5b84f'; ctx.strokeStyle = p.line; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(C - 175, 655, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    H.text('FOOD', C - 185, 705, 24, p.text);

    // Chlorophyll label and sunlight label.
    H.text('SUNLIGHT', C + 185, 125, 22, p.text);
    H.text('CHLOROPHYLL', C + 10, 565, 22, p.white);
    H.text('LEAF', C - 10, 465, 27, p.white, true);
  }
});
