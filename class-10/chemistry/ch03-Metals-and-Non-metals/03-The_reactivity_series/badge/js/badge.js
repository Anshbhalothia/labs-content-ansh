BADGE.create({
    title: "REACTIVITY SERIES OF METALS",
    chapter: 3,
    topic: 3,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Reactivity Series of Metals",
        "K · Na · Ca · Mg · Al",
        "Zn · Fe · Pb · Cu · Ag · Au"
    ],
    formula: "Zn + CuSO4 → ZnSO4 + Cu",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central reactive metal atom
        H.sphere(C, C, 42, 1);

        // Upper-left: Highly reactive metals
        H.line([[C - 30, C - 25], [C - 105, C - 100]], p.line, 7);
        H.sphere(C - 120, C - 115, 25, 1);
        H.arrow(C - 90, C - 85, C - 55, C - 50, p.pos, 8);

        // Upper-right: Moderately reactive metals
        H.line([[C + 30, C - 25], [C + 105, C - 100]], p.line, 7);
        H.sphere(C + 120, C - 115, 25, -1);
        H.arrow(C + 55, C - 50, C + 90, C - 85, p.pos, 8);

        // Lower-left: Displacement reaction
        H.line([[C - 30, C + 25], [C - 105, C + 100]], p.line, 7);
        H.sphere(C - 120, C + 115, 25, 1);
        H.arrow(C - 90, C + 85, C - 55, C + 50, p.pos, 8);

        // Lower-right: Less reactive metal
        H.line([[C + 30, C + 25], [C + 105, C + 100]], p.line, 7);
        H.sphere(C + 120, C + 115, 25, -1);
        H.arrow(C + 90, C + 85, C + 55, C + 50, p.pos, 8);

        // Reactivity direction indicators
        H.line([[C - 65, C - 5], [C - 105, C - 5]], p.pos, 6);
        H.line([[C + 65, C + 5], [C + 105, C + 5]], p.pos, 6);

        // Displacement reaction energy indicators
        H.line([[C - 8, C - 60], [C + 8, C - 60]], p.pos, 5);
        H.line([[C - 8, C + 60], [C + 8, C + 60]], p.pos, 5);
    }
});