BADGE.create({
    title: "Mechanical Advantage",
    chapter: 7,
    topic: 5,
    class: 9,
    subject: "Physics",
    backLines: [
        "Mechanical Advantage",
        "Effort and Load Relationship"
    ],
    formula: "MA = LOAD / EFFORT",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Lever beam
        H.line([
            [C-130, C-45],
            [C+130, C-45]
        ], p.line, 9);

        // Fulcrum support
        H.line([
            [C-40, C+75],
            [C+40, C+75],
            [C, C-35],
            [C-40, C+75]
        ], p.pos, 8);

        // Load arrow
        H.arrow(C-105, C-120, C-105, C-60, p.pos, 10);

        // Effort arrow
        H.arrow(C+105, C-60, C+105, C-120, p.pos, 10);

        // Ground/reference line
        H.line([
            [C-155, C+90],
            [C+155, C+90]
        ], p.line, 5);

        // Load and effort points
        H.sphere(C-105, C-45, 9, 1);
        H.sphere(C+105, C-45, 9, -1);

        // Fulcrum marker
        H.sphere(C, C+35, 8, 1);
    }
});