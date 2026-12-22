
BADGE.create({
    title: "Choosing a Separation Method",
    chapter: 5,
    topic: 5,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Choosing a Separation Method",
        "Size, Solubility, Boiling Point",
        "and Magnetism"
    ],
    formula: "SIZE · SOLUBILITY · B.P. · MAGNETISM",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Particle size: large and small particles
        H.sphere(C-115, C-85, 20, -1);
        H.sphere(C-65, C-85, 9, 1);
        H.sphere(C-35, C-85, 9, 1);

        // Sieving mesh
        H.line([
            [C-145, C-45],
            [C-45, C-45],
            [C-45, C-25],
            [C-145, C-25]
        ], p.line, 5);

        H.line([
            [C-120, C-45],
            [C-120, C-25],
            [C-95, C-45],
            [C-95, C-25],
            [C-70, C-45]
        ], p.pos, 4);

        // Solubility: dissolved particles
        H.sphere(C+35, C-85, 10, 1);
        H.sphere(C+65, C-85, 10, -1);
        H.sphere(C+95, C-85, 10, 1);

        // Evaporation and boiling
        H.line([
            [C+30, C-25],
            [C+120, C-25],
            [C+105, C+35],
            [C+45, C+35],
            [C+30, C-25]
        ], p.line, 6);

        H.line([
            [C+55, C-40],
            [C+45, C-60],
            [C+55, C-80]
        ], p.pos, 5);

        H.line([
            [C+85, C-40],
            [C+75, C-60],
            [C+85, C-80]
        ], p.pos, 5);

        // Magnetism: magnetic particles
        H.line([
            [C-125, C+65],
            [C-125, C+110],
            [C-75, C+110],
            [C-75, C+65]
        ], p.line, 7);

        H.sphere(C-110, C+85, 9, -1);
        H.sphere(C-90, C+85, 9, -1);

        // Magnet
        H.line([
            [C+5, C+65],
            [C+5, C+105],
            [C+45, C+105],
            [C+45, C+65]
        ], p.pos, 9);

        H.line([
            [C+5, C+65],
            [C+15, C+65]
        ], p.line, 5);
    }
});
