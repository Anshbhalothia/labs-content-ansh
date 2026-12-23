/* Badge: Transportation of Food — phloem translocation from source to sink. */
BADGE.create({
  title: 'TRANSPORTATION OF FOOD',
  class: 7,
  subject: 'BIOLOGY',
  chapter: 9,
  topic: 7,
  backLines: ['Phloem', 'Translocation'],
  formula: 'Source → Sink',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 35;

    // Plant stem with leaves and a storage root/fruit.
    H.line([[C, cy - 190], [C, cy + 185]], '#397d39', 25);
    H.line([[C, cy - 105], [C - 135, cy - 175]], '#397d39', 13);
    H.line([[C, cy - 55], [C + 135, cy - 125]], '#397d39', 13);

    // Source leaves
    ctx.save();
    ctx.fillStyle = '#328b4a';
    ctx.strokeStyle = '#d9efad';
    ctx.lineWidth = 7;
    function leaf(x,y,rot) {
      ctx.save(); ctx.translate(x,y); ctx.rotate(rot);
      ctx.beginPath(); ctx.moveTo(-5,0);
      ctx.bezierCurveTo(-75,-75,-150,-35,-125,25);
      ctx.bezierCurveTo(-90,80,-25,55,-5,0);
      ctx.fill(); ctx.stroke();
      H.line([[-112,20],[-18,4]], '#d9efad', 5);
      ctx.restore();
    }
    leaf(C-145,cy-180,-0.3);
    leaf(C+145,cy-130,0.5);
    ctx.restore();

    // Phloem pathway highlighted alongside stem
    H.line([[C+32,cy-150],[C+32,cy+145]], p.pos, 15);
    H.arrow(C+32,cy-80,C+32,cy+65,p.pos,12);
    H.arrow(C+32,cy+65,C+32,cy+145,p.pos,12);

    // Sugar transport particles
    H.sphere(C+32,cy-105,15,1);
    H.sphere(C+32,cy-25,15,1);
    H.sphere(C+32,cy+50,15,1);

    // Sink: fruit / storage organ
    ctx.fillStyle = '#c83d42';
    ctx.beginPath(); ctx.arc(C+5,cy+185,55,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#f1c46c'; ctx.lineWidth = 8; ctx.stroke();
    H.line([[C+5,cy+132],[C+18,cy+115]], '#397d39', 9);

    // Labels and source-to-sink direction
    H.text('SOURCE',C-145,cy-235,31,p.white,false);
    H.text('PHLOEM',C+125,cy+8,30,p.white,false);
    H.text('SINK',C+5,cy+265,34,p.white,false);
  }
});
