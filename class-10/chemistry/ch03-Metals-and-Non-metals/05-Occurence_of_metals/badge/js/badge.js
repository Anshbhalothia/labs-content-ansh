BADGE.create({
    title: "OCCURRENCE OF METALS",
    chapter: 3,
    topic: 5,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Occurrence of Metals",
        "Minerals · Ores · Extraction",
        "Native State · Combined State"
    ],
    formula: "Metal Oxide → Metal",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central mineral / ore representation
        H.sphere(C, C, 42, 1);

        // Upper-left: Native metals
        H.line([[C - 25, C - 25], [C - 100, C - 100]], p.line, 7);
        H.sphere(C - 115, C - 115, 25, 1);
        H.arrow(C - 85, C - 85, C - 55, C - 55, p.pos, 8);

        // Upper-right: Minerals and ores
        H.line([[C + 25, C - 25], [C + 100, C - 100]], p.line, 7);
        H.sphere(C + 115, C - 115, 25, -1);
        H.arrow(C + 55, C - 55, C + 85, C - 85, p.pos, 8);

        // Lower-left: Ore concentration
        H.line([[C - 25, C + 25], [C - 100, C + 100]], p.line, 7);
        H.sphere(C - 115, C + 115, 25, -1);
        H.arrow(C - 85, C + 85, C - 55, C + 55, p.pos, 8);

        // Lower-right: Metal extraction
        H.line([[C + 25, C + 25], [C + 100, C + 100]], p.line, 7);
        H.sphere(C + 115, C + 115, 25, 1);
        H.arrow(C + 85, C + 85, C + 55, C + 55, p.pos, 8);

        // Geological and extraction indicators
        H.line([[C - 55, C - 5], [C - 85, C - 5]], p.pos, 6);
        H.line([[C + 55, C + 5], [C + 85, C + 5]], p.pos, 6);

        // Refining indicators
        H.line([[C - 8, C - 60], [C + 8, C - 60]], p.pos, 5);
        H.line([[C - 8, C + 60], [C + 8, C + 60]], p.pos, 5);
    }
});