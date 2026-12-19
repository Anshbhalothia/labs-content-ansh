BADGE.create({
    title: "Chemical Properties of Carbon Compounds",
    chapter: 4,
    topic: 8,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Chemical Properties",
        "Combustion · Oxidation",
        "Addition · Substitution"
    ],
    formula: "COMBUSTION · OXIDATION · ADDITION · SUBSTITUTION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central carbon atom
        H.sphere(C, C, 30, -1);

        // 1. Combustion reaction
        // Carbon compound + Oxygen → CO2 + H2O
        H.line([
            [C, C],
            [C-95, C-75]
        ], p.pos, 7);

        H.sphere(C-95, C-75, 22, -1);
        H.sphere(C-145, C-115, 17, 1);

        H.line([
            [C-95, C-75],
            [C-145, C-35]
        ], p.line, 5);

        H.sphere(C-145, C-35, 17, 1);

        // 2. Oxidation reaction
        // Ethanol → Ethanoic acid
        H.line([
            [C, C],
            [C+95, C-75]
        ], p.pos, 7);

        H.sphere(C+95, C-75, 22, -1);

        H.line([
            [C+95, C-75],
            [C+145, C-115]
        ], p.line, 5);

        H.sphere(C+145, C-115, 18, 1);

        // Oxygen indicator
        H.line([
            [C+95, C-75],
            [C+145, C-35]
        ], p.line, 5);

        H.sphere(C+145, C-35, 18, 1);

        // 3. Addition reaction
        // Double bond becomes single bond after addition
        H.line([
            [C-105, C+85],
            [C-35, C+85]
        ], p.pos, 6);

        H.line([
            [C-105, C+95],
            [C-35, C+95]
        ], p.pos, 6);

        H.sphere(C-105, C+90, 20, -1);
        H.sphere(C-35, C+90, 20, -1);

        // Added hydrogen indicators
        H.line([
            [C-105, C+90],
            [C-140, C+135]
        ], p.line, 5);

        H.line([
            [C-35, C+90],
            [C, C+135]
        ], p.line, 5);

        H.sphere(C-140, C+135, 16, 1);
        H.sphere(C, C+135, 16, 1);

        // 4. Substitution reaction
        // Hydrogen replaced by chlorine
        H.line([
            [C+45, C+85],
            [C+115, C+85]
        ], p.pos, 7);

        H.sphere(C+45, C+85, 20, -1);
        H.sphere(C+115, C+85, 20, -1);

        H.line([
            [C+45, C+85],
            [C+45, C+145]
        ], p.line, 5);

        H.sphere(C+45, C+145, 17, 1);

        H.line([
            [C+115, C+85],
            [C+155, C+125]
        ], p.line, 5);

        H.sphere(C+155, C+125, 19, 1);
    }
});