BADGE.create({
    title: "Writing and Balancing Chemical Equations",
    chapter: 1,
    topic: 1,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Writing and Balancing Chemical Equations",
        "Law of Conservation of Mass"
    ],
    formula: "REACTANTS · PRODUCTS · BALANCING",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Reaction direction
        H.arrow(C-125, C, C+125, C, p.pos, 12);

        // Reactant molecules: H2 + O2
        H.sphere(C-145, C-65, 19, -1);
        H.sphere(C-105, C-65, 19, -1);
        H.line([[C-126, C-65], [C-124, C-65]], p.line, 6);

        H.sphere(C-145, C+65, 19, 1);
        H.sphere(C-105, C+65, 19, 1);
        H.line([[C-126, C+65], [C-124, C+65]], p.line, 6);

        // Product molecule: H2O
        H.sphere(C+145, C, 23, 1);
        H.sphere(C+105, C-35, 16, -1);
        H.sphere(C+105, C+35, 16, -1);

        H.line([
            [C+130, C-12],
            [C+115, C-25]
        ], p.line, 6);

        H.line([
            [C+130, C+12],
            [C+115, C+25]
        ], p.line, 6);

        // Conservation of mass indicator
        H.line([
            [C-170, C+115],
            [C+170, C+115]
        ], p.line, 7);
    }
});