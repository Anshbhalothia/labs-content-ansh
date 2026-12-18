BADGE.create({
    title: "ACIDS AND BASES IN WATER",
    chapter: 2,
    topic: 4,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Acids and Bases in Water",
        "Ion Formation and Conductivity"
    ],
    formula: "H+ · OH- · H3O+",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Water container
        H.line([
            [C-120, C-100],
            [C-120, C+95],
            [C+120, C+95],
            [C+120, C-100]
        ], p.line, 8);

        // Water level
        H.line([
            [C-108, C+35],
            [C+108, C+35]
        ], p.pos, 7);

        // Hydronium ion (H3O+)
        H.sphere(C-55, C-15, 25, 1);

        // Hydrogen ions
        H.sphere(C-75, C-65, 12, -1);
        H.sphere(C-25, C-65, 12, -1);

        // Hydroxide ion
        H.sphere(C+55, C-15, 23, -1);

        // Water molecules
        H.sphere(C+5, C+65, 13, 1);
        H.sphere(C+75, C+65, 13, 1);

        // Ionisation arrow
        H.arrow(
            C-100, C-125,
            C+100, C-125,
            p.pos, 10
        );
    }
});