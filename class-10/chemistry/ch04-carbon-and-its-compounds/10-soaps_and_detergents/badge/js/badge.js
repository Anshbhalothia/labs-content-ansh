BADGE.create({
    title: "Soaps and Detergents",
    chapter: 4,
    topic: 10,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Soaps · Detergents",
        "Hydrophilic Head · Hydrophobic Tail",
        "Micelles · Cleansing Action"
    ],
    formula: "SOAP + WATER + GREASE → MICELLE",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central grease or oil particle
        H.sphere(C, C, 38, 1);

        // Soap molecules arranged around grease
        // Upper-left molecule
        H.line([
            [C-30, C-25],
            [C-85, C-75]
        ], p.line, 6);

        H.line([
            [C-85, C-75],
            [C-125, C-115]
        ], p.pos, 5);

        H.sphere(C-135, C-125, 19, -1);

        // Upper-right molecule
        H.line([
            [C+30, C-25],
            [C+85, C-75]
        ], p.line, 6);

        H.line([
            [C+85, C-75],
            [C+125, C-115]
        ], p.pos, 5);

        H.sphere(C+135, C-125, 19, -1);

        // Lower-left molecule
        H.line([
            [C-30, C+25],
            [C-85, C+75]
        ], p.line, 6);

        H.line([
            [C-85, C+75],
            [C-125, C+115]
        ], p.pos, 5);

        H.sphere(C-135, C+125, 19, -1);

        // Lower-right molecule
        H.line([
            [C+30, C+25],
            [C+85, C+75]
        ], p.line, 6);

        H.line([
            [C+85, C+75],
            [C+125, C+115]
        ], p.pos, 5);

        H.sphere(C+135, C+125, 19, -1);

        // Left-side molecule
        H.line([
            [C-35, C],
            [C-95, C]
        ], p.line, 6);

        H.line([
            [C-95, C],
            [C-145, C]
        ], p.pos, 5);

        H.sphere(C-155, C, 19, -1);

        // Right-side molecule
        H.line([
            [C+35, C],
            [C+95, C]
        ], p.line, 6);

        H.line([
            [C+95, C],
            [C+145, C]
        ], p.pos, 5);

        H.sphere(C+155, C, 19, -1);

        // Hydrophilic and hydrophobic concept
        H.line([
            [C-90, C+175],
            [C-25, C+175]
        ], p.pos, 6);

        H.sphere(C-100, C+175, 17, 1);

        H.line([
            [C+25, C+175],
            [C+90, C+175]
        ], p.line, 6);

        H.sphere(C+100, C+175, 17, -1);
    }
});