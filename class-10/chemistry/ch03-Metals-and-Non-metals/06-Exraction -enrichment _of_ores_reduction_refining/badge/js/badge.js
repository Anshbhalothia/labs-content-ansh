BADGE.create({
    title: "EXTRACTION OF METALS",
    chapter: 3,
    topic: 6,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Extraction of Metals",
        "Ore Enrichment · Reduction",
        "Roasting · Calcination · Refining"
    ],
    formula: "ZnO + C → Zn + CO",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central metal extraction unit
        H.sphere(C, C, 42, 1);

        // Upper-left: Ore enrichment
        H.line([[C - 25, C - 25], [C - 100, C - 100]], p.line, 7);
        H.sphere(C - 115, C - 115, 25, -1);
        H.arrow(C - 85, C - 85, C - 55, C - 55, p.pos, 8);

        // Upper-right: Roasting and calcination
        H.line([[C + 25, C - 25], [C + 100, C - 100]], p.line, 7);
        H.sphere(C + 115, C - 115, 25, 1);
        H.arrow(C + 55, C - 55, C + 85, C - 85, p.pos, 8);

        // Lower-left: Reduction
        H.line([[C - 25, C + 25], [C - 100, C + 100]], p.line, 7);
        H.sphere(C - 115, C + 115, 25, 1);
        H.arrow(C - 85, C + 85, C - 55, C + 55, p.pos, 8);

        // Lower-right: Electrolytic refining
        H.line([[C + 25, C + 25], [C + 100, C + 100]], p.line, 7);
        H.sphere(C + 115, C + 115, 25, -1);
        H.arrow(C + 85, C + 85, C + 55, C + 55, p.pos, 8);

        // Metallurgical process indicators
        H.line([[C - 55, C - 5], [C - 85, C - 5]], p.pos, 6);
        H.line([[C + 55, C + 5], [C + 85, C + 5]], p.pos, 6);

        // Refining and reduction indicators
        H.line([[C - 8, C - 60], [C + 8, C - 60]], p.pos, 5);
        H.line([[C - 8, C + 60], [C + 8, C + 60]], p.pos, 5);
    }
});