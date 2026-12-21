
BADGE.create({
    title: "Mixtures and Their Components",
    chapter: 5,
    topic: 1,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Mixtures and Their Components",
        "Types of Mixtures and Separation"
    ],
    formula: "MIXTURE · COMPONENTS · SEPARATION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Mixture container
        H.line([
            [C-110, C-100],
            [C-110, C+100],
            [C+110, C+100],
            [C+110, C-100]
        ], p.line, 7);

        // Different components in the mixture
        H.sphere(C-65, C-55, 18, -1);
        H.sphere(C-15, C-65, 18, 1);
        H.sphere(C+45, C-45, 18, -1);

        H.sphere(C-70, C+10, 18, 1);
        H.sphere(C, C+15, 18, -1);
        H.sphere(C+65, C+20, 18, 1);

        H.sphere(C-40, C+70, 18, -1);
        H.sphere(C+35, C+70, 18, 1);

        // Separation indicator
        H.arrow(C+125, C, C+175, C, p.pos, 10);

        // Separated components
        H.sphere(C+205, C-55, 16, -1);
        H.sphere(C+205, C+55, 16, 1);
    }
});
