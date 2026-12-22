BADGE.create({
    title: "Uniform Circular Motion",
    chapter: 4,
    topic: 6,
    class: 9,
    subject: "Physics",
    backLines: [
        "Uniform Circular Motion",
        "Motion Along a Circular Path"
    ],
    formula: "CIRCULAR PATH · SPEED · DIRECTION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Circular path
        H.circle(C, C, 100, p.line, 6);

        // Moving object on circular path
        H.sphere(C, C-100, 15, 1);

        // Direction of motion (tangential)
        H.arrow(C+5, C-100, C+65, C-100, p.pos, 9);

        // Radius line
        H.line([
            [C, C],
            [C, C-100]
        ], p.pos, 5);

        // Centre point
        H.sphere(C, C, 10, -1);

        // Circular direction indicator
        H.arrow(C+95, C+5, C+85, C+55, p.pos, 8);

        // Additional position marker
        H.sphere(C+100, C, 10, -1);
    }
});