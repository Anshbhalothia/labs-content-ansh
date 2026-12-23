/* Badge: Respiration in Other Animals — different respiratory organs. */
BADGE.create({
  title: 'RESPIRATION IN OTHER ANIMALS',
  class: 7,
  subject: 'BIOLOGY',
  chapter: 9,
  topic: 9,
  backLines: ['Different Animals,', 'Different Organs'],
  formula: 'Gills • Skin • Tracheae',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 25;

    // Fish and gills
    ctx.save(); ctx.fillStyle = '#4c9fc4'; ctx.strokeStyle = p.line; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(C-125,cy-105,88,48,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C-213,cy-105); ctx.lineTo(C-250,cy-140); ctx.lineTo(C-250,cy-70); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (var i=0;i<5;i++) H.line([[C-145+i*13,cy-140],[C-145+i*13,cy-70]], '#f6d6a6', 6);
    ctx.restore();
    H.text('FISH: GILLS',C-130,cy-180,25,p.white,false);

    // Insect body and branching tracheal tubes
    ctx.save(); ctx.fillStyle = '#b58a42'; ctx.strokeStyle = p.line; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(C+120,cy-115,37,50,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C+120,cy-55,28,38,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C+120,cy+5,40,48,0,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.restore();
    H.line([[C+120,cy-65],[C+120,cy+45]], '#f5d78b', 7);
    H.line([[C+120,cy-20],[C+65,cy+20]], '#f5d78b', 6);
    H.line([[C+120,cy-5],[C+175,cy+35]], '#f5d78b', 6);
    H.text('INSECT: TRACHEAE',C+120,cy-190,23,p.white,false);

    // Earthworm exchanging gases through moist skin
    ctx.save(); ctx.strokeStyle = '#d58b73'; ctx.lineWidth = 28; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(C-220,cy+120); ctx.bezierCurveTo(C-160,cy+65,C-90,cy+175,C-25,cy+120); ctx.stroke();
    ctx.strokeStyle = '#f3c4a7'; ctx.lineWidth = 5;
    for (var j=0;j<7;j++){var x=C-195+j*25;ctx.beginPath();ctx.moveTo(x,cy+105);ctx.lineTo(x+7,cy+140);ctx.stroke();}
    ctx.restore();
    H.text('EARTHWORM: SKIN',C-125,cy+190,23,p.white,false);

    // Frog: lungs and skin
    ctx.save(); ctx.fillStyle = '#65a65b'; ctx.strokeStyle = p.line; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(C+120,cy+115,78,50,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C+90,cy+100,28,36,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(C+150,cy+100,28,36,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.restore();
    H.text('FROG: SKIN & LUNGS',C+120,cy+190,22,p.white,false);

    // Gas exchange arrows at the centre
    H.sphere(C,cy+5,23,1);
    H.arrow(C-30,cy+5,C-75,cy+5,p.pos,9);
    H.arrow(C+30,cy+5,C+75,cy+5,p.neg,9);
    H.text('O₂',C,cy-35,27,p.white,false);
    H.text('CO₂',C,cy+50,25,p.white,false);
  }
});
