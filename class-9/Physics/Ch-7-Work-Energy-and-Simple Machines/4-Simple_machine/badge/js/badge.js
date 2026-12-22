BADGE.create({
    title: "Simple Machines",
    chapter: 7,
    topic: 4,
    class: 9,
    subject: "Physics",
    backLines: [
        "Simple Machines",
        "Force and Mechanical Advantage"
    ],
    formula: "FORCE · EFFORT · LOAD",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Lever (inclined beam)
        H.line([
            [C-125, C-45],
            [C+125, C+15]
        ], p.line, 9);

        // Fulcrum (triangular support)
        H.line([
            [C-35, C+85],
            [C+35, C+85],
            [C, C+15],
            [C-35, C+85]
        ], p.pos, 8);

        // Effort arrow
        H.arrow(C-115, C-115, C-95, C-55, p.pos, 9);

        // Load arrow
        H.arrow(C+115, C-85, C+105, C-15, p.pos, 9);

        // Ground/reference line
        H.line([
            [C-155, C+100],
            [C+155, C+100]
        ], p.line, 5);

        // Lever contact points
        H.sphere(C-115, C-40, 9, 1);
        H.sphere(C+115, C+10, 9, -1);
    }
});