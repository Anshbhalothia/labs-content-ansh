BADGE.create({
    title: "Acceleration",
    chapter: 4,
    topic: 4,
    class: 9,
    subject: "Physics",
    backLines: [
        "Acceleration",
        "Change in Velocity Over Time"
    ],
    formula: "VELOCITY · TIME · ACCELERATION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Motion track
        H.line([
            [C-165, C+75],
            [C+165, C+75]
        ], p.line, 6);

        // Moving vehicle
        H.line([
            [C-95, C+35],
            [C-15, C+35],
            [C-30, C-5],
            [C-80, C-5],
            [C-95, C+35]
        ], p.pos, 7);

        // Vehicle wheels
        H.sphere(C-75, C+45, 12, -1);
        H.sphere(C-30, C+45, 12, -1);

        // Acceleration direction arrow
        H.arrow(C+5, C+5, C+115, C+5, p.pos, 10);

        // Increasing velocity indicators
        H.arrow(C-65, C-55, C-25, C-55, p.line, 6);
        H.arrow(C-5, C-85, C+55, C-85, p.line, 7);
        H.arrow(C+55, C-115, C+135, C-115, p.pos, 9);

        // Time indicator
        H.sphere(C+115, C+75, 13, 1);
    }
});