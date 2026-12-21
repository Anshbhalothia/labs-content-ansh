
BADGE.create({
    title: "Why We Separate Mixtures",
    chapter: 5,
    topic: 2,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Why We Separate Mixtures",
        "Obtaining Useful Components"
    ],
    formula: "SEPARATION · PURITY · COMPONENTS",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Separation funnel
        H.line([
            [C-100, C-105],
            [C+100, C-105],
            [C+35, C+5],
            [C+35, C+95],
            [C-35, C+95],
            [C-35, C+5],
            [C-100, C-105]
        ], p.line, 7);

        // Mixed particles at the top
        H.sphere(C-55, C-70, 13, -1);
        H.sphere(C-15, C-70, 13, 1);
        H.sphere(C+25, C-70, 13, -1);
        H.sphere(C+65, C-70, 13, 1);

        // Separation layers
        H.line([
            [C-48, C-25],
            [C+48, C-25]
        ], p.line, 5);

        // Separated components
        H.sphere(C-15, C+25, 13, -1);
        H.sphere(C+15, C+25, 13, -1);

        H.sphere(C-15, C+65, 13, 1);
        H.sphere(C+15, C+65, 13, 1);

        // Collection indicator
        H.arrow(C+85, C+45, C+145, C+45, p.pos, 10);

        // Pure separated component
        H.sphere(C+175, C+45, 18, 1);
    }
});
