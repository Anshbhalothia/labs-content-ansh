
BADGE.create({
    title: "Everyday Applications",
    chapter: 5,
    topic: 7,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Everyday Applications",
        "Mixture Separation in Daily Life"
    ],
    formula: "HOME · INDUSTRY · AGRICULTURE",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Water filtration container
        H.line([
            [C-145, C-100],
            [C-65, C-100],
            [C-80, C-25],
            [C-130, C-25],
            [C-145, C-100]
        ], p.line, 6);

        // Filtered water drops
        H.sphere(C-105, C+10, 10, 1);
        H.sphere(C-105, C+40, 10, 1);

        // Evaporation: sun
        H.sphere(C+20, C-70, 25, 1);

        H.line([
            [C+20, C-110],
            [C+20, C-100]
        ], p.pos, 5);

        H.line([
            [C-20, C-70],
            [C-35, C-70]
        ], p.pos, 5);

        H.line([
            [C+60, C-70],
            [C+75, C-70]
        ], p.pos, 5);

        // Salt collection
        H.line([
            [C-20, C+15],
            [C+60, C+15],
            [C+50, C+65],
            [C-10, C+65],
            [C-20, C+15]
        ], p.line, 6);

        H.sphere(C+5, C+40, 8, -1);
        H.sphere(C+30, C+40, 8, -1);

        // Magnetic separation
        H.line([
            [C+105, C+20],
            [C+105, C+75],
            [C+165, C+75],
            [C+165, C+20]
        ], p.pos, 9);

        H.sphere(C+120, C+5, 9, -1);
        H.sphere(C+145, C+5, 9, -1);

        // Separation arrow
        H.arrow(C-55, C+105, C+55, C+105, p.pos, 9);
    }
});
