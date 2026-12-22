BADGE.create({
    title: "Everyday Applications",
    chapter: 7,
    topic: 6,
    class: 9,
    subject: "Physics",
    backLines: [
        "Everyday Applications",
        "Work, Energy and Machines"
    ],
    formula: "FORCE · ENERGY · MACHINES",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central wheel
        H.sphere(C, C, 48, 1);

        // Wheel spokes
        H.line([
            [C-45, C],
            [C+45, C]
        ], p.line, 7);

        H.line([
            [C, C-45],
            [C, C+45]
        ], p.line, 7);

        H.line([
            [C-32, C-32],
            [C+32, C+32]
        ], p.line, 6);

        H.line([
            [C+32, C-32],
            [C-32, C+32]
        ], p.line, 6);

        // Outer motion arrows
        H.arrow(C-105, C-85, C-55, C-115, p.pos, 8);
        H.arrow(C+105, C+85, C+55, C+115, p.pos, 8);

        // Lever representation
        H.line([
            [C-125, C+115],
            [C+125, C+115]
        ], p.line, 7);

        H.line([
            [C-25, C+150],
            [C+25, C+150],
            [C, C+115],
            [C-25, C+150]
        ], p.pos, 7);
    }
});