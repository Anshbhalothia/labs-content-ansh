
BADGE.create({
    title: "CHEMICAL PROPERTIES OF METALS",
    chapter: 3,
    topic: 2,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Chemical Properties of Metals",
        "Oxygen · Water · Acids",
        "Salt Solutions · Reactivity"
    ],
    formula: "2Mg + O2 → 2MgO",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central metal atom
        H.sphere(C, C, 40, 1);

        // Oxygen reaction: upper-left
        H.line([[C - 25, C - 25], [C - 100, C - 100]], p.line, 7);
        H.sphere(C - 115, C - 115, 25, -1);
        H.arrow(C - 85, C - 85, C - 55, C - 55, p.pos, 8);

        // Water reaction: upper-right
        H.line([[C + 25, C - 25], [C + 100, C - 100]], p.line, 7);
        H.sphere(C + 115, C - 115, 25, -1);
        H.arrow(C + 55, C - 55, C + 85, C - 85, p.pos, 8);

        // Acid reaction: lower-left
        H.line([[C - 25, C + 25], [C - 100, C + 100]], p.line, 7);
        H.sphere(C - 115, C + 115, 25, -1);
        H.arrow(C - 85, C + 85, C - 55, C + 55, p.pos, 8);

        // Salt displacement: lower-right
        H.line([[C + 25, C + 25], [C + 100, C + 100]], p.line, 7);
        H.sphere(C + 115, C + 115, 25, 1);
        H.arrow(C + 85, C + 85, C + 55, C + 55, p.pos, 8);

        // Reaction energy indicators
        H.line([[C - 55, C - 5], [C - 85, C - 5]], p.pos, 6);
        H.line([[C + 55, C + 5], [C + 85, C + 5]], p.pos, 6);
    }
});
