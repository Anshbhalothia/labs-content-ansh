BADGE.create({
    title: "CHEMICALS FROM COMMON SALT",
    chapter: 2,
    topic: 8,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Chemicals from Common Salt",
        "NaOH · Bleaching Powder",
        "Baking Soda · Washing Soda"
    ],
    formula: "NaOH · CaOCl2 · NaHCO3 · Na2CO3",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central common salt crystal
        H.sphere(C, C - 15, 35, 1);

        // Four branches representing the four chemicals
        H.line([[C, C + 25], [C - 105, C + 115]], p.line, 7);
        H.line([[C, C + 25], [C + 105, C + 115]], p.line, 7);
        H.line([[C, C - 50], [C - 105, C - 145]], p.line, 7);
        H.line([[C, C - 50], [C + 105, C - 145]], p.line, 7);

        // Four product particles
        H.sphere(C - 105, C + 115, 25, -1);
        H.sphere(C + 105, C + 115, 25, 1);
        H.sphere(C - 105, C - 145, 25, 1);
        H.sphere(C + 105, C - 145, 25, -1);

        // Direction arrows
        H.arrow(C - 65, C + 70, C - 95, C + 100, p.pos, 9);
        H.arrow(C + 65, C + 70, C + 95, C + 100, p.pos, 9);
        H.arrow(C - 65, C - 90, C - 95, C - 125, p.pos, 9);
        H.arrow(C + 65, C - 90, C + 95, C - 125, p.pos, 9);
    }
});