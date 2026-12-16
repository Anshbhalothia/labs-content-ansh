BADGE.create({
    title: "Saturated and Unsaturated Compounds",
    chapter: 4,
    topic: 3,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Saturated and Unsaturated Compounds",
        "Single, Double and Triple Bonds"
    ],
    formula: "SINGLE · DOUBLE · TRIPLE BONDS",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Saturated compound: Ethane (C₂H₆)
        // Single carbon-carbon bond
        H.line([[C-105, C-45], [C-35, C-45]], p.pos, 9);

        // Carbon atoms
        H.sphere(C-105, C-45, 27, -1);
        H.sphere(C-35, C-45, 27, -1);

        // Hydrogen bonds around first carbon
        H.line([[C-105, C-45], [C-145, C-5]], p.line, 5);
        H.line([[C-105, C-45], [C-145, C-85]], p.line, 5);
        H.line([[C-105, C-45], [C-105, C-105]], p.line, 5);

        // Hydrogen bonds around second carbon
        H.line([[C-35, C-45], [C+5, C-5]], p.line, 5);
        H.line([[C-35, C-45], [C+5, C-85]], p.line, 5);
        H.line([[C-35, C-45], [C-35, C-105]], p.line, 5);

        // Unsaturated compound: Ethene (C₂H₄)
        // Double carbon-carbon bond
        H.line([[C+45, C+40], [C+105, C+40]], p.pos, 7);
        H.line([[C+45, C+55], [C+105, C+55]], p.pos, 7);

        // Carbon atoms
        H.sphere(C+45, C+47, 25, -1);
        H.sphere(C+105, C+47, 25, -1);

        // Hydrogen bonds around ethene
        H.line([[C+45, C+47], [C+15, C+100]], p.line, 5);
        H.line([[C+45, C+47], [C+15, C-5]], p.line, 5);
        H.line([[C+105, C+47], [C+135, C+100]], p.line, 5);
        H.line([[C+105, C+47], [C+135, C-5]], p.line, 5);

        // Unsaturated compound: Ethyne (C₂H₂)
        // Triple carbon-carbon bond
        H.line([[C-65, C+135], [C+5, C+135]], p.pos, 5);
        H.line([[C-65, C+143], [C+5, C+143]], p.pos, 5);
        H.line([[C-65, C+151], [C+5, C+151]], p.pos, 5);

        // Carbon atoms
        H.sphere(C-65, C+143, 21, -1);
        H.sphere(C+5, C+143, 21, -1);

        // Hydrogen bonds
        H.line([[C-65, C+143], [C-115, C+143]], p.line, 5);
        H.line([[C+5, C+143], [C+55, C+143]], p.line, 5);
    }
});