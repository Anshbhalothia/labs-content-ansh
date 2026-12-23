BADGE.create({
    title: "Balanced and Unbalanced Force",
    chapter: 6,
    topic: 3,
    class: 9,
    subject: "Physics",
    backLines: [
        "Balanced and Unbalanced Force",
        "Effects of Net Force on Objects"
    ],
    formula: "FORCE · EQUILIBRIUM · NET FORCE",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Object experiencing forces
        H.line([
            [C-50, C-40],
            [C+50, C-40],
            [C+50, C+40],
            [C-50, C+40],
            [C-50, C-40]
        ], p.line, 7);

        // Balanced forces: equal opposing arrows
        H.arrow(C-155, C-5, C-65, C-5, p.pos, 9);
        H.arrow(C+155, C-5, C+65, C-5, p.pos, 9);

        // Unbalanced force illustration
        H.arrow(C-120, C+115, C+120, C+115, p.pos, 10);

        // Ground/reference line
        H.line([
            [C-165, C+65],
            [C+165, C+65]
        ], p.line, 5);

        // Force application points
        H.sphere(C-55, C, 8, 1);
        H.sphere(C+55, C, 8, -1);
    }
});