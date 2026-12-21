
BADGE.create({
    title: "How Atoms Relate to the Properties of Materials",
    chapter: 9,
    topic: 3,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Atoms and the",
        "Properties of Materials"
    ],
    formula: "STRUCTURE · BONDS · PROPERTIES",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central atom
        H.sphere(C, C, 20, 1);

        // Surrounding bonded atoms
        H.sphere(C-48, C-35, 15, -1);
        H.sphere(C+48, C-35, 15, 1);
        H.sphere(C-48, C+35, 15, 1);
        H.sphere(C+48, C+35, 15, -1);

        // Chemical bonds
        H.line([
            [C, C],
            [C-48, C-35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C+48, C-35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C-48, C+35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C+48, C+35]
        ], p.line, 4);

        // Additional material particles
        H.sphere(C-125, C-100, 12, 1);
        H.sphere(C-95, C-100, 12, -1);
        H.sphere(C+95, C+100, 12, 1);
        H.sphere(C+125, C+100, 12, -1);

        // Particle arrangement indicators
        H.line([
            [C-115, C-88],
            [C-75, C-55]
        ], p.pos, 4);

        H.line([
            [C+115, C+88],
            [C+75, C+55]
        ], p.pos, 4);
    }
});
