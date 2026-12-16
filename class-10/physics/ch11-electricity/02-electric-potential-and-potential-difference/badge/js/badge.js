
BADGE.create({
    title: "Electric Potential and Potential Difference",
    chapter: 11,
    topic: 2,
    class: 10,
    subject: "Physics",

    backLines: [
        "Electric Potential",
        "Potential Difference"
    ],

    formula: "V = W / Q",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Closed electric circuit
        H.line([
            [C-145,C-85],
            [C+145,C-85],
            [C+145,C+85],
            [C-145,C+85],
            [C-145,C-85]
        ],p.line,10);

        // Battery symbol
        H.line([
            [C-145,C-22],
            [C-145,C+22]
        ],p.pos,16);

        H.line([
            [C-165,C-12],
            [C-125,C-12]
        ],p.neg,10);

        // Potential points A and B
        H.sphere(C-65,C-85,18,-1);
        H.sphere(C+75,C-85,18,-1);

        H.text("A",C-65,C-45,28,p.pos,true);
        H.text("B",C+75,C-45,28,p.neg,true);

        // Potential difference indicator
        H.line([
            [C-65,C+5],
            [C+75,C+5]
        ],p.pos,7);

        H.arrow(
            C-15,C+5,
            C+35,C+5,
            p.pos,8
        );

        // Voltage symbol
        H.text("V",C+5,C+55,48,p.line,true);

        // Work and charge concept
        H.text("W / Q",C,C+115,30,p.line,true);
    }
});
