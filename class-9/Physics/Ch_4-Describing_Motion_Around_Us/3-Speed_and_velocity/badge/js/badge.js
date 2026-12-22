BADGE.create({
    title: "Speed and Velocity",
    chapter: 4,
    topic: 3,
    class: 9,
    subject: "Physics",
    backLines: [
        "Speed and Velocity",
        "Measuring the Rate of Motion"
    ],
    formula: "SPEED · VELOCITY · DIRECTION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Motion track
        H.line([
            [C-165, C+65],
            [C+165, C+65]
        ], p.line, 6);

        // Moving vehicle
        H.line([
            [C-65, C+25],
            [C+45, C+25],
            [C+25, C-20],
            [C-45, C-20],
            [C-65, C+25]
        ], p.pos, 7);

        // Vehicle wheels
        H.sphere(C-40, C+35, 13, -1);
        H.sphere(C+20, C+35, 13, -1);

        // Direction arrow
        H.arrow(C+65, C-45, C+155, C-45, p.pos, 10);

        // Speed indicator marks
        H.line([
            [C-110, C-75],
            [C-70, C-75]
        ], p.line, 5);

        H.line([
            [C-95, C-95],
            [C-95, C-55]
        ], p.line, 5);

        H.line([
            [C-55, C-95],
            [C-55, C-55]
        ], p.line, 5);

        // Distance/time concept
        H.sphere(C+110, C+105, 12, 1);
        H.sphere(C+150, C+105, 12, -1);
    }
});