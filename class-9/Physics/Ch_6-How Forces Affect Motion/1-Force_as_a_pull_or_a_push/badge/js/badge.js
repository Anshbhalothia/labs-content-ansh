BADGE.create({
    title: "Force as a Push or a Pull",
    chapter: 6,
    topic: 1,
    class: 9,
    subject: "Physics",
    backLines: [
        "Force as a Push or a Pull",
        "Understanding the Effects of Force"
    ],
    formula: "FORCE · PUSH · PULL",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Object being pushed or pulled
        H.line([
            [C-55, C-35],
            [C+55, C-35],
            [C+55, C+45],
            [C-55, C+45],
            [C-55, C-35]
        ], p.line, 7);

        // Object centre
        H.sphere(C, C+5, 15, -1);

        // Push arrow from left
        H.arrow(C-155, C+5, C-70, C+5, p.pos, 10);

        // Pull arrow from right
        H.arrow(C+155, C+5, C+70, C+5, p.pos, 10);

        // Ground line
        H.line([
            [C-165, C+75],
            [C+165, C+75]
        ], p.line, 6);

        // Contact indicators
        H.sphere(C-65, C+5, 8, 1);
        H.sphere(C+65, C+5, 8, 1);
    }
});