BADGE.create({
    title: "SALTS - FAMILY OF SALTS AND THEIR pH",
    chapter: 2,
    topic: 7,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Family of Salts",
        "Nature and pH of Salts"
    ],
    formula: "SALT · pH",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central salt crystal
        H.line([
            [C, C-105],
            [C+75, C-45],
            [C+55, C+65],
            [C, C+110],
            [C-55, C+65],
            [C-75, C-45],
            [C, C-105]
        ], p.line, 8);

        // Salt crystal inner structure
        H.line([
            [C-75, C-45],
            [C+55, C+65],
            [C+75, C-45],
            [C-55, C+65],
            [C-75, C-45]
        ], p.pos, 5);

        // Salt particles
        H.sphere(C, C-25, 17, -1);
        H.sphere(C-40, C+35, 13, 1);
        H.sphere(C+40, C+35, 13, -1);

        // pH indicator scale
        H.line([
            [C-135, C+130],
            [C+135, C+130]
        ], p.line, 8);

        // Indicator markers
        H.sphere(C-100, C+130, 13, -1);
        H.sphere(C, C+130, 13, 1);
        H.sphere(C+100, C+130, 13, -1);

        // Connecting arrow
        H.arrow(
            C, C-145,
            C, C-115,
            p.pos, 9
        );
    }
});