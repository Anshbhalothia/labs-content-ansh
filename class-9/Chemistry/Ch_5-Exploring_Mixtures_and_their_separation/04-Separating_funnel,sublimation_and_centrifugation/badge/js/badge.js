
BADGE.create({
    title: "Separating Funnel, Sublimation and Centrifugation",
    chapter: 5,
    topic: 4,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Separating Funnel, Sublimation",
        "and Centrifugation"
    ],
    formula: "DENSITY · HEATING · SPINNING",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Separating funnel
        H.line([
            [C-145, C-105],
            [C-45, C-105],
            [C-65, C-25],
            [C-125, C-25],
            [C-145, C-105]
        ], p.line, 6);

        // Liquid layers
        H.line([
            [C-119, C-65],
            [C-71, C-65]
        ], p.pos, 5);

        H.line([
            [C-105, C-25],
            [C-105, C+25]
        ], p.line, 6);

        // Separating funnel tap
        H.line([
            [C-120, C+25],
            [C-90, C+25]
        ], p.line, 6);

        // Sublimation container
        H.line([
            [C-25, C+75],
            [C+25, C+75],
            [C+40, C+105],
            [C-40, C+105],
            [C-25, C+75]
        ], p.line, 6);

        // Rising vapour
        H.line([
            [C-10, C+55],
            [C-20, C+25],
            [C-10, C-5]
        ], p.pos, 5);

        H.line([
            [C+10, C+55],
            [C+20, C+25],
            [C+10, C-5]
        ], p.pos, 5);

        // Centrifugation container
        H.line([
            [C+65, C-85],
            [C+155, C-85],
            [C+135, C+45],
            [C+85, C+45],
            [C+65, C-85]
        ], p.line, 6);

        // Separated sediment
        H.sphere(C+100, C+20, 10, -1);
        H.sphere(C+120, C+20, 10, -1);

        // Rotation indicator
        H.arrow(C+85, C-105, C+145, C-105, p.pos, 8);
    }
});
