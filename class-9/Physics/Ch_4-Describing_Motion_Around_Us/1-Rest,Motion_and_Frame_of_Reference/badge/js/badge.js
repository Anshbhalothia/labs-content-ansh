BADGE.create({
    title: "Rest, Motion and Frame of Reference",
    chapter: 4,
    topic: 1,
    class: 9,
    subject: "Physics",
    backLines: [
        "Rest, Motion and Frame of Reference",
        "Describing Motion Around Us"
    ],
    formula: "REST · MOTION · REFERENCE",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Reference ground line
        H.line([
            [C-170, C+95],
            [C+170, C+95]
        ], p.line, 6);

        // Stationary observer
        H.sphere(C-115, C+35, 22, -1);
        H.line([
            [C-115, C+58],
            [C-115, C+90]
        ], p.line, 7);

        // Moving object (vehicle)
        H.line([
            [C-35, C+35],
            [C+75, C+35],
            [C+55, C-5],
            [C-15, C-5],
            [C-35, C+35]
        ], p.pos, 7);

        // Vehicle wheels
        H.sphere(C-10, C+45, 12, -1);
        H.sphere(C+50, C+45, 12, -1);

        // Direction of motion
        H.arrow(C+85, C-35, C+155, C-35, p.pos, 10);

        // Reference position marker
        H.line([
            [C-115, C-75],
            [C-115, C-45]
        ], p.line, 5);

        H.line([
            [C-140, C-75],
            [C-90, C-75]
        ], p.line, 5);

        // Motion path
        H.line([
            [C-35, C+115],
            [C+75, C+115]
        ], p.line, 3);
    }
});