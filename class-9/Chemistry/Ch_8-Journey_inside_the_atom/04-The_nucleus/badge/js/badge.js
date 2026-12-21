
BADGE.create({
    title: "The Nucleus",
    chapter: 8,
    topic: 4,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "The Nucleus",
        "Centre of the Atom"
    ],
    formula: "PROTONS · NEUTRONS · NUCLEUS",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central nucleus boundary
        H.sphere(C, C, 55, 1);

        // Protons
        H.sphere(C-22, C-15, 15, 1);
        H.sphere(C+20, C+16, 15, 1);
        H.sphere(C+22, C-20, 15, 1);

        // Neutrons
        H.sphere(C+5, C-2, 15, -1);
        H.sphere(C-22, C+22, 15, -1);
        H.sphere(C-5, C-35, 15, -1);

        // Outer electron orbit
        H.line([
            [C-115, C],
            [C-80, C-80],
            [C, C-115],
            [C+80, C-80],
            [C+115, C],
            [C+80, C+80],
            [C, C+115],
            [C-80, C+80],
            [C-115, C]
        ], p.line, 4);

        // Electrons
        H.sphere(C-115, C, 10, -1);
        H.sphere(C+115, C, 10, -1);
        H.sphere(C, C-115, 10, -1);
        H.sphere(C, C+115, 10, -1);

        // Nucleus emphasis markers
        H.sphere(C-145, C-105, 11, 1);
        H.sphere(C+145, C+105, 11, -1);

        // Connecting lines
        H.line([
            [C-130, C-105],
            [C-65, C-45]
        ], p.pos, 4);

        H.line([
            [C+130, C+105],
            [C+65, C+45]
        ], p.pos, 4);
    }
});
