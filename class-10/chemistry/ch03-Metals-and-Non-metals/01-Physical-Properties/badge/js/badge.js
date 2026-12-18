
BADGE.create({
    title: "PHYSICAL PROPERTIES OF METALS AND NON-METALS",
    chapter: 3,
    topic: 1,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Physical Properties",
        "Metals · Non-Metals",
        "Lustre · Malleability · Ductility"
    ],
    formula: "Fe · Cu · Al · S · C",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central metallic sample
        H.sphere(C, C, 42, 1);

        // Metallic crystal connections
        H.line([[C - 30, C - 25], [C - 105, C - 100]], p.line, 7);
        H.line([[C + 30, C - 25], [C + 105, C - 100]], p.line, 7);
        H.line([[C - 30, C + 25], [C - 105, C + 100]], p.line, 7);
        H.line([[C + 30, C + 25], [C + 105, C + 100]], p.line, 7);

        // Metallic samples
        H.sphere(C - 105, C - 100, 25, 1);
        H.sphere(C + 105, C - 100, 25, 1);

        // Non-metallic samples
        H.sphere(C - 105, C + 100, 25, -1);
        H.sphere(C + 105, C + 100, 25, -1);

        // Malleability and ductility indicators
        H.line([[C - 145, C - 10], [C - 80, C - 10]], p.pos, 9);
        H.arrow(C - 80, C - 10, C - 45, C - 10, p.pos, 9);

        // Brittle property indicator
        H.line([[C + 80, C + 10], [C + 125, C + 55]], p.line, 7);
        H.line([[C + 125, C + 55], [C + 145, C + 35]], p.line, 7);

        // Conductivity indicators
        H.arrow(C - 20, C - 75, C + 20, C - 75, p.pos, 8);
        H.arrow(C + 20, C + 75, C - 20, C + 75, p.pos, 8);
    }
});
