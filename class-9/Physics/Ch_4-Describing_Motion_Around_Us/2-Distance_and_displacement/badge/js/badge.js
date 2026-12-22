BADGE.create({
    title: "Distance and Displacement",
    chapter: 4,
    topic: 2,
    class: 9,
    subject: "Physics",
    backLines: [
        "Distance and Displacement",
        "Measuring Motion and Position"
    ],
    formula: "DISTANCE · DISPLACEMENT · PATH",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Starting point
        H.sphere(C-140, C+65, 16, -1);

        // End point
        H.sphere(C+140, C-65, 16, 1);

        // Curved travel path (distance)
        H.line([
            [C-140, C+65],
            [C-90, C+110],
            [C-25, C+90],
            [C+35, C+30],
            [C+90, C-5],
            [C+140, C-65]
        ], p.pos, 7);

        // Straight displacement line
        H.line([
            [C-140, C+65],
            [C+140, C-65]
        ], p.line, 5);

        // Direction arrow
        H.arrow(C+75, C-38, C+125, C-58, p.pos, 9);

        // Starting and ending markers
        H.line([
            [C-140, C+35],
            [C-140, C-5]
        ], p.line, 5);

        H.line([
            [C+140, C-95],
            [C+140, C-125]
        ], p.line, 5);
    }
});