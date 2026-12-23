BADGE.create({
    title: "Effects of Force: Change in Speed, Direction or Shape",
    chapter: 6,
    topic: 2,
    class: 9,
    subject: "Physics",
    backLines: [
        "Effects of Force",
        "Speed · Direction · Shape"
    ],
    formula: "FORCE · MOTION · DEFORMATION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Object showing change in shape
        H.line([
            [C-55, C-45],
            [C+55, C-45],
            [C+55, C+45],
            [C-55, C+45],
            [C-55, C-45]
        ], p.line, 7);

        // Force applied from left and right
        H.arrow(C-155, C, C-65, C, p.pos, 10);
        H.arrow(C+155, C, C+65, C, p.pos, 10);

        // Speed indicator
        H.arrow(C-35, C-100, C+65, C-100, p.pos, 9);

        // Direction change indicator
        H.line([
            [C+100, C+65],
            [C+100, C+110],
            [C+145, C+110]
        ], p.line, 6);

        H.arrow(C+100, C+65, C+100, C+105, p.pos, 8);

        // Ground reference
        H.line([
            [C-160, C+80],
            [C+70, C+80]
        ], p.line, 5);
    }
});