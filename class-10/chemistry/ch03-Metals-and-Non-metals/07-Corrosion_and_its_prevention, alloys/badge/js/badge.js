BADGE.create({
    title: "CORROSION AND ITS PREVENTION",
    chapter: 3,
    topic: 7,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Corrosion · Rusting · Protection",
        "Painting · Galvanisation",
        "Alloys · Metal Properties"
    ],
    formula: "4Fe + 3O2 + xH2O → 2Fe2O3·xH2O",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central metal surface
        H.sphere(C, C, 42, 1);

        // Upper-left: Corrosion and rusting
        H.line([[C - 25, C - 25], [C - 100, C - 100]], p.line, 7);
        H.sphere(C - 115, C - 115, 25, -1);
        H.arrow(C - 85, C - 85, C - 55, C - 55, p.pos, 8);

        // Upper-right: Protective coating
        H.line([[C + 25, C - 25], [C + 100, C - 100]], p.line, 7);
        H.sphere(C + 115, C - 115, 25, 1);
        H.arrow(C + 55, C - 55, C + 85, C - 85, p.pos, 8);

        // Lower-left: Galvanisation
        H.line([[C - 25, C + 25], [C - 100, C + 100]], p.line, 7);
        H.sphere(C - 115, C + 115, 25, 1);
        H.arrow(C - 85, C + 85, C - 55, C + 55, p.pos, 8);

        // Lower-right: Alloy formation
        H.line([[C + 25, C + 25], [C + 100, C + 100]], p.line, 7);
        H.sphere(C + 115, C + 115, 25, -1);
        H.arrow(C + 85, C + 85, C + 55, C + 55, p.pos, 8);

        // Corrosion and protection indicators
        H.line([[C - 55, C - 5], [C - 85, C - 5]], p.pos, 6);
        H.line([[C + 55, C + 5], [C + 85, C + 5]], p.pos, 6);

        // Alloy mixing and coating indicators
        H.line([[C - 8, C - 60], [C + 8, C - 60]], p.pos, 5);
        H.line([[C - 8, C + 60], [C + 8, C + 60]], p.pos, 5);
    }
});