
BADGE.create({
    title: "Particles That Make Up Matter",
    chapter: 9,
    topic: 1,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Particles That",
        "Make Up Matter"
    ],
    formula: "ATOMS · MOLECULES · IONS",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central atom
        H.sphere(C, C, 20, 1);

        // Surrounding atoms forming a molecule
        H.sphere(C-45, C-35, 15, -1);
        H.sphere(C+45, C-35, 15, 1);
        H.sphere(C-45, C+35, 15, 1);
        H.sphere(C+45, C+35, 15, -1);

        // Molecular bonds
        H.line([
            [C, C],
            [C-45, C-35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C+45, C-35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C-45, C+35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C+45, C+35]
        ], p.line, 4);

        // Surrounding matter particles
        H.sphere(C-120, C-90, 12, 1);
        H.sphere(C+120, C-90, 12, -1);
        H.sphere(C-120, C+90, 12, -1);
        H.sphere(C+120, C+90, 12, 1);

        // Particle connection indicators
        H.line([
            [C-110, C-80],
            [C-65, C-50]
        ], p.pos, 4);

        H.line([
            [C+110, C-80],
            [C+65, C-50]
        ], p.pos, 4);

        H.line([
            [C-110, C+80],
            [C-65, C+50]
        ], p.pos, 4);

        H.line([
            [C+110, C+80],
            [C+65, C+50]
        ], p.pos, 4);
    }
});
