
BADGE.create({
    title: "Atomic Models",
    chapter: 8,
    topic: 3,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Atomic Models",
        "Development of Atomic Structure"
    ],
    formula: "DALTON · THOMSON · RUTHERFORD · BOHR",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central nucleus
        H.sphere(C, C, 25, 1);

        // Protons and neutrons
        H.sphere(C-10, C-7, 9, 1);
        H.sphere(C+10, C+7, 9, -1);
        H.sphere(C+10, C-9, 9, 1);
        H.sphere(C-10, C+9, 9, -1);

        // First electron orbit
        H.line([
            [C-70, C],
            [C-50, C-50],
            [C, C-70],
            [C+50, C-50],
            [C+70, C],
            [C+50, C+50],
            [C, C+70],
            [C-50, C+50],
            [C-70, C]
        ], p.line, 4);

        // Second electron orbit
        H.line([
            [C-105, C],
            [C-75, C-75],
            [C, C-105],
            [C+75, C-75],
            [C+105, C],
            [C+75, C+75],
            [C, C+105],
            [C-75, C+75],
            [C-105, C]
        ], p.pos, 3);

        // Electrons
        H.sphere(C-70, C, 9, -1);
        H.sphere(C+70, C, 9, -1);
        H.sphere(C, C-105, 9, -1);
        H.sphere(C, C+105, 9, -1);

        // Atomic model indicators
        H.sphere(C-145, C-105, 12, 1);
        H.sphere(C+145, C-105, 12, -1);
        H.sphere(C-145, C+105, 12, -1);
        H.sphere(C+145, C+105, 12, 1);

        // Connections to the central atom
        H.line([
            [C-130, C-105],
            [C-95, C-75]
        ], p.pos, 4);

        H.line([
            [C+130, C-105],
            [C+95, C-75]
        ], p.pos, 4);

        H.line([
            [C-130, C+105],
            [C-95, C+75]
        ], p.pos, 4);

        H.line([
            [C+130, C+105],
            [C+95, C+75]
        ], p.pos, 4);
    }
});
