/* Badge: Respiration in Humans — breathing system and gas exchange. */
BADGE.create({
  title: 'RESPIRATION IN HUMANS',
  class: 7,
  subject: 'BIOLOGY',
  chapter: 9,
  topic: 8,
  backLines: ['Breathing &', 'Gas Exchange'],
  formula: 'O₂ in  •  CO₂ out',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 30;

    // Trachea and branching bronchi
    H.line([[C,cy-205],[C,cy-75]], p.line, 24);
    H.line([[C,cy-75],[C-85,cy+5]], p.line, 17);
    H.line([[C,cy-75],[C+85,cy+5]], p.line, 17);

    // Lungs
    ctx.save();
    ctx.fillStyle = '#d66b72';
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(C-35,cy-80);
    ctx.bezierCurveTo(C-175,cy-145,C-205,cy+40,C-155,cy+150);
    ctx.bezierCurveTo(C-115,cy+220,C-45,cy+170,C-35,cy+105);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(C+35,cy-80);
    ctx.bezierCurveTo(C+175,cy-145,C+205,cy+40,C+155,cy+150);
    ctx.bezierCurveTo(C+115,cy+220,C+45,cy+170,C+35,cy+105);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Bronchioles inside lungs
    H.line([[C-85,cy+5],[C-125,cy+45],[C-145,cy+95]], '#f5c6a8', 8);
    H.line([[C+85,cy+5],[C+125,cy+45],[C+145,cy+95]], '#f5c6a8', 8);

    // Diaphragm
    ctx.beginPath();
    ctx.moveTo(C-165,cy+175);
    ctx.quadraticCurveTo(C,cy+260,C+165,cy+175);
    ctx.strokeStyle = '#e0b35b';
    ctx.lineWidth = 15;
    ctx.stroke();

    // Air movement arrows
    H.arrow(C,cy-245,C,cy-125,p.pos,12);
    H.arrow(C-190,cy-5,C-135,cy+30,p.neg,10);
    H.arrow(C+190,cy-5,C+135,cy+30,p.neg,10);

    // Labels
    H.text('TRACHEA',C+115,cy-185,30,p.white,false);
    H.text('LUNGS',C,cy+115,35,p.white,false);
    H.text('DIAPHRAGM',C,cy+285,28,p.white,false);
  }
});
