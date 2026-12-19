BADGE.create({
    title: "Nomenclature of Carbon Compounds",
    chapter: 4,
    topic: 7,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Carbon Compound Nomenclature",
        "Prefixes · Root Words · Suffixes",
        "IUPAC Naming Rules"
    ],
    formula: "PREFIX + ROOT + SUFFIX",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Methane (CH4) - One carbon
        H.sphere(C-115, C-75, 23, -1);

        H.line([
            [C-115, C-75],
            [C-150, C-115]
        ], p.line, 5);

        H.line([
            [C-115, C-75],
            [C-80, C-115]
        ], p.line, 5);

        // Ethane (C2H6) - Two carbon atoms
        H.line([
            [C-35, C-75],
            [C+15, C-75]
        ], p.pos, 7);

        H.sphere(C-35, C-75, 21, -1);
        H.sphere(C+15, C-75, 21, -1);

        // Propane (C3H8) - Three carbon atoms
        H.line([
            [C-120, C+25],
            [C-60, C+25],
            [C, C+25]
        ], p.pos, 7);

        H.sphere(C-120, C+25, 19, -1);
        H.sphere(C-60, C+25, 19, -1);
        H.sphere(C, C+25, 19, -1);

        // Butane (C4H10) - Four carbon atoms
        H.line([
            [C+55, C+25],
            [C+95, C+25],
            [C+135, C+25],
            [C+175, C+25]
        ], p.pos, 7);

        H.sphere(C+55, C+25, 17, -1);
        H.sphere(C+95, C+25, 17, -1);
        H.sphere(C+135, C+25, 17, -1);
        H.sphere(C+175, C+25, 17, -1);

        // Double bond - Ethene
        H.line([
            [C-100, C+115],
            [C-35, C+115]
        ], p.pos, 6);

        H.line([
            [C-100, C+124],
            [C-35, C+124]
        ], p.pos, 6);

        H.sphere(C-100, C+120, 18, -1);
        H.sphere(C-35, C+120, 18, -1);

        // Triple bond - Ethyne
        H.line([
            [C+45, C+110],
            [C+110, C+110]
        ], p.pos, 5);

        H.line([
            [C+45, C+118],
            [C+110, C+118]
        ], p.pos, 5);

        H.line([
            [C+45, C+126],
            [C+110, C+126]
        ], p.pos, 5);

        H.sphere(C+45, C+118, 17, -1);
        H.sphere(C+110, C+118, 17, -1);

        // Naming structure: Prefix + Root + Suffix
        H.line([
            [C-100, C+190],
            [C+100, C+190]
        ], p.line, 6);

        H.sphere(C-100, C+190, 20, 1);
        H.sphere(C, C+190, 20, -1);
        H.sphere(C+100, C+190, 20, 1);
    }
});