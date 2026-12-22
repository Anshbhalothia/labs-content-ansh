BADGE.create({
    title: "Distance-Time and Velocity-Time Graphs",
    chapter: 4,
    topic: 5,
    class: 9,
    subject: "Physics",
    backLines: [
        "Distance-Time and Velocity-Time Graphs",
        "Understanding Motion Through Graphs"
    ],
    formula: "DISTANCE · VELOCITY · TIME",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Distance-Time graph axes
        H.line([
            [C-150, C+90],
            [C-150, C-110],
            [C-150, C+90],
            [C+5, C+90]
        ], p.line, 6);

        // Distance-Time graph line
        H.line([
            [C-145, C+80],
            [C-100, C+35],
            [C-55, C-10],
            [C-10, C-65]
        ], p.pos, 7);

        // Velocity-Time graph axes
        H.line([
            [C+45, C+90],
            [C+45, C-110],
            [C+45, C+90],
            [C+170, C+90]
        ], p.line, 6);

        // Velocity-Time graph line
        H.line([
            [C+50, C+75],
            [C+85, C+25],
            [C+120, C+25],
            [C+165, C-45]
        ], p.pos, 7);

        // Graph data points
        H.sphere(C-100, C+35, 8, 1);
        H.sphere(C-55, C-10, 8, 1);
        H.sphere(C+85, C+25, 8, 1);
        H.sphere(C+120, C+25, 8, 1);
    }
});