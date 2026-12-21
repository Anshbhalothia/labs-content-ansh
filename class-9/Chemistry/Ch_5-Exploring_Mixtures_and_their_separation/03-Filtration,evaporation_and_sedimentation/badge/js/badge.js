
BADGE.create({
    title: "Filtration, Evaporation and Sedimentation",
    chapter: 5,
    topic: 3,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Filtration, Evaporation",
        "and Sedimentation"
    ],
    formula: "SEPARATION · FILTERING · EVAPORATION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Filtration funnel
        H.line([
            [C-155, C-105],
            [C-55, C-105],
            [C-85, C-25],
            [C-125, C-25],
            [C-155, C-105]
        ], p.line, 6);

        // Mixture particles
        H.sphere(C-135, C-85, 9, -1);
        H.sphere(C-105, C-75, 9, 1);
        H.sphere(C-125, C-55, 9, -1);

        // Filter paper
        H.line([
            [C-125, C-25],
            [C-105, C+5],
            [C-85, C-25]
        ], p.line, 5);

        // Filtrate drops
        H.sphere(C-105, C+35, 8, 1);
        H.sphere(C-105, C+65, 8, 1);

        // Sedimentation container
        H.line([
            [C+5, C-95],
            [C+5, C+90],
            [C+125, C+90],
            [C+125, C-95]
        ], p.line, 6);

        // Settled particles
        H.sphere(C+35, C+65, 10, -1);
        H.sphere(C+65, C+65, 10, -1);
        H.sphere(C+95, C+65, 10, -1);

        // Evaporation heat waves
        H.line([
            [C+145, C+35],
            [C+165, C+5],
            [C+145, C-25]
        ], p.pos, 5);

        H.line([
            [C+175, C+35],
            [C+195, C+5],
            [C+175, C-25]
        ], p.pos, 5);
    }
});
