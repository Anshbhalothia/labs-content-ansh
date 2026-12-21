
BADGE.create({
    title: "The Atom as the Basic Unit of Matter",
    chapter: 8,
    topic: 1,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "The Atom as the Basic Unit",
        "of Matter"
    ],
    formula: "ATOMS · ELEMENTS · MATTER",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central atomic nucleus
        H.sphere(C, C, 25, 1);

        // Protons and neutrons
        H.sphere(C-9, C-7, 9, -1);
        H.sphere(C+10, C+7, 9, 1);

        // First electron orbit
        H.line([
            [C-75, C],
            [C-55, C-55],
            [C, C-75],
            [C+55, C-55],
            [C+75, C],
            [C+55, C+55],
            [C, C+75],
            [C-55, C+55],
            [C-75, C]
        ], p.line, 4);

        // Electrons
        H.sphere(C-75, C, 9, -1);
        H.sphere(C+75, C, 9, -1);
        H.sphere(C, C-75, 9, -1);
        H.sphere(C, C+75, 9, -1);

        // Surrounding matter particles
        H.sphere(C-145, C-100, 12, 1);
        H.sphere(C+145, C-100, 12, -1);
        H.sphere(C-145, C+100, 12, -1);
        H.sphere(C+145, C+100, 12, 1);

        // Atom connection indicator
        H.line([
            [C-110, C-100],
            [C-85, C-75]
        ], p.pos, 5);

        H.line([
            [C+110, C-100],
            [C+85, C-75]
        ], p.pos, 5);
    }
});
