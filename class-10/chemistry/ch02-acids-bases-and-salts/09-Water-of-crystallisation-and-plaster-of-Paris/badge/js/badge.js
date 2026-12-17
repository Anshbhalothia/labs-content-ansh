BADGE.create({
    title: "WATER OF CRYSTALLISATION AND PLASTER OF PARIS",
    chapter: 2,
    topic: 9,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Water of Crystallisation",
        "Plaster of Paris",
        "Gypsum · Hydration"
    ],
    formula: "CuSO4·5H2O · CaSO4·½H2O",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central hydrated crystal
        H.sphere(C, C - 10, 38, 1);

        // Crystal structure connections
        H.line([[C, C + 25], [C - 100, C + 105]], p.line, 7);
        H.line([[C, C + 25], [C + 100, C + 105]], p.line, 7);
        H.line([[C, C - 45], [C - 100, C - 125]], p.line, 7);
        H.line([[C, C - 45], [C + 100, C - 125]], p.line, 7);

        // Water molecules around the crystal
        H.sphere(C - 100, C + 105, 23, -1);
        H.sphere(C + 100, C + 105, 23, -1);

        // Gypsum and Plaster of Paris particles
        H.sphere(C - 100, C - 125, 27, 1);
        H.sphere(C + 100, C - 125, 27, 1);

        // Hydration and dehydration arrows
        H.arrow(C - 65, C + 65, C - 90, C + 90, p.pos, 9);
        H.arrow(C + 65, C + 65, C + 90, C + 90, p.pos, 9);
        H.arrow(C - 65, C - 80, C - 90, C - 105, p.pos, 9);
        H.arrow(C + 65, C - 80, C + 90, C - 105, p.pos, 9);
    }
});