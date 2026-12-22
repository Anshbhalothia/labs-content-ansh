BADGE.create({
    title: "Work",
    chapter: 7,
    topic: 1,
    class: 9,
    subject: "Physics",
    backLines: [
        "Work",
        "Force and Displacement"
    ],
    formula: "W = F × d · FORCE · DISPLACEMENT",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Object being pushed
        H.line([
            [C-45, C-45],
            [C+45, C-45],
            [C+45, C+45],
            [C-45, C+45],
            [C-45, C-45]
        ], p.line, 7);

        // Applied force arrow
        H.arrow(C-145, C, C-55, C, p.pos, 10);

        // Displacement arrow
        H.arrow(C+55, C+75, C+150, C+75, p.pos, 9);

        // Ground line
        H.line([
            [C-165, C+65],
            [C+165, C+65]
        ], p.line, 5);

        // Object contact points
        H.sphere(C-25, C+48, 7, 1);
        H.sphere(C+25, C+48, 7, -1);

        // Motion reference marks
        H.line([
            [C-110, C+85],
            [C-110, C+105]
        ], p.line, 5);

        H.line([
            [C+110, C+85],
            [C+110, C+105]
        ], p.line, 5);
    }
});