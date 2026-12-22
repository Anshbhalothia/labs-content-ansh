
BADGE.create({
    title: "The Role of Scientific Models",
    chapter: 8,
    topic: 5,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "The Role of",
        "Scientific Models"
    ],
    formula: "OBSERVE · MODEL · EXPLAIN",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central atomic model
        H.sphere(C, C, 25, 1);

        // Protons and neutrons
        H.sphere(C-10, C-8, 9, 1);
        H.sphere(C+10, C+8, 9, -1);
        H.sphere(C+10, C-9, 9, 1);
        H.sphere(C-10, C+9, 9, -1);

        // Electron orbit
        H.line([
            [C-75, C],
            [C-53, C-53],
            [C, C-75],
            [C+53, C-53],
            [C+75, C],
            [C+53, C+53],
            [C, C+75],
            [C-53, C+53],
            [C-75, C]
        ], p.line, 4);

        // Electrons
        H.sphere(C-75, C, 9, -1);
        H.sphere(C+75, C, 9, -1);
        H.sphere(C, C-75, 9, -1);
        H.sphere(C, C+75, 9, -1);

        // Scientific observation points
        H.sphere(C-145, C-100, 12, 1);
        H.sphere(C+145, C-100, 12, -1);
        H.sphere(C-145, C+100, 12, -1);
        H.sphere(C+145, C+100, 12, 1);

        // Connecting model indicators
        H.line([
            [C-130, C-100],
            [C-90, C-65]
        ], p.pos, 4);

        H.line([
            [C+130, C-100],
            [C+90, C-65]
        ], p.pos, 4);

        H.line([
            [C-130, C+100],
            [C-90, C+65]
        ], p.pos, 4);

        H.line([
            [C+130, C+100],
            [C+90, C+65]
        ], p.pos, 4);
    }
});
